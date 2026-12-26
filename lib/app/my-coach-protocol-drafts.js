import 'server-only'
import {createHash,randomUUID} from 'node:crypto'
import {protocolAnswerClass} from '../coaching/coach-protocol-validation-gate.mjs'
import {recoverPrivateOpeningScope} from '../personal-coaching/private-draft-resume.mjs'
import {coachDraftClockPolicy,coachDraftClockHistoryKnownAtEntry,createCoachDraftClock,validateCoachDraftClock,coachDraftLogicalTime,pauseCoachDraftClock,coachDraftClockEngine,COACH_DRAFT_CLOCK_MAX_GAP_MS} from '../coaching/coach-draft-clock.mjs'
import {transaction} from './database.js'
import {lockCourseOwner} from './course-access.js'
import {coachCourseGateRequest,coachCourseGateReviewAction,restartCoachCourseGate,coachCourseGateTransition,coachCourseGateRetry,coachCourseGateView,coachCourseGateArchiveMatches,coachCourseGateRecallTarget} from '../coaching/coach-course-gate-draft.mjs'
import {clientMemoryEnabled,readClientMemoryConsent} from './client-memory-store.js'
import {readOwnerCheckpointMemory} from './my-coach-memory-selection.js'
import {seal,openSealed} from './crypto.js'
import {assertCoachProfileArchiveProof,issueCoachProfileArchiveProof} from './my-coach-profile-proof.js'
import {coachProfileArchiveExtends,COACH_PROFILE_ARCHIVE_FIELDS} from '../coaching/coach-profile-archive-v3.mjs'
import {coachProfileDraftRequestV3,coachProfileDraftTransitionV3,coachProfileDraftReplayV3,appendCoachProfileDraftReceiptV3,coachProfileDraftActiveV3,coachProfileDraftRestartEligibleV3,restartCoachProfileDraftV3,
 coachProfileDraftViewV3} from '../coaching/coach-profile-draft-v3.mjs'
import {AppError} from '../assessments/contracts.js'
import {verifyCoachDraftReadback} from './my-coach-draft-readback.mjs'
import {getCoachPersona,PUBLIC_COACH_PERSONA_IDS} from '../coaching/persona-registry.mjs'
import {bindCourseProtocolTemplate,historicalThematicSchemaVersion,thematicRegistrySession} from './course-protocol-run-template.js'
import {normalizeCoachCourseSessionId} from '../coaching/coach-course-journey.mjs'
import {clarityCourseDay} from '../coaching/clarity-course.mjs'
import {COACH_ACQUAINTANCE_ID} from '../coaching/coach-acquaintance.mjs'
import {businessDaybookCoachSession} from '../coaching/business-daybook-coach-scenarios.mjs'
import {standardScenarioTopic} from '../coaching/standard-scenario-public.mjs'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {resolveClarityDialogueRelease} from '../coaching/clarity-scenario-releases.mjs'
import {readClarityCourseClockInTransaction} from './clarity-course-clock-store.js'
import {readClarityBoundStart,readClarityResumeBindings,readClarityRun,clarityRunStorageEnabled,clarityRunTablesPresent,prepareClarityRunRecoveryInTransaction} from './clarity-course-runs.js'
import {clarityResumeRunId,clarityResumeMatches} from '../coaching/clarity-resume-scope.mjs'
import {clarityClockResumeTime} from '../coaching/clarity-course-clock.mjs'
import {clarityRelayArchiveMatches,clarityRelayHandoffEligible,clarityRunResumeMetadata,clarityRelayVisitMetadata} from '../coaching/clarity-course-runs.mjs'
import {clarityRegistryEnabled,resolveClarityDayTemplate} from './clarity-protocol-templates.js'
import {clarityRelayRecoveryProof} from '../coaching/clarity-relay-entry.mjs'
import {clarityCourseEnabled} from './clarity-course-access.js'
import {coachCourseHandoffEligible} from '../coaching/coach-course-continuity.mjs'
import {coachReviewScenarioVersion,coachCourseProtocolRows} from '../coaching/coach-course-protocol-schema.mjs'
import {processCoachDraftReview,currentCoachDraftReview,coachConversationReviewMatches,normalizeMyCoachDraft,draftTranscriptPrefix,coachDraftRecoveryContext,coachDraftClarityProgress,validDraftRevision,coachDraftReviewDecision,coachDraftListSummary,coachDraftMatchesResume,coachDraftDurationExtends,coachPrivateHandoffEligible,coachPrivateHandoffExtends,inheritStoredDialogueRelease} from '../personal-coaching/protocol-draft.mjs'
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
// Called inside the same owner transaction after every successful payload write.
// A mismatch throws before COMMIT; never issue an ACK or return a speculative view.
async function readVerifiedCoachDraft(db,actor,config,id,revision,expected){
 const savedRow=await lockCoachDraft(db,actor,id)
 const payload=verifyCoachDraftReadback(savedRow,{id,revision,expected},row=>
  openSealed(row.payload_ciphertext,context(actor,row.protocol_id),config))
 return {...payload,id:savedRow.protocol_id,revision:savedRow.revision,updatedAt:new Date(savedRow.updated_at).toISOString()}
}
// Call only while the ordinary draft identity/row is locked. Retrying secondary
// processing never changes the literal transcript, source revision, session clock
// or archive ordering. The existing encrypted row and exact readback are reused.
async function reprocessLockedCoachDraft(db,actor,config,value,template){
 const next=processCoachDraftReview(value,template)
 if(JSON.stringify(next.draftCourseReview)===JSON.stringify(value.draftCourseReview)&&
    JSON.stringify(next.draftReviewProcessing)===JSON.stringify(value.draftReviewProcessing))return value
 const {id,revision,updatedAt,...payload}=next
 const result=await db.query("update app_private.my_coach_protocol_drafts set payload_ciphertext=$3 where account_id=$1 and protocol_id=$2 and state='active' and revision=$4 returning protocol_id",
  [actor.id,id,seal(payload,context(actor,id),config),revision])
 if(result.rows.length!==1)throw conflict()
 return readVerifiedCoachDraft(db,actor,config,id,revision,payload)
}
// The owner and draft are locked before legacy identity is inferred. A posted version
// may assert the pin, but cannot select or create an edition of its own.
export async function readDirectThematicDraftSchema(db,actor,config,courseSessionId,protocolId) {
 const row=await lockCoachDraft(db,actor,protocolId)
 if(!row)return undefined
 if(row.state!=='active')throw conflict()
 const stored=unpack(row,actor,config)
 if(stored.courseSessionId!==courseSessionId)throw conflict()
 return stored.protocol.courseScenarioVersion??null
}

