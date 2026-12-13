'use client'
import Link from 'next/link'
import {coachCourseTitle} from '@/lib/coaching/course-catalog.mjs'
import {expressRelaxNoteClosed} from '@/lib/coaching/express-relax.mjs'
import {currentExpressProtocolFromNote} from '@/lib/coaching/express-relax-protocol-identity.mjs'
import {expressRelaxSessionHref} from '@/lib/coaching/express-relax-completion.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import styles from '../express-relax.module.css'
const copy={
 ru:{title:'Протоколы занятий',saved:'Протоколы новой программы',empty:'Занятие ещё не начато',incomplete:'Незавершённый протокол',closed:'Диалог завершён',open:'Открыть коуча',resume:'Продолжить занятие',current:'Протоколы текущей редакции',history:'Архив прежних редакций',show:'Открыть протокол',note:'Для каждого занятия отдельная запись. Сохранённые ответы отображаются на языке сессии. Ответы сохраняются после подтверждения; статус диалога не является медицинской оценкой.',partial:'Показаны загруженные записи; для полной истории загрузите остальные.'},
 en:{title:'Session protocols',saved:'Current course protocols',empty:'Not started',incomplete:'Unfinished protocol',closed:'Dialogue ended',open:'Open coach',resume:'Continue session',current:'Current edition protocols',history:'Earlier editions',show:'Open protocol',note:'Each lesson has its own record. Saved answers remain in the session language. Answers are stored after review; dialogue status is not a clinical assessment.',partial:'Showing loaded records; load more for the full history.'},
 es:{title:'Protocolos de sesiones',saved:'Protocolos del curso actual',empty:'Sin iniciar',incomplete:'Protocolo sin terminar',closed:'Diálogo finalizado',open:'Abrir coach',resume:'Continuar sesión',current:'Protocolos de la edición actual',history:'Ediciones anteriores',show:'Abrir protocolo',note:'Cada sesión tiene su propio registro. Las respuestas conservan el idioma de la sesión y se guardan tras su revisión; el estado del diálogo no es una evaluación clínica.',partial:'Se muestran los registros cargados; carga más para ver todo el historial.'}
}
export default function ExpressCourseProtocols({lang,progress}){
 const t=copy[lang]||copy.en,count=progress.lessons.filter(row=>row.currentNotes.length>0).length
 const heading=t.title+' · '+coachCourseTitle('express-relax',lang)
 const record=(row,archived=false)=><details key={row.id} data-express-protocol-attempt={row.id}><summary>{t.show} · <time dateTime={row.localDay}>{row.localDay}</time>{!archived?' · '+(expressRelaxNoteClosed(row)?t.closed:t.incomplete):''}</summary><p className={styles.savedNote} lang={row.locale}>{row.text}</p></details>
 return <section aria-label={heading} data-express-course-protocols>
  <h2>{heading}</h2><p>{t.saved}: <strong>{count}/7</strong></p><p>{t.note}</p>{!progress.complete&&<p role="status">{t.partial}</p>}
  <ol className={styles.lessons}>{progress.lessons.map(({lesson,notes,currentNotes},i)=>{
   const latest=currentNotes[0],history=notes.filter(note=>!currentExpressProtocolFromNote(note)),unfinished=latest&&!expressRelaxNoteClosed(latest)
   return <li key={lesson.id} id={'express-protocol-'+lesson.coachId} className={styles.diaryRow} data-express-protocol-lesson={lesson.id} style={{scrollMarginTop:'24px'}}>
    <small>{String(i+1).padStart(2,'0')} · {localCoachText(getCoachPersona(lesson.coachId).name,lang)}</small><h3>{lesson.title[lang]}</h3><p>{latest?(unfinished?t.incomplete:t.closed):t.empty}</p>
    <Link className={styles.action} href={expressRelaxSessionHref(lang,lesson.coachId)} prefetch={false}>{unfinished?t.resume:t.open} →</Link>
    {currentNotes.length>0&&<details><summary>{t.current} ({currentNotes.length})</summary>{currentNotes.map(row=>record(row))}</details>}
    {history.length>0&&<details><summary>{t.history} ({history.length})</summary>{history.map(row=>record(row,true))}</details>}
   </li>
  })}</ol>
 </section>
}
