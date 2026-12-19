// Pure server-owned policy and authored dialogue direction; no I/O, consent or admission authority.
export const CHAT_FOLLOW_UP_RELEASE="hh-chat-follow-up-v1-20261214";
export const CHAT_FOLLOW_UP_DELAY_MS=86400000;
export const CHAT_FOLLOW_UP_EXPIRES_MS=3*CHAT_FOLLOW_UP_DELAY_MS;
const locales=["ru","en","es"];
const signature=Object.freeze({
  "mira": [
    "Здравствуйте! Как вы сегодня себя чувствуете?",
    "Hello! How are you feeling today?",
    "¡Hola! ¿Cómo te sientes hoy?"
  ],
  "caesar": [
    "Приветствую! Как проходит ваш день?",
    "Greetings! How is your day going?",
    "¡Saludos! ¿Cómo va tu día?"
  ],
  "max": [
    "Привет! Как у вас дела сегодня?",
    "Hi! How are things going today?",
    "¡Hola! ¿Cómo van las cosas hoy?"
  ],
  "sofia": [
    "Здравствуйте! Как вы сегодня?",
    "Hello! How are you doing today?",
    "¡Hola! ¿Cómo estás hoy?"
  ],
  "harry": [
    "Привет! Как вы сегодня, как проходит день?",
    "Hey! How are you doing today?",
    "¡Hola! ¿Cómo va tu día?"
  ],
  "carmen": [
    "Привет! Как складывается ваш день?",
    "Hi! How has your day been?",
    "¡Hola! ¿Cómo ha ido tu día?"
  ],
  "cleopatra": [
    "Приветствую! Как вы себя чувствуете сегодня?",
    "Greetings! How are you feeling today?",
    "¡Saludos! ¿Cómo te sientes hoy?"
  ],
  "dion": [
    "Привет! Как вы сегодня, как настроение?",
    "Hi! How are you feeling today?",
    "¡Hola! ¿Cómo estás de ánimo hoy?"
  ]
});
const generic=["Здравствуйте! Как у вас дела сегодня?","Hello! How are you doing today?","¡Hola! ¿Cómo estás hoy?"];
function validStamp(n){return Number.isSafeInteger(n)&&n>0}

function validEventKey(s){return typeof s==="string"&&/^[a-f0-9]{64}$/.test(s)}

function validCoachId(s,allowed){return typeof s==="string"&&Array.isArray(allowed)&&allowed.includes(s)}

export function chatFollowUpOpening(coachId,locale,allowedIds){
 if(!validCoachId(coachId,allowedIds)||!locales.includes(locale))return null;
 return (Object.hasOwn(signature,coachId)?signature[coachId]:generic)[locales.indexOf(locale)];
}

export function selectLatestChatActivity({coverageComplete,events,allowedIds,now}={}){
 // Metadata from verified, owner-scoped canonical activity only. Never take
 // this input from a browser, model response, or an inbox read/updated_at.
 if(coverageComplete!==true||!Array.isArray(events)||!validStamp(now)||!Array.isArray(allowedIds))return null;
 const byKey=new Map();
 for(const e of events){
  if(!e||e.source!=="verified-client-exchange"||!validEventKey(e.key)||!validCoachId(e.coachId,allowedIds)||!locales.includes(e.locale)||!validStamp(e.at)||e.at>now)return null;
  const value={key:e.key,coachId:e.coachId,locale:e.locale,at:e.at};
  const prior=byKey.get(e.key);
  if(prior&&JSON.stringify(prior)!==JSON.stringify(value))return null;
  byKey.set(e.key,value);
 }
 const sorted=[...byKey.values()].sort((a,b)=>b.at-a.at);
 if(!sorted.length||sorted[1]?.at===sorted[0].at)return null;
 return sorted[0];
}

export function planChatFollowUp({activity,consent,now,allowedIds,deliveredKeys,hasOpenUnansweredFollowUp,activeSession,safetyHold}={}){
 // Fail closed on unknown state. Caller must lock/re-check all predicates in
 // the same transaction as a unique delivery insert and account revocation.
 if(!validStamp(now)||consent?.enabled!==true||!validStamp(consent.enabledAt)||consent.enabledAt>now||!activity||
 !validStamp(activity.at)||activity.at<consent.enabledAt||activity.at>now||
 !validEventKey(activity.key)||!validCoachId(activity.coachId,allowedIds)||!locales.includes(activity.locale)||
 !Array.isArray(deliveredKeys)||deliveredKeys.some(k=>!validEventKey(k))||deliveredKeys.includes(activity.key)||
 hasOpenUnansweredFollowUp!==false||activeSession!==false||safetyHold!==false)return null;
 const elapsed=now-activity.at;
 if(elapsed<CHAT_FOLLOW_UP_DELAY_MS||elapsed>CHAT_FOLLOW_UP_EXPIRES_MS)return null;
 return {scenarioId:"chat",release:CHAT_FOLLOW_UP_RELEASE,sourceKey:activity.key,coachId:activity.coachId,locale:activity.locale,dueAt:activity.at+CHAT_FOLLOW_UP_DELAY_MS,text:chatFollowUpOpening(activity.coachId,activity.locale,allowedIds)};
}

export function chatFollowUpInstruction(locale,coachId,allowedIds){
 if(!chatFollowUpOpening(coachId,locale,allowedIds))return "";
 return [
  "CHAT "+CHAT_FOLLOW_UP_RELEASE+": private written continuation after a verified previous encounter, not Smart Start, a new acquaintance, a therapy session, or a sales script.",
  "Use the selected coach's existing personality, professional competencies, speech style, client-selected tone and the locale "+locale+". Never pretend to be human or claim to have been thinking about the client.",
  "The editorial check-in is already delivered. Do not repeat it, solicit the client's name, restart Phase 0, or treat the check-in as consent to private memory, a practice, or a paid session.",
  "1 CONTACT: respond specifically and warmly to the client's real answer before asking one gentle question. If they just want to talk, stay with that.",
  "2 CLARIFY: explore what is useful today, one question at a time. Do not force a questionnaire, diagnosis, emotional disclosure or positive reframing. Answer direct questions first.",
  "3 SUPPORT: acknowledge what matters, provide a small relevant supportive observation and ask whether they would like to explore a suitable session only when they express a need or interest. No offer merely because a turn count is reached.",
  "4 CHOICE: if they want relief, offer the existing available Express Relax/Anti-Stress session; if they want deeper work, use the existing server-resolved Smart Start catalog and explain one or two suitable choices. If neither is wanted, continue ordinary conversation. No invented sessions, URLs, availability, prices, discounts or urgency.",
  "5 HANDOFF: a suggestion is optional and never an admission, billing authorization or consent. Wait for the client's explicit choice and use the existing protected launch, consent and payment gates.",
  "A refusal or desire to stop ends the offer; do not repeat it unless the client independently asks. Safety, professional boundaries, crisis handling and explicit client requests override engagement. Never market during acute distress. Do not use full archived dialogue or unconsented sensitive context."
 ].join("\n");
}
