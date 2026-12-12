import 'server-only'
import {createHash,randomUUID} from 'node:crypto'
import {AppError,onlyKeys,requireUUID} from '../assessments/contracts.js'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {withMyCoachAcquaintance as withStoredAcquaintance} from './personal-coaching.js'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {readPublishedCoachLiveVoice} from './coach-live-voice-editorial.js'
import {acquaintanceTemplateView} from '../coaching/acquaintance-template-view.mjs'
import {privateAcquaintanceGeminiConfig,acquaintanceGeminiLiveTurn,authoredAcquaintanceOpening,decodeAcquaintancePcm} from '../coaching/acquaintance-gemini-live.mjs'
import {mayRenderPublicGeminiAudio,mayUsePrivateGeminiAudio} from '../coaching/gemini-public-audio-regions.mjs'
import {geminiFreeLiveConfig} from '../coaching/gemini-live-free.mjs'
import {configuredAcquaintanceFreeProject,verifyAcquaintanceFreeProject} from '../coaching/gemini-unbilled-project.mjs'
import {validGoogleProjectIdentity} from '../coaching/google-unbilled-project.mjs'
import {buildCoachAcquaintanceLiveSetup} from '../coaching/coach-session-director.mjs'
import {lockedCoachSessionVoice,selectGeminiCoachVoice} from '../coaching/gemini-voice-catalog.mjs'
import {withCoachContext} from '../coaching/context-cloud-messages.mjs'
import {getCoachPersona,localCoachText,normalizeCoachSettings,coachSessionHref,PUBLIC_COACH_PERSONA_IDS} from '../coaching/persona-registry.mjs'
import {coachDialoguePolicy,unsolicitedCoachExitOffer} from '../coaching/unified-coach-policy.mjs'
import {normalizeCoachingBrainInput,coachingBrainSafety,classifyCoachingResistance,coachingBrainBoundary} from '../personal-coaching/coaching-brain.mjs'
import {understandCoachingTurn} from '../personal-coaching/coaching-turn-understanding.mjs'
import {coachOpeningNameCandidate,coachExplicitNameCorrection} from '../coaching/coach-opening-protocol.mjs'
import {coachProtocolEvidenceVeto} from '../coaching/coach-protocol-relevance.mjs'
import {checkpointVolunteeredEvidence} from '../coaching/coach-course-question-binding.mjs'
import {buildCoachPersonalityCoreInstruction} from '../coaching/coach-personality-core.mjs'
import {buildCoachBiographyInstruction} from '../coaching/coach-biographies.mjs'
import {buildCoachMatrixInstruction} from '../coaching/coach-personality-matrix.mjs'
import {coachLooksLikeProtocolText,coachReviewableStreamReply} from '../coaching/coach-stream-format.mjs'
import {ACQUAINTANCE_TEXT_POLICY_VERSION,ACQUAINTANCE_PRIVATE_POLICY_VERSION,ACQUAINTANCE_RELAY_CONSENT_MS,ACQUAINTANCE_QUESTIONS,ACQUAINTANCE_FIELDS,ACQUAINTANCE_PROFILE_FIELDS,acquaintanceScenario,acquaintanceTurnFactLimit,coachAnswerEvidenceInvalid,acquaintanceClock,acquaintanceStageAt,createAcquaintanceSessionProtocol,advanceAcquaintanceProtocolStage,issueAcquaintanceProtocolQuestion,checkAcquaintanceProtocolAnswer,recordVolunteeredAcquaintanceFact,markAcquaintanceProtocolReview,recordAcquaintanceProtocolReaction,acquaintanceStageQuestions,applyReviewedAcquaintance,projectAcquaintanceProfile} from '../coaching/coach-acquaintance.mjs'
import {ACQUAINTANCE_COACH_CONTEXT_FIELDS,selectAcquaintanceCoachFacts} from '../coaching/coach-acquaintance-context.mjs'
import {planAcquaintanceReaction} from '../coaching/coach-acquaintance-reaction.mjs'
import {issueCoachRecoveryProof,verifyCoachRecoveryProof} from '../coaching/coach-session-recovery.mjs'
import {ACQUAINTANCE_V5_SCENARIO_VERSION,ACQUAINTANCE_V5_TOPIC_COUNT} from '../coaching/acquaintance-v5-scenario.mjs'
import {acquaintanceV5Coverage,acquaintanceV5Questions,isAcquaintanceTopicStale} from '../coaching/acquaintance-v5-coverage.mjs'

const langs=['en','ru','es'], schema='hh-acquaintance-store-v1'
const acquaintancePolicy=Object.freeze({
 version:ACQUAINTANCE_PRIVATE_POLICY_VERSION,
 notices:Object.freeze({
  en:'Google Gemini Live processes your messages, optional microphone audio and recent conversation to generate coach replies. Relevant confirmed details from your private acquaintance profile are used automatically by your other AI coaches and may be included when an approved private provider needs them. This feature requires the project’s approved private processing configuration. Your conversation is encrypted in your account. Raw audio is not stored. Only details confirmed by you are shared. You can edit, delete or disable profile sharing in your account.',
  ru:'Google Gemini Live получает ваши сообщения, реплики текущей встречи и, при использовании микрофона, аудио для ответа коуча. Подтверждённые сведения из личного профиля знакомства автоматически доступны всем вашим AI-коучам и могут передаваться одобренному частному провайдеру, когда они нужны для ответа. Функция работает только в конфигурации, одобренной для обработки личных данных. Текст встречи хранится в аккаунте в зашифрованном виде. Аудио не сохраняется. В общий профиль попадают только сведения, подтверждённые вами. Вы можете изменить или удалить их либо отключить общий доступ в кабинете.',
  es:'Google Gemini Live procesa tus mensajes, la conversación reciente y, si usas el micrófono, tu audio para generar la respuesta del coach. Los datos confirmados de tu perfil privado están disponibles automáticamente para tus otros coaches de IA y pueden enviarse al proveedor privado aprobado cuando sean necesarios para responder. La función requiere la configuración de tratamiento privado aprobada para el proyecto. La conversación se guarda cifrada en tu cuenta. El audio no se almacena. Solo se comparten datos que tú has confirmado. Puedes editarlos, eliminarlos o desactivar el uso compartido en tu cuenta.',
 }),
})
const guidedPolicy=Object.freeze({
 version:ACQUAINTANCE_TEXT_POLICY_VERSION,
 notices:Object.freeze({
  en:'Your answers are stored in your encrypted account. When available, Gemini reads the prepared coach questions. Only the facts you confirm become available to your other AI coaches; relevant confirmed facts may be processed by the approved model provider when a coach responds. Raw audio is not stored.',
  ru:'Ваши ответы хранятся в зашифрованном аккаунте. Когда голос доступен, Gemini озвучивает подготовленные вопросы коуча. Другим AI-коучам доступны только подтверждённые вами сведения; нужные для ответа данные могут обрабатываться одобренным провайдером модели. Исходное аудио не сохраняется.',
  es:'Tus respuestas se guardan cifradas en tu cuenta. Cuando está disponible, Gemini lee las preguntas preparadas del coach. Solo los datos que confirmas están disponibles para tus otros coaches de IA; los datos pertinentes pueden ser procesados por el proveedor de modelos aprobado cuando un coach responde. El audio original no se almacena.',
 }),
})
const empty=()=>({schema,profile:null,encounter:null,sessions:[],skipped:[]})
const invalid=(status=400)=>new AppError('MY_COACH_ACQUAINTANCE_INVALID',status)
const stateOf=raw=>{
 if(raw===null)return empty()
 if(raw?.schema!==schema)throw invalid(503)
 // Earlier records already belong to the authenticated account. Reuse an existing
 // source identifier so repeated reads of a legacy record yield the same ID.
 const firstFact=Object.values(raw.profile?.fields||{}).sort((a,b)=>String(a.recordedAt).localeCompare(String(b.recordedAt)))[0]
 return {...raw,protocolId:raw.protocolId||raw.profile?.protocolId||firstFact?.source?.protocolId||raw.encounter?.id||null}
}
function encounterSummary(e){
 return {id:e.id,personaId:e.personaId,...(e.originPersonaId?{originPersonaId:e.originPersonaId}:{}),locale:e.locale,startedAt:e.startedAt,endedAt:e.endedAt??(e.closed?e.startedAt+180000:null),
  reviewed:e.reviewed===true,consentScope:e.consentScope,consentRevision:e.consentRevision,policyVersion:e.policyVersion,scenarioVersion:e.protocol?.scenarioVersion||'hh-coach-acquaintance-v3'}
}
function receipt(s,input){
 const previous=(s.receipts||[]).find(row=>row.id===input.operationId)
 if(previous&&previous.signature!==signature(input))throw invalid(409)
 return Boolean(previous)
}
function signature(input){
 // The digest contains no private text and ignores object property ordering.
 return createHash('sha256').update(JSON.stringify([input.action,input.encounterId,input.revision,input.profileRevision,
  input.field,input.value,input.shareApproved,[...(input.approvedFields||[])].sort(),
  ...(input.corrections?[Object.entries(input.corrections).sort(([a],[b])=>a.localeCompare(b))]:[]),
  ...(input.decisions?[input.scenarioVersion,input.templateVersion,input.decisions.map(d=>[d.field,d.answerId,d.decision,d.value??null])]:[])])).digest('hex')
}
function remember(s,input){
 if(input.operationId)s.receipts=[{id:input.operationId,signature:signature(input)},...(s.receipts||[])].slice(0,24)
}
const pick=(l,en,ru,es)=>({en,ru,es})[l]
const turnQuotaMessage=locale=>pick(locale,
 'The dialogue limit has been reached. You can still review and save your answers.',
 'Достигнут лимит диалога. Вы можете проверить и сохранить свои ответы.',
 'Se alcanzó el límite del diálogo. Puedes revisar y guardar tus respuestas.')
