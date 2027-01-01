'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import CoachChatPortrait from './coach-chat-portrait'
import {usePrivateCoachChats} from './use-private-coach-chats'
import {coachChatSessionHref,selectPersonalCoachChatDraft} from '@/lib/app/personal-chats.mjs'
import {coachChannelHref} from '@/lib/coaching/goal-entry-link.mjs'
import styles from './personal-chats.module.css'
const COPY={ru:{back:'Все чаты',history:'Переписка',loading:'Загружаем переписку…',error:'Не удалось загрузить переписку.',retry:'Повторить',empty:'Сохранённых сообщений пока нет.',partial:'Часть истории недоступна. Откройте архив сессий.',archive:'Открыть запись сессии',all:'Архив сессий'},en:{back:'All chats',history:'Conversation',loading:'Loading messages…',error:'Could not load messages.',retry:'Retry',empty:'No saved messages yet.',partial:'Some history is unavailable. Open the session archive.',archive:'Open session record',all:'Session archive'},es:{back:'Todos los chats',history:'Conversación',loading:'Cargando mensajes…',error:'No se pudieron cargar los mensajes.',retry:'Reintentar',empty:'Todavía no hay mensajes guardados.',partial:'Parte del historial no está disponible. Abre el archivo.',archive:'Abrir registro de sesión',all:'Archivo de sesiones'}}
export default function CoachChatHistory({coachId,accountId,locale='en',excludeId=null,compact=false,offerContinue=false,embeddedHeader=false,onNavigate}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const [retry,setRetry]=useState(0)
 const feed=useRef(null),incoming=useRef(null)
 const current=usePrivateCoachChats(accountId,coachId,retry),thread=current?.value?.thread
 const resume=offerContinue&&!compact?selectPersonalCoachChatDraft(thread?.sessions):null
 const continuation=resume?coachChannelHref('/'+lang+'/coaching/sessions?coach='+encodeURIComponent(coachId),'written-chat',resume.id):null
 const messages=(thread?.messages||[]).filter(m=>m.sessionId!==excludeId)
 const key=thread?.latestIncomingKey,proof=current?.value?.readProof
 useEffect(()=>{if(feed.current&&!compact)feed.current.scrollTop=feed.current.scrollHeight},[thread,compact])
 useEffect(()=>{
  if(!key||!proof||!incoming.current||thread?.readStatus==='read'||typeof IntersectionObserver==='undefined')return
  const controller=new AbortController();let sent=false
  const observer=new IntersectionObserver(entries=>{
   if(sent||document.visibilityState!=='visible'||!entries.some(e=>e.isIntersecting&&e.intersectionRatio>=0.1))return
   sent=true
   appFetch('my-coach/chats',{coachId,key,proof},'POST',{accountId,signal:controller.signal}).catch(()=>{})
  },{threshold:0.1})
  observer.observe(incoming.current)
  return()=>{observer.disconnect();controller.abort()}
 },[key,proof,thread,accountId,coachId,excludeId])
 if(!accountId)return null
 const name=localCoachText(getCoachPersona(coachId)?.name,lang)
 const records=(thread?.sessions||[]).filter(s=>s.id!==excludeId)
 const archives=records.map(s=>{
  const href=coachChatSessionHref(lang,coachId,s)
  return href?<Link key={s.id} className={styles.threadArchive} href={href} onClick={onNavigate} prefetch={false}>{t.archive} · {new Date(s.at).toLocaleString(lang,{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}</Link>:null
 }).filter(Boolean)
 return <section className={styles.chatThread} aria-label={t.history+' · '+name} data-coach-chat-history data-chat-compact={compact?'true':undefined} data-chat-embedded-header={embeddedHeader?'true':undefined}>
  {!compact&&!embeddedHeader&&<><Link className={styles.threadBack} href={'/'+lang+'/app/messages?section=chats'} prefetch={false}>‹ {t.back}</Link><header className={styles.threadHeader}><CoachChatPortrait key={coachId} coachId={coachId}/><strong>{name}</strong></header></>}
  {!current&&<p role="status" className={styles.threadNote}>{t.loading}</p>}
  {current?.error&&<p role="alert" className={styles.threadNote}>{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></p>}
  {current?.value&&<><div ref={feed} className={styles.threadFeed}>
   {messages.map(m=><div key={m.key} ref={m.key===key?incoming:null} className={styles.bubble} data-role={m.role}>{m.text}<time dateTime={m.at}>{m.timeKnown?new Date(m.at).toLocaleString(lang,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):new Date(m.at).toLocaleDateString(lang)}</time></div>)}
   {!messages.length&&!archives.length&&!compact&&!current.value.partial&&<p className={styles.threadEmpty}>{t.empty}</p>}
  </div>
  {continuation&&<Link className={styles.threadArchive} data-coach-continue-from-history href={continuation} onClick={onNavigate} prefetch={false}>{({ru:'Продолжить чат',en:'Continue chat',es:'Continuar chat'})[lang]}</Link>}
  {archives.length>0&&(embeddedHeader||compact||archives.length>1)?<details><summary>{t.all} ({archives.length})</summary>{archives}</details>:archives}
  {(current.value.partial||thread?.truncated)&&<p className={styles.threadNote}>{t.partial} <Link href={'/'+lang+'/app/my-coaching-plan?tab=reports'} onClick={onNavigate} prefetch={false}>{t.all}</Link></p>}</>}
 </section>
}
