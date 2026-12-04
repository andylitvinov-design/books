import Link from 'next/link'
import {ArrowLeft,CalendarDays} from 'lucide-react'
import {psychosomaticsPreview} from '@/lib/coaching/psychosomatics-product.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from './my-coach-course-launch.module.css'

export default function PsychosomaticsCoursePreview({locale='en'}){
 const lang=['en','ru','es'].includes(locale)?locale:'en',course=psychosomaticsPreview(lang)
 const t=({en:{back:'All courses',sessions:'Seven sessions',result:'Personal outcome'},ru:{back:'Все курсы',sessions:'Семь сессий',result:'Личный результат'},es:{back:'Todos los cursos',sessions:'Siete sesiones',result:'Resultado personal'}})[lang]
 return <main className={styles.page} lang={lang} data-coach-course-launch={course.id}>
  <div className={styles.frame}>
   <div className={styles.courseNav}><Link className={styles.back} href={'/'+lang+'/my-coach/programs'} prefetch={false}><ArrowLeft size={19} aria-hidden="true"/>{t.back}</Link></div>
   <div className={styles.intro}><span className={styles.courseArt} data-course-art="self-discovery" aria-hidden="true"/><div><h1>{course.title}</h1><p>{course.description}</p><p><CalendarDays size={16} aria-hidden="true"/> {course.duration}</p><strong>{course.price} · {course.planned}</strong></div></div>
   <section className={styles.details} data-course-session-details><h2>{t.sessions}</h2><ol>{course.rows.map((s,i)=>{const persona=getCoachPersona(s.coachId);return <li key={s.id}><span className={styles.sessionNo}>{i+1}</span><div><strong>{s.title}</strong><p>{persona?localCoachText(persona.name,lang):s.coachId} · 15 min</p><p>{s.description}</p><p>{s.question}</p><p><b>{t.result}:</b> {s.result}</p></div></li>})}</ol></section>
   <section className={styles.details}><h2>{course.report}</h2><p>{course.reportDescription}</p><p role="note">{course.note}</p></section>
  </div>
 </main>
}