const cap=600, maxTurns=10
// Symbols are copied across in-process transitions and omitted from encrypted JSON.
const resolvedTemplate=Symbol('resolved acquaintance template')
const registryEnabled=()=>process.env.HH_PROTOCOL_REGISTRY_ENABLED==='true'
function encounterScenario(e,locale=e.locale){
 return e[resolvedTemplate]?acquaintanceTemplateView(e[resolvedTemplate],locale):acquaintanceScenario(locale,e.protocol?.scenarioVersion)
}
async function withMyCoachAcquaintance(config,actor,work,options){
 return withStoredAcquaintance(config,actor,async(record,context)=>{
  const encounter=record?.encounter
  if(encounter&&!options?.allowDelete&&authorizedEncounter(context.consent,encounter)&&(registryEnabled()||encounter.protocol?.templateVersion)){
   const version=encounter.protocol?.templateVersion||encounter.protocol?.scenarioVersion||'hh-coach-acquaintance-v3'
   const template=await resolveProtocolTemplate(context.db,{sessionId:'acquaintance',templateVersion:version})
   if(template.schemaVersion!==(encounter.protocol?.scenarioVersion||'hh-coach-acquaintance-v3'))throw invalid(409)
   acquaintanceTemplateView(template,encounter.locale)
   encounter[resolvedTemplate]=template
  }
  return work(record,context)
 },options)
}
const qById=(id,e,locale=e.locale)=>encounterScenario(e,locale).questions.find(row=>row.id===id)
const priorReply=(e,turnId)=>{const index=e.turns.findIndex(t=>t.id===turnId&&t.role==='user');const next=index>=0?e.turns[index+1]:null;return next?.role==='assistant'?next.content:''}
function provider(env,policyVersion,country,consent=null){
 if(env.HH_COACH_ACQUAINTANCE_ENABLED==='false')return null
 if(policyVersion!==guidedPolicy.version&&(consent===null||accountInference(consent))){
  const config=privateAcquaintanceGeminiConfig(env)
  if(config)return {config,policy:acquaintancePolicy,voiceMode:'private_dialogue'}
 }
 // Never change the processing class of a running introduction. In particular,
 // upgrading the deployment cannot release earlier first-party answers to Google.
 const config=policyVersion===acquaintancePolicy.version||!mayRenderPublicGeminiAudio(country)?null:geminiFreeLiveConfig(env)
 return {config,policy:policyVersion===acquaintancePolicy.version?{...guidedPolicy,version:policyVersion}:guidedPolicy,voiceMode:config?'public_prompts':'unavailable'}
}
const encounterScope='individual_introduction'
const nativeTransport='gemini_live_duplex'
const textTransport='first_party_text'
const textProvider={policy:guidedPolicy,voiceMode:'unavailable'}
const requiresNativeTransport=()=>new AppError('MY_COACH_ACQUAINTANCE_RELAY_REQUIRED',409)
function nativeAcquaintanceProvider(env,country){
 if(!mayUsePrivateGeminiAudio(country))throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_REGION_UNAVAILABLE',503)
 const vendor=privateAcquaintanceGeminiConfig(env)
 if(!vendor)throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
 return vendor
}
const directReview='owner_reviewed_introduction'
const revisionOf=consent=>Number(consent?.revision||0)
const accountInference=consent=>consent?.memory_enabled===true&&consent.sensitive_enabled===true&&consent.third_party_inference_enabled===true
const ownerMayEdit=consent=>consent===null||(consent?.memory_enabled===true&&consent.sensitive_enabled===true)
const mayStart=ownerMayEdit
function authorizedEncounter(consent,e){
 if(!e||![acquaintancePolicy.version,guidedPolicy.version].includes(e.policyVersion)||e.consentRevision!==revisionOf(consent))return false
 return consent===null?e.consentScope===encounterScope:e.policyVersion===guidedPolicy.version?ownerMayEdit(consent):accountInference(consent)
}
function approved(config,consent,e){
 if(!config||!authorizedEncounter(consent,e))throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
}
function requireRecovery(e){
 if(!e.recovery?.mode)throw new AppError('MY_COACH_ACQUAINTANCE_RECOVERY_REQUIRED',409)
}
// Only facts expressly written by the owner or selected in a disclosed introduction
// are available on the direct path. A missing settings row never releases old sessions.
function visibleProfile(profile,consent){
 if(!profile||consent?.memory_enabled===true)return profile
 if(consent!==null)return null
 return {...profile,fields:Object.fromEntries(Object.entries(profile.fields||{}).filter(([,row])=>
  row?.source?.kind==='owner_edit'||row?.source?.kind===directReview))}
}
function current(raw,id){
 const s=stateOf(raw),e=s.encounter
 if(!e||e.id!==id)throw new AppError('MY_COACH_ACQUAINTANCE_ENCOUNTER_CHANGED',409)
 return {s,e}
}
function encounterSkipped(e){
 return [...(e?.priorSkipped||[]),...(e?.skipped||[])]
}
function eligibleQuestions(profile,e,now,{ignorePending=false}={}){
 const stage=acquaintanceStageAt(e.startedAt,now,e.protocol?.scenarioVersion||'hh-coach-acquaintance-v3')
 if(!stage.mayAsk||stage.id==='review'||(!ignorePending&&(e.protocol?.currentQuestion?.status==='awaiting_answer'||e.protocol?.currentQuestion?.status==='needs_clarification')))return []
 const alreadyAsked=new Set(e.protocol?.stages?.flatMap(x=>x.questionIds)||[])
 if(e.protocol?.scenarioVersion===ACQUAINTANCE_V5_SCENARIO_VERSION){
  const coverage=acquaintanceV5Coverage({profile,protocol:e.protocol,reuseProfile:e.reuseProfile===true,now,skipped:encounterSkipped(e)})
  return acquaintanceV5Questions({locale:e.locale,questions:encounterScenario(e).questions,coverage,issued:[...alreadyAsked],
   variant:createHash('sha256').update(e.id).digest()[0]})
   .filter(q=>!e.greetingUsedName||q.field!=='preferred_name')
 }
 const saved=new Set(ACQUAINTANCE_FIELDS.filter(field=>profile?.fields?.[field]?.status==='cleared'||
  e.reuseProfile&&profile?.fields?.[field]?.status==='confirmed'))
 if(e.greetingUsedName)saved.add('preferred_name')
 const checked=new Set((e.protocol?.answers||[]).filter(a=>['needs_review','confirmed_by_client','skipped_by_client','unresolved','not_explored'].includes(a.status)).map(a=>a.field))
 const skipped=new Set(encounterSkipped(e))
 const bank=[...acquaintanceStageQuestions(stage.id),...ACQUAINTANCE_QUESTIONS]
 return [...new Set(bank)].filter(q=>!alreadyAsked.has(q.id)&&!saved.has(q.field)&&!checked.has(q.field)&&!skipped.has(q.field))
  .map(q=>qById(q.id,e))
}
function nextQuestion(profile,e,now,options){
 return eligibleQuestions(profile,e,now,options)[0]||null
}
function finishGuidedQuestions(encounter,now){
 encounter.closed=true
 encounter.endedAt=Math.min(now,encounter.startedAt+180000)
 return pick(encounter.locale,'You can now review your answers.','Теперь можно проверить свои ответы.','Ahora puedes revisar tus respuestas.')
}
function nativeQuestion(s,e,consent,now){
 if(!acquaintanceClock(e.startedAt,now).mayAsk)return null
 const pending=e.protocol.currentQuestion
 if(['awaiting_answer','needs_clarification'].includes(pending?.status)){
  const question=qById(pending.questionId,e)
  return question?{id:question.id,question:pending.clarificationQuestion||question.question,pending:true}:null
 }
 const question=nextQuestion(visibleProfile(s.profile,consent),e,now)
 return question?{id:question.id,question:question.question,pending:false}:null
}
function currentAcquaintanceFacts(profile,allowedFields,now=Date.now()){
 return projectAcquaintanceProfile(profile,{shareApproved:true,allowedFields})
  .filter(({id,recordedAt})=>!isAcquaintanceTopicStale(id,recordedAt,now))
}
function contextForTurn(s,e,consent){
 if(!e.reuseProfile)return null
 const stage=acquaintanceStageAt(e.startedAt,Math.max(e.startedAt,Date.now()),e.protocol?.scenarioVersion||'hh-coach-acquaintance-v3')
 const stageFields=e.protocol?.scenarioVersion===ACQUAINTANCE_V5_SCENARIO_VERSION?
  encounterScenario(e).stages.find(row=>row.id===stage.id)?.fields||[]:
  acquaintanceStageQuestions(stage.id).map(row=>row.field)
 const fields=[...new Set(['communication_preferences','address_style','conversation_style','support_preferences',
  ...stageFields.filter(field=>field!=='preferred_name'),'priorities'])]
 const rows=currentAcquaintanceFacts(visibleProfile(s.profile,consent),fields)
 const items=fields.map(field=>rows.find(row=>row.id===field)).filter(Boolean).slice(0,3)
  .map(row=>({kind:'preferences',sourceKind:'client_preference',text:row.id+' · '+row.value.slice(0,100)}))
 return {version:2,purpose:'coaching_dialogue',items}
}
function recoveryProgress(state,consent,active,locale,{reuseProfile=true,now=Date.now()}={}){
 const checkpoint=active?.protocol?.currentQuestion
 const remainingSeconds=active&&!active.closed&&!active.reviewed?Math.max(0,Math.ceil((active.startedAt+180000-now)/1000)):0
 const pending=remainingSeconds>0&&['awaiting_answer','needs_clarification'].includes(checkpoint?.status)
 const topicCoverage=acquaintanceV5Coverage({profile:visibleProfile(state.profile,consent),reuseProfile:reuseProfile&&active?.reuseProfile!==false,now,
  protocol:active?.protocol?.scenarioVersion===ACQUAINTANCE_V5_SCENARIO_VERSION?active.protocol:null,
  skipped:[...(state.skipped||[]),...encounterSkipped(active)]})
 return {remainingSeconds,
  pendingQuestion:pending?(checkpoint.clarificationQuestion||qById(checkpoint.questionId,active,locale)?.question||null):null,
  topicCoverage:topicCoverage.map(row=>pending&&row.field===checkpoint.field&&row.status==='unknown'?
   {...row,status:'awaiting_answer'}:row)}
}
function view(s,consent,now=Date.now()){
 const permissions={memoryEnabled:consent?.memory_enabled===true,inferenceAllowed:accountInference(consent),memoryChoiceRecorded:consent!==null,
  ownerProfileEditable:ownerMayEdit(consent),introductionMayStart:mayStart(consent),encounterAuthorized:authorizedEncounter(consent,s.encounter),
  memoryConsent:{memory_enabled:consent?.memory_enabled===true,sensitive_enabled:consent?.sensitive_enabled===true,
   third_party_inference_enabled:consent?.third_party_inference_enabled===true,revision:revisionOf(consent)}}
 if(consent!==null&&!permissions.memoryEnabled)return {...permissions,profileRevision:0,profile:[],encounter:null}
 const e=permissions.encounterAuthorized?s.encounter:null
 const restricted=permissions.memoryEnabled&&!permissions.encounterAuthorized?s.encounter:null
 const protocol=e?.protocol
 const archiveVisible=row=>accountInference(consent)||authorizedEncounter(consent,row)
 const sessions=(s.sessions||[]).filter(archiveVisible)
 const history=[...(s.history||[]).filter(archiveVisible),...sessions.map(encounterSummary)]
 const encounters=[...(e?[encounterSummary(e)]:[]),...new Map(history.map(row=>[row.id,row])).values()]
 const profile=visibleProfile(s.profile,consent)
 const fields=projectAcquaintanceProfile(profile,{shareApproved:true,allowedFields:ACQUAINTANCE_PROFILE_FIELDS})
 return {...permissions,acquaintanceProtocolId:permissions.memoryEnabled||e||fields.length||encounters.length?s.protocolId||null:null,updatedAt:fields.map(row=>row.recordedAt).sort().at(-1)||null,encounters,
  profileRevision:s.profile?.revision||0,profile:fields,
  ...recoveryProgress(s,consent,e&&!e.reviewed?e:null,e?.locale,{now}),
  sessions:sessions.slice(0,2).map(x=>({id:x.id,personaId:x.personaId,locale:x.locale,startedAt:x.startedAt,endedAt:x.endedAt,reviewed:x.reviewed,protocol:x.protocol,turns:(x.turns||[]).filter(t=>t.content).map(({audioDigest,...turn})=>turn)})),
  encounter:e?{id:e.id,...(e[resolvedTemplate]?{template:encounterScenario(e)}:{}),personaId:e.personaId,...(e.originPersonaId?{originPersonaId:e.originPersonaId}:{}),consentRevision:e.consentRevision,policyVersion:e.policyVersion,locale:e.locale,reviewed:e.reviewed===true,scenarioVersion:protocol?.scenarioVersion||'hh-coach-acquaintance-v3',deadlineAt:e.startedAt+180000,
   ...(e.transport?{transport:e.transport}:{}),
   phase:e.closed?'ended':acquaintanceClock(e.startedAt,Math.max(now,e.startedAt)).phase,
   continuity:e.recovery?{mode:e.recovery.mode,chosenAt:e.recovery.chosenAt}:null,
   turns:e.turns.filter(t=>t.content).map(({audioDigest,...turn})=>turn),candidates:e.candidates,pending:Boolean(e.pending&&now<e.pending.startedAt+22000),revision:e.revision,
   protocol:protocol?{version:protocol.version,scenarioVersion:protocol.scenarioVersion,...(protocol.templateVersion?{templateVersion:protocol.templateVersion}:{}),revision:protocol.revision,activeStageId:protocol.activeStageId,
    stages:protocol.stages.map(({id,index,status,openedAt,closedAt,questionIds,answerIds})=>({id,index,status,openedAt,closedAt,questionIds,answerIds})),
    currentQuestion:protocol.currentQuestion?{questionId:protocol.currentQuestion.questionId,field:protocol.currentQuestion.field,stageId:protocol.currentQuestion.stageId,status:protocol.currentQuestion.status,attempt:protocol.currentQuestion.attempt||0}:null,
    answers:protocol.answers.map(({id,questionId,field,stageId,status,checkStatus,checkedAt,evidenceQuote,normalizedValue,clarificationQuestion,attempt})=>({id,questionId,field,stageId,status,checkStatus,checkedAt,evidenceQuote,normalizedValue,clarificationQuestion,attempt})),
    reactions:protocol.reactions||[]}:null}:restricted?{
   id:restricted.id,personaId:restricted.personaId,locale:restricted.locale,consentRevision:restricted.consentRevision,
   policyVersion:restricted.policyVersion,reviewed:restricted.reviewed===true,revision:restricted.revision,
   deadlineAt:restricted.startedAt+180000,phase:'ended',turns:[],candidates:[],pending:false,protocol:null}:null}
}
function publicQuestionVoiceConfigured(env,country,getAccessToken,personaId,locale){
 return typeof getAccessToken==='function'&&Boolean(geminiFreeLiveConfig(env)&&configuredAcquaintanceFreeProject(env,country))&&
  validGoogleProjectIdentity(env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID,env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER)&&
  (!personaId||Boolean(lockedCoachSessionVoice(personaId,locale)))
}
export function myCoachAcquaintanceAvailability(env=process.env,encounter=null,country=null,consent=null,getAccessToken=null){
 const p=provider(env,encounter?.policyVersion,country,consent)
 const publicQuestionVoiceAvailable=Boolean(p)&&
  (!encounter||encounter.transport===textTransport&&encounter.policyVersion===guidedPolicy.version)&&
  publicQuestionVoiceConfigured(env,country,getAccessToken,encounter?.personaId,encounter?.locale)
 // Configured private Gemini is not an admitted My Coach voice transport.
 // Public authored questions keep their separate, bounded read-aloud path.
 const voiceMode=publicQuestionVoiceAvailable?'public_prompts':'unavailable'
 return {available:Boolean(p),provider:'gemini_live',policy:p?.policy||null,voiceMode,
  publicQuestionVoiceAvailable,
  privateVoiceAvailable:false,speechAvailable:publicQuestionVoiceAvailable,
  ...(voiceMode==='unavailable'?{unavailableReason:'gemini_voice_unavailable'}:{})}
}
export async function readMyCoachAcquaintance(config,actor,env=process.env,country=null,getAccessToken=null,archiveLocale=null){
 if(archiveLocale!==null&&!['en','ru','es'].includes(archiveLocale))throw invalid()
 return withMyCoachAcquaintance(config,actor,async(raw,{consent,db})=>{
  const state=view(stateOf(raw),consent)
  const e=state.encounter
  if(archiveLocale){
   // Project only the records already authorized by the owner-scoped reader.
   const editions=new Map()
   const current=raw?.encounter?.[resolvedTemplate]
   if(current)editions.set(current.templateVersion,current)
   for(const row of [e,...(state.sessions||[])]){
    const version=row?.protocol?.templateVersion
    if(!version)continue
    if(!editions.has(version))editions.set(version,await resolveProtocolTemplate(db,{sessionId:'acquaintance',templateVersion:version}))
    const template=editions.get(version)
    if(template.schemaVersion!==row.protocol.scenarioVersion)throw invalid(409)
    row.archiveTemplate={...acquaintanceTemplateView(template,archiveLocale),locale:archiveLocale}
   }
  }
  const active=e&&(e.phase!=='ended'||(!e.reviewed&&e.candidates?.length))?e:null
  const canContinue=state.remainingSeconds>0&&(e?.transport===textTransport||e?.policyVersion===acquaintancePolicy.version)
  const textEnabled=env.HH_COACH_ACQUAINTANCE_ENABLED!=='false'
  const voiceEnabled=e&&e.transport!==textTransport&&mayUsePrivateGeminiAudio(country)&&privateAcquaintanceGeminiConfig(env)&&selectGeminiCoachVoice(e.personaId,e.locale)
  const href=canContinue&&actor.claims?.session_id&&(textEnabled||voiceEnabled)?coachSessionHref(e.locale,e.personaId):null
  return {...myCoachAcquaintanceAvailability(env,active,country,consent,getAccessToken),...state,serverTime:Date.now(),
   freePilotAvailable:env.HH_COACH_ACQUAINTANCE_ENABLED!=='false'&&env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED==='true'&&practitionerEmailAllowed(actor)&&mayRenderPublicGeminiAudio(country),
   ...(href?{continuation:{href:href+'&acquaintance=continue'}}:canContinue?{continuationUnavailable:true}:{}),
   recoveryPolicy:provider(env,null,country,consent)?.policy||null}
 },{allowReadWithoutConsent:true})
}
function recoveryContext(s,consent,actor,input,now,{native=false,text=false}={}){
 const previous=s.encounter
 const restored=authorizedEncounter(consent,previous)?previous:null
 const deadlineAt=restored?restored.startedAt+180000:null
 const active=Boolean(restored&&!restored.closed&&!restored.reviewed&&deadlineAt>now)
 const facts=input.reuseProfile?projectAcquaintanceProfile(visibleProfile(s.profile,consent),
  {shareApproved:true,allowedFields:ACQUAINTANCE_PROFILE_FIELDS}):[]
 const returning=Boolean(restored||facts.length||s.history?.some(row=>authorizedEncounter(consent,row)))
 const canContinue=!active||
  (native?restored.transport!==textTransport&&restored.locale===input.locale:
   text?restored.personaId===input.personaId&&restored.locale===input.locale:
   !restored.transport)
 const modes=returning?(canContinue?['continue','restart']:['restart']):['start']
 const binding=['acquaintance',actor.id,input.personaId,input.locale,input.reuseProfile,input.policyVersion,
  revisionOf(consent),s.protocolId,s.profile?.revision||0,previous?.id||null,previous?.revision||0,deadlineAt,active,returning,native,text,
  native||text?actor.claims?.session_id:null]
 return {binding,modes,active,restored,facts,deadlineAt}
}
function validateRecoveryEntry(input){
 if(typeof input.reuseProfile!=='boolean')throw invalid()
 const persona=getCoachPersona(input.personaId)
 if(!persona||!PUBLIC_COACH_PERSONA_IDS.includes(persona.id)||persona.id!==input.personaId||!langs.includes(input.locale))throw invalid()
 return persona
}
export async function prepareMyCoachAcquaintance(config,actor,input,env=process.env,country=null,{native=false,text=false,getAccessToken=null}={}){
 onlyKeys(input,['action','personaId','locale','reuseProfile','policyVersion'])
 validateRecoveryEntry(input)
 if(native)nativeAcquaintanceProvider(env,country)
 if((native||text)&&!actor.claims?.session_id)throw invalid(409)
 if(text&&env.HH_COACH_ACQUAINTANCE_ENABLED==='false')throw new AppError('MY_COACH_ACQUAINTANCE_UNAVAILABLE',503)
 return withMyCoachAcquaintance(config,actor,async(raw,{db,consent})=>{
  const p=text?textProvider:provider(env,null,country,consent)
  if(!p||p.policy.version!==input.policyVersion||!mayStart(consent)||native&&p.voiceMode!=='private_dialogue')
   throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
  const now=Date.now(),state=stateOf(raw)
  const {binding,modes,active,restored,facts}=recoveryContext(state,consent,actor,input,now,{native,text})
  const template=registryEnabled()?await resolveProtocolTemplate(db,{sessionId:'acquaintance'}):null
  if(template)binding.push(template.templateVersion,active?restored?.[resolvedTemplate]?.templateVersion||null:null)
  return {recovery:{...(template?{startTemplate:acquaintanceTemplateView(template,input.locale)}:{}),
   ...(active&&restored?.[resolvedTemplate]?{continueTemplate:encounterScenario(restored,input.locale)}:{}),proof:issueCoachRecoveryProof(config.encryptionKey,binding,now),modes,
   ...(text?{publicQuestionVoiceAvailable:publicQuestionVoiceConfigured(env,country,getAccessToken,input.personaId,input.locale)}:{}),
   protocolId:state.protocolId,encounterId:restored?.id||null,previousCoach:restored?.personaId||null,
   ...recoveryProgress(state,consent,active?restored:null,input.locale,{reuseProfile:input.reuseProfile,now}),
   facts:facts.filter(({id,recordedAt})=>!isAcquaintanceTopicStale(id,recordedAt,now)).slice(0,3).map(({id,value})=>({id,value}))}}
 })
}
export async function startMyCoachAcquaintance(config,actor,input,env=process.env,country=null){
 return startEncounter(config,actor,input,{env,country,native:false})
}

