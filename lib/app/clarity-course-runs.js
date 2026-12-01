import 'server-only'
import {randomUUID} from 'node:crypto'
import {transaction} from './database.js'
import {seal,openSealed,operationHash} from './crypto.js'
import {AppError} from '../assessments/contracts.js'
import {bindClarityRunTemplates} from './clarity-protocol-templates.js'
import {lockCourseOwner} from './course-access.js'
import {readVerifiedClarityRepeatPayment} from './clarity-repeat-payment.js'
import {claimTrustedFreeCoachingDays,assertFreeCoachingDayAvailable,reserveTrustedFreeCoachingTime,settleTrustedFreeCoachingTime,hasTrustedFreeCoachingWindow,directCoachingWindowActive} from './coaching-free-day-quota.js'
import {clarityClockNewDailyClaims} from '../coaching/clarity-course-clock.mjs'
import {GEMINI_DIRECT_SESSION_MAX_MS} from '../coaching/gemini-live-transport.mjs'
import {isClarityRunId,createClarityRun,validateClarityRun,beginFreeClarityRun,advanceClarityRun,clarityRunSummary,clarityRunResumeMetadata,clarityRelayVisitMetadata,expireClarityRunObservation,clarityRunCredentialWindow,assertClarityCredentialEvent} from '../coaching/clarity-course-runs.mjs'
// Separate release gate for run/clock writes, token grants and payment
// acceptance. Owner content uses the existing encrypted draft/archive writer.
const TRUSTED_RUN_ADAPTER_READY=false
const VERIFIED_CHECKOUT_ADAPTER_READY=false
export const clarityRunStorageEnabled=()=>TRUSTED_RUN_ADAPTER_READY&&process.env.HH_CLARITY_RUNS_ENABLED==='true'
const unavailable=()=>new AppError('CLARITY_RUN_UNAVAILABLE',503)
const conflict=()=>new AppError('CLARITY_RUN_CONFLICT',409)
const notFound=()=>new AppError('CLARITY_RUN_NOT_FOUND',404)
const requireEnabled=()=>{if(!clarityRunStorageEnabled())throw unavailable()}
// Legacy Daybooks can exist on installations predating the run ledger.
// A partially migrated schema or a failed query cannot establish an empty catalog.
export async function clarityRunTablesPresent(db){
 const {rows:[tables]}=await db.query(`select to_regclass('app_private.clarity_course_runs') is not null as runs,
  to_regclass('app_private.clarity_course_run_sessions') is not null as sessions`)
 if(typeof tables?.runs!=='boolean'||tables.runs!==tables.sessions)throw unavailable()
 return tables.runs
}
const context=(actor,id)=>({accountId:actor.id,recordId:id,field:'clarity.course.run'})
function decode(row,actor,config){
 if(!row)return null
 try{
  const run=validateClarityRun(openSealed(row.payload_ciphertext,context(actor,row.id),config))
  if(run.id!==row.id||run.ordinal!==row.ordinal||run.access!==row.access||run.clock.revision!==Number(row.revision))throw Error('binding')
  return run
 }catch{throw unavailable()}
}
const columns='id,ordinal,access,revision,payload_ciphertext'
async function read(db,actor,config,id,lock=false){
 if(!isClarityRunId(id))throw notFound()
 const row=(await db.query('select '+columns+' from app_private.clarity_course_runs where account_id=$1 and id=$2'+(lock?' for update':''),[actor.id,id])).rows[0]
 const run=decode(row,actor,config)
 if(!run)throw notFound()
 return bindClarityRunTemplates(db,run,{archived:true})
}
// A bound, never-started day is distinct from restoring an existing draft.
// Previous logical days must be completed AND have a reviewed archive.
async function canStartBoundDay(db,actor,run,day){
 const current=run.clock.days.find(d=>d.status!=='time_limit')
 if(!current||current.day!==day||current.status!=='not_started'||current.elapsedMs!==0)return false
 for(let i=0;i<day-1;i++){
  const prior=(await db.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[actor.id,run.protocolIds[i]])).rows
  if(prior.length!==1||prior[0].protocol_id!==run.protocolIds[i])return false
 }
 const protocolId=run.protocolIds[day-1]
 const archived=(await db.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[actor.id,protocolId])).rows
 const draft=(await db.query('select protocol_id from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[actor.id,protocolId])).rows
 return archived.length===0&&draft.length===0
}
export async function readClarityBoundStart(db,actor,config,runId,day){
 if(!isClarityRunId(runId)||![1,2,3].includes(day))throw conflict()
 const run=await read(db,actor,config,runId)
 const binding=await readClarityRunBinding(db,actor,run.protocolIds[day-1])
 if(binding.courseRunId!==run.id||binding.day!==day)throw conflict()
 if(!await canStartBoundDay(db,actor,run,day))return null
 if(run.access==='free'){
  const {rows:[quota]}=await db.query(`select to_regprocedure('app_private.read_coaching_free_allowance()') is not null as available,
   to_regclass('app_private.coaching_free_allowance_accounts') is not null or
   to_regclass('app_private.coaching_free_allowance_leases') is not null as installed`)
  if(quota.available){
   const balance=(await db.query('select * from app_private.read_coaching_free_allowance()')).rows[0]
   if(balance?.busy!==false||!Number.isInteger(balance.remaining_seconds)||balance.remaining_seconds<=0)return null
  }else{
   if(quota.installed||run.clock.dailyPolicy==='shared_allowance')throw unavailable()
   try{await assertFreeCoachingDayAvailable(db,actor,{calendarDay:new Date(await serverStamp(db)).toISOString().slice(0,10),protocolId:run.protocolIds[day-1]})}
   catch(error){if(error?.code==='COACHING_FREE_DAILY_LIMIT')return null;throw error}
  }
 }
 return {courseRunId:run.id,day,protocolId:run.protocolIds[day-1],...(run.protocolTemplates?{protocolTemplate:run.protocolTemplates[day-1]}:{}),...(run.dialogueRelease?{dialogueRelease:run.dialogueRelease}:{})}
}
export async function readClarityRun(config,actor,id){
 return transaction(config,actor,async db=>{
  if(!await clarityRunTablesPresent(db))throw unavailable()
  return read(db,actor,config,id)
 })
}
// Internal relay selection after a real document loss. An abandoned active
// segment is recoverable only after the exact server-held credential has
// certainly expired or closed. A browser request cannot provide this proof.
// Reservation independently rechecks the account lease under lock.
export async function readClarityRunForRelay(config,actor,id){
 requireEnabled()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const before=await read(db,actor,config,id,true)
  const active=before.clock.days.find(d=>d.status==='active')
  if(!active)return before
  const segment=active.segments.at(-1)
  const row=(await db.query('select lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
  const now=await serverStamp(db)
  if(!row||row.lease_id!==segment.connectionId||row.course_run_id!==id||
    Number(row.course_day)!==active.day||row.protocol_id!==active.protocolId)throw conflict()
  const reserved=Number(row.reserved_at_ms),expires=Number(row.possible_expires_at_ms)
  const closed=row.provider_closed_at_ms==null?expires:Number(row.provider_closed_at_ms)
  if(!Number.isSafeInteger(now)||!Number.isSafeInteger(reserved)||!Number.isSafeInteger(expires)||
    !Number.isSafeInteger(closed)||reserved>segment.startedAt||expires<=reserved||
    Math.min(closed,expires)<segment.observedAt||Math.min(closed,expires)>now)throw conflict()
  let after
  try{after=expireClarityRunObservation(before,now)}catch{throw conflict()}
  if(after!==before)await writeClock(db,actor,config,before,after)
  return after
 })
}
export async function listClarityRuns(config,actor,{before=null,optionalSchema=false}={}){
 if(before!==null&&(!Number.isSafeInteger(before)||before<1))throw new AppError('CLARITY_RUN_CURSOR_INVALID',400)
 return transaction(config,actor,async db=>{
  if(!await clarityRunTablesPresent(db)){
   if(optionalSchema)return null
   throw unavailable()
  }
  const rows=(await db.query('select '+columns+' from app_private.clarity_course_runs where account_id=$1'+(before===null?'':' and ordinal<$2')+' order by ordinal desc limit 21',before===null?[actor.id]:[actor.id,before])).rows
  const runs=rows.slice(0,20).map(row=>clarityRunSummary(decode(row,actor,config)))
  return {runs,hasMore:rows.length>20,nextCursor:rows.length>20?runs.at(-1).ordinal:null}
 })
}
async function insert(db,actor,config,run,paymentKey=null){
 const result=await db.query('insert into app_private.clarity_course_runs(account_id,id,ordinal,access,revision,payload_ciphertext,payment_key) values($1,$2,$3,$4,$5,$6,$7) returning id',[actor.id,run.id,run.ordinal,run.access,run.clock.revision,seal(run,context(actor,run.id),config),paymentKey])
 if(result.rows.length!==1)throw conflict()
 for(const [i,protocolId] of run.protocolIds.entries())
  await db.query('insert into app_private.clarity_course_run_sessions(account_id,course_run_id,course_day,protocol_id) values($1,$2,$3,$4)',[actor.id,run.id,i+1,protocolId])
}
async function ensureNoOtherActive(db,actor,config,id){
 // Account lock serializes all run writers. A second purchased course can be
 // READY while the old one is active; simultaneous live calls are disallowed.
 const rows=(await db.query('select '+columns+' from app_private.clarity_course_runs where account_id=$1 and id<>$2 and live_active=true',[actor.id,id])).rows
 for(const row of rows)if(decode(row,actor,config).clock.days.some(day=>day.status==='active'))throw conflict()
 if(rows.length)throw unavailable()
 const therapyTable=(await db.query("select to_regclass('app_private.anti_stress_runs') as table_name")).rows[0]?.table_name
 if(therapyTable&&(await db.query('select id from app_private.anti_stress_runs where account_id=$1 and live_active=true limit 1',[actor.id])).rows.length)throw conflict()
}
async function writeClock(db,actor,config,before,after){
 if(after.dialogueRelease!==before.dialogueRelease)throw conflict()
 const updated=(await db.query('update app_private.clarity_course_runs set revision=$3,payload_ciphertext=$4,live_active=$5,updated_at=now() where account_id=$1 and id=$2 and revision=$6 returning id',[actor.id,after.id,after.clock.revision,seal(after,context(actor,after.id),config),after.clock.days.some(d=>d.status==='active'),before.clock.revision])).rows
 if(updated.length!==1)throw conflict()
}
async function serverStamp(db){return Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0].now_ms)}
const directWindowTrackingEnabled=()=>process.env.HH_COACH_DIRECT_WINDOW_TRACKING_ENABLED==='true'
const DIRECT_LIVE_WINDOW_MS=21*60*1000
const busyCredential=()=>new AppError('CLARITY_CREDENTIAL_BUSY',409)
async function assertNoDirectLiveWindow(db,actor,now){
 if(await directCoachingWindowActive(db,actor,now))throw busyCredential()
}
// Both directions acquire the same account lock before recording any
// possible provider credential. Ordinary direct calls retain their existing
// per-provider quotas; we track their maximum expiry, not browser liveness.
export async function reserveOrdinaryGeminiWindowInTransaction(db,actor,{allowanceProtocolId}={}){
 await lockCourseOwner(db,actor)
 const now=await serverStamp(db)
 const relay=(await db.query('select possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
 if(relay){
  const expires=Number(relay.possible_expires_at_ms),closed=relay.provider_closed_at_ms==null?expires:Number(relay.provider_closed_at_ms)
  if(!Number.isSafeInteger(expires)||!Number.isSafeInteger(closed)||Math.min(expires,closed)>now)throw busyCredential()
 }
 const metered=allowanceProtocolId!==undefined
 const daily=metered?await reserveTrustedFreeCoachingTime(db,randomUUID(),allowanceProtocolId,GEMINI_DIRECT_SESSION_MAX_MS/1000,{withRemaining:true}):null
 const expiry=metered?Math.min(now+GEMINI_DIRECT_SESSION_MAX_MS,daily.expiresAtMs):now+DIRECT_LIVE_WINDOW_MS
 if(!Number.isSafeInteger(expiry))throw unavailable()
 const row=(await db.query('insert into app_private.coaching_direct_live_windows(account_id,possible_expires_at_ms) values($1,$2) on conflict(account_id) do update set possible_expires_at_ms=greatest(coaching_direct_live_windows.possible_expires_at_ms,excluded.possible_expires_at_ms) returning possible_expires_at_ms',[actor.id,expiry])).rows[0]
 if(!row||Number(row.possible_expires_at_ms)<expiry)throw unavailable()
 // Mint from this exact database timestamp, never a later one.
 return metered?{reservedAtMs:now,expiresAtMs:expiry,dailyAllowanceEnds:daily.remainingSeconds===0}:now
}
export async function reserveOrdinaryGeminiLiveWindow(config,actor){
 if(!directWindowTrackingEnabled())return Date.now()
 return transaction(config,actor,db=>reserveOrdinaryGeminiWindowInTransaction(db,actor))
}

// Internal only. The caller supplies a server-read run or a server-allocated
// first-run candidate; no credential or consent is created by this function.
// Holding the account row lock across lookup and CAS serializes devices and
// coaches. Keep the possible expiry even after an ambiguous provider failure:
// a token may have been issued despite a lost response. Never store the token.
export async function reserveClarityCredentialInTransaction(db,actor,run,{day,protocolId,sharedAllowance=false}){
 await lockCourseOwner(db,actor)
 const now=await serverStamp(db)
 await assertNoDirectLiveWindow(db,actor,now)
 const table='app_private.clarity_live_credential_windows'
 const old=(await db.query('select possible_expires_at_ms,provider_closed_at_ms from '+table+' where account_id=$1 for update',[actor.id])).rows[0]
 const previousCredentialExpiresAt=old?Math.min(Number(old.possible_expires_at_ms),old.provider_closed_at_ms==null?Infinity:Number(old.provider_closed_at_ms)):null
 let window
 try{window=clarityRunCredentialWindow(run,{day,protocolId,now,previousCredentialExpiresAt})}
 catch(error){throw new AppError(error?.message==='CLARITY_CREDENTIAL_BUSY'?'CLARITY_CREDENTIAL_BUSY':'CLARITY_RUN_CONFLICT',409)}
 // A different protocol may already own today's free slot. Reject before
 // reserving a credential or making a potentially chargeable network call.
 // Paid runs do not consume the free-day slot.
 const leaseId=randomUUID()
 let allowanceExpiresAtMs,remainingDailySeconds
 if(run.access==='free'){
  if(sharedAllowance){
   const daily=await reserveTrustedFreeCoachingTime(db,leaseId,protocolId,Math.floor((Date.parse(window.expiresAt)-now)/1000),{withRemaining:true})
   allowanceExpiresAtMs=daily.expiresAtMs;remainingDailySeconds=daily.remainingSeconds
   window=clarityRunCredentialWindow(run,{day,protocolId,now,previousCredentialExpiresAt,allowanceExpiresAtMs})
  }else await assertFreeCoachingDayAvailable(db,actor,{calendarDay:new Date(now).toISOString().slice(0,10),protocolId})
 }
 const possibleExpiresAt=Date.parse(window.expiresAt)
 const dailyAllowanceDeadlineAtMs=remainingDailySeconds===0&&allowanceExpiresAtMs<=possibleExpiresAt?allowanceExpiresAtMs:null
 const result=await db.query('insert into '+table+'(account_id,lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,program_kind) values($1,$2,$3,$4,$5,$6,$7,\'clarity\') on conflict(account_id) do update set lease_id=excluded.lease_id,course_run_id=excluded.course_run_id,course_day=excluded.course_day,protocol_id=excluded.protocol_id,reserved_at_ms=excluded.reserved_at_ms,possible_expires_at_ms=excluded.possible_expires_at_ms,provider_closed_at_ms=null,program_kind=excluded.program_kind where (clarity_live_credential_windows.possible_expires_at_ms<=excluded.reserved_at_ms or clarity_live_credential_windows.provider_closed_at_ms<=excluded.reserved_at_ms) returning lease_id',
 [actor.id,leaseId,run.id,day,protocolId,now,possibleExpiresAt])
 if(result.rows.length!==1||result.rows[0].lease_id!==leaseId)throw new AppError('CLARITY_CREDENTIAL_BUSY',409)
 // Internal mint adapter must pass this exact timestamp to the token helper;
 // it may shorten a window, never extend it from a later clock reading.
 return {leaseId,run,day,protocolId,now,previousCredentialExpiresAt,allowanceExpiresAtMs,dailyAllowanceDeadlineAtMs,...window}
}
export async function reserveClarityRunCredential(config,actor,{runId,day,protocolId,firstProtocolIds=null,dialogueRelease,expectedTemplateVersion},verifyRecovery){
 requireEnabled()
 if(!directWindowTrackingEnabled())throw unavailable()
 if(!isClarityRunId(runId)||!isClarityRunId(protocolId)||![1,2,3].includes(day))throw conflict()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  let run
  if(firstProtocolIds!==null){
   // Allocate the first candidate before invitation/consent, but never enroll
   // or claim a free day simply because a credential has been requested.
   if(day!==1||!Array.isArray(firstProtocolIds)||firstProtocolIds[0]!==protocolId)throw conflict()
   if((await db.query('select id from app_private.clarity_course_runs where account_id=$1 limit 1',[actor.id])).rows.length)throw conflict()
   try{run=createClarityRun({id:runId,ordinal:1,access:'free',protocolIds:firstProtocolIds,dialogueRelease,createdAt:await serverStamp(db)})}catch{throw conflict()}
  }else{
   run=await read(db,actor,config,runId,true)
   await verifyRecovery?.(db,run)
   if(dialogueRelease!==undefined&&dialogueRelease!==(run.dialogueRelease??null))throw conflict()
   if(run.clock.days[day-1]?.status==='not_started'&&!await canStartBoundDay(db,actor,run,day))throw conflict()
  }
  run=await bindClarityRunTemplates(db,run,{archived:firstProtocolIds===null,required:expectedTemplateVersion!==undefined})
  if(run.protocolTemplates?.[day-1]?.templateVersion!==expectedTemplateVersion)throw conflict()
  await ensureNoOtherActive(db,actor,config,run.id)
  return reserveClarityCredentialInTransaction(db,actor,run,{day,protocolId,sharedAllowance:true})
 })
}
// Internal relay only: the server-held one-use credential has completed setup,
// received the provider's normal close handshake, and durably stopped the
// matching segment. Never infer this from browser disconnect or a close call.
// Preserve the original expiry for audit and reject stale events after retirement.
export async function retireClarityCredentialInTransaction(db,actor,config,{leaseId,courseRunId,day,protocolId,sharedAllowance=false}={}){
 if(!isClarityRunId(leaseId)||!isClarityRunId(courseRunId)||!isClarityRunId(protocolId)||![1,2,3].includes(day))throw conflict()
 await lockCourseOwner(db,actor)
 const row=(await db.query('select lease_id,course_run_id,course_day,protocol_id,provider_closed_at_ms,program_kind from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
 if(!row||row.program_kind!=='clarity'||row.lease_id!==leaseId||row.course_run_id!==courseRunId||Number(row.course_day)!==day||row.protocol_id!==protocolId)return false
 const existing=(await db.query('select '+columns+' from app_private.clarity_course_runs where account_id=$1 and id=$2 for update',[actor.id,courseRunId])).rows[0]
 let elapsedMs=0
 if(existing){
  const run=decode(existing,actor,config)
  if(run.protocolIds[day-1]!==protocolId||run.clock.days.some(d=>d.status==='active'))throw conflict()
  elapsedMs=run.clock.days[day-1].segments.find(segment=>segment.connectionId===leaseId)?.elapsedMs??0
 }
 if(row.provider_closed_at_ms!==null)return true
 const closedAt=await serverStamp(db)
 const updated=await db.query('update app_private.clarity_live_credential_windows set provider_closed_at_ms=$3 where account_id=$1 and lease_id=$2 and provider_closed_at_ms is null returning lease_id',[actor.id,leaseId,closedAt])
 if(sharedAllowance&&updated.rows.length===1&&updated.rows[0].lease_id===leaseId)
  await settleTrustedFreeCoachingTime(db,leaseId,protocolId,elapsedMs)
 return updated.rows.length===1&&updated.rows[0].lease_id===leaseId
}
export async function retireClarityCredential(config,actor,binding){
 requireEnabled()
 return transaction(config,actor,db=>retireClarityCredentialInTransaction(db,actor,config,binding))
}
// Bind every real clock mutation to the exact durable owner-scoped possible
// credential. A newer lease cannot be used by an older connection callback.
// This is an additional interlock, never a replacement for provider evidence.
async function requireClarityCredentialEvent(db,actor,event,{sharedAllowance=false}={}){
 const row=(await db.query('select lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,provider_closed_at_ms,program_kind from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
 if(!row||row.provider_closed_at_ms!==null)throw conflict()
 if(row.program_kind!=='clarity')throw conflict()
 try{assertClarityCredentialEvent({leaseId:row.lease_id,courseRunId:row.course_run_id,
  day:Number(row.course_day),protocolId:row.protocol_id,reservedAtMs:Number(row.reserved_at_ms),
  possibleExpiresAtMs:Number(row.possible_expires_at_ms)},event)}catch{throw conflict()}
 if(sharedAllowance&&!await hasTrustedFreeCoachingWindow(db,actor,event.connectionId,event.protocolId,Number(row.possible_expires_at_ms)))throw conflict()
}
// No public POST. The trusted adapter must already have verified the actual
// connection and explicit consent before calling this seam. The shared day
// quota is then claimed inside the same database transaction as the run.
// Stable start identity is server-allocated before consent; retry must use it.
export async function startFirstClarityRun(config,actor,{id,protocolIds,event,dialogueRelease,protocolTemplates,sharedAllowance=false}){
 requireEnabled()
 if(!isClarityRunId(id)||!Array.isArray(protocolIds)||protocolIds.length!==3)throw conflict()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const row=(await db.query('select '+columns+' from app_private.clarity_course_runs where account_id=$1 and ordinal=1',[actor.id])).rows[0]
  if(row){
   const existing=decode(row,actor,config),first=existing.clock.days[0].segments[0]
   if(dialogueRelease!==undefined&&dialogueRelease!==existing.dialogueRelease)throw conflict()
   if(existing.id===id&&existing.protocolIds.every((p,i)=>p===protocolIds[i])&&event?.type==='begin'&&event.day===1&&event.courseRunId===id&&event.protocolId===protocolIds[0]&&first?.startedAt===event.atMs&&first?.consentTurnId===event?.consent?.turnId&&first?.connectionId===event?.connectionId&&first?.segmentId===event?.segmentId&&first?.coachId===event?.coachId){
    // A retry cannot create a different day claim or change the protocol.
    return clarityRunSummary(existing)
   }
   throw conflict()
  }
  // A paid-only or inconsistent archive never manufactures a replacement free course.
  if((await db.query('select id from app_private.clarity_course_runs where account_id=$1 limit 1',[actor.id])).rows.length)throw conflict()
  const now=await serverStamp(db)
  if(!Number.isSafeInteger(event?.atMs)||event.atMs>now||now-event.atMs>15000)throw conflict()
  await requireClarityCredentialEvent(db,actor,event,{sharedAllowance})
  let run
  try{run=beginFreeClarityRun({id,ordinal:1,access:'free',protocolIds,dialogueRelease,createdAt:event.atMs,sharedAllowance},event)}catch{throw conflict()}
  if(protocolTemplates)run={...run,protocolTemplates}
  run=await bindClarityRunTemplates(db,run)
  if(run.protocolTemplates&&!protocolTemplates)throw conflict()
  await ensureNoOtherActive(db,actor,config,id)
  await claimTrustedFreeCoachingDays(db,actor,clarityClockNewDailyClaims(null,run.clock))
  await insert(db,actor,config,run)
  await db.query('update app_private.clarity_course_runs set live_active=true where account_id=$1 and id=$2',[actor.id,id])
  return clarityRunSummary(run)
 })
}
// Never accept an order object or payment state from a caller. The canonical
// commerce read verifies exact owner, capture, SKU, amount and refund state.
// Keep the hard veto until checkout pricing/catalog and a same-transaction
// settlement/refund grant bridge are verified; separate transactions can race.
export async function createPaidClarityRunFromSettledOrder(config,actor,orderId){
 requireEnabled()
 if(!VERIFIED_CHECKOUT_ADAPTER_READY)throw unavailable()
 if(!isClarityRunId(orderId))throw conflict()
 const order=await readVerifiedClarityRepeatPayment(config,actor,orderId)
 const paymentKey=operationHash(['clarity-express-repeat',order.environment,order.id],config)
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const prior=(await db.query('select '+columns+' from app_private.clarity_course_runs where account_id=$1 and payment_key=$2',[actor.id,paymentKey])).rows[0]
  if(prior)return clarityRunSummary(decode(prior,actor,config))
  const last=(await db.query('select ordinal from app_private.clarity_course_runs where account_id=$1 order by ordinal desc limit 1',[actor.id])).rows[0]
  if(!last)throw conflict()
  const run=createClarityRun({id:randomUUID(),ordinal:last.ordinal+1,access:'paid',protocolIds:Array.from({length:3},()=>randomUUID()),createdAt:await serverStamp(db)})
  await insert(db,actor,config,await bindClarityRunTemplates(db,run),paymentKey)
  return clarityRunSummary(run)
 })
}
export async function applyTrustedClarityRunEvent(config,actor,event,options={}){
 const sharedAllowance=options.sharedAllowance===true
 const verifyRecovery=typeof options==='function'?options:options.verifyRecovery
 requireEnabled()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const before=await read(db,actor,config,event?.courseRunId,true)
  const now=await serverStamp(db)
  if(!Number.isSafeInteger(event.atMs)||event.atMs>now||now-event.atMs>15000)throw conflict()
  if((sharedAllowance&&before.access!=='free')||(!sharedAllowance&&before.clock.dailyPolicy==='shared_allowance'))throw conflict()
  await requireClarityCredentialEvent(db,actor,event,{sharedAllowance})
  if(event.type==='begin'){
   await verifyRecovery?.(db,before)
   // Recheck first entry under the same lock as the durable consent and
   // clock mutation. A prior reviewed archive may have been deleted after mint.
   if(before.clock.days[event.day-1]?.status==='not_started'&&!await canStartBoundDay(db,actor,before,event.day))throw conflict()
   await ensureNoOtherActive(db,actor,config,before.id)
  }
  let after
  const current=sharedAllowance?{...before,clock:{...before.clock,dailyPolicy:'shared_allowance'}}:before
  try{after=advanceClarityRun(current,event)}catch{throw conflict()}
  await claimTrustedFreeCoachingDays(db,actor,clarityClockNewDailyClaims(current.clock,after.clock))
  await writeClock(db,actor,config,before,after)
  return clarityRunSummary(after)
 })
}
// Internal recovery uses exactly the same owner-locked credential proof as
// relay entry. A missed observation alone never proves upstream closure.
export async function recoverExpiredClarityRun(config,actor,runId){
 return clarityRunSummary(await readClarityRunForRelay(config,actor,runId))
}
// A read receipt proves the owner and immutable logical session. Provider
// credentials and ledger changes still require the trusted write adapter.
export async function readClarityRunBinding(db,actor,protocolId){
 if(!isClarityRunId(protocolId))throw notFound()
 const row=(await db.query('select course_run_id,course_day from app_private.clarity_course_run_sessions where account_id=$1 and protocol_id=$2',[actor.id,protocolId])).rows[0]
 if(!row)throw notFound()
 return {courseRunId:row.course_run_id,day:row.course_day}
}

