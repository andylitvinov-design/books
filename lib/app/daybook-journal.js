import 'server-only'
import {randomUUID} from 'node:crypto'
import {DREAMS_LIVE_TAG,isDreamsLiveJournalSource} from '../coaching/express-analysis-journal-identity.mjs'
import {DREAMS_INTRO_SOURCE_RELEASE,DREAMS_INTRO_SOURCE_VERSION} from '../coaching/dreams-balance-intro.mjs'
import {DREAMS_LIVE_MAX_MS,dreamsLiveCoach,newDreamsLiveRecord,normalizeDreamsLiveRecord,dreamsLiveJournalText,readDreamsLiveJournal,appendDreamsLiveObserved,assertDreamsLiveTemplate,dreamsLiveProjection,dreamsLiveCompletion} from '../coaching/dreams-balance-live.mjs'
import {transaction} from './database.js'
import {seal,openSealed,operationHash} from './crypto.js'
import {AppError,requireUUID} from '../assessments/contracts.js'
import {journalWrite,journalDelete,journalPage,localJournalDay} from './daybook-journal-contract.mjs'
import {clarityJournalIdentity,assertClarityJournalIdentityUnchanged,assertClarityJournalBinding} from '../coaching/clarity-journal-scope.mjs'
import {assertNativeJournalScopeUnchanged,assertNativeJournalScenarioMarker} from '../coaching/native-journal-scope.mjs'
import {readCorrectionHistory,nextCorrectionHistory} from './protocol-correction-history.mjs'
import {readCoachMaterialVersion} from './coach-material-source.js'
import {clarityRunTablesPresent} from './clarity-course-runs.js'
import {assertProgressJournalWrite} from './personal-progress-events.mjs'
import {verifyV13JournalWrite} from './personality-v13-journal-guard.js'
import {v16AssignmentId} from './personality-v16-assignment-id.js'
import {isV16AssignmentEntry} from './personality-v16-assignment-marker.mjs'
import {isCoachFormatJournalSource,readCoachFormatJournalView} from '../coaching/coach-format-journal-contract.mjs'
import {assertAnalysisJournalWrite} from '../coaching/express-analysis-journal-guard.mjs'
import {readAnalysisJournal} from '../coaching/express-analysis-voice.mjs'
import {resolveExpressAnalysisPrompt,resolveProtocolTemplate} from './protocol-template-registry.js'
import {isAnalysisJournalSource} from '../coaching/express-analysis-journal-identity.mjs'
import {claimAnalysisVoiceClock,activateAnalysisVoiceClock,settleAnalysisVoiceClock,analysisVoiceBudgetView,normalizeAnalysisVoiceClock} from '../coaching/express-analysis-voice-clock.mjs'
import {nativeDraftExtends} from '../coaching/native-draft-contract.mjs'

