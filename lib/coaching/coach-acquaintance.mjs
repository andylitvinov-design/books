import {coachCourseDefinition} from './course-catalog.mjs'
import {acquaintanceV5Scenario,ACQUAINTANCE_V5_SCENARIO_VERSION,ACQUAINTANCE_V5_TOPIC_COUNT} from './acquaintance-v5-scenario.mjs'
/**
 * Acquaintance is a personal, optional introduction, not express_intro,
 * introductory (Wheel of Life), therapy, or a paid course.
 * Pure domain contract: NO provider authorization, storage or UI side effects.
 * Do not expose a launch until private provider + authenticated persistence are wired.
 */
export const COACH_ACQUAINTANCE_ID = 'acquaintance'
export const COACH_ACQUAINTANCE_VERSION = 'hh-coach-acquaintance-v1'
export const COACH_ACQUAINTANCE_TARGET_SECONDS = 180
export const ACQUAINTANCE_RELAY_CONSENT_MS = 1500
export const COACH_ACQUAINTANCE_CLOSE_SECONDS = 145
export const COACH_ACQUAINTANCE_SCENARIO_VERSION = 'hh-coach-acquaintance-v5'
export const ACQUAINTANCE_LIVE_FACT_TOOL = 'propose_acquaintance_facts'
export function acquaintanceTurnFactLimit(scenarioVersion){
 return scenarioVersion===ACQUAINTANCE_V5_SCENARIO_VERSION?ACQUAINTANCE_V5_TOPIC_COUNT:4
}
export const ACQUAINTANCE_TEXT_POLICY_VERSION='hh-acquaintance-first-party-v1'
export const ACQUAINTANCE_PRIVATE_POLICY_VERSION = 'hh-acquaintance-gemini-live-disclosure-v3'
const C = (en,ru,es) => Object.freeze({en,ru,es})
const local = locale => ['en','ru','es'].includes(locale) ? locale : 'en'
export const ACQUAINTANCE_LIVE_NOTICE = C(
 'Starting sends your microphone audio and relevant confirmed details to Google Gemini Live. The conversation text is saved privately. Raw audio is not stored, and only details you confirm enter your coaching profile.',
 'При начале знакомства Google Gemini Live получает звук с микрофона и нужные подтверждённые сведения. Текст беседы сохраняется приватно. Аудио не хранится, а в профиль коучинга попадают только сведения, которые вы подтвердите.',
 'Al iniciar, Google Gemini Live recibe el audio del micrófono y los datos confirmados pertinentes. El texto se guarda de forma privada. No se conserva el audio y solo los datos que confirmes se guardan en tu perfil de coaching.'
)
export const ACQUAINTANCE_COPY = Object.freeze({
 title:coachCourseDefinition('acquaintance').title,
 description:C('A conversation to understand you and how to support you.','Разговор, чтобы лучше понять вас и то, какая поддержка вам подходит.','Una conversación para conocerte y entender qué apoyo te sirve.'),
 review:C('Have I understood the important things about you correctly?','Я правильно понял главное о вас?','¿He entendido bien lo más importante sobre ti?'),
 share:C('Your confirmed answers are saved in your private profile and available to your other AI coaches by default. You can edit or delete them at any time.','Ваши подтверждённые ответы сохраняются в личном профиле и по умолчанию доступны всем вашим AI-коучам. Вы можете в любой момент изменить или удалить их.','Tus respuestas confirmadas se guardan en tu perfil privado y están disponibles por defecto para tus otros coaches de IA. Puedes editarlas o eliminarlas cuando quieras.')
})
const stage = (id,start,end,fields,title,question) => Object.freeze({id,start,end,fields:Object.freeze(fields),title,question})
// Stable question IDs, one per field. Editorial bank, never a mandatory questionnaire.
export const ACQUAINTANCE_QUESTIONS = Object.freeze([
  {
    "id": "Q01",
    "field": "preferred_name",
    "question": {
      "ru": "Как мне лучше к вам обращаться?",
      "en": "What would you like me to call you?",
      "es": "¿Cómo prefieres que te llame?"
    }
  },
  {
    "id": "Q02",
    "field": "address_style",
    "question": {
      "ru": "Как вам комфортнее общаться: более неформально или с некоторой дистанцией?",
      "en": "Do you prefer a more informal or a more formal style?",
      "es": "¿Prefieres un trato informal o más formal?"
    }
  },
  {
    "id": "Q03",
    "field": "preferred_language",
    "question": {
      "ru": "На каком языке вам удобнее говорить о себе?",
      "en": "Which language feels most comfortable for talking about yourself?",
      "es": "¿En qué idioma te resulta más cómodo hablar de ti?"
    }
  },
  {
    "id": "Q04",
    "field": "life_context",
    "question": {
      "ru": "Чем сейчас наполнена ваша жизнь?",
      "en": "What fills your life these days?",
      "es": "¿Qué ocupa tu vida estos días?"
    }
  },
  {
    "id": "Q05",
    "field": "occupation",
    "question": {
      "ru": "Чем вы сейчас занимаетесь, если хотите рассказать?",
      "en": "What do you spend your time doing, if you would like to share?",
      "es": "¿A qué te dedicas ahora, si quieres contarlo?"
    }
  },
  {
    "id": "Q06",
    "field": "life_stage",
    "question": {
      "ru": "Как бы вы описали нынешний период своей жизни?",
      "en": "How would you describe this chapter of your life?",
      "es": "¿Cómo describirías esta etapa de tu vida?"
    }
  },
  {
    "id": "Q07",
    "field": "priorities",
    "question": {
      "ru": "Что сейчас для вас особенно важно?",
      "en": "What matters most to you right now?",
      "es": "¿Qué es especialmente importante para ti ahora?"
    }
  },
  {
    "id": "Q08",
    "field": "self_description",
    "question": {
      "ru": "Что вам хотелось бы, чтобы я понял о вас как о человеке?",
      "en": "What would you like me to understand about you as a person?",
      "es": "¿Qué te gustaría que entendiera de ti como persona?"
    }
  },
  {
    "id": "Q09",
    "field": "current_feelings",
    "question": {
      "ru": "Как вы себя чувствуете в последнее время?",
      "en": "How have you been feeling lately?",
      "es": "¿Cómo te has sentido últimamente?"
    }
  },
  {
    "id": "Q10",
    "field": "current_challenges",
    "question": {
      "ru": "Что сейчас требует от вас больше всего сил или внимания?",
      "en": "What is taking most of your energy or attention right now?",
      "es": "¿Qué requiere más de tu energía o atención ahora?"
    }
  },
  {
    "id": "Q11",
    "field": "aspirations",
    "question": {
      "ru": "Чего вам хотелось бы больше в своей жизни?",
      "en": "What would you like more of in your life?",
      "es": "¿Qué te gustaría tener más en tu vida?"
    }
  },
  {
    "id": "Q12",
    "field": "values",
    "question": {
      "ru": "Что для вас важно сохранить, даже когда многое меняется?",
      "en": "What matters to you to preserve even when life changes?",
      "es": "¿Qué te importa conservar incluso cuando cambia la vida?"
    }
  },
  {
    "id": "Q13",
    "field": "hopes",
    "question": {
      "ru": "Какой перемены вы были бы рады в ближайшее время?",
      "en": "What change would you welcome in the near future?",
      "es": "¿Qué cambio te alegraría en el futuro cercano?"
    }
  },
  {
    "id": "Q14",
    "field": "support_preferences",
    "question": {
      "ru": "Какая поддержка обычно вам помогает?",
      "en": "What kind of support tends to help you?",
      "es": "¿Qué tipo de apoyo suele ayudarte?"
    }
  },
  {
    "id": "Q15",
    "field": "resources",
    "question": {
      "ru": "Что помогает вам восстанавливать силы?",
      "en": "What helps you regain your energy?",
      "es": "¿Qué te ayuda a recuperar fuerzas?"
    }
  },
  {
    "id": "Q16",
    "field": "strengths",
    "question": {
      "ru": "На какие свои качества вы обычно можете опереться?",
      "en": "What qualities in yourself can you usually rely on?",
      "es": "¿En qué cualidades propias sueles apoyarte?"
    }
  },
  {
    "id": "Q17",
    "field": "social_support",
    "question": {
      "ru": "Есть ли люди или сообщества, на которых вам комфортно опираться?",
      "en": "Are there people or communities you feel comfortable turning to?",
      "es": "¿Hay personas o comunidades a las que te sientes cómodo recurriendo?"
    }
  },
  {
    "id": "Q18",
    "field": "conversation_style",
    "question": {
      "ru": "Вам полезнее, когда вас выслушивают, задают вопросы или предлагают конкретные идеи?",
      "en": "Is it more helpful to be listened to, asked questions, or offered concrete ideas?",
      "es": "¿Te ayuda más que te escuchen, te hagan preguntas o te propongan ideas concretas?"
    }
  },
  {
    "id": "Q19",
    "field": "boundaries",
    "question": {
      "ru": "Есть ли что-то, что вы предпочитаете не обсуждать или что важно учитывать в общении?",
      "en": "Is there anything you prefer not to discuss or that matters in how we communicate?",
      "es": "¿Hay algo que prefieras no hablar o que debamos tener en cuenta al conversar?"
    }
  },
  {
    "id": "Q20",
    "field": "expectations",
    "question": {
      "ru": "Что сделало бы наши будущие разговоры полезными именно для вас?",
      "en": "What would make our future conversations useful for you personally?",
      "es": "¿Qué haría que nuestras futuras conversaciones fueran útiles para ti?"
    }
  }
].map(q=>Object.freeze({...q,question:Object.freeze(q.question)})))
export const ACQUAINTANCE_FIELDS = Object.freeze(ACQUAINTANCE_QUESTIONS.map(q=>q.field))
const v5Fields=Object.freeze({
 T01:'preferred_name',T02:'self_description',T03:'communication_preferences',T04:'occupation',
 T05:'daily_routine',T06:'important_relationships',T07:'life_stage',T08:'current_feelings',
 T09:'current_concerns',T10:'current_challenges',T11:'current_needs',T12:'priorities',
 T13:'dreams',T14:'personal_goals',T15:'values',T16:'interests',T17:'joy',
 T18:'inner_resources',T19:'external_resources',T20:'expectations',T21:'support_preferences',T22:'boundaries',
})
export const ACQUAINTANCE_PROFILE_FIELDS=Object.freeze([...new Set([...ACQUAINTANCE_FIELDS,...Object.values(v5Fields)])])

