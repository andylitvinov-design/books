'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,BarChart3,BookOpen,Check,ChevronDown,ChevronRight,Flower2,Layers,Lock,MessageCircle,Play} from 'lucide-react'
import {journeyCards,journeyCurrent,journeyMeasurementSummary,journeyLessonAction} from '@/lib/app/personality-v13-course-path.mjs'
import pathStyles from './personality-v13-path.module.css'
import PersonalityV13LessonPlayer from './personality-v13-lesson-player'
import V13WhoResult from './v13-who-result'
import V13ExternalResult from './v13-external-result'
import {hasExternalForm,externalRecorded,externalRecords,displayedExternalValues} from '@/lib/app/v13-external-results.mjs'
import {v14Lesson as v13Lesson} from '@/lib/app/personality-v13-lesson-flow.mjs'
import {completedV13RailSlots} from '@/lib/app/personality-v13-lesson-rail.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {v13Progress,launchV13Measurement} from '@/lib/app/personality-v13-progress.mjs'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {buildExplorerEntries} from '@/lib/assessments/test-explorer'
import {v14LocalizedEntries} from '@/lib/app/personality-v14-localized-entry.mjs'
import {verifiedHistoryResult} from '@/lib/assessments/verified-history'
import {V14_COURSE_MODULES as modules,V14_COURSE_X,v14ReuseHistory} from '@/lib/app/personality-v14-course.mjs'
import {v13LibraryHref,v13OwnedHistory,v13RetakeHref,v13SourceQuery} from '@/lib/app/personality-v13-journey.mjs'
import {v13LanguagePins,v13AutomaticResumePin} from '@/lib/app/personality-v13-language.mjs'
import {TestDynamics} from './test-dynamics'
import {celebrationLessonProgress} from '@/lib/app/test-completion-celebration.mjs'
import PersonalityStar from './personality-star'
import styles from './self-discovery.module.css'
const V13InlineRunner=dynamic(()=>import('./app-workspace').then(m=>m.V13InlineRunner))
const copy={
 ru:{title:'Моё самопознание',intro:'4 модуля · 16 занятий. Здесь можно открыть уже доступные методики библиотеки и посмотреть сохранённые личные измерения. Остальные методики V14.1 проходят проверку.',legacy:'Действующий курс V8',signin:'Войдите, чтобы открыть тесты и личные результаты.',loading:'Загружаем ваш кабинет…',error:'Не удалось подтвердить загрузку.',retry:'Повторить',lesson:'Занятие',items:'вопросов',min:'мин',open:'Открыть тест',pending:'Ожидает проверки или регистрации',unavailable:'Пока недоступно в бесплатном курсе',report:'Отчёт модуля: личная история тестов',note:'Здесь учитываются результаты той же методики из всей вашей личной истории, а не факт завершения занятия. Тесты с неподтверждёнными версиями и различными языками не объединяются. Это самооценка, не диагноз.',wellbeing:'Практическое занятие 1 · Моё самочувствие',source:'Язык оригинального опросника',no:'Пока нет подтверждённых результатов',all:'Вся история тестов',unvalidated:'Перевод HH, самостоятельная валидация не подтверждена.'},
 en:{title:'My self-discovery',intro:'4 modules · 16 lessons. Open currently available library questionnaires and review saved personal measurements. The other V14.1 instruments are under review.',legacy:'Current V8 course',signin:'Sign in to open tests and your personal results.',loading:'Opening your account…',error:'Loading could not be confirmed.',retry:'Retry',lesson:'Lesson',items:'items',min:'min',open:'Open test',pending:'Pending review or registration',unavailable:'Not currently available in the free course',report:'Module report: personal test history',note:'Matching results from your entire private test history are shown, not proof of lesson completion. Unverified or different-language versions are not combined. Self-assessment, not a diagnosis.',wellbeing:'Lesson 1 · My wellbeing',source:'Questionnaire language',no:'No verified results yet',all:'Full test history',unvalidated:'HH translation, not independently validated.'},
 es:{title:'Mi autoconocimiento',intro:'4 módulos · 16 lecciones. Abre los cuestionarios disponibles de la biblioteca y consulta tus mediciones personales guardadas. Las otras pruebas V14.1 están en revisión.',legacy:'Curso V8 disponible',signin:'Inicia sesión para abrir las pruebas y tus resultados.',loading:'Abriendo tu cuenta…',error:'No se confirmó la carga.',retry:'Reintentar',lesson:'Lección',items:'preguntas',min:'min',open:'Abrir prueba',pending:'Pendiente de revisión o registro',unavailable:'No disponible por ahora en el curso gratuito',report:'Informe del módulo: historial personal',note:'Se muestran los resultados compatibles de todo tu historial privado, no la finalización de una lección. No se combinan versiones no verificadas ni idiomas distintos. Autoevaluación, no diagnóstico.',wellbeing:'Lección 1 · Mi bienestar',source:'Idioma del cuestionario',no:'Aún no hay resultados verificados',all:'Historial completo',unvalidated:'Traducción HH, sin validación independiente.'}
}
const progressCopy={ru:{label:'Подтверждённые тесты программы',measured:'Измерено',started:'Начато · можно продолжить',unknown:'Связь с результатом не подтверждена',loading:'Проверяем сохранённые прохождения…',error:'Не удалось подтвердить сохранение. Повторите тот же тест.',retry:'Перепроверить прохождения',privacy:'Связь с тестированием сохраняется в личном Daybook. Баллы и ответы остаются в единой базе тестов.',unavailable:'Не измерено: требуется регистрация или допуск',retake:'Повторить тест',reviewed:'Все методики занятия измерены',partial:'Измерено в этом занятии'},en:{label:'Verified programme measurements',measured:'Measured',started:'Started · resume available',unknown:'Result link not confirmed',loading:'Checking saved measurements…',error:'Could not confirm saving. Retry the same test.',retry:'Check saved measurements again',privacy:'The private Daybook stores the run link only. Answers and scores remain in the canonical test database.',unavailable:'Not measured: registration or admission required',retake:'Retake test',reviewed:'All lesson instruments measured',partial:'Measured in this lesson'},es:{label:'Mediciones verificadas del programa',measured:'Medido',started:'Iniciado · puedes continuar',unknown:'No se confirmó el vínculo al resultado',loading:'Comprobando las mediciones guardadas…',error:'No se confirmó el guardado. Reintenta la misma prueba.',retry:'Volver a comprobar las mediciones',privacy:'El Daybook privado guarda solo el vínculo. Las respuestas y puntuaciones permanecen en la base única.',unavailable:'Sin medir: falta registro o aprobación',retake:'Repetir prueba',reviewed:'Todas las pruebas de la lección medidas',partial:'Medido en esta lección'}}

