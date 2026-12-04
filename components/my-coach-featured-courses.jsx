import Link from 'next/link'
import {ArrowRight} from 'lucide-react'
import CoachPromotionalPrice from './coach-promotional-price'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import styles from './my-coach-featured-courses.module.css'

// Only featured discovery order and short editorial text live here.
// Availability, price, route and selection remain in the canonical catalog.
const featuredIds=['express-relax','anti-stress','clarity','psychosomatics','self-discovery']
const art={
 'express-relax':'reiki-approved-sunrise-v3.webp',
 'anti-stress':'magic-mirror-lotus.webp',
 clarity:'reiki-week-sunrise-approved.webp',
 psychosomatics:'messenger-zen-stones.svg',
 'self-discovery':'reiki-week-sunrise-approved.webp',
}
const copy={
 en:{heading:'Find your course',all:'All courses',subtitle:'Personal guidance for your next step.',join:'Join',details:'Details',planned:'Planned price',pending:'Price pending',soon:'Coming soon',
  descriptions:{'express-relax':'Short practices to ease everyday stress.','anti-stress':'Explore calm and personal resources.',clarity:'Find clarity and your next step.',psychosomatics:'Explore the mind–body connection.','self-discovery':'Four personal passports: emotions, personality, relationships and potential.'}},
 ru:{heading:'Найди свой курс',all:'Все курсы',subtitle:'Личная поддержка для твоего следующего шага.',join:'Выбрать',details:'Подробнее',planned:'Плановая цена',pending:'Цена уточняется',soon:'Скоро',
  descriptions:{'express-relax':'Короткие практики для снятия напряжения.','anti-stress':'Найди спокойствие и личные ресурсы.',clarity:'Проясни ситуацию и следующий шаг.',psychosomatics:'Исследуй связь тела и эмоций.','self-discovery':'Четыре личных паспорта: эмоции, личность, отношения и потенциал.'}},
 es:{heading:'Encuentra tu curso',all:'Todos los cursos',subtitle:'Apoyo personal para tu próximo paso.',join:'Elegir',details:'Detalles',planned:'Precio previsto',pending:'Precio pendiente',soon:'Próximamente',
  descriptions:{'express-relax':'Prácticas breves para aliviar el estrés cotidiano.','anti-stress':'Explora la calma y tus recursos.',clarity:'Encuentra claridad y tu próximo paso.',psychosomatics:'Explora la conexión mente-cuerpo.','self-discovery':'Cuatro pasaportes: emociones, personalidad, relaciones y potencial.'}}
}

export default function MyCoachFeaturedCourses({locale='en',courses=[],choice,coachId,onJoin}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const featured=featuredIds.map(id=>courses.find(p=>p.id===id)).filter(Boolean)
 if(!featured.length)return null
 return <section className={styles.section} id="featured-courses" aria-labelledby="featured-courses-title" data-my-coach-featured-courses>
  <div className={styles.heading}>
   <h2 id="featured-courses-title">{t.heading}</h2>
   <Link className={styles.all} href={'/'+lang+'/my-coach/programs'} prefetch={false}>{t.all}<ArrowRight size={17} aria-hidden="true"/></Link>
  </div>
  <p className={styles.subtitle}>{t.subtitle}</p>
  <ul className={styles.list}>
   {featured.map(p=>{
    const href=coachCourseLaunchHref(lang,p.id,coachId)
    if(!href)return null
    const title=p.id==='express-relax'?coachCourseTitle(p.id,lang):p.title
    return <li key={p.id} className={styles.card} data-my-coach-featured-course={p.id}>
     <img className={styles.art} src={'/images/holistic-house/'+art[p.id]} alt="" width={160} height={160} loading="lazy" decoding="async"/>
     <div className={styles.body}>
      <h3>{title}</h3>
      <p>{t.descriptions[p.id]}</p>
      <div className={styles.price}>
       {p.promotion?<CoachPromotionalPrice id={p.id} locale={lang}/>:p.price?<span>{!p.available&&<span className={styles.qualifier}>{t.planned} </span>}{p.price}</span>:t.pending}
       {p.previewOnly&&<span className={styles.qualifier}>{t.soon}</span>}
      </div>
      <div className={styles.actions}>
       <button type="button" className={styles.join} aria-label={t.join+' · '+title} aria-pressed={choice===p.id} data-my-coach-featured-join={p.id} onClick={()=>onJoin(p.id)}>{t.join}</button>
       <Link className={styles.details} aria-label={t.details+' · '+title} href={href} prefetch={false} data-my-coach-featured-details={p.id}>{t.details}</Link>
      </div>
     </div>
    </li>
   })}
  </ul>
 </section>
}
