import 'server-only'
import {randomUUID} from 'node:crypto'
import {transaction} from './database.js'
import {seal,openSealed} from './crypto.js'
import {AppError} from '../assessments/contracts.js'
import {lockCourseOwner} from './course-access.js'
import {reserveTrustedFreeCoachingTime,settleTrustedFreeCoachingTime,hasTrustedFreeCoachingWindow,directCoachingWindowActive} from './coaching-free-day-quota.js'
import {isDeepStrictEqual} from 'node:util'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {antiStressScenario} from '../coaching/anti-stress-course.mjs'
import {ANTI_STRESS_SESSION_IDS} from '../coaching/coach-program-mode.mjs'
import {prepareAntiStressRecovery,confirmAntiStressRecovery,requireAntiStressRecovery} from './anti-stress-session-recovery.js'
import {clientMemoryEnabled,readClientMemoryConsent} from './client-memory-store.js'
import {normalizeAntiStressRecoveryRequest,antiStressRecoveryState,applyAntiStressRecovery,antiStressTraversalLedger,antiStressTraversalTurns} from '../coaching/anti-stress-session-recovery.mjs'
import {antiStressReviewStamp,projectAntiStressPrivateMemory} from '../coaching/anti-stress-private-memory.mjs'
import {antiStressExactObservedReview,antiStressObservedBatch,antiStressPendingBatch} from '../coaching/anti-stress-observed-review.mjs'
import {readAntiStressExportRows} from '../coaching/anti-stress-export.mjs'
import {createAntiStressRun,validateAntiStressRun,advanceAntiStressRun,antiStressRunSummary,antiStressRunBinding,antiStressBoundProtocol,appendAntiStressObservation,applyAntiStressOwnerBatch,finalizeAntiStressProtocol,antiStressMeditationArtifact,expireAntiStressRunObservation,antiStressRunCredentialWindow,assertAntiStressCredentialEvent} from '../coaching/anti-stress-runs.mjs'
// Owner history uses its existing storage flag. Provider admission remains a
// separate hard gate until the private relay and clinical eligibility are accepted.
const TRUSTED_ANTI_STRESS_ADAPTER_READY=false
export const antiStressStorageEnabled=(env=process.env)=>env.HH_ANTI_STRESS_RUNS_ENABLED==='true'
export const antiStressLiveEnabled=(env=process.env)=>TRUSTED_ANTI_STRESS_ADAPTER_READY&&antiStressStorageEnabled(env)
const unavailable=()=>new AppError('ANTI_STRESS_UNAVAILABLE',503)
const conflict=()=>new AppError('ANTI_STRESS_CONFLICT',409)
const missing=()=>new AppError('ANTI_STRESS_NOT_FOUND',404)
const enabled=()=>{if(!antiStressStorageEnabled())throw unavailable()}
const liveEnabled=()=>{if(!antiStressLiveEnabled())throw unavailable()}
const recoveryRequired=()=>new AppError('COACH_RECOVERY_REQUIRED',409)
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)
const context=(actor,id,field)=>({accountId:actor.id,recordId:id,field})
const columns='id,revision,payload_ciphertext'
function decode(row,actor,config){
 if(!row)throw missing()
 try{
  const run=validateAntiStressRun(openSealed(row.payload_ciphertext,context(actor,row.id,'anti_stress.run'),config))
  if(run.id!==row.id||run.clock.revision!==Number(row.revision))throw Error('binding')
  return run
 }catch{throw unavailable()}
}
async function read(db,actor,config,id,lock=false){
 if(!uuid(id))throw missing()
 return decode((await db.query('select '+columns+' from app_private.anti_stress_runs where account_id=$1 and id=$2'+(lock?' for update':''),[actor.id,id])).rows[0],actor,config)
}
async function stamp(db){return Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0].now_ms)}
async function fresh(db,event){
 const now=await stamp(db)
 if(!Number.isSafeInteger(event?.atMs)||event.atMs>now||now-event.atMs>15000)throw conflict()
}
// All live coaching entry points must share the owner lock and lease
// invariant before activation.
async function noOtherActive(db,actor,id){
 const a=(await db.query('select id from app_private.anti_stress_runs where account_id=$1 and id<>$2 and live_active=true limit 1',[actor.id,id])).rows
 const b=(await db.query('select id from app_private.clarity_course_runs where account_id=$1 and live_active=true limit 1',[actor.id])).rows
 if(a.length||b.length)throw conflict()
}
// Shared reservation table: historical Clarity name, one row per account
// for both courses. Do not release it after an ambiguous mint failure.
// No enrollment, daily claim or provider call occurs during reservation.
async function therapyTemplates(db,run=null){
 const templates=[]
 for(const [i,sessionId] of ANTI_STRESS_SESSION_IDS.entries()){
  const saved=run?.protocolTemplates?.[i]
  // Historical runs have an explicit algorithm version even before registry pins existed.
  const legacy=run&&!saved?antiStressScenario(sessionId,'en',{version:i===0?run.groundTemplateVersion:undefined}).version:null
  const key=saved?.templateVersion??legacy
  const template=await resolveProtocolTemplate(db,{sessionId,...(key?{templateVersion:key}:{})})
  if(template.sessionId!==sessionId||template.programType!=='therapy'||template.durationSeconds!==900||
     template.releaseId||!antiStressScenario(sessionId,'en',{version:template.schemaVersion})||
     (saved&&!isDeepStrictEqual(saved,template)))throw unavailable()
  templates.push(template)
 }
 return templates
}
export async function readAntiStressEntryTemplate(config,actor){
 enabled()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  return (await therapyTemplates(db))[0]
 })
}

