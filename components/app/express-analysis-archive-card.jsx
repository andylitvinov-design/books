'use client'
import Link from 'next/link'
import {readAnalysisJournal} from '@/lib/coaching/express-analysis-voice.mjs'
import {COACHING_FIELDS} from '@/lib/coaching/intake-model.js'
const copy={
 ru:{title:'Экспресс-анализ · личный протокол',draft:'Незавершённая попытка',reviewed:'Ответы проверены',turns:'Распознанные реплики',client:'Вы',coach:'Коуч',answers:'Подтверждённые ответы',resume:'Продолжить эту попытку',request:'Продолжить оформление заявки',unavailable:'Не удалось проверить протокол. Исходная запись сохранена.',private:'Личный протокол не передаётся другим коучам автоматически.'},
 en:{title:'Express Analysis · private protocol',draft:'Unfinished attempt',reviewed:'Answers reviewed',turns:'Recognized turns',client:'You',coach:'Coach',answers:'Reviewed answers',resume:'Continue this attempt',request:'Continue preparing request',unavailable:'Could not verify the protocol. Original record retained.',private:'This private protocol is not automatically shared with other coaches.'},
 es:{title:'Análisis exprés · protocolo privado',draft:'Intento incompleto',reviewed:'Respuestas revisadas',turns:'Intervenciones reconocidas',client:'Tú',coach:'Coach',answers:'Respuestas revisadas',resume:'Continuar este intento',request:'Continuar con la solicitud',unavailable:'No se pudo verificar el protocolo. Se conserva el registro original.',private:'El protocolo privado no se comparte automáticamente con otros coaches.'}
}
export default function ExpressAnalysisArchiveCard({entry,locale}){
 const record=readAnalysisJournal(entry)
 if(!record)return <p role="status">{(copy[locale]||copy.en).unavailable}</p>
 const p=record.protocol,t=copy[p.locale],count=p.turns.filter(turn=>turn.role==='client').length
 return <section lang={p.locale} data-express-analysis-archive={p.id}>
  <h2>{t.title}</h2><p>{t[p.status]} · {p.personaId} · {p.locale.toUpperCase()}</p><p>{t.private}</p>
  {p.status==='reviewed'&&<div><h3>{t.answers}</h3>{COACHING_FIELDS.filter(f=>p.answers[f.id]).map(f=><div key={f.id}><b>{f.label[p.locale]}</b><p>{p.answers[f.id]}</p></div>)}</div>}
  <details><summary>{t.turns} · {count}</summary><ol>{p.turns.map(turn=><li key={turn.id}><b>{turn.role==='client'?t.client:t.coach}</b><p>{turn.text}</p></li>)}</ol></details>
  <Link href={'/'+p.locale+'/coaching/intake?express=1&coach='+encodeURIComponent(p.personaId)+'&attempt='+encodeURIComponent(p.id)} prefetch={false}>{p.status==='draft'?t.resume:t.request}</Link>
 </section>
}
