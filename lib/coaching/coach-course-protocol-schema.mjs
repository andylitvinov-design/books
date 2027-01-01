import {getScenarioModule} from './scenario-module-catalog.mjs'
import {getScenarioModuleReview} from './scenario-module-review.mjs'
import {standardScenarioTopic} from './standard-scenario-public.mjs'
import {TAROT_SESSION_ID} from './coach-tarot-session-id.mjs'
import {isBusinessCoachingSession} from './coach-dialogue-mode.mjs'
import {standardScenarioBlueprint,resolvedStandardBlueprint} from './standard-scenario-runtime.mjs'
import {BASIC_GOAL_MEASURED_VERSION,isBasicGoalMetric,basicGoalMetricCanRecord} from './basic-coaching-measurements.mjs'
import {goalV2TopicById,goalV2Blueprint,goalV2Guidance} from './my-goal-v2.mjs'
import {courseBatchEvidence,courseBatchCopy,clarityCourseBatchReceipt} from './course-batch-review.mjs'
import {registeredCourseSchema,registeredCourseStages} from './course-template-view.mjs'
import {coachProfileTrackForCourse} from './coach-profile-session-v3.mjs'
import {acquaintanceScenario,COACH_ACQUAINTANCE_ID} from './coach-acquaintance.mjs'
import {clarityPlaybackRelease} from './clarity-dialogue-scope.mjs'
// Course-level checkpoints are distinct from persona method evidence.
 // Sources: coach-program-topics.mjs, clarity-program.mjs, business-daybook.mjs,
 // SEVEN_STEPS_TO_DREAM_V2_20261123.md and my-coach-zero-session-profile.md.
 // These are editorial report slots, not evidence of question delivery or completion.
// Existing coaching session IDs retain their original four-session meaning.
import {LEGACY_BUSINESS_SYLLABUS} from '../app/business-daybook.mjs'
import {businessDaybookCoachBlueprint,businessDaybookCoachSession} from './business-daybook-coach-scenarios.mjs'
import {GOAL_FIRST_VERSION} from './goal-first-session.mjs'
import {goalScenarioGuidance,goalScenarioTimeGuidance} from './goal-session-scenarios.mjs'
import {SAFE_PLACE_ID,SAFE_PLACE_RELEASE} from './dreams-safe-place.mjs'
import {safePlaceBlueprint,normalizeSafePlaceReview} from './dreams-safe-place-review.mjs'
import {sessionBlueprint,sessionBlueprintGuidance,thematicScenarioVersion,thematicReviewScenarioVersion,THEMATIC_EXPANDED_VERSION,THEMATIC_EXPANDED_REVIEW_VERSION,THEMATIC_TRANSCRIPT_REVIEW_VERSION,normalizeThematicConversationVersion,thematicConversationTimeGuidance} from './session-blueprint.mjs'
import {coachProtocolEvidenceVeto} from './coach-protocol-relevance.mjs'
import {protocolFieldNeedsDetail,dialogueRepairPrefix} from './coach-dialogue-clarification.mjs'
import {protocolAnswerClass,isTarotRequestQuestion,coachMethodConsentDecision,courseAnswerVerificationAdvisory} from './coach-protocol-validation-gate.mjs'
import {coachInformationChecklist} from './coach-information-checklist.mjs'
import {pickerConfirmation,authoredCheckpointQuestion,checkpointQuestionMatches,checkpointConfirmationMatches,checkpointAnswerMismatch,checkpointLiveAnswerMismatch,checkpointConfirmation,checkpointConfirmedTranscriptQuestion} from './coach-course-question-binding.mjs'
import {CLARITY_RESULT_FIELDS,CLARITY_LEGACY_FIELDS,claritySpecialField,clarityRatingDefinition,clarityRatingForQuestion} from './clarity-session-fields.mjs'
import {COACH_SHARED_SESSION_FLOW} from './clarity-day-one-scenario.mjs'
import {resolveClarityDialogueRelease,clarityReleaseForScenarioVersion,clarityReleaseForReviewVersion,isClarityTranscriptReview} from './clarity-scenario-releases.mjs'
import {clarityReleaseScenario,clarityReleaseGateFields,clarityReleaseTimeGuidance,clarityReleaseClosing,clarityReleaseGuidance,clarityReleaseSharedFlow,clarityReleaseReviewOf,clarityReleaseEvidenceAllowed,clarityReleaseEvidenceSource} from './clarity-scenario-releases-content.mjs'
import {clarityScenarioVersion} from './clarity-course-scenarios.mjs'
import {acquaintanceV5Scenario,ACQUAINTANCE_V5_SCENARIO_VERSION} from './acquaintance-v5-scenario.mjs'
import {acquaintanceV5LegacyBindings} from './acquaintance-v5-migration.mjs'
export const COACH_COURSE_PROTOCOL_SCHEMA_VERSION='hh-coach-course-report-v1'
export const COACH_COURSE_FIELD_REVIEW_VERSION='hh-coach-course-review-v1'
const langs=['en','ru','es']
const f=(id,en,ru,es)=>Object.freeze({id,label:Object.freeze({en,ru,es})})
const field=Object.freeze({
 life_balance:f('life_balance','Life balance / current and desired ratings','Баланс жизни: текущие и желаемые оценки','Equilibrio vital: valoraciones actuales y deseadas'),
 meaning_axes:f('meaning_axes','Meaning axes and values','Смысловые оси и ценности','Ejes de sentido y valores'),
 symptoms:f('symptoms','Self-reported symptoms and impact','Симптомы со слов клиента и их влияние','Síntomas autoinformados e impacto'),
 future_scene:f("future_scene","Ordinary day in the desired future","Обычный день в желаемом будущем","Un día normal en el futuro deseado"),
 resource_observation:f("resource_observation","Resource trial or intended trial","Проба ресурса или план пробы","Prueba del recurso o plan de prueba"),
 stop_rule:f("stop_rule","Personal stop rule","Условие остановки","Condición para detenerse"),
 decision_rule:f("decision_rule","Decision after experiment","Правило решения после пробы","Criterio de decisión tras la prueba"),
 sustainable_pace:f("sustainable_pace","Sustainable workload","Посильный темп","Ritmo sostenible"),
 outcome_status:f("outcome_status","Actual outcome and remaining work","Фактический результат и незавершённое","Resultado real y lo pendiente"),
 situation:f('situation','Current situation','Текущая ситуация','Situación actual'),
 request:f('request','Client request','Запрос клиента','Petición del cliente'),
 wishes:f('wishes','Wishes and needs','Желания и потребности','Deseos y necesidades'),
 facts:f('facts','Facts and examples','Факты и примеры','Hechos y ejemplos'),
 impact:f('impact','Impact on daily life','Влияние на повседневную жизнь','Impacto en la vida cotidiana'),
 balance_consent:f('balance_consent','Consent to the life balance map','Согласие на карту жизненного баланса','Consentimiento para el mapa de equilibrio vital'),
 balance_review:f('balance_review','Life balance map review','Проверка карты жизненного баланса','Revisión del mapa de equilibrio vital'),
 priority:f('priority','Priority area','Приоритетная сфера','Área prioritaria'),
 reviewed_summary:f('reviewed_summary','Session summary review','Проверка итогов сессии','Revisión del resumen de la sesión'),
 homework_consent:f('homework_consent','Consent to Daybook practice','Согласие на практику в дневнике','Consentimiento para la práctica en el diario'),
 feelings:f('feelings','Feelings','Чувства','Emociones'),
 needs:f('needs','Needs','Потребности','Necesidades'),
 support:f('support','Available support','Доступная поддержка','Apoyo disponible'),
 wellbeing:f('wellbeing','Current wellbeing (self-report)','Текущее самочувствие (самооценка)','Bienestar actual (autoinforme)'),
 practices:f('practices','Chosen gentle practices','Выбранные бережные практики','Prácticas suaves elegidas'),
 resources:f('resources','Personal and external resources','Личные и внешние ресурсы','Recursos personales y externos'),
 changes:f('changes','Observed changes','Наблюдаемые изменения','Cambios observados'),
 direction:f('direction','Chosen direction','Выбранное направление','Dirección elegida'),
 goal:f('goal','Desired result / goal','Желаемый результат / цель','Resultado deseado / meta'),
 why:f('why','Personal meaning and motivation','Личный смысл и мотивация','Sentido personal y motivación'),
 success:f('success','Success criteria','Критерии успеха','Criterios de éxito'),
 boundaries:f('boundaries','Values and boundaries','Ценности и границы','Valores y límites'),
 horizon:f('horizon','Time horizon','Горизонт времени','Horizonte temporal'),
 baseline:f('baseline','Starting point','Исходная точка','Punto de partida'),
 plan:f('plan','Action plan','План действий','Plan de acción'),
 levels:f('levels','Minimum / working / extended action','Минимум / рабочий / расширенный шаг','Acción mínima / habitual / ampliada'),
 timing:f('timing','Timing and conditions','Сроки и условия','Tiempo y condiciones'),
 contingency:f('contingency','Alternative / if–then plan','Запасной план / если — то','Alternativa / plan si–entonces'),
 strengths:f('strengths','Strengths and prior successes','Сильные стороны и успешный опыт','Fortalezas y logros previos'),
 limits:f('limits','Real limitations','Реальные ограничения','Limitaciones reales'),
 obstacle:f('obstacle','Obstacle in client words','Препятствие словами клиента','Obstáculo en palabras del cliente'),
 trigger:f('trigger','Trigger or pattern','Триггер или привычный паттерн','Desencadenante o patrón'),
 options:f('options','Alternative possibilities','Альтернативные возможности','Posibilidades alternativas'),
 tradeoffs:f('tradeoffs','Benefits, costs and risks','Польза, цена и риски','Beneficios, costes y riesgos'),
 experiment:f('experiment','Chosen experiment and check criteria','Выбранный эксперимент и критерии проверки','Experimento elegido y criterios de revisión'),
 progress:f('progress','Evidence of progress','Подтверждения прогресса','Evidencia de progreso'),
 adjust:f('adjust','Plan adjustments','Корректировка плана','Ajustes del plan'),
 learning:f('learning','Learning and reflection','Осознания и выводы','Aprendizaje y reflexión'),
 review:f('review','Next review','Следующая сверка','Próxima revisión'),
 next:f('next','Voluntary next step','Добровольный следующий шаг','Próximo paso voluntario')
})
const byCourse=Object.freeze({
 ...CLARITY_RESULT_FIELDS,
 clarity_discover:['situation','wishes','needs'],
 clarity_understand:['facts','feelings','needs','support'],
 clarity_support:['wellbeing','practices','resources'],
 clarity_direction:['changes','direction','next'],
 goal_result:['baseline','goal','why','success','horizon','boundaries','next','timing'],
 goal_motivation:['goal','future_scene','why','boundaries','next','timing'],
 goal_plan:['plan','timing','levels','success','contingency','next','review'],
 goal_resources:['strengths','resources','limits','next','practices','resource_observation'],
 goal_obstacles:['obstacle','trigger','limits','facts','contingency','stop_rule','experiment'],
 goal_possibilities:['options','tradeoffs','experiment','review','stop_rule','decision_rule'],
 goal_acceleration:['progress','adjust','learning','next','sustainable_pace','review'],
 goal_integration:['progress','outcome_status','learning','changes','resources','direction','next','review'],
 life_direction:['situation','wishes','direction','goal'],
 inner_compass:['why','boundaries','needs'],
 main_vector:['direction','goal','success'],
 strengths_resources:['strengths','resources','limits'],
 obstacles_patterns:['obstacle','trigger','contingency'],
 new_possibilities:['options','tradeoffs','experiment'],
 actions_steps:['plan','timing','levels','next'],
 integration:['progress','learning','direction','next']
})
const businessIds=Object.freeze({
 business_strategy:['business_reality','strategic_options','goal_success'],
 business_design:['function_map','target_structure','leadership_validation'],
 business_transformation:['feedback_evidence','change_portfolio','transition_plan'],
 business_execution:['accountability_people','controls_metrics','launch_review']
})
export function coachCourseProtocolSchema(courseSessionId,locale='en',{includeLegacy=false,scenarioVersion=null,dialogueRelease,template}={}){
 if(template&&getScenarioModule(courseSessionId))return null
 if(template){
   const bound=resolvedStandardBlueprint(template,courseSessionId,locale,scenarioVersion)
   const schema=bound?{version:COACH_COURSE_PROTOCOL_SCHEMA_VERSION,courseSessionId,source:scenarioVersion,
     checkpoints:bound.checkpoints.map(row=>({...row,scenarioVersion}))}:
     coachCourseProtocolSchema(courseSessionId,locale,{includeLegacy,scenarioVersion,dialogueRelease})
   const release=dialogueRelease??(dialogueRelease===null?clarityPlaybackRelease(courseSessionId,null):clarityReleaseForScenarioVersion(courseSessionId,scenarioVersion))?.id??''
   const version=scenarioVersion??sessionBlueprint(courseSessionId,locale,{expanded:false})?.version
   return registeredCourseSchema(template,schema,{sessionId:courseSessionId,schemaVersion:version,releaseId:release,locale})
 }
 if(typeof courseSessionId!=='string')return null
 const lang=langs.includes(locale)?locale:'en'
 const guided=getScenarioModule(courseSessionId)
 if(guided){
  if(dialogueRelease!=null||(scenarioVersion!=null&&scenarioVersion!==guided.release))return null
  return Object.freeze({version:COACH_COURSE_PROTOCOL_SCHEMA_VERSION,courseSessionId,source:guided.release,checkpoints:Object.freeze(guided.blueprint(lang).checkpoints.map(row=>Object.freeze(row)))})
 }
 if(standardScenarioTopic(courseSessionId)){
  if(dialogueRelease!=null||scenarioVersion!==null&&scenarioVersion!==THEMATIC_EXPANDED_VERSION)return null
  const b=standardScenarioBlueprint(courseSessionId,lang,THEMATIC_EXPANDED_VERSION)
  return Object.freeze({version:COACH_COURSE_PROTOCOL_SCHEMA_VERSION,courseSessionId,source:THEMATIC_EXPANDED_VERSION,checkpoints:Object.freeze(b.checkpoints.map(row=>Object.freeze(row)))})
 }
 if(courseSessionId===SAFE_PLACE_ID)return dialogueRelease!=null||scenarioVersion!==SAFE_PLACE_RELEASE?null:Object.freeze({version:COACH_COURSE_PROTOCOL_SCHEMA_VERSION,courseSessionId,source:SAFE_PLACE_RELEASE,checkpoints:Object.freeze(safePlaceBlueprint(lang).checkpoints)})
 let checkpoints,source
 const expanded=scenarioVersion!==null&&scenarioVersion===thematicScenarioVersion(courseSessionId)
 const release=dialogueRelease!=null?resolveClarityDialogueRelease(courseSessionId,dialogueRelease):clarityReleaseForScenarioVersion(courseSessionId,scenarioVersion)
 if(dialogueRelease!=null&&(!release||release.scenarioVersion!==scenarioVersion))return null
 if(scenarioVersion!==null&&!expanded&&release?.scenarioVersion!==scenarioVersion)return null
 if(scenarioVersion!==null&&!expanded){
   const gates=new Map(clarityReleaseGateFields(courseSessionId,release.id).map(row=>[row.id,row]))
   checkpoints=clarityReleaseScenario(courseSessionId,release.id,lang).fields.filter(row=>row.stage!=='contact').map(row=>({
    id:row.id,label:row.label||claritySpecialField(row.id,lang)?.label||field[row.id]?.label[lang]||row.question,
    question:row.question,progressStage:row.progressStage,scenarioVersion,
    ...(courseSessionId!=='clarity_day_1'?{kind:gates.get(row.id)?.kind||row.kind,priority:row.priority,homeworkEligible:row.homework===true,...(row.requiresConsent?{requiresConsent:row.requiresConsent}:{})}:{}),
    ...(!gates.has(row.id)?{requiresSeparateReview:true}:{})
   }))
   source=scenarioVersion
 }else if(expanded&&courseSessionId==='goal_result'){
   checkpoints=sessionBlueprint(courseSessionId,lang,{expanded:true}).checkpoints.map(row=>({...row,scenarioVersion}))
   source=scenarioVersion
 }else if(businessDaybookCoachSession(courseSessionId)||goalV2TopicById(courseSessionId)){
   checkpoints=(goalV2Blueprint(courseSessionId,lang)||businessDaybookCoachBlueprint(courseSessionId,lang)).checkpoints.map(f=>({...f,scenarioVersion:THEMATIC_EXPANDED_VERSION}))
   source=THEMATIC_EXPANDED_VERSION
 }else if(Object.hasOwn(businessIds,courseSessionId)){
   const index=Object.keys(businessIds).indexOf(courseSessionId)
   checkpoints=LEGACY_BUSINESS_SYLLABUS[lang][index][2].map(([label,instruction],i)=>({id:businessIds[courseSessionId][i],label,instruction}))
   source='business-daybook'
 }else if(Object.hasOwn(byCourse,courseSessionId)){
   const ids=byCourse[courseSessionId]
   const legacy=includeLegacy&&CLARITY_LEGACY_FIELDS[courseSessionId]||[]
   checkpoints=[...ids,...legacy].map(key=>({...((claritySpecialField(key,lang))||{id:field[key].id,label:field[key].label[lang]}),...(legacy.includes(key)?{archived:true}:{})}))
   source=courseSessionId.startsWith('clarity_')?'clarity-syllabus':courseSessionId.startsWith('goal_')?'seven-steps-and-goal-catalogue':'eight-session-catalogue'
 }else return null // Session 0 and meaning-axis profile use their own versioned schemas.
 if(expanded&&source!==scenarioVersion){
   const blueprint=sessionBlueprint(courseSessionId,lang,{expanded:true})
   const existing=new Map(checkpoints.map(row=>[row.id,{...row,question:authoredCheckpointQuestion(row,lang)}]))
   for(const field of blueprint.additionalCheckpoints)existing.set(field.id,field)
   checkpoints=blueprint.stages.flatMap(stage=>stage.fields.map(id=>{const row=existing.get(id);if(!row)throw Error('THEMATIC_BLUEPRINT_INVALID');return {...row,progressStage:stage.id,scenarioVersion}}))
   source=scenarioVersion
 }
 return Object.freeze({version:COACH_COURSE_PROTOCOL_SCHEMA_VERSION,courseSessionId,source,
   checkpoints:Object.freeze(checkpoints.map(row=>Object.freeze({...row,...(!scenarioVersion&&!clarityScenarioVersion(courseSessionId)?{progressStage:sessionBlueprint(courseSessionId,lang)?.stages.find(s=>s.fields.includes(row.id))?.id}:{}),question:authoredCheckpointQuestion(row,lang)})))})
}
// Requests written before explicit course selection may omit the session ID.
export function coachSessionAllowsProfile(courseSessionId){
 return courseSessionId==null||Boolean(coachProfileTrackForCourse(courseSessionId))
}