async function recoveryConsentRevision(db,actor){
 return clientMemoryEnabled()?(await readClientMemoryConsent(db,actor.id,{lockOwner:true})).revision:null
}
async function recoverySource(db,config,actor,request,consumedProof=null){
 const row=(await db.query('select '+columns+' from app_private.anti_stress_runs where account_id=$1 and id=$2 for update',[actor.id,request.candidateRunId])).rows[0]
 const run=row?decode(row,actor,config):null
 if(!run&&request.runId!==null)throw missing()
 const templates=await therapyTemplates(db,run)
 const index=ANTI_STRESS_SESSION_IDS.indexOf(request.sessionId)
 const template=templates[index]
 if(!template||template.templateVersion!==request.templateVersion)throw recoveryRequired()
 let log=null
 if(run&&run.recovery?.proof!==consumedProof){
  const binding=antiStressRunBinding(run,request.sessionId,request.protocolIds[index])
  log=(await lockAntiStressObservations(db,config,actor,binding)).prior
  if(log)antiStressBoundProtocol(run,request.sessionId,binding.protocolId,log,request.locale)
 }
 return {run,log,template,consentRevision:await recoveryConsentRevision(db,actor)}
}
export async function prepareOwnedAntiStressRecovery(config,actor,input){
 enabled()
 return transaction(config,actor,db=>prepareOwnedAntiStressRecoveryInTransaction(db,config,actor,input))
}
export async function prepareOwnedAntiStressRecoveryInTransaction(db,config,actor,input){
 if(!input||Object.keys(input).some(k=>!['runId','sessionId','personaId','locale','templateVersion','storageConsent'].includes(k)))throw recoveryRequired()
 await lockCourseOwner(db,actor)
 let ids,runId=input.runId
 if(runId===null){ids=Array.from({length:4},()=>randomUUID())}
 else{const run=await read(db,actor,config,runId,true);ids=[run.id,...run.protocolIds]}
 const request=normalizeAntiStressRecoveryRequest({...input,candidateRunId:ids[0],protocolIds:ids.slice(1)})
 const source=await recoverySource(db,config,actor,request)
 const state=antiStressRecoveryState({actor,request,...source})
 return prepareAntiStressRecovery(state,{key:config.encryptionKey,actor,now:await stamp(db)})
}
export async function confirmOwnedAntiStressRecovery(config,actor,input){
 enabled()
 return transaction(config,actor,db=>confirmOwnedAntiStressRecoveryInTransaction(db,config,actor,input))
}
export async function confirmOwnedAntiStressRecoveryInTransaction(db,config,actor,input){
 if(!input||Object.keys(input).some(k=>!['request','mode','challenge','snapshot','confirmed'].includes(k)))throw recoveryRequired()
 await lockCourseOwner(db,actor)
 const request=normalizeAntiStressRecoveryRequest(input.request)
 const source=await recoverySource(db,config,actor,request)
 const state=antiStressRecoveryState({actor,request,...source})
 return confirmAntiStressRecovery(state,input,{key:config.encryptionKey,actor,now:await stamp(db)})
}
// The same verifier runs before reservation and durable begin while holding
// the existing owner lock. No S00 request creates an enrollment or provider call.
export async function authorizeAntiStressRecovery(config,actor,{recovery:grant,runId,sessionId,body,storageConsent,expectedTemplateVersion}){
 enabled()
 let request
 try{request=normalizeAntiStressRecoveryRequest(grant?.request)}catch{throw recoveryRequired()}
 if(request.runId!==runId||request.sessionId!==sessionId||request.personaId!==body?.personaId||
    request.locale!==body?.locale||request.storageConsent!==storageConsent||request.templateVersion!==expectedTemplateVersion)throw recoveryRequired()
 async function verifyLocked(db,candidate=null){
  const source=await recoverySource(db,config,actor,request,grant.proof)
  if(candidate&&(candidate.id!==request.candidateRunId||JSON.stringify(candidate.protocolIds)!==JSON.stringify(request.protocolIds)))throw recoveryRequired()
  try{requireAntiStressRecovery(grant,{key:config.encryptionKey,actor,request,...source,now:await stamp(db)})}
  catch{throw recoveryRequired()}
  return source
 }
 const source=await transaction(config,actor,async db=>{await lockCourseOwner(db,actor);return verifyLocked(db)})
 return {request,grant,runId:request.candidateRunId,protocolIds:request.protocolIds,
  existingRun:source.run,mode:grant.mode,verifyLocked,
  applyLocked:async(db,run)=>{
   const latest=await verifyLocked(db,run)
   return applyAntiStressRecovery(run,grant,latest.log,{consentRevision:latest.consentRevision})
  }}
}

