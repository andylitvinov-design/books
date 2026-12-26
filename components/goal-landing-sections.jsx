import {Fragment} from 'react'
import Link from 'next/link'
import {Target,Flame,ClipboardList,Leaf,ShieldCheck,Compass,Rocket,Gem} from 'lucide-react'
import {getGoalLanding,getPersonalGoalLanding} from '@/lib/goal-landing.mjs'
import {egyptianGoalReportPdf} from '@/lib/goal-program-pdf.mjs'
import {getGoalChannelPhotos,goalChannelPhotoPath,goalChannelPhotoSource,goalChannelPhotoLicense} from '@/lib/goal-channel-photos.mjs'
import styles from './goal-landing-sections.module.css'

const icons=[Target,Leaf,ShieldCheck,ClipboardList,Flame,Compass,Gem,Rocket]
function GoalChannelPhotos({photos,locale}){
 const resized={ru:'размер и формат изменены',en:'resized and reformatted',es:'tamaño y formato modificados'}[locale]||'resized and reformatted'
 return <div className={styles.channelPhotos} data-goal-channel-gallery data-photo-count={photos.length}>
  {photos.map(photo=><figure key={photo.id} className={styles.channelFigure}>
   {/* Local, pre-optimized WebP; no on-demand image transformation or third-party requests. */}
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={goalChannelPhotoPath(photo)} alt={photo.names[locale]||photo.names.en} loading="lazy" decoding="async" data-goal-channel-photo={photo.id}/>
   <figcaption><strong>{photo.names[locale]||photo.names.en}</strong><small><a href={goalChannelPhotoSource(photo)} target="_blank" rel="noopener noreferrer">{photo.author} / Wikimedia Commons</a> · <a href={goalChannelPhotoLicense(photo)} target="_blank" rel="noopener noreferrer">{photo.license}</a> · {resized}</small></figcaption>
  </figure>)}
 </div>
}
export function GoalLandingBenefits({locale='en'}){
 const t=getGoalLanding(locale)
 return <section className={styles.benefits} data-goal-landing-benefits aria-label={t.benefits}>
  <h2>{t.benefits}</h2>
  <div className={styles.benefitGrid}>{t.benefitsList.map(([title,detail],index)=><div key={title} className={styles.benefit}>
   <div className={styles.benefitPhoto} data-goal-benefit-art={index} aria-hidden="true"/>
   <div><strong>{title}</strong><p>{detail}</p></div>
  </div>)}</div>
 </section>
}
export default function GoalLandingSections({locale='en',showHeading=true,stageStartHref,startLabel,tradition}){
 const guided=['greek','egyptian','talisman'].includes(tradition)
 const t=guided?getPersonalGoalLanding(locale,tradition):getGoalLanding(locale)
 return <section className={styles.overview} data-goal-landing-overview data-goal-landing-tradition={guided?tradition:undefined} aria-label={t.heading}>
  {showHeading&&<header className={styles.sectionHeading}><h2>{t.heading}</h2><p>{t.subtitle}</p></header>}
  {t.program&&<div className={styles.includes} data-egyptian-program-downloads>
    <h3>{{ru:'Скачать программу (PDF)',en:'Download the program (PDF)',es:'Descargar el programa (PDF)'}[locale] || 'Download the program (PDF)'}</h3>
    {(locale==='ru'?['ru','en']:['en','ru']).map(lang=><a key={lang} className={styles.stageStart}
      href={egyptianGoalReportPdf(lang)} download={'egyptian-coaching-program-'+lang+'-20261225.pdf'} hrefLang={lang}>
      {lang==='ru'?'Русский (PDF)':'English (PDF)'}
    </a>)}
  </div>}
  {t.lessons.map((lesson,index)=>{
   const Icon=icons[index]
   const channelPhotos=getGoalChannelPhotos(tradition,lesson.number)
   return <Fragment key={lesson.id}>
    {t.program&&index%4===0&&<header className={styles.sectionHeading} data-egyptian-goal-phase={index/4+1}><h2>{lesson.phase}</h2></header>}
    <article id={stageStartHref ? 'goal-stage-description-' + lesson.sessionId : guided ? 'goal-tradition-session-'+lesson.number : undefined} className={styles.screen} data-goal-landing-screen={lesson.id} data-program-session={index+1} aria-label={t.week+' '+lesson.number+': '+(t.program?lesson.title:guided?(lesson.channel||lesson.supportTitle):lesson.title)}>
    {channelPhotos.length ? <GoalChannelPhotos photos={channelPhotos} locale={locale}/> : <div className={styles.artwork} data-goal-art={lesson.id} aria-hidden="true"/>}
    <div className={styles.content}>
     <div className={styles.eyebrow}><span>{lesson.number}</span>{t.week} {lesson.number} / 8</div>
     <div className={styles.stageRail} aria-hidden="true">{t.lessons.map((item,i)=><span key={item.id} data-current={i===index}/>)}</div>
     <h2 data-goal-session-channel={guided&&lesson.channel?tradition:undefined}><Icon size={26} aria-hidden="true"/>{t.program?lesson.title:guided?(lesson.channel||lesson.supportTitle):lesson.title}</h2>
     <p className={styles.subtitle}>{t.program?lesson.description:guided?lesson.title+' · '+lesson.description:lesson.subtitle}</p>
     {guided&&!t.program&&lesson.channelPurpose&&<div className={styles.result} data-goal-channel-description><strong>{lesson.channelLabel}</strong><p>{lesson.channelPurpose}</p></div>}
     {guided&&tradition==='talisman'&&<div className={styles.includes} data-goal-session-support={lesson.number}><h3>{lesson.bonusLabel}</h3><p>{lesson.bonus}</p><p>{lesson.supportPurpose}</p></div>}
     {t.program?<div className={styles.includes} data-egyptian-goal-session-support={lesson.number}>
       <h3>{lesson.channel}</h3>
       <ul>{lesson.bonuses.map((bonus,i)=><li key={bonus}><span aria-hidden="true">{i+1}</span>{bonus}</li>)}</ul>
     </div>:<div className={styles.includes}><h3>{t.practice}</h3>
      <ul>{lesson.points.map((point,i)=><li key={point}><span aria-hidden="true">{i+1}</span>{point}</li>)}</ul>
     </div>}
     <div className={styles.result}><strong>{t.result}</strong><p>{lesson.outcome}</p></div>
     {stageStartHref && <Link href={stageStartHref(lesson.number)} prefetch={false} className={styles.stageStart} data-goal-description-start={lesson.number}>{startLabel}</Link>}
    </div>
   </article>
  </Fragment>})}
 </section>
}

