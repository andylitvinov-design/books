'use client'
import {useRef,useState} from 'react'
import {CheckCircle2,FileText,MessageCircle,Send} from 'lucide-react'
import {WHATSAPP_NUMBER} from '@/lib/whatsapp-enquiry'
import styles from './express-analysis-voice-panel.module.css'

// Draft UI contract; do not mount until authenticated intent creation, consent,
// CRM identity reconciliation and both signed provider webhook handlers are ready.
// The intent code is opaque, short-lived and never carries protocol text or PII.
// The server owns request idempotency and must not treat link opening as identity proof.
export function acceptedHandoff(value, attemptId, channel, now = Date.now()) {
 const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
 return !!value && uuid.test(attemptId) && value.attemptId === attemptId &&
  (channel === 'telegram' || channel === 'whatsapp') && value.channel === channel &&
  value.schema === 'HH_EXPRESS_ANALYSIS_HANDOFF_V1' && value.state === 'awaiting_messenger' &&
  uuid.test(value.requestId) && typeof value.code === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value.code) &&
  Number.isSafeInteger(value.expiresAt) && value.expiresAt > now && value.expiresAt <= now + 15 * 60 * 1000;
}

const copy={
 ru:{title:'Спасибо за наш разговор!',intro:'Ваш протокол подготовлен. Продолжите общение с Андреем по бесплатной диагностике в удобном мессенджере.',protocol:'Мой протокол',saved:'Сохранён в личном кабинете',choose:'Продолжить бесплатную диагностику',consent:'Я согласен передать подтверждённый протокол Андрею для личного анализа и получить ответ в выбранном мессенджере.',note:'В Telegram нажмите «Старт», в WhatsApp — «Отправить». После подтверждения контакта можно продолжить переписку и добавить рисунок ситуации или фотографию. Не отправляйте чувствительные материалы в общий чат.',telegram:'Продолжить в Telegram',whatsapp:'Продолжить в WhatsApp',busy:'Подготавливаем заявку…',error:'Не удалось подтвердить создание заявки. Протокол сохранён. Попробуйте снова.',open:'Открыть мессенджер',expired:'Код истёк. Создайте новый переход.',unavailable:'Этот канал пока недоступен.',message:'Продолжаю бесплатную личную диагностику.'},
 en:{title:'Thank you for our conversation!',intro:'Your protocol is ready. Continue your free personal review with Andrey in your preferred messenger.',protocol:'My protocol',saved:'Saved in your private account',choose:'Continue your free review',consent:'I agree to share my reviewed protocol with Andrey for this personal review and receive a reply in the selected messenger.',note:'Press Start in Telegram or Send in WhatsApp. Once your contact is verified, continue the conversation and add a drawing or photo. Do not share sensitive material in public chats.',telegram:'Continue in Telegram',whatsapp:'Continue in WhatsApp',busy:'Preparing your request…',error:'We could not confirm the request. Your protocol is saved. Please retry.',open:'Open messenger',expired:'This code has expired. Prepare a new link.',unavailable:'This channel is not available yet.',message:'I would like to continue my free personal review.'},
 es:{title:'¡Gracias por nuestra conversación!',intro:'Tu protocolo está preparado. Continúa la revisión personal gratuita con Andrey en la aplicación que prefieras.',protocol:'Mi protocolo',saved:'Guardado en tu cuenta privada',choose:'Continuar la revisión gratuita',consent:'Acepto compartir mi protocolo revisado con Andrey para esta revisión personal y recibir una respuesta en el canal elegido.',note:'Pulsa Iniciar en Telegram o Enviar en WhatsApp. Cuando se confirme tu contacto, podrás continuar y añadir un dibujo o foto. No compartas datos sensibles en chats públicos.',telegram:'Continuar en Telegram',whatsapp:'Continuar en WhatsApp',busy:'Preparando tu solicitud…',error:'No se pudo confirmar la solicitud. Tu protocolo está guardado. Inténtalo otra vez.',open:'Abrir aplicación',expired:'El código ha caducado. Prepara otro enlace.',unavailable:'Este canal aún no está disponible.',message:'Quiero continuar mi revisión personal gratuita.'}
}

