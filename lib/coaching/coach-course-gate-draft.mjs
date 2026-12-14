import {courseBatchFacts,courseBatchPrompt,courseBatchCopy,courseBatchDecisions,courseBatchDecisionText} from './course-batch-review.mjs'
import {clarityPlaybackRelease} from './clarity-dialogue-scope.mjs'
// First-party server-issued thematic form, not audio-delivery proof.
// Only the existing authenticated draft store calls this transition.
import {createCoachProtocolGate,coachProtocolGateNext,transitionCoachProtocolGate,protocolAnswerClass,coachMethodConsentDecision,coachProtocolPendingRepair} from './coach-protocol-validation-gate.mjs'
import {resolveSessionContract,coachCourseProtocolSchema,coachCourseProtocolRows,normalizeCoachCourseFieldReview,clarityDayOneReviewPrompt,coachReviewScenarioVersion,COACH_COURSE_FIELD_REVIEW_VERSION} from './coach-course-protocol-schema.mjs'
import {recoverPrivateOpeningScope} from '../personal-coaching/private-draft-resume.mjs'
import {coachingBrainSafety,coachingBrainBoundary} from '../personal-coaching/coaching-brain.mjs'
import {coachProtocolCanAppend} from '../personal-coaching/protocol-capture.mjs'
import {pickerConfirmation,checkpointClarification,checkpointConfirmation,checkpointLiveAnswerMismatch,checkpointVolunteeredAnswers} from './coach-course-question-binding.mjs'
import {clarityReleaseForScenarioVersion,resolveClarityDialogueRelease} from './clarity-scenario-releases.mjs'
import {clarityReleaseGateFields} from './clarity-scenario-releases-content.mjs'
import {thematicScenarioVersion,THEMATIC_EXPANDED_REVIEW_VERSION} from './session-blueprint.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry.mjs'
import {coachCourseHandoffEligible} from './coach-course-continuity.mjs'
import {clarityCourseDay} from './clarity-course.mjs'
import {coachProtocolEvidenceVeto} from './coach-protocol-relevance.mjs'
const invalid=()=>{throw Error('COACH_COURSE_GATE_INVALID')}
const common=['action','id','revision','consent','requestId']
const shapes=Object.freeze({'course-gate-start':common,'course-gate-batch':[...common,'promptId','decision'],'course-gate-answer':[...common,'promptId','content'],'course-gate-correct':[...common,'fieldId'],'course-gate-continue':[...common,'coachId','resumeConfirmed']})
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
export function coachCourseGateRequest(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||!Object.hasOwn(shapes,input.action)||
    shapes[input.action].some(k=>!Object.hasOwn(input,k))||
    Object.keys(input).some(k=>!shapes[input.action].includes(k)&&!(input.action==='course-gate-batch'&&k==='choices'&&input.decision==='review')&&!(['course-gate-answer','course-gate-correct','course-gate-batch'].includes(input.action)&&k==='coachId'))||
    (input.coachId!==undefined&&!PUBLIC_COACH_PERSONA_IDS.includes(input.coachId))||
    (input.action==='course-gate-continue'&&input.resumeConfirmed!==true)||
    !uuid.test(input.id||'')||!uuid.test(input.requestId||'')||input.consent!==true||
    !Number.isInteger(input.revision)||input.revision<1||input.revision>=9999)invalid()
 if(input.action==='course-gate-answer'&&(typeof input.promptId!=='string'||input.promptId.length>120||
    typeof input.content!=='string'||input.content!==input.content.trim()||!input.content||input.content.length>900||
    protocolAnswerClass(input.content)==='invalid'))invalid()
 if(input.action==='course-gate-batch'&&(!['confirm','individual','review'].includes(input.decision)||input.decision==='review'&&(!Array.isArray(input.choices)||input.choices.length<2||input.choices.length>3)||typeof input.promptId!=='string'||input.promptId.length>120))invalid()
 if(input.action==='course-gate-correct'&&(typeof input.fieldId!=='string'||input.fieldId.length>100))invalid()
 return input
}
// Internal owner-transaction transition. The caller has already verified the
// revision-bound S00 choice, current consent and any paid course entitlement.
export function restartCoachCourseGate(value,decision,template){
 const protocol=value?.protocol,state=value?.courseGate
 if(!protocol||decision?.mode!=='restart'||!PUBLIC_COACH_PERSONA_IDS.includes(decision.coachId)||
    typeof decision.chosenAt!=='string'||!Number.isFinite(Date.parse(decision.chosenAt))||!/^[a-f0-9]{64}$/u.test(decision.request||'')||
    typeof decision.sessionId!=='string'||!decision.sessionId||
    (decision.consentRevision!==null&&(!Number.isSafeInteger(decision.consentRevision)||decision.consentRevision<0))||
    protocol.courseSessionId!==value.courseSessionId||clarityCourseDay(value.courseSessionId)||
    value.profileDirectorV3||value.privateProfileV3Requested||protocol.profileCheckin||
    protocol.lifeBalanceCheckin||protocol.meaningAxesCheckin||!Array.isArray(protocol.turns))invalid()
 if(value.recoveryDecision?.request===decision.request){
  if(value.traversal?.chosenAt!==decision.chosenAt||
     ['mode','coachId','chosenAt','consentRevision','sessionId'].some(key=>value.recoveryDecision[key]!==decision[key]))invalid()
  return value
 }
 if(!coachCourseHandoffEligible(value.courseSessionId,state)||state.gate.sessionId!==protocol.id)invalid()
 const scenarioVersion=protocol.courseScenarioVersion??state.scenarioVersion??null
 if(scenarioVersion!==(state.scenarioVersion??null))invalid()
 const contract=resolveSessionContract({entryKind:'course',courseSessionId:value.courseSessionId,
  scenarioVersion,dialogueRelease:protocol.dialogueRelease??null,resume:true,locale:protocol.locale,template})
 if(contract.kind!=='course-ready'||(state.recallSchemaVersion&&state.recallSchemaVersion!==contract.schema.version)||
    (protocol.templateVersion&&template?.templateVersion!==protocol.templateVersion))invalid()
 const start=value.traversal?.startTurnIndex??0,end=protocol.turns.length
 if(!Number.isInteger(start)||start<0||start>end)invalid()
 const next=structuredClone(value)
 const history=next.traversalHistory||[]
 next.traversalHistory=start===end?history:[...history,{
  startTurnIndex:start,endTurnIndex:end,courseGate:next.courseGate,
  ...(next.protocol.opening?{opening:next.protocol.opening}:{}),
  ...(state.review?{review:structuredClone(state.review)}:{}),
  ...(next.traversal?{boundary:next.traversal}:{}),
 }]
 next.traversal={startTurnIndex:end,coachId:decision.coachId,chosenAt:decision.chosenAt,
  courseScenarioVersion:scenarioVersion}
 next.privateCoachId=decision.coachId
 next.recoveryDecision=structuredClone(decision)
 delete next.courseGate
 delete next.draftCourseReview
 delete next.protocol.opening
 delete next.protocol.courseFieldReview
 return next
}
// Recap is computed from acknowledged rows only, inside the owner-scoped
// draft. No LLM call, provider replay, new session ID or timing claim.
export function coachCourseResumeRecap(value,template){
 const state=value?.courseGate,p=value?.protocol
 if(!p||!coachCourseHandoffEligible(p.courseSessionId,state))return null
 const copy=({en:['Previously confirmed','No verified answers yet.','Next unresolved question','Continue this same coaching session?','Additional verified answers are retained.'],
 ru:['Ранее подтверждено','Проверенных ответов пока нет.','Следующий незавершённый вопрос','Продолжим эту же коучинговую сессию?','Остальные проверенные ответы сохранены.'],
 es:['Confirmado anteriormente','Todavía no hay respuestas verificadas.','Siguiente pregunta pendiente','¿Continuamos esta misma sesión?','Se conservan las demás respuestas verificadas.']})[p.locale]||['Previously confirmed','No verified answers yet.','Next unresolved question','Continue this same coaching session?','Additional verified answers are retained.']
 const rows=coachCourseProtocolRows(p.courseSessionId,p.turns,state.review,p.locale,{scenarioVersion:state.scenarioVersion||null,template})
 // Prefer the most recently acknowledged answers, including later corrections.
 const confirmed=rows.filter(r=>r.status==='confirmed'&&r.quote).sort((a,b)=>(a.revision??a.turnIndex??0)-(b.revision??b.turnIndex??0))
 const pendingId=state.prompt?.fieldId||coachProtocolGateNext(state.gate)?.fieldId
 const pending=rows.find(r=>r.id===pendingId)
 const pendingText=pending?(state.prompt?.fieldId===pending.id&&state.prompt.text?state.prompt.text:pending.question):''
 return [confirmed.length?copy[0]+': '+confirmed.slice(-4).map(r=>r.label.slice(0,65)+': '+r.quote.slice(0,95)).join('; ')+'.':copy[1],
  confirmed.length>4?copy[4]:'',pending?copy[2]+': '+pending.label.slice(0,120)+(pendingText?' — '+pendingText.slice(0,180):'')+'.':'',copy[3]].filter(Boolean).join(' ')
}
export function coachCourseGateView(value,template){
 const state=value?.courseGate
 if(!state)return null
 const prior=state.prompt?.kind==='answer'&&state.volunteered?.[state.prompt.fieldId]
 const source=prior&&value.protocol.turns[prior.sourceTurnIndex]
 const volunteeredAnswer=source?.role==='user'&&source.unanswered!==true&&source.content.includes(prior.quote)
  ?{quote:prior.quote,sourceTurnIndex:prior.sourceTurnIndex}:null
 return {prompt:state.prompt,review:state.review,paused:state.paused===true,...(volunteeredAnswer?{volunteeredAnswer}:{}),...(state.scenarioVersion?{scenarioVersion:state.scenarioVersion}:{}),...(coachCourseHandoffEligible(value.courseSessionId,state)||state.activeCoachId?{activeCoachId:state.activeCoachId||value.protocol.personaId,resumeText:coachCourseResumeRecap(value,template),crossCoach:coachCourseHandoffEligible(value.courseSessionId,state)}:{}),
  canRecall:Boolean(coachCourseGateRecallTarget(value,state.prompt?.id)),
  completed:!state.prompt&&!state.paused&&!coachProtocolGateNext(state.gate),
  acceptedCount:Object.keys(state.gate.accepted).length,total:state.gate.fields.length}
}
// Only the current server-issued question can authorize a private lookup.
export function coachCourseGateRecallTarget(value,promptId){
 const protocol=value?.protocol,state=value?.courseGate,prompt=state?.prompt,pending=state?.gate?.pending
 if(!protocol||!state||state.paused||!prompt||prompt.id!==promptId||prompt.kind!=='answer'||
    pending?.phase!=='awaiting_delivery'||pending.questionId!==prompt.questionId||pending.fieldId!==prompt.fieldId||
    state.gate.sessionId!==protocol.id||state.gate.courseSessionId!==value.courseSessionId||
    protocol.courseSessionId!==value.courseSessionId||!Array.isArray(protocol.turns)||
    prompt.turnIndex!==protocol.turns.length-1||protocol.turns[prompt.turnIndex]?.role!=='assistant'||
    protocol.turns[prompt.turnIndex].content!==prompt.text)return null
 const scenarioVersion=state.scenarioVersion||null
 if(protocol.courseScenarioVersion!=null&&protocol.courseScenarioVersion!==scenarioVersion)return null
 const contract=resolveSessionContract({entryKind:'course',courseSessionId:value.courseSessionId,
  locale:protocol.locale,scenarioVersion,dialogueRelease:protocol.dialogueRelease??null,resume:true})
 const schema=contract.kind==='course-ready'?contract.schema:null
 const field=schema?.checkpoints.find(row=>row.id===pending.fieldId)
 if(!field||state.recallSchemaVersion!==schema.version||['consent','review'].includes(field.kind)||
    Object.hasOwn(state.gate.accepted,pending.fieldId)||!Number.isFinite(Date.parse(protocol.startedAt)))return null
 if(field.requiresConsent&&state.review?.events?.findLast(e=>e.fieldId===field.requiresConsent)?.binding?.decision!=='accepted')return null
 const reviewVersion=state.review?.version||COACH_COURSE_FIELD_REVIEW_VERSION
 if(scenarioVersion!==coachReviewScenarioVersion(state.review))return null
 return {protocolId:protocol.id,courseSessionId:schema.courseSessionId,schemaVersion:schema.version,
  reviewVersion,fieldId:pending.fieldId,startedAt:protocol.startedAt}
}
const copies={
 en:{clarify:label=>'Could you clarify what you want recorded for “'+label+'”?',echo:(label,quote)=>'For “'+label+'”, I have recorded provisionally: “'+quote+'”. Is that what you want recorded?',done:'The selected checkpoints have been reviewed. You may correct an answer or finish.'},
 ru:{clarify:label=>'Что именно вы хотите зафиксировать по теме «'+label+'»?',echo:(label,quote)=>'По теме «'+label+'» я предварительно записал: «'+quote+'». Это верно?',done:'Ответы по этим пунктам проверены. Можно уточнить ответ или завершить сессию.'},
 es:{clarify:label=>'¿Qué quieres registrar exactamente sobre «'+label+'»?',echo:(label,quote)=>'Sobre «'+label+'», anoté provisionalmente: «'+quote+'». ¿Es correcto?',done:'Se han revisado estos puntos. Puedes corregir una respuesta o terminar.'}
}
// Review authority comes from the encrypted server gate and exact source
// turns, never from a client-supplied clock, field name or action label.
function courseGateFieldReviewable(value,fieldId){
 const state=value?.courseGate,field=state?.gate?.fields?.find(row=>row.id===fieldId)
 if(!field)return false
 if(field.kind==='review')return field.reviewOf?.some(id=>state.gate.accepted[id]?.status==='confirmed')===true
 const history=state.gate.history||[]
 const settled=history.findLastIndex(event=>event.type==='save_ack'&&event.fieldId===fieldId||
  event.type==='owner_batch'&&event.facts?.some(fact=>fact.fieldId===fieldId))
 const previous=state.review?.events?.findLast(event=>event.fieldId===fieldId&&['confirmed','skipped_by_client'].includes(event.status))
 const reopened=history.findLastIndex(event=>event.fieldId===fieldId&&(
  event.type==='reopen'&&event.explicitCorrection===true&&previous?.status==='confirmed'||
  event.type==='confirmation'&&!['affirm','skip'].includes(protocolAnswerClass(event.text))))
 if(reopened>settled)return true
 const prior=state.volunteered?.[fieldId],source=value.protocol?.turns?.[prior?.sourceTurnIndex]
 return Boolean(field.kind==='text'&&!field.requiresConsent&&!/(?:practice|exercise|trial|observation|review)/u.test(fieldId)&&
  source?.role==='user'&&source.unanswered!==true&&source.interim!==true&&
  typeof prior?.quote==='string'&&prior.quote.trim()&&source.content.includes(prior.quote))
}
export function coachCourseGateReviewAction(value,input){
 try{
  coachCourseGateRequest(input)
  const protocol=value?.protocol,state=value?.courseGate,prompt=state?.prompt,p=state?.gate?.pending
  if(!protocol||!state||state.paused||input.id!==protocol.id||input.revision!==value.revision||
     protocol.courseSessionId!==value.courseSessionId||state.gate.sessionId!==protocol.id||state.gate.courseSessionId!==value.courseSessionId)return false
  if(input.action==='course-gate-correct')return state.gate.accepted[input.fieldId]?.status==='confirmed'
  if(!['course-gate-answer','course-gate-batch'].includes(input.action)||!prompt||!p||prompt.id!==input.promptId||
     prompt.questionId!==p.questionId||prompt.fieldId!==p.fieldId||prompt.turnIndex!==protocol.turns.length-1||
     protocol.turns[prompt.turnIndex]?.role!=='assistant'||protocol.turns[prompt.turnIndex].content!==prompt.text)return false
  if(input.action==='course-gate-batch'){
   const source=protocol.turns[prompt.sourceTurnIndex]
   return prompt.kind==='batch'&&p.phase==='awaiting_delivery'&&prompt.sourceTurnIndex===prompt.turnIndex-1&&
    source?.role==='user'&&source.unanswered!==true&&source.interim!==true
  }
  const content=input.content,kind=protocolAnswerClass(content)
  if(coachingBrainSafety({locale:protocol.locale,message:content,turns:protocol.turns})||
     coachingBrainBoundary({locale:protocol.locale,message:content,turns:protocol.turns})?.boundary==='stop'||kind==='skip')return true
  if(prompt.kind==='confirm'){
   const sourceId=p.candidate?.sourceId
   const source=typeof sourceId==='string'&&/^t:\d+$/u.test(sourceId)?protocol.turns[Number(sourceId.slice(2))]:null
   return p.phase==='awaiting_echo'&&source?.role==='user'&&source.unanswered!==true&&source.interim!==true&&
    source.content===p.candidate.quote
  }
  if(prompt.kind!=='answer'||p.phase!=='awaiting_delivery')return false
  const field=state.gate.fields.find(row=>row.id===p.fieldId)
  return Boolean(field?.kind==='consent'&&coachMethodConsentDecision(content)||courseGateFieldReviewable(value,p.fieldId))
 }catch{return false}
}
// The storage adapter computes this on a locked row. It must persist the
// returned gate, review and transcript atomically BEFORE returning the prompt.
// The internal save receipt uses the transaction's next revision, not a caller ACK.
export function coachCourseGateTransition(value,input,serverNow,template,{reviewOnly=false}={}){
 coachCourseGateRequest(input)
 if(typeof reviewOnly!=='boolean'||reviewOnly&&!coachCourseGateReviewAction(value,input))invalid()
 const old=value?.protocol
 if(!old||old.id!==input.id||value.revision!==input.revision||
    old.courseSessionId!==value.courseSessionId||value.profileDirectorV3||old.lifeBalanceCheckin||old.meaningAxesCheckin)invalid()
 const recordedVersion=old.courseScenarioVersion??value.traversal?.courseScenarioVersion??null
 const storedGateVersion=value.courseGate?.scenarioVersion??null
 // An already-running historical gate may predate the protocol pin.
 const legacyStartVersion=input.action==='course-gate-start'&&value.traversal?.courseScenarioVersion===undefined&&!value.draftCourseReview?.events?.length
   ?clarityPlaybackRelease(value.courseSessionId,old.dialogueRelease??null)?.scenarioVersion
      ??(value.courseSessionId==='goal_result'?null:thematicScenarioVersion(value.courseSessionId))
   :null
 const scenarioVersion=recordedVersion??storedGateVersion??legacyStartVersion
 if(value.courseGate&&storedGateVersion!==scenarioVersion)invalid()
 const contract=resolveSessionContract({entryKind:'course',courseSessionId:value.courseSessionId,
   scenarioVersion,dialogueRelease:old.dialogueRelease??null,resume:true,locale:old.locale,template})
 if(contract.kind!=='course-ready'||!Array.isArray(old.turns)||!old.turns.length)invalid()
 const {schema}=contract
 const pinnedMethod=contract.dialogueRelease
   ?resolveClarityDialogueRelease(value.courseSessionId,contract.dialogueRelease)
   :clarityReleaseForScenarioVersion(value.courseSessionId,scenarioVersion)
 const clarityVersioned=Boolean(pinnedMethod)
 const reviewVersion=clarityVersioned?pinnedMethod.reviewVersion:scenarioVersion?THEMATIC_EXPANDED_REVIEW_VERSION:COACH_COURSE_FIELD_REVIEW_VERSION
 const copy=copies[old.locale];if(!copy)invalid()
 let state=value.courseGate?JSON.parse(JSON.stringify(value.courseGate)):null
 if(input.action==='course-gate-start'){
  if(state||clarityCourseDay(value.courseSessionId)&&old.courseScenarioVersion||old.courseScenarioVersion&&value.draftCourseReview?.events?.length||old.opening?.completed!==true||old.opening?.declined===true||
     !['goal','challenge','self_exploration'].includes(old.opening?.focus)||!recoverPrivateOpeningScope(old,value.traversal).matched)invalid()
  state={gate:createCoachProtocolGate({sessionId:old.id,courseSessionId:value.courseSessionId,
    fields:clarityVersioned?clarityReleaseGateFields(value.courseSessionId,pinnedMethod.id):schema.checkpoints.map(f=>({id:f.id,kind:'text'}))}),recallSchemaVersion:schema.version,prompt:null,review:scenarioVersion?{version:reviewVersion,courseSessionId:value.courseSessionId,events:[]}:null,paused:false,...(scenarioVersion?{scenarioVersion}:{})}
 }else if(!state||state.paused||state.gate.sessionId!==old.id||state.gate.courseSessionId!==value.courseSessionId)invalid()
 const handoff=coachCourseHandoffEligible(value.courseSessionId,state)
 if(input.action==='course-gate-continue'&&!handoff)invalid()
 if(handoff){
  state.activeCoachId??=value.privateCoachId||old.personaId
  state.visitId??=input.requestId
  if(!PUBLIC_COACH_PERSONA_IDS.includes(state.activeCoachId))invalid()
  if(input.action!=='course-gate-continue'&&((input.coachId!==undefined&&input.coachId!==state.activeCoachId)||(state.hasContinued&&input.coachId!==state.activeCoachId)))invalid()
 }else if(input.coachId!==undefined)invalid()
 const turns=old.turns.map(t=>({...t}))
 const apply=(type,fieldId,extra={})=>{
  const g=state.gate
  state.gate=transitionCoachProtocolGate(g,{id:'e:'+String(g.revision+1),type,fieldId,sessionId:old.id,
    courseSessionId:value.courseSessionId,coachId:state.activeCoachId||old.personaId,expectedRevision:g.revision,...extra})
 }
 const add=(role,content,mode)=>{
  const row={role,content,...(role==='assistant'?{mode:mode||'offline'}:{}),
   ...(handoff&&clarityCourseDay(value.courseSessionId)?{coachId:state.activeCoachId,visitId:state.visitId,...(role==='assistant'?{authorPersonaId:state.activeCoachId}:{})}:
     handoff&&role==='assistant'?{coachId:state.activeCoachId}:{})}
  if(!coachProtocolCanAppend(turns,[row]))invalid()
  turns.push(row);return turns.length-1
 }
 const setPrompt=(fieldId,kind,text)=>{
  const p=state.gate.pending
  const id='prompt:'+String(state.gate.revision)+':'+String(turns.length)
  const turnIndex=add('assistant',text)
  // A handoff can reissue the same checkpoint with a fresh delivery ID.
  // Older encrypted prompts stored their first delivery ID as the question ID.
  const previous=state.prompt
  const pendingQuestionId=previous?.fieldId===fieldId
   ? previous.pendingQuestionId??previous.questionId??p.questionId
   : p.questionId
  state.prompt={id,fieldId,kind,questionId:p.questionId,pendingQuestionId,text,turnIndex}
 }
 const issue=()=>{
  const target=coachProtocolGateNext(state.gate)
  if(!target){state.prompt=null;add('assistant',copy.done);return}
  if(!['issue','clarify'].includes(target.phase))invalid()
  // A confirmed old answer may be saved after the session budget ends, but
  // that acknowledgement cannot authorize the next substantive checkpoint.
  // Keep unresolved fields in the gate so time never fabricates completion.
  if(reviewOnly&&!courseGateFieldReviewable({...value,protocol:{...old,turns},courseGate:state},target.fieldId)){
   state.prompt=null;return
  }
  const row=coachCourseProtocolSchema(value.courseSessionId,old.locale,{includeLegacy:true,scenarioVersion,dialogueRelease:contract.dialogueRelease,template}).checkpoints.find(x=>x.id===target.fieldId);if(!row)invalid()
  const repair=coachProtocolPendingRepair(state.gate)
  const questionId='q:'+String(state.gate.revision+1)
  apply('issue',row.id,{questionId})
  const reviewField=state.gate.fields.find(f=>f.id===row.id)?.kind==='review'
  const text=reviewField?clarityDayOneReviewPrompt(row.id,coachCourseProtocolRows(value.courseSessionId,turns,state.review,old.locale,{scenarioVersion,dialogueRelease:contract.dialogueRelease,template}),old.locale,target.phase==='clarify',value.courseSessionId,pinnedMethod?.id,template):
   target.phase==='clarify'?checkpointClarification(row,old.locale):row.question
  if(!text)invalid()
  setPrompt(row.id,'answer',text)
  // Preserve the canonical question and its delivery/review binding while
  // stopping automatic spoken retries. The client can type or explicitly skip.
  if(repair)state.prompt.repairAction=repair.action
 }
 const review=(fieldId,status,quote='',turnIndex=null,binding=null)=>{
  const events=state.review?.events||[]
  state.review=normalizeCoachCourseFieldReview({version:reviewVersion,
    courseSessionId:value.courseSessionId,events:[...events,{fieldId,status,quote,turnIndex,revision:events.length+1,...(binding?{binding}:{})}]},value.courseSessionId,turns,template)
 }
 const accept=()=>{
  const p=state.gate.pending
  if(!p||p.phase!=='awaiting_save')invalid()
  const c=p.candidate
  if(c.status==='confirmed'){
   const index=Number(c.sourceId.slice(2))
   if(!Number.isInteger(index)||turns[index]?.role!=='user'||turns[index].content!==c.quote)invalid()
   if(c.method==='explicit_method_consent'&&scenarioVersion)review(p.fieldId,'confirmed',c.quote,index,{questionTurnIndex:index-1,decision:c.value})
   else if(c.method==='explicit_review_acceptance'&&scenarioVersion)review(p.fieldId,'confirmed',c.quote,index,{questionTurnIndex:index-1,review:'accepted'})
   else{
   const confirmationTurnIndex=Number(c.confirmationId?.slice(2))
   if(!Number.isInteger(confirmationTurnIndex)||confirmationTurnIndex!==index+2)invalid()
   review(p.fieldId,'confirmed',c.quote,index,{questionTurnIndex:index-1,confirmationTurnIndex})
   }
  }else review(p.fieldId,'skipped_by_client')
  apply('save_ack',p.fieldId,{questionId:p.questionId,receipt:c.receipt,durableRevision:value.revision+1})
  issue()
 }
 if(input.action==='course-gate-start')issue()
 else if(input.action==='course-gate-continue'){
  const recap=coachCourseResumeRecap(value,template)
  if(!recap)invalid()
  state.activeCoachId=input.coachId;state.visitId=input.requestId;state.hasContinued=true
  add('assistant',recap)
  add('user',({en:'Yes, continue this session.',ru:'Да, продолжим эту сессию.',es:'Sí, continuemos esta sesión.'})[old.locale])
  if(state.gate.pending)apply('continue_pending',state.gate.pending.fieldId,{explicitContinuation:true})
  issue()
 }else if(input.action==='course-gate-batch'){
  const prompt=state.prompt,p=state.gate.pending,source=turns[prompt?.sourceTurnIndex]
  if(!template||prompt?.kind!=='batch'||prompt.id!==input.promptId||!p||p.fieldId!==prompt.fieldId||
     p.questionId!==prompt.questionId||p.phase!=='awaiting_delivery'||prompt.turnIndex!==turns.length-1||
     prompt.sourceTurnIndex!==prompt.turnIndex-1||source?.role!=='user'||source.unanswered||source.interim)invalid()
  const facts=courseBatchFacts(template,old.locale,source.content,turns[prompt.sourceTurnIndex-1]?.content)
  if(facts.length<2||facts.some(f=>Object.hasOwn(state.gate.accepted,f.fieldId))||
     courseBatchPrompt(facts,old.locale)!==turns[prompt.turnIndex].content)invalid()
  const confirm=input.decision!=='individual'
  const decisions=input.decision==='review'?courseBatchDecisions(facts,input.choices):null
  const confirmationTurnIndex=add('user',decisions?courseBatchDecisionText(facts,decisions,old.locale):
   courseBatchCopy(old.locale)[confirm?'accept':'decline'])
  if(confirm){
   const results=facts.map(({fieldId,quote},i)=>({fieldId,quote,...(decisions?{decision:decisions[i].decision,
    ...(decisions[i].decision==='correct'?{value:decisions[i].value}:{})}:{})}))
   apply('owner_batch',p.fieldId,{questionId:p.questionId,sourceId:'t:'+prompt.sourceTurnIndex,
    confirmationId:'t:'+confirmationTurnIndex,durableRevision:value.revision+1,facts:results})
   for(const item of results){
    const skipped=item.decision==='skip'
    review(item.fieldId,skipped?'skipped_by_client':'confirmed',skipped?'':item.value??item.quote,
     skipped?null:item.decision==='correct'?confirmationTurnIndex:prompt.sourceTurnIndex,
     {method:'owner_batch',locale:old.locale,questionTurnIndex:prompt.turnIndex,confirmationTurnIndex,
      ...(decisions?{sourceTurnIndex:prompt.sourceTurnIndex,decisions}:{})})
   }
  }else{
   state.individualBatchReview=true
   state.volunteered??={}
   for(const fact of facts)state.volunteered[fact.fieldId]={quote:fact.quote,sourceTurnIndex:prompt.sourceTurnIndex}
   apply('continue_pending',p.fieldId,{explicitContinuation:true})
  }
  issue()
 }else if(input.action==='course-gate-correct'){
  if(!Object.hasOwn(state.gate.accepted,input.fieldId))invalid()
  const previous=Object.keys(state.gate.accepted)
  apply('reopen',input.fieldId,{turnId:'correction:'+String(state.gate.revision+1),explicitCorrection:true})
  // Reverse order invalidates dependent reviews before their source fields.
  for(const id of previous.reverse())if(id!==input.fieldId&&!Object.hasOwn(state.gate.accepted,id))review(id,'not_explored')
  delete state.volunteered
  review(input.fieldId,'not_explored');issue()
 }else{
  const prompt=state.prompt,p=state.gate.pending
  if(!prompt||prompt.kind==='batch'||!p||prompt.id!==input.promptId||prompt.questionId!==p.questionId||
     prompt.fieldId!==p.fieldId||turns[prompt.turnIndex]?.role!=='assistant'||
     turns[prompt.turnIndex].content!==prompt.text||prompt.turnIndex!==turns.length-1)invalid()
  const content=input.content
  const guardInput={locale:old.locale,message:content,turns}
  const safety=coachingBrainSafety(guardInput),boundary=coachingBrainBoundary(guardInput)
  const sourceTurnIndex=add('user',content)
  const turnId='t:'+String(sourceTurnIndex)
  const methodDecision=scenarioVersion&&state.gate.fields.find(f=>f.id===p.fieldId)?.kind==='consent'&&prompt.kind==='answer'?coachMethodConsentDecision(content):null
  const reviewResponse=scenarioVersion&&state.gate.fields.find(f=>f.id===p.fieldId)?.kind==='review'&&['affirm','deny','skip'].includes(protocolAnswerClass(content))
  if(safety||boundary?.boundary==='stop'||(boundary&&protocolAnswerClass(content)!=='skip'&&!methodDecision&&!reviewResponse)){
   const guard=safety||boundary
   add('assistant',[guard.reflection,guard.question].filter(Boolean).join(' '),guard.mode)
   state.prompt=null;state.paused=true
  }else{
   // A first-party form submission to the displayed, server-issued prompt
   // establishes typed delivery. Never accept a browser-provided delivery flag.
   const deliveryId='display:'+String(prompt.turnIndex)
   const facts=prompt.kind==='answer'&&!state.individualBatchReview?courseBatchFacts(template,old.locale,content,prompt.text):[]
   if(facts.length&&facts.every(f=>!Object.hasOwn(state.gate.accepted,f.fieldId)&&
      state.gate.fields.some(field=>field.id===f.fieldId&&field.kind==='text'&&!field.requiresConsent))){
    setPrompt(p.fieldId,'batch',courseBatchPrompt(facts,old.locale))
    state.prompt.sourceTurnIndex=sourceTurnIndex
    state.prompt.fields=facts
   }else{
   if(prompt.kind==='answer'){
    if(state.volunteered)delete state.volunteered[p.fieldId]
    if(!clarityCourseDay(value.courseSessionId)&&protocolAnswerClass(content)==='candidate'&&!coachProtocolEvidenceVeto(content)){
     const facts=checkpointVolunteeredAnswers(schema.checkpoints,content).filter(({fieldId,quote})=>
      fieldId!==p.fieldId&&!Object.hasOwn(state.gate.accepted,fieldId)&&
      state.gate.fields.some(field=>field.id===fieldId&&field.kind==='text'&&!field.requiresConsent)&&
      !/(?:practice|exercise|trial|observation|review)/u.test(fieldId)&&
      protocolAnswerClass(quote)==='candidate'&&!coachProtocolEvidenceVeto(quote)&&content.includes(quote))
     for(const {fieldId,quote} of facts){
      state.volunteered??={}
      state.volunteered[fieldId]={quote,sourceTurnIndex}
     }
    }
    apply('delivery',p.fieldId,{questionId:p.questionId,deliveryId,final:true})
    apply('answer',p.fieldId,{questionId:p.questionId,deliveryId,turnId,text:content,final:true,relevance:checkpointLiveAnswerMismatch(p.fieldId,content,prompt.text,template)?'mismatch':'unverified'})
   }else if(prompt.kind==='confirm'){
    apply('echo_delivery',p.fieldId,{questionId:p.questionId,deliveryId,quote:p.candidate.quote,final:true})
    apply('confirmation',p.fieldId,{questionId:p.questionId,deliveryId,turnId,text:content,final:true,relevance:checkpointLiveAnswerMismatch(p.fieldId,p.candidate.quote,turns[prompt.turnIndex-2]?.content,template)?'mismatch':'unverified'})
   }else invalid()
   const pending=state.gate.pending
   if(pending.phase==='awaiting_save')accept()
   else if(pending.phase==='awaiting_echo'){
    const row=schema.checkpoints.find(x=>x.id===pending.fieldId)
    const asked=turns[prompt.turnIndex].content
    setPrompt(row.id,'confirm',pickerConfirmation(row,asked,pending.candidate.quote,old.locale)||
     checkpointConfirmation(asked,pending.candidate.quote,old.locale))
   }else if(pending.phase==='clarify')issue()
   else invalid()
   }
  }
 }
 state.lastRequest=JSON.stringify(input)
 return {courseGate:state,protocol:{...old,turnLayout:'chronological',completedAt:serverNow,turns}}
}
export function coachCourseGateRetry(value,input){
 return Boolean(value?.courseGate&&value.revision===input.revision+1&&value.courseGate.lastRequest===JSON.stringify(input))
}
export function coachCourseGateArchiveMatches(value,protocol){
 if(!value?.courseGate)return true
 const version=value.courseGate.scenarioVersion
 if(version&&version===thematicScenarioVersion(value.courseSessionId)&&(value.courseGate.gate.sessionId!==protocol.id||value.courseGate.gate.courseSessionId!==protocol.courseSessionId||coachReviewScenarioVersion(protocol.courseFieldReview)!==version))return false
 return value.protocol.turns.length===protocol.turns.length&&
  JSON.stringify(value.courseGate.review||null)===JSON.stringify(protocol.courseFieldReview||null)
}