export async function startMyCoachAcquaintanceSession(config,actor,input,{env=process.env,country=null}={}){
 nativeAcquaintanceProvider(env,country)
 if(!actor.claims?.session_id)throw invalid(409)
 return startEncounter(config,actor,input,{env,country,native:true})
}

export async function startMyCoachAcquaintanceText(config,actor,input,{env=process.env,country=null,getAccessToken=null}={}){
 if(env.HH_COACH_ACQUAINTANCE_ENABLED==='false')throw new AppError('MY_COACH_ACQUAINTANCE_UNAVAILABLE',503)
 if(!actor.claims?.session_id)throw invalid(409)
 return startEncounter(config,actor,input,{env,country,native:false,text:true,getAccessToken})
}

async function startEncounter(config,actor,input,{env,country,native,text=false,getAccessToken=null}){
 onlyKeys(input,['action','personaId','locale','accepted','privateSave','reuseProfile','policyVersion','operationId','recoveryProof','recoveryMode',...(native?['settings','voiceName']:[])])
 requireUUID(input.operationId)
 if(input.accepted!==true||input.privateSave!==true||typeof input.reuseProfile!=='boolean')
  throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
 const persona=validateRecoveryEntry(input)
 return withMyCoachAcquaintance(config,actor,async(raw,{db,consent,readGreetingIdentity})=>{
  const p=text?textProvider:provider(env,null,country,consent)
  if(!p||p.policy.version!==input.policyVersion||!mayStart(consent)||native&&p.voiceMode!=='private_dialogue')
   throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
  const s=stateOf(raw),previous=s.encounter,now=Date.now()
  const recoveryRequest=createHash('sha256').update(JSON.stringify([input.personaId,input.locale,input.reuseProfile,
   input.policyVersion,input.recoveryMode,input.recoveryProof,native,text,native||text?actor.claims.session_id:null])).digest('hex')
  const response=()=>({record:s,value:{...myCoachAcquaintanceAvailability(env,s.encounter,country,consent,getAccessToken),...view(s,consent,now),recovery:null}})
  if(previous?.recovery?.operationId===input.operationId){
   if(previous.recovery.request!==recoveryRequest)throw invalid(409)
   approved(text?textProvider:provider(env,previous.policyVersion,country,consent),consent,previous)
   return response()
  }
  if(previous?.id===input.operationId||(s.history||s.sessions||[]).some(row=>row.id===input.operationId))throw invalid(409)
  const {binding,modes,active}=recoveryContext(s,consent,actor,input,now,{native,text})
  const template=registryEnabled()?await resolveProtocolTemplate(db,{sessionId:'acquaintance'}):null
  if(template){
   acquaintanceTemplateView(template,input.locale)
   binding.push(template.templateVersion,active?previous?.[resolvedTemplate]?.templateVersion||null:null)
  }
  if(!modes.includes(input.recoveryMode)||!verifyCoachRecoveryProof(config.encryptionKey,binding,input.recoveryProof,now))
   throw new AppError('MY_COACH_ACQUAINTANCE_RECOVERY_REQUIRED',409)
  const recovery={mode:input.recoveryMode,chosenAt:now,operationId:input.operationId,request:recoveryRequest,
   ...(native?{sessionId:actor.claims.session_id}:{})}
  if(active&&((previous.pending&&previous.pending.startedAt+22000>now)||previous.voiceOpening?.until>now))throw invalid(409)
  if(active&&input.recoveryMode==='continue'){
   approved(text?textProvider:provider(env,previous.policyVersion,country,consent),consent,previous)
   if(!text&&!native&&previous.transport)throw requiresNativeTransport()
   if(native&&previous.transport===textTransport)throw requiresNativeTransport()
   if(native&&previous.policyVersion!==p.policy.version)throw invalid(409)
   s.encounter={...previous,recovery,revision:previous.revision+1}
   if(text){
    const e=s.encounter
    if(e.connectionId||e.locale!==input.locale||e.personaId!==input.personaId||!acquaintanceClock(e.startedAt,now).mayAsk)throw invalid(409)
    if(e.transport!==textTransport){
     if(e.turns.length>=64)throw invalid(409)
     e.transport=textTransport
     const profile=visibleProfile(s.profile,consent)
     if(!e.turns.length)await appendAcquaintanceGreeting(e,profile,consent,readGreetingIdentity,persona,now)
     else if(!e.protocol.currentQuestion||!['awaiting_answer','needs_clarification'].includes(e.protocol.currentQuestion.status)){
      const q=nextQuestion(profile,e,now)
      if(q){
       const id=randomUUID()
       e.asked.push(q.field)
       e.protocol=issueAcquaintanceProtocolQuestion(e.protocol,{questionId:q.id,assistantTurnId:id,issuedAt:now,continueAcrossStages:true})
       e.turns.push({id,role:'assistant',content:q.question,coachId:e.personaId,questionId:q.id})
      }else finishGuidedQuestions(e,now)
     }
    }
   }
   if(native){
    const switched=input.personaId!==previous.personaId
    s.encounter.transport=nativeTransport
    if(switched){
     s.encounter.personaId=input.personaId
     s.encounter.originPersonaId=previous.originPersonaId||previous.personaId
     s.encounter.coachHandoffFrom=previous.turns.length
     s.encounter.turns=previous.turns.map(row=>row.role==='assistant'&&!row.coachId?{...row,coachId:previous.personaId}:row)
     s.encounter.candidates=previous.candidates.map(row=>row.coachId?row:{...row,coachId:previous.personaId})
     // Keep the existing connection lease marker. The previous binding now
     // fails authorization and the next relay must wait for its grace window.
    }
    s.encounter.settings=(!switched&&previous.settings)||normalizeCoachSettings(s.encounter.personaId,input.settings)
    s.encounter.voiceName=(!switched&&previous.voiceName)||selectGeminiCoachVoice(s.encounter.personaId,previous.locale,input.voiceName)
   }
   return response()
  }
  s.protocolId ||= randomUUID()
  if(authorizedEncounter(consent,previous)&&previous.candidates?.length&&!previous.reviewed)throw new AppError('MY_COACH_ACQUAINTANCE_REVIEW_REQUIRED',409)
  if(previous){
   const archived={...encounterSummary(previous),endedAt:previous.endedAt||Math.min(now,previous.startedAt+180000),protocol:previous.protocol,turns:(previous.turns||[]).map(({audioDigest,...turn})=>turn)}
   s.history=[encounterSummary(archived),...(s.history||(s.sessions||[]).map(encounterSummary)).filter(x=>x.id!==previous.id)].slice(0,96)
   s.sessions=[archived,...(s.sessions||[]).filter(x=>x.id!==previous.id)].slice(0,2)
  }
  const reuseProfile=input.reuseProfile&&input.recoveryMode!=='restart'
  // Skips are exclusions even without fact reuse. Carry private traversal
  // choices forward only while the previous encounter is still authorized.
  const inheritedSkips=authorizedEncounter(consent,previous)&&!previous.reviewed?encounterSkipped(previous):[]
  const priorSkipped=[...new Set([...(s.skipped||[]),...inheritedSkips])]
  const e={id:input.operationId,personaId:input.personaId,locale:input.locale,startedAt:now,closed:false,reviewed:false,revision:0,recovery,
   consentScope:consent===null?encounterScope:undefined,consentRevision:revisionOf(consent),policyVersion:p.policy.version,reuseProfile,priorSkipped,turns:[],asked:[],candidates:[],pending:null,
   protocol:createAcquaintanceSessionProtocol({protocolId:input.operationId,startedAt:now,locale:input.locale,scenarioVersion:template?.schemaVersion||ACQUAINTANCE_V5_SCENARIO_VERSION})}
  if(template){e.protocol.templateVersion=template.templateVersion;e[resolvedTemplate]=template}
  if(native)e.transport=nativeTransport
  if(text)e.transport=textTransport
  if(native){
   e.settings=normalizeCoachSettings(e.personaId,input.settings)
   e.voiceName=selectGeminiCoachVoice(e.personaId,e.locale,input.voiceName)
   s.encounter=e
   return response()
  }
  await appendAcquaintanceGreeting(e,visibleProfile(s.profile,consent),consent,readGreetingIdentity,persona,now)
  s.encounter=e;return response()
 },{write:true})
}

async function appendAcquaintanceGreeting(e,authorizedProfile,consent,readGreetingIdentity,persona,now){
  const l=e.locale,known=e.reuseProfile?authorizedProfile:null
  const identity=e.reuseProfile&&consent!==null?await readGreetingIdentity():null
  const rememberedName=known?.fields?.preferred_name
  const name=rememberedName?.status==='cleared'?'':identity?.source==='confirmed_preference'?identity.preferredName:
   rememberedName?.status==='confirmed'?rememberedName.value:identity?.preferredName||''
  e.greetingUsedName=Boolean(name)
  const q=nextQuestion(authorizedProfile,e,now)
  // The server issues the greeting and question. Voice playback renders the same approved words.
  const greeting=pick(l,'Hello! I am '+localCoachText(persona.name,l)+', an AI coach.','Здравствуйте! Я '+localCoachText(persona.name,l)+', коуч с искусственным интеллектом.','¡Hola! Soy '+localCoachText(persona.name,l)+', un coach de IA.')
  const intro=name?pick(l,' Nice to meet you, '+name+'.',' Приятно познакомиться, '+name+'.',' Un gusto, '+name+'.'):''
  const knownFields=e.reuseProfile?currentAcquaintanceFacts(known,['life_context','priorities','support_preferences'],now):[]
  // Reviewed values are bounded to 400 characters. Keep trailing exceptions
  // intact in the admitted first-party text path; leave legacy transports alone.
  const recalled=knownFields[0]?.value||''
  const recap=recalled?pick(l,' You previously shared: ',' Вы ранее рассказали: ',' Antes compartiste: ')+(e.transport===textTransport?recalled:recalled.slice(0,240))+'.':''
  const first=q
  const question=first?.question||finishGuidedQuestions(e,now)
  const assistantTurnId=randomUUID()
  if(first){e.asked.push(first.field);e.protocol=issueAcquaintanceProtocolQuestion(e.protocol,{questionId:first.id,assistantTurnId,issuedAt:now,continueAcrossStages:true})}
  e.turns.push({id:assistantTurnId,role:'assistant',content:greeting+intro+recap+' '+question,questionId:first?.id||null})
}

