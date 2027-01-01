'use client'
import Link from 'next/link'
import {readProgressEvent} from '@/lib/app/personal-progress-events.mjs'
import {SEX_GUIDED_REVIEW_TYPE,sexGuidedReviewTracks} from '@/lib/coaching/sex-coaching-reviewed-progress.mjs'
import {sexGuidedHref} from '@/lib/coaching/sex-coaching-guided-catalog.mjs'
const copy={
 en:{title:'Sex Coaching · private progress',partial:'Showing loaded self-reports only. Load all journal entries to find the next unsaved lesson.',reviewed:'Self-reports',next:'Next lesson without a saved self-report',note:'Not verified course credit. Deleting a journal record removes that saved self-report.'},
 ru:{title:'Sex Coaching · личный прогресс',partial:'Только загруженные самоотчёты. Загрузите все записи дневника, чтобы найти следующее занятие без самоотчёта.',reviewed:'Самоотчёты',next:'Следующее занятие без сохранённого самоотчёта',note:'Это не подтверждённое прохождение курса. Удаление записи удаляет соответствующий самоотчёт.'},
 es:{title:'Sex Coaching · progreso privado',partial:'Solo autoinformes cargados. Carga todo el diario para encontrar la próxima sesión sin informe.',reviewed:'Autoinformes',next:'Siguiente sesión sin autoinforme guardado',note:'No certifica el curso. Eliminar una entrada elimina ese autoinforme.'}
}
export default function SexGuidedJournalSummary({entries,complete,locale='en'}){
 const lang=copy[locale]?locale:'en',t=copy[lang],reviews=(entries||[]).map(readProgressEvent).filter(e=>e?.type===SEX_GUIDED_REVIEW_TYPE)
 if(!reviews.length)return null
 const tracks=sexGuidedReviewTracks(reviews,lang)
 return <details data-sex-guided-journal-summary><summary>{t.title}</summary><p>{t.note}</p>
  {!complete&&<p>{t.partial}</p>}
  {tracks.map(track=><div key={track.id}><strong>{track.title}</strong><p>{t.reviewed}: {track.reviewed}/{track.total}</p>
   {complete&&track.next&&<Link href={sexGuidedHref(lang,track.next.id)} prefetch={false}>{t.next} · {track.next.title}</Link>}
  </div>)}
 </details>
}
