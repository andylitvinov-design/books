// Authored protocol candidates for the new My Coach formats. Review-only.
// Never seed or admit these drafts, grant checkout, or forward private data to Free.
import {coachFormatCurriculum,coachFormatScenario,COACH_FORMAT_PROTOCOL_FIELDS} from './coach-format-curriculum.mjs'
import {brightMindModules,BRIGHT_MIND_PROFILE} from './bright-mind-coaching.mjs'
import {validateProtocolTemplate} from './protocol-template-contract.mjs'

const locales=['en','ru','es']
const L=(en,ru,es)=>({en,ru,es})
const localized=fn=>Object.fromEntries(locales.map(l=>[l,fn(l)]))
const topic={requiresConsent:'topic_consent'}
const method={requiresConsent:'method_consent'}
const F=(id,stageId,kind,label,question,extra={})=>({id,questionId:id,stageId,kind,label,question,...extra})
const T=(id,stage,label,question,extra=topic)=>F(id,stage,'text',label,question,extra)
const R=(id,stage,label,question,extra=topic)=>F(id,stage,'rating',label,question,{...extra,min:0,max:10,optional:true})
const consent=L('Would you like to explore today’s topic?','Хотите исследовать сегодняшнюю тему?','¿Quieres explorar el tema de hoy?')
const permission=L('Would you like to try the explained exercise, knowing you can adapt, skip or stop it?','Хотите попробовать объяснённое упражнение, зная, что его можно изменить, пропустить или остановить?','¿Quieres probar el ejercicio explicado, sabiendo que puedes adaptarlo, omitirlo o detenerlo?')
const state=L('How are you feeling right now, if you wish to say?','Как вы себя чувствуете сейчас, если хочется сказать?','¿Cómo te sientes ahora, si quieres contarlo?')
const review=L('Is this summary accurate, or would you like to correct or remove something?','Это резюме верно или хочется уточнить либо убрать что-то?','¿Es correcto este resumen o quieres corregir o eliminar algo?')
const before=L('If you wish, rate the agreed parameter from 0 to 10.','По желанию оцените согласованный параметр от 0 до 10.','Si quieres, valora el parámetro acordado de 0 a 10.')
const after=L('If you wish, rate the same parameter again on the same scale.','По желанию повторно оцените тот же параметр по той же шкале.','Si quieres, vuelve a valorar el mismo parámetro en la misma escala.')
const specific={
 resource_image:['integration',L("Resource image or external anchor","Ресурсный образ или внешняя опора","Imagen de recurso o apoyo externo"),L("What image or external support did you actually choose?","Какой образ или внешнюю опору вы действительно выбрали?","¿Qué imagen o apoyo externo elegiste realmente?"),true],
 resource_detail:['integration',L("Comfortable detail","Комфортная деталь","Detalle cómodo"),L("Which detail was comfortable, if any?","Какая деталь была комфортной, если такая есть?","¿Qué detalle fue cómodo, si alguno?"),true],
 resource_feeling:['integration',L("Experienced feeling or sensation","Пережитое чувство или ощущение","Emoción o sensación vivida"),L("What did you actually feel, including no change or discomfort?","Что вы действительно почувствовали, включая отсутствие изменений или дискомфорт?","¿Qué sentiste realmente, incluso ausencia de cambio o malestar?"),true],
 resource_quality:['integration',L("Personal resource quality","Личное ресурсное качество","Cualidad personal de apoyo"),L("What quality, if any, would you like to retain?","Какое качество, если оно возникло, вам хотелось бы сохранить?","¿Qué cualidad querrías conservar, si surgió?"),true],
 resource_recall_cue:['integration',L("Optional recall cue","Добровольный ключ возвращения","Señal opcional para recordar"),L("What small reminder, if any, would you choose to return to this resource?","Какое небольшое напоминание, если хочется, помогло бы вам вернуться к этому ресурсу?","¿Qué pequeño recordatorio elegirías para volver a este recurso, si deseas?"),true],
 priority:['focus',L('Priority area','Приоритетная сфера','Área prioritaria'),L('Which area of the life balance wheel is your priority?','Какая сфера колеса баланса для вас приоритетна?','¿Qué área de la rueda vital es tu prioridad?')],
 desired_change:['focus',L('Desired change','Желаемое изменение','Cambio deseado'),L('What would you like to change in that area?','Что вы хотите изменить в этой сфере?','¿Qué quieres cambiar en esa área?')],
 future_vision:['focus',L('Future vision','Образ будущего','Visión del futuro'),L('What would the desired future look like in everyday life?','Как выглядело бы желаемое будущее в повседневной жизни?','¿Cómo sería el futuro deseado en la vida cotidiana?')],
 goal:['focus',L('Goal','Цель','Meta'),L('How would you formulate your own goal?','Как вы сформулируете свою цель?','¿Cómo formularías tu propia meta?')],
 success_criterion:['focus',L('Success criterion','Критерий результата','Criterio de éxito'),L('What observable sign would show progress?','Какой наблюдаемый признак покажет продвижение?','¿Qué señal observable mostraría avance?')],
 pathways:['integration',L('Possible pathways','Возможные пути','Caminos posibles'),L('What realistic pathways toward this goal can you see?','Какие реальные пути к этой цели вы видите?','¿Qué caminos realistas hacia esta meta ves?')],
 chosen_path:['integration',L('Chosen pathway','Выбранный путь','Camino elegido'),L('Which path would you choose, if any?','Какой путь вы выбираете, если хотите?','¿Qué camino eliges, si alguno?')],
 people:['integration',L('People and support','Люди и поддержка','Personas y apoyo'),L('Who could realistically support your chosen path?','Кто действительно мог бы поддержать вас на выбранном пути?','¿Quién podría apoyar de forma realista el camino elegido?')],
 resources:['integration',L('Resources','Ресурсы','Recursos'),L('What resources are actually available?','Какие ресурсы действительно доступны?','¿Qué recursos están realmente disponibles?')],
 obstacles:['integration',L('Obstacles','Препятствия','Obstáculos'),L('What obstacle might you need to take into account?','Какое препятствие, возможно, стоит учесть?','¿Qué obstáculo quizá debas tener en cuenta?')],
 first_action:['integration',L('First action','Первое действие','Primera acción'),L('What first small step would you choose?','Какой первый небольшой шаг вы выбираете?','¿Qué primer paso pequeño eliges?')],
 situation:['focus',L('Situation','Ситуация','Situación'),L('What facts describe the situation?','Какие факты описывают ситуацию?','¿Qué hechos describen la situación?')],
 feeling:['focus',L('Feeling','Чувство','Emoción'),L('What feeling would you name?','Какое чувство вы назвали бы?','¿Qué emoción nombrarías?')],
 need:['focus',L('Need','Потребность','Necesidad'),L('What matters or is needed here?','Что здесь важно или необходимо?','¿Qué importa o hace falta aquí?')],
 options:['focus',L('Options','Варианты','Opciones'),L('What realistic options do you see?','Какие реальные варианты вы видите?','¿Qué opciones realistas ves?')],
 chosen_action:['integration',L('Chosen action','Выбранное действие','Acción elegida'),L('Which small action, if any, do you choose?','Какое небольшое действие вы выбираете, если хотите?','¿Qué pequeña acción eliges, si alguna?')],
 action_time:['integration',L('When','Время действия','Momento'),L('When or under what condition could you try it?','Когда или при каком условии можно его попробовать?','¿Cuándo o en qué condición podrías probarla?')],
 dream:['focus',L('Dream','Мечта','Sueño'),L('How would you describe your dream?','Как вы сформулируете свою мечту?','¿Cómo describirías tu sueño?')],
 future_details:['integration',L('Future details','Детали будущего','Detalles del futuro'),L('What details of the imagined future did you notice?','Какие детали воображаемого будущего вы заметили?','¿Qué detalles del futuro imaginado observaste?'),true],
 meaning:['integration',L('Meaning','Смысл','Significado'),L('What makes that dream meaningful to you?','Что придаёт этой мечте смысл для вас?','¿Qué da significado a ese sueño para ti?')],
 values:['focus',L('Values','Ценности','Valores'),L('Which values matter to you here?','Какие ценности здесь важны для вас?','¿Qué valores te importan aquí?')],
 expectations:['focus',L('Expectations','Ожидания','Expectativas'),L('Which expectations, if any, come from others?','Какие ожидания, если они есть, исходят от других?','¿Qué expectativas, si las hay, vienen de otras personas?')],
 chosen_direction:['integration',L('Chosen direction','Выбранное направление','Dirección elegida'),L('Which direction would you choose for yourself?','Какое направление вы выбираете для себя?','¿Qué dirección elegirías para ti?')],
 constraint:['focus',L('External constraint','Внешнее ограничение','Limitación externa'),L('What external constraint is present, if any?','Какое внешнее ограничение существует, если оно есть?','¿Qué limitación externa existe, si alguna?')],
 concern:['focus',L('Concern','Опасение','Preocupación'),L('What concern would you like to name?','Какое опасение вы хотите назвать?','¿Qué preocupación quieres nombrar?')],
 controllable_action:['integration',L('Controllable action','Действие в зоне контроля','Acción controlable'),L('What can you realistically influence?','На что вы реально можете повлиять?','¿En qué puedes influir de forma realista?')],
 strengths:['focus',L('Strengths','Сильные стороны','Fortalezas'),L('Which strengths could you draw on?','На какие сильные стороны вы можете опереться?','¿En qué fortalezas podrías apoyarte?')],
 support:['focus',L('Support','Поддержка','Apoyo'),L('What support is genuinely available?','Какая поддержка действительно доступна?','¿Qué apoyo está realmente disponible?')],
 available_resource:['integration',L('Available resource','Доступный ресурс','Recurso disponible'),L('Which available resource do you choose?','Какой доступный ресурс вы выбираете?','¿Qué recurso disponible eliges?')],
 milestone:['focus',L('Milestone','Ориентир','Hito'),L('What observable milestone would matter?','Какой наблюдаемый ориентир был бы важен?','¿Qué hito observable sería importante?')],
 weekly_action:['integration',L('Weekly action','Действие на неделю','Acción semanal'),L('What could you do in the coming week?','Что вы могли бы сделать в ближайшую неделю?','¿Qué podrías hacer durante la próxima semana?')],
 fallback:['integration',L('Alternative','Запасной вариант','Alternativa'),L('What alternative or rest would fit if the plan changes?','Какой запасной вариант или отдых подойдёт, если план изменится?','¿Qué alternativa o descanso serviría si cambia el plan?')],
 revised_dream:['integration',L('Revised dream','Уточнённая мечта','Sueño revisado'),L('How would you describe the dream now?','Как вы сформулируете мечту сейчас?','¿Cómo describirías el sueño ahora?')],
 review_date:['integration',L('Review date','Дата проверки','Fecha de revisión'),L('When would you like to review your progress?','Когда вы хотели бы проверить продвижение?','¿Cuándo te gustaría revisar tu avance?')],
 anchor:['integration',L('Anchor','Опора','Anclaje'),L('Which anchor felt accessible?','Какая опора была доступна?','¿Qué anclaje sentiste accesible?'),true],
 preferred_cue:['integration',L('Preferred cue','Предпочитаемый сигнал','Señal preferida'),L('Which cue would you use again?','Какой сигнал вы использовали бы снова?','¿Qué señal volverías a usar?'),true],
 comfort:['integration',L('Comfort','Комфорт','Comodidad'),L('Was the exercise comfortable, neutral or uncomfortable?','Упражнение было комфортным, нейтральным или некомфортным?','¿El ejercicio fue cómodo, neutro o incómodo?'),true],
 tension_cue:['focus',L('Tension cue','Признак напряжения','Señal de tensión'),L('Which manageable sign of tension do you notice?','Какой посильный признак напряжения вы замечаете?','¿Qué señal manejable de tensión notas?')],
 release_variant:['integration',L('Release option','Вариант расслабления','Opción de descanso'),L('Which release option did you try, if any?','Какой вариант расслабления вы попробовали, если пробовали?','¿Qué opción de descanso probaste, si alguna?'),true],
 emotion:['focus',L('Emotion','Эмоция','Emoción'),L('Which feeling would you like to acknowledge?','Какое чувство вы хотите признать?','¿Qué emoción quieres reconocer?')],
 supportive_response:['integration',L('Supportive response','Поддерживающий ответ','Respuesta de apoyo'),L('What kind response or pause would you choose?','Какой бережный ответ или паузу вы выбираете?','¿Qué respuesta amable o pausa eliges?')],
 attention_anchor:['integration',L('Attention anchor','Ориентир внимания','Anclaje de atención'),L('What point of attention did you choose?','Какой ориентир внимания вы выбрали?','¿Qué punto de atención elegiste?'),true],
 concern_category:['integration',L('Concern category','Категория заботы','Categoría de preocupación'),L('Does this belong to now, later or outside your control?','Это относится к сейчас, позже или вне вашего контроля?','¿Pertenece a ahora, después o fuera de tu control?')],
 next_action:['integration',L('Next action','Следующее действие','Próxima acción'),L('What manageable action or pause would you choose?','Какое посильное действие или паузу вы выбираете?','¿Qué acción manejable o pausa eliges?')],
 demand:['focus',L('Demand','Требование','Exigencia'),L('What everyday demand would you like to discuss?','Какое повседневное требование вы хотите обсудить?','¿Qué exigencia cotidiana quieres comentar?')],
 boundary_phrase:['integration',L('Boundary phrase','Формула границы','Frase de límite'),L('What safe wording would you choose?','Какую безопасную формулировку вы выбираете?','¿Qué formulación segura eliges?')],
 resource:['focus',L('Resource','Ресурс','Recurso'),L('What resource feels available?','Какой ресурс ощущается доступным?','¿Qué recurso sientes disponible?')],
 sensory_detail:['integration',L('Sensory detail','Сенсорная деталь','Detalle sensorial'),L('What comfortable detail did you notice, if any?','Какую комфортную деталь вы заметили, если заметили?','¿Qué detalle cómodo observaste, si alguno?'),true],
 daily_cue:['integration',L('Daily cue','Повседневный сигнал','Señal cotidiana'),L('What everyday reminder would help you?','Какое повседневное напоминание вам помогло бы?','¿Qué recordatorio cotidiano te ayudaría?')],
 early_cue:['focus',L('Early cue','Ранний сигнал','Señal temprana'),L('What early sign would you like to recognize?','Какой ранний сигнал хочется научиться замечать?','¿Qué señal temprana quieres reconocer?')],
 chosen_response:['integration',L('Chosen response','Выбранная реакция','Respuesta elegida'),L('Which safe response would you choose?','Какую безопасную реакцию вы выбираете?','¿Qué respuesta segura eliges?')],
 preferred_tools:['integration',L('Preferred tools','Предпочитаемые способы','Recursos preferidos'),L('Which previously confirmed tools would you retain?','Какие ранее подтверждённые способы вы хотите сохранить?','¿Qué recursos confirmados anteriormente quieres conservar?')],
 avoid_tools:['integration',L('Tools to avoid','Неподходящие способы','Recursos a evitar'),L('Which tools would you avoid or adapt?','Какие способы вы исключили бы или изменили?','¿Qué recursos evitarías o adaptarías?')],
 daily_plan:['integration',L('Daily plan','Ежедневный план','Plan diario'),L('What realistic daily routine would you choose?','Какой реалистичный ежедневный режим вы выбираете?','¿Qué rutina diaria realista eliges?')],
 support_plan:['integration',L('Support plan','План поддержки','Plan de apoyo'),L('What support could you ask for if needed?','О какой поддержке вы могли бы попросить при необходимости?','¿Qué apoyo podrías pedir si lo necesitas?')]
}
function ordinaryFields(sc,session,variant){
 const at=l=>coachFormatScenario(sc.programId,session,l,variant)
 const common=[
 F('topic_consent','intro','consent',L('Topic permission','Согласие на тему','Permiso para el tema'),consent),
 T('perspective_response','perspective',L('Response to perspective','Отклик на взгляд','Respuesta a la perspectiva'),L('How does this perspective resonate with you?','Как вам откликается этот взгляд?','¿Cómo te resuena esta perspectiva?')),
 T('current_state','state',L('Current state','Текущее состояние','Estado actual'),state),
 T('client_focus','focus',L('Client focus','Запрос клиента','Enfoque del cliente'),localized(l=>at(l).focusQuestion)),
 T('rating_target','baseline',L('Agreed rating target','Согласованный параметр оценки','Parámetro acordado'),L('What one parameter, if any, would you like to rate?','Какой один параметр вы хотите оценить, если хотите?','¿Qué parámetro quieres valorar, si alguno?')),
 R('before_rating','baseline',L('Rating before','Оценка до','Valoración inicial'),before,{...topic,ratingTarget:'rating_target'}),
 F('method_consent','consent','consent',L('Exercise permission','Согласие на упражнение','Permiso para el ejercicio'),permission,topic),
 T('practice_feedback','integration',L('Exercise feedback','Отклик на упражнение','Respuesta al ejercicio'),L('What changed, stayed the same or felt uncomfortable?','Что изменилось, осталось прежним или было некомфортно?','¿Qué cambió, siguió igual o resultó incómodo?'),method),
 R('after_rating','integration',L('Rating after','Оценка после','Valoración final'),after,{...method,ratingTarget:'rating_target',pairedWith:'before_rating'}),
 T('next_step','integration',L('Next step','Следующий шаг','Próximo paso'),L('What small voluntary action or rest would you choose?','Какое небольшое добровольное действие или отдых вы выбираете?','¿Qué pequeña acción voluntaria o descanso eliges?')),
 F('client_review','integration','review',L('Review your words','Проверка ваших слов','Revisión de tus palabras'),review,topic)]
 const commonIds=new Set(COACH_FORMAT_PROTOCOL_FIELDS)
 const extras=sc.fields.filter(id=>!commonIds.has(id)).map(id=>{
  const def=specific[id];if(!def)throw Error('COACH_FORMAT_DRAFT_FIELD_MISSING '+id)
  const [stage,label,question,practiceOnly]=def
  return T(id,stage,label,question,practiceOnly?method:topic)
 })
 return [...common.slice(0,-1),...extras,common.at(-1)]
}
const dimensions={
 clarity:L('clarity','ясность','claridad'),energy:L('energy','энергия','energía'),attention:L('attention','внимание','atención'),creativity:L('creativity','творческий настрой','creatividad'),depth:L('depth','глубина','profundidad'),presence:L('presence','присутствие','presencia')
}
function brightFields(sc){
 const gate={requiresConsent:'practice_consent'}
 const ratings=(phase)=>BRIGHT_MIND_PROFILE.map(id=>{
  const d=dimensions[id],isBefore=phase==='before'
  const label=localized(l=>({en:isBefore?'Before: ':'After: ',ru:isBefore?'До: ':'После: ',es:isBefore?'Antes: ':'Después: '})[l]+d[l])
  const q=localized(l=>({en:'If you wish, rate '+d.en+' from 0 to 10'+(isBefore?'.':' on the same scale again.'),ru:'По желанию оцените параметр «'+d.ru+'» от 0 до 10'+(isBefore?'.':' по той же шкале.'),es:'Si quieres, valora '+d.es+' de 0 a 10'+(isBefore?'.':' otra vez en la misma escala.')})[l])
  return R('profile_'+phase+'_'+id,isBefore?'baseline':'integration',label,q,{...(isBefore?topic:gate),sourceField:'profile_'+phase,dimension:id,...(isBefore?{}:{pairedWith:'profile_before_'+id})})
 })
 return [
 F('topic_consent','contact','consent',L('Topic permission','Согласие на тему','Permiso para el tema'),consent),
 T('current_state','baseline',L('Starting state','Исходное состояние','Estado inicial'),state),...ratings('before'),
 F('practice_consent','prepare','consent',L('Immersion permission','Согласие на погружение','Permiso para la inmersión'),permission,topic),
 T('experience','immersion',L('Personal observation','Личное наблюдение','Observación personal'),L('What did you notice in the optional image or external anchor?','Что вы заметили в необязательном образе или внешнем ориентире?','¿Qué observaste en la imagen opcional o el anclaje externo?'),gate),
 T('active_task','active_practice',L('Active practice result','Результат активной практики','Resultado de práctica activa'),L('What did you actually discover or produce in this task?','Что вы действительно обнаружили или создали в этом задании?','¿Qué descubriste o produjiste realmente en la tarea?'),gate),
 ...ratings('after'),
 T('personal_anchor','integration',L('Personal anchor','Личный ключ','Anclaje personal'),L('Which ordinary cue would you choose to remember this state?','Какой обычный сигнал вы выбираете, чтобы вспомнить это состояние?','¿Qué señal cotidiana eliges para recordar este estado?'),gate),
 F('client_review','integration','review',L('Review your words','Проверка ваших слов','Revisión de tus palabras'),review,topic)]
}
export function coachFormatDraftTemplates(){
 const scopes=[['basic-coaching','standard'],['dreams-coaching','standard'],['advanced-anti-stress','standard'],['advanced-anti-stress','relaxed-style'],...brightMindModules('en').filter(m=>m.status==='authored').map(m=>['bright-mind-coaching',m.id])]
 return scopes.flatMap(([programId,variant])=>{
  const c=coachFormatCurriculum(programId,'en',variant)
  return c.lessons.map(lesson=>{
   const sc=coachFormatScenario(programId,lesson.id,'en',variant)
   const bright=programId==='bright-mind-coaching'
   const version=sc.version+'-protocol-draft-'+(programId==='basic-coaching'?'v2':'v1')+'-'+variant
   const phases=c.phases
   const stages=phases.map(p=>({id:p.id,from:p.from,to:p.to,label:localized(l=>coachFormatCurriculum(programId,l,variant).phases.find(x=>x.id===p.id).title)}))
   const unsorted=bright?brightFields(sc):ordinaryFields(sc,lesson.id,variant)
   const fields=stages.flatMap(p=>unsorted.filter(f=>f.stageId===p.id))
   if(fields.length!==unsorted.length||new Set(fields.map(f=>f.id)).size!==fields.length)throw Error('COACH_FORMAT_DRAFT_STAGE')
   const sourceFields=new Set(fields.map(f=>f.sourceField||f.id))
   if(sc.fields.some(id=>!sourceFields.has(id)))throw Error('COACH_FORMAT_DRAFT_COVERAGE')
   return validateProtocolTemplate({programId,variant,sessionId:lesson.id,releaseId:variant,templateVersion:version,schemaVersion:version,sourceScenarioVersion:sc.version,programType:programId==='advanced-anti-stress'?'therapy':'coaching',durationSeconds:sc.durationSeconds,minuteDots:sc.durationSeconds/60,title:localized(l=>coachFormatCurriculum(programId,l,variant).lessons.find(x=>x.id===lesson.id).title),...(bright?{guide:sc.guide,profileDimensions:[...BRIGHT_MIND_PROFILE]}:{}),coachContinuity:'fixed-within-run',resumePolicy:'verified-phase-only',requiresSeparateConsent:true,stages,fields})
  })
 })
}
