'use client'
import {useEffect,useRef,useState} from 'react'
import {packs,formats} from '@/lib/coaching/coach-video-commerce.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import styles from './coach-companion.module.css'
import {LockKeyhole} from 'lucide-react'
import payment from '../my-coach-payment-card.module.css'
const paymentCopy={ru:{subtitle:'Кредиты для персональных видео коуча',note:'Разовая покупка. Кредиты начисляются только после проверки платежа.'},en:{subtitle:'Credits for personal coach videos',note:'One-time purchase. Credits are added only after payment verification.'},es:{subtitle:'Créditos para vídeos personales del coach',note:'Compra única. Los créditos se añaden tras verificar el pago.'}}
const COPY={
 ru:{notReady:'Покупка пока недоступна',title:'Личные видео от коуча',balance:'Оплаченные кредиты',coming:'Платная генерация пока недоступна. Мы не принимаем оплату.',coach:'Коуч',format:'Формат',topic:'Тема',consent:'Разрешаю создать AI-видео из утверждённых медиа коуча. Без истории моих диалогов, тестов и личных данных.',order:'Заказать видео',buy:'Пополнить кредиты',refresh:'Обновить',play:'Открыть видео',error:'Действие не выполнено. Обновите статус перед повторным заказом.',insufficient:'Недостаточно оплаченных кредитов.',later:'Позже',resume:'Продолжить оплату',remove:'Удалить видео',confirmDelete:'Удалить это видео? Кредиты за готовый ролик не возвращаются.',formats:{reaction:'Эмоциональная реакция',support:'Видео поддержки',personal:'Личное обращение',practice:'Видеопрактика'},topics:{rest:'Отдых',courage:'Поддержка',celebrate:'Поздравление'},states:{submitting:'Отправляется',generating:'Создаётся',archiving:'Сохраняется',ready:'Видео готово',failed:'Не удалось — кредиты возвращены',unknown:'Заказ требует проверки — кредиты освобождены',pending:'Ожидает оплаты',checkout_ready:'Ожидает подтверждения',paid:'Кредиты начислены',refunded:'Платёж возвращён'},credits:'cr'},
 en:{notReady:'Purchase not available yet',title:'Personal coach videos',balance:'Purchased credits',coming:'Paid generation is not available yet. We are not accepting payment.',coach:'Coach',format:'Format',topic:'Topic',consent:'I agree to AI video creation from reviewed coach media. My conversations, tests and personal data are not included.',order:'Order video',buy:'Buy credits',refresh:'Refresh',play:'Open video',error:'Action not completed. Refresh the status before placing another order.',insufficient:'Not enough purchased credits.',later:'Later',resume:'Continue payment',remove:'Delete video',confirmDelete:'Delete this video? Credits for a delivered video are not refunded.',formats:{reaction:'Emotional reaction',support:'Support video',personal:'Personal message',practice:'Video practice'},topics:{rest:'Rest',courage:'Encouragement',celebrate:'Congratulations'},states:{submitting:'Submitting',generating:'Generating',archiving:'Saving',ready:'Video ready',failed:'Failed — credits returned',unknown:'Needs review — credits released',pending:'Awaiting payment',checkout_ready:'Awaiting confirmation',paid:'Credits added',refunded:'Payment reversed'},credits:'cr'},
 es:{notReady:'Compra aún no disponible',title:'Vídeos personales del coach',balance:'Créditos comprados',coming:'La generación de pago aún no está disponible. No aceptamos pagos.',coach:'Coach',format:'Formato',topic:'Tema',consent:'Acepto la creación de vídeo IA con medios revisados del coach. No se incluyen mis conversaciones, pruebas ni datos personales.',order:'Pedir vídeo',buy:'Comprar créditos',refresh:'Actualizar',play:'Abrir vídeo',error:'Acción no completada. Actualiza el estado antes de hacer otro pedido.',insufficient:'Créditos comprados insuficientes.',later:'Más adelante',resume:'Continuar pago',remove:'Eliminar vídeo',confirmDelete:'¿Eliminar este vídeo? Los créditos de un vídeo entregado no se devuelven.',formats:{reaction:'Reacción emocional',support:'Vídeo de apoyo',personal:'Mensaje personal',practice:'Práctica en vídeo'},topics:{rest:'Descanso',courage:'Ánimo',celebrate:'Felicitación'},states:{submitting:'Enviando',generating:'Generando',archiving:'Guardando',ready:'Vídeo listo',failed:'Falló — créditos devueltos',unknown:'Requiere revisión — créditos liberados',pending:'Pago pendiente',checkout_ready:'Confirmación pendiente',paid:'Créditos añadidos',refunded:'Pago revertido'},credits:'cr'}
}
export default function CoachVideoOrders({accountId,locale='en',coachId=null}){
 const lang=Object.hasOwn(COPY,locale)?locale:'en',t=COPY[lang],payCopy=paymentCopy[lang]
 const [packChoice,setPackChoice]=useState('mini')
 const money=n=>new Intl.NumberFormat(lang,{style:'currency',currency:'CAD'}).format(n/100)
 const [data,setData]=useState(null),[coach,setCoach]=useState(coachId||'mira'),[format,setFormat]=useState('reaction'),[topic,setTopic]=useState('rest'),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[urls,setUrls]=useState({})
 const abort=useRef(null),operation=useRef(null),inFlight=useRef(false)
 const name=id=>localCoachText(getCoachPersona(id)?.name,lang)||id
 async function api(body,signal){
  const response=await fetch('/api/app/my-coach/video-orders',{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json','X-HH-Account-Id':accountId},...(body?{body:JSON.stringify(body)}:{})})
  const value=await response.json()
  if(!response.ok||value.accountId!==accountId)throw Error(value.error||'COACH_VIDEO_UNAVAILABLE')
  return value
 }
 useEffect(()=>{
  const controller=new AbortController();abort.current=controller
  api(null,controller.signal).then(v=>{if(!controller.signal.aborted)setData(v)}).catch(()=>{if(!controller.signal.aborted)setError(t.error)})
  return()=>controller.abort()
  // Account and locale changes remount this panel; no cross-account media URL.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[accountId,lang])
 useEffect(()=>{if(coachId){setCoach(coachId);setConsent(false)}},[coachId])
 async function act(body){
  if(inFlight.current)return
  inFlight.current=true;setBusy(true);setError('')
  const controller=new AbortController();abort.current?.abort();abort.current=controller
  try{
   const v=await api(body,controller.signal)
   if(controller.signal.aborted)return
   if(v.checkoutUrl){const u=new URL(v.checkoutUrl);if(u.protocol!=='https:'||!['square.link','checkout.square.site','sandbox.square.link','staging.square.link'].includes(u.hostname))throw Error('INVALID_CHECKOUT');window.location.assign(u.href);return}
   if(v.order?.url)setUrls(prev=>({...prev,[v.order.id]:v.order.url}))
   if(v.order?.status==='deleted')setUrls(prev=>{const next={...prev};delete next[v.order.id];return next})
   setData(await api(null,controller.signal))
   operation.current=null;setConsent(false)
  }catch(e){if(!controller.signal.aborted)setError(e.message==='VIDEO_CREDITS_INSUFFICIENT'?t.insufficient:t.error)}
  finally{inFlight.current=false;if(!controller.signal.aborted)setBusy(false)}
 }
 function send(action,extra){
  const fingerprint=JSON.stringify([action,extra])
  if(!operation.current||operation.current.fingerprint!==fingerprint)operation.current={fingerprint,id:crypto.randomUUID()}
  return act({action,operationId:operation.current.id,...extra})
 }
 if(!accountId)return null
 const available=(data?.pairs||[]).some(p=>p.coach===coach&&p.locale===lang&&p.format===format)
 const list=data?.orders||[]
 const checkoutReady=data?.enabled===true&&data?.checkoutReady===true
 const selectedPack=Object.hasOwn(packs,packChoice)?packs[packChoice]:null
 return <section className={styles.bubble} data-coach-video-orders>
  <strong>{t.title}</strong>
  <label>{t.coach}<select value={coach} disabled={busy} onChange={e=>{setCoach(e.target.value);setConsent(false)}}>
   {PUBLIC_COACH_PERSONA_IDS.map(id=><option key={id} value={id}>{name(id)}</option>)}
  </select></label>
  <label>{t.format}<select value={format} disabled={busy} onChange={e=>{setFormat(e.target.value);setConsent(false)}}>
   {Object.entries(formats).map(([id,f])=><option key={id} value={id} disabled={!f.mode}>{t.formats[id]} · {f.seconds}s · {f.credits} {t.credits}{!f.mode?' · '+t.later:''}</option>)}
  </select></label>
  <label>{t.topic}<select value={topic} disabled={busy} onChange={e=>{setTopic(e.target.value);setConsent(false)}}>{Object.entries(t.topics).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
  <label><span><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> {t.consent}</span></label>
  <button disabled={busy||!available||!consent||data.balance<formats[format].credits} onClick={()=>send('order',{coachId:coach,format,locale:lang,topic,consent:true})}>{t.order} · {formats[format].credits} {t.credits}</button>
  <section className={payment.paymentCard} data-coach-credit-purchase aria-label={t.buy}>
   <div className={payment.paymentHero}><LockKeyhole size={28} aria-hidden="true"/><h3>{t.buy}</h3><p>{payCopy.subtitle}</p></div>
   <p className={payment.paymentStatus}>{t.balance}: <strong>{data?data.balance:'—'}</strong></p>
   {checkoutReady&&<div className={payment.packChoices} role="group" aria-label={t.buy}>{Object.entries(packs).map(([id,p])=><button type="button" key={id} className={payment.packChoice} aria-pressed={packChoice===id} disabled={busy} onClick={()=>setPackChoice(id)}><strong>{p.credits} {t.credits}</strong><small>{money(p.cadMinor)}</small></button>)}</div>}
   <button type="button" className={payment.primary} disabled={busy||!checkoutReady||!selectedPack} onClick={()=>{if(checkoutReady&&selectedPack)void send('buy',{pack:packChoice,locale:lang})}}>{checkoutReady&&selectedPack?t.buy+' · '+money(selectedPack.cadMinor):t.notReady}</button>
   <p className={payment.paymentNote}>{checkoutReady?payCopy.note:data?.enabled?t.notReady:t.coming}</p>
  </section>
  {data?.purchases.map(p=><div key={p.id}><small>{p.credits} {t.credits} · {t.states[p.status]||p.status}</small>{['pending','checkout_ready'].includes(p.status)&&<button type="button" disabled={busy||!data?.checkoutReady} onClick={()=>act({action:'resume-pack',id:p.id})}>{t.resume}</button>}{p.status==='checkout_ready'&&<button disabled={busy} onClick={()=>act({action:'refresh-pack',id:p.id})}>{t.refresh}</button>}</div>)}
  {error&&<p role="alert">{error}</p>}
  <button disabled={busy} onClick={()=>act(null)}>{t.refresh}</button>
  <div className={styles.messages} aria-live="polite">{list.filter(o=>!coachId||o.coachId===coachId).map(o=><div className={styles.bubble} key={o.id}>
   <strong>{name(o.coachId)} · {t.formats[o.format]}</strong><small>{t.states[o.status]||o.status} · {o.credits} {t.credits}</small>
   {['generating','archiving','ready'].includes(o.status)&&<button disabled={busy} onClick={()=>act({action:'refresh-video',id:o.id})}>{o.status==='ready'?t.play:t.refresh}</button>}
   {o.status==='ready'&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm(t.confirmDelete))act({action:'delete-video',id:o.id})}}>{t.remove}</button>}
   {o.status==='ready'&&urls[o.id]&&<video controls playsInline preload="metadata" src={urls[o.id]} style={{maxWidth:'100%',borderRadius:12}}/>}
  </div>)}</div>
 </section>
}
