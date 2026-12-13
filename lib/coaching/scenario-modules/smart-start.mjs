// Smart Start mini-entry domain contract; no I/O, no payment or provider authority.
export const SMART_START_DESCRIPTOR = Object.freeze({
  "id": "smart-start",
  "release": "hh-smart-start-v1",
  "kind": "mini-entry",
  "credits": 0,
  "targetSeconds": 90,
  "advisoryMinSeconds": 60,
  "typicalMaxSeconds": 120,
  "advisoryMaxSeconds": 180,
  "title": {
    "ru": "Знакомство",
    "en": "Smart Start",
    "es": "Conocernos"
  },
  "description": {
    "ru": "Вспомним последнюю встречу, определим ваше желание на сегодня и вместе выберем дальнейшую сессию.",
    "en": "Reconnect, discover what you want today, and choose your next session together.",
    "es": "Retomemos el contacto, aclaremos qué deseas hoy y elijamos juntos la próxima sesión."
  }
});
const copy = Object.freeze({
  "ru": {
    "welcome": "Рад нашей встрече. Давайте спокойно выберем, что вам сегодня подходит. Знакомство бесплатное.",
    "contact": "Как вы сегодня себя чувствуете?",
    "first": "Мы ещё не встречались в рамках My Coach. Как вы сегодня себя чувствуете?",
    "historyUnavailable": "Сейчас я не вижу историю ваших встреч. Можем просто начать с того, как вы себя чувствуете сегодня.",
    "intent": "Чего вам сегодня больше хочется — отдохнуть и восстановить силы или приблизиться к важной для вас цели?",
    "both": "Что было бы полезнее сделать сначала — немного восстановиться или уделить время цели?",
    "offer": "Давайте вместе выберем формат, который вам сейчас подходит.",
    "confirm": "Хотите начать эту сессию на этих условиях?",
    "unavailable": "Пока я не могу подтвердить доступность или стоимость этой сессии. Мы можем выбрать другой вариант или закончить знакомство.",
    "funding": "Для этой сессии сейчас недостаточно подтверждённых кредитов. Можно выбрать другой формат или пополнить баланс.",
    "close": "Спасибо за встречу. Мы можем вернуться к этому в любое удобное вам время."
  },
  "en": {
    "welcome": "Glad to meet you. Let's choose what suits you today, without rushing. This introduction is free.",
    "contact": "How are you feeling today?",
    "first": "We haven't had a My Coach session before. How are you feeling today?",
    "historyUnavailable": "I can't see your session history right now. We can start with how you're feeling today.",
    "intent": "What would you prefer today — to rest and restore your energy, or move closer to a goal that matters to you?",
    "both": "What would help first — some time to restore your energy, or some time for your goal?",
    "offer": "Let's choose a format that feels right for you today.",
    "confirm": "Would you like to start this session on these terms?",
    "unavailable": "I can't confirm the availability or cost of this session right now. We can choose another option or finish the introduction.",
    "funding": "There aren't enough verified credits for this session right now. You can choose another format or add credits.",
    "close": "Thank you for meeting with me. We can return to this whenever it suits you."
  },
  "es": {
    "welcome": "Me alegra que nos encontremos. Elijamos con calma lo que te conviene hoy. Esta presentación es gratuita.",
    "contact": "¿Cómo te sientes hoy?",
    "first": "Aún no hemos tenido una sesión en My Coach. ¿Cómo te sientes hoy?",
    "historyUnavailable": "Ahora no puedo ver tu historial de sesiones. Podemos empezar por cómo te sientes hoy.",
    "intent": "¿Qué te apetece más hoy: descansar y recuperar energía o acercarte a una meta importante?",
    "both": "¿Qué te ayudaría primero: recuperar energía o dedicar tiempo a tu meta?",
    "offer": "Elijamos juntos el formato que mejor te convenga hoy.",
    "confirm": "¿Quieres iniciar esta sesión con estas condiciones?",
    "unavailable": "Ahora no puedo confirmar la disponibilidad o el coste de esta sesión. Podemos elegir otra opción o terminar la presentación.",
    "funding": "Ahora no hay suficientes créditos verificados para esta sesión. Puedes elegir otro formato o añadir créditos.",
    "close": "Gracias por este encuentro. Podemos retomarlo cuando te venga bien."
  }
});
function token(v){return typeof v==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(v)}

