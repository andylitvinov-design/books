'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {v13Progress,launchV13Measurement} from '@/lib/app/personality-v13-progress.mjs'
import Link from 'next/link'
import {buildExplorerEntries} from '@/lib/assessments/test-explorer'
import {verifiedHistoryResult} from '@/lib/assessments/verified-history'
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from '@/lib/app/personality-assessment-v13.mjs'
import {v13LibraryHref,v13OwnedHistory,v13RetakeHref,v13SourceQuery} from '@/lib/app/personality-v13-journey.mjs'
import {TestDynamics} from './test-dynamics'
import styles from './self-discovery.module.css'
const copy={
 ru:{title:'Моё самопознание',intro:'4 модуля · 16 занятий. Здесь можно открыть уже доступные методики библиотеки и посмотреть сохранённые личные измерения. Остальные методики V13.1 проходят проверку.',legacy:'Действующий курс V8',signin:'Войдите, чтобы открыть тесты и личные результаты.',loading:'Загружаем ваш кабинет…',error:'Не удалось подтвердить загрузку.',retry:'Повторить',lesson:'Занятие',items:'вопросов',min:'мин',open:'Открыть тест',pending:'Ожидает проверки или регистрации',unavailable:'Пока недоступно в бесплатном курсе',report:'Отчёт модуля: личная история тестов',note:'Здесь учитываются результаты той же методики из всей вашей личной истории, а не факт завершения занятия. Тесты с неподтверждёнными версиями и различными языками не объединяются. Это самооценка, не диагноз.',wellbeing:'Практическое занятие 1 · Моё самочувствие',source:'Язык оригинального опросника',no:'Пока нет подтверждённых результатов',all:'Вся история тестов',unvalidated:'Перевод HH, самостоятельная валидация не подтверждена.'},
 en:{title:'My self-discovery',intro:'4 modules · 16 lessons. Open currently available library questionnaires and review saved personal measurements. The other V13.1 instruments are under review.',legacy:'Current V8 course',signin:'Sign in to open tests and your personal results.',loading:'Opening your account…',error:'Loading could not be confirmed.',retry:'Retry',lesson:'Lesson',items:'items',min:'min',open:'Open test',pending:'Pending review or registration',unavailable:'Not currently available in the free course',report:'Module report: personal test history',note:'Matching results from your entire private test history are shown, not proof of lesson completion. Unverified or different-language versions are not combined. Self-assessment, not a diagnosis.',wellbeing:'Lesson 1 · My wellbeing',source:'Questionnaire language',no:'No verified results yet',all:'Full test history',unvalidated:'HH translation, not independently validated.'},
 es:{title:'Mi autoconocimiento',intro:'4 módulos · 16 lecciones. Abre los cuestionarios disponibles de la biblioteca y consulta tus mediciones personales guardadas. Las otras pruebas V13.1 están en revisión.',legacy:'Curso V8 disponible',signin:'Inicia sesión para abrir las pruebas y tus resultados.',loading:'Abriendo tu cuenta…',error:'No se confirmó la carga.',retry:'Reintentar',lesson:'Lección',items:'preguntas',min:'min',open:'Abrir prueba',pending:'Pendiente de revisión o registro',unavailable:'No disponible por ahora en el curso gratuito',report:'Informe del módulo: historial personal',note:'Se muestran los resultados compatibles de todo tu historial privado, no la finalización de una lección. No se combinan versiones no verificadas ni idiomas distintos. Autoevaluación, no diagnóstico.',wellbeing:'Lección 1 · Mi bienestar',source:'Idioma del cuestionario',no:'Aún no hay resultados verificados',all:'Historial completo',unvalidated:'Traducción HH, sin validación independiente.'}
}
const progressCopy={ru:{label:'Подтверждённые тесты программы',measured:'Измерено',started:'Начато · можно продолжить',unknown:'Связь с результатом не подтверждена',loading:'Проверяем сохранённые прохождения…',error:'Не удалось подтвердить сохранение. Повторите тот же тест.',retry:'Перепроверить прохождения',privacy:'Связь с тестированием сохраняется в личном Daybook. Баллы и ответы остаются в единой базе тестов.',unavailable:'Не измерено: требуется регистрация или допуск',retake:'Повторить тест',reviewed:'Все методики занятия измерены',partial:'Измерено в этом занятии'},en:{label:'Verified programme measurements',measured:'Measured',started:'Started · resume available',unknown:'Result link not confirmed',loading:'Checking saved measurements…',error:'Could not confirm saving. Retry the same test.',retry:'Check saved measurements again',privacy:'The private Daybook stores the run link only. Answers and scores remain in the canonical test database.',unavailable:'Not measured: registration or admission required',retake:'Retake test',reviewed:'All lesson instruments measured',partial:'Measured in this lesson'},es:{label:'Mediciones verificadas del programa',measured:'Medido',started:'Iniciado · puedes continuar',unknown:'No se confirmó el vínculo al resultado',loading:'Comprobando las mediciones guardadas…',error:'No se confirmó el guardado. Reintenta la misma prueba.',retry:'Volver a comprobar las mediciones',privacy:'El Daybook privado guarda solo el vínculo. Las respuestas y puntuaciones permanecen en la base única.',unavailable:'Sin medir: falta registro o aprobación',retake:'Repetir prueba',reviewed:'Todas las pruebas de la lección medidas',partial:'Medido en esta lección'}}
export default function PersonalityAssessmentV13Hub({locale='en',state,onRetry,onSessionLost,signIn}){
 const t=copy[locale]||copy.en, ready=state.phase==='ready'&&Boolean(state.id)
 const entries=useMemo(()=>ready?{en:buildExplorerEntries({locale:'en',audience:'account'}),ru:buildExplorerEntries({locale:'ru',audience:'account'})}:{},[ready])
 const x=progressCopy[locale]||progressCopy.en
 const [journal,setJournal]=useState({phase:'loading',entries:[]}),[retry,setRetry]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const active=useRef(null),pending=useRef(null),inFlight=useRef(false)
 useEffect(()=>{
  const token={};active.current=token;pending.current=null;inFlight.current=false;setBusy(false);setError(false);setJournal({phase:'loading',entries:[]})
  if(ready)collectJournalExport(appFetch,state.id,()=>active.current===token).then(data=>{if(active.current===token)setJournal({phase:'ready',entries:data.entries})}).catch(e=>{if(active.current===token){if(e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED')onSessionLost?.();else setJournal({phase:'error',entries:[]})}})
  return()=>{active.current=null;pending.current?.saver?.discard();pending.current=null;inFlight.current=false}
 },[ready,state.id,retry,onSessionLost])
 const confirmed=ready&&journal.phase==='ready'
 const progress=useMemo(()=>v13Progress(journal.entries,state.results,state.runs,state.id,verifiedHistoryResult),[journal.entries,state.results,state.runs,state.id])
 const allSlots=modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
 const total=confirmed?allSlots.filter(s=>progress.get(s.slotId)?.measured.length).length:0
 const retake=id=>v13RetakeHref(id,locale,entries)
 async function launch(s,p){
  if(!confirmed||inFlight.current)return
  const token=active.current;inFlight.current=true;setBusy(true);setError(false)
  try{const href=await launchV13Measurement({slot:s,pin:p,locale,entries:entries[p.locale]||[],owner:state.id,fetcher:appFetch,pending,isCurrent:()=>active.current===token});if(active.current===token)window.location.assign(href)}catch(e){if(active.current===token){if(e?.status===401||e?.status===403&&e?.code!=='V13_TEST_UNAVAILABLE'||e?.code==='ACCOUNT_CHANGED')onSessionLost?.();else setError(true)}}finally{if(active.current===token){inFlight.current=false;setBusy(false)}}
 }
 const launchRetake=id=>{for(const s of allSlots){const p=s.pins.find(p=>p.id===id);if(p&&retake(id)){void launch(s,p);return}}}
 return <main className={styles.page} data-cabinet-theme="daybook" data-personality-assessment-v13-hub>
  <header className={styles.hero}><h1>{t.title}</h1><p>{t.intro}</p></header>
  <section className={styles.panel}>
   <Link className={styles.action} href={'/'+locale+'/app/daybook/self-discovery'} prefetch={false}>{t.legacy} →</Link>
   {locale==='ru'&&<Link className={styles.action} href="/ru/app/daybook/self-discovery/wellbeing" prefetch={false}>{t.wellbeing} →</Link>}
   {!ready&&<p role={state.phase==='error'?'alert':'status'}>{state.phase==='error'?t.error:state.phase==='guest'?t.signin:t.loading}</p>}
   {state.phase==='guest'&&signIn}{state.phase==='error'&&<button type="button" className={styles.action} onClick={onRetry}>{t.retry}</button>}
  </section>
  {ready&&<section className={styles.panel} data-v13-verified-progress><h2>{x.label}</h2><p>{confirmed?total+' / '+allSlots.length:x.loading}</p>{confirmed&&<progress max={allSlots.length} value={total} aria-label={x.label}/>}<p>{x.privacy}</p>{journal.phase==='error'&&<button type="button" className={styles.action} onClick={()=>setRetry(n=>n+1)}>{x.retry}</button>}{error&&<p role="alert">{x.error}</p>}</section>}
  {modules.map((m,mi)=>{
   const slots=m.lessons.flatMap(l=>l.tests)
   const history=ready?v13OwnedHistory(slots,state.results,state.id,verifiedHistoryResult):[]
   const measured=confirmed?slots.filter(s=>progress.get(s.slotId)?.measured.length).length:0
   return <section className={styles.panel} key={m.id} data-v13-module={mi+1}>
    <h2>{mi+1}. {m.title[locale]}</h2>{confirmed&&<p>{x.measured}: {measured} / {slots.length}</p>}
    {m.lessons.map((l,li)=><details key={l.id} data-v13-lesson={mi*4+li+1}><summary className={styles.action}>{t.lesson} {mi*4+li+1}. {l.title[locale]}</summary>{confirmed&&<p>{l.tests.every(s=>progress.get(s.slotId)?.measured.length)?x.reviewed:x.partial+': '+l.tests.filter(s=>progress.get(s.slotId)?.measured.length).length+' / '+l.tests.length}</p>}
     <ul className={styles.catalog}>{l.tests.map(s=><li key={s.slotId}><div><strong>{s.name}</strong><small>{s.scales[locale]} · {s.expectedQuestionCount} {t.items} · {s.min}–{s.max} {t.min}</small>
      {confirmed&&progress.get(s.slotId)?.measured.length>0&&<small data-v13-measured>{x.measured}: {progress.get(s.slotId).measured.length}</small>}{confirmed&&progress.get(s.slotId)?.started.length>0&&<small>{x.started}</small>}{confirmed&&progress.get(s.slotId)?.unverified>0&&<small>{x.unknown}</small>}
      {s.pins.length===0||s.registryStatus!=='registered-reference'?<small>{x.unavailable}</small>:ready?s.pins.map(p=>{
       const href=v13LibraryHref(s,p,locale,entries[p.locale]||[])
       return <div key={p.id}><small>{t.source}: {p.locale.toUpperCase()}{p.translationVersion.includes('unvalidated')?' · '+t.unvalidated:''}</small>{href?<button type="button" className={styles.action} disabled={!confirmed||busy||Boolean(pending.current&&(pending.current.slotId!==s.slotId||pending.current.definitionId!==p.id))} onClick={()=>void launch(s,p)}>{progress.get(s.slotId)?.measured.some(r=>r.definitionId===p.id)?x.retake:t.open} ({p.locale.toUpperCase()}) →</button>:<small>{t.unavailable}</small>}</div>
      }):null}
     </div></li>)}</ul>
    </details>)}
    {ready&&<details data-v13-module-report={mi+1}><summary className={styles.action}>{t.report} · {history.length}</summary>
     <p>{t.note}</p>{history.length===0?<p>{t.no}</p>:['en','ru'].map(lang=>{
      const rows=history.filter(r=>r.instrumentLocale===lang)
      return rows.length>0?<div key={lang}><h3>{t.source}: {lang.toUpperCase()}</h3><TestDynamics results={rows} locale={locale==='es'?'en':locale} resultSourceQuery={v13SourceQuery(locale)} canRetake={id=>confirmed&&!pending.current&&Boolean(retake(id))} busy={busy} onRetake={launchRetake}/></div>:null
     })}
    </details>}
   </section>
  })}
  {ready&&<section className={styles.panel}><Link className={styles.action} href={'/'+(locale==='es'?'en':locale)+'/app/history'} prefetch={false}>{t.all} →</Link><p>{t.note}</p></section>}
 </main>
}
