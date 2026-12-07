import { ArrowRight, BookOpen, Compass, Heart, Sparkles, Gem, Flame, Network, Clock3 } from 'lucide-react'
import { TEMPLE_MYSTERIES, TEMPLE_STAGE_MINUTES } from '@/lib/app/temple-mysteries.mjs'
import styles from './temple-mysteries-landing.module.css'

const benefitIcons = [Sparkles, Heart, Compass]
const stageIcons = [BookOpen, Compass, Network, Heart, Gem, Flame]

export default function TempleMysteriesLanding({locale='en'}) {
  const t = TEMPLE_MYSTERIES[locale] || TEMPLE_MYSTERIES.en
  return <section className={styles.landing} data-temple-mysteries aria-label={t.title}>
    <article className={styles.energy} data-temple-energy-level="2">
      <div className={styles.energyPhoto} aria-hidden="true"/>
      <div><h2>{t.energyTitle}</h2><p>{t.energy}</p></div>
    </article>
    <section className={styles.panel} aria-labelledby="temple-essence">
      <h2 id="temple-essence">{t.essenceTitle}</h2>
      <p>{t.essence}</p>
      <h3>{t.benefitsTitle}</h3>
      <div className={styles.benefits}>{t.benefits.map(([title,description],index)=>{
        const Icon = benefitIcons[index]
        return <article className={styles.benefit} data-temple-benefit={index+1} key={title}>
          <span className={styles.icon}><Icon size={23} aria-hidden="true"/></span>
          <div><h4>{title}</h4><p>{description}</p></div>
        </article>
      })}</div>
    </section>
    <section className={styles.panel} aria-labelledby="temple-stages-title">
      <header className={styles.sessionHeader}>
        <h2 id="temple-stages-title">{t.stepsTitle}</h2>
        <p className={styles.duration} data-temple-duration><Clock3 size={18} aria-hidden="true"/><strong>{t.duration}</strong><span>· {t.format}</span></p>
      </header>
      <ol className={styles.stages}>{t.stages.map(([title,description],index)=>{
        const Icon = stageIcons[index], [min,max] = TEMPLE_STAGE_MINUTES[index]
        return <li className={styles.stage} data-temple-stage={index+1} key={title}>
          <span className={styles.number} aria-hidden="true">{index+1}</span>
          <div className={styles.stageCopy}>
            <div className={styles.stageTop}><Icon size={19} aria-hidden="true"/><h3>{title}</h3></div>
            <span className={styles.minutes} data-temple-stage-minutes={index+1}>{min===max?min:min+'–'+max} {t.min}</span>
            <p>{description}</p>
          </div>
        </li>
      })}</ol>
      <a className={styles.cta} href="#temple-mysteries-request" data-temple-request-link>{t.requestLabel}<ArrowRight size={19} aria-hidden="true"/></a>
      <p className={styles.note}>{t.note}</p>
    </section>
    <h2 className={styles.related}>{t.related}</h2>
  </section>
}