function localeKey(v){return ["ru","en","es"].includes(v)?v:"en"}

export function smartStartHistory(summary){
  if(!summary||summary.verified!==true)return {status:"unavailable"};
  if(summary.status==="empty")return {status:"empty"};
  if(summary.status!=="available"||!token(summary.coachId)||!token(summary.scenarioId)||typeof summary.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(summary.date)||!["completed","unfinished"].includes(summary.sessionStatus))return {status:"unavailable"};
  const stamp=Date.parse(summary.date+"T00:00:00Z");
  if(!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==summary.date)return {status:"unavailable"};
  return {status:"available",coachId:summary.coachId,scenarioId:summary.scenarioId,date:summary.date,sessionStatus:summary.sessionStatus};
}

export function createSmartStart({attemptId,coachId,locale,contextScenarioId=null,history=null}={}){
  if(!token(attemptId)||!token(coachId))throw Error("SMART_START_SCOPE_INVALID");
  return {scenarioId:"smart-start",release:"hh-smart-start-v1",attemptId,coachId,locale:localeKey(locale),contextScenarioId:token(contextScenarioId)?contextScenarioId:null,history:smartStartHistory(history),phase:"contact",intent:null,offer:null,confirmation:null};
}

export function smartStartCopy(locale){return copy[localeKey(locale)]}

function validOffer(offer,state,now){
  return !!offer&&offer.verified===true&&offer.admitted===true&&offer.coachId===state.coachId&&offer.attemptId===state.attemptId&&offer.locale===state.locale&&token(offer.scenarioId)&&offer.scenarioId!=="smart-start"&&token(offer.release)&&token(offer.quoteId)&&Number.isSafeInteger(offer.credits)&&offer.credits>=0&&Number.isSafeInteger(offer.durationSeconds)&&offer.durationSeconds>0&&Number.isSafeInteger(offer.expiresAt)&&Number.isSafeInteger(now)&&now>=0&&offer.expiresAt>now&&(offer.credits===0||Number.isSafeInteger(offer.balance)&&offer.balance>=0);
}

export function smartStartOffers(state,offers,now){
  const matches=(Array.isArray(offers)?offers:[]).filter(o=>validOffer(o,state,now)&&["relax","goal","both"].includes(o.direction)&&(o.direction===state.intent||o.direction==="both"));
  const seen=new Set();
  return matches.filter(o=>{if(seen.has(o.scenarioId))return false;seen.add(o.scenarioId);return true}).sort((a,b)=>{
    const rank=o=>o.scenarioId===state.contextScenarioId?0:state.intent==="relax"&&o.scenarioId==="express-relax"?1:2;
    return rank(a)-rank(b);
  });
}

