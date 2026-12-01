import 'server-only'
import {createHash} from 'node:crypto'
import {transaction} from './database.js'
import {lockCourseOwner} from './course-access.js'
import {coachCourseGateRequest,coachCourseGateTransition,coachCourseGateRetry,coachCourseGateView,coachCourseGateArchiveMatches,coachCourseGateRecallTarget} from '../coaching/coach-course-gate-draft.mjs'
import {clientMemoryEnabled,readClientMemoryConsent} from './client-memory-store.js'
import {readOwnerCheckpointMemory} from './my-coach-memory-selection.js'
import {seal,openSealed} from './crypto.js'
import {assertCoachProfileArchiveProof,issueCoachProfileArchiveProof} from './my-coach-profile-proof.js'
import {coachProfileArchiveExtends,COACH_PROFILE_ARCHIVE_FIELDS} from '../coaching/coach-profile-archive-v3.mjs'
import {coachProfileDraftRequestV3,coachProfileDraftTransitionV3,coachProfileDraftActiveV3,
 coachProfileDraftViewV3} from '../coaching/coach-profile-draft-v3.mjs'
import {AppError} from '../assessments/contracts.js'
import {getCoachPersona,PUBLIC_COACH_PERSONA_IDS} from '../coaching/persona-registry.mjs'
import {clarityCourseDay} from '../coaching/clarity-course.mjs'
import {resolveClarityDialogueRelease} from '../coaching/clarity-scenario-releases.mjs'
import {readClarityCourseClockInTransaction} from './clarity-course-clock-store.js'
import {readClarityBoundStart,readClarityResumeBindings,readClarityRun,clarityRunStorageEnabled,clarityRunTablesPresent} from './clarity-course-runs.js'
import {clarityResumeRunId,clarityResumeMatches} from '../coaching/clarity-resume-scope.mjs'
import {clarityClockResumeTime} from '../coaching/clarity-course-clock.mjs'
import {clarityRelayArchiveMatches,clarityRelayHandoffEligible} from '../coaching/clarity-course-runs.mjs'
import {clarityRelayRecoveryProof} from '../coaching/clarity-relay-entry.mjs'
import {clarityCourseEnabled} from './clarity-course-access.js'
import {coachCourseHandoffEligible} from '../coaching/coach-course-continuity.mjs'
import {coachReviewScenarioVersion} from '../coaching/coach-course-protocol-schema.mjs'
import {deriveCoachDraftReview,coachConversationReviewMatches,normalizeMyCoachDraft,draftTranscriptPrefix,coachDraftRecoveryContext,validDraftRevision,coachDraftReviewDecision,coachDraftListSummary,coachDraftMatchesResume,coachDraftDurationExtends,coachPrivateHandoffEligible,coachPrivateHandoffExtends,inheritStoredDialogueRelease} from '../personal-coaching/protocol-draft.mjs'
import {isMyCoachProtocolId,normalizeMyCoachProtocolCursor} from '../personal-coaching/protocol-archive.mjs'
import {assertBusinessProtocolBinding} from '../commerce/business-course-binding.mjs'
import {directCoachRecoveryScope,requireDirectCoachRecovery,issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'

const context=(actor,id)=>({accountId:actor.id,recordId:id.toLowerCase(),field:'my_coach.draft'})
async function recoveryConsentRevision(db,actor){
 if(!clientMemoryEnabled())return null
 return (await readClientMemoryConsent(db,actor.id,{lockOwner:true})).revision
}
const conflict=()=>new AppError('MY_COACH_DRAFT_CONFLICT',409)
const invalid=()=>new AppError('MY_COACH_DRAFT_INVALID',400)
async function active(db,actor){
 if(!(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active'",[actor.id])).rows[0])
  throw new AppError('ACCOUNT_REQUIRED',401)
}
export function lockCoachProtocolIdentity(db,actor,id){
 // Serialize first insert, retry, discard and promotion even if the row is absent.
 return db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[actor.id+':my-coach:'+id.toLowerCase()])
}
export async function lockCoachDraft(db,actor,id){
 await lockCoachProtocolIdentity(db,actor,id)
 return (await db.query('select protocol_id,revision,state,payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2 for update',[actor.id,id.toLowerCase()])).rows[0]||null
}
function unpack(row,actor,config){
 const value=openSealed(row.payload_ciphertext,context(actor,row.protocol_id),config)
 if(!value||value.protocol?.id?.toLowerCase()!==String(row.protocol_id).toLowerCase()||
  value.protocol.provenance!=='client_autosaved_unreviewed_draft')throw new AppError('MY_COACH_DRAFT_UNAVAILABLE',503)
 return {...value,id:row.protocol_id,revision:row.revision,updatedAt:new Date(row.updated_at).toISOString()}
}
// Owner-scoped name-only greeting lookup.
export async function readBusinessDraftState(db, actor, config, binding) {
 const row=(await db.query("select protocol_id,revision,state,payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2",[actor.id,binding.protocolId])).rows[0]
 if(!row)return {summary:null,closed:false}
 if(row.state!=='active')return {summary:null,closed:true}
 const item=unpack(row,actor,config)
 if(item.courseSessionId!==binding.courseSessionId||item.protocol.courseScenarioVersion!==binding.courseScenarioVersion)throw conflict()
 return {summary:coachDraftListSummary(item),closed:false}
}
export async function latestCoachGreetingDraft(db,actor,config){
 const row=(await db.query("select protocol_id,revision,payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and state='active' order by updated_at desc,protocol_id desc limit 1",[actor.id])).rows[0]
 if(!row)return null
 const value=unpack(row,actor,config)
 return {opening:value.protocol.opening,updatedAt:value.updatedAt}
}
// Owner-only read; never includes discarded or current drafts.
export async function latestCoachRecallDraft(db,actor,config,excludeId){
 const values=excludeId?[actor.id,excludeId]:[actor.id]
 const rows=(await db.query("select protocol_id,revision,payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and state='active'"+(excludeId?' and protocol_id<>$2::uuid':'')+' order by updated_at desc,protocol_id desc limit 1',values)).rows
 return rows[0]?unpack(rows[0],actor,config):null
}
// Older clients could omit the dialogue release. Restore it only from the
// immutable owner/run/day/protocol binding, leaving the encrypted draft intact.
function withBoundDialogueRelease(value,binding){
 if(!binding||value.protocol.dialogueRelease===binding.dialogueRelease)return value
 let protocol
 try{
  protocol=inheritStoredDialogueRelease(value.protocol,{id:binding.protocolId,courseSessionId:'clarity_day_'+binding.day,dialogueRelease:binding.dialogueRelease})
 }catch{throw conflict()}
 if(protocol.dialogueRelease!==binding.dialogueRelease)throw conflict()
 return {...value,protocol:{...value.protocol,dialogueRelease:protocol.dialogueRelease}}
}
// Never return the encrypted server ledger to the browser.
function publicDraft(value,includeProfile=false){
 const {profileDirectorV3,courseGate,draftCourseReview,recoveryDecision,entryRecoverySessionId,traversalHistory,...visible}=value
 const savedReview=courseGate?null:draftCourseReview||deriveCoachDraftReview(value.protocol,value.courseSessionId,value.traversal)
 return {...visible,...(savedReview?{draftCourseReview:savedReview}:{}),...(courseGate?{courseGateArchive:{review:courseGate.review||null,scenarioVersion:courseGate.scenarioVersion||null}}:{}),...(includeProfile&&profileDirectorV3?{profileStep:coachProfileDraftViewV3(value)}:{}),...(includeProfile&&courseGate?{courseGateStep:coachCourseGateView(value)}:{})}
}
export async function saveCoachDraft(config,actor,input,{headers}={}){
 return transaction(config,actor,db=>saveCoachDraftInTransaction(db,config,actor,input,{headers}))
}
export async function saveCoachDraftInTransaction(db,config,actor,input,{headers,readBindings=readClarityResumeBindings}={}){
 if(input.consent!==true||!validDraftRevision(input.revision))throw invalid()
 let value
 try{value=normalizeMyCoachDraft(input.value);assertCoachProfileArchiveProof(config,actor,value.protocol)}catch{throw invalid()}
 const id=value.protocol.id.toLowerCase()

 await active(db,actor)
 const row=await lockCoachDraft(db,actor,id)
 const bindings=await readBindings(db,actor,config,[{id,courseSessionId:value.courseSessionId}],{includeVisits:true})
 const relayBinding=bindings.get(id)
 if(clarityCourseDay(value.courseSessionId)&&value.protocol.courseScenarioVersion&&!relayBinding)throw conflict()
 if(relayBinding?.dialogueRelease&&value.protocol.dialogueRelease===undefined){
  const inherited=inheritStoredDialogueRelease(value.protocol,{id:relayBinding.protocolId,courseSessionId:'clarity_day_'+relayBinding.day,dialogueRelease:relayBinding.dialogueRelease})
  value=normalizeMyCoachDraft({...value,protocol:inherited})
 }
 if(row&&row.state!=='active')throw conflict()
 const reviewed=(await db.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[actor.id,id])).rows[0]
 if(reviewed)throw conflict()
 await assertBusinessProtocolBinding(db,actor,value.protocol,value.courseSessionId)
 const old=row?unpack(row,actor,config):null
 const draftCourseReview=deriveCoachDraftReview(value.protocol,value.courseSessionId,old?.traversal)
 const checkpoint=draftCourseReview?{...value,draftCourseReview}:value
 if(old){
  if(old.courseGate)throw conflict() // only the server-owned thematic step may advance this draft
  if(input.revision===row.revision){
   if(JSON.stringify({courseSessionId:old.courseSessionId,...(old.privateProfileV3Requested===true?{privateProfileV3Requested:true}:{}),protocol:old.protocol})!==JSON.stringify(value))throw conflict()
   return {saved:true,id:value.protocol.id,revision:row.revision}
  }
  // An active server profile owns its revision; a normal browser checkpoint
  // cannot overwrite its outstanding question, source events or receipt.
  if(coachProfileDraftActiveV3(old))throw conflict()
  if(relayBinding&&!clarityRelayArchiveMatches(relayBinding,value.protocol,{from:old.protocol.turns.length}))throw conflict()
  if(old.traversal){
   if(old.recoveryDecision?.sessionId!==actor.claims?.session_id)throw conflict()
   const boundary=old.traversal.startTurnIndex
   if(JSON.stringify(value.protocol.turns.slice(0,boundary))!==JSON.stringify(old.protocol.turns.slice(0,boundary)))throw conflict()
  }
  if(old.traversal?.afterVisitId){
   const boundary=old.traversal.startTurnIndex
   const visits=relayBinding?.relayVisits||[]
   const previous=visits.findIndex(visit=>visit.visitId===old.traversal.afterVisitId)
   const eligible=new Set(visits.slice(previous+1).map(visit=>visit.visitId))
   if(previous<0||value.protocol.turns.slice(boundary).some(turn=>!eligible.has(turn.visitId)))throw conflict()
  }
  if(input.revision!==row.revision+1||old.courseSessionId!==value.courseSessionId||old.protocol.courseScenarioVersion!==value.protocol.courseScenarioVersion||
    Boolean(old.privateProfileV3Requested)!==Boolean(value.privateProfileV3Requested)||
    !draftTranscriptPrefix(old.protocol,value.protocol)||!coachPrivateHandoffExtends(old,value.protocol)||(!clarityCourseDay(old.courseSessionId)&&!coachDraftDurationExtends(old.protocol,value.protocol))||!coachProfileArchiveExtends(old.protocol,value.protocol))throw conflict()
  const updated=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning revision",
   [actor.id,id,input.revision,seal({...checkpoint,...(old.traversal?{traversal:old.traversal,traversalHistory:old.traversalHistory}:{}),...(old.privateCoachId?{privateCoachId:old.privateCoachId}:{}),
    ...(old.recoveryDecision?{recoveryDecision:old.recoveryDecision}:{}),
    ...(old.entryRecoverySessionId?{entryRecoverySessionId:old.entryRecoverySessionId}:{})},context(actor,id),config),row.revision])
  if(updated.rows.length!==1)throw conflict()
 }else{
  if(input.revision!==1||relayBinding&&!clarityRelayArchiveMatches(relayBinding,value.protocol))throw conflict()
  const entryRecoverySessionId=headers?.get('x-hh-coach-protocol-id')?
   await requireStructuredCoachRecovery(db,config,actor,{...checkpoint,id},input,headers,{initial:true}):null
  const initialCheckpoint=entryRecoverySessionId?{...checkpoint,entryRecoverySessionId}:checkpoint
  await db.query("insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,payload_ciphertext) values($1,$2,$3,$4)",
   [actor.id,id,1,seal(initialCheckpoint,context(actor,id),config)])
 }
 return {saved:true,id:value.protocol.id,revision:input.revision}
}
export async function listCoachDrafts(config,actor,options={}){
 const {view,personaId,courseSessionId,courseRunId}=options
 if(courseRunId!=null&&(!clarityResumeRunId(courseRunId)||view!=='summary'||!clarityCourseDay(courseSessionId)))throw invalid()
 if(view!==undefined&&view!==null&&view!=='summary')throw invalid()
 if(personaId!==undefined&&personaId!==null&&(view!=='summary'||!getCoachPersona(personaId)))throw invalid()
 if(courseSessionId!==undefined&&courseSessionId!==null&&(view!=='summary'||!clarityCourseDay(courseSessionId)))throw invalid()
 let cursor
 try{cursor=normalizeMyCoachProtocolCursor(options)}catch{throw invalid()}
 return transaction(config,actor,async db=>{
  await active(db,actor)
  const values=cursor?[actor.id,cursor.before,cursor.beforeId]:[actor.id]
  let extra=cursor?' and (updated_at,protocol_id)<($2::timestamptz,$3::uuid)':''
  if(courseRunId){
   if(!await clarityRunTablesPresent(db))throw new AppError('CLARITY_RUN_UNAVAILABLE',503)
   values.push(courseRunId,clarityCourseDay(courseSessionId))
   extra+=' and protocol_id in (select protocol_id from app_private.clarity_course_run_sessions where account_id=$1 and course_run_id=$'+(values.length-1)+' and course_day=$'+values.length+')'
  }
  const {rows}=await db.query("select protocol_id,revision,payload_ciphertext,updated_at,to_char(updated_at AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"') as cursor_at from app_private.my_coach_protocol_drafts where account_id=$1 and state='active'"+extra+' order by updated_at desc,protocol_id desc limit 21',values)
  const page=rows.slice(0,20),last=page.at(-1),hasMore=rows.length>20
  // Filter after decrypting the existing owner-scoped page. The cursor still
  // advances over the original page, even if no draft matches this persona.
  const unpacked=page.map(row=>unpack(row,actor,config))
  const courseItems=view==='summary'?unpacked.filter(item=>clarityCourseDay(item.courseSessionId)):[]
  const bindings=await readClarityResumeBindings(db,actor,config,courseItems,{includeVisits:true,readOnly:true})
  const drafts=unpacked.map(item=>withBoundDialogueRelease(item,bindings.get(item.id.toLowerCase())))
  const selected=personaId?drafts.filter(item=>coachDraftMatchesResume(item,personaId,courseSessionId)||
   (courseSessionId===item.courseSessionId&&clarityRelayHandoffEligible(item,bindings.get(item.id.toLowerCase())))):courseSessionId?drafts.filter(item=>item.courseSessionId===courseSessionId):drafts
  if(courseRunId&&drafts.some(item=>item.courseSessionId!==courseSessionId||!clarityResumeMatches(bindings.get(item.id.toLowerCase()),courseRunId)))throw conflict()
  const clock=courseItems.some(item=>!bindings.has(item.id.toLowerCase()))?await readClarityCourseClockInTransaction(db,config,actor):null
  const boundStart=courseRunId&&!cursor&&!hasMore&&drafts.length===0?await readClarityBoundStart(db,actor,config,courseRunId,clarityCourseDay(courseSessionId)):null
  return {drafts:view==='summary'?selected.map(item=>coachDraftListSummary(item,clock,bindings.get(item.id.toLowerCase()))):selected.map(item=>publicDraft(item)),hasMore,nextCursor:hasMore?{before:last.cursor_at,beforeId:last.protocol_id}:null,...(boundStart?{boundStart}:{})}
 })
}
export async function discardCoachDraft(config,actor,input){
 if(input.confirmed!==true||!isMyCoachProtocolId(input.id))throw invalid()
 const id=input.id.toLowerCase()
 return transaction(config,actor,async db=>{
  await active(db,actor)
  const row=await lockCoachDraft(db,actor,id)
  if(row?.state==='active')await db.query("update app_private.my_coach_protocol_drafts set state='discarded',payload_ciphertext=null,updated_at=now() where account_id=$1 and protocol_id=$2",[actor.id,id])
  else if(!row)await db.query("insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,state) values($1,$2,1,'discarded')",[actor.id,id])
  return {deleted:true,id}
 })
}
// Called by the existing immutable reviewed-archive writer inside its transaction.
export async function assertCoachDraftReview(db,actor,config,protocol,revision,readBindings=readClarityResumeBindings){
 const row=await lockCoachDraft(db,actor,protocol.id)
 const existing=(await db.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[actor.id,protocol.id.toLowerCase()])).rows[0]
 const decision=coachDraftReviewDecision(row,revision,Boolean(existing))
 if(decision==='invalid')throw invalid()
 if(decision==='conflict')throw conflict()
 // Versioned verified reviews must match the server-owned encrypted gate.
 // A new manually assembled client archive cannot claim v5 verification.
 if(decision==='new'&&(clarityCourseDay(protocol.courseSessionId)&&protocol.courseScenarioVersion||coachReviewScenarioVersion(protocol.courseFieldReview)&&!coachConversationReviewMatches(protocol)))throw conflict()
 if(decision==='promote'){
  const old=unpack(row,actor,config)
  protocol=inheritStoredDialogueRelease(protocol,old.protocol)
  let bound
  if(!old.courseGate&&clarityCourseDay(old.courseSessionId)){
   bound=(await readBindings(db,actor,config,[{id:old.id,courseSessionId:old.courseSessionId}],{includeVisits:true})).get(old.id.toLowerCase())||null
   if(old.protocol.courseScenarioVersion&&!bound)throw conflict()
   if(bound&&(protocol.turns.length!==old.protocol.turns.length||!clarityRelayArchiveMatches(bound,protocol,{from:old.protocol.turns.length})))throw conflict()
  }
  if(old.protocol.courseScenarioVersion!==protocol.courseScenarioVersion||
    (coachReviewScenarioVersion(protocol.courseFieldReview)&&!old.courseGate&&!coachConversationReviewMatches(protocol,old.traversal))||!coachCourseGateArchiveMatches(old,protocol)||
    (protocol.courseSessionId!==undefined&&protocol.courseSessionId!==old.courseSessionId)||
    (old.privateProfileV3Requested===true&&protocol.profileCheckin?.ratings?.length)||
    (coachProfileDraftActiveV3(old)&&old.protocol.turns.length!==protocol.turns.length)||
    !draftTranscriptPrefix(old.protocol,protocol)||!coachPrivateHandoffExtends(old,protocol)||(!clarityCourseDay(old.courseSessionId)&&!coachDraftDurationExtends(old.protocol,protocol))||!coachProfileArchiveExtends(old.protocol,protocol))throw conflict()
  // A tab opened before the course marker was introduced may still save.
  // Inherit only the server-locked draft's marker, never invent one.
  return {...row,courseSessionId:old.courseSessionId,dialogueRelease:old.protocol.dialogueRelease,...(bound!==undefined?{clarityBinding:bound}:{}),...(old.traversal?{traversal:old.traversal,traversalHistory:old.traversalHistory}:{})}
 }
 return row
}
export async function finalizeCoachDraft(db,actor,id,row){
 if(row?.state==='finalized')return
 if(row)await db.query("update app_private.my_coach_protocol_drafts set state='finalized',payload_ciphertext=null,updated_at=now() where account_id=$1 and protocol_id=$2",[actor.id,id.toLowerCase()])
 else await db.query("insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,state) values($1,$2,1,'finalized')",[actor.id,id.toLowerCase()])
}
export async function resumeCoachDraft(config,actor,input){
 return transaction(config,actor,db=>resumeCoachDraftInTransaction(db,config,actor,input))
}
export async function resumeCoachDraftInTransaction(db,config,actor,input,readBindings=readClarityResumeBindings){
 const preparing=input.action==='prepare-resume'
 if((!preparing&&(input.action!=='resume'||input.confirmed!==true))||!isMyCoachProtocolId(input.id)||!validDraftRevision(input.revision)||
    (input.coachId!==undefined&&!PUBLIC_COACH_PERSONA_IDS.includes(input.coachId)))throw invalid()

 if(input.courseRunId)await lockCourseOwner(db,actor)
 else await active(db,actor)
 const row=await lockCoachDraft(db,actor,input.id)
 if(!row||row.state!=='active')throw conflict()
 let value=unpack(row,actor,config)
 await assertBusinessProtocolBinding(db,actor,value.protocol,value.courseSessionId)
 const day=clarityCourseDay(value.courseSessionId)
 // The full revision-bound restore re-reads the clock, not the earlier list.
 const bindings=await readBindings(db,actor,config,[{id:value.id,courseSessionId:value.courseSessionId}],{includeVisits:true,readOnly:true})
 const binding=bindings.get(value.id.toLowerCase())
 if(!clarityResumeMatches(binding,input.courseRunId))throw conflict()
 value=withBoundDialogueRelease(value,binding)
 if(binding?.dialogueRelease&&value.protocol.courseScenarioVersion&&
    resolveClarityDialogueRelease(value.courseSessionId,binding.dialogueRelease)?.scenarioVersion!==value.protocol.courseScenarioVersion)throw conflict()
 const activeCoach=value.privateCoachId||value.courseGate?.activeCoachId||binding?.relayVisits?.at(-1)?.coachId||value.protocol.personaId
 const targetCoach=input.coachId||activeCoach
 const ordinaryHandoff=targetCoach!==activeCoach&&coachPrivateHandoffEligible(value)
 const relayHandoff=clarityRelayHandoffEligible(value,binding)
 if(targetCoach!==activeCoach&&!ordinaryHandoff&&!coachCourseHandoffEligible(value.courseSessionId,value.courseGate)&&!relayHandoff)throw conflict()
 const clock=day&&!binding?await readClarityCourseClockInTransaction(db,config,actor):null
 const clarityTime=binding?.clarityTime||(day?clarityClockResumeTime(clock,day,value.protocol.id):null)
 const restartable=relayHandoff||coachPrivateHandoffEligible(value)&&!value.profileDirectorV3&&!value.privateProfileV3Requested&&
  !value.protocol.profileCheckin?.ratings?.length&&!COACH_PROFILE_ARCHIVE_FIELDS.some(field=>value.protocol[field])
 const modes=restartable?['continue','restart']:['continue']
 if(!actor.claims?.session_id)throw conflict()
 const consentRevision=await recoveryConsentRevision(db,actor)
 const scope=['coach-draft',actor.id,actor.claims.session_id,value.id,input.revision,value.courseSessionId,
  value.protocol.courseScenarioVersion??null,value.protocol.dialogueRelease??null,binding?.courseRunId||null,targetCoach,consentRevision]
 const now=Date.now()
 if(preparing){
  if(row.revision!==input.revision)throw conflict()
  const gate=coachCourseGateView(value),profile=coachProfileDraftViewV3(value)
  return {recovery:{proof:issueCoachRecoveryProof(config.encryptionKey,scope,now),modes,consentRevision,
   id:value.id,revision:value.revision,courseRunId:binding?.courseRunId||null,courseSessionId:value.courseSessionId,
   ...coachDraftRecoveryContext(value,{gate,profile,binding,clarityTime,now})}}
 }
 const {recoveryMode:mode,recoveryProof:proof}=input
 const request=typeof proof==='string'&&proof.length<=82?createHash('sha256')
  .update(JSON.stringify([proof,mode,input.revision,targetCoach,actor.claims?.session_id||null])).digest('hex'):null
 const replay=request&&row.revision===input.revision+1&&value.recoveryDecision?.request===request
 if(!modes.includes(mode)||!request||!verifyCoachRecoveryProof(config.encryptionKey,scope,proof,now))throw conflict()
 if(!replay){
  if(row.revision!==input.revision)throw conflict()
  const {id,revision,updatedAt,...payload}=value
  if(!validDraftRevision(revision+1))throw conflict()
  const next={...payload,...(ordinaryHandoff||mode==='restart'&&!day?{privateCoachId:targetCoach}:{}),
   recoveryDecision:{mode,consentRevision,chosenAt:new Date(now).toISOString(),request,coachId:targetCoach,sessionId:actor.claims?.session_id||null}}
  if(mode==='restart'){
   // Keep the full transcript, verified fields and prior traversal under the same
   // encryption context. Repeated decisions without a new turn share a boundary.
   const startTurnIndex=payload.protocol.turns.length
   const history=payload.traversalHistory||[]
   const {opening,...protocol}=payload.protocol
   const boundary={startTurnIndex,...(relayHandoff?{afterVisitId:binding.relayVisits.at(-1).visitId}:{}),coachId:targetCoach,chosenAt:next.recoveryDecision.chosenAt}
   next.traversalHistory=startTurnIndex===(payload.traversal?.startTurnIndex??0)?history:[...history,{
    startTurnIndex:payload.traversal?.startTurnIndex??0,endTurnIndex:startTurnIndex,
    ...(opening?{opening}:{}),...(payload.draftCourseReview?{review:payload.draftCourseReview}:{}),
    ...(payload.traversal?{boundary:payload.traversal}:{})
   }]
   next.traversal=boundary
   next.protocol=protocol
   delete next.draftCourseReview
  }
  const result=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning updated_at",
   [actor.id,id,revision+1,seal(next,context(actor,id),config),revision])
  if(result.rows.length!==1)throw conflict()
  value={...next,id,revision:revision+1,updatedAt:new Date(result.rows[0].updated_at).toISOString()}
 }
 const continuity={mode,chosenAt:value.recoveryDecision.chosenAt}
 return {draft:publicDraft(value,true),continuity,...(binding?{courseRunId:binding.courseRunId,courseOrdinal:binding.courseOrdinal,clarityTime:binding.clarityTime,...(relayHandoff?{relayHandoff:true}:{})}:day?{clarityTime}:{})}
}