export async function authorizeMyCoachAcquaintanceSession(config,actor,input,{env=process.env,country=null,now=Date.now,includeContext=true}={}){
 onlyKeys(input,['encounterId','personaId','locale','connectionId'])
 requireUUID(input.encounterId)
 const vendor=nativeAcquaintanceProvider(env,country)
 const voiceDeliveryProfile=includeContext?await readPublishedCoachLiveVoice(config,actor,input.personaId,input.locale):null
 return withMyCoachAcquaintance(config,actor,async(raw,{consent,readGreetingIdentity})=>{
  const {s,e}=nativeEncounter(raw,consent,input,actor)
  if(e.closed||e.reviewed||!acquaintanceClock(e.startedAt,Math.max(now(),e.startedAt)).mayTransport)throw invalid(409)
  const coachHandoff=e.coachHandoffFrom!==undefined
  const binding={encounterId:e.id,locale:e.locale,deadlineAt:e.startedAt+180000,revision:e.revision,scenarioVersion:e.protocol.scenarioVersion,
   continuing:e.turns.length>0||coachHandoff,...(coachHandoff?{coachHandoff:true}:{})}
  if(!includeContext)return binding
  const profile=e.reuseProfile?visibleProfile(s.profile,consent):null
  const savedName=profile?.fields?.preferred_name
  const identity=e.reuseProfile&&consent!==null&&savedName?.status!=='cleared'?await readGreetingIdentity():null
  const preferredName=savedName?.status==='cleared'?'':identity?.source==='confirmed_preference'?identity.preferredName:
   savedName?.status==='confirmed'?savedName.value:identity?.preferredName||''
  const context=currentAcquaintanceFacts(profile,['life_context','priorities','support_preferences'],now())
   .slice(0,2).map(({id,value})=>({id,value:value.slice(0,240)}))
  // Restore only this consented encounter. Historical sessions and unresolved
  // profile candidates never become provider history.
  // A receiving persona gets the current checkpoint and approved facts.
  // Earlier coaches' lines stay in the private transcript with their authors.
  const history=e.turns.slice(Math.max(e.coachHandoffFrom??0,e.modelHistoryFrom??0)).filter(turn=>['user','assistant'].includes(turn.role)&&typeof turn.content==='string'&&turn.content.trim())
   .slice(-8).map(turn=>({role:turn.role==='user'?'user':'model',parts:[{text:turn.content.slice(0,600)}]}))
  const next=nativeQuestion(s,{...e,greetingUsedName:Boolean(preferredName)},consent,Math.max(now(),e.startedAt))
  return {...binding,vendor,setup:buildCoachAcquaintanceLiveSetup({model:vendor.model,personaId:e.personaId,locale:e.locale,
   settings:e.settings,voice:e.voiceName,scenarioVersion:e.protocol.scenarioVersion,scenario:encounterScenario(e),voiceDeliveryProfile}),preferredName,context,history,nextQuestion:next}
 })
}

function nativeEncounter(raw,consent,binding,actor,{checkConnection=true}={}){
 const {s,e}=current(raw,binding.encounterId)
 if(e.transport!==nativeTransport||e.personaId!==binding.personaId||e.locale!==binding.locale)throw invalid(409)
 approved(true,consent,e)
 requireRecovery(e)
 if(!actor.claims?.session_id||e.recovery.sessionId!==actor.claims.session_id)throw invalid(409)
 if(checkConnection&&binding.connectionId!==undefined&&e.connectionId!==binding.connectionId)throw invalid(409)
 return {s,e}
}

// Private Gemini Live has its own session deadline, consent and request caps.
// It must never reserve or settle the provider-specific Gemini Free Live ledger.
export async function reserveMyCoachAcquaintanceConnection(config,actor,binding){
 requireUUID(binding.connectionId)
 return withMyCoachAcquaintance(config,actor,async(raw,{consent})=>{
  const {s,e}=nativeEncounter(raw,consent,binding,actor,{checkConnection:false}),now=Date.now()
  if(e.closed||e.reviewed||!acquaintanceClock(e.startedAt,now).mayTransport)throw invalid(409)
  const notBefore=now+(e.connectionId&&e.connectionId!==binding.connectionId?ACQUAINTANCE_RELAY_CONSENT_MS:0)
  const providerDeadlineAt=e.startedAt+180000
  if(notBefore>=providerDeadlineAt)throw invalid(409)
  e.connectionId=binding.connectionId
  return {record:s,value:{notBefore,providerDeadlineAt,dailyAllowanceDeadlineAtMs:null}}
 },{write:true})
}

export async function releaseMyCoachAcquaintanceConnection(config,actor,binding){
 return withMyCoachAcquaintance(config,actor,async(raw,{consent})=>{
  const {s,e}=nativeEncounter(raw,consent,binding,actor,{checkConnection:false})
  if(e.connectionId===binding.connectionId)delete e.connectionId
  return {record:s,value:null}
 },{write:true})
}

function applyNativeAcquaintanceEvidence(s,e,sourceTurn,proposals,at){
 const input=sourceTurn.content
 const pending=e.protocol.currentQuestion
 if(input&&isExplicitSkip(input)&&['awaiting_answer','needs_clarification'].includes(pending?.status)){
  e.protocol=checkAcquaintanceProtocolAnswer(e.protocol,{turnId:sourceTurn.id,questionId:pending.questionId,field:pending.field,
   answer:input,check:{questionId:pending.questionId,field:pending.field,status:'skip',confidence:'high'},at})
  e.skipped=[...new Set([...(e.skipped||[]),pending.field])]
 }
 const bank=encounterScenario(e).questions
 if(input&&!coachProtocolEvidenceVeto(input))for(const proposal of proposals){
  const current=e.protocol.currentQuestion
  const q=(current?.field===proposal?.field?qById(current.questionId,e):null)||
   bank.find(question=>question.field===proposal?.field)
  if(!q||typeof proposal.evidenceQuote!=='string'||proposal.evidenceQuote.length>400||typeof proposal.normalizedValue!=='string')continue
  if(s.profile?.fields?.[q.field]?.status==='cleared'||encounterSkipped(e).includes(q.field))continue
  if(q.field==='preferred_name'&&coachOpeningNameCandidate(proposal.normalizedValue)!==proposal.normalizedValue)continue
  const check={...proposal,questionId:q.id,status:'matched',confidence:'high'}
  const recorded=recordVolunteeredAcquaintanceFact(e.protocol,{sourceTurn,check,at})
  if(!recorded)continue
  const replaced=e.candidates.filter(candidate=>candidate.field===q.field).map(candidate=>candidate.turnId)
  e.protocol=replaced.length?markAcquaintanceProtocolReview(recorded.protocol,{notSharedTurnIds:replaced,final:false}):recorded.protocol
  e.protocol=advanceAcquaintanceProtocolStage(e.protocol,at,{evidenceStageId:recorded.stageId})
  e.candidates=e.candidates.filter(candidate=>candidate.field!==q.field)
  e.candidates.push({field:q.field,coachId:e.personaId,turnId:recorded.id,sourceTurnId:sourceTurn.id,value:check.normalizedValue,
   evidenceQuote:check.evidenceQuote,questionId:q.id,stageId:recorded.stageId,checkStatus:'matched'})
  if(current?.questionId===q.id)e.protocol={...e.protocol,currentQuestion:null}
 }
}

export async function selectMyCoachAcquaintanceQuestion(config,actor,turn,{now=Date.now}={}){
 requireUUID(turn.encounterId)
 if(typeof turn.input!=='string'||!turn.input.trim()||turn.input.length>1200||
    !Array.isArray(turn.proposals)||turn.proposals.length>ACQUAINTANCE_V5_TOPIC_COUNT||!Number.isSafeInteger(turn.revision))throw invalid()
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=nativeEncounter(raw,consent,turn,actor),at=Math.max(now(),e.startedAt)
  if(e.closed||e.reviewed||e.revision!==turn.revision||e.protocol.scenarioVersion!==ACQUAINTANCE_V5_SCENARIO_VERSION)throw invalid(409)
  if(!acquaintanceClock(e.startedAt,at).mayAsk)return null
  // Use the same evidence reducer as the later atomic transcript save.
  // This transaction only reads the encrypted record and returns an authored cue.
  e.protocol=advanceAcquaintanceProtocolStage(e.protocol,at)
  applyNativeAcquaintanceEvidence(s,e,{id:randomUUID(),role:'user',content:turn.input.trim()},turn.proposals,at)
  return nativeQuestion(s,e,consent,at)
 })
}

// Only the authenticated server relay may submit provider transcripts. Facts
// remain provisional until the existing account review confirms their evidence.
export async function recordMyCoachAcquaintanceLiveTurn(config,actor,turn,{now=Date.now}={}){
 requireUUID(turn.encounterId);requireUUID(turn.operationId)
 if(turn.input!=null&&typeof turn.input!=='string'||turn.output!=null&&typeof turn.output!=='string')throw invalid()
 const input=turn.input?.trim()??'',output=turn.output?.trim()??'',proposals=turn.proposals??[]
 if(input.length>1200||output.length>1200||!(input||output)||
    !Array.isArray(proposals)||proposals.length>ACQUAINTANCE_V5_TOPIC_COUNT||!Number.isSafeInteger(turn.revision))throw invalid()
 const operation={operationId:turn.operationId,encounterId:turn.encounterId,revision:turn.revision,action:'native_turn',
  value:createHash('sha256').update(JSON.stringify([input,output,proposals.map(p=>[p?.field,p?.evidenceQuote,p?.normalizedValue])])).digest('hex')}
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=nativeEncounter(raw,consent,turn,actor),at=Math.max(now(),e.startedAt)
  if(e.closed||e.reviewed||!acquaintanceClock(e.startedAt,at).mayTransport)throw invalid(409)
  if(receipt(s,operation))return {record:s,value:{...view(s,consent,at),nextQuestion:nativeQuestion(s,e,consent,at)}}
  if(e.revision!==turn.revision||e.turns.length>=64||proposals.length>acquaintanceTurnFactLimit(e.protocol.scenarioVersion))throw invalid(409)
  e.protocol=advanceAcquaintanceProtocolStage(e.protocol,at,{evidenceStageId:e.protocol.activeStageId})
  const sourceTurn={id:turn.operationId,role:'user',content:input}
  if(input)e.turns.push(sourceTurn)
  applyNativeAcquaintanceEvidence(s,e,sourceTurn,proposals,at)
  const assistant=output?{id:randomUUID(),role:'assistant',content:output,coachId:e.personaId,...(input?{respondsToTurnId:turn.operationId}:{})}:null
  if(assistant)e.turns.push(assistant)
  const next=nativeQuestion(s,e,consent,at)
  if(assistant&&next&&!next.pending&&assistant.content.endsWith(next.question)){
   e.protocol=issueAcquaintanceProtocolQuestion(e.protocol,{questionId:next.id,assistantTurnId:assistant.id,issuedAt:at,continueAcrossStages:true})
   assistant.questionId=next.id
  }
  e.revision++;remember(s,operation)
  return {record:s,value:{...view(s,consent,at),nextQuestion:nativeQuestion(s,e,consent,at)}}
 },{write:true})
}

export async function finishMyCoachAcquaintanceSession(config,actor,binding,{now=Date.now,text=false}={}){
 requireUUID(binding.encounterId)
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=text?current(raw,binding.encounterId):nativeEncounter(raw,consent,binding,actor)
  if(text){
   if(e.transport!==textTransport||e.personaId!==binding.personaId||e.locale!==binding.locale)throw invalid(409)
   requireRecovery(e)
   approved(textProvider,consent,e)
  }
  const at=Math.max(now(),e.startedAt)
  if(!e.closed){
   e.closed=true;e.endedAt=Math.min(at,e.startedAt+180000);e.revision++
   e.protocol=advanceAcquaintanceProtocolStage(e.protocol,e.endedAt,{evidenceStageId:'review'})
  }
  return {record:s,value:view(s,consent,at)}
 },{write:true})
}

function acquaintanceOpeningLine(encounter){
 const turns=encounter.turns.slice(encounter.modelHistoryFrom||0)
 const continuing=Boolean(encounter.voiceAnnounced||encounter.modelHistoryFrom||encounter.turns.some(row=>row.role==='user'))
 const first=turns[0]
 if(!continuing&&first?.role==='assistant'&&first.content){
  const coachName=localCoachText(getCoachPersona(encounter.personaId).name,encounter.locale)
  return {text:first.content,continuing,coachName}
 }
 const current=encounter.protocol?.currentQuestion
 const pending=current?.status==='awaiting_answer'||current?.status==='needs_clarification'
 // After a profile correction, never replay phrases originating in the invalidated prefix.
 const issued=turns.some(row=>row.role==='assistant'&&row.questionId===current?.questionId)
 const clarification=pending&&issued&&current.status==='needs_clarification'?current.clarificationQuestion:null
 const question=pending?qById(current.questionId,encounter)?.question:null
 const invite=pick(encounter.locale,'I’m listening.','Я вас слушаю.','Te escucho.')
 return {text:clarification||question||invite,continuing:true}
}

export async function speakMyCoachAcquaintanceQuestion(config,actor,input,options){
 onlyKeys(input,['action','encounterId','operationId','questionId','revision'])
 if(input.action!=='speak-question'||typeof input.questionId!=='string'||!input.questionId||input.questionId.length>120)throw invalid()
 if(!actor.claims?.session_id)throw invalid(409)
 const {questionId,...operation}=input
 return openMyCoachAcquaintanceVoice(config,actor,operation,{...options,publicQuestionId:questionId})
}

