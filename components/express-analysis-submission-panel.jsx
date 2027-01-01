'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import ExpressAnalysisProtocolReadyDialog from './express-analysis-protocol-ready-dialog'
import MyCoachMotionMedia from './my-coach-motion-media'
import {SPECIALIST_COPY,specialistAudioPath,specialistMessengerUrl} from '@/lib/coaching/express-analysis-specialist.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {analysisWaConsentUrl} from '@/lib/coaching/express-analysis-messenger.mjs'
import {analysisDrawingMessengerLinks,EXPRESS_ANALYSIS_COPY} from '@/lib/coaching/express-analysis-intake.mjs'
import {MESSENGER_CONTACT_NOTICE_VERSION,CRM_ACCOUNT_LINK_NOTICE_VERSION} from '@/lib/app/messenger-notification-policy'
import {readAnalysisJournal,analysisReviewProblems} from '@/lib/coaching/express-analysis-voice.mjs'
import {COACHING_FIELDS} from '@/lib/coaching/intake-model.js'
import styles from './express-analysis-voice-panel.module.css'

const COPY={
 ru:{title:'Спасибо за наш разговор!',saved:'Ваш протокол сохранён в личном кабинете.',request:'Бесплатный личный анализ от Андрея',name:'Имя (по желанию)',city:'Страна и город (по желанию)',share:'Я согласен передать подтверждённые ответы Андрею для одного личного разбора. Это не запись на консультацию и не подписка на рассылки.',transcript:'Также передать весь распознанный диалог, включая нераспределённые реплики.',preview:'Посмотреть протокол',connect:'Подключить Telegram',link:'Связать подтверждённый Telegram с CRM',open:'Открыть официальный Telegram',verify:'Проверить связь',verifyHelp:'Подтвердите Telegram в официальном боте и вернитесь сюда. Если связь уже подтверждена, откройте личный чат Holistic House и напишите нейтральное сообщение. Номер телефона или открытие ссылки не подтверждают контакт.',wa:'WhatsApp — передача этой заявки пока недоступна',telegram:'Telegram подтверждён',send:'Отправить заявку Андрею',received:'Заявка сохранена в кабинете специалиста и в вашем кабинете.',waiting:'Ожидается личный письменный анализ специалиста.',report:'Открыть готовый отчёт',cabinet:'Мои отчёты',daybook:'Мой протокол в Daybook',messages:'Защищённые сообщения',media:'Дополнительные материалы',drawing:'Рисунок «Я — Цель — Проблема»',portrait:'Личная фотография (по желанию)',draw:'На листе бумаги нарисуйте себя, цель и препятствие так, как вы это чувствуете. Можно использовать простые круги и символы. Сфотографируйте лист.',imageConsent:'Я согласен передать выбранное изображение Андрею для личного разбора. Оно не публикуется.',upload:'Загрузить приватно',remove:'Удалить',download:'Скачать',uploaded:'Изображение сохранено',mediaOff:'Защищённая загрузка изображений пока недоступна. Оставьте фото у себя.',unavailable:'Отправка пока недоступна. Протокол сохранён; вы сможете вернуться к заявке.',error:'Не удалось подтвердить действие. Протокол сохранён. Повторите проверку.',loading:'Проверяем сохранение…',busy:'Сохраняем…',notice:'Личные ответы и фотографии остаются в защищённом кабинете. Внешние уведомления не содержат протокол. Доставка уведомления на устройство не гарантируется.',noTranscript:'Распознанные реплики',confirmDelete:'Удалить это изображение из заявки?'},
 en:{title:'Thank you for our conversation!',saved:'Your protocol is saved in your private account.',request:'Free personal written review from Andrey',name:'Name (optional)',city:'Country and city (optional)',share:'I agree to share the reviewed answers with Andrey for one personal review. This is not a booking or marketing subscription.',transcript:'Also share the complete recognized conversation, including unassigned turns.',preview:'Read your protocol',connect:'Connect Telegram',link:'Link verified Telegram with CRM',open:'Open official Telegram',verify:'Check connection',verifyHelp:'Verify Telegram in the official bot and return here. If already linked, open your private Holistic House chat and send a neutral message. A phone number or link click is not verification.',wa:'WhatsApp — submitting this request is not available yet',telegram:'Telegram verified',send:'Submit your request to Andrey',received:'The request is saved in the practitioner’s account and yours.',waiting:'Waiting for the practitioner’s personal written review.',report:'Open your completed report',cabinet:'My reports',daybook:'My protocol in Daybook',messages:'Private messages',media:'Additional materials',drawing:'ME — GOAL — PROBLEM drawing',portrait:'Personal photo (optional)',draw:'Draw yourself, your goal and what gets in the way. Simple circles or symbols are enough. Photograph the whole sheet.',imageConsent:'I agree to share the selected image privately with Andrey for this review. It will not be published.',upload:'Upload privately',remove:'Remove',download:'Download',uploaded:'Image saved',mediaOff:'Protected image upload is not available yet. Keep the photo on your device.',unavailable:'Submission is not available yet. Your protocol is saved; you can return to the request.',error:'Could not confirm the action. Your protocol is saved. Please retry.',loading:'Checking saved records…',busy:'Saving…',notice:'Personal answers and photos stay in the protected account. External notices do not contain the protocol. Device delivery is not guaranteed.',noTranscript:'Recognized turns',confirmDelete:'Remove this image from the request?'},
 es:{title:'¡Gracias por la conversación!',saved:'Tu protocolo está guardado en tu cuenta privada.',request:'Revisión personal escrita gratuita de Andrey',name:'Nombre (opcional)',city:'País y ciudad (opcional)',share:'Acepto compartir las respuestas revisadas con Andrey para una revisión personal. No es una cita ni una suscripción comercial.',transcript:'Compartir también todo el diálogo reconocido, incluidas las intervenciones sin asignar.',preview:'Leer el protocolo',connect:'Conectar Telegram',link:'Vincular Telegram verificado con CRM',open:'Abrir Telegram oficial',verify:'Comprobar conexión',verifyHelp:'Verifica Telegram en el bot oficial y regresa aquí. Si ya está vinculado, envía un mensaje neutro en el chat privado de Holistic House. Abrir un enlace no verifica el contacto.',wa:'WhatsApp — el envío de esta solicitud aún no está disponible',telegram:'Telegram verificado',send:'Enviar solicitud a Andrey',received:'La solicitud está guardada en ambas cuentas privadas.',waiting:'Pendiente de la revisión escrita del profesional.',report:'Abrir el informe listo',cabinet:'Mis informes',daybook:'Mi protocolo en Daybook',messages:'Mensajes privados',media:'Materiales adicionales',drawing:'Dibujo YO — META — PROBLEMA',portrait:'Foto personal (opcional)',draw:'Dibuja tu persona, tu meta y el obstáculo. Puedes usar círculos o símbolos. Fotografía toda la hoja.',imageConsent:'Acepto compartir esta imagen con Andrey en privado. No se publicará.',upload:'Subir en privado',remove:'Eliminar',download:'Descargar',uploaded:'Imagen guardada',mediaOff:'La carga protegida aún no está disponible. Conserva la foto en tu dispositivo.',unavailable:'El envío aún no está disponible. Tu protocolo está guardado.',error:'No se pudo confirmar la acción. Tu protocolo está guardado. Reintenta.',loading:'Comprobando datos guardados…',busy:'Guardando…',notice:'Los datos personales quedan en la cuenta protegida. Los avisos externos no incluyen el protocolo. No se garantiza la entrega al dispositivo.',noTranscript:'Intervenciones reconocidas',confirmDelete:'¿Eliminar esta imagen de la solicitud?'}
}
const DRAWING={
 ru:{title:'Рисунок «Я — Цель — Проблема»',help:'Выберите Telegram или WhatsApp, отправьте сообщение и прикрепите фото рисунка в том же чате. Если есть номер заявки, укажите его в подписи.',pending:'Открытие чата не подтверждает отправку или получение рисунка.',manual:'WhatsApp доступен для ручной передачи рисунка. Автоматическая привязка заявки к этому контакту ещё не подтверждена.',note:'Протокол остаётся в кабинете. Вы сами выбираете, какие материалы передать специалисту.'},
 en:{title:'ME — GOAL — PROBLEM drawing',help:'Choose Telegram or WhatsApp, send a message and attach your drawing in the same chat. Include the request reference in the caption if available.',pending:'Opening the chat does not confirm delivery or receipt.',manual:'WhatsApp is available for manual drawing delivery. Automatic request linking is not yet confirmed.',note:'Your protocol stays in your account. You choose which materials to share.'},
 es:{title:'Dibujo YO — META — PROBLEMA',help:'Elige Telegram o WhatsApp, envía un mensaje y adjunta el dibujo en el mismo chat. Incluye la referencia en el pie de foto si la tienes.',pending:'Abrir el chat no confirma el envío ni la recepción.',manual:'WhatsApp permite enviar el dibujo manualmente. La vinculación automática aún no está confirmada.',note:'Tu protocolo queda en tu cuenta. Tú decides qué materiales compartes.'}
}
const ROOT='my-coach/express-analysis-submission'
const CHANNEL_COPY={ru:{telegram:'Продолжить в Telegram',whatsapp:'Продолжить в WhatsApp',disabled:'WhatsApp пока не подключён к этой заявке.',return:'После подтверждения контакта вернитесь сюда, проверьте связь и нажмите Telegram ещё раз.'},en:{telegram:'Continue in Telegram',whatsapp:'Continue in WhatsApp',disabled:'WhatsApp is not connected to this request yet.',return:'After verifying your contact, return here, check the connection and select Telegram again.'},es:{telegram:'Continuar en Telegram',whatsapp:'Continuar en WhatsApp',disabled:'WhatsApp todavía no está conectado a esta solicitud.',return:'Después de verificar el contacto, vuelve aquí, comprueba la conexión y selecciona Telegram otra vez.'}}
const receiptValid=(v,locale)=>v?.schema==='HH_ANALYSIS_SUBMISSION_V1'&&typeof v.ready==='boolean'&&typeof v.messengerVerified==='boolean'&&
 (v.receipt===null||v.receipt?.saved===true&&v.receipt.locale===locale&&/^HH-[A-F0-9]{12}$/.test(v.receipt.referenceCode))
