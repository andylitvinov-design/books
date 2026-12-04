'use client'
import {useEffect,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {deepAntiStressCopy,deepPassportSession} from '@/lib/coaching/deep-anti-stress-product.mjs'
import AntiStressResult from '../anti-stress-result'

export default function DeepAntiStressPassport({accountId,locale,run}){
 const t=deepAntiStressCopy(locale)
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
     rows.push({day,result})
    }catch{if(!active||c.signal.aborted)return;rows.push({day,error:true})}
   }
   if(active&&!c.signal.aborted)setState({key,rows})
  }
  void load()
  return()=>{active=false;c.abort()}
 },[expanded,key,retry,accountId,locale,run])
 const rows=state?.key===key?state.rows:null
 return <section data-deep-antistress-passport>
  <h4>{t.passport}</h4><p>{t.passportIntro}</p>
  <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?t.close:t.open}</button>
  {expanded&&(!rows?<p role="status">{t.loading}</p>:<div>
   {rows.map(({day,result,error},i)=><section key={day.protocolId}><h4>{t.sessions[i].title}</h4>
    {error?<p role="alert">{t.error}</p>:result?<AntiStressResult result={result} locale={locale}/>:<p>{t.missing}</p>}
   </section>)}
   <button type="button" onClick={()=>setRetry(v=>v+1)}>{t.retry}</button>
  </div>)}
 </section>
}
