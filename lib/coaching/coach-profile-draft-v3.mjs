/** Private typed profile continuation in the existing My Coach draft.
 * Input is a locked/decrypted server record, never caller-authored history.
 * Existing opening is a workflow gate, not a signed identity/consent claim.
 * Only answers tied to a server-issued prompt are measured. No provider call.
 */
import {coachProfileTrackForCourse,createCoachProfileSessionV3,replayCoachProfileSessionV3,coachProfileQuestionV3} from './coach-profile-session-v3.mjs'
import {startCoachProfileDirectorV3,confirmCoachProfilePromptV3,answerCoachProfileDirectorV3,
 prioritizeCoachProfileDirectorV3,correctCoachProfileDirectorV3,closeCoachProfileDirectorV3} from './coach-profile-director-v3.mjs'
import {recoverPrivateOpeningScope} from '../personal-coaching/private-draft-resume.mjs'
import {buildCoachProfileArchiveV3,coachProfileArchiveEnvelope,COACH_PROFILE_ARCHIVE_FIELDS} from './coach-profile-archive-v3.mjs'
import {normalizeMyCoachProtocol} from '../personal-coaching/session-protocol.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry.mjs'
import {COACH_PROFILE_AXES,COACH_PROFILE_VERSION} from './coach-profile-intake.mjs'
import {COACH_PROFILE_REVIEW_VERSION} from './coach-profile-review.mjs'
import {canonicalJSON} from '../assessments/contracts.js'
const invalid=()=>{throw Error('COACH_PROFILE_DRAFT_INVALID')}
const requestId=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const legacyProfileVersions=new Set([COACH_PROFILE_VERSION,COACH_PROFILE_REVIEW_VERSION])
const shapes=Object.freeze({
 'profile-start':['action','id','revision','consent'],
 'profile-answer':['action','id','revision','consent','questionId','questionTurnId','content'],
 'profile-priority':['action','id','revision','consent'],
 'profile-correct':['action','id','revision','consent','axis','slot'],
 'profile-close':['action','id','revision','consent']
})
export function coachProfileDraftRequestV3(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||!Object.hasOwn(shapes,input.action)||
    Object.keys(input).length!==shapes[input.action].length+(input.requestId!==undefined?1:0)||
    shapes[input.action].some(k=>!Object.hasOwn(input,k))||
    input.consent!==true||typeof input.id!=='string'||!Number.isInteger(input.revision)||
    input.revision<1||input.revision>=9999||
    input.requestId!==undefined&&!requestId.test(input.requestId))invalid()
 if(input.action==='profile-answer'&&(typeof input.questionId!=='string'||input.questionId.length>200||
    typeof input.questionTurnId!=='string'||input.questionTurnId.length>96||
    typeof input.content!=='string'||!input.content.trim()||input.content.length>1200))invalid()
 if(input.action==='profile-correct'&&(typeof input.axis!=='string'||!['current','desired'].includes(input.slot)))invalid()
 return input
}
// Server-owned metadata in the same encrypted draft. A retained receipt proves
// an exact operation committed even after a later step, handoff or restart.
// It grants no new step, model call or authority to caller-supplied history.
function profileDraftReceipts(value){
 const receipts=value?.profileDraftReceipts??[]
 if(!Array.isArray(receipts)||receipts.length>160)invalid()
 const ids=new Set();let previous=0
 for(const receipt of receipts){
  if(!receipt||Object.keys(receipt).length!==4||!requestId.test(receipt.id)||ids.has(receipt.id)||
   !Number.isInteger(receipt.revision)||receipt.revision<1||receipt.revision<=previous||
   receipt.resultRevision!==receipt.revision+1||receipt.resultRevision>value.revision||
   typeof receipt.input!=='string'||receipt.input.length>10000)invalid()
  ids.add(receipt.id);previous=receipt.revision
 }
 return receipts
}
export function coachProfileDraftReplayV3(value,input){
 coachProfileDraftRequestV3(input)
 if(input.requestId===undefined)return null
 const receipt=profileDraftReceipts(value).find(row=>row.id===input.requestId)
 if(!receipt)return null
 if(input.id!==value.protocol?.id||receipt.revision!==input.revision||receipt.input!==canonicalJSON(input))invalid()
 return receipt
}
export function appendCoachProfileDraftReceiptV3(value,input){
 coachProfileDraftRequestV3(input)
 if(input.requestId===undefined)return value.profileDraftReceipts
 const receipts=profileDraftReceipts(value)
 if(receipts.length>=160||receipts.some(row=>row.id===input.requestId)||input.id!==value.protocol?.id||input.revision!==value.revision)invalid()
 return [...receipts,{id:input.requestId,revision:input.revision,resultRevision:input.revision+1,input:canonicalJSON(input)}]
}
export const coachProfileDraftActiveV3=value=>Boolean(value?.profileDirectorV3&&value.profileDirectorV3.ledger.events.at(-1)?.kind!=='close')
export function coachProfileDraftViewV3(value){
 const state=value?.profileDirectorV3
 if(!state)return null
 const {ledger}=state,pending=ledger.pending
 const progress=replayCoachProfileSessionV3(createCoachProfileSessionV3(ledger),ledger.events)
 return {track:coachProfileTrackForCourse(ledger.courseSessionId),
  closed:progress.closed,canPrioritize:Boolean(!progress.closed&&!progress.correction&&!progress.priorityPhase&&pending&&pending.question.slot!=='priority'),
  pending:pending?{id:pending.question.id,turnId:pending.questionTurnId,
    text:pending.question.text,axis:pending.question.axis,slot:pending.question.slot}:null}
}
// Internal transition for the existing locked draft, after the caller verifies
// its revision-bound S00 Restart choice and any signed profile receipt. It is
// not a profile, memory, provider or clinical permission grant.
export function coachProfileDraftRestartEligibleV3(value){
 try{
  const protocol=value?.protocol,state=value?.profileDirectorV3
  if(!protocol||!coachProfileTrackForCourse(value.courseSessionId)||value.courseSessionId!==protocol.courseSessionId||
     value.courseGate||!Array.isArray(protocol.turns)||!protocol.turns.length)return false
  const initial=createCoachProfileSessionV3({sessionId:protocol.id,courseSessionId:value.courseSessionId,locale:protocol.locale})
  const archive=coachProfileArchiveEnvelope(protocol)
  if(protocol.profileCheckin&&(state||value.privateProfileV3Requested||
     JSON.stringify(normalizeMyCoachProtocol(protocol).profileCheckin)!==JSON.stringify(protocol.profileCheckin)))return false
  if(state){
   const {ledger,prefixLength}=state
   if(!ledger||ledger.sessionId!==initial.sessionId||ledger.courseSessionId!==value.courseSessionId||ledger.locale!==protocol.locale||
      !Number.isInteger(prefixLength)||prefixLength<1||!Array.isArray(ledger.transcript)||
      prefixLength+ledger.transcript.length!==protocol.turns.length)return false
   const progress=replayCoachProfileSessionV3(createCoachProfileSessionV3(ledger),ledger.events)
   const question=coachProfileQuestionV3(progress)
   if(Boolean(question)!==Boolean(ledger.pending)||question&&JSON.stringify(question)!==JSON.stringify(ledger.pending.question))return false
   if(ledger.transcript.some((turn,index)=>{
    const actual=protocol.turns[prefixLength+index]
    return turn.role!==actual.role||turn.content!==actual.content||Boolean(turn.interrupted)!==Boolean(actual.interrupted)
   }))return false
   if(ledger.events.some(event=>event.kind==='answer')){
    const block=buildCoachProfileArchiveV3({...ledger,acknowledgedPrefix:protocol.turns.slice(0,prefixLength)})
    if(!archive||JSON.stringify(archive.value.block)!==JSON.stringify(block))return false
   }else if(archive)return false
  }
  const legacyRestart=value.traversal?.profileTrack==='inner'&&legacyProfileVersions.has(value.traversal?.profileVersion)&&
   value.traversalHistory?.some(item=>item.profileCheckin?.version===value.traversal.profileVersion)
  return Boolean(state||archive||protocol.profileCheckin?.ratings?.length||value.privateProfileV3Requested===true||legacyRestart)
 }catch{return false}
}
export function restartCoachProfileDraftV3(value,decision){
 if(decision?.mode!=='restart'||!PUBLIC_COACH_PERSONA_IDS.includes(decision.coachId)||
    typeof decision.chosenAt!=='string'||!Number.isFinite(Date.parse(decision.chosenAt))||!/^[a-f0-9]{64}$/u.test(decision.request||'')||
    typeof decision.sessionId!=='string'||!decision.sessionId||
    decision.consentRevision!==null&&(!Number.isSafeInteger(decision.consentRevision)||decision.consentRevision<0))invalid()
 if(value?.recoveryDecision?.request===decision.request){
  if(value.traversal?.chosenAt!==decision.chosenAt||
     ['mode','coachId','chosenAt','sessionId','consentRevision'].some(key=>value.recoveryDecision[key]!==decision[key]))invalid()
  return value
 }
 if(!coachProfileDraftRestartEligibleV3(value))invalid()
 const start=value.traversal?.startTurnIndex??0,end=value.protocol.turns.length
 if(!Number.isInteger(start)||start<0||start>end||value.traversalHistory!==undefined&&!Array.isArray(value.traversalHistory))invalid()
 const next=structuredClone(value),protocol=next.protocol
 const initial=createCoachProfileSessionV3({sessionId:protocol.id,courseSessionId:next.courseSessionId,locale:protocol.locale})
 const typed=Boolean(next.profileDirectorV3||COACH_PROFILE_ARCHIVE_FIELDS.some(key=>protocol[key]))
 const legacyVersion=protocol.profileCheckin?.version??(!typed?value.traversal?.profileVersion:null)
 const legacy=legacyProfileVersions.has(legacyVersion)
 const history=next.traversalHistory||[]
 // Source indices and signed envelopes refer to the unchanged full transcript.
 // Historical evidence remains historical; the new explicit traversal reopens
 // every profile field instead of claiming an old rating was a new answer.
 next.traversalHistory=start===end?history:[...history,{
  startTurnIndex:start,endTurnIndex:end,
  ...(protocol.opening?{opening:protocol.opening}:{}),
  ...(next.profileDirectorV3?{profileDirectorV3:next.profileDirectorV3}:{}),
  ...(protocol.profileCheckin?{profileCheckin:protocol.profileCheckin}:{}),
  ...(next.draftCourseReview?{review:next.draftCourseReview}:{}),
  ...(protocol.courseFieldReview?{courseFieldReview:protocol.courseFieldReview}:{}),
  ...Object.fromEntries(COACH_PROFILE_ARCHIVE_FIELDS.filter(key=>protocol[key]).map(key=>[key,protocol[key]])),
  ...(next.traversal?{boundary:next.traversal}:{}),
 }]
 next.traversal={startTurnIndex:end,coachId:decision.coachId,chosenAt:decision.chosenAt,profileTrack:legacy?'inner':initial.track,
  ...(legacy?{profileVersion:legacyVersion}:{}),
  reopenedProfileFields:[...(legacy?COACH_PROFILE_AXES.map(axis=>axis.id):Object.keys(initial.rows))
   .flatMap(axis=>['current','desired'].map(slot=>axis+':'+slot)),...(legacy?[]:['priority'])]}
 next.privateCoachId=decision.coachId
 // Historical v1/v2 introductory ratings belong to INNER axes. Keep their
 // existing private replay/parser; never silently migrate them to OUTER v3.
 if(!legacy)next.privateProfileV3Requested=true
 next.recoveryDecision=structuredClone(decision)
 delete next.profileDirectorV3
 delete next.draftCourseReview
 delete protocol.opening
 delete protocol.profileCheckin
 delete protocol.courseFieldReview
 for(const key of COACH_PROFILE_ARCHIVE_FIELDS)delete protocol[key]
 return next
}
/** The owner replies through a typed input bound to the issued question and
 * attempt. This does NOT claim an audio prompt was heard. Voice transport
 * must separately confirm delivery before using the Director adapter.
 */
