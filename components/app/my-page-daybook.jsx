'use client'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowRight,BookOpen,Headphones,Leaf,NotebookPen,GraduationCap,Target,CalendarDays} from 'lucide-react'
import {pendingDaybookActions,daybookActionHref} from '@/lib/app/my-page-daybook.mjs'
import styles from './my-page-daybook.module.css'
const COPY={
 en:{current:'Current course',choose:'Choose a course',continue:'Continue session',open:'Explore courses',info:'Course Info',journal:'Journal',coach:'My Coach',tools:'Tools',plan:'Plan for Today',exercise:'Course exercise',doExercise:'Do exercise',homework:'Homework from session',task:'Open task',goal:'Add goal to journal',goalHint:'Write your next goal in your private journal.',openJournal:'Open journal',resources:'Additional Resources',iching:'I Ching Hint',energy:'Energy Support',loading:'Loading your plan…',unavailable:'Some saved tasks are unavailable.',select:'Selected course'},
 ru:{current:'Текущий курс',choose:'Выберите курс',continue:'Продолжить сессию',open:'Выбрать курс',info:'О курсе',journal:'Дневник',coach:'Мой коуч',tools:'Ресурсы',plan:'План на сегодня',exercise:'Упражнение курса',doExercise:'Пройти упражнение',homework:'Задание после сессии',task:'Открыть задачу',goal:'Добавить цель в дневник',goalHint:'Запишите следующую цель в личном дневнике.',openJournal:'Открыть дневник',resources:'Дополнительные ресурсы',iching:'Подсказка Ицзин',energy:'Энергоподдержка',loading:'Загружаем план…',unavailable:'Часть сохранённых задач недоступна.',select:'Выбранный курс'},
 es:{current:'Curso actual',choose:'Elige un curso',continue:'Continuar sesión',open:'Explorar cursos',info:'Mi curso',journal:'Diario',coach:'Mi coach',tools:'Recursos',plan:'Plan de hoy',exercise:'Ejercicio del curso',doExercise:'Hacer ejercicio',homework:'Tarea de la sesión',task:'Abrir tarea',goal:'Añadir meta al diario',goalHint:'Escribe tu siguiente meta en el diario privado.',openJournal:'Abrir diario',resources:'Recursos adicionales',iching:'Consejo I Ching',energy:'Apoyo energético',loading:'Cargando tu plan…',unavailable:'Algunas tareas guardadas no están disponibles.',select:'Curso seleccionado'}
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
   <div className={styles.heroContent}><span>{t.current}</span><h2>{course?.title||t.choose}</h2>
   {course?.detail&&<p>{course.detail}</p>}
   {choices.length>1&&<select aria-label={t.select} value={course?.key||''} onChange={e=>setSelected(e.target.value)}>{choices.map(c=><option key={c.key} value={c.key}>{c.title}</option>)}</select>}
   {course?<Link className={styles.primary} data-daybook-resume href={course.href} prefetch={false}>{t.continue}<ArrowRight size={19}/></Link>:!loading&&<a className={styles.primary} href="#my-courses">{t.open}<ArrowRight size={19}/></a>}</div>
  </section>
  <nav className={styles.shortcuts} aria-label={t.tools}>
   <a href="#my-courses"><GraduationCap size={24}/>{t.info}</a>
   <a href="#my-journal"><BookOpen size={24}/>{t.journal}</a>
   <Link href={root+'/my-coach'} prefetch={false}><Headphones size={24}/>{t.coach}</Link>
   <a href="#my-daybook-resources"><Leaf size={24}/>{t.tools}</a>
  </nav>
  <Link className={styles.secondary} href={root+'/app/daybook?program=express-relax'} prefetch={false} data-daybook-express-relax>Express Relax · 7 × 3 {locale==='ru'?'мин':'min'} <ArrowRight size={17}/></Link>
  <section className={styles.panel} aria-label={t.plan}>
   <div className={styles.planHeading}><h2><Leaf size={24}/>{t.plan}</h2><Link href={root+'/app/daybook?tab=today'} prefetch={false} data-daybook-calendar aria-label={({en:'Open dated daily plan',ru:'Открыть план по датам',es:'Abrir plan por fecha'})[locale]}><CalendarDays size={23}/></Link></div>
   {(loading||unavailable)&&<p role="status">{loading?t.loading:t.unavailable}</p>}
   {course?.exerciseHref&&<article data-daybook-task="exercise" className={styles.task}><span className={styles.exerciseArt}/><div><h3>{t.exercise}</h3><p>{course.detail||course.title}</p><Link className={styles.primary} href={course.exerciseHref} prefetch={false}>{t.doExercise}<ArrowRight size={17}/></Link></div></article>}
   {pending.map(a=><article data-daybook-task="homework" className={styles.task} key={a.id}><span className={styles.homeworkArt}/><div><h3>{a.sourceReportId?t.homework:({en:'Today’s action',ru:'Задача на сегодня',es:'Acción de hoy'})[locale]}</h3><p>{a.description}</p><Link className={styles.secondary} href={daybookActionHref(appRoot,a)} prefetch={false}>{t.task}<ArrowRight size={17}/></Link></div></article>)}
   <article data-daybook-task="journal" className={styles.task}><span className={styles.journalArt}><NotebookPen size={30}/></span><div><h3>{t.goal}</h3><p>{t.goalHint}</p><a className={styles.secondary} href="#my-page-entry">{t.openJournal}<ArrowRight size={17}/></a></div></article>
  </section>
  <section className={styles.panel} id="my-daybook-resources" tabIndex={-1}>
   <h2><Target size={24}/>{t.resources}</h2>
   <div className={styles.resources}>
    <Link className={styles.iching} href={root+'/temple-insights#insights'} prefetch={false}><strong>{t.iching}</strong><ArrowRight size={18}/></Link>
    <Link className={styles.energy} href={root+'/services/remote-energy-support'} prefetch={false}><strong>{t.energy}</strong><ArrowRight size={18}/></Link>
   </div>
  </section>
 </div>
}