// Reservation does not enroll the account, record consent or call the provider.
export async function reserveAntiStressRunCredential(config,actor,selection){
 liveEnabled()
 if(typeof selection?.recovery?.verifyLocked!=='function')throw recoveryRequired()
 return transaction(config,actor,db=>reserveAntiStressRunCredentialInTransaction(db,actor,config,selection))
}
export async function reserveAntiStressRunCredentialInTransaction(db,actor,config,{runId,sessionId,protocolId,firstProtocolIds=null,entitlement,expectedTemplateVersion,recovery=null}){
 if(!uuid(runId)||!uuid(protocolId)||!ANTI_STRESS_SESSION_IDS.includes(sessionId)||!entitlement||entitlement.accountId!==actor.id||entitlement.courseRunId!==runId||entitlement.programId!=='anti-stress-three-session'||entitlement.verified!==true||!['free','paid'].includes(entitlement.access))throw conflict()
 await lockCourseOwner(db,actor)
 const now=await stamp(db)
 if(await directCoachingWindowActive(db,actor,now))throw new AppError('ANTI_STRESS_CREDENTIAL_BUSY',409)
 let run
 if(firstProtocolIds!==null){
  if(sessionId!==ANTI_STRESS_SESSION_IDS[0]||!Array.isArray(firstProtocolIds)||firstProtocolIds[0]!==protocolId)throw conflict()
  if((await db.query('select id from app_private.anti_stress_runs where account_id=$1 and id=$2',[actor.id,runId])).rows.length)throw conflict()
  const protocolTemplates=await therapyTemplates(db)
  try{run=createAntiStressRun({id:runId,protocolIds:firstProtocolIds,createdAt:now,access:entitlement.access,sharedAllowance:entitlement.access==='free',protocolTemplates,groundTemplateVersion:protocolTemplates[0].schemaVersion})}catch{throw conflict()}
 }else{
  run=await read(db,actor,config,runId,true)
  run={...run,protocolTemplates:await therapyTemplates(db,run)}
 }
 if(run.protocolTemplates.find(t=>t.sessionId===sessionId)?.templateVersion!==expectedTemplateVersion)throw conflict()
 if(run.access!==entitlement.access)throw conflict()
 if(recovery)await recovery.verifyLocked(db,run)
 await noOtherActive(db,actor,run.id)
 const old=(await db.query('select possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
 const previousCredentialExpiresAt=old?Math.min(Number(old.possible_expires_at_ms),old.provider_closed_at_ms==null?Infinity:Number(old.provider_closed_at_ms)):null
 let window,binding
 try{binding=antiStressRunBinding(run,sessionId,protocolId);window=antiStressRunCredentialWindow(run,{sessionId,protocolId,now,previousCredentialExpiresAt})}catch(error){throw new AppError(error?.message==='ANTI_STRESS_CREDENTIAL_BUSY'?'ANTI_STRESS_CREDENTIAL_BUSY':'ANTI_STRESS_CONFLICT',409)}
 const leaseId=randomUUID()
 let allowanceExpiresAtMs,remainingDailySeconds
 if(run.access==='free'){
  const daily=await reserveTrustedFreeCoachingTime(db,leaseId,protocolId,Math.max(1,Math.floor((Date.parse(window.expiresAt)-now)/1000)),{withRemaining:true})
  allowanceExpiresAtMs=daily.expiresAtMs;remainingDailySeconds=daily.remainingSeconds
  window=antiStressRunCredentialWindow(run,{sessionId,protocolId,now,previousCredentialExpiresAt,allowanceExpiresAtMs})
 }
 const possibleExpiresAt=Date.parse(window.expiresAt)
 const dailyAllowanceDeadlineAtMs=remainingDailySeconds===0&&allowanceExpiresAtMs<=possibleExpiresAt?allowanceExpiresAtMs:null
 const result=await db.query("insert into app_private.clarity_live_credential_windows(account_id,lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,program_kind) values($1,$2,$3,$4,$5,$6,$7,'therapy') on conflict(account_id) do update set lease_id=excluded.lease_id,course_run_id=excluded.course_run_id,course_day=excluded.course_day,protocol_id=excluded.protocol_id,reserved_at_ms=excluded.reserved_at_ms,possible_expires_at_ms=excluded.possible_expires_at_ms,program_kind=excluded.program_kind,provider_closed_at_ms=null where (clarity_live_credential_windows.possible_expires_at_ms<=excluded.reserved_at_ms or clarity_live_credential_windows.provider_closed_at_ms<=excluded.reserved_at_ms) returning lease_id",
  [actor.id,leaseId,run.id,binding.number,protocolId,now,possibleExpiresAt])
 if(result.rows.length!==1||result.rows[0].lease_id!==leaseId)throw new AppError('ANTI_STRESS_CREDENTIAL_BUSY',409)
 const reviewRevision=firstProtocolIds!==null?0:Number((await db.query('select review_revision from app_private.anti_stress_sessions where account_id=$1 and course_run_id=$2 and session_number=$3 and protocol_id=$4',[actor.id,run.id,binding.number,protocolId])).rows[0]?.review_revision)
 if(!Number.isSafeInteger(reviewRevision)||reviewRevision<0)throw conflict()
 return {leaseId,run,sessionId,protocolId,now,previousCredentialExpiresAt,reviewRevision,reservedExpiresAt:window.expiresAt,allowanceExpiresAtMs,dailyAllowanceDeadlineAtMs,...window}
}
async function requireAntiStressCredentialEvent(db,actor,event,access,{observation=false}={}){
 const row=(await db.query('select lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,program_kind,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
 if(!row||row.provider_closed_at_ms!==null)throw conflict()
 try{assertAntiStressCredentialEvent({leaseId:row.lease_id,courseRunId:row.course_run_id,day:Number(row.course_day),protocolId:row.protocol_id,reservedAtMs:Number(row.reserved_at_ms),possibleExpiresAtMs:Number(row.possible_expires_at_ms),programKind:row.program_kind},event,{observation})}catch{throw conflict()}
 if(access==='free'&&!await hasTrustedFreeCoachingWindow(db,actor,event.connectionId,event.protocolId,Number(row.possible_expires_at_ms)))throw conflict()
}
// entitlement is an INTERNAL settled access decision, not a submitted client
// payload. No payment/free-offer policy is inferred from the program type.
export async function beginTrustedAntiStressRun(config,actor,{id,protocolIds,entitlement,event,groundTemplateVersion,protocolTemplates,recovery}){
 liveEnabled()
 if(typeof recovery?.applyLocked!=='function')throw recoveryRequired()
 if(!entitlement||entitlement.accountId!==actor.id||entitlement.programId!=='anti-stress-three-session'||entitlement.courseRunId!==id||entitlement.verified!==true||!['free','paid'].includes(entitlement.access)||!uuid(id)||event?.type!=='begin'||event.day!==1)throw conflict()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  await fresh(db,event)
  await requireAntiStressCredentialEvent(db,actor,event,entitlement.access)
  await noOtherActive(db,actor,id)
  let run
  if(!Array.isArray(protocolTemplates)||protocolTemplates.length!==3)throw conflict()
  await therapyTemplates(db,{protocolTemplates,groundTemplateVersion})
  try{
   const initial=createAntiStressRun({id,protocolIds,createdAt:event.atMs,access:entitlement.access,sharedAllowance:entitlement.access==='free',groundTemplateVersion,protocolTemplates})
   run=advanceAntiStressRun(await recovery.applyLocked(db,initial),event)
  }catch{throw recoveryRequired()}
  const inserted=await db.query('insert into app_private.anti_stress_runs(account_id,id,revision,payload_ciphertext,live_active) values($1,$2,$3,$4,true) returning id',[actor.id,id,run.clock.revision,seal(run,context(actor,id,'anti_stress.run'),config)])
  if(inserted.rows.length!==1)throw conflict()
  for(const [i,protocolId] of run.protocolIds.entries())await db.query('insert into app_private.anti_stress_sessions(account_id,course_run_id,session_number,protocol_id) values($1,$2,$3,$4)',[actor.id,id,i+1,protocolId])
  return antiStressRunSummary(run)
 })
}
export async function applyTrustedAntiStressRunEvent(config,actor,event,{recovery}={}){
 liveEnabled()
 if(typeof recovery?.verifyLocked!=='function'||typeof recovery?.applyLocked!=='function')throw recoveryRequired()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const before=await read(db,actor,config,event?.courseRunId,true)
  await recovery.verifyLocked(db,before)
  await fresh(db,event)
  await requireAntiStressCredentialEvent(db,actor,event,before.access)
  if(event.type==='begin')await noOtherActive(db,actor,before.id)
  let after
  const chosen=event.type==='begin'?await recovery.applyLocked(db,before):before
  const current=chosen.access==='free'?{...chosen,clock:{...chosen.clock,dailyPolicy:'shared_allowance'}}:chosen
  try{after=advanceAntiStressRun(current,event)}catch{throw conflict()}
  const changed=await db.query('update app_private.anti_stress_runs set revision=$3,payload_ciphertext=$4,live_active=$5,updated_at=now() where account_id=$1 and id=$2 and revision=$6 returning id',[actor.id,after.id,after.clock.revision,seal(after,context(actor,after.id,'anti_stress.run'),config),after.clock.days.some(d=>d.status==='active'),before.clock.revision])
  if(changed.rows.length!==1)throw conflict()
  return antiStressRunSummary(after)
 })
}
export async function readAntiStressSession(config,actor,runId,sessionId,locale,view='result'){
 enabled()
 const index=ANTI_STRESS_SESSION_IDS.indexOf(sessionId)
 if(index<0||!['result','protocol','log'].includes(view))throw missing()
 return transaction(config,actor,async db=>{
  let run=await read(db,actor,config,runId)
  if(view==='protocol')run={...run,protocolTemplates:await therapyTemplates(db,run)}
  const protocolId=run.protocolIds[index],binding=antiStressRunBinding(run,sessionId,protocolId)
  const field=view==='log'?'log_ciphertext':view==='protocol'?'ledger_ciphertext,log_ciphertext':'ledger_ciphertext,meditation_revision,meditation_ciphertext'
  const row=(await db.query('select protocol_id,review_revision,'+field+' from app_private.anti_stress_sessions where account_id=$1 and course_run_id=$2 and session_number=$3',[actor.id,run.id,index+1])).rows[0]
  if(!row||row.protocol_id!==protocolId)throw unavailable()
  const empty={courseRunId:run.id,sessionId,protocolId,scenarioVersion:binding.scenarioVersion,rows:[]}
  try{
   const reviewRevision=Number(row.review_revision)
   if(!Number.isSafeInteger(reviewRevision)||reviewRevision<0)throw Error('revision')
   const base={run:antiStressRunSummary(run),binding,reviewRevision}
   if(view==='log'){
    if(Boolean(reviewRevision)!==Boolean(row.log_ciphertext))throw Error('log revision')
    const log=row.log_ciphertext?openSealed(row.log_ciphertext,context(actor,protocolId,'anti_stress.log'),config):null
    if(log!==null&&(log.courseRunId!==run.id||log.sessionId!==sessionId||log.protocolId!==protocolId||log.scenarioVersion!==binding.scenarioVersion||log.revision!==reviewRevision||!Array.isArray(log.turns)))throw Error('log binding')
    return {...base,log}
   }
   if(Boolean(reviewRevision)!==Boolean(row.ledger_ciphertext))throw Error('ledger revision')
   const ledger=row.ledger_ciphertext?openSealed(row.ledger_ciphertext,context(actor,protocolId,'anti_stress.ledger'),config):empty
   if(reviewRevision&&ledger.revision!==reviewRevision)throw Error('ledger revision mismatch')
   const report=antiStressBoundProtocol(run,sessionId,protocolId,ledger,locale)
   if(view==='protocol'){
    const template=run.protocolTemplates[index]
    const log=row.log_ciphertext?openSealed(row.log_ciphertext,context(actor,protocolId,'anti_stress.log'),config):null
    if(log&&(log.revision!==reviewRevision||JSON.stringify(log.rows)!==JSON.stringify(ledger.rows)))throw Error('log binding')
    const active=antiStressTraversalLedger(run,sessionId,{...ledger,turns:log?.turns??[],pendingEchoTurnId:log?.pendingEchoTurnId??null})
    const currentReport=antiStressBoundProtocol(run,sessionId,protocolId,active,locale)
    let pendingReview=null
    if(active.pendingFieldIds?.length&&['paused','time_limit'].includes(run.clock.days[index].status)){
     const log=openSealed(row.log_ciphertext,context(actor,protocolId,'anti_stress.log'),config)
     if(log?.revision!==reviewRevision||JSON.stringify(log.pendingFieldIds)!==JSON.stringify(ledger.pendingFieldIds))throw Error('batch mismatch')
     const proposal=antiStressPendingBatch(log,template)
     if(!proposal||proposal.courseRunId!==run.id||proposal.protocolId!==protocolId||proposal.sessionId!==sessionId||proposal.scenarioVersion!==binding.scenarioVersion)throw Error('batch scope')
     pendingReview={batchId:proposal.echoTurnId,echo:log.turns.find(turn=>turn.turnId===proposal.echoTurnId)?.text??null,fields:proposal.fields.map(({fieldId,value})=>({fieldId,value}))}
    }
    return {...base,protocol:{binding,template,rows:currentReport.rows,pendingReview,finalization:report.finalization}}
   }
   if(index===0){
    const revision=Number(row.meditation_revision)
    if(!Number.isSafeInteger(revision)||revision<0||Boolean(revision)!==Boolean(row.meditation_ciphertext))throw Error('meditation revision')
    const prior=revision?openSealed(row.meditation_ciphertext,context(actor,protocolId,'anti_stress.meditation'),config):null
    if(prior&&prior.revision!==revision)throw Error('meditation mismatch')
    report.result.meditation=antiStressMeditationArtifact(run,protocolId,ledger,prior,{type:'view'},prior?.language||locale)
    report.result.meditationAvailability=antiStressMeditationArtifact(run,protocolId,ledger,prior,{type:'availability'},locale)
   }
   return {...base,finalization:report.finalization,result:report.result}
  }catch{throw unavailable()}
 })
}
// Reviewed ledger and log writers must be attached to the actual verified
// Director/question/turn acknowledgement service before activation. No browser POST.