export function coachProfileDraftTransitionV3(value,input,serverNow){
 coachProfileDraftRequestV3(input)
 const old=value?.protocol
 if(!old||input.id!==old.id||input.revision!==value.revision||
    !Array.isArray(old.turns)||!old.turns.length||
    !coachProfileTrackForCourse(value.courseSessionId)||
    old.courseSessionId!==value.courseSessionId)invalid()
 let state=value.profileDirectorV3,ledger
 if(input.action==='profile-start'){
  if(state||old.lifeBalanceCheckin||old.meaningAxesCheckin||
     old.profileCheckin?.ratings?.length||
     old.opening?.completed!==true||old.opening?.declined===true||
     old.opening?.focus!=='profile'||!recoverPrivateOpeningScope(old,value.traversal).matched)invalid()
  // Do not invent timestamps or source IDs for the preceding local dialogue.
  ledger=startCoachProfileDirectorV3({sessionId:old.id,courseSessionId:value.courseSessionId,locale:old.locale},serverNow)
  state={prefixLength:old.turns.length,ledger}
 }else{
  if(!state||!coachProfileDraftActiveV3(value))invalid()
  const prior=state.ledger
  if(prior.sessionId!==old.id||prior.courseSessionId!==value.courseSessionId||
     prior.locale!==old.locale||!Number.isInteger(state.prefixLength)||state.prefixLength<1||
     state.prefixLength+prior.transcript.length!==old.turns.length)invalid()
  const pending=prior.pending,revision=pending?.question.revision??
    prior.events.length
  if(input.action==='profile-answer'){
   if(!pending||pending.question.id!==input.questionId||pending.questionTurnId!==input.questionTurnId)invalid()
   const delivered=confirmCoachProfilePromptV3(prior,{expectedRevision:revision,
    questionTurnId:pending.questionTurnId,content:pending.question.text},serverNow)
   ledger=answerCoachProfileDirectorV3(delivered,{expectedRevision:revision,
    questionId:pending.question.id,content:input.content},serverNow)
  }else if(input.action==='profile-priority')ledger=prioritizeCoachProfileDirectorV3(prior,revision,serverNow)
  else if(input.action==='profile-correct')ledger=correctCoachProfileDirectorV3(prior,revision,input.axis,input.slot,serverNow)
  else ledger=closeCoachProfileDirectorV3(prior,revision)
  state={prefixLength:state.prefixLength,ledger}
 }
 const prefix=old.turns.slice(0,state.prefixLength)
 const tail=ledger.transcript.map(row=>({role:row.role,content:row.content,
  ...(row.interrupted===true?{interrupted:true}:{}),
  ...(row.role==='assistant'?{mode:'offline'}:{})}))
 // The earlier dialogue was already acknowledged. A new profile prompt is
 // not a reply to an earlier unanswered utterance; retain its exact marker.
 const turns=[...prefix,...tail]
 if(turns.length>160)invalid()
 const {profileCheckin:legacy,lifeBalanceCheckin:outer,meaningAxesCheckin:inner,...base}=old
 const protocol={...base,courseSessionId:value.courseSessionId,turnLayout:'chronological',completedAt:serverNow,turns}
 const serverLedger=ledger.events.some(event=>event.kind==='answer')?
  {...ledger,acknowledgedPrefix:prefix}:null
 return {protocol,profileDirectorV3:state,serverLedger}
}