export function expressAnalysisMessengerUrl(receipt, attemptId, channel, locale, now=Date.now()){
 if(!acceptedHandoff(receipt,attemptId,channel,now))return null
 const marker='hh_ea_'+receipt.code
 if(channel==='telegram')return 'https://t.me/holistichouse_bot?start='+marker
 const t=copy[locale]||copy.en
 return 'https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(t.message+' ['+marker+']')
}

/**
 * prepareHandoff({attemptId, channel, consent:true}) must create or reuse the
 * authenticated, reviewed, owner-bound CRM request and return the exact receipt
 * defined above. It must never accept client-provided protocol text, contact IDs,
 * practitioner IDs or provider destinations.
 * availableChannels must come from an authenticated server capability check.
 */
export default function ExpressAnalysisMessengerCompletion({locale='en',attemptId,onOpenProtocol,prepareHandoff,availableChannels=[]}){
 const t=copy[locale]||copy.en
 const [consent,setConsent]=useState(false),[pending,setPending]=useState(null),[receipt,setReceipt]=useState(null),[error,setError]=useState(false)
 const lock=useRef(false),openLink=useRef(null)
 async function begin(channel){
  if(lock.current||!consent||!availableChannels.includes(channel)||typeof prepareHandoff!=='function')return
  lock.current=true;setPending(channel);setReceipt(null);setError(false)
  try{
   const value=await prepareHandoff({attemptId,channel,consent:true})
   if(!expressAnalysisMessengerUrl(value,attemptId,channel,locale))throw Error('INVALID_HANDOFF_RECEIPT')
   setReceipt(value)
  }catch{setError(true)}
  finally{lock.current=false;setPending(null)}
 }
 const href=receipt&&consent?expressAnalysisMessengerUrl(receipt,attemptId,receipt.channel,locale):null
 function follow(event){
  if(!receipt||!consent||!expressAnalysisMessengerUrl(receipt,attemptId,receipt.channel,locale)){
   event.preventDefault();setReceipt(null);setError(true)
  }
 }
 return <section className={styles.panel} lang={locale} data-express-analysis-messenger-completion>
  <header style={{textAlign:'center'}}>
   <CheckCircle2 size={40} aria-hidden="true"/>
   <h2>{t.title}</h2><p>{t.intro}</p>
  </header>
  {typeof onOpenProtocol==='function'?<button type="button" className={styles.fallback} onClick={onOpenProtocol}><FileText size={18} aria-hidden="true"/> {t.protocol} · {t.saved}</button>:<p>{t.saved}</p>}
  <h3>{t.choose}</h3>
  <div className={styles.consent}><label><input type="checkbox" checked={consent} disabled={!!pending} onChange={event=>{setConsent(event.target.checked);if(!event.target.checked)setReceipt(null)}}/>{t.consent}</label></div>
  <div className={styles.consent} role="group" aria-label={t.choose}>
   <button type="button" style={{background:'#176a93'}} disabled={!consent||!!pending||!availableChannels.includes('telegram')} onClick={()=>void begin('telegram')}><Send size={19} aria-hidden="true"/> {t.telegram}</button>
   <button type="button" style={{background:'#176347'}} disabled={!consent||!!pending||!availableChannels.includes('whatsapp')} onClick={()=>void begin('whatsapp')}><MessageCircle size={19} aria-hidden="true"/> {t.whatsapp}</button>
  </div>
  {!availableChannels.length&&<p role="status">{t.unavailable}</p>}
  {pending&&<p role="status">{t.busy}</p>}
  {error&&<p role="alert">{t.error}</p>}
  {href&&<a ref={openLink} href={href} rel="noopener noreferrer" referrerPolicy="no-referrer" onClick={follow}>{t.open}: {receipt.channel==='telegram'?'Telegram':'WhatsApp'}</a>}
  {receipt&&!href&&consent&&<p role="status">{t.expired}</p>}
  <p>{t.note}</p>
 </section>
}
