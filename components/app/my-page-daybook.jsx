'use client'
import CoachPromotionalPrice from '../coach-promotional-price'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import CoachSessionDocumentLink from './coach-session-document-link'
import {ArrowRight,Leaf,Flower2,Target,ChevronDown,ChevronLeft,ChevronRight,Play,Check,CheckCircle2,ClipboardList,Layers,Headphones,BarChart3} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {pendingDaybookActions,daybookActionHref,daybookTodayGrowthPractice,daybookSelectedSession,daybookPickerChoices,daybookCurrentCourse,daybookPrimaryPractice,daybookRailPracticeState,daybookIndependentPracticeCoaches,daybookJourneyProgress} from '@/lib/app/my-page-daybook.mjs'
import {collectJournalExport} from '@/lib/app/daybook-journal-export.mjs'
import {daybookRunReportHref} from '@/lib/app/daybook-report-route.mjs'
import {expressRelaxJournalProgress,expressRelaxNoteClosed} from '@/lib/coaching/express-relax.mjs'
import {readExpressRelaxCursor,expressRelaxCursorStage} from '@/lib/coaching/express-relax-resume.mjs'
import {readNativeElapsedTag} from '@/lib/coaching/native-attempt-clock.mjs'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {readRelaxTensionNote} from '@/lib/coaching/relax-tension-rating.mjs'
import ProtocolClientCorrection from './protocol-client-correction'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import {readNativeProtocolPageJournal} from '@/lib/coaching/native-protocol-page.mjs'
import DaybookCourseJourney,{JOURNEY_COPY} from './daybook-course-journey'
import {takeDreamsEntry} from '@/lib/app/dreams-practicum-entry.mjs'
import CoursePracticum from './course-practicum'
import styles from './my-page-daybook.module.css'
const COPY={
 en:{current:'Current course',none:'No course selected',select:'Switch active course',start:'Start New Session',practiceStart:'Start Practice',open:'Open Course',saved:'Saved Sessions',choose:'Choose New Course',goal:'Selected goal',chooseGoal:'Choose a goal',plan:'Today’s Practice',exercise:'Exercise',exercises:'exercises',loading:'Loading your practice…',unavailable:'Your practice could not be loaded.',empty:'No pending course practice for today.',courseTasks:'Course activities',resources:'Resources',dao:'Daoist Divination',video:'Video Meditations',energy:'Order Energy Support',min:'min',homework:'Homework from session',action:'Today’s action',journal:'My Journal',journalGoal:'Add goal to journal',extra:'My other actions',all:'All courses',session:'Session',of:'of',sessionStart:'Start Session',previous:'Previous session',next:'Next session',jump:'Choose session',sessionPractices:'Session Practices',practiceProgress:'Practices completed',complete:'Completed practice',incomplete:'Practice not completed',chooseCompact:'Choose Course',protocol:'Protocol',viewEdit:'View & Edit',noPrevious:'No previous session'},
 ru:{current:'Текущий курс',none:'Курс не выбран',select:'Сменить активный курс',start:'Новая сессия',practiceStart:'Начать практику',open:'Открыть курс',saved:'Мои сессии',choose:'Выбрать новый курс',goal:'Выбранная цель',chooseGoal:'Выбрать цель',plan:'Практики на сегодня',exercise:'Упражнение',exercises:'упр.',loading:'Загружаем практики…',unavailable:'Не удалось загрузить практики.',empty:'На сегодня нет незавершённых практик курса.',courseTasks:'Задания курса',resources:'Ресурсы',dao:'Даосское гадание',video:'Видео медитации',energy:'Заказать энергоподдержку',min:'мин',homework:'Задание после сессии',action:'Задача на сегодня',journal:'Мой дневник',journalGoal:'Добавить цель в дневник',extra:'Другие задачи',all:'Все курсы',session:'Сессия',of:'из',sessionStart:'Начать сессию',previous:'Предыдущая сессия',next:'Следующая сессия',jump:'Выбрать сессию',sessionPractices:'Практики сессии',practiceProgress:'Выполненные практики',complete:'Практика выполнена',incomplete:'Практика не выполнена',chooseCompact:'Выбрать курс',protocol:'Протокол',viewEdit:'Просмотр и правка',noPrevious:'Нет предыдущей сессии'},
 es:{current:'Curso actual',none:'Sin curso seleccionado',select:'Cambiar curso activo',start:'Nueva sesión',practiceStart:'Iniciar práctica',open:'Abrir curso',saved:'Sesiones guardadas',choose:'Elegir nuevo curso',goal:'Meta elegida',chooseGoal:'Elegir meta',plan:'Práctica de hoy',exercise:'Ejercicio',exercises:'ejercicios',loading:'Cargando prácticas…',unavailable:'No se pudieron cargar las prácticas.',empty:'No hay prácticas pendientes del curso hoy.',courseTasks:'Actividades del curso',resources:'Recursos',dao:'Adivinación taoísta',video:'Vídeos de meditación',energy:'Solicitar apoyo energético',min:'min',homework:'Tarea de la sesión',action:'Acción de hoy',journal:'Mi diario',journalGoal:'Añadir meta al diario',extra:'Otras acciones',all:'Todos los cursos',session:'Sesión',of:'de',sessionStart:'Iniciar sesión',previous:'Sesión anterior',next:'Sesión siguiente',jump:'Elegir sesión',sessionPractices:'Prácticas de la sesión',practiceProgress:'Prácticas completadas',complete:'Práctica completada',incomplete:'Práctica pendiente',chooseCompact:'Elegir curso',protocol:'Protocolo',viewEdit:'Ver y editar',noPrevious:'Sin sesión anterior'}
}
// Decorative Bagua mark: the eight distinct trigrams around a yin-yang.
function BaguaMark(){
 const trigrams=[[1,1,1],[0,1,1],[1,0,1],[0,0,1],[0,0,0],[1,0,0],[0,1,0],[1,1,0]]
 return <svg aria-hidden="true" className={styles.bagua} viewBox="0 0 100 100" fill="none">
  <path d="M33 3H67L97 33V67L67 97H33L3 67V33Z" fill="#173426" stroke="#edc77d" strokeWidth="3"/>
  <path d="M35 9H65L91 35V65L65 91H35L9 65V35Z" stroke="#b88a3f" strokeWidth="1"/>
  {trigrams.map((bits,i)=><g key={i} transform={'rotate('+i*45+' 50 50)'} stroke="#edc77d" strokeWidth="2.4">{bits.map((solid,j)=>solid?<path key={j} d={'M41 '+(13+j*5)+'h18'}/>:<path key={j} d={'M41 '+(13+j*5)+'h7m4 0h7'}/>)}</g>)}
  <circle cx="50" cy="50" r="20" fill="#edc77d" stroke="#edc77d" strokeWidth="1.5"/>
  <path d="M50 30a20 20 0 0 1 0 40a10 10 0 0 1 0-20a10 10 0 0 0 0-20Z" fill="#173426"/>
  <circle cx="50" cy="40" r="3" fill="#173426"/><circle cx="50" cy="60" r="3" fill="#edc77d"/>
 </svg>
}
export default function MyPageDaybook({locale='en',summary,actions,loading,unavailable,active=true}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const [selection,setSelection]=useState(null)
 const [courseMenuOpen,setCourseMenuOpen]=useState(false)
 const courseMenuRef=useRef(null),courseTriggerRef=useRef(null)
 const [expressData,setExpressData]=useState(null)
 const [expressRetry,setExpressRetry]=useState(0)
 const [protocolOpen,setProtocolOpen]=useState(null)
 const [selectedGoal,setSelectedGoal]=useState('')
 const [sessionChoice,setSessionChoice]=useState(null)
 const [daily,setDaily]=useState(null)
 const owner=summary?.owner||null
 const sharedJournal=summary?.expressJournal
 const expressSnapshot=sharedJournal?.phase==='ready'?{owner,progress:sharedJournal.progress,independentCoaches:sharedJournal.independentCoaches}:expressData?.owner===owner?expressData:null
 const choices=daybookPickerChoices(summary?.choices,lang,expressSnapshot?.progress,expressSnapshot?.independentCoaches)
 const course=daybookCurrentCourse(choices,selection?.owner===owner?selection?.key:null)
 const express=course?.kind==='express-relax'
 const hasCoursePracticums=['advanced-anti-stress','dreams-coaching'].includes(course?.id)
 const manualSession=sessionChoice?.owner===owner&&sessionChoice?.key===course?.key
 const sessions=course?.sessions||[]
 const journey=express?daybookJourneyProgress(sessions,Boolean(expressSnapshot?.progress?.complete)):null
 const journeyText=JOURNEY_COPY[lang]
 const journeyCurrent=journey?.allKnown?journey.current:course?.defaultSession
 const selectedNumber=manualSession?(express?sessions.find(s=>s.lessonId===sessionChoice.lessonId)?.number:sessionChoice.number):null
 const session=daybookSelectedSession(course,selectedNumber??(express?journeyCurrent:null))
 const changeSession=number=>{const chosen=sessions.find(s=>s.number===number);if(course&&chosen){setSessionChoice({owner,key:course.key,number,...(express?{lessonId:chosen.lessonId}:{})});setProtocolOpen(null);if(express)document.getElementById('daybook-course-session-'+number)?.scrollIntoView({block:'start'})}}
 useEffect(()=>{
  if(!owner)return
  const lesson=takeDreamsEntry()
  if(lesson){
   setSelection({owner,key:'catalog:dreams-coaching',lesson})
   return
  }
  let key=null
  try{key=window.sessionStorage.getItem('hh:daybook-course:'+owner)}catch{}
  setSelection({owner,key})
 },[owner])
 useEffect(()=>{
  if(!courseMenuOpen)return
  const outside=event=>{if(!courseMenuRef.current?.contains(event.target))setCourseMenuOpen(false)}
  const escape=event=>{if(event.key==='Escape'){setCourseMenuOpen(false);courseTriggerRef.current?.focus()}}
  document.addEventListener('pointerdown',outside)
  document.addEventListener('keydown',escape)
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
 },[courseMenuOpen])
 const changeCourse=key=>{
  if(!choices.some(c=>c.key===key))return
  setSelection({owner,key});setSessionChoice(null);setProtocolOpen(null);setCourseMenuOpen(false)
  courseTriggerRef.current?.focus()
  if(owner)try{window.sessionStorage.setItem('hh:daybook-course:'+owner,key)}catch{}
 }
 useEffect(()=>{
  if(!active||!owner||!express||!summary?.ready||sharedJournal?.phase==='loading'||sharedJournal?.phase==='ready')return
  const controller=new AbortController()
  setExpressData(null)
  const scopedFetch=(path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:controller.signal})
  collectJournalExport(scopedFetch,owner,()=>!controller.signal.aborted)
   .then(result=>{if(!controller.signal.aborted)setExpressData({owner,progress:expressRelaxJournalProgress(result.entries,{complete:true}),independentCoaches:daybookIndependentPracticeCoaches(result.entries)})})
   .catch(()=>{if(!controller.signal.aborted)setExpressData({owner,failed:true})})
  return()=>controller.abort()
 },[active,owner,express,expressRetry,summary?.ready,sharedJournal?.phase])
 const courseTitle=course?.title||(!loading?t.none:t.loading)
 const titleParts=courseTitle.split(' — ')
 const goals=summary?.goals||[]
 const goal=goals.find(g=>g.id===(course?.goalId||selectedGoal))||(goals.length===1?goals[0]:null)
 const pending=pendingDaybookActions(actions)
 const appRoot='/'+(lang==='es'?'en':lang)+'/app',root='/'+lang
 const courseKey=course?.key||null,growthId=course?.kind==='growth'?course.id:null
 useEffect(()=>{
  if(!active||!owner||!growthId)return
  const controller=new AbortController()
  const scope={owner,courseKey,lang}
  appFetch('course/today?locale='+encodeURIComponent(lang==='es'?'en':lang)+'&courseId='+encodeURIComponent(growthId),undefined,'GET',{accountId:owner,signal:controller.signal})
   .then(value=>{if(!controller.signal.aborted)setDaily({...scope,value,failed:value?.courseId!==growthId||Boolean(value?.error)})})
   .catch(()=>{if(!controller.signal.aborted)setDaily({...scope,failed:true})})
  return ()=>controller.abort()
 },[active,owner,courseKey,growthId,lang])
 const snapshot=daily?.owner===owner&&daily?.courseKey===courseKey&&daily?.lang===lang?daily:null
 const waiting=express?Boolean(!owner||!expressSnapshot):loading||Boolean(growthId&&!snapshot)
 const failed=express?Boolean(expressSnapshot?.failed):unavailable||Boolean(growthId&&snapshot?.failed)
 const growthPractice=growthId&&snapshot&&!snapshot.failed?daybookTodayGrowthPractice(snapshot.value,course):null
 const exercises=session?session.practices:growthId?(growthPractice?[growthPractice]:[]):course?.practices||[]
 const primaryPractice=daybookPrimaryPractice(exercises)
 const visible=primaryPractice?[primaryPractice]:[]
 const minutes=visible.length&&visible.every(p=>Number.isFinite(p.minutes)&&p.minutes>0)?visible.reduce((sum,p)=>sum+p.minutes,0):null
 const sessionHref=session?.sessionHref||course?.sessionHref||course?.href
 const sessionLabel=session?t.sessionStart+' '+session.number:course?.sessionKind==='live'?t.start:course?.sessionKind==='practice'?t.practiceStart:course?.sessionKind==='archive'?t.saved:t.open
 const chooseHref=root+'/my-coach/programs'
 const extra={
  en:{method:'Session practice',reviewed:'Saved feedback',archive:'Private session archive',empty:'No saved notes for this session yet.',before:'Before',after:'After',retry:'Retry',loading:'Loading saved notes…',error:'Could not load saved notes.',correction:'Saved note',details:'Program details'},
  ru:{method:'Практика сессии',reviewed:'Сохранённый отклик',archive:'Архив приватных протоколов',empty:'Для этой сессии пока нет сохранённых записей.',before:'Было',after:'Стало',retry:'Повторить',loading:'Загружаем записи…',error:'Не удалось загрузить записи.',correction:'Сохранённая запись',details:'О программе'},
  es:{method:'Práctica de sesión',reviewed:'Opinión guardada',archive:'Archivo de protocolos privados',empty:'Todavía no hay notas guardadas.',before:'Antes',after:'Después',retry:'Reintentar',loading:'Cargando notas…',error:'No se pudieron cargar las notas.',correction:'Nota guardada',details:'Detalles del programa'}
 }[lang]
 const layout=({en:{practice:n=>'Session '+n+' Practice',resources:'Additional Resources',reports:'My Reports',reportSubtitle:'Dynamics · Results · Recommendations',protocolResult:'Protocol & Result',unknown:'Practice status unavailable',closed:'Saved session closed',open:'No saved session closure',practiceLegend:'Practice completed',back:'Daybook'},ru:{practice:n=>'Практика сессии '+n,resources:'Дополнительные ресурсы',reports:'Мои отчёты',reportSubtitle:'Динамика · Результаты · Рекомендации',protocolResult:'Протокол и результат',unknown:'Статус практики неизвестен',closed:'Сохранённая сессия закрыта',open:'Завершение сессии не подтверждено',practiceLegend:'Практика выполнена',back:'Дневник'},es:{practice:n=>'Práctica de la sesión '+n,resources:'Recursos adicionales',reports:'Mis informes',reportSubtitle:'Evolución · Resultados · Recomendaciones',protocolResult:'Protocolo y resultado',unknown:'Estado de práctica no disponible',closed:'Sesión guardada cerrada',open:'Cierre de sesión no confirmado',practiceLegend:'Práctica completada',back:'Agenda'}})[lang]
 const practiceTitle=session?layout.practice(session.number):t.plan
 const practiceCount=express?(session?.practiceDone===null||session?.practiceDone===undefined?'—':session.practiceDone?'1':'0'):session?.done??'—'
 const reportsHref=express?root+'/app/daybook?program=express-relax&view=reports':course?.kind==='goal'&&course.goalId?appRoot+'/my-coaching-plan?tab=reports&goal='+encodeURIComponent(course.goalId):daybookRunReportHref(course,lang)||root+'/app/progress'
 const expressProtocol=express?session:null
 const protocolKey=expressProtocol?owner+':'+expressProtocol.coachId:null
 const protocolHref=expressProtocol?root+'/app/my-coaching-plan?tab=reports&expressSession='+encodeURIComponent(expressProtocol.coachId):session?.number>1?appRoot+'/my-coaching-plan?tab=reports&goalSession='+(session.number-1):null
 const buttons=<div className={styles.heroActions} data-daybook-primary-actions data-session-actions={session?'true':undefined}>
    {session&&(expressProtocol?<button type="button" className={styles.protocolButton} data-daybook-protocol aria-expanded={protocolOpen===protocolKey} onClick={()=>setProtocolOpen(v=>v===protocolKey?null:protocolKey)}><ClipboardList size={23} aria-hidden="true"/><span><strong>{t.session} {expressProtocol.number}</strong><small>{layout.protocolResult}</small></span><ChevronDown size={16} aria-hidden="true"/></button>:protocolHref?<Link className={styles.protocolButton} data-daybook-protocol href={protocolHref} prefetch={false}><ClipboardList size={23} aria-hidden="true"/><span><strong>{t.session} {session.number-1}</strong><small>{layout.protocolResult}</small></span><ChevronRight size={16} aria-hidden="true"/></Link>:<span className={styles.protocolButton} aria-disabled="true"><ClipboardList size={23} aria-hidden="true"/><span><strong>{t.protocol}</strong><small>{t.noPrevious}</small></span></span>)}
    {sessionHref?<CoachSessionDocumentLink className={styles.primary} data-daybook-resume data-daybook-session-kind={course?.sessionKind||'course'} href={sessionHref}>{session&&<Headphones size={21} aria-hidden="true"/>}{course?.kind==='catalog'&&!course.sessionHref?extra.details:sessionLabel}<ArrowRight size={17} aria-hidden="true"/></CoachSessionDocumentLink>:<Link className={styles.primary} href={chooseHref} prefetch={false}>{t.all}<ArrowRight size={17} aria-hidden="true"/></Link>}
   </div>
 return <div className={styles.root} data-my-page-daybook>
  <section className={styles.hero} data-express-journey-hero={express?'true':undefined} data-my-page-today data-my-page-personal-guidance>
   <div ref={courseMenuRef}>
     <div className={styles.heroTop}>
      <span className={styles.eyebrow}>{t.current}</span>
      <button type="button" ref={courseTriggerRef} className={styles.chooseTop} data-daybook-choose-course data-daybook-course-picker aria-label={t.select} aria-expanded={courseMenuOpen} aria-controls="daybook-course-options" onClick={()=>setCourseMenuOpen(v=>!v)}><Layers size={17} aria-hidden="true"/><span>{t.chooseCompact}</span><ChevronDown size={14} aria-hidden="true"/></button>
     </div>
     <div id="daybook-course-options" className={styles.courseMenu} hidden={!courseMenuOpen}>
      {choices.map(c=><div key={c.key} className={styles.courseMenuItem} data-daybook-course-option={c.key}>
       <div><strong>{c.title}</strong>{c.choiceLabel&&<small>{c.choiceLabel}</small>}{c.detail&&<small>{c.detail}</small>}{c.promotion&&<CoachPromotionalPrice id={c.catalogId||c.id} locale={lang}/>}</div>
       <div className={styles.courseMenuActions}>
        <Link href={coachCourseLaunchHref(lang,c.catalogId||c.id)||c.href} prefetch={false} onClick={()=>setCourseMenuOpen(false)} data-daybook-course-details={c.key}>{({en:'Details',ru:'Детали',es:'Detalles'})[lang]}</Link>
        <button type="button" aria-pressed={c.key===course?.key} data-daybook-course-choose={c.key} onClick={()=>changeCourse(c.key)}>{c.key===course?.key?({en:'Selected',ru:'Выбран',es:'Elegido'})[lang]:({en:'Choose',ru:'Выбрать',es:'Elegir'})[lang]}</button>
       </div>
      </div>)}
     </div>
    </div>
   <div className={styles.heroTitle}><Flower2 size={35} aria-hidden="true"/><div>
    <h2 data-daybook-course-title>{titleParts[0]}</h2>{course?.promotion&&<CoachPromotionalPrice id={course.catalogId||course.id} locale={lang}/>}{titleParts.length>1?<p className={styles.courseSubtitle}>{titleParts.slice(1).join(' — ')}</p>:course?.detail&&<p className={styles.courseSubtitle}>{course.detail}</p>}
   </div></div>
   {!express&&course?.kind!=='catalog'&&<div className={styles.goal} data-daybook-goal><Target size={23} aria-hidden="true"/><div><span className={styles.goalLabel}>{t.goal}</span>
    {course?.goalId&&goal?<Link href={appRoot+'/my-coaching-plan?goal='+encodeURIComponent(goal.id)} prefetch={false}>{goal.title}</Link>:goals.length>1?<label className={styles.goalPicker}><select aria-label={t.goal} value={goal?.id||''} onChange={e=>setSelectedGoal(e.target.value)}><option value="">{t.chooseGoal}</option>{goals.map(g=><option value={g.id} key={g.id}>{g.title}</option>)}</select><ChevronDown size={16} aria-hidden="true"/></label>:goal?<Link href={appRoot+'/my-coaching-plan?goal='+encodeURIComponent(goal.id)} prefetch={false}>{goal.title}</Link>:<Link href={appRoot+'/my-coaching-plan'} prefetch={false}>{t.chooseGoal}<ChevronRight size={16}/></Link>}
   </div></div>}
   {!session&&buttons}
  </section>
  {session&&<>
   <section className={styles.sessionPanel} data-daybook-session-navigation data-express-journey={express?'true':undefined} aria-label={t.jump}>
    {express?<div className={styles.journeyProgressHeader}><strong>{journeyText.progress}</strong><span aria-live="polite" data-daybook-session-heading>{journey.allKnown?journey.completed:'—'} / {sessions.length} {journeyText.completed}</span></div>:<div className={styles.sessionHeader}>
     <button type="button" className={styles.sessionArrow} data-daybook-previous aria-label={t.previous} disabled={session.number===sessions[0].number} onClick={()=>changeSession(session.number-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
     <div className={styles.sessionHeading} aria-live="polite"><strong data-daybook-session-heading>{t.session} {session.number} {t.of} {sessions.length}</strong><span data-daybook-session-title>{session.title}</span></div>
     <button type="button" className={styles.sessionArrow} data-daybook-next aria-label={t.next} disabled={session.number===sessions.at(-1).number} onClick={()=>changeSession(session.number+1)}><ChevronRight size={22} aria-hidden="true"/></button>
     <label className={styles.sessionPicker}><span aria-hidden="true">{t.session} {session.number}<ChevronDown size={14}/></span><select data-daybook-session-select aria-label={t.jump} value={session.number} onChange={e=>changeSession(Number(e.target.value))}>{sessions.map(s=><option key={s.number} value={s.number}>{t.session} {s.number} · {s.title}</option>)}</select></label>
    </div>}
    <nav className={styles.sessionRail} style={{'--session-count':sessions.length}} aria-label={t.jump+' · '+t.practiceProgress}>
     {sessions.map(s=>{const completed=daybookRailPracticeState(s),closed=s.sessionClosed===true,journeyComplete=express?journey.rows.find(row=>row.number===s.number).complete:closed
      return <button type="button" key={s.lessonId||s.number} className={styles.sessionDot} data-daybook-session={s.number} data-session-closed={closed} data-journey-complete={express?String(journeyComplete):undefined} data-practices-complete={completed===null?'unknown':String(completed)} aria-pressed={s.number===session.number} aria-label={t.session+' '+s.number+' · '+s.title+' · '+(closed?layout.closed:layout.open)+' · '+(completed===null?layout.unknown:completed?t.complete:t.incomplete)} onClick={()=>changeSession(s.number)}><span className={styles.dotMark}>{journeyComplete&&(express||s.number!==session.number)?<Check size={15} strokeWidth={3} aria-hidden="true"/>:null}</span><span>{s.number}</span>{!express&&<span className={styles.railPracticeCheck} data-daybook-practice-check={completed===null?'unknown':String(completed)} aria-hidden="true">{completed===true?<Check size={12} strokeWidth={3}/>:completed===null?'–':null}</span>}</button>
     })}
    </nav>
    {!express&&<span className={styles.railLegend}><span aria-hidden="true">☑</span> {layout.practiceLegend}</span>}
   </section>
   {express?<DaybookCourseJourney locale={lang} sessions={sessions} progress={journey} selected={session.number} active={journeyCurrent} loading={waiting} failed={failed} onRetry={()=>setExpressRetry(n=>n+1)}/>:buttons}
   {express&&expressProtocol&&<div className={styles.journeyProtocolAccess}><button type="button" data-daybook-protocol aria-expanded={protocolOpen===protocolKey} onClick={()=>setProtocolOpen(v=>v===protocolKey?null:protocolKey)}><ClipboardList size={18} aria-hidden="true"/>{t.session} {expressProtocol.number} · {expressProtocol.sessionTitle} · {layout.protocolResult}<ChevronDown size={15} aria-hidden="true"/></button></div>}
   {expressProtocol&&protocolOpen===protocolKey&&<section className={styles.panel} data-daybook-express-protocol>
    <h2><ClipboardList size={21}/>{t.protocol} · {t.session} {expressProtocol.number}</h2>
    <p>{expressProtocol.title}</p>
    {!owner||waiting?<p role="status">{extra.loading}</p>:expressSnapshot?.failed?<p role="alert">{extra.error} <button type="button" onClick={()=>setExpressRetry(n=>n+1)}>{extra.retry}</button></p>:!expressProtocol.notes.length?<p>{extra.empty}</p>:expressProtocol.notes.map((note,index)=>{
     const scores=readRelaxTensionNote(note),closed=expressRelaxNoteClosed(note)
     let cursor=null,used=null;try{cursor=readExpressRelaxCursor(note.tags);used=readNativeElapsedTag(note.tags,180)}catch{}
     const stage=expressRelaxCursorStage(cursor)
     const stageLabel={contact:{en:'Contact',ru:'Контакт',es:'Contacto'},state:{en:'State',ru:'Состояние',es:'Estado'},need:{en:'Focus',ru:'Запрос',es:'Enfoque'},resource:{en:'Practice variant',ru:'Выбор практики',es:'Variante'},ground:{en:'Practice',ru:'Практика',es:'Práctica'},integration:{en:'Integration',ru:'Интеграция',es:'Integración'}}[stage]?.[lang]
     const attemptStatus=closed?{en:'Session closed',ru:'Сессия закрыта',es:'Sesión cerrada'}[lang]:{en:'Unfinished protocol',ru:'Незавершённый протокол',es:'Protocolo pendiente'}[lang]
     return <details className={styles.protocolNote} key={note.id} data-express-attempt-status={closed?'result':'unfinished'} open={index===0?true:undefined}><summary>{attemptStatus} · {note.localDay}{!closed&&stageLabel?' · '+stageLabel:''}</summary>
      {scores&&<p className={styles.protocolScores}>{extra.before}: {scores.before===null?'—':scores.before+'/10'} · {extra.after}: {scores.after===null?'—':scores.after+'/10'}</p>}
      {used!==null&&<p>{({ru:'Оставшееся время',en:'Remaining time',es:'Tiempo restante'})[lang]}: {Math.floor((180-used)/60)}:{String((180-used)%60).padStart(2,'0')}</p>}
      <p className={styles.protocolText}>{note.text}</p>
      {readNativeProtocolPageJournal(note)&&protocolPageHref(lang,note.id)&&<Link href={protocolPageHref(lang,note.id)} prefetch={false}>{({ru:'Открыть протокол',en:'Open protocol',es:'Abrir protocolo'})[lang]}</Link>}
      <ProtocolClientCorrection key={owner+':'+note.id} accountId={owner} protocolId={note.id} locale={lang}/>
     </details>
    })}
    <Link className={styles.more} href={protocolHref} prefetch={false}>{extra.archive}<ChevronRight size={16}/></Link>
   </section>}
  </>}
  {hasCoursePracticums&&<CoursePracticum key={course.id} programId={course.id} accountId={owner} initialLesson={selection?.owner===owner?selection.lesson:null} locale={lang} active={active}/>}
  {!express&&!hasCoursePracticums&&<section className={styles.panel} aria-label={practiceTitle} data-daybook-practice>
   <div className={styles.planHeading}><h2><Leaf size={23} aria-hidden="true"/>{practiceTitle}</h2>{session?<span className={styles.count} data-daybook-practice-progress aria-label={t.practiceProgress}>{practiceCount}/{express?1:session.total}</span>:!waiting&&visible.length>0&&minutes?<span className={styles.count}>{minutes} {t.min}</span>:null}</div>
   {waiting?<p role="status">{t.loading}</p>:failed?<p role="status">{t.unavailable} {express&&<button type="button" onClick={()=>setExpressRetry(n=>n+1)}>{extra.retry}</button>}</p>:!visible.length?<p>{t.empty}</p>:null}
   {visible.map(p=><Link key={p.key} data-daybook-task="exercise" data-goal-practice={session?p.number:undefined} data-practice-complete={session?String(p.completed):undefined} className={styles.practiceCard} href={p.href} prefetch={false}>
    <span className={styles.practiceArt} aria-hidden="true"/><span className={styles.practiceCardCopy}><strong>{p.title}</strong>{p.hint&&<small>{p.hint}</small>}{p.completed&&<small className={styles.completedPractice}><CheckCircle2 size={15} aria-hidden="true"/>{t.complete}</small>}</span><span className={styles.practicePlay} aria-hidden="true"><Play size={24} fill="currentColor"/></span>
   </Link>)}
  </section>}
  <section className={styles.panel} id="my-daybook-resources" tabIndex={-1}>
   <h2><Flower2 size={23} aria-hidden="true"/>{layout.resources}</h2>
   <div className={styles.resources} data-daybook-resources>
    <Link className={styles.iching} data-daybook-resource="dao" href={root+'/shamanica/guidance'} prefetch={false}><BaguaMark/><strong>{t.dao}</strong><span><ArrowRight size={14} aria-hidden="true"/></span></Link>
    <Link className={styles.video} data-daybook-resource="video" href={root+'/meditations'} prefetch={false}><i className={styles.play}><Play size={21} aria-hidden="true"/></i><strong>{t.video}</strong><span><ArrowRight size={14} aria-hidden="true"/></span></Link>
    <Link className={styles.energy} data-daybook-resource="energy" href={root+'/services/remote-energy-support'} prefetch={false}><strong>{t.energy}</strong><span><ArrowRight size={14} aria-hidden="true"/></span></Link>
   </div>
  </section>
  {owner&&course&&<Link className={styles.reportsCard} data-daybook-reports href={reportsHref} prefetch={false}><BarChart3 size={34} aria-hidden="true"/><span><strong>{layout.reports}</strong><small>{layout.reportSubtitle}</small></span><ChevronRight size={23} aria-hidden="true"/></Link>}
  <section className={styles.panel} data-daybook-extra>
   <h2>{t.extra}</h2>
   {!express&&<button type="button" className={styles.otherTask} data-daybook-express-relax onClick={()=>changeCourse('catalog:express-relax')}><span><strong>{choices.find(c=>c.id==='express-relax')?.title}</strong><small>{choices.find(c=>c.id==='express-relax')?.detail}</small></span><ChevronRight size={18} aria-hidden="true"/></button>}
   {pending.map(a=><Link className={styles.otherTask} data-daybook-task="homework" key={a.id} href={daybookActionHref(appRoot,a)} prefetch={false}><span><strong>{a.sourceReportId?t.homework:t.action}</strong><small>{a.description}</small></span><ChevronRight size={18} aria-hidden="true"/></Link>)}
   <div data-daybook-task="journal" className={styles.otherTask}><a href="#my-journal">{t.journal}</a><a href="#my-page-entry">{t.journalGoal}<ArrowRight size={15}/></a></div>
  </section>
 </div>
}
