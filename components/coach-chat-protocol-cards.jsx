'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {FileText,RefreshCw} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import {CHAT_PROTOCOL_LIMIT,validCoachProtocolCard} from '@/lib/app/coach-chat-protocol-cards.mjs'
import CoachChatTelegram from './coach-chat-telegram'
import styles from './coach-chat-protocol-cards.module.css'

const COPY={
 ru:{heading:'Протоколы ваших сессий',title:'Протокол коучинг-сессии',reviewed:'Проверенный протокол',closed:'Сохранённая голосовая сессия',partial:'Сохранённая запись · может быть неполной',draft:'Черновик · требует проверки',open:'Открыть и редактировать',loading:'Проверяем протоколы…',error:'Не удалось проверить протоколы.',partialHistory:'Показана доступная часть истории.',refresh:'Обновить',archive:'Все протоколы',note:'Протоколы доступны только вам. Исходные ответы остаются неизменными.'},
 en:{heading:'Your session protocols',title:'Coaching session protocol',reviewed:'Reviewed protocol',closed:'Saved voice session',partial:'Saved record · may be incomplete',draft:'Draft · needs review',open:'Open and edit',loading:'Checking protocols…',error:'Could not verify protocols.',partialHistory:'Showing the available part of your history.',refresh:'Refresh',archive:'All protocols',note:'Protocols are private to you. Original answers remain unchanged.'},
 es:{heading:'Protocolos de tus sesiones',title:'Protocolo de sesión de coaching',reviewed:'Protocolo revisado',closed:'Sesión de voz guardada',partial:'Registro guardado · puede estar incompleto',draft:'Borrador · pendiente de revisión',open:'Abrir y editar',loading:'Verificando protocolos…',error:'No se pudieron verificar los protocolos.',partialHistory:'Se muestra la parte disponible del historial.',refresh:'Actualizar',archive:'Todos los protocolos',note:'Solo tú puedes ver estos protocolos. Las respuestas originales no cambian.'}
}
const empty={scope:null,phase:'loading',cards:[],partial:false}

export default function CoachChatProtocolCards({accountId,coachId,locale='en',revisionKey='',currentDraftId=null}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const scope=accountId+':'+coachId
 const [state,setState]=useState(empty)
 const [retry,setRetry]=useState(0)
 const generation=useRef(0)
 useEffect(()=>{
  if(!accountId||!coachId)return
  const epoch=++generation.current
  let controller=null,lastRead=0,revoked=false,channel
  const isCurrent=()=>epoch===generation.current&&!revoked
  const hide=()=>{controller?.abort();controller=null;lastRead=0;if(isCurrent())setState(empty)}
  async function read(force=false){
   if(!isCurrent()||document.visibilityState==='hidden'||controller||!force&&Date.now()-lastRead<30000)return
   const request=new AbortController();controller=request
   setState({scope,phase:'loading',cards:[],partial:false})
   try{
    const response=await appFetch('my-coach/chat-protocols?coach='+encodeURIComponent(coachId),undefined,'GET',{accountId,signal:request.signal})
    if(response?.accountId!==accountId||response.coachId!==coachId||!Array.isArray(response.cards)||response.cards.length>CHAT_PROTOCOL_LIMIT||!response.cards.every(validCoachProtocolCard)||typeof response.partial!=='boolean')throw Error('CHAT_PROTOCOL_SCOPE')
    if(isCurrent()&&!request.signal.aborted){
     lastRead=Date.now();setState({scope,phase:'ready',cards:response.cards,partial:response.partial})
    }
   }catch(error){
    if(isCurrent()&&!request.signal.aborted){
     if(error?.status===401||error?.status===403||error?.code==='ACCOUNT_CHANGED'){revoked=true;setState({scope,phase:'locked',cards:[],partial:false})}
     else setState({scope,phase:'error',cards:[],partial:false})
    }
   }finally{if(controller===request)controller=null}
  }
  const visibility=()=>{if(document.visibilityState==='hidden')hide();else void read(true)}
  const focus=()=>void read()
  const signedOut=()=>{hide();revoked=true;setState({scope,phase:'locked',cards:[],partial:false})}
  const show=e=>{if(e.persisted)void read(true)}
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')signedOut()}}catch{}
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('focus',focus);window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show)
  void read(true)
  return()=>{generation.current++;controller?.abort();channel?.close();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('focus',focus);window.removeEventListener('pagehide',hide);window.removeEventListener('pageshow',show)}
 },[accountId,coachId,scope,revisionKey,retry])
 if(!accountId||!coachId)return null
 const current=state.scope===scope?state:empty
 const cards=current.cards.filter(row=>row.state!=='draft'||row.id!==currentDraftId)
 if(current.phase==='locked'||current.phase==='ready'&&!cards.length&&!current.partial)return null
 return <section className={styles.root} data-coach-chat-protocol-cards aria-label={t.heading}>
  <details className={styles.archive}>
  <summary>{t.heading}{cards.length?' · '+cards.length:''}</summary>
  <div className={styles.heading}><span>{t.refresh}</span><button type="button" aria-label={t.refresh} title={t.refresh} disabled={current.phase==='loading'} onClick={()=>setRetry(n=>n+1)}><RefreshCw size={17} aria-hidden="true"/></button></div>
  {current.phase==='loading'&&<p role="status">{t.loading}</p>}
  {current.phase==='error'&&<p role="alert">{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.refresh}</button></p>}
  {cards.map(row=><article className={styles.card} key={row.id} data-coach-chat-protocol-card={row.state}>
   <FileText size={25} aria-hidden="true"/><div><strong>{t.title}</strong><time dateTime={row.at}>{new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(row.at))}</time><small>{t[row.state]}</small>
    <Link href={protocolPageHref(lang,row.id)+(row.state==='draft'?'':'#protocol-correction')} prefetch={false}>{t.open}</Link>
    <CoachChatTelegram accountId={accountId} locale={lang} protocolId={row.id}/>
   </div>
  </article>)}
  {current.partial&&<p role="status">{t.partialHistory} <Link href={'/'+lang+'/app/my-coaching-plan?tab=reports'} prefetch={false}>{t.archive}</Link></p>}
  {cards.length>0&&<small>{t.note}</small>}
  </details>
 </section>
}
