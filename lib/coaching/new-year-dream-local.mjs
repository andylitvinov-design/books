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
export const dreamStopText=locale=>choose(locale,['Остановить практику','Stop practice','Detener práctica'])
export const dreamFinishText=locale=>choose(locale,['Спасибо за практику.','Thank you for the practice.','Gracias por la práctica.'])
const returnText=locale=>choose(locale,['Откройте глаза, если они закрыты. Посмотрите вокруг, почувствуйте опору под ногами. Ничего не нужно форсировать.','Open your eyes if closed. Look around and notice the support under your feet. There is no need to force anything.','Abra los ojos si están cerrados. Mire a su alrededor y note el apoyo bajo sus pies. No hace falta forzar nada.'])
export const dreamReturnText=returnText
const guidance={
 ground:['Устройтесь удобно. Почувствуйте опору стула и пола. Не меняйте дыхание специально. Если приятно, представьте спокойное место, в котором можно быть собой. Оставайтесь здесь, замечая свет, звуки или обычный предмет рядом.','Settle comfortably. Notice the chair and floor. Let breathing remain natural. If it feels pleasant, imagine a peaceful place where you can be yourself, or notice an ordinary object nearby. Stay with this support.','Póngase cómodo. Note la silla y el suelo. Deje que la respiración sea natural. Si le agrada, imagine un lugar tranquilo donde pueda ser usted mismo, o note un objeto cercano. Permanezca con ese apoyo.'],
 archetype:['Пусть нужное качество обретёт образ — человека, символа, животного или просто слова. Можно представить встречу на лесной тропе, в саду или в знакомом месте. Вы сами выбираете расстояние. Ничего не нужно видеть обязательно.','Let the quality you need take the form of a person, a symbol, an animal or a word. You might meet it on a path, in a garden or somewhere familiar. Choose the distance yourself. No image is required.','Deje que la cualidad que necesita tome la forma de una persona, un símbolo, un animal o una palabra. Puede encontrarla en un sendero, un jardín o un lugar familiar. Elija la distancia. No es necesario visualizar nada.'],
 resource:['Вспомните своё желание. Какое качество могло бы поддержать ваш следующий шаг? Представьте, что образ предлагает вам слово, жест, предмет или напоминание. Возьмите только то, что подходит. Останьтесь с этим ощущением.','Recall your wish. What quality might support your next step? Imagine that the image offers a word, gesture, object or reminder. Take only what feels right. Stay with this impression.','Recuerde su deseo. ¿Qué cualidad podría apoyar el siguiente paso? Imagine que la imagen ofrece una palabra, un gesto, un objeto o un recordatorio. Tome solo lo que le resulte adecuado. Permanezca con esa impresión.'],
 embody:['Если комфортно, почувствуйте, как выбранное качество отражается в положении тела. Можно чуть расправить плечи или просто почувствовать стопы. Дышите как обычно. Не нужно усиливать ощущение или добиваться какого-либо состояния.','If comfortable, notice how the chosen quality shows up in your posture. You might gently adjust your shoulders or simply notice your feet. Breathe normally. There is no need to intensify the feeling or reach a particular state.','Si le resulta cómodo, observe cómo la cualidad elegida se refleja en su postura. Puede ajustar suavemente los hombros o notar los pies. Respire normalmente. No necesita intensificar la sensación ni alcanzar un estado concreto.'],
 future:['Представьте один возможный день наступающего года. В нём вы делаете что-то маленькое, но важное для желания. Заметьте обстановку, свой выбор и доступную поддержку. Это возможный путь, а не предсказание. Затем постепенно вернитесь к настоящему.','Imagine one possible day in the coming year. You do something small but meaningful for your wish. Notice the setting, your choice and available support. This is a possible path, not a prediction. Gradually return to the present.','Imagine un día posible del año que viene. Realiza algo pequeño pero significativo para su deseo. Note el entorno, su elección y el apoyo disponible. Es un camino posible, no una predicción. Vuelva gradualmente al presente.']
}
export function dreamLocalSteps(locale){
 const scenario=newYearDreamScenario(locale)
 if(!scenario)return []
 const schema=newYearDreamBlueprint(locale)
 const steps=[]
 for(const stage of scenario.stages){
  if(guidance[stage.id])steps.push({id:'guide:'+stage.id,stage:stage.id,kind:'guide',text:choose(locale,guidance[stage.id]),seconds:stage.end-stage.start})
  if(stage.id==='close')steps.push({id:'return',stage:'close',kind:'return',text:returnText(locale)})
  const ordered=stage.id==='close'?['reflection','readiness_after','next_action','action_timing','practice_status'].map(id=>schema.checkpoints.find(f=>f.id===id)):schema.checkpoints.filter(f=>f.progressStage===stage.id)
  for(const field of ordered)steps.push({id:field.id,stage:stage.id,kind:'field',field})
 }
 steps.push({id:'finish',stage:'close',kind:'finish',text:dreamFinishQuestion(locale)})
 return steps
}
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
const assistant=row=>row?.role==='assistant'&&row.mode==='offline'&&row.interrupted!==true&&typeof row.content==='string'
const user=row=>row?.role==='user'&&row.interim!==true&&row.unanswered!==true&&typeof row.content==='string'
// Replay the actual local question, answer, echo and explicit review.
// Consent is a separate exact one-click question; it never needs a second yes.
export function deriveNewYearDreamReview(turns){
 if(!Array.isArray(turns)||turns.length>512)return null
 const schemas=languages.map(locale=>({locale,fields:newYearDreamBlueprint(locale).checkpoints}))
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
 return {version:DREAM_LOCAL_REVIEW_VERSION,courseSessionId:NEW_YEAR_DREAM_ID,events}
}
export function normalizeNewYearDreamReview(value,turns){
 const expected=deriveNewYearDreamReview(turns)
 // Compare values independent of client object-key ordering, but reject extra keys.
 const equal=(a,b)=>a===b||(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&equal(a[k],b[k])))
 if(!expected||!equal(value,expected))throw Error('MY_COACH_PROTOCOL_INVALID')
 return expected
}
export function newYearDreamExplicitFinish(turns,locale){
 if(!languages.includes(locale)||!Array.isArray(turns)||turns.length<3)return false
 const [q,answer,ack]=turns.slice(-3)
 return assistant(q)&&q.content===dreamFinishQuestion(locale)&&user(answer)&&answer.content===dreamYes(locale)&&assistant(ack)&&ack.content===dreamFinishText(locale)
}
export function dreamLocalProtocol({id,personaId,locale,startedAt,completedAt,durationSeconds,turns}){
 const review=deriveNewYearDreamReview(turns)
 if(!review||!newYearDreamExplicitFinish(turns,locale))throw Error('MY_COACH_PROTOCOL_INVALID')
 return {id,personaId,locale,courseSessionId:NEW_YEAR_DREAM_ID,courseScenarioVersion:NEW_YEAR_DREAM_RELEASE,turnLayout:'chronological',startedAt,completedAt,durationSeconds,turns,courseFieldReview:review}
}
