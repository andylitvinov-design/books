'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {collectClarityProgress} from '@/lib/app/personal-progress-clarity.mjs'
import {dailyProgressSeries} from '@/lib/app/personal-progress.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {downloadCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import styles from './personal-progress.module.css'
const copy={
 en:{title:'Express Coaching · reviewed results',load:'Load reviewed results',loading:'Loading…',error:'Results unavailable or history exceeds the current limit.',empty:'No reviewed session results in this period.',topic:'Availability of support',before:'Before',after:'After',confidence:'Confidence in the next step',missing:'Not recorded',run:'Run',session:'Session',open:'Open original session',pdf:'Download coaching results PDF',pdfError:'Could not prepare PDF.',note:'Only the client-reviewed optional ratings are displayed. Current and desired ratings are not treated as before and after. A reviewed record does not certify a completed course.'},
 ru:{title:'Экспресс-коучинг · подтверждённые результаты',load:'Загрузить проверенные результаты',loading:'Загрузка…',error:'Результаты недоступны или история превышает текущий лимит.',empty:'За период нет проверенных результатов сессий.',topic:'Доступность поддержки',before:'До',after:'После',confidence:'Уверенность в следующем шаге',missing:'Не записано',run:'Прохождение',session:'Сессия',open:'Открыть исходную сессию',pdf:'Скачать PDF коучинга',pdfError:'Не удалось подготовить PDF.',note:'Показаны только проверенные клиентом добровольные оценки. Текущая и желаемая оценки не считаются оценками до и после. Проверенная запись не подтверждает завершение курса.'},
 es:{title:'Coaching exprés · resultados revisados',load:'Cargar resultados revisados',loading:'Cargando…',error:'Resultados no disponibles o historial superior al límite actual.',empty:'No hay resultados revisados en este periodo.',topic:'Disponibilidad del apoyo',before:'Antes',after:'Después',confidence:'Confianza en el siguiente paso',missing:'No registrado',run:'Curso',session:'Sesión',open:'Abrir sesión original',pdf:'Descargar PDF de coaching',pdfError:'No se pudo preparar el PDF.',note:'Solo se muestran valoraciones voluntarias revisadas por el cliente. Las valoraciones actuales y deseadas no se consideran antes y después. Un registro revisado no acredita un curso completo.'}
}
export default function ClarityPersonalProgress({accountId,locale='en',today,period,fromDay=null,Trend}){
 const lang=copy[locale]?locale:'en',t=copy[lang]
 const [request,setRequest]=useState(0),[state,setState]=useState(null),[pdfError,setPdfError]=useState(false)
 useEffect(()=>{
  if(!accountId||!request)return
  const c=new AbortController()
  setState({accountId,phase:'loading'});setPdfError(false)
  collectClarityProgress(appFetch,accountId,lang,c.signal).then(rows=>{if(!c.signal.aborted)setState({accountId,phase:'ready',rows})}).catch(()=>{if(!c.signal.aborted)setState({accountId,phase:'error'})})
  return()=>c.abort()
 },[accountId,lang,request])
 const safe=state?.accountId===accountId?state:null
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
 const rows=(safe?.phase==='ready'?safe.rows:[]).map(r=>({...r,day:localJournalDay(r.at,zone)})).filter(r=>r.day<=today&&(fromDay?r.day>=fromDay:period==='all'||Date.parse(today)-Date.parse(r.day)<period*86400000))
 const series=dailyProgressSeries(rows.filter(r=>r.before!==null||r.after!==null),today,period)
 const value=n=>n===null?t.missing:n+'/10'
 const heading=r=>r.day+' · '+t.run+' '+r.ordinal+' · '+t.session+' '+r.session
 const answer=r=>r.session===2?t.topic+' · '+t.before+': '+value(r.before)+' · '+t.after+': '+value(r.after):r.session===3?t.confidence+': '+value(r.confidence):t.missing
 const pdf=()=>{try{if(!rows.length)throw Error('EMPTY');downloadCoachingSessionPdf({locale:lang,title:t.title,slug:'clarity-progress',sessionDate:today+'T12:00:00Z',entryKind:'protocol',entries:rows.map(r=>({question:heading(r),answer:answer(r)})),protocolNote:t.note});setPdfError(false)}catch{setPdfError(true)}}
 return <section data-clarity-personal-progress><h3>{t.title}</h3><button type="button" className={styles.action} disabled={safe?.phase==='loading'} onClick={()=>setRequest(v=>v+1)}>{safe?.phase==='loading'?t.loading:t.load}</button>
 {safe?.phase==='error'&&<p role="alert">{t.error}</p>}
 {safe?.phase==='ready'&&<>{!rows.length?<p>{t.empty}</p>:<>{Trend&&series.length>0&&<Trend rows={series} t={t}/>}<ol className={styles.history}>{rows.slice().reverse().map(r=><li key={r.id}><strong>{heading(r)}</strong><p>{answer(r)}</p><Link prefetch={false} href={'/'+lang+'/app/daybook?program=clarity&courseRunId='+encodeURIComponent(r.runId)+'&clarityDay='+r.session}>{t.open}</Link></li>)}</ol><button className={styles.action} type="button" onClick={pdf}>{t.pdf}</button></>}<p className={styles.note}>{t.note}</p>{pdfError&&<p role="alert">{t.pdfError}</p>}</>}
 </section>
}
