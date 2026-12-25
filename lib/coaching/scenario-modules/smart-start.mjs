import {boundariesTrial,boundariesPrefix} from '../../commerce/personal-boundaries-offer.mjs'
import {BOUNDARIES_VOICE_PROGRAM_ID,boundariesLessonVoiceEntry} from '../meditation-live-entry.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../public-persona-ids.mjs';
import {expressRelaxExercisesHref,expressRelaxSessionHref} from '../express-relax-completion.mjs';
import {coachCourseEntryHref} from '../course-catalog.mjs';
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from '../clarity-scenario-releases.mjs';
import {BASIC_GOAL_MEASURED_RELEASE} from '../basic-coaching-measurements.mjs';
import {coachCoursePriceDisplay} from '../coach-course-price-display.mjs';
import {smartStartTreeInstruction} from './smart-start-program-tree.mjs';
import {scenarioModuleCards,getScenarioModule} from '../scenario-module-catalog.mjs';
// Smart Start mini-entry domain contract; no I/O, no payment or provider authority.
export const SMART_START_DESCRIPTOR = Object.freeze({
  "id": "smart-start",
  "release": "hh-smart-start-v1",
  "kind": "mini-entry",
  "purpose": "session-selection",
  "subtitle": {"ru":"Выбор сессии","en":"Choose your session","es":"Elige tu sesión"},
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
    "ru": "Что вы хотели бы сделать сегодня? Вместе выберем бесплатную сессию или посмотрим подходящий курс.",
    "en": "What would you like to do today? Choose a free session together or explore a relevant course.",
    "es": "¿Qué te gustaría hacer hoy? Elijamos una sesión gratuita o exploremos un curso adecuado."
  }
});
const copy = Object.freeze({
  "ru": {
    "welcome": "Хорошо, что вы здесь.",
    "first": "Добро пожаловать в My Coach.",
    "historyUnavailable": "История встреч сейчас недоступна.",
    "intent": "Что бы вы хотели сегодня сделать вместе — отдохнуть и восстановить силы или приблизиться к важной для вас цели?",
    "both": "Что было бы полезнее сделать сначала — немного восстановиться или уделить время цели?",
    "offer": "Давайте вместе выберем формат, который вам сейчас подходит.",
    "confirm": "Хотите начать эту бесплатную сессию?",
    "unavailable": "Пока я не могу подтвердить доступность этой сессии. Мы можем выбрать другой вариант или закончить знакомство.",
    "close": "Спасибо за встречу. Мы можем вернуться к этому в любое удобное вам время."
  },
  "en": {
    "welcome": "It’s good to see you.",
    "first": "Welcome to your first My Coach session selection.",
    "historyUnavailable": "Your session history is unavailable right now.",
    "intent": "What would you like to do together today — rest and restore your energy, or move closer to a goal that matters to you?",
    "both": "What would help first — some time to restore your energy, or some time for your goal?",
    "offer": "Let's choose a format that feels right for you today.",
    "confirm": "Would you like to start this free session?",
    "unavailable": "I can't confirm the availability of this session right now. We can choose another option or finish the introduction.",
    "close": "Thank you for meeting with me. We can return to this whenever it suits you."
  },
  "es": {
    "welcome": "Me alegra que nos encontremos. Elijamos qué hacer juntos hoy.",
    "first": "Te doy la bienvenida a My Coach.",
    "historyUnavailable": "Ahora no está disponible tu historial de sesiones.",
    "intent": "¿Qué te gustaría hacer juntos hoy: descansar y recuperar energía o acercarte a una meta importante?",
    "both": "¿Qué te ayudaría primero: recuperar energía o dedicar tiempo a tu meta?",
    "offer": "Elijamos juntos el formato que mejor te convenga hoy.",
    "confirm": "¿Quieres iniciar esta sesión gratuita?",
    "unavailable": "Ahora no puedo confirmar la disponibilidad de esta sesión. Podemos elegir otra opción o terminar la presentación.",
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
  return {scenarioId:"smart-start",release:"hh-smart-start-v1",attemptId,coachId,locale:localeKey(locale),contextScenarioId:token(contextScenarioId)?contextScenarioId:null,history:smartStartHistory(history),phase:"intent",intent:null,preferredScenarioId:null,offer:null,confirmation:null};
}

export function smartStartCopy(locale){return copy[localeKey(locale)]}

function validOffer(offer,state,now){
  return !!offer&&offer.verified===true&&offer.admitted===true&&offer.coachId===state.coachId&&offer.attemptId===state.attemptId&&offer.locale===state.locale&&token(offer.scenarioId)&&offer.scenarioId!=="smart-start"&&token(offer.release)&&token(offer.quoteId)&&offer.credits===0&&Number.isSafeInteger(offer.durationSeconds)&&offer.durationSeconds>0&&Number.isSafeInteger(offer.expiresAt)&&Number.isSafeInteger(now)&&now>=0&&offer.expiresAt>now;
}

function matchesSelection(o,state){
  // A directly requested scenario takes precedence over the generic direction.
  // The trusted adapter resolves the scenario ID against the registry; the quote
  // must independently be admitted for this attempt, coach and locale.
  if(state.preferredScenarioId)return o.scenarioId===state.preferredScenarioId;
  return ["relax","goal"].includes(state.intent)&&(o.direction===state.intent||o.direction==="both");
}

export function smartStartOffers(state,offers,now){
  const matches=(Array.isArray(offers)?offers:[]).filter(o=>validOffer(o,state,now)&&matchesSelection(o,state));
  const seen=new Set();
  return matches.filter(o=>{if(seen.has(o.scenarioId))return false;seen.add(o.scenarioId);return true}).sort((a,b)=>{
    const rank=o=>preference(o.scenarioId,null,state.intent,state.contextScenarioId);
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
  // Start with the choice itself: no required mood check or separate contact turn.
  // A direct explicit service choice skips the broad intent question, never the quote.
  if(["intent","offer","confirm","blocked"].includes(state.phase)&&event.type==="select-scenario"&&final&&event.scenarioVerified===true&&token(event.scenarioId)&&event.scenarioId!=="smart-start")return {...state,phase:"offer",intent:null,preferredScenarioId:event.scenarioId,offer:null,confirmation:null};
  if(state.phase==="intent"&&event.type==="intent"&&final&&["relax","goal"].includes(event.intent))return {...state,phase:"offer",intent:event.intent,preferredScenarioId:null};
  if(state.phase==="offer"&&event.type==="offer-verified"&&server){
    const o=event.offer;
    if(!validOffer(o,state,now)||!matchesSelection(o,state))return {...state,phase:"blocked",offer:null,confirmation:null};
    const safe={scenarioId:o.scenarioId,release:o.release,quoteId:o.quoteId,credits:o.credits,durationSeconds:o.durationSeconds,expiresAt:o.expiresAt};
    return {...state,offer:safe,phase:"confirm"};
  }
  if(["offer","confirm","blocked"].includes(state.phase)&&event.type==="change"&&final)return {...state,phase:"intent",intent:null,preferredScenarioId:null,offer:null,confirmation:null};
  if(["blocked","confirm"].includes(state.phase)&&event.type==="refresh"&&server)return {...state,phase:"offer",offer:null,confirmation:null};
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

export function smartStartInstruction(locale,programTree=[],{catalogOnly=false}={}){
  const c=smartStartCopy(locale);
  return [
    "SMART START: free optional session-selection dialogue. Its primary task is to help the client choose what to do together today through a warm, brief introduction to the selected AI coach; do not assess their state, build a client profile, or conduct coaching or therapy. Aim for 60–120 seconds, normally 90 seconds; allow up to 180 seconds when the client needs time to respond, clarify their intention, or decide. Usually 2–3 substantive client responses, not a quota. All timing is advisory, not a cutoff: respect pauses, do not interrupt, speed up delivery or hurry a decision. Never rush a reply, bypass consent, or auto-start at timeout. Preserve persona identity, warmth, approved voice and existing privacy/safety admission.",
    catalogOnly?"On a fresh entry, offer a friendly welcome, briefly introduce yourself by name as the selected AI coach and describe your own approach and conversational style in natural first-person language (one or two short sentences, about 15–25 seconds including greeting), then immediately ask the session-choice question in the same turn. Do not claim any prior knowledge of this client.":
    "Use verified latest-session date, actual coach and format only as a brief optional opening context, never as a separate question or a prerequisite to choosing. Never invent unavailable history or claim you were another coach. Preserve existing unfinished-session resume/restart choice separately when applicable. On a fresh entry, give a warm greeting and a brief first-person introduction to the selected AI coach and their style, then immediately ask the session-choice question in the same reply.",
    "Keep the conversation welcoming, friendly and genuinely responsive, not a questionnaire or sales pitch. Introduce yourself once per fresh conversation, never repeat the presentation after a reply, correction or transport continuation; if the listener interrupts or names a choice, acknowledge it and move straight to selection. Do not ask a separate readiness or approval question about your introduction. Respond to what the client actually said with one brief, specific empathic sentence, then at most one question that helps select the session. Do not routinely ask how they feel, assess mood, energy or symptoms, request ratings, investigate personal history, or interview their profile. If they spontaneously mention feelings, acknowledge them and return naturally to their choice; preserve independent safety handling. Clarify only what distinguishes relevant session types. No questionnaire, diagnosis, forced disclosure, practice, homework or pressure.",
    "Intent question: "+c.intent+" If both or unclear: "+c.both+" If the client has already named a goal or a service, do not make them repeat it or force them to choose between rest and goals; the trusted Director resolves a final explicit service choice against the existing admitted registry. A program-page context is a suggestion, not consent. Skip directly to the appropriate offer when the choice is clear, but never waive confirmation.",
    catalogOnly?"Present one open format from the catalogue, why it fits, its duration if listed and the free access or the published full-course price. Do not promise admission.":
    "Present one Director-supplied currently admitted offer in 1–2 concise sentences with its exact verified duration and free access, then ask the single confirmation question. Offer an alternative only if requested or needed. Do not invent a price, availability, or route. The model cannot authorize admission or trigger a runtime switch.",
    "Navigate the full source-owned program tree. Begin with rest or goals; include relationships, self-discovery, symbolic/thematic and other programs when useful. Offer a concise relevant branch. Paid catalogue prices cover the full course or the specified independent module. Use the displayed price for the matching course or variant as listed. A curriculum lesson is included in its course. If enrollment is closed, say so and offer an available free option. Do not offer separate lesson prices, top-ups, or a paid launch.",
    smartStartTreeInstruction(programTree),
    catalogOnly?"Invite confirmation using the on-screen controls. Leave time to decide.":
    "Ask for a clear final affirmative choice bound to that offer: "+c.confirm+" If the client changes their mind, return to choice. If they decline or just want to talk, end warmly with no charge.",
    "Only the existing authenticated Director can acknowledge successful admission and switch to the pinned scenario. Preserve the coach, approved voice, chosen modality, and minimum permitted context; retain all independent practice/provider consent and safety gates. Never say a session has begun until acknowledged."
  ].join("\n");
}

/** Owner-bound, first-party archive metadata only. Call inside the existing
 * greeting-identity transaction after its permission and correction checks.
 * No raw turns, account identifier, goal, conclusion or provider disclosure. */
export function smartStartArchiveHistory({allowed=false,blocked=false,reviewed=null,draft=null,newerDraft=false}={}){
  if(allowed!==true||blocked)return {status:"unavailable"};
  const record=newerDraft?draft:reviewed;
  if(!record)return !reviewed&&!draft?{verified:true,status:"empty"}:{status:"unavailable"};
  if(!newerDraft&&record.provenance!=="client_reviewed_dialogue")return {status:"unavailable"};
  const timestamp=newerDraft?(record.startedAt||record.updatedAt):(record.completedAt||record.savedAt);
  const date=typeof timestamp==="string"?timestamp.slice(0,10):null;
  const result=smartStartHistory({verified:true,status:"available",coachId:record.personaId,scenarioId:record.courseSessionId||"unmarked",date,sessionStatus:newerDraft?"unfinished":"completed"});
  return result.status==="available"?{verified:true,...result}:result;
}

function preference(id,sessionId,direction,context){
  if(context && (id===context || sessionId===context))return 0;
  if(direction==="relax" && id==="express-relax")return 1;
  if(direction==="goal"){
    if(id==="life-coaching")return 1;
    // Keep a general goal request on a general path when voice is held.
    // A specific thematic module can still win by explicit context above.
    if(id==="express-coaching")return 2;
    if(id==="personality-assessment")return 3;
  }
  return 4;
}

export function smartStartRankedOptions(rows,direction,context=null){
  const rank=row=>(row.href && row.credits===0 ? 0 : 10)+preference(row.id,row.sessionId,direction,context);
  return rows.filter(row=>direction==="all"||row.direction===direction||row.direction==="both")
    .sort((a,b)=>rank(a)-rank(b));
}

// A presentation hint never supplies a run, a day, a voice grant or sign-in.
// The existing authenticated Clarity reader chooses the actual day on return.
export function smartStartLifeEntry(query,coachId){
  if(!query || query.get("coach")!==coachId || query.get("start")!=="life-coaching" ||
      query.get("greetingProgram")!=="clarity" || ACTIVE_CLARITY_DIALOGUE_RELEASE!==BASIC_GOAL_MEASURED_RELEASE)return false;
  const keys=["coach","start","greetingProgram","method","warmth","directness","pace","depth","hh_resume","auth"];
  return [...query.keys()].every(key=>keys.includes(key)&&query.getAll(key).length===1);
}

// Only exact same-coach destinations generated by the public catalogue.
// Product pages without an admitted entry must stay in the informational tree.
function destination(lang,coachId,entry,lesson,relaxHref){
  const href=entry.id==="express-relax"?relaxHref:lesson?lesson.href:entry.href;
  if(typeof href!=="string"||!href.startsWith("/"+lang+"/")||/[\\#%\u0000-\u0020\u007f]/u.test(href))return null;
  const url=new URL(href,"https://local.invalid");
  const q=url.searchParams;
  if(url.pathname!==href.split("?")[0]||q.get("coach")!==coachId||[...q.keys()].some(key=>q.getAll(key).length!==1))return null;
  const root="/"+lang+"/coaching/sessions?coach="+coachId;
  if(lesson)return href===root+"&goalCourse="+lesson.id?href:null;
  if(entry.id==="express-relax")return expressRelaxSessionHref(lang,coachId)&&url.pathname==="/"+lang+"/coaching/sessions"&&q.get("expressRelax")===coachId&&
    [...q.keys()].every(key=>["coach","expressRelax","method","warmth","directness","pace","depth"].includes(key))?href:null;
  if(getScenarioModule(entry.id))return entry.execution==='local-authored-guidance'&&scenarioModuleCards(lang,coachId).some(card=>card.id===entry.id&&card.href===href&&card.credits===0)?href:null;
  if(entry.id==="express-coaching")return PUBLIC_COACH_PERSONA_IDS.includes(coachId)&&href==="/"+lang+"/coaching/intake?express=1&coach="+coachId?href:null;
  if(entry.id==="life-coaching"&&entry.program?.id==="basic-coaching"&&
    href==="/"+lang+"/my-coach/programs/basic-coaching?coach="+coachId&&ACTIVE_CLARITY_DIALOGUE_RELEASE===BASIC_GOAL_MEASURED_RELEASE)
    return root+"&greetingProgram=clarity&start=life-coaching";
  if(entry.id==="personality-assessment"&&entry.program?.id===entry.id&&href==="/"+lang+"/my-coach/programs/"+entry.id+"?coach="+coachId)
    return coachCourseEntryHref(lang,"self-discovery",coachId);
  return null;
}

/** No entitlement, billing or provider authority. Recheck on a trusted tap. */
export function smartStartNavigationOptions({locale,coachId,entries=[],direction="all",contextScenarioId=null,relaxHref=null,relaxDurationSeconds=null,practiceOnly=false}={}){
  const lang=localeKey(locale);
  if(!token(coachId))return [];
  const rows=[],seen=new Set();
  for(const entry of Array.isArray(entries)?entries:[]){
    if(!entry||!token(entry.id)||entry.id==="smart-start"||typeof entry.title!=="string")continue;
    const lessons=Array.isArray(entry.sessions)&&entry.sessions.length?entry.sessions:[null];
    const guided=getScenarioModule(entry.id)?.execution==="local-authored-guidance";
    const group=entry.art==="express-relax"||entry.art==="anti-stress"||guided?"relax":"goal";
    const coursePrice=coachCoursePriceDisplay(entry,lang);
    const kind=guided?"guided-meditation":entry.id==="express-relax"&&practiceOnly?"practice":entry.id==="express-coaching"&&lang==="es"?"written-analysis":entry.id==="personality-assessment"?"self-guided":"session";
    for(const lesson of lessons){
      if(lesson&&(!token(lesson.id)||typeof lesson.title!=="string"))continue;
      const key=JSON.stringify([entry.id,lesson?.id||null]);
      if(seen.has(key))continue;
      seen.add(key);
      const sourceFree=entry.program?entry.program.amount===0&&entry.program.available===true:
        ["Free","Бесплатно","Gratis"].includes(entry.priceLabel)&&
        (Boolean(lesson)||entry.id==="express-coaching"||(guided&&entry.execution==='local-authored-guidance'));
      const boundaries=lesson?.id.startsWith(boundariesPrefix)
      const trial=boundaries&&entry.id==='module-program-personal_boundaries-v1'&&boundariesTrial(lesson.id)
      const price=trial?coachCoursePriceDisplay({amount:0},lang):coursePrice
      const eligible=(boundaries?trial:sourceFree)&&price.access==="free"&&!entry.status&&!lesson?.status&&lesson?.available!==false&&
        (!lesson?.access||lesson.access==="free")&&entry.available!==false;
      const route=eligible?destination(lang,coachId,entry,lesson,relaxHref):null;
      const href=route&&kind==='practice'?expressRelaxExercisesHref(lang,coachId):route;
      const duration=entry.id==="express-relax"&&Number.isSafeInteger(relaxDurationSeconds)&&relaxDurationSeconds>0?
        (relaxDurationSeconds/60)+" "+({ru:"мин",en:"min",es:"min"})[lang]:
        entry.id==="express-coaching"?({ru:"5–20 мин",en:"5–20 min",es:"5–20 min"})[lang]:
        kind==="self-guided"?({ru:"В своём темпе",en:"At your own pace",es:"A tu ritmo"})[lang]:
        typeof entry.duration==="string"?entry.duration:"";
      const title=lesson&&lessons.length>1?entry.title+" · "+lesson.title:entry.title;
      const description=typeof entry.description==="string"?entry.description:"";
      const status=lesson?.status||entry.status;
      rows.push({id:entry.id,sessionId:lesson?.id||null,title,description:lesson?description.split(/(?<=[.!?])\s+/u)[0]:description,
        direction:group,duration,price,credits:href?0:null,href,status:typeof status==="string"?status:null,kind});
    }
  }
  return smartStartRankedOptions(rows,direction,contextScenarioId);
}

// Portrait Chat is not discovery. An explicit registered Boundaries lesson
// may open its gated entry even when purchase is required; Smart Start remains
// free-trial-only. Authentication, entitlement and provider checks stay server-side.
export function portraitCoachChatHref({locale,coachId,entry,session=null,relaxHref=null}={}){
  if(!['ru','en','es'].includes(locale)||!entry||entry.sessions?.length&&!session)return null;
  if(entry.id===BOUNDARIES_VOICE_PROGRAM_ID){
    if(entry.status||entry.available===false||!session||!entry.sessions?.some(item=>item.id===session.id&&item.href===session.href))return null;
    const route=boundariesLessonVoiceEntry(session.id,locale,coachId);
    return route?.href&&destination(locale,coachId,entry,session,relaxHref)===route.href?route.href:null;
  }
  const row=smartStartNavigationOptions({locale,coachId,entries:[entry],relaxHref,practiceOnly:false})
    .find(item=>item.id===entry.id&&item.sessionId===(session?.id||null));
  if(!row?.href||row.credits!==0)return null;
  if(row.kind==='session')return row.href;
  return null;
}

// Spanish Express has a written intake, with no live voice admission.
export function portraitWrittenAnalysisHref({locale,coachId,entry}={}){
 if(locale!=='es'||entry?.id!=='express-coaching')return null;
 const [row]=smartStartNavigationOptions({locale,coachId,entries:[entry]});
 return row?.kind==='written-analysis'&&row.credits===0&&!row.sessionId?row.href:null;
}

// A separate guided action is never a Chat or live-provider admission.
export function portraitCoachGuidedHref({locale,coachId,entry}={}){
 if(!getScenarioModule(entry?.id)||!['ru','en','es'].includes(locale))return null;
 const row=smartStartNavigationOptions({locale,coachId,entries:[entry]}).find(item=>item.id===entry.id);
 return row?.kind==='guided-meditation'&&row.credits===0?row.href:null;
}

/** Conservative, local service-name matching. Typed words are only a navigation
 * preference, never consent, evidence of a mood, provider input or payment.
 * New catalogue titles/IDs are recognized without updating this function. */
export function smartStartTextSelection(value,locale,options){
  if(typeof value!=="string"||value.length>160||/[?¿？\u0000-\u001f\u007f]/u.test(value)||!Array.isArray(options))return null;
  const normalize=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/ё/gu,"е").replace(/[\p{P}\p{Z}]+/gu," ").trim();
  const text=normalize(value);
  if(!text)return null;
  const aliases={
    ru:{both:["оба","и то и другое","и отдохнуть и приблизиться к цели"],relax:["отдохнуть","расслабиться","хочу отдохнуть","хочу расслабиться","восстановить силы","отдых"],goal:["цель","к цели","приблизиться к цели","хочу к цели","работать над целью","хочу работать над целью"],all:["все","все программы","все сессии"]},
    en:{both:["both","both please","i want both"],relax:["rest","relax","i want to rest","i want to relax","recover","restore my energy"],goal:["goal","goals","work on my goal","move toward a goal","i want to work on my goal"],all:["all","all programs","all sessions"]},
    es:{both:["ambas","ambas cosas","las dos"],relax:["descansar","relajarme","quiero descansar","quiero relajarme","recuperar energía"],goal:["meta","metas","acercarme a una meta","trabajar en mi meta","quiero trabajar en mi meta"],all:["todo","todos los programas","todas las sesiones"]}
  };
  const lang=localeKey(locale);
  const prefixed={ru:["хочу ","давайте ","выбираю "],en:["i want ","i would like ","let s choose "],es:["quiero ","me gustaría ","elijo "]}[lang];
  const names=new Set([text,...prefixed.filter(p=>text.startsWith(p)).map(p=>text.slice(p.length).trim())]);
  const hits=new Map();
  for(const row of options){
    if(!row||!token(row.id)||row.id==="smart-start")continue;
    const candidate=[row.title,row.id,row.sessionId].filter(x=>typeof x==="string").map(normalize);
    if(candidate.some(x=>x&&names.has(x)))hits.set(row.id+":"+(row.sessionId||""),row);
  }
  if(hits.size===1){
    const row=[...hits.values()][0];return {kind:"option",id:row.id,sessionId:row.sessionId||null};
  }
  if(hits.size>1)return {kind:"direction",direction:"all"};
  for(const [direction,words] of Object.entries(aliases[lang]))if(words.some(w=>names.has(normalize(w))))return {kind:"direction",direction};
  return null;
}