// Resolve the authored definition independently of answers, gate state or coach.
// An explicit null on a restored pin preserves the original unversioned history.
export function resolveSessionContract({
 entryKind,courseSessionId,scenarioVersion,dialogueRelease,template,resume=false,locale='en'
}={}){
 if(entryKind==='acquaintance'){
  if(courseSessionId!=null&&courseSessionId!==COACH_ACQUAINTANCE_ID)
   return {kind:'acquaintance-unavailable',reason:'INVALID_SESSION_ID'}
   const version=scenarioVersion===undefined&&!resume?ACQUAINTANCE_V5_SCENARIO_VERSION:scenarioVersion
   if(version!==ACQUAINTANCE_V5_SCENARIO_VERSION){
    if(!['hh-coach-acquaintance-v3','hh-coach-acquaintance-v4','hh-coach-acquaintance-v5'].includes(version))return {kind:'acquaintance-unavailable',reason:'UNKNOWN_VERSION'}
    const historical=acquaintanceScenario(locale,version)
    return {kind:entryKind,courseSessionId:null,scenarioId:historical.id,scenarioVersion:version,targetSeconds:historical.targetSeconds,
     closeSeconds:historical.closeSeconds,title:historical.title,stages:historical.stages}
   }
   const {id,title,targetSeconds,closeSeconds,stages}=acquaintanceScenario(locale,version)
   return {kind:entryKind,courseSessionId:null,scenarioId:id,scenarioVersion:version,targetSeconds,closeSeconds,title,stages,scenario:acquaintanceV5Scenario(locale),
     legacyTopicBindings:acquaintanceV5LegacyBindings()}
 }
 if(['free-method','profile'].includes(entryKind))return {kind:entryKind,courseSessionId}
 const unavailable=reason=>({kind:'course-unavailable',courseSessionId,reason})
 if(entryKind!=='course'||typeof courseSessionId!=='string'||!courseSessionId)return unavailable('SESSION_REQUIRED')
 if(resume&&scenarioVersion===undefined)return unavailable('SCENARIO_PIN_REQUIRED')
 if(standardScenarioTopic(courseSessionId)&&resume&&scenarioVersion!==THEMATIC_EXPANDED_VERSION)return unavailable('SCENARIO_PIN_REQUIRED')
 const activeRelease=resolveClarityDialogueRelease(courseSessionId)
 const expectedRelease=dialogueRelease===undefined?(resume?null:activeRelease?.id??null):dialogueRelease
 const release=expectedRelease===null?null:resolveClarityDialogueRelease(courseSessionId,expectedRelease)
 // Fresh callers may initialize an unset pin as null. Declarative IDs have
 // exactly one authored edition; never emit an unresumable null fresh pin.
 // The strict recovery check above still rejects absent/null/wrong pins.
 const deriveVersion=scenarioVersion===undefined||(!resume&&scenarioVersion===null&&Boolean(standardScenarioTopic(courseSessionId)))
 const version=deriveVersion?(release?.scenarioVersion??thematicScenarioVersion(courseSessionId)):scenarioVersion
 const guided=getScenarioModule(courseSessionId)
 if(guided&&(version!==guided.release||template))return unavailable('SCENARIO_PIN_REQUIRED')
 if(expectedRelease!==null&&(!release||release.scenarioVersion!==version))return unavailable('RELEASE_CONFLICT')
 if(!resume&&activeRelease&&!release)return unavailable('RELEASE_PIN_REQUIRED')
 const schema=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion:version,dialogueRelease:expectedRelease,template})
 if(!schema)return unavailable('SCHEMA_UNAVAILABLE')
 const historicalRelease=release??clarityReleaseForScenarioVersion(courseSessionId,version)
 const stages=resolvedStandardBlueprint(template,courseSessionId,locale,version)?.stages??sessionBlueprint(courseSessionId,locale,{
   legacy:!!activeRelease&&!historicalRelease,
   expanded:version!==null&&version===thematicScenarioVersion(courseSessionId),
   dialogueRelease:historicalRelease?.id
 })?.stages
 if(!stages&&!(resume&&activeRelease&&version===null))return unavailable('STAGES_UNAVAILABLE')
 const ordered=template?registeredCourseStages(template,stages,locale):stages
 if(template&&!ordered)return unavailable('TEMPLATE_STAGE_MISMATCH')
 return {kind:'course-ready',courseSessionId,scenarioVersion:version,dialogueRelease:expectedRelease,schema,stages:ordered??null,...(template?{template}:{})}
}

