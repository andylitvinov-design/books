'use client'
import { useEffect, useRef, useState } from 'react'
import styles from '../learning.module.css'
import editor from './protocol-studio.module.css'
import IntelligenceStudio from './intelligence-studio'
import {isScope as isIntelligenceScope} from '@/lib/coaching/hh-coach-intelligence.mjs'
import {isPublicMethodologyScope} from '@/lib/coaching/hh-public-methodology.mjs'
const endpoint='/admin/api/learning/protocols'
const languages=['en','ru','es']
async function api(url,options={}){
  const response=await fetch(url,{credentials:'same-origin',cache:'no-store',...options})
  const body=await response.json()
  if(!response.ok)throw Error(body.error || 'REQUEST_FAILED')
  return body
}

function FieldsPreview({template,locale}){
  return template.stages.map(stage=><div key={stage.id}><h3>{stage.label[locale]}</h3>
    <ul>{template.fields.filter(f=>f.stageId===stage.id).map(f=><li key={f.id}>
      {f.label[locale]} — {f.question[locale]}{f.additionalQuestions?.length>0&&
      <ul>{f.additionalQuestions.map(q=><li key={q.id}>{q.text[locale]}</li>)}</ul>}
    </li>)}</ul></div>)
}
function TemplatePreview({template,locale}){
  return <>{template.sessionPrompt&&<section><h3>Session prompt · {template.sessionPrompt.version}</h3><p style={{whiteSpace:'pre-wrap'}}>{template.sessionPrompt.body[locale]}</p></section>}<FieldsPreview template={template} locale={locale}/></>
}
function SavedVersions({record,locale}){
  const [selection,setSelection]=useState(''),[snapshot,setSnapshot]=useState(null),[error,setError]=useState('')
  useEffect(()=>{
    const c=new AbortController()
    setSnapshot(null);setError('')
    if(selection){
      const {sessionId}=record.published
      const [releaseId,version]=JSON.parse(selection)
      api(endpoint+'?'+new URLSearchParams({sessionId,releaseId,version}),{signal:c.signal})
        .then(result=>{if(!c.signal.aborted)setSnapshot(result.template)})
        .catch(e=>{if(!c.signal.aborted)setError(e.message)})
    }
    return ()=>c.abort()
  },[record,selection])
  return <details><summary>Browse published versions</summary>
    <label>Read version <select value={selection} onChange={e=>setSelection(e.target.value)}>
      <option value="">Choose a version</option>{record.versions.map(({release_id,version})=>{
        const key=JSON.stringify([release_id,version])
        return <option key={key} value={key}>{release_id ? release_id+' · ' : ''}{version}</option>
      })}
    </select></label>{error&&<p role="alert">{error}</p>}
    {snapshot&&JSON.stringify([snapshot.releaseId,snapshot.templateVersion])===selection&&<TemplatePreview template={snapshot} locale={locale}/>}
  </details>
}

