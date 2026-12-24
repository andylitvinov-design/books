'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {loadCoachAssessmentReview} from '@/lib/coaching/coach-assessment-review.mjs'
import {labelFor} from './copy'
import styles from './my-coaching-plan.module.css'
const COPY={
 ru:{title:'Личные результаты тестов',open:'Посмотреть мои измерения',refresh:'Обновить обзор',loading:'Проверяем сохранённые результаты…',error:'Не удалось подтвердить результаты. Можно продолжить без них.',empty:'В доступной истории нет актуальных подтверждённых результатов.',privacy:'Этот обзор видите только вы. Баллы не передаются коучу автоматически и не заменяют смысловые оси. Это самоотчёты, а не диагноз.',previous:'Предыдущий сопоставимый замер',current:'Текущий балл',range:'Диапазон',change:'Разница баллов',source:'Язык и версия',more:'Остальные шкалы — в полном отчёте.',unknown:'Часть исходных измерений не подтверждена или неоднозначна. Откройте историю для проверки.',context:'Для сравнения нужны подтверждённые условия проведения теста.',discovery:'Методика из зарегистрированных источников V13.1; не отметка о прохождении курса.',report:'Открыть результат',history:'Вся история тестов',course:'Курс самопознания',limited:'Показаны последние подтверждённые методики из доступной истории.'},
 en:{title:'Private test results',open:'Review my measurements',refresh:'Refresh review',loading:'Verifying saved results…',error:'Results could not be verified. You can continue without them.',empty:'No current verified results in the available history.',privacy:'Only you see this review. Scores are not automatically sent to the coach and do not replace meaning-axis ratings. These are self-reports, not a diagnosis.',previous:'Previous comparable measurement',current:'Current score',range:'Scale range',change:'Raw score difference',source:'Language and version',more:'Other scales are in the full report.',unknown:'Some source records are unverified or ambiguous. Review your history.',context:'Comparison needs verified administration conditions.',discovery:'Registered V13.1 reference instrument; not course completion.',report:'Open result',history:'Full test history',course:'Self-discovery course',limited:'Showing the latest verified instruments in the available history.'},
 es:{title:'Resultados privados de pruebas',open:'Revisar mis mediciones',refresh:'Actualizar revisión',loading:'Verificando resultados guardados…',error:'No se pudieron verificar los resultados. Puedes continuar sin ellos.',empty:'No hay resultados actuales verificados en el historial disponible.',privacy:'Solo tú ves esta revisión. Las puntuaciones no se envían automáticamente al coach ni sustituyen los ejes de sentido. Son autoinformes, no diagnósticos.',previous:'Medición anterior comparable',current:'Puntuación actual',range:'Rango de la escala',change:'Diferencia de puntuación',source:'Idioma y versión',more:'Otras escalas están en el informe completo.',unknown:'Algunos registros no están verificados o son ambiguos. Revisa tu historial.',context:'La comparación requiere condiciones de aplicación verificadas.',discovery:'Instrumento de referencia V13.1 registrado; no acredita el curso.',report:'Abrir resultado',history:'Historial completo',course:'Curso de autoconocimiento',limited:'Se muestran las pruebas verificadas más recientes del historial disponible.'}}
export default function CoachAssessmentReview({accountId,locale='en'}){
 const t=COPY[locale]||COPY.en,lang=COPY[locale]?locale:'en',reportLocale=lang==='es'?'en':lang
 const [state,setState]=useState({phase:'idle'}),active=useRef(null)
 useEffect(()=>{
  const clear=()=>{active.current?.abort();active.current=null;setState({phase:'idle'})}
  const visibility=()=>{if(document.visibilityState==='hidden')clear()}
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')clear()}}catch{}
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',clear)
  return()=>{active.current?.abort();active.current=null;channel?.close();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',clear)}
 },[])
 async function load(){
  active.current?.abort();const controller=new AbortController();active.current=controller;setState({phase:'loading'})
  try{
   const value=await loadCoachAssessmentReview(appFetch,accountId,lang,controller.signal)
   if(active.current!==controller||controller.signal.aborted)return
   if(value?.scope!=='owner_private_preview'||value.providerShareable!==false||value.courseCompletionVerified!==false)throw Error('REVIEW_SCOPE')
   setState({phase:'ready',value})
  }catch{if(active.current===controller&&!controller.signal.aborted)setState({phase:'error'})}
  finally{if(active.current===controller)active.current=null}
 }
 const review=state.value
 const number=value=>new Intl.NumberFormat(lang,{maximumFractionDigits:4}).format(value)
 return <section className={styles.reportSection} data-coach-assessment-private-review>
  <h3>{t.title}</h3><p>{t.privacy}</p>
  <button type="button" disabled={state.phase==='loading'} className={styles.primaryButton} onClick={()=>void load()}>{state.phase==='ready'?t.refresh:t.open}</button>
  {state.phase==='loading'&&<p role="status">{t.loading}</p>}{state.phase==='error'&&<p role="alert">{t.error}</p>}
  {review&&<>
   {review.rejected>0||review.ambiguous?<p role="status">{t.unknown}</p>:null}
   {!review.items.length&&<p>{t.empty}</p>}
   {review.omitted>0&&<p>{t.limited}</p>}
   {review.items.map(item=><details key={item.resultId}>
    <summary>{item.title} · <time dateTime={item.measuredAt}>{item.measuredAt.slice(0,10)}</time></summary>
    <p>{t.source}: {item.instrumentLocale.toUpperCase()} · {item.definitionVersion} / {item.scoringVersion}</p>
    {item.selfDiscoveryReference&&<small>{t.discovery}</small>}{item.contextDependent&&<p>{t.context}</p>}
    <dl>{item.scales.map(scale=><div key={scale.key}>
     <dt>{labelFor(scale.key,reportLocale)===scale.key?scale.label:labelFor(scale.key,reportLocale)}</dt>
     <dd>{t.current}: <strong>{number(scale.value)}</strong> · {t.range}: {number(scale.min)}–{number(scale.max)}
      {scale.prior!==null&&<p>{t.previous} ({scale.priorAt.slice(0,10)}): {number(scale.prior)} · {t.change}: {scale.delta>0?'+':''}{number(scale.delta)}</p>}
     </dd></div>)}</dl>
    {item.totalScales>item.scales.length&&<p>{t.more}</p>}
    <Link href={'/'+reportLocale+'/app/results/'+encodeURIComponent(item.resultId)} prefetch={false}>{t.report}</Link>
   </details>)}
   <p><Link href={'/'+reportLocale+'/app/history'} prefetch={false}>{t.history}</Link></p>
   <p><Link href={'/'+lang+'/app/daybook/self-discovery?version=13'} prefetch={false}>{t.course}</Link></p>
  </>}
 </section>
}