function v5View(locale){
 const source=acquaintanceV5Scenario(locale)
 const stages=source.stages.map(stage=>({
  id:stage.id,title:stage.title,start:stage.startSeconds,end:stage.endSeconds,
  fields:stage.topics.map(topic=>v5Fields[topic.id]),
 }))
 const questions=source.stages.flatMap(stage=>stage.topics.flatMap(topic=>topic.questions.map(question=>({
  id:question.id,topicId:topic.id,stageId:stage.id,field:v5Fields[topic.id],
  label:topic.label,extractionTarget:topic.extractionTarget,question:question.text,
 }))))
 return {stages,questions}
}
export const ACQUAINTANCE_STAGES = Object.freeze([
 stage('contact',0,25,['preferred_name','address_style','preferred_language'],C('Contact and name','Контакт и имя','Contacto y nombre'),ACQUAINTANCE_QUESTIONS[0].question),
 stage('continuity',25,45,['life_context','occupation','life_stage'],C('Contact and continuity','Контакт и преемственность','Contacto y continuidad'),ACQUAINTANCE_QUESTIONS[3].question),
 stage('priorities',45,75,['priorities','self_description','current_feelings','current_challenges'],C('What matters now','Что сейчас важно','Qué importa ahora'),ACQUAINTANCE_QUESTIONS[6].question),
 stage('direction',75,105,['aspirations','values','hopes'],C('Hopes and values','Желания и ценности','Deseos y valores'),ACQUAINTANCE_QUESTIONS[10].question),
 stage('support',105,145,['support_preferences','resources','strengths','social_support','conversation_style','boundaries','expectations'],C('Support that suits you','Индивидуальная поддержка','Apoyo a tu medida'),ACQUAINTANCE_QUESTIONS[13].question),
 stage('review',145,180,[],C('Review and close','Понимание и завершение','Revisión y cierre'),ACQUAINTANCE_COPY.review)
])
/** Display projection only. Use server-issued absolute deadline; reconnect never resets it.
 * Does not authorize a transport or extend an encounter. */