export async function readDirectThematicDecisionIds(db,actor,config,courseSessionId,protocolId,template){
 const row=await lockCoachDraft(db,actor,protocolId)
 // Unknown progress (including a session without autosave) is different
 // from a reviewed draft with zero decisions. Do not pin it to step one.
 if(!row)return undefined
 if(row.state!=='active')throw conflict()
 const old=unpack(row,actor,config)
 if(old.courseSessionId!==courseSessionId||template?.sessionId!==courseSessionId)throw conflict()
 const review=old.courseGate?.review??currentCoachDraftReview(old,template)
 if(!review)return undefined
 return coachCourseProtocolRows(courseSessionId,old.protocol.turns,review,old.protocol.locale,{
  scenarioVersion:old.protocol.courseScenarioVersion??old.courseGate?.scenarioVersion??null,template,
 }).filter(field=>field.status==='confirmed'||field.status==='skipped_by_client').map(field=>field.id)
}

export function lockedCoachDraftValue(row,actor,config){
 return row?.state==='active'?unpack(row,actor,config):null
}

export async function readOwnerCoachTemplate(db,actor,config,protocol,{stored,courseSessionId=protocol.courseSessionId,includeVisits=false,archiveRead=false,readOnly=archiveRead,readBindings=readClarityResumeBindings}={}) {
 const id=protocol.id.toLowerCase()
 if(courseSessionId==null||(archiveRead&&courseSessionId===COACH_ACQUAINTANCE_ID&&stored?.courseSessionId===courseSessionId)){
  // Legacy unscoped records and acquaintance archives have no course template.
  await readBindings(db,actor,config,[{id,courseSessionId:'unmarked'}],{readOnly})
  await bindCourseProtocolTemplate(db,actor,{protocolId:id,courseSessionId:'unmarked',existingOnly:true})
  if(protocol.templateVersion!==undefined)throw conflict()
  return {binding:null,template:null}
 }
 try{courseSessionId=normalizeCoachCourseSessionId(courseSessionId)}catch{throw invalid()}
 if(stored?.courseSessionId!==undefined&&stored.courseSessionId!==courseSessionId)throw conflict()
 const bindings=await readBindings(db,actor,config,[{id,courseSessionId}],{includeVisits,readOnly})
 const binding=bindings.get(id)
 let template=binding?.protocolTemplate??null
 const expected=stored?.templateVersion??protocol.templateVersion
 if(stored?.templateVersion&&protocol.templateVersion!==undefined&&protocol.templateVersion!==stored.templateVersion)throw conflict()
 if(clarityCourseDay(courseSessionId)){
  if(stored&&!template&&(expected||clarityRegistryEnabled())){
   template=await resolveClarityDayTemplate(db,{day:clarityCourseDay(courseSessionId),
    dialogueRelease:stored.dialogueRelease??null,archived:true,templateVersion:stored.templateVersion})
  }
  if(!stored&&!binding&&(clarityRegistryEnabled()||protocol.courseScenarioVersion||protocol.templateVersion))throw conflict()
 }else{
  const purchase=archiveRead?null:await assertBusinessProtocolBinding(db,actor,protocol,courseSessionId)
  if(thematicRegistrySession(courseSessionId)){
   const legacyVersion=stored?historicalThematicSchemaVersion(courseSessionId,stored.courseScenarioVersion??null):undefined
   template=await bindCourseProtocolTemplate(db,actor,{protocolId:id,courseSessionId,courseRunId:purchase?.runId,
    templateVersion:stored?.templateVersion,expectedSchemaVersion:stored?.courseScenarioVersion??protocol.courseScenarioVersion,
    legacyVersion,create:Boolean(stored)&&!archiveRead,mustExist:!stored,required:Boolean(expected)})
  }else{
   await bindCourseProtocolTemplate(db,actor,{protocolId:id,courseSessionId,existingOnly:true})
  }
 }
 if(expected&&template?.templateVersion!==expected||protocol.templateVersion!==undefined&&template?.templateVersion!==protocol.templateVersion||
    template&&(template.sessionId!==courseSessionId||protocol.courseScenarioVersion&&protocol.courseScenarioVersion!==template.schemaVersion||
     protocol.dialogueRelease&&protocol.dialogueRelease!==template.releaseId))throw conflict()
 return {binding,template}
}

