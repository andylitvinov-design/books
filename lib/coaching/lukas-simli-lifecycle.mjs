import {reservationAggregator,readSimliChannel} from './lukas-simli-readiness.mjs'

// Documented token lifetime, NOT a guarantee that a token is single-use.
// https://docs.simli.com/api-reference/endpoint/webrtc/startAudioToVideoSession
export const SIMLI_TOKEN_TTL_SECONDS=300
export const SIMLI_LUKAS_FACE='a36d66df-a23d-4569-996b-d0e990019857'
export const SIMLI_CAESAR_FACE='efcb440b-6a24-4e79-a46a-764c1d4b751d'
export const CAESAR_VIDEO_MAX_SECONDS=1750
const roleFace=target=>target==='chatbot'?SIMLI_LUKAS_FACE:target==='coach'?SIMLI_CAESAR_FACE:null
const roleAggregator=(sessionId,target)=>target==='coach'?reservationAggregator(sessionId).replace('hh-lukas-','hh-caesar-'):reservationAggregator(sessionId)
// Keep vendor-enforced single use mandatory for browser credentials.
// A separate, independently assessed, server-only contract can be consumed
// solely by the Caesar broker. A copied JSON policy is not a broker context.
const brokerApprovals=new WeakSet()
export function reviewedCaesarBrokerPolicy(row){
 if(row?.caesarComposeTokenPolicy!=='server-held-isolated-v1'||row.singleUseVerified!==false||
   row.caesarMotionOnlyVerified!==true||row.caesarBrokerIsolationVerified!==true||
   row.caesarBrokerForcedEndVerified!==true||row.caesarBrokerConcurrencyVerified!==true||
   row.caesarBrokerReplayVerified!==true||typeof row.caesarBrokerReviewSha!=='string'||
   !/^[a-f0-9]{40}$/.test(row.caesarBrokerReviewSha))return null
 const contract=Object.freeze({...row})
 brokerApprovals.add(contract)
 return contract
}
export function verifiedSimliRoleContract(contract,nowSeconds,target){
 if(target==='chatbot')return verifiedSimliContract(contract,nowSeconds)
 if(target!=='coach'||!verifiedAccountContract(contract,nowSeconds)||
    contract.caesarCoachingAudioApproved!==true||contract.caesarModelImprovementOptOutVerified!==true)return false
 return contract.caesarComposeTokenPolicy==='provider-enforced-single-use'&&contract.singleUseVerified===true||
  brokerApprovals.has(contract)
}
const whole=x=>Number.isSafeInteger(x)&&x>=0
const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)
const providerError=()=>Error('PROVIDER_UNAVAILABLE')
const api='https://api.simli.ai'

