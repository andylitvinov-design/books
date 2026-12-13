import {coursePracticumList} from '@/lib/coaching/course-practicums.mjs'
import {dreamsPracticumHref} from '@/lib/app/dreams-practicum-entry.mjs'
import Link from 'next/link'
import {ArrowLeft,ArrowRight,Target,Compass,Footprints,Sprout,BookOpen,ChartNoAxesColumn,Flower2,Check,ChevronDown} from 'lucide-react'
import {DREAMS_LANDING_COPY} from '@/lib/coaching/dreams-landing-copy.mjs'
import {safePlaceScenario,safePlaceHref} from '@/lib/coaching/dreams-safe-place.mjs'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {landingPortrait} from './course-landing'
import shared from './course-landing.module.css'
import s from './dreams-coaching-landing.module.css'
const root='/images/holistic-house/'
const photos=['reiki-approved-sunrise-v3.webp','magic-mirror-lotus.webp','course-focus-mountain-boy.webp','magic-mirror-lotus.webp','reiki-week-sunrise-approved.webp','reiki-approved-sunrise-v3.webp']
const coaches=['mira','max','harry','merlin']
const icons=[Target,Compass,Footprints,Sprout]
const features=[Target,Flower2,BookOpen,ChartNoAxesColumn]
const groups=['IMAGINE','EXPAND','CREATE']
function Radar({t}){
 const points=(values)=>values.map((v,i)=>{const a=i*Math.PI/3-Math.PI/2;return [100+82*v/10*Math.cos(a),100+82*v/10*Math.sin(a)].join(',')}).join(' ')
 return <div className={s.radar}><svg viewBox="0 0 200 200" role="img" aria-label={t.example}>{[2,4,6,8,10].map(n=><polygon key={n} points={points(Array(6).fill(n))} fill="none" stroke="#d4c7ad"/>)}{Array.from({length:6},(_,i)=>{const a=i*Math.PI/3-Math.PI/2;return <line key={i} x1="100" y1="100" x2={100+82*Math.cos(a)} y2={100+82*Math.sin(a)} stroke="#d4c7ad"/>})}<polygon points={points([4,5,3,4,2,3])} fill="#c9922b55" stroke="#ad7618" strokeWidth="2"/><polygon points={points([8,8,7,8,9,8])} fill="#23754c44" stroke="#23754c" strokeWidth="2"/></svg><div><div className={s.legend}><span>{t.before}</span><span>{t.after}</span></div><ol>{t.scales.map(x=><li key={x}>{x}</li>)}</ol></div></div>
}
export default function DreamsCoachingLanding({locale='en',course,coach}){
 const lang=Object.hasOwn(DREAMS_LANDING_COPY,locale)?locale:'en',t=DREAMS_LANDING_COPY[lang]
 const plans=coursePracticumList('dreams-coaching')
 const practiceCopy={
  ru:['Открыть практикум в дневнике','Самостоятельно · 7 минут','Упражнения доступны сейчас. Запись на голосовой курс пока закрыта.','Упражнения к занятиям','Планируемая цена голосового курса'],
  en:['Open practice in Daybook','Self-guided · 7 minutes','Exercises are available now. Voice course enrollment is currently closed.','Lesson exercises','Planned voice course price'],
  es:['Abrir práctica en el diario','Práctica autónoma · 7 minutos','Los ejercicios ya están disponibles. La inscripción al curso por voz sigue cerrada.','Ejercicios por sesión','Precio previsto del curso por voz']
 }[lang]
 const free=coachCourseLaunchHref(lang,'basic-coaching',coach)
 return <main lang={lang} className={s.page+" "+shared.compactLanding} data-course-landing="dreams-coaching" data-coach-course-launch="dreams-coaching" data-dreams-landing-v2>
  <div className={s.frame}>
   <header className={s.hero} data-course-landing-hero data-art="dreams-coaching">
    <Link href={'/'+lang+'/my-coach'} prefetch={false} className={s.back}><ArrowLeft size={18} aria-hidden="true"/>{t.back}</Link>
    <span className={s.eyebrow}>HOLISTIC HOUSE · MY COACH</span>
    <h1>Dreams Coaching</h1><p className={s.subtitle}>{t.subtitle}</p>
    <h2>{t.tagline}</h2><p className={s.intro}>{t.intro}</p>
    <div className={s.heroFacts}><div><BookOpen aria-hidden="true"/><strong data-course-count={course.count}>{course.count}</strong><span>{({en:'Sessions',ru:'Сессий',es:'Sesiones'})[lang]}</span></div><div><Compass aria-hidden="true"/><strong data-course-minutes={course.durationMinutes}>{course.durationMinutes}</strong><span>{({en:'Min each',ru:'Мин каждая',es:'Min por sesión'})[lang]}</span></div><div data-course-price><Target aria-hidden="true"/><strong>{course.price}</strong><span>{t.course}</span></div></div>
    <p className={s.availability} role="status">{practiceCopy[2]}</p>
    <a className={s.cta} href={dreamsPracticumHref(lang,plans[0].sessionId)} data-compact-hero-action>{practiceCopy[0]}<ArrowRight aria-hidden="true"/></a>
    <a className={s.programLink} href="#dreams-programme">{t.cta}</a>
   </header>
   <section id="dreams-programme" className={s.program} data-course-session-details><h2>{t.program}</h2><p>{t.format}</p>{groups.map((g,i)=><section key={g} data-course-module={i+1} className={s.group}><h3><b>{g}</b> · {t.modules[i]}</h3><ol>{t.lessons.slice(i*2,i*2+2).map((l,j)=>{const n=i*2+j;return <li key={n} id={'course-session-dreams_0'+(n+1)}><details><summary><img src={root+photos[n]} alt="" width="108" height="98" loading="lazy"/><span className={s.lessonTitle}><small>{String(n+1).padStart(2,'0')} · {t.minute}</small><strong>{l[0]}</strong><span>{l[1]}</span></span><ChevronDown size={22} aria-hidden="true"/></summary><div className={s.lessonDetails}><p><b>{t.practice}:</b> {l[2]}</p><p><b>{t.outcome}:</b> {l[3]}</p>
    <h4>{practiceCopy[1]} · {plans[n].title[lang]}</h4>
    <div className={s.exercises}>{plans[n].steps.map((step,k)=><p key={step.id}>{k+1}. {step.instruction[lang]}</p>)}</div>
    <a className={s.cta} href={dreamsPracticumHref(lang,plans[n].sessionId)}>{practiceCopy[0]}<ArrowRight aria-hidden="true"/></a>
   </div></details></li>})}</ol></section>)}</section>
   <section className={s.light} data-dreams-independent-session="dreams-safe-place"><span>Dreams Sessions · 30 {lang==='ru'?'мин':'min'}</span><h2>{safePlaceScenario(lang).title}</h2><p>{safePlaceScenario(lang).description}</p><p>{({ru:'Самостоятельная практика, без живого диалога с ИИ.',en:'Self-guided practice, without live AI dialogue.',es:'Práctica autónoma, sin diálogo de IA en vivo.'})[lang]}</p><Link href={safePlaceHref(lang)+(coach?'?coach='+encodeURIComponent(coach):'')} prefetch={false} className={s.cta}>{({ru:'Открыть практику',en:'Open practice',es:'Abrir práctica'})[lang]}<ArrowRight aria-hidden="true"/></Link></section>
   <section className={s.light}><h2>{t.expect}</h2><p>{t.format}</p><div className={s.benefits}>{t.benefits.map((x,i)=>{const Icon=icons[i];return <div key={x}><Icon aria-hidden="true"/><span>{x}</span></div>})}</div><div className={s.price}><div><b>{practiceCopy[4]}</b><span>{t.compare}</span><small>{t.compareNote}</small></div><strong>{course.price}</strong></div><div className={s.features}>{t.features.map((x,i)=>{const Icon=features[i];return <div key={x}><Icon aria-hidden="true"/><strong>{x}</strong></div>})}</div></section>
   <section className={s.results}><h2>{t.results}</h2><ul>{t.resultItems.map(x=><li key={x}><Check aria-hidden="true"/>{x}</li>)}</ul></section>
   <section className={s.light}><h2>{t.progress}</h2><Radar t={t}/><p className={s.note}>{t.example}</p></section>
   <section className={s.book}><BookOpen size={32} aria-hidden="true"/><div><h2>{t.book}</h2><p>{t.bookText}</p></div></section>
   <section className={s.how}><h2>{t.how}</h2><ol>{t.steps.map(([title,description],i)=>{const Icon=icons[i];return <li key={title}><span><Icon aria-hidden="true"/></span><div><h3>{title}</h3><p>{description}</p></div></li>})}</ol></section>
   <section className={s.light}><h2>{t.coaches}</h2><p>{t.coachText}</p><div className={s.coaches} data-course-landing-coaches>{coaches.map((id,i)=><div key={id}><img src={landingPortrait(id)} width="104" height="112" loading="lazy" alt=""/><b>{t.names[i]}</b></div>)}</div></section>
   <section className={s.final}><h2>{t.tagline}</h2><div className={s.finalPrice}>{course.price} · {t.course}</div><p>{practiceCopy[2]}</p><a className={s.cta} href="#dreams-programme">{practiceCopy[3]}</a>{free&&<Link href={free} prefetch={false} className={s.programLink}>{t.free}<ArrowRight aria-hidden="true"/></Link>}</section>
  </div>
 </main>
}
