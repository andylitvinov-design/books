'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {buildPersonalProgress} from '@/lib/app/personal-progress.mjs'
import {collectDeepProgress} from '@/lib/app/personal-progress-deep.mjs'
import {collectClarityProgress} from '@/lib/app/personal-progress-clarity.mjs'
import {unifiedProgressPdfOptions} from '@/lib/app/personal-progress-unified-pdf.mjs'
import {downloadCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import styles from './personal-progress.module.css'
const copy={
 en:{prepare:'Prepare combined PDF',download:'Download combined PDF',loading:'Verifying private results…',retry:'Retry combined report',error:'Could not verify all connected sources or the report is too large. No combined file was prepared. Try a shorter period or the separate reports.',rateLimited:'The private read limit was reached. No combined file was prepared. Please retry later.',scope:'Includes Express Relax, Deep Anti-Stress, Express Coaching and saved journal results. Other courses are not included.',ready:'Verified report ready to download.'},
 ru:{prepare:'Подготовить общий PDF',download:'Скачать общий PDF',loading:'Проверяем личные результаты…',retry:'Повторить подготовку отчёта',error:'Не удалось проверить все подключённые источники или отчёт слишком большой. Общий файл не подготовлен. Выберите более короткий период или отдельные отчёты.',rateLimited:'Достигнут лимит чтения личных результатов. Общий PDF не подготовлен. Повторите попытку позже.',scope:'Экспресс-антистресс, Deep Anti-Stress, Экспресс-коучинг и сохранённые результаты дневника. Другие курсы не включены.',ready:'Проверенный отчёт готов к скачиванию.'},
 es:{prepare:'Preparar PDF combinado',download:'Descargar PDF combinado',loading:'Verificando resultados privados…',retry:'Reintentar el informe combinado',error:'No se pudieron verificar todas las fuentes o el informe es demasiado grande. No se preparó un archivo combinado. Elige un periodo más corto o informes separados.',rateLimited:'Se alcanzó el límite de lectura privada. No se preparó un archivo combinado. Inténtalo más tarde.',scope:'Incluye antiestrés exprés, Deep Anti-Stress, coaching exprés y el diario guardado. No incluye otros cursos.',ready:'Informe verificado listo para descargar.'}
}
// Use the same owner-scoped goal catalogue as the cabinet. Fail closed if a
// non-empty source is malformed; keep current/active goals separate from history.
function reportGoals(plan){
 if(!plan||typeof plan!=='object'||!Array.isArray(plan.goals)&&!Array.isArray(plan.domains))throw Error('GOALS_UNAVAILABLE')
 const all=[...(Array.isArray(plan.goals)?plan.goals:[]),...(Array.isArray(plan.domains)?plan.domains.flatMap(d=>Array.isArray(d?.goals)?d.goals:[]):[])]
 const byId=new Map()
 for(const g of all){
  if(!['accepted','active','in_progress'].includes(g?.status))continue
  if(typeof g.id!=='string'||!g.id||typeof g.title!=='string'||!g.title.trim())throw Error('GOALS_INVALID')
  const prior=byId.get(g.id)
  if(prior&&prior.title!==g.title)throw Error('GOALS_CONFLICT')
  byId.set(g.id,{id:g.id,title:g.title})
 }
 return [...byId.values()]
}
export default function PersonalProgressUnifiedExport({accountId,locale='en',today,period,fromDay,sourceVersion,disabled=false}){
 const lang=copy[locale]?locale:'en',t=copy[lang]
 const key=[accountId,lang,today,period,fromDay].join(':')
 const active=useRef(null),busy=useRef(false),[state,setState]=useState(null)
 useEffect(()=>{return()=>{active.current?.abort();active.current=null;busy.current=false}},[key,disabled,sourceVersion])
 const current=!disabled&&state?.key===key&&state?.sourceVersion===sourceVersion?state:null
 async function prepare(){
  if(!accountId||!today||disabled||busy.current)return
  const c=new AbortController()
  active.current?.abort();active.current=c;busy.current=true
  setState({key,sourceVersion,phase:'loading'})
  const check=()=>{if(c.signal.aborted||active.current!==c)throw Error('ABORTED')}
  // Clarity owns a child controller linked to this export; preserve its
  // cancellation so a failed detail read aborts the actual sibling requests.
  const fetcher=(path,body,method,opts)=>appFetch(path,body,method,{...opts,accountId,signal:opts?.signal??c.signal})
  try{
   const journal=await collectJournalExport(fetcher,accountId,()=>!c.signal.aborted&&active.current===c);check()
   const plan=await fetcher('coaching-life-plan?locale='+lang,undefined,'GET');check()
   const goals=reportGoals(plan)
   const model=buildPersonalProgress(journal.entries,{locale:lang,complete:true,today,period,fromDay,course:'all',goalIds:goals.map(g=>g.id)})
   const deep=await collectDeepProgress(fetcher,accountId,lang,c.signal);check()
   const clarity=await collectClarityProgress(fetcher,accountId,lang,c.signal);check()
   // On-device PDF options only: keep no copy of raw dialogue or provider state.
   const options=unifiedProgressPdfOptions({model,deep,clarity},{locale:lang,today,period,fromDay,goals,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'})
   check();setState({key,sourceVersion,phase:'ready',options})
  }catch(error){if(!c.signal.aborted&&active.current===c)setState({key,sourceVersion,phase:'error',rateLimited:error?.status===429})}
  finally{if(active.current===c){active.current=null;busy.current=false}}
 }
 function download(){
  if(disabled||current?.phase!=='ready')return
  try{downloadCoachingSessionPdf(current.options);setState(null)}catch{setState({key,sourceVersion,phase:'error'})}
 }
 return <section data-unified-progress-pdf><p className={styles.note}>{t.scope}</p>
 <button type="button" className={styles.action} disabled={disabled||current?.phase==='loading'} onClick={current?.phase==='ready'?download:()=>void prepare()}>{current?.phase==='loading'?t.loading:current?.phase==='ready'?t.download:current?.phase==='error'?t.retry:t.prepare}</button>
 {current?.phase==='ready'&&<p role="status">{t.ready}</p>}{current?.phase==='error'&&<p role="alert">{current.rateLimited?t.rateLimited:t.error}</p>}
 </section>
}
