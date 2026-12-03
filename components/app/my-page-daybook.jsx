'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,Leaf,Flower2,Target,ChevronDown,ChevronRight,Clock,Play} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {pendingDaybookActions,daybookActionHref,daybookTodayGrowthPractice} from '@/lib/app/my-page-daybook.mjs'
import styles from './my-page-daybook.module.css'
const COPY={
 en:{current:'Current course',none:'No course selected',select:'Switch active course',start:'Start New Session',practiceStart:'Start Practice',open:'Open Course',saved:'Saved Sessions',choose:'Choose New Course',goal:'Selected goal',chooseGoal:'Choose a goal',plan:'Today’s Practice',exercise:'Exercise',exercises:'exercises',loading:'Loading your practice…',unavailable:'Your practice could not be loaded.',empty:'No pending course practice for today.',courseTasks:'Course activities',resources:'Resources',dao:'Daoist Divination',video:'Video Meditations',energy:'Order Energy Support',min:'min',homework:'Homework from session',action:'Today’s action',journal:'My Journal',journalGoal:'Add goal to journal',extra:'My other actions',all:'All courses'},
 ru:{current:'Текущий курс',none:'Курс не выбран',select:'Сменить активный курс',start:'Новая сессия',practiceStart:'Начать практику',open:'Открыть курс',saved:'Мои сессии',choose:'Выбрать новый курс',goal:'Выбранная цель',chooseGoal:'Выбрать цель',plan:'Практики на сегодня',exercise:'Упражнение',exercises:'упр.',loading:'Загружаем практики…',unavailable:'Не удалось загрузить практики.',empty:'На сегодня нет незавершённых практик курса.',courseTasks:'Задания курса',resources:'Ресурсы',dao:'Даосское гадание',video:'Видео медитации',energy:'Заказать энергоподдержку',min:'мин',homework:'Задание после сессии',action:'Задача на сегодня',journal:'Мой дневник',journalGoal:'Добавить цель в дневник',extra:'Другие задачи',all:'Все курсы'},
 es:{current:'Curso actual',none:'Sin curso seleccionado',select:'Cambiar curso activo',start:'Nueva sesión',practiceStart:'Iniciar práctica',open:'Abrir curso',saved:'Sesiones guardadas',choose:'Elegir nuevo curso',goal:'Meta elegida',chooseGoal:'Elegir meta',plan:'Práctica de hoy',exercise:'Ejercicio',exercises:'ejercicios',loading:'Cargando prácticas…',unavailable:'No se pudieron cargar las prácticas.',empty:'No hay prácticas pendientes del curso hoy.',courseTasks:'Actividades del curso',resources:'Recursos',dao:'Adivinación taoísta',video:'Vídeos de meditación',energy:'Solicitar apoyo energético',min:'min',homework:'Tarea de la sesión',action:'Acción de hoy',journal:'Mi diario',journalGoal:'Añadir meta al diario',extra:'Otras acciones',all:'Todos los cursos'}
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
 const [daily,setDaily]=useState(null)
 const choices=summary?.choices||[]
 const course=choices.find(c=>c.key===selected)||choices[0]||null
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
 const exercises=growthId?(growthPractice?[growthPractice]:[]):course?.practices||[]
 const visible=exercises.slice(0,3)
 const minutes=visible.length&&visible.every(p=>Number.isFinite(p.minutes)&&p.minutes>0)?visible.reduce((sum,p)=>sum+p.minutes,0):null
 const sessionHref=course?.sessionHref||course?.href
 const sessionLabel=course?.sessionKind==='live'?t.start:course?.sessionKind==='practice'?t.practiceStart:course?.sessionKind==='archive'?t.saved:t.open
 const chooseHref=root+'/my-coach/programs'
 return <div className={styles.root} data-my-page-daybook>
  <section className={styles.hero} data-my-page-today data-my-page-personal-guidance>
   <div className={styles.heroTitle}><Flower2 size={35} aria-hidden="true"/><div>
    {choices.length>1?<label className={styles.coursePicker}><span aria-hidden="true">{t.current}<ChevronDown size={15}/></span><select aria-label={t.select} value={course?.key||''} onChange={e=>setSelected(e.target.value)}>{choices.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select></label>:<span className={styles.eyebrow}>{t.current}</span>}
    <h2 data-daybook-course-title>{course?.title||(!loading?t.none:t.loading)}</h2>
   </div></div>
   <div className={styles.goal} data-daybook-goal><Target size={23} aria-hidden="true"/><div><span className={styles.goalLabel}>{t.goal}</span>
    {course?.goalId&&goal?<Link href={appRoot+'/my-coaching-plan?goal='+encodeURIComponent(goal.id)} prefetch={false}>{goal.title}</Link>:goals.length>1?<label className={styles.goalPicker}><select aria-label={t.goal} value={goal?.id||''} onChange={e=>setSelectedGoal(e.target.value)}><option value="">{t.chooseGoal}</option>{goals.map(g=><option value={g.id} key={g.id}>{g.title}</option>)}</select><ChevronDown size={16} aria-hidden="true"/></label>:goal?<Link href={appRoot+'/my-coaching-plan?goal='+encodeURIComponent(goal.id)} prefetch={false}>{goal.title}</Link>:<Link href={appRoot+'/my-coaching-plan'} prefetch={false}>{t.chooseGoal}<ChevronRight size={16}/></Link>}
   </div></div>
   <div className={styles.heroActions}>
    {sessionHref?<Link className={styles.primary} data-daybook-resume data-daybook-session-kind={course?.sessionKind||'course'} href={sessionHref} prefetch={false}>{sessionLabel}<ArrowRight size={17} aria-hidden="true"/></Link>:<Link className={styles.primary} href={chooseHref} prefetch={false}>{t.all}<ArrowRight size={17} aria-hidden="true"/></Link>}
    <Link className={styles.secondary} data-daybook-choose-course href={chooseHref} prefetch={false}>{t.choose}</Link>
   </div>
  </section>
  <section className={styles.panel} aria-label={t.plan} data-daybook-practice>
   <div className={styles.planHeading}><h2><Leaf size={23} aria-hidden="true"/>{t.plan}</h2>{!waiting&&visible.length>0&&<span className={styles.count}>{visible.length} {t.exercises}{minutes?' · '+minutes+' '+t.min:''}</span>}</div>
   {waiting?<p role="status">{t.loading}</p>:failed&&!visible.length?<p role="status">{t.unavailable}</p>:!visible.length?<p>{t.empty}</p>:null}
   {visible.map((p,i)=><Link key={p.key} data-daybook-task="exercise" className={styles.task} href={p.href} prefetch={false}>
    <span className={[styles.exerciseArt,styles.homeworkArt,styles.journalArt][i%3]} aria-hidden="true"/><span className={styles.taskCopy}><strong>{p.title}</strong>{p.minutes>0&&<small><Clock size={13} aria-hidden="true"/>{p.minutes} {t.min}</small>}</span><ChevronRight size={19} aria-hidden="true"/>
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
   {pending.map(a=><Link className={styles.otherTask} data-daybook-task="homework" key={a.id} href={daybookActionHref(appRoot,a)} prefetch={false}><span><strong>{a.sourceReportId?t.homework:t.action}</strong><small>{a.description}</small></span><ChevronRight size={18} aria-hidden="true"/></Link>)}
   <div data-daybook-task="journal" className={styles.otherTask}><a href="#my-journal">{t.journal}</a><a href="#my-page-entry">{t.journalGoal}<ArrowRight size={15}/></a></div>
  </section>
 </div>
}