// A bearer for the direct transports must inherit the exact saved owner
// decision. An autosave can advance the draft revision without changing it.
async function directDraftDecision(db,draft,actor,{protocolId,mode,personaId,courseSessionId,courseScenarioVersion}){
 const decision=draft.recoveryDecision
 if((protocolId!=null&&protocolId!==draft.id)||
    (decision?.consentRevision??null)!==await recoveryConsentRevision(db,actor)||
    draft.courseSessionId!==courseSessionId||decision?.mode!==mode||decision.coachId!==personaId||
    decision.sessionId!==actor.claims?.session_id||!decision.request||
    (courseScenarioVersion&&draft.protocol.courseScenarioVersion&&
     courseScenarioVersion!==draft.protocol.courseScenarioVersion))throw conflict()
 return decision.request
}

export async function readDirectCoachDraftDecision(config,actor,{draftId,protocolId,mode,personaId,courseSessionId,courseScenarioVersion},{includeMethodHistory=false}={}){
 if(!isMyCoachProtocolId(draftId)||!['continue','restart'].includes(mode)||
    !actor.claims?.session_id||clarityCourseDay(courseSessionId))throw conflict()
 return transaction(config,actor,async db=>{
  await active(db,actor)
  const row=await lockCoachDraft(db,actor,draftId)
  if(row?.state!=='active')throw conflict()
  const draft=unpack(row,actor,config)
  await assertBusinessProtocolBinding(db,actor,draft.protocol,draft.courseSessionId)
  const decision=await directDraftDecision(db,draft,actor,{protocolId,mode,personaId,courseSessionId,courseScenarioVersion})
  if((mode==='restart'&&!draft.traversal)||(draft.traversal&&protocolId!==draft.id))throw conflict()
  if(includeMethodHistory){
   const {turns,locale,methodId,personaId:originalCoach}=draft.protocol
   return {decision,turns:mode==='restart'?[]:turns.slice(draft.traversal?.startTurnIndex??0),locale,methodId,personaId:originalCoach}
  }
  return decision
 })
}

