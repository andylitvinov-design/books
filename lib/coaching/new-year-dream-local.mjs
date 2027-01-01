import {dreamGuideText} from './new-year-dream-guidance.mjs'
// First-party self-guided practice, not a voice provider or a verified clinical result.
// Reuse the existing transcript review version, canonical schema and archive.
// Every saved value must be bound to an actual displayed question and a client selection.
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,newYearDreamScenario} from './new-year-dream-session.mjs'
import {newYearDreamBlueprint} from './new-year-dream-protocol.mjs'
import {checkpointConfirmation,checkpointAnswerMismatch} from './coach-course-question-binding.mjs'
import {coachMethodConsentDecision,protocolAnswerClass} from './coach-protocol-validation-gate.mjs'
import {parseProtocolRating} from './protocol-rating.mjs'

export const DREAM_LOCAL_REVIEW_VERSION='hh-coach-thematic-transcript-review-v2'
const languages=['ru','en','es']
const choose=(locale,row)=>row[Math.max(0,languages.indexOf(locale))]
export const dreamYes=locale=>choose(locale,['Да','Yes','Sí'])
export const dreamNo=locale=>choose(locale,['Нет','No','No'])
export const dreamSkip=locale=>choose(locale,['Пропустить вопрос','Skip this question','Omitir la pregunta'])
export const dreamSkipAck=locale=>choose(locale,['Вопрос пропущен.','Question skipped.','Pregunta omitida.'])
export const dreamFinishQuestion=locale=>choose(locale,['Готовы завершить практику сейчас?','Are you ready to finish the practice now?','¿Está listo para terminar la práctica ahora?'])
export const dreamStatusChoices=locale=>choose(locale,[['Выполнил(а)','Адаптировал(а)','Пропустил(а)','Остановил(а)'],['Completed','Adapted','Skipped','Stopped'],['Completada','Adaptada','Omitida','Interrumpida']])
export function dreamOutcomeChoices(locale,{stopped=false,consent=false,review=[]}={}){
 const choices=dreamStatusChoices(locale)
 if(stopped)return choices.slice(3)
 // Historical participation is distinct from fresh runtime permission after
 // a reload. Offer outcomes for client review, never infer completion.
 const participated=consent||review.some(event=>event.fieldId==='practice_consent'&&event.status==='confirmed'&&event.quote===dreamYes(locale))
 return participated?choices:choices.slice(2,3)
}
export const dreamStopText=locale=>choose(locale,['Остановить практику','Stop practice','Detener práctica'])
export const dreamFinishText=locale=>choose(locale,['Спасибо за практику.','Thank you for the practice.','Gracias por la práctica.'])
const returnText=locale=>choose(locale,['Откройте глаза, если они закрыты. Посмотрите вокруг, почувствуйте опору под ногами. Ничего не нужно форсировать.','Open your eyes if closed. Look around and notice the support under your feet. There is no need to force anything.','Abra los ojos si están cerrados. Mire a su alrededor y note el apoyo bajo sus pies. No hace falta forzar nada.'])
export const dreamReturnText=returnText

