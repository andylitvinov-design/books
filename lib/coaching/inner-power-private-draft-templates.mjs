// Private AI-session authoring candidate: no registry seed, token, provider, or entitlement.
// Resource-oriented self-reflection only; never forward private images or notes to a free model.
import {INNER_POWER_SESSIONS,INNER_POWER_PHASES,INNER_POWER_SAFETY} from './inner-power.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
import {innerPowerSessionScenario,INNER_POWER_DIALOGUE_RULES,INNER_POWER_COACH_MODE,innerPowerBoundSession} from './inner-power-session-scenarios.mjs'
import {innerPowerMotifFields,innerPowerDetailedDialogue} from './inner-power-dialogue-v3.mjs'
import {innerPowerAdaptiveDialogue,innerPowerAdaptiveFields} from './inner-power-adaptive-v4.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'
const L=(en,ru,es)=>({en,ru,es})
const labels={
 contact:L('Contact','Контакт','Contacto'),continuity:L('Continuity','Преемственность','Continuidad'),consent:L('Preparation and consent','Подготовка и согласие','Preparación y consentimiento'),motif:L('Offer the motif','Предложение мотива','Propuesta de motivo'),dialogue:L('Explore your image','Исследование образа','Explorar la imagen'),resource:L('Discover support','Обретение ресурса','Descubrir apoyo'),integration:L('Integrate in daily life','Перенос в жизнь','Integración en la vida'),return:L('Return and review','Возвращение и проверка','Regreso y revisión')
}
const stages=()=>{let from=0;return INNER_POWER_PHASES.map(([id,min])=>{const stage={id,from,to:from+min*60,label:labels[id]};from=stage.to;return stage})}
const F=(id,stageId,kind,label,question,extra={})=>({id,questionId:id,stageId,kind,label,question,...extra})
const session={requiresConsent:'session_consent'},practice={requiresConsent:'practice_consent'}
const P=(id,stage,label,q,gate=session)=>F(id,stage,'text',label,q,gate)
const R=(id,stage,label,q,gate=session)=>F(id,stage,'rating',label,q,{...gate,min:0,max:10})
const fieldLabels={
 image:L('Image or nonvisual observation','Образ или невизуальное наблюдение','Imagen u observación no visual'),
 emotion:L('Emotional response','Эмоциональный отклик','Respuesta emocional'),
 body:L('Body observation','Телесное ощущение','Observación corporal'),
 support:L('Personal support','Личный ресурс','Apoyo personal'),
 next:L('Optional next step','Необязательный шаг','Próximo paso opcional')
}
export const INNER_POWER_PERSONA_STYLE=Object.freeze({
 mira:L('Warm, unhurried, validates the client’s words; asks permission and offers comfort without promising improvement.','Тёплая, неспешная; отражает слова клиента, спрашивает разрешение, предлагает комфорт без обещаний результата.','Cálida y pausada; refleja lo dicho, pide permiso y ofrece comodidad sin prometer mejoría.'),
 max:L('Practical and encouraging; offers one small reversible action, never pressure, performance targets or forced positivity.','Практичный, поддерживающий; предлагает один обратимый шаг без давления, требований результата или навязанного оптимизма.','Práctico y alentador; propone un paso reversible, sin presión ni positividad forzada.'),
 sofia:L('Empathic; notices personal needs, relational support and boundaries; never suggests confrontation or dependence.','Эмпатичная; замечает потребности, поддержку в отношениях и границы; не навязывает конфронтацию или зависимость.','Empática; atiende necesidades, apoyo relacional y límites; nunca propone confrontación ni dependencia.'),
 alex:L('Structured and grounded; links a client-chosen quality to an attainable everyday choice, without turning the exercise into a productivity task.','Структурный и конкретный; связывает выбранный ресурс с посильным решением, не превращая упражнение в задачу продуктивности.','Estructurado y concreto; vincula una cualidad elegida a una decisión alcanzable, sin exigir productividad.'),
 merlin:L('Reflective and thoughtful; invites the client’s own symbolic associations; never interprets an image or invents a quotation.','Созерцательный и вдумчивый; приглашает к собственным ассоциациям клиента, не интерпретирует символы и не выдумывает цитаты.','Reflexivo; invita a asociaciones propias, sin interpretar símbolos ni inventar citas.'),
 harry:L('Friendly and courageous; recognizes small acts of courage, optional social support and permission to pause; no heroic challenge.','Дружелюбный и смелый; отмечает небольшие проявления смелости, поддержку и право на паузу; без героических испытаний.','Amistoso; reconoce pequeños actos de valentía, apoyo y permiso para pausar, sin retos heroicos.'),
 genie:L('Curious and imaginative; opens possibilities with permission; never adds invented details to the client’s imagery or promises magic.','Любознательный и образный; открывает возможности с разрешения, не добавляет выдуманных деталей в образ клиента и не обещает чудес.','Curioso e imaginativo; abre posibilidades con permiso, sin inventar detalles de la imagen ni prometer magia.'),
 caesar:L('Dignified and decisive; frames personal power as choice, self-respect and restraint, never dominance over others or coercion.','Достойный и решительный; понимает силу как выбор, самоуважение и сдержанность, а не власть над другими или принуждение.','Digno y decidido; entiende la fuerza como elección, respeto propio y moderación, nunca dominio ni coerción.')
})
const scenarioText=(s,key)=>Object.fromEntries(['en','ru','es'].map(l=>[l,innerPowerSessionScenario(s.id,l)[key]]))
const practiceInstructions=s=>Object.fromEntries(['en','ru','es'].map(l=>[l,[
 ({en:'Ask permission. Let the client choose eyes open or a nonvisual anchor. One neutral question at a time. Allow silence.',ru:'Спроси разрешение. Можно оставить глаза открытыми или выбрать невизуальную опору. Один нейтральный вопрос за раз. Допускай паузы.',es:'Pide permiso. Puede mantener los ojos abiertos o elegir un apoyo no visual. Una pregunta neutral a la vez. Permite silencios.'})[l],
 innerPowerSessionScenario(s.id,l).continuity,INNER_POWER_DIALOGUE_RULES[l],s.prompt[l],innerPowerSessionScenario(s.id,l).offer,...innerPowerSessionScenario(s.id,l).dialogue,innerPowerSessionScenario(s.id,l).fallback,innerPowerSessionScenario(s.id,l).resource,innerPowerSessionScenario(s.id,l).transfer,s.action[l],
 ({en:'Return attention to the room. Stop on request, distress or disorientation. Never interpret symbols or evoke trauma.',ru:'Верни внимание к комнате. При просьбе, дистрессе или дезориентации останови образ. Не интерпретируй символы и не вызывай травматические воспоминания.',es:'Devuelve la atención a la habitación. Para si lo pide, hay malestar o desorientación. No interpretes símbolos ni evoques trauma.'})[l]
 ].join(' ')]))
