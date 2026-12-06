import 'server-only'
import {randomUUID} from 'node:crypto'
import {issueExpressReviewGrant} from '../coaching/express-stt-review-server.mjs'
import {AppError} from '../assessments/contracts.js'
import {requireSameOrigin} from './config.js'
import {createRequestAuth} from './session.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {readBody} from './http.js'
import {transaction,consumeRate,consumeRateBatch} from './database.js'
import {lockCourseOwner} from './course-access.js'
import {sharedFreeCoachingAllowanceEnabled,directCoachingWindowActive,reserveTrustedFreeCoachingTime,settleTrustedFreeCoachingTime} from './coaching-free-day-quota.js'
import {authorizeNativeOwnerDirectFreeProject,consumeNativeOwnerDirectAdmission} from '../coaching/gemini-unbilled-project.mjs'
import {readAntiStressNativeEntry} from '../coaching/anti-stress-free-native.mjs'
import {geminiOwnerPracticeWindow} from '../coaching/gemini-live-transport.mjs'
import {geminiLiveTokenQuota} from '../coaching/gemini-live-quota.mjs'
import {issueOwnerNativeDirectToken,ownerNativeMintDeadline,ownerNativeSetupReason} from '../coaching/owner-native-direct-token.mjs'

const unavailable=()=>new AppError('NATIVE_TOKEN_UNAVAILABLE',503)
const busy=()=>new AppError('NATIVE_TOKEN_BUSY',409)
const clock=async db=>Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0]?.now_ms)
const definitiveCodes=new Set(['NATIVE_TOKEN_SETUP','NATIVE_TOKEN_AUTH','NATIVE_TOKEN_MODEL','NATIVE_TOKEN_QUOTA','NATIVE_TOKEN_SELECTION','NATIVE_TOKEN_CONFIG','NATIVE_TOKEN_WINDOW','NATIVE_TOKEN_WINDOW_EXPIRED','NATIVE_TOKEN_WINDOW_OVER_MAX','NATIVE_TOKEN_ABORTED_BEFORE_MINT','NATIVE_TOKEN_LOCAL_SETUP'])
const ambiguousCodes=new Set(['NATIVE_TOKEN_NETWORK','NATIVE_TOKEN_EXPIRED','NATIVE_TOKEN_INVALID','NATIVE_TOKEN_PROVIDER_OUTAGE','NATIVE_TOKEN_PROVIDER_HTTP','NATIVE_TOKEN_PROVIDER_TIMEOUT'])

// Same account lock and quota ledger as the previous live transports. Reserve
// the entire possible direct credential window, not untrusted browser time.
// This random practice protocol must NEVER credit verified Clarity minutes.
async function reserve(config,actor,project,program,maxSeconds){
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const now=await clock(db)
  if(!Number.isSafeInteger(now)||now<=0)throw unavailable()
  if(await directCoachingWindowActive(db,actor,now))throw busy()
  const relay=(await db.query('select possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
  if(relay){
   const expiry=Number(relay.possible_expires_at_ms),closed=relay.provider_closed_at_ms===null?expiry:Number(relay.provider_closed_at_ms)
   if(!Number.isSafeInteger(expiry)||!Number.isSafeInteger(closed)||Math.min(expiry,closed)>now)throw busy()
  }
  const admission=consumeNativeOwnerDirectAdmission(project,{owner:actor.id,program})
  if(!admission||Date.now()>=admission.expiresAtMs)throw unavailable()
  const operationId=randomUUID(),protocolId=randomUUID()
  const grant=await reserveTrustedFreeCoachingTime(db,operationId,protocolId,maxSeconds,{withReservation:true})
  if(Date.now()>=admission.expiresAtMs||!Number.isSafeInteger(grant.expiresAtMs)||grant.expiresAtMs<=Date.now()+1000)throw unavailable()
  const row=(await db.query('insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms) values($1,$2) on conflict(account_id) do update set possible_expires_at_ms=greatest(coaching_direct_live_windows.possible_expires_at_ms,excluded.possible_expires_at_ms) returning possible_expires_at_ms',[actor.id,grant.expiresAtMs])).rows[0]
  if(Number(row?.possible_expires_at_ms)!==grant.expiresAtMs)throw unavailable()
  return {operationId,protocolId,expiresAtMs:grant.expiresAtMs,reservedSeconds:grant.reservedSeconds}
 })
}

