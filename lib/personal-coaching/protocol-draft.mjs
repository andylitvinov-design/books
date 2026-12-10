import {coachDraftLogicalTime} from '../coaching/coach-draft-clock.mjs'
import {SAFE_PLACE_ID,SAFE_PLACE_RELEASE} from '../coaching/dreams-safe-place.mjs'
import {deriveSafePlaceReview} from '../coaching/dreams-safe-place-review.mjs'
import {DREAMS_INTRO_ID,DREAMS_INTRO_VERSION,DREAMS_INTRO_REVIEW,deriveDreamsIntroReview} from '../coaching/dreams-balance-intro.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/persona-registry.mjs'
import {coachCourseHandoffEligible} from '../coaching/coach-course-continuity.mjs'
import {clarityCourseDay} from '../coaching/clarity-course.mjs'
import {clarityClockResumeTime} from '../coaching/clarity-course-clock.mjs'
import {clarityRelayArchiveMatches,clarityRelayHandoffEligible} from '../coaching/clarity-course-runs.mjs'
import {normalizeMyCoachProtocol} from './session-protocol.mjs'
import {normalizeCoachCourseSessionId} from '../coaching/coach-course-journey.mjs'
import {coachProfileTrackForCourse} from '../coaching/coach-profile-session-v3.mjs'
import {coachTranscriptQualityExtends} from './protocol-quality.mjs'
import {speechAmendmentsExtend} from './speech-amendments.mjs'
import {recoverPrivateOpeningScope} from './private-draft-resume.mjs'
import {coachOpeningProgress} from '../coaching/coach-opening-protocol.mjs'
import {coachCourseProtocolRows,resolveSessionContract,normalizeCoachCourseFieldReview,deriveClarityRelayReview,nextClarityQuestionAfterBatch} from '../coaching/coach-course-protocol-schema.mjs'
import {checkpointQuestionMatches,checkpointConfirmationMatches,checkpointConfirmedTranscriptQuestion} from '../coaching/coach-course-question-binding.mjs'
import {protocolAnswerClass} from '../coaching/coach-protocol-validation-gate.mjs'
import {boundTranscriptReview} from '../coaching/coach-session-stage-view.mjs'
import {THEMATIC_TRANSCRIPT_REVIEW_VERSION,THEMATIC_EXPANDED_VERSION} from '../coaching/session-blueprint.mjs'
import {isClarityTranscriptReview} from '../coaching/clarity-scenario-releases.mjs'
import {createClarityResumeProgress} from '../coaching/clarity-resume-progress.mjs'

