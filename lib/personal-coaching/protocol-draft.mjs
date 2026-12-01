import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/persona-registry.mjs'
import {coachCourseHandoffEligible} from '../coaching/coach-course-continuity.mjs'
import {clarityCourseDay} from '../coaching/clarity-course.mjs'
import {clarityClockResumeTime} from '../coaching/clarity-course-clock.mjs'
import {clarityRelayHandoffEligible} from '../coaching/clarity-course-runs.mjs'
import {normalizeMyCoachProtocol} from './session-protocol.mjs'
import {normalizeCoachCourseSessionId} from '../coaching/coach-course-journey.mjs'
import {coachProfileTrackForCourse} from '../coaching/coach-profile-session-v3.mjs'
import {coachTranscriptQualityExtends} from './protocol-quality.mjs'
import {speechAmendmentsExtend} from './speech-amendments.mjs'
import {recoverPrivateOpeningScope} from './private-draft-resume.mjs'
import {coachOpeningProgress} from '../coaching/coach-opening-protocol.mjs'
import {resolveSessionContract,normalizeCoachCourseFieldReview,deriveClarityRelayReview} from '../coaching/coach-course-protocol-schema.mjs'
import {checkpointQuestionMatches,checkpointConfirmationMatches} from '../coaching/coach-course-question-binding.mjs'
import {protocolAnswerClass} from '../coaching/coach-protocol-validation-gate.mjs'
import {boundTranscriptReview} from '../coaching/coach-session-stage-view.mjs'
import {THEMATIC_TRANSCRIPT_REVIEW_VERSION} from '../coaching/session-blueprint.mjs'
import {clarityTranscriptReviewVersion} from '../coaching/clarity-course-scenarios.mjs'

// Only reconstruct exact client-confirmed answers from the consented transcript.
// This is not a trusted provider receipt, course enrollment or final report.
export function deriveCoachDraftReview(protocol,courseSessionId){
 if(!protocol?.opening?.completed||!Array.isArray(protocol.turns)||protocol.courseSessionId!==undefined&&protocol.courseSessionId!==courseSessionId)return null
 const scope=recoverPrivateOpeningScope(protocol)
 if(!scope.matched)return null
 const turns=protocol.turns
 const opening=coachOpeningProgress({...scope,turns:turns.filter(t=>t.role==='user'&&t.unanswered!==true).slice(0,32).map(t=>t.content.slice(0,160)),personaId:protocol.personaId,locale:protocol.locale})
 if(!opening.completed||opening.declined||!['goal','challenge','self_exploration'].includes(opening.answers?.focus?.kind))return null
 const clarity=Boolean(clarityCourseDay(courseSessionId))
 const scenarioVersion=protocol.courseScenarioVersion??null
 if(clarity&&!scenarioVersion)return null
 const pin={entryKind:'course',courseSessionId,scenarioVersion,dialogueRelease:protocol.dialogueRelease??null,resume:true}
 const contracts=['en','ru','es'].map(locale=>({locale,...resolveSessionContract({...pin,locale})}))
 if(contracts.some(contract=>contract.kind!=='course-ready'))return null
 let afterIndex=-1,count=0
 for(let i=0;i<turns.length&&count<opening.consumedTurns;i++)if(turns[i].role==='user'&&turns[i].unanswered!==true){count++;afterIndex=i}
 if(count!==opening.consumedTurns)return null
 if(clarity)return deriveClarityRelayReview(courseSessionId,turns,afterIndex,protocol.dialogueRelease??null)
 const matches=(row,text,quote,echo)=>contracts.some(({locale,schema})=>{
  const field=schema?.checkpoints.find(f=>f.id===row.id)
  return field&&checkpointQuestionMatches(field,locale,text)&&(echo===undefined||checkpointConfirmationMatches(field,text,quote,locale,echo))
 })
 return boundTranscriptReview({courseId:courseSessionId,turns,fields:contracts[0].schema.checkpoints,afterIndex,
  ...(scenarioVersion?{reviewVersion:THEMATIC_TRANSCRIPT_REVIEW_VERSION,existing:{version:THEMATIC_TRANSCRIPT_REVIEW_VERSION,courseSessionId,events:[]}}:{}),
  matchQuestion:(row,q)=>matches(row,q),matchEcho:(row,q,quote,echo)=>matches(row,q,quote,echo),
  answerClass:protocolAnswerClass,normalize:normalizeCoachCourseFieldReview})
}
// The resume transaction increments its CAS revision only when a private
// handoff changes coaches. Bind the opened payload to the selected list row.
export function coachDraftReceiptMatches(item,restored,personaId,approvedHandoff,continuity){
 if(!item||!restored||typeof item.id!=='string'||typeof restored.protocol?.id!=='string')return false
 if(continuity!==undefined&&(continuity?.mode!=='continue'||!Number.isFinite(Date.parse(continuity.chosenAt))))return false
 const changedCoach=item.privateHandoff===true&&approvedHandoff&&(item.activeCoachId||item.personaId)!==personaId
 return restored.id===item.id&&restored.protocol.id.toLowerCase()===item.id.toLowerCase()&&
  restored.courseSessionId===item.courseSessionId&&restored.protocol.personaId===item.personaId&&
  Number.isInteger(item.revision)&&item.revision>=1&&restored.revision<=9999&&
  restored.revision===item.revision+(continuity||changedCoach?1:0)
}