// A definitive local pre-mint or provider rejection allows returning an unused reservation.
// Never trust a browser stop, a timeout or an ambiguous provider response.
async function retireRejected(config,actor,grant){
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const row=(await db.query('select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=$1 for update',[actor.id])).rows[0]
  if(Number(row?.possible_expires_at_ms)!==grant.expiresAtMs)return false
  const now=await clock(db)
  if(!Number.isSafeInteger(now)||now>=grant.expiresAtMs)return false
  const result=await settleTrustedFreeCoachingTime(db,grant.operationId,grant.protocolId,0)
  if(!['settled','replayed'].includes(result))return false
  await db.query('update app_private.coaching_direct_live_windows set possible_expires_at_ms=$2 where account_id=$1 and possible_expires_at_ms=$3',[actor.id,now,grant.expiresAtMs])
  return true
 })
}

export async function prepareOwnerNativeDirectToken(request,config,program){
 requireSameOrigin(request,config)
 const auth=createRequestAuth(request,config),actor=await auth.verified()
 if(!practitionerEmailAllowed(actor)||actor?.claims?.sub!==actor?.id)throw new AppError('NATIVE_TOKEN_OWNER_REQUIRED',403)
 if(!sharedFreeCoachingAllowanceEnabled(config))throw unavailable()
 const body=await readBody(request,1024)
 let selection
 try{selection=readAntiStressNativeEntry(JSON.stringify(body),actor.id,program)}
 catch{throw new AppError('NATIVE_TOKEN_CONSENT_REQUIRED',400)}
 // No token and no rate/DB operation until the signed-in owner, exact
 // nonpersonal consent, current region, model and existing Free flag pass.
 const project=authorizeNativeOwnerDirectFreeProject({env:process.env,country:acquaintanceCountry(request),program,owner:actor.id,signal:request.signal})
 const keyKind=project.apiKey.startsWith('AQ.')?'authorization':project.apiKey.startsWith('AIza')?'standard':'other'
 const quota=geminiLiveTokenQuota(actor.id,{ownerTrial:true})
 // The attestation is single-use and expires in 30 seconds. The DB transaction
 // must complete within it, otherwise it rolls back before provider work.
 const maxSeconds=geminiOwnerPracticeWindow(program,selection.courseSessionId)
 const grant=await reserve(config,actor,project,program,maxSeconds)
 // BUSY is rejected under the account lock before charging an attempt.
 // No provider call has occurred yet; retire only this unused reservation.
 try{
  await consumeRate(config,{op:'anti-stress-native-upgrade',actor:actor.id},12,3600)
  await consumeRateBatch(config,quota.attempts)
 }catch(error){
  await retireRejected(config,actor,grant).catch(()=>{})
  throw error
 }
 let token
 try{
  const mintNow=Date.now()
  const mintExpiry=ownerNativeMintDeadline(grant,maxSeconds,mintNow)
  token=await issueOwnerNativeDirectToken(project,selection,program,mintExpiry,{
   // Incident #6273: restore the original tool-free native Free handshake.
   // Keep the experimental Director implementation for isolated testing; do
   // not admit its provider tool until real Free handshake acceptance.
   now:mintNow,enableTurnDirector:false,signal:AbortSignal.any([request.signal,AbortSignal.timeout(12000)])
  })
 }catch(error){
  if(error?.definitive===true&&definitiveCodes.has(error.message)){
   await retireRejected(config,actor,grant).catch(()=>{})
  }
  const code=definitiveCodes.has(error?.message)||ambiguousCodes.has(error?.message)?error.message:'NATIVE_TOKEN_UNAVAILABLE'
  // Fixed category and actual HTTP status only (0 = none observed).
  const status=Number.isInteger(error?.providerStatus)&&error.providerStatus>=100&&error.providerStatus<=599?error.providerStatus:0
  console.warn('HH_OWNER_NATIVE_TOKEN_MINT',code,status,keyKind,ownerNativeSetupReason(error?.setupReason)||'none')
  throw new AppError(code,code==='NATIVE_TOKEN_QUOTA'?429:503)
 }
 // A provider-issued credential counts even if delivery subsequently fails.
 await consumeRateBatch(config,quota.successful)
 console.info('HH_OWNER_NATIVE_TOKEN_MINT_OK',keyKind)
 const expressReview=issueExpressReviewGrant({owner:actor.id,program,selection,country:acquaintanceCountry(request),expiresAtMs:token.expiresAtMs})
 return {auth,token:expressReview?{...token,expressReview}:token}
}
