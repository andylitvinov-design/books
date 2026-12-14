'use client'
import Link from 'next/link'
import ProtocolClientCorrection from './protocol-client-correction'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import {readNativeProtocolPageJournal} from '@/lib/coaching/native-protocol-page.mjs'
import {nativeCourseSessionIds,nativeArchiveProgram,readNativeGenericTags,nativeCheckpointStage} from '@/lib/coaching/native-session-continuity.mjs'
import {nativeRehearsalProtocolSpec} from '@/lib/coaching/native-rehearsal-protocol.mjs'
import {readNativeGenericCheckpoint} from '@/lib/coaching/native-rehearsal-reviewed-save.mjs'
import {geminiOwnerPracticeWindow} from '@/lib/coaching/gemini-live-transport.mjs'

const copy={
 ru:{title:'Сохранённые голосовые сессии',empty:'В загруженных записях нет голосовых протоколов этой сессии.',more:'Загрузить ещё записи',loading:'Загрузка…',draft:'Не завершена',closed:'Последний пункт пройден',history:'Архивная версия',open:'Открыть коуча',notice:'Учебные записи Gemini Free. Не являются подтверждением прохождения приватного курса.',course:'Сессия'},
 en:{title:'Saved voice sessions',empty:'No voice protocols for this session in the loaded entries.',more:'Load more entries',loading:'Loading…',draft:'Unfinished',closed:'Last checkpoint reached',history:'Historical version',open:'Open coach',notice:'Gemini Free practice records. Not verified private course credit.',course:'Session'},
 es:{title:'Sesiones de voz guardadas',empty:'No hay protocolos de voz de esta sesión en las entradas cargadas.',more:'Cargar más entradas',loading:'Cargando…',draft:'Pendiente',closed:'Último punto alcanzado',history:'Versión anterior',open:'Abrir coach',notice:'Registros de práctica de Gemini Free. No acreditan el curso privado.',course:'Sesión'}
}
// Use the already authenticated Daybook page; never fetch from a provider.
// Only exact course and coach tags identify an entry. No cross-run credit.
export default function NativeCourseCheckpointArchive({locale='en',accountId,program,sessionId=null,entries=[],hasMore=false,busy=false,onMore,error=false,showEmpty=false}){
 const lang=Object.hasOwn(copy,locale)?locale:'en',t=copy[lang],ids=nativeCourseSessionIds(program)
 if(!ids.length||sessionId&&!ids.includes(sessionId))return null
 const rows=entries.flatMap(note=>{
  if(note?.kind!=='note'||!Array.isArray(note.tags)||!note.tags.includes('native-practice')||!note.tags.includes('fictional'))return []
  const matching=ids.filter(id=>note.tags.includes(id))
  const scope=readNativeGenericTags(note.tags)
  if(matching.length!==1||!scope||sessionId&&matching[0]!==sessionId||nativeArchiveProgram(matching[0])!==program)return []
  const id=matching[0]
  let checkpoint=null,label=null
  try{
   const spec=nativeRehearsalProtocolSpec(program,id,note.locale,{personaId:scope.coachId})
   checkpoint=readNativeGenericCheckpoint(note,spec)
   if(checkpoint){
    const translated=lang==='es'?spec:nativeRehearsalProtocolSpec(program,id,lang,{personaId:scope.coachId})
    label=translated.stages.find(s=>s.id===nativeCheckpointStage(spec,checkpoint.cursor))?.label
   }
  }catch{/* Historical schemas stay readable but cannot be resumed as current. */}
  return [{note,id,scope,checkpoint,label}]
 }).sort((a,b)=>String(b.note.updatedAt).localeCompare(String(a.note.updatedAt)))
 if(!rows.length&&!hasMore&&!showEmpty&&!error)return null
 return <section data-native-course-checkpoints={program} style={{display:'grid',gap:10,padding:12}}>
  <h3>{t.title}</h3><small>{t.notice}</small>
  {!rows.length&&<p>{t.empty}</p>}
  {rows.map(({note,id,scope,checkpoint,label})=>{
   const closed=checkpoint?.cursor==='complete',status=!checkpoint?t.history:closed?t.closed:t.draft
   const remaining=checkpoint?.elapsed==null?null:geminiOwnerPracticeWindow(program,id)-checkpoint.elapsed
   const href='/'+lang+'/coaching/sessions?coach='+encodeURIComponent(scope.coachId)+'&greetingProgram='+program+'&nativeResumeSession='+id+(program==='clarity'?'&greetingTopic='+id:'')
   return <details key={note.id} data-native-checkpoint-status={!checkpoint?'history':closed?'last':'unfinished'}>
    <summary>{t.course} {ids.indexOf(id)+1} · {scope.coachId} · {status} · {note.localDay}{label?' · '+label:''}</summary>
    {remaining!==null&&<p>{({ru:'Оставшееся время',en:'Remaining time',es:'Tiempo restante'})[lang]}: {Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</p>}
    <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{note.text}</p>
    {readNativeProtocolPageJournal(note)&&protocolPageHref(lang,note.id)&&<Link href={protocolPageHref(lang,note.id)} prefetch={false}>{({ru:'Открыть протокол',en:'Open protocol',es:'Abrir protocolo'})[lang]}</Link>}
    {accountId&&<ProtocolClientCorrection key={accountId+':'+note.id} accountId={accountId} protocolId={note.id} locale={lang}/>}
    {lang!=='es'&&<Link href={href} prefetch={false}>{t.open}</Link>}
   </details>
  })}
  {hasMore&&<button type="button" disabled={busy} onClick={onMore}>{busy?t.loading:t.more}</button>}
  {error&&<p role="alert">{({ru:'Не удалось загрузить записи. Попробуйте ещё раз.',en:'Could not load entries. Please retry.',es:'No se pudieron cargar las entradas. Inténtalo de nuevo.'})[lang]}</p>}
 </section>
}
