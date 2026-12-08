import 'server-only'
import {AppError} from '../assessments/contracts.js'
import {isMyCoachProtocolId} from '../personal-coaching/protocol-archive.mjs'
import {transaction} from './database.js'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {lockCourseOwner} from './course-access.js'
import {nativeVoiceWindowSnapshot} from '../coaching/native-voice-window.mjs'
import {COACHING_FREE_DAILY_SECONDS} from '../coaching/coaching-allowance-presentation.mjs'
const invalid=()=>new AppError('COACHING_FREE_DAY_INVALID',400)
const limit=()=>new AppError('COACHING_FREE_DAILY_LIMIT',409)
const unavailable=()=>new AppError('COACHING_FREE_DAY_UNAVAILABLE',503)
// Only verified eligible Gemini Live Free adapters may use this ledger.
// Explicit deployment opt-in remains required. Every live caller must also
// verify its actual Free project and commit its owner reservation before egress.
export const sharedFreeCoachingAllowanceEnabled=(_config,env=process.env)=>
 env.HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED==='true'
export async function readTrustedFreeCoachingAllowance(config,actor){
 if(!actor?.id)throw new AppError('SIGN_IN_REQUIRED',401)
 return transaction(config,actor,async db=>{
  if(verifiedCoachingQuotaOwner(actor)){
   const active=(await db.query('select app_private.account_active() as active')).rows[0]?.active
   if(active!==true)throw new AppError('ACCOUNT_UNAVAILABLE',403)
   return {accountId:actor.id,available:true,unlimited:true,remainingSeconds:null}
  }
  const row=(await db.query(`select allowance.remaining_seconds,allowance.reset_at,allowance.busy,
   app_private.coaching_free_allowance_timezone() as timezone
   from app_private.read_coaching_free_allowance() allowance`)).rows[0]
  const remainingSeconds=row?.remaining_seconds,resetMs=Date.parse(row?.reset_at)
  if(!Number.isInteger(remainingSeconds)||remainingSeconds<0||remainingSeconds>COACHING_FREE_DAILY_SECONDS||
    !Number.isFinite(resetMs)||typeof row.busy!=='boolean'||
    typeof row.timezone!=='string'||!row.timezone)throw unavailable()
  return {accountId:actor.id,available:true,remainingSeconds,resetAt:new Date(resetMs).toISOString(),timezone:row.timezone,busy:row.busy}
 })
}
// Owner-scoped read-only snapshot, never an admission or settlement.
export async function readTrustedVoiceWindow(config,actor){
 if(!actor?.id)throw new AppError('SIGN_IN_REQUIRED',401)
 return transaction(config,actor,async db=>{
  const row=(await db.query(`select floor(extract(epoch from statement_timestamp())*1000)::bigint as now_ms,
   (select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=$1) as direct_ms,
   (select least(possible_expires_at_ms,coalesce(provider_closed_at_ms,possible_expires_at_ms))
    from app_private.clarity_live_credential_windows where account_id=$1) as relay_ms,
   (select floor(extract(epoch from max(expires_at))*1000)::bigint
    from app_private.coaching_free_allowance_leases where account_id=$1 and verified_seconds is null
    and expires_at>statement_timestamp()) as allowance_ms`,[actor.id])).rows[0]
  return nativeVoiceWindowSnapshot(Number(row?.now_ms),[row?.direct_ms,row?.relay_ms,row?.allowance_ms])
 })
}
const date=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00.000Z'))&&new Date(value+'T00:00:00.000Z').toISOString().slice(0,10)===value
// Called in the same account transaction that creates the provider window.
export async function reserveTrustedFreeCoachingTime(db,leaseId,protocolId,maxSeconds,{withRemaining=false,withReservation=false,withSnapshot=false,startDelaySeconds=0}={}){
 if(!isMyCoachProtocolId(leaseId)||!isMyCoachProtocolId(protocolId)||!Number.isInteger(maxSeconds)||maxSeconds<1||maxSeconds>COACHING_FREE_DAILY_SECONDS||
   !Number.isInteger(startDelaySeconds)||startDelaySeconds<0||startDelaySeconds>86399||(withSnapshot&&!withReservation))throw invalid()
 const delayed=startDelaySeconds>0
 const row=(await db.query(`select result,reserved_seconds,remaining_seconds,floor(extract(epoch from expires_at)*1000)::bigint as expires_ms${withSnapshot?',floor(extract(epoch from reset_at)*1000)::bigint as reset_ms,app_private.coaching_free_allowance_timezone() as timezone':''}
  from app_private.reserve_coaching_free_allowance(${delayed?'$1,$2,$3,$4':'$1,$2,$3'})`,
  delayed?[leaseId,protocolId,maxSeconds,startDelaySeconds]:[leaseId,protocolId,maxSeconds])).rows[0]
 if(row?.result==='exhausted')throw limit()
 if(row?.result==='busy')throw new AppError('COACHING_FREE_DAILY_BUSY',409)
 const expires=Number(row?.expires_ms)
 if(row?.result!=='reserved'||!Number.isSafeInteger(expires)||expires<=0)throw unavailable()
 if(!withRemaining&&!withReservation)return expires
 const remainingSeconds=row.remaining_seconds
 if(!Number.isInteger(remainingSeconds)||remainingSeconds<0||remainingSeconds>COACHING_FREE_DAILY_SECONDS)throw unavailable()
 if(!withReservation)return {expiresAtMs:expires,remainingSeconds}
 const reservedSeconds=row.reserved_seconds
 if(!Number.isInteger(reservedSeconds)||reservedSeconds<1||reservedSeconds>maxSeconds)throw unavailable()
 const reservation={expiresAtMs:expires,remainingSeconds,reservedSeconds,startDelaySeconds}
 if(!withSnapshot)return reservation
 const resetMs=Number(row.reset_ms)
 if(!Number.isSafeInteger(resetMs)||resetMs<=0||remainingSeconds+reservedSeconds>COACHING_FREE_DAILY_SECONDS||
  typeof row.timezone!=='string'||!row.timezone||row.timezone.length>100)throw unavailable()
 try{new Intl.DateTimeFormat('en',{timeZone:row.timezone})}catch{throw unavailable()}
 return {...reservation,resetAt:new Date(resetMs).toISOString(),timezone:row.timezone}
}
// The verified owner retains a bounded provider credential and audit lease,
// but is never denied because the ordinary daily pool is exhausted. Existing
// RLS and the account lock remain in force. No browser-selected bypass.
export async function reserveUnlimitedOwnerCoachingTime(db,actor,leaseId,protocolId,maxSeconds,{startDelaySeconds=0}={}){
 if(!verifiedCoachingQuotaOwner(actor))throw new AppError('ACCESS_DENIED',403)
 if(!isMyCoachProtocolId(leaseId)||!isMyCoachProtocolId(protocolId)||!Number.isInteger(maxSeconds)||maxSeconds<1||maxSeconds>COACHING_FREE_DAILY_SECONDS||
  !Number.isInteger(startDelaySeconds)||startDelaySeconds<0||startDelaySeconds>86399)throw invalid()
 await lockCourseOwner(db,actor)
 const state=(await db.query(`select clock_timestamp() as now_at, app_private.coaching_free_allowance_timezone() as timezone,
  exists(select 1 from app_private.coaching_free_allowance_leases where account_id=$1 and verified_seconds is null and expires_at>clock_timestamp()) as busy`,[actor.id])).rows[0]
 if(state?.busy===true)throw new AppError('COACHING_FREE_DAILY_BUSY',409)
 if(state?.busy!==false||!state.timezone||!Number.isFinite(Date.parse(state.now_at)))throw unavailable()
 // Existing direct and private relay windows still prevent overlapping provider connections.
 const now=Date.parse(state.now_at)
 if(await directCoachingWindowActive(db,actor,now))throw new AppError('COACHING_FREE_DAILY_BUSY',409)
 const relay=(await db.query('select possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
 if(relay){
  const expiry=Number(relay.possible_expires_at_ms),closed=relay.provider_closed_at_ms===null?expiry:Number(relay.provider_closed_at_ms)
  if(!Number.isSafeInteger(expiry)||!Number.isSafeInteger(closed)||Math.min(expiry,closed)>now)throw new AppError('COACHING_FREE_DAILY_BUSY',409)
 }
 await db.query('insert into app_private.coaching_free_allowance_accounts(account_id,timezone) values($1,$2) on conflict(account_id) do nothing',[actor.id,state.timezone])
 const row=(await db.query(`insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,start_delay_seconds)
  values($1,$2,$3,($4::timestamptz at time zone $5)::date,$4::timestamptz,$4::timestamptz+($6::integer+$7::integer)*interval '1 second',$6,$7)
  returning floor(extract(epoch from expires_at)*1000)::bigint as expires_ms,reserved_seconds`,
  [actor.id,leaseId,protocolId,state.now_at,state.timezone,maxSeconds,startDelaySeconds])).rows[0]
 const expiresAtMs=Number(row?.expires_ms)
 if(!Number.isSafeInteger(expiresAtMs)||expiresAtMs<=now||row?.reserved_seconds!==maxSeconds)throw unavailable()
 return {expiresAtMs,reservedSeconds:maxSeconds,startDelaySeconds,unlimited:true}
}
export async function settleTrustedFreeCoachingTime(db,leaseId,protocolId,elapsedMs,{observedEndMs=null}={}){
 if(!isMyCoachProtocolId(leaseId)||!isMyCoachProtocolId(protocolId)||!Number.isSafeInteger(elapsedMs)||elapsedMs<0||
   (observedEndMs!==null&&(!Number.isSafeInteger(observedEndMs)||observedEndMs<=0)))throw invalid()
 const observed=observedEndMs!==null
 const row=(await db.query(observed?
  'select app_private.settle_coaching_free_allowance($1,$2,$3,to_timestamp($4::double precision/1000)) as result':
  'select app_private.settle_coaching_free_allowance($1,$2,$3) as result',
  observed?[leaseId,protocolId,Math.ceil(elapsedMs/1000),observedEndMs]:[leaseId,protocolId,Math.ceil(elapsedMs/1000)])).rows[0]
 if(!['settled','replayed','expired'].includes(row?.result))throw unavailable()
 return row.result
}
export async function hasTrustedFreeCoachingWindow(db,actor,leaseId,protocolId,requiredExpiryMs){
 const quota=(await db.query(`select floor(extract(epoch from expires_at)*1000)::bigint as expires_ms,verified_seconds
  from app_private.coaching_free_allowance_leases where account_id=$1 and operation_id=$2 and protocol_id=$3`,
 [actor.id,leaseId,protocolId])).rows[0]
 const expiry=Number(quota?.expires_ms)
 return quota?.verified_seconds===null&&Number.isSafeInteger(expiry)&&expiry>=requiredExpiryMs
}
export async function directCoachingWindowActive(db,actor,now){
 const row=(await db.query('select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=$1 for update',[actor.id])).rows[0]
 return Boolean(row&&(!Number.isSafeInteger(Number(row.possible_expires_at_ms))||Number(row.possible_expires_at_ms)>now))
}
// Backward-compatible HTTP adapter. Text and other providers are outside the
// Gemini Live Free allowance even when its daily balance is exhausted.
// Their existing consent, provider request caps and deadlines remain upstream.
export async function runTrustedFreeCoachingRequest(_config,_actor,_protocolId,work,{signal}={}){
 signal?.throwIfAborted()
 const result=await work(signal)
 signal?.throwIfAborted()
 return result
}
// Read-only preflight before spending a provider credential. A successful
// preflight is NOT a daily claim: the trusted begin transaction must still
// claim the day atomically with the server clock write.
export async function assertFreeCoachingDayAvailable(db,actor,{calendarDay,protocolId}={}){
 if(!actor?.id||!date(calendarDay)||!isMyCoachProtocolId(protocolId))throw invalid()
 if(verifiedCoachingQuotaOwner(actor))return true
 const rows=(await db.query('select protocol_id from app_private.coaching_free_session_days where account_id=$1 and calendar_day=$2::date',[actor.id,calendarDay])).rows
 if(rows.length>1)throw unavailable()
 if(rows.length===1&&String(rows[0].protocol_id).toLowerCase()!==protocolId.toLowerCase())throw limit()
 return true
}
// INTERNAL ONLY: all free coaching transports must call this from their
// authenticated server observation/consent transaction. No public POST.
// A day is immutable, keyed only by owner and UTC date, never by persona,
// provider, device or course. The same protocol may continue without charge.
export async function claimTrustedFreeCoachingDays(db,actor,claims){
 if(!actor?.id||!Array.isArray(claims)||claims.length>4||claims.some(c=>!c||!date(c.calendarDay)||!isMyCoachProtocolId(c.protocolId)))throw invalid()
 if(verifiedCoachingQuotaOwner(actor))return
 const seen=new Map()
 for(const claim of claims){
  const protocolId=claim.protocolId.toLowerCase()
  if(seen.has(claim.calendarDay)&&seen.get(claim.calendarDay)!==protocolId)throw limit()
  seen.set(claim.calendarDay,protocolId)
 }
 // Deterministic ordering prevents opposite-order multi-day row locks.
 for(const [calendarDay,protocolId] of [...seen].sort(([a],[b])=>a.localeCompare(b))){
  const values=[actor.id,calendarDay,protocolId]
  const inserted=(await db.query('insert into app_private.coaching_free_session_days(account_id,calendar_day,protocol_id) values($1,$2::date,$3::uuid) on conflict(account_id,calendar_day) do nothing returning protocol_id',values)).rows
  if(inserted.length===1){
   if(String(inserted[0].protocol_id).toLowerCase()!==protocolId)throw unavailable()
   continue
  }
  if(inserted.length!==0)throw unavailable()
  const rows=(await db.query('select protocol_id from app_private.coaching_free_session_days where account_id=$1 and calendar_day=$2::date',[actor.id,calendarDay])).rows
  if(rows.length!==1)throw unavailable()
  if(String(rows[0].protocol_id).toLowerCase()!==protocolId)throw limit()
 }
}
