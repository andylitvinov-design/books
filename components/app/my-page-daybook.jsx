'use client'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,BookOpen,Headphones,Leaf,Flower2,GraduationCap,CalendarDays,ChevronDown} from 'lucide-react'
import {pendingDaybookActions,daybookActionHref} from '@/lib/app/my-page-daybook.mjs'
import styles from './my-page-daybook.module.css'
const COPY={
 en:{current:'Current course',choose:'Choose a course',continue:'Continue session',open:'Explore courses',info:'Course Info',journal:'Journal',coach:'My Coach',tools:'Tools',plan:'Plan for Today',exercise:'Course exercise',doExercise:'Do exercise',homework:'Homework from session',task:'Open task',goal:'Add goal to journal',goalHint:'Write your next goal in your private journal.',openJournal:'Open journal',resources:'Additional Resources',iching:'I Ching Hint',energy:'Energy Support',loading:'Loading your plan…',unavailable:'Some saved tasks are unavailable.',select:'Selected course',switchCourse:'Switch course',noExercise:'No separate exercise is available yet.',noHomework:'No confirmed assignment for today.',openPlan:'Open plan'},
 ru:{current:'Текущий курс',choose:'Выберите курс',continue:'Продолжить сессию',open:'Выбрать курс',info:'О курсе',journal:'Дневник',coach:'Мой коуч',tools:'Ресурсы',plan:'План на сегодня',exercise:'Упражнение курса',doExercise:'Пройти упражнение',homework:'Задание после сессии',task:'Открыть задачу',goal:'Добавить цель в дневник',goalHint:'Запишите следующую цель в личном дневнике.',openJournal:'Открыть дневник',resources:'Дополнительные ресурсы',iching:'Подсказка Ицзин',energy:'Энергоподдержка',loading:'Загружаем план…',unavailable:'Часть сохранённых задач недоступна.',select:'Выбранный курс',switchCourse:'Выбрать курс',noExercise:'Отдельное упражнение пока недоступно.',noHomework:'На сегодня нет подтверждённого задания.',openPlan:'Открыть план'},
 es:{current:'Curso actual',choose:'Elige un curso',continue:'Continuar sesión',open:'Explorar cursos',info:'Mi curso',journal:'Diario',coach:'Mi coach',tools:'Recursos',plan:'Plan de hoy',exercise:'Ejercicio del curso',doExercise:'Hacer ejercicio',homework:'Tarea de la sesión',task:'Abrir tarea',goal:'Añadir meta al diario',goalHint:'Escribe tu siguiente meta en el diario privado.',openJournal:'Abrir diario',resources:'Recursos adicionales',iching:'Consejo I Ching',energy:'Apoyo energético',loading:'Cargando tu plan…',unavailable:'Algunas tareas guardadas no están disponibles.',select:'Curso seleccionado',switchCourse:'Cambiar curso',noExercise:'Aún no hay un ejercicio independiente.',noHomework:'No hay una tarea confirmada para hoy.',openPlan:'Abrir plan'}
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
export default function MyPageDaybook({locale='en',summary,actions,loading,unavailable}){
 const t=COPY[locale]||COPY.en
 const [selected,setSelected]=useState('')
 const choices=summary?.choices||[]
 const course=choices.find(c=>c.key===selected)||choices[0]||null
 const pending=pendingDaybookActions(actions)
 const appRoot='/'+(locale==='es'?'en':locale)+'/app'
 const root='/'+locale
 return <div className={styles.root} data-my-page-daybook>
  <section className={styles.hero} data-my-page-today data-my-page-personal-guidance>
   <div className={styles.heroContent}>
    <div className={styles.heroTitle}><Flower2 size={38} aria-hidden="true"/><div>
     {choices.length>1?<label className={styles.coursePicker}><span aria-hidden="true">{t.current}<ChevronDown size={15}/></span><select aria-label={t.select+' · '+t.switchCourse} value={course?.key||''} onChange={e=>setSelected(e.target.value)}>{choices.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select></label>:<span className={styles.eyebrow}>{t.current}</span>}
     <h2 data-daybook-course-title>{course?.title||(!loading?t.choose:t.loading)}</h2>
     {course?.detail&&<p>{course.detail}</p>}
    </div></div>
    {course?<Link className={styles.primary} data-daybook-resume href={course.href} prefetch={false}>{t.continue}<ArrowRight size={19} aria-hidden="true"/></Link>:!loading&&<a className={styles.primary} href="#my-courses">{t.open}<ArrowRight size={19} aria-hidden="true"/></a>}
   </div>
  </section>
  <nav className={styles.shortcuts} data-daybook-shortcuts aria-label={t.tools}>
   <a href="#my-courses"><GraduationCap size={24}/>{t.info}</a>
   <a href="#my-journal"><BookOpen size={24}/>{t.journal}</a>
   <Link href={root+'/my-coach'} prefetch={false}><Headphones size={24}/>{t.coach}</Link>
   <a href="#my-daybook-resources"><Leaf size={24}/>{t.tools}</a>
  </nav>
  <section className={styles.panel} aria-label={t.plan}>
   <div className={styles.planHeading}><h2><Leaf size={24}/>{t.plan}</h2><Link href={root+'/app/daybook?tab=today'} prefetch={false} data-daybook-calendar aria-label={({en:'Open dated daily plan',ru:'Открыть план по датам',es:'Abrir plan por fecha'})[locale]}><CalendarDays size={23}/></Link></div>
   {(loading||unavailable)&&<p role="status">{loading?t.loading:t.unavailable}</p>}
   {course?.exerciseHref?<article data-daybook-task="exercise" className={styles.task}>
    <span className={styles.exerciseArt} aria-hidden="true"/><div className={styles.taskCopy}><h3>{t.exercise}</h3><p>{course.title}{course.detail?' · '+course.detail:''}</p></div><Link className={styles.primary} href={course.exerciseHref} prefetch={false}>{t.doExercise}<ArrowRight size={15} aria-hidden="true"/></Link>
   </article>:!loading&&!unavailable&&<article data-daybook-task-empty="exercise" className={styles.task}><span className={styles.exerciseArt} aria-hidden="true"/><div className={styles.taskCopy}><h3>{t.exercise}</h3><p>{t.noExercise}</p></div><a className={styles.secondary} href="#my-courses">{t.info}<ArrowRight size={15} aria-hidden="true"/></a></article>}
   {pending.map(a=><article data-daybook-task="homework" className={styles.task} key={a.id}>
    <span className={styles.homeworkArt} aria-hidden="true"/><div className={styles.taskCopy}><h3>{a.sourceReportId?t.homework:({en:'Today’s action',ru:'Задача на сегодня',es:'Acción de hoy'})[locale]}</h3><p>{a.description}</p></div><Link className={styles.taskGreen} href={daybookActionHref(appRoot,a)} prefetch={false}>{t.task}<ArrowRight size={15} aria-hidden="true"/></Link>
   </article>)}
   {!pending.length&&!loading&&!unavailable&&<article data-daybook-task-empty="homework" className={styles.task}><span className={styles.homeworkArt} aria-hidden="true"/><div className={styles.taskCopy}><h3>{t.homework}</h3><p>{t.noHomework}</p></div><Link className={styles.taskGreen} href={appRoot+'/my-coaching-plan'} prefetch={false}>{t.openPlan}<ArrowRight size={15} aria-hidden="true"/></Link></article>}
   <article data-daybook-task="journal" className={styles.task}><span className={styles.journalArt} aria-hidden="true"/><div className={styles.taskCopy}><h3>{t.goal}</h3><p>{t.goalHint}</p></div><a className={styles.secondary} href="#my-page-entry">{t.openJournal}<ArrowRight size={15} aria-hidden="true"/></a></article>
  </section>
  <section className={styles.panel} id="my-daybook-resources" tabIndex={-1}>
   <h2><Flower2 size={26} aria-hidden="true"/>{t.resources}</h2>
   <div className={styles.resources} data-daybook-resources>
    <Link className={styles.iching} href={root+'/temple-insights#insights'} prefetch={false}><BaguaMark/><strong>{t.iching}</strong><span><ArrowRight size={16} aria-hidden="true"/></span></Link>
    <Link className={styles.energy} href={root+'/services/remote-energy-support'} prefetch={false}><strong>{t.energy}</strong><span><ArrowRight size={16} aria-hidden="true"/></span></Link>
   </div>
  </section>
 </div>
}
