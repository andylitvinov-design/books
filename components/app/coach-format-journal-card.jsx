'use client'
import {readCoachFormatJournalView} from '@/lib/coaching/coach-format-journal-contract.mjs'
import Link from 'next/link'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
const copy={
 ru:{unavailable:'Протокол пока недоступен. Исходная запись сохранена.',in_progress:'Незавершённый протокол',reviewed:'Протокол проверен',declined:'Тема отклонена',unresolved:'Требуется проверка',saved:'Подтверждено и сохранено',skipped:'Пропущено',next:'Сохранённая точка',private:'Только подтверждённые поля; не является доказательством завершения курса.'},
 en:{unavailable:'Protocol unavailable. The original record is retained.',in_progress:'Unfinished protocol',reviewed:'Reviewed protocol',declined:'Topic declined',unresolved:'Review needed',saved:'Confirmed and saved',skipped:'Skipped',next:'Saved checkpoint',private:'Confirmed fields only; not proof of course completion.'},
 es:{unavailable:'Protocolo no disponible. Se conserva el registro original.',in_progress:'Protocolo incompleto',reviewed:'Protocolo revisado',declined:'Tema rechazado',unresolved:'Requiere revisión',saved:'Confirmado y guardado',skipped:'Omitido',next:'Punto guardado',private:'Solo campos confirmados; no acredita la finalización del curso.'}
}
const choices={ru:{accepted:'Да',declined:'Нет',deferred:'Позже'},en:{accepted:'Yes',declined:'No',deferred:'Later'},es:{accepted:'Sí',declined:'No',deferred:'Más tarde'}}
export default function CoachFormatJournalCard({entry,locale,standalone=false}){
 const view=readCoachFormatJournalView(entry)
 if(!view)return <p role="status">{(copy[locale]||copy.en).unavailable}</p>
 const t=copy[view.locale],saved=view.fields.filter(f=>f.status==='saved').length
 return <section lang={view.locale} data-coach-format-journal={view.protocolId}>
  <h2>{view.title}</h2><p>{t[view.status]} · {t.saved}: {saved}/{view.fields.length}</p><p>{t.private}</p>
  {!standalone&&protocolPageHref(view.locale,view.protocolId)&&<Link href={protocolPageHref(view.locale,view.protocolId)} prefetch={false}>{({ru:'Открыть протокол',en:'Open protocol',es:'Abrir protocolo'})[view.locale]}</Link>}
  {view.next&&<p>{t.next}: {view.stages.find(s=>s.id===view.next.stageId)?.label}</p>}
  {view.stages.map(s=>{
   const rows=view.fields.filter(f=>f.stageId===s.id&&['saved','skipped'].includes(f.status))
   return rows.length?<section key={s.id}><h3>{s.label}</h3><dl>{rows.map(f=><div key={f.id}><dt>{f.label}</dt><dd>{f.status==='skipped'?t.skipped:f.kind==='rating'?f.value+'/10':['consent','review'].includes(f.kind)?choices[view.locale][f.value]||f.value:f.value}</dd></div>)}</dl></section>:null
  })}
 </section>
}