// Only reconstruct exact client-confirmed answers from the consented transcript.
// This is not a trusted provider receipt, course enrollment or final report.
const reviewableDraftTurns=turns=>turns.map(turn=>turn.role==='user'&&(turn.recognitionUncertain===true||turn.interim===true)?{...turn,unanswered:true}:turn)
export function deriveCoachDraftReview(protocol,courseSessionId,template,traversal=null,priorReview=null){
 if(courseSessionId===DREAMS_INTRO_ID)return protocol?.courseSessionId===courseSessionId&&protocol.courseScenarioVersion===DREAMS_INTRO_VERSION?deriveDreamsIntroReview(protocol.turns,protocol.locale):null
 if(courseSessionId===SAFE_PLACE_ID)return protocol?.courseSessionId===courseSessionId&&protocol.courseScenarioVersion===SAFE_PLACE_RELEASE?deriveSafePlaceReview(protocol.turns,protocol.locale):null
 if(template?.startTurnIndex!==undefined&&!template.templateVersion){traversal=template;template=undefined}
 if(!protocol?.opening?.completed||!Array.isArray(protocol.turns)||protocol.courseSessionId!==undefined&&protocol.courseSessionId!==courseSessionId)return null
 const start=traversal?.startTurnIndex??0
 if(!Number.isInteger(start)||start<0||start>protocol.turns.length)return null
 const turns=reviewableDraftTurns(protocol.turns)
 const active={...protocol,turns:turns.slice(start),personaId:traversal?.coachId||protocol.personaId}
 const scope=recoverPrivateOpeningScope(active)
 if(!scope.matched)return null
 const opening=coachOpeningProgress({...scope,turns:active.turns.filter(t=>t.role==='user'&&t.unanswered!==true).slice(0,32).map(t=>t.content.slice(0,160)),personaId:active.personaId,locale:protocol.locale})
 if(!opening.completed||opening.declined||!['goal','challenge','self_exploration'].includes(opening.answers?.focus?.kind))return null
 const clarity=Boolean(clarityCourseDay(courseSessionId))
 const scenarioVersion=protocol.courseScenarioVersion??null
 if(clarity&&!scenarioVersion)return null
 const pin={template,entryKind:'course',courseSessionId,scenarioVersion,dialogueRelease:protocol.dialogueRelease??null,resume:true}
 const contracts=['en','ru','es'].map(locale=>({locale,...resolveSessionContract({...pin,locale})}))
 if(contracts.some(contract=>contract.kind!=='course-ready'))return null
 let afterIndex=start-1,count=0
 for(let i=start;i<turns.length&&count<opening.consumedTurns;i++)if(turns[i].role==='user'&&turns[i].unanswered!==true){count++;afterIndex=i}
 if(count!==opening.consumedTurns)return null
 if(clarity)return deriveClarityRelayReview(courseSessionId,turns,afterIndex,protocol.dialogueRelease??null,template)
 let existing=scenarioVersion?{version:THEMATIC_TRANSCRIPT_REVIEW_VERSION,courseSessionId,events:[]}:null
 // A repaired parser can bind an earlier source turn after a later field was
 // already acknowledged. Revalidate that immutable receipt, keep its revisions,
 // and append newly recovered fields without replacing a later same-field answer.
 if(scenarioVersion===THEMATIC_EXPANDED_VERSION&&priorReview?.version===THEMATIC_TRANSCRIPT_REVIEW_VERSION){
  const checked=normalizeCoachCourseFieldReview(priorReview,courseSessionId,turns,template),latest=new Map()
  for(const event of checked.events){
   const q=event.binding?.questionTurnIndex
   if(!Number.isInteger(q)||q<=afterIndex||q<=(latest.get(event.fieldId)??-1))throw Error('MY_COACH_DRAFT_INVALID')
   latest.set(event.fieldId,q)
  }
  existing=checked
 }
 const matches=(row,text,quote,echo)=>contracts.some(({locale,schema})=>{
  const field=schema?.checkpoints.find(f=>f.id===row.id)
  const canonical=checkpointQuestionMatches(field,locale,text)?text:
   scenarioVersion===THEMATIC_EXPANDED_VERSION?checkpointConfirmedTranscriptQuestion(field,locale,text):null
  return canonical!==null&&(echo===undefined||checkpointConfirmationMatches(field,canonical,quote,locale,echo))
 })
 return boundTranscriptReview({courseId:courseSessionId,turns,fields:contracts[0].schema.checkpoints,afterIndex,
  ...(scenarioVersion?{reviewVersion:THEMATIC_TRANSCRIPT_REVIEW_VERSION,existing}:{}),
  matchQuestion:(row,q)=>matches(row,q),matchEcho:(row,q,quote,echo)=>matches(row,q,quote,echo),
  answerClass:protocolAnswerClass,normalize:(value,id,turns)=>normalizeCoachCourseFieldReview(value,id,turns,template)})
}