// The legacy dialogue adapters carry a thematic version or a Clarity release.
// Validate the equivalent full tuple on the server before building guidance.
export function resolveCoachDialogueCourseContract(courseSessionId,locale,conversationVersion,dialogueRelease,template){
 if(courseSessionId===SAFE_PLACE_ID)return {kind:'course-unavailable',courseSessionId,reason:'PRIVATE_ADMISSION_REQUIRED'}
 if(coachSessionAllowsProfile(courseSessionId))return resolveSessionContract({
   entryKind:courseSessionId==null?'free-method':'profile',courseSessionId
 })
 const thematic=resolvedStandardBlueprint(template,courseSessionId,locale,conversationVersion)
   ?conversationVersion:normalizeThematicConversationVersion(courseSessionId,conversationVersion)
 const playback=clarityPlaybackRelease(courseSessionId,dialogueRelease)
 return resolveSessionContract({entryKind:'course',courseSessionId,locale,resume:true,template,
   scenarioVersion:playback?.scenarioVersion??thematic,
   dialogueRelease:dialogueRelease===undefined?playback?.id??null:dialogueRelease})
}

// Use only the already bound template and reviewed decisions. A clock,
// turn count, or transcript fragment must never fill a missing stage.
export function businessStageFocus(input){
 return isBusinessCoachingSession(input.courseSessionId)?courseStageFocus(input):null
}
export function courseStageFocus(input){
 const {courseSessionId,locale,courseScenarioVersion,dialogueRelease,courseTemplate,decidedFieldIds}=input
 if(!courseTemplate||!Array.isArray(decidedFieldIds))return null
 // Only linear, bound thematic editions share this stage contract. Measured
 // Clarity, private therapy and native practice use their own branch gates.
 if(!isBusinessCoachingSession(courseSessionId)&&!resolvedStandardBlueprint(courseTemplate,courseSessionId,locale,courseScenarioVersion)&&
    (courseScenarioVersion!==THEMATIC_EXPANDED_VERSION||thematicScenarioVersion(courseSessionId)!==courseScenarioVersion))return null
 const contract=resolveCoachDialogueCourseContract(courseSessionId,locale,courseScenarioVersion,dialogueRelease,courseTemplate)
 if(contract.kind!=='course-ready')return null
 if(contract.schema.checkpoints.length&&contract.schema.checkpoints.every(row=>decidedFieldIds.includes(row.id)))
  return Object.freeze({allReviewed:true})
 const open=new Set(contract.schema.checkpoints.filter(row=>!row.archived&&!decidedFieldIds.includes(row.id)&&
  !['optional','P2'].includes(row.priority)).map(row=>row.id))
 for(const stage of contract.stages){
  const fieldId=stage.fields.find(id=>open.has(id))
  if(fieldId){
   const pending=recentCourseReply(input,contract,fieldId)
   return Object.freeze({stageId:stage.id,fieldId,...(pending?{recentReply:true}:{})})
  }
 }
 return null
}
// Transcript review settles a confirmation only once the next coach turn
// reaches the draft. A slower save must not prompt the same question again.
// This bounded hint can only suppress repetition, never advance a stage.
function recentCourseReply(input,contract,id){
 if(!Array.isArray(input.turns)||!input.turns.length)return false
 const turns=[...input.turns.slice(-10),{role:'user',content:input.message}]
 const final=(row,role)=>row?.role===role&&typeof row.content==='string'&&!row.interrupted&&!row.unanswered&&
  !row.interim&&!row.recognitionUncertain&&row.final!==false&&!row.rejected&&!row.requestedSavedContext&&!row.privateGreetingPrefix
 for(let i=turns.length-2;i>=0;i--){
  if(!final(turns[i],'assistant')||!final(turns[i+1],'user'))continue
  const binding=liveCheckpointBinding(contract.schema.checkpoints,input.locale,contract.scenarioVersion,turns[i])
  if(binding?.field.id!==id)continue
  const answer=turns[i+1].content.trim()
  const kind=isTarotRequestQuestion(binding.field.id,answer)?'candidate':protocolAnswerClass(answer)
  if(kind==='skip')return true
  return kind==='candidate'&&final(turns[i+2],'assistant')&&final(turns[i+3],'user')&&
   protocolAnswerClass(turns[i+3].content)==='affirm'&&
   checkpointConfirmationMatches(binding.field,binding.question,answer,input.locale,turns[i+2].content)
 }
 return false
}
// An exact, premature published checkpoint is distinguishable from a
// conversational follow-up. Do not reject free wording by keyword or topic.
export function courseQuestionOutOfOrder(directive,question,spoken){
 const focus=directive?.courseStage??directive?.businessStage
 if(!focus||typeof question!=='string'||!question.trim())return false
 // A published clarification is still the same checkpoint, including
 // when the text Director validates the canonical confirmation echo.
 const {courseTemplate,locale}=directive
 const fields=courseTemplate.fields.filter(f=>{
  const text=f.question[locale]
  if(checkpointQuestionMatches({...f,scenarioVersion:courseTemplate.schemaVersion,question:text},locale,question.trim()))return true
  // The text and Live Directors extract only the question. A separate
  // invitation (e.g. the Tarot picker) may be absent or arrive later.
  // Match the exact single question for a veto only, never for recording.
  if(text.match(/^([^?？]+[?？])\s+[^?？]+$/u)?.[1]===question.trim())return true
  if(typeof spoken!=='string'||!spoken.trim().endsWith(text))return false
  const prefix=spoken.trim().slice(0,-text.length)
  return !prefix||(/[.!…]\s+$/u.test(prefix)&&!/[?？¿«»“”"]/u.test(prefix))
 })
 return fields.length===1&&(directive.decidedFieldIds.includes(fields[0].id)||fields[0].stageId!==focus.stageId||
  focus.recentReply===true&&fields[0].id===focus.fieldId)
}
export const businessQuestionOutOfOrder=courseQuestionOutOfOrder

// Compact, editorial guidance for the existing next-turn voice checkpoint.
 // The selected course is a preference, not a verified focus or an answer.
// Only independently eligible, exact authored questions can bypass a personal
// method's topic-specific wording veto. This is not consent or stage evidence.
export function coachCourseIndependentQuestion(courseSessionId,locale,question,conversationVersion=null,dialogueRelease,template,decidedFieldIds=[]){
 return Boolean(independentCheckpoint(courseSessionId,locale,question,conversationVersion,dialogueRelease,template,decidedFieldIds))
}
function independentCheckpoint(courseSessionId,locale,question,conversationVersion=null,dialogueRelease,template,decidedFieldIds=[]){
 const contract=resolveCoachDialogueCourseContract(courseSessionId,locale,conversationVersion,dialogueRelease,template)
 if(contract.kind!=='course-ready'||typeof question!=='string')return false
 const {schema}=contract
 const release=clarityPlaybackRelease(courseSessionId,contract.dialogueRelease)
 const gates=release?new Map(clarityReleaseGateFields(courseSessionId,release.id).map(row=>[row.id,row])):null
 return schema.checkpoints.find(row=>{
   const gate=gates?.get(row.id)
   return !decidedFieldIds.includes(row.id)&&!row.requiresSeparateReview&&!row.requiresConsent&&(!gates||Boolean(gate))&&
    !gate?.requiresConsent&&gate?.kind!=='review'&&row.kind!=='review'&&
    checkpointQuestionMatches(row,locale,question.trim())
 })
}
// A literal echo contains the preceding question mark inside a quotation.
// Recognize the one prescribed verification request only. No fact, consent,
// stage transition or persistence follows from this delivery check.
export function exactCourseConfirmationQuestion(input,message){
 const prev=input.turns?.at(-1),answer=input.message?.trim()
 if(prev?.role!=='assistant'||prev.interrupted||prev.unanswered||prev.interim||prev.recognitionUncertain||prev.final===false||prev.rejected||
    !input.courseSessionId||!answer)return null
 let question=prev.content?.trim()
 if(!question)return null
 const exactEcho=q=>{
  if(message===checkpointConfirmation(q,answer,input.locale))return true
  if(input.courseSessionId!==TAROT_SESSION_ID||typeof message!=='string')return false
  const source=independentCheckpoint(input.courseSessionId,input.locale,q,input.courseScenarioVersion,
   input.dialogueRelease,input.courseTemplate,input.decidedFieldIds)
  return pickerConfirmation(source,q,answer,input.locale)===message
 }
 if(!exactEcho(question)){
  // The existing thematic transcript matcher permits a reflection before
  // the literal question on selected text fields only. The echo still quotes
  // that exact question, never the surrounding coach reaction.
  if(input.courseScenarioVersion!==THEMATIC_EXPANDED_VERSION)return null
  const contract=resolveCoachDialogueCourseContract(input.courseSessionId,input.locale,input.courseScenarioVersion,
   input.dialogueRelease,input.courseTemplate)
  if(contract.kind!=='course-ready')return null
  const bound=contract.schema.checkpoints.map(f=>checkpointConfirmedTranscriptQuestion(f,input.locale,question)).filter(Boolean)
  if(bound.length!==1||!exactEcho(bound[0]))return null
  question=bound[0]
 }
 const field=independentCheckpoint(input.courseSessionId,input.locale,question,input.courseScenarioVersion,
   input.dialogueRelease,input.courseTemplate,input.decidedFieldIds)
 if(!field||field.kind==='consent'||(protocolAnswerClass(answer)!=='candidate'&&!isTarotRequestQuestion(field.id,answer))||
    checkpointLiveAnswerMismatch(field.id,answer,question,input.courseTemplate)||
    protocolFieldNeedsDetail(field.id,answer))return null
 return question
}
// A completed reflection can precede one literal thematic text question.
// Use the same narrow boundary as transcript review. Only the published
// question (including an authored clarification) may enter a proposed echo.
// This advisory match supplies neither a receipt nor a reviewed decision.
function liveCheckpointBinding(rows,locale,version,turn){
 if(turn?.role!=='assistant'||turn.interrupted||turn.unanswered||turn.interim||turn.recognitionUncertain||
    turn.final===false||turn.rejected||turn.requestedSavedContext||turn.privateGreetingPrefix||typeof turn.content!=='string')return null
 const text=turn.content.trim()
 let match=null
 for(const field of rows){
  const question=checkpointQuestionMatches(field,locale,text)?text:
   version===THEMATIC_EXPANDED_VERSION?checkpointConfirmedTranscriptQuestion(field,locale,text):null
  if(!question)continue
  if(match)return null
  match={field,question}
 }
 return match
}
export function coachCourseCheckpointGuidance(courseSessionId,locale,opening,directive,turns=[],message=''){
 const directQuestion=directive?.conversationAct==='question_to_coach'
 if(!opening?.completed||opening.declined||
    !['goal','challenge','self_exploration'].includes(opening.answers?.focus?.kind)||
    (directQuestion&&courseSessionId!==TAROT_SESSION_ID)||
    ['topic_shift','correction','negation','clarification_request','gratitude'].includes(directive?.conversationAct))return ''
 const conversationVersion=resolvedStandardBlueprint(directive?.courseTemplate,courseSessionId,locale,directive?.courseScenarioVersion)
  ?directive.courseScenarioVersion:normalizeThematicConversationVersion(courseSessionId,directive?.courseScenarioVersion)
 const release=clarityPlaybackRelease(courseSessionId,directive?.dialogueRelease)
 const contract=resolveCoachDialogueCourseContract(courseSessionId,locale,conversationVersion,directive?.dialogueRelease,directive?.courseTemplate)
 if(contract.kind!=='course-ready')return ''
 const eligible=contract.schema.checkpoints.filter(row=>!directive?.decidedFieldIds?.includes(row.id))
 // A question is a potential answer only when invited as the reading topic.
 const last=Array.isArray(turns)?turns.at(-1):null
 const binding=liveCheckpointBinding(contract.schema.checkpoints,locale,conversationVersion,last)
 if(directQuestion&&(!binding||!eligible.includes(binding.field)||!isTarotRequestQuestion(binding.field.id,message)))return ''
 if(contract.template&&!eligible.length)return ' All registered questions were reviewed. Offer a client-led correction or close.'
 const elapsed=directive?.timebox?.elapsedSeconds
 const guided=getScenarioModule(courseSessionId)
 if(guided)return guided.timeGuidance(locale,elapsed)
 const versioned=Boolean(release)
 const timing=versioned?(Number.isFinite(elapsed)&&elapsed>=0?clarityReleaseTimeGuidance(courseSessionId,release.id,elapsed):''):thematicConversationTimeGuidance(courseSessionId,locale,elapsed,conversationVersion)||goalScenarioTimeGuidance(courseSessionId,elapsed)
 // Closing takes priority over starting or repeating a checkpoint. The time
 // hint itself never proves that the session ended or a field was saved.
 if(timing&&(versioned?clarityReleaseClosing(courseSessionId,release.id,elapsed):elapsed>=1080)&&!(release?.scenarioVersion===BASIC_GOAL_MEASURED_VERSION&&elapsed<1200))return timing
 // Advisory only: recent caller history cannot prove delivery or persistence.
 if(binding&&courseQuestionOutOfOrder(directive,binding.field.question))return ' '+courseStageHint(directive)
 if(binding&&!binding.field.requiresSeparateReview&&eligible.includes(binding.field)){
  const {field:current,question}=binding
  const mismatch=checkpointLiveAnswerMismatch(current.id,message,question,contract.template)
  const insufficient=protocolFieldNeedsDetail(current.id,message)
  const kind=mismatch||insufficient?'control':isTarotRequestQuestion(current.id,message)?'candidate':
   coachProtocolEvidenceVeto(message)?'control':protocolAnswerClass(message)
  // The same localized question/echo contract is used by transcript capture.
  // Avoid embedding sensitive or long client quotes into sideband guidance.
  const candidateEcho=kind==='candidate'?(pickerConfirmation(current,question,message.trim(),locale)||
   (message.trim().length<=120?checkpointConfirmation(question,message.trim(),locale):'')):''
  const echo=candidateEcho.length<=275?candidateEcho:''
  const repair=mismatch||insufficient?' Briefly acknowledge without assuming an answer: '+dialogueRepairPrefix(mismatch?'mismatch':'insufficient',locale)+' ':''
  const advisory=' Current field: '+current.label+'.'+repair+(echo?' Ask exactly this confirmation, then wait for explicit assent; do not claim a save: '+echo:courseAnswerVerificationAdvisory(kind))
  const transition=' Finish or leave this field open before a natural transition.'
  if(directive?.courseStage||directive?.businessStage||!timing||advisory.length+transition.length>450)return advisory
  const phase=' '+timing.trim().split('. ')[0]+'.'
  return advisory+(advisory.length+phase.length+transition.length<=450?phase:'')+transition
 }
 if(directive?.courseStage||directive?.businessStage)return ' '+courseStageHint(directive)
 if(timing)return timing
 // Without an active-time hint, a versioned scenario still has an ordered
 // plan in its system instructions. Do not send its entire long field list
 // over the live sideband or imply that the active clock has started.
 if(versioned)return ' Active time unverified. Respond to the client first; follow the approved scenario order and ask one relevant unanswered eligible checkpoint only after explicit start. Respect consent, skips and safety; do not assume a minute or mark completion.'
 return ' If client still confirms this topic, checkpoints: '+eligible.map(row=>row.label).join('; ')+
   '. Ask one relevant unaddressed point; never repeat answered questions, force the topic, or infer completion.'
}
export function courseStageHint(directive){
 if(directive.courseStage?.recentReply)return 'Respond naturally to the latest reply. Do not repeat the question or request confirmation again. Respect skips. Do not infer a save, consent or stage completion.'
 if(directive.businessStage)return businessStageHint(directive.businessStage)
 const focus=directive.courseStage
 if(!focus)return ''
 if(focus.allReviewed)return 'All registered questions were reviewed. Offer a client-led correction or close.'
 return 'Respond first. Stay with the open stage '+focus.stageId+' ('+focus.fieldId+') before moving on. Phrase follow-ups freely. Respect fresh answers, corrections, skips, refusal and closing. Do not repeat answered questions.'
}
export function businessStageHint(focus){
 if(focus.allReviewed)return 'All registered business questions were reviewed. Respond to the client and offer correction or closure. Do not restart intake or assume every result was achieved.'
 return 'After the client response, prioritize the open business stage '+focus.stageId+' ('+focus.fieldId+') over timing hints. Do not repeat a fresh answer or override a correction, skip, refusal or closing.'
}
export function coachCourseProtocolGuidance(courseSessionId,locale,conversationVersion=null,dialogueRelease,template,decidedFieldIds=[]){
 const contract=resolveCoachDialogueCourseContract(courseSessionId,locale,conversationVersion,dialogueRelease,template)
 if(contract.kind!=='course-ready')return ''
 const eligible=contract.schema.checkpoints.filter(row=>!decidedFieldIds.includes(row.id))
 const guided=getScenarioModule(courseSessionId)
 if(guided)return guided.instruction(locale)+'\nUse exact localized checkpoint questions only when relevant and consented: '+eligible.map(row=>row.question).join(' / ')+'. Bind normal candidate answers using '+checkpointConfirmation('[exact question]','[exact client answer]',locale)+'. Separate explicit practice permission from ordinary answer review. After return ask how the client feels, then whether they are ready to finish; close only after clear agreement or a stop request. Never infer consent or saved data from a model turn.'
 if(template&&!eligible.length)return ' All registered questions were reviewed. Offer a client-led correction or close.'
 const release=clarityPlaybackRelease(courseSessionId,contract.dialogueRelease)
 // The immutable V8 body includes capture-column metadata for reviewers. It is
 // not spoken guidance and duplicates the trusted ledger bindings. Omit only
 // that metadata from the provider prompt; preserve the exact questions.
 if(release){
  const guidance=clarityReleaseGuidance(courseSessionId,release.id,locale)
  const spokenGuidance=release.scenarioVersion===BASIC_GOAL_MEASURED_VERSION
   ?guidance.replace(/ \(capture [^)]+\)/gu,''):guidance
  return clarityReleaseSharedFlow(courseSessionId,release.id)+'\n'+spokenGuidance+'\nTo bind a normal answer to this course, use its exact authored question, then the literal question and client answer in this confirmation form: '+checkpointConfirmation('[exact question]','[exact client answer]',locale)+'. Wait for explicit assent. Consent fields require their own exact question and clear consent, not a generic yes from another topic. Do not claim verified summary, practice or stored progress without the actual evidence.'
 }
 const expanded=Boolean(contract.scenarioVersion)
 // Studio field order is editorial. Use the authored sequence both for
 // delivery and for resolving a compact field ID from the background cue.
 const thematic=contract.scenarioVersion===THEMATIC_EXPANDED_VERSION
 if(thematic){
  const order=new Map(contract.stages.flatMap(stage=>stage.fields).map((id,i)=>[id,i]))
  eligible.sort((a,b)=>order.get(a.id)-order.get(b.id))
 }
 const capture=thematic
  ?'Keep to the earliest open required stage. Respond in your own words first. For evidence, preserve the exact registered question and any required standalone wording. Free follow-ups do not count as verified answers. Never speak the bracketed stage and field IDs. '+eligible.map(row=>'['+row.progressStage+' / '+row.id+'] '+row.question).join(' / ')
  :'For a checkpoint you intend to capture, use its exact authored question as the entire question turn (choose one, only when relevant): '+eligible.map(row=>row.question).join(' / ')+'. Natural reflections and other questions are welcome outside the capture turn.'
 const goalGuidance=expanded&&courseSessionId==='goal_result'
  ?contract.stages.map(stage=>stage.start+'–'+stage.end+' min: '+stage.instruction).join(' ')
  :(goalV2Guidance(courseSessionId)||goalScenarioGuidance(courseSessionId))
 return COACH_SHARED_SESSION_FLOW+'\nAfter the client confirms this exact session focus, use the following topic-specific report checkpoints within the existing Director-authorized move and safety gates: '+
   eligible.map(row=>row.label+(row.instruction?' — '+row.instruction:'')).join('; ')+
   '. '+goalGuidance+' '+(template?'Ordered stages: '+contract.stages.map(stage=>stage.label).join(' → ')+'.':sessionBlueprintGuidance(courseSessionId,locale,{expanded}))+' First two active conversational minutes: invite and actually address the concrete client topic with the character’s viewpoint and a grounded reason; never substitute a generic phrase for this substantive reaction. This applies before administrative opening gates finish, with consent and safety intact. Continue varied brief character reactions in 2–4 and 4–7 active minutes and later when relevant; never force a signature. Never replace or count a required checkpoint with a signature. Cover the checkpoints naturally over the session, one relevant question at a time; do not repeat answered questions or pressure the client to complete every field. '+capture+' After a clear candidate, echo the exact question and the client’s literal answer using the localized confirmation template, then wait for explicit assent before proceeding. Do not treat a paraphrased question or echo as verified evidence. Do not claim a checkpoint was verified, or a commitment made, because of the selected topic, model suggestion or conversation length. Unclear or missing evidence stays open.'
}
// These are candidates from the visible conversation, never server-issued
// delivery proof. A user may explicitly select a verbatim source in the
// existing reviewed report. No model output can select or confirm a field.
const fallbackKeys=Object.freeze({situation:'situation',goal:'goal',why:'motivation',obstacle:'obstacles',resources:'resources',support:'resources',next:'nextSteps'})
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const invalid=()=>{throw Error('MY_COACH_PROTOCOL_INVALID')}
const controls=/^(?:yes|no|okay|ok|sure|maybe|i don't know|да|нет|хорошо|возможно|не знаю|sí|no|vale|quizás|no sé)[.!?\s]*$/iu
const secrets=/(?:sk-or-v1-|github_pat_|-----BEGIN .+ PRIVATE KEY-----|Bearer\s+[A-Za-z0-9._-]{24,})/iu
function eligibleQuote(value,historicalReview=false){
 return typeof value==='string'&&value.trim().length>=10&&value.length<=1200&&
  !controls.test(value.trim())&&!secrets.test(value)&&!coachProtocolEvidenceVeto(value,{historicalReview})
}
// Short literal answers may be explicitly confirmed by the client in a bound form.
// Keep the legacy manual candidate list unchanged; this is not an automatic fact.
function eligibleShortGuidedQuote(value){return typeof value==='string'&&value.trim().length<10&&protocolAnswerClass(value)==='candidate'&&!secrets.test(value)}
export function coachCourseReviewQuotes(turns){
 return (Array.isArray(turns)?turns:[]).flatMap((row,turnIndex)=>
   row?.role==='user'&&row.recognitionUncertain!==true&&eligibleQuote(row.content)?[{turnIndex,quote:row.content.trim()}]:[])
}
// Numeric review requires the exact adjacent axis question and its rating mode.
// A score from a different axis may never be assigned by lexical fallback.
export function coachCourseFieldReviewQuotes(courseSessionId,fieldId,turns){
 if(!clarityRatingDefinition(fieldId))return coachCourseReviewQuotes(turns)
 return (Array.isArray(turns)?turns:[]).flatMap((row,turnIndex)=>{
  const prompt=turns[turnIndex-1]
  return row?.role==='user'&&row.recognitionUncertain!==true&&prompt?.role==='assistant'&&prompt.interrupted!==true&&clarityRatingForQuestion(fieldId,row.content,prompt.content)&&langs.some(l=>{
   const field=coachCourseProtocolSchema(courseSessionId,l)?.checkpoints.find(f=>f.id===fieldId)
   return field&&checkpointQuestionMatches(field,l,prompt.content)
  })?[{turnIndex,quote:row.content.trim()}]:[]
 })
}
// v5 review events are question-bound, not arbitrary manual transcript selections.
// Empty events preserve the chosen version when a client stops before answering.
// The encrypted draft adapter additionally validates the entire persisted gate.
export function coachReviewScenarioVersion(review){
 const thematic=thematicReviewScenarioVersion(review?.courseSessionId,review?.version)
 if(thematic)return thematic
 return clarityReleaseForReviewVersion(review?.courseSessionId,review?.version)?.scenarioVersion??null
}
// An empty or interrupted saved session still owns its original field list.
export function coachStoredScenarioVersion(protocol){
 return protocol?.courseScenarioVersion??coachReviewScenarioVersion(protocol?.courseFieldReview)??null
}
export function coachCourseReviewMatchesContract(review,contract){
 return !review||Boolean(contract.kind==='course-ready'&&review.courseSessionId===contract.courseSessionId&&
   coachReviewScenarioVersion(review)===contract.scenarioVersion)
}
export function coachStoredCourseContract(protocol,locale=protocol?.locale,template){
 return resolveSessionContract({entryKind:'course',courseSessionId:protocol?.courseSessionId,locale,template,resume:true,
   scenarioVersion:coachStoredScenarioVersion(protocol),dialogueRelease:protocol?.dialogueRelease??null})
}
// Bounded deterministic snapshot: use canonical authored labels and literal
// verified excerpts; validate the same snapshot at archive readback.
export function clarityDayOneReviewPrompt(id,rows,locale='en',clarify=false,courseSessionId='clarity_day_1',dialogueRelease,template){
 const lang=langs.includes(locale)?locale:'en',dependencies=clarityReleaseReviewOf(courseSessionId,dialogueRelease,id)||[]
 if(!dependencies.length)return null
 const known=dependencies.flatMap(key=>{
  const row=rows.find(r=>r.id===key&&r.status==='confirmed'&&typeof r.quote==='string'&&r.quote.trim())
  if(!row)return []
  if(key.startsWith('outer_')){
   const rating=clarityRatingForQuestion(key,row.quote,row.question,template)
   return rating&&rating.current!==null?[{label:row.label,value:String(rating.current)+'/10'}]:[]
  }
  return [{label:row.label,value:row.quote.replace(/\s+/gu,' ').trim()}]
 })
 if(!known.length)return null
 const short=(value,max)=>String(value).length>max?String(value).slice(0,max-1)+'…':String(value)
 const copy=({en:['Recorded life balance','Brief verified session excerpts','fields remain without verified answers','Does this reflect what you said?','Correct a recorded answer or skip the review if you prefer.'],
 ru:['Записанный баланс жизни','Краткие выдержки из проверенных итогов','пунктов без проверенных ответов','Это отражает ваши ответы?','Можно уточнить записанный ответ или пропустить сверку.'],
 es:['Equilibrio vital registrado','Extractos breves de respuestas verificadas','puntos sin respuestas verificadas','¿Esto refleja tus respuestas?','Puedes corregir una respuesta u omitir la revisión.']})[lang]
 const visible=courseSessionId==='clarity_day_1'?known:known.slice(0,14)
 const body=visible.map(row=>short(row.label,26)+': '+short(row.value,24)).join('; ')
 const head=id==='balance_review'?copy[0]:copy[1]
 const extra=visible.length<known.length?({en:' Other verified answers remain in the protocol.',ru:' Другие проверенные ответы сохранены в протоколе.',es:' Las demás respuestas verificadas permanecen en el protocolo.'})[lang]:''
 return head+': '+body+'.'+extra+' '+(dependencies.length-known.length)+' '+copy[2]+'. '+copy[3]+(clarify?' '+copy[4]:'')
}
function normalizedOwnerBatchEvent(event,turns,template,transcript){
   const b=event.binding,mixed=Object.hasOwn(b,'decisions'),source=mixed?b.sourceTurnIndex:event.turnIndex
   if(!plain(b)||Object.keys(b).length!==(mixed?6:4)||!Number.isInteger(source)||
    b.questionTurnIndex!==source+1||b.confirmationTurnIndex!==source+2)invalid()
   if(transcript){
    if(!langs.includes(b.locale)||!clarityCourseBatchReceipt(template,turns,b.locale,null,source))invalid()
   }
   const fact=courseBatchEvidence(template,turns,source,b.locale,b.decisions).find(f=>f.fieldId===event.fieldId)
   if(!fact)invalid()
   const skipped=fact.decision==='skip',corrected=fact.decision==='correct'
   if(event.status!==(skipped?'skipped_by_client':'confirmed')||event.quote!==(skipped?'':fact.reviewedValue??fact.quote)||
      event.turnIndex!==(skipped?null:corrected?b.confirmationTurnIndex:source))invalid()
   return {fieldId:event.fieldId,status:event.status,turnIndex:event.turnIndex,quote:event.quote,revision:event.revision,
    binding:{method:'owner_batch',locale:b.locale,questionTurnIndex:b.questionTurnIndex,confirmationTurnIndex:b.confirmationTurnIndex,
     ...(mixed?{sourceTurnIndex:source,decisions:b.decisions}:{})}}
}
function normalizeClarityDayOneReview(value,courseSessionId,turns,template){
 const reviewRelease=clarityReleaseForReviewVersion(courseSessionId,value?.version)
 const release=template?resolveClarityDialogueRelease(courseSessionId,template.releaseId):reviewRelease
 if(!release||release.reviewVersion!==reviewRelease?.reviewVersion)invalid()
 const transcript=isClarityTranscriptReview(courseSessionId,value?.version)
 const version=release?.scenarioVersion,reviewVersion=transcript?value.version:release?.reviewVersion
 if(!version||!plain(value)||Object.keys(value).length!==3||value.version!==reviewVersion||value.courseSessionId!==courseSessionId||
    !Array.isArray(value.events)||value.events.length>64||!Array.isArray(turns))invalid()
 const schema=l=>coachCourseProtocolSchema(courseSessionId,l,{scenarioVersion:version,dialogueRelease:release.id,template}).checkpoints
 const definitions=new Map(clarityReleaseGateFields(courseSessionId,release.id).map(row=>[row.id,row]))
 const allowed=new Set(definitions.keys()),consents=new Map()
 const accepted=new Set(),used=new Set(),active=new Map()
 const events=value.events.map((event,index)=>{
  if(!plain(event)||![5,6].includes(Object.keys(event).length)||Object.keys(event).some(k=>!['fieldId','status','turnIndex','quote','revision','binding'].includes(k))||
     !allowed.has(event.fieldId)||event.revision!==index+1||!['confirmed','skipped_by_client','not_explored'].includes(event.status))invalid()
  const id=event.fieldId,def=definitions.get(id),isConsent=def.kind==='consent',isReview=def.kind==='review'
  if(def.requiresConsent&&consents.get(def.requiresConsent)!=='accepted')invalid()
  if(event.status!=='not_explored'&&!clarityReleaseEvidenceAllowed(courseSessionId,release.id,id,key=>active.get(key)))invalid()
  if(event.status==='confirmed'&&release.scenarioVersion===BASIC_GOAL_MEASURED_VERSION&&!basicGoalMetricCanRecord(id,key=>active.get(key)))invalid()
  if(!isReview&&[...definitions.values()].some(r=>r.kind==='review'&&accepted.has(r.id)&&(isConsent||r.reviewOf.includes(id))))invalid()
  if(event.binding?.method==='owner_batch'){
   if(accepted.has(id)||def.kind!=='text'||def.requiresConsent)invalid()
   const verified=normalizedOwnerBatchEvent(event,turns,template,transcript)
   accepted.add(id)
   if(verified.status==='confirmed')active.set(id,verified)
   return verified
  }
  if(event.status!=='confirmed'){
   if(event.turnIndex!==null||event.quote!==''||Object.hasOwn(event,'binding')||(isConsent&&event.status==='skipped_by_client'))invalid()
   if(event.status==='not_explored'){
    if(!accepted.has(id)||[...accepted].some(key=>clarityReleaseEvidenceSource(courseSessionId,release.id,key)===id))invalid()
    accepted.delete(id);active.delete(id)
    if(isConsent){if([...accepted].some(key=>definitions.get(key)?.requiresConsent===id))invalid();consents.delete(id)}
   }else{
    if(accepted.has(id))invalid()
    accepted.add(id)
   }
   return {fieldId:id,status:event.status,turnIndex:null,quote:'',revision:index+1}
  }
  const b=event.binding,n=event.turnIndex,q=turns[n-1],a=turns[n]
  if(transcript&&(!q?.visitId||q.visitId!==a?.visitId||q.coachId!==a?.coachId||n===turns.length-1))invalid()
  if(accepted.has(id)||!Number.isInteger(n)||n<1||used.has(n)||!plain(b)||Object.keys(b).length!==2||b.questionTurnIndex!==n-1||
     q?.role!=='assistant'||q.interrupted===true||a?.role!=='user'||a.interim===true||a.unanswered===true||a.recognitionUncertain===true||
     typeof a.content!=='string'||typeof event.quote!=='string'||a.content.trim()!==event.quote)invalid()
  const matches=langs.filter(l=>{
   if(!isReview)return checkpointQuestionMatches(schema(l).find(r=>r.id===id),l,q.content)
   const rows=[...active.values()].map(r=>({id:r.fieldId,label:schema(l).find(f=>f.id===r.fieldId)?.label||r.fieldId,status:'confirmed',quote:r.quote,question:turns[r.binding.questionTurnIndex]?.content}))
   return [clarityDayOneReviewPrompt(id,rows,l,false,courseSessionId,release.id,template),clarityDayOneReviewPrompt(id,rows,l,true,courseSessionId,release.id,template)].includes(q.content)
  })
  if(!matches.length)invalid()
  let binding
  if(isReview){
   if(b.review!=='accepted'||protocolAnswerClass(event.quote)!=='affirm')invalid()
   binding={questionTurnIndex:n-1,review:'accepted'}
  }else if(isConsent){
   const decision=coachMethodConsentDecision(event.quote)
   if(!decision||b.decision!==decision)invalid()
   consents.set(id,decision)
   binding={questionTurnIndex:n-1,decision}
  }else{
   const echo=turns[n+1],confirm=turns[n+2]
   if(transcript&&(n+2===turns.length-1||echo?.visitId!==q.visitId||confirm?.visitId!==q.visitId||echo?.coachId!==q.coachId||confirm?.coachId!==q.coachId))invalid()
   if(protocolAnswerClass(event.quote)!=='candidate'||checkpointLiveAnswerMismatch(id,event.quote,q.content,template)||
      b.confirmationTurnIndex!==n+2||echo?.role!=='assistant'||echo.interrupted===true||
      confirm?.role!=='user'||confirm.unanswered===true||confirm.interim===true||confirm.recognitionUncertain===true||protocolAnswerClass(confirm.content)!=='affirm'||
      !matches.some(l=>checkpointConfirmationMatches(schema(l).find(r=>r.id===id),q.content,event.quote,l,echo.content)))invalid()
   binding={questionTurnIndex:n-1,confirmationTurnIndex:n+2}
  }
  used.add(n);accepted.add(id)
  const verified={fieldId:id,status:'confirmed',turnIndex:n,quote:event.quote,revision:index+1,binding}
  active.set(id,verified);return verified
 })
 return {version:reviewVersion,courseSessionId,events}
}

// Reconstruct only exact question/answer sequences from a bound relay visit.
 // The owner-scoped server separately validates the visit binding and archive.
 // A transcript review is not a server-issued form receipt or practice authority.
export function deriveClarityRelayReview(courseSessionId,turns,afterIndex=-1,dialogueRelease,template){
 const release=clarityPlaybackRelease(courseSessionId,dialogueRelease)
 if(!release||!Array.isArray(turns)||!Number.isInteger(afterIndex))return null
 const reviewVersion=release.reviewVersion+'-transcript'
 const schemas=langs.map(locale=>({locale,fields:coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion:release.scenarioVersion,dialogueRelease:release.id,template})?.checkpoints}))
 if(schemas.some(row=>!row.fields))return null
 const defs=clarityReleaseGateFields(courseSessionId,release.id),byId=new Map(defs.map(f=>[f.id,f]))
 let review={version:reviewVersion,courseSessionId,events:[]}
 const sameVisit=(...list)=>list.every(t=>t?.visitId&&t.visitId===list[0]?.visitId&&t.coachId===list[0]?.coachId)
 const openEvent=(fieldId,revision)=>({fieldId,status:'not_explored',quote:'',turnIndex:null,revision})
 for(let q=Math.max(0,afterIndex+1);q<turns.length-2;q++){
  const question=turns[q],answer=turns[q+1]
  if(question?.role!=='assistant'||question.interrupted===true||answer?.role!=='user'||answer.unanswered||answer.interim||answer.recognitionUncertain===true||typeof answer.content!=='string'||!sameVisit(question,answer))continue
  const active=new Map(review.events.map(e=>[e.fieldId,e]))
  const locale=langs.find(lang=>turns[q+2]?.content?.startsWith(courseBatchCopy(lang).prompt+'\n'))
  const batch=locale&&clarityCourseBatchReceipt(template,turns,locale,review,q+1)
  if(batch){
   const events=batch.fields.map((field,i)=>{
    const choice=batch.decisions?.[i],skipped=choice?.decision==='skip',corrected=choice?.decision==='correct'
    return {fieldId:field.fieldId,status:skipped?'skipped_by_client':'confirmed',
     turnIndex:skipped?null:corrected?q+3:q+1,quote:skipped?'':choice?.value??field.quote,revision:review.events.length+i+1,
     binding:{method:'owner_batch',locale,questionTurnIndex:q+2,confirmationTurnIndex:q+3,...(batch.decisions?{sourceTurnIndex:q+1,decisions:batch.decisions}:{})}}
   })
   try{review=normalizeClarityDayOneReview({...review,events:[...review.events,...events]},courseSessionId,turns,template)}catch{/* An invalid mixed review leaves every candidate unresolved. */}
   continue
  }
  const rows=locale=>[...active.values()].filter(r=>r.status==='confirmed').map(r=>({id:r.fieldId,status:r.status,quote:r.quote,label:schemas.find(s=>s.locale===locale).fields.find(f=>f.id===r.fieldId)?.label||r.fieldId,question:turns[r.binding.questionTurnIndex]?.content}))
  const matched=defs.filter(def=>schemas.some(({locale,fields})=>def.kind==='review'?[clarityDayOneReviewPrompt(def.id,rows(locale),locale,false,courseSessionId,release.id,template),clarityDayOneReviewPrompt(def.id,rows(locale),locale,true,courseSessionId,release.id,template)].includes(question.content):checkpointQuestionMatches(fields.find(f=>f.id===def.id),locale,question.content)))
  if(matched.length!==1)continue
  const def=matched[0],quote=answer.content.trim()
  let binding
  if(def.kind==='consent'){
   const decision=coachMethodConsentDecision(quote);if(!decision)continue
   binding={questionTurnIndex:q,decision}
  }else if(def.kind==='review'){
   if(protocolAnswerClass(quote)!=='affirm')continue
   binding={questionTurnIndex:q,review:'accepted'}
  }else{
   const echo=turns[q+2],confirm=turns[q+3]
   if(q+3>=turns.length-1||echo?.role!=='assistant'||echo.interrupted||confirm?.role!=='user'||confirm.unanswered||confirm.interim||confirm.recognitionUncertain===true||!sameVisit(question,answer,echo,confirm)||protocolAnswerClass(confirm.content)!=='affirm')continue
   if(!schemas.some(({locale,fields})=>{const f=fields.find(x=>x.id===def.id);return checkpointQuestionMatches(f,locale,question.content)&&checkpointConfirmationMatches(f,question.content,quote,locale,echo.content)}))continue
   binding={questionTurnIndex:q,confirmationTurnIndex:q+3}
  }
  const prior=active.get(def.id)
  if(prior?.status==='confirmed'&&prior.quote===quote&&prior.binding?.decision===binding.decision)continue
  // A later exact correction reopens dependent summaries, consent-gated
  // fields and evidence-dependent fields before replacing the old answer.
  const reopen=new Set()
  if(prior?.status==='confirmed'){
   reopen.add(def.id)
   let changed=true
   while(changed){
    changed=false
    for(const [id,event] of active){
     const f=byId.get(id)
     if(event.status!=='confirmed'||reopen.has(id)||!f)continue
     if(f.requiresConsent&&reopen.has(f.requiresConsent)||reopen.has(clarityReleaseEvidenceSource(courseSessionId,release.id,id))||f.kind==='review'&&(f.reviewOf.some(key=>reopen.has(key))||[...reopen].some(key=>byId.get(key)?.kind==='consent'))){reopen.add(id);changed=true}
    }
   }
  }
  const events=[...review.events]
  for(const id of [...active.values()].reverse().filter(e=>reopen.has(e.fieldId)).map(e=>e.fieldId))events.push(openEvent(id,events.length+1))
  events.push({fieldId:def.id,status:'confirmed',turnIndex:q+1,quote,revision:events.length+1,binding})
  if(events.length>64)break
  try{review=normalizeClarityDayOneReview({...review,events},courseSessionId,turns,template)}catch{/* missing consent, wrong answer, or unresolved evidence stays open */}
 }
 return review
}
export function normalizeCoachCourseFieldReview(value,courseSessionId,turns,template){
 if(value===undefined||value===null)return null
 if(courseSessionId===SAFE_PLACE_ID)return normalizeSafePlaceReview(value,turns)
 if(getScenarioModule(courseSessionId))return getScenarioModuleReview(courseSessionId).normalize(value,turns)
 if(clarityReleaseForReviewVersion(courseSessionId,value?.version))return normalizeClarityDayOneReview(value,courseSessionId,turns,template)
 const transcript=value?.version===THEMATIC_TRANSCRIPT_REVIEW_VERSION
 const scenarioVersion=thematicReviewScenarioVersion(courseSessionId,value?.version)
 const expanded=Boolean(scenarioVersion)
 if((businessDaybookCoachSession(courseSessionId)||goalV2TopicById(courseSessionId)||standardScenarioTopic(courseSessionId))&&!expanded)invalid()
 const schema=coachCourseProtocolSchema(courseSessionId,'en',{includeLegacy:true,scenarioVersion,template})
 if(!schema||!plain(value)||Object.keys(value).length!==3||
    value.version!==(expanded?(transcript?THEMATIC_TRANSCRIPT_REVIEW_VERSION:THEMATIC_EXPANDED_REVIEW_VERSION):COACH_COURSE_FIELD_REVIEW_VERSION)||value.courseSessionId!==courseSessionId||
    !Array.isArray(value.events)||value.events.length<(expanded?0:1)||value.events.length>64)invalid()
 const allowed=new Set(schema.checkpoints.map(row=>row.id))
 const lastG1Question=new Map()
 const events=value.events.map((event,index)=>{
  if(!plain(event)||!([5,6].includes(Object.keys(event).length))||Object.keys(event).some(k=>!['fieldId','status','turnIndex','quote','revision','binding'].includes(k))||!allowed.has(event.fieldId)||
     event.revision!==index+1||!['confirmed','skipped_by_client','not_explored'].includes(event.status))invalid()
  if(transcript&&scenarioVersion===GOAL_FIRST_VERSION){
   const q=event.binding?.questionTurnIndex
   if(!Number.isInteger(q)||q<=(lastG1Question.get(event.fieldId)??-1))invalid()
   lastG1Question.set(event.fieldId,q)
  }
  if(transcript&&scenarioVersion===GOAL_FIRST_VERSION&&event.status==='skipped_by_client'){
   const binding=event.binding,q=binding?.questionTurnIndex,n=binding?.skipTurnIndex
   if(!plain(binding)||Object.keys(binding).length!==2||!Number.isInteger(q)||q<0||n!==q+1||
      event.turnIndex!==null||event.quote!==''||turns[q]?.role!=='assistant'||turns[q].interrupted===true||
      turns[n]?.role!=='user'||turns[n].unanswered===true||turns[n].interim===true||turns[n].recognitionUncertain===true||
      protocolAnswerClass(turns[n].content)!=='skip'||turns[n+1]?.role!=='assistant')invalid()
   if(!langs.some(lang=>{
    const field=coachCourseProtocolSchema(courseSessionId,lang,{scenarioVersion,template}).checkpoints.find(row=>row.id===event.fieldId)
    return checkpointQuestionMatches(field,lang,turns[q].content)
   }))invalid()
   return {fieldId:event.fieldId,status:'skipped_by_client',turnIndex:null,quote:'',revision:index+1,binding:{questionTurnIndex:q,skipTurnIndex:n}}
  }
  if(event.binding?.method==='owner_batch'){
   if(transcript)invalid()
   return normalizedOwnerBatchEvent(event,turns,template,false)
  }
  if(transcript&&(event.status!=='confirmed'||event.binding?.confirmationTurnIndex===turns.length-1))invalid()
  if(event.status==='confirmed'){
   if(turns[event.turnIndex]?.recognitionUncertain===true)invalid()
   if(expanded&&(!event.binding||turns[event.turnIndex]?.unanswered===true||turns[event.turnIndex]?.interim===true))invalid()
   if(!Number.isInteger(event.turnIndex)||event.turnIndex<0||
     turns[event.turnIndex]?.role!=='user'||!(eligibleQuote(event.quote,true)||eligibleShortGuidedQuote(event.quote)||isTarotRequestQuestion(event.fieldId,event.quote))||
     turns[event.turnIndex].content.trim()!==event.quote||
     (clarityRatingDefinition(event.fieldId)&&!coachCourseFieldReviewQuotes(courseSessionId,event.fieldId,turns).some(q=>q.turnIndex===event.turnIndex&&q.quote===event.quote)))invalid()
  }else if(event.turnIndex!==null||event.quote!=='')invalid()
  let binding
  if(Object.hasOwn(event,'binding')){
   const b=event.binding
   if(event.status!=='confirmed'||!plain(b)||Object.keys(b).length!==2||
      b.questionTurnIndex!==event.turnIndex-1||b.confirmationTurnIndex!==event.turnIndex+2||
      b.questionTurnIndex<0)invalid()
   const question=turns[b.questionTurnIndex],echo=turns[event.turnIndex+1],confirmation=turns[b.confirmationTurnIndex]
   if(question?.role!=='assistant'||question.interrupted===true||echo?.role!=='assistant'||echo.interrupted===true||
      confirmation?.role!=='user'||confirmation.recognitionUncertain===true||(expanded&&(confirmation.unanswered===true||confirmation.interim===true))||protocolAnswerClass(confirmation.content)!=='affirm'||
      checkpointAnswerMismatch(event.fieldId,event.quote))invalid()
   const schemas=langs.map(lang=>({lang,fields:coachCourseProtocolSchema(courseSessionId,lang,{includeLegacy:true,scenarioVersion,template}).checkpoints}))
   if(transcript&&scenarioVersion===THEMATIC_EXPANDED_VERSION){
    if(question.interim===true||question.unanswered===true||
       question.recognitionUncertain===true||echo.interim===true||echo.unanswered===true||echo.recognitionUncertain===true)invalid()
    const matched=schemas.flatMap(({lang,fields})=>fields.flatMap(row=>{
     const canonical=checkpointQuestionMatches(row,lang,question.content)?question.content:checkpointConfirmedTranscriptQuestion(row,lang,question.content)
     return canonical===null?[]:[{row,lang,canonical}]
    }))
    if(new Set(matched.map(({row})=>row.id)).size!==1||!matched.some(({row,lang,canonical})=>
     row.id===event.fieldId&&checkpointConfirmationMatches(row,canonical,event.quote,lang,echo.content)))invalid()
   }else if(!schemas.some(({lang,fields})=>{
    const row=fields.find(x=>x.id===event.fieldId)
    return checkpointQuestionMatches(row,lang,question.content)&&checkpointConfirmationMatches(row,question.content,event.quote,lang,echo.content)
   }))invalid()
   // Transcript linkage is not standalone server provenance; server-issued
   // gates additionally match the entire encrypted draft during promotion.
   binding={questionTurnIndex:b.questionTurnIndex,confirmationTurnIndex:b.confirmationTurnIndex}
  }
  return {fieldId:event.fieldId,status:event.status,turnIndex:event.turnIndex,quote:event.quote,revision:index+1,...(binding?{binding}:{})}
 })
 return {version:expanded?(transcript?THEMATIC_TRANSCRIPT_REVIEW_VERSION:THEMATIC_EXPANDED_REVIEW_VERSION):COACH_COURSE_FIELD_REVIEW_VERSION,courseSessionId,events}
}
export function appendCoachCourseFieldReview(value,courseSessionId,turns,fieldId,choice){
 const previous=normalizeCoachCourseFieldReview(value,courseSessionId,turns)
 if(coachReviewScenarioVersion(previous))invalid() // corrections must use the versioned gate
 const events=previous?.events||[]
 const match=typeof choice==='string'&&/^turn:(0|[1-9]\d*)$/u.exec(choice)
 const source=match?coachCourseFieldReviewQuotes(courseSessionId,fieldId,turns).find(row=>row.turnIndex===Number(match[1])):null
 if(match&&!source)invalid()
 if(!source&&!['open','skip'].includes(choice))invalid()
 const event={fieldId,status:source?'confirmed':choice==='skip'?'skipped_by_client':'not_explored',
   turnIndex:source?.turnIndex??null,quote:source?.quote??'',revision:events.length+1}
 const last=events.findLast(row=>row.fieldId===fieldId)
 if(last&&last.status===event.status&&last.turnIndex===event.turnIndex)return previous
 return normalizeCoachCourseFieldReview({version:COACH_COURSE_FIELD_REVIEW_VERSION,courseSessionId,events:[...events,event]},courseSessionId,turns)
}
// S00 can project an unspoken next question after an acknowledged terminal batch.
export function nextClarityQuestionAfterBatch(template,review,rows,turns,locale){
 if(!template?.releaseId||turns.at(-1)?.role!=='user'||!review?.events?.some(event=>
   event.binding?.method==='owner_batch'&&event.binding.confirmationTurnIndex===turns.length-1))return null
 const byId=new Map(rows.map(row=>[row.id,row]))
 const fields=clarityReleaseGateFields(template.sessionId,template.releaseId)
 const next=fields?.find(field=>{
  const row=byId.get(field.id)
  if(!row||row.status==='confirmed'||row.status==='skipped_by_client')return false
  // The measured edition's timed Director, not a batch-review receipt, owns the after window.
  if(template.schemaVersion===BASIC_GOAL_MEASURED_VERSION&&isBasicGoalMetric(field.id)&&(field.id.endsWith('_after')||!basicGoalMetricCanRecord(field.id,id=>byId.get(id))))return false
  if(field.requiresConsent&&byId.get(field.requiresConsent)?.methodDecision!=='accepted')return false
  if(field.kind==='review'&&!field.reviewOf.some(id=>byId.get(id)?.status==='confirmed'))return false
  return clarityReleaseEvidenceAllowed(template.sessionId,template.releaseId,field.id,id=>byId.get(id))
 })
 if(!next)return null
 const field=template.fields.find(row=>row.id===next.id)
 const text=next.kind==='review'?clarityDayOneReviewPrompt(next.id,rows,locale,false,template.sessionId,template.releaseId,template):field?.question[locale]
 return text?{fieldId:next.id,questionId:field.questionId,text}:null
}
function ownerBatchRow(base,selected,turns){
    const decision=selected.binding.decisions?.find(f=>f.fieldId===base.id)?.decision||'confirm'
    return {...base,status:selected.status,quote:selected.quote,turnIndex:selected.turnIndex,
     source:decision==='skip'?'client_selected_skip':'client_reviewed_quote',reviewOrigin:'owner_batch',reviewDecision:decision,
     sourceTurnIndex:selected.binding.sourceTurnIndex??selected.turnIndex,questionTurnIndex:selected.binding.questionTurnIndex,
     confirmationTurnIndex:selected.binding.confirmationTurnIndex,confirmationQuote:turns[selected.binding.confirmationTurnIndex].content}
   }