// Internal only; actual provider/Director evidence and consent adapter pending.
export async function appendTrustedAntiStressObservation(config,actor,event,permission,{locale=null,recovery=null}={}){
 liveEnabled()
 if(typeof recovery?.verifyLocked!=='function')throw recoveryRequired()
 if(!permission||permission.accountId!==actor.id||permission.courseRunId!==event?.courseRunId||permission.protocolId!==event?.protocolId||permission.verified!==true||permission.decision!=='accepted')throw conflict()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const run=await read(db,actor,config,event.courseRunId,true)
  await recovery.verifyLocked(db,run)
  await fresh(db,event)
  await requireAntiStressCredentialEvent(db,actor,event,run.access,{observation:true})
  const binding=antiStressRunBinding(run,event.sessionId,event.protocolId),pid=binding.protocolId
  const {prior,revision}=await lockAntiStressObservations(db,config,actor,binding)
  let next
  try{
   next=appendAntiStressObservation(run,event.sessionId,pid,prior,event)
   // Only a newly observed real client acknowledgement may create a review.
   // The exact authored question, actual answer and exact echo are checked
   // against the same encrypted log, then committed with the log in one CAS.
   if(next!==prior&&event.kind==='turn'&&['en','ru','es'].includes(locale)){
    const active=antiStressTraversalLedger(run,event.sessionId,next)
    next={...next,pendingFieldIds:active.pendingFieldIds??[],pendingEchoTurnId:active.pendingEchoTurnId??null}
    const observed={template:run.protocolTemplates?.[binding.number-1],sessionId:event.sessionId,turns:antiStressTraversalTurns(run,event.sessionId,next),locale,scenarioVersion:binding.scenarioVersion}
    if(event.role==='client'){
     const candidate=antiStressObservedBatch({...observed,decision:true})??antiStressExactObservedReview(observed)
     if(candidate){
      const review={...candidate,eventId:randomUUID(),expectedRevision:next.revision}
      await requireAntiStressCredentialEvent(db,actor,review,run.access,{observation:true})
      next=appendAntiStressObservation(run,event.sessionId,pid,next,review)
     }
    }
    const pending=antiStressObservedBatch(observed)
    const recorded=next.reviews.length>(prior?.reviews.length??0)?next.reviews.at(-1):null
    const superseded=recorded?.kind==='review_batch'||prior?.pendingFieldIds?.includes(recorded?.fieldId)
    if(pending)next={...next,pendingFieldIds:pending.fields.map(field=>field.fieldId),pendingEchoTurnId:pending.echoTurnId}
    else if(superseded)next={...next,pendingFieldIds:[],pendingEchoTurnId:null}
    else if(prior?.pendingFieldIds?.length&&prior.pendingEchoTurnId===undefined){
     const stored=antiStressPendingBatch(prior,observed.template)
     if(!stored)throw Error('batch mismatch')
     next={...next,pendingEchoTurnId:stored.echoTurnId}
    }
   }
  }catch{throw conflict()}
  if(next===prior)return {reviewRevision:revision,reviewCommitted:false,protocolChanged:false}
  const reviewCommitted=next.reviews.length>(prior?.reviews.length??0)
  const protocolChanged=reviewCommitted||next.pendingEchoTurnId!==prior?.pendingEchoTurnId
  await writeAntiStressObservations(db,config,actor,binding,revision,next)
  const lastReview=reviewCommitted?next.reviews.at(-1):null
  const reviewedFieldIds=lastReview?.kind==='review_batch'?lastReview.fields.map(field=>field.fieldId):
   lastReview?[lastReview.fieldId]:[]
  return {reviewRevision:next.revision,reviewCommitted,protocolChanged,reviewedFieldIds}
 })
}

