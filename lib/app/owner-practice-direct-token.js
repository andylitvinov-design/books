import 'server-only'
import {randomUUID} from 'node:crypto'
import {requireSameOrigin} from './config.js'
import {createRequestAuth} from './session.js'
import {readBody} from './http.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {readAntiStressNativeEntry} from '../coaching/anti-stress-free-native.mjs'
import {authorizeNativeOwnerDirectFreeProject,consumeNativeOwnerDirectAdmission} from '../coaching/gemini-unbilled-project.mjs'
import {ownerPracticeSeconds,issueOwnerPracticeToken} from '../coaching/owner-practice-direct-token.mjs'
import {geminiLiveTokenQuota} from '../coaching/gemini-live-quota.mjs'
import {sharedFreeCoachingAllowanceEnabled,reserveTrustedFreeCoachingTime,settleTrustedFreeCoachingTime,directCoachingWindowActive} from './coaching-free-day-quota.js'
import {lockCourseOwner} from './course-access.js'
import {transaction,consumeRate,consumeRateBatch} from './database.js'
import {AppError} from '../assessments/contracts.js'

// Full reservation stays charged until expiry unless the provider definitely
// rejected issuance. Direct browser time is never recorded as verified course
// completion or used to refund a potentially active credential.
export async function prepareOwnerPracticeToken(request,config){
 requireSameOrigin(request,config)
 const auth=createRequestAuth(request,config),actor=await auth.verified()
 if(!actor?.id||actor.claims?.sub!==actor.id||!practitionerEmailAllowed(actor))throw new AppError('OWNER_REQUIRED',403)
 if(!sharedFreeCoachingAllowanceEnabled(config))throw new AppError('COACHING_FREE_DAY_UNAVAILABLE',503)
 const body=await readBody(request,1024),{program,...entry}=body
 const maxSeconds=ownerPracticeSeconds(program)
 let selection
 try{if(!maxSeconds)throw Error();selection=readAntiStressNativeEntry(JSON.stringify(entry),actor.id,program)}
 catch{throw new AppError('GEMINI_LIVE_REQUEST_INVALID',400)}
 const country=acquaintanceCountry(request),signal=AbortSignal.any([request.signal,AbortSignal.timeout(12000)])
 let project
 try{project=authorizeNativeOwnerDirectFreeProject({env:process.env,country,program,owner:actor.id,signal})}
 catch{throw new AppError('GEMINI_LIVE_UNAVAILABLE',503)}
 const proof=consumeNativeOwnerDirectAdmission(project,{owner:actor.id,program})
 if(!proof)throw new AppError('GEMINI_LIVE_UNAVAILABLE',503)
 const quota=geminiLiveTokenQuota(actor.id,{ownerTrial:true})
 await consumeRate(config,{op:'anti-stress-native-upgrade',actor:actor.id},12,3600)
 await consumeRateBatch(config,quota.attempts)
 const operationId=randomUUID(),protocolId=randomUUID()
 const lease=await transaction(config,actor,async db=>{
   await lockCourseOwner(db,actor)
   const now=Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0]?.now_ms)
   if(!Number.isSafeInteger(now)||now>=proof.expiresAtMs||signal.aborted)throw new AppError('GEMINI_LIVE_UNAVAILABLE',503)
   if(await directCoachingWindowActive(db,actor,now))throw new AppError('COACHING_FREE_DAILY_BUSY',409)
   const old=(await db.query('select possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
   if(old){
    const expires=Number(old.possible_expires_at_ms),closed=old.provider_closed_at_ms===null?expires:Number(old.provider_closed_at_ms)
    if(!Number.isSafeInteger(expires)||!Number.isSafeInteger(closed)||Math.min(expires,closed)>now)throw new AppError('COACHING_FREE_DAILY_BUSY',409)
   }
   const reserved=await reserveTrustedFreeCoachingTime(db,operationId,protocolId,maxSeconds,{withReservation:true})
   const newSessionExpiresAtMs=Math.min(now+45000,reserved.expiresAtMs,proof.expiresAtMs)
   if(Date.now()>=newSessionExpiresAtMs||reserved.expiresAtMs-now>maxSeconds*1000+1000||signal.aborted)throw new AppError('GEMINI_LIVE_UNAVAILABLE',503)
   const write=await db.query('insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms) values($1,$2) on conflict(account_id) do update set possible_expires_at_ms=excluded.possible_expires_at_ms where coaching_direct_live_windows.possible_expires_at_ms<=$3 returning possible_expires_at_ms',[actor.id,reserved.expiresAtMs,now])
   if(write.rows.length!==1||Number(write.rows[0].possible_expires_at_ms)!==reserved.expiresAtMs)throw new AppError('COACHING_FREE_DAILY_BUSY',409)
   return {...reserved,newSessionExpiresAtMs}
 })
 let token
 try{token=await issueOwnerPracticeToken(project,selection,program,{expiresAtMs:lease.expiresAtMs,newSessionExpiresAtMs:lease.newSessionExpiresAtMs,signal})}
 catch(error){
   // A definite HTTP refusal creates no credential. Never refund a transport
   // failure, 5xx, malformed successful response or an uncertain outcome.
   const status={GEMINI_LIVE_RATE_LIMIT:429,GEMINI_LIVE_AUTH_FAILURE:503,GEMINI_LIVE_PROVIDER_BAD_REQUEST:503,GEMINI_LIVE_PROVIDER_MODEL_UNAVAILABLE:503,GEMINI_LIVE_PROVIDER_UNAVAILABLE:503}
   const code=Object.hasOwn(status,error?.message)?error.message:'GEMINI_LIVE_TOKEN_UNAVAILABLE'
   if(['GEMINI_LIVE_RATE_LIMIT','GEMINI_LIVE_AUTH_FAILURE','GEMINI_LIVE_PROVIDER_BAD_REQUEST','GEMINI_LIVE_PROVIDER_MODEL_UNAVAILABLE'].includes(code)){
    await transaction(config,actor,async db=>{
     await lockCourseOwner(db,actor)
     const result=await settleTrustedFreeCoachingTime(db,operationId,protocolId,0)
     if(result==='settled'||result==='replayed')await db.query('update app_private.coaching_direct_live_windows set possible_expires_at_ms=0 where account_id=$1 and possible_expires_at_ms=$2',[actor.id,lease.expiresAtMs])
    }).catch(()=>{})
   }
   throw new AppError(code,status[code]||503)
 }
 await consumeRateBatch(config,quota.successful)
 return {auth,token}
}
