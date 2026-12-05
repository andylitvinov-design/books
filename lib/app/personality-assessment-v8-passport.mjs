// A passport is a view of saved, versioned self-reports, never an automatic diagnosis.
import {PERSONALITY_ASSESSMENT_V8,personalityModule} from './personality-assessment-v8.mjs'
import {v4Latest,v4Label,v4Result,v4Steps} from './self-discovery-v4-progress.mjs'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const languages=['ru','en','es']

// A source mapping identifies material for a topic, not a measured ability.
// Sensitive/clinician-only topics deliberately have no automatic evidence mapping.
const T=(ru,en,es)=>({ru,en,es})
const topic=(id,kind,label,sources=[],specialist=false)=>({id,kind,label,sources,specialist})
export const PERSONALITY_PASSPORT_TOPICS=Object.freeze({
 1:[
  topic('b1','development',T('Существование','Existence','Existencia'),[[1,'episode'],[1,'practice_observation','practice']]),
  topic('b2','development',T('Потребности','Needs','Necesidades'),[[2,'need'],[2,'action']]),
  topic('e-ground','ego',T('Заземление и проверка реальности','Grounding and reality testing','Enraizamiento y contacto con la realidad'),[[1,'practice_observation','practice'],[3,'practice_observation','practice']]),
  topic('e-energy','ego',T('Управление энергией','Energy management','Gestión de energía'),[[4,'recovery'],[2,'action']]),
  topic('axis-I-state','opd',T('Ось I: переживание состояния и предпосылки помощи','Axis I: experience of distress and prerequisites for help','Eje I: experiencia del malestar y condiciones de ayuda'),[[1,'episode'],[1,'impact'],[1,'support']]),
  topic('C4','opd',T('C4: тема самоценности','C4: self-worth theme','C4: tema de autovaloración'),[[4,'selfworth']])
 ],
 2:[
  topic('b3','development',T('Автономия','Autonomy','Autonomía'),[[5,'continuity'],[6,'wish']]),
  topic('b4','development',T('Воля','Will','Voluntad'),[[6,'will'],[7,'self']]),
  topic('e-center','ego',T('Центрирование','Centering','Centrado'),[[5,'role_episode'],[7,'self']]),
  topic('e-position','ego',T('Позиционирование','Positioning','Posicionamiento'),[[6,'wish'],[6,'practice_observation','practice']]),
  topic('e-boundary','ego',T('Границы','Boundaries','Límites'),[[6,'wish'],[6,'will'],[8,'perspective']]),
  topic('C2','opd',T('C2: тема контроля и подчинения','C2: control and submission theme','C2: tema de control y sumisión'),[[6,'wish'],[6,'will']]),
  topic('C7','opd',T('C7: тема идентичности','C7: identity theme','C7: tema de identidad'),[[5,'continuity'],[7,'self']])
 ],
 3:[
  topic('b5','development',T('Любовь и сексуальность: материал о близости и добровольности','Love and sexuality: material on closeness and choice','Amor y sexualidad: material sobre cercanía y elección'),[[11,'formation'],[11,'receiving'],[11,'boundary']]),
  topic('e-connected','ego',T('Связанность','Connectedness','Conexión'),[[9,'help'],[10,'formation'],[10,'help']]),
  topic('e-contact','ego',T('Паттерны межличностного контакта','Interpersonal contact patterns','Patrones de contacto interpersonal'),[[11,'receiving'],[12,'cycles']]),
  topic('e-gender','ego',T('Гендер и гендерные навыки (добровольное углубление)','Gender and gender skills (optional specialist exploration)','Género y habilidades de género (exploración opcional con especialista)'),[],true),
  topic('axis-II','opd',T('Ось II: межличностные эпизоды','Axis II: interpersonal episodes','Eje II: episodios interpersonales'),[[12,'cycles'],[12,'contrast']]),
  topic('C1','opd',T('C1: тема близости и самостоятельности','C1: closeness and autonomy theme','C1: tema de cercanía y autonomía'),[[10,'context'],[11,'boundary']]),
  topic('C3','opd',T('C3: тема заботы и самодостаточности','C3: care and self-sufficiency theme','C3: tema de cuidado y autosuficiencia'),[[9,'absence'],[10,'help']]),
  topic('C6','opd',T('C6: профессиональное уточнение эдипальной темы','C6: specialist exploration of the oedipal theme','C6: exploración especializada del tema edípico'),[],true)
 ],
 4:[
  topic('b6','development',T('Мнение','Opinion','Opinión'),[[13,'expression'],[13,'other']]),
  topic('b7','development',T('Солидарность и результативность','Solidarity and performance','Solidaridad y rendimiento'),[[14,'repair'],[15,'contribution'],[15,'outcomes']]),
  topic('e-social','ego',T('Социальный баланс','Social balance','Equilibrio social'),[[14,'facts'],[14,'repair'],[15,'interests']]),
  topic('e-cognitive','ego',T('Когнитивные способности: материал о планировании и пересмотре','Cognitive skills: material on planning and revision','Habilidades cognitivas: material sobre planificación y revisión'),[[13,'other'],[15,'outcomes'],[16,'effects','intention']]),
  topic('e-expression','ego',T('Самовыражение и самоутверждение','Self-expression and assertion','Expresión y afirmación'),[[13,'expression'],[14,'affect']]),
  topic('C5','opd',T('C5: тема вины и ответственности','C5: guilt and responsibility theme','C5: tema de culpa y responsabilidad'),[[14,'affect'],[14,'facts']]),
  topic('axis-I-goals','opd',T('Ось I: ресурсы, цели и выбор следующего шага','Axis I: resources, goals and choice of next step','Eje I: recursos, metas y elección del siguiente paso'),[[15,'contribution'],[16,'effects','intention'],[16,'step','intention']])
 ]
})
export function personalityTopicSources(topic,lessons){
 const sources=[]
 for(const [number,field,kind='episode'] of topic.sources){
  const lesson=lessons.find(x=>x.row.number===number),state=lesson?.state
  // Drafts, unanswered and imagined examples are not presented as confirmed real material.
  if(!state?.finished)continue
  if(kind==='episode'&&state.answers['2.source']?.[0]!==0)continue
  if(kind==='practice'&&state.answers['2.practice']?.[0]!==0)continue
  const id='2.'+field,step=v4Steps(lesson.row).find(s=>s.kind==='question'&&s.id===id)
  if(!step||state.answers[id]==null)continue
  const answer=v4Label(step.question,state.answers[id],state.locale)
  if(!answer.trim())continue
  sources.push({lessonId:lesson.row.id,number,field,entryId:lesson.entry.id,locale:state.locale,prompt:step.question.prompt[state.locale],answer,sourceType:kind==='practice'?'self-reported-practice':kind==='intention'?'self-reported-intention':'self-reported-real-example'})
 }
 return sources
}
function topicView(topic,lessons){
 const sources=personalityTopicSources(topic,lessons)
 return {...topic,sources,status:topic.specialist?'specialist-only':sources.length?'material-available':'not-explored'}
}

