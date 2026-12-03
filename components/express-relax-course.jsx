import Link from 'next/link'
import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_DURATION_SECONDS} from '@/lib/coaching/express-relax.mjs'
import {getCoachPersona,localCoachText,coachSessionHref} from '@/lib/coaching/persona-registry.mjs'
import styles from './express-relax.module.css'

const courseCoachPortrait=id=>'/images/holistic-house/my-coach-motion/'+(id==='harry'?'harry-soft-still.webp':id==='genie'?'genie-natural-opening-v2.webp':id+'-still.webp')
const copy={
 en:{back:'My Coach',title:'Express Relax',subtitle:'Seven coaches. Seven different ways to relax.',minutes:'min',open:'Open coach',note:'Choose a coach, then Relax Chat. Live voice uses the existing access and consent rules; private course credit is not yet available. Repeat any practice you like.',archive:'My saved sessions'},
 ru:{back:'Мой коуч',title:'Экспресс-релакс',subtitle:'Семь коучей. Семь разных способов расслабиться.',minutes:'мин',open:'Открыть коуча',note:'Выберите коуча, затем «Релакс-чат». Голос доступен по действующим правилам доступа и согласия; зачёт личного курса пока недоступен. Можно повторять любимые практики.',archive:'Мои сохранённые сессии'},
 es:{back:'Mi coach',title:'Relajación exprés',subtitle:'Siete coaches. Siete formas diferentes de relajarte.',minutes:'min',open:'Abrir coach',note:'Elige un coach y después Chat de relajación. La voz sigue las reglas de acceso y consentimiento existentes; el progreso del curso privado aún no está disponible. Repite cualquier práctica.',archive:'Mis sesiones guardadas'}
}
export default function ExpressRelaxCourse({locale='en'}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 return <main className={styles.root} data-express-relax-course>
  <Link href={'/'+lang+'/my-coach'} prefetch={false} className={styles.back}>← {t.back}</Link>
  <header className={styles.hero}><h1>{t.title}</h1><p>{t.subtitle}</p><strong>7 × 3 {t.minutes} = {EXPRESS_RELAX_DURATION_SECONDS/60} {t.minutes}</strong></header>
  <p className={styles.note}>{t.note}</p>
  <ol className={styles.lessons}>{EXPRESS_RELAX_LESSONS.map((row,i)=>{
    const persona=getCoachPersona(row.coachId)
    return <li key={row.id} className={styles.lesson} data-express-relax-coach={row.coachId} data-express-relax-method={row.methodId}>
      <img src={courseCoachPortrait(row.coachId)} alt="" width={72} height={84} loading={i===0?'eager':'lazy'} decoding="async"/>
      <div className={styles.detail}><small>{String(i+1).padStart(2,'0')} · {localCoachText(persona.name,lang)} · 3 {t.minutes}</small><h2>{row.title[lang]}</h2><p>{row.description[lang]}</p><Link prefetch={false} href={coachSessionHref(lang,row.coachId)} className={styles.action}>{t.open} <span aria-hidden="true">→</span></Link></div>
    </li>
  })}</ol>
  <Link href={'/'+lang+'/app/my-coaching-plan?tab=reports'} prefetch={false} className={styles.back}>{t.archive}</Link>
 </main>
}
