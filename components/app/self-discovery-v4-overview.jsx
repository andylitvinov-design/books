'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {SELF_DISCOVERY_V4_CATALOG,discoveryV4Href} from '@/lib/app/self-discovery-v4-catalog.mjs'
import {discoveryV4FullSession} from '@/lib/app/self-discovery-v4.mjs'
import {v4Latest} from '@/lib/app/self-discovery-v4-progress.mjs'
import styles from './self-discovery.module.css'
const COPY={
 ru:{title:'Самопознание',subtitle:'16 занятий · 48 упражнений',modules:['Моё состояние','Моя личность','Мои отношения и выбор','Мой потенциал'],open:'Открыть',resume:'Продолжить',done:'Завершено',lesson:'Занятие',progress:'Завершённые занятия',archive:'Мои тесты, отчёты и колёса',loading:'Проверяем сохранённый прогресс…',error:'Прогресс не подтверждён. Можно открыть занятие отдельно.',privacy:'Самостоятельные упражнения и добровольные тесты. Результаты не являются диагнозом.',signin:'Для сохранения результатов войдите в личный кабинет.'},
 en:{title:'Self Discovery',subtitle:'16 lessons · 48 exercises',modules:['My state','My personality','My relationships and choices','My potential'],open:'Open',resume:'Continue',done:'Completed',lesson:'Lesson',progress:'Completed lessons',archive:'My tests, reports and wheels',loading:'Checking saved progress…',error:'Progress could not be confirmed. You can open an individual lesson.',privacy:'Independent exercises and optional questionnaires. Results are not a diagnosis.',signin:'Sign in to your private account to save results.'},
 es:{title:'Autoconocimiento',subtitle:'16 lecciones · 48 ejercicios',modules:['Mi estado','Mi personalidad','Mis relaciones y decisiones','Mi potencial'],open:'Abrir',resume:'Continuar',done:'Completada',lesson:'Lección',progress:'Lecciones completadas',archive:'Mis pruebas, informes y ruedas',loading:'Comprobando el progreso guardado…',error:'No se confirmó el progreso. Puedes abrir una lección.',privacy:'Ejercicios autónomos y cuestionarios opcionales. Los resultados no son un diagnóstico.',signin:'Inicia sesión en tu cuenta privada para guardar resultados.'}
}
export default function SelfDiscoveryV4Overview({locale,accountId,phase,selectedSession,signIn,onSessionLost}){
 const t=COPY[locale]||COPY.en
 const [progress,setProgress]=useState(null),[failed,setFailed]=useState(false)
 useEffect(()=>{
  let live=true;setProgress(null);setFailed(false)
  if(!accountId)return()=>{live=false}
  collectJournalExport(appFetch,accountId,()=>live).then(data=>{
   if(!live)return
   const statuses={}
   for(const item of SELF_DISCOVERY_V4_CATALOG){try{const {state}=v4Latest(data.entries,discoveryV4FullSession(item.id));if(state)statuses[item.id]=state.finished?'complete':'draft'}catch{statuses[item.id]='unknown'}}
   setProgress(statuses)
  }).catch(e=>{if(live){if(e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED')onSessionLost();else setFailed(true)}})
  return()=>{live=false}
 },[accountId,onSessionLost])
 const selected=SELF_DISCOVERY_V4_CATALOG.find(x=>x.id===selectedSession)
 return <main className={styles.page} data-self-discovery-v4-overview>
  <div className={styles.mast}><Link href={'/'+locale+'/my-page#my-courses'} prefetch={false}>‹ {t.title}</Link></div>
  <header className={styles.hero}><h1>{t.title}</h1><p>{t.subtitle}</p></header>
  {phase==='guest'&&<section className={styles.panel}><p>{selected?selected.title[locale]+' · ':''}{t.signin}</p>{signIn}</section>}
  {phase==='loading'&&<p role="status">{t.loading}</p>}{phase==='error'&&<p role="alert">{t.error}</p>}
  {accountId&&<section className={styles.panel}><strong>{t.progress}: {progress?Object.values(progress).filter(x=>x==='complete').length+'/16':'—'}</strong>{failed&&<p role="alert">{t.error}</p>}{!failed&&!progress&&<p role="status">{t.loading}</p>}</section>}
  {t.modules.map((name,i)=><section key={i} className={styles.panel}><h2>{name}</h2><ul className={styles.catalog}>{SELF_DISCOVERY_V4_CATALOG.filter(r=>r.module===i+1).map(r=><li key={r.id}><div><strong>{t.lesson} {r.number}. {r.title[locale]}</strong><small>{r.stages.map(s=>s.title[locale]).join(' · ')}</small>{progress?.[r.id]==='complete'&&<small>✓ {t.done}</small>}</div><Link href={discoveryV4Href(locale,r.id)} prefetch={false}>{progress?.[r.id]==='draft'?t.resume:t.open} →</Link></li>)}</ul></section>)}
  <Link className={styles.action} href={'/'+locale+'/app/daybook/self-discovery?theme=integration&view=results#my-discovery-reports'} prefetch={false}>{t.archive}</Link><p className={styles.note}>{t.privacy}</p>
 </main>
}