export function acquaintanceClock(startedAt,now){
 if(!Number.isSafeInteger(startedAt)||startedAt<0||!Number.isSafeInteger(now)||now<startedAt)throw Error('COACH_ACQUAINTANCE_CLOCK_INVALID')
 const elapsedMs=Math.min(180000,now-startedAt)
 return {elapsedMs,remainingMs:180000-elapsedMs,phase:elapsedMs>=180000?'ended':elapsedMs>=145000?'review':'conversation',mayAsk:elapsedMs<145000,mayTransport:elapsedMs<180000}
}
/** Only call with an authoritative owner-scoped coverage view and verified grant.
 * Missing grant/unavailable profile is NOT a known-empty profile. No hidden data in output.
 * Server owns statuses; this function does not infer or persist them. */
export function acquaintanceContinuation({coverage,profileReady=false,shareApproved=false,allowedFields=[],locale='en',preferredFields=[],mayAsk=false}={}){
 if(profileReady!==true||shareApproved!==true||!coverage||!Array.isArray(allowedFields))return {status:'unavailable',known:[],unknown:[],next:null}
 const l=local(locale)
 const permitted=ACQUAINTANCE_QUESTIONS.filter(q=>allowedFields.includes(q.field))
 const known=permitted.filter(q=>coverage[q.field]==='confirmed').map(q=>q.field)
 const unknown=permitted.filter(q=>coverage[q.field]==='unknown'||coverage[q.field]==='stale')
 const priorities=[...new Set([...(Array.isArray(preferredFields)?preferredFields:[]),'preferred_name','life_context','priorities','aspirations','support_preferences'])]
 const next=priorities.map(field=>unknown.find(q=>q.field===field)).find(Boolean)||unknown[0]
 return {status:'available',known,unknown:unknown.map(q=>q.field),next:mayAsk&&next?{id:next.id,field:next.field,question:next.question[l]}:null}
}
export function acquaintanceScenario(locale='en',version=COACH_ACQUAINTANCE_SCENARIO_VERSION){
 const l=local(locale)
 if(version===ACQUAINTANCE_V5_SCENARIO_VERSION){
  return {id:COACH_ACQUAINTANCE_ID,version,maxSeconds:180,closeSeconds:145,targetSeconds:180,
   title:ACQUAINTANCE_COPY.title[l],description:ACQUAINTANCE_COPY.description[l],...v5View(l)}
 }
 return {id:COACH_ACQUAINTANCE_ID,version,maxSeconds:180,closeSeconds:145,targetSeconds:COACH_ACQUAINTANCE_TARGET_SECONDS,title:ACQUAINTANCE_COPY.title[l],description:ACQUAINTANCE_COPY.description[l],questions:ACQUAINTANCE_QUESTIONS.map(q=>({id:q.id,field:q.field,question:q.question[l]})),stages:protocolStages(version).map(s=>({id:s.id,start:s.start,end:s.end,fields:[...s.fields],title:s.title[l],question:s.question[l]}))}
}
export function acquaintanceQuestion(questionId,locale='en',version=COACH_ACQUAINTANCE_SCENARIO_VERSION){
 return acquaintanceScenario(locale,version).questions.find(q=>q.id===questionId)
}
// Compose with the registered persona/voice and safety policy only after
// the provider is approved for personal data. Do not compose with express,
// mandatory course questionnaire, assessment, or therapy instructions.
export function acquaintanceInstruction(locale='en',version=COACH_ACQUAINTANCE_SCENARIO_VERSION,scenario=acquaintanceScenario(locale,version)){
 const l=local(locale)
 return [
  'ACQUAINTANCE ONLY: optional supportive first contact. Speak '+({en:'English',ru:'Russian',es:'Spanish'})[l]+'. Introduce yourself accurately as an AI coach. Ask explicit consent to begin; choice of mode alone is not consent.',
  'Use the registered persona and locked voice, with genuine warmth and respect. One question at a time. Respond to what the client actually said first: specific reflection, tentative emotional understanding, then a natural relevant question. Do not assume feelings, diagnose, flatter, promise outcomes, simulate human attachment, or pressure the client to disclose.',
  'Use an already authorized confirmed preferred name when available; otherwise ask how to address the client. On explicit correction, ask whether the new name is correct. Never repeatedly ask an already answered or skipped field.',
  'Stages and elapsed seconds (not quotas, consent, or evidence): '+scenario.stages.map(s=>[s.title+' '+s.start+'–'+s.end,s.question].filter(Boolean).join(': ')).join(' / '),
  'If the client offers several relevant facts naturally, do not interrogate them for each slot. Allow skips and explicit stop; do not propose a pause or postponement during ordinary dialogue. Follow the safety policy for risk. Do not initiate therapy, scores, homework, sales, or a full coaching course.',
  'Keep transient feelings and priorities dated, not permanent traits. Distinguish the client’s own words from reflections or third-party claims. No inferred diagnosis, intimate history, government ID, address, or other unnecessary details.',
  'Before normal close, reflect only the key information the client actually shared, show the confirmed fields and accept corrections. The owner confirmed acquaintance profile is available to their other AI coaches by default; do not ask for another sharing permission or show per-field sharing checkboxes. Only server-confirmed profile fields are available to other coaches; never share raw turns, audio, pending candidates, quotations or model inferences. External provider processing and microphone access still follow their own provider and browser gates. Do not claim to have saved anything until the server acknowledges it.',
  'Three minutes is a HARD maximum per encounter. At 145 seconds open no new topics; reflect and review, and stop ordinary dialogue by 180 seconds. The server owns the deadline, including reconnect and waiting; late confirmation can occur in a separate private review card. Do not claim a timeout is consent. Respect safety exceptions.',
  'If authorized shared profile is available, greet using confirmed name and naturally reflect one or two relevant known facts, then choose one relevant unknown or stale field. Never claim to have met the client personally if another coach did. Do not re-ask confirmed, skipped, hidden or cleared fields. If access fails, say so; do not assume a blank profile. Normally ask 2–4 substantive questions. Never sacrifice a meaningful emotional response for completion.',
  'Use the existing personality reaction adapter for verified substantive turns: first meaningful answer receives a grounded character-specific reaction and reason, not a generic acknowledgment. Give a brief original reaction before any optional question; when natural, react without asking another question. Administrative answers, refusals, distress, direct requests, correction and close follow their own gates. No more than one relevant question; no automatic advance of the bank. The character’s stance is never a client fact.',
  'Question bank (choose, never enumerate): '+scenario.questions.map(q=>q.id+' '+q.question).join(' / ')
 ].join('\n')
}
const clean = v => typeof v==='string' ? v.trim() : ''
const validId = v => typeof v==='string' && /^[a-z0-9][a-z0-9._:-]{0,95}$/iu.test(v)
const iso = v => typeof v==='string' && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : null
const invalid = ()=>{throw Error('COACH_ACQUAINTANCE_INVALID')}
/**
 * Server-side domain reducer. Caller MUST load the authenticated owner's
 * current encrypted singleton within a transaction, verify explicit sharing
 * consent + exact reviewed client evidence, then compare-and-swap revision.
 * Never call directly on model output/browser claims. No DB/authorization here.
 * Incoming events are explicitly approved field-level patches. Omission is
 * not deletion; clearing writes a tombstone so older data cannot resurface.
 */