export async function excludeBoundClarityResults(config,actor,results){
 if(!results.length)return results
 return transaction(config,actor,async db=>{
  if(!await clarityRunTablesPresent(db))return results
  const {rows}=await db.query('select protocol_id from app_private.clarity_course_run_sessions where account_id=$1 and protocol_id=any($2::uuid[])',[actor.id,results.map(r=>r.id)])
  const bound=new Set(rows.map(r=>r.protocol_id))
  return results.filter(r=>!bound.has(r.id))
 })
}

// Read one owner-scoped page in one query. Validate each decrypted run and
// immutable session binding; don't expose ciphertext or the entire clock.
// Legacy installations may have no run ledger. On a migrated installation
// write callers must never mistake a real bound UUID for a legacy draft.
// Reading an existing binding does not start or advance its trusted clock.
// Content checkpoint/review must remain available while the transport is off.
export async function readClarityResumeBindings(db,actor,config,items,options={}){
 if(!items.length||!await clarityRunTablesPresent(db))return new Map()
 return queryClarityResumeBindings(db,actor,config,items,options)
}

export async function queryClarityResumeBindings(db,actor,config,items,{includeVisits=false}={}){
 const requested=new Map()
 for(const item of items){
  if(!isClarityRunId(item?.id))throw conflict()
  const id=item.id.toLowerCase()
  if(requested.has(id))throw conflict()
  requested.set(id,item.courseSessionId)
 }
 const {rows}=await db.query(`select r.id,r.ordinal,r.access,r.revision,r.payload_ciphertext,s.protocol_id,s.course_day
  from app_private.clarity_course_run_sessions s join app_private.clarity_course_runs r
  on r.account_id=s.account_id and r.id=s.course_run_id
  where s.account_id=$1 and s.protocol_id=any($2::uuid[])`,[actor.id,[...requested.keys()]])
 const result=new Map(),runs=new Map()
 for(const row of rows){
  const id=row.protocol_id,day=Number(row.course_day)
  if(!requested.has(id)||result.has(id)||requested.get(id)!=='clarity_day_'+day)throw conflict()
  let run=runs.get(row.id)
  if(!run){run=await bindClarityRunTemplates(db,decode(row,actor,config),{archived:true});runs.set(row.id,run)}
  let metadata
  try{metadata=clarityRunResumeMetadata(run,day,id)}catch{throw conflict()}
  if(run.dialogueRelease)metadata.dialogueRelease=run.dialogueRelease
  if(run.protocolTemplates)metadata.protocolTemplate=run.protocolTemplates[day-1]
  result.set(id,includeVisits?{...metadata,protocolId:id,relayVisits:clarityRelayVisitMetadata(run,day,id)}:metadata)
 }
 return result
}
