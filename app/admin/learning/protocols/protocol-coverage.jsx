'use client'
import LaunchCheck from './launch-check'
import {useRef,useState,useEffect} from 'react'

const statusLabels={
 'compatible':'Compatible published schema','previous-schema':'Previous compatible schema · review','missing-head':'Missing published template',
 'invalid-head':'Invalid published template','identity-mismatch':'Session / release / version mismatch',
 'incompatible-schema':'Incompatible schema','draft-not-admitted':'Draft only · not admitted','unexpected-draft-head':'Unexpected published draft · investigate',
 'historical-head':'Historical published scope','unknown-head':'Unknown published scope','catalog-review-separate':'Editable catalogue · separate review'
}
export default function ProtocolCoverage({catalog=[]}={}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(false),[all,setAll]=useState(false),[locale,setLocale]=useState('en')
 const active=useRef(null)
 useEffect(()=>()=>{active.current?.abort();active.current=null},[])
 async function run(){
  if(active.current)return
  const c=new AbortController();active.current=c;setBusy(true);setError(false);setData(null)
  try{
   const res=await fetch('/admin/api/learning/protocols?coverage=1',{cache:'no-store',credentials:'same-origin',signal:c.signal})
   if(!res.ok)throw Error('COVERAGE_UNAVAILABLE')
   const body=await res.json()
   if(!Array.isArray(body.coverage?.rows)||!body.coverage?.summary)throw Error('COVERAGE_UNAVAILABLE')
   if(!c.signal.aborted)setData(body.coverage)
  }catch{if(!c.signal.aborted)setError(true)}
  finally{if(active.current===c){active.current=null;setBusy(false)}}
 }
 const rows=data?.rows.filter(r=>all||r.status!=='compatible')||[]
 return <section aria-labelledby="protocol-coverage" data-protocol-coverage>
  <h2>Запуск сценариев My Coach</h2>
  <p>Нажмите «Check protocol coverage», чтобы сверить сценарии с базой и выбрать коуча.</p>
  {data && <LaunchCheck catalog={catalog} rows={data.rows}/>}
  <h2 id="protocol-coverage">Protocol coverage · published registry audit</h2>
  <p>Read-only comparison of actual published heads and authored session templates, including unadmitted draft templates. This checks template structure and presence of EN/RU/ES copy, not live speech quality, access, translation accuracy or client session persistence. New course templates are authoring candidates only; Inner Power displays the Mira example, not an approved binding for every coach. Self-paced assessment activities are tracked in their own assessment/workbook registry.</p>
  <button type="button" onClick={run} disabled={busy}>{busy?'Checking…':'Check protocol coverage'}</button>
  {error&&<p role="alert">Coverage could not be verified. No successful result is assumed.</p>}
  {data&&<>
   <label>Draft content language <select value={locale} onChange={e=>setLocale(e.target.value)}>{['en','ru','es'].map(l=><option key={l} value={l}>{l.toUpperCase()}</option>)}</select></label>
   <p role="status">{data.rows.length} scoped entries. {Object.entries(data.summary).map(([s,n])=>statusLabels[s]+': '+n).join(' · ')}</p>
   <label><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/> Show compatible templates as well</label>
   {rows.length===0&&<p>No exceptions in this structural audit.</p>}
   <ul>{rows.map(r=><li key={JSON.stringify([r.sessionId,r.releaseId])}>
    <strong>{r.sessionId}</strong>{r.releaseId?' · '+r.releaseId:''} — {statusLabels[r.status]}
    <p>{[r.programId,r.variant,r.coachId,r.guide,r.durationSeconds?String(r.durationSeconds/60)+' min':null].filter(Boolean).join(' · ')}</p>
    <p>Authored: {r.sourceVersion??'—'} · Published: {r.publishedVersion??'—'}{r.publishedSchema?' · Schema: '+r.publishedSchema:''}</p>
    {r.fields!==null&&<details><summary>{r.stages} stages · {r.fields} fields · {r.locales.join('/').toUpperCase()} source copy</summary>
     <p>Stage IDs: {r.stageIds.join(', ')}</p><p>Field IDs: {r.fieldIds.join(', ')}</p>
     {r.draftStages?.map(stage=><section key={stage.id} lang={locale}><h4>{stage.label[locale]}{stage.from!==null?' · '+stage.from+'–'+stage.to+' s':''}</h4>
      <ul>{r.draftFields.filter(field=>field.stageId===stage.id).map(field=><li key={field.id}><b>{field.label[locale]}</b> · {field.kind} · {field.id}<p>{field.question[locale]}</p>{field.requiresConsent&&<small>Requires: {field.requiresConsent}</small>}{field.min!==null&&<p>{field.min}–{field.max}{field.optional?' · Optional':''}{field.pairedWith?' · Paired with '+field.pairedWith:''}</p>}{field.ratingTarget&&<p>Target: {field.ratingTarget}</p>}{field.choices&&<p>{field.choices.join(' / ')}</p>}{field.additionalQuestions.map(q=><p key={q.id}>{q.text[locale]}</p>)}</li>)}</ul>
     </section>)}
    </details>}
   </li>)}</ul>
  </>}
 </section>
}