// Raw capture and deterministic review are separate stages of the same encrypted
// draft. A parser failure or an incomplete opening must not reject new literal
// turns. Keep the last acknowledged review for audit, but never use a stale
// review as current evidence while reprocessing is pending.
export function processCoachDraftReview(value,template,{previous=value,revision=value?.revision}={}){
 if(value?.courseGate||value?.profileDirectorV3||value?.privateProfileV3Requested)return value
 const protocol=value?.protocol,sourceTurnCount=protocol?.turns?.length
 if(!Number.isInteger(sourceTurnCount))throw Error('MY_COACH_DRAFT_INVALID')
 const prior=previous?.draftCourseReview??null
 let review=null,reason=null
 try{
  review=deriveCoachDraftReview(protocol,value.courseSessionId,template,value.traversal??previous?.traversal,prior)
  // Older private Clarity relay checkpoints already contain their own bound
  // transcript review without the six-step browser opening. Reproduce that exact
  // reviewed edition from its source; never grant this fallback to a new draft.
  if(!review&&prior&&isClarityTranscriptReview(value.courseSessionId,prior.version)&&protocol.dialogueRelease){
   const start=(value.traversal??previous?.traversal)?.startTurnIndex??0
   review=deriveClarityRelayReview(value.courseSessionId,reviewableDraftTurns(protocol.turns),start-1,protocol.dialogueRelease,template)
  }
  if(!coachDraftReviewExtends(prior,review))reason='acknowledged_review_changed'
 }catch{reason='review_unavailable'}
 const before=previous?.draftReviewProcessing?.processedTurnCount
 const processedTurnCount=reason?Number.isInteger(before)&&before>=0&&before<=sourceTurnCount?before:
  previous&&previous!==value&&Number.isInteger(previous.protocol?.turns?.length)?Math.min(previous.protocol.turns.length,sourceTurnCount):0:sourceTurnCount
 const {draftCourseReview:ignoredReview,draftReviewProcessing:ignoredProcessing,...raw}=value
 const current=reason?prior:review
 return {...raw,...(current?{draftCourseReview:current}:{}),draftReviewProcessing:{
  version:'hh-coach-draft-review-processing-v1',state:reason?'pending':'checked',
  sourceRevision:validDraftRevision(revision)?revision:null,sourceTurnCount,processedTurnCount,...(reason?{reason}:{})}}
}
// Re-run on every recovery/read; a stored review cannot short-circuit a later
// source revision or a repaired parser. No LLM, provider call or new permission.
export function currentCoachDraftReview(value,template){
 const processed=processCoachDraftReview(value,template)
 return processed?.draftReviewProcessing?.state==='pending'?null:processed?.draftCourseReview??null
}
// A signed resume consumes one revision. Old receipts only advanced on private coach handoff.
export function coachDraftReceiptMatches(item,restored,personaId,approvedHandoff,continuity){
 if(!item||!restored||typeof item.id!=='string'||typeof restored.protocol?.id!=='string')return false
 if((item.activeCoachId||item.personaId)!==personaId&&!approvedHandoff)return false
 if(continuity!==undefined&&(!['continue','restart'].includes(continuity?.mode)||!Number.isFinite(Date.parse(continuity.chosenAt))))return false
 if(continuity?.mode==='restart'&&(!Number.isInteger(restored.traversal?.startTurnIndex)||restored.traversal.startTurnIndex<0||
    restored.traversal.chosenAt!==continuity.chosenAt))return false
 const changedCoach=item.privateHandoff===true&&approvedHandoff&&(item.activeCoachId||item.personaId)!==personaId
 return restored.id===item.id&&restored.protocol.id.toLowerCase()===item.id.toLowerCase()&&
  restored.courseSessionId===item.courseSessionId&&restored.protocol.personaId===item.personaId&&
  Number.isInteger(item.revision)&&item.revision>=1&&restored.revision<=9999&&
  restored.revision===item.revision+(continuity||changedCoach?1:0)
}

export function normalizeMyCoachDraft(value,template){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('MY_COACH_DRAFT_INVALID')
 const {protocol,courseSessionId,privateProfileV3Requested}=value
 if(!protocol||typeof protocol!=='object'||Array.isArray(protocol))throw Error('MY_COACH_DRAFT_INVALID')
 // The dialogue is not a reviewed report. Never store a generated conclusion.
 const clean=normalizeMyCoachProtocol({...protocol,goal:'',clientSummary:'',clientNextStep:'',courseFieldReview:undefined,clarityTimeLimitReached:undefined,clarityHomeworkAccepted:undefined},template)
 const course=normalizeCoachCourseSessionId(courseSessionId)
 if(clean.courseSessionId!==undefined&&clean.courseSessionId!==course)throw Error('MY_COACH_DRAFT_INVALID')
 // A fresh private entry is only a user preference, never a proof or provider grant.
 if(privateProfileV3Requested!==undefined&&(privateProfileV3Requested!==true||!coachProfileTrackForCourse(course)||clean.profileCheckin?.ratings?.length))throw Error('MY_COACH_DRAFT_INVALID')
 return {courseSessionId:course,
  ...(privateProfileV3Requested===true?{privateProfileV3Requested:true}:{}),
  protocol:{...clean,provenance:'client_autosaved_unreviewed_draft'}}
}
// Older clients omit release metadata. Inherit it only from the exact owner-scoped
// stored protocol/run binding. Never use the current release to fill a historical gap.
export function inheritStoredDialogueRelease(protocol,stored,template){
 if(protocol.dialogueRelease!==undefined||!stored?.dialogueRelease||
    protocol.id!==stored.id||protocol.courseSessionId!==stored.courseSessionId)return protocol
 return normalizeMyCoachProtocol({...protocol,dialogueRelease:stored.dialogueRelease},template)
}
// Match only the requested course on the owner-scoped, decrypted page.
// Cross-coach discovery is limited to the same Clarity day and an eligible persisted gate.
export function coachPrivateHandoffEligible(item){
 return Boolean(item?.courseSessionId&&!clarityCourseDay(item.courseSessionId)&&!item.courseGate&&
  item.protocol?.turns?.length&&PUBLIC_COACH_PERSONA_IDS.includes(item.protocol.personaId)&&
  (!item.privateCoachId||PUBLIC_COACH_PERSONA_IDS.includes(item.privateCoachId)))
}
export function coachPrivateHandoffExtends(item,next){
 if(!item.privateCoachId)return true
 return coachPrivateHandoffEligible(item)&&draftTranscriptPrefix(item.protocol,next)&&
  item.protocol.turns.every((turn,index)=>turn.coachId===next.turns[index].coachId)&&
  next.turns.slice(item.protocol.turns.length).every(turn=>turn.role!=='assistant'||turn.coachId===item.privateCoachId)
}

