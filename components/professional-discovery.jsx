'use client'
import {useState,useRef,useEffect} from 'react'
import Link from 'next/link'
import {METRICS,MODULES,COPY,BARRIERS,ACTIONS,CHECKINS,blankState,localDate,addWave,updateWave,recordStep,recordCheckin,toggleFocus,setGoal,steps,moduleProgress,frequency,compareFrequency,compareCheckin,planFor,personalReport,selectedActions} from '@/lib/app/professional-discovery.mjs'
import {encryptBackup,decryptBackup,downloadText} from '@/lib/app/professional-discovery-backup.mjs'
import styles from './professional-discovery.module.css'
import {BusinessEffectivenessInstruments} from './business-effectiveness-instruments'
import {ModulePracticeTests} from './business-effectiveness-module-tests'
const metricById=Object.fromEntries(METRICS.map(m=>[m.id,m]))
const nums=(n)=>Array.from({length:n+1},(_,i)=>i)
const primary='hh-design-primary-action'
const card='hh-design-card '+styles.card

function Measurement({metric,value,t,lang,onSave}){
 const [eligible,setEligible]=useState(value?.status==='measured'?String(value.eligible):'')
 const [count,setCount]=useState(value?.status==='measured'?String(value.count):'')
 return <>
  <p className={styles.prompt}>{metric.question[lang]}</p><p>{t.period}</p>
  <label className={styles.field}>{t.applicable}<select value={eligible} onChange={e=>{setEligible(e.target.value);setCount('')}}><option value="">{t.choose}</option>{nums(5).slice(1).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
  <label className={styles.field}>{t.count}<select value={count} disabled={!eligible} onChange={e=>setCount(e.target.value)}><option value="">{t.choose}</option>{eligible&&nums(Number(eligible)).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
  <button type="button" className={primary} disabled={!eligible||count===''} onClick={()=>onSave({status:'measured',eligible:Number(eligible),count:Number(count)})}>{t.saveNext}</button>
  <div className={styles.actions}>{['na','unknown','skip'].map(s=><button className={styles.secondary} type="button" key={s} onClick={()=>onSave({status:s})}>{t[s]}</button>)}</div>
 </>
}
function Entry({metric,w,t,lang,older,confirmed,focus,onFocus}){
 const m=w.entries[metric.id]?.measurement,v=frequency(metric,m),change=compareFrequency(metric,older,w,confirmed)
 const actions=selectedActions(w,metric.id,lang)
 return <article className={styles.result} data-be-indicator={metric.id}>
  <h3>{metric.title[lang]}</h3>
  <p><strong>{v?v.count+'/'+v.eligible:m?t[m.status]:t.none}</strong> · {t[metric.direction==='negative'?'lower':'higher']}</p>
  {v&&<><progress max={v.eligible} value={v.count} aria-label={t.frequency}/>{metric.direction==='negative'&&<p>{t.favorable}: {v.favorable}/{v.eligible}</p>}{v.band&&<p>{t[v.band]}</p>}{v.descriptive&&<small>{t.descriptive}</small>}</>}
  {change&&<p>{t.delta}: {change.delta>0?'+':''}{change.delta.toFixed(1)} {t.points}</p>}
  {actions.length>0&&<><div>{actions.map(a=><p key={a}>{a}</p>)}</div><button type="button" className={styles.secondary} aria-pressed={focus} onClick={onFocus} disabled={!focus&&w.focus.length>=2}>{focus?t.unfocus:t.focus}</button></>}
 </article>
}
export default function ProfessionalDiscovery({locale,initialState=null,account=null,accountStorageAvailable=false}){
 const t=COPY[locale]
 const [state,setState]=useState(()=>initialState||blankState())
 const [date,setDate]=useState(()=>initialState?.waves.at(-1)?.date||'')
 const [newDate,setNewDate]=useState('')
 const [active,setActive]=useState(null)
 const [step,setStep]=useState(0)
 const [compareDate,setCompareDate]=useState('')
 const [confirmed,setConfirmed]=useState(false)
 const [message,setMessage]=useState('')
 const [pass,setPass]=useState('')
 const [confirmPass,setConfirmPass]=useState('')
 const [file,setFile]=useState(null)
 const [busy,setBusy]=useState(false)
 const heading=useRef(null),fileRef=useRef(null),backupLock=useRef(false)
 const wave=state.waves.find(w=>w.date===date)
 const older=state.waves.find(w=>w.date===compareDate&&w.date<date)
 const module=MODULES.find(m=>m.id===active)
 const allSteps=module?steps(module):[]
 const current=wave&&module?allSteps[step]:null
 const metric=current?metricById[current.id]:null
 const passport=Boolean(wave&&module&&!current)
 useEffect(()=>{heading.current?.focus()},[active,step])
 function chooseDate(d){setDate(d);setActive(null);setStep(0);setCompareDate('');setConfirmed(false);setMessage('')}
 function create(){
  const d=newDate||localDate(),next=addWave(state,d)
  if(!next){setMessage(state.waves.length>=52?t.maxWaves:t.invalidDate);return}
  setState(next);chooseDate(d);setNewDate('')
 }
 function open(m){if(!wave)return;const p=moduleProgress(m,wave);setActive(m.id);setStep(p.first===-1?p.total:p.first)}
 function save(value){if(!current||!wave)return;setState(s=>updateWave(s,date,w=>recordStep(w,current.id,current.key,value)));setStep(i=>Math.min(i+1,allSteps.length))}
 function focus(id){setState(s=>updateWave(s,date,w=>toggleFocus(w,id)))}
 function clearSecrets(){setPass('');setConfirmPass('');setFile(null);if(fileRef.current)fileRef.current.value=''}
 async function backup(restore){
  if(backupLock.current||pass.length<12||pass.length>256||(!restore&&pass!==confirmPass)||restore&&(!file||file.size>400000))return
  if(restore&&state.waves.length&&!window.confirm(t.backupInfo))return
  backupLock.current=true;setBusy(true);setMessage('')
  try{
   if(restore){const recovered=await decryptBackup(await file.text(),pass);setState(recovered);chooseDate(recovered.waves.at(-1)?.date||'')}
   else downloadText(await encryptBackup(state,pass),'hh-work-private-v2.json','application/json')
   clearSecrets();setMessage(t.backupOk)
  }catch{setMessage(t.backupError)}finally{backupLock.current=false;setBusy(false)}
 }
 return <main lang={locale} className={'hh-design-surface '+styles.page} data-hh-design="holistic-light" data-professional-discovery data-course-version="2">
  <div className={styles.frame}>
   <Link className={styles.secondary} href={'/'+locale+'/my-coach/programs'} prefetch={false}>← {t.back}</Link>
   <header className={'hh-design-card '+styles.hero}><p className={styles.kicker}>Holistic House · V2</p><h1>{t.title}</h1><p>{t.sub}</p><p className={styles.info}>{t.intro}</p></header>
   <p className={styles.notice}>{account?t.accountPrivacy:t.privacy}</p>
   {!account&&accountStorageAvailable&&<Link className={styles.secondary} href={'/'+locale+'/app/daybook/professional-discovery'} prefetch={false}>{t.accountOpen}</Link>}
   {account&&<section className={card} data-be-account-storage><button type="button" className={primary} disabled={account.busy||account.blocked} onClick={()=>void account.save(state)}>{account.busy?t.busy:t.accountSave}</button><div className={styles.actions}><button type="button" className={styles.secondary} disabled={account.busy} onClick={()=>{if(window.confirm(t.accountReloadConfirm))void account.reload()}}>{t.accountReload}</button><button type="button" className={styles.secondary} disabled={account.busy||account.blocked} onClick={()=>{if(window.confirm(t.accountDeleteConfirm))void account.remove()}}>{t.accountRemove}</button></div>{account.message&&<p role="status">{account.message}</p>}</section>}
   <section className={card} aria-label={t.selectWave}>
    <h2>{t.selectWave}</h2>
    {state.waves.length>0&&<label className={styles.field}>{t.wave}<select value={date} onChange={e=>chooseDate(e.target.value)}>{state.waves.map(w=><option key={w.date} value={w.date}>{w.date}</option>)}</select></label>}
    <label className={styles.field}>{t.newWave} · {t.date}<input type="date" value={newDate} onChange={e=>setNewDate(e.target.value)}/></label>
    <button type="button" className={primary} onClick={create} disabled={busy||state.waves.length>=52}>{t.add}</button>
    {message&&<p role="status">{message}</p>}
   </section>
   {wave&&<>
    {active===null?<><section aria-labelledby="be-modules"><h2 id="be-modules" tabIndex={-1} ref={heading}>{t.modules}</h2><div className={styles.grid}>
      {MODULES.map(m=>{const p=moduleProgress(m,wave);return <article key={m.id} className={card} data-pd-module={m.id}>
       <p className={styles.kicker}>{m.id.toUpperCase()} · {p.reviewed}/{p.total}</p><h3>{m.title[locale]}</h3>
       <ul className={styles.topics}>{m.metricIds.map(id=><li key={id}>{metricById[id].title[locale]}</li>)}</ul>
       <progress max={p.total} value={p.reviewed} aria-label={t.progress}/>
       <button type="button" className={primary} onClick={()=>open(m)}>{p.first===-1?t.passport:p.reviewed?t.resume:t.open}</button>
       <ModulePracticeTests locale={locale} metricIds={m.metricIds}/>
      </article>})}</div></section>
      <section className={card}><h2>{t.checkin}</h2><p>{t.checkinTime}</p>{CHECKINS.map(c=><label key={c.id} className={styles.field}>{c.title[locale]}<small>{c.anchor[locale]}</small><select value={wave.checkins[c.id]??''} onChange={e=>{const v=e.target.value;setState(s=>updateWave(s,date,w=>recordCheckin(w,c.id,v==='skip'?'skip':Number(v))))}}><option value="" disabled>{t.choose}</option><option value="skip">{t.skip}</option>{nums(10).map(n=><option key={n} value={n}>{n}</option>)}</select></label>)}</section>
    </>:<section className={card} data-pd-active={active}>
     <button className={styles.secondary} type="button" onClick={()=>setActive(null)}>← {t.modules}</button>
     <p className={styles.kicker}>{module.title[locale]} · {moduleProgress(module,wave).reviewed}/12</p>
     <progress max={12} value={moduleProgress(module,wave).reviewed} aria-label={t.progress}/>
     {current?<><p className={styles.kicker}>{Math.floor(step/3)+1}/4 · {step%3+1}/3</p><h2 ref={heading} tabIndex={-1}>{metric.title[locale]}</h2>
      {current.key==='measurement'?<Measurement key={date+metric.id} metric={metric} value={wave.entries[metric.id]?.measurement} t={t} lang={locale} onSave={save}/>:current.key==='barrier'?<>
       <p className={styles.prompt}>{metric.reflection[locale]}</p><p>{t.barrier}</p>
       {Object.entries(BARRIERS).map(([k,v])=><button key={k} type="button" className={'hh-design-option '+styles.option} onClick={()=>save(k)} aria-pressed={wave.entries[metric.id]?.barrier===k}>{v[locale]}</button>)}
      </>:<>
       <p>{t.action}</p><div className={styles.result}><strong>{t.employee}</strong><p>{metric.employee[locale]}</p></div><div className={styles.result}><strong>{t.employer}</strong><p>{metric.organization[locale]}</p></div>
       {Object.entries(ACTIONS).map(([k,v])=><button key={k} type="button" className={'hh-design-option '+styles.option} onClick={()=>save(k)} aria-pressed={wave.entries[metric.id]?.action===k}>{v[locale]}</button>)}
      </>}
      {current.key==='action'&&<ModulePracticeTests locale={locale} metricIds={[metric.id]}/>}
      {step>0&&<button type="button" className={styles.secondary} onClick={()=>setStep(i=>i-1)}>{t.backStep}</button>}
     </>:passport&&<>
      <h2 ref={heading} tabIndex={-1}>{module.passport[locale]}</h2><p>{t.focusLimit}</p>
      {module.metricIds.map(id=><Entry key={id} metric={metricById[id]} w={wave} t={t} lang={locale} older={older} confirmed={confirmed} focus={wave.focus.includes(id)} onFocus={()=>focus(id)}/>)}
      <ModulePracticeTests locale={locale} metricIds={module.metricIds} includeHeld/>
      {moduleProgress(module,wave).first!==-1&&<button className={primary} type="button" onClick={()=>setStep(moduleProgress(module,wave).first)}>{t.resume}</button>}
      <button className={styles.secondary} type="button" onClick={()=>setStep(11)}>{t.backStep}</button>
     </>}
    </section>}
    <section className={card}><h2>{t.repeat}</h2><p>{t.comparisonNote}</p><label className={styles.field}>{t.compare}<select value={compareDate} onChange={e=>{setCompareDate(e.target.value);setConfirmed(false)}}><option value="">{t.noCompare}</option>{state.waves.filter(w=>w.date<date).map(w=><option key={w.date} value={w.date}>{w.date}</option>)}</select></label>
     {older&&<label className={styles.check}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{t.confirmCompare}</label>}
     {older&&confirmed&&CHECKINS.map(c=>{const d=compareCheckin(c,older,wave,confirmed);return d?<p key={c.id}>{c.title[locale]}: {d.delta>0?'+':''}{d.delta}/10</p>:null})}
    </section>
    {active===null&&<section className={card}><h2>{t.overview}</h2><p>{t.focusLimit}</p>{METRICS.map(m=><Entry key={m.id} metric={m} w={wave} t={t} lang={locale} older={older} confirmed={confirmed} focus={wave.focus.includes(m.id)} onFocus={()=>focus(m.id)}/>)}</section>}
    <section className={card}><h2>{t.plan}</h2>{wave.focus.length===0&&<p>{t.focusLimit}</p>}{wave.focus.map(id=>{const p=planFor(wave,id,locale);return p&&<article className={styles.result} key={id}><h3>{p.title}</h3>{p.actions.map(a=><p key={a}>{a}</p>)}{p.baseline&&p.baseline.eligible>=3&&<label className={styles.field}>{t.goal} ({t[metricById[id].direction==='negative'?'lower':'higher']})<select value={p.target?.count??''} onChange={e=>{const val=e.target.value;setState(s=>updateWave(s,date,w=>setGoal(w,id,val===''?null:Number(val))))}}><option value=''>{t.goalNone}</option>{nums(p.baseline.eligible).map(n=><option key={n} value={n}>{n}/{p.baseline.eligible}</option>)}</select></label>}<p>{t.repeat}: {p.reviewDate}</p><ol>{p.days.map((d,i)=><li key={i}>{d}</li>)}</ol></article>})}
     {wave.focus.length>0&&<ModulePracticeTests locale={locale} metricIds={wave.focus}/>}
     <button className={styles.secondary} type="button" onClick={()=>{try{downloadText(personalReport(wave,locale).replace(t.privacy,account?t.accountPrivacy:t.privacy),'hh-work-plan-'+date+'.txt')}catch{setMessage(t.backupError)}}}>{t.download}</button>
    </section>
   </>}
   <section className={card}><h2>{t.backup}</h2><p>{t.backupInfo}</p>
    <label className={styles.field}>{t.password}<input type="password" autoComplete="off" value={pass} maxLength={256} onChange={e=>setPass(e.target.value)}/></label>
    <label className={styles.field}>{t.confirmPassword}<input type="password" autoComplete="off" value={confirmPass} maxLength={256} onChange={e=>setConfirmPass(e.target.value)}/></label>
    <button type="button" className={primary} disabled={busy||pass.length<12||pass!==confirmPass||!state.waves.length} onClick={()=>void backup(false)}>{busy?t.busy:t.saveBackup}</button>
    <label className={styles.field}>{t.restore}<input ref={fileRef} type="file" accept=".json,application/json" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
    <button type="button" className={styles.secondary} disabled={busy||pass.length<12||!file||file.size>400000} onClick={()=>void backup(true)}>{busy?t.busy:t.restore}</button>
    <button className={styles.secondary} type="button" disabled={busy||!state.waves.length} onClick={()=>{if(window.confirm(t.resetConfirm)){setState(blankState());chooseDate('');clearSecrets()}}}>{t.reset}</button>
    {message&&<p role="status">{message}</p>}
   </section>
   <BusinessEffectivenessInstruments locale={locale} scope="employee"/>
  </div>
 </main>
}