async function lockAntiStressObservations(db,config,actor,binding){
 const {courseRunId,protocolId,number}=binding
 const row=(await db.query('select protocol_id,review_revision,ledger_ciphertext,log_ciphertext,last_reviewed_at_ms from app_private.anti_stress_sessions where account_id=$1 and course_run_id=$2 and session_number=$3 for update',[actor.id,courseRunId,number])).rows[0]
 if(!row||row.protocol_id!==protocolId)throw conflict()
 const revision=Number(row.review_revision)
 try{
  if(!Number.isSafeInteger(revision)||revision<0||(!revision&&(row.log_ciphertext||row.ledger_ciphertext)))throw Error('revision')
  const prior=revision?openSealed(row.log_ciphertext,context(actor,protocolId,'anti_stress.log'),config):null
  const ledger=revision?openSealed(row.ledger_ciphertext,context(actor,protocolId,'anti_stress.ledger'),config):null
  if(revision&&(!prior||prior.revision!==revision||ledger?.revision!==revision||JSON.stringify(prior.rows)!==JSON.stringify(ledger.rows)||
    JSON.stringify(prior.pendingFieldIds??[])!==JSON.stringify(ledger.pendingFieldIds??[])||
    JSON.stringify(prior.finalization??null)!==JSON.stringify(ledger.finalization??null)))throw Error('projection mismatch')
  if(antiStressReviewStamp(prior?.rows??[])!==(row.last_reviewed_at_ms==null?null:Number(row.last_reviewed_at_ms)))throw Error('review timestamp mismatch')
  return {prior,revision}
 }catch{throw conflict()}
}
async function writeAntiStressObservations(db,config,actor,binding,revision,next){
 const {courseRunId,protocolId:pid}=binding
 const ledger={courseRunId:next.courseRunId,sessionId:next.sessionId,protocolId:pid,scenarioVersion:next.scenarioVersion,
  revision:next.revision,rows:next.rows,pendingFieldIds:next.pendingFieldIds??[],...(next.finalization?{finalization:next.finalization}:{})}
 const changed=await db.query('update app_private.anti_stress_sessions set review_revision=$4,ledger_ciphertext=$5,log_ciphertext=$6,last_reviewed_at_ms=$8 where account_id=$1 and course_run_id=$2 and session_number=$3 and review_revision=$7 returning protocol_id',[actor.id,courseRunId,binding.number,next.revision,seal(ledger,context(actor,pid,'anti_stress.ledger'),config),seal(next,context(actor,pid,'anti_stress.log'),config),revision,antiStressReviewStamp(next.rows)])
 if(changed.rows.length!==1)throw conflict()
}
export async function reviewOwnedAntiStressBatch(config,actor,{runId,sessionId,protocolId,eventId,batchId,expectedRevision,decisions}){
 enabled()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const run=await read(db,actor,config,runId,true)
  try{
   const binding=antiStressRunBinding(run,sessionId,protocolId)
   const {prior,revision}=await lockAntiStressObservations(db,config,actor,binding)
   const next=applyAntiStressOwnerBatch(run,sessionId,protocolId,prior,{eventId,batchId,expectedRevision,decisions,atMs:await stamp(db)})
   if(next!==prior)await writeAntiStressObservations(db,config,actor,binding,revision,next)
   return {runId,sessionId,protocolId,batchId,eventId,reviewRevision:expectedRevision+1}
  }catch{throw conflict()}
 })
}

