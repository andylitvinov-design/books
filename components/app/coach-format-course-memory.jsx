'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch,subscribeProtocolMemoryInvalidation,protocolMemoryWritePending} from '@/lib/app/client-fetch'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import styles from './my-coaching-plan.module.css'
const COPY={
 ru:{title:'Моя книга курса',dream:'Моя книга мечты',open:'Открыть память курса',refresh:'Обновить',loading:'Проверяем сохранённые занятия…',error:'Не удалось подтвердить память курса. Обновите протокол.',reviewed:'Проверенный протокол',in_progress:'Незавершённая сессия',declined:'Тема отклонена',unresolved:'Требуется проверка',not_saved:'Нет сохранённого протокола',unavailable:'Запись не подтверждена',correction_pending:'Есть исправление или ограничение памяти. Откройте исходный протокол.',attempts:'Попыток',prev:'Предыдущее занятие',go:'Открыть протокол',saved:'Сохранено полей',more:'Полные ответы — в протоколе.',notice:'Личная история одного прохождения, не подтверждение завершения курса. Эти данные не передаются модели автоматически.',ratings:'Самооценка в рамках занятия',before:'До',after:'После'},
 en:{title:'My course book',dream:'My Dream Book',open:'Review course memory',refresh:'Refresh',loading:'Checking saved sessions…',error:'Course memory could not be verified. Refresh your protocol.',reviewed:'Reviewed protocol',in_progress:'Unfinished session',declined:'Topic declined',unresolved:'Review needed',not_saved:'No saved protocol',unavailable:'Record not verified',correction_pending:'A correction or memory restriction exists. Open the source protocol.',attempts:'Attempts',prev:'Previous session',go:'Open protocol',saved:'Saved fields',more:'Full answers are in the protocol.',notice:'Private history of one course run, not proof of completion. This is not automatically sent to a model.',ratings:'Within-session self-ratings',before:'Before',after:'After'},
 es:{title:'Mi libro del curso',dream:'Mi libro de sueños',open:'Revisar memoria del curso',refresh:'Actualizar',loading:'Comprobando sesiones guardadas…',error:'No se pudo verificar la memoria. Actualiza el protocolo.',reviewed:'Protocolo revisado',in_progress:'Sesión incompleta',declined:'Tema rechazado',unresolved:'Requiere revisión',not_saved:'Sin protocolo guardado',unavailable:'Registro no verificado',correction_pending:'Hay una corrección o restricción de memoria. Abre el protocolo original.',attempts:'Intentos',prev:'Sesión anterior',go:'Abrir protocolo',saved:'Campos guardados',more:'Respuestas completas en el protocolo.',notice:'Historial privado de una sola edición del curso; no acredita su finalización. No se envía automáticamente al modelo.',ratings:'Autoevaluaciones de la sesión',before:'Antes',after:'Después'}
}
export default function CoachFormatCourseMemory({accountId,anchor}){
 const [state,setState]=useState({phase:'idle'}),active=useRef(null),t=COPY[anchor.locale]||COPY.en
 useEffect(()=>{
  const clear=()=>{active.current?.abort();active.current=null;setState({phase:'idle'})}
  const unsubscribe=subscribeProtocolMemoryInvalidation(clear)
  const hidden=()=>{if(document.visibilityState==='hidden')clear()}
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')clear()}}catch{}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',clear)
  return()=>{unsubscribe();active.current?.abort();active.current=null;channel?.close();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',clear)}
 },[])
 async function load(){
  if(protocolMemoryWritePending()){active.current?.abort();active.current=null;setState({phase:'idle'});return}
  active.current?.abort();const c=new AbortController();active.current=c;setState({phase:'loading'})
  try{
   const value=await appFetch('my-coach/protocol?view=course-memory&id='+encodeURIComponent(anchor.protocolId),undefined,'GET',{accountId,signal:c.signal})
   if(active.current!==c||c.signal.aborted||protocolMemoryWritePending())return
   if(value?.version!==1||value.anchorProtocolId!==anchor.protocolId||value.anchorRevision!==anchor.revision||value.courseRunId!==anchor.courseRunId||
    value.programId!==anchor.programId||value.variant!==anchor.variant||value.locale!==anchor.locale||value.coachId!==anchor.coachId||
    value.providerShareable!==false||value.courseCompletionVerified!==false||!Array.isArray(value.chapters))throw Error('COURSE_MEMORY_SCOPE')
   setState({phase:'ready',value})
  }catch{if(active.current===c&&!c.signal.aborted)setState({phase:'error'})}
  finally{if(active.current===c)active.current=null}
 }
 const book=state.value
 return <section className={styles.reportSection} data-coach-format-course-memory>
  <h2>{anchor.programId==='dreams-coaching'?t.dream:t.title}</h2><p>{t.notice}</p>
  <button type="button" className={styles.primaryButton} disabled={state.phase==='loading'||protocolMemoryWritePending()} onClick={()=>void load()}>{state.phase==='ready'?t.refresh:t.open}</button>
  {state.phase==='loading'&&<p role="status">{t.loading}</p>}{state.phase==='error'&&<p role="alert">{t.error}</p>}
  {book&&<><p>{t.reviewed}: {book.reviewed}/{book.chapters.length}</p>
   {book.previous&&<p><strong>{t.prev} {book.previous.number}</strong> · {t[book.previous.status]}</p>}
   {book.chapters.map(chapter=><section key={chapter.sessionId} className={styles.reportSection}>
    <h3>{chapter.number}. {chapter.title}</h3><p>{t[chapter.status]} · {t.attempts}: {chapter.attempts}</p>
    {chapter.total!==undefined&&<p>{t.saved}: {chapter.saved}/{chapter.total}</p>}
    {chapter.highlights?.map(f=><div key={f.id}><strong>{f.label}</strong><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{f.value}{f.truncated?'…':''}</p></div>)}
    {chapter.more&&<p>{t.more}</p>}
    {!!chapter.measurements?.length&&<section><h4>{t.ratings}</h4>{chapter.measurements.map(m=><p key={m.id}>{m.target||m.label}{m.targetTruncated?'…':''}: {t.before} {m.before}/{m.max} → {t.after} {m.after}/{m.max}</p>)}</section>}
    {chapter.protocolId&&protocolPageHref(anchor.locale,chapter.protocolId)&&<Link href={protocolPageHref(anchor.locale,chapter.protocolId)} prefetch={false}>{t.go}</Link>}
   </section>)}
  </>}
 </section>
}