export function coachDraftMatchesResume(item,personaId,courseSessionId=null){
 if(!item?.protocol||typeof personaId!=='string'||!personaId)return false
 if(courseSessionId===null||courseSessionId===undefined)return item.protocol.personaId===personaId||PUBLIC_COACH_PERSONA_IDS.includes(personaId)&&
  (coachPrivateHandoffEligible(item)||!clarityCourseDay(item.courseSessionId)&&coachCourseHandoffEligible(item.courseSessionId,item.courseGate))
 if(!clarityCourseDay(courseSessionId)||item.courseSessionId!==courseSessionId)return false
 return item.protocol.personaId===personaId||coachCourseHandoffEligible(courseSessionId,item.courseGate)
}
// The greeting picker needs metadata, not private transcript content.
// The full record is read only by the existing revision-bound resume action.
export function coachDraftListSummary(item,clock=null,binding=null){
 const {id,revision,updatedAt,courseSessionId,protocol}=item
 const logicalTime=coachDraftLogicalTime(item)
 const clarityTime=binding?binding.clarityTime:clarityClockResumeTime(clock,clarityCourseDay(courseSessionId),protocol.id)
 return {id,revision,updatedAt,courseSessionId,personaId:protocol.personaId,...(binding?{courseRunId:binding.courseRunId,courseOrdinal:binding.courseOrdinal}:{}),...(clarityTime?{clarityTime}:{}),...(logicalTime?{logicalTime}:{}),
  locale:protocol.locale,...(typeof protocol.startedAt==='string'&&Number.isFinite(Date.parse(protocol.startedAt))?{startedAt:protocol.startedAt}:{}),turnCount:protocol.turns.length,...(!clarityCourseDay(courseSessionId)?{durationSeconds:logicalTime?logicalTime.elapsedSeconds:coachDraftElapsedSeconds(protocol.durationSeconds)}:{}),...(coachCourseHandoffEligible(courseSessionId,item.courseGate)?{crossCoach:true,activeCoachId:item.courseGate.activeCoachId||protocol.personaId}:clarityRelayHandoffEligible(item,binding)?{relayHandoff:true,activeCoachId:binding.relayVisits.at(-1).coachId}:
  coachPrivateHandoffEligible(item)?{privateHandoff:true,activeCoachId:item.privateCoachId||protocol.personaId}:{})}
}
// Owner-facing S00 only. A draft can show what was last asked, but it
// cannot turn an assistant utterance into a verified scenario checkpoint.
export function coachDraftPendingQuestion(protocol){
 const turn=protocol?.turns?.at(-1)
 if(turn?.role!=='assistant'||turn.interrupted===true||turn.requestedSavedContext===true||
   turn.privateGreetingPrefix===true||['safety','boundary'].includes(turn.mode)||typeof turn.content!=='string')return null
 const text=turn.content.trim()
 if(!text.endsWith('?')||text.indexOf('?')!==text.length-1)return null
 const locale=['en','ru','es'].includes(turn.locale)?turn.locale:
  ['en','ru','es'].includes(protocol.locale)?protocol.locale:'en'
 const sentences=new Intl.Segmenter(locale,{granularity:'sentence'}).segment(text)
 const question=sentences.containing(text.length-1)?.segment.trim()
 return question&&question.length<=600?question:null
}