export function smartStartTransition(state,event,now){
  // Only the existing authenticated Director/admission adapter may construct
  // verified server events or final user evidence. Never pass model JSON here.
  if(!state||state.scenarioId!=="smart-start"||!event||event.attemptId!==state.attemptId)return state;
  if(["closed","handed-off"].includes(state.phase))return state;
  const final=event.finalUserEvidence===true;
  const server=event.serverVerified===true;
  if(event.type==="stop"&&final&&state.phase!=="admitting")return {...state,phase:"closed",offer:null,confirmation:null};
  if(state.phase==="contact"&&event.type==="contact-answered"&&final){
    // One final response may already contain both contact and explicit intent.
    // The trusted Director must verify intent evidence; no inferred selection.
    if(event.intentVerified===true&&["relax","goal"].includes(event.intent))return {...state,phase:"offer",intent:event.intent};
    return {...state,phase:"intent"};
  }
  if(state.phase==="intent"&&event.type==="intent"&&final&&["relax","goal"].includes(event.intent))return {...state,phase:"offer",intent:event.intent};
  if(state.phase==="offer"&&event.type==="offer-verified"&&server){
    const o=event.offer;
    if(!validOffer(o,state,now)||(o.direction!==state.intent&&o.direction!=="both"))return {...state,phase:"blocked",offer:null,confirmation:null};
    const safe={scenarioId:o.scenarioId,release:o.release,quoteId:o.quoteId,credits:o.credits,durationSeconds:o.durationSeconds,expiresAt:o.expiresAt};
    return {...state,offer:safe,phase:o.credits>0&&o.balance<o.credits?"funding":"confirm"};
  }
  if(["offer","confirm","blocked","funding"].includes(state.phase)&&event.type==="change"&&final)return {...state,phase:"intent",intent:null,offer:null,confirmation:null};
  if(["blocked","funding","confirm"].includes(state.phase)&&event.type==="refresh"&&server)return {...state,phase:"offer",offer:null,confirmation:null};
  if(state.phase==="confirm"&&event.type==="decline"&&final)return {...state,phase:"offer",offer:null,confirmation:null};
  if(state.phase==="confirm"&&event.type==="confirm"&&final){
    if(!state.offer||event.quoteId!==state.offer.quoteId||event.scenarioId!==state.offer.scenarioId||event.release!==state.offer.release||event.credits!==state.offer.credits||!Number.isSafeInteger(now)||now<0||now>=state.offer.expiresAt)return {...state,phase:"offer",offer:null,confirmation:null};
    return {...state,phase:"admitting",confirmation:{quoteId:state.offer.quoteId,confirmedAt:now}};
  }
  if(state.phase==="admitting"&&event.type==="admission-result"&&server&&event.quoteId===state.offer?.quoteId&&event.scenarioId===state.offer?.scenarioId&&event.release===state.offer?.release&&event.coachId===state.coachId){
    if(event.ok===true&&token(event.receiptId))return {...state,phase:"handed-off",receiptId:event.receiptId};
    if(event.ok===false)return {...state,phase:"blocked",offer:null,confirmation:null};
  }
  return state;
}

export function smartStartInstruction(locale){
  const c=smartStartCopy(locale);
  return [
    "SMART START: free optional pre-session introduction, not a coaching or therapy session. Aim for 60–120 seconds, normally 90 seconds; allow up to 180 seconds when the client needs time to respond, clarify their intention, or decide. Usually 2–3 substantive client responses, not a quota. All timing is advisory, not a cutoff: respect pauses, do not interrupt, speed up delivery or hurry a decision. Never rush a reply, bypass consent, or auto-start at timeout. Preserve persona identity, warmth, approved voice and existing privacy/safety admission.",
    "For first contact only when history is verified empty, say so; if unavailable, do not invent history. When a verified recent encounter is supplied by the existing authorized adapter, naturally mention date and actual coach; never claim you were another coach. Preserve existing unfinished-session resume/restart choice separately.",
    "Respond to what the client actually said with one brief, specific empathic sentence, then at most one question. Mention known history in a single sentence, ask only what is missing, and avoid repeated greetings or a profile interview. If a final contact response already clearly gives the intent, the Director may advance to the offer without repeating the question. No questionnaire, diagnosis, forced disclosure, practice, homework or pressure.",
    "Intent question: "+c.intent+" If both or unclear: "+c.both+" Explicit existing intent or service can shorten the introduction but never waive confirmation.",
    "Present one Director-supplied currently admitted offer in 1–2 concise sentences with its exact verified duration and credit quote, then ask the single confirmation question. Offer an alternative only if requested or needed. Do not invent a tariff, balance, availability, route, or conversion. The model cannot debit credits, authorize admission, or trigger a runtime switch.",
    "Ask for a clear final affirmative choice bound to that offer: "+c.confirm+" If the client changes their mind, return to choice. If they decline or just want to talk, end warmly with no charge.",
    "Only the existing authenticated Director can acknowledge successful admission and switch to the pinned scenario. Preserve the coach, approved voice, chosen modality, and minimum permitted context; retain all independent practice/provider consent and safety gates. Never say a session has begun until acknowledged."
  ].join("\n");
}
