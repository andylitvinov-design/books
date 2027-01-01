import {getScenarioModule} from './scenario-module-catalog.mjs'
import {standardScenarioTopic} from './standard-scenario-public.mjs'
import {standardScenarioBlueprint} from './standard-scenario-runtime.mjs'
import {SAFE_PLACE_ID,SAFE_PLACE_RELEASE} from './dreams-safe-place.mjs'
import {safePlaceBlueprint} from './dreams-safe-place-review.mjs'
import {goalV2TopicById,goalV2Blueprint} from './my-goal-v2.mjs'
// Shared authored stage layout for registered thematic sessions. No clock or review authority.
import {GOAL_FIRST_VERSION,goalFirstStages} from './goal-first-session.mjs'
import {goalSessionScenario} from './goal-session-scenarios.mjs'
import {businessDaybookCoachBlueprint,businessDaybookCoachSession} from './business-daybook-coach-scenarios.mjs'
import {clarityPlaybackRelease} from './clarity-dialogue-scope.mjs'
import {clarityReleaseScenario} from './clarity-scenario-releases-content.mjs'
export const SESSION_BLUEPRINT_VERSION='hh-session-blueprint-v1-20261128'
export const THEMATIC_EXPANDED_VERSION='hh-coach-thematic-v2-20261128'
export const THEMATIC_EXPANDED_REVIEW_VERSION='hh-coach-thematic-review-v2'
// Transcript review is distinct from a server-issued gate receipt.
export const THEMATIC_TRANSCRIPT_REVIEW_VERSION='hh-coach-thematic-transcript-review-v2'
export function normalizeThematicConversationVersion(id,version){
 if(version===undefined||version===null)return null
 if(thematicScenarioVersion(id)!==version)throw Error('THEMATIC_CONVERSATION_VERSION_INVALID')
 return version
}
const expandedFields={
"business_strategy":[["insight","strategy_tradeoffs",["Strategic trade-offs","Стратегические компромиссы","Compromisos estratégicos"],["What trade-off or risk matters most when choosing this growth option?","Какой компромисс или риск наиболее важен при выборе этого варианта роста?","¿Qué compromiso o riesgo importa más al elegir esta opción de crecimiento?"]],["support","strategy_resources",["Growth resources","Ресурсы роста","Recursos para crecer"],["What people, time or resources are realistically available to test this direction?","Какие люди, время или ресурсы реально доступны для проверки этого направления?","¿Qué personas, tiempo o recursos están realmente disponibles para probar esta dirección?"]]],
"business_design":[["insight","design_responsibilities",["Responsibility boundaries","Границы ответственности","Límites de responsabilidad"],["Which responsibilities need clearer boundaries between the key roles?","Между какими ключевыми ролями нужно яснее определить ответственность?","¿Entre qué funciones clave deben aclararse los límites de responsabilidad?"]],["support","design_implementation",["Implementation support","Поддержка внедрения","Apoyo a la implementación"],["What support or preparation would make the proposed structure workable?","Какая поддержка или подготовка сделает предлагаемую структуру жизнеспособной?","¿Qué apoyo o preparación haría viable la estructura propuesta?"]]],
"business_transformation":[["insight","transformation_risk",["Change risk","Риск изменений","Riesgo del cambio"],["What is the most important risk or concern to check before the change?","Какой главный риск или опасение нужно проверить до изменения?","¿Qué riesgo o preocupación principal conviene comprobar antes del cambio?"]],["support","transformation_support",["Transition support","Поддержка перехода","Apoyo a la transición"],["What support would help the people affected by this transition?","Какая поддержка поможет людям, которых затрагивает этот переход?","¿Qué apoyo ayudaría a las personas afectadas por esta transición?"]]],
"business_execution":[["insight","execution_barrier",["Execution barrier","Барьер реализации","Barrera de ejecución"],["What concrete obstacle could prevent the next execution milestone?","Какое конкретное препятствие может помешать ближайшему этапу реализации?","¿Qué obstáculo concreto podría impedir el próximo hito de ejecución?"]],["support","execution_support",["Execution support","Опора реализации","Apoyo a la ejecución"],["What practical support or adjustment would make that milestone realistic?","Какая практическая поддержка или корректировка сделает этот этап реалистичным?","¿Qué apoyo práctico o ajuste haría realista ese hito?"]]],
"clarity_discover":[["support","discover_support",["Personal support","Личная опора","Apoyo personal"],["What could support you as you explore what you need?","Что может поддержать вас, пока вы исследуете свои потребности?","¿Qué podría apoyarte mientras exploras tus necesidades?"]],["integration","discover_reflection",["Personal insight","Личное осознание","Comprensión personal"],["What have you understood about yourself that you want to remember?","Что вы поняли о себе и хотели бы запомнить?","¿Qué has comprendido sobre ti que quieras recordar?"]]],
"clarity_understand":[["integration","understand_reflection",["New understanding","Новое понимание","Nueva comprensión"],["What is clearer now about the situation and what you need?","Что теперь стало яснее в вашей ситуации и потребностях?","¿Qué está más claro ahora sobre tu situación y tus necesidades?"]]],
"clarity_support":[["support","support_application",["Application of support","Применение опоры","Aplicación del apoyo"],["In what everyday situation would you choose to use this support?","В какой повседневной ситуации вы хотели бы использовать эту опору?","¿En qué situación cotidiana elegirías utilizar este apoyo?"]],["integration","support_reflection",["Reflection on support","Осознание опоры","Reflexión sobre el apoyo"],["What do you want to remember about the support available to you?","Что вы хотели бы запомнить о доступной вам опоре?","¿Qué quieres recordar sobre el apoyo que tienes disponible?"]]],
"clarity_direction":[["insight","direction_options",["Realistic options","Реалистичные варианты","Opciones realistas"],["What realistic options do you see for the direction you have chosen?","Какие реалистичные варианты вы видите для выбранного направления?","¿Qué opciones realistas ves para la dirección que has elegido?"]],["support","direction_support",["Support for next step","Опора следующего шага","Apoyo para el siguiente paso"],["What would help you take the next step at your own pace?","Что поможет вам сделать следующий шаг в своём темпе?","¿Qué te ayudaría a dar el siguiente paso a tu propio ritmo?"]]],
"life_direction":[["support","life_direction_support",["Available support","Доступная опора","Apoyo disponible"],["What support or resource would help you move in this direction?","Какая поддержка или ресурс помогут двигаться в этом направлении?","¿Qué apoyo o recurso te ayudaría a avanzar en esta dirección?"]]],
"inner_compass":[["support","compass_support",["Living your values","Опора ценностей","Apoyo para tus valores"],["What would help you act in accordance with these values?","Что поможет вам действовать в соответствии с этими ценностями?","¿Qué te ayudaría a actuar de acuerdo con estos valores?"]],["integration","compass_reflection",["Personal compass insight","Осознание внутреннего компаса","Comprensión de tu brújula"],["What have you learned about the values or needs that guide you?","Что вы поняли о ценностях или потребностях, которые вас направляют?","¿Qué has aprendido sobre los valores o necesidades que te orientan?"]]],
"main_vector":[["support","vector_support",["Support for direction","Опора направления","Apoyo para la dirección"],["What existing resource can support this development direction?","Какой существующий ресурс может поддержать это направление развития?","¿Qué recurso existente puede apoyar esta dirección de desarrollo?"]],["integration","vector_reflection",["Chosen focus","Выбранный фокус","Enfoque elegido"],["What focus from this conversation do you want to carry forward?","Какой фокус этого разговора вы хотите сохранить дальше?","¿Qué enfoque de esta conversación quieres llevar contigo?"]]],
"strengths_resources":[["support","strengths_application",["Applying strengths","Применение сильных сторон","Aplicar fortalezas"],["In what specific situation would you like to use one of these strengths?","В какой конкретной ситуации вы хотели бы применить одну из этих сильных сторон?","¿En qué situación concreta te gustaría aplicar una de estas fortalezas?"]],["integration","strengths_reflection",["Resource insight","Осознание ресурса","Comprensión de recursos"],["What have you discovered about the resources you can rely on?","Что вы обнаружили о ресурсах, на которые можете опираться?","¿Qué has descubierto sobre los recursos con los que puedes contar?"]]],
"obstacles_patterns":[["insight","pattern_understanding",["Pattern insight","Осознание паттерна","Comprensión del patrón"],["What do you notice about how this pattern develops in the situation you described?","Что вы замечаете в том, как развивается этот паттерн в описанной ситуации?","¿Qué notas sobre cómo surge ese patrón en la situación que describiste?"]],["integration","pattern_reflection",["Personal takeaway","Личный итог","Conclusión personal"],["What understanding or voluntary next step feels useful to take from this session?","Какое понимание или добровольный следующий шаг вам полезно взять из этой сессии?","¿Qué comprensión o siguiente paso voluntario te resulta útil llevarte de esta sesión?"]]],
"new_possibilities":[["insight","possibility_decision",["Choice criteria","Критерии выбора","Criterios de elección"],["What would help you choose between these possibilities?","Что поможет вам выбрать между этими возможностями?","¿Qué te ayudaría a elegir entre estas posibilidades?"]],["integration","possibility_reflection",["New perspective","Новая перспектива","Nueva perspectiva"],["What new perspective would you like to remember after exploring these options?","Какую новую перспективу вы хотели бы запомнить после исследования этих вариантов?","¿Qué nueva perspectiva te gustaría recordar después de explorar estas opciones?"]]],
"actions_steps":[["support","actions_support",["Action support","Опора действия","Apoyo para actuar"],["What person, resource or condition would support your chosen action?","Какой человек, ресурс или условие поддержат выбранное действие?","¿Qué persona, recurso o condición apoyaría la acción que elegiste?"]]],
"integration":[["support","integration_support",["Continuing support","Опора продолжения","Apoyo para continuar"],["What support do you want to keep using as you continue?","Какой опорой вы хотите продолжать пользоваться?","¿Qué apoyo quieres seguir utilizando al continuar?"]]]
}
export function thematicScenarioVersion(id){
 if(standardScenarioTopic(id))return THEMATIC_EXPANDED_VERSION
 if(id===SAFE_PLACE_ID)return SAFE_PLACE_RELEASE
 const guided=getScenarioModule(id)
 if(guided)return guided.release
 if(id==='goal_result')return GOAL_FIRST_VERSION
 return Object.hasOwn(expandedFields,id)||businessDaybookCoachSession(id)||goalV2TopicById(id)?THEMATIC_EXPANDED_VERSION:null
}
// These review formats identify a fixed schema together with their course ID.
// Keep this mapping stable when introducing a future scenario revision.
export function thematicReviewScenarioVersion(id,reviewVersion){
 if(id===SAFE_PLACE_ID)return reviewVersion===THEMATIC_TRANSCRIPT_REVIEW_VERSION?SAFE_PLACE_RELEASE:null
 const guided=getScenarioModule(id)
 if(guided)return reviewVersion===guided.reviewVersion?guided.release:null
 if(![THEMATIC_EXPANDED_REVIEW_VERSION,THEMATIC_TRANSCRIPT_REVIEW_VERSION].includes(reviewVersion))return null
 if(standardScenarioTopic(id))return THEMATIC_EXPANDED_VERSION
 if(id==='goal_result')return GOAL_FIRST_VERSION
 return Object.hasOwn(expandedFields,id)||businessDaybookCoachSession(id)||goalV2TopicById(id)?THEMATIC_EXPANDED_VERSION:null
}
const ids=['contact','situation','method','insight','support','integration']
const contact=['Contact','Контакт','Contacto']
const L=(en,ru,es)=>[en,ru,es]
const goalLabels={
 goal_result:[L('Starting point','Точка старта','Punto de partida'),L('My goal','Моя цель','Mi meta'),L('Success criteria','Критерии успеха','Criterios de éxito'),L('First action','Первое действие','Primera acción'),L('Action timing','Условия и время действия','Tiempo y condiciones de acción')],
 goal_motivation:[L('Future vision','Образ будущего','Visión de futuro'),L('Personal meaning','Личный смысл','Sentido personal'),L('Values and boundaries','Ценности и границы','Valores y límites'),L('Motivated action','Действие с мотивацией','Acción motivada'),L('Action timing','Условия и время действия','Tiempo y condiciones de acción')],
 goal_plan:[L('Action sequence','Последовательность действий','Secuencia de acciones'),L('Timing','Сроки','Calendario'),L('Realistic criteria','Реалистичные критерии','Criterios realistas'),L('Alternatives and step','Альтернативы и шаг','Alternativas y paso'),L('Plan review','Сверка плана','Revisión del plan')],
 goal_resources:[L('Strengths','Сильные стороны','Fortalezas'),L('Available resources','Доступные ресурсы','Recursos disponibles'),L('Limits','Ограничения','Límites'),L('Resource practice','Практика ресурса','Práctica de recursos'),L('Trial observation','Наблюдение после пробы','Observación de la prueba')],
 goal_obstacles:[L('Obstacle','Препятствие','Obstáculo'),L('Trigger','Триггер','Desencadenante'),L('Facts and limits','Факты и ограничения','Hechos y límites'),L('Safer alternatives','Бережные альтернативы','Alternativas seguras'),L('Experiment','Эксперимент','Experimento')],
 goal_possibilities:[L('Options','Варианты','Opciones'),L('Trade-offs','Плюсы и минусы','Ventajas y costes'),L('Experiment','Эксперимент','Experimento'),L('Review and stop rule','Сверка и условие остановки','Revisión y regla de parada'),L('Decision criteria','Критерии решения','Criterios de decisión')],
 goal_acceleration:[L('Progress evidence','Факты прогресса','Evidencia del progreso'),L('Adjustment and learning','Коррекция и выводы','Ajuste y aprendizaje'),L('Next action','Следующий шаг','Próximo paso'),L('Sustainable pace','Устойчивый темп','Ritmo sostenible'),L('Next review','Следующая сверка','Próxima revisión')],
 goal_integration:[L('Actual outcomes','Фактические результаты','Resultados reales'),L('Learning and resources','Выводы и ресурсы','Aprendizaje y recursos'),L('New direction','Новое направление','Nueva dirección'),L('Next action','Следующий шаг','Próximo paso'),L('Next review','Следующая сверка','Próxima revisión')]
}
// Keep the historical field IDs and ordered rubric. Empty editorial stages
// stay unverified until an authored, versioned evidence field is introduced.
const thematic={
 business_strategy:[[L('Business reality','Реальность бизнеса','Realidad empresarial'),['business_reality']],[L('Growth options','Варианты роста','Opciones de crecimiento'),['strategic_options']],[L('Trade-offs','Компромиссы','Compromisos'),[]],[L('Resources','Ресурсы','Recursos'),[]],[L('Success target','Целевой результат','Meta de éxito'),['goal_success']]],
 business_design:[[L('Function map','Карта функций','Mapa de funciones'),['function_map']],[L('Target structure','Целевая структура','Estructura objetivo'),['target_structure']],[L('Responsibilities','Ответственность','Responsabilidades'),[]],[L('Implementation support','Опора внедрения','Apoyo a la implementación'),[]],[L('Leadership validation','Сверка с руководством','Validación directiva'),['leadership_validation']]],
 business_transformation:[[L('Feedback evidence','Факты обратной связи','Evidencia de comentarios'),['feedback_evidence']],[L('Change priorities','Приоритеты изменений','Prioridades de cambio'),['change_portfolio']],[L('Risks','Риски','Riesgos'),[]],[L('Transition support','Опора перехода','Apoyo a la transición'),[]],[L('Transition milestone','Этап перехода','Hito de transición'),['transition_plan']]],
 business_execution:[[L('Accountability','Ответственность','Responsabilidad'),['accountability_people']],[L('Metrics','Показатели','Indicadores'),['controls_metrics']],[L('Barriers','Барьеры','Barreras'),[]],[L('Execution support','Опора реализации','Apoyo a la ejecución'),[]],[L('Launch review','Сверка запуска','Revisión del lanzamiento'),['launch_review']]],
 clarity_discover:[[L('Current situation','Текущая ситуация','Situación actual'),['situation']],[L('Wishes','Желания','Deseos'),['wishes']],[L('Needs','Потребности','Necesidades'),['needs']],[L('Support','Опора','Apoyo'),[]],[L('Reflection','Итоги','Reflexión'),[]]],
 clarity_understand:[[L('Facts','Факты','Hechos'),['facts']],[L('Feelings','Чувства','Emociones'),['feelings']],[L('Needs','Потребности','Necesidades'),['needs']],[L('Support','Поддержка','Apoyo'),['support']],[L('Reflection','Итоги','Reflexión'),[]]],
 clarity_support:[[L('Wellbeing','Самочувствие','Bienestar'),['wellbeing']],[L('Practice','Практика','Práctica'),['practices']],[L('Resources','Ресурсы','Recursos'),['resources']],[L('Application','Применение','Aplicación'),[]],[L('Reflection','Итоги','Reflexión'),[]]],
 clarity_direction:[[L('Changes','Изменения','Cambios'),['changes']],[L('Direction','Направление','Dirección'),['direction']],[L('Options','Варианты','Opciones'),[]],[L('Support','Опора','Apoyo'),[]],[L('Next step','Следующий шаг','Próximo paso'),['next']]],
 life_direction:[[L('Situation','Ситуация','Situación'),['situation']],[L('Wishes','Желания','Deseos'),['wishes']],[L('Direction','Направление','Dirección'),['direction']],[L('Support','Опора','Apoyo'),[]],[L('Goal','Цель','Meta'),['goal']]],
 inner_compass:[[L('Personal meaning','Личный смысл','Sentido personal'),['why']],[L('Boundaries','Границы','Límites'),['boundaries']],[L('Needs','Потребности','Necesidades'),['needs']],[L('Support','Опора','Apoyo'),[]],[L('Reflection','Итоги','Reflexión'),[]]],
 main_vector:[[L('Direction','Направление','Dirección'),['direction']],[L('Goal','Цель','Meta'),['goal']],[L('Success criteria','Критерии успеха','Criterios de éxito'),['success']],[L('Support','Опора','Apoyo'),[]],[L('Reflection','Итоги','Reflexión'),[]]],
 strengths_resources:[[L('Strengths','Сильные стороны','Fortalezas'),['strengths']],[L('Resources','Ресурсы','Recursos'),['resources']],[L('Limits','Ограничения','Límites'),['limits']],[L('Application','Применение','Aplicación'),[]],[L('Reflection','Итоги','Reflexión'),[]]],
 obstacles_patterns:[[L('Obstacle','Препятствие','Obstáculo'),['obstacle']],[L('Trigger','Триггер','Desencadenante'),['trigger']],[L('Understanding','Понимание','Comprensión'),[]],[L('Alternative','Альтернатива','Alternativa'),['contingency']],[L('Reflection','Итоги','Reflexión'),[]]],
 new_possibilities:[[L('Options','Варианты','Opciones'),['options']],[L('Trade-offs','Плюсы и минусы','Ventajas y costes'),['tradeoffs']],[L('Decision','Решение','Decisión'),[]],[L('Experiment','Эксперимент','Experimento'),['experiment']],[L('Reflection','Итоги','Reflexión'),[]]],
 actions_steps:[[L('Action plan','План действий','Plan de acción'),['plan']],[L('Timing','Сроки','Calendario'),['timing']],[L('Minimum action','Минимальное действие','Acción mínima'),['levels']],[L('Support','Опора','Apoyo'),[]],[L('Next step','Следующий шаг','Próximo paso'),['next']]],
 integration:[[L('Progress','Прогресс','Progreso'),['progress']],[L('Learning','Выводы','Aprendizaje'),['learning']],[L('Direction','Направление','Dirección'),['direction']],[L('Support','Опора','Apoyo'),[]],[L('Next step','Следующий шаг','Próximo paso'),['next']]]
}
const legacyClarity={
 clarity_day_2:[[L('Review','Обзор','Revisión'),['changes','review_homework']],[L('Inner axes','Внутренние оси','Ejes interiores'),[]],[L('Strengths','Сильные стороны','Fortalezas'),['strengths']],[L('Resources','Ресурсы','Recursos'),['resources']],[L('Practice','Практика','Práctica'),['practices']]],
 clarity_day_3:[[L('Review','Обзор','Revisión'),['changes','review_homework']],[L('Dream and goal','Мечта и цель','Sueño y meta'),['dream_image','goal']],[L('Meaning','Смысл','Sentido'),['why']],[L('Success and action','Успех и действие','Éxito y acción'),['success','next']],[L('Timing','Сроки','Calendario'),['timing']]]
}
export function sessionBlueprint(id,locale='en',{legacy=false,expanded=false,dialogueRelease}={}){
 if(standardScenarioTopic(id))return dialogueRelease!=null||legacy?null:standardScenarioBlueprint(id,locale,THEMATIC_EXPANDED_VERSION)
 if(id===SAFE_PLACE_ID)return dialogueRelease!=null?null:safePlaceBlueprint(locale)
 const guided=getScenarioModule(id)
 if(guided)return dialogueRelease!=null||legacy?null:guided.blueprint(locale)
 const lang=locale==='ru'?1:locale==='es'?2:0
 const release=clarityPlaybackRelease(id,dialogueRelease)
 if(dialogueRelease!=null&&!release)return null
 const v2=goalV2Blueprint(id,locale)
 if(v2)return {...v2,version:THEMATIC_EXPANDED_VERSION,additionalCheckpoints:v2.checkpoints}
 const business=businessDaybookCoachBlueprint(id,locale)
 if(business)return {...business,version:THEMATIC_EXPANDED_VERSION,additionalCheckpoints:business.checkpoints}
 const clarity=!legacy&&release?clarityReleaseScenario(id,release.id,locale):null
 if(clarity)return {id,version:clarity.version,durationSeconds:1200,mode:'coaching',stages:clarity.stages.map(s=>({id:s.id,label:s.label,fields:clarity.fields.filter(f=>f.progressStage===s.id&&s.id!=='contact').map(f=>f.id)}))}
 if(id==='goal_result'&&expanded){
  const stages=goalFirstStages(locale)
  return {id,version:GOAL_FIRST_VERSION,durationSeconds:1200,mode:'coaching',
   checkpoints:stages.flatMap(stage=>stage.fields),
   stages:stages.map(stage=>({...stage,fields:stage.fields.map(field=>field.id)}))}
 }
 const goal=goalSessionScenario(id)
 if(goal)return {id,version:SESSION_BLUEPRINT_VERSION,durationSeconds:1200,mode:'coaching',stages:goal.stages.map((s,i)=>({...s,label:(i===0?contact:goalLabels[id][i-1])[lang]}))}
 const plan=legacy&&Object.hasOwn(legacyClarity,id)?legacyClarity[id]:Object.hasOwn(thematic,id)?thematic[id]:null
 if(!plan)return null
 const additions=expanded&&thematicScenarioVersion(id)?expandedFields[id].map(([progressStage,id,label,question])=>({id,progressStage,label:label[lang],question:question[lang],kind:'text'})):[]
 const version=expanded&&thematicScenarioVersion(id)?THEMATIC_EXPANDED_VERSION:SESSION_BLUEPRINT_VERSION
 return {id,version,durationSeconds:1200,mode:'coaching',additionalCheckpoints:additions,stages:[[contact,[]],...plan].map(([label,fields],i)=>({id:ids[i],label:label[lang],fields:[...fields,...additions.filter(f=>f.progressStage===ids[i]).map(f=>f.id)],start:[0,2,5,9,13,17][i],end:[2,5,9,13,17,20][i]}))}
}
export function sessionBlueprintStage(id,fieldId,options){
 return sessionBlueprint(id,'en',options)?.stages.find(s=>s.fields.includes(fieldId))?.id||null
}
export function sessionBlueprintGuidance(id,locale='en',options={}){
 const b=sessionBlueprint(id,locale,options);if(!b)return ''
 return 'Session stage order (advisory, never evidence of completion): '+b.stages.map(s=>s.label+(s.fields.length?' ['+s.fields.join(', ')+']':'')).join(' → ')+'.'
}

export function thematicConversationTimeGuidance(id,locale,seconds,version){
 if(!normalizeThematicConversationVersion(id,version))return ''
 const guided=getScenarioModule(id)
 if(guided)return guided.timeGuidance(locale,seconds)
 if(!Number.isFinite(seconds)||seconds<0)return ' Active time unverified; follow the pinned session order without assuming a minute.'
 if(seconds>=1200)return ' Session time target reached: reflect and close without opening a new question. Time is not evidence.'
 const stage=sessionBlueprint(id,locale,{expanded:true}).stages.find(s=>seconds<s.end*60)
 if(!stage)return ''
 return ' Session phase: '+stage.label+' ('+stage.start+'–'+stage.end+' min). Checkpoints: '+stage.fields.join(', ')+'. Respond first, use one relevant unresolved point, do not force or infer completion.'
}