// Owner-facing snapshot of this draft only. The key on a fact is meaningful
// together with the enclosing protocol ID and revision. This is never a
// provider grant, confirmed-memory selection or proof of a completed session.
export function coachDraftRecoveryContext(draft,{gate,profile,binding,clarityTime,now,template}){
 const {protocol,courseSessionId}=draft
 const {turns}=protocol
 const day=clarityCourseDay(courseSessionId)
 const logicalTime=coachDraftLogicalTime(draft,template)
 const relay=binding&&clarityRelayArchiveMatches(binding,protocol)
 const startIndex=draft.traversal?.startTurnIndex??0
 const review=gate?gate.review:profile||draft.privateProfileV3Requested?null:
  relay&&startIndex>0?deriveClarityRelayReview(courseSessionId,reviewableDraftTurns(turns),startIndex-1,protocol.dialogueRelease,template):
  (!day||relay)?currentCoachDraftReview(draft,template):null
 const locale=protocol.locale
 const scenarioVersion=gate?gate.scenarioVersion??null:protocol.courseScenarioVersion??null
 const pin={scenarioVersion,dialogueRelease:protocol.dialogueRelease,template}
 const rows=review||relay&&scenarioVersion?coachCourseProtocolRows(courseSessionId,turns,review,locale,pin):[]
 const verified=rows.filter(row=>row.status==='confirmed'&&row.quote&&Number.isInteger(row.turnIndex)&&row.turnIndex>=startIndex)
 const confirmed=verified.filter(row=>!row.methodDecision&&(!row.reviewDecision||row.reviewOrigin==='owner_batch'))
  .sort((a,b)=>a.turnIndex-b.turnIndex).slice(-3)
  .map(({id,label,quote,turnIndex})=>({id,label,quote:quote.slice(0,140),turnIndex}))
 const clientTurn=turns.findLast(t=>t.role==='user'&&!t.unanswered&&!t.interim)
 const visit=relay&&binding.relayVisits.find(v=>v.visitId===clientTurn?.visitId&&v.coachId===clientTurn?.coachId)
 const lastCoachTurn=turns.findLast(t=>t.role==='assistant'&&!t.interrupted&&!t.privateGreetingPrefix&&!t.requestedSavedContext)
 const previousCoach=visit?.coachId||lastCoachTurn?.authorPersonaId||lastCoachTurn?.coachId||protocol.personaId
 const capture=Date.parse(clientTurn?.capturedAt)
 const trustedStamp=visit?.observedAt??Date.parse(draft.lastSubstantiveEventAt)
 const previousMeetingAt=Number.isSafeInteger(trustedStamp)?new Date(trustedStamp).toISOString():
  Number.isFinite(capture)&&capture>=Date.parse(protocol.startedAt)&&capture<=Math.min(now,Date.parse(protocol.completedAt))?clientTurn.capturedAt:null
 const meetingEnd=Date.parse(previousMeetingAt)
 const secondsSincePreviousMeeting=Number.isFinite(meetingEnd)&&Number.isSafeInteger(now)&&now>=meetingEnd?
  Math.floor((now-meetingEnd)/1000):null
 const lastTurn=turns.at(-1)
 const canUseTranscript=turns.length>startIndex&&!gate&&!profile&&!draft.privateProfileV3Requested&&(!day||
  relay&&lastTurn?.visitId&&binding.relayVisits.some(v=>v.visitId===lastTurn.visitId&&v.coachId===lastTurn.coachId))
 const nextAfterBatch=canUseTranscript&&relay?nextClarityQuestionAfterBatch(template,review,rows,turns,locale):null
 const pendingQuestion=gate?.prompt?.text||profile?.pending?.text||nextAfterBatch?.text||(canUseTranscript?coachDraftPendingQuestion(protocol):null)
 const questionLocale=lastTurn?.locale||locale
 const contract=pendingQuestion&&relay&&!gate&&!profile?resolveSessionContract({entryKind:'course',courseSessionId,
  scenarioVersion,dialogueRelease:protocol.dialogueRelease??null,resume:true,locale:questionLocale,template}):null
 const matches=contract?.schema?.checkpoints.filter(field=>checkpointQuestionMatches(field,questionLocale,pendingQuestion))||[]
 const topicId=gate?.prompt?.fieldId||profile?.pending?.axis||nextAfterBatch?.fieldId||(matches.length===1?matches[0].id:null)
 const issuedField=matches.length===1?template?.fields.find(field=>field.id===matches[0].id):null
 const pendingQuestionId=gate?.prompt?.pendingQuestionId||gate?.prompt?.questionId||profile?.pending?.id||nextAfterBatch?.questionId||issuedField?.questionId||null
 const pendingQuestionTurnIndex=gate?.prompt?.turnIndex??(canUseTranscript&&pendingQuestion&&!nextAfterBatch?turns.length-1:null)
 const stageId=rows.find(row=>row.id===topicId)?.progressStage||null
 return {previousCoach,previousMeetingAt,secondsSincePreviousMeeting,pendingQuestion,pendingQuestionId,pendingQuestionTurnIndex,topicId,stageId,
  elapsedSeconds:day?clarityTime?.elapsedSeconds??null:logicalTime?logicalTime.elapsedSeconds:coachDraftElapsedSeconds(protocol.durationSeconds),
  remainingSeconds:clarityTime?.remainingSeconds??logicalTime?.remainingSeconds??null,
  ...(logicalTime?{logicalTime}:{}),
  confirmedCount:gate?.acceptedCount??(rows.length?verified.length:null),total:gate?.total??(rows.length||null),confirmed}
}

