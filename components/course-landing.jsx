import Link from 'next/link'
import CoachSessionDocumentLink from './app/coach-session-document-link'
import {ArrowLeft,ArrowRight,CalendarDays,Clock3,Gift,Tag,ClipboardCheck,Flower2,ChartNoAxesColumn,Heart,Zap,Play} from 'lucide-react'
import CoachPromotionalPrice from './coach-promotional-price'
import {coachPromotionalPricing} from '@/lib/coaching/course-promotional-pricing.mjs'
import styles from './course-landing.module.css'

const words={
 en:{back:'My Coach',sessions:'sessions',min:'min',each:'min each',program:'Course program',coaches:'Meet your coaches',how:'How it works',example:'Illustrative example · your results may differ',before:'Tension before',after:'Tension after'},
 ru:{back:'Мой коуч',sessions:'сессий',min:'мин',each:'мин каждая',program:'Программа курса',coaches:'Ваши коучи',how:'Как это работает',example:'Пример · ваши результаты могут отличаться',before:'Напряжение до',after:'Напряжение после'},
 es:{back:'Mi coach',sessions:'sesiones',min:'min',each:'min cada una',program:'Programa del curso',coaches:'Conoce a tus coaches',how:'Cómo funciona',example:'Ejemplo ilustrativo · tus resultados pueden variar',before:'Tensión antes',after:'Tensión después'}
}
const expressEditorial={
 en:{eyebrow:'COACHING COURSE',intro:'A warm voice-guided course for gentle rest, releasing tension and finding inner balance.',about:'About the course',benefits:['Calm and ease','More energy','Inner support']},
 ru:{eyebrow:'КУРС ПО КОУЧИНГУ',intro:'Тёплый голосовой курс для мягкого восстановления ресурса, снятия напряжения и внутреннего баланса.',about:'О курсе',benefits:['Спокойствие и лёгкость','Больше энергии','Внутренняя опора']},
 es:{eyebrow:'CURSO DE COACHING',intro:'Un curso de voz para descansar con suavidad, soltar tensión y encontrar equilibrio interior.',about:'Sobre el curso',benefits:['Calma y ligereza','Más energía','Apoyo interior']}
}
export const landingPortrait=id=>'/images/holistic-house/my-coach-motion/'+(id==='harry'?'harry-soft-still.webp':id==='genie'?'genie-natural-opening-v2.webp':id+'-still.webp')
function Gauge({value,label,color}){
 return <div className={styles.gauge} role="img" aria-label={label+": "+value+"/10"}><span>{label}</span><svg viewBox="0 0 128 72" aria-hidden="true"><path d="M9 63 A55 55 0 0 1 119 63" fill="none" stroke="#dedbd1" strokeWidth="12" strokeLinecap="round"/><path d="M9 63 A55 55 0 0 1 119 63" pathLength="100" fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" strokeDasharray={value*10+' 100'}/><text x="64" y="60" textAnchor="middle" fill="#123b30" fontSize="25" fontWeight="700">{value}/10</text></svg></div>
}
// Shared presentation only. The caller owns availability, localized offer,
// canonical session URLs and access gates. No media playback or enrollment here.
export default function CourseLanding({lang='en',id,title,tagline,description,badge,price,priceLabel,count,countLabel,minutes,minutesLabel,rows=[],groupByModule=false,programTitle,programSubtitle,startHref,startLabel,steps,showExample=false,archiveHref,archiveLabel,footer,art='relax',preview=false,backHref,topContent,navigation,beforeProgram,unavailableLabel,heroExtras}){
 const t=words[lang]||words.en
 const promotion=coachPromotionalPricing(id,lang)
 const coaches=rows.filter((row,index)=>row.coachId&&rows.findIndex(item=>item.coachId===row.coachId)===index)
 const StepIcons=[ClipboardCheck,Flower2,ChartNoAxesColumn]
 const editorial=id==='express-relax'
 const compact=['express-relax','basic-coaching','advanced-anti-stress','erotic-fantasies'].includes(id)
 // Express Live and the Love coach portrait feed need the destination document's
 // route-scoped CSP. Keep other course navigation client-side; never widen cabinet CSP.
 const portraitFeed=id==='erotic-fantasies'
 const SessionLink=editorial||portraitFeed?'a':CoachSessionDocumentLink
 const sessionLinkProps=editorial?{'data-express-live-document-entry':true}:{}
 const editorialCopy=expressEditorial[lang]||expressEditorial.en
 const Benefits=[Flower2,Zap,Heart]
 const facts= <div className={styles.facts}>
     {count&&<div data-course-count={count}><CalendarDays aria-hidden="true"/><strong>{count}</strong><span>{countLabel||t.sessions}</span></div>}
     {minutes&&<div data-course-minutes={minutes}><Clock3 aria-hidden="true"/><strong>{minutes}</strong><span>{minutesLabel||t.each}</span></div>}
     {(price||promotion)&&<div data-course-price>{editorial?<Gift aria-hidden="true"/>:<Tag aria-hidden="true"/>}{promotion?<CoachPromotionalPrice id={id} locale={lang}/>:<strong>{price}</strong>}{priceLabel&&<span className={styles.priceLabel}>{priceLabel}</span>}</div>}
    </div>
 const grouped=groupByModule&&rows.length>0&&rows.every(row=>row.module)
 const groups=grouped?[...new Set(rows.map(row=>row.module))].map(module=>({module,rows:rows.filter(row=>row.module===module)})):[]
 const renderLesson=(row,index)=><li id={'course-session-'+row.id} key={row.id} className={styles.lesson} data-express-relax-coach={id==='express-relax'?row.coachId:undefined} data-express-relax-method={id==='express-relax'?row.methodId:undefined}>
      {row.coachId?<img className={styles.lessonPhoto} src={landingPortrait(row.coachId)} alt="" width={112} height={128} loading="lazy" decoding="async"/>:row.photo?<div className={styles.lessonArt}><img className={styles.chapterPhoto} src={row.photo} alt="" width={160} height={216} loading="lazy" decoding="async"/><span className={styles.chapterNumber} aria-hidden="true">{String(index+1).padStart(2,'0')}</span></div>:<span className={styles.lessonNumber} aria-hidden="true">{String(index+1).padStart(2,'0')}</span>}
      <div className={styles.lessonBody}><div className={styles.meta}><span >{row.coachName?String(index+1).padStart(2,'0')+' · '+row.coachName:''}</span>{(row.minutes||minutes)&&<span>{row.minutes||minutes} {t.min}</span>}</div><h3>{row.title}</h3>{row.description&&<p>{row.description}</p>}{row.question&&<p className={styles.question}>{row.question}</p>}{row.result&&<p className={styles.result}>{row.result}</p>}{row.href&&!preview&&<SessionLink href={row.href} {...sessionLinkProps} className={styles.lessonLink}>{editorial?<><span className={styles.srOnly}>{row.actionLabel}: {row.coachName} — {row.title}</span><Play size={19} fill="currentColor" aria-hidden="true"/></>:<>{row.actionLabel}<ArrowRight size={18} aria-hidden="true"/></>}</SessionLink>}</div>
    </li>
 return <main lang={lang} className={styles.page+(editorial?" "+styles.expressEditorial:"")+(compact?" "+styles.compactLanding:"")} data-express-landing-edition={editorial?"editorial-v2":undefined} data-course-landing={id} data-coach-course-launch={id} data-express-relax-course={id==='express-relax'?true:undefined}>
  <div className={styles.frame}>
   {topContent}
   <header className={styles.hero} data-course-landing-hero data-art={art}>
    {navigation?<div className={styles.navigation}>{navigation}</div>:<Link href={backHref||'/'+lang+'/my-coach'} prefetch={false} className={styles.back}><ArrowLeft size={20} aria-hidden="true"/>{t.back}</Link>}
    {(badge||editorial)&&<span className={styles.badge}>{editorial?editorialCopy.eyebrow:badge}</span>}
    <h1>{title}</h1>{tagline&&<p className={styles.tagline}>{tagline}</p>}
    <p className={styles.description}>{editorial?editorialCopy.intro:description}</p>
    {editorial&&<div className={styles.expressBenefits}>{editorialCopy.benefits.map((benefit,index)=>{const Icon=Benefits[index];return <div key={benefit}><Icon size={32} aria-hidden="true"/><span>{benefit}</span></div>})}</div>}
    {heroExtras}
    {!editorial&&(count||minutes||price||promotion)&&facts}
    {!editorial&&coaches.length>0&&<nav className={styles.rail} aria-label={t.coaches} data-course-landing-coaches>{coaches.map(row=><a href={'#course-session-'+row.id} className={styles.portrait} key={row.id}><img src={landingPortrait(row.coachId)} alt="" width={104} height={112} loading="lazy" decoding="async"/><span>{row.coachName}</span></a>)}</nav>}
    {startHref&&!preview&&<SessionLink href={startHref} {...sessionLinkProps} className={styles.cta} data-course-landing-start data-compact-hero-action={compact?true:undefined} data-course-self-guided={['anti-stress','anti-stress-skills','self-discovery','personality-assessment'].includes(id)?id:undefined}>{startLabel}<ArrowRight size={24} aria-hidden="true"/></SessionLink>}
    {unavailableLabel&&<p className={styles.availability} role="status">{unavailableLabel}</p>}
    {compact&&preview&&rows.length>0&&<a href="#course-landing-program" className={styles.cta} data-compact-hero-action>{({en:"Explore the programme",ru:"Посмотреть программу",es:"Ver el programa"})[lang]||"Explore the programme"}<ArrowRight size={24} aria-hidden="true"/></a>}
   </header>
   {beforeProgram}
   {rows.length>0&&<section className={styles.program} data-course-session-details aria-labelledby="course-landing-program">
    <h2 id="course-landing-program">{programTitle||t.program}</h2>
    {programSubtitle&&<p className={styles.subtitle}>{programSubtitle}</p>}
    {grouped?groups.map((group,index)=><section key={group.module} className={styles.moduleGroup} data-course-module={index+1} aria-labelledby={'course-module-'+index}><h3 id={'course-module-'+index}>{group.module}</h3><ol className={styles.lessons}>{group.rows.map(row=>renderLesson(row,rows.indexOf(row)))}</ol></section>):<ol className={styles.lessons} data-deep-antistress-session-plan={id==='anti-stress'?true:undefined}>{rows.map(renderLesson)}</ol>}
   </section>}
   {editorial&&<section className={styles.expressAbout} data-express-landing-about><h2>{editorialCopy.about}</h2><p>{description}</p>{facts}<img src="/images/holistic-house/my-page-mountain-sunrise.webp" alt="" width={720} height={240} loading="lazy" decoding="async"/></section>}
   {steps?.length>0&&<section className={styles.how} aria-labelledby="course-landing-how"><h2 id="course-landing-how">{t.how}</h2><ol className={styles.steps}>{steps.map((step,index)=>{const Icon=StepIcons[index]||Flower2;return <li key={step.title}><span className={styles.stepIcon}><Icon size={28} aria-hidden="true"/></span><div><h3>{step.title}</h3><p>{step.description}</p></div></li>})}</ol>
    {showExample&&<div className={styles.example}><div className={styles.gauges}><Gauge value={7} label={t.before} color="#e48027"/><ArrowRight size={24} aria-hidden="true"/><Gauge value={3} label={t.after} color="#669b32"/></div><p>{t.example}</p></div>}
   </section>}
   {footer&&<section className={styles.footer}>{footer}</section>}
   {startHref&&!preview&&(editorial?<section className={styles.expressFinish} data-express-landing-finish><SessionLink href={startHref} {...sessionLinkProps} className={styles.cta+' '+styles.finalCta}>{startLabel}<ArrowRight size={24} aria-hidden="true"/></SessionLink></section>:<SessionLink href={startHref} {...sessionLinkProps} className={styles.cta+' '+styles.finalCta}>{startLabel}<ArrowRight size={24} aria-hidden="true"/></SessionLink>)}
   {archiveHref&&<Link href={archiveHref} prefetch={false} className={styles.archive}>{archiveLabel}<ArrowRight size={20} aria-hidden="true"/></Link>}
  </div>
 </main>
}
