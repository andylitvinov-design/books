// Public, nonclinical rehearsal knowledge only. Never load client records or free-text queries.
export const PUBLIC_METHODOLOGY_SESSION='hh_public_methodology'
export const PUBLIC_METHODOLOGY_RELEASE='free-public-v1'
export const PUBLIC_METHODOLOGY_VERSION='hh-public-methodology-v1'
export const PUBLIC_METHODOLOGY_TOOL='hh_get_methodology'
const localized=(en,ru,es)=>({en,ru,es})
const definitions=[
 ['anti-stress','anti_stress_ground','grounding',localized('Grounding','Опора','Anclaje'),localized('In an imaginary example, notice contact with the chair and name one neutral object in the room. Keep eyes open if preferred; stop if uncomfortable.','На вымышленном примере заметьте контакт со стулом и назовите один нейтральный предмет вокруг. Глаза можно оставить открытыми; при дискомфорте прекратите упражнение.','En un ejemplo ficticio, nota el contacto con la silla y nombra un objeto neutro. Puedes mantener los ojos abiertos; detente si te incomoda.')],
 ['anti-stress','anti_stress_calm','natural_breath',localized('Natural breathing','Естественное дыхание','Respiración natural'),localized('Describe noticing ordinary breathing without changing its depth or pace. Do not hold or force the breath. The exercise is optional.','Опишите наблюдение за обычным дыханием без изменения его глубины или темпа. Не задерживайте и не форсируйте дыхание. Упражнение добровольное.','Describe la observación de la respiración habitual sin cambiar su profundidad ni ritmo. No retengas ni fuerces el aire. El ejercicio es opcional.')],
 ['anti-stress','anti_stress_resource','ordinary_resource',localized('Everyday resources','Повседневные ресурсы','Recursos cotidianos'),localized('For a fictional learner, identify one ordinary pleasant activity or moment of rest and describe a small, realistic way to make room for it.','Для вымышленного героя найдите одно обычное приятное занятие или момент отдыха и опишите небольшой реалистичный способ выделить на него время.','Para una persona ficticia, identifica una actividad agradable o un momento de descanso y una forma realista de reservarle tiempo.')],
 ['anti-stress','anti_stress_mini','orienting',localized('Gentle orientation','Мягкая ориентация','Orientación suave'),localized('Offer a brief optional example of looking around and noticing one neutral object and the support of the chair. No medical claims or controlled breathing.','Предложите короткий добровольный пример ориентации: заметить один нейтральный предмет и опору стула. Без медицинских обещаний и управления дыханием.','Ofrece un ejemplo breve y opcional de mirar alrededor y notar un objeto neutro y el apoyo de la silla. Sin afirmaciones médicas ni respiración controlada.')],
 ['clarity','clarity_day_1','values',localized('Values exploration','Исследование ценностей','Exploración de valores'),localized('Use an invented character to compare two values and ask which choice would better reflect the character’s priorities. Do not infer the speaker’s values.','На примере вымышленного героя сравните две ценности и спросите, какой выбор лучше отражает его приоритеты. Не делайте выводов о ценностях собеседника.','Usa un personaje ficticio para comparar dos valores y preguntar qué elección refleja mejor sus prioridades. No infieras los valores del interlocutor.')],
 ['clarity','clarity_day_2','options',localized('Options and resources','Варианты и ресурсы','Opciones y recursos'),localized('For an imaginary goal, compare two plausible directions, one resource and one obstacle for each. Leave the choice to the fictional learner.','Для вымышленной цели сравните два возможных направления, по одному ресурсу и препятствию для каждого. Оставьте выбор вымышленному герою.','Para una meta imaginaria, compara dos direcciones, un recurso y un obstáculo de cada una. Deja la elección al personaje ficticio.')],
 ['clarity','clarity_day_3','next_step',localized('A small next step','Маленький следующий шаг','Un pequeño paso'),localized('For a fictional goal, propose one observable, attainable action and a way to recognize completion. Do not claim the goal has been achieved.','Для вымышленной цели предложите одно наблюдаемое достижимое действие и критерий его выполнения. Не утверждайте, что цель уже достигнута.','Para una meta ficticia, propone una acción observable y alcanzable y una forma de reconocer su finalización. No afirmes que la meta ya se logró.')],
 ['acquaintance','acquaintance_public','coaching_intro',localized('Coaching introduction','Знакомство с коучингом','Introducción al coaching'),localized('Explain in general terms that coaching explores priorities, options and next steps with the learner’s choice. Use only imagined examples, not personal intake questions.','Объясните в общих чертах, что коучинг исследует приоритеты, варианты и следующие шаги, сохраняя право выбора. Только вымышленные примеры, без личных анкетных вопросов.','Explica en términos generales que el coaching explora prioridades, opciones y próximos pasos respetando la elección. Usa ejemplos ficticios, no preguntas personales.')]
]
export function publicMethodologySeed(){
 return {sessionId:PUBLIC_METHODOLOGY_SESSION,releaseId:PUBLIC_METHODOLOGY_RELEASE,templateVersion:PUBLIC_METHODOLOGY_VERSION,schemaVersion:PUBLIC_METHODOLOGY_VERSION,programType:'coaching',durationSeconds:180,stages:definitions.map(([,topic,,label])=>({id:topic,label:{...label}})),fields:definitions.map(([,stageId,id,label,question])=>({id,stageId,questionId:id,kind:'text',label:{...label},question:{...question}}))}
}
export function isPublicMethodologyScope(sessionId,releaseId){return sessionId===PUBLIC_METHODOLOGY_SESSION&&releaseId===PUBLIC_METHODOLOGY_RELEASE}
const text=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
// Only the server-selected topic and locale can select a card. The editor cannot change eligibility.
export function buildPublicMethodologyContext(template,{program,courseSessionId,locale}={}){
 const definition=definitions.find(([p,topic])=>p===program&&topic===courseSessionId)
 if(!definition||!['en','ru','es'].includes(locale)||!template||!isPublicMethodologyScope(template.sessionId,template.releaseId)||template.schemaVersion!==PUBLIC_METHODOLOGY_VERSION||!text(template.templateVersion,160)||!Array.isArray(template.fields))return null
 const id=definition[2],matches=template.fields.filter(f=>f?.id===id&&f.stageId===courseSessionId&&f.kind==='text'&&f.questionId===id)
 if(matches.length!==1)return null
 const f=matches[0],label=f.label?.[locale],guidance=f.question?.[locale]
 if(!text(label,160)||!text(guidance,1000))return null
 return Object.freeze({version:template.templateVersion,method:Object.freeze({id,label,guidance})})
}
export function publicMethodologyDeclaration(context){
 return {name:PUBLIC_METHODOLOGY_TOOL,description:'Read the approved public nonclinical methodology for this fictional rehearsal. Never send personal information.',parameters:{type:'OBJECT',properties:{methodId:{type:'STRING',enum:[context.method.id]}},required:['methodId']}}
}
// The relay has already authenticated the connection. No actor IDs, arbitrary search, SQL or writes are exposed.
export function createPublicMethodologyHandler(context){
 const seen=new Set();let count=0
 return toolCall=>{
  const calls=toolCall?.functionCalls
  if(!Array.isArray(calls)||calls.length<1||calls.length>4||count+calls.length>12)throw Error('HH_METHODOLOGY_TOOL_LIMIT')
  const ids=new Set()
  for(const c of calls){if(!c||c.name!==PUBLIC_METHODOLOGY_TOOL||typeof c.id!=='string'||!/^[A-Za-z0-9_.:-]{1,160}$/.test(c.id)||seen.has(c.id)||ids.has(c.id))throw Error('HH_METHODOLOGY_TOOL_INVALID');ids.add(c.id)}
  count+=calls.length
  return {toolResponse:{functionResponses:calls.map(c=>{
   seen.add(c.id)
   const args=c.args,allowed=args&&typeof args==='object'&&!Array.isArray(args)&&Object.keys(args).length===1&&args.methodId===context.method.id
   return {id:c.id,name:PUBLIC_METHODOLOGY_TOOL,response:allowed?{available:true,version:context.version,method:context.method}:{available:false}}
  })}}
 }
}
// Studio publication checks every language and refuses malformed or oversized content.
export function isPublishablePublicMethodology(template){
 return template?.fields?.length===definitions.length&&template?.stages?.length===definitions.length&&definitions.every(([program,courseSessionId])=>['en','ru','es'].every(locale=>buildPublicMethodologyContext(template,{program,courseSessionId,locale})!==null))
}
