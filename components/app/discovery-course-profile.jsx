'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {businessResultHref} from '@/lib/app/business-course-navigation.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import styles from './discovery-course-profile.module.css'
const COPY={
 ru:{title:'Мой профиль',back:'К занятиям',loading:'Собираем сохранённые результаты…',error:'Не удалось подтвердить результаты курса.',retry:'Повторить',tests:'Измерено тестов',practices:'Практики выполнены',notMeasured:'Ещё не измерено',unavailable:'Редакция недоступна',retake:'Тест начат',done:'Подтверждено участником',pending:'Не выполнено',open:'Подробный результат',range:'Возможный диапазон шкалы',interpretation:'Интерпретация',missing:'Проверенная интерпретация для этой редакции пока недоступна.',db:'База интерпретаций',code:'Проверенная логика методики',actions:'Что можно попробовать',notes:'Ограничения',note:'Каждая шкала показана в собственных баллах. Это не процент эффективности, не рейтинг сотрудника и не диагноз. Отсутствующие результаты не заменяются нулями.',noData:'Пока нет подтверждённых измерений. Пройдите доступные тесты курса.',scale:'Шкала'},
 en:{title:'My profile',back:'Back to lessons',loading:'Collecting saved results…',error:'Unable to verify course results.',retry:'Try again',tests:'Tests measured',practices:'Practices completed',notMeasured:'Not measured yet',unavailable:'Edition unavailable',retake:'Test in progress',done:'Self-confirmed',pending:'Not completed',open:'Detailed result',range:'Possible scale range',interpretation:'Interpretation',missing:'A verified interpretation for this edition is not available yet.',db:'Interpretation database',code:'Verified instrument logic',actions:'What you can try',notes:'Limitations',note:'Each scale uses its own native score. This is not an effectiveness percentage, employee ranking or diagnosis. Missing results are never replaced with zero.',noData:'No verified measurements yet. Take available course tests.',scale:'Scale'},
 es:{title:'Mi perfil',back:'Volver a las lecciones',loading:'Recopilando resultados guardados…',error:'No se pudieron verificar los resultados.',retry:'Reintentar',tests:'Pruebas medidas',practices:'Prácticas completadas',notMeasured:'Sin medir',unavailable:'Edición no disponible',retake:'Prueba en curso',done:'Confirmado personalmente',pending:'Pendiente',open:'Resultado detallado',range:'Rango posible de la escala',interpretation:'Interpretación',missing:'Aún no hay una interpretación verificada para esta edición.',db:'Base de interpretaciones',code:'Lógica verificada del instrumento',actions:'Qué puedes probar',notes:'Limitaciones',note:'Cada escala utiliza su puntuación original. No es un porcentaje de eficacia, una clasificación laboral ni un diagnóstico. Los datos ausentes no se sustituyen por cero.',noData:'Aún no hay mediciones verificadas. Realiza las pruebas disponibles.',scale:'Escala'}
}
function format(value,locale){return new Intl.NumberFormat(locale,{maximumFractionDigits:6}).format(value)}
function Scale({scale,locale,t,index,total,title}){
 const i=scale.interpretation,label=i?.construct||(total===1?title:t.scale+' '+(index+1))
 return <div className={styles.scale}>
  <div className={styles.scaleHead}><strong>{label}</strong><span>{format(scale.value,locale)}</span></div>
  <div className={styles.track} aria-hidden="true"><span style={{left:(scale.position*100)+'%'}}/></div>
  <p className={styles.range}>{t.range}: {format(scale.min,locale)}–{format(scale.max,locale)}</p>
  {i?<><p className={styles.meaning}>{i.meaning}</p>{i.band&&<p>{i.band.label} · {format(i.band.from,locale)}–{format(i.band.to,locale)}</p>}<small>{i.source==='database'?t.db:t.code}</small>
   {i.actions.length>0&&<details><summary>{t.actions}</summary><ul>{i.actions.map((action,j)=><li key={j}>{action}</li>)}</ul></details>}
   {i.limitations.length>0&&<details><summary>{t.notes}</summary><ul>{i.limitations.map((note,j)=><li key={j}>{note}</li>)}</ul></details>}</>:<p>{t.missing}</p>}
 </div>
}
export default function DiscoveryCourseProfile({locale,courseId,release,revision,owner,onExit,embedded=false}){
 const t=COPY[locale],[profile,setProfile]=useState(null),[status,setStatus]=useState('loading'),[retry,setRetry]=useState(0)
 useEffect(()=>{
  const controller=new AbortController();let current=true
  setProfile(null);setStatus('loading')
  appFetch('discovery-courses/'+courseId+'/'+locale+'/profile',undefined,'GET',{accountId:owner,signal:controller.signal}).then(data=>{
   if(!current)return
   if(data?.accountId!==owner||data.courseId!==courseId||data.release!==release||data.revision!==revision||data.locale!==locale||data.schema!=='hh.discovery.profile.v1')throw Error('DISCOVERY_PROFILE_SCOPE_INVALID')
   setProfile(data);setStatus('ready')
  }).catch(()=>{if(current)setStatus('error')})
  return()=>{current=false;controller.abort()}
 },[locale,courseId,release,revision,owner,retry])
 const Container=embedded?'div':'main'
 return <Container className={styles.page+(embedded?' '+styles.embedded:'')} data-discovery-profile={courseId}>
  <section className={styles.panel}>{!embedded&&<button className="hh-secondary" type="button" onClick={onExit}>{t.back}</button>}<h1>{t.title}</h1><p>{t.note}</p>
   {status==='loading'&&<p aria-live="polite">{t.loading}</p>}{status==='error'&&<><p role="alert">{t.error}</p><button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></>}
   {profile&&<><div className={styles.metrics}><p><strong>{profile.coverage.measured}/{profile.coverage.tests}</strong><small>{t.tests}</small></p><p><strong>{profile.coverage.confirmedPractices}/{profile.coverage.practices}</strong><small>{t.practices}</small></p></div>{profile.coverage.measured===0&&<p>{t.noData}</p>}</>}
  </section>
  {profile?.modules.map(m=><section className={styles.panel} key={m.id}><h2>{m.title}</h2><p>{t.tests}: {m.coverage.measured}/{m.coverage.tests} · {t.practices}: {m.coverage.confirmedPractices}/{m.coverage.practices}</p>
   {m.lessons.map(l=><details key={l.id} className={styles.lesson}><summary>{l.number}. {l.title} · {l.coverage.measured}/{l.coverage.tests}</summary>{l.activities.map(a=><article className={styles.activity} key={a.placementId}><h3>{a.title}</h3>{a.kind!=='assessment'?<p>{a.completed?t.done:t.pending}</p>:a.completed?<>{a.scales.map((s,index)=><Scale key={s.key} scale={s} locale={locale} t={t} index={index} total={a.scales.length} title={a.title}/>)}<Link href={businessResultHref(locale,a.result.id,l.number)} prefetch={false}>{t.open}</Link></>:<p>{a.available?t.notMeasured:t.unavailable}</p>}{a.retakeInProgress&&<p>{t.retake}</p>}</article>)}</details>)}
  </section>)}
 </Container>
}
