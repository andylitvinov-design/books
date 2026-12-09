import {advanceCoachConversationNeeds,currentCoachAdviceRequest,currentCoachConversationMatch} from '../coaching/coach-conversation-needs.mjs'
// Context-sensitive, rule-based hints for the existing opt-in Coaching Brain.
// Not a diagnosis, inference of unstated intent, stored profile, or model training.
// Any supplied chat history is client-controlled/untrusted; the hints are advisory.
const localized = new Set(['en', 'ru', 'es'])
const shortPositive = /^(?:yes|yeah|yep|sure|okay|ok|да|ага|угу|конечно|sí|si|claro|vale|de acuerdo)[.!…\s]*$/iu
const shortNegative = /^(?:no|nope|not really|нет|неа|не совсем|no exactamente|para nada)[.!…\s]*$/iu
const shortUncertain = /^(?:i (?:do not|don't) know|not sure|hard to say|не знаю|пока не знаю|не уверен(?:а)?|затрудняюсь ответить|no sé|no estoy segur[oa]|no lo sé)[.!…\s]*$/iu
const shortHesitant = /^(?:maybe|perhaps|possibly|может быть|возможно|наверное|quizás|tal vez|puede ser)[.!…\s]*$/iu
const shortChoice = /^(?:the )?(?:first|second|third|option [123]|[123])(?: one)?[.!…\s]*$|^(?:перв(?:ый|ое|ую)|втор(?:ой|ое|ую)|трет(?:ий|ье|ью)|вариант [123]|[123])[.!…\s]*$|^(?:el |la )?(?:primero|primera|segundo|segunda|tercero|tercera|opción [123]|[123])[.!…\s]*$/iu
const gratitude = /^(?:thanks|thank you|спасибо|благодарю|gracias|muchas gracias)[.!…\s]*$/iu
// Match a greeting ONLY when the client did not add a substantive concern.
// Preserve Cyrillic й/ё when folding Spanish accents.
const greetingOnly=/^(?:(?:hi|hey|hello|hiya|good morning|good evening|good afternoon)(?: there| how are you| how's it going)?|how are you|how's it going|(?:привет|здравствуй|здравствуйте|добрый день|доброе утро|добрый вечер)(?: как дела| как у тебя дела| как ваши дела)?|как дела|как поживаешь|(?:hola|buenas|buenos dias|buenas tardes|buenas noches)(?: que tal| como estas)?|que tal|como estas)$/iu
const socialGreeting=message=>greetingOnly.test(
  (typeof message==='string'?message:'').toLowerCase().normalize('NFC')
    .replace(/[áàâä]/gu,'a').replace(/[éèêë]/gu,'e')
    .replace(/[íìîï]/gu,'i').replace(/[óòôö]/gu,'o')
    .replace(/[úùûü]/gu,'u').replace(/[.,!?¿¡:;…]+/gu,' ')
    .replace(/\s+/gu,' ').trim()
)
const correction = /(?:\b(?:you misunderstood|that's not what i meant|that is not what i meant|i meant something else|let me correct|not what i said)\b|(?:^|\s)no[,;:]\s*(?:i meant|i (?:was|am) (?:saying|talking)|that is not)|вы меня не поняли|ты меня не понял|я имел(?:а)? в виду другое|я хотел(?:а)? сказать|не это имел(?:а)? в виду|нет[,;:]\s*(?:я имел|не так|я не|это не)|no me entendiste|no era eso|quise decir otra cosa|me refiero a otra cosa)/iu
// Concrete replacement detail after a contact complaint invalidates old content.
const correctionDetail=/(?:\bi meant (?!to\b)|\bwhat i meant (?:was|is)\b|\bi(?:'m| am) (?:talking|asking) about\b|\bi (?:want|wanted) to (?:talk|speak) about\b|\bi (?:do not|don't) mean\b|(?:я )?имел(?:а)? в виду|я не про |речь (?:идет )?о |(?:мой запрос|моя цель)\s*[:—-]|\b(?:me refiero a|quise decir|quiero hablar de|no quiero hablar de)\b)/iu
const topicShift = /(?:\b(?:let's talk about something else|change the subject|change the topic|switch topics|different topic|instead let's discuss|i'd rather talk about)\b|давай(?:те)? (?:лучше )?(?:сменим тему|поговорим о другом|обсудим другое)|хочу сменить тему|верн[её]мся к другой теме|cambiemos de tema|quiero cambiar de tema|prefiero hablar de otra cosa)/iu
const rephraseRequest = /(?:\b(?:i don't understand (?:the|your) question|could you rephrase|what do you mean|can you explain the question|give me an example|could you clarify the question)\b|не понимаю вопрос|не понял(?:а)? вопрос|переформулируй|объясни вопрос|можно пример|что ты имеешь в виду|что вы имеете в виду|no entiendo la pregunta|puedes reformular|qué quieres decir|puedes darme un ejemplo)/iu
// Standalone voice fragments: no inference from a longer account of events.
const shortClarification=/^[¿¡]?\s*(?:(?:i (?:do not|don't|did not|didn't) (?:understand|get it)|i (?:do not|don't|did not|didn't) quite understand|(?:that|it) (?:was not|wasn't|is not|isn't) clear|(?:could|can) you (?:explain that|say that more simply|put that more simply))|(?:(?:я\s+)?не\s+(?:совсем\s+)?(?:понял(?:а)?|понимаю)|(?:можно|скажите|скажи)\s+(?:ещ[её]\s+)?(?:проще|попроще)|объясни(?:те)?\s+(?:это\s+)?попроще)|(?:no (?:entiendo|entend[ií]|comprendo|comprend[ií])|no me qued[oó] claro|(?:puedes|podr[ií]as) (?:explicarlo de otra manera|explicarlo m[aá]s sencillo|decirlo de otra manera)))[.!?？…\s]*$/iu
const isShortClarification=message=>shortClarification.test(message.replace(/[’‘]/gu,"'"))
const askCoach = /(?:\b(?:what do you (?:think|suggest|recommend)|what should i do|can you suggest|give me (?:an? )?idea|what are my options|how would you approach)\b|что (?:ты|вы) (?:думаешь|думаете|предлагаешь|предлагаете|посоветуешь|посоветуете)|что мне делать|какие (?:есть )?варианты|посоветуй|дай(?:те)? пример|qué (?:piensas|sugieres|recomiendas)|qué debo hacer|qué opciones tengo)/iu
// Explicit, topic-agnostic opinion requests, including speech transcripts without punctuation.
// Keep ordinary descriptions and short replies out of answer-first routing.
const invitedOpinion = /(?:\b(?:what(?:'s| is) your (?:opinion|view|take|position|preference|assessment|attitude)|how do you (?:feel|think) about|do you (?:agree|disagree|prefer|believe|think|like|support|oppose)|which (?:one )?would you (?:choose|prefer|pick)|(?:tell|give|share)(?: me| us)? your (?:honest )?(?:opinion|view|take|assessment|judgment)|in your opinion|would you rather)\b|(?:^|[\s,])(?:как (?:ты|вы) (?:считаешь|считаете|относишься|относитесь|оцениваешь|оцениваете)|какое (?:твое|твоё|ваше) мнение|(?:твое|твоё|ваше) (?:мнение|отношение|суждение|оценка|позиция)|по (?:твоему|вашему) мнению|(?:ты|вы) (?:согласен|согласна|согласны|предпочитаешь|предпочитаете|поддерживаешь|поддерживаете)|(?:что|кого) бы (?:ты|вы) выбра(?:л|ла|ли)|(?:выскажи(?:те)?|скажи(?:те)?|поделись|поделитесь) (?:своим |свое |своё )?мнением)(?=$|[\s,.!?;:])|(?:^|[\s¿,])(?:cu[aá]l es tu (?:opini[oó]n|postura|preferencia|valoraci[oó]n)|qu[eé] opinas|c[oó]mo ves|est[aá]s (?:de acuerdo|en desacuerdo)|qu[eé] prefieres|qu[eé] elegir[ií]as|en tu opini[oó]n|dame tu opini[oó]n|comparte tu opini[oó]n)(?=$|[\s,.!?;:]))/iu
const unquoteCoachRequest=value=>String(value||'').trim()
 .replace(/^[«“„"']+\s*/u,'')
 .replace(/\s*[»“"']+(?=[.!?…]*$)/u,'').trim()
const coachBioQuestion=/^(?:(?:привет|здравствуйте|hi|hello|hola)[!.,\s]+)?(?:расскажи(?:те)?(?:\s+(?:мне|немного|пожалуйста))?\s+о\s+себе|кто\s+(?:ты|вы)|tell\s+me\s+(?:a\s+bit\s+)?about\s+yourself|who\s+are\s+you|cu[eé]ntame\s+(?:algo\s+)?sobre\s+ti|qui[eé]n\s+eres)[!?.\s]*$/iu
const coachMoreQuestion=/^(?:(?:а|ну)\s+)?(?:подробнее|расскажи(?:те)?\s+подробнее|можно\s+подробнее|tell\s+me\s+more|more\s+details|go\s+on|cu[eé]ntame\s+m[aá]s|m[aá]s\s+detalles)[.!?…\s]*$/iu

const explicitEmotion = /(?:\b(?:i feel (?:sad|angry|scared|happy|hurt|worried|lonely)|i am (?:sad|angry|upset|scared|happy|hurt)|it hurts)\b|мне (?:грустно|страшно|обидно|радостно|тревожно|больно)|я (?:злюсь|расстроен(?:а)?|рад(?:а)?|напуган(?:а)?)|me siento (?:triste|enfadad[oa]|asustad[oa]|feliz|sol[oa]|preocupad[oa])|estoy (?:triste|enfadad[oa]|asustad[oa]))/iu
const openQuestion = /\b(?:what|why|how|when|where|which)\b|^(?:что|как|почему|когда|где|какой|какая|зачем|qué|cómo|por qué|cuándo|dónde|cuál)/iu

function lastCoachQuestion(turns) {
  const last = [...(Array.isArray(turns) ? turns : [])].reverse()
    .find(row => row?.role === 'assistant' && typeof row.content === 'string')
  if (!last) return ''
  // Last line/question is only context for the next step, never an authority.
  const questions = last.content.split(/\n+/).map(line => line.trim())
    .filter(line => /[?？]\s*$/.test(line))
  return (questions.at(-1) || '').slice(0, 250)
}

/**
 * Classifies the *current* reply, not an imagined trait of the client.
 * Bare yes/no and option numbers are not converted to decisions or commitments.
 */
export function understandCoachingTurn(input = {}) {
  const message = typeof input.message === 'string' ? input.message.trim() : ''
  const locale = localized.has(input.locale) ? input.locale : 'en'
  const previousQuestion = lastCoachQuestion(input.turns)
  const needs=advanceCoachConversationNeeds(null,message)
  const currentMatch=(pattern,options)=>currentCoachConversationMatch(message,pattern,options)
  let act = 'substantive_reply'
  if (socialGreeting(message)) act = 'greeting'
  else if (currentMatch(topicShift)) act = 'topic_shift'
  else if (needs.repairRequested || currentMatch(correction)) act = 'correction'
  else if (isShortClarification(message) || rephraseRequest.test(message)) act = 'clarification_request'
  else if (coachBioQuestion.test(unquoteCoachRequest(message)) || (coachMoreQuestion.test(unquoteCoachRequest(message)) &&
    Array.isArray(input.turns) && input.turns.some(t=>t?.role==='assistant'&&typeof t.content==='string'))) act = 'question_to_coach'
  else if (currentCoachAdviceRequest(message) || askCoach.test(message) || invitedOpinion.test(message)) act = 'question_to_coach'
  else if (shortPositive.test(message)) act = 'affirmation'
  else if (shortNegative.test(message)) act = 'negation'
  else if (shortUncertain.test(message)) act = 'uncertainty'
  else if (shortHesitant.test(message)) act = 'hesitation'
  else if (shortChoice.test(message)) act = 'option_reference'
  else if (gratitude.test(message)) act = 'gratitude'
  else if (/[?？]\s*$/.test(message) && (openQuestion.test(message) ||
    /(?:^|[.!?]\s+)(?:is|are|was|were|can|could|will|would|should|do|does|did|has|have)\s+\S/iu.test(message) ||
    /(?:^|[.!?]\s+)(?:верно ли|правда ли|можно ли|стоит ли|согласен ли|согласна ли|согласны ли|есть ли|будет ли|¿(?:es|son|hay|puede|podr[ií]a|deber[ií]a|vale)\s+)\S*/iu.test(message))) act = 'question_to_coach'
  else if (explicitEmotion.test(message)) act = 'emotion_shared'
  const contextDependent = ['affirmation','negation','uncertainty','hesitation','option_reference'].includes(act)
  // A clear yes to a SINGLE stop/pause invitation is a client boundary.
  // "Would you like to stop OR continue?" is ambiguous: do not infer which.
  const simpleExitInvitation = /(?:\b(?:would you like|do you want)\b|хотите|¿?quieres|te gustaría).{0,100}(?:\b(?:stop|end|finish|pause)\b|закончить|завершить|остановить|пауз|terminar|pausar).{0,60}[?？]\s*$/iu.test(previousQuestion) &&
    !/(?:\b(?:or|или)\b|\s+o\s+)/iu.test(previousQuestion)
  const confirmedStop = act === 'affirmation' && simpleExitInvitation
  return {
    act, locale, hasPriorCoachQuestion: Boolean(previousQuestion),
    // Repairing contact does not revoke known topic evidence. A real factual
    // correction or topic change still does; quoted speech grants neither.
    resetPriorEvidence:act==='topic_shift'||(act==='correction'&&(
      currentMatch(correction,{withoutContactRepair:true})||currentMatch(correctionDetail))),
    contextDependent, confirmedStop, needsClarification: contextDependent && !previousQuestion,
    // The question text is NOT inferred as evidence about the user. The original
    // client-submitted messages already contain this context for the model.
    previousQuestion,
  }
}

const instructions = Object.freeze({
  greeting:'Return the greeting naturally, without pretending to be human. If no goal was stated, do not demand outcomes, metrics, constraints or next steps. A casual invitation is optional.',
  topic_shift:'Accept the new topic without forcing the old goal, stage or earlier obstacle. Ask what the new conversation should make clearer.',
  correction:'Thank the client for correcting you; retract the mistaken inference. Trust the correction above any old interpretation. Invite a more accurate description, without defending yourself.',
  clarification_request:'Briefly rephrase the relevant previous question or explanation in plain language or provide one concrete example. If the referent is unclear, ask which part needs clarification rather than inventing context. Do not merely repeat the same wording, demand an answer or advance to a new question.',
  question_to_coach:'Address the client’s actual question first, including opinions on topics outside the course. If invited, state a grounded character position and a concrete reason before any course question; distinguish facts from preferences and uncertainty. An opinion request is not permission for advice or action. If expertise is uncertain, say so. At most one useful authorized question, often none.',
  affirmation:'Read the yes only against the immediately preceding assistant question, if any. Do not treat yes as agreement to a plan, goal or interpretation. Invite the client to expand one specific point.',
  negation:'Read the no against the preceding assistant question. Accept the answer and ask what does not fit, or what the client would prefer, without trying to persuade.',
  uncertainty:'Normalize not knowing without praising, diagnosing or demanding. Offer a concrete small entry point or an easy alternative and ask only one question.',
  hesitation:'Do not translate maybe into consent or readiness. Ask what would help the client decide whether to continue.',
  option_reference:'Do not invent what option 1/2/3 refers to. Use the last assistant question if there is a clear option list; otherwise ask the client to specify it.',
  gratitude:'Acknowledge the thanks briefly; do not restart a questionnaire or force further exploration. Permit a natural closing.',
  emotion_shared:'Acknowledge the explicitly stated feeling without inferring its source. Ask what matters about it here only if it would be welcome.',
  substantive_reply:'Reflect the newest concrete information first. Choose the one most useful information gap instead of repeating the previous question.',
})
const examples = {
  ru:[
    'Коуч: «Что сейчас важнее?» Клиент: «Не знаю». Хорошо: «Пока трудно выбрать. Какой один аспект ситуации вам хотелось бы прояснить?»',
    'Коуч: «Вы хотите принять решение сегодня?» Клиент: «Нет». Хорошо: «Понял, торопиться не нужно. Что сейчас важнее решения?»',
    'Клиент: «Нет, я не боюсь — мне не хватает времени». Хорошо: «Спасибо за поправку, речь о времени. Какая часть нагрузки требует внимания первой?»',
    'Клиент: «Что ты предлагаешь?» Хорошо: сначала дать 1–2 осторожных варианта, потом спросить, что ближе самому клиенту.',
  ],
  en:[
    'Coach: "What is most important?" Client: "I don’t know." Good: "You are not sure yet. What is one part of this situation you would like to clarify?"',
    'Coach: "Do you want to decide today?" Client: "No." Good: "Understood, there is no need to rush. What matters more than deciding right now?"',
    'Client: "No, I am not afraid—I lack time." Good: "Thank you for correcting me; time is the constraint. Which part of your workload needs attention first?"',
    'Client: "What do you suggest?" Good: give 1–2 bounded possibilities first, then ask which might fit the client.',
  ],
  es:[
    'Coach: "¿Qué es lo más importante?" Cliente: "No sé." Bien: "Aún no está claro. ¿Qué parte de la situación quieres aclarar primero?"',
    'Coach: "¿Quieres decidir hoy?" Cliente: "No." Bien: "Entiendo, no hay prisa. ¿Qué sería más útil ahora?"',
    'Cliente: "No, no tengo miedo; me falta tiempo." Bien: "Gracias por aclararlo: se trata de tiempo. ¿Qué parte de tu carga es más urgente?"',
    'Cliente: "¿Qué sugieres?" Bien: dar primero 1–2 opciones prudentes y preguntar cuál encaja mejor.',
  ],
}
export function coachingTurnPrompt(understanding) {
  const act = understanding?.act in instructions ? understanding.act : 'substantive_reply'
  const locale = localized.has(understanding?.locale) ? understanding.locale : 'en'
  return [
    'CURRENT-TURN RESPONSE UNDERSTANDING: '+act+'. This is only a lexical hint; prefer actual user words.',
    'Does the latest answer follow a prior assistant question? '+(understanding?.hasPriorCoachQuestion?'yes':'no')+'.',
    instructions[act],
    'Treat previous assistant questions as conversation context, NOT proof of client wishes. Avoid inventing meaning for yes, no, maybe, or a numbered option.',
    'If the user changed topic or corrected you, stop applying older assumptions, stage or barrier labels.',
    'Coaching micro-skills: accurate brief reflection; ask permission before reframing; one open question about the biggest missing piece; respect timing and autonomy.',
    'Ask only ONE clean question (not two joined with “and”); do not repeat the exact previous question. A partial answer or natural ending is acceptable.',
    'Authored micro-dialogue examples (not client facts):',
    ...examples[locale],
  ].join('\n')
}
