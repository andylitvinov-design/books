'use client'
import Link from 'next/link'
import {useEffect} from 'react'
import {expressRelaxJournalProgress,expressRelaxJournalComparison} from '@/lib/coaching/express-relax.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {expressRelaxScript} from '@/lib/coaching/express-relax-scripts.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from '../express-relax.module.css'
import {readRelaxTensionNote,tensionTopicLabel} from '@/lib/coaching/relax-tension-rating.mjs'
import {AntiStressTensionSummary} from '../anti-stress-result'
import {relaxPassportPreferences} from '@/lib/coaching/personal-passport.mjs'
const copy={
 en:{title:'My Relaxation Profile',back:'Express Relax',count:'Practices with reviewed feedback',partial:'At least',more:'Load more saved entries',note:'Your own reviewed journal choices, not clinical measurements or verified voice-session completion. Repeated notes do not increase the number of practices.',open:'Open coach',again:'Repeat',notes:'Saved notes',empty:'No reviewed feedback yet',comfortable:'Comfortable',neutral:'Neutral',uncomfortable:'Uncomfortable',error:'Could not load more. Try again.'},
 ru:{title:'Мой профиль релаксации',back:'Экспресс-релакс',count:'Практики с подтверждённым откликом',partial:'Не менее',more:'Загрузить ещё записи',note:'Ваши подтверждённые записи дневника, а не медицинская оценка или проверка завершения голосовой сессии. Повторные записи не увеличивают число практик.',open:'Открыть коуча',again:'Повторить',notes:'Сохранённые записи',empty:'Пока нет подтверждённого отклика',comfortable:'Комфортно',neutral:'Нейтрально',uncomfortable:'Некомфортно',error:'Не удалось загрузить записи. Повторите.'},
 es:{title:'Mi perfil de relajación',back:'Relajación exprés',count:'Prácticas con opinión revisada',partial:'Al menos',more:'Cargar más entradas',note:'Tus propias notas revisadas, no mediciones clínicas ni prueba de finalización de la sesión de voz. Repetir no aumenta el número de prácticas.',open:'Abrir coach',again:'Repetir',notes:'Notas guardadas',empty:'Sin opinión revisada',comfortable:'Cómodo',neutral:'Neutral',uncomfortable:'Incómodo',error:'No se pudieron cargar las notas. Inténtalo de nuevo.'}
}
const comparisonCopy={
 en:{title:'My results · before and after',before:'Before',after:'After',change:'Change',missing:'Not recorded',pairs:'Methods with both ratings',note:'Latest saved note for each coach. Scores are subjective and may concern different situations. A missing score is not zero; results are not combined across attempts.'},
 ru:{title:'Мои результаты · было и стало',before:'Было',after:'Стало',change:'Изменение',missing:'Не записано',pairs:'Методик с двумя оценками',note:'Последняя сохранённая запись каждого коуча. Оценки субъективны и могут относиться к разным ситуациям. Пропуск не равен нулю; разные попытки не объединяются.'},
 es:{title:'Mis resultados · antes y después',before:'Antes',after:'Después',change:'Cambio',missing:'Sin registrar',pairs:'Métodos con ambas valoraciones',note:'Última nota guardada de cada coach. Las valoraciones son subjetivas y pueden corresponder a distintas situaciones. Un dato ausente no es cero; no se mezclan intentos.'}
}
function ComparisonRating({value,label,missing}){
 return <div className={styles.comparisonRating}><span>{label}</span><strong>{value===null?'—':value+'/10'}</strong>{value!==null?<meter min={0} max={10} value={value} aria-label={label}/>:<small>{missing}</small>}</div>
}
function RelaxationComparison({comparison,lang,partial}){
 const t=comparisonCopy[lang]
 return <section className={styles.comparison} data-express-relax-comparison aria-label={t.title}>
  <h2>{t.title}</h2><p>{t.pairs}: <strong>{!comparison.complete&&partial+' '}{comparison.paired}/7</strong></p>
  <p className={styles.comparisonNote}>{t.note}</p>
  <ol className={styles.comparisonRows}>{comparison.rows.map(row=><li key={row.lesson.id} data-express-relax-summary-coach={row.lesson.coachId}>
   <div className={styles.comparisonHeading}><strong>{localCoachText(getCoachPersona(row.lesson.coachId).name,lang)} · {row.lesson.title[lang]}</strong>{row.localDay&&<time dateTime={row.localDay}>{row.localDay}</time>}</div>
   {row.topic&&<p className={styles.comparisonNote}>{tensionTopicLabel(row.topic,lang)}</p>}
   <div className={styles.comparisonGrid}>
    <ComparisonRating label={t.before} value={row.before} missing={t.missing}/>
    <ComparisonRating label={t.after} value={row.after} missing={t.missing}/>
    <div className={styles.comparisonRating}><span>{t.change}</span><strong>{row.delta===null?'—':(row.delta>0?'+':'')+row.delta}</strong></div>
   </div>
  </li>)}</ol>
 </section>
}
export default function ExpressRelaxDaybook({locale='en',entries,hasMore,busy,onMore,error}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang],progress=expressRelaxJournalProgress(entries,{complete:!hasMore&&!error}),comparison=expressRelaxJournalComparison(entries,{complete:!hasMore&&!error})
 useEffect(()=>{const hash=window.location.hash;if(/^#exercise-[a-z]+$/.test(hash))document.getElementById(hash.slice(1))?.scrollIntoView({block:'start'})},[])
 return <section className={styles.root} data-express-relax-daybook>
 <Link className={styles.back} href={'/'+lang+'/my-coach/programs/express-relax'} prefetch={false}>← {t.back}</Link>
 <header className={styles.hero}><h1>{t.title}</h1><p>{t.count}</p><strong aria-live="polite">{!progress.complete&&t.partial+' '}{progress.count} / 7</strong><progress value={progress.count} max={7} aria-label={t.count} className={styles.progress}/></header>
 <p className={styles.note}>{t.note}</p>
 <RelaxationComparison comparison={comparison} lang={lang} partial={t.partial}/>
 <section className={styles.comparison} data-relax-passport-preferences>
  <h2>{lang==='ru'?'Мои комфортные практики':lang==='es'?'Mis prácticas cómodas':'My comfortable practices'}</h2>
  <p>{lang==='ru'?'Предложения основаны только на вашем последнем подтверждённом отклике по каждой практике; это не рейтинг эффективности.':lang==='es'?'Las sugerencias se basan solo en tu última opinión revisada de cada práctica, no en una clasificación de eficacia.':'Suggestions use only your latest reviewed feedback for each practice, not an effectiveness ranking.'}</p>
  {!progress.complete||!comparison.complete?<p>{t.more}</p>:relaxPassportPreferences(progress,comparison).length===0?<p>{lang==='ru'?'Пока нет отмеченных комфортных практик.':lang==='es'?'Todavía no has indicado prácticas cómodas.':'No practices marked comfortable yet.'}</p>:<ul>{relaxPassportPreferences(progress,comparison).map(({lesson,localDay})=><li key={lesson.id}><a href={'#exercise-'+lesson.coachId}>{lesson.title[lang]}</a>{localDay&&<> · <time dateTime={localDay}>{localDay}</time></>}</li>)}</ul>}
 </section>
 <section aria-label={lang==='ru'?'Мои упражнения':lang==='es'?'Mis ejercicios':'My exercises'}><h2>{lang==='ru'?'Мои упражнения':lang==='es'?'Mis ejercicios':'My exercises'}</h2><p>{lang==='ru'?'Повторяйте в удобном темпе; остановитесь, если упражнение не подходит.':lang==='es'?'Repite a tu ritmo; detente si no te resulta cómodo.':'Repeat at your own pace; stop if the exercise is uncomfortable.'}</p>
 <ol className={styles.lessons}>{progress.lessons.map(({lesson})=><li id={'exercise-'+lesson.coachId} key={lesson.id} className={styles.diaryRow} style={{scrollMarginTop:'24px'}}><small>{localCoachText(getCoachPersona(lesson.coachId).name,lang)}</small><h3>{lesson.title[lang]}</h3><p>{lesson.description[lang]}</p><ol>{expressRelaxScript(lesson.coachId,lang).map((step,index)=><li key={index}>{step}</li>)}</ol><Link className={styles.action} prefetch={false} href={expressRelaxSessionHref(lang,lesson.coachId)}>{t.again} →</Link></li>)}</ol></section>
 <ol className={styles.lessons}>{progress.lessons.map(({lesson,notes,feedback})=><li key={lesson.id} className={styles.diaryRow} data-express-relax-reviewed={feedback?'true':'false'}>
 <small>{localCoachText(getCoachPersona(lesson.coachId).name,lang)}</small><h2>{lesson.title[lang]}</h2><p>{feedback?t[feedback]:t.empty}</p>
 <Link href={expressRelaxSessionHref(lang,lesson.coachId)} prefetch={false} className={styles.action}>{feedback?t.again:t.open} →</Link>
 {notes.length>0&&<details><summary>{t.notes} ({notes.length})</summary>{notes.map(row=>{const scores=readRelaxTensionNote(row);return <article key={row.id}><time dateTime={row.localDay}>{row.localDay}</time>{scores&&<>{scores.topic&&<strong>{tensionTopicLabel(scores.topic,lang)}</strong>}<AntiStressTensionSummary before={scores.before} after={scores.after} locale={lang} comparable={Boolean(scores.topic)}/></>}<p className={styles.savedNote}>{row.text}</p></article>})}</details>}
 </li>)}</ol>
 {hasMore&&<button type="button" className={styles.action} disabled={busy} onClick={onMore}>{t.more}</button>}{error&&<p role="alert">{t.error}</p>}
 </section>
}