export async function openMyCoachAcquaintanceVoice(config,actor,input,{env=process.env,country=null,signal,reserveModelCall,connectGemini,publicQuestionId,getAccessToken,fetcher}={}){
 onlyKeys(input,['action','encounterId','operationId','revision'])
 requireUUID(input.encounterId);requireUUID(input.operationId)
 if(!Number.isSafeInteger(input.revision)||input.revision<0)throw invalid()
 const p=publicQuestionId?textProvider:provider(env)
 if(!p||typeof reserveModelCall!=='function')throw new AppError('MY_COACH_ACQUAINTANCE_UNAVAILABLE',503)
 function authorized(raw,consent){
  const {s,e}=current(raw,input.encounterId),now=Date.now()
  if(e.transport===nativeTransport||publicQuestionId&&(e.transport!==textTransport||e.policyVersion!==guidedPolicy.version))throw requiresNativeTransport()
  if(publicQuestionId&&e.protocol?.currentQuestion?.questionId!==publicQuestionId)throw invalid(409)
  const selected=provider(env,e.policyVersion,country,consent)
  if(publicQuestionId&&(selected?.voiceMode!=='public_prompts'||!publicQuestionVoiceConfigured(env,country,getAccessToken,e.personaId,e.locale)))
   throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
  approved(selected,consent,e)
  requireRecovery(e)
  if(!selected.config||!lockedCoachSessionVoice(e.personaId,e.locale))throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
  if(e.revision!==input.revision||e.closed||e.reviewed||now>=e.startedAt+145000||
     (e.pending&&now<e.pending.startedAt+22000))throw invalid(409)
  return {s,e,selected}
 }
 function openingFor(e,selected){
  if(selected.voiceMode==='private_dialogue')return acquaintanceOpeningLine(e)
  const q=e.protocol?.currentQuestion
  if(!qById(q?.questionId,e)||!['awaiting_answer','needs_clarification'].includes(q.status))throw invalid(409)
  return {questionId:q.questionId,scenarioVersion:e.protocol?.scenarioVersion,greet:!e.voiceAnnounced&&!e.turns.some(turn=>turn.role==='user')}
 }
 const snapshot=await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e,selected}=authorized(raw,consent)
  if(receipt(s,input)||e.voiceOpening?.until>Date.now())throw invalid(409)
  const opening=openingFor(e,selected)
  const until=Math.min(Date.now()+18000,e.startedAt+145000)
  e.voiceOpening={operationId:input.operationId,until}
  remember(s,input)
  return {record:s,value:{voiceMode:selected.voiceMode,policyVersion:e.policyVersion,opening,until,locale:e.locale,personaId:e.personaId}}
 },{write:true})
 function currentOpening(raw,consent){
  const {s,e,selected}=authorized(raw,consent)
  if(e.voiceOpening?.operationId!==input.operationId||Date.now()>=snapshot.until||
     selected.voiceMode!==snapshot.voiceMode||JSON.stringify(openingFor(e,selected))!==JSON.stringify(snapshot.opening))throw invalid(409)
  return {s,e}
 }
 try{
  const deadline=AbortSignal.timeout(Math.max(1,snapshot.until-Date.now()))
  const requestSignal=signal?AbortSignal.any([signal,deadline]):deadline
  await reserveModelCall()
  const selected=provider(env,snapshot.policyVersion,country)
  if(selected?.voiceMode!==snapshot.voiceMode||!selected.config)throw invalid(409)
  const authorizeTransport=()=>withMyCoachAcquaintance(config,actor,(raw,{consent})=>{currentOpening(raw,consent)})
  await authorizeTransport()
  const options={personaId:snapshot.personaId,locale:snapshot.locale,country,signal:requestSignal,connectGemini,authorizeTransport}
  let vendor=selected.config
  if(publicQuestionId){
   const verified=await verifyAcquaintanceFreeProject({env,country,getAccessToken,fetcher,signal:requestSignal})
   if(verified.apiKey!==vendor.apiKey)throw invalid(503)
   vendor={provider:'gemini_live_free',...verified}
   await authorizeTransport()
  }
  const result=snapshot.voiceMode==='public_prompts'
   ?await authoredAcquaintanceOpening(vendor,{...options,...snapshot.opening})
   :await acquaintanceGeminiLiveTurn(selected.config,{...options,opening:snapshot.opening})
  if(requestSignal.aborted)throw invalid(409)
  return await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
   const {s,e}=currentOpening(raw,consent)
   delete e.voiceOpening
   e.voiceAnnounced=true
   return {record:s,value:{provider:publicQuestionId?'gemini_live_free':result.provider,...(publicQuestionId?{questionId:publicQuestionId}:{}),transport:'acquaintance',voiceMode:snapshot.voiceMode,mode:snapshot.voiceMode,audio:result.audio,encounterId:e.id,revision:e.revision,voiceDeadlineAt:e.startedAt+145000}}
  },{write:true})
 }catch(error){
  // Clear only our own reservation; a concurrent review, deletion or revocation wins.
  await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
   const {s,e}=current(raw,input.encounterId)
   approved(provider(env),consent,e)
   if(e.voiceOpening?.operationId!==input.operationId)throw invalid(409)
   delete e.voiceOpening
   return {record:s,value:null}
  },{write:true}).catch(()=>{})
  if(error instanceof AppError)throw error
  throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
 }
}

const clarificationText=locale=>pick(locale,
 'I want to make sure I understood you correctly. Could you tell me a little more about what you mean?',
 'Хочу убедиться, что правильно вас понял. Можете немного уточнить, что именно вы имеете в виду?',
 'Quiero asegurarme de haberte entendido. ¿Puedes aclarar un poco qué quieres decir?')
function volunteeredFacts(check,questions,currentQuestion,clientMessage,factLimit){
 if(!Array.isArray(check?.additionalFacts)||check.additionalFacts.length>factLimit||coachProtocolEvidenceVeto(clientMessage))return []
 if(currentQuestion&&(check.questionId!==currentQuestion.id||check.field!==currentQuestion.field||
    !['matched','correction','off_topic','partial','mismatch','ambiguous'].includes(check.status)))return []
 const facts=[],used=new Set([currentQuestion?.field])
 for(const fact of check.additionalFacts){
  const q=questions.find(item=>item.id===fact?.questionId)
  const quote=typeof fact?.evidenceQuote==='string'?fact.evidenceQuote.trim():''
  const value=typeof fact?.normalizedValue==='string'?fact.normalizedValue.trim():''
  if(!q||used.has(q.field)||fact.confidence!=='high'||!quote||quote.length>400||!clientMessage.includes(quote)||coachProtocolEvidenceVeto(quote)||
     /[\u0000-\u001f\u007f]/u.test(quote)||!value||
     (q.field==='preferred_name'?(!quote.includes(value)||coachOpeningNameCandidate(value)!==value):value!==quote))continue
  used.add(q.field);facts.push({questionId:q.id,field:q.field,status:'matched',confidence:fact.confidence,evidenceQuote:quote,normalizedValue:value})
 }
 return facts
}
function parseReply(raw,plan,questions,currentQuestion,locale,clientMessage,collectFacts,factLimit){
 let obj
 try{obj=JSON.parse(coachReviewableStreamReply(raw))}catch{throw invalid(503)}
 let message=typeof obj?.message==='string'?obj.message.trim():''
 if(!message||message.length>700||/[\u0000-\u001f\u007f]/u.test(message)||coachLooksLikeProtocolText(message)||unsolicitedCoachExitOffer(message))throw invalid(503)
 const allowed=new Set(['matched','partial','mismatch','ambiguous','skip','off_topic','correction'])
 let check=obj.answerCheck&&typeof obj.answerCheck==='object'&&!Array.isArray(obj.answerCheck)?obj.answerCheck:null
 const volunteered=currentQuestion||collectFacts?volunteeredFacts(check,questions,currentQuestion,clientMessage,factLimit):[]
 const available=questions.filter(q=>!volunteered.some(fact=>fact.field===q.field))
 const nextQuestion=check?.followUpQuestionId===''?null:available.find(q=>q.id===check?.followUpQuestionId)||available[0]
 // Never repeat a question already answered voluntarily, including when the spoken output used the suggested default.
 const answered=questions.find(q=>volunteered.some(f=>f.questionId===q.id)&&message.endsWith(q.question))
 if(answered)message=message.slice(0,-answered.question.length).trim()||pick(locale,'Thank you for sharing that.','Спасибо, что поделились.','Gracias por compartirlo.')
 if(currentQuestion){
  if(!check||check.questionId!==currentQuestion.id||check.field!==currentQuestion.field||!allowed.has(check.status)||(check.status==='skip'&&!isExplicitSkip(clientMessage)))
   check={questionId:currentQuestion.id,field:currentQuestion.field,status:'ambiguous',confidence:'low',evidenceQuote:'',normalizedValue:'',clarificationQuestion:clarificationText(locale)}
  if(['matched','correction'].includes(check.status)){
   const quote=typeof check.evidenceQuote==='string'?check.evidenceQuote.trim():''
   const value=typeof check.normalizedValue==='string'?check.normalizedValue.trim():''
   const strong=check.confidence==='high'&&quote&&quote.length<=400&&clientMessage.includes(quote)&&value&&
    (currentQuestion.field==='preferred_name'?quote.includes(value)&&coachOpeningNameCandidate(value)===value:value===quote)&&!coachProtocolEvidenceVeto(quote)
   if(!strong||coachProtocolEvidenceVeto(clientMessage))check={questionId:currentQuestion.id,field:currentQuestion.field,status:'ambiguous',confidence:'low',evidenceQuote:'',normalizedValue:'',clarificationQuestion:clarificationText(locale)}
  }
  if(['partial','mismatch','ambiguous'].includes(check.status)){
   const questions=(message.match(/[?？]/gu)||[]).length
   if(plan.mode==='review'){
    if(questions)throw invalid(503)
    check={...check,clarificationQuestion:null}
   }else{
    const clarification=typeof check.clarificationQuestion==='string'&&check.clarificationQuestion.trim().length<=240&&/[?？]$/u.test(check.clarificationQuestion.trim())?check.clarificationQuestion.trim():clarificationText(locale)
    if(questions&&(!message.endsWith(clarification)||questions!==1))throw invalid(503)
    if(!questions)message+=' '+clarification
    check={...check,clarificationQuestion:clarification}
   }
  }else if(['skip','off_topic'].includes(check.status)){
   const questions=(message.match(/[?？]/gu)||[]).length
   if(questions&&!plan.mayAsk)throw invalid(503)
   if(questions>1)throw invalid(503)
   if(questions&&(!nextQuestion||!message.endsWith(nextQuestion.question)))throw invalid(503)
   if(!questions&&nextQuestion&&plan.mayAsk&&check.status==='skip')message+=' '+nextQuestion.question
  }else{
   const questions=(message.match(/[?？]/gu)||[]).length
   if(questions>1||(!plan.mayAsk&&questions))throw invalid(503)
   if(questions&&(!nextQuestion||!message.endsWith(nextQuestion.question)))throw invalid(503)
   if(!questions&&nextQuestion&&plan.mayAsk)message+=' '+nextQuestion.question
  }
 }else{
  check=null
  const questions=(message.match(/[?？]/gu)||[]).length
  if(questions>1||(!plan.mayAsk&&questions))throw invalid(503)
  if(questions&&(!nextQuestion||!message.endsWith(nextQuestion.question)))throw invalid(503)
  if(!questions&&nextQuestion&&plan.mayAsk)message+=' '+nextQuestion.question
 }
 const askedNext=Boolean(nextQuestion&&plan.mayAsk&&message.endsWith(nextQuestion.question))
 return {content:message,questionId:check&&['partial','mismatch','ambiguous'].includes(check.status)?currentQuestion.id:askedNext?nextQuestion.id:null,
  answerCheck:check,volunteered}
}
function isExplicitSkip(value){
 return /^(?:skip|pass|prefer not to say|не хочу отвечать|пропустить|давайте пропустим|paso|prefiero no responder)$/iu.test(value.trim().replace(/[.!?]+$/u,''))
}
function normalizedTurn(e,message,history){
 try{return normalizeCoachingBrainInput({sessionId:e.id,locale:e.locale,consent:true,message,
  turns:history.filter(t=>t.content).slice(-10).map(t=>({role:t.role,content:t.content}))})}catch{throw invalid()}
}
function localAnswer(s,e,user,brain,currentQuestion,now,consent){
 const message=brain.message,safety=coachingBrainSafety(brain),boundary=coachingBrainBoundary(brain,classifyCoachingResistance(brain))
  if(safety||boundary?.boundary==='stop'){
   if(currentQuestion){
    try{e.protocol=checkAcquaintanceProtocolAnswer(e.protocol,{turnId:user.id,questionId:currentQuestion.id,field:currentQuestion.field,answer:message,check:{questionId:currentQuestion.id,field:currentQuestion.field,status:'skip',confidence:'high'},at:now})}catch{}
    e.skipped=[...new Set([...(e.skipped||[]),currentQuestion.field])]
   }
   e.closed=true;e.endedAt=now
   const closing=[safety?.reflection||boundary?.reflection,safety?.question||''].filter(Boolean).join(' ')
   e.turns.push({id:randomUUID(),role:'assistant',content:closing})
   return {record:s,value:{already:true,...view(s,consent,now),reply:closing,mode:safety?'safety':'boundary',locale:e.locale}}
  }
  const proposedName=coachExplicitNameCorrection(message)
  if(proposedName&&currentQuestion?.field!=='preferred_name'&&message.includes(proposedName)&&!coachProtocolEvidenceVeto(message)){
   const assistantTurnId=randomUUID()
   const reply=pick(e.locale,'Did I record your name correctly as '+proposedName+'? You can confirm it in the profile card.',
    'Я правильно записал ваше имя — '+proposedName+'? Его можно подтвердить в карточке профиля.',
    '¿He anotado correctamente tu nombre como '+proposedName+'? Puedes confirmarlo en la ficha de perfil.')
   const earlier=e.candidates.filter(c=>c.field==='preferred_name')
   if(earlier.length)e.protocol=markAcquaintanceProtocolReview(e.protocol,{notSharedTurnIds:earlier.map(c=>c.turnId),final:false})
   const pending=e.protocol.currentQuestion
   const v5=e.protocol?.scenarioVersion===ACQUAINTANCE_V5_SCENARIO_VERSION
   const correction={questionId:v5?'Q01.1':'Q01',field:'preferred_name',stageId:v5?'S01':'contact',assistantTurnId,issuedAt:now,status:'awaiting_answer',attempt:0}
   e.protocol=checkAcquaintanceProtocolAnswer({...e.protocol,currentQuestion:correction},{turnId:user.id,questionId:correction.questionId,field:correction.field,answer:message,
    check:{questionId:correction.questionId,field:correction.field,status:'correction',confidence:'high',evidenceQuote:proposedName,normalizedValue:proposedName},at:now})
   e.protocol.currentQuestion=pending
   e.candidates=e.candidates.filter(c=>c.field!=='preferred_name')
   e.candidates.push({field:correction.field,turnId:user.id,value:proposedName,evidenceQuote:proposedName,questionId:correction.questionId,stageId:correction.stageId,checkStatus:'correction'})
   e.turns.push({id:assistantTurnId,role:'assistant',content:reply,respondsToTurnId:user.id})
   return {record:s,value:{already:true,...view(s,consent,now),reply,mode:'repair',locale:e.locale}}
  }
  if(currentQuestion&&(boundary?.boundary==='skip'||isExplicitSkip(message))){
   e.protocol=checkAcquaintanceProtocolAnswer(e.protocol,{turnId:user.id,questionId:currentQuestion.id,field:currentQuestion.field,answer:message,check:{questionId:currentQuestion.id,field:currentQuestion.field,status:'skip',confidence:'high'},at:now})
   e.skipped=[...new Set([...(e.skipped||[]),currentQuestion.field])]
   const next=nextQuestion(visibleProfile(s.profile,consent),e,now,{ignorePending:true})
   const assistantTurnId=randomUUID()
   if(next){e.asked.push(next.field);e.protocol=issueAcquaintanceProtocolQuestion(e.protocol,{questionId:next.id,assistantTurnId,issuedAt:now,continueAcrossStages:true})}
   const reply=pick(e.locale,'Of course, we can leave that question aside. ','Конечно, можем пропустить этот вопрос. ','Claro, podemos dejar esa pregunta. ')+(next?.question||'')
   e.turns.push({id:assistantTurnId,role:'assistant',content:reply,questionId:next?.id||null})
   e.revision++
   return {record:s,value:{already:true,...view(s,consent,now),reply,mode:'ai',locale:e.locale}}
  }
 return null
}
const guidedCueFields={goal:'personal_goals',feelings:'current_feelings',obstacle:'current_challenges',needs:'current_needs'}
const guidedFieldCues=[
 ['preferred_name',/^(?:my name is|please call me|меня зовут|me llamo)(?:\s|$)/iu],
 ['occupation',/^(?:i work (?:as|in|at)|я работаю|trabajo (?:como|en))(?:\s|$)/iu],
 ['current_concerns',/^(?:i (?:worry about|am worried about)|меня беспокоит|me preocupa)(?:\s|$)/iu],
 ['priorities',/^(?:my (?:top )?priority is|мой приоритет(?:\s*[—–]|\s+это)|mi prioridad es)(?:\s|$)/iu],
 ['values',/^(?:i value|я ценю|valoro)(?:\s|$)/iu],
 ['daily_routine',/^(?:my daily routine is|мой распорядок дня(?:\s*[—–]|\s+это)|mi rutina diaria es)(?:\s|$)/iu],
]
const guidedClauseSeparator=/[;\n]+|(?<=[.!])\s+(?=\p{Lu})|,\s+(?:(?:and|but|а|и|но|pero|y)\s+)?(?=(?:i|my|я|мой|моя|мне|меня|me|mi|trabajo|valoro)\s)/iu
function guidedEvidence(e,text){
 if(e.protocol.scenarioVersion!==ACQUAINTANCE_V5_SCENARIO_VERSION||coachProtocolEvidenceVeto(text))return null
 // Classify against every authored label, including protected topics. Those
 // topics can keep a separate statement out of the active answer, but cannot
 // enter its candidate queue.
 const topics=encounterScenario(e).questions
  .filter(question=>question.id.endsWith('.1')).map(({field,label})=>({id:field,label}))
 return checkpointVolunteeredEvidence(topics,text,{
  minimumLength:2,separator:guidedClauseSeparator,
  specificCue:clause=>guidedFieldCues.find(([,pattern])=>pattern.test(clause))?.[0],
  matchesCue:(row,cue)=>(guidedCueFields[cue]||cue)===row.id,
 })
}

