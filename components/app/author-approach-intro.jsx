import Link from 'next/link'
import {authorApproach, ALCHEMY_OVERVIEW} from '@/lib/app/author-approaches.mjs'
import styles from './author-approach-intro.module.css'

export default function AuthorApproachIntro({approach,locale='en'}) {
  const copy=authorApproach(approach,locale)
  if(!copy)return null
  const [title,slogan,body]=copy
  return <section className={styles.intro} data-author-approach={approach} aria-label={title}>
    <h2>{title}</h2>
    <p className={styles.slogan}>{slogan}</p>
    <p className={styles.body}>{body}</p>
    {approach==='alchemy'&&<><p className={styles.body}>{(ALCHEMY_OVERVIEW[locale]||ALCHEMY_OVERVIEW.en).next}</p><Link prefetch={false} className={styles.alchemyDetails} href={'/'+locale+'/services/alchemy-of-soul#alchemy-method-title'} data-alchemy-overview-method>{(ALCHEMY_OVERVIEW[locale]||ALCHEMY_OVERVIEW.en).details}</Link><p className={styles.note}>{{en:'Homeopathy lacks reliable evidence for treating health conditions and does not replace medical or psychological care.',ru:'Эффективность гомеопатии при лечении заболеваний не подтверждена надёжными доказательствами; она не заменяет медицинскую или психологическую помощь.',es:'La homeopatía carece de pruebas fiables de eficacia para tratar enfermedades y no sustituye la atención médica o psicológica.'}[locale]||'Homeopathy does not replace medical or psychological care.'}</p></>}
  </section>
}
