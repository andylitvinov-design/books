'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {prepareFreeExpressPhoto} from '@/lib/practitioners/free-express-photo-client'
import {MESSENGER_CONTACT_NOTICE_VERSION,CRM_ACCOUNT_LINK_NOTICE_VERSION} from '@/lib/app/messenger-notification-policy'
import {readAnalysisJournal} from '@/lib/coaching/express-analysis-voice.mjs'
import {COACHING_FIELDS} from '@/lib/coaching/intake-model.js'
import styles from './express-analysis-voice-panel.module.css'

const COPY={
 ru:{title:'Спасибо за наш разговор!',saved:'Ваш протокол сохранён в личном кабинете.',request:'Бесплатный личный анализ от Андрея',name:'Имя (по желанию)',city:'Страна и город (по желанию)',share:'Я согласен передать подтверждённые ответы Андрею для одного личного разбора. Это не запись на консультацию и не подписка на рассылки.',transcript:'Также передать весь распознанный диалог, включая нераспределённые реплики.',preview:'Посмотреть протокол',connect:'Подключить Telegram',link:'Связать подтверждённый Telegram с CRM',open:'Открыть официальный Telegram',verify:'Проверить связь',verifyHelp:'Подтвердите Telegram в официальном боте и вернитесь сюда. Если связь уже подтверждена, откройте личный чат Holistic House и напишите нейтральное сообщение. Номер телефона или открытие ссылки не подтверждают контакт.',wa:'WhatsApp — передача этой заявки пока недоступна',telegram:'Telegram подтверждён',send:'Отправить заявку Андрею',received:'Заявка сохранена в кабинете специалиста и в вашем кабинете.',waiting:'Ожидается личный письменный анализ специалиста.',report:'Открыть готовый отчёт',cabinet:'Мои отчёты',daybook:'Мой протокол в Daybook',messages:'Защищённые сообщения',media:'Дополнительные материалы',drawing:'Рисунок «Я — Цель — Проблема»',portrait:'Личная фотография (по желанию)',draw:'На листе бумаги нарисуйте себя, цель и препятствие так, как вы это чувствуете. Можно использовать простые круги и символы. Сфотографируйте лист.',imageConsent:'Я согласен передать выбранное изображение Андрею для личного разбора. Оно не публикуется.',upload:'Загрузить приватно',remove:'Удалить',download:'Скачать',uploaded:'Изображение сохранено',mediaOff:'Защищённая загрузка изображений пока недоступна. Оставьте фото у себя.',unavailable:'Отправка пока недоступна. Протокол сохранён; вы сможете вернуться к заявке.',error:'Не удалось подтвердить действие. Протокол сохранён. Повторите проверку.',loading:'Проверяем сохранение…',busy:'Сохраняем…',notice:'Личные ответы и фотографии остаются в защищённом кабинете. Внешние уведомления не содержат протокол. Доставка уведомления на устройство не гарантируется.',noTranscript:'Распознанные реплики',confirmDelete:'Удалить это изображение из заявки?'},
 en:{title:'Thank you for our conversation!',saved:'Your protocol is saved in your private account.',request:'Free personal written review from Andrey',name:'Name (optional)',city:'Country and city (optional)',share:'I agree to share the reviewed answers with Andrey for one personal review. This is not a booking or marketing subscription.',transcript:'Also share the complete recognized conversation, including unassigned turns.',preview:'Read your protocol',connect:'Connect Telegram',link:'Link verified Telegram with CRM',open:'Open official Telegram',verify:'Check connection',verifyHelp:'Verify Telegram in the official bot and return here. If already linked, open your private Holistic House chat and send a neutral message. A phone number or link click is not verification.',wa:'WhatsApp — submitting this request is not available yet',telegram:'Telegram verified',send:'Submit your request to Andrey',received:'The request is saved in the practitioner’s account and yours.',waiting:'Waiting for the practitioner’s personal written review.',report:'Open your completed report',cabinet:'My reports',daybook:'My protocol in Daybook',messages:'Private messages',media:'Additional materials',drawing:'ME — GOAL — PROBLEM drawing',portrait:'Personal photo (optional)',draw:'Draw yourself, your goal and what gets in the way. Simple circles or symbols are enough. Photograph the whole sheet.',imageConsent:'I agree to share the selected image privately with Andrey for this review. It will not be published.',upload:'Upload privately',remove:'Remove',download:'Download',uploaded:'Image saved',mediaOff:'Protected image upload is not available yet. Keep the photo on your device.',unavailable:'Submission is not available yet. Your protocol is saved; you can return to the request.',error:'Could not confirm the action. Your protocol is saved. Please retry.',loading:'Checking saved records…',busy:'Saving…',notice:'Personal answers and photos stay in the protected account. External notices do not contain the protocol. Device delivery is not guaranteed.',noTranscript:'Recognized turns',confirmDelete:'Remove this image from the request?'},
 es:{title:'¡Gracias por la conversación!',saved:'Tu protocolo está guardado en tu cuenta privada.',request:'Revisión personal escrita gratuita de Andrey',name:'Nombre (opcional)',city:'País y ciudad (opcional)',share:'Acepto compartir las respuestas revisadas con Andrey para una revisión personal. No es una cita ni una suscripción comercial.',transcript:'Compartir también todo el diálogo reconocido, incluidas las intervenciones sin asignar.',preview:'Leer el protocolo',connect:'Conectar Telegram',link:'Vincular Telegram verificado con CRM',open:'Abrir Telegram oficial',verify:'Comprobar conexión',verifyHelp:'Verifica Telegram en el bot oficial y regresa aquí. Si ya está vinculado, envía un mensaje neutro en el chat privado de Holistic House. Abrir un enlace no verifica el contacto.',wa:'WhatsApp — el envío de esta solicitud aún no está disponible',telegram:'Telegram verificado',send:'Enviar solicitud a Andrey',received:'La solicitud está guardada en ambas cuentas privadas.',waiting:'Pendiente de la revisión escrita del profesional.',report:'Abrir el informe listo',cabinet:'Mis informes',daybook:'Mi protocolo en Daybook',messages:'Mensajes privados',media:'Materiales adicionales',drawing:'Dibujo YO — META — PROBLEMA',portrait:'Foto personal (opcional)',draw:'Dibuja tu persona, tu meta y el obstáculo. Puedes usar círculos o símbolos. Fotografía toda la hoja.',imageConsent:'Acepto compartir esta imagen con Andrey en privado. No se publicará.',upload:'Subir en privado',remove:'Eliminar',download:'Descargar',uploaded:'Imagen guardada',mediaOff:'La carga protegida aún no está disponible. Conserva la foto en tu dispositivo.',unavailable:'El envío aún no está disponible. Tu protocolo está guardado.',error:'No se pudo confirmar la acción. Tu protocolo está guardado. Reintenta.',loading:'Comprobando datos guardados…',busy:'Guardando…',notice:'Los datos personales quedan en la cuenta protegida. Los avisos externos no incluyen el protocolo. No se garantiza la entrega al dispositivo.',noTranscript:'Intervenciones reconocidas',confirmDelete:'¿Eliminar esta imagen de la solicitud?'}
}
const ROOT='my-coach/express-analysis-submission'
const TELEGRAM_CHAT='https://t.me/holistichouse_bot'
const CHANNEL_COPY={ru:{telegram:'Продолжить в Telegram',whatsapp:'Продолжить в WhatsApp',disabled:'WhatsApp пока не подключён к этой заявке.',return:'После подтверждения контакта вернитесь сюда, проверьте связь и нажмите Telegram ещё раз.'},en:{telegram:'Continue in Telegram',whatsapp:'Continue in WhatsApp',disabled:'WhatsApp is not connected to this request yet.',return:'After verifying your contact, return here, check the connection and select Telegram again.'},es:{telegram:'Continuar en Telegram',whatsapp:'Continuar en WhatsApp',disabled:'WhatsApp todavía no está conectado a esta solicitud.',return:'Después de verificar el contacto, vuelve aquí, comprueba la conexión y selecciona Telegram otra vez.'}}
const receiptValid=(v,locale)=>v?.schema==='HH_ANALYSIS_SUBMISSION_V1'&&typeof v.ready==='boolean'&&typeof v.messengerVerified==='boolean'&&
 (v.receipt===null||v.receipt?.saved===true&&v.receipt.locale===locale&&/^HH-[A-F0-9]{12}$/.test(v.receipt.referenceCode))
