'use client'
import {useEffect,useRef,useState} from 'react'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import styles from './coach-companion.module.css'
const COPY={
 ru:{title:'Личные сообщения поддержки',explain:'Разрешите My Coach использовать новые подтверждённые результаты и завершённые курсы для коротких автоматических фраз. Это редакционные AI-сообщения; внешней рассылки нет. Новые сообщения появляются при открытии этой ленты.',enable:'Включить поддержку',disable:'Отключить и удалить историю',sync:'Обновить сообщения',dismiss:'Удалить сообщение',error:'Не удалось обновить сообщения. Попробуйте ещё раз.',empty:'Пока новых сообщений нет.',sender:'Автоматическая фраза AI-коуча',loading:'Обновляем…'},
 en:{title:'Private support messages',explain:'Allow My Coach to use new verified results and completed courses for short automatic phrases. These are editorial AI messages, not external notifications. New messages appear when you open this feed.',enable:'Enable support',disable:'Disable and delete history',sync:'Refresh messages',dismiss:'Delete message',error:'Could not update messages. Please try again.',empty:'No new messages yet.',sender:'Automatic AI coach phrase',loading:'Refreshing…'},
 es:{title:'Mensajes privados de apoyo',explain:'Permite que My Coach use nuevos resultados verificados y cursos completados para frases automáticas breves. Son mensajes editoriales de IA, sin avisos externos. Los nuevos mensajes aparecen al abrir esta lista.',enable:'Activar apoyo',disable:'Desactivar y borrar historial',sync:'Actualizar mensajes',dismiss:'Borrar mensaje',error:'No se pudieron actualizar los mensajes. Inténtalo de nuevo.',empty:'Todavía no hay mensajes nuevos.',sender:'Frase automática del coach IA',loading:'Actualizando…'}
}
export default function CoachCompanionInbox({accountId,locale,coachId}){
 const t=COPY[locale]||COPY.en
 const [view,setView]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(false)
 const active=useRef(null)
 async function call(command,signal){
  const response=await fetch('/api/app/my-coach/companion/inbox',{method:command?'POST':'GET',credentials:'same-origin',cache:'no-store',signal,
   headers:{'X-HH-Account-Id':accountId,...(command?{'Content-Type':'application/json'}:{})},...(command?{body:JSON.stringify(command)}:{})})
  const value=await response.json()
  if(!response.ok||value.accountId!==accountId||!Array.isArray(value.items))throw Error('COMPANION_INBOX_UNAVAILABLE')
  return value
 }
 useEffect(()=>{
  const controller=new AbortController();active.current=controller
  setView(null);setError(false);setBusy(true)
  async function load(){
   try{
    const v=await call(null,controller.signal)
    if(controller.signal.aborted)return
    setView(v)
    if(v.available&&v.consent){
     const synced=await call({action:'sync'},controller.signal)
     if(!controller.signal.aborted)setView(synced)
    }
   }catch{if(!controller.signal.aborted)setError(true)}
   finally{if(!controller.signal.aborted)setBusy(false)}
  }
  void load()
  return()=>{active.current?.abort()}
 // The component is keyed by account and locale; changing the preview coach
 // does not silently change an existing consent.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[accountId,locale])
 async function mutate(command){
  active.current?.abort()
  const controller=new AbortController();active.current=controller
  setBusy(true);setError(false)
  try{
   const v=await call(command,controller.signal)
   if(controller.signal.aborted)return
   setView(v)
   if(command.action==='enable'&&v.available&&v.consent){
    const synced=await call({action:'sync'},controller.signal)
    if(!controller.signal.aborted)setView(synced)
   }
  }catch{if(!controller.signal.aborted)setError(true)}
  finally{if(!controller.signal.aborted)setBusy(false)}
 }
 // Missing schema/flag never presents an unusable enable button.
 if(!view?.available&&!view?.consent&&!error)return null
 return <section className={styles.messages} data-coach-companion-inbox>
  <strong>{t.title}</strong>
  {!view?.consent&&view?.available&&<><p>{t.explain}</p><button type="button" disabled={busy} onClick={()=>mutate({action:'enable',consent:true,locale,coachId})}>{t.enable}</button></>}
  {view?.consent&&<>
   <p>{t.explain}</p>
   {view.items.map(m=><article className={styles.bubble} key={m.id}>
    <strong>{localCoachText(getCoachPersona(m.coachId)?.name,m.locale)||m.coachId} · {t.sender}</strong>
    <p lang={m.locale}>{m.text}</p><small>{new Date(m.at).toLocaleDateString(locale)}</small>
    <button type="button" disabled={busy} onClick={()=>mutate({action:'dismiss',id:m.id})}>{t.dismiss}</button>
   </article>)}
   {!view.items.length&&!busy&&<p>{t.empty}</p>}
   <div className={styles.actions}>
    {view.available&&<button type="button" disabled={busy} onClick={()=>mutate({action:'sync'})}>{t.sync}</button>}
    <button type="button" onClick={()=>mutate({action:'disable'})}>{t.disable}</button>
   </div>
  </>}
  {busy&&<p role="status">{t.loading}</p>}
  {error&&<p role="alert">{t.error}</p>}
 </section>
}
