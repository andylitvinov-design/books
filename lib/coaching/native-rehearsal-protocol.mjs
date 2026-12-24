import {attunedExpressProtocolIdentity} from './express-relax-protocol-identity.mjs'
import {attunedRelaxJournal} from './native-relax-attuned-journal.mjs'
import {isAttunedRelaxRatingRelease,attunedNeutralField} from './express-relax-private-rating.mjs'
import {attunedDraftChoice,nativeAttunedRelaxCaptureInstruction,nativeAttunedReadSnapshot,nativeAttunedRelaxProtocolFields,nativeAttunedRelaxScenario} from './native-relax-attuned-capture.mjs'
import {isDeepRestRelease} from './express-deep-rest.mjs'
import {nativeCoachingFieldRequired} from './coach-dialogue-mode.mjs'
import {nativeConsentCaptionSpec} from './native-consent-caption.mjs'
// Public fictional practice only. Browser captions are untrusted candidates,
// never verified personal facts, clinical results, course credit or consent.
import {ANTI_STRESS_SESSION_IDS} from './coach-program-mode.mjs'
import {suspectSpokenLanguage} from './coach-speech-evidence.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,MY_GROUND_TEMPLATE_VERSION,antiStressScenario,antiStressMiniScenario} from './anti-stress-course.mjs'
import {resolveClarityDialogueRelease} from './clarity-scenario-releases.mjs'
import {clarityReleaseScenario} from './clarity-scenario-releases-content.mjs'
import {createAntiStressObservedTranscript} from './anti-stress-observed-transcript.mjs'
import {antiStressGuidedVoicePlan,antiStressGuidedVoiceStage} from './anti-stress-guided-voice.mjs'
import {protocolAnswerClass,validateCoachProtocolFieldAnswer} from './coach-protocol-validation-gate.mjs'
import {checkpointLiveAnswerMismatch} from './coach-course-question-binding.mjs'
import {clarityIsMetric} from './clarity-course-scenarios.mjs'
import {clarityRatingDefinition} from './clarity-session-fields.mjs'
import {dialogueRepairReason,dialogueRepairPrefix,protocolFieldRepairReason} from './coach-dialogue-clarification.mjs'
import {advanceCoachConversationNeeds} from './coach-conversation-needs.mjs'
import {createNativeRelaxProtocolReview} from './native-relax-protocol-review.mjs'
import {createNativeRelaxRuntimeCapture,nativeRelaxDraftChoice} from './native-relax-capture-runtime.mjs'
import {relaxChatPreferenceSpec,relaxChatFlowInstruction,relaxChatPreferenceJournal} from './relax-chat-preferences.mjs'
import {relaxChatPreferenceFields as deepRestFields,relaxChatFlowInstruction as deepRestFlow,relaxChatPreferenceJournal as deepRestJournal} from './relax-chat-preferences-v20261208.mjs'
import {validNativeResumeCoach,genericNativeResumeSpec,validNativeCursor,nativeResumeIndex,nativeGenericTags,nativeCheckpointStage,nativeResumeReadyReply,nativeResumeDeclined,normalizeNativeProgressSnapshot} from './native-session-continuity.mjs'
import {expressRelaxResumeReadiness} from './express-relax-resume.mjs'
import {nativeMiniScenarioSupported} from './express-relax-protocol-identity.mjs'
import {relaxChatFlowInstruction as previousRelaxChatFlowInstruction} from './relax-chat-preferences-v20261206.mjs'
import {resolveExpressScenarioRelease,expressScenarioReleaseLine,ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE,TRUST_FIRST_EXPRESS_SCENARIO_RELEASE} from './express-scenario-releases.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION,NATIVE_ATTUNED_CLARITY_TAG,compileNativeAttunedClaritySpec,createNativeAttunedOpeningGate,nativeAttunedClarityQuestion} from './native-attuned-clarity.mjs'

