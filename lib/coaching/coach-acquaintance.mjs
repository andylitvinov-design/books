/**
 * Acquaintance is a personal, optional introduction, not express_intro,
 * introductory (Wheel of Life), therapy, or a paid course.
 * Pure domain contract: NO provider authorization, storage or UI side effects.
 * Do not expose a launch until private provider + authenticated persistence are wired.
 */
export const COACH_ACQUAINTANCE_ID = 'acquaintance'
export const COACH_ACQUAINTANCE_VERSION = 'hh-coach-acquaintance-v1'
export const COACH_ACQUAINTANCE_TARGET_SECONDS = 180
export const COACH_ACQUAINTANCE_CLOSE_SECONDS = 145
export const COACH_ACQUAINTANCE_SCENARIO_VERSION = 'hh-coach-acquaintance-v3'
const C = (en,ru,es) => Object.freeze({en,ru,es})
const local = locale => ['en','ru','es'].includes(locale) ? locale : 'en'
export const ACQUAINTANCE_COPY = Object.freeze({
 title:C('Get to know me','Знакомство','Conóceme'),
 description:C('A conversation to understand you and how to support you.','Разговор, чтобы лучше понять вас и то, какая поддержка вам подходит.','Una conversación para conocerte y entender qué apoyo te sirve.'),
 review:C('Have I understood the important things about you correctly?','Я правильно понял главное о вас?','¿He entendido bien lo más importante sobre ti?'),
 share:C('May I save the information you approve in your private profile so your other AI coaches can use it when you allow them?','Можно сохранить сведения, которые вы подтвердите, в вашем личном профиле, чтобы другие AI-коучи могли учитывать их с вашего разрешения?','¿Puedo guardar los datos que apruebes en tu perfil privado para que otros coaches de IA los usen cuando lo autorices?')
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
export function acquaintanceScenario(locale='en'){
 const l=local(locale)
 return {id:COACH_ACQUAINTANCE_ID,version:COACH_ACQUAINTANCE_SCENARIO_VERSION,maxSeconds:180,closeSeconds:145,targetSeconds:COACH_ACQUAINTANCE_TARGET_SECONDS,title:ACQUAINTANCE_COPY.title[l],description:ACQUAINTANCE_COPY.description[l],questions:ACQUAINTANCE_QUESTIONS.map(q=>({id:q.id,field:q.field,question:q.question[l]})),stages:ACQUAINTANCE_STAGES.map(s=>({id:s.id,start:s.start,end:s.end,fields:[...s.fields],title:s.title[l],question:s.question[l]}))}
}
// Compose with the registered persona/voice and safety policy only after
// the provider is approved for personal data. Do not compose with express,
// mandatory course questionnaire, assessment, or therapy instructions.
export function acquaintanceInstruction(locale='en'){
 const l=local(locale)
 return [
  'ACQUAINTANCE ONLY: optional supportive first contact. Speak '+({en:'English',ru:'Russian',es:'Spanish'})[l]+'. Introduce yourself accurately as an AI coach. Ask explicit consent to begin; choice of mode alone is not consent.',
  'Use the registered persona and locked voice, with genuine warmth and respect. One question at a time. Respond to what the client actually said first: specific reflection, tentative emotional understanding, then a natural relevant question. Do not assume feelings, diagnose, flatter, promise outcomes, simulate human attachment, or pressure the client to disclose.',
  'Use an already authorized confirmed preferred name when available; otherwise ask how to address the client. On explicit correction, ask whether the new name is correct. Never repeatedly ask an already answered or skipped field.',
  'Stages and elapsed seconds (not quotas, consent, or evidence): '+acquaintanceScenario(l).stages.map(s=>s.title+' '+s.start+'–'+s.end+': '+s.question).join(' / '),
  'If the client offers several relevant facts naturally, do not interrogate them for each slot. Allow skips and explicit stop; do not propose a pause or postponement during ordinary dialogue. Follow the safety policy for risk. Do not initiate therapy, scores, homework, sales, or a full coaching course.',
  'Keep transient feelings and priorities dated, not permanent traits. Distinguish the client’s own words from reflections or third-party claims. No inferred diagnosis, intimate history, government ID, address, or other unnecessary details.',
  'Before normal close, reflect only the key information the client actually shared, ask '+ACQUAINTANCE_COPY.review[l]+' and accept corrections. Ask separately '+ACQUAINTANCE_COPY.share[l]+' Consent to chat, autosave, profile sharing, and sending personal data to an approved provider are distinct. Do not claim to have saved anything until the server acknowledges it.',
  'Three minutes is a HARD maximum per encounter. At 145 seconds open no new topics; reflect and review, and stop ordinary dialogue by 180 seconds. The server owns the deadline, including reconnect and waiting; late confirmation can occur in a separate private review card. Do not claim a timeout is consent. Respect safety exceptions.',
  'If authorized shared profile is available, greet using confirmed name and naturally reflect one or two relevant known facts, then choose one relevant unknown or stale field. Never claim to have met the client personally if another coach did. Do not re-ask confirmed, skipped, hidden or cleared fields. If access fails, say so; do not assume a blank profile. Normally ask 2–4 substantive questions. Never sacrifice a meaningful emotional response for completion.',
  'Use the existing personality reaction adapter for verified substantive turns: first meaningful answer receives a grounded character-specific reaction and reason, not a generic acknowledgment. Give a brief original reaction before any optional question; when natural, react without asking another question. Administrative answers, refusals, distress, direct requests, correction and close follow their own gates. No more than one relevant question; no automatic advance of the bank. The character’s stance is never a client fact.',
  'Question bank (choose, never enumerate): '+acquaintanceScenario(l).questions.map(q=>q.id+' '+q.question).join(' / ')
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
export function applyReviewedAcquaintance(previous,{expectedRevision,protocolId,recordedAt,changes,shareApproved}={}){
 if(shareApproved!==true)throw Error('COACH_ACQUAINTANCE_CONSENT_REQUIRED')
 const time=iso(recordedAt)
 if(!validId(protocolId)||!time||!Array.isArray(changes)||!changes.length||changes.length>ACQUAINTANCE_FIELDS.length)invalid()
 const current=previous??{version:COACH_ACQUAINTANCE_VERSION,revision:0,fields:{}}
 if(current.version!==COACH_ACQUAINTANCE_VERSION||!Number.isSafeInteger(current.revision)||current.revision<0||!current.fields||Array.isArray(current.fields)||typeof current.fields!=='object')invalid()
 if(expectedRevision!==current.revision)throw Error('COACH_ACQUAINTANCE_REVISION_CONFLICT')
 const fields={...current.fields},seen=new Set()
 for(const change of changes){
  if(!change||!ACQUAINTANCE_FIELDS.includes(change.field)||seen.has(change.field)||!validId(change.turnId))invalid()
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
  fields[change.field]={status:change.status,value:change.status==='confirmed'?value:null,recordedAt:time,source:{protocolId,turnId:change.turnId,quote}}
 }
 return {version:COACH_ACQUAINTANCE_VERSION,revision:current.revision+1,fields}
}
/** Narrow historical projection, only after current owner/recipient consent.
 * Do not send the source quote, protocol ID, or raw transcript to a model. */
export function projectAcquaintanceProfile(record,{allowedFields=[],shareApproved=false}={}){
 if(shareApproved!==true||record?.version!==COACH_ACQUAINTANCE_VERSION||!Array.isArray(allowedFields))return []
 return ACQUAINTANCE_FIELDS.filter(id=>allowedFields.includes(id)).flatMap(id=>{
  const entry=record.fields?.[id]
  if(entry?.status!=='confirmed'||!iso(entry.recordedAt)||!clean(entry.value)||entry.value.length>(id==='preferred_name'?60:400)||!validId(entry.source?.protocolId)||!validId(entry.source?.turnId)||(id==='preferred_name'?!entry.source?.quote?.includes(entry.value):entry.source?.quote!==entry.value))return []
  return [{id,value:entry.value,recordedAt:entry.recordedAt,source:'client_reviewed_acquaintance',historical:true}]
 })
}
