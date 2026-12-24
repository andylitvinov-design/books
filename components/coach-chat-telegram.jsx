'use client'
import {useEffect,useRef,useState} from 'react'
import {Send} from 'lucide-react'
import {appFetch} from '@/lib/app/client-fetch'
import {coachTelegramShare,coachTelegramState} from '@/lib/app/coach-chat-telegram.mjs'
import styles from './coach-chat-telegram.module.css'

const COPY={
 ru:{
  title:'Telegram',protocol:'Протокол в Telegram',loading:'Проверяем подключение…',
  hint:'В Telegram уйдёт только ссылка. Переписка доступна после входа в ваш аккаунт.',
  ready:'Личный чат с ботом подтверждён.',disconnected:'Личный Telegram не подключён.',
  pending:'Нажмите Start в боте и вернитесь сюда для проверки.',
  unavailable:'Подключение бота пока недоступно.',paused:'Telegram подключён. Отправка через бота приостановлена.',
  messagesOff:'В настройках Telegram выключены уведомления о сообщениях.',reportsOff:'В настройках Telegram выключены уведомления об отчётах.',
  connect:'Подключить Telegram',settings:'Настройки Telegram',check:'Проверить снова',
  send:'Отправить ссылку себе',sending:'Отправляем ссылку…',accepted:'Telegram принял сообщение. Проверьте личный чат с ботом.',
  manual:'Выбрать чат или канал',confirm:'Получателя и отправку вы подтверждаете в Telegram.',
  error:'Не удалось проверить подключение.',changed:'Подключение изменилось. Проверьте его ещё раз.',
  missing:'Запись недоступна. Обновите архив.',limited:'Достигнут лимит отправки. Проверьте Telegram и повторите позже.',
  uncertain:'Нет подтверждения отправки. Перед повтором проверьте Telegram.',locked:'Войдите в аккаунт заново.'
 },
 en:{
  title:'Telegram',protocol:'Protocol in Telegram',loading:'Checking connection…',
  hint:'Only a link goes to Telegram. Sign in to your account to read the conversation.',
  ready:'Your private bot chat is verified.',disconnected:'Your Telegram is not connected.',
  pending:'Press Start in the bot, then come back to check the connection.',
  unavailable:'Bot connection is unavailable.',paused:'Telegram is connected. Bot sending is paused.',
  messagesOff:'Telegram message alerts are off in settings.',reportsOff:'Telegram report alerts are off in settings.',
  connect:'Connect Telegram',settings:'Telegram settings',check:'Check again',
  send:'Send link to myself',sending:'Sending link…',accepted:'Telegram accepted the message. Check your private bot chat.',
  manual:'Choose a chat or channel',confirm:'Choose the recipient and confirm sending in Telegram.',
  error:'Could not check the connection.',changed:'The connection changed. Check it again.',
  missing:'Record unavailable. Refresh the archive.',limited:'Sending limit reached. Check Telegram and try again later.',
  uncertain:'Sending was not confirmed. Check Telegram before retrying.',locked:'Sign in again.'
 },
 es:{
  title:'Telegram',protocol:'Protocolo en Telegram',loading:'Comprobando la conexión…',
  hint:'Solo se enviará un enlace a Telegram. Inicia sesión en tu cuenta para leer la conversación.',
  ready:'Tu chat privado con el bot está verificado.',disconnected:'Tu Telegram no está conectado.',
  pending:'Pulsa Start en el bot y vuelve para comprobar la conexión.',
  unavailable:'La conexión con el bot no está disponible.',paused:'Telegram está conectado. Los envíos del bot están en pausa.',
  messagesOff:'Los avisos de mensajes están desactivados en Telegram.',reportsOff:'Los avisos de informes están desactivados en Telegram.',
  connect:'Conectar Telegram',settings:'Ajustes de Telegram',check:'Volver a comprobar',
  send:'Enviarme el enlace',sending:'Enviando el enlace…',accepted:'Telegram aceptó el mensaje. Comprueba tu chat privado con el bot.',
  manual:'Elegir chat o canal',confirm:'Elige el destinatario y confirma el envío en Telegram.',
  error:'No se pudo comprobar la conexión.',changed:'La conexión ha cambiado. Vuelve a comprobarla.',
  missing:'Registro no disponible. Actualiza el archivo.',limited:'Límite de envíos alcanzado. Revisa Telegram e inténtalo más tarde.',
  uncertain:'Envío sin confirmar. Revisa Telegram antes de volver a intentarlo.',locked:'Vuelve a iniciar sesión.'
 }
}