function fields(s){
 return [
 F('session_consent','contact','consent',L('Ready to start','Готовность начать','Disposición para empezar'),L('Would you like to begin this resource-oriented reflection?','Хочешь начать эту ресурсную встречу?','¿Quieres iniciar esta reflexión sobre recursos?')),
 P('initial_state','contact',L('Current state','Текущее состояние','Estado actual'),L('How are you right now, if you wish to say?','Как ты сейчас, если хочется рассказать?','¿Cómo estás ahora, si quieres decirlo?')),
 P('target_label','contact',L('Agreed focus','Согласованная тема','Enfoque acordado'),L('What would you like to receive from today’s session?','Что хотелось бы получить от сегодняшней встречи?','¿Qué te gustaría recibir de esta sesión?')),
 P('continuity_note','continuity',L('Previous resource','Ресурс предыдущего занятия','Recurso anterior'),scenarioText(s,'continuity')),
 R('resource_before','consent',s.resource,L('If you wish, how available does this resource feel right now from 0 to 10?','Если хочется, насколько доступен этот ресурс сейчас от 0 до 10?','Si quieres, ¿cuán disponible sientes este recurso ahora de 0 a 10?')),
 F('practice_variant','consent','choice',L('Preferred option','Предпочтительный вариант','Opción preferida'),L('Would you prefer imagery, an external anchor, or no exercise?','Предпочитаешь образ, внешний ориентир или без упражнения?','¿Prefieres una imagen, un apoyo externo o ningún ejercicio?'),{...session,choices:['imagery','external_anchor','declined']}),
 F('practice_consent','consent','consent',L('Permission to practise','Согласие на упражнение','Permiso para practicar'),L('Would you like to try the option you chose?','Хочешь попробовать выбранный вариант?','¿Quieres probar la opción elegida?'),session),
 {...P('image_observation','motif',fieldLabels.image,s.prompt,practice),imageryOnly:true},
 {...P('external_anchor_observation','motif',L('Chosen external anchor','Выбранная внешняя опора','Apoyo externo elegido'),L('What neutral detail or real support would you choose to notice?','Какую нейтральную деталь или реальную опору ты выбираешь замечать?','¿Qué detalle neutro o apoyo real eliges notar?'),practice),externalOnly:true},
 ...innerPowerMotifFields(s.id).filter(f=>f.stageId==='dialogue').map(f=>({...f,imageryOnly:true})),
 P('emotion','dialogue',fieldLabels.emotion,L('What feelings, if any, are you noticing?','Какие чувства, если есть, ты замечаешь?','¿Qué sentimientos, si alguno, notas?'),practice),
 P('body_observation','dialogue',fieldLabels.body,L('What do you notice in your body, if comfortable?','Что замечаешь в теле, если комфортно?','¿Qué notas en tu cuerpo, si te resulta cómodo?'),practice),
 ...innerPowerMotifFields(s.id).filter(f=>f.stageId==='resource'),
 ...innerPowerAdaptiveFields(s.id).filter(f=>f.stageId==='resource'),
 P('resource_quality','resource',fieldLabels.support,scenarioText(s,'resource'),practice),
 ...innerPowerMotifFields(s.id).filter(f=>f.stageId==='integration'),
 ...innerPowerAdaptiveFields(s.id).filter(f=>f.stageId==='integration'),
 P('personal_link','integration',L('Link to daily life','Связь с повседневностью','Vínculo con la vida diaria'),scenarioText(s,'transfer'),practice),
 P('home_practice','integration',fieldLabels.next,L('What small optional action or rest would you choose?','Какое небольшое необязательное действие или отдых ты выбираешь?','¿Qué pequeña acción opcional o descanso eliges?')),
 F('practice_status','return','choice',L('Practice status','Статус упражнения','Estado del ejercicio'),L('Did you try, adapt, stop, decline or not attempt the exercise?','Ты попробовал, адаптировал, остановил, отказался или не начал упражнение?','¿Probaste, adaptaste, detuviste, rechazaste o no empezaste el ejercicio?'),{...session,choices:['attempted','adapted','stopped','declined','not_attempted']}),
 R('resource_after','return',s.resource,L('If you wish, how available does the same resource feel now on the same scale?','Если хочется, насколько доступен тот же ресурс теперь по той же шкале?','Si quieres, ¿cuán disponible sientes el mismo recurso ahora en la misma escala?'),practice),
 F('return_readiness','return','consent',L('Ready to finish in the present','Готовность завершить в настоящем','Disposición a terminar en el presente'),L('Are you comfortable enough in the present to end, or would you prefer support?','Тебе достаточно комфортно в настоящем, чтобы завершить, или нужна поддержка?','¿Te resulta suficientemente cómodo el presente para terminar o prefieres apoyo?'),session),
 F('summary_review','return','review',L('Review your words','Проверка твоих слов','Revisar tus palabras'),L('Is this summary accurate, or would you like to correct or remove something?','Это резюме верно или хочется уточнить либо убрать что-то?','¿Es correcto este resumen o quieres corregir o eliminar algo?'),session)
 ]
}
export function innerPowerPrivateDraftTemplates(coachId='mira'){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(coachId)||!Object.hasOwn(INNER_POWER_PERSONA_STYLE,coachId))throw Error('INNER_POWER_COACH_INVALID')
 return INNER_POWER_SESSIONS.map(s=>{
  const version='hh-inner-power-private-v4-'+s.id+'-'+coachId
  return validateProtocolTemplate(structuredClone({
   sessionId:'inner_power_'+s.id,templateVersion:version,schemaVersion:version,releaseId:'',programType:'therapy',durationSeconds:1200,minuteDots:20,coachId,title:s.title,skill:s.resource,practice:practiceInstructions(s),adaptiveDialoguePlan:Object.fromEntries(['en','ru','es'].map(l=>[l,innerPowerAdaptiveDialogue(s.id,l)])),dialoguePlan:Object.fromEntries(['en','ru','es'].map(l=>[l,innerPowerDetailedDialogue(s.id,l)])),coachMode:INNER_POWER_COACH_MODE,personaStyle:INNER_POWER_PERSONA_STYLE[coachId],continuity:scenarioText(s,'continuity'),objective:scenarioText(s,'objective'),result:scenarioText(s,'result'),safety:INNER_POWER_SAFETY,stages:stages(),fields:fields(s)
  }))
 })
}

// Only a matching fixed-coach binding can project a bound draft session.
export function innerPowerBoundDraftTemplate(binding,sessionId,requestedCoach,requestedLocale){
 const scoped=innerPowerBoundSession(binding,sessionId,requestedCoach,requestedLocale)
 if(!scoped)return null
 return innerPowerPrivateDraftTemplates(scoped.coachId).find(s=>s.sessionId===scoped.sessionId)||null
}
