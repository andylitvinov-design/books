'use client'
import {useEffect,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {deepAntiStressCopy,deepPassportSession} from '@/lib/coaching/deep-anti-stress-product.mjs'
import {deepPassportPdfOptions} from '@/lib/coaching/course-report-pdf.mjs'
import {openCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import AntiStressResult from '../anti-stress-result'
import DeepAssignedPractice from './deep-assigned-practice'
import {deepFollowupOffer} from '@/lib/app/deep-assigned-practice.mjs'

const pdfWords={
 en:{prepare:'Prepare private PDF',download:'Open or download PDF',error:'Could not prepare this PDF. Refresh and try again.',partial:'The PDF includes finalized sessions only and marks missing results.'},
 ru:{prepare:'Подготовить личный PDF',download:'Открыть или скачать PDF',error:'Не удалось подготовить PDF. Обновите данные и попробуйте ещё раз.',partial:'PDF включает только зафиксированные сессии и отмечает отсутствующие результаты.'},
 es:{prepare:'Preparar PDF privado',download:'Abrir o descargar PDF',error:'No se pudo preparar el PDF. Actualiza los datos e inténtalo de nuevo.',partial:'El PDF incluye solo sesiones finalizadas e indica los resultados que faltan.'}
}
export default function DeepAntiStressPassport({accountId,locale,run}){
 const t=deepAntiStressCopy(locale),p=pdfWords[locale]||pdfWords.en
 const [pdfRequest,setPdfRequest]=useState(null),[pdfError,setPdfError]=useState(null)
 const [expanded,setExpanded]=useState(false),[retry,setRetry]=useState(0),[state,setState]=useState(null)
 const key=accountId+':'+run.id+':'+run.revision+':'+locale
 useEffect(()=>{
  if(!expanded||!accountId)return
  const c=new AbortController();let active=true
  setState(null)
  async function load(){
   const rows=[]
   // Sequential and opt-in; use the existing owner-scoped no-store endpoint.
   for(const day of run.days){
    if(day.status!=='time_limit'){rows.push({day,result:null});continue}
    const query=new URLSearchParams({runId:run.id,sessionId:day.sessionId,locale,view:'result'})
    try{
     const data=await appFetch('anti-stress/session?'+query,undefined,'GET',{accountId,signal:c.signal})
     if(!active||c.signal.aborted)return
     if(data?.binding?.courseRunId!==run.id||data.binding.protocolId!==day.protocolId||
        data.binding.sessionId!==day.sessionId||data.run?.id!==run.id)throw Error('binding')
     const result=deepPassportSession(run,day,data)
     if(data.finalization&&!result)throw Error('finalization')
     rows.push({day,result,practice:deepFollowupOffer(run,day,data),reviewRevision:data.reviewRevision,runRevision:data.run?.revision})
    }catch{if(!active||c.signal.aborted)return;rows.push({day,error:true})}
   }
   if(active&&!c.signal.aborted)setState({key,retry,rows})
  }
  void load()
  return()=>{active=false;c.abort()}
 },[expanded,key,retry,accountId,locale,run])
 const rows=state?.key===key&&state.retry===retry?state.rows:null
 const prepared=pdfRequest?.key===key&&pdfRequest.retry===retry
 const pdfOptions=prepared&&rows?deepPassportPdfOptions(run,rows,locale):null
 useEffect(()=>{
  function invalidate(){if(document.visibilityState==='hidden')setPdfRequest(null)}
  document.addEventListener('visibilitychange',invalidate)
  return()=>document.removeEventListener('visibilitychange',invalidate)
 },[])
 function preparePdf(){setPdfError(null);setPdfRequest({key,retry:retry+1});setRetry(retry+1)}
 function exportPdf(){
  if(!pdfOptions)return
  try{openCoachingSessionPdf({...pdfOptions,sessionDate:Date.now()});setPdfRequest(null)}
  catch{setPdfError(key);setPdfRequest(null)}
 }
 return <section data-deep-antistress-passport>
  <h4>{t.passport}</h4><p>{t.passportIntro}</p>
  <button type="button" aria-expanded={expanded} onClick={()=>{setPdfRequest(null);setPdfError(null);setExpanded(v=>!v)}}>{expanded?t.close:t.open}</button>
  {expanded&&(!rows?<p role="status">{t.loading}</p>:<div>
   {rows.map(({day,result,practice,error},i)=><section key={day.protocolId}><h4>{t.sessions[i].title}</h4>
    {error?<p role="alert">{t.error}</p>:result?<><AntiStressResult result={result} locale={locale}/>{practice&&<DeepAssignedPractice key={accountId+':'+practice.scope.sourceId+':'+practice.scope.sourceRevision} accountId={accountId} locale={locale} offer={practice}/>}</>:<p>{t.missing}</p>}
   </section>)}
   {rows.some(r=>r.result)&&<><p>{p.partial}</p><button type="button" onClick={pdfOptions?exportPdf:preparePdf} data-deep-passport-pdf>{pdfOptions?p.download:p.prepare}</button></>}
   {(prepared&&!pdfOptions||pdfError===key)&&<p role="alert">{p.error}</p>}
   <button type="button" onClick={()=>{setPdfRequest(null);setPdfError(null);setRetry(v=>v+1)}}>{t.retry}</button>
  </div>)}
 </section>
}