const context=(actor,id)=>({accountId:actor.id,recordId:id,field:'daybook.entry'})
const columns='id,payload_ciphertext,revision,created_at,updated_at'
async function active(db,actor,lock=false){
 if(!(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active'"+(lock?' for update':''),[actor.id])).rows.length) throw new AppError('ACCOUNT_REQUIRED',401)
}
function view(row,actor,config,{includeCorrectionHistory=false}={}){
 const payload=openSealed(row.payload_ciphertext,context(actor,row.id),config)
 const {materialVersion,correctionHistory,coachFormatCheckpoint,coachFormatView,analysisVoiceClock,analysisClientNotice,analysisPromptPin,...values}=payload
 // Validate the decrypted schema; stored operation IDs are never part of journal content.
 const normalized=journalWrite({...values,id:row.id,revision:row.revision,operationId:row.id})
 delete normalized.operationId
 const history=includeCorrectionHistory?readCorrectionHistory(normalized,correctionHistory):undefined
 const formatView=coachFormatCheckpoint&&coachFormatView?readCoachFormatJournalView(normalized,coachFormatView):null
 return {...normalized,createdAt:row.created_at,updatedAt:row.updated_at,...(history!==undefined?{correctionHistory:history}:{}),...(formatView?{coachFormatProtocol:formatView}:{}),...(!isCoachFormatJournalSource(normalized)&&isAnalysisJournalSource(normalized)?{analysisVoiceBudget:analysisVoiceBudgetView(analysisVoiceClock,Date.now())}:{})}
}
async function rowFor(db,actor,id){
 return (await db.query(`select ${columns} from app_private.daybook_entries where account_id=$1 and id=$2`,[actor.id,id])).rows[0]
}
async function receipt(db,actor,input,operation,fingerprint){
 const found=(await db.query('select entry_id,operation,revision,request_fingerprint from app_private.daybook_entry_receipts where account_id=$1 and operation_id=$2',[actor.id,input.operationId])).rows[0]
 if(found&&(found.entry_id!==input.id||found.operation!==operation||found.request_fingerprint!==fingerprint)) throw new AppError('JOURNAL_IDEMPOTENCY_CONFLICT',409)
 return found
}
async function recordReceipt(db,actor,input,operation,fingerprint,revision){
 await db.query('insert into app_private.daybook_entry_receipts(account_id,operation_id,entry_id,request_fingerprint,operation,revision) values($1,$2,$3,$4,$5,$6)',[actor.id,input.operationId,input.id,fingerprint,operation,revision])
}
async function verifyCourseScope(db,actor,config,input){
 let identity,existing=null
 try{
  try{assertNativeJournalScenarioMarker(input)}catch{throw new AppError('NATIVE_JOURNAL_SCOPE_INVALID',409)}
  identity=clarityJournalIdentity(input)
  if(input.revision>0){
   const row=await rowFor(db,actor,input.id)
   if(row){
    const payload=openSealed(row.payload_ciphertext,context(actor,row.id),config)
    if(payload?.coachFormatCheckpoint!==undefined||isCoachFormatJournalSource(payload))throw new AppError('COACH_FORMAT_JOURNAL_READ_ONLY',409)
    if(isDreamsLiveJournalSource(payload))throw new AppError('DREAMS_LIVE_READ_ONLY',409)
    const {materialVersion,correctionHistory,analysisVoiceClock,analysisClientNotice,analysisPromptPin,...values}=payload
    existing={materialVersion,correctionHistory,analysisVoiceClock,analysisClientNotice,analysisPromptPin,updatedAt:row.updated_at,entry:journalWrite({...values,id:row.id,revision:row.revision,operationId:row.id})}
    if(!nativeDraftExtends(existing.entry.nativeDraft,input.nativeDraft)||existing.entry.nativeDraft&&
       ['kind','locale','goalId','timezone','localDay'].some(field=>existing.entry[field]!==input[field]))
     throw new AppError('NATIVE_DRAFT_SCOPE_CHANGED',409)
    try{assertNativeJournalScopeUnchanged(existing.entry,input)}catch{throw new AppError('NATIVE_JOURNAL_SCOPE_INVALID',409)}
    identity=assertClarityJournalIdentityUnchanged(existing.entry,input)
   }
  }
 }catch(error){
  if(error instanceof AppError)throw error
  throw new AppError('CLARITY_JOURNAL_SCOPE_INVALID',409)
 }
 if(!identity.courseRunId&&!identity.reportId)return existing
 // A private note does not allocate a run or use its provider. Validate the
 // installed owner binding even while trusted transport writes are disabled.
 if(!await clarityRunTablesPresent(db)){
  if(identity.courseRunId)throw new AppError('CLARITY_RUN_UNAVAILABLE',503)
  return existing // ordinary legacy homework remains supported
 }
 if(identity.courseRunId){
  const owned=(await db.query('select id from app_private.clarity_course_runs where account_id=$1 and id=$2',[actor.id,identity.courseRunId])).rows[0]
  if(!owned)throw new AppError('CLARITY_RUN_NOT_FOUND',404)
 }
 if(identity.reportId){
  const row=(await db.query('select course_run_id,course_day from app_private.clarity_course_run_sessions where account_id=$1 and protocol_id=$2',[actor.id,identity.reportId])).rows[0]
  try{assertClarityJournalBinding(identity,row?{courseRunId:row.course_run_id,day:Number(row.course_day)}:null)}
  catch{throw new AppError('CLARITY_JOURNAL_SCOPE_INVALID',409)}
 }
 return existing
}
export function createDaybookJournalRepository(config){
 return {
  async list(actor,input={}){
   const {limit,before}=journalPage(input)
   return transaction(config,actor,async db=>{
    await active(db,actor)
    const cursor=before?await rowFor(db,actor,before):null
    if(before&&!cursor) throw new AppError('JOURNAL_CURSOR_UNAVAILABLE',409)
    const rows=(await db.query(`select ${columns} from app_private.daybook_entries where account_id=$1`+
     (cursor?' and (created_at,id)<($3::timestamptz,$4::uuid)':'')+' order by created_at desc,id desc limit $2',
     cursor?[actor.id,limit+1,cursor.created_at,cursor.id]:[actor.id,limit+1])).rows
    const page=rows.slice(0,limit)
    return {entries:page.map(row=>view(row,actor,config)),nextCursor:rows.length>limit?page.at(-1).id:null}
   })
  },
  async read(actor,id){
   requireUUID(id)
   return transaction(config,actor,async db=>{
    await active(db,actor)
    const row=await rowFor(db,actor,id)
    if(!row) throw new AppError('NOT_FOUND',404)
    return {entry:view(row,actor,config,{includeCorrectionHistory:true})}
   })
  },

  // Server-owned lease metadata shares the encrypted owner record but never
  // changes the client text revision or receipt fingerprint. The same owner
  // lock serializes it with journal writes; no provider call is made in SQL.
  async analysisVoiceClock(actor,{id,personaId,locale,leaseId},action,hardDeadline=null){
   requireUUID(id);requireUUID(leaseId)
   if(!['claim','activate','settle'].includes(action))throw new AppError('ANALYSIS_VOICE_CLOCK_INVALID',400)
   return transaction(config,actor,async db=>{
    await active(db,actor,true)
    const row=await rowFor(db,actor,id)
    if(!row){if(action==='settle')return null;throw new AppError('NOT_FOUND',404)}
    const payload=openSealed(row.payload_ciphertext,context(actor,id),config)
    if(payload?.coachFormatCheckpoint!==undefined||isCoachFormatJournalSource(payload))throw new AppError('COACH_FORMAT_JOURNAL_READ_ONLY',409)
    const record=readAnalysisJournal({...payload,id:row.id,revision:row.revision},{id,personaId,locale})
    if(!record||(action!=='settle'&&record.protocol.status!=='draft'))throw new AppError('ANALYSIS_VOICE_CLOCK_INVALID',409)
    // Database time is the durable authority across server instances.
    const now=Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0]?.now_ms)
    let clock
    try{
     clock=action==='claim'?claimAnalysisVoiceClock(payload.analysisVoiceClock,leaseId,now):
      action==='activate'?activateAnalysisVoiceClock(payload.analysisVoiceClock,leaseId,now,hardDeadline):
      settleAnalysisVoiceClock(payload.analysisVoiceClock,leaseId,now)
    }catch(error){throw new AppError(['ANALYSIS_VOICE_BUSY','ANALYSIS_VOICE_TIME_LIMIT'].includes(error.message)?error.message:'ANALYSIS_VOICE_CLOCK_INVALID',409)}
    // Resolve and pin the exact published definition in the owner-locked transaction.
    const analysisPrompt=action==='claim'?await resolveExpressAnalysisPrompt(db,payload.analysisPromptPin):null
    const ciphertext=seal({...payload,analysisVoiceClock:clock,...(analysisPrompt?{analysisPromptPin:analysisPrompt.pin}:{})},context(actor,id),config)
    const write=await db.query('update app_private.daybook_entries set payload_ciphertext=$3 where id=$1 and account_id=$2 and revision=$4 returning id',[id,actor.id,ciphertext,row.revision])
    if(write.rowCount!==1)throw new AppError('JOURNAL_REVISION_CONFLICT',409)
    return {...analysisVoiceBudgetView(clock,now),deadlineAt:action==='activate'?clock.lease.deadlineAt:null,...(analysisPrompt?{analysisTemplate:analysisPrompt.template,analysisProtocol:record.protocol}:{})}
   })
  },
  async save(actor,raw){
   const input=journalWrite(raw),fingerprint=operationHash({operation:'save',input},config)
   if(isDreamsLiveJournalSource(input))throw new AppError('DREAMS_LIVE_READ_ONLY',409)
   if(input.id===v16AssignmentId(actor.id)||isV16AssignmentEntry(input))throw new AppError('V16_ASSIGNMENT_READ_ONLY',409)
   if(isCoachFormatJournalSource(input))throw new AppError('COACH_FORMAT_JOURNAL_READ_ONLY',409)
   return transaction(config,actor,async db=>{
    // Serialize all writes for this account, including request retries and deletion.
    await active(db,actor,true)
    const prior=await receipt(db,actor,input,'save',fingerprint)
    if(prior){
     const row=await rowFor(db,actor,input.id)
     if(!row) throw new AppError('JOURNAL_ENTRY_DELETED',410)
     if(row.revision!==prior.revision) throw new AppError('JOURNAL_REVISION_ADVANCED',409)
     return {entry:view(row,actor,config),saved:true,replayed:true}
    }
    if((await db.query("select 1 from app_private.daybook_entry_receipts where account_id=$1 and entry_id=$2 and operation='delete' limit 1",[actor.id,input.id])).rows.length) throw new AppError('JOURNAL_ENTRY_DELETED',410)
    const existing=await verifyCourseScope(db,actor,config,input)
    await verifyV13JournalWrite(db,actor,existing?.entry??null,input)
    try{assertProgressJournalWrite(existing?.entry??null,input)}catch{throw new AppError('PERSONAL_PROGRESS_INVALID',409)}
    try{assertAnalysisJournalWrite(existing?.entry??null,input)}catch{throw new AppError('ANALYSIS_JOURNAL_SCOPE_INVALID',409)}
    const correctionHistory=nextCorrectionHistory(existing,input)
    if(input.goalId){
     const sameGoal=existing?.entry.goalId===input.goalId
     // New links require an accepted goal. Existing historical links survive completion.
     if(!(await db.query("select id from app_private.coaching_goals where id=$1 and account_id=$2 and (status in ('accepted','active','in_progress') or $3::boolean)",[input.goalId,actor.id,Boolean(sameGoal)])).rows.length)throw new AppError('JOURNAL_GOAL_UNAVAILABLE',409)
    }
    const {id,revision}=input
    const existingMaterial=existing?.entry.material
    if(input.material&&revision>0&&
       (existingMaterial?.kind!==input.material.kind||existingMaterial.id!==input.material.id))
     throw new AppError('JOURNAL_MATERIAL_CHANGED',409)
    const material=existingMaterial||input.material
    const materialVersion=material&&(existing?existing.materialVersion:
     await readCoachMaterialVersion(db,config,actor,material))
    if(material&&!materialVersion)throw new AppError('JOURNAL_MATERIAL_UNAVAILABLE',404)
    const payload={text:input.text,tags:input.tags,kind:input.kind,locale:input.locale,timezone:input.timezone,localDay:input.localDay,goalId:input.goalId,
     ...(material?{material,materialVersion}:{}),...(correctionHistory!==undefined?{correctionHistory}:{}),...(existing?.analysisVoiceClock!==undefined?{analysisVoiceClock:existing.analysisVoiceClock}:{}),...(existing?.analysisClientNotice!==undefined?{analysisClientNotice:existing.analysisClientNotice}:{}),...(existing?.analysisPromptPin!==undefined?{analysisPromptPin:existing.analysisPromptPin}:{})}
    if(input.nativeDraft!==undefined)payload.nativeDraft=input.nativeDraft
    const ciphertext=seal(payload,context(actor,id),config)
    let row
    if(revision===0){
     row=(await db.query(`insert into app_private.daybook_entries(id,account_id,payload_ciphertext,revision) values($1,$2,$3,1) on conflict do nothing returning ${columns}`,[id,actor.id,ciphertext])).rows[0]
    }else{
     row=(await db.query(`update app_private.daybook_entries set payload_ciphertext=$3,revision=revision+1,updated_at=now() where id=$1 and account_id=$2 and revision=$4 returning ${columns}`,[id,actor.id,ciphertext,revision])).rows[0]
    }
    if(!row) throw new AppError('JOURNAL_REVISION_CONFLICT',409)
    await recordReceipt(db,actor,input,'save',fingerprint,row.revision)
    // Readback inside the committed transaction, using the stored ciphertext.
    return {entry:view(row,actor,config),saved:true,replayed:false}
   })
  },
  async remove(actor,raw){
   const input=journalDelete(raw),fingerprint=operationHash({operation:'delete',input},config)
   if(input.id===v16AssignmentId(actor.id))throw new AppError('V16_ASSIGNMENT_READ_ONLY',409)
   return transaction(config,actor,async db=>{
    await active(db,actor,true)
    if(await receipt(db,actor,input,'delete',fingerprint)) return {id:input.id,deleted:true,replayed:true}
    const deleted=(await db.query('delete from app_private.daybook_entries where account_id=$1 and id=$2 and revision=$3 returning id',[actor.id,input.id,input.revision])).rows[0]
    if(!deleted) throw new AppError('JOURNAL_REVISION_CONFLICT',409)
    await recordReceipt(db,actor,input,'delete',fingerprint,input.revision)
    return {id:input.id,deleted:true,replayed:false}
   })
  },
 }
}

