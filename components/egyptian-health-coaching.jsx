import {Fragment} from 'react'
import {Heart,Leaf,Sun,Compass,ShieldCheck,Flame,Gem,Sparkles} from 'lucide-react'
import ProfileProgramRequest from '@/components/app/profile-program-request'
import {getHealthCoaching} from '@/lib/egyptian-health-coaching.mjs'
import {GOAL_CHANNEL_PHOTOS,goalChannelPhotoPath,goalChannelPhotoSource,goalChannelPhotoLicense} from '@/lib/goal-channel-photos.mjs'
import heroCss from './app/profile-goal-console.module.css'
import goalCss from './goal-landing-sections.module.css'
import styles from './egyptian-health-coaching.module.css'

const icons=[Leaf,Flame,Heart,Sun,Compass,Sparkles,ShieldCheck,Gem]
const photos=Object.fromEntries(GOAL_CHANNEL_PHOTOS.egyptian.flat().map(photo=>[photo.id,photo]))
const tefnut={
 id:'tefnut',names:{ru:'Тефнут в образе львицы, храм Дакка',en:'Tefnut in lioness form, Dakka Temple',es:'Tefnut en forma de leona, templo de Dakka'},
 file:'DakkaTempleRomanChapel.jpg',author:'Roland Unger',license:'CC BY-SA 4.0',
}
function photoFor(id){return id==='tefnut'?tefnut:photos[id]}
export default function EgyptianHealthCoaching({locale='en'}){
 const t=getHealthCoaching(locale)
 return <section className={styles.root+' '+heroCss.console} data-health-coaching-landing data-goal-compact="true" lang={t.locale}>
  <header className={heroCss.programHero+' '+styles.hero} data-health-coaching-hero>
   <p className={heroCss.programEyebrow}><Heart size={20} aria-hidden="true"/>{t.eyebrow}</p>
   <h1>{t.title}</h1><p className={heroCss.heroTagline}>{t.tagline}</p>
   <p className={heroCss.programIntro}>{t.intro}</p>
   <ProfileProgramRequest locale={t.locale} program="health" detailsOnly downloadHealthCoaching request={t.request} option={t.title}/>
   <small className={styles.credit}>Karnak · Vyacheslav Argenberg / Wikimedia Commons · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · {t.resized}</small>
  </header>
  <p className={styles.notice} role="note">{t.notice}</p>
  <section className={styles.panel} aria-labelledby="health-package"><h2 id="health-package">{t.packageTitle}</h2>
   <ol className={styles.package}>{t.package.map((item,i)=><li key={item}><span>{String(i+1).padStart(2,'0')}</span>{item}</li>)}</ol>
  </section>
  <section className={styles.panel} aria-labelledby="health-format"><h2 id="health-format">{t.priceTitle}</h2>
   <p>{t.priceUnit}</p><div className={styles.prices}>{t.prices.map(([name,price,original])=><article key={name}><h3>{name}</h3><strong>{price}</strong><del>{original}</del></article>)}</div>
   <p className={styles.subtle}>{t.offer}</p>
  </section>
  <section className={styles.panel} aria-labelledby="health-levels"><h2 id="health-levels">{t.structure}</h2>
   {[0,1].map(phase=><div className={styles.levelPhase} key={phase}><h3>{t.phases[phase]}</h3><p>{t.phaseDescriptions[phase]}</p>
    <dl className={styles.levels}>{t.levels.slice(phase*4,phase*4+4).map(([name,desc])=><div key={name}><dt>{name}</dt><dd>{desc}</dd></div>)}</dl>
   </div>)}
  </section>
  <section className={goalCss.overview} data-goal-landing-tradition="health" aria-label={t.plan}>
   <header className={goalCss.sectionHeading}><h2>{t.plan}</h2></header>
   {t.sessions.map(([name,title,theme,focus],index)=>{
    const Icon=icons[index];const ids=t.sessionPhotos[index]
    return <Fragment key={index}>
     {index%4===0&&<header className={goalCss.sectionHeading}><h2>{t.phases[index/4]}</h2><p>{t.phaseDescriptions[index/4]}</p></header>}
     <article id={'health-coaching-day-'+(index+1)} className={goalCss.screen+' '+styles.session} data-health-session={index+1}>
      <div className={goalCss.channelPhotos} data-photo-count={ids.length}>
       {ids.map(id=>{const photo=photoFor(id);const path=id==='tefnut'?'/images/egyptian-health-coaching/tefnut.webp':goalChannelPhotoPath(photo);
       return <figure key={id} className={goalCss.channelFigure}>
        {/* Verified static images, no live transformation. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={path} alt={photo.names[t.locale]} loading="lazy" decoding="async" data-health-photo={id}/>
        <figcaption><strong>{photo.names[t.locale]}</strong><small><a href={goalChannelPhotoSource(photo)} target="_blank" rel="noopener noreferrer">{photo.author} / Wikimedia Commons</a> · <a href={goalChannelPhotoLicense(photo)} target="_blank" rel="noopener noreferrer">{photo.license}</a> · {t.resized}</small></figcaption>
       </figure>})}
      </div>
      <div className={goalCss.content}><div className={goalCss.eyebrow}><span>{index+1}</span>{t.day} {index+1} / 8</div>
       <h2><Icon size={26} aria-hidden="true"/>{name}</h2><p className={goalCss.subtitle}>{title}</p>
       <div className={goalCss.includes}><h3>{t.channel}</h3><p>{theme}</p></div>
       <div className={goalCss.result}><strong>{t.focus}</strong><p>{focus}</p></div>
      </div>
     </article>
    </Fragment>
   })}
  </section>
  <footer className={styles.panel}><p>{t.closing}</p><a className={styles.pdf} href={t.pdfHref} download={'egyptian-health-coaching-'+t.pdfLocale+'.pdf'} hrefLang={t.pdfLocale} aria-label={t.pdfAria}>{t.pdfLabel}</a></footer>
 </section>
}