const match=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/[«»“”"']/gu,'').replace(/[.,:;!?…]+/gu,' ').replace(/\s+/gu,' ').trim():''
const invalid=()=>{throw Error('NATIVE_REHEARSAL_PROTOCOL_INVALID')}
// Public nonpersonal rehearsals have their own established sample questions;
// never silently switch them when the private live protocol is published.
export const NATIVE_CLARITY_REHEARSAL_RELEASE='clarity-20261130-timing'
const excluded=new Set(['name','goal_status','balance_review','reviewed_summary'])
// Natural, explicitly nonpersonal sample questions for the short Relax Chat.
 // Ordinary live check-in questions deliberately do not match these sample fields.
const miniSampleQuestions={
 stress_before:['What tension rating from 0 to 10 could we use for a sample?','Какую оценку напряжения от 0 до 10 можно взять для примера?'],
 early_signal:['What is a common early sign of tension?','По каким общим признакам можно заметить начало напряжения?'],
 support_need:['What kind of support could be helpful in that situation?','Какая поддержка могла бы помочь в такой ситуации?'],
 ground_anchor:['Which neutral anchor could someone try: a chair, the floor, or the surroundings?','Какую нейтральную опору можно попробовать: стул, пол или что-то вокруг?'],
 resource_images:['What neutral image or nonvisual anchor could be useful?','Какой нейтральный образ или невизуальная опора могли бы помочь?'],
 resource_kind:['Is that an image or a nonvisual anchor?','Это образ или невизуальная опора?'],
 resource_selected:['Which of these resources could be chosen?','Какой из этих ресурсов можно выбрать?'],
 resource_details:['Which neutral detail could make that resource easier to notice?','Какая нейтральная деталь помогла бы заметить эту опору?'],
 resource_quality:['What supportive quality might that resource represent?','Какое поддерживающее качество может символизировать эта опора?'],
 resource_phrase:['What short supportive phrase could go with it?','Какая короткая поддерживающая фраза могла бы подойти?'],
 practice_status:['Would the sample practice be tried, adapted, stopped or skipped?','Как в этом примере можно поступить с практикой: попробовать, изменить, остановить или пропустить?'],
 resource_response:['What response could occur: comfortable, neutral, uncomfortable, or not tried?','Какой отклик возможен: комфортный, нейтральный, некомфортный или практика не опробована?'],
 ground_observation:['What might someone notice during a gentle grounding exercise?','Что можно заметить во время мягкого упражнения на опору?'],
 stress_after:['What tension rating from 0 to 10 could complete the sample?','Какой оценкой напряжения от 0 до 10 можно завершить пример?'],
 ground_when:['When could a simple grounding exercise be useful in general?','Когда вообще может пригодиться простое упражнение на опору?'],
 skill_confidence:['What confidence rating from 0 to 10 could we use for this sample skill?','Какую оценку уверенности в этом навыке от 0 до 10 можно взять для примера?']
}
// Spoken sample questions are separate from the canonical private template.
// Keep the third-person scope in the question itself rather than a repetitive disclaimer.
const claritySampleQuestions={
 situation:['What is happening in the participant’s life that they would like to understand better?','В чём участнику сейчас хотелось бы разобраться?'],
 feelings:['How does the participant feel in that situation?','Как участник чувствует себя в этой ситуации?'],
 impact:['How does this affect the participant’s everyday life?','Как это отражается на повседневной жизни участника?'],
 priority:['Which area of life deserves more attention in this case?','Какой сфере жизни в этой ситуации особенно нужно внимание?'],
 needs:['What might the participant need more of?','Чего участнику особенно не хватает?'],
 why:['What would that change for the participant?','Что это могло бы изменить для участника?'],
 resources:['What or who could support the participant?','Что или кто мог бы сейчас поддержать участника?'],
 next:['What small step could the participant choose?','Какой небольшой шаг мог бы выбрать участник?'],
 learning:['What became a little clearer for the participant?','Что участнику стало немного яснее?'],
 review_homework:['What might the participant have tried since the previous session?','Что участник мог попробовать после прошлой встречи?'],
 episode:['What situation might have called for support?','В какой ситуации участнику могла понадобиться поддержка?'],
 limits:['What boundaries would be important to respect?','Какие границы важно было бы учесть?'],
 development_focus:['Which meaning axis might be most important to develop?','Какая ось смысла могла бы стать главным направлением развития?'],
 development_reason:['What might developing this axis change in everyday life?','Что могло бы измениться в повседневной жизни с развитием этой оси?'],
 optional_scale_before:['How available might support feel before practice, from 0 to 10?','Насколько доступной могла бы казаться поддержка до практики по шкале от 0 до 10?'],
 exception_example:['When might things have been a little easier, and what was different?','Когда участнику могло быть немного легче и что тогда отличалось?'],
 strengths:['What strength could the participant draw on?','На какую способность мог бы опереться участник?'],
 selected_support:['Which available support might the participant choose?','Какую доступную опору мог бы выбрать участник?'],
 test_status:['Which outcome fits this case: tried, planned, stopped, declined, or just discussed?','Что подходит для этой ситуации: проба, план, остановка, отказ или только обсуждение?'],
 test_observation:['If the step was tried, what might the participant have noticed?','Если шаг был опробован, что участник мог заметить?'],
 optional_scale_after:['How available might support feel after practice, on the same 0 to 10 scale?','Насколько доступной могла бы казаться поддержка после практики по той же шкале от 0 до 10?'],
 transfer_action:['What one realistic support action could the participant choose?','Какое одно реальное действие поддержки мог бы выбрать участник?'],
 timing_or_condition:['When might that action be useful?','Когда это действие могло бы пригодиться?'],
 helpfulness_indicator:['What would indicate that the action is helpful?','По какому признаку можно было бы понять, что действие помогает?'],
 stop_or_fallback:['When would it be better to stop or try another approach?','Когда было бы лучше остановиться или выбрать другой подход?'],
 changes:['What might have helped or not helped between sessions?','Что могло помочь или не сработать между встречами?'],
 goal:['What concrete outcome might the participant want to achieve?','Какого конкретного результата мог бы хотеть участник?'],
 controllable_scope:['Which part of that goal is within the participant’s control?','Какая часть этой цели могла бы зависеть от самого участника?'],
 baseline:['What could the starting point be in this case?','Какой могла бы быть исходная точка в этой ситуации?'],
 success:['What observable sign would indicate progress?','Какой наблюдаемый признак мог бы показать продвижение?'],
 horizon:['What time horizon might be realistic?','Какой срок мог бы быть реалистичным?'],
 options:['What one or two initial actions could be considered?','Какие один-два первых действия можно было бы рассмотреть?'],
 timing:['When or under what condition could the step be taken?','Когда или при каком условии можно было бы сделать этот шаг?'],
 confidence:['How feasible might the step feel, from 0 to 10?','Насколько выполнимым мог бы казаться этот шаг по шкале от 0 до 10?'],
 obstacle:['What obstacle could make the step difficult?','Какое препятствие могло бы затруднить этот шаг?'],
 if_then:['What realistic alternative could be chosen if that obstacle occurs?','Какой запасной вариант можно было бы выбрать при возникновении этого препятствия?'],
 dream_image:['What image of the future might inspire the participant without becoming an obligation?','Какой образ будущего мог бы вдохновлять участника, не становясь обязательством?'],
 route_choice:['What direction might be suitable after the course?','Какое направление могло бы подойти после курса?']
}
const longRelaxSampleQuestions={
 calm_signal:['What signal might be manageable to notice?','Какой сигнал можно было бы заметить без лишнего напряжения?'],
 calm_variant:['Which neutral option could be tried: natural breathing, a gentle shoulder release, or an external anchor?','Какой вариант можно было бы попробовать: естественное дыхание, мягкое отпускание плеч или внешний ориентир?'],
 calm_observation:['What might change, stay the same or become uncomfortable?','Что могло бы измениться, остаться прежним или стать некомфортным?'],
 calm_when:['When might this option be useful in everyday life?','В какой повседневный момент этот способ мог бы пригодиться?'],
 resource_need:['What kind of support could be useful?','Какая поддержка могла бы быть полезной?'],
 chosen_resource:['Which available resource could the participant try?','Какой доступный ресурс мог бы попробовать участник?'],
 resource_observation:['What might the participant notice when considering or trying the resource?','Что участник мог бы заметить, рассматривая или пробуя этот ресурс?'],
 resource_plan:['If an early signal appears, what small supportive step could be chosen?','Если появится ранний сигнал напряжения, какой небольшой шаг поддержки можно было бы выбрать?']
}
function naturalSampleQuestion(program,courseSessionId,field,locale){
 const ru=locale==='ru',i=ru?1:0
 if(program==='acquaintance')return field.question
 if(program==='anti-stress'){
   const question=miniSampleQuestions[field.id]?.[i]||longRelaxSampleQuestions[field.id]?.[i]
   if(question)return question
 }
 if(program==='clarity'){
   if(field.id.startsWith('outer_')){
     return ru?field.question.replace('Насколько вы сейчас довольны','Насколько участник сейчас доволен'):field.question.replace('How satisfied are you','How satisfied is the participant')
   }
   if(field.id.startsWith('inner_')&&field.label)return ru?field.label+': какие текущие и желаемые оценки от 0 до 10 мог бы дать участник?':field.label+': what current and desired ratings from 0 to 10 could the participant give?'
   const question=claritySampleQuestions[field.id]?.[i]
   if(question)return question
 }
 // A newly published field without a reviewed sample phrasing remains explicitly
 // about the participant and is never read as a request for real client details.
 return ru?'Как участник мог бы ответить на вопрос «'+field.question+'»?':'How might the participant answer the question “'+field.question+'”?'
}
export function nativeRehearsalProtocolSpec(program,courseSessionId,locale,{relaxPreferences=false,personaId=null,compactExpress=false,dialogueEdition=null}={}){
 if(!['en','ru'].includes(locale))invalid()
 let scenario,release
 if(program==='anti-stress'){
  scenario=courseSessionId===ANTI_STRESS_MINI_SESSION_ID?antiStressMiniScenario(locale):
   ANTI_STRESS_SESSION_IDS.includes(courseSessionId)?antiStressScenario(courseSessionId,locale,{version:courseSessionId===ANTI_STRESS_SESSION_IDS[0]?MY_GROUND_TEMPLATE_VERSION:undefined}):null
 }else if(program==='clarity'){
  release=resolveClarityDialogueRelease(courseSessionId,NATIVE_CLARITY_REHEARSAL_RELEASE)
  scenario=release?clarityReleaseScenario(courseSessionId,release.id,locale):null
 }else if(program==='acquaintance'&&courseSessionId==='acquaintance_public'){
  // The public introduction is intentionally NOT the personal Session 0.
  scenario={version:'hh-native-acquaintance-example-v1',stages:[{id:'intro',label:locale==='ru'?'Знакомство':'Introduction'},{id:'example',label:locale==='ru'?'Пример':'Example'},{id:'closing',label:locale==='ru'?'Итог':'Recap'}],fields:[{id:'approach_example',stage:'example',kind:'text',
   label:locale==='ru'?'Пример подхода коуча':'Example of the coaching approach',
   question:locale==='ru'?'Что вам хотелось бы узнать о моём подходе к коучингу?':'What would you like to know about my coaching approach?'}]}
 }
 if(!scenario||!Array.isArray(scenario.fields))invalid()
 const fields=scenario.fields.filter(f=>f.stage!=='contact'&&!excluded.has(f.id)&&!f.id.includes('consent')&&!f.separate&&!['consent','review'].includes(f.kind))
  .map(f=>({id:f.id,stage:f.stage,label:f.label||f.question,kind:f.kind==='rating'?'rating':'text',...(program==='clarity'?{priority:f.priority}:{}),
   question:naturalSampleQuestion(program,courseSessionId,f,locale)}))
 if(!fields.length||fields.length>64||new Set(fields.map(f=>match(f.question))).size!==fields.length||fields.some(f=>!f.id||!f.label||!f.question))invalid()
 const stages=scenario.stages.map(s=>({id:s.id,label:s.label}))
 const spec={program,courseSessionId,locale,version:scenario.version,...(release?{releaseId:release.id}:{}),...(program==='anti-stress'?{voicePlan:antiStressGuidedVoicePlan(scenario,relaxPreferences?personaId:null)}:{}),stages,fields}
 if(dialogueEdition!==null){
  if(dialogueEdition!==NATIVE_ATTUNED_CLARITY_EDITION||relaxPreferences||compactExpress&&program!=='clarity')invalid()
  return compileNativeAttunedClaritySpec({...spec,...(validNativeResumeCoach(personaId)?{resumeCoachId:personaId}:{})},personaId,dialogueEdition)
 }
 // Keep the historical release and stored field IDs intact; only change the spoken question.
 // Old in-flight captions remain recognizable during recovery.
 if(program==='clarity')spec.fields=fields.map(field=>({...field,question:nativeAttunedClarityQuestion(field,locale),legacySpokenQuestion:field.question}))
 if(program==='acquaintance')spec.fields=fields.map(field=>({...field,legacySpokenQuestion:locale==='ru'?'Какой подход мог бы помочь вымышленному участнику?':'What approach could help an imaginary participant?'}))
 if(program==='anti-stress'&&!relaxPreferences)spec.fields=fields.map(field=>{
  const neutral={chosen_resource:locale==='ru'?'Какую доступную опору можно попробовать?':'Which available resource could be tried?',resource_observation:locale==='ru'?'Что можно заметить, пробуя эту опору?':'What might be noticeable when trying this resource?'}[field.id]
  return neutral?{...field,question:neutral,legacySpokenQuestion:field.question}:field
 })
 return relaxPreferences&&program==='anti-stress'&&courseSessionId===ANTI_STRESS_MINI_SESSION_ID?relaxChatPreferenceSpec(spec,personaId,{compactExpress}):{...spec,...(validNativeResumeCoach(personaId)?{resumeCoachId:personaId}:{})}
}
// Runtime admission pins the chosen executable body. Historical callers and
// pre-pin outbox recovery can still use the unmarked legacy specification.
export const nativeScenarioReleaseId=spec=>spec?.compactExpress===true&&spec.protocolCourseId==='express-relax'?(spec.releaseId??TRUST_FIRST_EXPRESS_SCENARIO_RELEASE):spec?.releaseId??spec?.version
// Shared field projection for admitted guided calls and read-only longer scripts.
// The runtime resolver below checks release admission before using the projection.
export function nativeAttunedRelaxReviewSpec(coachId,locale,releaseId){
 const legacy=nativeRehearsalProtocolSpec('anti-stress',ANTI_STRESS_MINI_SESSION_ID,locale,
  {relaxPreferences:true,compactExpress:true,personaId:coachId})
 const spec={...legacy,releaseId,...(!legacy.compactExpress&&isAttunedRelaxRatingRelease(releaseId)&&resolveExpressScenarioRelease(coachId,locale,releaseId)?{mode:'relax-preferences',coachId,compactExpress:true}:{})}
 const scenario=nativeAttunedRelaxScenario(spec),identity=attunedExpressProtocolIdentity(coachId,releaseId)
 if(!scenario||!identity||scenario.status!=='course'||spec.coachId!==coachId||!spec.compactExpress)invalid()
 const fields=nativeAttunedRelaxProtocolFields(spec)
 const opening=fields.slice(0,scenario.opening.length).map(field=>({id:field.stage,label:field.label}))
 const stages=[...opening,{id:'ground',label:locale==='ru'?'Практика':'Practice'},
  {id:'integration',label:locale==='ru'?'Возвращение и обратная связь':'Return and feedback'}]
 // Display estimates only. Real progress requires the observed checkpoints
 // and audio drain, never a clock boundary borrowed from the old Mini.
 const {durationSeconds,openingTargetSeconds,closingReserveSeconds,minPracticeSeconds,targetPracticeSeconds}=scenario.timing
 const bounds=[...opening.map((_,i)=>Math.round(i*openingTargetSeconds/opening.length)),openingTargetSeconds,durationSeconds-closingReserveSeconds,durationSeconds]
 const voicePlan={sessionId:spec.courseSessionId,durationSeconds,practiceStage:'ground',minPracticeSeconds,targetPracticeSeconds,
  maxPracticeSeconds:durationSeconds-closingReserveSeconds,stages:stages.map((stage,i)=>({...stage,from:bounds[i],to:bounds[i+1]}))}
 return {...spec,version:identity.version,protocolCourseId:identity.courseId,protocolSessionId:identity.lessonId,fields,stages,voicePlan}
}
export function nativeReviewCapture(id,spec){
 if(!isAttunedRelaxRatingRelease(spec?.releaseId))return createNativeRehearsalCapture(id,spec)
 // Transcript replay has neither microphone nor playback evidence. It must
 // never manufacture permission, personal speech, a score, or a finished cue.
 return {snapshot:()=>nativeAttunedReadSnapshot(id,spec),resetBoundary(){},observe:()=>null}
}
export function nativeRuntimeScenarioSpec(program,courseSessionId,locale,options={}){
 const {scenarioReleaseId,...legacyOptions}=options
 const authoredMini=program==='anti-stress'&&courseSessionId===ANTI_STRESS_MINI_SESSION_ID&&legacyOptions.relaxPreferences===true&&legacyOptions.compactExpress===true
 if(authoredMini&&!nativeMiniScenarioSupported(legacyOptions.personaId,locale,scenarioReleaseId))invalid()
 let spec=authoredMini&&isAttunedRelaxRatingRelease(scenarioReleaseId)?nativeAttunedRelaxReviewSpec(legacyOptions.personaId,locale,scenarioReleaseId):nativeRehearsalProtocolSpec(program,courseSessionId,locale,legacyOptions)
 if(authoredMini&&(!spec.compactExpress||spec.coachId!==legacyOptions.personaId))invalid()
 if(spec.compactExpress===true&&(spec.protocolCourseId==='express-relax'||isAttunedRelaxRatingRelease(scenarioReleaseId))){
  const release=resolveExpressScenarioRelease(spec.coachId,locale,scenarioReleaseId)
  if(!release)invalid()
  if(isAttunedRelaxRatingRelease(release.id)&&spec.releaseId!==release.id)spec=nativeAttunedRelaxReviewSpec(spec.coachId,locale,release.id)
  if(spec.version!==release.protocolEdition+'-'+spec.coachId||spec.voicePlan?.durationSeconds!==release.durationSeconds)invalid()
  spec={...spec,releaseId:release.id,...(isDeepRestRelease(release.id)?{fields:deepRestFields(locale,spec.coachId,{compactExpress:true,deepRest:true,releaseId:release.id}),voicePlan:antiStressGuidedVoicePlan(antiStressMiniScenario(locale),spec.coachId,{deepRest:true,releaseId:release.id})}:{})}
 }
 if(scenarioReleaseId!==undefined&&scenarioReleaseId!==nativeScenarioReleaseId(spec))invalid()
 return spec
}
// The published schema retains the older reflection field for history/review.
// Current Seven Arts dialogue deliberately skips that separate question.
// Count only executable required fields; never manufacture an answer for it.
export function nativeRequiredProtocolFields(spec){
 if(spec?.program==='clarity')return (spec.fields??[]).filter(field=>nativeCoachingFieldRequired(spec,field))
 return spec?.compactExpress===true&&spec.protocolCourseId==='express-relax'&&(spec.releaseId===undefined||spec.releaseId===ACTIVE_EXPRESS_SCENARIO_RELEASE||isDeepRestRelease(spec.releaseId)||spec.releaseId===TRUST_FIRST_EXPRESS_SCENARIO_RELEASE||spec.coachId==='genie'&&spec.releaseId===PREVIOUS_EXPRESS_SCENARIO_RELEASE)
  ?spec.fields.filter(field=>field.id!=='coach_reflection'):spec?.fields??[]
}
export function nativeVisibleProtocolFields(spec,rows=[]){
 if(spec?.program==='clarity')return spec.fields??[]
 const required=new Set(nativeRequiredProtocolFields(spec).map(field=>field.id))
 return (spec?.fields??[]).filter(field=>required.has(field.id)||rows.some(row=>row.fieldId===field.id))
}
// Reuse the original rail's evidence semantics. Local fictional answers
// can mark a stage yellow, never verified green or earned course credit.
export function nativeRehearsalStageRail(spec,snapshot,matchedStageId=null,elapsedSeconds=null){
 const same=snapshot?.program===spec.program&&snapshot?.courseSessionId===spec.courseSessionId&&snapshot?.version===spec.version&&snapshot?.locale===spec.locale&&snapshot?.releaseId===spec.releaseId&&snapshot?.coachId===spec.coachId&&snapshot?.resumeCoachId===spec.resumeCoachId
 // A saved value can remain visible as history while its current answer
 // requires clarification. That value no longer fills the current checkpoint.
 const invalidated=new Set(snapshot?.invalidatedFieldIds||[])
 const answers=new Map((same?snapshot.rows:[]).filter(row=>!invalidated.has(row.fieldId)).map(row=>[row.fieldId,row.status]))
 // Scoped sessions show only the last observed question or restored checkpoint.
 // Legacy unscoped sample previews may retain a planned window, never evidence.
 const planned=spec.mode==='relax-preferences'||genericNativeResumeSpec(spec)?null:antiStressGuidedVoiceStage(spec.voicePlan,elapsedSeconds)
 const observedIndex=Math.max(0,spec.stages.findIndex(stage=>stage.id===(matchedStageId||planned)))
 // A resumed cursor or independent dialogue is not evidence of answered
 // checkpoints. Keep structured Clarity and existing required Compact
 // Express gates on the earliest missing stage, without gating audible speech.
 const required=nativeRequiredProtocolFields(spec)
 const coverageGated=spec.program==='clarity'&&genericNativeResumeSpec(spec)||spec.mode==='relax-preferences'&&spec.compactExpress===true
 const blockedIndex=coverageGated?spec.stages.findIndex((stage,i)=>i<observedIndex&&required.some(field=>field.stage===stage.id&&!['candidate','skipped'].includes(answers.get(field.id)))):-1
 const index=blockedIndex<0?observedIndex:blockedIndex
 const rows=spec.stages.map((stage,i)=>{
  const fields=nativeVisibleProtocolFields(spec,same?snapshot.rows:[]).filter(field=>field.stage===stage.id)
  const total=fields.length,recorded=fields.filter(field=>answers.get(field.id)==='candidate').length
  const skipped=fields.filter(field=>answers.get(field.id)==='skipped').length
  return {...stage,total,recorded,skipped,confirmed:0,active:i===index,tone:recorded?'yellow':'gray',
   status:recorded?'needs_confirmation':total>0&&skipped===total?'skipped':'pending'}
 })
 return {rows,position:index+1,description:rows[index]?.label||'',recorded:rows.reduce((n,row)=>n+row.recorded,0),total:rows.reduce((n,row)=>n+row.total,0),...(blockedIndex>=0?{blockedByProtocol:true,observedPosition:observedIndex+1}:{})}
}
export function nativeRehearsalCaptureInstruction(spec){
 if(isAttunedRelaxRatingRelease(spec?.releaseId))return nativeAttunedRelaxCaptureInstruction(spec)
 const optional=spec.fields.filter(field=>!nativeCoachingFieldRequired(spec,field))
 const optionalRule=optional.length?'Optional informational fields: '+optional.map(field=>field.id).join(', ')+'. Ask these only when welcomed; an unasked or unclear optional point does not block required coverage or require a skip. Keep actual optional answers for review, never invent a skip. Authored phase order and closing, practice, consent and safety gates still apply. ':''
 const questions=()=>spec.fields.map(field=>(nativeCoachingFieldRequired(spec,field)?'':'[optional] ')+field.question).join(' | ')
 if(spec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION)return optionalRule+'Attuned Clarity uses only the separate versioned neutral question list and the observed opening gate. No third-person sample questions, no personal data, no capture before work permission.'
 if(spec.program==='acquaintance')return 'Introduce your coaching approach warmly and directly to the listener. Ask the following question once when appropriate, then listen and respond to the actual general question. No invented participant, scenario roleplay or request for private information. Close with a brief natural recap when appropriate. Question: '+questions()
 if(spec.program==='clarity')return optionalRule+'Use respectful direct address (Russian вы; English you). Establish neutral general scope once. Follow the authored stages in order; after responding to the actual preceding reply, ask at most one relevant exact neutral question. Return to unresolved eligible objectives without forcing skips. Never call the listener a participant, never solicit private details, and respect skips. Questions: '+questions()
 if(spec.mode==='relax-preferences')return (spec.releaseId===PREVIOUS_EXPRESS_SCENARIO_RELEASE?previousRelaxChatFlowInstruction:isDeepRestRelease(spec.releaseId)?deepRestFlow:relaxChatFlowInstruction)(spec.locale,spec.coachId,{compactExpress:spec.compactExpress===true,deepRest:isDeepRestRelease(spec.releaseId),releaseId:spec.releaseId})
 if(spec.program==='anti-stress'&&spec.courseSessionId===ANTI_STRESS_MINI_SESSION_ID)return 'OPTIONAL SAMPLE PROTOCOL — fictional examples only, never live personal check-in. Do not start a sample unless explicitly requested. Establish that it is a neutral sample once, then ask at most ONE of these exact questions when useful, without a repeated preface. Never ask real personal or health details; never capture ordinary check-in or practice feedback as fictional evidence. Respect skips; never claim a field was confirmed or saved. Questions: '+spec.fields.map(f=>f.question).join(' | ')
 return 'Speak directly to the listener about the general method. Ask ONE exact neutral question when useful in the current stage. Do not introduce a roleplay or invented person. These questions are optional, not a checklist to complete. Keep answers general and nonpersonal; do not seek private or health details. Respect skips and safety; never claim a field was confirmed or saved. Questions: '+spec.fields.map(f=>f.question).join(' | ')
}
export function nativeCaptionScriptCompatible(value,locale){
 return ['ru','en'].includes(locale)&&typeof value==='string'&&!suspectSpokenLanguage(value,locale)
}
function practiceAnswer(field,text){
 const value=typeof text==='string'?text.trim():''
 const kind=protocolAnswerClass(value)
 // The journal uses these exact labels as its localized skip markers.
 if(kind==='skip'||value==='Пропущено'||value==='Skipped')return {status:'skipped',value:''}
 if(kind!=='candidate'||value.length>300||/[\r\n]/u.test(value))return null
 // A narrow guard, not automatic de-identification. The user still reviews
 // the fictional examples before any first-party save.
 if(/(?:https?:\/\/|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:\+?\d[\s().-]*){8,}|\b(?:AIza|github_pat_|sk-)[\w-]{12,})/iu.test(value))return null
 if(field.kind==='rating'&&!/^(?:10|[0-9])$/u.test(value))return null
 return {status:'candidate',value}
}
// Explicit local review must revalidate the field and its exact captured value.
// This is not verification of personal facts or provider provenance.
export function nativeRehearsalReviewedRow(spec,row,{allowHistorical=false}={}){
 const field=spec?.fields?.find(x=>x.id===row?.fieldId)
 if(!field||row.label!==field.label)return null
 if(row.status==='skipped'&&row.value==='')return {fieldId:field.id,label:field.label,status:'skipped',value:''}
 if(row.status!=='candidate')return null
 // Relax preferences may only persist a canonical exercise choice, never free text.
 if(spec.mode==='relax-preferences')return (field.options?.some(option=>option.value===row.value)||allowHistorical&&field.historicalValues?.includes(row.value))?{fieldId:field.id,label:field.label,status:'candidate',value:row.value}:null
 const validated=practiceAnswer(field,row.value)
 if(validated?.status!=='candidate'||validated.value!==row.value)return null
 return {fieldId:field.id,label:field.label,...validated}
}
const unsafeNativeQuestionPrefix=text=>/(?:\b(?:for example|suppose|imagine|hypothetical|if|unless|asked|asking|asks|not asking|(?:would|could|might) ask|question (?:was|is))\b|(?:например|представь|допустим|гипотетич|спроси|спрашива|(?:^|\s)если(?:\s|$)))/iu.test(text)
const informationalListeningTails={ru:['Я вас слушаю.','Я слушаю.','Можно не торопиться.'],en:['I am listening.',"I'm listening.",'I’m listening.','Take your time.','There is no rush.']}
const safeInformationalEnvelope=text=>text.length<=1600&&
 !/[«»“”"„`]/u.test(text)&&!/(?:^|[^\p{L}])['‘’]|['‘’](?:$|[^\p{L}])/u.test(text)&&
 !/(?:\b(?:for example|suppose|imagine|hypothetical|if i asked|not asking|would ask)\b|(?:например|представь|допустим|гипотетич|если бы я спросил|не спрашиваю))/iu.test(text)
// Caption punctuation and spelling are not changes to the spoken words.
const nativeQuestionCaptionMatch=value=>match(typeof value==='string'?value.replace(/[’‘]/gu,"'").replace(/[‐‑‒–—―-]+/gu,' '):value).replace(/ё/gu,'е')
function withoutInformationalListeningTail(spec,text){
 const trailer=text.match(/[?？]\s+([^?？]+)$/u)
 return trailer&&(text.match(/[?？]/gu)||[]).length===1&&safeInformationalEnvelope(text)&&
  informationalListeningTails[spec.locale]?.some(tail=>nativeQuestionCaptionMatch(tail)===nativeQuestionCaptionMatch(trailer[1]))
  ?text.slice(0,trailer.index+1):text
}
// A natural coaching turn may surround one complete informational question.
// Keep the question literal; a short listening sentence after it changes no
// meaning. Consent and rating bindings keep their stricter boundaries.
function matchNativeAuthoredQuestion(spec,text){
 if(typeof text!=='string'||!text.trim()||!Array.isArray(spec?.fields))return null
 const original=text.trim()
 const questionMatch=nativeQuestionCaptionMatch
 const consent=field=>['start_permission','practice_permission','resume_readiness',...(isDeepRestRelease(spec.releaseId)?['practice_followup']:[])].includes(field.id)
 const informational=field=>field.kind==='text'&&!consent(field)&&nativeDraftInformationalField(spec,field)&&
  !clarityIsMetric(field.id)&&!clarityRatingDefinition(field.id)&&!/(?:rating|score|scale|safety|risk)/iu.test(field.id)
 const clean=withoutInformationalListeningTail(spec,original),hasListeningTail=clean!==original
 const matchesField=(field,value)=>{
  if(hasListeningTail&&!informational(field))return false
  const questions=[field.question,...(field.id==='practice_permission'&&typeof field.singlePracticeInvitation==='string'?[field.singlePracticeInvitation]:[]),...(field.legacySpokenQuestion?[field.legacySpokenQuestion]:[]),...(spec.mode==='relax-preferences'&&!consent(field)?field.questionVariants||[]:[])]
  // A different greeting must not erase a reply to the unchanged, explicit
  // topic proposal and exact final question. Never accept the bare question
  // or apply this relaxation to the separate technique permission.
  if(spec.compactExpress===true&&field.id==='start_permission'&&typeof field.question==='string'){
   const q=field.question.trim(),boundaries=[...q.matchAll(/[.!…]\s+/gu)]
   // Caesar has an extra unhurried-transition sentence after the topic.
   // Keep the actual proposal in that coach's shortened welcome as well.
   const requiredSentences=spec.coachId==='caesar'?3:2
   if(boundaries.length>=requiredSentences&&/[?？]$/u.test(q)){
    const b=boundaries.at(-requiredSentences)
    const topicAndQuestion=q.slice(b.index+b[0].length)
    if((topicAndQuestion.match(/[?？]/gu)||[]).length===1)questions.push(topicAndQuestion)
   }
  }
  // State and feedback are informational, not consent or a named hypothesis.
  // Gemini may vary the empathic preface while retaining the authored question.
  if(spec.compactExpress===true&&['opening_preference','practice_feedback'].includes(field.id)){
   for(const q of [...questions]){
    const terminal=q?.trim().split(/[.!…]\s+/u).at(-1)
    if(terminal&&/[?？]$/u.test(terminal)&&terminal.split(/\s+/u).length>=4)questions.push(terminal)
   }
  }
  // Exact informational wording observed on the owner device. Bind only
  // the feedback question, not a comfort rating or any consent.
  if(spec.compactExpress===true&&field.id==='practice_feedback'&&['ru','en'].includes(spec.locale))questions.push(spec.locale==='ru'?'Как вам была эта короткая практика?':'How was that short practice for you?')
  // Harry's approved invitation is self-contained: the actual method/purpose
  // is in the last question, not in the preceding greeting.
  if(spec.compactExpress===true&&spec.coachId==='harry'&&field.id==='start_permission'){
   const terminal=field.question?.trim().split(/[.!…]\s+/u).at(-1)
   if(['Хотите попробовать простой способ немного расслабиться?','Would you like to try a simple way to release a little tension?'].includes(terminal))questions.push(terminal)
  }
  return questions.some(q=>questionMatch(q)===questionMatch(value))
 }
 const exact=spec.fields.filter(field=>matchesField(field,clean))
 if(exact.length===1)return exact[0]
 if(exact.length>1)return null
 const hasQuestionMark=clean.endsWith('?')
 // ASR may join an empathic reaction and the exact next question with a
 // comma or dash instead of a period. Keep consent boundaries stricter.
 const possible=[]
 for(const boundary of clean.matchAll(/[.!…]\s+|[,;:—–]\s+/gu)){
  const start=boundary.index+boundary[0].length
  const prefix=clean.slice(0,start)
  if(/[?？¿«»“”"]/u.test(prefix)||unsafeNativeQuestionPrefix(prefix))continue
  const tail=clean.slice(start)
  if(!hasQuestionMark&&/[«»“”"]/u.test(tail))continue
  const sentenceBoundary=/^[.!…]/u.test(boundary[0])
  for(const field of spec.fields){
   const compactNonConsent=spec.compactExpress===true&&!consent(field)
   if(!sentenceBoundary&&!compactNonConsent)continue
   const neutralField=spec.mode!=='relax-preferences'&&!consent(field)&&['text','rating'].includes(field.kind)
   // For start_permission only, the complete authored topic and invitation
   // remain required even when ASR drops the final question mark. Do not
   // relax the separate practice permission or accept an ambiguous bare yes.
   if(!hasQuestionMark&&!compactNonConsent&&!neutralField&&!(spec.compactExpress===true&&Boolean(spec.coachId)&&field.id==='start_permission'&&sentenceBoundary&&/[.!…]\s+/u.test(field.question)))continue
   if(matchesField(field,tail))possible.push(field)
  }
 }
 // Several valid suffixes of the same delivered question are not ambiguity.
 const unique=new Map(possible.map(field=>[field.id,field]))
 return unique.size===1?[...unique.values()][0]:null
}

const draftRelaxInformation=new Set(['opening_preference','support_focus','coach_reflection','neutral_anchor','practice_feedback','practice_followup'])
export function nativeDraftInformationalField(spec,field){
 if(!field||!['text','rating','choice'].includes(field.kind)||
   /(?:consent|permission|readiness|completion|credit|approval)/iu.test(field.id))return false
 if(isAttunedRelaxRatingRelease(spec?.releaseId))return attunedNeutralField(spec,field)
 if(isDeepRestRelease(spec?.releaseId)&&field.id==='practice_followup')return false
 return spec?.mode!=='relax-preferences'||draftRelaxInformation.has(field.id)
}

// Known, scenario-scoped wording for informational questions. Live capture,
// raw replay and its source audit must agree on the same delivered question.
// A wording match identifies a field only: the answer still needs its own
// validation, settled microphone evidence and durable draft acknowledgement.
const draftClarityQuestionVariants=Object.freeze({
 situation:[["What part of this topic could we explore in more detail?","Which part of this topic might be worth exploring further?","Which aspect of this topic could we explore?","What general topic should we focus on?"],["Какую часть этой темы можно рассмотреть подробнее?","Какой аспект этой темы можно было бы исследовать глубже?","Какую сторону этой темы можно исследовать?","На какой общей теме стоит сосредоточиться?"]],
 feelings:[["What emotions might arise in this situation?","What feeling could arise in this example?","What feeling comes up in such a situation?","What emotions might someone feel in this situation?"],["Какие эмоции могут возникнуть в такой ситуации?","Какое чувство может появиться в этом примере?","Какое чувство возникает в такой ситуации?","Какие чувства могут возникнуть в такой ситуации?","Что можно чувствовать в такой ситуации?"]],
 impact:[["How could this situation affect everyday life?","What effect could this have on daily life?","How might this affect everyday life?","How could that show up in daily life?"],["Как эта ситуация может влиять на повседневную жизнь?","Как это может отразиться на обычной жизни?","Как это может отражаться на повседневной жизни?","Как это может проявляться в обычной жизни?"]],
 priority:[['Which life area might deserve more attention in this example?'],['Какой сфере жизни стоит уделить больше внимания в этом примере?']],
 needs:[['What might be needed most in this situation?'],['Что может быть особенно необходимо в такой ситуации?']],
 why:[['Why might this matter in this example?'],['Почему это могло бы быть важно в этом примере?']],
 resources:[["Who or what could provide support in such a situation?","What could help in a situation like this?","Who or what might support someone in this situation?","What or who might help in such a situation?"],["Кто или что могло бы поддержать в такой ситуации?","Что могло бы помочь в подобной ситуации?","Кто или что могло бы поддержать в этой ситуации?","Кто мог бы помочь в такой ситуации?","Что может стать опорой в такой ситуации?"]],
 next:[["What small next step could be considered in this example?","What is one small step someone could take in this example?","What small step could be tried in this example?"],["Какой маленький следующий шаг можно было бы рассмотреть в этом примере?","Какой маленький шаг можно сделать в этом примере?","Какое небольшое действие можно попробовать в этом примере?"]],
 learning:[["What has become clearer through this example?","What idea from this example is worth remembering?","What general takeaway could we remember from this example?"],["Что стало понятнее благодаря этому примеру?","Какую мысль из этого примера стоит запомнить?","Какая общая мысль из этого примера может пригодиться?"]],
 limits:[['Which boundaries should be respected in this example?'],['Какие границы стоит соблюдать в этом примере?']],
 development_focus:[['Which direction of development might be worth exploring in this example?'],['Какое направление развития стоило бы рассмотреть в этом примере?']],
 strengths:[['What strength could help in this situation?'],['Какая сильная сторона могла бы помочь в такой ситуации?']],
 goal:[['What specific result might be useful in this example?'],['Какой конкретный результат был бы полезен в этом примере?']],
 success:[['What sign could show progress in this example?'],['Какой признак мог бы показать прогресс в этом примере?']],
 horizon:[['What timeframe might be realistic in this case?'],['Какой срок мог бы подойти в таком случае?']],
 options:[['What first steps could be considered in this example?'],['Какие первые шаги можно было бы рассмотреть в этом примере?']],
 obstacle:[['What could make this step difficult in this example?'],['Что могло бы затруднить этот шаг в данном примере?']],
 timing:[['When might this step be useful in this example?'],['Когда такой шаг мог бы пригодиться в этом примере?']]
})
// Known neutral balance wording is tied to one registered axis and scale.
const draftClarityBalanceAxes=Object.freeze({"body_health":["body and health","тела и здоровья"],"emotional_wellbeing":["emotional wellbeing","эмоционального благополучия"],"relationships":["relationships","отношений"],"career_business":["work and career","работы и карьеры"],"finance":["finances","финансов"],"personal_growth":["personal growth","личностного развития"],"lifestyle":["lifestyle","образа жизни"],"meaning_purpose":["meaning and purpose","смысла и направления жизни"]})
// Historical Clarity Day 1 uses a text schema for its authored numeric axes.
function nativeSingleRatingField(spec,field){
 return field?.kind==='rating'||spec?.program==='clarity'&&spec.courseSessionId==='clarity_day_1'&&clarityRatingDefinition(field?.id)?.track==='outer'
}
function nativeCaptureDefinition(spec,field){
 return nativeSingleRatingField(spec,field)?{...field,kind:'rating',min:0,max:10}:field
}
function draftClarityRatingVariant(spec,field,i){
 if(!nativeSingleRatingField(spec,field)||!field.id.startsWith('outer_'))return null
 const axis=draftClarityBalanceAxes[field.id.slice(6)]?.[i]
 if(!axis)return null
 return i===1?'Какой условный балл от 0 до 10 подойдёт для оценки '+axis+' в этом примере?':'What sample score from 0 to 10 would fit '+axis+' in this example?'
}
const draftRelaxQuestionVariants=Object.freeze({
 // Attuned releases use new field IDs. These aliases explicitly distinguish
 // the initial state from the post-practice state, even in historical replay.
 current_state:[['How are you feeling as we begin?','How do you feel as we begin?','How are you feeling at the start of our session?','How do you feel at the beginning of this session?'],['Как вы себя чувствуете в начале нашей встречи?','Как вы себя чувствуете в начале сессии?','Как вы себя сейчас чувствуете, в начале нашей встречи?','Как ты себя чувствуешь в начале нашей встречи?']],
 final_state:[['How are you feeling after the practice?','How do you feel after the practice?','How are you feeling now, after the exercise?'],['Как вы себя чувствуете после практики?','Как вы сейчас себя чувствуете после упражнения?','Как ты себя чувствуешь после практики?']],
 opening_preference:[['How are you feeling right now?','How do you feel at this moment?','How are you feeling at the moment?'],['Как вы себя сейчас чувствуете?','Как вы чувствуете себя в данный момент?','Как ты себя сейчас чувствуешь?','Как ты сейчас себя чувствуешь?','Как себя сейчас чувствуешь?']],
 support_focus:[['What would you like from this time to rest?'],['Чего вам хотелось бы от этих минут отдыха?']],
 practice_feedback:[['How did that exercise feel?','How did you find that short exercise?'],['Как вам это упражнение?','Каким было ваше ощущение от упражнения?']]
})
export function nativeDraftQuestionBinding(spec,question){
 const exact=matchNativeAuthoredQuestion(spec,question)
 if(exact)return {field:exact,binding:'exact'}
 const i=spec?.locale==='en'?0:spec?.locale==='ru'?1:-1
 if(i<0||typeof question!=='string'||question.length>600||!Array.isArray(spec?.fields))return null
 const variants=spec.program==='clarity'&&['clarity_day_1','clarity_day_2','clarity_day_3'].includes(spec.courseSessionId)&&
  [NATIVE_ATTUNED_CLARITY_EDITION,NATIVE_CLARITY_REHEARSAL_RELEASE].includes(spec.releaseId)?draftClarityQuestionVariants:
  spec.program==='anti-stress'&&spec.mode==='relax-preferences'&&spec.compactExpress===true&&spec.coachId?draftRelaxQuestionVariants:null
 if(!variants)return null
 // The same permitted listening tail also applies to a known wording variant.
 // Matching a question still supplies no permission or answer verification.
 const clean=withoutInformationalListeningTail(spec,question.trim())
 // Do not bind quoted examples, indirect speech, multiple questions, or a
 // question embedded in a hypothetical/declarative preface.
 if(/[«»“”"„]/u.test(clean)||(clean.match(/[?？]/gu)||[]).length>1||
  /[?？].+\S/u.test(clean)||/^(?:['‘¿])/u.test(clean))return null
 const tails=[clean]
 for(const boundary of clean.matchAll(/[.!…]\s+/gu)){
  const start=boundary.index+boundary[0].length,prefix=clean.slice(0,start)
  if(prefix.length>300||/[?？:]/u.test(prefix)||
   unsafeNativeQuestionPrefix(prefix))continue
  tails.push(clean.slice(start))
 }
 const normalize=value=>match(value).replace(/ё/gu,'е')
 const fields=spec.fields.filter(field=>{
  if(!nativeDraftInformationalField(spec,field))return false
  if(field.kind==='text'&&Object.hasOwn(variants,field.id))return variants[field.id][i].some(alias=>tails.some(tail=>normalize(tail)===normalize(alias)))
  // Never allow a listening coda, guessed axis or missing scale to bind a rating.
  if(variants!==draftClarityQuestionVariants||clean!==question.trim())return false
  const rating=draftClarityRatingVariant(spec,field,i)
  return Boolean(rating&&tails.some(tail=>normalize(tail)===normalize(rating)))
 })
 return fields.length===1?{field:fields[0],binding:'wording_variant'}:null
}

// Flexible wording is a review suggestion only, never a live checkpoint or
// automatic approval. Require one uniquely identified, non-sensitive field.
const neutralReviewPatterns={
 ru:[
  ['feelings',/чувств|эмоци|переживан/u],
  ['impact',/(?:повседневн|обычн|каждодневн).*(?:жизн|дел)|(?:жизн|дел).*(?:повседневн|обычн|каждодневн)/u,/влия|отраж|сказыва|измен/u],
  ['resources',/поддерж|опор|оперет|опира|помо(?:ч|г)|помощ/u,/(?:^|\s)(?:кто|кого|что|чем)(?:\s|$)/u],
  ['needs',/нужд|необходим|не хватает|потребност/u],
  ['next',/шаг|действи/u,/маленьк|небольш|перв|следующ/u],
  ['learning',/мысл|вывод|урок/u,/запом|вынес|вынести|поня|ясн/u],
  ['goal',/цел[ьи]|результат/u,/достич|достиг|добит|хотел|желат/u],
  ['success',/признак|критери|показател/u,/продвиж|успех|результат/u]
 ],
 en:[
  ['feelings',/\b(?:feelings?|emotions?|feel)\b/u],
  ['impact',/\b(?:everyday|daily|day.to.day)\b/u,/\b(?:affect|influence|change|impact|show up)\b/u],
  ['resources',/\b(?:support|help|lend a hand|lean on)\b/u,/\b(?:who|what)\b/u],
  ['needs',/\b(?:needs?|needed|missing|necessary)\b/u],
  ['next',/\b(?:steps?|actions?)\b/u,/\b(?:small|first|next|little)\b/u],
  ['learning',/\b(?:thought|lesson|takeaway|insight)\b/u,/\b(?:remember|take away|learn|clearer)\b/u],
  ['goal',/\b(?:goal|outcome|result)\b/u,/\b(?:achieve|want|aim|reach|desired)\b/u],
  ['success',/\b(?:sign|indicator|criterion|criteria)\b/u,/\b(?:progress|success|result)\b/u]
 ]
}
export function nativeDraftReviewQuestionBinding(spec,question){
 const exact=nativeDraftQuestionBinding(spec,question)
 if(exact)return exact
 if(spec?.program!=='clarity'||!['clarity_day_1','clarity_day_2','clarity_day_3'].includes(spec.courseSessionId)||
  ![NATIVE_ATTUNED_CLARITY_EDITION,NATIVE_CLARITY_REHEARSAL_RELEASE].includes(spec.releaseId)||
  !['ru','en'].includes(spec.locale)||!Array.isArray(spec.fields)||typeof question!=='string'||question.length>600)return null
 const clean=withoutInformationalListeningTail(spec,question.trim())
 if(!safeInformationalEnvelope(clean)||!clean.endsWith('?')||(clean.match(/[?？]/gu)||[]).length!==1)return null
 const pieces=clean.split(/[.!…]\s+/u),tail=pieces.pop()
 if(pieces.some(prefix=>unsafeNativeQuestionPrefix(prefix)||/[?？:]/u.test(prefix)))return null
 const normalized=nativeQuestionCaptionMatch(tail)
 const eligible=field=>field.kind==='text'&&nativeDraftInformationalField(spec,field)&&
  !clarityRatingDefinition(field.id)&&!clarityIsMetric(field.id)&&!/(?:rating|score|scale|safety|risk|review)/iu.test(field.id)
 const labels=spec.fields.filter(field=>eligible(field)&&typeof field.label==='string'&&field.label.endsWith('?')&&nativeQuestionCaptionMatch(field.label)===normalized)
 if(labels.length)return labels.length===1?{field:labels[0],binding:'review_suggestion'}:null
 const ru=spec.locale==='ru'
 const start=ru?/^(?:как|како[йею]|какие|какая|что|кто|чего|в чем|на кого|на что|кому|какую)(?:\s|$)/u:/^(?:what|which|who|how)(?:\s|$)/u
 const neutral=ru?/(?:в (?:этом|данном|таком) примере|в (?:этой|такой|данной|подобной) ситуации)/u:/\b(?:in (?:this|that|such an?) (?:example|situation|case)|in a situation like this)\b/u
 const unsafe=ru?/(?:^|\s)(?:не|нет|никогда|только|лишь)(?:\s|$)|конфиденц|личной истории|секрет/u:/\b(?:not|no|never|only|except|confidential|secret|private history)\b|n't\b/u
 if(!start.test(normalized)||!neutral.test(normalized)||unsafe.test(normalized))return null
 const concepts=neutralReviewPatterns[spec.locale].filter(([, ...rules])=>rules.every(rule=>rule.test(normalized))).map(([id])=>id)
 if(concepts.length!==1)return null
 const fields=spec.fields.filter(field=>field.id===concepts[0]&&eligible(field))
 return fields.length===1?{field:fields[0],binding:'review_suggestion'}:null
}
export function nativeProtocolSnapshotMatches(spec,snapshot){
 if(!spec||!snapshot||typeof snapshot.id!=='string'||!snapshot.id||!Array.isArray(snapshot.rows))return false
 return ['program','courseSessionId','locale','version','releaseId','mode','coachId','resumeCoachId'].every(key=>spec[key]===snapshot[key])&&
  ['protocolCourseId','protocolSessionId'].every(key=>snapshot[key]===undefined||spec[key]===snapshot[key])&&
  (spec.activeCoachId===undefined||snapshot.activeCoachId===spec.activeCoachId)
}
export function matchNativeRehearsalQuestion(spec,question){
 return nativeDraftQuestionBinding(spec,question)?.field??null
}

// Recover an independently delivered informational question/answer pair using
// the same pinned matcher and validators. A missing opening cannot erase later
// source evidence. This result is only a candidate for explicit owner review.
export function nativeDraftReviewCandidate(spec,question,text,{rejected=false,reviewSuggestion=false}={}){
 if(rejected||typeof question!=='string'||/^[«“"„']/u.test(question.trim())||
   typeof text!=='string'||!nativeCaptionScriptCompatible(text,spec?.locale))return null
 const field=(reviewSuggestion?nativeDraftReviewQuestionBinding(spec,question):nativeDraftQuestionBinding(spec,question))?.field
 if(!nativeDraftInformationalField(spec,field)||nativeProtocolReviewRequest(text,spec))return null
 const reason=dialogueRepairReason({text}),needs=advanceCoachConversationNeeds(null,text)
 if(['stop','repeat','correction','question','recognition','uncertain'].includes(reason)||
   needs.noAdvice||needs.noQuestions||needs.listeningRequested||needs.repairRequested)return null
 let answer
 if(isAttunedRelaxRatingRelease(spec.releaseId))answer=attunedDraftChoice(spec,field,text)
 else if(spec.mode==='relax-preferences')answer=nativeRelaxDraftChoice(field,text,spec.locale,question)
 else{
  const definition=nativeCaptureDefinition(spec,field)
  const mismatch=field.kind==='text'&&['goal','direction','wishes','request','success','why','feelings','wellbeing','needs','obstacle','limits','resources','support','strengths','horizon','timing','plan','next'].includes(field.id)&&checkpointLiveAnswerMismatch(field.id,text,field.question)
  const verdict=validateCoachProtocolFieldAnswer(definition,text,{relevance:mismatch?'mismatch':'unknown'})
  answer=verdict.status==='repair'?null:practiceAnswer(definition,definition.kind==='rating'&&verdict.status==='confirmed'?String(verdict.value):text)
 }
 return answer?nativeRehearsalReviewedRow(spec,{fieldId:field.id,label:field.label,...answer}):null
}

// Runtime delivery boundaries must never become authored protocol answers.
// Observe the same bounded completed captions without changing their visible
// transcript or the historical reducers. Preserve the actual unanswered field.
function guardNativeConversationBoundary(capture){
 const transcript=createAntiStressObservedTranscript()
 return {...capture,
  resetBoundary(options){transcript.reset();capture.resetBoundary(options)},
  observe(content,atMs,...evidence){
   const rows=transcript.observe(content,atMs)
   const boundary=rows.some(row=>{
    if(row.role!=='client'||row.rejected===true)return false
    const needs=advanceCoachConversationNeeds(null,row.text)
    return needs.noAdvice||needs.noQuestions||needs.listeningRequested||needs.repairRequested
   })
   if(boundary){capture.resetBoundary({preserveQuestion:true});return null}
   return capture.observe(content,atMs,...evidence)
  }
 }
}

// Explicit review navigation is not a protocol answer. Resolve only against
// the current published questions/labels or an unambiguous field number.
// No historical answer, arbitrary user text or identifier leaves this reducer.
const reviewWords=value=>typeof value==='string'?value.normalize('NFKC').toLowerCase().replace(/ё/gu,'е').replace(/[«»“”"'’?!.,:;—–]+/gu,' ').replace(/\s+/gu,' ').trim():''
export function nativeProtocolReviewCancelled(text,spec){
 if(typeof text!=='string'||/^[«“"'‘]/u.test(text.trim())||!nativeCaptionScriptCompatible(text,spec?.locale))return false
 return /^(?:отмена|не надо|давай продолжим|давайте продолжим|продолжим|cancel|never mind|let s continue|continue)$/u.test(reviewWords(text))
}
export function nativeProtocolReviewRequest(text,spec,{currentIndex=null,previousIndex=null}={}){
 if(typeof text!=='string'||text.length>300||/^[«“"'‘]/u.test(text.trim())||!Array.isArray(spec?.fields))return null
 const normalized=reviewWords(text)
 const ru=/^(?:(?:давай(?:те)?|пожалуйста)\s+)?(?:вернемся к|верни(?:те)?сь к|(?:я )?хочу вернуться к|(?:я )?хочу (?:исправить|изменить|уточнить) ответ (?:на|по)|(?:исправим|изменим|уточним) ответ (?:на|по))\s+(.+)$/u
 const en=/^(?:(?:please|let s|can we|could we|i want to|i d like to)\s+)?(?:go back to|return to|revisit|(?:correct|change|revise|update) (?:my |the )?answer (?:to|for|on))\s+(.+)$/u
 const target=normalized.match(spec.locale==='ru'?ru:en)?.[1]
 if(!target)return null
 const safeIndex=i=>Number.isInteger(i)&&i>=0&&i<spec.fields.length?i:null
 if(/^(?:этому (?:пункту|вопросу|ответу)|этот (?:пункт|вопрос|ответ)|this (?:point|question|field|answer))$/u.test(target))return {index:safeIndex(currentIndex??previousIndex)}
 if(/^(?:предыдущему (?:пункту|вопросу|ответу)|предыдущий (?:пункт|вопрос|ответ)|(?:the )?(?:previous|last) (?:point|question|field|answer))$/u.test(target))return {index:safeIndex(previousIndex)}
 const number=target.match(/^(?:пункт[ауе]?|вопрос[ауе]?|ответ[ауе]?|(?:the )?(?:point|question|field|answer)) (?:номер |number |no )?(\d{1,2})$/u)
 if(number)return {index:safeIndex(Number(number[1])-1)}
 const name=target.replace(/^(?:пункт[ауе]?|вопрос[ауе]?|ответ[ауе]?|(?:the )?(?:point|question|field|answer))\s+/u,'')
 const aliases={goal:['цели','цель','goal'],situation:['ситуации','ситуация','situation'],feelings:['чувствам','чувства','эмоциям','feelings','emotions'],needs:['потребностям','потребности','needs'],resources:['ресурсам','ресурсы','resources'],obstacle:['препятствию','препятствиям','obstacle'],success:['критерию успеха','критериям успеха','success criteria'],horizon:['сроку','срокам','time horizon'],next:['следующему шагу','следующий шаг','next step'],support:['поддержке','поддержка','support'],request:['запросу','запрос','request'],topic:['теме','тема','topic']}
 const matches=spec.fields.map((field,index)=>[field,index]).filter(([field])=>[field.label,field.id,field.question,...(Object.hasOwn(aliases,field.id)?aliases[field.id]:[])].some(value=>reviewWords(value)===name))
 if(matches.length===1)return {index:matches[0][1]}
 // An explicitly named question/field with an unknown or ambiguous target
 // must not become the answer to an unrelated active question.
 return /^(?:пункт[ауе]?|вопрос[ауе]?|ответ[ауе]?|(?:the )?(?:point|question|field|answer))(?: |$)/u.test(target)?{index:null}:null
}

export function createNativeRehearsalCapture(id,spec,options={}){
 // Version-specific held path; existing admission is unchanged.
 // This edition acknowledges conversation boundaries in the same reducer.
 if(isAttunedRelaxRatingRelease(spec?.releaseId))return createNativeRelaxRuntimeCapture(id,spec,matchNativeRehearsalQuestion,options)
 if(spec?.mode==='relax-preferences'){
  if(options.progress!=null)invalid()
  const liveSpec=nativeConsentCaptionSpec(spec)
  const factory=opts=>createNativeRelaxRuntimeCapture(id,liveSpec,matchNativeRehearsalQuestion,{...opts,previousEdition:spec.releaseId===PREVIOUS_EXPRESS_SCENARIO_RELEASE})
  const authored=createNativeRelaxProtocolReview({spec,capture:factory(options),resume:resumeCursor=>factory({resumeCursor}),resolveReview:nativeProtocolReviewRequest,matchQuestion:matchNativeRehearsalQuestion,initialResumeCursor:options.resumeCursor??null})
  // Runtime-only response sequencing; preserve every approved scenario byte.
  const capture=spec.compactExpress===true&&spec.coachId?{
   ...authored,
   verifiedContinuation(fieldId){
    const cue=authored.verifiedContinuation(fieldId)
    const instruction=cue?.realtimeInput?.text
    if(!authored.snapshot().rows.some(row=>row.fieldId===fieldId)||typeof instruction!=='string'||!instruction.startsWith('[APPLICATION VERIFIED'))return cue
    const split=instruction.indexOf('] ')+2
    if(split<2)return cue
    const reaction='REQUIRED EMPATHIC STEP: first speak a complete, specific, warm declarative response to the latest verified reply, adapted to the person’s actual meaning within the permitted neutral scope. No generic “I understand” followed by a question. Finish the response and make an audible natural pause before any next invitation or exercise. If the person needs rest or has a direct request, respect that first. Do not invent feelings, personal details or permission. Only then follow the single next action below; do not ask a question if it is unnecessary or the person declines. '
    return {...cue,realtimeInput:{...cue.realtimeInput,text:instruction.slice(0,split)+reaction+instruction.slice(split)}}
   }
  }:authored
  const guarded=guardNativeConversationBoundary(capture)
  if(!spec.releaseId)return guarded
  // Keep the protected authored reducer byte-identical. Attach runtime
  // provenance only to its observed snapshots, not to the dialogue or answers.
  const tagged=value=>value===null||value===undefined?value:{...value,releaseId:spec.releaseId}
  return {...guarded,snapshot:()=>tagged(guarded.snapshot()),observe:(...args)=>tagged(guarded.observe(...args))}
 }
 if(typeof id!=='string'||!spec?.fields?.length)invalid()
 if(spec.activeCoachId!==undefined&&!validNativeResumeCoach(spec.activeCoachId))invalid()
 const transcript=createAntiStressObservedTranscript(),answers=new Map(),scoped=genericNativeResumeSpec(spec)
 const resume=options.resumeCursor??null
 const progress=options.progress==null?null:normalizeNativeProgressSnapshot(spec,resume,options.progress)
 const storedFields=new Set(progress?[...progress.completedFieldIds,...progress.skippedFieldIds]:[])
 const auditFreshGaps=scoped&&resume===null
 // New scoped Clarity attempts and evidence-bearing resumes cannot silently
 // advance past an earlier unresolved stage. Legacy resumes without an
 // evidence map retain their historical recovery semantics.
 const orderedCoaching=scoped&&spec.program==='clarity'&&(resume===null||progress!==null)
 const requiredFields=new Set(nativeRequiredProtocolFields(spec).map(field=>field.id))
 const unresolvedRequired=field=>requiredFields.has(field.id)&&!storedFields.has(field.id)&&!answers.has(field.id)
 const earlierGap=field=>{
  if(!orderedCoaching||!field)return null
  const target=spec.stages.findIndex(stage=>stage.id===field.stage)
  for(let i=0;i<target;i++){
   const index=spec.fields.findIndex(f=>f.stage===spec.stages[i].id&&unresolvedRequired(f))
   if(index>=0)return index
  }
  return null
 }
 const openIndex=()=>{const next=spec.fields.findIndex(unresolvedRequired);return next<0?null:next}
 const attunedOpening=spec.releaseId===NATIVE_ATTUNED_CLARITY_EDITION&&(resume===null||resume==='intro')?createNativeAttunedOpeningGate(spec.activeCoachId??spec.resumeCoachId,spec.locale,{resumedIntro:resume==='intro'}):null
 if(resume!==null&&(!scoped||!validNativeCursor(spec,resume)||resume==='complete'&&!progress))invalid()
 let pending=null,lastMatchedStage=progress?progress.stageId:resume?nativeCheckpointStage(spec,resume):null,cursor=resume,ready=resume===null||options.navigationConfirmed===true,readyPending=false,declined=false,
  requiredIndex=progress?(progress.pendingFieldId===null?null:spec.fields.findIndex(field=>field.id===progress.pendingFieldId)):resume===null?null:nativeResumeIndex(spec,resume),correction=false,corrected=false,repairReason=null
 let reviewIndex=null,reviewTargetUnknown=false,previousIndex=null,reviewAnswerRepairSent=false,reviewAnswerInvalid=false,gapAudit=false
 // A fresh attuned conversation previously stayed silent forever when none
 // of its questions matched. Offer one background repair after an actual
 // reply; never assign that reply, advance a cursor or gate audible speech.
 const firstInformational=attunedOpening&&auditFreshGaps?spec.fields.find(field=>field.kind==='text'&&nativeDraftInformationalField(spec,field)):null
 let firstQuestionGapAwaiting=false,firstQuestionGapPending=false,firstQuestionGapSent=false
 function clearFirstQuestionGap(){firstQuestionGapAwaiting=false;firstQuestionGapPending=false}
 function selectProgressField(index){
  requiredIndex=index
  cursor=index===null?'complete':'f'+index
  lastMatchedStage=index===null?null:spec.fields[index].stage
 }
 if(resume!==null&&options.navigationConfirmed===true){
  if(attunedOpening){cursor='intro';requiredIndex=null;lastMatchedStage=spec.stages[0]?.id??null}
  else if(progress)selectProgressField(requiredIndex)
  else{cursor='f'+requiredIndex;lastMatchedStage=spec.fields[requiredIndex].stage}
 }
 const snapshot=()=>({id,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,
  ...(spec.releaseId?{releaseId:spec.releaseId}:{}),...(scoped?{resumeCoachId:spec.resumeCoachId}:{}),...(spec.activeCoachId?{activeCoachId:spec.activeCoachId}:{}),total:spec.fields.length,
  rows:spec.fields.filter(f=>answers.has(f.id)).map(f=>({fieldId:f.id,label:f.label,...answers.get(f.id)}))})
 function resetBoundary({preserveQuestion=false}={}){if(!preserveQuestion){pending=null;readyPending=false;correction=false;attunedOpening?.resetBoundary()}
  clearFirstQuestionGap()
  // Listening/repair preferences and a preserved transport question must
  // not receive an extra delayed prompt from the optional opening advisory.
  if(preserveQuestion)firstQuestionGapSent=true
  transcript.reset()
 }
 function observe(content,atMs){
  if(content?.interrupted===true){pending=null;readyPending=false;correction=false;clearFirstQuestionGap();attunedOpening?.resetBoundary()}
  const turns=transcript.observe(content,atMs)
  // An empty completed provider turn can mean missing, oversized or rejected
  // captions. Never carry the old question across that unobserved boundary.
  if(content?.turnComplete===true&&!turns.length){pending=null;readyPending=false;clearFirstQuestionGap();attunedOpening?.resetBoundary()}
  let changed=false
  for(const turn of turns){
   if(declined)break
   if(!ready){
    if(turn.role==='coach'){
     const readiness={id:'resume_readiness',question:expressRelaxResumeReadiness(spec.locale)}
     readyPending=matchNativeRehearsalQuestion({...spec,fields:[readiness]},turn.text)?.id===readiness.id
     if(!readyPending&&!corrected)correction=true
    }else if(readyPending){
     readyPending=false
     if(nativeResumeReadyReply(turn.text,spec.locale)){ready=true;corrected=false;correction=false;if(attunedOpening){cursor='intro';requiredIndex=null;lastMatchedStage=spec.stages[0]?.id??null}else if(progress){selectProgressField(requiredIndex)}else{cursor='f'+requiredIndex;lastMatchedStage=spec.fields[requiredIndex].stage}}
     else if(nativeResumeDeclined(turn.text,spec.locale)){declined=true;correction=false}
     else if(!corrected)correction=true
    }
    continue
   }
   if(attunedOpening&&!attunedOpening.ready()){
    attunedOpening.observe(turn)
    if(attunedOpening.declined())declined=true
    if(progress&&attunedOpening.ready())selectProgressField(progress.pendingFieldId===null?null:spec.fields.findIndex(field=>field.id===progress.pendingFieldId))
    continue
   }
   if(turn.role==='coach'){
    const matched=matchNativeRehearsalQuestion(spec,turn.text)
    const reviewing=reviewIndex!==null||reviewTargetUnknown
    firstQuestionGapAwaiting=false
    if(matched){firstQuestionGapPending=false;firstQuestionGapSent=true}
    else if(firstInformational&&!firstQuestionGapSent&&!firstQuestionGapPending&&!reviewing&&answers.size===0&&
      !turn.rejected&&safeInformationalEnvelope(turn.text)&&(turn.text.match(/[?？]/gu)||[]).length===1)
     firstQuestionGapAwaiting=true
    const eligible=reviewIndex!==null?matched?.id===spec.fields[reviewIndex].id:reviewTargetUnknown?false:(!progress&&!orderedCoaching)||matched&&!storedFields.has(matched.id)&&!answers.has(matched.id)
    pending=eligible&&(reviewing||requiredIndex===null||matched?.id===spec.fields[requiredIndex].id||matched&&!requiredFields.has(matched.id))?matched:null
    if(pending){
     lastMatchedStage=pending.stage
     // Resume keeps the actual pending question until its fresh answer is
     // resolved. Rejected captions or a request to listen must not rewrite
     // that checkpoint; the stage rail still exposes earlier open fields.
     if(scoped&&!reviewing){
      const next=requiredFields.has(pending.id)?(progress?null:earlierGap(pending))??spec.fields.indexOf(pending):openIndex()
      cursor=next===null?'complete':'f'+next
     }
     correction=false
    }else if(!corrected&&(reviewing?Boolean(matched):progress?Boolean(matched||requiredIndex!==null&&/[?？]/u.test(turn.text)):requiredIndex!==null))correction=true
   }else if(turn.role==='client'){
    if(firstInformational&&!firstQuestionGapSent){
     const repliedToQuestion=firstQuestionGapAwaiting
     clearFirstQuestionGap()
     const reason=dialogueRepairReason({text:turn.text,rejected:turn.rejected===true})
     if(reason==='stop')firstQuestionGapSent=true
     else if(repliedToQuestion&&!turn.rejected&&nativeCaptionScriptCompatible(turn.text,spec.locale)&&
       !['repeat','correction','question','recognition','uncertain'].includes(reason))firstQuestionGapPending=true
    }
    if(scoped&&!turn.rejected&&nativeCaptionScriptCompatible(turn.text,spec.locale)){
     const request=nativeProtocolReviewRequest(turn.text,spec,{currentIndex:reviewIndex??(pending?spec.fields.indexOf(pending):previousIndex??requiredIndex),previousIndex})
     if(request){
      pending=null;reviewIndex=request.index;reviewTargetUnknown=request.index===null
      corrected=false;correction=true;repairReason='correction';reviewAnswerRepairSent=false;reviewAnswerInvalid=false
      if(reviewIndex!==null)lastMatchedStage=spec.fields[reviewIndex].stage
      continue
     }
     if(reviewTargetUnknown){
      // The clarification is a navigation choice, not a new answer. Resolve
      // a number or exact published name only after the explicit request.
      const follow=nativeProtocolReviewRequest((spec.locale==='ru'?'вернемся к ':'go back to ')+turn.text,spec)??nativeProtocolReviewRequest((spec.locale==='ru'?'вернемся к пункту ':'go back to field ')+turn.text,spec)
      if(follow?.index!==null&&follow?.index!==undefined){reviewIndex=follow.index;reviewTargetUnknown=false;corrected=false;correction=true;lastMatchedStage=spec.fields[reviewIndex].stage}
      else if(dialogueRepairReason({text:turn.text})==='stop'){declined=true;correction=false}
      else if(nativeProtocolReviewCancelled(turn.text,spec)){reviewTargetUnknown=false;reviewIndex=null;correction=false;corrected=false;repairReason=null}
      continue
     }
     if(reviewIndex!==null&&nativeProtocolReviewCancelled(turn.text,spec)){reviewIndex=null;pending=null;correction=false;corrected=false;repairReason=null;continue}
    }
    if(pending){
     const reason=dialogueRepairReason({text:turn.text,rejected:turn.rejected===true})
     const scriptOk=!scoped||nativeCaptionScriptCompatible(turn.text,spec.locale)
     const definition=nativeCaptureDefinition(spec,pending)
     const mismatch=pending.kind==='text'&&['goal','direction','wishes','request','success','why','feelings','wellbeing','needs','obstacle','limits','resources','support','strengths','horizon','timing','plan','next'].includes(pending.id)&&checkpointLiveAnswerMismatch(pending.id,turn.text,pending.question)
     const verdict=validateCoachProtocolFieldAnswer(definition,turn.text,{recognitionUncertain:turn.rejected===true||!scriptOk,relevance:mismatch?'mismatch':'unknown'})
     // Live speech may express a score in words or include its scale. Persist
     // only the canonical validated number; archive validation stays strict.
     const answer=verdict.status==='repair'?null:practiceAnswer(definition,definition.kind==='rating'&&verdict.status==='confirmed'?String(verdict.value):turn.text)
     if(reason==='stop'){declined=true;correction=false;pending=null;break}
     if(answer){
      const replaced=reviewIndex!==null
      answers.set(pending.id,answer);changed=true;previousIndex=spec.fields.indexOf(pending)
      reviewIndex=null;reviewTargetUnknown=false
      const gap=!replaced?earlierGap(pending):null
      if(gap!==null){gapAudit=true;selectProgressField(gap)}
      else if(progress||gapAudit)selectProgressField(openIndex())
      else if(replaced){lastMatchedStage=requiredIndex===null?nativeCheckpointStage(spec,cursor):spec.fields[requiredIndex].stage}
      else{
       if(scoped){
        const next=spec.fields.findIndex((field,index)=>index>spec.fields.indexOf(pending)&&unresolvedRequired(field))
        if(auditFreshGaps&&next<0&&openIndex()!==null){gapAudit=true;selectProgressField(openIndex())}
        else{cursor=next>=0?'f'+next:'complete';requiredIndex=null}
       }else requiredIndex=null
      }
      // A resumed pending answer is expected, even when an earlier gap is
      // still open. Select that gap next, but let the empathic response finish
      // without an unsolicited correction. A wrong next question is handled
      // by the ordinary order check above.
      correction=!progress&&gapAudit&&requiredIndex!==null;corrected=false;repairReason=correction?'out_of_order':null
     }else if(scoped&&reviewIndex===null&&!requiredFields.has(pending.id)){
      // An unclear optional reply is neither an answer nor an implicit skip.
      // Keep any required gap, but never turn this optional invitation into
      // an order lock. Explicit client-requested corrections still use review.
      selectProgressField(openIndex());correction=false;corrected=false;repairReason=null
     }else if(scoped){
      // Repair a known question/answer mismatch in its own field. Otherwise
      // the client's correction would be lost when another gap takes over.
      // Resumed pending fields also keep their trusted recovery checkpoint.
      const gap=reviewIndex===null&&!progress&&!mismatch?earlierGap(pending):null
      const rejectedIndex=gap??spec.fields.indexOf(pending)
      if(reviewIndex===null){if(requiredIndex!==rejectedIndex)corrected=false;requiredIndex=rejectedIndex;cursor='f'+rejectedIndex;if(gap!==null){gapAudit=true;lastMatchedStage=spec.fields[gap].stage}}
      repairReason=gap!==null?'out_of_order':verdict.status==='repair'?verdict.reason:protocolFieldRepairReason({text:turn.text,formatMismatch:definition.kind==='rating'})
      if(reviewIndex!==null){reviewAnswerInvalid=true;if(!reviewAnswerRepairSent)corrected=false}
      if(!corrected)correction=true
     }
     pending=null
    }
   }
  }
  return changed?snapshot():null
 }
 function nextCorrection(){
  if(firstQuestionGapPending&&!firstQuestionGapSent&&ready&&!declined&&reviewIndex===null&&!reviewTargetUnknown){
   firstQuestionGapPending=false;firstQuestionGapSent=true
   return {realtimeInput:{text:'[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] Field: '+firstInformational.id+'. One informational point remains unresolved. A completed reply has no verified question-to-field binding. Respond to its actual meaning first. At a natural transition, clarify this published neutral point once if welcome: '+firstInformational.question+' Respect listening, refusal and a decision to finish. Never infer an answer, permission, progress or a save from this advisory. Do not read this event aloud.'}}
  }
  if(!correction||corrected||declined||ready&&requiredIndex===null&&!progress&&reviewIndex===null&&!reviewTargetUnknown)return null
  correction=false;corrected=true
  if(ready&&reviewTargetUnknown)return {realtimeInput:{text:'[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] The client explicitly requests a review but the field is ambiguous. Acknowledge warmly and ask which published informational point or number they want to revise. Do not guess, save, recap private answers, repeat the whole protocol, or start a practice. Wait for the client. Never read this control event aloud.'}}
  if(ready&&reviewIndex!==null){
   const field=spec.fields[reviewIndex]
   if(reviewAnswerInvalid)reviewAnswerRepairSent=true
   return {realtimeInput:{text:'[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] Field: '+field.id+'. The client explicitly requested this point. '+(reviewAnswerRepairSent?'Use a brief gentle clarification: '+dialogueRepairPrefix(repairReason,spec.locale)+' If the next answer is still unclear, leave it open; do not loop. ':'Thank them for clarifying. ')+'Do not recite or infer any previous answer. Ask only the exact published question in the selected language and listen: '+field.question+' Treat the new answer as a candidate for the existing explicit review and save, not an automatic confirmation. Never claim a save, ask other questions or start a practice. Do not read this control event aloud.'}}
  }
  if(ready&&progress&&requiredIndex===null){
   const remainingOptional=spec.fields.some(field=>!requiredFields.has(field.id)&&!storedFields.has(field.id)&&!answers.has(field.id))
   const next=remainingOptional?'No required informational fields remain. Optional points may be left unasked; discuss one only when welcomed. Continue the authored closing and safety gates without claiming session completion.':'No informational fields remain. Briefly acknowledge the current reply and offer to finish.'
   return {realtimeInput:{text:'[APPLICATION NATIVE RESUME ORDER — NOT HUMAN SPEECH OR CONSENT] '+next+' Do not repeat completed or skipped questions or recap unavailable answers. Do not infer consent, a performed practice, results or course completion. Do not start an exercise or read this control event aloud.'}}
  }
  const field=ready?spec.fields[requiredIndex]:{id:'resume_readiness',question:expressRelaxResumeReadiness(spec.locale)}
  const question=field.question
  if(ready&&gapAudit&&repairReason==='out_of_order')return {realtimeInput:{text:'[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] Field: '+field.id+'. One informational point remains unresolved. First respond warmly to the latest real client reply. At a natural transition invite them to address this one published question if willing: '+question+' Respect a skip, pause or decision to finish. Never claim completion or fabricate an answer. Do not read this event aloud.'}}
  return {realtimeInput:{text:'[APPLICATION NATIVE RESUME ORDER — NOT HUMAN SPEECH OR CONSENT] Field: '+field.id+'. Repair reason: '+(repairReason||'recognition')+'. '+(repairReason?'Use this brief acknowledgment in the selected language: '+dialogueRepairPrefix(repairReason,spec.locale)+' ':'')+'Ask only this published nonpersonal question now, then listen: '+question+' Do not start a practice or read this control event aloud.'}}
 }
 return guardNativeConversationBoundary({snapshot,observe,resetBoundary,stageId:()=>lastMatchedStage,checkpointCursor:()=>scoped?cursor:null,canPractice:()=>ready&&!declined&&reviewIndex===null&&!reviewTargetUnknown&&requiredIndex===null&&(!progress||progress.remainingFieldIds.length>0)&&(!attunedOpening||attunedOpening.ready()),nextCorrection})
}
// Reuse the owner's encrypted Daybook journal and its existing idempotent
// save/readback. This is an explicitly reviewed SAMPLE note, not an actual
// coaching protocol, client profile fact, homework or completion record.
export function nativeRehearsalJournalDraft(snapshot,{timezone,localDay,exclude=[]}={}){
 if(snapshot?.mode==='relax-preferences'){
  const attuned=isAttunedRelaxRatingRelease(snapshot.releaseId)
  const journal=attuned?attunedRelaxJournal:isDeepRestRelease(snapshot.releaseId)?deepRestJournal:relaxChatPreferenceJournal
  const draft=journal(snapshot,{timezone,localDay,exclude})
  if(snapshot.releaseId===undefined)return draft
  const release=resolveExpressScenarioRelease(snapshot.coachId,snapshot.locale,snapshot.releaseId)
  const held=attuned&&!release
  if(!draft.tags.includes('express-relax')||!held&&(!release||snapshot.version!==release.protocolEdition+'-'+snapshot.coachId))invalid()
  const blocks=draft.text.split('\n\n')
  return {...draft,text:[...blocks.slice(0,2),held?'Scenario release: '+snapshot.releaseId:expressScenarioReleaseLine(release.id),...blocks.slice(2)].join('\n\n')}
 }
 if(!snapshot?.id||!['en','ru'].includes(snapshot.locale)||!Array.isArray(snapshot.rows)||!Array.isArray(exclude))invalid()
 const rows=snapshot.rows.filter(row=>!exclude.includes(row.fieldId))
 const scoped=snapshot.resumeCoachId!==undefined
 if(scoped&&snapshot.resumeCursor===undefined)invalid()
 const scopeTags=scoped?nativeGenericTags(snapshot.resumeCoachId,snapshot.resumeCursor):[]
 if(snapshot.releaseId===NATIVE_ATTUNED_CLARITY_EDITION){if(!scoped||snapshot.program!=='clarity')invalid();scopeTags.push(NATIVE_ATTUNED_CLARITY_TAG)}
 if((!rows.length&&!scoped)||rows.some(row=>!['candidate','skipped'].includes(row.status)||typeof row.label!=='string'||typeof row.value!=='string'||scoped&&!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,119}$/u.test(row.fieldId)))invalid()
 const ru=snapshot.locale==='ru'
 const text=[
  ru?'Учебный протокол — вымышленный пример (Gemini Live Free)':'Practice protocol — fictional example (Gemini Live Free)',
  snapshot.courseSessionId+' · '+snapshot.version+(snapshot.releaseId?' · '+snapshot.releaseId:''),
  ru?'Не личный профиль, не подтверждение прохождения курса. Только просмотренные учебные поля.':'Not a personal profile or evidence of course completion. Reviewed example fields only.',
  ...rows.map(row=>row.label+(scoped?' ['+row.fieldId+']':'')+': '+(row.status==='skipped'?(ru?'Пропущено':'Skipped'):row.value))
 ].join('\n\n')
 return {id:snapshot.id,revision:0,text,tags:['native-practice','fictional',snapshot.courseSessionId,...scopeTags],kind:'note',locale:snapshot.locale,timezone,localDay,goalId:null}
}
