'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {v16SourceQuery} from '@/lib/app/personality-v16-source-route.mjs'
import styles from './personality-v16-passports.module.css'
import PersonalityV16Star from './personality-v16-star'
const COURSE='/ru/app/daybook/self-discovery?version=16'
const STATUS={measured:'Измерено','in-progress':'Тест начат','not-measured':'Не измерено',unavailable:'Русская редакция недоступна',unverified:'Результат требует проверки'}
const ROLE={'state-context':'Состояние и контекст','quality-resource':'Ресурс или навык',descriptive:'Особенность личности'}
const nf=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2})
function Result({test}){
 const r=test.result
 if(!r)return null
 return <div className={styles.result}>
  <p className={styles.meta}>Измерение: {new Date(r.measurementAt).toLocaleDateString('ru-RU')} · {r.instrumentLocale.toUpperCase()} · {r.scoringVersion}</p>
  {r.translationVersion.includes('unvalidated')&&<p className={styles.meta}>Редакция Holistic House: независимая психометрическая валидация перевода не подтверждена.</p>}
  {r.dimensions.map(d=><section className={styles.dimension} key={d.key}>
   <strong>{d.label}</strong><p className={styles.value}>{nf.format(d.value)} <span>из диапазона {nf.format(d.min)}–{nf.format(d.max)}</span></p>
   {d.interpretation?<><p><strong>{d.interpretation.band}</strong></p><p>{d.interpretation.summary}</p>{d.interpretation.steps.length>0&&<><p><strong>Что можно попробовать</strong></p><ul>{d.interpretation.steps.map((s,i)=><li key={i}>{s}</li>)}</ul></>}{d.interpretation.followUp&&<p>{d.interpretation.followUp}</p>}{d.interpretation.limitations.length>0&&<details><summary>Ограничения интерпретации</summary>{d.interpretation.limitations.map((s,i)=><p key={i}>{s}</p>)}</details>}</>:<p>Число сохранено и проверено. Подтверждённая интерпретация этой шкалы пока недоступна.</p>}
  </section>)}
  {r.seekSupport&&<p>{r.seekSupport}</p>}{r.note&&<p className={styles.meta}>{r.note}</p>}
  <Link className="hh-secondary" href={'/ru/app/results/'+encodeURIComponent(r.id)+'?'+v16SourceQuery(test.lesson)} prefetch={false}>Открыть исходный результат</Link>
 </div>
}
export default function PersonalityV16Passports(){
 const [data,setData]=useState(null),[status,setStatus]=useState('loading'),[revision,setRevision]=useState(0),[printBlocked,setPrintBlocked]=useState(false)
 useEffect(()=>{
  const controller=new AbortController()
  const invalidate=()=>{controller.abort();setData(null);setPrintBlocked(false);setStatus('session-changed')}
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=invalidate}catch{}
  const restored=event=>{if(event.persisted){invalidate();setRevision(n=>n+1)}}
  window.addEventListener('pageshow',restored)
  setData(null);setStatus('loading')
  async function load(){
   try{
    const boot=await appFetch('bootstrap?view=portrait',undefined,'GET',{signal:controller.signal})
    if(controller.signal.aborted)return
    const accountId=boot.account.id
    const next=await appFetch('self-discovery-v16/passports',undefined,'GET',{accountId,signal:controller.signal})
    if(controller.signal.aborted)return
    if(next.accountId!==accountId||!Array.isArray(next.passports)||next.enrolled&&(next.passports.length!==4||next.star?.version!=='sd-v16-direct-rays-v1'||next.star.axes?.length!==48))throw Error('V16_PASSPORT_UNVERIFIED')
    setData(next);setStatus('ready')
   }catch(e){if(!controller.signal.aborted){setData(null);setStatus(e?.status===401?'guest':e?.code==='V16_NOT_RELEASED'?'unavailable':'error')}}
  }
  void load()
  return()=>{controller.abort();channel?.close();window.removeEventListener('pageshow',restored)}
 },[revision])
 function printReport(){
  if(status!=='ready'||!data?.enrolled)return
  setPrintBlocked(false)
  const w=window.open('','_blank')
  if(!w){setPrintBlocked(true);return}
  w.opener=null
  const doc=w.document
  doc.title='Самопознание · четыре паспорта | Holistic House'
  doc.documentElement.lang='ru'
  const css=doc.createElement('style')
  css.textContent='@page{margin:15mm}body{font:14px system-ui,sans-serif;color:#143d3a;margin:18px}h1,h2,h3{break-after:avoid}p,li{line-height:1.5}article{border-top:1px solid #e9dfd1;padding:8px 0}svg{display:block;width:100%;max-width:320px;height:auto;margin:auto}@media print{button{display:none}body{margin:0}}'
  doc.head.append(css)
  const add=(tag,value,parent=doc.body)=>{const e=doc.createElement(tag);e.textContent=String(value??'');parent.append(e);return e}
  add('h1','Моё самопознание')
  add('p','Редакция программы №'+data.revision+' · Русская версия. Самооценка, не диагноз. Нет общего рейтинга личности.')
  add('h2','Звезда личности')
  const chart=document.querySelector('[data-v16-personality-star-chart]')
  if(chart)doc.body.append(doc.importNode(chart,true))
  add('p','0–100 — положение в собственном диапазоне, не процентиль или норма. Неизмеренные лучи не равны нулю.')
  for(const a of data.star.axes)add('p',a.label+': '+(a.raw?nf.format(a.raw.value)+' ('+nf.format(a.raw.min)+'–'+nf.format(a.raw.max)+') · '+Math.round(a.value)+'/100':'Не измерено / недоступно'))
  for(const p of data.passports){
   add('h2',p.title);add('p','Измерено '+p.coverage.measured+' из '+p.coverage.configured+' методик')
   for(const t of p.tests){
    const article=doc.createElement('article');doc.body.append(article)
    add('h3',t.name,article);add('p',STATUS[t.status]||'Не измерено',article)
    if(!t.result)continue
    const r=t.result
    add('p',new Date(r.measurementAt).toLocaleDateString('ru-RU')+' · '+r.instrumentLocale.toUpperCase()+' · '+r.scoringVersion,article)
    if(r.translationVersion.includes('unvalidated'))add('p','Перевод не имеет подтверждённой независимой валидации.',article)
    for(const d of r.dimensions){
     add('strong',d.label+': '+nf.format(d.value)+' ('+nf.format(d.min)+'–'+nf.format(d.max)+')',article)
     if(!d.interpretation){add('p','Подтверждённая интерпретация пока недоступна.',article);continue}
     add('p',d.interpretation.summary,article)
     for(const s of d.interpretation.steps||[])add('p','• '+s,article)
     for(const s of d.interpretation.limitations||[])add('p',s,article)
     if(d.interpretation.followUp)add('p',d.interpretation.followUp,article)
    }
    if(r.seekSupport)add('p',r.seekSupport,article)
    if(r.note)add('p',r.note,article)
   }
  }
  const button=add('button','Печать / сохранить PDF');button.type='button';button.onclick=()=>w.print()
  w.focus();w.print()
 }
 return <main className={'hh-app '+styles.page} data-hh-design="holistic-light">
  <header className={styles.header}><Link href={COURSE} prefetch={false}>← К самопознанию</Link><h1>Мои четыре паспорта</h1><p>Только подтверждённые измерения из вашей версии курса. Никаких общих рейтингов личности или диагнозов.</p></header>
  {status!=='ready'?<section className={styles.card} aria-live="polite"><p>{status==='loading'?'Загружаем ваши результаты…':status==='guest'||status==='session-changed'?'Войдите в нужный личный кабинет.':status==='unavailable'?'Эта версия курса ещё не опубликована.':'Не удалось подтвердить результаты.'}</p>{status!=='loading'&&<><button className="hh-primary" type="button" onClick={()=>setRevision(n=>n+1)}>Обновить</button>{(status==='guest'||status==='session-changed')&&<Link href="/ru/app/portrait" prefetch={false}>Личный кабинет</Link>}</>}</section>:!data.enrolled?<section className={styles.card}><p>Паспорта формируются после прохождения тестов именно в этом курсе.</p><Link href={COURSE} className="hh-primary" prefetch={false}>Начать самопознание</Link></section>:<>
   <PersonalityV16Star star={data.star}/>
   <p className={styles.meta}>Редакция программы №{data.revision}. Текущие состояния, личностные особенности и ресурсы не суммируются в один балл.</p>
   {data.passports.map(p=><details key={p.id} className={styles.card}>
    <summary><h2>{p.title}</h2><span>{p.coverage.measured} из {p.coverage.configured} методик измерено</span></summary>
    <progress value={p.coverage.measured} max={Math.max(1,p.coverage.configured)} aria-label={'Полнота измерений: '+p.title}/>
    <p className={styles.meta}>Интерпретировано: {p.coverage.interpretationComplete} · Недоступно: {p.coverage.unavailable} · Требуют проверки: {p.coverage.unverified}</p>
    {p.tests.map(t=><details className={styles.test} key={t.placementId}><summary><strong>{t.name}</strong><span>{STATUS[t.status]}</span></summary><p className={styles.meta}>Занятие {t.lesson} · {ROLE[t.role]||'Измерение'}{t.retaking?' · Повторный тест начат':''}</p>{t.historyOutsideCourse&&<p>Есть отдельное личное измерение вне курса; оно не засчитано в этот паспорт.</p>}{t.result?<Result test={t}/>:<p>{STATUS[t.status]}. Балл не подставляется.</p>}</details>)}
   </details>)}
   <button className="hh-design-primary-action" type="button" onClick={printReport}>Печать / сохранить PDF</button>{printBlocked&&<p role="alert">Не удалось открыть отдельное окно печати. Разрешите всплывающие окна и повторите; весь личный кабинет не будет отправлен на печать.</p>}
  </>}
 </main>
}