// Private Dreams transport uses the SAME owner-locked encrypted Daybook and
// connection lease as Express Analysis. No new tables or public write surface.
const dreamsError=(code='DREAMS_LIVE_INVALID',status=409)=>new AppError(code,status)
async function dreamsNow(db){
 const now=Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms')).rows[0]?.now_ms)
 if(!Number.isSafeInteger(now)||now<0)throw dreamsError()
 return now
}
async function dreamsTemplate(db){
 return assertDreamsLiveTemplate(await resolveProtocolTemplate(db,{sessionId:'clarity_day_1',releaseId:DREAMS_INTRO_SOURCE_RELEASE,templateVersion:DREAMS_INTRO_SOURCE_VERSION}))
}
function decodeDreams(row,actor,config){
 if(!row)return null
 const payload=openSealed(row.payload_ciphertext,context(actor,row.id),config)
 if(!isDreamsLiveJournalSource(payload))return null
 const record=readDreamsLiveJournal(view(row,actor,config))
 if(!record)throw dreamsError('DREAMS_LIVE_RECORD_INVALID',503)
 return {row,payload,record}
}
async function dreamsScan(db,actor,config){
 let cursor=null,draft=null,reviewed=null
 for(let page=0;page<20;page++){
  const args=cursor?[actor.id,cursor.at,cursor.id,51]:[actor.id,51]
  const sql='select '+columns+",to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') as cursor_at from app_private.daybook_entries where account_id=$1"+(cursor?' and (created_at,id)<($2::timestamptz,$3::uuid)':'')+' order by created_at desc,id desc limit $'+(cursor?4:2)
  const rows=(await db.query(sql,args)).rows
  for(const row of rows.slice(0,50)){
   const value=decodeDreams(row,actor,config)
   if(value?.record.status==='draft'&&!draft)draft=value
   if(value?.record.status==='reviewed'&&!reviewed)reviewed=value
   if(draft&&reviewed)return {draft,reviewed}
  }
  if(rows.length<=50)return {draft,reviewed}
  const last=rows[49]
  if(!last?.cursor_at||cursor?.id===last.id)break
  cursor={at:last.cursor_at,id:last.id}
 }
 throw dreamsError('DREAMS_LIVE_LOOKUP_UNAVAILABLE',503)
}
function dreamsView(value,template,now){
 if(!value)return null
 const {record,row,payload}=value,progress=dreamsLiveProjection(record,template),budget=analysisVoiceBudgetView(payload.analysisVoiceClock,now)
 return {id:record.id,personaId:record.personaId,locale:record.locale,revision:row.revision,status:record.status,
  startedAt:record.startedAt,completedAt:record.completedAt,usedMs:budget.usedMs,busy:budget.busy,
  remainingMs:Math.max(0,DREAMS_LIVE_MAX_MS-budget.usedMs),readyToSave:progress.readyToSave,
  missing:progress.missing,rows:progress.rows.map(f=>({id:f.id,label:f.label,status:f.status,quote:f.quote||'',...(Number.isInteger(f.current)?{current:f.current}:{})}))}
}
async function writeDreams(db,actor,config,value,record,clock){
 const normalized=normalizeDreamsLiveRecord(record),text=dreamsLiveJournalText(normalized)
 const payload={...value.payload,text,analysisVoiceClock:normalizeAnalysisVoiceClock(clock)}
 const revisionDelta=text===value.payload.text?0:1
 const row=(await db.query('update app_private.daybook_entries set payload_ciphertext=$3,revision=revision+$5,updated_at=case when $5=1 then now() else updated_at end where account_id=$1 and id=$2 and revision=$4 returning '+columns,
  [actor.id,record.id,seal(payload,context(actor,record.id),config),value.row.revision,revisionDelta])).rows[0]
 if(!row)throw dreamsError('JOURNAL_REVISION_CONFLICT')
 const saved=decodeDreams(row,actor,config)
 if(!saved||saved.payload.text!==text)throw dreamsError('DREAMS_LIVE_SAVE_UNCONFIRMED',503)
 return saved
}
async function newDreams(db,actor,config,{personaId,locale,timezone,now,clock}){
 const id=randomUUID(),record=newDreamsLiveRecord({id,personaId,locale,startedAt:new Date(now).toISOString()})
 const input=journalWrite({id,operationId:id,revision:0,text:dreamsLiveJournalText(record),tags:[DREAMS_LIVE_TAG],kind:'note',locale,timezone,localDay:localJournalDay(new Date(now).toISOString(),timezone),goalId:null})
 const {id:discardId,operationId,revision,...values}=input
 const payload={...values,analysisVoiceClock:normalizeAnalysisVoiceClock(clock)}
 const row=(await db.query('insert into app_private.daybook_entries(id,account_id,payload_ciphertext,revision) values($1,$2,$3,1) returning '+columns,[id,actor.id,seal(payload,context(actor,id),config)])).rows[0]
 if(!row)throw dreamsError('DREAMS_LIVE_SAVE_UNCONFIRMED',503)
 const saved=decodeDreams(row,actor,config)
 if(!saved||saved.payload.text!==payload.text)throw dreamsError('DREAMS_LIVE_SAVE_UNCONFIRMED',503)
 return saved
}
export function createDreamsLiveRepository(config){
 return {
  async preview(actor,id=null){
   return transaction(config,actor,async db=>{
    await active(db,actor)
    const now=await dreamsNow(db)
    if(id!==null){
     requireUUID(id)
     const value=decodeDreams(await rowFor(db,actor,id),actor,config)
     if(!value)throw dreamsError('NOT_FOUND',404)
     return {record:dreamsView(value,await dreamsTemplate(db),now)}
    }
    const {draft,reviewed}=await dreamsScan(db,actor,config)
    if(!draft&&!reviewed)return {draft:null,reviewed:null}
    const template=await dreamsTemplate(db)
    return {draft:dreamsView(draft,template,now),reviewed:dreamsView(reviewed,template,now)}
   })
  },
  async completion(actor){
   return transaction(config,actor,async db=>{
    await active(db,actor)
    const {reviewed}=await dreamsScan(db,actor,config)
    if(!reviewed)return {schema:'HH_DREAMS_INTRO_COMPLETION_V1',accountId:actor.id,status:'not-complete'}
    if(!dreamsLiveCompletion(reviewed.record,await dreamsTemplate(db)))throw dreamsError('DREAMS_LIVE_RECORD_INVALID',503)
    return {schema:'HH_DREAMS_INTRO_COMPLETION_V1',accountId:actor.id,status:'complete',protocolId:reviewed.record.id,mode:'private-live'}
   })
  },
  async prepare(actor,{personaId,locale,timezone,mode,previousId,previousRevision,voiceConsent,storageConsent}){
   if(!dreamsLiveCoach(personaId,locale)||voiceConsent!==true||storageConsent!==true||!['start','continue','restart'].includes(mode))throw dreamsError()
   return transaction(config,actor,async db=>{
    await active(db,actor,true)
    const now=await dreamsNow(db),template=await dreamsTemplate(db),{draft,reviewed}=await dreamsScan(db,actor,config)
    if(reviewed)throw dreamsError('DREAMS_LIVE_ALREADY_REVIEWED')
    if(!draft){
     if(mode!=='start'||previousId!==null||previousRevision!==null)throw dreamsError('DREAMS_LIVE_RECOVERY_CHANGED')
     return {record:dreamsView(await newDreams(db,actor,config,{personaId,locale,timezone,now}),template,now)}
    }
    if(mode==='start'||draft.record.id!==previousId||draft.row.revision!==previousRevision)throw dreamsError('DREAMS_LIVE_RECOVERY_CHANGED')
    const budget=analysisVoiceBudgetView(draft.payload.analysisVoiceClock,now)
    if(budget.busy)throw dreamsError('ANALYSIS_VOICE_BUSY')
    // The old provider lease must be retired before any cross-coach recovery.
    // A restart preserves the spent free minutes and the prior encrypted record.
    const clock={version:1,usedMs:budget.usedMs,lease:null}
    if(mode==='continue'){
     if(locale!==draft.record.locale)throw dreamsError('DREAMS_LIVE_LANGUAGE_PIN')
     const saved=await writeDreams(db,actor,config,draft,{...draft.record,personaId},clock)
     return {record:dreamsView(saved,template,now)}
    }
    await writeDreams(db,actor,config,draft,{...draft.record,status:'superseded'},clock)
    return {record:dreamsView(await newDreams(db,actor,config,{personaId,locale,timezone,now,clock}),template,now)}
   })
  },
  async lease(actor,{id,personaId,locale,leaseId},action,{hardDeadline=null,rows=null}={}){
   requireUUID(id);requireUUID(leaseId)
   if(!['claim','activate','observe','settle'].includes(action))throw dreamsError()
   return transaction(config,actor,async db=>{
    await active(db,actor,true)
    const value=decodeDreams(await rowFor(db,actor,id),actor,config)
    if(!value){if(action==='settle')return null;throw dreamsError('NOT_FOUND',404)}
    const {record,payload}=value
    if(record.personaId!==personaId||record.locale!==locale||record.status!=='draft')throw dreamsError()
    const now=await dreamsNow(db),template=await dreamsTemplate(db)
    let clock=normalizeAnalysisVoiceClock(payload.analysisVoiceClock),next=record
    const budget=analysisVoiceBudgetView(clock,now),remaining=DREAMS_LIVE_MAX_MS-budget.usedMs
    if(action==='claim'){
     if(remaining<=0||dreamsLiveProjection(record,template).readyToSave)throw dreamsError('DREAMS_LIVE_TIME_OR_REVIEW')
     clock=claimAnalysisVoiceClock(clock,leaseId,now)
    }else if(action==='activate'){
     if(!Number.isSafeInteger(hardDeadline)||remaining<=0)throw dreamsError('DREAMS_LIVE_TIME_OR_REVIEW')
     clock=activateAnalysisVoiceClock(clock,leaseId,now,Math.min(hardDeadline,now+remaining))
    }else if(action==='observe'){
     if(clock.lease?.id!==leaseId||clock.lease.phase!=='active'||now>clock.lease.deadlineAt)throw dreamsError('DREAMS_LIVE_LEASE_CHANGED')
     if(!dreamsLiveProjection(record,template).readyToSave)next=appendDreamsLiveObserved(record,rows,leaseId)
    }else clock=settleAnalysisVoiceClock(clock,leaseId,now)
    const saved=await writeDreams(db,actor,config,value,next,clock)
    return {record:saved.record,template,deadlineAt:action==='activate'?clock.lease.deadlineAt:null,view:dreamsView(saved,template,now)}
   })
  },
  async review(actor,{id,revision,consent}){
   requireUUID(id)
   if(consent!==true||!Number.isSafeInteger(revision)||revision<1)throw dreamsError()
   return transaction(config,actor,async db=>{
    await active(db,actor,true)
    const value=decodeDreams(await rowFor(db,actor,id),actor,config)
    if(!value)throw dreamsError('NOT_FOUND',404)
    const now=await dreamsNow(db),template=await dreamsTemplate(db),{record,payload}=value
    if(record.status==='reviewed'&&dreamsLiveCompletion(record,template))return {record:dreamsView(value,template,now),saved:true}
    const budget=analysisVoiceBudgetView(payload.analysisVoiceClock,now)
    if(record.status!=='draft'||value.row.revision!==revision||budget.busy||!dreamsLiveProjection(record,template).readyToSave)throw dreamsError('DREAMS_LIVE_REVIEW_REQUIRED')
    const saved=await writeDreams(db,actor,config,value,{...record,status:'reviewed',completedAt:new Date(now).toISOString()},{version:1,usedMs:budget.usedMs,lease:null})
    if(!dreamsLiveCompletion(saved.record,template))throw dreamsError('DREAMS_LIVE_SAVE_UNCONFIRMED',503)
    return {record:dreamsView(saved,template,now),saved:true}
   })
  }
 }
}
