// Shared versioned schema. A question, clock or model reply never proves consent.
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME,newYearDreamScenario} from './new-year-dream-session.mjs'
const fields={
 readiness_before:['Готовность до','Readiness before','Disposición inicial','Насколько вы готовы двигаться к желанию по шкале от 0 до 10?','How ready do you feel to move toward your wish, from 0 to 10?','¿Qué tan preparado se siente para avanzar hacia su deseo, de 0 a 10?'],
 wish:['Желание','Wish','Deseo','Какое желание вы хотите взять с собой в новый год?','What wish would you like to carry into the new year?','¿Qué deseo quiere llevar al año nuevo?'],
 outcome_sign:['Признак результата','Observable outcome','Resultado observable','Как вы поймёте, что приблизились к желанию?','How will you know you have moved closer to your wish?','¿Cómo sabrá que se ha acercado a su deseo?'],
 motivation:['Личный смысл','Personal meaning','Sentido personal','Почему это желание важно именно вам?','Why does this wish matter to you?','¿Por qué es importante este deseo para usted?'],
 controllable_scope:['Зона влияния','Within my control','Ámbito de influencia','Какая часть желания зависит от ваших действий?','What part of this wish is within your control?','¿Qué parte de este deseo depende de sus acciones?'],
 needed_quality:['Нужное качество','Needed quality','Cualidad necesaria','Какое внутреннее качество поможет приблизиться к желанию?','What inner quality could help you move toward your wish?','¿Qué cualidad interior podría acercarle a su deseo?'],
 practice_consent:['Согласие на практику','Practice consent','Consentimiento','Хотите сейчас попробовать короткую архетипическую визуализацию?','Would you like to try a short archetypal visualization now?','¿Desea probar ahora una breve visualización arquetípica?'],
 archetype:['Архетип','Archetype','Arquetipo','Какой образ мог бы воплотить нужное качество?','What image might embody the quality you need?','¿Qué imagen podría representar la cualidad que necesita?'],
 resource_quality:['Ресурс','Resource','Recurso','Какое качество этот образ вам напоминает?','What quality does this image bring to mind?','¿Qué cualidad le sugiere esta imagen?'],
 resource_symbol:['Символ','Symbol','Símbolo','Какой символ или слово поможет вспомнить этот ресурс?','What symbol or word could remind you of this resource?','¿Qué símbolo o palabra le recordaría este recurso?'],
 body_observation:['Телесное ощущение','Body observation','Observación corporal','Что вы замечаете сейчас в теле или позе, если вам комфортно?','What do you notice in your body or posture now, if comfortable?','¿Qué nota ahora en su cuerpo o postura, si le resulta cómodo?'],
 future_scene:['Образ будущего','Future scene','Escena futura','Как выглядит один реалистичный момент приближения к желанию?','What does one realistic moment of moving toward your wish look like?','¿Cómo sería un momento realista en el que se acerca a su deseo?'],
 next_action:['Первый шаг','First step','Primer paso','Какой небольшой реальный шаг вы выбираете?','What small realistic step do you choose?','¿Qué pequeño paso realista elige?'],
 action_timing:['Срок','Timing','Momento','Когда вам удобно сделать этот шаг?','When would it suit you to take that step?','¿Cuándo le convendría dar ese paso?'],
 readiness_after:['Готовность после','Readiness after','Disposición final','Насколько вы готовы двигаться к желанию сейчас, по той же шкале от 0 до 10?','How ready do you feel now, on the same scale from 0 to 10?','¿Qué tan preparado se siente ahora, en la misma escala de 0 a 10?'],
 reflection:['Итог','Reflection','Reflexión','Что полезного вы берёте из этой сессии?','What useful thing are you taking from this session?','¿Qué se lleva de útil de esta sesión?'],
 practice_status:['Статус практики','Practice status','Estado de práctica','Как для вас прошла практика: выполнили, пропустили или остановили?','How did the practice go for you: completed, skipped or stopped?','¿Cómo fue la práctica: completada, omitida o interrumpida?']
}
const guided=new Set(['archetype','resource_quality','resource_symbol','body_observation','future_scene'])
export function newYearDreamBlueprint(locale='en'){
 const lang=['ru','en','es'].includes(locale)?locale:'en',i=['ru','en','es'].indexOf(lang)
 const scenario=newYearDreamScenario(lang)
 const checkpoints=scenario.fields.map(f=>({id:f.id,progressStage:f.stage,label:fields[f.id][i],question:fields[f.id][i+3],
  kind:f.type==='scale'?'rating':f.type==='consent'?'consent':'text',priority:f.required?'required':'optional',required:f.required,scenarioVersion:NEW_YEAR_DREAM_RELEASE,
  ...(guided.has(f.id)?{requiresConsent:'practice_consent'}:{}),...(f.id==='practice_consent'?{requiresSeparateReview:true}:{})}))
 return {id:NEW_YEAR_DREAM_ID,version:NEW_YEAR_DREAM_RELEASE,durationSeconds:NEW_YEAR_DREAM_TIME.target,mode:'coaching',checkpoints,additionalCheckpoints:checkpoints,
  stages:scenario.stages.map(s=>({id:s.id,label:s.title,start:s.start/60,end:s.end/60,instruction:s.prompt,fields:checkpoints.filter(f=>f.progressStage===s.id).map(f=>f.id)}))}
}
export function newYearDreamTimeGuidance(locale,seconds){
 if(!Number.isFinite(seconds)||seconds<0)return ' Active time unverified. Follow the agreed practice without assuming a minute.'
 if(seconds>=NEW_YEAR_DREAM_TIME.closureBy)return ' Prioritize safe return, reflection and explicit readiness to finish; no new visualization. Respect a request to stop immediately. Time alone never proves completion.'
 const stage=newYearDreamBlueprint(locale).stages.find(s=>seconds<s.end*60)
 return ' Advisory timing: '+(stage?.label||'integration')+'. '+(seconds>=600?'Shorten optional exploration, never rush grounding or return. ':'')+'Follow the actual client response, not the clock; never infer consent or completion.'
}