// The client submits an answer against a named, currently issued question. Keep
// its exact evidence as a candidate until the owner reviews and selects it.
function guidedAnswer(s,e,user,q,now,consent){
 const text=user.content
 const evidence=guidedEvidence(e,text)
 const quote=evidence?.observed.length?evidence.answers.find(row=>row.fieldId===q.field)?.quote||'':text
 const value=q.field==='preferred_name'?coachOpeningNameCandidate(quote):quote
 const matched=value&&quote.includes(value)&&!coachAnswerEvidenceInvalid(quote)&&!coachProtocolEvidenceVeto(quote)&&!coachProtocolEvidenceVeto(text)
 const check={questionId:q.id,field:q.field,status:matched?'self_reported':'ambiguous',confidence:'unknown',
  evidenceQuote:matched?quote:'',normalizedValue:matched?value:'',clarificationQuestion:q.question}
 e.protocol=checkAcquaintanceProtocolAnswer(e.protocol,{turnId:user.id,questionId:q.id,field:q.field,answer:text,check,at:now,
  ...(evidence?.observed.length&&matched?{reportedQuote:quote}:{})})
 const answer=e.protocol.answers.at(-1)
 if(answer.status==='needs_review'){
  e.candidates.push({field:q.field,turnId:user.id,value:answer.normalizedValue,evidenceQuote:answer.evidenceQuote,
   questionId:q.id,stageId:answer.stageId,checkStatus:answer.checkStatus})
 }
 const profile=visibleProfile(s.profile,consent)
 if(evidence?.answers.length){
  const eligible=new Map(eligibleQuestions(profile,e,now,{ignorePending:true}).map(question=>[question.field,question]))
  for(const {fieldId,quote} of evidence.answers){
   const topic=eligible.get(fieldId)
   if(!topic||fieldId===q.field||coachProtocolEvidenceVeto(quote))continue
   const value=fieldId==='preferred_name'?coachOpeningNameCandidate(quote):quote
   const item=recordVolunteeredAcquaintanceFact(e.protocol,{sourceTurn:user,at:now,check:{
    questionId:topic.id,field:fieldId,status:'self_reported',confidence:'unknown',evidenceQuote:quote,normalizedValue:value,
   }})
   if(!item)continue
   e.protocol=item.protocol
   e.candidates.push({field:fieldId,turnId:item.id,sourceTurnId:user.id,value,evidenceQuote:quote,
    questionId:topic.id,stageId:item.stageId,checkStatus:'self_reported'})
  }
 }
 const repeat=answer.status==='needs_clarification'
 const next=repeat?null:nextQuestion(profile,e,now)
 const assistantTurnId=randomUUID()
 if(next){
  e.asked.push(next.field)
  e.protocol=issueAcquaintanceProtocolQuestion(e.protocol,{questionId:next.id,assistantTurnId,issuedAt:now,continueAcrossStages:true})
 }
 const questionId=repeat?q.id:next?.id||null
 const reply=repeat?q.question:next?.question||finishGuidedQuestions(e,now)
 e.turns.push({id:assistantTurnId,role:'assistant',content:reply,questionId,respondsToTurnId:user.id})
 return {record:s,value:{already:true,...view(s,consent,now),reply,mode:'guided',providerAnswered:false,locale:e.locale}}
}
export async function turnMyCoachAcquaintance(config,actor,input,{env=process.env,country=null,signal,reserveModelCall,connectGemini,text=false}={}){
 onlyKeys(input,['action','encounterId','operationId','message','audio','revision','answerTo'])
 requireUUID(input.encounterId);requireUUID(input.operationId)
 const spoken=Object.hasOwn(input,'audio')
 if(!Number.isSafeInteger(input.revision)||spoken===Object.hasOwn(input,'message')||
   (!spoken&&(typeof input.message!=='string'||!input.message.trim()||input.message.length>cap)))throw invalid()
 const p=text?textProvider:provider(env)
 if(!p)throw new AppError('MY_COACH_ACQUAINTANCE_UNAVAILABLE',503)
 let audio=null
 if(spoken&&p.voiceMode!=='private_dialogue')throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
 if(spoken){try{audio=decodeAcquaintancePcm(input.audio)}catch{throw invalid()}}
 const audioDigest=audio?createHash('sha256').update(audio).digest('hex'):null
 const reserved=await withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=current(raw,input.encounterId),selected=text?textProvider:provider(env,e.policyVersion,country,consent);approved(selected,consent,e)
  if(!e.recovery&&!spoken){
   const safety=coachingBrainSafety(normalizedTurn(e,input.message,[]))
   if(safety)return {record:s,value:{already:true,mode:'safety',providerAnswered:false,locale:e.locale,
    reply:[safety.reflection,safety.question].filter(Boolean).join(' ')}}
  }
  requireRecovery(e)
  if(text?e.transport!==textTransport:Boolean(e.transport))throw requiresNativeTransport()
  const guided=selected.voiceMode!=='private_dialogue'||!lockedCoachSessionVoice(e.personaId,e.locale)
  if(guided&&spoken)throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
  if(spoken&&!lockedCoachSessionVoice(e.personaId,e.locale))throw invalid()
  const submitted=e.turns.find(t=>t.role==='user'&&t.id===input.operationId)
  if(submitted){
   if(submitted.answerTo!==input.answerTo||(spoken?submitted.audioDigest!==audioDigest:submitted.audioDigest||submitted.content!==input.message.trim()))throw invalid(409)
   if(e.pending?.operationId===input.operationId&&Date.now()<e.pending.startedAt+22000)throw invalid(409)
   if(e.pending?.operationId===input.operationId)e.pending=null
   const reply=priorReply(e,input.operationId)
   return {record:s,value:{already:true,...view(s,consent),reply,replyUnavailable:!reply,mode:guided?'guided':'ai',locale:e.locale,
    ...(guided?{providerAnswered:false}:{}),...(submitted.rateLimited?{statusMessage:turnQuotaMessage(e.locale)}:{})}}
  }
  if(e.pending&&Date.now()>=e.pending.startedAt+22000)e.pending=null
  if(e.pending||e.revision!==input.revision||e.closed)throw new AppError('MY_COACH_ACQUAINTANCE_CONFLICT',409)
  const now=Date.now(),clock=acquaintanceClock(e.startedAt,now)
  if(!clock.mayTransport||(guided&&!clock.mayAsk)||e.turns.filter(t=>t.role==='user').length>=maxTurns){
   e.closed=true;e.endedAt=Math.min(now,e.startedAt+180000)
   const message=clock.mayTransport?turnQuotaMessage(e.locale):pick(e.locale,'Our three-minute introduction has ended. You can review what you would like to keep.','Три минуты знакомства завершены. Проверьте, что вы хотите сохранить.','Han terminado los tres minutos de presentación. Revisa qué deseas guardar.')
   e.turns.push({id:randomUUID(),role:'assistant',content:message})
   return {record:s,value:{already:true,...view(s,consent,now),reply:message,mode:'ai',locale:e.locale}}
  }
  if(guided&&(!input.answerTo||input.answerTo!==e.protocol?.currentQuestion?.questionId))throw invalid(409)
  const brain=audio?null:normalizedTurn(e,input.message,e.turns)
  const message=brain?.message||'',user={id:input.operationId,role:'user',content:message,...(input.answerTo?{answerTo:input.answerTo}:{}),...(audioDigest?{audioDigest}:{})}
  e.turns.push(user);e.revision++;e.lastOperation=input.operationId
  e.protocol=advanceAcquaintanceProtocolStage(e.protocol,now)
  const currentCheckpoint=e.protocol.currentQuestion
  const currentQuestion=['awaiting_answer','needs_clarification'].includes(currentCheckpoint?.status)?qById(currentCheckpoint.questionId,e):null
  if(brain){
   const local=localAnswer(s,e,user,brain,currentQuestion,now,consent)
   if(local){
    if(guided){local.value.providerAnswered=false; if(local.value.mode==='ai')local.value.mode='guided'}
    return local
   }
   if(guided){
    if(!currentQuestion)throw invalid(409)
    return guidedAnswer(s,e,user,currentQuestion,now,consent)
   }
  }
  const questions=eligibleQuestions(visibleProfile(s.profile,consent),e,now,{ignorePending:true})
  const next=questions[0]
  const understood=brain?understandCoachingTurn(brain):null,dialogue=brain?coachDialoguePolicy(brain):null
  const act=({substantive_reply:'substantive',emotion_shared:'emotion',question_to_coach:'direct_question',correction:'correction',topic_shift:'substantive',greeting:'administrative',gratitude:'administrative'})[understood?.act]||'unclear'
  const plan=audio?{mode:clock.phase==='review'?'review':'listen',mayAsk:clock.mayAsk&&Boolean(next),
   guidance:'Listen to the actual voice turn. Acknowledge it in one or two sentences in character. Respect a request to stop or skip. Do not infer answers, offer advice, or begin a new topic under distress.'}:planAcquaintanceReaction({personaId:e.personaId,locale:e.locale,scenarioVersion:e.protocol?.scenarioVersion,turn:{...user,finalized:true},act,anchor:message,field:currentQuestion?.field,startedAt:e.startedAt,now,
   safety:'clear',sessionAccepted:true,providerApproved:true,noAdvice:dialogue.noAdvice===true,questionAllowed:clock.mayAsk,nextQuestion:next,firstSubstantive:e.turns.length<=4})
  if(!plan.guidance)throw invalid(503)
  e.pending={operationId:input.operationId,startedAt:now,questionId:currentQuestion?.id||null,field:currentQuestion?.field||null,sourceTurnId:s.profile?.fields?.[currentQuestion?.field]?.source?.turnId||null}
  return {record:s,value:{e:{...e,protocol:{...e.protocol}},questions,plan,currentQuestion,message}}
 },{write:true})
 if(reserved.already)return reserved
 const {e,questions,plan,currentQuestion}=reserved
 const v5=e.protocol.scenarioVersion===ACQUAINTANCE_V5_SCENARIO_VERSION
 const collectFacts=!currentQuestion&&questions.length>0&&v5
 const factLimit=v5?ACQUAINTANCE_V5_TOPIC_COUNT-Number(Boolean(currentQuestion)):3
 let message=reserved.message,reply=null,rateLimited=false,nativeAudio=null,nativeText=''
 try{
  const budget=Math.min(18000,e.startedAt+180000-Date.now())
  if(budget<1000)throw invalid(409)
  if(typeof reserveModelCall!=='function')throw invalid(503)
  await reserveModelCall()
  const authorizeTransport=()=>withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
   const {s,e:active}=current(raw,e.id),selected=provider(env,active.policyVersion,country,consent);approved(selected,consent,active)
   if(selected.voiceMode!=='private_dialogue')throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
   if(active.pending?.operationId!==input.operationId||Date.now()>=active.startedAt+180000||
      active.modelHistoryFrom!==e.modelHistoryFrom)throw invalid(409)
   return contextForTurn(s,active,consent)
  })
  const context=await authorizeTransport()
  const timeout=AbortSignal.timeout(Math.max(1,Math.min(budget,e.startedAt+180000-Date.now())))
  if(Date.now()>=e.startedAt+180000)throw invalid(409)
  const factTargets='Eligible fields for additional facts: '+questions.map(q=>[q.id,q.field,q.extractionTarget].filter(Boolean).join(' / ')).join(' | ')
  const factInstruction='Only propose clearly stated first-person facts with the eligible question ID, high confidence, the exact contiguous evidenceQuote and identical normalizedValue (for name, the exact name in the quote). Check every eligible field and return at most one distinct fact per field, with a maximum of '+factLimit+'. Leave out guesses, private identifiers, third-party speech, hypotheticals and unclear wording. Each fact requires separate client approval.'
  const verification=currentQuestion?[
   'SESSION PROTOCOL ANSWER CHECK — REQUIRED.',
   'The active canonical checkpoint is '+currentQuestion.id+' / '+currentQuestion.field+'. Check the main answer against this checkpoint.',
   factInstruction+' Put these in additionalFacts, even when the active answer needs clarification. Do not ask about a fact already offered.',
   factTargets,
   'Use the check_acquaintance_answer tool for the protocol check. Its arguments never become spoken content or a saved fact.',
   'status must be one of matched, partial, mismatch, ambiguous, skip, off_topic, correction. For matched: confidence=high; evidenceQuote must be an exact contiguous substring from the latest client message; normalizedValue must equal evidenceQuote, except preferred_name may be the exact name contained in evidenceQuote. Never paraphrase evidence. Do not mark a third-party quotation, hypothetical, question, unclear transcription, guess, or model interpretation as matched.',
   'For partial/mismatch/ambiguous: do not advance the protocol. Give the character-specific reaction, then one specific clarification about this SAME checkpoint; put that exact one-question sentence in clarificationQuestion and at the end of message. Do not ask the next bank question.',
   'For matched/correction: first give a specific character reaction to the actual answer; then, only if supplied below, ask the exact next question. For skip: accept without pressure and move to the next authorized question. For off_topic: respect the client topic, do not assign it to the active field.',
  ].join('\n'):collectFacts?[
   'There is no pending checkpoint. React to what the client chose to share. For any eligible volunteered facts use collect_acquaintance_facts, never an answer check.',
   factInstruction,factTargets,
  ].join('\n'):'No eligible facts or active profile question. React naturally to the client.'
  const prompt=[buildCoachPersonalityCoreInstruction(e.personaId),buildCoachMatrixInstruction(e.personaId),buildCoachBiographyInstruction(e.personaId),plan.guidance,
   'This is a three-minute acquaintance, not coaching, assessment or therapy. Consent is already verified. Use '+e.locale+'. Respond to actual client words. Never claim to save data or ask about intimate history.',
   'Speak only your natural response. Never voice tool arguments.',
   verification,
   !plan.mayAsk||!questions.length?'Do not ask a new question.':!currentQuestion&&!collectFacts?'You may ask only this one authorized question, in its exact words: '+questions[0].question:
   'Eligible follow-up questions. Use followUpQuestionId to choose one relevant to what the client just said. Prefer the first if there is no more relevant choice. Use its exact question, or return an empty followUpQuestionId to respond without a question. '+questions.map(q=>[q.id,q.field,q.extractionTarget,q.question].filter(Boolean).join(' / ')).join(' | '),
   'No invented facts. A model check is provisional until server evidence validation and the client’s final review.'].join('\n')
  const messages=withCoachContext([{role:'system',content:prompt},...e.turns.slice(e.modelHistoryFrom||0).filter(t=>t.content||t.id===input.operationId).slice(-12).map(t=>({role:t.role,content:t.content}))],context)
  const voiceDeliveryProfile=await readPublishedCoachLiveVoice(config,actor,e.personaId,e.locale)
  const result=await acquaintanceGeminiLiveTurn(p.config,{messages,checkpoint:currentQuestion,collectFacts,locale:e.locale,personaId:e.personaId,audio,connectGemini,authorizeTransport,voiceDeliveryProfile,
   signal:signal?AbortSignal.any([signal,timeout]):timeout})
  if(audio)message=normalizedTurn(e,result.inputText,e.turns.slice(0,-1)).message
  nativeText=result.outputText
  nativeAudio=result.audio||null
  reply=parseReply(result.text,plan,questions,currentQuestion,e.locale,message,collectFacts,factLimit)
 }catch(error){
  // The submitted turn stays private and review remains available without another model call.
  rateLimited=error?.status===429
 }
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e:active}=current(raw,e.id),selected=provider(env,active.policyVersion,country,consent);approved(selected,consent,active)
   if(selected.voiceMode!=='private_dialogue')throw new AppError('MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',503)
  if(active.pending?.operationId!==input.operationId)throw invalid(409)
  const sourceChanged=currentQuestion&&active.pending.sourceTurnId!==(s.profile?.fields?.[currentQuestion.field]?.source?.turnId||null)
  active.pending=null;active.revision++
  if(active.modelHistoryFrom!==e.modelHistoryFrom)reply=null
  if(rateLimited){
   const userTurn=active.turns.find(turn=>turn.id===input.operationId)
   if(userTurn)userTurn.rateLimited=true
  }
  const now=Date.now()
  if(now>=active.startedAt+180000){active.closed=true;reply=null}
  else if(audio&&message&&active.modelHistoryFrom===e.modelHistoryFrom){
   const turn=active.turns.find(t=>t.id===input.operationId)
   const brain=normalizedTurn(active,message,active.turns.slice(0,-1))
   turn.content=brain.message
   const local=localAnswer(s,active,turn,brain,currentQuestion,now,consent)
   if(local)return local
  }
  if(reply){
   const next=questions.find(q=>q.id===reply.questionId)
   // A reply may cross the review boundary while the provider is generating.
   if(now>=active.startedAt+145000){
    const clarifying=['partial','mismatch','ambiguous'].includes(reply.answerCheck?.status)
    const question=clarifying?reply.answerCheck.clarificationQuestion:next?.question
    const reflection=question&&reply.content.endsWith(question)?reply.content.slice(0,-question.length).trim():reply.content
    reply={...reply,questionId:null,content:reflection||pick(active.locale,
     'You can now review what you would like to keep.','Теперь можно проверить, что вы хотите сохранить.','Ahora puedes revisar qué quieres guardar.')}
   }
   const assistantTurnId=randomUUID()
   let responseQuestionId=reply.questionId||null
   if(reply.answerCheck&&currentQuestion){
    const status=reply.answerCheck.status
    active.protocol=checkAcquaintanceProtocolAnswer(active.protocol,{turnId:input.operationId,questionId:currentQuestion.id,field:currentQuestion.field,answer:message,check:reply.answerCheck,at:now})
    const answer=active.protocol.answers.at(-1)
    if(answer.status==='needs_review'&&sourceChanged)
     active.protocol=markAcquaintanceProtocolReview(active.protocol,{notSharedTurnIds:[answer.id],final:false})
    if(answer.status==='needs_review'&&!sourceChanged){
     const superseded=active.candidates.filter(x=>x.field===answer.field)
     if(superseded.length)active.protocol=markAcquaintanceProtocolReview(active.protocol,{notSharedTurnIds:superseded.map(c=>c.turnId),final:false})
     active.candidates=active.candidates.filter(x=>x.field!==answer.field)
     active.candidates.push({field:answer.field,turnId:input.operationId,value:answer.normalizedValue,evidenceQuote:answer.evidenceQuote,questionId:answer.questionId,stageId:answer.stageId,checkStatus:answer.checkStatus})
    }
    if(status==='skip')active.skipped=[...new Set([...(active.skipped||[]),currentQuestion.field])]
    if(['matched','correction','skip','off_topic'].includes(status)&&reply.questionId&&next){
     active.protocol=issueAcquaintanceProtocolQuestion(active.protocol,{questionId:next.id,assistantTurnId,issuedAt:now,continueAcrossStages:true})
     active.asked.push(next.field)
     responseQuestionId=next.id
    }else if(['partial','mismatch','ambiguous'].includes(status)){
     responseQuestionId=reply.questionId
    }else{
     responseQuestionId=null
    }
    active.protocol=recordAcquaintanceProtocolReaction(active.protocol,{assistantTurnId,clientTurnId:input.operationId,personaId:active.personaId,mode:plan.mode,field:currentQuestion.field,at:now})
   }else{
    active.protocol=recordAcquaintanceProtocolReaction(active.protocol,{assistantTurnId,clientTurnId:input.operationId,personaId:active.personaId,mode:plan.mode,field:null,at:now})
    if(reply.questionId&&next){
     active.protocol=issueAcquaintanceProtocolQuestion(active.protocol,{questionId:next.id,assistantTurnId,issuedAt:now,continueAcrossStages:true})
     active.asked.push(next.field)
     responseQuestionId=next.id
    }
   }
   // Volunteered facts always point to the server-received human turn. A
   // provider response or an earlier session cannot serve as their source.
   const sourceTurn=active.turns.find(turn=>turn.id===input.operationId&&turn.role==='user')
   const profile=visibleProfile(s.profile,consent)
   if(!sourceChanged)for(const fact of reply.volunteered){
    const existing=profile?.fields?.[fact.field]
    if(existing?.status==='cleared'||encounterSkipped(active).includes(fact.field)||
      (active.reuseProfile&&existing)||active.candidates.some(c=>c.field===fact.field))continue
    const item=recordVolunteeredAcquaintanceFact(active.protocol,{sourceTurn,check:fact,at:now})
    if(!item)continue
    active.protocol=item.protocol
    active.candidates.push({field:fact.field,turnId:item.id,sourceTurnId:input.operationId,value:fact.normalizedValue,
     evidenceQuote:fact.evidenceQuote,questionId:fact.questionId,stageId:item.stageId,checkStatus:'matched'})
   }
   active.turns.push({id:assistantTurnId,role:'assistant',content:reply.content,questionId:responseQuestionId,reactionMode:plan.mode,respondsToTurnId:input.operationId})
  }
  if(now>=active.startedAt+145000){active.closed=true;active.endedAt=Math.min(now,active.startedAt+180000)}
  return {record:s,value:{...view(s,consent),provider:'gemini_live',providerAnswered:Boolean(reply),reply:reply?.content||'',mode:'ai',locale:active.locale,
   ...(reply&&nativeAudio&&nativeText===reply.content?{audio:nativeAudio}:{}),
   ...(rateLimited?{statusMessage:turnQuotaMessage(active.locale)}:{}),...(!reply?{replyUnavailable:true}:{})}}
 },{write:true})
}
function mergeApproved(s,{consentRevision,encounterId=null,coachId=null,sourceKind='owner_edit',expectedRevision,changes}){
 s.protocolId ||= randomUUID()
 s.profile=applyReviewedAcquaintance(s.profile,{protocolId:s.protocolId,encounterId,coachId,consentRevision,sourceKind,
  expectedRevision,recordedAt:new Date().toISOString(),changes,shareApproved:true})
}
// This operation reviews the active private protocol. Sharing with the coaching profile
// still requires the separate final, consent-checked review.
function reviewEncounterFields(config,actor,input){
 onlyKeys(input,['action','encounterId','operationId','revision','scenarioVersion','templateVersion','decisions'])
 requireUUID(input.encounterId);requireUUID(input.operationId)
 const decisions=input.decisions
 if(!Number.isSafeInteger(input.revision)||typeof input.scenarioVersion!=='string'||
    !(input.templateVersion===null||typeof input.templateVersion==='string')||!Array.isArray(decisions)||!decisions.length||
    decisions.length>ACQUAINTANCE_PROFILE_FIELDS.length||decisions.some(d=>!d||typeof d!=='object'||
      !ACQUAINTANCE_PROFILE_FIELDS.includes(d.field)||typeof d.answerId!=='string'||
      !['confirm','correct','skip'].includes(d.decision)||
      Object.keys(d).sort().join(',')!==(d.decision==='correct'?'answerId,decision,field,value':'answerId,decision,field'))||
    new Set(decisions.map(d=>d.field)).size!==decisions.length)throw invalid()
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=current(raw,input.encounterId)
  if(!authorizedEncounter(consent,e))throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
  if(input.scenarioVersion!==e.protocol?.scenarioVersion||input.templateVersion!==(e.protocol.templateVersion??null))throw invalid(409)
  if(receipt(s,input))return {record:s,value:view(s,consent)}
  if(e.closed||e.reviewed||Date.now()>=e.startedAt+180000||e.revision!==input.revision||
     (e.pending&&Date.now()<e.pending.startedAt+22000))throw invalid(409)
  const confirmedTurnIds=[],skippedTurnIds=[]
  for(const {field,answerId,decision,value} of decisions){
   const candidate=e.candidates.find(c=>c.field===field&&c.turnId===answerId)
   const row=e.protocol.answers.find(a=>a.field===field&&a.id===answerId)
   const question=row&&qById(row.questionId,e)
   if(!candidate||row?.status!=='needs_review'||question?.field!==field)throw invalid(409)
   const source=e.turns.find(t=>t.role==='user'&&t.id===(candidate.sourceTurnId||candidate.turnId))
   const quote=candidate.evidenceQuote
   if(!source||(row.sourceTurnId||row.id)!==source.id||typeof quote!=='string'||!quote||!source.content.includes(quote)||
      row.evidenceQuote!==quote||row.normalizedValue!==candidate.value||
      (field==='preferred_name'?(!quote.includes(candidate.value)||coachOpeningNameCandidate(candidate.value)!==candidate.value):candidate.value!==quote)||
      coachProtocolEvidenceVeto(quote)||coachProtocolEvidenceVeto(source.content))throw invalid(409)
   if(decision==='skip'){
    skippedTurnIds.push(row.id)
    e.skipped=[...new Set([...(e.skipped||[]),field])]
    continue
   }
   if(decision==='correct'){
    if(typeof value!=='string'||!value||value!==value.trim()||value===candidate.value||
       value.length>(field==='preferred_name'?60:400)||/[\u0000-\u001f\u007f]/u.test(value)||
       coachProtocolEvidenceVeto(value)||(field==='preferred_name'&&coachOpeningNameCandidate(value)!==value))throw invalid()
    const sourceTurnId=randomUUID()
    e.turns.push({id:sourceTurnId,role:'user',content:value,correctsAnswerId:row.id})
    row.originalEvidence={sourceTurnId:source.id,evidenceQuote:quote,normalizedValue:row.normalizedValue}
    Object.assign(row,{sourceTurnId,evidenceQuote:value,normalizedValue:value,checkStatus:'correction'})
    Object.assign(candidate,{sourceTurnId,evidenceQuote:value,value,checkStatus:'correction'})
   }
   row.sessionReviewed=true
   confirmedTurnIds.push(row.id)
  }
  e.protocol=markAcquaintanceProtocolReview(e.protocol,{confirmedTurnIds,skippedTurnIds,final:false})
  e.candidates=e.candidates.filter(c=>!skippedTurnIds.includes(c.turnId))
  if(decisions.some(d=>d.field===e.protocol.currentQuestion?.field)){
   const revision=e.protocol.revision
   retireAcquaintanceQuestion(s,e,consent,Math.max(Date.now(),e.startedAt))
   // The replacement question is part of this same owner review transaction.
   e.protocol.revision=revision
  }
  e.revision++
  remember(s,input)
  return {record:s,value:view(s,consent)}
 },{write:true})
}
export async function reviewMyCoachAcquaintance(config,actor,input){
 if(input.action==='reviewFields')return reviewEncounterFields(config,actor,input)
 onlyKeys(input,['action','encounterId','operationId','revision','profileRevision','approvedFields','shareApproved','corrections'])
 const final=input.action==='review'
 if(!final&&input.action!=='confirm')throw invalid()
 requireUUID(input.encounterId)
 if(!final||input.operationId!==undefined)requireUUID(input.operationId)
  if(!Array.isArray(input.approvedFields)||input.approvedFields.length>ACQUAINTANCE_PROFILE_FIELDS.length||
    typeof input.shareApproved!=='boolean'||new Set(input.approvedFields).size!==input.approvedFields.length||
    (input.shareApproved!==true&&input.approvedFields.length>0)||(!final&&!input.approvedFields.length))throw invalid()
 const corrections=input.corrections
 if(corrections!==undefined&&(!final||!corrections||typeof corrections!=='object'||Array.isArray(corrections)||
    Object.entries(corrections).some(([field,value])=>!input.approvedFields.includes(field)||typeof value!=='string'||
     !value.trim()||value.trim().length>(field==='preferred_name'?60:400)||/[\u0000-\u001f\u007f]/u.test(value)||
     coachProtocolEvidenceVeto(value)||(field==='preferred_name'&&coachOpeningNameCandidate(value.trim())!==value.trim()))))throw invalid()
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const {s,e}=current(raw,input.encounterId)
  const discard=final&&input.approvedFields.length===0&&!input.shareApproved&&consent?.memory_enabled===true
  if(!discard&&!authorizedEncounter(consent,e))throw new AppError('MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED',403)
  if((e.transport===nativeTransport||(e.transport===textTransport&&e.policyVersion===acquaintancePolicy.version))&&
     (!final||(!e.closed&&Date.now()<e.startedAt+180000)))throw invalid(409)
  if(input.operationId&&receipt(s,input))return {record:s,value:{...view(s,consent),saved:input.approvedFields.length>0,reviewed:e.reviewed}}
  if((e.pending&&Date.now()<e.pending.startedAt+22000)||e.reviewed||e.revision!==input.revision||
     (s.profile?.revision||0)!==input.profileRevision)throw invalid(409)
  const changes=input.approvedFields.map(field=>{
   const candidate=e.candidates.find(x=>x.field===field&&['matched','correction','self_reported'].includes(x.checkStatus))
   const turn=e.turns.find(t=>t.id===(candidate?.sourceTurnId||candidate?.turnId)&&t.role==='user')
   const quote=candidate?.evidenceQuote
   if(!candidate||!turn||!quote||!turn.content.includes(quote)||coachProtocolEvidenceVeto(quote)||coachProtocolEvidenceVeto(turn.content))throw invalid()
   const coachId=candidate.coachId||e.originPersonaId||e.personaId
   const value=candidate.value
   if(!value||(field==='preferred_name'?(!quote.includes(value)||coachOpeningNameCandidate(value)!==value):value!==quote))throw invalid()
   if(corrections&&Object.hasOwn(corrections,field)&&corrections[field].trim()!==value){
    // A correction is new first-party evidence. Keep the original turn and quote intact for provenance.
    const corrected=corrections[field].trim(),sourceTurnId=randomUUID()
    e.turns.push({id:sourceTurnId,role:'user',content:corrected,correctsAnswerId:candidate.turnId})
    e.protocol={...e.protocol,answers:e.protocol.answers.map(row=>row.id===candidate.turnId?{...row,
     originalEvidence:row.originalEvidence||{sourceTurnId:turn.id,evidenceQuote:quote,normalizedValue:value},
     checkStatus:'correction',sourceTurnId,evidenceQuote:corrected,normalizedValue:corrected}:row)}
    return {field,coachId,status:'confirmed',value:corrected,quote:corrected,turnId:sourceTurnId}
   }
   return {field,coachId,status:'confirmed',value,quote,turnId:turn.id}
  })
  if(changes.length)mergeApproved(s,{expectedRevision:input.profileRevision,consentRevision:e.consentRevision,encounterId:e.id,coachId:e.personaId,sourceKind:e.consentScope===encounterScope?directReview:'client_reviewed_encounter',changes})
  if(input.shareApproved)s.skipped=[...new Set([...(s.skipped||[]),...(e.skipped||[])])].filter(field=>!changes.some(c=>c.field===field))
  const confirmedTurnIds=e.candidates.filter(candidate=>input.approvedFields.includes(candidate.field)).map(candidate=>candidate.turnId)
  const remaining=e.candidates.filter(x=>!confirmedTurnIds.includes(x.turnId))
  const notSharedTurnIds=final?remaining.map(x=>x.turnId):[]
  e.protocol=markAcquaintanceProtocolReview(e.protocol,{confirmedTurnIds,notSharedTurnIds,final})
  e.candidates=final?[]:remaining
  e.pending=null;e.revision++
  if(final){e.closed=true;e.reviewed=true;e.endedAt??=Math.min(Date.now(),e.startedAt+180000)}
  remember(s,input)
  const name=changes.find(c=>c.field==='preferred_name')
  return {record:s,value:{...view(s,consent),saved:changes.length>0,reviewed:e.reviewed},...(name?{preferredName:name.value}:{})}
 },{write:true})
}
function retireAcquaintanceQuestion(state,encounter,consent,now){
 const {protocol}=encounter
 encounter.protocol={...protocol,revision:protocol.revision+1,currentQuestion:null}
 encounter.pending=null
 if(encounter.transport===nativeTransport)return
 // Guided text requires a current server-issued question. Replace it using
 // the same authored queue when the owner clears or confirms the current field.
 const next=nextQuestion(visibleProfile(state.profile,consent),encounter,now)
 if(!next){
  finishGuidedQuestions(encounter,now)
  return
 }
 const assistantTurnId=randomUUID()
 encounter.protocol=issueAcquaintanceProtocolQuestion(encounter.protocol,{questionId:next.id,assistantTurnId,issuedAt:now,continueAcrossStages:true})
 encounter.asked.push(next.field)
 encounter.turns.push({id:assistantTurnId,role:'assistant',content:next.question,questionId:next.id})
}
export async function editMyCoachAcquaintanceProfile(config,actor,input){
 onlyKeys(input,['action','operationId','profileRevision','field','value','confirmed'])
 requireUUID(input.operationId)
 if(input.confirmed!==true||!ACQUAINTANCE_PROFILE_FIELDS.includes(input.field)||!Number.isSafeInteger(input.profileRevision))throw invalid()
 const clearing=input.value===null
 const value=typeof input.value==='string'?input.value.trim():''
 const nameField=input.field==='preferred_name'
 if(!clearing&&(!value||value.length>(nameField?60:400)||/[\u0000-\u001f\u007f]/u.test(value)||
   (nameField&&coachOpeningNameCandidate(value)!==value)))throw invalid()
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const s=stateOf(raw)
  if(!clearing&&!ownerMayEdit(consent))throw new AppError('SENSITIVE_CONSENT_REQUIRED',403)
  if(receipt(s,input))return {record:s,value:{...view(s,consent),saved:true}}
  if(input.profileRevision!==(s.profile?.revision||0))throw invalid(409)
  if(clearing&&s.profile?.fields?.[input.field]?.status!=='confirmed')throw invalid(409)
  mergeApproved(s,{consentRevision:Number(consent?.revision||0),expectedRevision:input.profileRevision,changes:[
   {field:input.field,status:clearing?'cleared':'confirmed',value,quote:clearing?'owner_removed_field':value,turnId:input.operationId}]})
  // Earlier turns can contain the deleted value even during a fresh traversal.
  // Keep the owner's transcript. Fence old text work and revoke the live relay
  // binding, keeping a lease marker for the existing reconnect grace period.
  const e=s.encounter
  const refreshHistory=authorizedEncounter(consent,e)&&!e.closed&&!e.reviewed&&(clearing||e.reuseProfile)
  if(refreshHistory){
   e.modelHistoryFrom=e.turns.length
   if(e.transport===nativeTransport&&e.connectionId)e.connectionId=randomUUID()
   if(e.protocol?.currentQuestion?.field===input.field)
    retireAcquaintanceQuestion(s,e,consent,Math.max(Date.now(),e.startedAt))
  }
  // A stale encounter review must not put a removed or corrected field back.
  const superseded=(e?.candidates||[]).filter(candidate=>candidate.field===input.field)
  if(superseded.length){
   e.protocol=markAcquaintanceProtocolReview(e.protocol,{notSharedTurnIds:superseded.map(c=>c.turnId),final:false})
   e.candidates=e.candidates.filter(c=>c.field!==input.field)
  }
  const reopened=!clearing&&encounterSkipped(e).includes(input.field)
  if(!clearing)s.skipped=(s.skipped||[]).filter(field=>field!==input.field)
  if(reopened){
   e.priorSkipped=(e.priorSkipped||[]).filter(field=>field!==input.field)
   e.skipped=(e.skipped||[]).filter(field=>field!==input.field)
  }
  if(refreshHistory||superseded.length||reopened)e.revision++
  remember(s,input)
  return {record:s,value:{...view(s,consent),saved:true},...(nameField?(clearing?{forgetAcquaintanceName:true}:{preferredName:value}):{})}
 },{write:true})
}
/**
 * Default shared profile projection for the owner's other AI coaches.
 * Only server-confirmed fields are projected from this account's encrypted
 * profile. Raw turns, audio, quotes, candidates and protocol IDs never leave it.
 * An absent settings row is the product default; explicit memory/provider
 * opt-out is still authoritative.
 */
