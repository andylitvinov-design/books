'use client'
import {useEffect,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {ANTI_STRESS_MINI_SESSION_ID} from '@/lib/coaching/anti-stress-course.mjs'
import {PendingBatchReview} from './anti-stress-archive'
import AntiStressProgress from './anti-stress-progress'
import AntiStressResult from '../anti-stress-result'
import styles from './my-coaching-plan.module.css'

const copy={
 en:{title:'Anti-Stress Mini',loading:'Loading the saved session…',error:'Could not verify the saved session.',retry:'Retry'},
 ru:{title:'Антистресс Мини',loading:'Загрузка сохранённой сессии…',error:'Не удалось проверить сохранённую сессию.',retry:'Повторить'},
 es:{title:'Antiestrés Mini',loading:'Cargando la sesión guardada…',error:'No se pudo verificar la sesión guardada.',retry:'Reintentar'},
}
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

export default function AntiStressMiniArchive({accountId,locale,runId,protocolId}){
 const [state,setState]=useState(null),[retry,setRetry]=useState(0)
 const t=copy[locale]||copy.en
 const bindingKey=[accountId,runId,protocolId].join('/')
 function matchesView(view){
  return view?.selection?.runId===runId&&view.selection.protocolId===protocolId&&view.selection.sessionId===ANTI_STRESS_MINI_SESSION_ID&&
   Object.hasOwn(copy,view.locale)&&Array.isArray(view?.progress?.groups)&&
   (!view.daybook||view.daybook.binding?.courseRunId===runId&&view.daybook.binding?.protocolId===protocolId)
 }
 useEffect(()=>{
  if(!accountId||!uuid(runId)||!uuid(protocolId))return
  const request=new AbortController()
  setState(null)
  const query=new URLSearchParams({runId,protocolId})
  appFetch('my-coach/anti-stress-mini?'+query,undefined,'GET',{accountId,signal:request.signal}).then(view=>{
   if(request.signal.aborted)return
   if(!matchesView(view))throw Error('binding')
   setState({bindingKey,view})
  }).catch(()=>{if(!request.signal.aborted)setState({bindingKey,error:true})})
  return()=>request.abort()
 },[accountId,runId,protocolId,retry])
 if(!accountId||!uuid(runId)||!uuid(protocolId))return null
 if(state?.bindingKey===bindingKey&&state.error)return <p role="alert">{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></p>
 if(state?.bindingKey!==bindingKey)return <p role="status">{t.loading}</p>
 const {view}=state
 return <section className={styles.reportCard} data-anti-stress-mini-archive>
  <h2>{copy[view.locale].title}</h2>
  <AntiStressProgress savedView={view.progress} locale={view.locale} expanded/>
  {view.pendingReview&&<PendingBatchReview key={bindingKey+'/'+view.revision} accountId={accountId} locale={view.locale}
   run={{id:runId}} day={{sessionId:ANTI_STRESS_MINI_SESSION_ID,protocolId}} endpoint="my-coach/anti-stress-mini" t={t} maxCorrection={300} minFields={1}
   data={{reviewRevision:view.revision,protocol:{pendingReview:view.pendingReview,rows:view.progress.groups.flatMap(group=>group.children)}}}
   onSaved={next=>{if(matchesView(next)&&next.revision>view.revision)setState({bindingKey,view:next});else setRetry(n=>n+1)}}/>}
  {view.daybook&&<AntiStressResult miniReceipt={view.daybook} locale={view.locale} accountId={accountId} hideMeditation onSessionLost={()=>setState({bindingKey,error:true})}/>}
 </section>
}
