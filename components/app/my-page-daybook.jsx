'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,Leaf,Flower2,Target,ChevronDown,ChevronLeft,ChevronRight,Clock,Play,Check,CheckCircle2,ClipboardList,Layers,Headphones} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {pendingDaybookActions,daybookActionHref,daybookTodayGrowthPractice,daybookSelectedSession} from '@/lib/app/my-page-daybook.mjs'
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
 const [selected,setSelected]=useState('')
 const [selectedGoal,setSelectedGoal]=useState('')
 const [sessionChoice,setSessionChoice]=useState(null)
 const [daily,setDaily]=useState(null)
 const choices=summary?.choices||[]
 const course=choices.find(c=>c.key===selected)||choices[0]||null
 const session=daybookSelectedSession(course,sessionChoice?.key===course?.key?sessionChoice?.number:null)
 const sessions=course?.sessions||[]
 const changeSession=number=>{if(course&&sessions.some(s=>s.number===number))setSessionChoice({key:course.key,number})}
 const courseTitle=course?.title||(!loading?t.none:t.loading)
 const titleParts=session?courseTitle.split(' — '):[courseTitle]
 const goals=summary?.goals||[]
 const goal=goals.find(g=>g.id===(course?.goalId||selectedGoal))||(goals.length===1?goals[0]:null)
 const pending=pendingDaybookActions(actions)
 const appRoot='/'+(lang==='es'?'en':lang)+'/app',root='/'+lang
 const owner=summary?.owner||null,courseKey=course?.key||null,growthId=course?.kind==='growth'?course.id:null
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
 const waiting=loading||Boolean(growthId&&!snapshot)
 const failed=unavailable||Boolean(growthId&&snapshot?.failed)
 const growthPractice=growthId&&snapshot&&!snapshot.failed?daybookTodayGrowthPractice(snapshot.value,course):null
 const exercises=session?session.practices:growthId?(growthPractice?[growthPractice]:[]):course?.practices||[]
 const visible=exercises.slice(0,3)
 const minutes=visible.length&&visible.every(p=>Number.isFinite(p.minutes)&&p.minutes>0)?visible.reduce((sum,p)=>sum+p.minutes,0):null
 const sessionHref=session?.sessionHref||course?.sessionHref||course?.href
 const sessionLabel=session?t.sessionStart+' '+session.number:course?.sessionKind==='live'?t.start:course?.sessionKind==='practice'?t.practiceStart:course?.sessionKind==='archive'?t.saved:t.open
 const chooseHref=root+'/my-coach/programs'
 const practiceTitle=session&&session.number!==course.defaultSession?t.sessionPractices:t.plan
 const protocolHref=session?.number>1?appRoot+'/my-coaching-plan?tab=reports&goalSession='+(session.number-1):null
 const buttons=<div className={styles.heroActions} data-daybook-primary-actions data-session-actions={session?'true':undefined}>
    {session&&(protocolHref?<Link className={styles.protocolButton} data-daybook-protocol href={protocolHref} prefetch={false}><ClipboardList size={23} aria-hidden="true"/><span><strong>{t.protocol} · {t.session} {session.number-1}</strong><small>{t.viewEdit}</small></span><ChevronRight size={16} aria-hidden="true"/></Link>:<span className={styles.protocolButton} aria-disabled="true"><ClipboardList size={23} aria-hidden="true"/><span><strong>{t.protocol}</strong><small>{t.noPrevious}</small></span></span>)}
    {sessionHref?<Link className={styles.primary} data-daybook-resume data-daybook-session-kind={course?.sessionKind||'course'} href={sessionHref} prefetch={false}>{session&&<Headphones size={21} aria-hidden="true"/>}{sessionLabel}<ArrowRight size={17} aria-hidden="true"/></Link>:<Link className={styles.primary} href={chooseHref} prefetch={false}>{t.all}<ArrowRight size={17} aria-hidden="true"/></Link>}
   </div>
 return <div className={styles.root} data-my-page-daybook>
  <section className={styles.hero} data-my-page-today data-my-page-personal-guidance>
   <div className={styles.heroTop}>
    {choices.length>1?<label className={styles.coursePicker}><span aria-hidden="true">{t.current}<ChevronDown size={15}/></span><select data-daybook-course-picker aria-label={t.select} value={course?.key||''} onChange={e=>{setSelected(e.target.value);setSessionChoice(null)}}>{choices.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select></label>:<span className={styles.eyebrow}>{t.current}</span>}
    <Link className={styles.chooseTop} data-daybook-choose-course href={chooseHref} prefetch={false}><Layers size={17} aria-hidden="true"/>{t.chooseCompact}<ChevronRight size={14} aria-hidden="true"/></Link>
   </div>
   <div className={styles.heroTitle}><Flower2 size={35} aria-hidden="true"/><div>
    <h2 data-daybook-course-title>{titleParts[0]}</h2>{titleParts.length>1&&<p className={styles.courseSubtitle}>{titleParts.slice(1).join(' — ')}</p>}
   </div></div>
   <div className={styles.goal} data-daybook-goal><Target size={23} aria-hidden="true"/><div><span className={styles.goalLabel}>{t.goal}</span>
    {course?.goalId&&goal?<Link href={appRoot+'/my-coaching-plan?goal='+encodeURIComponent(goal.id)} prefetch={false}>{goal.title}</Link>:goals.length>1?<label className={styles.goalPicker}><select aria-label={t.goal} value={goal?.id||''} onChange={e=>setSelectedGoal(e.target.value)}><option value="">{t.chooseGoal}</option>{goals.map(g=><option value={g.id} key={g.id}>{g.title}</option>)}</select><ChevronDown size={16} aria-hidden="true"/></label>:goal?<Link href={appRoot+'/my-coaching-plan?goal='+encodeURIComponent(goal.id)} prefetch={false}>{goal.title}</Link>:<Link href={appRoot+'/my-coaching-plan'} prefetch={false}>{t.chooseGoal}<ChevronRight size={16}/></Link>}
   </div></div>
   {!session&&buttons}
  </section>
  {session&&<>
   <section className={styles.sessionPanel} data-daybook-session-navigation aria-label={t.jump}>
    <div className={styles.sessionHeader}>
     <button type="button" className={styles.sessionArrow} data-daybook-previous aria-label={t.previous} disabled={session.number===sessions[0].number} onClick={()=>changeSession(session.number-1)}><ChevronLeft size={22} aria-hidden="true"/></button>
     <div className={styles.sessionHeading} aria-live="polite"><strong data-daybook-session-heading>{t.session} {session.number} {t.of} {sessions.length}</strong><span data-daybook-session-title>{session.title}</span></div>
     <button type="button" className={styles.sessionArrow} data-daybook-next aria-label={t.next} disabled={session.number===sessions.at(-1).number} onClick={()=>changeSession(session.number+1)}><ChevronRight size={22} aria-hidden="true"/></button>
     <label className={styles.sessionPicker}><span aria-hidden="true">{t.session} {session.number}<ChevronDown size={14}/></span><select data-daybook-session-select aria-label={t.jump} value={session.number} onChange={e=>changeSession(Number(e.target.value))}>{sessions.map(s=><option key={s.number} value={s.number}>{t.session} {s.number} · {s.title}</option>)}</select></label>
    </div>
    <nav className={styles.sessionRail} aria-label={t.practiceProgress}>
     {sessions.map(s=><button type="button" key={s.number} className={styles.sessionDot} data-daybook-session={s.number} data-practices-complete={s.done===s.total} aria-pressed={s.number===session.number} aria-label={t.session+' '+s.number+' · '+s.title+' · '+t.practiceProgress+' '+s.done+'/'+s.total} onClick={()=>changeSession(s.number)}><span className={styles.dotMark}>{s.done===s.total&&s.number!==session.number?<Check size={15} strokeWidth={3} aria-hidden="true"/>:null}</span><span>{s.number}</span></button>)}
    </nav>
   </section>
   {buttons}
  </>}
  <section className={styles.panel} aria-label={practiceTitle} data-daybook-practice>
   <div className={styles.planHeading}><h2><Leaf size={23} aria-hidden="true"/>{practiceTitle}{session&&<small className={styles.practiceSession}>({t.session} {session.number})</small>}</h2>{session?<span className={styles.count} data-daybook-practice-progress aria-label={t.practiceProgress}>{session.done}/{session.total}</span>:!waiting&&visible.length>0&&<span className={styles.count}>{visible.length} {t.exercises}{minutes?' · '+minutes+' '+t.min:''}</span>}</div>
   {waiting?<p role="status">{t.loading}</p>:failed&&!visible.length?<p role="status">{t.unavailable}</p>:!visible.length?<p>{t.empty}</p>:null}
   {visible.map((p,i)=><Link key={p.key} data-daybook-task="exercise" data-goal-practice={session?p.number:undefined} data-practice-complete={session?String(p.completed):undefined} className={styles.task} href={p.href} prefetch={false}>
    <span className={[styles.exerciseArt,styles.homeworkArt,styles.journalArt][i%3]} aria-hidden="true"/><span className={styles.taskCopy}><strong>{session?p.number+'. ':''}{p.title}</strong>{p.hint&&<small className={styles.practiceHint}>{p.hint}</small>}{p.minutes>0&&<small><Clock size={13} aria-hidden="true"/>{p.minutes} {t.min}</small>}</span>
    {session&&<span className={styles.practiceCheck} role="img" aria-label={p.completed?t.complete:t.incomplete}>{p.completed?<CheckCircle2 size={23} aria-hidden="true"/>:<span aria-hidden="true"/>}</span>}<ChevronRight size={19} aria-hidden="true"/>
   </Link>)}
   {exercises.length>3&&course?.exerciseHref&&<Link className={styles.more} href={course.exerciseHref} prefetch={false}>{t.courseTasks}<ChevronRight size={16}/></Link>}
  </section>
  <section className={styles.panel} id="my-daybook-resources" tabIndex={-1}>
   <h2><Flower2 size={23} aria-hidden="true"/>{t.resources}</h2>
   <div className={styles.resources} data-daybook-resources>
    <Link className={styles.iching} data-daybook-resource="dao" href={root+'/shamanica/guidance'} prefetch={false}><BaguaMark/><strong>{t.dao}</strong><span><ArrowRight size={14} aria-hidden="true"/></span></Link>
    <Link className={styles.video} data-daybook-resource="video" href={root+'/meditations'} prefetch={false}><i className={styles.play}><Play size={21} aria-hidden="true"/></i><strong>{t.video}</strong><span><ArrowRight size={14} aria-hidden="true"/></span></Link>
    <Link className={styles.energy} data-daybook-resource="energy" href={root+'/services/remote-energy-support'} prefetch={false}><strong>{t.energy}</strong><span><ArrowRight size={14} aria-hidden="true"/></span></Link>
   </div>
  </section>
  <section className={styles.panel} data-daybook-extra>
   <h2>{t.extra}</h2>
   <Link className={styles.otherTask} href={root+'/app/daybook?program=express-relax'} prefetch={false} data-daybook-express-relax><span><strong>{({en:'Express Relax',ru:'Экспресс-релакс',es:'Relajación exprés'})[lang]}</strong><small>7 × 3 {t.min}</small></span><ChevronRight size={18} aria-hidden="true"/></Link>
   {pending.map(a=><Link className={styles.otherTask} data-daybook-task="homework" key={a.id} href={daybookActionHref(appRoot,a)} prefetch={false}><span><strong>{a.sourceReportId?t.homework:t.action}</strong><small>{a.description}</small></span><ChevronRight size={18} aria-hidden="true"/></Link>)}
   <div data-daybook-task="journal" className={styles.otherTask}><a href="#my-journal">{t.journal}</a><a href="#my-page-entry">{t.journalGoal}<ArrowRight size={15}/></a></div>
  </section>
 </div>
}