// The private recovery screen may show quotes to their owner; the resumed
// provider receives only this separately allowlisted structural projection.
export function coachDraftClarityProgress(draft,{binding,template,now=Date.now()}={}){
 const {protocol,courseSessionId}=draft||{}
 if(!clarityCourseDay(courseSessionId)||!protocol||!binding||
  !clarityRelayArchiveMatches(binding,protocol)||draft.profileDirectorV3||draft.privateProfileV3Requested)return null
 const startIndex=draft.traversal?.startTurnIndex??0
 const review=draft.courseGate?.review??(startIndex>0
  ?deriveClarityRelayReview(courseSessionId,reviewableDraftTurns(protocol.turns),startIndex-1,protocol.dialogueRelease,template)
  :currentCoachDraftReview(draft,template))
 const scenarioVersion=draft.courseGate?.scenarioVersion??protocol.courseScenarioVersion??null
 if(!scenarioVersion)return null
 const rows=coachCourseProtocolRows(courseSessionId,protocol.turns,review,protocol.locale,
  {scenarioVersion,dialogueRelease:protocol.dialogueRelease,template})
 const recovery=coachDraftRecoveryContext(draft,{binding,template,clarityTime:binding.clarityTime,now,
  gate:draft.courseGate?{review: draft.courseGate.review,scenarioVersion,prompt:draft.courseGate.prompt}:null})
 return createClarityResumeProgress({courseSessionId,dialogueRelease:protocol.dialogueRelease,template,rows,pendingFieldId:recovery.topicId})
}

// Presentation checkpoint only; never a server voice entitlement or timed-end proof.
export function coachDraftElapsedSeconds(seconds){
 return Number.isInteger(seconds)&&seconds>=0&&seconds<=7200?seconds:null
}
export function coachDraftDurationExtends(previous,next){
 const before=coachDraftElapsedSeconds(previous?.durationSeconds),after=coachDraftElapsedSeconds(next?.durationSeconds)
 return before===null||(after!==null&&after>=before)
}
export function coachDraftMinuteLabel(seconds,locale='en',timedCourse=false){
 const n=coachDraftElapsedSeconds(seconds)
 if(n===null)return ({ru:'Время не записано',en:'Time not recorded',es:'Tiempo sin registrar'})[locale]||'Time not recorded'
 const elapsed=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
 return elapsed+(timedCourse?' / 20:00 ':' ')+(({ru:'пройдено',en:'elapsed',es:'transcurridos'})[locale]||'elapsed')
}
export function draftTranscriptPrefix(previous,next){
 if(!previous||!next||previous.id!==next.id||previous.personaId!==next.personaId||
    previous.dialogueRelease!==next.dialogueRelease||previous.startedAt!==next.startedAt||previous.turns.length>next.turns.length||!speechAmendmentsExtend(previous,next))return false
 return previous.turns.every((turn,i)=>turn.role===next.turns[i]?.role&&turn.content===next.turns[i]?.content&&coachTranscriptQualityExtends(turn,next.turns[i])&&
  (turn.coachId===undefined||turn.coachId===next.turns[i]?.coachId)&&turn.visitId===next.turns[i]?.visitId&&turn.authorPersonaId===next.turns[i]?.authorPersonaId&&
  (turn.interrupted!==true||next.turns[i]?.interrupted===true)&&
  (turn.unanswered!==true||next.turns[i]?.unanswered===true||
   // A checkpoint's trailing pending turn may become answered only when
   // an actual assistant turn has been appended immediately after it.
   (i===previous.turns.length-1&&next.turns[i+1]?.role==='assistant')))
}
export function validDraftRevision(value){return Number.isInteger(value)&&value>=1&&value<=9999}
// The absence of a revision is a legacy manual save only, never permission
// to bypass a live draft or resurrect a discarded/finalized logical ID.
export function coachDraftReviewDecision(row,revision,existing){
 if(revision!==undefined&&(!Number.isInteger(revision)||revision<0||revision>9999))return 'invalid'
 if(!row)return revision===undefined||revision===0?'new':'conflict'
 if(row.state==='finalized')return existing?'retry':'conflict'
 if(row.state!=='active'||revision===undefined||revision!==row.revision||existing)return 'conflict'
 return 'promote'
}