export default function CoachChatTelegram({accountId,locale,coachId=null,protocolId=null,compact=false}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang]
 const [open,setOpen]=useState(false),[retry,setRetry]=useState(0)
 const [state,setState]=useState({phase:'loading'})
 const session=useRef(null)
 const scope=[accountId,lang,coachId,protocolId].join('/')
 const phase=state.scope===scope?state.phase:'loading'
 const share=protocolId?null:coachTelegramShare(lang,coachId)
 useEffect(()=>{
  if(!open||!accountId)return
  const current={controller:new AbortController(),sending:false,done:false}
  session.current=current
  const update=(phase,verifiedAt)=>{if(session.current===current)setState({scope,phase,verifiedAt})}
  async function read(){
   if(current.reading||current.sending||current.done||document.visibilityState==='hidden')return
   current.reading=true
   update('loading')
   try{
    const result=await appFetch('notification-channels',undefined,'GET',{accountId,signal:current.controller.signal})
    update(coachTelegramState(result,Boolean(protocolId)),result?.channels?.telegram?.verifiedAt)
   }catch(error){update(error.status===401||error.status===403||error.code==='ACCOUNT_CHANGED'?'locked':'error')}
   finally{current.reading=false}
  }
  const revoke=()=>{current.done=true;current.controller.abort();update('locked');session.current=null}
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')revoke()}}catch{}
  void read()
  window.addEventListener('focus',read)
  document.addEventListener('visibilitychange',read)
  return ()=>{
   session.current=null;current.controller.abort();channel?.close()
   window.removeEventListener('focus',read)
   document.removeEventListener('visibilitychange',read)
  }
 },[open,retry,accountId,scope,protocolId])
 async function send(){
  const current=session.current
  if(!current||current.sending||current.reading||current.done||phase!=='ready')return
  current.sending=true
  setState({scope,phase:'sending'})
  let outcome='uncertain'
  try{
   const receipt=await appFetch('my-coach/chat-telegram',
    {coachId,protocolId,locale:lang,consent:true,verifiedAt:state.verifiedAt},'POST',
    {accountId,signal:current.controller.signal})
   if(receipt?.providerAccepted===true)outcome='accepted'
  }catch(error){
   if(error.status===401||error.status===403||error.code==='ACCOUNT_CHANGED')outcome='locked'
   else if(error.status===429)outcome='limited'
   else if(error.status===404)outcome='missing'
   else if(error.code==='TELEGRAM_NOT_VERIFIED')outcome='changed'
   else if(error.code==='TELEGRAM_SEND_NOT_APPROVED')outcome='paused'
  }
  current.sending=false;current.done=true
  if(session.current===current)setState({scope,phase:outcome})
 }
 if(!accountId)return null
 const connect=phase==='disconnected'||phase==='pending'
 return <details className={styles.root} data-coach-telegram data-coach-telegram-compact={compact?'true':undefined} onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary><Send size={16} aria-hidden="true"/>{protocolId?t.protocol:compact?({ru:'Продолжить чат в Telegram',en:'Continue chat in Telegram',es:'Continuar chat en Telegram'})[lang]:t.title}</summary>
  {open&&<div className={styles.content}>
   <p role="status" aria-live="polite">{t[phase]}</p>
   {phase!=='locked'&&<>
    <p>{t.hint}</p>
    {['ready','sending'].includes(phase)&&<button type="button" disabled={phase==='sending'} onClick={send}>{phase==='sending'?t.sending:t.send}</button>}
    {share&&phase!=='sending'&&<><a href={share} target="_blank" rel="noopener noreferrer nofollow" referrerPolicy="no-referrer">{t.manual}</a><small>{t.confirm}</small></>}
    {!['loading','sending','accepted'].includes(phase)&&<div className={styles.actions}>
     <a href={'/'+(lang==='es'?'en':lang)+'/app/settings#hh-telegram-connect'} target="_blank" rel="noopener noreferrer">{connect?t.connect:t.settings}</a>
     {phase!=='ready'&&<button type="button" onClick={()=>setRetry(n=>n+1)}>{t.check}</button>}
    </div>}
   </>}
  </div>}
 </details>
}
