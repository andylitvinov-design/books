'use client'
import {useState,useRef,useEffect} from 'react'
import Link from 'next/link'
import {PROFESSIONAL_DISCOVERY_MODULES as MODULES,PROFESSIONAL_DISCOVERY_COPY as COPY,moduleActivities,moduleProgress,markActivity,clearModule,buildPlan,passportText} from '@/lib/app/professional-discovery.mjs'
import styles from './professional-discovery.module.css'

export default function ProfessionalDiscovery({locale}){
 const t=COPY[locale]
 const [marks,setMarks]=useState({})
 const [focuses,setFocuses]=useState({})
 const [active,setActive]=useState(null)
 const [step,setStep]=useState(0)
 const [error,setError]=useState(false)
 const heading=useRef(null)
 const module=MODULES.find(m=>m.id===active)
 const activities=module?moduleActivities(module):[]
 const progress=module?moduleProgress(module,marks):null
 const isPassport=Boolean(module)&&step===activities.length
 const current=module&&!isPassport?activities[step]:null
 const focus=module?focuses[module.id]:null
 const plan=module?buildPlan(module,focus,locale):null
 useEffect(()=>{heading.current?.focus()},[active,step])
 function open(m){const p=moduleProgress(m,marks);setError(false);setActive(m.id);setStep(p.first===-1?p.total:p.first)}
 function select(status){
  if(!current)return
  setMarks(previous=>markActivity(module,previous,current.id,status))
  setStep(previous=>Math.min(previous+1,activities.length))
 }
 function reset(){
  if(!module||!window.confirm(t.resetConfirm))return
  setMarks(previous=>clearModule(module,previous))
  setFocuses(previous=>{const next={...previous};delete next[module.id];return next})
  setError(false);setStep(0)
 }
 function download(){
  const text=passportText(module,marks,focus,locale)
  if(!text)return
  try{
   const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
   const a=document.createElement('a');a.href=url;a.download='professional-discovery-'+module.id+'-'+locale+'.txt'
   document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setError(false)
  }catch{setError(true)}
 }
 return <main lang={locale} className={'hh-design-surface '+styles.page} data-hh-design="holistic-light" data-professional-discovery>
  <div className={styles.frame}>
   <Link className={styles.secondary} href={'/'+locale+'/my-coach/programs'} prefetch={false}>← {t.back}</Link>
   <header className={'hh-design-card '+styles.hero}>
    <p className={styles.kicker}>{t.tag}</p>
    <h1>{t.title}</h1><p>{t.lead}</p><p className={styles.info}>{t.modules}</p>
   </header>
   <p className={styles.notice}>{t.privacy}</p>
   {!module?<section aria-labelledby="pd-modules"><h2 ref={heading} tabIndex={-1} id="pd-modules">{t.start}</h2><div className={styles.grid}>
    {MODULES.map(m=>{const p=moduleProgress(m,marks);return <article key={m.id} className={'hh-design-card '+styles.card} data-pd-module={m.id}>
     <p className={styles.kicker}>{m.id.toUpperCase()} · {p.reviewed}/{p.total}</p><h3>{m.title[locale]}</h3>
     <ul className={styles.topics}>{m.areas.map((area,i)=><li key={i}>{area[locale]}</li>)}</ul>
     <progress max={p.total} value={p.reviewed} aria-label={t.complete}/>
     <button className="hh-design-primary-action" type="button" onClick={()=>open(m)}>{p.first===-1?t.review:p.reviewed?t.resume:t.open}</button>
    </article>})}
   </div></section>:<section className={'hh-design-card '+styles.card} data-pd-active={module.id}>
    <button type="button" className={styles.secondary} onClick={()=>{setActive(null);setError(false)}}>{'← '+t.moduleList}</button>
    <p className={styles.kicker}>{module.title[locale]} · {progress.reviewed}/{progress.total}</p>
    <progress max={progress.total} value={progress.reviewed} aria-label={t.complete}/>
    {current?<><p className={styles.kicker}>{t.lesson} {module.lessons.findIndex(l=>l.id===current.lesson.id)+1}/4 · {t.activity} {current.phase+1}/3</p>
     <h2 ref={heading} tabIndex={-1}>{current.lesson.title[locale]}</h2>
     <p className={styles.phase}>{t.phases[current.phase]}</p><p className={styles.prompt}>{current.prompt[locale]}</p>
     <div className={styles.actions}>
      <button type="button" className="hh-design-primary-action" onClick={()=>select('done')}>{t.done}</button>
      <button type="button" className={styles.secondary} onClick={()=>select('skip')}>{t.skip}</button>
      {step>0&&<button type="button" className={styles.secondary} onClick={()=>setStep(s=>s-1)}>{t.prev}</button>}
     </div></>:<>
     <h2 ref={heading} tabIndex={-1}>{module.passport[locale]}</h2>
     <p>{t.noScore}</p><p>{t.completed}: {progress.done}/{progress.total} · {t.skipped}: {progress.skipped}/{progress.total}</p>
     {progress.first!==-1?<button className="hh-design-primary-action" type="button" onClick={()=>setStep(progress.first)}>{t.next}</button>:<>
      <fieldset className={styles.field}><legend>{t.focus}</legend>
       {module.lessons.map(l=><label key={l.id} className="hh-design-option"><input type="radio" name={'pd-focus-'+module.id} checked={focus===l.id} onChange={()=>setFocuses(previous=>({...previous,[module.id]:l.id}))}/><span>{l.title[locale]}</span></label>)}
      </fieldset>
      {plan&&<div className={styles.plan}><h3>{t.plan}</h3><strong>{plan.title}</strong><p>{plan.practice}</p><ol>{plan.days.map((d,i)=><li key={i}>{d}</li>)}</ol><button type="button" className="hh-design-primary-action" onClick={download}>{t.download}</button></div>}
      {error&&<p role="alert">{t.copyError}</p>}
     </>}
     <button type="button" className={styles.secondary} onClick={()=>setStep(activities.length-1)}>{t.prev}</button>
     <button type="button" className={styles.secondary} onClick={reset}>{t.reset}</button>
    </>}
   </section>}
   <aside className={styles.notice}>{t.testNotice}</aside>
  </div>
 </main>
}
