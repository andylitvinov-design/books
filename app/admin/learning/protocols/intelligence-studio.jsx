'use client'
import {useState} from 'react'
import {kinds,locales,topics,traditions,personas,stages,programs,attributions,rights,statuses} from '@/lib/coaching/hh-coach-intelligence.mjs'

function emptyEntry(kind){
 return {id:'hh_'+crypto.randomUUID().replaceAll('-',''),kind,title:{en:'',ru:'',es:''},text:{en:'',ru:'',es:''},topics:['coaching'],traditions:[],personas:[],stages:['rehearsal'],programs:['anti-stress','clarity','acquaintance'],attribution:'hh_original',author:'Holistic House',work:'',section:'',source:'',rights:'unreviewed',status:'draft',publicApproved:false}
}
export default function IntelligenceStudio({record,api,endpoint,onRefresh,onBusy}){
 const template=record.draft?.payload||record.published
 const [kind,setKind]=useState('quotes'),[entry,setEntry]=useState(null),[locale,setLocale]=useState('en')
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[checked,setChecked]=useState(false),[publishChecked,setPublishChecked]=useState(false),[rollback,setRollback]=useState('')
 const rows=template.fields.map(f=>f.intelligence)
 const choose=value=>{setEntry(value?structuredClone(value):null);setChecked(false);setPublishChecked(false);setError('')}
 const change=(key,value)=>{setEntry(prev=>({...prev,[key]:value,status:'draft',publicApproved:false}));setChecked(false);setPublishChecked(false)}
 const list=(key,values)=><label>{key}<select multiple disabled={busy} value={entry[key]} onChange={e=>change(key,Array.from(e.target.selectedOptions,o=>o.value))}>{values.map(v=><option key={v} value={v}>{v}</option>)}</select></label>
 async function act(action,extra={}){
  if(busy)return
  setBusy(true);onBusy(true);setError('')
  try{
   await api(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:template.sessionId,releaseId:template.releaseId,action,expectedHeadRevision:record.head.revision,expectedDraftRevision:record.draft?.revision||0,...extra})})
   onRefresh()
  }catch(e){setError(e.message)}
  finally{setBusy(false);onBusy(false)}
 }
 return <section>
  <h2>HH Coach Intelligence Library</h2>
  <p>Published revision {record.head.revision} · {rows.length} entries · {rows.filter(e=>e.status==='approved').length} reviewed · {rows.filter(e=>e.publicApproved).length} public-provider eligible in this {record.draft?'draft':'published version'}.</p>
  <p>Do not enter client data or confidential material in a public-provider entry. Review source, translation, rights and all three languages before approval. Draft and retired entries are never retrieved.</p>
  {error&&<p role="alert">{error}</p>}
  <label>Library <select value={kind} disabled={busy} onChange={e=>{setKind(e.target.value);choose(null)}}>{kinds.map(k=><option key={k} value={k}>{k} ({rows.filter(e=>e.kind===k).length})</option>)}</select></label>
  <label>Entry <select disabled={busy} value={entry?.id||''} onChange={e=>choose(rows.find(r=>r.id===e.target.value))}><option value="">Choose an entry</option>{rows.filter(e=>e.kind===kind).map(e=><option key={e.id} value={e.id}>{e.title[locale]} · {e.status} · {e.id}</option>)}{entry&&!rows.some(e=>e.id===entry.id)&&<option value={entry.id}>New entry</option>}</select></label>
  <button disabled={busy||rows.length>=300} onClick={()=>choose(emptyEntry(kind))}>Add entry</button>
  {entry&&<fieldset disabled={busy}>
   <legend>{entry.id}</legend>
   <label>Language <select value={locale} onChange={e=>setLocale(e.target.value)}>{locales.map(l=><option key={l}>{l}</option>)}</select></label>
   <label>Title <input maxLength={160} value={entry.title[locale]} onChange={e=>change('title',{...entry.title,[locale]:e.target.value})}/></label>
   <label>Content <textarea maxLength={1000} value={entry.text[locale]} onChange={e=>change('text',{...entry.text,[locale]:e.target.value})}/></label>
   {list('topics',topics)}{list('traditions',traditions)}{list('personas',personas)}{list('stages',stages)}{list('programs',programs)}
   {['author','work','section','source'].map(key=><label key={key}>{key}<input maxLength={{author:160,work:200,section:100,source:400}[key]} value={entry[key]} onChange={e=>change(key,e.target.value)}/></label>)}
   <label>Attribution <select value={entry.attribution} onChange={e=>change('attribution',e.target.value)}>{attributions.map(a=><option key={a}>{a}</option>)}</select></label>
   <label>Rights <select value={entry.rights} onChange={e=>change('rights',e.target.value)}>{rights.map(a=><option key={a}>{a}</option>)}</select></label>
   <label>Review status <select value={entry.status} onChange={e=>{setEntry({...entry,status:e.target.value,publicApproved:false});setChecked(false);setPublishChecked(false)}}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
   <label><input type="checkbox" checked={checked} disabled={entry.status!=='approved'} onChange={e=>{setChecked(e.target.checked);setEntry({...entry,publicApproved:e.target.checked})}}/> I reviewed all translations, source and rights, and approve this entry for public sharing with Google Gemini.</label>
   <button disabled={entry.publicApproved&&!checked} onClick={()=>act('save',{entry,publicProviderApproved:checked})}>Save entry draft</button>
  </fieldset>}
  <h3>Publication</h3>
  <p>Publishing activates only reviewed, explicitly public-approved entries in the eligible native rehearsal. It does not activate voice or allow private client data.</p>
  <label><input type="checkbox" checked={publishChecked} onChange={e=>setPublishChecked(e.target.checked)} disabled={busy}/> I reviewed the saved catalogue revision and its public-provider approvals.</label>
  <button disabled={busy||!record.draft||!publishChecked} onClick={()=>act('publish',{publicProviderApproved:true})}>Publish saved catalogue</button>{' '}
  <button disabled={busy||!record.draft} onClick={()=>act('discard')}>Discard saved draft</button>
  {record.audit.length>0&&<><h3>Revision history</h3><ol>{record.audit.map(a=><li key={a.revision}>{a.operation} · {a.version} · {a.created_at}</li>)}</ol><label>Restore <select disabled={busy||!!record.draft} value={rollback} onChange={e=>{setRollback(e.target.value);setPublishChecked(false)}}><option value="">Choose previous version</option>{[...new Set(record.audit.map(a=>a.previous_version))].filter(v=>v!==record.head.version).map(v=><option key={v}>{v}</option>)}</select></label><button disabled={busy||!!record.draft||!rollback||!publishChecked} onClick={()=>act('rollback',{version:rollback,publicProviderApproved:true})}>Restore version</button></>}
 </section>
}
