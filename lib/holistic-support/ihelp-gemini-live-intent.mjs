// iHelp's reviewed, nonpersonal public-intent boundary. No raw user text
// or history enters the external provider. Keep catalog selection first-party.
const topics=Object.freeze({
 relationships:{ru:['помоги найти практику или материал по теме отношений','как улучшить общение в отношениях','что такое здоровые отношения'],en:['help me find a practice or material about relationships','how to improve communication in relationships','what are healthy relationships'],es:['ayudame a encontrar una practica o material sobre relaciones','como mejorar la comunicacion en las relaciones','que son las relaciones saludables'],fact:'Public relationship-learning materials can cover communication and active listening, boundaries and needs, or navigating disagreement. Explain these options without assuming anything about the person or claiming that any specific material exists.'},
 communication:{ru:['что такое активное слушание','как работает активное слушание'],en:['what is active listening','how does active listening work'],es:['que es la escucha activa','como funciona la escucha activa'],fact:'Active listening involves attending to what someone says, checking understanding, and reflecting the meaning before offering advice.'},
 boundaries:{ru:['что такое личные границы','что такое границы в общении'],en:['what are personal boundaries','what are boundaries in communication'],es:['que son los limites personales','que son los limites en la comunicacion'],fact:'Personal boundaries communicate what one is willing or not willing to accept. Respectful communication recognizes each person may decline or change their mind.'},
 coaching:{ru:['что такое коучинг','что значит коучинг'],en:['what is coaching','what does coaching mean'],es:['que es el coaching','que significa coaching'],fact:'Coaching is a structured, nonclinical conversation that supports reflection, goal clarification and action. It is not diagnosis or treatment.'},
 mindfulness:{ru:['что такое осознанность','что такое майндфулнес'],en:['what is mindfulness','what does mindfulness mean'],es:['que es mindfulness','que es la atencion plena'],fact:'Mindfulness is attending to present experience with openness and without immediate judgment. It can be discussed as a general nonclinical practice.'},
 goals:{ru:['как найти цель','как выбрать цель','как определить цель'],en:['how to find a goal','how to choose a goal','how to identify a goal'],es:['como elegir una meta','como encontrar una meta','como definir una meta'],fact:'Goal clarification begins by identifying what matters, the current situation and a desired change. Compare possible directions and choose a realistic next step.'},
});
const languages=Object.freeze({ru:'Russian',en:'English',es:'Spanish'});
const followups=Object.freeze({
 ru:{example:['приведи пример','можно пример'],simple:['объясни проще','простыми словами'],detail:['расскажи подробнее','объясни подробнее','подробнее']},
 en:{example:['give an example','can you give an example'],simple:['explain more simply','in simple words'],detail:['tell me more','explain further','more detail']},
 es:{example:['dame un ejemplo','puedes dar un ejemplo'],simple:['explica de forma sencilla','en palabras simples'],detail:['cuentame mas','explica con mas detalle','mas detalles']},
});
const moves=Object.freeze({definition:'Explain the supplied general concept or learning options.',example:'Give one impersonal illustrative example.',simple:'Explain the concept simply.',detail:'Explain the supplied concept in more detail.'});
const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[áéíóúü]/gu,c=>({'á':'a','é':'e','í':'i','ó':'o','ú':'u','ü':'u'})[c]).replace(/^[¿¡]+|[.!?]+$/gu,'').replace(/\s+/gu,' ').trim();
const valid=(text,locale)=>typeof text==='string'&&text.length<=120&&!/[\r\n]/u.test(text)&&Object.hasOwn(languages,locale);
const direct=(text,locale)=>valid(text,locale)?Object.keys(topics).find(id=>topics[id][locale].includes(normalize(text)))??null:null;
const follow=(text,locale)=>valid(text,locale)?Object.keys(followups[locale]).find(id=>followups[locale][id].includes(normalize(text)))??null:null;
export function ihelpLiveIntent(message,locale,history=[]){
 const topic=direct(message,locale);
 if(topic)return {locale,topic,kind:'definition'};
 const kind=follow(message,locale);
 if(!kind||!Array.isArray(history))return null;
 for(const row of history.slice(-12).reverse()){
  if(row?.role==='assistant')continue;
  if(row?.role!=='user')return null;
  const previous=direct(row.text,locale);
  if(previous)return {locale,topic:previous,kind};
  if(!follow(row.text,locale))return null;
 }
 return null;
}
export function ihelpLivePrompt(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).length!==3||
  !Object.hasOwn(input,'locale')||!Object.hasOwn(input,'topic')||!Object.hasOwn(input,'kind')||
  typeof input.locale!=='string'||typeof input.topic!=='string'||typeof input.kind!=='string'||
  !Object.hasOwn(languages,input.locale)||!Object.hasOwn(topics,input.topic)||!Object.hasOwn(moves,input.kind))return null;
 return {system:'You are iHelp, a transparent nonclinical AI information assistant. Speak in '+languages[input.locale]+'. Answer naturally in one or two short sentences. '+moves[input.kind]+' Be warm, precise, and nonpersonal. No questions, diagnosis, treatment, medical or financial advice, links, prices, specific products or services, or claims about actions or the user. Only use the supplied general public facts.',fact:topics[input.topic].fact};
}