export function personalityPassport(moduleId,entries,results=[],verify=()=>false){
 const moduleDef=personalityModule(moduleId)
 if(!moduleDef)return null
 const lessons=PERSONALITY_ASSESSMENT_V8.filter(row=>row.module===moduleId).map(row=>{
  try{
   const {entry,state}=v4Latest(entries,row)
   return {row,state,entry,status:!state?'not-started':state.finished?'finished':'draft',result:v4Result(state,results,verify)}
  }catch{return {row,state:null,entry:null,status:'unknown',result:null}}
 })
 const aspects=moduleDef.aspects.map(aspect=>topicView(aspect,lessons))
 const topics=PERSONALITY_PASSPORT_TOPICS[moduleId].map(topic=>topicView(topic,lessons))
 const finished=lessons.filter(x=>x.status==='finished').length
 return {module:moduleDef,lessons,aspects,topics,finished,complete:finished===4,hasMaterial:lessons.some(x=>x.state!==null)}
}
export const personalityPlanTag=moduleId=>'sd-v8-plan:m'+moduleId
const PLAN_MARKER='HH_PERSONALITY_PLAN_V8'
function validDay(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false
 const date=new Date(day+'T12:00:00Z')
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day
}
const shortText=(value,max)=>typeof value==='string'&&value.length<=max
const dayStateValid=value=>value&&['tried','skipped'].includes(value.status)&&shortText(value.note,350)
function validDayEntries(entries){
 return entries===undefined||Boolean(entries&&typeof entries==='object'&&!Array.isArray(entries)&&Object.entries(entries).every(([key,value])=>/^[1-7]$/.test(key)&&dayStateValid(value)))
}
export function personalityPlanValid(plan,moduleId){
 const moduleDef=personalityModule(moduleId)
 return Boolean(moduleDef&&plan&&plan.version===8&&plan.moduleId===moduleId&&languages.includes(plan.locale)&&validDay(plan.startDay)&&moduleDef.practices.some(x=>x.id===plan.practiceId)&&(plan.backupId===null||plan.backupId!==plan.practiceId&&moduleDef.practices.some(x=>x.id===plan.backupId))&&(plan.criterion===undefined||shortText(plan.criterion,200))&&validDayEntries(plan.dayEntries))
}
export function personalityPlanWithDay(plan,day,status,note=''){
 if(!personalityPlanValid(plan,plan?.moduleId)||!Number.isInteger(day)||day<1||day>7||!['tried','skipped','not-recorded'].includes(status)||!shortText(note,350))throw Error('INVALID_PERSONALITY_PLAN_DAY')
 const dayEntries={...(plan.dayEntries||{})}
 if(status==='not-recorded')delete dayEntries[day]
 else dayEntries[day]={status,note:note.trim()}
 return {...plan,dayEntries}
}
export function personalityPlanLatest(entries,moduleId){
 const entry=(entries||[]).filter(x=>x.kind==='note'&&x.tags?.includes(personalityPlanTag(moduleId))).sort((a,b)=>(Date.parse(b.updatedAt||b.createdAt)||0)-(Date.parse(a.updatedAt||a.createdAt)||0)||String(b.id).localeCompare(String(a.id)))[0]
 if(!entry)return {entry:null,plan:null}
 try{
  const marker='\n'+PLAN_MARKER+'\n',at=entry.text.lastIndexOf(marker)
  if(at<0||!uuid.test(entry.id)||!Number.isSafeInteger(entry.revision)||entry.revision<1)throw Error('INVALID_PERSONALITY_PLAN')
  const plan=JSON.parse(entry.text.slice(at+marker.length))
  if(!personalityPlanValid(plan,moduleId)||entry.locale!==plan.locale)throw Error('INVALID_PERSONALITY_PLAN')
  return {entry,plan}
 }catch{throw Error('INVALID_PERSONALITY_PLAN')}
}
const DAY_COPY={
 ru:['Выберите собственный критерий','Попробуйте практику','Повторите в удобном темпе','Отметьте, что помогло или мешало','При желании выберите другой безопасный контекст','Повторите или используйте запасной вариант','Сверьте наблюдения и решите, продолжать ли'],
 en:['Choose your own criterion','Try the practice','Repeat at a comfortable pace','Notice what helped or got in the way','If desired, choose another safe context','Repeat or use the backup option','Review observations and decide whether to continue'],
 es:['Elige tu propio criterio','Prueba la práctica','Repite a un ritmo cómodo','Observa qué ayudó o dificultó','Si quieres, elige otro contexto seguro','Repite o usa la opción alternativa','Revisa lo observado y decide si continuar']
}
export function personalityPlanDays(plan){
 if(!personalityPlanValid(plan,plan?.moduleId))return []
 const moduleDef=personalityModule(plan.moduleId),chosen=moduleDef.practices.find(x=>x.id===plan.practiceId),backup=moduleDef.practices.find(x=>x.id===plan.backupId),lang=plan.locale
 return DAY_COPY[lang].map((title,i)=>{
  const d=new Date(plan.startDay+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i)
  const task=i===5&&backup?backup:chosen
  return {day:i+1,date:d.toISOString().slice(0,10),title,practice:task.title[lang],action:task.action[lang],status:plan.dayEntries?.[i+1]?.status||'not-recorded',note:plan.dayEntries?.[i+1]?.note||''}
 })
}
export function personalityPlanDraft({plan,entry,id,timezone,localDay}){
 if(!personalityPlanValid(plan,plan?.moduleId)||!uuid.test(entry?.id||id||'')||!validDay(localDay))throw Error('INVALID_PERSONALITY_PLAN')
 const title=personalityModule(plan.moduleId).passport[plan.locale]
 const labels={ru:{criterion:'Мой критерий',tried:'Попробовал(а)',skipped:'Пропустил(а)'},en:{criterion:'My criterion',tried:'Tried',skipped:'Skipped'},es:{criterion:'Mi criterio',tried:'Probada',skipped:'Omitida'}}[plan.locale]
 const text=title+(plan.criterion?'\n'+labels.criterion+': '+plan.criterion:'')+'\n\n'+personalityPlanDays(plan).map(d=>d.date+' · '+d.title+'\n'+d.practice+': '+d.action+(d.status!=='not-recorded'?'\n'+labels[d.status]+(d.note?': '+d.note:''):'')).join('\n\n')+'\n'+PLAN_MARKER+'\n'+JSON.stringify(plan)
 return {id:entry?.id||id,revision:entry?.revision||0,text,tags:[personalityPlanTag(plan.moduleId),'sd-v8-development'],kind:'note',locale:plan.locale,timezone,localDay,goalId:null}
}
