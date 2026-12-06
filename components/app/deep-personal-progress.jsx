'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {collectDeepProgress} from '@/lib/app/personal-progress-deep.mjs'
import {deepAntiStressCopy,DEEP_ANTI_STRESS_SESSION_IDS} from '@/lib/coaching/deep-anti-stress-product.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {dailyProgressSeries} from '@/lib/app/personal-progress.mjs'
import {downloadCoachingSessionPdf} from '@/lib/personal-coaching/session-pdf'
import styles from './personal-progress.module.css'
const copy={en:{title:'Deep Anti-Stress · saved results',load:'Load finalized results',retry:'Retry',loading:'Reading finalized results…',error:'Results could not be verified. No incomplete history is shown.',empty:'No finalized results in this period.',before:'Before',after:'After',missing:'Not recorded',date:'Finalized on',archive:'Open original protocol',pdf:'Download results PDF',pdfError:'Could not prepare PDF. Choose a shorter period.',note:'These are self-reported ratings from finalized records, not clinical outcomes.'},ru:{title:'Deep Anti-Stress · сохранённые результаты',load:'Загрузить зафиксированные результаты',retry:'Повторить',loading:'Проверяем зафиксированные результаты…',error:'Результаты не удалось проверить. Неполная история не показана.',empty:'За период нет зафиксированных результатов.',before:'До',after:'После',missing:'Не записано',date:'Дата фиксации',archive:'Открыть исходный протокол',pdf:'Скачать PDF результатов',pdfError:'Не удалось подготовить PDF. Выберите более короткий период.',note:'Самооценки из зафиксированных записей, а не медицинские результаты.'},es:{title:'Deep Anti-Stress · resultados guardados',load:'Cargar resultados finalizados',retry:'Reintentar',loading:'Comprobando resultados finalizados…',error:'No se pudieron verificar los resultados. No se muestra un historial incompleto.',empty:'No hay resultados finalizados en este periodo.',before:'Antes',after:'Después',missing:'No registrado',date:'Fecha de finalización',archive:'Abrir protocolo original',pdf:'Descargar PDF de resultados',pdfError:'No se pudo preparar el PDF. Elige un periodo más corto.',note:'Autoevaluaciones de registros finalizados, no resultados médicos.'}}
export default function DeepPersonalProgress({accountId,locale='en',today,period,fromDay=null,Trend}){
 const lang=copy[locale]?locale:'en',t=copy[lang],product=deepAntiStressCopy(lang)
 const [requested,setRequested]=useState(0),[state,setState]=useState(null),[error,setError]=useState(false)
 useEffect(()=>{
  if(!accountId||!requested)return
  const c=new AbortController();setState({accountId,phase:'loading'});setError(false)
  collectDeepProgress(appFetch,accountId,lang,c.signal).then(rows=>{if(!c.signal.aborted)setState({accountId,phase:'ready',rows})}).catch(()=>{if(!c.signal.aborted)setState({accountId,phase:'error'})})
  return()=>c.abort()
 },[accountId,lang,requested])
 const safe=state?.accountId===accountId?state:null
 const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
 const rows=(safe?.phase==='ready'?safe.rows:[]).map(r=>({...r,day:localJournalDay(r.at,zone)})).filter(r=>r.day<=today&&(fromDay?r.day>=fromDay:period==='all'||Date.parse(today)-Date.parse(r.day)<period*86400000))
 const series=dailyProgressSeries(rows.filter(r=>r.before!==null||r.after!==null),today,period)
 const show=n=>n===null?t.missing:n+'/10'
 const name=row=>product.sessions[DEEP_ANTI_STRESS_SESSION_IDS.indexOf(row.sessionId)].title
 function exportPdf(){
  try{
   if(!rows.length||rows.length>300)throw Error('LIMIT')
   downloadCoachingSessionPdf({locale:lang,title:t.title,slug:'deep-personal-progress',sessionDate:today+'T12:00:00Z',entryKind:'protocol',entries:rows.map(r=>({question:r.day+' · '+name(r),answer:t.before+': '+show(r.before)+' · '+t.after+': '+show(r.after)})),protocolNote:t.note});setError(false)
  }catch{setError(true)}
 }
 return <section data-deep-personal-progress><h3>{t.title}</h3><button type="button" className={styles.action} disabled={safe?.phase==='loading'} onClick={()=>setRequested(v=>v+1)}>{safe?.phase==='loading'?t.loading:safe?.phase==='error'?t.retry:t.load}</button>
 {safe?.phase==='error'&&<p role="alert">{t.error}</p>}{safe?.phase==='ready'&&<>{!rows.length?<p>{t.empty}</p>:<>{Trend&&series.length>0&&<Trend rows={series} t={{...t,topic:lang==='ru'?'Напряжение':lang==='es'?'Tensión':'Tension'}}/>}<ol className={styles.history}>{rows.slice().reverse().map(r=><li key={r.id}><strong>{name(r)}</strong><br/>{t.date}: {r.day}<br/>{t.before}: {show(r.before)} · {t.after}: {show(r.after)}<br/><Link prefetch={false} href={'/'+lang+'/app/my-coaching-plan?tab=reports&antiStressRun='+encodeURIComponent(r.runId)}>{t.archive}</Link></li>)}</ol><button type="button" className={styles.action} onClick={exportPdf}>{t.pdf}</button></>}<p className={styles.note}>{t.note}</p>{error&&<p role="alert">{t.pdfError}</p>}</>}
 </section>
}
