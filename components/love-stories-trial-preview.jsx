'use client'
import {useState} from 'react'
import {createLoveStoriesTrialState,loveStoriesTrialTransition} from '@/lib/coaching/love-stories-trial-state.mjs'
import styles from './love-stories-trial-preview.module.css'

// This is a written editorial sample, never the coach session or enrollment.
export default function LoveStoriesTrialPreview({model}){
 const [state,setState]=useState(createLoveStoriesTrialState)
 const t=model.text
 const send=(type,value)=>setState(old=>loveStoriesTrialTransition(old,{type,value},model))
 const setting=model.settings.find(s=>s.id===state.settingId)
 const detail=model.details.find(d=>d.id===state.detailId)
 const button=(label,type,value,key=type)=><button key={key} type="button" onClick={()=>send(type,value)}>{label}</button>
 const closed=state.stage==='done'||state.stage==='stopped'
 return <section className={styles.section} data-love-stories-trial-preview aria-labelledby="love-stories-trial-title">
  <div className={styles.head}><span>{t.facts}</span><h2 id="love-stories-trial-title">{t.title}</h2><p>{t.status}</p></div>
  <details className={styles.sample} onToggle={e=>{if(!e.currentTarget.open)send('reset')}}>
   <summary>{t.sample}</summary>
   <div className={styles.story} aria-live="polite">
    {state.stage==='intro'&&<><p>{t.privacy}</p><div className={styles.choices}>{button(t.intro,'adult-confirmed')}</div></>}
    {state.stage==='setting'&&<><h3>{t.setting}</h3><div className={styles.choices}>{model.settings.map(s=>button(s.title,'setting',s.id,s.id))}</div></>}
    {state.stage==='method'&&<><h3>{setting.title}</h3><p>{t.method}</p><div className={styles.choices}>{button(t.allow,'allow')}{button(t.decline,'decline')}</div></>}
    {state.stage==='opening'&&<><h3>{setting.title}</h3><p>{setting.opening}</p><p>{t.detail}</p><div className={styles.choices}>{model.details.map(d=>button(d.label,'detail',d.id,d.id))}{button(t.skip,'detail',null,'skip')}</div></>}
    {state.stage==='development'&&<><p>{setting.development}</p>{detail&&<p>{detail.bridge}</p>}<div className={styles.choices}>{button(t.next,'next')}</div></>}
    {state.stage==='turning'&&<><p>{setting.turningPoint}</p><h3>{t.turning}</h3><div className={styles.choices}>{setting.endings.map((e,i)=>button(e,'ending',i,String(i)))}{button(t.leaveOpen,'ending',null,'open')}</div></>}
    {state.stage==='ending'&&<><p>{state.endingIndex===null?t.openEnding:setting.endings[state.endingIndex]}</p><div className={styles.choices}>{button(t.next,'next')}</div></>}
    {state.stage==='reflection'&&<><h3>{t.reflection}</h3><div className={styles.choices}>{model.qualities.map(q=>button(q.label,'quality',q.id,q.id))}{button(t.skip,'quality',null,'skip')}</div></>}
    {closed&&<><p>{state.stage==='done'?t.done:t.stopped}</p><div className={styles.choices}>{button(t.again,'reset')}</div></>}
    {!closed&&state.stage!=='intro'&&<div className={styles.stop}>{button(t.stop,'stop')}</div>}
   </div>
  </details>
 </section>
}
