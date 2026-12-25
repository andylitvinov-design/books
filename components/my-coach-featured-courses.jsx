import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import CourseSessionEntryLink from './course-session-entry-link'
import {observeDirectoryMedia} from '@/lib/public-coach-directory-media.mjs'
import {ArrowRight} from 'lucide-react'
import CoachPromotionalPrice from './coach-promotional-price'
import {catalogCourseHref} from '@/lib/my-coach-catalog-view.mjs'
import {courseCardArtworkSrcSet} from '@/lib/public-card-artwork'
import {MY_COACH_STATIC_ARTWORK} from '@/lib/coaching/my-coach-static-artwork.mjs'
import styles from './my-coach-featured-courses.module.css'

// Only featured discovery order and short editorial text live here.
// Availability, price, route and selection remain in the canonical catalog.

const art={
 'bright-mind-coaching':'course-focus-mountain-boy.webp',
 'express-relax':'reiki-approved-sunrise-v3.webp',
 'anti-stress':'magic-mirror-lotus.webp',
 clarity:'reiki-week-sunrise-approved.webp',
 goal:'course-focus-mountain-boy.webp',
 'self-discovery':'magic-mirror-lotus.webp',
 psychosomatics:'messenger-zen-stones.svg',
}
const copy={
 en:{heading:'Find your course',all:'All courses',subtitle:'Personal guidance for your next step.',join:'Join',details:'Details',planned:'Planned price',pending:'Price pending',soon:'Coming soon',
  descriptions:{'express-relax':'Short practices to ease everyday stress.','anti-stress':'Explore calm and personal resources.',clarity:'Find clarity and your next step.',psychosomatics:'Explore the mind–body connection.'}},
 ru:{heading:'Найди свой курс',all:'Все курсы',subtitle:'Личная поддержка для твоего следующего шага.',join:'Выбрать',details:'Подробнее',planned:'Плановая цена',pending:'Цена уточняется',soon:'Скоро',
  descriptions:{'express-relax':'Короткие практики для снятия напряжения.','anti-stress':'Найди спокойствие и личные ресурсы.',clarity:'Проясни ситуацию и следующий шаг.',psychosomatics:'Исследуй связь тела и эмоций.'}},
 es:{heading:'Encuentra tu curso',all:'Todos los cursos',subtitle:'Apoyo personal para tu próximo paso.',join:'Elegir',details:'Detalles',planned:'Precio previsto',pending:'Precio pendiente',soon:'Próximamente',
  descriptions:{'express-relax':'Prácticas breves para aliviar el estrés cotidiano.','anti-stress':'Explora la calma y tus recursos.',clarity:'Encuentra claridad y tu próximo paso.',psychosomatics:'Explora la conexión mente-cuerpo.'}}
}

// Native lazy loading starts several screens ahead on mobile. Reserve the
// existing slot, but leave the connection to the portrait until this card
// reaches the viewport. Keep the responsive original for script-free visits.
function CourseArtwork({source,srcSet}){
 const slot=useRef(null)
 const [visible,setVisible]=useState(false)
 useEffect(()=>{
  if(visible||!slot.current)return
  return observeDirectoryMedia(slot.current,()=>setVisible(true),undefined,0)
 },[visible])
 const image=<img className={styles.art} src={source} srcSet={srcSet} sizes={srcSet?'300px':undefined} alt="" width={160} height={160} loading="lazy" decoding="async" fetchPriority="low"/>
 return <span ref={slot} className={styles.art}>{visible?image:<noscript>{image}</noscript>}</span>
}

export default function MyCoachFeaturedCourses({locale='en',courses=[],choice,coachId,onJoin,preferencesBusy=false}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const featured=courses
 if(!featured.length)return null
 return <section className={styles.section} id="featured-courses" aria-labelledby="featured-courses-title" data-my-coach-featured-courses>
  <div className={styles.heading}>
   <h2 id="featured-courses-title">{t.heading}</h2>
   <Link className={styles.all} href={'/'+lang+'/my-coach/programs'} prefetch={false}>{t.all}<ArrowRight size={17} aria-hidden="true"/></Link>
  </div>
  <p className={styles.subtitle}>{t.subtitle}</p>
  <ul className={styles.list}>
   {featured.map(p=>{
    const href=catalogCourseHref(p,coachId)
    const status=(coachId&&Object.hasOwn(p.coachStatuses??{},coachId)?p.coachStatuses[coachId]:p.status)||(!href?t.soon:null)
    const price=coachId&&Object.hasOwn(p.coachPrices??{},coachId)?p.coachPrices[coachId]:p.price
    const title=p.title
    const selectedArt=art[p.artId||p.id]||'messenger-zen-stones.svg'
    const source=selectedArt==='reiki-week-sunrise-approved.webp'?MY_COACH_STATIC_ARTWORK.reikiWeek:'/images/holistic-house/'+selectedArt
    const srcSet=courseCardArtworkSrcSet(source)
    return <li key={p.id} className={styles.card} data-my-coach-featured-course={p.id}>
     <CourseArtwork source={source} srcSet={srcSet}/>
     <div className={styles.body}>
      <h3>{title}</h3>
      <p>{p.description}</p>
      <p>{p.sessionSummary}</p>
      {p.variants?.map(v=><p key={v.id}>{v.summary}</p>)}
      <div className={styles.price}>
       {p.promotion?<CoachPromotionalPrice id={p.id} locale={lang}/>:price?<span>{!p.available&&<span className={styles.qualifier}>{t.planned} </span>}{price}</span>:href?t.pending:null}
       {status&&<span className={styles.qualifier} data-my-coach-featured-status>{status}</span>}
       {!status&&p.previewOnly&&<span className={styles.qualifier}>{t.soon}</span>}
      </div>
      <div className={styles.actions}>
       {!href?<button type="button" className={styles.details} disabled data-my-coach-featured-unavailable>{status||t.soon}</button>:
        p.selectable===false?<CourseSessionEntryLink className={styles.join} aria-label={(p.practicePreview?t.details:t.join)+' · '+title} href={href} prefetch={false} data-my-coach-featured-direct={p.id}>{p.practicePreview?t.details:t.join}</CourseSessionEntryLink>:<>
         <button type="button" className={styles.join} aria-label={t.join+' · '+title} aria-pressed={choice===p.id} data-my-coach-featured-join={p.id} disabled={preferencesBusy} onClick={()=>onJoin(p.id)}>{t.join}</button>
         <CourseSessionEntryLink className={styles.details} aria-label={t.details+' · '+title} href={href} prefetch={false} data-my-coach-featured-details={p.id}>{t.details}</CourseSessionEntryLink>
        </>}
      </div>
     </div>
    </li>
   })}
  </ul>
 </section>
}