// All inputs here must be produced by server-owned integrations. Never accept
// a capability, clock, reservation or receipt from the request body.
export function verifiedSimliContract(evidence,nowSeconds){
  return Boolean(evidence?.singleUseVerified===true&&verifiedAccountContract(evidence,nowSeconds))
}
function verifiedAccountContract(evidence,nowSeconds){
  return Boolean(evidence&&whole(nowSeconds)&&whole(evidence.validUntilSeconds)&&
    evidence.validUntilSeconds>nowSeconds&&
    evidence.customerUseApproved===true&&evidence.privacyApproved===true&&
    evidence.freeHardStopVerified===true&&
    evidence.accountHistoryComplete===true&&evidence.billingSecondsVerified===true&&
    evidence.durationSecondsVerified===true&&evidence.finalHistoryVerified===true&&
    evidence.sharedStartsVerified===true&&evidence.tokenTtlSeconds===SIMLI_TOKEN_TTL_SECONDS)
}
export function simliTokenRequest(reservation,target='chatbot'){
  if(!roleFace(target)||!reservation||reservation.allowed!==true||!uuid(reservation.sessionId)||
     !whole(reservation.videoSeconds)||reservation.videoSeconds<1||reservation.videoSeconds>(target==='coach'?CAESAR_VIDEO_MAX_SECONDS:3000)||
     !whole(reservation.providerReserved)||reservation.providerReserved<reservation.videoSeconds||reservation.providerReserved>3000)
    throw Error('INVALID_RESERVATION')
  return {faceId:roleFace(target),apiVersion:'v2',sessionAggregator:roleAggregator(reservation.sessionId,target),
    maxSessionLength:reservation.videoSeconds,maxIdleTime:target==='coach'?reservation.videoSeconds:Math.min(30,reservation.videoSeconds),handleSilence:true,audioInputFormat:'pcm16'}
}
export async function mintReservedSimliToken({reservation,contract,nowSeconds,apiKey,fetcher=fetch,cycleEndSeconds,monthEndSeconds,issueDeadlineSeconds,target='chatbot'}){
  if(!verifiedSimliRoleContract(contract,nowSeconds,target)||typeof apiKey!=='string'||!apiKey.trim()||
    !whole(issueDeadlineSeconds)||issueDeadlineSeconds<nowSeconds||issueDeadlineSeconds>nowSeconds+30||
    !whole(cycleEndSeconds)||!whole(monthEndSeconds))throw providerError()
  const body=simliTokenRequest(reservation,target)
  // A token can connect late. Reserve a window that covers mint latency,
  // five-minute token validity, full video duration and overhead before rollover.
  const latestEnd=issueDeadlineSeconds+SIMLI_TOKEN_TTL_SECONDS+reservation.providerReserved
  if(latestEnd>Math.min(cycleEndSeconds,monthEndSeconds,contract.validUntilSeconds))throw providerError()
  // A provider observation is an additional check, not the global DB lock.
  const channel=await readSimliChannel({apiKey,fetcher,timeoutMs:5000})
  if(channel.activeCount!==0)throw Error('BUSY')
  const response=await fetcher(api+'/compose/token',{method:'POST',headers:{'x-simli-api-key':apiKey,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw providerError()
  const data=await response.json()
  if(typeof data?.session_token!=='string'||!data.session_token.trim()||data.session_token.length>16384)throw providerError()
  // No retry on ambiguity: coordinator retains the lease until reconciliation.
  return {sessionToken:data.session_token,target,provider:'simli',maxVideoSeconds:reservation.videoSeconds,latestPossibleEndSeconds:latestEnd}
}

// Explicit window: the vendor defaults history to one week. Never silently
// estimate a monthly balance using that default window.
export async function fetchSimliHistory({apiKey,fromSeconds,toSeconds,fetcher=fetch}){
  if(typeof apiKey!=='string'||!apiKey.trim()||!whole(fromSeconds)||!whole(toSeconds)||fromSeconds>=toSeconds||toSeconds-fromSeconds>32*86400)throw providerError()
  const response=await fetcher(api+'/history/sessions?'+new URLSearchParams({startTime:String(fromSeconds),endTime:String(toSeconds)}),{
    method:'GET',headers:{'x-simli-api-key':apiKey,accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw providerError()
  const data=await response.json()
  if(!Array.isArray(data?.sessions)||data.sessions.length>10000)throw providerError()
  return data.sessions
}

// estimatedCost.simliBilledSeconds is explicitly estimated; it is not accepted
// as verified final billing unless the provider has confirmed its semantics.
// Never turn a zero active count or a missing/duplicate history row into a refund.
export function providerSettlementEvidence({reservation,contract,nowSeconds,rows,activeCount,target='chatbot'}){
  if(!verifiedSimliRoleContract(contract,nowSeconds,target)||!reservation||!uuid(reservation.sessionId)||!whole(reservation.createdAtSeconds)||
    !whole(reservation.latestPossibleEndSeconds)||!whole(reservation.videoSeconds)||!whole(reservation.providerReserved)||
    reservation.latestPossibleEndSeconds<reservation.createdAtSeconds+SIMLI_TOKEN_TTL_SECONDS+reservation.providerReserved||
    nowSeconds<reservation.latestPossibleEndSeconds||activeCount!==0||!Array.isArray(rows))return null
  if(target==='coach'&&reservation.videoSeconds>CAESAR_VIDEO_MAX_SECONDS)return null
  const expected=roleAggregator(reservation.sessionId,target)
  const alternate=roleAggregator(reservation.sessionId,target==='coach'?'chatbot':'coach')
  const matches=rows.filter(r=>r?.sessionAggregator===expected||r?.sessionAggregator===alternate)
  // Detect token reuse/duplicate records and hold the lease for operator review.
  if(matches.length!==1)return null
  const r=matches[0]
  if(r.sessionAggregator!==expected||!uuid(r.id)||r.face_id!==roleFace(target)||typeof r.endReason!=='string'||!r.endReason.trim()||
    !number(r.startTime)||!number(r.endTime)||r.startTime<reservation.createdAtSeconds||r.endTime<=r.startTime||r.endTime>nowSeconds||
    !number(r.sessionTotalTime)||!number(r.estimatedCost?.simliBilledSeconds))return null
  const videoSeconds=Math.ceil(r.sessionTotalTime),providerSeconds=Math.max(videoSeconds,Math.ceil(r.estimatedCost.simliBilledSeconds))
  if(!whole(videoSeconds)||!whole(providerSeconds))return null
  return {sessionId:reservation.sessionId,verified:true,ended:true,videoSeconds,providerSeconds,providerEndedAtSeconds:r.endTime}
}