// Owner-scoped name-only greeting lookup.
// Used only for authenticated enrollment history. The decrypted dialogue stays in this process.
export function hasBusinessDraftParticipation(row,actor,config,binding){
 if(row.state!=='active')return false
 const item=unpack(row,actor,config)
 if(item.courseSessionId!==binding.courseSessionId||item.protocol.courseScenarioVersion!==binding.courseScenarioVersion)throw conflict()
 return item.protocol.turns.some(turn=>turn.role==='user'&&typeof turn.content==='string'&&turn.content.trim())
}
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
 return {opening:value.protocol.opening,updatedAt:value.updatedAt,personaId:value.protocol.personaId,courseSessionId:value.courseSessionId??value.protocol.courseSessionId??null,startedAt:value.protocol.startedAt}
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
// Record the server receipt of a new substantive client turn. Revisions that
// only checkpoint time, read S00, change a coach or replay a receipt never move
// this date. Legacy records without this stamp are not silently backfilled.
function withSubstantiveStamp(previous,next,{action='checkpoint'}={}){
 const before=previous?.protocol.turns??[]
 const metadataOnly=['course-gate-start','course-gate-continue','course-gate-correct','profile-start','profile-priority','profile-correct','profile-close'].includes(action)
 const received=!metadataOnly&&next.protocol.turns.some((turn,index)=>turn.role==='user'&&turn.interim!==true&&turn.unanswered!==true&&
  (index>=before.length||before[index]?.unanswered===true)&&
  !['skip','control','invalid'].includes(protocolAnswerClass(turn.content))&&
  (action!=='checkpoint'||!['affirm','deny'].includes(protocolAnswerClass(turn.content))))
 const stamp=received?new Date(Date.now()).toISOString():previous?.lastSubstantiveEventAt
 return stamp?{...next,lastSubstantiveEventAt:stamp}:next
}
// Never return the encrypted server ledger to the browser.
function publicDraft(value,includeProfile=false,template=null){
 value=processCoachDraftReview(value,template)
 const {profileDirectorV3,profileDraftReceipts,courseGate,draftCourseReview,draftReviewProcessing,recoveryDecision,entryRecoverySessionId,traversalHistory,sessionClock,lastSubstantiveEventAt,...visible}=value
 const logicalTime=coachDraftLogicalTime(value,template)
 const savedReview=courseGate||draftReviewProcessing?.state==='pending'?null:draftCourseReview
 return {...visible,...(logicalTime?{logicalTime}:{}),...(template?{template}:{}),...(savedReview?{draftCourseReview:savedReview}:{}),...(draftReviewProcessing?{draftReviewProcessing}:{}),...(courseGate?{courseGateArchive:{review:courseGate.review||null,scenarioVersion:courseGate.scenarioVersion||null}}:{}),...(includeProfile&&profileDirectorV3?{profileStep:coachProfileDraftViewV3(value)}:{}),...(includeProfile&&courseGate?{courseGateStep:coachCourseGateView(value,template)}:{})}
}
export async function readLockedCoachDraftPage(db,actor,config,row){
 const stored=lockedCoachDraftValue(row,actor,config)
 if(!stored)return null
 const {binding,template}=await readOwnerCoachTemplate(db,actor,config,stored.protocol,{stored:stored.protocol,courseSessionId:stored.courseSessionId,archiveRead:true})
 const processed=await reprocessLockedCoachDraft(db,actor,config,stored,template)
 return publicDraft(withBoundDialogueRelease(processed,binding),false,template)
}
export async function saveCoachDraft(config,actor,input,{headers}={}){
 return transaction(config,actor,db=>saveCoachDraftInTransaction(db,config,actor,input,{headers}))
}
export async function saveCoachDraftInTransaction(db,config,actor,input,{headers,readBindings=readClarityResumeBindings}={}){
 if(input.consent!==true||!validDraftRevision(input.revision))throw invalid()
 const raw=input.value?.protocol
 if(!isMyCoachProtocolId(raw?.id))throw invalid()
 const id=raw.id.toLowerCase()
  await active(db,actor)
  const row=await lockCoachDraft(db,actor,id)
  if(row?.state==='discarded')throw new AppError('MY_COACH_DRAFT_DISCARDED',410)
  if(row&&row.state!=='active')throw conflict()
  const old=lockedCoachDraftValue(row,actor,config)
  let courseSessionId
  try{courseSessionId=normalizeCoachCourseSessionId(input.value.courseSessionId??old?.courseSessionId)}catch{throw invalid()}
  const {binding:relayBinding,template}=await readOwnerCoachTemplate(db,actor,config,raw,{
   readBindings,stored:old?{...old.protocol,courseSessionId:old.courseSessionId}:null,courseSessionId,includeVisits:true})
  let value
  try{
   const protocol=relayBinding?.dialogueRelease&&raw.dialogueRelease===undefined
    ?{...raw,dialogueRelease:relayBinding.dialogueRelease}:raw
   value=normalizeMyCoachDraft({...input.value,protocol:template?{...protocol,courseSessionId:protocol.courseSessionId??courseSessionId}:protocol},template)
   assertCoachProfileArchiveProof(config,actor,value.protocol)
  }catch{throw invalid()}
  if(clarityCourseDay(value.courseSessionId)&&value.protocol.courseScenarioVersion&&!relayBinding)throw conflict()
  const checkpoint=withSubstantiveStamp(old,processCoachDraftReview(value,template,{previous:old,revision:input.revision}))
  const reviewed=(await db.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[actor.id,id])).rows[0]
  if(reviewed)throw conflict()
 let persistedPayload
 if(old){
  if(old.courseGate)throw conflict() // only the server-owned thematic step may advance this draft
   if(input.revision===row.revision){
    const saved=normalizeMyCoachDraft({courseSessionId:old.courseSessionId,protocol:template?{...old.protocol,courseSessionId:old.courseSessionId}:old.protocol,
     ...(old.privateProfileV3Requested===true?{privateProfileV3Requested:true}:{})},template)
    if(JSON.stringify(saved)!==JSON.stringify(value))throw conflict()
    await reprocessLockedCoachDraft(db,actor,config,old,template)
    return {saved:true,id:value.protocol.id,revision:row.revision,...(coachDraftLogicalTime(old,template)?{logicalTime:coachDraftLogicalTime(old,template)}:{})}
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
    !draftTranscriptPrefix(old.protocol,value.protocol)||!coachPrivateHandoffExtends(old,value.protocol)||(!old.sessionClock?.historyKnown&&!clarityCourseDay(old.courseSessionId)&&!coachDraftDurationExtends(old.protocol,value.protocol))||!coachProfileArchiveExtends(old.protocol,value.protocol))throw conflict()
  // An incomplete secondary review cannot erase acknowledged evidence or block
  // literal capture. Its retained review stays pending until exact reprocessing.
  persistedPayload={...checkpoint,...(old.traversal?{traversal:old.traversal,traversalHistory:old.traversalHistory}:{}),...(old.privateCoachId?{privateCoachId:old.privateCoachId}:{}),
    ...(old.profileDraftReceipts?{profileDraftReceipts:old.profileDraftReceipts}:{}),
    ...(old.recoveryDecision?{recoveryDecision:old.recoveryDecision}:{}),
    ...(old.entryRecoverySessionId?{entryRecoverySessionId:old.entryRecoverySessionId}:{}),
    ...(old.sessionClock?{sessionClock:old.sessionClock}:{})}
  const updated=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning revision",
   [actor.id,id,input.revision,seal(persistedPayload,context(actor,id),config),row.revision])
  if(updated.rows.length!==1)throw conflict()
 }else{
  if(input.revision!==1||relayBinding&&!clarityRelayArchiveMatches(relayBinding,value.protocol))throw conflict()
  const entryRecoverySessionId=headers?.get('x-hh-coach-protocol-id')?
   await requireStructuredCoachRecovery(db,config,actor,{...checkpoint,id},input,headers,{initial:true}):null
  const initialCheckpoint=entryRecoverySessionId?{...checkpoint,entryRecoverySessionId}:checkpoint
  if(coachDraftClockPolicy(initialCheckpoint,template)){
   const historyKnown=Boolean(entryRecoverySessionId&&coachDraftClockHistoryKnownAtEntry(initialCheckpoint))
   if(!historyKnown)delete initialCheckpoint.lastSubstantiveEventAt
   if(entryRecoverySessionId)initialCheckpoint.sessionClock=createCoachDraftClock(initialCheckpoint,template,
    {historyKnown,consentRevision:await recoveryConsentRevision(db,actor)})
  }
  persistedPayload=initialCheckpoint
  await db.query("insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,payload_ciphertext) values($1,$2,$3,$4)",
   [actor.id,id,1,seal(persistedPayload,context(actor,id),config)])
 }
 const acknowledged=await readVerifiedCoachDraft(db,actor,config,id,input.revision,persistedPayload)
 const logicalTime=coachDraftLogicalTime(acknowledged,template)
 return {saved:true,id:value.protocol.id,revision:input.revision,...(logicalTime?{logicalTime}:{})}
}
// Only the dedicated verified inbox route calls this internal projection.
export async function listCoachInboxDrafts(config,actor,options={}){
 return listCoachDrafts(config,actor,{...options,view:'summary'},true)
}
export async function listCoachDrafts(config,actor,options={},inbox=false){
 const {view,personaId,courseSessionId,courseRunId,draftId}=options
 if(draftId!=null&&(!isMyCoachProtocolId(draftId)||view!=='summary'||personaId!=null||courseSessionId!=null||courseRunId!=null||options.before!=null||options.beforeId!=null))throw invalid()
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
  if(draftId!=null){values.push(draftId.toLowerCase());extra+=' and protocol_id=$2::uuid'}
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
  const day=clarityCourseDay(courseSessionId)
  const clarityProtocolTemplate=boundStart?.protocolTemplate??(day&&clarityRegistryEnabled()&&!courseRunId&&!cursor&&!selected.length&&!hasMore?await resolveClarityDayTemplate(db,{day}):null)
  return {...(day?{clarityRegistryRequired:clarityRegistryEnabled()||Boolean(clarityProtocolTemplate)}:{}),...(clarityProtocolTemplate?{clarityProtocolTemplate}:{}),drafts:inbox?selected.map(item=>({...coachDraftListSummary(item,clock,bindings.get(item.id.toLowerCase())),chatTurns:item.protocol.turns})):view==='summary'?selected.map(item=>coachDraftListSummary(item,clock,bindings.get(item.id.toLowerCase()))):await Promise.all(selected.map(async item=>{
   const {template}=await readOwnerCoachTemplate(db,actor,config,item.protocol,{courseSessionId:item.courseSessionId,stored:item.protocol,archiveRead:true})
   return publicDraft(item,false,template)
  })),hasMore,nextCursor:hasMore?{before:last.cursor_at,beforeId:last.protocol_id}:null,...(boundStart?{boundStart}:{})}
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
export async function assertCoachDraftReview(db,actor,config,protocol,revision,template,row,readBindings=readClarityResumeBindings){
 const existing=(await db.query('select protocol_id from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[actor.id,protocol.id.toLowerCase()])).rows[0]
 const decision=coachDraftReviewDecision(row,revision,Boolean(existing))
 if(decision==='invalid')throw invalid()
 if(decision==='conflict')throw conflict()
 const ownerBatch=protocol.courseFieldReview?.events?.some(event=>event.binding?.method==='owner_batch')
 if(ownerBatch&&decision==='new')throw conflict()
 // Versioned verified reviews must match the server-owned encrypted gate.
 // A new manually assembled client archive cannot claim v5 verification.
 if(decision==='new'&&(clarityCourseDay(protocol.courseSessionId)&&protocol.courseScenarioVersion||coachReviewScenarioVersion(protocol.courseFieldReview)&&!coachConversationReviewMatches(protocol,template)))throw conflict()
 if(decision==='promote'){
  const old=unpack(row,actor,config)
  if(old.draftReviewProcessing?.state==='pending'&&
     processCoachDraftReview({...old,protocol},template,{previous:old}).draftReviewProcessing?.state==='pending')throw conflict()
  if(ownerBatch&&!old.courseGate)throw conflict()
  protocol=inheritStoredDialogueRelease(protocol,old.protocol,template)
  let bound
  if(!old.courseGate&&clarityCourseDay(old.courseSessionId)){
   bound=(await readBindings(db,actor,config,[{id:old.id,courseSessionId:old.courseSessionId}],{includeVisits:true})).get(old.id.toLowerCase())||null
   if(old.protocol.courseScenarioVersion&&!bound)throw conflict()
   if(bound&&(protocol.turns.length!==old.protocol.turns.length||!clarityRelayArchiveMatches(bound,protocol,{from:old.protocol.turns.length})))throw conflict()
  }
  if(old.protocol.courseScenarioVersion!==protocol.courseScenarioVersion||
    (coachReviewScenarioVersion(protocol.courseFieldReview)&&!old.courseGate&&!coachConversationReviewMatches(protocol,template,old.traversal))||!coachCourseGateArchiveMatches(old,protocol)||
    (protocol.courseSessionId!==undefined&&protocol.courseSessionId!==old.courseSessionId)||
    (old.privateProfileV3Requested===true&&protocol.profileCheckin?.ratings?.length)||
    (coachProfileDraftActiveV3(old)&&old.protocol.turns.length!==protocol.turns.length)||
    !draftTranscriptPrefix(old.protocol,protocol)||!coachPrivateHandoffExtends(old,protocol)||(!old.sessionClock&&!clarityCourseDay(old.courseSessionId)&&!coachDraftDurationExtends(old.protocol,protocol))||!coachProfileArchiveExtends(old.protocol,protocol))throw conflict()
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
 const requireStandardVoice=input.requireStandardVoice===true
 if(input.requireStandardVoice!==undefined&&!requireStandardVoice)throw invalid()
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
 let {binding,template}=await readOwnerCoachTemplate(db,actor,config,value.protocol,{
  courseSessionId:value.courseSessionId,stored:value.protocol,includeVisits:true,readOnly:true,readBindings})
 // S00 preparation and an exact decision replay cannot rewrite even review
 // metadata. Their owner-facing review is derived in memory; persist it only
 // together with the first explicit, revision-bound decision below.
 value=processCoachDraftReview(value,template)
 if(!clarityResumeMatches(binding,input.courseRunId))throw conflict()
 const clarityDecisionReplay=row.revision===input.revision+1
 const clarityRecovery=day&&binding?.courseRunId&&clarityRunStorageEnabled()&&!clarityDecisionReplay
  ?await prepareClarityRunRecoveryInTransaction(db,actor,config,binding.courseRunId,{day,protocolId:value.protocol.id})
  :null
 if(clarityRecovery)binding={...binding,...clarityRunResumeMetadata(clarityRecovery.after,day,value.protocol.id),
  relayVisits:clarityRelayVisitMetadata(clarityRecovery.after,day,value.protocol.id)}
 value=withBoundDialogueRelease(value,binding)
 if(binding?.dialogueRelease&&value.protocol.courseScenarioVersion&&
    resolveClarityDialogueRelease(value.courseSessionId,binding.dialogueRelease)?.scenarioVersion!==value.protocol.courseScenarioVersion)throw conflict()
 // Recheck the existing owner-only historical voice eligibility before issuing
 // a recovery proof or committing any decision. Never turn a saved text draft
 // into a nonpersonal audio grant merely because the visitor selected voice.
 if(requireStandardVoice&&!await standardModuleResumeEligible(db,actor,value,template))throw new AppError('STANDARD_MODULE_LIVE_UNAVAILABLE',409)
 const activeCoach=value.privateCoachId||value.courseGate?.activeCoachId||binding?.relayVisits?.at(-1)?.coachId||value.protocol.personaId
 const targetCoach=input.coachId||activeCoach
 const ordinaryHandoff=targetCoach!==activeCoach&&coachPrivateHandoffEligible(value)
 const relayHandoff=clarityRelayHandoffEligible(value,binding)
 if(targetCoach!==activeCoach&&!ordinaryHandoff&&!coachCourseHandoffEligible(value.courseSessionId,value.courseGate)&&!relayHandoff)throw conflict()
 const clock=day&&!binding?await readClarityCourseClockInTransaction(db,config,actor):null
 const clarityTime=binding?.clarityTime||(day?clarityClockResumeTime(clock,day,value.protocol.id):null)
 const restartable=relayHandoff||coachPrivateHandoffEligible(value)&&!value.profileDirectorV3&&!value.privateProfileV3Requested&&
  !value.protocol.profileCheckin?.ratings?.length&&!COACH_PROFILE_ARCHIVE_FIELDS.some(field=>value.protocol[field])
 const gateRestartable=!day&&coachCourseHandoffEligible(value.courseSessionId,value.courseGate)&&
  !value.profileDirectorV3&&!value.privateProfileV3Requested&&!value.protocol.profileCheckin&&
  !COACH_PROFILE_ARCHIVE_FIELDS.some(field=>value.protocol[field])
 const profileRestartable=coachProfileDraftRestartEligibleV3(value)
 if(profileRestartable)try{assertCoachProfileArchiveProof(config,actor,value.protocol)}catch{throw conflict()}
 const modes=profileRestartable||gateRestartable||restartable&&!businessDaybookCoachSession(value.courseSessionId)?['continue','restart']:['continue']
 if(!actor.claims?.session_id)throw conflict()
 const consentRevision=await recoveryConsentRevision(db,actor)
 const clockRevision=value.sessionClock?(row.revision===input.revision+1?value.recoveryDecision?.clockRevision:value.sessionClock.clock.revision):undefined
 const clarityClockRevision=clarityDecisionReplay?value.recoveryDecision?.clarityClockRevision:clarityRecovery?.before.clock.revision
 const clarityLeaseProof=clarityDecisionReplay?value.recoveryDecision?.clarityLeaseProof:clarityRecovery?.leaseProof
 const scope=['coach-draft',actor.id,actor.claims.session_id,value.id,input.revision,value.courseSessionId,
  value.protocol.courseScenarioVersion??null,value.protocol.dialogueRelease??null,binding?.courseRunId||null,targetCoach,consentRevision,...(clockRevision!==undefined?[clockRevision]:[]),
  ...(clarityClockRevision!==undefined?['clarity-clock',clarityClockRevision,clarityLeaseProof]:[]),...(requireStandardVoice?['require-standard-voice']:[])]
 const now=Date.now()
 if(preparing){
  if(row.revision!==input.revision)throw conflict()
  const gate=coachCourseGateView(value,template),profile=coachProfileDraftViewV3(value)
  return {...(day?{clarityRegistryRequired:clarityRegistryEnabled()||Boolean(template)}:{}),...(template?{protocolTemplate:template}:{}),recovery:{proof:issueCoachRecoveryProof(config.encryptionKey,scope,now),modes,consentRevision,
   id:value.id,revision:value.revision,courseRunId:binding?.courseRunId||null,courseSessionId:value.courseSessionId,
   ...coachDraftRecoveryContext(value,{gate,profile,binding,clarityTime,now,template})}}
 }
 const {recoveryMode:mode,recoveryProof:proof}=input
 const request=typeof proof==='string'&&proof.length<=82?createHash('sha256')
  .update(JSON.stringify([proof,mode,input.revision,targetCoach,actor.claims?.session_id||null])).digest('hex'):null
 const replay=request&&row.revision===input.revision+1&&value.recoveryDecision?.request===request
 if((!modes.includes(mode)&&!replay)||!request||!verifyCoachRecoveryProof(config.encryptionKey,scope,proof,now))throw conflict()
 if(!replay){
  if(row.revision!==input.revision)throw conflict()
  if(value.sessionClock?.clock.days[0].status==='active'&&
    now-value.sessionClock.clock.days[0].segments.at(-1).observedAt<=COACH_DRAFT_CLOCK_MAX_GAP_MS)throw conflict()
  const {id,revision,updatedAt,...payload}=value
  if(!validDraftRevision(revision+1))throw conflict()
  let next={...payload,...(ordinaryHandoff||mode==='restart'&&!day?{privateCoachId:targetCoach}:{}),
   recoveryDecision:{mode,consentRevision,...(clockRevision!==undefined?{clockRevision}:{}),
    ...(clarityClockRevision!==undefined?{clarityClockRevision,clarityLeaseProof}:{}),chosenAt:new Date(now).toISOString(),request,coachId:targetCoach,sessionId:actor.claims?.session_id||null}}
  if(next.sessionClock)next.sessionClock={...pauseCoachDraftClock(value,now),consentRevision}
  if(mode==='restart'&&profileRestartable){
   try{
    assertCoachProfileArchiveProof(config,actor,payload.protocol)
    const pausedClock=next.sessionClock
    next=restartCoachProfileDraftV3(payload,next.recoveryDecision)
    if(pausedClock)next.sessionClock=pausedClock
   }catch{throw conflict()}
  }else if(mode==='restart'&&payload.courseGate){
   try{next=restartCoachCourseGate({...payload,...(next.sessionClock?{sessionClock:next.sessionClock}:{})},next.recoveryDecision,template)}catch{throw conflict()}
  }else if(mode==='restart'){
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
   delete next.draftReviewProcessing
  }
  next=processCoachDraftReview(next,template,{revision:revision+1})
  const result=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning updated_at",
   [actor.id,id,revision+1,seal(next,context(actor,id),config),revision])
  if(result.rows.length!==1)throw conflict()
  // Same transaction as the explicit S00 decision. A failed clock CAS rolls
  // the draft decision back; preparation and idempotent replay never pause it.
  if(clarityRecovery)await clarityRecovery.commit()
  value=await readVerifiedCoachDraft(db,actor,config,id,revision+1,next)
 }
 const continuity={mode,chosenAt:value.recoveryDecision.chosenAt}
 const standardVoiceResume=await standardModuleResumeEligible(db,actor,value,template)
 if(requireStandardVoice&&!standardVoiceResume)throw new AppError('STANDARD_MODULE_LIVE_UNAVAILABLE',409)
 return {draft:publicDraft(value,true,template),continuity,...(standardVoiceResume?{standardVoiceResume:true}:{}),...(coachDraftLogicalTime(value,template)?{logicalTime:coachDraftLogicalTime(value,template)}:{}),...(day?{clarityRegistryRequired:clarityRegistryEnabled()||Boolean(template)}:{}),...(template?{protocolTemplate:template}:{}),...(binding?{courseRunId:binding.courseRunId,courseOrdinal:binding.courseOrdinal,clarityTime:binding.clarityTime,...(relayHandoff?{relayHandoff:true}:{})}:day?{clarityTime}:{})}
}

// Only previously admitted standard owner practice may offer voice on restore.
// A personal or structured draft is never converted into a Free voice grant.
// Use the existing allowance ledger; no new table, transcript or provider call.
export async function standardModuleResumeEligible(db,actor,draft,template){
 if(process.env.HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED!=='true'||!verifiedCoachingQuotaOwner(actor)||
    !standardScenarioTopic(draft?.courseSessionId)||draft?.courseGate||draft?.profileDirectorV3||draft?.privateProfileV3Requested||
    !template||template.sessionId!==draft.courseSessionId||template.templateVersion!==draft.protocol?.templateVersion||
    !['ru','en'].includes(draft.protocol?.locale)||draft.protocol?.profileCheckin||
    COACH_PROFILE_ARCHIVE_FIELDS.some(field=>draft.protocol?.[field])||
    coachDraftLogicalTime(draft,template)?.status==='time_limit')return false
 const {rows:[usage]}=await db.query('select count(*)::int as leases,coalesce(sum(coalesce(verified_seconds,reserved_seconds)),0)::int as seconds from app_private.coaching_free_allowance_leases where account_id=$1 and protocol_id=$2',[actor.id,draft.id])
 return Number.isInteger(usage?.leases)&&usage.leases>0&&Number.isInteger(usage.seconds)&&usage.seconds>=0&&usage.seconds<1200
}

// This is used only with an active owner draft held by lockCoachDraft in the
// relay admission transaction. Recheck the saved decision and consent revision.
export async function standardModuleResumeDecision(db,actor,draft,template,scope){
 if(!draft||scope.draftId!==draft.id||scope.protocolId!==draft.id||
    !['continue','restart'].includes(scope.mode)||scope.mode==='restart'&&!draft.traversal||
    !await standardModuleResumeEligible(db,actor,draft,template))throw conflict()
 return directDraftDecision(db,draft,actor,scope)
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
 async function readHandoff(db,protocolId,personaId,run){
  const row=(await db.query('select protocol_id,revision,state,payload_ciphertext,updated_at from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[actor.id,protocolId])).rows[0]
  if(!row)return null
  if(row.state!=='active')throw conflict()
  const draft=unpack(row,actor,config),decision=draft.recoveryDecision
  if(!decision)return null
  if((decision.consentRevision??null)!==await recoveryConsentRevision(db,actor)||
     !['continue','restart'].includes(decision.mode)||decision.coachId!==personaId||decision.sessionId!==actor.claims.session_id)throw conflict()
  const day=clarityCourseDay(draft.courseSessionId)
  if(!day||run?.protocolIds?.[day-1]!==protocolId||run.id!==input.runId)throw conflict()
  const binding={...clarityRunResumeMetadata(run,day,protocolId),protocolId,
   dialogueRelease:run.dialogueRelease,relayVisits:clarityRelayVisitMetadata(run,day,protocolId)}
  const progress=decision.mode==='continue'?coachDraftClarityProgress(draft,{binding,template:run.protocolTemplates?.[day-1]}):null
  return {request:decision.request,restartAfterVisitId:draft.traversal?.afterVisitId||null,...(progress?{progress}:{})}
 }
 const params={actor,key:config.encryptionKey,verify}
 try{
  const recovery=await clarityRelayRecoveryProof(input,{...params,readRun:id=>readClarityRun(config,actor,id),
   readHandoff:(id,persona,run)=>transaction(config,actor,db=>readHandoff(db,id,persona,run))})
  if(!verify||!input.runId)return recovery
  // Re-evaluate under the same owner lock as reservation and durable begin.
  // A consent change or newer decision during WebSocket setup invalidates Play.
  return {...recovery,verifyLocked:(db,run)=>clarityRelayRecoveryProof(input,{...params,
   readRun:()=>run,readHandoff:(id,persona)=>readHandoff(db,id,persona,run)})}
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

// Metadata-only updates share the transcript row lock but have their own CAS
// revision. A normal autosave or thematic step cannot overwrite an observation.
async function persistCoachClock(db,config,actor,row,value){
 const {id,revision,updatedAt,...payload}=value
 const result=await db.query("update app_private.my_coach_protocol_drafts set payload_ciphertext=$3 where account_id=$1 and protocol_id=$2 and state='active' and revision=$4 returning protocol_id",
  [actor.id,row.protocol_id,seal(payload,context(actor,row.protocol_id),config),row.revision])
 if(result.rows.length!==1)throw conflict()
 return readVerifiedCoachDraft(db,actor,config,row.protocol_id,row.revision,payload)
}
export async function readDirectCoachDraftTime(db,actor,config,scope,template=null){
 const id=scope.mode==='continue'?scope.draftId:scope.protocolId
 if(!isMyCoachProtocolId(id))return null
 const row=await lockCoachDraft(db,actor,id)
 if(!row)return coachDraftLogicalTime({courseSessionId:scope.courseSessionId,protocol:{id,courseScenarioVersion:scope.courseScenarioVersion}},template)
 if(row.state!=='active')throw conflict()
 const draft=unpack(row,actor,config)
 if(draft.courseSessionId!==scope.courseSessionId)throw conflict()
 const time=coachDraftLogicalTime(draft,template)
 if(time?.status==='unavailable')throw conflict()
 if(time?.status==='active'&&(draft.sessionClock.lease?.sessionId!==scope.sessionId||
    draft.sessionClock.lease?.authSessionId!==actor.claims.session_id||
    Date.now()-draft.sessionClock.clock.days[0].segments.at(-1).observedAt>COACH_DRAFT_CLOCK_MAX_GAP_MS))
  throw new AppError('COACH_RECOVERY_REQUIRED',409)
 return time
}
export async function stepCoachDraftClock(config,actor,input,{headers}={}){
 return transaction(config,actor,db=>stepCoachDraftClockInTransaction(db,config,actor,input,{headers}))
}
export async function stepCoachDraftClockInTransaction(db,config,actor,input,{headers,readBindings=readClarityResumeBindings}={}){
 if(!isMyCoachProtocolId(input.id)||!isMyCoachProtocolId(input.operationId)||
   !['start','observe','pause'].includes(input.operation)||!Number.isSafeInteger(input.expectedClockRevision)||input.expectedClockRevision<0||
   (input.leaseId!==undefined&&!isMyCoachProtocolId(input.leaseId))||
   (input.operation==='start'?input.confirmed!==true:input.confirmed!==undefined))throw invalid()
 await active(db,actor)
 const row=await lockCoachDraft(db,actor,input.id)
 if(!row||row.state!=='active')throw conflict()
 let value=unpack(row,actor,config)
 const {template}=await readOwnerCoachTemplate(db,actor,config,value.protocol,{stored:value.protocol,courseSessionId:value.courseSessionId,readBindings})
 if(!coachDraftClockPolicy(value,template))throw invalid()
 const sessionId=await requireStructuredCoachRecovery(db,config,actor,value,input,headers)
 const consentRevision=await recoveryConsentRevision(db,actor)
 let ledger=value.sessionClock?validateCoachDraftClock(value,template):createCoachDraftClock(value,template,{historyKnown:false,consentRevision})
 if(ledger.consentRevision!==consentRevision)throw new AppError('COACH_RECOVERY_REQUIRED',409)
 const fingerprint=createHash('sha256').update(JSON.stringify([input,actor.claims.session_id,sessionId])).digest('hex')
 if(ledger.lastOperation?.id===input.operationId){
  if(ledger.lastOperation.fingerprint!==fingerprint)throw conflict()
  return {logicalTime:coachDraftLogicalTime({...value,sessionClock:ledger},template),...(ledger.lease?{leaseId:ledger.lease.id}:{}),...(ledger.recoveryPending?{requiresContinue:true}:{})}
 }
 if(ledger.recoveryPending)throw new AppError('COACH_RECOVERY_REQUIRED',409)
 if(ledger.clock.revision!==input.expectedClockRevision)throw conflict()
 const now=Date.now(),day=ledger.clock.days[0]
 let lease=ledger.lease,event
 if(input.operation==='start'){
  if(input.leaseId!==undefined||!value.protocol.opening?.completed||value.protocol.opening?.declined||
    !recoverPrivateOpeningScope(value.protocol,value.traversal).matched||
    value.courseGate?.paused||value.courseGate?.step?.paused)throw conflict()
  // A second tab cannot acquire an active visit. On loss, first commit a pause
  // without credit and require a new explicit S00 confirmation.
  if(day.status==='active'){
   if(now-day.segments.at(-1).observedAt<=COACH_DRAFT_CLOCK_MAX_GAP_MS)throw conflict()
   ledger=pauseCoachDraftClock({...value,sessionClock:ledger},now,{recoveryPending:true})
   ledger.lastOperation={id:input.operationId,fingerprint}
   value={...value,sessionClock:ledger}
   await persistCoachClock(db,config,actor,row,value)
   return {logicalTime:coachDraftLogicalTime(value,template),requiresContinue:true}
  }
  if(day.status==='time_limit')return {logicalTime:coachDraftLogicalTime({...value,sessionClock:ledger},template)}
  lease={id:randomUUID(),sessionId,authSessionId:actor.claims.session_id,segmentId:randomUUID(),coachId:value.courseGate?.activeCoachId||value.privateCoachId||value.protocol.personaId}
  event={type:'begin',coachId:lease.coachId,consent:{kind:'explicit_client_session_consent',decision:day.status==='not_started'?'start':'continue',
   protocolId:value.id,connectionId:lease.id,coachId:lease.coachId,atMs:now,turnId:'clock:'+input.operationId}}
 }else{
  if(!lease||lease.id!==input.leaseId||lease.sessionId!==sessionId||lease.authSessionId!==actor.claims.session_id)throw conflict()
  event={type:input.operation==='pause'?'pause':'observe',evidence:input.operation==='pause'?'server_observed_stop':'server_observed_connected'}
 }
 try{
  ledger={...ledger,clock:coachDraftClockEngine(ledger).advanceClarityCourseClock(ledger.clock,{...event,day:1,protocolId:value.id,
   segmentId:lease.segmentId,connectionId:lease.id,expectedRevision:ledger.clock.revision,atMs:now})}
 }catch{throw conflict()}
 ledger.recoveryPending=ledger.clock.days[0].segments.at(-1)?.reason==='lost_observation'
 ledger.lease=ledger.clock.days[0].status==='active'?lease:null
 ledger.lastOperation={id:input.operationId,fingerprint}
 value={...value,sessionClock:ledger}
 await persistCoachClock(db,config,actor,row,value)
 return {logicalTime:coachDraftLogicalTime(value,template),...(ledger.lease?{leaseId:ledger.lease.id}:{}),...(ledger.recoveryPending?{requiresContinue:true}:{})}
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
  if(row?.state==='discarded')throw new AppError('MY_COACH_DRAFT_DISCARDED',410)
  if(!row||row.state!=='active')throw conflict()
  const old=unpack(row,actor,config)
  let replay
  try{replay=coachProfileDraftReplayV3(old,input)}catch{throw conflict()}
  if(replay){
   // This is acknowledgement of an already committed action, equivalent to
   // reading the exact owner's draft. It does not authorize another action.
   const {template}=await readOwnerCoachTemplate(db,actor,config,old.protocol,{courseSessionId:old.courseSessionId,stored:old.protocol,archiveRead:true})
   return {draft:publicDraft(old,true,template),requestId:input.requestId}
  }
  if(row.revision!==input.revision)throw conflict()
  await requireStructuredCoachRecovery(db,config,actor,old,input,headers)
  if(old.courseGate)throw conflict()
  const {template}=await readOwnerCoachTemplate(db,actor,config,old.protocol,{courseSessionId:old.courseSessionId,stored:old.protocol})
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
   value={...normalizeMyCoachDraft({courseSessionId:old.courseSessionId,protocol,...(old.privateProfileV3Requested===true?{privateProfileV3Requested:true}:{})},template),
    profileDirectorV3:step.profileDirectorV3,...(old.privateCoachId?{privateCoachId:old.privateCoachId}:{}),
    ...(old.traversal?{traversal:old.traversal,traversalHistory:old.traversalHistory}:{}),
    ...(old.recoveryDecision?{recoveryDecision:old.recoveryDecision}:{}),
     ...(old.entryRecoverySessionId?{entryRecoverySessionId:old.entryRecoverySessionId}:{}),
    ...(old.sessionClock?{sessionClock:old.sessionClock}:{})}
   const profileDraftReceipts=appendCoachProfileDraftReceiptV3(old,input)
   if(profileDraftReceipts)value.profileDraftReceipts=profileDraftReceipts
   value=withSubstantiveStamp(old,value,input)
   assertCoachProfileArchiveProof(config,actor,value.protocol)
   if(!draftTranscriptPrefix(old.protocol,value.protocol)||
      !coachProfileArchiveExtends(old.protocol,value.protocol))throw conflict()
  }catch(error){if(error instanceof AppError)throw error;throw invalid()}
  const revision=row.revision+1
  const updated=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning updated_at",
   [actor.id,id,revision,seal(value,context(actor,id),config),row.revision])
  if(updated.rows.length!==1)throw conflict()
  const acknowledged=await readVerifiedCoachDraft(db,actor,config,id,revision,value)
  return {draft:publicDraft(acknowledged,true,template),...(input.requestId?{requestId:input.requestId}:{})}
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
  const {template}=await readOwnerCoachTemplate(db,actor,config,old.protocol,{courseSessionId:old.courseSessionId,stored:old.protocol})
  const sessionId=await requireStructuredCoachRecovery(db,config,actor,old,input,headers)
  if(coachCourseGateRetry(old,input))return {draft:publicDraft(old,true,template)}
  if(row.revision!==input.revision)throw conflict()
  const time=coachDraftLogicalTime(old,template),ledger=old.sessionClock
  if(time?.status==='unavailable')throw conflict()
  const activeClock=time?.status==='active'&&!ledger.recoveryPending&&ledger.lease?.sessionId===sessionId&&
   ledger.lease.authSessionId===actor.claims.session_id&&Date.now()-ledger.clock.days[0].segments.at(-1).observedAt<=COACH_DRAFT_CLOCK_MAX_GAP_MS
  const initialPrompt=input.action==='course-gate-start'&&!old.courseGate&&time?.status==='not_started'&&time.historyKnown&&time.observedSeconds===0
  const explicitHandoff=input.action==='course-gate-continue'&&time&&['unknown','not_started','paused'].includes(time.status)&&
   time.observedSeconds<time.budgetSeconds&&!ledger?.recoveryPending
  const reviewOnly=Boolean(time&&!activeClock&&!initialPrompt&&!explicitHandoff)
  if(reviewOnly&&!coachCourseGateReviewAction(old,input))throw new AppError(time.status==='time_limit'?'MY_COACH_TIME_LIMIT':'COACH_RECOVERY_REQUIRED',409)
  let value
  try{
   const step=coachCourseGateTransition(old,input,new Date().toISOString(),template,{reviewOnly})
   value={...normalizeMyCoachDraft({courseSessionId:old.courseSessionId,protocol:step.protocol},template),courseGate:step.courseGate,
    ...(old.profileDraftReceipts?{profileDraftReceipts:old.profileDraftReceipts}:{}),
    ...(old.traversal?{traversal:old.traversal,traversalHistory:old.traversalHistory}:{}),
    ...(old.recoveryDecision?{recoveryDecision:old.recoveryDecision}:{}),
     ...(old.entryRecoverySessionId?{entryRecoverySessionId:old.entryRecoverySessionId}:{}),
    ...(old.sessionClock?{sessionClock:old.sessionClock}:{})}
   value=withSubstantiveStamp(old,value,input)
   if(old.sessionClock&&(step.courseGate.paused||
      (step.courseGate.activeCoachId||old.protocol.personaId)!==(old.courseGate?.activeCoachId||old.privateCoachId||old.protocol.personaId)))
    value.sessionClock=pauseCoachDraftClock(old,Date.now())
   if(!draftTranscriptPrefix(old.protocol,value.protocol))throw conflict()
  }catch(error){if(error instanceof AppError)throw error;throw invalid()}
  const revision=row.revision+1
  const updated=await db.query("update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and protocol_id=$2 and state='active' and revision=$5 returning updated_at",
   [actor.id,id,revision,seal(value,context(actor,id),config),row.revision])
  if(updated.rows.length!==1)throw conflict()
  const acknowledged=await readVerifiedCoachDraft(db,actor,config,id,revision,value)
  return {draft:publicDraft(acknowledged,true,template)}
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
  const stored=unpack(row,actor,config)
  if(clarityCourseDay(stored.courseSessionId)!==day)throw conflict()
  const {binding,template}=await readOwnerCoachTemplate(db,actor,config,stored.protocol,{stored:stored.protocol,courseSessionId:stored.courseSessionId,readOnly:true})
  const value=withBoundDialogueRelease(stored,binding)
  const review=value.courseGate?value.courseGate.review||null:currentCoachDraftReview(value,template)
  return {...(template?{template}:{}),protocol:{...value.protocol,courseSessionId:value.courseSessionId,...(template?{template}:{})},updatedAt:value.updatedAt,review,scenarioVersion:value.protocol.courseScenarioVersion??value.courseGate?.scenarioVersion??null}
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