// Ordinary checkpoints may append corrections or confirmations, not erase
// acknowledged evidence. Explicit server Restart clears the active review.
export function coachDraftReviewExtends(previous,next){
 if(!previous?.events?.length)return true
 return Boolean(next&&previous.version===next.version&&previous.courseSessionId===next.courseSessionId&&
  Array.isArray(next.events)&&previous.events.every((event,index)=>JSON.stringify(event)===JSON.stringify(next.events[index])))
}

// An omitted review in the final Save request must not silently discard
// the server-acknowledged course answers. Reconstruct from the same exact
// consented transcript; never trust a client-supplied draft projection.
// Explicit reviewed choices and the server-owned structured gate remain
// governed by their original promotion checks.
export function carryAcknowledgedCoachReview(protocol,{draft=null,existing=null,template}={}){
 if(!protocol||protocol.courseFieldReview||draft?.courseGate)return protocol
 const source=draft?.protocol??existing
 const prior=draft?draft.draftCourseReview:existing?.courseFieldReview
 if(!source||!prior?.events?.length)return protocol
 const courseSessionId=draft?.courseSessionId??source.courseSessionId
 const conflict=()=>{throw Error('MY_COACH_DRAFT_CONFLICT')}
 if(!courseSessionId||protocol.courseSessionId!==courseSessionId||prior.courseSessionId!==courseSessionId||
    (source.courseScenarioVersion??null)!==(protocol.courseScenarioVersion??null)||
    !draftTranscriptPrefix(source,protocol))conflict()
 // A finalized archive is immutable. An exact omission retry carries only
 // its validated receipt; a newer parser must not enrich that saved record.
 if(!draft){
  if(!draftTranscriptPrefix(protocol,source))conflict()
  const archived=normalizeMyCoachProtocol({...protocol,courseFieldReview:prior},template)
  if(JSON.stringify(archived.courseFieldReview)!==JSON.stringify(prior))conflict()
  return archived
 }
 const review=deriveCoachDraftReview(protocol,courseSessionId,template,draft?.traversal??existing?.traversal,prior)
 if(!coachDraftReviewExtends(prior,review))conflict()
 return normalizeMyCoachProtocol({...protocol,courseFieldReview:review},template)
}

// Transcript-derived evidence is not a server-issued question receipt. Only
// exact reconstruction from the same consented record can be promoted.
export function coachConversationReviewMatches(protocol,template,traversal=null){
 if(!protocol?.courseScenarioVersion||!protocol.courseFieldReview||(protocol.courseFieldReview.version!==THEMATIC_TRANSCRIPT_REVIEW_VERSION&&!isClarityTranscriptReview(protocol.courseSessionId,protocol.courseFieldReview.version)&&!(protocol.courseSessionId===DREAMS_INTRO_ID&&protocol.courseFieldReview.version===DREAMS_INTRO_REVIEW)))return false
 try{return JSON.stringify(deriveCoachDraftReview(protocol,protocol.courseSessionId,template,traversal,protocol.courseFieldReview))===JSON.stringify(protocol.courseFieldReview)}catch{return false}
}