export function createInteractiveGuidedFlow({id,release,scenario:readScenario,blueprint,guideText,closeOrder=null}){
 function stepsFor(locale){
 const scenario=readScenario(locale)
 if(!scenario)return []
 const schema=blueprint(locale)
 const steps=[]
 for(const stage of scenario.stages){
  const text=guideText(locale,stage.id)
  if(text)steps.push({id:'guide:'+stage.id,stage:stage.id,kind:'guide',text,seconds:stage.end-stage.start})
  if(stage.id==='close')steps.push({id:'return',stage:'close',kind:'return',text:returnText(locale)})
  const ordered=stage.id==='close'&&closeOrder?closeOrder.map(id=>schema.checkpoints.find(f=>f.id===id)):schema.checkpoints.filter(f=>f.progressStage===stage.id)
  for(const field of ordered)steps.push({id:field.id,stage:stage.id,kind:'field',field})
 }
 steps.push({id:'finish',stage:'close',kind:'finish',text:dreamFinishQuestion(locale)})
 return steps
}
const assistant=row=>row?.role==='assistant'&&row.mode==='offline'&&row.interrupted!==true&&typeof row.content==='string'
const user=row=>row?.role==='user'&&row.interim!==true&&row.unanswered!==true&&typeof row.content==='string'
// Replay the actual local question, answer, echo and explicit review.
// Consent is a separate exact one-click question; it never needs a second yes.
function derive(turns,locale){
 if(!Array.isArray(turns)||turns.length>512||locale!==undefined&&!languages.includes(locale))return null
 const schemas=(locale===undefined?languages:[locale]).map(locale=>({locale,fields:blueprint(locale).checkpoints}))
 const events=[];let consent=false;let q=0
 while(q<turns.length&&events.length<64){
  const question=turns[q],answer=turns[q+1]
  if(assistant(question)&&languages.some(locale=>question.content===dreamReturnText(locale)))consent=false
  if(user(question)&&languages.some(locale=>question.content===dreamStopText(locale)))consent=false
  if(!assistant(question)||!user(answer)){q++;continue}
  const found=schemas.flatMap(({locale,fields})=>fields.filter(f=>f.question===question.content).map(field=>({locale,field})))
  if(found.length!==1){q++;continue}
  const {locale,field}=found[0],quote=answer.content
  if(field.requiresConsent&&!consent){q++;continue}
  let event=null
  if(quote===dreamSkip(locale)&&assistant(turns[q+2])&&turns[q+2].content===dreamSkipAck(locale)){
   if(field.kind==='consent')consent=false
   event={status:'skipped_by_client',quote:'',turnIndex:null,binding:{questionTurnIndex:q,skipTurnIndex:q+1}}
  }else if(dreamLocalAnswerValid(field,quote,locale)){
   if(field.kind==='consent'){
    consent=coachMethodConsentDecision(quote)==='accepted'
    event={status:'confirmed',quote,turnIndex:q+1,binding:{questionTurnIndex:q,confirmationTurnIndex:q+1}}
   }else if(assistant(turns[q+2])&&turns[q+2].content===checkpointConfirmation(question.content,quote,locale)&&user(turns[q+3])&&turns[q+3].content===dreamYes(locale)){
    event={status:'confirmed',quote,turnIndex:q+1,binding:{questionTurnIndex:q,confirmationTurnIndex:q+3}}
   }
  }
  if(event)events.push({fieldId:field.id,...event,revision:events.length+1})
  q++
 }
 return {version:DREAM_LOCAL_REVIEW_VERSION,courseSessionId:id,events}
}
function normalize(value,turns,locale){
 const expected=derive(turns,locale)
 // Compare values independent of client object-key ordering, but reject extra keys.
 const equal=(a,b)=>a===b||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&equal(a[k],b[k])))
 if(!expected||!equal(value,expected))throw Error('MY_COACH_PROTOCOL_INVALID')
 return expected
}
function finished(turns,locale){
 if(!languages.includes(locale)||!Array.isArray(turns)||turns.length<3)return false
 const [q,answer,ack]=turns.slice(-3)
 return assistant(q)&&q.content===dreamFinishQuestion(locale)&&user(answer)&&answer.content===dreamYes(locale)&&assistant(ack)&&ack.content===dreamFinishText(locale)
}
function protocol({id:attemptId,personaId,locale,startedAt,completedAt,durationSeconds,turns}){
 const review=derive(turns,locale)
 if(!review||!finished(turns,locale))throw Error('MY_COACH_PROTOCOL_INVALID')
 return {id:attemptId,personaId,locale,courseSessionId:id,courseScenarioVersion:release,turnLayout:'chronological',startedAt,completedAt,durationSeconds,turns,courseFieldReview:review}
}
 return Object.freeze({steps:stepsFor,derive,normalize,finished,protocol})
}

export const newYearDreamFlow=createInteractiveGuidedFlow({id:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE,scenario:newYearDreamScenario,blueprint:newYearDreamBlueprint,guideText:dreamGuideText,closeOrder:['reflection','readiness_after','next_action','action_timing','practice_status']})
export const dreamLocalSteps=newYearDreamFlow.steps
export const deriveNewYearDreamReview=newYearDreamFlow.derive
export const normalizeNewYearDreamReview=newYearDreamFlow.normalize
export const newYearDreamExplicitFinish=newYearDreamFlow.finished
export const dreamLocalProtocol=newYearDreamFlow.protocol

export function dreamLocalAnswerValid(field,answer,locale){
 if(typeof answer!=='string'||!answer.trim()||answer.length>1200||answer!==answer.trim())return false
 if(field.kind==='consent')return answer===dreamYes(locale)||answer===dreamNo(locale)
 if(field.kind==='rating')return parseProtocolRating(answer)!==null
 if(field.id==='practice_status')return dreamStatusChoices(locale).includes(answer)
 return protocolAnswerClass(answer)==='candidate'&&!checkpointAnswerMismatch(field.id,answer)
}
export function dreamLocalNextIndex(steps,index,consent,stopped=false){
 for(let i=index+1;i<steps.length;i++){
  const step=steps[i]
  if((!consent||stopped)&&(step.kind==='guide'||step.field?.requiresConsent))continue
  if(stopped&&step.kind==='field'&&step.field.id!=='practice_status')continue
  return i
 }
 return steps.length
}

// Repeated Stop remains at orientation; it cannot skip the client's explicit
// stopped-status checkpoint or label a stopped practice as completed.
export function dreamLocalStopIndex(steps,index){
 const returned=steps.findIndex(step=>step.kind==='return')
 const status=steps.findIndex(step=>step.field?.id==='practice_status')
 if(index<=returned)return returned
 if(index<=status)return status
 return steps.findIndex(step=>step.kind==='finish')
}
