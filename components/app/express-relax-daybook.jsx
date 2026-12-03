'use client'
import Link from 'next/link'
import {expressRelaxJournalProgress} from '@/lib/coaching/express-relax.mjs'
import {getCoachPersona,localCoachText,coachSessionHref} from '@/lib/coaching/persona-registry.mjs'
import styles from '../express-relax.module.css'
import {readRelaxTensionNote,tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import {AntiStressTensionSummary} from '../anti-stress-result'
const copy={
 en:{title:'My Relaxation Profile',back:'Express Relax',count:'Practices with reviewed feedback',partial:'At least',more:'Load more saved entries',note:'Your own reviewed journal choices, not clinical measurements or verified voice-session completion. Repeated notes do not increase the number of practices.',open:'Open coach',again:'Repeat',notes:'Saved notes',empty:'No reviewed feedback yet',comfortable:'Comfortable',neutral:'Neutral',uncomfortable:'Uncomfortable',error:'Could not load more. Try again.'},
 ru:{title:'Мой профиль релаксации',back:'Экспресс-релакс',count:'Практики с подтверждённым откликом',partial:'Не менее',more:'Загрузить ещё записи',note:'Ваши подтверждённые записи дневника, а не медицинская оценка или проверка завершения голосовой сессии. Повторные записи не увеличивают число практик.',open:'Открыть коуча',again:'Повторить',notes:'Сохранённые записи',empty:'Пока нет подтверждённого отклика',comfortable:'Комфортно',neutral:'Нейтрально',uncomfortable:'Некомфортно',error:'Не удалось загрузить записи. Повторите.'},
 es:{title:'Mi perfil de relajación',back:'Relajación exprés',count:'Prácticas con opinión revisada',partial:'Al menos',more:'Cargar más entradas',note:'Tus propias notas revisadas, no mediciones clínicas ni prueba de finalización de la sesión de voz. Repetir no aumenta el número de prácticas.',open:'Abrir coach',again:'Repetir',notes:'Notas guardadas',empty:'Sin opinión revisada',comfortable:'Cómodo',neutral:'Neutral',uncomfortable:'Incómodo',error:'No se pudieron cargar las notas. Inténtalo de nuevo.'}
}
export default function ExpressRelaxDaybook({locale='en',entries,hasMore,busy,onMore,error}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang],progress=expressRelaxJournalProgress(entries,{complete:!hasMore&&!error})
 return <section className={styles.root} data-express-relax-daybook>
 <Link className={styles.back} href={'/'+lang+'/my-coach/programs/express-relax'} prefetch={false}>← {t.back}</Link>
 <header className={styles.hero}><h1>{t.title}</h1><p>{t.count}</p><strong aria-live="polite">{!progress.complete&&t.partial+' '}{progress.count} / 7</strong><progress value={progress.count} max={7} aria-label={t.count} className={styles.progress}/></header>
 <p className={styles.note}>{t.note}</p>
 <ol className={styles.lessons}>{progress.lessons.map(({lesson,notes,feedback})=><li key={lesson.id} className={styles.diaryRow} data-express-relax-reviewed={feedback?'true':'false'}>
 <small>{localCoachText(getCoachPersona(lesson.coachId).name,lang)}</small><h2>{lesson.title[lang]}</h2><p>{feedback?t[feedback]:t.empty}</p>
 <Link href={coachSessionHref(lang,lesson.coachId)} prefetch={false} className={styles.action}>{feedback?t.again:t.open} →</Link>
 {notes.length>0&&<details><summary>{t.notes} ({notes.length})</summary>{notes.map(row=>{const scores=readRelaxTensionNote(row);return <article key={row.id}><time dateTime={row.localDay}>{row.localDay}</time>{scores&&<>{scores.topic&&<strong>{tensionTopicLabel(scores.topic,lang)}</strong>}<AntiStressTensionSummary before={scores.before} after={scores.after} locale={lang} comparable={Boolean(scores.topic)}/></>}<p className={styles.savedNote}>{row.text}</p></article>})}</details>}
 </li>)}</ol>
 {hasMore&&<button type="button" className={styles.action} disabled={busy} onClick={onMore}>{t.more}</button>}{error&&<p role="alert">{t.error}</p>}
 </section>
}