const safeTelegramUrl=v=>typeof v==='string'&&/^https:\/\/t\.me\/[A-Za-z][A-Za-z0-9_]{4,31}\?start=[A-Za-z0-9_-]{32}$/.test(v)
export default function ExpressAnalysisSubmissionPanel({locale='en',attemptId,revision,accountId}){
 const lang=COPY[locale]?locale:'en',t=COPY[lang],channelCopy=CHANNEL_COPY[lang],query='?attempt='+encodeURIComponent(attemptId)
 const [view,setView]=useState(null),[protocol,setProtocol]=useState(null),[notification,setNotification]=useState(null)
 const [name,setName]=useState(''),[city,setCity]=useState(''),[consent,setConsent]=useState(false),[transcript,setTranscript]=useState(false)
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[link,setLink]=useState('')
 const [media,setMedia]=useState(null),[selected,setSelected]=useState({}),[imageConsent,setImageConsent]=useState({})
 const lock=useRef(false),generation=useRef(0)
 const refresh=useCallback(async signal=>{
  const stamp=generation.current
  const next=await appFetch(ROOT+query,undefined,'GET',{accountId,signal})
  if(!receiptValid(next,lang))throw Error('ANALYSIS_RECEIPT_INVALID')
  if(signal?.aborted||generation.current!==stamp)return
  setView(next)
  if(!next.receipt&&next.ready&&!next.messengerVerified){
   try{const state=await appFetch('notification-channels',undefined,'GET',{accountId,signal});if(!signal?.aborted&&generation.current===stamp)setNotification(state)}catch{}
  }
  if(next.receipt&&next.mediaEnabled){
   try{
    const flags=await appFetch(ROOT+'/media'+query,undefined,'GET',{accountId,signal})
    if(!signal?.aborted&&generation.current===stamp)setMedia({drawing:flags.drawing===true,portrait:flags.portrait===true})
   }catch{if(!signal?.aborted&&generation.current===stamp)setMedia(null)}
  }
 },[accountId,query,lang])
 useEffect(()=>{
  const ctl=new AbortController();generation.current++
  const stamp=generation.current
  setView(null);setProtocol(null);setError(false)
  appFetch('daybook-journal?id='+encodeURIComponent(attemptId),undefined,'GET',{accountId,signal:ctl.signal}).then(result=>{
   const r=readAnalysisJournal(result.entry,{id:attemptId,locale:lang})
   if(!r||r.revision!==revision||r.protocol.status!=='reviewed')throw Error('ANALYSIS_PROTOCOL_CHANGED')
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
 async function submit(){
  if(!consent||!view?.ready||!view.messengerVerified||!protocol||view.receipt)return
  await action(async stamp=>{
   const next=await appFetch(ROOT,{attemptId,revision,name,city,shareConfirmed:true,includeTranscript:transcript},'POST',{accountId})
   if(!receiptValid(next,lang)||!next.receipt)throw Error('ANALYSIS_RECEIPT_INVALID')
   if(stamp===generation.current){setView(next);await refresh()}
  })
 }
 async function upload(kind){
  if(!view?.receipt||!imageConsent[kind]||!selected[kind])return
  await action(async stamp=>{
   const file=await prepareFreeExpressPhoto(selected[kind])
   const data=new FormData();data.set('kind',kind);data.set('photo',file);data.set('consent','yes')
   const res=await fetch('/api/app/'+ROOT+'/media'+query,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'X-HH-Account-ID':accountId},body:data})
   const result=await res.json().catch(()=>null)
   if(!res.ok||result?.uploaded!==true||result.kind!==kind)throw Error('MEDIA_UNCONFIRMED')
   if(stamp===generation.current){setSelected(old=>({...old,[kind]:null}));setImageConsent(old=>({...old,[kind]:false}));await refresh()}
  })
 }
 async function remove(kind){
  if(!view?.receipt||!media?.[kind]||!window.confirm(t.confirmDelete))return
  await action(async stamp=>{
   const result=await appFetch(ROOT+'/media'+query,{kind},'DELETE',{accountId})
   if(result?.removed!==true||result.kind!==kind)throw Error('MEDIA_UNCONFIRMED')
   if(stamp===generation.current)await refresh()
  })
 }
 async function download(kind){
  await action(async()=>{
   const res=await fetch('/api/app/'+ROOT+'/media'+query+'&kind='+kind,{credentials:'same-origin',cache:'no-store',headers:{'X-HH-Account-ID':accountId}})
   if(!res.ok||res.headers.get('content-type')?.split(';')[0]!=='image/jpeg')throw Error('MEDIA_UNCONFIRMED')
   const url=URL.createObjectURL(await res.blob()),a=document.createElement('a');a.href=url;a.download=kind+'.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  })
 }
 return <section className={styles.panel} lang={lang} data-express-analysis-submission>
  <header><h2>{t.title}</h2><p>{t.saved}</p><h3>{t.request}</h3></header>
  {protocol&&<details><summary>{t.preview}</summary>{COACHING_FIELDS.filter(f=>protocol.answers[f.id]).map(f=><div key={f.id}><strong>{f.label[lang]}</strong><p>{protocol.answers[f.id]}</p></div>)}
   <details><summary>{t.noTranscript}</summary>{protocol.turns.map(turn=><p key={turn.id}><b>{turn.role==='client'?({ru:'Вы',en:'You',es:'Tú'})[lang]:({ru:'Коуч',en:'Coach',es:'Coach'})[lang]}: </b>{turn.text}</p>)}</details></details>}
  {!view?<p role="status">{t.loading}</p>:view.receipt?<section className={styles.review} data-express-analysis-receipt>
   <h3>{view.receipt.referenceCode}</h3><p>{t.received}</p><p>{view.reportReady?t.report:t.waiting}</p>
   <a href={TELEGRAM_CHAT} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{channelCopy.telegram}</a>
   <Link href={'/'+lang+'/app/reports'}>{view.reportReady?t.report:t.cabinet}</Link>
   <Link href={'/'+lang+'/app/daybook'}>{t.daybook}</Link><Link href={'/'+lang+'/app/messages'}>{t.messages}</Link>
   <h3>{t.media}</h3><p>{t.draw}</p>
   {view.mediaEnabled&&media?['drawing','portrait'].map(kind=><section key={kind} className={styles.attachment}>
    <strong>{t[kind]}</strong>
    {media[kind]?<><p role="status">{t.uploaded}</p><div className={styles.mediaActions}><button type="button" disabled={busy} onClick={()=>void download(kind)}>{t.download}</button><button type="button" disabled={busy} onClick={()=>void remove(kind)}>{t.remove}</button></div></>:<>
     <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" disabled={busy} aria-label={t[kind]} onChange={e=>{const file=e.target.files?.[0]||null;setSelected(old=>({...old,[kind]:file}));setImageConsent(old=>({...old,[kind]:false}))}}/>
     <label><input type="checkbox" checked={Boolean(imageConsent[kind])} disabled={busy||!selected[kind]} onChange={e=>setImageConsent(old=>({...old,[kind]:e.target.checked}))}/>{t.imageConsent}</label>
     <button type="button" disabled={busy||!selected[kind]||!imageConsent[kind]} onClick={()=>void upload(kind)}>{t.upload}</button></>}
    </section>):<p>{t.mediaOff}</p>}
  </section>:!view.ready?<p role="status">{t.unavailable}</p>:<section className={styles.review}>
   <div className={styles.consent}>
    {view.messengerVerified?<strong role="status">{t.telegram}</strong>:<>
     <p>{t.verifyHelp}</p>
     {link&&<a href={link} referrerPolicy="no-referrer" rel="noopener noreferrer" target="_blank">{t.open}</a>}
     {notification?.crmLinked&&<a href="https://t.me/holistichouse_bot" target="_blank" rel="noopener noreferrer">{t.open}</a>}
     <p>{channelCopy.return}</p></>}
    <label>{t.name}<input value={name} maxLength={120} autoComplete="name" disabled={busy} onChange={e=>setName(e.target.value)}/></label>
    <label>{t.city}<input value={city} maxLength={150} autoComplete="address-level2" disabled={busy} onChange={e=>setCity(e.target.value)}/></label>
    <label><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>{t.share}</label>
    <label><input type="checkbox" checked={transcript} disabled={busy||!consent} onChange={e=>setTranscript(e.target.checked)}/>{t.transcript}</label>
   </div>
   <div className={styles.mediaActions} data-express-analysis-channel-picker>
    <button type="button" disabled={busy||!consent||!protocol||(!view.messengerVerified&&!notification?.verificationAvailable)} onClick={()=>void (view.messengerVerified?submit():connect())}>{channelCopy.telegram}</button>
    <button type="button" disabled aria-describedby="express-analysis-whatsapp-unavailable" className={styles.fallback}>{channelCopy.whatsapp}</button>
   </div>
   <p id="express-analysis-whatsapp-unavailable" role="status">{channelCopy.disabled}</p>
  </section>}
  <button type="button" className={styles.fallback} disabled={busy} onClick={()=>void action(()=>refresh())}>{busy?t.busy:t.verify}</button>
  {error&&<p role="alert">{t.error}</p>}<p>{t.notice}</p>
 </section>
}