/** Compact, route-scoped view of a single canonical session. The parent owns expansion. */
export function GoalLandingSessionDetail({locale='en',sessionId,startHref,startLabel,guided=false,tradition='egyptian'}){
 const t=guided?getPersonalGoalLanding(locale,tradition):getGoalLanding(locale),lesson=t.lessons.find(item=>item.sessionId===sessionId)
 if(!lesson)return null
 return <article className={styles.compactDetail} id={'goal-stage-description-'+lesson.sessionId} data-goal-compact-session={lesson.number} aria-label={lesson.title}>
  <div className={styles.artwork} data-goal-art={lesson.id} aria-hidden="true"/>
  <div className={styles.compactContent}>
   <p className={styles.compactPhase}>{lesson.phase}</p>
   <h3>{t.practice}</h3>
   <ul>{lesson.points.map(point=><li key={point}>{point}</li>)}</ul>
   <div className={styles.compactOutcome}><strong>{t.result}</strong><p>{lesson.outcome}</p></div>
   {guided ? (lesson.channel && <div data-goal-session-channel data-egyptian-goal-session-support={tradition==='egyptian'||undefined} className={styles.compactOutcome}>
    <strong>{lesson.channelLabel}</strong><p>{lesson.channel}</p>
    {lesson.bonus && <><strong>{lesson.bonusLabel}</strong><p>{lesson.bonus}</p></>}
   </div>) : <details className={styles.compactMethods}><summary>{lesson.methodLabel} · {lesson.bonusLabel}</summary>
    <p>{lesson.methods}</p><p><strong>{lesson.bonusLabel}:</strong> {lesson.bonus}</p>
   </details>}
   {startHref && <Link href={startHref} prefetch={false} className={styles.compactStart} data-goal-description-start={lesson.number} data-goal-stage-start={lesson.number}>{startLabel}</Link>}
  </div>
 </article>
}