export function applyReviewedAcquaintance(previous,{expectedRevision,protocolId,encounterId=null,coachId=null,consentRevision=null,sourceKind='client_reviewed',recordedAt,changes,shareApproved}={}){
 if(shareApproved!==true)throw Error('COACH_ACQUAINTANCE_CONSENT_REQUIRED')
 const time=iso(recordedAt)
 if(!validId(protocolId)||!time||!Array.isArray(changes)||!changes.length||changes.length>ACQUAINTANCE_PROFILE_FIELDS.length)invalid()
 const current=previous??{version:COACH_ACQUAINTANCE_VERSION,revision:0,fields:{}}
 if(current.version!==COACH_ACQUAINTANCE_VERSION||!Number.isSafeInteger(current.revision)||current.revision<0||!current.fields||Array.isArray(current.fields)||typeof current.fields!=='object')invalid()
 if(expectedRevision!==current.revision)throw Error('COACH_ACQUAINTANCE_REVISION_CONFLICT')
 const fields={...current.fields},seen=new Set()
 for(const change of changes){
  if(!change||!ACQUAINTANCE_PROFILE_FIELDS.includes(change.field)||seen.has(change.field)||!validId(change.turnId))invalid()
  seen.add(change.field)
  if(!['confirmed','cleared'].includes(change.status))invalid()
  const prior=fields[change.field]
  if(prior&&(!iso(prior.recordedAt)||Date.parse(prior.recordedAt)>Date.parse(time)))throw Error('COACH_ACQUAINTANCE_STALE_EVIDENCE')
  const value=clean(change.value),quote=clean(change.quote)
  if(!quote||quote.length>600||/[\u0000-\u001f\u007f]/u.test(quote))invalid()
  if(change.status==='confirmed'){
   // Exact source, not an AI paraphrase. Name must use the existing trusted
   // identity preference path before this adapter is permitted to commit.
   if(!value||value.length>(change.field==='preferred_name'?60:400)||(change.field==='preferred_name'?!quote.includes(value):value!==quote))invalid()
  }else if(value)invalid()
  const history=prior&&change.status==='confirmed'?[{recordedAt:prior.recordedAt,revision:prior.revision??null,
   status:prior.status,sourceKind:prior.source.kind||'client_reviewed',consentRevision:prior.source.consentRevision??null,
   turnId:prior.source.turnId,coachId:prior.source.coachId??null,encounterId:prior.source.encounterId??null},
   ...(prior.history||[])].slice(0,4):[]
  fields[change.field]={status:change.status,value:change.status==='confirmed'?value:null,recordedAt:time,revision:current.revision+1,history,
   source:{kind:sourceKind,protocolId,encounterId,coachId:change.coachId??coachId,consentRevision,turnId:change.turnId,quote}}
 }
 return {version:COACH_ACQUAINTANCE_VERSION,protocolId:current.protocolId||protocolId,createdAt:current.createdAt||time,updatedAt:time,revision:current.revision+1,fields}
}
/** Narrow historical projection, only after current owner/recipient consent.
 * Do not send the source quote, protocol ID, or raw transcript to a model. */