export function normalizeMyCoachDraft(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('MY_COACH_DRAFT_INVALID')
 const {protocol,courseSessionId,privateProfileV3Requested}=value
 if(!protocol||typeof protocol!=='object'||Array.isArray(protocol))throw Error('MY_COACH_DRAFT_INVALID')
 // The dialogue is not a reviewed report. Never store a generated conclusion.
 const clean=normalizeMyCoachProtocol({...protocol,goal:'',clientSummary:'',clientNextStep:'',courseFieldReview:undefined,clarityTimeLimitReached:undefined,clarityHomeworkAccepted:undefined})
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
export function inheritStoredDialogueRelease(protocol,stored){
 if(protocol.dialogueRelease!==undefined||!stored?.dialogueRelease||
    protocol.id!==stored.id||protocol.courseSessionId!==stored.courseSessionId)return protocol
 return normalizeMyCoachProtocol({...protocol,dialogueRelease:stored.dialogueRelease})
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
 const clarityTime=binding?binding.clarityTime:clarityClockResumeTime(clock,clarityCourseDay(courseSessionId),protocol.id)
 return {id,revision,updatedAt,courseSessionId,personaId:protocol.personaId,...(binding?{courseRunId:binding.courseRunId,courseOrdinal:binding.courseOrdinal}:{}),...(clarityTime?{clarityTime}:{}),
  locale:protocol.locale,...(typeof protocol.startedAt==='string'&&Number.isFinite(Date.parse(protocol.startedAt))?{startedAt:protocol.startedAt}:{}),turnCount:protocol.turns.length,...(!clarityCourseDay(courseSessionId)?{durationSeconds:coachDraftElapsedSeconds(protocol.durationSeconds)}:{}),...(coachCourseHandoffEligible(courseSessionId,item.courseGate)?{crossCoach:true,activeCoachId:item.courseGate.activeCoachId||protocol.personaId}:clarityRelayHandoffEligible(item,binding)?{relayHandoff:true,activeCoachId:binding.relayVisits.at(-1).coachId}:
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

// Transcript-derived evidence is not a server-issued question receipt. Only
// exact reconstruction from the same consented record can be promoted.
export function coachConversationReviewMatches(protocol){
 if(!protocol?.courseScenarioVersion||!protocol.courseFieldReview||![THEMATIC_TRANSCRIPT_REVIEW_VERSION,clarityTranscriptReviewVersion(protocol.courseSessionId)].includes(protocol.courseFieldReview.version))return false
 try{return JSON.stringify(deriveCoachDraftReview(protocol,protocol.courseSessionId))===JSON.stringify(protocol.courseFieldReview)}catch{return false}
}
