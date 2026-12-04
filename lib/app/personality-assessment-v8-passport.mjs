// A passport is a view of saved, versioned self-reports, never an automatic diagnosis.
import {PERSONALITY_ASSESSMENT_V8,personalityModule} from './personality-assessment-v8.mjs'
import {v4Latest,v4Label,v4Result,v4Steps} from './self-discovery-v4-progress.mjs'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const languages=['ru','en','es']
export function personalityPassport(moduleId,entries,results=[],verify=()=>false){
 const module=personalityModule(moduleId)
 if(!module)return null
 const lessons=PERSONALITY_ASSESSMENT_V8.filter(row=>row.module===moduleId).map(row=>{
  try{
   const {entry,state}=v4Latest(entries,row)
   return {row,state,entry,status:!state?'not-started':state.finished?'finished':'draft',result:v4Result(state,results,verify)}
  }catch{return {row,state:null,entry:null,status:'unknown',result:null}}
 })
 const aspects=module.aspects.map(aspect=>{
  const sources=[]
  for(const [number,field] of aspect.sources){
   const lesson=lessons.find(x=>x.row.number===number)
   const state=lesson?.state
   // Only a response explicitly classified by the person as a real example is shown here.
   // It is still self-report, not independent observation or a clinical assessment.
   if(!state||state.answers['2.source']?.[0]!==0)continue
   const id='2.'+field,step=v4Steps(lesson.row).find(s=>s.kind==='question'&&s.id===id)
   if(!step||state.answers[id]==null)continue
   const answer=v4Label(step.question,state.answers[id],state.locale)
   if(!answer.trim())continue
   sources.push({lessonId:lesson.row.id,number,field,entryId:lesson.entry.id,locale:state.locale,prompt:step.question.prompt[state.locale],answer,sourceType:'self-reported-real-example'})
  }
  return {...aspect,sources,status:sources.length?'material-available':'not-explored'}
 })
 const finished=lessons.filter(x=>x.status==='finished').length
 return {module,lessons,aspects,finished,complete:finished===4,hasMaterial:lessons.some(x=>x.state!==null)}
}
export const personalityPlanTag=moduleId=>'sd-v8-plan:m'+moduleId
const PLAN_MARKER='HH_PERSONALITY_PLAN_V8'
function validDay(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false
 const date=new Date(day+'T12:00:00Z')
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day
}
export function personalityPlanValid(plan,moduleId){
 const module=personalityModule(moduleId)
 return Boolean(module&&plan&&plan.version===8&&plan.moduleId===moduleId&&languages.includes(plan.locale)&&validDay(plan.startDay)&&module.practices.some(x=>x.id===plan.practiceId)&&(plan.backupId===null||plan.backupId!==plan.practiceId&&module.practices.some(x=>x.id===plan.backupId)))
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
 const module=personalityModule(plan.moduleId),chosen=module.practices.find(x=>x.id===plan.practiceId),backup=module.practices.find(x=>x.id===plan.backupId),lang=plan.locale
 return DAY_COPY[lang].map((title,i)=>{
  const d=new Date(plan.startDay+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+i)
  const task=i===5&&backup?backup:chosen
  return {day:i+1,date:d.toISOString().slice(0,10),title,practice:task.title[lang],action:task.action[lang]}
 })
}
export function personalityPlanDraft({plan,entry,id,timezone,localDay}){
 if(!personalityPlanValid(plan,plan?.moduleId)||!uuid.test(entry?.id||id||'')||!validDay(localDay))throw Error('INVALID_PERSONALITY_PLAN')
 const title=personalityModule(plan.moduleId).passport[plan.locale]
 const text=title+'\n\n'+personalityPlanDays(plan).map(d=>d.date+' · '+d.title+'\n'+d.practice+': '+d.action).join('\n\n')+'\n'+PLAN_MARKER+'\n'+JSON.stringify(plan)
 return {id:entry?.id||id,revision:entry?.revision||0,text,tags:[personalityPlanTag(plan.moduleId),'sd-v8-development'],kind:'note',locale:plan.locale,timezone,localDay,goalId:null}
}