export function projectAcquaintanceProfile(record,{allowedFields=[],shareApproved=false}={}){
 if(shareApproved!==true||record?.version!==COACH_ACQUAINTANCE_VERSION||!Array.isArray(allowedFields))return []
 return ACQUAINTANCE_PROFILE_FIELDS.filter(id=>allowedFields.includes(id)).flatMap(id=>{
  const entry=record.fields?.[id]
  if(entry?.status!=='confirmed'||!iso(entry.recordedAt)||!clean(entry.value)||entry.value.length>(id==='preferred_name'?60:400)||!validId(entry.source?.protocolId)||!validId(entry.source?.turnId)||(id==='preferred_name'?!entry.source?.quote?.includes(entry.value):entry.source?.quote!==entry.value))return []
  return [{id,value:entry.value,recordedAt:entry.recordedAt,source:'client_reviewed_acquaintance',historical:true}]
 })
}


// A distinct, append-only logical protocol belongs to each acquaintance encounter.
// It is not the account-level Client Foundation Protocol and is never keyed by coach.
export const ACQUAINTANCE_SESSION_PROTOCOL_VERSION='hh-acquaintance-session-protocol-v1'
export const ACQUAINTANCE_STAGE_QUESTION_IDS=Object.freeze({
 contact:Object.freeze(['Q01','Q02','Q03']),
 continuity:Object.freeze(['Q04','Q05','Q06']),
 priorities:Object.freeze(['Q07','Q08','Q09','Q10']),
 direction:Object.freeze(['Q11','Q12','Q13']),
 support:Object.freeze(['Q14','Q15','Q16','Q17','Q18','Q19','Q20']),
 review:Object.freeze([])
})
// Keep the original clock on in-progress and archived v4 encounters.
const v4Boundaries=[0,25,55,85,115,145,180]
const v4Stages=ACQUAINTANCE_STAGES.map((stage,i)=>({...stage,start:v4Boundaries[i],end:v4Boundaries[i+1]}))
function protocolStages(version){
 if(version===ACQUAINTANCE_V5_SCENARIO_VERSION)return v5View('en').stages
 return version==='hh-coach-acquaintance-v4'?v4Stages:ACQUAINTANCE_STAGES
}
function reviewStage(version){
 return version===ACQUAINTANCE_V5_SCENARIO_VERSION?'S06':'review'
}
export function acquaintanceStageAt(startedAt,now,version=COACH_ACQUAINTANCE_SCENARIO_VERSION){
 const clock=acquaintanceClock(startedAt,now)
 const elapsedSeconds=clock.elapsedMs/1000
 const stages=protocolStages(version)
 const stage=stages.find(item=>elapsedSeconds>=item.start&&elapsedSeconds<item.end)||stages.at(-1)
 return {id:stage.id,index:stages.indexOf(stage),start:stage.start,end:stage.end,...clock}
}
export function createAcquaintanceSessionProtocol({protocolId,startedAt,locale='en',scenarioVersion=COACH_ACQUAINTANCE_SCENARIO_VERSION}={}){
 if(!validId(protocolId)||!Number.isSafeInteger(startedAt)||startedAt<0||!['en','ru','es'].includes(locale))invalid()
 const stages=protocolStages(scenarioVersion)
 return {version:ACQUAINTANCE_SESSION_PROTOCOL_VERSION,scenarioVersion,protocolId,locale,startedAt,
  revision:0,activeStageId:stages[0].id,currentQuestion:null,answers:[],reactions:[],
  stages:stages.map((stage,index)=>({id:stage.id,index,status:index===0?'active':'not_started',openedAt:index===0?new Date(startedAt).toISOString():null,closedAt:null,questionIds:[],answerIds:[]}))}
}
export function advanceAcquaintanceProtocolStage(protocol,now,{evidenceStageId}={}){
 if(protocol?.version!==ACQUAINTANCE_SESSION_PROTOCOL_VERSION||!Number.isSafeInteger(now)||now<protocol.startedAt)invalid()
 const timed=acquaintanceStageAt(protocol.startedAt,now,protocol.scenarioVersion||'hh-coach-acquaintance-v3')
 const stages=protocolStages(protocol.scenarioVersion)
 const evidenceId=evidenceStageId==='review'?reviewStage(protocol.scenarioVersion):evidenceStageId
 const evidenceIndex=stages.findIndex(row=>row.id===evidenceId)
 const stageIndex=evidenceStageId===undefined?timed.index:Math.max(timed.index,evidenceIndex,
  stages.findIndex(row=>row.id===protocol.activeStageId))
 const stage=stages[stageIndex]
 return {...protocol,activeStageId:stage.id,stages:protocol.stages.map(item=>{
  if(item.id===stage.id)return {...item,status:item.status==='not_started'?'active':item.status,openedAt:item.openedAt||new Date(now).toISOString()}
  return item.index<stageIndex&&item.status==='active'?{...item,status:protocol.currentQuestion?.stageId===item.id&&['awaiting_answer','needs_clarification'].includes(protocol.currentQuestion.status)?'needs_attention':'completed',closedAt:new Date(now).toISOString()}:item
 })}
}
export function issueAcquaintanceProtocolQuestion(protocol,{questionId,assistantTurnId,issuedAt,continueAcrossStages=false}={}){
 if(protocol?.version!==ACQUAINTANCE_SESSION_PROTOCOL_VERSION||!validId(assistantTurnId)||!Number.isSafeInteger(issuedAt))invalid()
 const q=acquaintanceQuestion(questionId,protocol.locale,protocol.scenarioVersion)
 const timedStage=acquaintanceStageAt(protocol.startedAt,issuedAt,protocol.scenarioVersion||'hh-coach-acquaintance-v3')
 if(!q||!timedStage.mayAsk)invalid()
 const authoredStageId=q.stageId||ACQUAINTANCE_STAGES.find(item=>item.fields.includes(q.field))?.id
 const stage=continueAcrossStages?protocol.stages.find(item=>item.id===authoredStageId):timedStage
 if(!stage||stage.id!==authoredStageId)invalid()
 const prior=protocol.currentQuestion
 if(prior?.status==='awaiting_answer'||prior?.status==='needs_clarification')throw Error('COACH_ACQUAINTANCE_ANSWER_PENDING')
 const stages=protocol.stages.map(item=>item.id===stage.id?{...item,status:'active',openedAt:item.openedAt||new Date(issuedAt).toISOString(),closedAt:null,questionIds:[...new Set([...item.questionIds,q.id])]}:item.id===protocol.activeStageId&&item.status==='active'?{...item,status:'completed',closedAt:new Date(issuedAt).toISOString()}:item)
 return {...protocol,revision:protocol.revision+1,activeStageId:stage.id,stages,
  currentQuestion:{questionId:q.id,field:q.field,stageId:stage.id,assistantTurnId,issuedAt,status:'awaiting_answer',attempt:0}}
}
export function checkAcquaintanceProtocolAnswer(protocol,{turnId,questionId,field,answer,check,at,reportedQuote}={}){
 if(protocol?.version!==ACQUAINTANCE_SESSION_PROTOCOL_VERSION||!validId(turnId)||!Number.isSafeInteger(at)||typeof answer!=='string'||!answer.trim()||answer.length>600)invalid()
 const current=protocol.currentQuestion,q=acquaintanceQuestion(current?.questionId,protocol.locale,protocol.scenarioVersion)
 if(!current||current.status!=='awaiting_answer'&&current.status!=='needs_clarification'||questionId!==current.questionId||field!==current.field||!q)throw Error('COACH_ACQUAINTANCE_QUESTION_MISMATCH')
 if(!check||check.questionId!==q.id||check.field!==q.field||!['matched','self_reported','partial','mismatch','ambiguous','skip','off_topic','correction'].includes(check.status))invalid()
 const attempt=current.attempt||0
 const closingStage=!acquaintanceClock(protocol.startedAt,at).mayAsk
 const quote=typeof check.evidenceQuote==='string'?check.evidenceQuote.trim():''
 const normalized=typeof check.normalizedValue==='string'?check.normalizedValue.trim():''
 let answerStatus='needs_clarification',stageStatus='needs_clarification',verified=false,value=null
 let clarificationQuestion=typeof check.clarificationQuestion==='string'?check.clarificationQuestion.trim():''
 if(check.status==='skip'){
  answerStatus='skipped_by_client';stageStatus='active'
 }else if(check.status==='off_topic'){
  answerStatus='not_explored';stageStatus='active'
 }else if(check.status==='matched'||check.status==='self_reported'){
  // A direct answer keeps the complete wording unless the first-party
  // caller isolates a literal clause. Either form still requires review.
  const evidenceValid=check.status==='self_reported'
   ?check.confidence==='unknown'&&quote===(reportedQuote??answer.trim())&&answer.includes(quote)&&quote.includes(normalized)
   :check.confidence==='high'&&answer.includes(quote)
  if(!evidenceValid||!quote||!normalized||(q.field!=='preferred_name'&&normalized!==quote)||coachAnswerEvidenceInvalid(quote))
   throw Error('COACH_ACQUAINTANCE_ANSWER_EVIDENCE_INVALID')
  answerStatus='needs_review';stageStatus='awaiting_review';verified=true;value=q.field==='preferred_name'?normalized:quote
 }else if(check.status==='correction'){
  if(!quote||!answer.includes(quote)||!normalized||(q.field!=='preferred_name'&&normalized!==quote)||coachAnswerEvidenceInvalid(quote))
   throw Error('COACH_ACQUAINTANCE_CORRECTION_EVIDENCE_INVALID')
  answerStatus='needs_review';stageStatus='awaiting_review';verified=true;value=q.field==='preferred_name'?normalized:quote
 }else{
  if(!closingStage&&(!clarificationQuestion||!/[?？]$/u.test(clarificationQuestion)||clarificationQuestion.length>240))
   throw Error('COACH_ACQUAINTANCE_CLARIFICATION_REQUIRED')
  if(attempt>=1||closingStage){answerStatus='unresolved';stageStatus='unresolved'}
 }
 const answerRecord={id:turnId,questionId:q.id,field:q.field,stageId:current.stageId,answer:answer.trim(),status:answerStatus,
  checkStatus:check.status,checkedAt:new Date(at).toISOString(),checked:true,confidence:check.confidence||'unknown',
  evidenceQuote:verified?quote:null,normalizedValue:verified?value:null,clarificationQuestion:answerStatus==='needs_clarification'?clarificationQuestion:null,
  attempt:attempt+1,sourceTurnId:turnId}
 const stages=protocol.stages.map(item=>item.id===current.stageId?{...item,status:stageStatus,answerIds:[...item.answerIds,turnId]}:item)
 const nextCurrent=answerStatus==='needs_clarification'?{...current,status:'needs_clarification',attempt:attempt+1,clarificationQuestion}:answerStatus==='unresolved'?{...current,status:'unresolved',attempt:attempt+1}:null
 return {...protocol,revision:protocol.revision+1,stages,answers:[...protocol.answers,answerRecord],currentQuestion:nextCurrent}
}
// Additional fields link to their original human turn without inventing an issued question.
export function recordVolunteeredAcquaintanceFact(protocol,{sourceTurn,check,at}){
 if(protocol?.version!==ACQUAINTANCE_SESSION_PROTOCOL_VERSION||!Number.isSafeInteger(at)||
    at<protocol.startedAt||!acquaintanceClock(protocol.startedAt,at).mayTransport||
    sourceTurn?.role!=='user'||!validId(sourceTurn.id)||typeof sourceTurn.content!=='string')return null
 const {id:sourceTurnId,content:answer}=sourceTurn
 const q=acquaintanceQuestion(check?.questionId,protocol.locale,protocol.scenarioVersion)
 const stage=check?.field===q?.field&&protocolStages(protocol.scenarioVersion).find(row=>row.fields.includes(q?.field))
 const quote=check?.evidenceQuote,value=check?.normalizedValue,id=sourceTurnId+':'+q?.id
 const literal=check?.status==='matched'&&check.confidence==='high'||check?.status==='self_reported'&&check.confidence==='unknown'
 if(!stage||!literal||!validId(id)||typeof quote!=='string'||
    typeof value!=='string'||!value||!answer.includes(quote)||coachAnswerEvidenceInvalid(quote)||
    (q.field==='preferred_name'?!quote.includes(value):value!==quote)||
    protocol.answers.some(row=>row.id===id||(row.sourceTurnId===sourceTurnId&&row.field===q.field)))return null
 const record={id,sourceTurnId,questionId:q.id,field:q.field,stageId:stage.id,status:'needs_review',checkStatus:check.status,
  checkedAt:new Date(at).toISOString(),checked:true,confidence:check.confidence,evidenceQuote:quote,normalizedValue:value,
  clarificationQuestion:null,attempt:1,volunteered:true}
 return {id,stageId:stage.id,protocol:{...protocol,revision:protocol.revision+1,answers:[...protocol.answers,record],
  stages:protocol.stages.map(row=>row.id===stage.id?{...row,answerIds:[...row.answerIds,id]}:row)}}
}
export function recordAcquaintanceProtocolReaction(protocol,{assistantTurnId,clientTurnId,personaId,mode,field=null,at}={}){
 if(protocol?.version!==ACQUAINTANCE_SESSION_PROTOCOL_VERSION||!validId(assistantTurnId)||!validId(clientTurnId)||!validId(personaId)||!Number.isSafeInteger(at)||typeof mode!=='string'||mode.length>32)invalid()
 if((protocol.reactions||[]).some(x=>x.assistantTurnId===assistantTurnId))throw Error('COACH_ACQUAINTANCE_REACTION_DUPLICATE')
 const sourceExists=protocol.answers.some(x=>x.id===clientTurnId)||!field||protocol.currentQuestion===null||protocol.answers.some(x=>x.sourceTurnId===clientTurnId)
 if(!sourceExists)throw Error('COACH_ACQUAINTANCE_REACTION_SOURCE_MISSING')
 return {...protocol,revision:protocol.revision+1,reactions:[...(protocol.reactions||[]),{assistantTurnId,clientTurnId,personaId,mode,field:ACQUAINTANCE_PROFILE_FIELDS.includes(field)?field:null,recordedAt:new Date(at).toISOString()}]}
}
export function markAcquaintanceProtocolReview(protocol,{confirmedTurnIds=[],skippedTurnIds=[],notSharedTurnIds=[],final=true}={}){
 if(protocol?.version!==ACQUAINTANCE_SESSION_PROTOCOL_VERSION||!Array.isArray(confirmedTurnIds)||!Array.isArray(skippedTurnIds)||!Array.isArray(notSharedTurnIds))invalid()
 const confirmed=new Set(confirmedTurnIds),skipped=new Set(skippedTurnIds),notShared=new Set(notSharedTurnIds)
 if([...confirmed,...skipped,...notShared].some(id=>!validId(id))||[...confirmed].some(id=>skipped.has(id)||notShared.has(id))||[...skipped].some(id=>notShared.has(id)))invalid()
 let found=0
 const answers=protocol.answers.map(row=>{
  if(confirmed.has(row.id)){if(row.status!=='needs_review'&&!(row.sessionReviewed&&row.status==='confirmed_by_client'))invalid();found++;return {...row,status:'confirmed_by_client',reviewedAt:new Date().toISOString()}}
  if(skipped.has(row.id)){if(!['needs_review','needs_clarification','unresolved','not_explored'].includes(row.status))invalid();found++;return {...row,status:'skipped_by_client',reviewedAt:new Date().toISOString()}}
  if(notShared.has(row.id)){if(row.status!=='needs_review'&&!(row.sessionReviewed&&row.status==='confirmed_by_client'))invalid();found++;return {...row,status:'not_shared_by_client',reviewedAt:new Date().toISOString()}}
  return row
 })
 if(found!==confirmed.size+skipped.size+notShared.size)invalid()
 if(!final)return {...protocol,revision:protocol.revision+1,answers}
 const finalStage=reviewStage(protocol.scenarioVersion)
 return {...protocol,revision:protocol.revision+1,activeStageId:finalStage,currentQuestion:protocol.currentQuestion?{...protocol.currentQuestion,status:'not_explored'}:null,answers,stages:protocol.stages.map(stage=>{
  const rows=answers.filter(a=>a.stageId===stage.id)
  const active=rows.some(a=>['needs_clarification','unresolved'].includes(a.status))||protocol.currentQuestion?.stageId===stage.id
  return {...stage,status:stage.id===finalStage?'completed':active?'needs_attention':rows.length?'reviewed':stage.status}
 })}
}
export function coachAnswerEvidenceInvalid(value){
 return !value||value.length>400||/[\u0000-\u001f\u007f]/u.test(value)||/[?？¿]/u.test(value)||
  /^(?:i don't know|не знаю|no sé|skip|пропустить|paso)$/iu.test(value.trim())
}

export function acquaintanceStageQuestions(stageId){
 const ids=ACQUAINTANCE_STAGE_QUESTION_IDS[stageId]||[]
 return ids.map(id=>ACQUAINTANCE_QUESTIONS.find(q=>q.id===id)).filter(Boolean)
}

export function acquaintanceDialogueProgress(contract,encounter,locale){
 const protocol=encounter?.protocol
 const finalStage=contract.stages.at(-1).id
 const activeId=['review','ended'].includes(encounter?.phase)?finalStage:protocol?.activeStageId||contract.stages[0].id
 const answers=new Map(protocol?.answers.map(row=>[row.field,row]))
 const rows=contract.stages.map(({id,title,fields})=>{
  // Questions are equivalent variants of a field. Coverage belongs to the
  // latest answer for every authored field, independently of the stage clock.
  const statuses=fields.map(field=>answers.get(field)?.status)
  const total=fields.length
  const confirmed=statuses.filter(status=>status==='confirmed_by_client').length
  const skipped=statuses.filter(status=>status==='skipped_by_client').length
  const pending=statuses.some(status=>['needs_review','needs_clarification','unresolved'].includes(status))
  const reviewedClose=total===0&&id===finalStage&&encounter?.reviewed
  const status=reviewedClose||(total>0&&confirmed===total)?'done':
   total>0&&confirmed+skipped===total?'skipped':
   pending||confirmed>0||skipped>0?'needs_confirmation':'waiting'
  const active=id===activeId
  return {id,label:title,status,active,...(total>0?{confirmed,skipped,total}:{}),
   tone:status==='done'?'green':status==='skipped'?'blue-gray':status==='needs_confirmation'?'amber':active?'blue':undefined}
 })
 const bank=contract.questions||acquaintanceScenario(locale,contract.scenarioVersion).questions
 const firstByField=new Map()
 for(const question of bank)if(!firstByField.has(question.field))firstByField.set(question.field,question)
 const fields=[...firstByField.values()].map(({field,label,question})=>{
  const answer=answers.get(field)
  const status=answer?.status==='confirmed_by_client'?'confirmed':answer?.status==='skipped_by_client'?'skipped':
   ['needs_review','needs_clarification','unresolved'].includes(answer?.status)?'needs_confirmation':'not_explored'
  return {id:field,label:label||question,status,value:status==='not_explored'||status==='skipped'?'':answer.normalizedValue||answer.evidenceQuote||''}
 })
 return {position:{rows},fields}
}
