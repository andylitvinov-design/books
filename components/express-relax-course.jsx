import Link from 'next/link'
import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_DURATION_SECONDS} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getCoachProgramComparison} from '@/lib/coach-program-comparison.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from './express-relax.module.css'

const courseCoachPortrait=id=>'/images/holistic-house/my-coach-motion/'+(id==='harry'?'harry-soft-still.webp':id==='genie'?'genie-natural-opening-v2.webp':id+'-still.webp')
const copy={
 en:{back:'My Coach',title:'Anti-Stress Express',subtitle:'Seven coaches. Seven different ways to relax.',minutes:'min',open:'Open coach',note:'Choose a coach, then Relax Chat. Live voice uses the existing access and consent rules; reviewed neutral choices can be saved in your private Daybook. Repeat any practice you like.',archive:'My relaxation notes & progress'},
 ru:{back:'Мой коуч',title:'Антистресс Экспресс',subtitle:'Семь коучей. Семь разных способов расслабиться.',minutes:'мин',open:'Открыть коуча',note:'Выберите коуча, затем «Релакс-чат». Голос доступен по действующим правилам доступа и согласия; подтверждённые нейтральные ответы можно сохранить в личном дневнике. Можно повторять любимые практики.',archive:'Мои записи и прогресс релакса'},
 es:{back:'Mi coach',title:'Antiestrés Exprés',subtitle:'Siete coaches. Siete formas diferentes de relajarte.',minutes:'min',open:'Abrir coach',note:'Elige un coach y después Chat de relajación. La voz sigue las reglas de acceso y consentimiento existentes; las opciones neutrales revisadas se pueden guardar en tu diario privado. Repite cualquier práctica.',archive:'Mis notas y progreso'}
}
export default function ExpressRelaxCourse({locale='en'}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang]
 const offer=getCoachProgramComparison(lang).programs.find(p=>p.id==='express-relax')
 return <main className={styles.root} data-express-relax-course>
  <Link href={'/'+lang+'/my-coach'} prefetch={false} className={styles.back}>← {t.back}</Link>
  <header className={styles.hero}><h1>{offer.title}</h1><p>{t.subtitle}</p><strong>7 × 3 {t.minutes} = {EXPRESS_RELAX_DURATION_SECONDS/60} {t.minutes} · {offer.price}</strong></header>
  <p className={styles.note}>{t.note}</p>
  <ol className={styles.lessons}>{EXPRESS_RELAX_LESSONS.map((row,i)=>{
    const persona=getCoachPersona(row.coachId)
    return <li key={row.id} className={styles.lesson} data-express-relax-coach={row.coachId} data-express-relax-method={row.methodId}>
      <img src={courseCoachPortrait(row.coachId)} alt="" width={72} height={84} loading={i===0?'eager':'lazy'} decoding="async"/>
      <div className={styles.detail}><small>{String(i+1).padStart(2,'0')} · {localCoachText(persona.name,lang)} · 3 {t.minutes}</small><h2>{row.title[lang]}</h2><p>{row.description[lang]}</p><Link prefetch={false} href={expressRelaxSessionHref(lang,row.coachId)} className={styles.action}>{t.open} <span aria-hidden="true">→</span></Link></div>
    </li>
  })}</ol>
  <Link href={'/'+lang+'/app/daybook?program=express-relax'} prefetch={false} className={styles.back}>{t.archive}</Link>
 </main>
}