export async function finalizeOwnedAntiStressProtocol(config,actor,{runId,sessionId,protocolId,eventId,expectedRevision}){
 enabled()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const run=await read(db,actor,config,runId,true)
  try{
   const binding=antiStressRunBinding(run,sessionId,protocolId)
   const {prior,revision}=await lockAntiStressObservations(db,config,actor,binding)
   const atMs=await stamp(db)
   const next=finalizeAntiStressProtocol(run,sessionId,protocolId,prior,{eventId,expectedRevision,atMs})
   if(next!==prior){
    const window=(await db.query("select possible_expires_at_ms,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 and course_run_id=$2 and protocol_id=$3 and program_kind='therapy' for update",[actor.id,runId,protocolId])).rows[0]
    if(window&&window.provider_closed_at_ms==null&&
      (!Number.isSafeInteger(Number(window.possible_expires_at_ms))||Number(window.possible_expires_at_ms)>atMs))throw conflict()
    await writeAntiStressObservations(db,config,actor,binding,revision,next)
   }
   return {runId,sessionId,protocolId,scenarioVersion:binding.scenarioVersion,...next.finalization}
  }catch{throw conflict()}
 })
}

// Exact most recently reviewed owner session. Clock heartbeats and transcript
// append do not change the ordering; a correction/skip replaces the old fact.
// Never decrypt log or meditation for this view.
export async function readLatestAntiStressPrivateMemory(config,actor,exclude=null,locale='en'){
 enabled()
 if(exclude!==null&&!uuid(exclude))throw conflict()
 return transaction(config,actor,async db=>{
  const sql='select s.course_run_id,s.session_number,s.protocol_id,s.review_revision,s.ledger_ciphertext,s.last_reviewed_at_ms,r.id,r.revision,r.payload_ciphertext from app_private.anti_stress_sessions s join app_private.anti_stress_runs r on r.account_id=s.account_id and r.id=s.course_run_id where s.account_id=$1 and s.last_reviewed_at_ms is not null'+(exclude===null?'':' and s.protocol_id<>$2::uuid')+' order by s.last_reviewed_at_ms desc,s.protocol_id desc limit 1'
  const row=(await db.query(sql,exclude===null?[actor.id]:[actor.id,exclude])).rows[0]
  if(!row)return null
  try{
   const run=decode(row,actor,config),index=Number(row.session_number)-1,protocolId=row.protocol_id
   if(run.id!==row.course_run_id||index<0||index>2||!Number.isInteger(index)||run.protocolIds[index]!==protocolId||protocolId===exclude)throw Error('binding')
   const ledger=openSealed(row.ledger_ciphertext,context(actor,protocolId,'anti_stress.ledger'),config)
   const revision=Number(row.review_revision)
   if(!Number.isSafeInteger(revision)||revision<1||ledger.revision!==revision)throw Error('revision')
   return projectAntiStressPrivateMemory(run,ANTI_STRESS_SESSION_IDS[index],protocolId,ledger,Number(row.last_reviewed_at_ms),locale)
  }catch{throw unavailable()}
 })
}

