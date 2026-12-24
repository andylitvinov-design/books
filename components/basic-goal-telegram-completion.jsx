'use client'
import {useState,useRef} from 'react'
const copy={
 ru:{ready:'Протокол-отчёт по вашей сессии готов.',prompt:'Напишите в Telegram и получите протокол сессии.',pending:'Сохраните проверенный протокол, чтобы получить его в Telegram.',button:'Получить протокол в Telegram',save:'Сохранить и получить в Telegram',privacy:'Бот пришлёт защищённую ссылку на этот отчёт. Для просмотра войдите в тот же аккаунт; ответы и оценки не отправляются в чат.',busy:'Подготовка ссылки…',error:'Не удалось открыть Telegram. Отчёт остаётся в кабинете. Попробуйте ещё раз.',open:'Открыть Telegram и нажать Start'},
 en:{ready:'Your session report is ready.',prompt:'Message us on Telegram to receive your session report.',pending:'Save your reviewed protocol to receive it in Telegram.',button:'Get report in Telegram',save:'Save and get report in Telegram',privacy:'The bot sends a protected link to this report. Sign in to the same account; your answers and ratings are not sent to the chat.',busy:'Preparing link…',error:'Could not open Telegram. Your report remains in your account. Please try again.',open:'Open Telegram and press Start'},
 es:{ready:'Tu informe de sesión está listo.',prompt:'Escríbenos por Telegram para recibir tu informe.',pending:'Guarda el protocolo revisado para recibirlo en Telegram.',button:'Recibir informe en Telegram',save:'Guardar y recibir en Telegram',privacy:'El bot envía un enlace protegido a este informe. Entra en la misma cuenta; tus respuestas y valoraciones no se envían al chat.',busy:'Preparando enlace…',error:'No se pudo abrir Telegram. El informe queda en tu cuenta. Inténtalo de nuevo.',open:'Abrir Telegram y pulsar Start'}
}
function validStartUrl(raw){
 try{
  const u=new URL(raw)
  return u.origin==='https://t.me'&&/^\/[A-Za-z][A-Za-z0-9_]{1,28}bot$/i.test(u.pathname)&&!u.username&&!u.password&&!u.hash&&
   [...u.searchParams.keys()].length===1&&/^bc8_[A-Za-z0-9_-]{60}$/.test(u.searchParams.get('start')||'')?u.href:null
 }catch{return null}
}
export default function BasicGoalTelegramCompletion({locale,accountId,saved,saving,onSave,readSavedId}){
 const t=copy[locale]||copy.en
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[url,setUrl]=useState(null)
 const lock=useRef(false)
 async function requestReport(){
  if(lock.current||!accountId||saving)return
  lock.current=true;setBusy(true);setError(false);setUrl(null)
  try{
   // This explicit click consents to saving and requesting a private link.
   // Never report readiness before the existing archive acknowledges the save.
   if(!saved&&await onSave()!==true)return
   const id=readSavedId()
   if(!id)throw Error('REPORT_NOT_SAVED')
   const response=await fetch('/api/app/my-coach/protocol/telegram',{method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json','X-HH-Account-ID':accountId},body:JSON.stringify({id,consent:true})})
   const data=await response.json().catch(()=>null),link=response.ok&&validStartUrl(data?.url)
   if(!link)throw Error('REPORT_LINK_UNAVAILABLE')
   setUrl(link)
   window.location.assign(link)
  }catch{setError(true)}
  finally{lock.current=false;setBusy(false)}
 }
 return <section data-basic-goal-telegram-completion data-report-saved={saved?'true':'false'} style={{border:'1px solid #c6dcd0',borderRadius:12,padding:14,display:'grid',gap:8,overflowWrap:'anywhere'}}>
  <strong role="status">{saved?t.ready:t.pending}</strong>
  {saved&&<p style={{margin:0}}>{t.prompt}</p>}
  <small>{t.privacy}</small>
  <button type="button" disabled={busy||saving||!accountId} onClick={requestReport} style={{border:0,borderRadius:9,padding:'12px 14px',color:'#fff',background:'#247c9f',fontWeight:600}}>{busy?t.busy:saved?t.button:t.save}</button>
  {url&&<a href={url} rel="noreferrer">{t.open}</a>}
  {error&&<p role="alert" style={{margin:0}}>{t.error}</p>}
 </section>
}
