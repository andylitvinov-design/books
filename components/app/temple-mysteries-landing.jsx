import { ArrowRight, BookOpen, Compass, Heart, Sparkles, Gem, Flame, Network, Clock3 } from 'lucide-react'
import Link from 'next/link'
import { TEMPLE_MYSTERIES, TEMPLE_STAGE_MINUTES, TEMPLE_TRADITIONS } from '@/lib/app/temple-mysteries.mjs'
import { TEMPLE_CHANNEL_PAGES } from '@/lib/app/temple-channel-pages.mjs'
import { TANTRA_REIKI_STAGES } from '@/lib/academy/tantra-reiki-stages'
import styles from './temple-mysteries-landing.module.css'

const benefitIcons = [Sparkles, Heart, Compass]
const stageIcons = [BookOpen, Heart, Sparkles, Gem, Network, Flame, Compass]

export default function TempleMysteriesLanding({locale='en',tradition='overview'}) {
  const lang = Object.hasOwn(TEMPLE_MYSTERIES,locale) ? locale : 'en'
  const t = TEMPLE_MYSTERIES[lang]
  const selected = TEMPLE_TRADITIONS.find(item=>item.id===tradition) || TEMPLE_TRADITIONS[0]
  if (selected.id!=='overview') return <section className={styles.landing} data-temple-tradition-panel={selected.id} aria-label={selected.title[lang]}>
    <article className={styles.traditionPanel}>
      <div className={styles.traditionPhoto} style={{backgroundImage:'url('+selected.image+')'}} aria-hidden="true"/>
      <div className={styles.panel}>
        <h2>{selected.title[lang]}</h2><p>{selected.description[lang]}</p>
        <Link href={'/'+lang+'/academy/'+selected.path} className={styles.cta} prefetch={false} data-temple-tradition-source>{{en:'Explore Academy materials',ru:'Материалы Академии',es:'Materiales de la Academia'}[lang]}<ArrowRight size={19} aria-hidden="true"/></Link>
        <a href="#temple-mysteries-request" className={styles.cta} data-temple-request-link>{t.requestLabel}<ArrowRight size={19} aria-hidden="true"/></a>
        <p className={styles.note}>{t.note}</p>
      </div>
    </article>
    {selected.id!=='norse' && <div className={styles.traditionPages} data-temple-tradition-pages>
      {(selected.id==='tantra'?TANTRA_REIKI_STAGES:TEMPLE_CHANNEL_PAGES[selected.id]).map((entry,index,all)=>{
        const page=entry[lang], isTantra=selected.id==='tantra'
        return <article className={styles.channelPage} data-temple-channel-page={isTantra?'level-'+(index+1):entry.id} key={isTantra?index+1:entry.id} id={'temple-'+selected.id+'-'+(isTantra?index+1:entry.id)}>
          <div className={styles.channelKicker}><Sparkles size={18} aria-hidden="true"/><span>{isTantra?{en:'Tantra Reiki · Level',ru:'Тантра Рейки · Ступень',es:'Tantra Reiki · Etapa'}[lang]:{en:'Archetypal channel',ru:'Архетипический канал',es:'Canal arquetípico'}[lang]} {index+1} / {all.length}</span></div>
          <h2>{page.title}</h2>
          <h3>{page.subtitle}</h3>
          <p>{page.intro}</p>
          {isTantra && <>
            <h4>{{en:'Traditional attunements',ru:'Настройки ступени',es:'Sintonizaciones tradicionales'}[lang]}</h4>
            <ul>{page.att.map(att=><li key={att}>{att}</li>)}</ul>
            <h4>{{en:'Practice',ru:'Практика',es:'Práctica'}[lang]}</h4><p>{page.practice}</p>
          </>}
        </article>
      })}
    </div>}
  </section>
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
            {index===0 && <p><strong data-temple-free>{t.free}</strong></p>}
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
