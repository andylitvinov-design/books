// Editorial candidates only. Never seed, admit, grant voice/checkout or persist client data here.
import {coachFormatCurriculum,coachFormatScenario,COACH_FORMAT_PROTOCOL_FIELDS} from './coach-format-curriculum.mjs'
import {brightMindModules,brightMindScenario,BRIGHT_MIND_PROFILE} from './bright-mind-coaching.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'
const L=(en,ru,es)=>({en,ru,es})
const localized=fn=>Object.fromEntries(['en','ru','es'].map(lang=>[lang,fn(lang)]))
const F=(id,stageId,kind,label,question,extra={})=>({id,questionId:id,stageId,kind,label,question,...extra})
const topic={requiresConsent:'topic_consent'}
const method={requiresConsent:'method_consent'}
const brightPractice={requiresConsent:'practice_consent'}
const optionalRating={min:0,max:10,optional:true}
const consentQuestion=L('Would you like to explore this topic?','Хотите исследовать эту тему?','¿Quieres explorar este tema?')
const stateQuestion=L('How are you feeling right now?','Как вы себя чувствуете сейчас?','¿Cómo te sientes ahora?')
const reviewQuestion=L('Is this summary accurate, or would you like to correct or remove something?','Верно ли это резюме или вы хотите что-то исправить или удалить?','¿Es correcto este resumen o quieres corregir o eliminar algo?')
const feedbackQuestion=L('What, if anything, did you notice during the exercise?','Что, если что-то, вы заметили во время упражнения?','¿Qué notaste durante el ejercicio, si algo?')
const methodQuestion=L('Would you like to try the proposed exercise, knowing that you can adapt, skip or stop it?','Хотите попробовать предложенное упражнение, зная, что его можно изменить, пропустить или остановить?','¿Quieres probar el ejercicio propuesto, sabiendo que puedes adaptarlo, omitirlo o detenerlo?')
const fieldPrompts={
 situation:L('What is one observable fact about this situation?','Какой один наблюдаемый факт относится к ситуации?','¿Cuál es un hecho observable de esta situación?'),
 feeling:L('What feeling, if any, do you notice?','Какое чувство, если оно есть, вы замечаете?','¿Qué emoción notas, si alguna?'),
 need:L('What need matters to you here?','Какая потребность для вас здесь важна?','¿Qué necesidad te importa aquí?'),
 options:L('What realistic options do you see?','Какие реальные варианты вы видите?','¿Qué opciones realistas ves?'),
 chosen_action:L('Which small action, if any, do you choose?','Какое небольшое действие, если хочется, вы выбираете?','¿Qué pequeña acción eliges, si alguna?'),
 action_time:L('When might you try that action?','Когда вы могли бы попробовать это действие?','¿Cuándo podrías probar esa acción?'),
 dream:L('How would you describe your dream in your own words?','Как вы описали бы мечту своими словами?','¿Cómo describirías tu sueño con tus propias palabras?'),
 future_details:L('What details did you notice in the possible future?','Какие детали возможного будущего вы заметили?','¿Qué detalles notaste en el futuro posible?'),
 meaning:L('What meaning does this dream have for you?','Какой смысл имеет для вас эта мечта?','¿Qué significado tiene este sueño para ti?'),
 values:L('What personal values matter in this direction?','Какие личные ценности важны в этом направлении?','¿Qué valores personales importan en esta dirección?'),
 expectations:L('Which expectations, if any, come from outside?','Какие ожидания, если есть, приходят извне?','¿Qué expectativas vienen de fuera, si alguna?'),
 chosen_direction:L('Which direction feels like your own choice?','Какое направление ощущается вашим собственным выбором?','¿Qué dirección sientes como tu propia elección?'),
 constraint:L('What external constraint do you recognize?','Какое внешнее ограничение вы замечаете?','¿Qué limitación externa reconoces?'),
 concern:L('What concern, if any, would you name?','Какое опасение, если есть, вы назвали бы?','¿Qué preocupación nombrarías, si alguna?'),
 controllable_action:L('What action is within your control?','Какое действие находится в вашей зоне контроля?','¿Qué acción está bajo tu control?'),
 strengths:L('What strengths or skills are available to you?','Какие сильные стороны или навыки вам доступны?','¿Qué fortalezas o habilidades tienes disponibles?'),
 support:L('What support could you realistically seek?','За какой реальной поддержкой вы могли бы обратиться?','¿Qué apoyo podrías buscar de forma realista?'),
 available_resource:L('Which resource can you actually access?','Какой ресурс вам действительно доступен?','¿A qué recurso puedes acceder realmente?'),
 milestone:L('What observable milestone would be realistic?','Какой наблюдаемый ориентир был бы реалистичным?','¿Qué hito observable sería realista?'),
 weekly_action:L('What action would you choose for the coming week?','Какое действие вы выбираете на ближайшую неделю?','¿Qué acción elegirías para la próxima semana?'),
 fallback:L('What alternative would you choose if circumstances change?','Какую альтернативу вы выберете, если обстоятельства изменятся?','¿Qué alternativa elegirías si cambian las circunstancias?'),
 revised_dream:L('How would you describe your dream now?','Как бы вы теперь описали свою мечту?','¿Cómo describirías ahora tu sueño?'),
 review_date:L('When would you like to review your progress?','Когда вам хотелось бы оценить продвижение?','¿Cuándo te gustaría revisar tu progreso?'),
 anchor:L('Which point of support feels accessible?','Какая точка опоры ощущается доступной?','¿Qué punto de apoyo sientes accesible?'),
 preferred_cue:L('What cue would you prefer to remember?','Какой ориентир вам хотелось бы запомнить?','¿Qué señal preferirías recordar?'),
 comfort:L('What felt comfortable, neutral or uncomfortable?','Что ощущалось комфортно, нейтрально или некомфортно?','¿Qué fue cómodo, neutro o incómodo?'),
 tension_cue:L('What sign of tension, if any, did you notice?','Какой признак напряжения, если есть, вы заметили?','¿Qué señal de tensión notaste, si alguna?'),
 release_variant:L('Which gentle variation, if any, suited you?','Какой мягкий вариант, если есть, вам подошёл?','¿Qué variante suave te resultó adecuada, si alguna?'),
 emotion:L('What emotion, if any, was present?','Какая эмоция, если она была, присутствовала?','¿Qué emoción estuvo presente, si alguna?'),
 supportive_response:L('What kind response would feel supportive?','Какой доброжелательный ответ ощущался бы поддерживающим?','¿Qué respuesta amable sentirías como apoyo?'),
 attention_anchor:L('Which focus of attention worked for you?','Какая опора внимания вам подошла?','¿Qué foco de atención te funcionó?'),
 concern_category:L('How would you describe the kind of concern?','Как бы вы описали характер беспокойства?','¿Cómo describirías el tipo de preocupación?'),
 next_action:L('What feasible next action do you choose?','Какое посильное следующее действие вы выбираете?','¿Qué siguiente acción viable eliges?'),
 demand:L('What demand would you like to respond to?','На какое требование вы хотели бы ответить?','¿A qué demanda te gustaría responder?'),
 boundary_phrase:L('What boundary phrase feels respectful and realistic?','Какая фраза о границе кажется уважительной и реалистичной?','¿Qué frase de límite te parece respetuosa y realista?'),
 resource:L('What resource did you choose?','Какой ресурс вы выбрали?','¿Qué recurso elegiste?'),
 sensory_detail:L('Which sensory detail, if any, felt helpful?','Какая сенсорная деталь, если есть, была полезна?','¿Qué detalle sensorial te resultó útil, si alguno?'),
 daily_cue:L('What everyday cue could remind you of this?','Какой повседневный ориентир мог бы вам об этом напомнить?','¿Qué señal cotidiana podría recordártelo?'),
 early_cue:L('What early signal would you recognize?','Какой ранний сигнал вы могли бы распознать?','¿Qué señal temprana podrías reconocer?'),
 chosen_response:L('How would you choose to respond?','Как вы предпочли бы отреагировать?','¿Cómo elegirías responder?'),
 preferred_tools:L('Which tools would you choose to keep?','Какие инструменты вы хотели бы сохранить?','¿Qué herramientas elegirías conservar?'),
 avoid_tools:L('Which tools would you prefer to avoid?','Какие инструменты вы предпочли бы не использовать?','¿Qué herramientas preferirías evitar?'),
 daily_plan:L('What manageable daily plan would you choose?','Какой посильный повседневный план вы выбираете?','¿Qué plan diario viable elegirías?'),
 support_plan:L('What support could you seek if needed?','За какой поддержкой вы могли бы обратиться при необходимости?','¿Qué apoyo podrías buscar si lo necesitas?')
}
function timedTemplate(id,variant,lessonId){
 const scenario=lang=>coachFormatScenario(id,lessonId,lang,variant)
 const en=scenario('en')
 const lesson=lang=>coachFormatCurriculum(id,lang,variant).lessons.find(s=>s.id===lessonId)
 const stages=en.phases.map(p=>({id:p.id,from:p.from,to:p.to,label:localized(lang=>scenario(lang).phases.find(s=>s.id===p.id).title)}))
 const fields=[
 F('topic_consent','intro','consent',L('Topic consent','Согласие на тему','Consentimiento del tema'),consentQuestion),
 F('perspective_response','perspective','text',L('Response to perspective','Ответ на авторский взгляд','Respuesta a la perspectiva'),L('How does this perspective resonate with you?','Насколько вам откликается этот взгляд?','¿Qué te parece esta perspectiva?'),topic),
 F('current_state','state','text',L('Current state','Текущее состояние','Estado actual'),stateQuestion,topic),
 F('client_focus','focus','text',L('Chosen focus','Выбранная тема','Enfoque elegido'),localized(lang=>lesson(lang).question),topic),
 F('rating_target','baseline','text',L('Rating target','Параметр оценки','Objetivo de valoración'),L('If you want to rate something, what exactly would you rate?','Если хотите дать оценку, какой именно параметр вы выберете?','Si quieres valorar algo, ¿qué parámetro exacto elegirías?'),topic),
 F('before_rating','baseline','rating',L('Before','До','Antes'),L('If you wish, rate that same chosen parameter from 0 (none) to 10 (maximum for you).','По желанию оцените этот выбранный параметр от 0 (нет) до 10 (максимум для вас).','Si quieres, valora ese mismo parámetro de 0 (nada) a 10 (máximo para ti).'),{...topic,...optionalRating}),
 F('method_consent','consent','consent',L('Practice consent','Согласие на практику','Consentimiento de la práctica'),methodQuestion,topic),
 F('practice_feedback','integration','text',L('Practice feedback','Отклик на практику','Respuesta a la práctica'),feedbackQuestion,method),
 ...en.fields.filter(k=>!COACH_FORMAT_PROTOCOL_FIELDS.includes(k)).map(k=>{
  const question=fieldPrompts[k]
  if(!question)throw Error('NEW_COACH_FIELD_MISSING:'+k)
  return F(k,'integration','text',question,question,method)
 }),
 F('after_rating','integration','rating',L('After','После','Después'),L('If you wish, rate the exact original parameter again on the same scale.','По желанию снова оцените точно тот же исходный параметр по той же шкале.','Si quieres, vuelve a valorar exactamente el parámetro original en la misma escala.'),{...method,...optionalRating}),
 F('next_step','integration','text',L('Next step','Следующий шаг','Siguiente paso'),L('What small next step or rest, if any, would you choose?','Какой небольшой следующий шаг или отдых вы выбираете, если хочется?','¿Qué pequeño paso o descanso elegirías, si alguno?'),topic),
 F('client_review','integration','review',L('Client review','Проверка клиентом','Revisión del cliente'),reviewQuestion,topic)]
 return validateProtocolTemplate({sessionId:lessonId,releaseId:en.version+'-'+variant,templateVersion:en.version+'-draft-1',schemaVersion:en.version+'-'+variant+'-draft-1',programType:'coaching',durationSeconds:en.durationSeconds,stages,fields})
}
const dimensionNames={
 clarity:L('clarity','ясность','claridad'),energy:L('energy','энергия','energía'),attention:L('attention','внимание','atención'),creativity:L('creativity','творческая активность','creatividad'),depth:L('depth','глубина','profundidad'),presence:L('presence','присутствие','presencia')
}
function profileFields(when){
 return BRIGHT_MIND_PROFILE.map(d=>{
  const label=localized(lang=>dimensionNames[d][lang])
  return F('profile_'+when+'_'+d,when==='before'?'baseline':'integration','rating',label,
   L('If you wish, rate your current '+label.en+' from 0 to 10.','По желанию оцените параметр «'+label.ru+'» сейчас от 0 до 10.','Si quieres, valora tu '+label.es+' actual de 0 a 10.'),
   {...(when==='before'?topic:brightPractice),...optionalRating})
 })
}
function brightTemplate(moduleId,lessonId){
 const scenario=lang=>brightMindScenario(moduleId,lessonId,lang), en=scenario('en')
 const stages=en.script.map(p=>({id:p.id,from:p.from,to:p.to,label:localized(lang=>scenario(lang).script.find(s=>s.id===p.id).title)}))
 const fields=[
 F('topic_consent','contact','consent',L('Topic consent','Согласие на тему','Consentimiento del tema'),consentQuestion),
 F('current_state','baseline','text',L('Current state','Текущее состояние','Estado actual'),stateQuestion,topic),
 ...profileFields('before'),
 F('practice_consent','prepare','consent',L('Practice consent','Согласие на практику','Consentimiento de la práctica'),methodQuestion,topic),
 F('experience','immersion','text',L('Experience','Переживание','Experiencia'),feedbackQuestion,brightPractice),
 F('active_task','active_practice','text',L('Active task','Активное упражнение','Tarea activa'),localized(lang=>brightMindModules(lang).find(m=>m.id===moduleId).lessons.find(s=>s.id===lessonId).task),brightPractice),
 ...profileFields('after'),
 F('personal_anchor','integration','text',L('Personal cue','Личный ключ','Señal personal'),L('What personal cue, if any, would you choose to remember?','Какой личный ключ, если хочется, вы выбираете запомнить?','¿Qué señal personal elegirías recordar, si alguna?'),brightPractice),
 F('client_review','integration','review',L('Client review','Проверка клиентом','Revisión del cliente'),reviewQuestion,topic)]
 return validateProtocolTemplate({sessionId:lessonId,releaseId:en.version+'-'+moduleId,templateVersion:en.version+'-draft-1',schemaVersion:en.version+'-'+moduleId+'-draft-1',programType:'coaching',durationSeconds:en.durationSeconds,stages,fields})
}
// 23 timed coaching scopes plus 12 authored Bright Mind scopes. Planned traditions and
// self-paced Personality Assessment (independent V8 passport flow) are deliberately excluded.
export function newCoachProtocolDraftTemplates(){
 const configs=[['basic-coaching','standard'],['dreams-coaching','standard'],['advanced-anti-stress','standard'],['advanced-anti-stress','relaxed-style']]
 return [...configs.flatMap(([id,variant])=>coachFormatCurriculum(id,'en',variant).lessons.map(s=>timedTemplate(id,variant,s.id))),
 ...brightMindModules('en').filter(m=>m.status==='authored').flatMap(m=>m.lessons.map(s=>brightTemplate(m.id,s.id)))]
}
