// Public iHelp questions and finite topic continuations. Never send raw input or history.
import {waveGeminiPublicIntent,waveGeminiPublicPrompt,waveGeminiPublicFollowUp} from '../holistic-support/wave-public-intents.mjs';
const languages=Object.freeze({ru:'Russian',en:'English',es:'Spanish'});
const topics=Object.freeze({
 ihelp_body:{ru:['Помоги найти материалы или практики для осознания тела','Что такое осознание тела'],en:['Help me explore resources or practices for body awareness','What is body awareness'],es:['Ayúdame a encontrar recursos o prácticas de conciencia corporal','Qué es la conciencia corporal'],fact:'Body awareness means noticing sensations without diagnosing them. A gentle optional example is noticing contact of the feet with the floor, stopping if uncomfortable.'},
 ihelp_energy:{ru:['Помоги подобрать мягкую практику для поддержания энергии','Как поддерживать энергию'],en:['Help me find a gentle practice focused on energy','How to support energy'],es:['Ayúdame a encontrar una práctica suave para la energía','Cómo cuidar la energía'],fact:'General wellbeing resources can focus on regular rest, manageable activity and everyday needs. Do not promise energy healing or medical benefits.'},
 ihelp_relationships:{ru:['Помоги найти практику или материал по теме отношений','Как улучшить общение в отношениях','Как укрепить отношения','Что такое здоровые отношения'],en:['Help me explore a relationship-related practice or resource','How to improve communication in relationships','How to strengthen relationships','Help me find a practice or material about relationships','What are healthy relationships'],es:['Ayúdame a explorar un recurso relacionado con las relaciones','Cómo mejorar la comunicación en las relaciones','Cómo fortalecer las relaciones','Ayúdame a encontrar una práctica o material sobre relaciones','Qué son las relaciones saludables'],fact:'Relationship resources may focus on emotional closeness, needs, boundaries and respectful communication. An optional listening practice is reflecting what someone says and checking understanding without assuming their feelings.'},
 ihelp_work:{ru:['Помоги найти материалы по вопросу работы и карьеры','Как разобраться с карьерным направлением'],en:['Help me find resources for a work or career question','How to explore career direction'],es:['Ayúdame a encontrar recursos sobre trabajo o carrera','Cómo explorar una dirección profesional'],fact:'Career reflection can compare values, strengths, interests and feasible next steps. An optional exercise is comparing roles using the same criteria, without promising employment or financial results.'},
 ihelp_meaning:{ru:['Помоги разобраться в смысле и личном направлении','Как найти личное направление'],en:['Help me explore my sense of meaning and personal direction','How to find personal direction'],es:['Ayúdame a explorar el sentido de mi vida y mi dirección personal','Cómo encontrar una dirección personal'],fact:'Meaning and direction can be explored through values and activities that matter. An optional small step is identifying one value and a realistic way to express it.'},
 ihelp_closeness:{ru:['Близость','Эмоциональная близость'],en:['Closeness','Emotional closeness'],es:['Cercanía','Cercanía emocional'],fact:'Emotional closeness can grow through voluntary attention, respect for boundaries and listening. Physical contact or disclosure is not required.'},
 ihelp_relationship_clarity:{ru:['Ясность в отношениях','Ясность'],en:['Clarity in relationships','Clarity'],es:['Claridad en las relaciones','Claridad'],fact:'Relationship clarity can involve separating observed events from interpretations and considering needs and boundaries.'},
 ihelp_after_conflict:{ru:['Поддержка после конфликта','После конфликта'],en:['Support after a conflict','After a conflict'],es:['Apoyo después de un conflicto','Después de un conflicto'],fact:'After an ordinary disagreement it can help to pause, respect willingness to talk and express observations and needs without blame. Do not suggest contact with an unsafe person.'},
});
const directions=new Set(['ihelp_closeness','ihelp_relationship_clarity','ihelp_after_conflict']);
const actions=Object.freeze({definition:'Offer one gentle general practice or describe what to look for in a resource.',example:'Give one impersonal illustrative example.',simple:'Explain simply.',detail:'Add useful general detail.',practical:'Give one optional general practical step.'});
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/ё/gu,'е').replace(/[áéíóúü]/gu,c=>({'á':'a','é':'e','í':'i','ó':'o','ú':'u','ü':'u'}[c])).replace(/^[¿¡]+|[.!?]+$/gu,'').replace(/\s+/gu,' ').trim();
function exact(message,locale){
 if(typeof message!=='string'||message.length>120||!Object.hasOwn(languages,locale)||/[\r\n]/u.test(message))return null;
 return Object.keys(topics).find(key=>topics[key][locale].some(s=>norm(s)===norm(message)))??null;
}
function recent(history,locale){
 for(const row of history.slice(-12).reverse()){
  if(row?.localOnly===true)return null;
  if(row?.role==='assistant')continue;
  if(row?.role!=='user')return null;
  const topic=exact(row.text,locale);
  if(topic)return topic;
  if(!waveGeminiPublicFollowUp(row.text,locale))return null;
 }
 return null;
}
/** @param {string} message @param {string} locale @param {Array<{role:string,text:string,localOnly?:boolean}>} history */
export function ihelpLiveIntent(message,locale,history=[]){
 if(!Array.isArray(history))return null;
 const topic=exact(message,locale);
 if(topic){
  if(directions.has(topic)){const p=recent(history,locale);if(p!=='ihelp_relationships'&&!directions.has(p))return null;}
  return {topic,kind:'definition'};
 }
 const kind=waveGeminiPublicFollowUp(message,locale),prior=kind?recent(history,locale):null;
 if(prior)return {topic:prior,kind};
 if(history.slice(-12).some(row=>row?.localOnly===true))return null;
 return waveGeminiPublicIntent(message,locale,history);
}
export function ihelpLivePrompt(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==3||
  !['locale','topic','kind'].every(k=>Object.hasOwn(body,k)&&typeof body[k]==='string')||
  !Object.hasOwn(languages,body.locale)||!Object.hasOwn(actions,body.kind))return null;
 if(Object.hasOwn(topics,body.topic))return {fact:topics[body.topic].fact,action:actions[body.kind],language:languages[body.locale]};
 return waveGeminiPublicPrompt(body);
}
export const IHELP_LIVE_MODEL='gemini-3.1-flash-live-preview';
export function verifiedIHelpLiveReply(value){
 return value?.schema==='HH_IHELP_LIVE_PUBLIC_V1'&&value.modelUsed===true&&value.source==='gemini-live-public'&&value.model===IHELP_LIVE_MODEL&&typeof value.reply==='string'&&value.reply.trim().length>=10&&value.reply.length<=600?value.reply.trim():null;
}