const pathCopy={
 ru:{back:'К курсам',subtitle:'4 модуля · 16 занятий · Бесплатно',dialog:'Диалог',description:'Описание',feed:'Лента сессий',results:'Результаты',module:'Модуль',current:'Текущее',done:'Завершено',locked:'Пока недоступно',available:'Доступно',next:'Продолжить занятие',startLesson:'Пройти занятие',openLesson:'Открыть занятие',choose:'Выберите занятие',practice:'Открыть практическое занятие',partial:'Часть методик ещё готовится',measured:'Измерено',progress:'Завершено занятий',pending:'Прогресс пока не подтверждён',allDone:'Все занятия завершены',about:'О методиках и версиях',sub:['Восстановление ресурсов, стресс и баланс','Близость, доверие и общение','Характер, ценности, внутренние опоры','Дело, деньги, ресурсы и качество жизни'],history:'Личная история тестов',program:'Подтверждённые прохождения курса',nativeNote:'Отдельная практика: её отчёт не заменяет результаты канонических тестов.'},
 en:{back:'My courses',subtitle:'4 modules · 16 lessons · Free',dialog:'Chat',description:'Description',feed:'Session path',results:'Results',module:'Module',current:'Current',done:'Completed',locked:'Not yet available',available:'Available',next:'Continue lesson',startLesson:'Start lesson',openLesson:'Open lesson',choose:'Choose a lesson',practice:'Open practical lesson',partial:'Some instruments are still being prepared',measured:'Measured',progress:'Lessons completed',pending:'Progress not confirmed yet',allDone:'All lessons completed',about:'About instruments and versions',sub:['Resources, stress and balance','Closeness, trust and connection','Character, values and inner support','Work, money, resources and quality of life'],history:'Personal test history',program:'Verified course attempts',nativeNote:'Separate practice: its report does not replace canonical test results.'},
 es:{back:'Mis cursos',subtitle:'4 módulos · 16 lecciones · Gratis',dialog:'Diálogo',description:'Descripción',feed:'Sesiones',results:'Resultados',module:'Módulo',current:'Actual',done:'Completada',locked:'Aún no disponible',available:'Disponible',next:'Continuar lección',startLesson:'Iniciar lección',openLesson:'Abrir lección',choose:'Elige una lección',practice:'Abrir práctica',partial:'Algunas pruebas aún se preparan',measured:'Medido',progress:'Lecciones completadas',pending:'Progreso aún sin confirmar',allDone:'Todas las lecciones completadas',about:'Sobre pruebas y versiones',sub:['Recursos, estrés y equilibrio','Cercanía, confianza y comunicación','Carácter, valores y apoyo interior','Trabajo, dinero, recursos y calidad de vida'],history:'Historial personal',program:'Intentos verificados del curso',nativeNote:'Práctica independiente: su informe no sustituye resultados de pruebas canónicas.'}
}
const art=['my-page-course-stones.webp','reiki-week-sunrise-approved.webp','my-page-mountain-sunrise.webp','reiki-week-world-tree-approved.webp']
const hero='/images/holistic-house/reiki-approved-sunrise-v3.webp'
export default function PersonalityAssessmentV13Hub({locale='en',state:initialState,onRetry,onSessionLost,signIn,initialResults=false,initialLesson=null,initialPractice=false,initialAudio=false}){
 const [snapshot,setSnapshot]=useState(null),[inlineRun,setInlineRun]=useState(null),[practiceLesson,setPracticeLesson]=useState(null)
 const state=snapshot?.id===initialState.id&&initialState.phase==='ready'?snapshot:initialState
 const t=copy[locale]||copy.en, ready=state.phase==='ready'&&Boolean(state.id)
 const entries=useMemo(()=>{if(!ready)return {};const en=buildExplorerEntries({locale:'en',audience:'account',localizedAssessmentIds:state.localizedAssessmentIds});return {en,ru:v14LocalizedEntries(en,buildExplorerEntries({locale:'ru',audience:'account'}),'ru',state.localizedAssessmentIds,{selfDiscovery:true}),es:v14LocalizedEntries(en,buildExplorerEntries({locale:'es',audience:'account'}),'es',state.localizedAssessmentIds)}},[ready,state.localizedAssessmentIds])
 const x=progressCopy[locale]||progressCopy.en
 const [journal,setJournal]=useState({phase:'loading',entries:[]}),[retry,setRetry]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const active=useRef(null),pending=useRef(null),inFlight=useRef(false)
 useEffect(()=>{
  const token={};active.current=token;pending.current=null;inFlight.current=false;setBusy(false);setError(false);setJournal({phase:'loading',entries:[]})
  if(ready)collectJournalExport(appFetch,state.id,()=>active.current===token).then(data=>{if(active.current===token)setJournal({phase:'ready',accountId:state.id,entries:data.entries})}).catch(e=>{if(active.current===token){if(e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED')onSessionLost?.();else setJournal({phase:'error',entries:[]})}})
  return()=>{active.current=null;pending.current?.saver?.discard();pending.current=null;inFlight.current=false}
 },[ready,state.id,retry,onSessionLost])
 const confirmed=ready&&journal.phase==='ready'&&journal.accountId===state.id
 const progress=useMemo(()=>v14ReuseHistory(v13Progress(confirmed?journal.entries:[],state.results,state.runs,state.id,verifiedHistoryResult),state.results,confirmed?state.id:null,v13OwnedHistory,verifiedHistoryResult),[confirmed,journal.entries,state.results,state.runs,state.id])
 const allSlots=modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
 const retake=id=>v13RetakeHref(id,locale,entries)
 const v=pathCopy[locale]||pathCopy.en
 const [tab,setTab]=useState(initialResults?'results':'feed'),[opened,setOpened]=useState(null),[lessonNumber,setLessonNumber]=useState(initialLesson)
 const activeLesson=v13Lesson(lessonNumber)
 const currentNode=useRef(null),hasScrolled=useRef(false),interacted=useRef(false)
 const availablePins=slot=>v13LanguagePins(slot.pins.filter(p=>v13LibraryHref(slot,p,locale,entries[p.locale]||[])),locale)
 const canResume=(slot,record)=>Boolean(v13AutomaticResumePin(availablePins(slot),locale,record))
 const cards=journeyCards(modules,progress,confirmed,slot=>availablePins(slot).length>0,false,null,slot=>hasExternalForm(slot)?{recorded:externalRecorded(journal.entries,slot)}:null,canResume)
 const current=journeyCurrent(cards)
 const selectedLesson=cards.flatMap(c=>c.lessons).find(l=>l.number===opened)
 const footerLesson=current
 const measurementSummary=confirmed?journeyMeasurementSummary(cards):null
 const measurementCopy=({ru:{available:'Измерено из доступных методик',unavailable:'Пока недоступны'},en:{available:'Measured among available instruments',unavailable:'Not yet available'},es:{available:'Medidas entre las pruebas disponibles',unavailable:'Aún no disponibles'}})[locale]||{available:'Measured among available instruments',unavailable:'Not yet available'}
 const completed=cards.flatMap(c=>c.lessons).filter(l=>l.done).length
 const externalSlots=allSlots.filter(hasExternalForm),externalSaved=confirmed?externalSlots.filter(s=>externalRecorded(journal.entries,s)).length:0
 const allPractices=cards.flatMap(c=>c.lessons).filter(l=>l.practiceDone).length
 const externalSummary=({ru:{scores:'Внешние личные результаты',lessons:'Занятия с сохранёнными базовыми показателями (включая внешние и историю)'},en:{scores:'External self-entered results',lessons:'Lessons with basic scores recorded (including external and history)'},es:{scores:'Resultados personales externos',lessons:'Lecciones con resultados básicos guardados (incluidos externos e historial)'}})[locale]
 useEffect(()=>{
  if(confirmed&&!hasScrolled.current&&!interacted.current&&tab==='feed'&&currentNode.current&&(completed>0||current?.started)){
   hasScrolled.current=true;currentNode.current.scrollIntoView({block:'start',behavior:'auto'})
  }
 },[confirmed,completed,current?.started,tab])
 function selectLesson(number){
  interacted.current=true;setTab('feed');setOpened(old=>old===number?null:number)
 }
 function openLesson(target){
  const action=journeyLessonAction(target,confirmed)
  if(action==='locked'||busy)return
  interacted.current=true;setTab('feed')
  setPracticeLesson(action==='next'||action==='openLesson'?target.number:null)
  setLessonNumber(target.number);setOpened(null)
 }
 async function returnToPractice(token=active.current){
  const owner=state.id
  const [boot,saved]=await Promise.all([appFetch('bootstrap',undefined,'GET',{accountId:owner}),collectJournalExport(appFetch,owner,()=>active.current===token)])
  if(active.current!==token)return
  if(boot.account.id!==owner||boot.account.onboardingState!=='active'||boot.results.some(r=>r?.accountId&&r.accountId!==owner))throw Object.assign(Error('ACCOUNT_CHANGED'),{code:'ACCOUNT_CHANGED'})
  setSnapshot({...state,results:boot.results,runs:boot.runs,localizedAssessmentIds:boot.localizedAssessmentIds||[]})
  setJournal({phase:'ready',accountId:owner,entries:saved.entries})
  setInlineRun(null)
 }
 async function closeInline(){
  try{await returnToPractice()}catch(e){if(e?.status===401||e?.status===403||e?.code==='ACCOUNT_CHANGED'){onSessionLost?.();return}throw e}
 }
 async function launch(s,p,lessonFlow=false,audio=false){
  const selectedLesson=lessonFlow?v13Lesson(s.lesson):null
  if(!confirmed||inFlight.current||lessonFlow&&!selectedLesson)return
  const token=active.current;inFlight.current=true;setBusy(true);setError(false)
  try{const target=await launchV13Measurement({slot:s,pin:p,locale,entries:entries[p.locale]||[],owner:state.id,fetcher:appFetch,pending,lessonFlow,audio,inline:lessonFlow,isCurrent:()=>active.current===token});if(active.current===token){if(lessonFlow){setTab('feed');setLessonNumber(selectedLesson.number);setPracticeLesson(selectedLesson.number);if(target.completed)await returnToPractice(token);else setInlineRun({...target,owner:state.id,lesson:selectedLesson.number,locale:p.locale,audio,lessonProgress:celebrationLessonProgress(selectedLesson.lesson.tests,progress,s.slotId)})}else window.location.assign(target)}}catch(e){if(active.current===token){if(e?.status===401||e?.status===403&&e?.code!=='V13_TEST_UNAVAILABLE'||e?.code==='ACCOUNT_CHANGED')onSessionLost?.();else setError(true)}}finally{if(active.current===token){inFlight.current=false;setBusy(false)}}
 }
 const launchRetake=id=>{for(const s of allSlots){const p=s.pins.find(p=>p.id===id);if(p&&retake(id)){void launch(s,p,true);return}}}

 if(ready&&confirmed&&inlineRun?.owner===state.id&&inlineRun.lesson===activeLesson?.number)return <V13InlineRunner key={state.id+':'+inlineRun.runId} id={inlineRun.runId} owner={state.id} definitionId={inlineRun.definitionId} locale={inlineRun.locale} displayLocale={locale} lesson={inlineRun.lesson} audio={inlineRun.audio} completedSlots={completedV13RailSlots(activeLesson.lesson,progress,confirmed,slot=>externalRecorded(journal.entries,slot))} onReturn={closeInline} lessonProgress={inlineRun.lessonProgress}/>
 if(ready&&activeLesson&&confirmed)return <PersonalityV13LessonPlayer key={state.id+':'+activeLesson.number} row={activeLesson} locale={locale} initialPractice={practiceLesson===activeLesson.number||initialPractice&&initialLesson===activeLesson.number} initialAudio={initialAudio&&initialLesson===activeLesson.number} confirmed={confirmed} progress={progress} entries={entries} busy={busy} error={error} pending={pending.current} owner={state.id} journalEntries={journal.entries} onWhoSaved={entry=>setJournal(old=>old.phase==='ready'&&old.accountId===state.id?{...old,entries:[entry,...old.entries.filter(x=>x.id!==entry.id)]}:old)} onLaunch={(s,p,audio)=>launch(s,p,true,audio)} onExit={()=>{setPracticeLesson(null);if(initialLesson)window.location.assign('/'+locale+'/app/daybook/self-discovery?version=13');else{setLessonNumber(null);setOpened(null)}}}/>
 return <main className={styles.page+' '+pathStyles.page} data-cabinet-theme="daybook" data-personality-assessment-v13-hub>
  <header className={pathStyles.hero} style={{backgroundImage:'linear-gradient(90deg,#172d1bea 0%,#263922ab 48%,#60472033 100%),url('+hero+')'}}>
   <div className={pathStyles.brand}><Link href={'/'+locale+'/my-page#my-courses'} aria-label={v.back} prefetch={false}><ArrowLeft size={23}/></Link><Flower2 size={35} aria-hidden="true"/><span>Holistic House<small>MY COACH</small></span><select className={pathStyles.language} data-v13-page-language aria-label={locale==='ru'?'Язык страницы':locale==='es'?'Idioma de la página':'Page language'} value={locale} disabled={busy} onChange={event=>{
    const next=event.target.value
    if(!['en','ru','es'].includes(next)||next===locale)return
    const {pathname,search,hash}=window.location
    window.location.assign(pathname.replace(/^\/(en|ru|es)(?=\/|$)/,'/'+next)+search+hash)
   }}><option value="en" lang="en">EN</option><option value="ru" lang="ru">RU</option><option value="es" lang="es">ES</option></select><button type="button" data-daybook-inline-help aria-label="iHelp" aria-haspopup="dialog" aria-controls="hh-ihelp-panel" onClick={()=>window.dispatchEvent(new Event('hh:open-ihelp'))}><MessageCircle size={17} aria-hidden="true"/> iHelp</button></div>
   <h1>{t.title}</h1><p>{v.subtitle} · V14.1</p>
  </header>
  <nav className={pathStyles.tabs} aria-label={t.title}>
   <Link href={'/'+(locale==='es'?'en':locale)+'/app/messages?section=ai'} prefetch={false}><MessageCircle size={23} aria-hidden="true"/><span>{v.dialog}</span></Link>
   <Link href={'/'+locale+'/my-coach/programs/personality-assessment'} prefetch={false}><BookOpen size={23} aria-hidden="true"/><span>{v.description}</span></Link>
   <button type="button" aria-pressed={tab==='feed'} onClick={()=>{interacted.current=true;setTab('feed')}}><Layers size={23} aria-hidden="true"/><span>{v.feed}</span></button>
   <button type="button" aria-pressed={tab==='results'} onClick={()=>{interacted.current=true;setTab('results')}}><BarChart3 size={23} aria-hidden="true"/><span>{v.results}</span></button>
  </nav>
  {!ready&&<section className={pathStyles.notice}><p role={state.phase==='error'?'alert':'status'}>{state.phase==='error'?t.error:state.phase==='guest'?t.signin:t.loading}</p>{state.phase==='guest'&&signIn}{state.phase==='error'&&<button type="button" className={pathStyles.secondary} onClick={onRetry}>{t.retry}</button>}</section>}
  {tab==='feed'&&ready&&<section className={pathStyles.progress} data-v13-verified-progress><div><strong>{v.progress}</strong><span>{confirmed?completed+' / 16':v.pending}</span></div>{confirmed&&<><progress max={16} value={completed} aria-label={v.progress}/><b>{Math.round(completed/16*100)}%</b><p data-v13-external-summary>{externalSummary.scores}: {externalSaved}/{externalSlots.length} · {externalSummary.lessons}: {allPractices}/16</p>{measurementSummary&&<p data-v13-available-measurements>{measurementCopy.available}: {measurementSummary.measured} / {measurementSummary.measured+measurementSummary.remaining} · {measurementCopy.unavailable}: {measurementSummary.unavailable}</p>}</>}{journal.phase==='error'&&<button type="button" onClick={()=>setRetry(n=>n+1)}>{x.retry}</button>}{error&&<p role="alert">{x.error}</p>}</section>}
  {tab==='feed'&&<div className={pathStyles.timeline} data-v13-course-path>
  {cards.map((card,mi)=>{
   const m=modules[mi],active=current?.module===mi,finished=card.lessons.every(l=>l.done)
   const selected=card.lessons.find(l=>l.number===opened)
   const nextInModule=card.lessons.find(l=>l.number===current?.number)||card.lessons.find(l=>l.actionable&&!l.done)||card.lessons[0]
   return <section className={pathStyles.module} key={m.id} data-v13-module={mi+1} data-current={active?'true':undefined} ref={active?currentNode:null}>
    <div className={pathStyles.marker} data-status={finished?'done':active?'current':card.lessons.some(l=>l.available)?'available':'locked'} aria-hidden="true">{finished?<Check/>:active?<Play fill="currentColor"/>:card.lessons.some(l=>l.available)?<span>{mi+1}</span>:<Lock/>}</div>
    <button type="button" className={pathStyles.moduleHead} onClick={()=>selectLesson(nextInModule.number)} aria-expanded={Boolean(selected)}>
     <span className={pathStyles.art} aria-hidden="true" style={{backgroundImage:'url(/images/holistic-house/'+art[mi]+')'}}/>
     <span className={pathStyles.moduleText}><span className={pathStyles.moduleTop}><span>{v.module} {mi+1}</span>{confirmed&&<strong className={pathStyles.moduleBadge}>{active?v.current:Math.round(card.lessons.filter(l=>l.done).length/card.lessons.length*100)+'%'}</strong>}</span><strong className={pathStyles.moduleTitle}>{m.title[locale]}</strong><span className={pathStyles.moduleSub}>{v.sub[mi]}</span></span><ChevronRight className={pathStyles.arrow} size={22} aria-hidden="true"/>
    </button>
    <div className={pathStyles.lessonRail}>
     {card.lessons.map(l=>{
      const lesson=m.lessons[l.index],isCurrent=current?.number===l.number
      const status=isCurrent?'current':l.done?'done':l.available?'available':ready?'locked':'unknown'
      return <button key={lesson.id} type="button" id={'v13-lesson-'+l.number} data-v13-lesson={l.number} data-lesson-status={status} aria-current={isCurrent?'step':undefined} aria-expanded={opened===l.number} aria-label={t.lesson+' '+l.number+'. '+lesson.title[locale]+'. '+(v[status]||v.pending)} onClick={()=>selectLesson(l.number)}>
       <span className={pathStyles.node}>{status==='done'?<Check size={19}/>:status==='current'?<Play size={18} fill="currentColor"/>:status==='locked'?<Lock size={15}/>:l.number}</span><span className={pathStyles.lessonNo}>{t.lesson} {l.number}</span><strong>{lesson.title[locale]}</strong>
      </button>
     })}
    </div>
    {selected&&(()=>{const l=m.lessons[selected.index];return <section className={pathStyles.detail} data-v13-lesson-preview aria-label={l.title[locale]}><div className={pathStyles.detailHead}><h3>{l.title[locale]}</h3>{confirmed&&<small>{v.measured}: {selected.measured}/{l.tests.length}</small>}</div>
     <ul className={pathStyles.tests}>{l.tests.map(s=>{
      const record=confirmed?progress.get(s.slotId):null
      const measured=Boolean(record?.measured?.length||record?.history?.length)
      const available=confirmed&&availablePins(s).length>0
      const status=measured?x.measured:confirmed&&canResume(s,record)?x.started:confirmed&&externalRecorded(journal.entries,s)?externalSummary.scores:record?.unverified?x.unknown:confirmed&&!available&&!hasExternalForm(s)?v.locked:null
      return <li key={s.slotId}><span><strong>{s.name}</strong> <small>{s.tier==='A'?'Basic A':'Advanced B'}</small><small>{s.scales[locale]}</small></span>{status&&<small data-v13-measured={measured?'true':undefined} className={pathStyles.testStatus}>{measured&&<Check size={14} aria-hidden="true"/>}{status}</small>}</li>
     })}</ul><button type="button" className={pathStyles.primary+' '+pathStyles.lessonAction} data-v13-lesson-action={selected.number} disabled={busy||journeyLessonAction(selected,confirmed)==='locked'} onClick={()=>openLesson(selected)}><Flower2 size={22} aria-hidden="true"/>{v[journeyLessonAction(selected,confirmed)]}<ArrowRight size={21} aria-hidden="true"/></button></section>})()}
   </section>
  })}
  </div>}
  {tab==='results'&&<div className={pathStyles.results} data-v13-results-tab data-v13-lesson-scores>
   {ready&&<PersonalityStar key={state.id} locale={locale} progress={progress} confirmed={confirmed} results={state.results} owner={state.id} verify={verifiedHistoryResult} entries={entries} testCoverage={allSlots.filter(slot=>v13OwnedHistory([slot],state.results,state.id,verifiedHistoryResult).length||(confirmed&&hasExternalForm(slot)&&externalRecorded(journal.entries,slot))).length} renderGroups={({groupAxes,renderAxis})=>modules.map((m,mi)=>{
    const axes=groupAxes(mi),axisCount=axes.filter(a=>a.value!==null).length
    const slots=m.lessons.flatMap(l=>l.tests)
    const history=v13OwnedHistory(slots,state.results,state.id,verifiedHistoryResult)
    const measured=confirmed?slots.filter(s=>progress.get(s.slotId)?.measured.length).length:0
    const scoreCopy=({ru:{course:'В занятии',history:'Из личной истории',external:'Внешний результат · самостоятельный ввод',range:'Диапазон',tests:'Тесты с результатами',axes:'Измеренные оси',axisDetails:'Показатели звезды',empty:'Не измерено',open:'Подробнее',externalForm:'Внести внешний результат',externalEdit:'Внешний результат · просмотр и ввод',scoresNote:'Баллы тестов и лучи звезды измеряют разные свойства. История и самостоятельно введённые результаты не подтверждают завершение занятия.'},en:{course:'In this lesson',history:'From personal history',external:'External result · self-entered',range:'Range',tests:'Tests with results',axes:'Measured rays',axisDetails:'Star measures',empty:'Not measured',open:'Details',externalForm:'Enter external result',externalEdit:'External result · view or enter',scoresNote:'Test scores and star rays measure different constructs. History and self-entered scores do not prove lesson completion.'},es:{course:'En esta lección',history:'Del historial personal',external:'Resultado externo · autorregistrado',range:'Rango',tests:'Pruebas con resultados',axes:'Ejes medidos',axisDetails:'Medidas de la estrella',empty:'Sin medir',open:'Detalles',externalForm:'Introducir resultado externo',externalEdit:'Resultado externo · ver o introducir',scoresNote:'Las puntuaciones y los ejes miden constructos distintos. El historial y los resultados autorregistrados no acreditan la finalización.'}})[locale]
    const format=n=>new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(n)
    const slotRows=new Map(slots.map(slot=>{
     const course=confirmed?(progress.get(slot.slotId)?.measured||[]):[]
     const rows=v13OwnedHistory([slot],state.results,state.id,verifiedHistoryResult)
     const latest=Object.values(rows.reduce((out,r)=>{const k=r.instrumentLocale;if(!out[k]||Date.parse(r.measurementAt)>Date.parse(out[k].measurementAt))out[k]=r;return out},{}))
     const external=confirmed?externalRecords(journal.entries,slot.definitionKey):[]
     return [slot.slotId,{course,latest,external}]
    }))
    const testsWithResults=slots.filter(slot=>{const row=slotRows.get(slot.slotId);return row.latest.length||row.external.length}).length
    return <section className={pathStyles.report+' '+pathStyles.resultGroup} key={mi} data-v13-module-report={mi+1}>
     <details>
      <summary className={pathStyles.resultGroupHead}><span><strong>{mi+1}. {m.title[locale]}</strong><small>{scoreCopy.axes}: {axisCount}/{axes.length} · {scoreCopy.tests}: {testsWithResults}/{slots.length}</small></span><ChevronDown size={21} aria-hidden="true"/></summary>
      <div className={pathStyles.resultGroupBody}>
       <p>{v.program}: {confirmed?measured+' / '+slots.length:v.pending}</p>
       <details className={pathStyles.resultDisclosure}><summary>{scoreCopy.axisDetails}<ChevronDown size={17}/></summary>{axes.map(renderAxis)}</details>
       {m.lessons.map((lesson,li)=><section className={pathStyles.resultLesson} key={lesson.id||li} data-v13-lesson-score={mi*4+li+1}><h3>{mi*4+li+1}. {lesson.title[locale]}</h3>
        {lesson.tests.map(slot=>{
         const {course,latest,external}=slotRows.get(slot.slotId)
         const Result=slot.definitionKey==='who-5'?V13WhoResult:V13ExternalResult
         return <article className={pathStyles.resultTest} key={slot.slotId} data-v13-lesson-test={slot.definitionKey}>
          <div className={pathStyles.resultTestHead}><strong>{slot.name}</strong>{!latest.length&&!external.length?<small>{scoreCopy.empty}</small>:<small>{slot.tier==='A'?'Basic A':'Advanced B'}</small>}</div>
          <small className={pathStyles.resultConstruct}>{slot.scales[locale]}</small>
          {latest.map(r=><div className={pathStyles.resultAttempt} key={r.id}><small>{course.some(c=>c.id===r.id)?scoreCopy.course:scoreCopy.history} · {r.instrumentLocale.toUpperCase()} · {new Date(r.measurementAt).toLocaleDateString(locale)}</small>
           {(r.dimensions||[]).filter(d=>Number.isFinite(d.value)&&Number.isFinite(d.min)&&Number.isFinite(d.max)&&d.min<d.max&&d.value>=d.min&&d.value<=d.max).map(d=><div className={pathStyles.resultScale} key={d.key}><div><span>{d.sourceConstruct||d.label||slot.scales[locale]}</span><b>{format(d.value)}</b></div><meter min={d.min} max={d.max} value={d.value} aria-label={d.sourceConstruct||d.key}/><small>{scoreCopy.range} {format(d.min)}–{format(d.max)}</small></div>)}
           <Link className={pathStyles.resultLink} href={'/'+(r.instrumentLocale==='es'?'en':r.instrumentLocale)+'/app/results/'+encodeURIComponent(r.id)+'?'+v13SourceQuery(locale)} prefetch={false}>{scoreCopy.open} <ArrowRight size={15}/></Link>
          </div>)}
          {external.slice(0,slot.definitionKey==='ecr-rs'?external.length:1).map(r=><div className={pathStyles.resultAttempt} key={r.id}><small>{scoreCopy.external}{r.target?' · '+r.target:''}</small>{(slot.definitionKey==='who-5'?[{key:'who-5',label:{en:'Well-being',ru:'Благополучие',es:'Bienestar'},value:r.score,min:0,max:100}]:displayedExternalValues(r)).map(d=><div className={pathStyles.resultScale} key={d.key}><div><span>{d.label[locale]}</span><b>{format(d.value)}</b></div><meter min={d.min} max={d.max} value={d.value} aria-label={d.label[locale]}/><small>{scoreCopy.range} {format(d.min)}–{format(d.max)}</small></div>)}</div>)}
          {confirmed&&hasExternalForm(slot)&&<details className={pathStyles.resultDisclosure}><summary>{external.length?scoreCopy.externalEdit:scoreCopy.externalForm}<ChevronDown size={15}/></summary><Result slot={slot} locale={locale} owner={state.id} entries={journal.entries} onSaved={entry=>setJournal(old=>old.phase==='ready'&&old.accountId===state.id?{...old,entries:[entry,...old.entries.filter(x=>x.id!==entry.id)]}:old)}/></details>}
         </article>
        })}
       </section>)}
       <details className={pathStyles.resultDisclosure}><summary>{v.history} · {history.length}<ChevronDown size={19}/></summary><p>{t.note}</p>{history.length===0?<p>{t.no}</p>:['en','ru','es'].map(lang=>{
        const rows=history.filter(r=>r.instrumentLocale===lang)
        return rows.length>0?<div key={lang}><h3>{t.source}: {lang.toUpperCase()}</h3><TestDynamics results={rows} locale={locale==='es'?'en':locale} resultSourceQuery={v13SourceQuery(locale)} canRetake={id=>confirmed&&!pending.current&&Boolean(retake(id))} busy={busy} onRetake={launchRetake}/></div>:null
       })}</details>
       <p>{scoreCopy.scoresNote}</p>
      </div>
     </details>
    </section>
   })}/>}
   {ready&&journal.phase==='error'&&<button type="button" className={pathStyles.secondary} onClick={()=>setRetry(n=>n+1)}>{x.retry}</button>}
   {ready&&<Link className={pathStyles.primary} href={'/'+(locale==='es'?'en':locale)+'/app/history'} prefetch={false}>{t.all} <ArrowRight size={19}/></Link>}
  </div>}
  <details className={pathStyles.about}><summary>{v.about}<ChevronDown size={18}/></summary><p>{t.intro}</p><p>{t.note}</p><p>{x.privacy}</p>{tab==='results'&&<div data-v14-shared-x><h3>BESSI-96 · X</h3><p>{({ru:'Единый дополнительный профиль навыков: 96 вопросов, семь лучей звезды. Пока методика не допущена; повторное прохождение по занятиям не требуется.',en:'One shared skills profile: 96 questions, seven star rays. Admission pending; no repeated lesson attempts.',es:'Un perfil de habilidades compartido: 96 preguntas, siete ejes. Pendiente de aprobación; sin repetir por lección.'})[locale]} · {V14_COURSE_X.axisIds.length}</p></div>}<Link href={'/'+locale+'/app/daybook/self-discovery'} prefetch={false}>{t.legacy} →</Link></details>
  {tab==='feed'&&ready&&confirmed&&!selectedLesson&&<footer className={pathStyles.footer}>{footerLesson?<button type="button" className={pathStyles.primary} onClick={()=>openLesson(footerLesson)} disabled={busy||journeyLessonAction(footerLesson,confirmed)==='locked'}><Flower2 size={24} aria-hidden="true"/>{v[journeyLessonAction(footerLesson,confirmed)]} {footerLesson.number}<ArrowRight size={22}/></button>:<button type="button" className={pathStyles.primary} onClick={()=>setTab('results')}>{completed===16?v.allDone:v.results}<ArrowRight size={22}/></button>}</footer>}
 </main>
}