export default function ProtocolStudio(){
  const [heads,setHeads]=useState(null),[session,setSession]=useState(''),[locale,setLocale]=useState('en')
  const [record,setRecord]=useState(null),[edits,setEdits]=useState({}),[preview,setPreview]=useState(null)
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0)
  const [rollback,setRollback]=useState(''),[publicApproved,setPublicApproved]=useState(false)
  const [promptTab,setPromptTab]=useState('prompt')
  const generation=useRef(0)
  useEffect(()=>{
    const c=new AbortController()
    api(endpoint,{signal:c.signal}).then(({heads})=>{
      if(c.signal.aborted)return
      setHeads(heads)
      if(heads.length)setSession(s=>s||JSON.stringify([heads[0].session_id,heads[0].release_id]))
    }).catch(e=>{if(!c.signal.aborted)setError(e.message)})
    return ()=>c.abort()
  },[refresh])
  useEffect(()=>{
    const c=new AbortController()
    const token=++generation.current
    setRecord(null);setEdits({});setPreview(null);setError('');setRollback('');setPublicApproved(false);setPromptTab('prompt')
    if(session){
      const [sessionId,releaseId]=JSON.parse(session)
      api(endpoint+'?'+new URLSearchParams({sessionId,releaseId}),{signal:c.signal})
        .then(data=>{if(!c.signal.aborted&&token===generation.current)setRecord(data)})
        .catch(e=>{if(!c.signal.aborted)setError(e.message)})
    }
    return ()=>{c.abort();generation.current++}
  },[session,refresh])
  const template=record?.draft?.payload||record?.published
  const publicMethodology=isPublicMethodologyScope(template?.sessionId,template?.releaseId)
  const intelligence=isIntelligenceScope(template?.sessionId,template?.releaseId)
  const sessionPrompt=template?.sessionPrompt
  const promptText=sessionPrompt?(edits[['sessionPrompt','sessionPrompt','body',locale].join('/')]?.text??sessionPrompt.body[locale]):''
  function input(collection,row,property){
    const key=[collection,row.id,property,locale].join('/')
    return <label key={property} style={{display:'grid',gap:4}}>{publicMethodology&&property==='question'?'Public methodology guidance':property}
      <textarea disabled={busy} maxLength={collection==='sessionPrompt'?2000:4096} value={edits[key]?.text??row[property][locale]}
        onChange={e=>{setPreview(null);setPublicApproved(false);setEdits({...edits,[key]:{collection,id:row.id,property,locale,text:e.target.value}})}}/>
    </label>
  }
  async function act(action){
    if(busy||!record)return
    const token=generation.current
    setBusy(true);setError('')
    try{
      const [sessionId,releaseId]=JSON.parse(session)
      const data=await api(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({sessionId,releaseId,action,expectedHeadRevision:record.head.revision,
          expectedDraftRevision:record.draft?.revision||0,edits:Object.values(edits),version:rollback,publicProviderApproved:publicMethodology&&publicApproved})})
      if(token!==generation.current)return
      if(action==='preview'){setPreview(data.preview);setPublicApproved(false)}
      else setRefresh(n=>n+1)
    }catch(e){if(token===generation.current)setError(e.message)}
    finally{if(token===generation.current)setBusy(false)}
  }
  return <section className={[styles.section,editor.studio].join(' ')}>
    {error&&<p role="alert">{error} <button onClick={()=>setRefresh(n=>n+1)}>Reload saved revision</button></p>}
    {heads===null&&!error&&<p role="status">Loading sessions…</p>}
    {heads?.length===0&&<p>No published templates.</p>}
    {heads?.length>0&&<label>Session and release <select disabled={busy} value={session} onChange={e=>setSession(e.target.value)}>
      {heads.map(h=><option key={JSON.stringify([h.session_id,h.release_id])} value={JSON.stringify([h.session_id,h.release_id])}>
        {h.session_id} {h.release_id}</option>)}</select></label>}
    {template&&intelligence&&<IntelligenceStudio key={record.head.revision+':'+(record.draft?.revision||0)} record={record} api={api} endpoint={endpoint} onRefresh={()=>setRefresh(n=>n+1)} onBusy={setBusy}/>}
    {template&&!intelligence&&<>
      <p>Published <strong>{record.head.version}</strong> · Draft revision {record.draft?.revision||0}</p>
      <label>Content language <select value={locale} onChange={e=>setLocale(e.target.value)}>{languages.map(l=><option key={l}>{l}</option>)}</select></label>
      {publicMethodology&&<section><h2>Methodology Studio · public knowledge</h2><p>Only nonconfidential, nonclinical, publicly shareable fictional examples. No names, client data, private methods or medical advice. Published guidance can be sent to the unpaid Google service. Maximum 1000 characters per guidance and 160 per label, in all three languages.</p><label><input type="checkbox" checked={publicApproved} onChange={e=>setPublicApproved(e.target.checked)} disabled={busy}/> I approve this version for public sharing with Google Gemini.</label></section>}
      {sessionPrompt&&<section data-session-prompt-studio>
        <nav aria-label="Session definition">{[['scenario','Scenario'],['prompt','Session prompt'],['protocol','Protocol']].map(([id,label])=><button key={id} type="button" aria-pressed={promptTab===id} onClick={()=>setPromptTab(id)}>{label}</button>)}</nav>
        {promptTab==='scenario'&&<><h2>Scenario · {template.scenarioRef.version}</h2><p>{template.timing.minMinutes}–{template.timing.maxMinutes} min · advisory</p><ol>{template.stages.map(stage=><li key={stage.id}><strong>{stage.label[locale]}</strong><p>{template.scenario.transitions[stage.id]}</p></li>)}</ol></>}
        {promptTab==='prompt'&&<><h2>Session prompt · {sessionPrompt.version}</h2><p>Independent from coach personality and protocol. Publish affects new attempts only; existing attempts retain their pin.</p>{input('sessionPrompt',{id:'sessionPrompt',body:sessionPrompt.body},'body')}<p>{Array.from(promptText).length} / 1300 target characters · 2000 editorial maximum</p></>}
        {promptTab==='protocol'&&<><h2>Canonical protocol</h2><p>Question anchors are read-only until the recorder supports versioned attribution.</p><FieldsPreview template={template} locale={locale}/></>}
      </section>}
      {!sessionPrompt&&template.stages.map(stage=><details key={stage.id}><summary>{stage.label[locale]}</summary>
        {input('stages',stage,'label')}
        {template.fields.filter(f=>f.stageId===stage.id).map(field=><fieldset key={field.id}>
          <legend>{field.id}</legend>{input('fields',field,'label')}{input('fields',field,'question')}
          {field.additionalQuestions?.map(q=><div key={q.id}>{q.id}{input('alternates',q,'text')}</div>)}
        </fieldset>)}
      </details>)}
      <p><button disabled={busy||!Object.keys(edits).length} onClick={()=>act('save')}>Save draft</button>{' '}
        {record.draft&&<button disabled={busy} onClick={()=>act('discard')}>Discard saved draft</button>}{' '}
        <button disabled={busy} onClick={()=>act('preview')}>Validate and preview</button>{' '}
        <button disabled={busy||!preview||!record.draft||!!Object.keys(edits).length||(publicMethodology&&!publicApproved)} onClick={()=>act('publish')}>Publish saved draft</button></p>
      {preview&&<section><h2>Preview · {locale}</h2><TemplatePreview template={preview} locale={locale}/></section>}
      <SavedVersions key={template.sessionId+template.releaseId+record.head.revision} record={record} locale={locale}/>
      {record.audit.length>0&&<><h2>Publication history</h2><ol>{record.audit.map(a=><li key={a.revision}>{a.operation} · {a.version} · {a.created_at}</li>)}</ol>
        <label>Restore version <select disabled={busy||!!record.draft} value={rollback} onChange={e=>{setRollback(e.target.value);setPublicApproved(false)}}>
          <option value="">Choose a version</option>{[...new Set(record.audit.map(a=>a.previous_version))].filter(v=>v!==record.head.version).map(v=><option key={v}>{v}</option>)}
        </select></label>{' '}<button disabled={busy||!!record.draft||!rollback||(publicMethodology&&!publicApproved)} onClick={()=>act('rollback')}>Restore selected version</button></>}
    </>}
  </section>
}