// Exact owner-scoped encrypted run, only for the trusted relay entry.
export async function readAntiStressRunForRelay(config,actor,runId){
 enabled()
 return transaction(config,actor,db=>read(db,actor,config,runId))
}
export async function readAntiStressRunSummary(config,actor,runId){
 enabled()
 return transaction(config,actor,async db=>antiStressRunSummary(await read(db,actor,config,runId)))
}

export async function listAntiStressRuns(config,actor,before=null){
 enabled()
 if(before!==null&&!uuid(before))throw missing()
 return transaction(config,actor,async db=>{
  const rows=(await db.query('select '+columns+' from app_private.anti_stress_runs where account_id=$1'+(before===null?'':' and id<$2::uuid')+' order by id desc limit 21',before===null?[actor.id]:[actor.id,before])).rows
  return {runs:rows.slice(0,20).map(row=>antiStressRunSummary(decode(row,actor,config))),nextCursor:rows.length>20?rows[19].id:null}
 })
}

// Privacy export remains available when the course is later disabled. A
// shared owner lock keeps runs and their session snapshots consistent.
export async function exportOwnedAntiStressRuns(config,actor){
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor,{requireReady:false})
  try{return await readAntiStressExportRows(db,actor,(owner,id,field,value)=>openSealed(value,context(owner,id,field),config))}
  catch{throw unavailable()}
 })
}

