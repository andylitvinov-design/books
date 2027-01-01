'use client'
import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import Link from 'next/link'
import {FileText,RefreshCw} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {protocolPageHref} from '@/lib/app/my-coach-protocol-page.mjs'
import {CHAT_PROTOCOL_LIMIT,validCoachProtocolCard} from '@/lib/app/coach-chat-protocol-cards.mjs'
import CoachChatTelegram from './coach-chat-telegram'
import styles from './coach-chat-protocol-cards.module.css'

const CoachProtocolPreview=lazy(()=>import('./coach-protocol-preview'))
const historyCopy={
 ru:{title:'Прошлые сессии',coach:'Коуч в истории',read:'Посмотреть здесь',close:'Скрыть запись',empty:'Других записей с этим коучем пока нет.',locked:'Войдите в свой аккаунт, чтобы открыть историю.',notice:'Только для просмотра. Текущий протокол и коуч останутся прежними.',newTab:'в новой вкладке'},
 en:{title:'Past sessions',coach:'Coach in history',read:'View here',close:'Hide record',empty:'No other records with this coach yet.',locked:'Sign in to view your history.',notice:'Read only. Your current protocol and coach stay the same.',newTab:'new tab'},
 es:{title:'Sesiones anteriores',coach:'Coach del historial',read:'Ver aquí',close:'Ocultar registro',empty:'Aún no hay otros registros con este coach.',locked:'Inicia sesión para consultar tu historial.',notice:'Solo lectura. Tu protocolo y tu coach actuales no cambian.',newTab:'nueva pestaña'}
}

export function SessionProtocolHistory({accountId,coachId,locale,currentId,collapsed=false}){
 const [open,setOpen]=useState(!collapsed)
 const [filter,setFilter]=useState(coachId)
 const t=historyCopy[locale]||historyCopy.en
 if(!accountId||!coachId)return null
 return <section className={styles.history} data-session-protocol-history>
  {collapsed&&<button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{t.title}</button>}
  {open&&<>
   <label>{t.coach}<select value={filter} onChange={event=>setFilter(event.target.value)}>
    {PUBLIC_COACH_PERSONA_IDS.map(id=><option key={id} value={id}>{localCoachText(getCoachPersona(id)?.name,locale)||id}</option>)}
   </select></label>
   <small>{t.notice}</small>
   <CoachChatProtocolCards key={accountId+':'+filter} accountId={accountId} coachId={filter} locale={locale} currentDraftId={currentId} inSession/>
  </>}
 </section>
}

const COPY={
 ru:{heading:'Протоколы ваших сессий',title:'Протокол коучинг-сессии',reviewed:'Проверенный протокол',closed:'Сохранённая голосовая сессия',partial:'Сохранённая запись · может быть неполной',draft:'Черновик · требует проверки',open:'Открыть и редактировать',loading:'Проверяем протоколы…',error:'Не удалось проверить протоколы.',partialHistory:'Показана доступная часть истории.',refresh:'Обновить',archive:'Все протоколы',note:'Протоколы доступны только вам. Исходные ответы остаются неизменными.'},
 en:{heading:'Your session protocols',title:'Coaching session protocol',reviewed:'Reviewed protocol',closed:'Saved voice session',partial:'Saved record · may be incomplete',draft:'Draft · needs review',open:'Open and edit',loading:'Checking protocols…',error:'Could not verify protocols.',partialHistory:'Showing the available part of your history.',refresh:'Refresh',archive:'All protocols',note:'Protocols are private to you. Original answers remain unchanged.'},
 es:{heading:'Protocolos de tus sesiones',title:'Protocolo de sesión de coaching',reviewed:'Protocolo revisado',closed:'Sesión de voz guardada',partial:'Registro guardado · puede estar incompleto',draft:'Borrador · pendiente de revisión',open:'Abrir y editar',loading:'Verificando protocolos…',error:'No se pudieron verificar los protocolos.',partialHistory:'Se muestra la parte disponible del historial.',refresh:'Actualizar',archive:'Todos los protocolos',note:'Solo tú puedes ver estos protocolos. Las respuestas originales no cambian.'}
}
const empty={scope:null,phase:'loading',cards:[],partial:false}