export async function readMyCoachAcquaintanceCoachProjection(config,actor,{provider='groq'}={}){
 if(provider!=='groq')return {items:[],consentRevision:null}
 return withMyCoachAcquaintance(config,actor,(raw,{consent})=>{
  const consentRevision=revisionOf(consent)
  if(consent!==null&&!(consent.memory_enabled===true&&consent.sensitive_enabled===true&&
   consent.third_party_inference_enabled===true))return {items:[],consentRevision}
  const profile=visibleProfile(stateOf(raw).profile,consent)
  const rows=currentAcquaintanceFacts(profile,ACQUAINTANCE_COACH_CONTEXT_FIELDS)
  const items=selectAcquaintanceCoachFacts(rows).map(row=>({
   kind:'preferences',sourceKind:'client_preference',acquaintanceField:row.id,
   text:row.id.replaceAll('_',' ')+': '+row.value
  }))
  return {items,consentRevision}
 },{allowReadWithoutConsent:true})
}

export async function deleteMyCoachAcquaintance(config,actor,input){
 onlyKeys(input,['action','confirmed'])
 if(input.confirmed!==true)throw invalid()
 return withMyCoachAcquaintance(config,actor,()=>({record:null,value:{deleted:true},forgetAcquaintanceName:true}),{write:true,allowDelete:true})
}


// First-party history only. Respect the original consent revision even if
// another encounter has since authorized profile sharing. No profile facts,
// protocol edits, pending audio, provider setup or connection lease here.
export function readMyCoachAcquaintanceChats(config,actor){
 return withStoredAcquaintance(config,actor,(raw,{consent})=>{
  const s=stateOf(raw)
  return [s.encounter,...(s.sessions||[]).slice(0,2)]
   .filter(e=>authorizedEncounter(consent,e)&&Array.isArray(e.turns))
   .map(e=>({id:e.id,personaId:e.personaId,startedAt:e.startedAt,reviewed:e.reviewed===true,
    turns:e.turns.filter(t=>!t.correctsAnswerId&&t.content&&t.interim!==true&&t.interrupted!==true&&t.privateGreetingPrefix!==true)
     .map(({role,content,coachId})=>({role,content,...(coachId?{coachId}:{})}))}))
 },{allowReadWithoutConsent:true})
}