const safeWhatsAppUrl=v=>typeof v==='string'&&/^https:\/\/wa\.me\/14376066502\?text=HHWA(?:%20|\+)[A-Za-z0-9_-]{43}$/.test(v)
const safeTelegramUrl=v=>typeof v==='string'&&/^https:\/\/t\.me\/[A-Za-z][A-Za-z0-9_]{4,31}\?start=[A-Za-z0-9_-]{32}$/.test(v)
export default function ExpressAnalysisSubmissionPanel({locale='en',attemptId,revision,accountId}){
 const lang=COPY[locale]?locale:'en',t=COPY[lang],channelCopy=CHANNEL_COPY[lang],query='?attempt='+encodeURIComponent(attemptId)
 const [view,setView]=useState(null),[protocol,setProtocol]=useState(null),[notification,setNotification]=useState(null)
 const [showCompletion,setShowCompletion]=useState(false)
 const [showSpecialist,setShowSpecialist]=useState(false),[speaking,setSpeaking]=useState(false),[audioError,setAudioError]=useState(false)
 const specialistDialog=useRef(null),audioRef=useRef(null)
 const specialist=SPECIALIST_COPY[lang]
 const audioPath=protocol?specialistAudioPath(protocol.personaId,lang):null
 useEffect(()=>{
  if(!showSpecialist)return
  const dialog=specialistDialog.current, audio=audioRef.current
  if(dialog&&!dialog.open)dialog.showModal()
  return()=>{audio?.pause();if(dialog?.open)dialog.close()}
 },[showSpecialist])
 function closeSpecialist(){if(lock.current)return;audioRef.current?.pause();setSpeaking(false);setShowSpecialist(false)}
 function openSpecialist(){setAudioError(false);setSpeaking(false);setShowSpecialist(true);const audio=audioRef.current;if(audio){audio.currentTime=0;void audio.play().catch(error=>{setSpeaking(false);if(error?.name!=='NotAllowedError'&&error?.name!=='AbortError')setAudioError(true)})}}
 async function playSpecialist(){const audio=audioRef.current;if(!audio)return;if(!audio.paused){audio.pause();return}try{await audio.play()}catch{setAudioError(true);setSpeaking(false)}}
 const [consent,setConsent]=useState(false)
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[link,setLink]=useState(''),[waLink,setWaLink]=useState(''),[waAccount,setWaAccount]=useState(null)
 const lock=useRef(false),generation=useRef(0)
 const refresh=useCallback(async signal=>{
  const stamp=generation.current
  const next=await appFetch(ROOT+query,undefined,'GET',{accountId,signal})
  if(!receiptValid(next,lang))throw Error('ANALYSIS_RECEIPT_INVALID')
  if(signal?.aborted||generation.current!==stamp)return
  setView(next)
  if(!next.receipt&&next.ready&&next.messengers?.whatsapp?.available===true){
   try{const state=await appFetch('whatsapp-link',undefined,'GET',{accountId,signal});if(!signal?.aborted&&generation.current===stamp){setWaAccount(state);if(state?.linked===true)setWaLink('')}}catch{if(!signal?.aborted&&generation.current===stamp)setWaAccount(null)}
  }
  if(!next.receipt&&next.ready&&!next.messengerVerified){
   try{const state=await appFetch('notification-channels',undefined,'GET',{accountId,signal});if(!signal?.aborted&&generation.current===stamp)setNotification(state)}catch{}
  }

 },[accountId,query,lang])
 useEffect(()=>{
  const ctl=new AbortController();generation.current++
  const stamp=generation.current
  setView(null);setProtocol(null);setWaAccount(null);setWaLink('');setLink('');setError(false);setShowCompletion(false);setShowSpecialist(false);setConsent(false);setSpeaking(false);setAudioError(false)
  appFetch('daybook-journal?id='+encodeURIComponent(attemptId),undefined,'GET',{accountId,signal:ctl.signal}).then(result=>{
   const r=readAnalysisJournal(result.entry,{id:attemptId,locale:lang})
   if(!r||r.revision!==revision||r.protocol.status!=='reviewed'||analysisReviewProblems(r.protocol.answers,r.protocol.locale).length)throw Error('ANALYSIS_PROTOCOL_CHANGED')
   if(!ctl.signal.aborted&&generation.current===stamp)setProtocol(r.protocol)
  }).catch(()=>{if(!ctl.signal.aborted)setError(true)})
  refresh(ctl.signal).catch(()=>{if(!ctl.signal.aborted)setError(true)})
  return()=>{generation.current++;ctl.abort()}
 },[accountId,attemptId,revision,lang,refresh])
 const action=async fn=>{
  if(lock.current)return
  const stamp=generation.current
  lock.current=true;setBusy(true);setError(false)
  try{await fn(stamp)}catch{if(stamp===generation.current)setError(true)}
  finally{lock.current=false;if(stamp===generation.current)setBusy(false)}
 }
 async function connect(){
  if(!consent||!protocol||!view?.ready||!notification?.verificationAvailable)return
  await action(async stamp=>{
   const result=notification?.channels?.telegram?.status==='connected'?
    await appFetch('notification-channels',{action:'link_crm',channel:'telegram',noticeVersion:CRM_ACCOUNT_LINK_NOTICE_VERSION,permissionAccepted:true},'POST',{accountId}):
    await appFetch('notification-channels',{action:'begin_telegram',channel:'telegram',locale:lang,topics:{messages:true,reports:true,booking:false,courses:false,news:false},noticeVersion:MESSENGER_CONTACT_NOTICE_VERSION,crmNoticeVersion:CRM_ACCOUNT_LINK_NOTICE_VERSION,permissionAccepted:true},'POST',{accountId})
   if(stamp!==generation.current)return
   if(result.linkUrl){
    if(!safeTelegramUrl(result.linkUrl))throw Error('UNSAFE_LINK')
    setLink(result.linkUrl)
   }else await refresh()
  })
 }
 async function connectWhatsApp(){
  if(!consent||!protocol||!view?.ready||view.messengers?.whatsapp?.available!==true)return
  await action(async stamp=>{
   if(waAccount?.available!==true)throw Error('WHATSAPP_STATUS_UNAVAILABLE')
   if(waAccount.linked===true){setWaLink(analysisWaConsentUrl(lang,'14376066502')||'');return}
   const next=await appFetch('whatsapp-link',{action:'begin',noticeVersion:'hh-whatsapp-account-link-v1',permissionAccepted:true},'POST',{accountId})
   if(stamp!==generation.current)return
   if(!safeWhatsAppUrl(next?.linkUrl))throw Error('UNSAFE_LINK')
   setWaLink(next.linkUrl)
  })
 }
 async function submit(channel='telegram'){
  if(!['telegram','whatsapp'].includes(channel)||!consent||!view?.ready||!protocol||view.receipt||
    (channel==='telegram'?!view.messengerVerified:view.messengers?.whatsapp?.verified!==true))return
  await action(async stamp=>{
   const next=await appFetch(ROOT,{attemptId,revision,name:'',city:'',shareConfirmed:true,includeTranscript:false,channel},'POST',{accountId})
   if(!receiptValid(next,lang)||!next.receipt)throw Error('ANALYSIS_RECEIPT_INVALID')
   if(stamp===generation.current){setView(next);audioRef.current?.pause();setSpeaking(false);const destination=specialistMessengerUrl(next.receipt.channel||'telegram',next.receipt.referenceCode);if(destination)window.location.assign(destination);else await refresh()}
  })
 }
 const selectedChannel=view?.receipt?.channel??(view?.receipt?'telegram':null)
 const waAvailable=view?.messengers?.whatsapp?.available===true,waVerified=view?.messengers?.whatsapp?.verified===true
 const drawing=DRAWING[lang],drawingLinks=analysisDrawingMessengerLinks(lang,view?.receipt?.referenceCode??null,selectedChannel)
 const waConsentHelp={ru:'Отправьте предложенное сообщение о согласии в WhatsApp, затем вернитесь, проверьте связь и отправьте заявку. Повторная анкета не нужна.',en:'Send the prepared consent message in WhatsApp, return here, check the connection, and submit the request. No second questionnaire.',es:'Envía el mensaje de consentimiento en WhatsApp, vuelve aquí, comprueba la conexión y envía la solicitud. No hace falta otro cuestionario.'}[lang]
 const verifiedWaCopy={ru:{verified:'WhatsApp подтверждён',open:'Открыть официальный WhatsApp для подтверждения',return:'Отправьте сообщение с кодом в WhatsApp, вернитесь сюда, проверьте связь и нажмите WhatsApp ещё раз.'},en:{verified:'WhatsApp verified',open:'Open official WhatsApp to verify',return:'Send the code in WhatsApp, return here, check the connection and select WhatsApp again.'},es:{verified:'WhatsApp verificado',open:'Abrir WhatsApp oficial para verificar',return:'Envía el código en WhatsApp, vuelve aquí, comprueba la conexión y selecciona WhatsApp otra vez.'}}[lang]
 const drawingActions=<section className={styles.review} data-express-analysis-drawing-messengers>
  <h3>{drawing.title}</h3><p>{EXPRESS_ANALYSIS_COPY[lang].drawing}</p><p>{drawing.help}</p>
  <div className={styles.mediaActions}>
   {(!selectedChannel||selectedChannel==='telegram')&&<a data-analysis-drawing-channel="telegram" href={drawingLinks.telegram} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Telegram</a>}
   {(!selectedChannel||selectedChannel==='whatsapp')&&<a data-analysis-drawing-channel="whatsapp" href={drawingLinks.whatsapp} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">WhatsApp</a>}
  </div><p>{drawing.pending}</p>
  {view?.receipt&&<div data-express-analysis-drawing-receipt>
   <p>{({ru:'Отправьте каждое изображение в выбранном чате с точной подписью ниже. Так вы разрешаете приватное сохранение для личного анализа; сохраняется первое изображение каждого вида. Срок хранения копии — до 31 дня от заявки.',en:'Send each image in your chosen chat with the exact caption below. This authorizes a private copy for your review; the first image of each kind is kept, for up to 31 days from the request.',es:'Envía cada imagen en el chat elegido con el pie exacto indicado. Así autorizas una copia privada para tu revisión; se conserva la primera de cada tipo hasta 31 días desde la solicitud.'})[lang]}</p>
   {[['drawing','DRAWING',t.drawing],['portrait','PORTRAIT',t.portrait]].map(([kind,code,label])=>{
    const recorded=view[kind+'Recorded'],archived=view[kind+'Archived']
    return <div key={kind}><p><strong>{label}</strong> — <code>{view.receipt.referenceCode} {code}</code></p>
     <p role="status">{archived===true?({ru:'Изображение сохранено в защищённом хранилище.',en:'Image saved in private storage.',es:'Imagen guardada en almacenamiento privado.'})[lang]:recorded===true?({ru:'Получено в CRM. Приватная копия пока не подтверждена.',en:'Received in CRM. A private copy is not confirmed yet.',es:'Recibida en CRM. La copia privada aún no está confirmada.'})[lang]:recorded===false?({ru:'Ожидаем изображение из выбранного чата.',en:'Waiting for the image in your chosen chat.',es:'Esperamos la imagen en el chat elegido.'})[lang]:({ru:'Автоматическое подтверждение пока недоступно.',en:'Automatic confirmation is not available yet.',es:'La confirmación automática aún no está disponible.'})[lang]}</p>
    </div>
   })}
  </div>}
 </section>
 return <section className={styles.panel} lang={lang} data-express-analysis-submission>
  {protocol&&showCompletion&&<ExpressAnalysisProtocolReadyDialog protocol={protocol} revision={revision} accountId={accountId} onDismiss={()=>setShowCompletion(false)}/>}
  <header><h2>{t.title}</h2><p>{protocol?t.saved:t.loading}</p></header>
  {audioPath&&<audio key={audioPath} ref={audioRef} src={audioPath} preload="none" onPlaying={()=>setSpeaking(true)} onPause={()=>setSpeaking(false)} onEnded={()=>setSpeaking(false)} onError={()=>{setAudioError(true);setSpeaking(false)}}/>}
  {protocol&&<button type="button" data-express-analysis-specialist onClick={openSpecialist}>{specialist.title}</button>}
  {protocol&&<button type="button" className={styles.fallback} onClick={()=>setShowCompletion(true)}>{({ru:'Получить протокол сессии',en:'Get session protocol',es:'Recibir protocolo de sesión'})[lang]}</button>}
  {protocol&&<details><summary>{t.preview}</summary>{COACHING_FIELDS.filter(f=>protocol.answers[f.id]).map(f=><div key={f.id}><strong>{f.label[lang]}</strong><p>{protocol.answers[f.id]}</p></div>)}
   <details><summary>{t.noTranscript}</summary>{protocol.turns.map(turn=><p key={turn.id}><b>{turn.role==='client'?({ru:'Вы',en:'You',es:'Tú'})[lang]:({ru:'Коуч',en:'Coach',es:'Coach'})[lang]}: </b>{turn.text}</p>)}</details></details>}
  {!view?<p role="status">{t.loading}</p>:view.receipt?<section className={styles.review} data-express-analysis-receipt>
   <h3>{view.receipt.referenceCode}</h3><p>{t.received}</p><p>{view.reportReady?t.report:t.waiting}</p>
   {selectedChannel==='telegram'&&<div data-analysis-client-notice={view.clientNotice||'pending'}>
    <p role="status">{({ru:{accepted:'Telegram принял уведомление со ссылкой на протокол. Прочтение не подтверждено.',claimed:'Отправка уведомления начата. Получение не подтверждено.',pending:'Автоматическая отправка ожидает подтверждённого Telegram и согласия на уведомления об отчётах.',unconfirmed:'Результат отправки не подтверждён. Откройте сохранённый протокол.',suppressed:'Уведомление не отправлено: разрешение или связь изменились.',unavailable:'Автоматическое уведомление пока недоступно.'},en:{accepted:'Telegram accepted the protocol link notice. Reading is not confirmed.',claimed:'Notification attempt started. Receipt is not confirmed.',pending:'Automatic notification requires verified Telegram and report-notice consent.',unconfirmed:'Notification outcome is unknown. Open your saved protocol.',suppressed:'Notification was not sent because permission or the link changed.',unavailable:'Automatic notification is not available yet.'},es:{accepted:'Telegram aceptó el aviso con el enlace. No se confirma la lectura.',claimed:'Se inició el envío. La recepción no está confirmada.',pending:'El aviso automático requiere Telegram verificado y consentimiento para informes.',unconfirmed:'El resultado no está confirmado. Abre tu protocolo guardado.',suppressed:'El aviso no se envió porque cambió el permiso o el enlace.',unavailable:'El aviso automático aún no está disponible.'}})[lang][view.clientNotice||'pending']}</p>
    {view.clientNotice==='pending'&&<button type="button" disabled={busy} onClick={()=>void action(async()=>{await appFetch(ROOT,{action:'deliver',attemptId},'POST',{accountId});await refresh()})}>{({ru:'Отправить уведомление',en:'Send notification',es:'Enviar aviso'})[lang]}</button>}
   </div>}
   <a href={specialistMessengerUrl(selectedChannel,view.receipt.referenceCode)||undefined} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{selectedChannel==='whatsapp'?channelCopy.whatsapp:channelCopy.telegram}</a>
   <Link href={'/'+lang+'/app/reports'}>{view.reportReady?t.report:t.cabinet}</Link>
   <Link href={'/'+lang+'/app/daybook'}>{t.daybook}</Link><Link href={'/'+lang+'/app/messages'}>{t.messages}</Link>
  </section>:null}
  {showSpecialist&&protocol&&<dialog ref={specialistDialog} className={styles.specialistDialog} data-express-analysis-specialist-dialog aria-labelledby="analysis-specialist-title" onCancel={e=>{e.preventDefault();closeSpecialist()}}>
   <div className={styles.specialistPortrait}><MyCoachMotionMedia personaId={protocol.personaId} context="session" phase={speaking?'speaking':'idle'}/></div>
   <h2 id="analysis-specialist-title">{specialist.heading}</h2>
   {audioPath&&!audioError&&<button type="button" className={styles.fallback} onClick={()=>void playSpecialist()}>{speaking?specialist.pause:specialist.listen}</button>}
   {(!audioPath||audioError)&&<small role="status">{specialist.audioUnavailable}</small>}
   <p>{specialist.intro}</p>
   {!view?<p role="status">{t.loading}</p>:view.receipt?<><p role="status">{specialist.sent}</p><a className={styles.specialistChannel} data-channel={selectedChannel} href={specialistMessengerUrl(selectedChannel,view.receipt.referenceCode)||undefined} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{selectedChannel==='whatsapp'?specialist.whatsapp:specialist.telegram}</a></>:!view.ready?<><p role="status">{t.unavailable}</p><button type="button" disabled>{specialist.telegram}</button><button type="button" disabled>{specialist.whatsapp}</button></>:<section className={styles.review}>
   <div className={styles.consent}>
    {waVerified&&<strong role="status">{verifiedWaCopy.verified}</strong>}
    {waLink&&consent&&waAvailable&&<><a href={waLink} referrerPolicy="no-referrer" rel="noopener noreferrer" target="_blank">{verifiedWaCopy.open}</a><p>{waAccount?.linked===true?waConsentHelp:verifiedWaCopy.return}</p></>}
    {view.messengerVerified?<strong role="status">{t.telegram}</strong>:<>
     <p>{t.verifyHelp}</p>
     {link&&<a href={link} referrerPolicy="no-referrer" rel="noopener noreferrer" target="_blank">{t.open}</a>}
     {notification?.crmLinked&&<a href="https://t.me/holistichouse_bot" target="_blank" rel="noopener noreferrer">{t.open}</a>}
     <p>{channelCopy.return}</p></>}
    <label><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>{specialist.consent}</label>
   </div>
   <div className={styles.specialistActions} data-express-analysis-channel-picker>
    <button type="button" className={styles.specialistChannel} data-channel="telegram" disabled={busy||!consent||!protocol||(!view.messengerVerified&&!notification?.verificationAvailable)} onClick={()=>void (view.messengerVerified?submit():connect())}>{specialist.telegram}</button>
    {waAvailable?<button type="button" className={styles.specialistChannel} data-channel="whatsapp" disabled={busy||!consent||!protocol||(!waVerified&&waAccount?.available!==true)} onClick={()=>void (waVerified?submit('whatsapp'):connectWhatsApp())}>{specialist.whatsapp}</button>:<button type="button" className={styles.specialistChannel} data-channel="whatsapp" aria-describedby="express-analysis-whatsapp-unavailable" disabled>{specialist.whatsapp}</button>}
   </div>
   {!waAvailable&&<p id="express-analysis-whatsapp-unavailable" role="status">{specialist.unavailable}</p>}
   <button type="button" className={styles.fallback} disabled={busy} onClick={()=>void action(()=>refresh())}>{busy?t.busy:t.verify}</button>
  </section>}
   {error&&<p role="alert">{t.error}</p>}
   <button type="button" className={styles.fallback} disabled={busy} onClick={closeSpecialist}>{specialist.close}</button>
  </dialog>}
  {protocol&&view?.receipt&&drawingActions}
  {error&&!showSpecialist&&<p role="alert">{t.error}</p>}<p>{drawing.note}</p>
 </section>
}
