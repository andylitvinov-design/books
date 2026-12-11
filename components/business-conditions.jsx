'use client'
import {useState,useRef} from 'react'
import Link from 'next/link'
import {ORG,COPY,roles,safeAggregate,orgDelta,orgReport,validDate,safeOrgSnapshot,validateOrgSnapshot,orgQuestionnaireText} from '@/lib/app/professional-discovery.mjs'
import {downloadText} from '@/lib/app/professional-discovery-backup.mjs'
import styles from './professional-discovery.module.css'
import {BusinessEffectivenessInstruments,BusinessEffectivenessHse} from './business-effectiveness-instruments'
import {OrganizationMethodContext} from './business-effectiveness-module-tests'
const card='hh-design-card '+styles.card
function Aggregate({label,prefix,r,t,change}){
 const n=r[prefix+'n']??'',p=r[prefix+'p']??'',a=safeAggregate(n,p)
 return <fieldset className={styles.fieldset}><legend>{label}</legend>
  <label className={styles.field}>{t.validN}<input type="number" inputMode="numeric" min="0" max="999999" step="1" value={n} onChange={e=>change(prefix+'n',e.target.value)}/></label>
  <label className={styles.field}>{t.positiveN}<input type="number" inputMode="numeric" min="0" max="999999" step="1" value={p} onChange={e=>change(prefix+'p',e.target.value)}/></label>
  <p aria-live="polite">{a.status==='shown'?a.percent.toFixed(1)+'% (n='+a.total+')':a.status==='suppressed'?t.suppressed:n!==''&&p!==''?t.invalidCounts:t.none}</p>
 </fieldset>
}
export default function BusinessConditions({locale}){
 const t=COPY[locale], [rows,setRows]=useState({}),[baseDate,setBaseDate]=useState(''),[latestDate,setLatestDate]=useState(''),[confirmed,setConfirmed]=useState(false),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);const fileRef=useRef(null),fileLock=useRef(false)
 async function restoreFile(file){
  if(!file||fileLock.current)return;
  if(Object.keys(rows).length&&!window.confirm(t.orgFileReplace)){if(fileRef.current)fileRef.current.value='';return}
  fileLock.current=true;setBusy(true);setMessage('');
  try{if(file.size>100000)throw Error('SIZE');const value=JSON.parse(await file.text());if(!validateOrgSnapshot(value))throw Error('INVALID');setRows(value.rows);setBaseDate(value.baseDate);setLatestDate(value.latestDate);setConfirmed(false);setMessage(t.orgFileOk)}catch{setMessage(t.orgFileError)}finally{fileLock.current=false;setBusy(false);if(fileRef.current)fileRef.current.value=''}
 }
 function set(id,key,value){if(['bn','bp','ln','lp'].includes(key))setConfirmed(false);setRows(old=>({...old,[id]:{...old[id],[key]:value}}))}
 return <main lang={locale} data-hh-design="holistic-light" className={'hh-design-surface '+styles.page} data-business-conditions>
  <div className={styles.frame}>
   <Link className={styles.secondary} href={'/'+locale+'/my-coach/programs'} prefetch={false}>← {t.back}</Link>
   <header className={'hh-design-card '+styles.hero}><p className={styles.kicker}>Holistic House · V2</p><h1>{t.orgTitle}</h1><p>{t.orgSub}</p></header>
   <p className={styles.notice}>{t.orgPrivacy}</p>
   <section className={card}><p>{t.orgWindow}</p><p>{t.orgScale}</p><button className={styles.secondary} type="button" onClick={()=>{try{downloadText(orgQuestionnaireText(locale),'hh-work-conditions-questions-'+locale+'.txt');setMessage(t.orgFileOk)}catch{setMessage(t.orgFileError)}}}>{t.orgQuestionnaire}</button>
    <div className={styles.grid}><label className={styles.field}>{t.baseline}<input type="date" value={baseDate} onChange={e=>{setBaseDate(e.target.value);setConfirmed(false)}}/></label><label className={styles.field}>{t.latest}<input type="date" value={latestDate} onChange={e=>{setLatestDate(e.target.value);setConfirmed(false)}}/></label></div>
    <label className={styles.check}><input type="checkbox" checked={confirmed} disabled={!validDate(baseDate)||!validDate(latestDate)} onChange={e=>setConfirmed(e.target.checked)}/>{t.orgCompare}</label>
   </section>
   {ORG.map((m,i)=>{
    const r=rows[m.id]||{},change=(k,v)=>set(m.id,k,v),a=safeAggregate(r.bn,r.bp),b=safeAggregate(r.ln,r.lp),delta=orgDelta(a,b,confirmed,baseDate,latestDate)
    return <details key={m.id} className={card} data-org-indicator={m.id} open={i===0}>
     <summary><strong>{i+1}. {m.title[locale]}</strong></summary><p className={styles.prompt}>{m.question[locale]}</p>
     <div className={styles.grid}><Aggregate label={t.baseline} prefix="b" r={r} t={t} change={change}/><Aggregate label={t.latest} prefix="l" r={r} t={t} change={change}/></div>
     <p>{t.delta}: {delta===null?t.noOrgDelta:(delta>0?'+':'')+delta.toFixed(1)+' '+t.points}</p>
     <div className={styles.result}><strong>{t.action}</strong><p>{m.action[locale]}</p></div>
     <label className={styles.field}>{t.target}<input type="number" min="0" max="100" step="1" value={r.target??''} onChange={e=>change('target',e.target.value)}/></label>
     <label className={styles.field}>{t.owner}<select value={r.owner??m.role} onChange={e=>change('owner',e.target.value)}>{Object.entries(roles).map(([k,v])=><option key={k} value={k}>{v[locale]}</option>)}</select></label>
     <label className={styles.field}>{t.due}<input type="date" value={r.due??''} onChange={e=>change('due',e.target.value)}/></label>
     <label className={styles.field}>{t.status}<select value={r.status??'planned'} onChange={e=>change('status',e.target.value)}>{Object.entries(t.statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
     <OrganizationMethodContext locale={locale} orgId={m.id}/>
     <p><strong>{t.kpi}:</strong> {m.kpi[locale]} {m.kpiDirection==='lower'?'↓':'↑'}</p>
     <div className={styles.grid}><label className={styles.field}>{t.kpiBase}<input type="number" min="0" max="1000000" step="any" value={r.kb??''} onChange={e=>change('kb',e.target.value)}/></label><label className={styles.field}>{t.kpiLatest}<input type="number" min="0" max="1000000" step="any" value={r.kl??''} onChange={e=>change('kl',e.target.value)}/></label></div>
    </details>
   })}
   <BusinessEffectivenessHse locale={locale}/>
   <BusinessEffectivenessInstruments locale={locale} scope="organization"/>
   <p className={styles.notice}>{t.quality}</p>
   <button className="hh-design-primary-action" type="button" onClick={()=>{try{downloadText(orgReport(rows,locale,{baseDate,latestDate,confirmed}),'hh-work-conditions.txt');setMessage(t.orgFileOk)}catch{setMessage(t.orgFileError)}}}>{t.report}</button>
   <section className={card}><p>{t.orgFileInfo}</p><button type="button" className={styles.secondary} disabled={busy} onClick={()=>{try{downloadText(JSON.stringify(safeOrgSnapshot(rows,baseDate,latestDate),null,2),'hh-work-conditions-v2.json','application/json');setMessage(t.orgFileOk)}catch{setMessage(t.orgFileError)}}}>{t.orgSave}</button><label className={styles.field}>{t.orgOpen}<input type="file" ref={fileRef} disabled={busy} accept=".json,application/json" onChange={e=>void restoreFile(e.target.files?.[0])}/></label></section>
   {message&&<p role="status">{message}</p>}
  </div>
 </main>
}