function clarityDayOneProtocolRows(courseSessionId,turns,review,locale,scenarioVersion,dialogueRelease,template){
 const schema=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion,dialogueRelease,template})
 if(!schema)invalid()
 const normalized=normalizeCoachCourseFieldReview(review,courseSessionId,turns,template)
 if(normalized&&coachReviewScenarioVersion(normalized)!==scenarioVersion)invalid()
 return schema.checkpoints.map(row=>{
  const event=normalized?.events.findLast(e=>e.fieldId===row.id)
  const base={id:row.id,label:row.label,question:row.question,status:'not_explored',quote:'',turnIndex:null,questionTurnIndex:null,source:null,revision:event?.revision??null,
   progressStage:row.progressStage,scenarioVersion,...(courseSessionId!=='clarity_day_1'?{kind:row.kind,priority:row.priority,homeworkEligible:row.homeworkEligible,...(row.requiresConsent?{requiresConsent:row.requiresConsent}:{})}:{}),...(row.requiresSeparateReview?{requiresSeparateReview:true}:{})}
  if(event?.binding?.method==='owner_batch')return ownerBatchRow(base,event,turns)
  if(event?.status==='skipped_by_client')return {...base,status:'skipped_by_client',source:'client_selected_skip'}
  if(event?.status==='not_explored')return {...base,source:'client_selected_open'}
  if(event?.status!=='confirmed')return base
  const b=event.binding
  const rating=clarityRatingDefinition(row.id)?clarityRatingForQuestion(row.id,event.quote,turns[b.questionTurnIndex].content,template):null
  return {...base,status:'confirmed',quote:event.quote,turnIndex:event.turnIndex,source:'client_reviewed_quote',...(isClarityTranscriptReview(courseSessionId,normalized.version)?{reviewOrigin:'relay_transcript'}:{}),...(rating?{current:rating.current,desired:rating.desired}:{}),
   question:turns[b.questionTurnIndex].content,questionTurnIndex:b.questionTurnIndex,...(turns[event.turnIndex]?.coachId?{coachId:turns[event.turnIndex].coachId,visitId:turns[event.turnIndex].visitId}:{}),
   ...(b.decision?{methodDecision:b.decision}:b.review?{reviewDecision:b.review}:{confirmationTurnIndex:b.confirmationTurnIndex,confirmationQuote:turns[b.confirmationTurnIndex].content})}
 })
}

