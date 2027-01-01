'use client'
import {useEffect,useRef,useState} from 'react'
import {appFetch} from '@/lib/app/client-fetch'
import styles from './express-analysis-voice-panel.module.css'
const COPY={
 ru:{title:'Протокол-отчёт по вашей сессии готов.',body:'Напишите нам в Telegram и получите ссылку на протокол вашей сессии.',button:'Получить протокол в Telegram',open:'Открыть сохранённый протокол',close:'Продолжить оформление заявки',loading:'Проверяем ссылку на ваш протокол…',unavailable:'Telegram сейчас недоступен. Ваш протокол уже сохранён: его можно открыть здесь.',error:'Не удалось подтвердить ссылку. Повторите проверку.',retry:'Повторить проверку',privacy:'В Telegram придёт только ссылка. Войдите в тот же аккаунт, чтобы открыть личные ответы.'},
 en:{title:'Your session protocol report is ready.',body:'Write to us on Telegram to receive the link to your session protocol.',button:'Get protocol in Telegram',open:'Open saved protocol',close:'Continue preparing request',loading:'Checking your protocol link…',unavailable:'Telegram is currently unavailable. Your protocol is saved and can be opened here.',error:'Could not verify the link. Please retry.',retry:'Retry link check',privacy:'Telegram receives only the link. Sign in to the same account to see your private answers.'},
 es:{title:'El informe del protocolo de tu sesión está listo.',body:'Escríbenos por Telegram y recibe el enlace al protocolo de tu sesión.',button:'Recibir protocolo por Telegram',open:'Abrir protocolo guardado',close:'Continuar con la solicitud',loading:'Comprobando el enlace…',unavailable:'Telegram no está disponible ahora. Tu protocolo está guardado y puedes abrirlo aquí.',error:'No se pudo comprobar el enlace. Inténtalo de nuevo.',retry:'Reintentar',privacy:'Telegram recibe solo el enlace. Inicia sesión en la misma cuenta para ver tus respuestas privadas.'}
}
export default function ExpressAnalysisProtocolReadyDialog({protocol,revision,accountId,onDismiss}){
 const t=COPY[protocol.locale],ref=useRef(null),[value,setValue]=useState(null),[error,setError]=useState(false),[retry,setRetry]=useState(0)
 const path='/'+protocol.locale+'/coaching/intake?express=1&coach='+protocol.personaId+'&attempt='+protocol.id
 useEffect(()=>{const node=ref.current;if(node&&!node.open)node.showModal();return()=>{if(node?.open)node.close()}},[])
 useEffect(()=>{
  const abort=new AbortController();setError(false);setValue(null)
  appFetch('my-coach/express-analysis-protocol-link?attempt='+encodeURIComponent(protocol.id)+'&revision='+revision,undefined,'GET',{accountId,signal:abort.signal}).then(next=>{
   if(next?.schema!=='HH_ANALYSIS_PROTOCOL_LINK_V1'||next.attemptId!==protocol.id||next.revision!==revision||
      next.locale!==protocol.locale||next.personaId!==protocol.personaId||next.url!=='https://holistichouse.vercel.app'+path||
      !(next.telegramUrl===null||/^https:\/\/t\.me\/holistichouse_bot\?start=eap1_[A-Za-z0-9_-]{51}$/.test(next.telegramUrl)))throw Error('PROTOCOL_LINK_CHANGED')
   if(!abort.signal.aborted)setValue(next)
  }).catch(()=>{if(!abort.signal.aborted)setError(true)})
  return()=>abort.abort()
 },[protocol.id,protocol.locale,protocol.personaId,revision,accountId,path,retry])
 return <dialog ref={ref} className={styles.protocolReadyDialog} data-express-analysis-protocol-ready={protocol.id} aria-labelledby="analysis-ready-title" onCancel={e=>{e.preventDefault();onDismiss()}}>
  <h2 id="analysis-ready-title">{t.title}</h2><p>{value?.telegramUrl?t.body:value? t.unavailable:error?t.error:t.loading}</p>
  {value?.telegramUrl&&<a className={styles.protocolTelegram} data-analysis-protocol-telegram href={value.telegramUrl} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t.button}</a>}
  {error&&<button type="button" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button>}
  <a href={path} referrerPolicy="no-referrer" target="_blank" rel="noopener noreferrer">{t.open}</a>
  <small>{t.privacy}</small>
  <button type="button" className={styles.fallback} onClick={onDismiss}>{t.close}</button>
 </dialog>
}