export default function CoachChatProtocolCards({accountId,coachId,locale='en',revisionKey='',currentDraftId=null,inSession=false}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const h=historyCopy[lang]
 const [selected,setSelected]=useState(null)
 const scope=accountId+':'+coachId
 const [state,setState]=useState(empty)
 const [retry,setRetry]=useState(0)
 const generation=useRef(0)
 useEffect(()=>{
  if(!accountId||!coachId)return
  const epoch=++generation.current
  let controller=null,lastRead=0,revoked=false,channel
  const isCurrent=()=>epoch===generation.current&&!revoked
  const hide=()=>{controller?.abort();controller=null;lastRead=0;if(isCurrent()){setState(empty);setSelected(null)}}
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
 const cards=current.cards.filter(row=>row.id!==currentDraftId||!inSession&&row.state!=='draft')
 if(inSession&&current.phase==='locked')return <p role="alert">{h.locked}</p>
 if(current.phase==='locked'||!inSession&&current.phase==='ready'&&!cards.length&&!current.partial)return null
 // The newest saved session is surfaced even when it ended early.
 // Its existing partial label is retained; drafts stay in the archive.
 const featured=!inSession&&cards.find(row=>row.state==='reviewed'||row.state==='closed'||row.state==='partial')
 const archive=featured?cards.filter(row=>row.id!==featured.id):cards
 const renderCard=row=><article className={styles.card} key={row.id} data-coach-chat-protocol-card={row.state}>
   <FileText size={25} aria-hidden="true"/><div><strong>{t.title}</strong><time dateTime={row.at}>{new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short'}).format(new Date(row.at))}</time><small>{t[row.state]}</small>
    <button type="button" className={styles.read} aria-expanded={selected===row.id} onClick={()=>setSelected(selected===row.id?null:row.id)}>{selected===row.id?h.close:h.read}</button>
    {selected===row.id&&<Suspense fallback={<p role="status">{t.loading}</p>}>
     <CoachProtocolPreview key={scope+':'+row.id+':'+currentDraftId} accountId={accountId} card={row} currentId={currentDraftId} locale={lang}/>
    </Suspense>}
    {(!inSession||selected===row.id)&&<Link target="_blank" rel="noopener noreferrer" href={protocolPageHref(lang,row.id)+(row.state==='draft'?'':'#protocol-correction')} prefetch={false}>{t.open} ({h.newTab})</Link>}
    {!inSession&&<CoachChatTelegram accountId={accountId} locale={lang} protocolId={row.id}/>}
   </div>
  </article>
 const content=<>
  <div className={styles.heading}><span>{t.refresh}</span><button type="button" aria-label={t.refresh} title={t.refresh} disabled={current.phase==='loading'} onClick={()=>setRetry(n=>n+1)}><RefreshCw size={17} aria-hidden="true"/></button></div>
  {current.phase==='loading'&&<p role="status">{t.loading}</p>}
  {current.phase==='error'&&<p role="alert">{t.error} <button type="button" onClick={()=>setRetry(n=>n+1)}>{t.refresh}</button></p>}
  {inSession&&current.phase==='ready'&&!cards.length&&!current.partial&&<p role="status">{h.empty}</p>}
  {archive.map(renderCard)}
  {current.partial&&<p role="status">{t.partialHistory} <Link target="_blank" rel="noopener noreferrer" href={'/'+lang+'/app/my-coaching-plan?tab=reports'} prefetch={false}>{t.archive} ({h.newTab})</Link></p>}
  {cards.length>0&&<small>{t.note}</small>}
 </>
 return <section className={styles.root} data-coach-chat-protocol-cards aria-label={t.heading}>
  {inSession?<><strong>{t.heading}</strong>{content}</>:<>{featured&&<div data-coach-featured-protocol>{renderCard(featured)}</div>}<details className={styles.archive}>
   <summary>{t.heading}{cards.length?' · '+cards.length:''}</summary>
   {content}
  </details></>}
 </section>
}