// Shared by Play confirmation and the authenticated relay before any quota
// reservation or provider socket. Existing course entitlement remains separate.
export async function clarityRelayRecovery(config,actor,input,{verify=false}={}){
 if(!clarityCourseEnabled()||!clarityRunStorageEnabled())throw new AppError('CLARITY_COURSE_UNAVAILABLE',503)
 async function readHandoff(db,protocolId,personaId){
  const row=(await db.query('select protocol_id,revision,state,payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[actor.id,protocolId])).rows[0]
  if(!row)return null
  if(row.state!=='active')throw conflict()
  const draft=unpack(row,actor,config),decision=draft.recoveryDecision
  if(!decision)return null
  if((decision.consentRevision??null)!==await recoveryConsentRevision(db,actor)||
     !['continue','restart'].includes(decision.mode)||decision.coachId!==personaId||decision.sessionId!==actor.claims.session_id)throw conflict()
  return {request:decision.request,restartAfterVisitId:draft.traversal?.afterVisitId||null}
 }
 const params={actor,key:config.encryptionKey,verify}
 try{
  const recovery=await clarityRelayRecoveryProof(input,{...params,readRun:id=>readClarityRun(config,actor,id),
   readHandoff:(id,persona)=>transaction(config,actor,db=>readHandoff(db,id,persona))})
  if(!verify||!input.runId)return recovery
  // Re-evaluate under the same owner lock as reservation and durable begin.
  // A consent change or newer decision during WebSocket setup invalidates Play.
  return {...recovery,verifyLocked:(db,run)=>clarityRelayRecoveryProof(input,{...params,
   readRun:()=>run,readHandoff:(id,persona)=>readHandoff(db,id,persona)})}
 }
 catch(error){if(error?.message==='CLARITY_RELAY_ENTRY_INVALID')throw conflict();throw error}
}

async function requireStructuredCoachRecovery(db,config,actor,draft,input,headers,{initial=false}={}){
 const personaId=input.action==='course-gate-continue'?input.coachId:
  draft.courseGate?.activeCoachId||draft.privateCoachId||draft.protocol.personaId
 const scope=directCoachRecoveryScope(headers,{personaId,courseSessionId:draft.courseSessionId,
  courseScenarioVersion:draft.protocol.courseScenarioVersion})
 try{
  if(!actor.claims?.session_id)throw conflict()
  if(clarityCourseDay(draft.courseSessionId)){
   // Historical first-party checkpoints use the already persisted exact
   // course/run resume choice. Current Clarity continues on its own relay.
   await directDraftDecision(db,draft,actor,{...scope,mode:'continue'})
   return
  }
  let decision=null
  if(scope.mode==='continue'||scope.mode==='restart'){
   if(initial||scope.draftId!==draft.id||(scope.mode==='restart'&&!draft.traversal)||(draft.traversal&&scope.protocolId!==draft.id))throw conflict()
   decision=await directDraftDecision(db,draft,actor,scope)
  }else if(scope.protocolId!==draft.id||draft.recoveryDecision||
     (!initial&&draft.entryRecoverySessionId!==scope.sessionId))throw conflict()
  requireDirectCoachRecovery(scope,headers?.get('x-hh-coach-recovery'),{key:config.encryptionKey,actor,decision})
  return scope.sessionId
 }catch{throw new AppError('COACH_RECOVERY_REQUIRED',409)}
}

/** Typed, first-party profile steps use the very same owner transaction and
 * CAS row as normal checkpoint/review/discard. No independent storage.
 */
export async function stepCoachProfileDraft(config,actor,input,{headers}={}){
 try{coachProfileDraftRequestV3(input)}catch{throw invalid()}
 if(!isMyCoachProtocolId(input.id)||!validDraftRevision(input.revision))throw invalid()
 const id=input.id.toLowerCase()
 return transaction(config,actor,async db=>{
  await active(db,actor)
  const row=await lockCoachDraft(db,actor,id)
  if(!row||row.state!=='active'||row.revision!==input.revision)throw conflict()
  const old=unpack(row,actor,config)
  await requireStructuredCoachRecovery(db,config,actor,old,input,headers)
  if(old.courseGate)throw conflict()
  let value
  try{
   const step=coachProfileDraftTransitionV3(old,input,new Date().toISOString())
   const protocol=step.protocol
   if(old.privateCoachId)protocol.turns=protocol.turns.map((turn,index)=>index>=old.protocol.turns.length&&turn.role==='assistant'
     ?{...turn,coachId:old.privateCoachId}:turn)
   if(step.serverLedger){
    const signed=issueCoachProfileArchiveProof(config,actor,step.serverLedger)
    protocol[signed.block.track==='outer'?'lifeBalanceCheckin':'meaningAxesCheckin']=signed
   }
   value={...normalizeMyCoachDraft({courseSessionId:old.courseSessionId,protocol,...(old.privateProfileV3Requested===true?{privateProfileV3Requested:true}:{})}),
    profileDirectorV3:step.profileDirectorV3,...(old.privateCoachId?{privateCoachId:old.privateCoachId}:{}),
    ...(old.traversal?{traversal:old.traversal,traversalHistory:old.traversalHistory}:{}),
    ...(old.recoveryDecision?{recoveryDecision:old.recoveryDecision}:{}),
     ...(old.entryRecoverySessionId?{entryRecoverySessionId:old.entryRecoverySessionId}:{})}
   assertCoachProfileArchiveProof(config,actor,value.protocol)
   if(!draftTranscriptPrefix(old.protocol,value.protocol)||
      !coachProfileArchiveExtends(old.protocol,value.protocol))throw conflict()
  }catch(error){if(error instanceof AppError)throw error;throw invalid()}
  const revision=row.revision+1
  const updated=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning updated_at",
   [actor.id,id,revision,seal(value,context(actor,id),config),row.revision])
  if(updated.rows.length!==1)throw conflict()
  return {draft:publicDraft({...value,id,revision,updatedAt:new Date(updated.rows[0].updated_at).toISOString()},true)}
 })
}

/** Atomic first-party thematic steps; no new table, provider or storage.
 * The only publicly supplied action is a bound form answer/correction.
 */
export async function stepCoachCourseGate(config,actor,input,{headers}={}){
 try{coachCourseGateRequest(input)}catch{throw invalid()}
 const id=input.id.toLowerCase()
 return transaction(config,actor,async db=>{
  await active(db,actor)
  const row=await lockCoachDraft(db,actor,id)
  if(!row||row.state!=='active')throw conflict()
  const old=unpack(row,actor,config)
  await assertBusinessProtocolBinding(db,actor,old.protocol,old.courseSessionId)
  await requireStructuredCoachRecovery(db,config,actor,old,input,headers)
  if(coachCourseGateRetry(old,input))return {draft:publicDraft(old,true)}
  if(row.revision!==input.revision)throw conflict()
  let value
  try{
   const step=coachCourseGateTransition(old,input,new Date().toISOString())
   value={...normalizeMyCoachDraft({courseSessionId:old.courseSessionId,protocol:step.protocol}),courseGate:step.courseGate,
    ...(old.traversal?{traversal:old.traversal,traversalHistory:old.traversalHistory}:{}),
    ...(old.recoveryDecision?{recoveryDecision:old.recoveryDecision}:{}),
     ...(old.entryRecoverySessionId?{entryRecoverySessionId:old.entryRecoverySessionId}:{})}
   if(!draftTranscriptPrefix(old.protocol,value.protocol))throw conflict()
  }catch(error){if(error instanceof AppError)throw error;throw invalid()}
  const revision=row.revision+1
  const updated=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning updated_at",
   [actor.id,id,revision,seal(value,context(actor,id),config),row.revision])
  if(updated.rows.length!==1)throw conflict()
  return {draft:publicDraft({...value,id,revision,updatedAt:new Date(updated.rows[0].updated_at).toISOString()},true)}
 })
}