// A server-issued expanded gate must read back its exact plan and review version.
export function coachExpandedGateReadbackMatches(courseSessionId,locale,turns,step,template){
 if(!step||!Array.isArray(turns))return false
 const version=step.scenarioVersion||null
 const expected=thematicScenarioVersion(courseSessionId)
 if(!expected)return !thematicReviewScenarioVersion(step.review?.courseSessionId,step.review?.version)&&(!version||Boolean(clarityReleaseForScenarioVersion(courseSessionId,version)))
 if(!version)return !coachReviewScenarioVersion(step.review)
 if(version!==expected)return false
 try{
  const review=normalizeCoachCourseFieldReview(step.review,courseSessionId,turns,template)
  const schema=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion:version,template})
  if(!schema||review?.version!==THEMATIC_EXPANDED_REVIEW_VERSION||coachReviewScenarioVersion(review)!==version||step.total!==schema.checkpoints.length||!Number.isInteger(step.acceptedCount)||step.acceptedCount<0||step.acceptedCount>step.total)return false
  const latest=new Map(review.events.map(e=>[e.fieldId,e]))
  if([...latest.values()].filter(e=>e.status==='confirmed'||e.status==='skipped_by_client').length!==step.acceptedCount)return false
  const q=step.prompt
  if(q!==null){
   if(step.paused||step.completed||!schema.checkpoints.some(f=>f.id===q?.fieldId)||!Number.isInteger(q.turnIndex)||q.turnIndex!==turns.length-1||turns[q.turnIndex]?.role!=='assistant'||turns[q.turnIndex].content!==q.text)return false
  }else if(!step.paused&&(!step.completed||step.acceptedCount!==step.total))return false
  return true
 }catch{return false}
}
export function coachCourseProtocolRows(courseSessionId,turns=[],review=null,locale='en',{scenarioVersion=coachReviewScenarioVersion(review)||((businessDaybookCoachSession(courseSessionId)||goalV2TopicById(courseSessionId)||standardScenarioTopic(courseSessionId))?THEMATIC_EXPANDED_VERSION:null),dialogueRelease,template}={}){
 const expanded=scenarioVersion!==null&&scenarioVersion===thematicScenarioVersion(courseSessionId)
 if(scenarioVersion!==null&&!expanded)return clarityDayOneProtocolRows(courseSessionId,turns,review,locale,scenarioVersion,dialogueRelease,template)
 const schema=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion,dialogueRelease,template})
 if(!schema)return []
 const normalized=normalizeCoachCourseFieldReview(review,courseSessionId,turns,template)
 if(normalized&&coachReviewScenarioVersion(normalized)!==scenarioVersion)invalid()
 const legacy=expanded?[]:coachCourseProtocolSchema(courseSessionId,locale,{includeLegacy:true}).checkpoints.filter(row=>row.archived&&normalized?.events.some(event=>event.fieldId===row.id))
 const checklist=coachInformationChecklist(turns)
 return [...schema.checkpoints,...legacy].map(row=>{
   const eligible=coachCourseFieldReviewQuotes(courseSessionId,row.id,turns)
   const selected=normalized?.events.findLast(event=>event.fieldId===row.id)
   const base={id:row.id,label:row.label,question:row.question,status:'not_explored',quote:'',turnIndex:null,questionTurnIndex:null,source:null,revision:selected?.revision??null,...(row.progressStage?{progressStage:row.progressStage}:{}),...(expanded?{scenarioVersion}:{}),...(row.archived?{archived:true}:{})}
   if(selected?.binding?.method==='owner_batch')return ownerBatchRow(base,selected,turns)
   if(selected?.status==='confirmed')return {...base,status:'confirmed',quote:selected.quote,turnIndex:selected.turnIndex,source:'client_reviewed_quote',...(getScenarioModule(courseSessionId)&&row.kind==='consent'?{methodDecision:coachMethodConsentDecision(selected.quote)}:{}),...(clarityRatingDefinition(row.id)?{question:turns[selected.turnIndex-1].content,questionTurnIndex:selected.turnIndex-1}:{}),...(selected.binding?{question:turns[selected.binding.questionTurnIndex].content,questionTurnIndex:selected.binding.questionTurnIndex,confirmationTurnIndex:selected.binding.confirmationTurnIndex,confirmationQuote:turns[selected.binding.confirmationTurnIndex].content}:{})}
   if(selected?.status==='skipped_by_client')return {...base,status:'skipped_by_client',source:'client_selected_skip'}
   if(selected?.status==='not_explored')return {...base,source:'client_selected_open'}
   if(courseSessionId===SAFE_PLACE_ID||getScenarioModule(courseSessionId))return base // no inferred candidates in a reviewed local form
   // Exact visible prompt + adjacent eligible client utterance is useful but
   // cannot prove the Director issued it, it was heard, or the answer is final.
   const exact=eligible.findLast(answer=>{
     const prompt=turns[answer.turnIndex-1]
     if(scenarioVersion===GOAL_FIRST_VERSION&&(turns[answer.turnIndex].interim===true||protocolAnswerClass(answer.quote)==='skip'))return false
     return prompt?.role==='assistant'&&prompt.interrupted!==true&&!checkpointAnswerMismatch(row.id,answer.quote)&&langs.some(l=>checkpointQuestionMatches(coachCourseProtocolSchema(courseSessionId,l,{includeLegacy:true,scenarioVersion}).checkpoints.find(x=>x.id===row.id),l,prompt.content.trim()))
   })
   if(exact)return {...base,status:'needs_confirmation',quote:exact.quote,turnIndex:exact.turnIndex,questionTurnIndex:exact.turnIndex-1,source:'visible_prompt_candidate'}
   if(expanded)return base
   const cue=checklist.find(x=>x.key===fallbackKeys[row.id])?.quote
   const lexical=cue?eligible.findLast(answer=>answer.quote.startsWith(cue)):null
   return lexical&&!checkpointAnswerMismatch(row.id,lexical.quote)?{...base,status:'needs_confirmation',quote:lexical.quote,turnIndex:lexical.turnIndex,source:'lexical_candidate'}:base
 })
}
export function coachCourseProtocolOverview(courseSessionId,title,locale='en',turns=[],review=null,{scenarioVersion=coachReviewScenarioVersion(review),dialogueRelease,template}={}){
 const schema=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion,dialogueRelease,template})
 if(!schema)return ''
 const lang=langs.includes(locale)?locale:'en'
 const copy={
  en:{title:'Session checkpoints',not_explored:'No question-bound answer verified in this record',needs_confirmation:'Needs confirmation · candidate',confirmed:'Client-reviewed quote (not server-issued question proof)',skipped_by_client:'Skipped by client',source:'Client turn'},
  ru:{title:'Контрольные пункты сессии',not_explored:'В этой записи нет проверенного ответа на данный вопрос',needs_confirmation:'Требует уточнения · предварительно',confirmed:'Цитата подтверждена клиентом (не доказательство серверного вопроса)',skipped_by_client:'Пропущено клиентом',source:'Реплика клиента'},
  es:{title:'Puntos de la sesión',not_explored:'No hay una respuesta vinculada a esta pregunta y verificada en el registro',needs_confirmation:'Requiere confirmación · provisional',confirmed:'Cita revisada por el cliente (no prueba de pregunta del servidor)',skipped_by_client:'Omitido por el cliente',source:'Turno del cliente'}
 }[lang]
 return [copy.title+' · '+title,...coachCourseProtocolRows(courseSessionId,turns,review,lang,{scenarioVersion,dialogueRelease,template}).map(row=>
  row.label+': '+copy[row.status]+(row.confirmationTurnIndex!=null||row.reviewDecision?' — '+row.question:'')+(row.quote?' — “'+row.quote+'” ('+copy.source+' '+(row.turnIndex+1)+')':''))].join('\n')
}

// This is an application transport boundary, not a statement that the answers are true.
export function coachCourseGateHandoffRequired({enabled,autosave,courseSessionId,locale,opening}={}){
 return Boolean(enabled===true&&autosave===true&&opening?.completed===true&&opening.declined!==true&&
  ['goal','challenge','self_exploration'].includes(opening.answers?.focus?.kind)&&coachCourseProtocolSchema(courseSessionId,locale))
}