async function mutateMeditation(config,actor,runId,protocolId,action,locale){
 enabled()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const run=await read(db,actor,config,runId,true)
  antiStressRunBinding(run,ANTI_STRESS_SESSION_IDS[0],protocolId)
  const row=(await db.query('select protocol_id,review_revision,ledger_ciphertext,meditation_revision,meditation_ciphertext from app_private.anti_stress_sessions where account_id=$1 and course_run_id=$2 and session_number=1 for update',[actor.id,run.id])).rows[0]
  if(!row||row.protocol_id!==protocolId||!row.ledger_ciphertext)throw conflict()
  const revision=Number(row.meditation_revision)
  let next
  try{
   if(!Number.isSafeInteger(revision)||revision<0||Boolean(revision)!==Boolean(row.meditation_ciphertext))throw Error('revision')
   const ledger=openSealed(row.ledger_ciphertext,context(actor,protocolId,'anti_stress.ledger'),config)
   const reviewRevision=Number(row.review_revision)
   if(!Number.isSafeInteger(reviewRevision)||reviewRevision<1||ledger.revision!==reviewRevision)throw Error('ledger revision mismatch')
   const prior=revision?openSealed(row.meditation_ciphertext,context(actor,protocolId,'anti_stress.meditation'),config):null
   if(prior&&prior.revision!==revision)throw Error('revision mismatch')
   next=antiStressMeditationArtifact(run,protocolId,ledger,prior,{...action,atMs:await stamp(db)},prior?.language||locale)
  }catch{throw conflict()}
  const changed=await db.query('update app_private.anti_stress_sessions set meditation_revision=$3,meditation_ciphertext=$4 where account_id=$1 and course_run_id=$2 and session_number=1 and meditation_revision=$5 returning protocol_id',[actor.id,run.id,next.revision,seal(next,context(actor,protocolId,'anti_stress.meditation'),config),revision])
  if(changed.rows.length!==1)throw conflict()
  return next
 })
}
// Closure and permission are internal trusted adapter receipts, never JSON input.
export async function finalizeTrustedAntiStressMeditation(config,actor,{runId,protocolId,locale,closure,permission}){
 if(!closure||closure.accountId!==actor.id||closure.courseRunId!==runId||closure.protocolId!==protocolId||closure.verified!==true||closure.safetyState!=='clear'||closure.kind!=='safe_session_closure'||!permission||permission.accountId!==actor.id||permission.courseRunId!==runId||permission.protocolId!==protocolId||permission.verified!==true||permission.decision!=='accepted')throw conflict()
 return mutateMeditation(config,actor,runId,protocolId,{type:'create',expectedRevision:0,safeClosureVerified:true,storageConsentVerified:true},locale)
}
export async function editOwnedAntiStressMeditation(config,actor,{runId,protocolId,type,expectedRevision,body,locale,ownerConfirmed,storageConsent,readyToRead,expectedReviewRevision}){
 if(type==='owner_request'){
  if(expectedRevision!==0||ownerConfirmed!==true||storageConsent!==true||readyToRead!==true||!Number.isSafeInteger(expectedReviewRevision)||expectedReviewRevision<1||!['en','ru','es'].includes(locale)||body!==undefined)throw conflict()
  return mutateMeditation(config,actor,runId,protocolId,{type,expectedRevision,ownerConfirmed,storageConsent,readyToRead,expectedReviewRevision},locale)
 }
 if(!['save','decline'].includes(type)||!Number.isSafeInteger(expectedRevision)||expectedRevision<1)throw conflict()
 return mutateMeditation(config,actor,runId,protocolId,{type,expectedRevision,body},'en')
}

// Called only by a trusted recovery adapter, not a browser endpoint.
// Expiry of the observation lease is not proof the provider token is dead.
export async function recoverExpiredAntiStressRun(config,actor,runId,{sessionId,protocolId}={}){
 enabled()
 return transaction(config,actor,async db=>{
  await lockCourseOwner(db,actor)
  const before=await read(db,actor,config,runId,true)
  let after
  try{
   const binding=antiStressRunBinding(before,sessionId,protocolId)
   const active=before.clock.days.find(d=>d.status==='active')
   if(active&&active.day!==binding.number)throw conflict()
   after=expireAntiStressRunObservation(before,await stamp(db))
  }catch{throw conflict()}
  if(after!==before){
   const changed=await db.query('update app_private.anti_stress_runs set revision=$3,payload_ciphertext=$4,live_active=false,updated_at=now() where account_id=$1 and id=$2 and revision=$5 returning id',[actor.id,after.id,after.clock.revision,seal(after,context(actor,after.id,'anti_stress.run'),config),before.clock.revision])
   if(changed.rows.length!==1)throw conflict()
  }
  return antiStressRunSummary(after)
 })
}

// Only the trusted relay can request retirement after normal provider close
// and a durable stop. Preserve the original credential expiry for audit.
export async function retireAntiStressCredential(config,actor,binding){
 enabled()
 return transaction(config,actor,db=>retireAntiStressCredentialInTransaction(db,actor,config,binding))
}
export async function retireAntiStressCredentialInTransaction(db,actor,config,{leaseId,courseRunId,day,protocolId,sharedAllowance=false}={}){
 if(!uuid(leaseId)||!uuid(courseRunId)||!uuid(protocolId)||![1,2,3].includes(day))throw conflict()
 await lockCourseOwner(db,actor)
 const row=(await db.query('select lease_id,course_run_id,course_day,protocol_id,program_kind,provider_closed_at_ms from app_private.clarity_live_credential_windows where account_id=$1 for update',[actor.id])).rows[0]
 if(!row||row.program_kind!=='therapy'||row.lease_id!==leaseId||row.course_run_id!==courseRunId||Number(row.course_day)!==day||row.protocol_id!==protocolId)return false
 const existing=(await db.query('select '+columns+' from app_private.anti_stress_runs where account_id=$1 and id=$2 for update',[actor.id,courseRunId])).rows[0]
 let elapsedMs=0
 if(existing){
  const run=decode(existing,actor,config)
  if(run.protocolIds[day-1]!==protocolId||run.clock.days.some(d=>d.status==='active'))throw conflict()
  if(sharedAllowance!==(run.access==='free'))throw conflict()
  elapsedMs=run.clock.days[day-1].segments.find(segment=>segment.connectionId===leaseId)?.elapsedMs??0
 }
 if(row.provider_closed_at_ms!==null)return true
 const closedAt=await stamp(db)
 const updated=await db.query("update app_private.clarity_live_credential_windows set provider_closed_at_ms=$3 where account_id=$1 and lease_id=$2 and program_kind='therapy' and provider_closed_at_ms is null returning lease_id",[actor.id,leaseId,closedAt])
 if(sharedAllowance&&updated.rows.length===1&&updated.rows[0].lease_id===leaseId)
  await settleTrustedFreeCoachingTime(db,leaseId,protocolId,elapsedMs)
 return updated.rows.length===1&&updated.rows[0].lease_id===leaseId
}
