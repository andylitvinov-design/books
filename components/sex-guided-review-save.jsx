'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {createJournalSaver} from '@/lib/app/daybook-journal-save.mjs'
import {localJournalDay} from '@/lib/app/daybook-journal-contract.mjs'
import {progressJournalDraft} from '@/lib/app/personal-progress-events.mjs'
import {sexGuidedReviewEvent,sexGuidedNextLesson} from '@/lib/coaching/sex-coaching-reviewed-progress.mjs'
import {sexGuidedHref} from '@/lib/coaching/sex-coaching-guided-catalog.mjs'
import styles from './public-coaching-discovery.module.css'

const copy={
 en:{title:'Keep a private record (optional)',local:'Your reflection answers stay in this tab. You may save a self-reported completion and optionally the paired ratings to your encrypted personal journal. Nothing is shared with AI, a coach or a partner.',account:'Check my signed-in account',checking:'Checking account…',login:'Sign in in a separate tab, then return and check the account again.',loginLink:'Open my cabinet',confirm:'I am 18+ and agree to keep this self-report in my private journal.',ratings:'Also keep the paired 0–10 ratings shown above',save:'Confirm and save to journal',saving:'Saving…',retry:'Retry the same reviewed record',saved:'Saved and read back from your private journal.',error:'Save not confirmed. Retry the same record, or leave the page without making a new one.',changed:'Account changed or unavailable. Nothing will be sent to another account automatically.',journal:'Open my private journal',next:'Next individual lesson',notCredit:'This self-report is not verified course credit or a clinical assessment.'},
 ru:{title:'Сохранить личный результат (по желанию)',local:'Ответы для размышления остаются в этой вкладке. Вы можете сохранить факт самостоятельного прохождения и, отдельно, парные оценки в зашифрованном личном дневнике. Они не передаются AI, коучу или партнёру.',account:'Проверить вход в мой кабинет',checking:'Проверяем аккаунт…',login:'Войдите в кабинет в отдельной вкладке, затем вернитесь сюда и проверьте вход снова.',loginLink:'Открыть мой кабинет',confirm:'Мне 18+, и я согласен(на) сохранить этот самоотчёт в личном дневнике.',ratings:'Сохранить также показанные выше парные оценки 0–10',save:'Подтвердить и сохранить в дневник',saving:'Сохраняем…',retry:'Повторить сохранение этой записи',saved:'Сохранено и проверено чтением из личного дневника.',error:'Сохранение не подтверждено. Повторите ту же запись или выйдите, не создавая новую.',changed:'Аккаунт изменился или недоступен. В другой аккаунт автоматически ничего не отправляется.',journal:'Открыть личный дневник',next:'Следующее самостоятельное занятие',notCredit:'Это самоотчёт, а не подтверждённое прохождение курса или клиническая оценка.'},
 es:{title:'Guardar un resultado privado (opcional)',local:'Tus respuestas de reflexión se quedan en esta pestaña. Puedes guardar un autoinforme de finalización y, opcionalmente, las valoraciones pareadas en tu diario personal cifrado. No se comparte con IA, coach ni pareja.',account:'Comprobar mi cuenta',checking:'Comprobando cuenta…',login:'Inicia sesión en otra pestaña, vuelve aquí y comprueba la cuenta de nuevo.',loginLink:'Abrir mi cuenta',confirm:'Tengo 18 años o más y acepto guardar este autoinforme en mi diario privado.',ratings:'Guardar también las valoraciones pareadas de 0–10 mostradas arriba',save:'Confirmar y guardar en el diario',saving:'Guardando…',retry:'Reintentar el mismo registro',saved:'Guardado y verificado en tu diario privado.',error:'Guardado sin confirmar. Reintenta el mismo registro o sal sin crear otro.',changed:'Cuenta cambiada o no disponible. No se enviará nada a otra cuenta automáticamente.',journal:'Abrir mi diario privado',next:'Siguiente sesión individual',notCredit:'Este autoinforme no certifica el curso ni es una evaluación clínica.'}
}
export default function SexGuidedReviewSave({sessionId,answers,adultConfirmed,locale='en',hasPairs=false}){
 const lang=copy[locale]?locale:'en',t=copy[lang],next=sexGuidedNextLesson(sessionId)
 const [state,setState]=useState('idle'),[confirmed,setConfirmed]=useState(false),[include,setInclude]=useState(false)
 const context=useRef(null),pending=useRef(null),busy=useRef(false),mounted=useRef(true),epoch=useRef(0)
 function clear(){
  epoch.current++;context.current?.controller.abort();context.current?.saver.discard()
  context.current=null;pending.current=null;busy.current=false
 }
 useEffect(()=>{
  mounted.current=true
  const hide=()=>{clear();setState('idle');setConfirmed(false);setInclude(false)}
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')hide()}}catch{}
  window.addEventListener('pagehide',hide)
  return()=>{mounted.current=false;clear();channel?.close();window.removeEventListener('pagehide',hide)}
 },[])
 async function checkAccount(){
  if(busy.current||pending.current)return
  clear();const token=epoch.current
  busy.current=true;setConfirmed(false);setInclude(false);setState('checking')
  try{
   const boot=await appFetch('bootstrap?view=portrait',undefined,'GET')
   if(!mounted.current||epoch.current!==token)return
   if(boot.account.onboardingState!=='active'){setState('login');return}
   const accountId=boot.account.id,controller=new AbortController()
   context.current={accountId,controller,saver:createJournalSaver((path,body,method,opts)=>appFetch(path,body,method,{...opts,signal:controller.signal}),accountId)}
   setState('ready')
  }catch(error){if(mounted.current&&epoch.current===token)setState(error.status===401?'login':'changed')}
  finally{if(epoch.current===token)busy.current=false}
 }
 async function save(){
  const ctx=context.current,token=epoch.current
  if(!ctx||busy.current||(!confirmed&&!pending.current)||adultConfirmed!==true)return
  busy.current=true;setState('saving')
  try{
   if(!pending.current){
    const event=sexGuidedReviewEvent(sessionId,answers,{adultConfirmed,storageConsent:confirmed,includeMeasurements:include})
    if(!event)throw Error('SEX_GUIDED_REVIEW_INVALID')
    const timezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
    pending.current=progressJournalDraft(event,{id:crypto.randomUUID(),locale:lang,timezone,localDay:localJournalDay(new Date().toISOString(),timezone)})
   }
   await ctx.saver.save(pending.current)
   if(mounted.current&&epoch.current===token&&context.current===ctx){pending.current=null;setState('saved')}
  }catch(error){
   if(mounted.current&&epoch.current===token&&context.current===ctx){
    // Never retry a previous account's record in a newly signed-in account.
    if(error.status===401||error.code==='ACCOUNT_CHANGED'){clear();setConfirmed(false);setInclude(false);setState('changed')}
    else setState('error')
   }
  }finally{if(epoch.current===token)busy.current=false}
 }
 const locked=state==='saving'||state==='error'||state==='saved'
 return <section className={styles.summary} data-sex-guided-private-review>
  <h2>{t.title}</h2><p>{t.local}</p><p className={styles.hint}>{t.notCredit}</p>
  {['idle','login','changed','checking'].includes(state)&&<button type="button" className={styles.secondary} disabled={state==='checking'} onClick={()=>void checkAccount()}>{state==='checking'?t.checking:t.account}</button>}
  {state==='login'&&<><p>{t.login}</p><Link href={'/'+lang+'/app/portrait'} target="_blank" rel="noreferrer" prefetch={false}>{t.loginLink}</Link></>}
  {state==='changed'&&<p role="alert">{t.changed}</p>}
  {['ready','saving','error'].includes(state)&&<>
   <label><input type="checkbox" checked={confirmed} disabled={locked} onChange={e=>setConfirmed(e.target.checked)}/>{t.confirm}</label>
   {hasPairs&&<label><input type="checkbox" checked={include} disabled={locked} onChange={e=>setInclude(e.target.checked)}/>{t.ratings}</label>}
   <button type="button" className={styles.primary} disabled={state==='saving'||(!confirmed&&state!=='error')} onClick={()=>void save()}>{state==='saving'?t.saving:state==='error'?t.retry:t.save}</button>
   {state==='error'&&<p role="alert">{t.error}</p>}
  </>}
  {state==='saved'&&<><p role="status">{t.saved}</p><Link href={'/'+lang+'/app/daybook?tab=journal'} prefetch={false}>{t.journal}</Link></>}
  {next&&state!=='saving'&&state!=='error'&&<Link href={sexGuidedHref(lang,next.id)} prefetch={false}>{t.next} · {next.title[lang]}</Link>}
 </section>
}
