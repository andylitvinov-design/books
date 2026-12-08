import 'server-only'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'
import {antiStressRecoveryScope,normalizeAntiStressRecoveryRequest,antiStressRecoveryState} from '../coaching/anti-stress-session-recovery.mjs'
const lifetime=2*60*60*1000
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const fail=()=>{throw Error('COACH_RECOVERY_REQUIRED')}
export function prepareAntiStressRecovery(state,{key,actor,now=Date.now()}){
 const binding=antiStressRecoveryScope(actor,state.request)
 return {...state,challenge:issueCoachRecoveryProof(key,['therapy-prepare',binding,state.snapshot,state.modes],now)}
}
export function confirmAntiStressRecovery(state,{mode,challenge,snapshot,confirmed},{key,actor,now=Date.now()}){
 const binding=antiStressRecoveryScope(actor,state.request)
 if(confirmed!==true||!state.modes.includes(mode)||!equal(snapshot,state.snapshot)||
    !verifyCoachRecoveryProof(key,['therapy-prepare',binding,state.snapshot,state.modes],challenge,now))fail()
 // The same confirmed request is idempotent even if its HTTP response is lost.
 const issuedAt=Number(challenge.split('.')[0])
 return {request:state.request,snapshot:state.snapshot,mode,
  proof:issueCoachRecoveryProof(key,['therapy-confirmed',binding,state.snapshot,mode],issuedAt)}
}
export function requireAntiStressRecovery(grant,{key,actor,request,run,log,template,consentRevision=null,now=Date.now()}){
 if(!object(grant)||Object.keys(grant).some(k=>!['request','snapshot','mode','proof'].includes(k))||
    !Array.isArray(grant.snapshot)||grant.snapshot.length!==7||!['start','continue','restart'].includes(grant.mode))fail()
 const r=normalizeAntiStressRecoveryRequest(grant.request)
 if(request&&!equal(r,normalizeAntiStressRecoveryRequest(request)))fail()
 if(!verifyCoachRecoveryProof(key,['therapy-confirmed',antiStressRecoveryScope(actor,r),grant.snapshot,grant.mode],grant.proof,now,lifetime)||
    grant.snapshot[2]!==consentRevision||template?.templateVersion!==r.templateVersion||
    template?.sessionId!==r.sessionId||template?.programType!=='therapy'||template?.durationSeconds!==900)fail()
 if(run&&(run.id!==r.candidateRunId||!equal(run.protocolIds,r.protocolIds)))fail()
 // Reconnect reuses the consumed choice, with current owner/session/consent and pin.
 if(run?.recovery?.proof===grant.proof)return {consumed:true,request:r,mode:grant.mode}
 const state=antiStressRecoveryState({actor,request:r,run,log,template,consentRevision})
 if(!state.modes.includes(grant.mode)||!equal(state.snapshot,grant.snapshot))fail()
 return {consumed:false,request:r,mode:grant.mode}
}
