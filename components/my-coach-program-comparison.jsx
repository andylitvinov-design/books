'use client'

import Link from 'next/link'
import CourseSessionEntryLink from './course-session-entry-link'
import SexCoachingCard from './my-coach-sex-coaching-card'
import {ArrowLeft,ArrowRight,CalendarDays,ChevronDown} from 'lucide-react'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {COACH_COMPARISON_LOCALES,getDiscoverableCoachPrograms} from '@/lib/coach-program-comparison.mjs'
import {publicCoachVariantSummary} from '@/lib/coaching/public-coach-offers.mjs'
import {coachCourseSessionSummary} from '@/lib/coaching/course-session-display.mjs'
import {CourseCartButton} from './commerce/course-cart-button'
import {coachCourseOffer} from '@/lib/commerce/course-cart.mjs'
import CoachPromotionalPrice from './coach-promotional-price'
import styles from './my-coach-program-comparison.module.css'
import {deepAntiStressCopy} from '@/lib/coaching/deep-anti-stress-product.mjs'

function ComparisonCard({program:p,lang,coach}){
 const paidOffer=coachCourseOffer(p.id,lang)
 const deep=deepAntiStressCopy(lang),isDeep=p.id==='anti-stress'
 return <article className={styles.card} data-coach-comparison-program={p.id} data-program-type={p.id==='antistress'||p.id==='anti-stress'?'therapy':'coaching'}>
  <span className={styles.art} data-art={p.artId||p.id} aria-hidden="true"/>
  <div className={styles.intro}>
   <CourseSessionEntryLink href={coachCourseLaunchHref(lang,p.id,coach)} prefetch={false} className={styles.select} data-coach-comparison-launch={p.id}>
    <span className={styles.name}>{isDeep?deep.title:p.title}</span>
    <span className={styles.description}>{isDeep?deep.tagline:p.description}</span>
    <ArrowRight className={styles.chevron} size={19} aria-hidden="true"/>
   </CourseSessionEntryLink>
   <div className={styles.meta}>
    {(p.count||p.summary)&&<span className={styles.count}><CalendarDays size={15} aria-hidden="true"/>{coachCourseSessionSummary(lang,p)}</span>}
    {p.promotion?<CoachPromotionalPrice id={p.id} locale={lang} className={styles.price}/>:p.price&&<span className={styles.price}>{p.price}</span>}
    {p.variants?.map(v=><small key={v.id}>{publicCoachVariantSummary(lang,v)}</small>)}
    {p.planned&&<small role="status">{p.planned}</small>}
    {paidOffer&&!p.previewOnly&&<CourseCartButton sku={paidOffer.id} locale={lang} className={styles.start}/>}
   </div>
  </div>
 </article>
}

export default function CoachProgramComparison({locale='en',coach=null}){
 const {lang,copy,programs}=getDiscoverableCoachPrograms(locale)
 return <main className={styles.page} data-my-coach-program-comparison lang={lang}>
  <div className={styles.frame}>
   <header className={styles.header}>
    <Link href={'/'+lang} className={styles.brand} aria-label="Holistic House" prefetch={false}>
     <span className={styles.brandMark} aria-hidden="true"/>Holistic House<sup>®</sup>
    </Link>
    <div className={styles.headerActions}>
     <details className={styles.languages}>
      <summary aria-label={copy.language}>{lang.toUpperCase()}<ChevronDown size={14} aria-hidden="true"/></summary>
      <div>{COACH_COMPARISON_LOCALES.map(l=><Link key={l} href={'/'+l+'/my-coach/programs'+(coach?'?coach='+coach:'')} prefetch={false} hrefLang={l} aria-current={l===lang?'page':undefined}>{l.toUpperCase()}</Link>)}</div>
     </details>
     <button type="button" className={styles.help} onClick={()=>{
      const nativeHelp=document.querySelector('[data-hh-ihelp-trigger]')
      if(nativeHelp instanceof HTMLElement)nativeHelp.click()
      else window.location.assign('/'+lang+'/contact')
     }}><span aria-hidden="true">ⓘ</span> iHelp</button>
    </div>
   </header>
   <div className={styles.heading}>
    <Link href={'/'+lang+'/my-coach'} prefetch={false} className={styles.back} aria-label={copy.back}><ArrowLeft size={21} aria-hidden="true"/></Link>
    <div><h1>{copy.title}</h1><p>{copy.subtitle}</p></div>
   </div>
   <section className={styles.cards} aria-label={copy.title}>
    {programs.map(p=><ComparisonCard key={p.id} program={p} lang={lang} coach={coach}/>)}
    <article className={styles.card} data-coach-comparison-program="professional-discovery">
     <span className={styles.art} data-art="business" aria-hidden="true"/>
     <div className={styles.intro}>
      <Link href={'/'+lang+'/app/daybook/courses/business-efficiency'} prefetch={false} className={styles.select} data-business-testing-entry>
       <span className={styles.name}>{({ru:'Бизнес-эффективность',en:'Business Effectiveness',es:'Eficacia empresarial'})[lang]}</span>
       <span className={styles.description}>{({ru:'Бизнес-тестирование · 16 занятий · результаты в кабинете',en:'Business assessments · 16 lessons · results in your account',es:'16 lecciones prácticas · pruebas en español pendientes'})[lang]}</span>
       <ArrowRight className={styles.chevron} size={19} aria-hidden="true"/>
      </Link>
      <Link href={'/'+lang+'/my-coach/programs/professional-discovery'} prefetch={false} className={styles.programPreviewLink} data-professional-discovery-entry>{({ru:'Личный дневник · 16 показателей без входа',en:'Private journal · 16 indicators without sign-in',es:'Diario personal · 16 indicadores sin iniciar sesión'})[lang]}</Link>
      <Link href={'/'+lang+'/my-coach/programs/professional-discovery/organization'} className={styles.programPreviewLink} prefetch={false} data-business-conditions-entry>{({ru:'Для работодателя · условия труда',en:'For employers · working conditions',es:'Para empresas · condiciones laborales'})[lang]}</Link>
     </div>
    </article>
    <SexCoachingCard key={lang} lang={lang}/>
   </section>
  </div>
 </main>
}
