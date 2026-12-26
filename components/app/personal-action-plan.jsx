'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {projectClarityActionPlan} from '@/lib/coaching/personal-passport.mjs'
import css from './clarity-program.module.css'
const COPY={
 en:{title:'Personal Action Plan',open:'Open my plan',close:'Close my plan',intro:'Your confirmed results from this course only. The plan grows as you review sessions; it is not a new AI interpretation.',loading:'Checking saved results…',retry:'Refresh plan',reviewed:'Sessions with confirmed plan data',partial:'Preliminary plan · not all sessions or answers are complete',complete:'Reviewed plan',missing:'No confirmed result yet',needs_review:'Awaiting confirmed answers',unavailable:'Could not verify this session',source:'Open source session',sections:['Current situation and priorities','Resources and support','Goal and next steps']},
 ru:{title:'Мой персональный план действий',open:'Открыть мой план',close:'Скрыть мой план',intro:'Подтверждённые результаты только этого прохождения курса. План дополняется по мере проверки сессий; это не новая интерпретация ИИ.',loading:'Проверяем сохранённые результаты…',retry:'Обновить план',reviewed:'Сессии с подтверждёнными данными плана',partial:'Предварительный план · не все сессии или ответы завершены',complete:'Проверенный план',missing:'Подтверждённого результата пока нет',needs_review:'Ожидаются подтверждённые ответы',unavailable:'Не удалось проверить сессию',source:'Открыть исходную сессию',sections:['Ситуация и приоритеты','Ресурсы и поддержка','Цель и ближайшие шаги']},
 es:{title:'Mi plan personal de acción',open:'Abrir mi plan',close:'Cerrar mi plan',intro:'Resultados confirmados solo de este curso. El plan se amplía al revisar sesiones; no es una nueva interpretación de IA.',loading:'Comprobando resultados guardados…',retry:'Actualizar plan',reviewed:'Sesiones con datos confirmados',partial:'Plan preliminar · faltan sesiones o respuestas',complete:'Plan revisado',missing:'Todavía no hay un resultado confirmado',needs_review:'Pendiente de respuestas confirmadas',unavailable:'No se pudo verificar la sesión',source:'Abrir sesión de origen',sections:['Situación y prioridades','Recursos y apoyo','Meta y próximos pasos']}
}
export default function PersonalActionPlan({run,accountId,locale,onSessionLost,onOpenDay}){
 const t=COPY[locale]||COPY.en
 const [open,setOpen]=useState(false),[retry,setRetry]=useState(0),[state,setState]=useState(null)
 const lost=useRef(onSessionLost);lost.current=onSessionLost
 const scope=accountId+':'+run.id+':'+locale+':'+run.days.map(d=>d.protocolId+':'+d.status+':'+d.elapsedMs).join('|')
 useEffect(()=>{
  if(!open||!accountId)return
  const c=new AbortController()
  setState(null)
  async function load(){
   // Exactly three owner-bound reads; run them together so reviewing a plan
   // does not wait for three successive network round trips. Keep the final
   // projection atomic, and abort every sibling on account/authorization loss.
   const snapshots=await Promise.all(run.days.map(async day=>{
    if(c.signal.aborted)return null
    try{
     const query=new URLSearchParams({id:run.id,day:String(day.day),locale})
     const data=await appFetch('clarity-course/runs?'+query,undefined,'GET',{accountId,signal:c.signal})
     if(c.signal.aborted)return null
     if(data?.day!==day.day)throw Error('INVALID_PLAN_DAY')
     return data
    }catch(e){
     if(c.signal.aborted)return null
     if(e.status===401||e.status===403||e.code==='ACCOUNT_CHANGED'){c.abort();lost.current();return null}
     return {day:day.day,error:true}
    }
   }))
   if(!c.signal.aborted)setState({scope,plan:projectClarityActionPlan(run,snapshots)})
  }
  void load()
  return()=>c.abort()
 },[open,scope,run,accountId,locale,retry])
 const plan=state?.scope===scope?state.plan:null
 return <section data-personal-action-plan className={css.practice}>
  <h3>{t.title}</h3><p>{t.intro}</p>
  <button type="button" aria-expanded={open} onClick={()=>{setState(null);setOpen(v=>!v)}}>{open?t.close:t.open}</button>
  {open&&(!plan?<p role="status">{state?.scope===scope?t.unavailable:t.loading}</p>:<>
   <p role="status">{t.reviewed}: {plan.reviewed}/{plan.total} · {plan.complete?t.complete:t.partial}</p>
   {plan.sections.map(section=><article key={section.protocolId} className={css.practice} data-passport-day={section.day}>
    <h4>{t.sections[section.day-1]}</h4>
    {section.fields.length?<dl>{section.fields.map(field=><div key={field.id}><dt><strong>{field.label}</strong></dt><dd style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{field.value}</dd></div>)}</dl>:<p>{t[section.status]||t.missing}</p>}
    <button type="button" onClick={()=>onOpenDay(section.day)}>{t.source}</button>
   </article>)}
  </>)}
  {open&&<button type="button" onClick={()=>{setState(null);setRetry(n=>n+1)}}>{t.retry}</button>}
 </section>
}