// Exact owner-scoped read for the course Daybook, after the caller has
// checked immutable run/session binding. No other draft or director state.
export async function readClarityRunDraft(config,actor,id,day){
 if(!isMyCoachProtocolId(id)||![1,2,3].includes(day))throw invalid()
 return transaction(config,actor,async db=>{
  await active(db,actor)
  const row=(await db.query("select protocol_id,revision,state,payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2 and state='active'",[actor.id,id])).rows[0]
  if(!row)return null
  const value=unpack(row,actor,config)
  if(clarityCourseDay(value.courseSessionId)!==day)throw conflict()
  const review=value.courseGate?value.courseGate.review||null:value.draftCourseReview||deriveCoachDraftReview(value.protocol,value.courseSessionId,value.traversal)
  return {protocol:{...value.protocol,courseSessionId:value.courseSessionId},updatedAt:value.updatedAt,review,scenarioVersion:value.protocol.courseScenarioVersion??value.courseGate?.scenarioVersion??null}
 })
}

export async function recallCoachCourseCheckpoint(config,actor,input){
 if(!input||Object.keys(input).length!==5||input.action!=='course-gate-recall'||input.consent!==true||
    !isMyCoachProtocolId(input.id)||!validDraftRevision(input.revision)||
    typeof input.promptId!=='string'||!/^prompt:[0-9]+:[0-9]+$/.test(input.promptId))throw invalid()
 return transaction(config,actor,async db=>{
  await active(db,actor)
  const row=await lockCoachDraft(db,actor,input.id)
  if(!row||row.state!=='active'||row.revision!==input.revision)throw conflict()
  const target=coachCourseGateRecallTarget(unpack(row,actor,config),input.promptId)
  if(!target)throw conflict()
  return readOwnerCheckpointMemory(db,config,actor,target)
 })
}
