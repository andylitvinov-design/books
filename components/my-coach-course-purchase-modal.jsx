'use client'

import {useEffect,useId,useRef,useState} from 'react'
import Link from 'next/link'
import {ArrowRight,BookOpen,CalendarDays,Flower2,GraduationCap,ShoppingCart,X} from 'lucide-react'
import {coachCourseLaunchHref} from '@/lib/coach-course-launch.mjs'
import {getCoachProgramComparison} from '@/lib/coach-program-comparison.mjs'
import {coachCourseSessionSummary} from '@/lib/coaching/course-session-display.mjs'
import {coachCourseOffer} from '@/lib/commerce/course-cart.mjs'
import styles from './my-coach-course-purchase-modal.module.css'
import {paidCourseTextChoice} from '@/lib/coaching/scenario-modules/paid-course-entry.mjs'
import {readPaidCourseEntryView} from '@/lib/coaching/scenario-modules/paid-course-entry-client.mjs'
import {appFetch,getCabinetBootstrap} from '@/lib/app/client-fetch'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry-public.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '@/lib/coaching/public-persona-ids.mjs'
import MyCoachPaidEntryVoice from './my-coach-paid-entry-voice'
import {paidCourseEntryHref} from '@/lib/coaching/scenario-modules/paid-course-entry-route.mjs'
import MyCoachCourseFunding from './my-coach-course-funding'
import MyCoachCourseGateVoice from './my-coach-course-gate-voice'
import payment from './my-coach-payment-card.module.css'

const copy={
 en:{paid:'Paid course',planned:'Planned course price',price:'Course price',pay:'Pay for course',details:'Course details',closed:'Payment is not open yet.',close:'Close',course:'Course'},
 ru:{paid:'Платный курс',planned:'Плановая стоимость',price:'Стоимость курса',pay:'Оплатить курс',details:'Подробнее о курсе',closed:'Оплата пока недоступна.',close:'Закрыть',course:'Курс'},
 es:{paid:'Curso de pago',planned:'Precio previsto',price:'Precio del curso',pay:'Pagar el curso',details:'Detalles del curso',closed:'El pago aún no está disponible.',close:'Cerrar',course:'Curso'}
}

// A preview price is never a purchasable SKU. Free and unpriced courses
// retain their existing entry routes.
export function isPaidCoursePreview(course,lang){
 return Boolean(course&&(coachCourseOffer(course.id,lang)||(!course.available&&course.price&&course.price!==getCoachProgramComparison(lang).copy.free)))
}

const entryCopy={
 en:{intro:'Free course introduction',ask:'Would you like to start the session?',yes:'Yes, start',no:'Not now',start:'Discover the course for free',history:'Saved progress for this paid programme cannot yet be verified.',unavailable:'Course credit and access verification is not available yet. No payment has been made.'},
 ru:{intro:'Бесплатное знакомство с курсом',ask:'Хотели бы вы начать сессию?',yes:'Да, начать',no:'Не сейчас',start:'Познакомиться с курсом бесплатно',history:'Историю прохождения этой платной программы пока нельзя проверить.',unavailable:'Проверка доступа и кредитов к курсу пока недоступна. Списаний не было.'},
 es:{intro:'Presentación gratuita del curso',ask:'¿Quieres empezar la sesión?',yes:'Sí, empezar',no:'Ahora no',start:'Conocer el curso gratis',history:'Aún no se puede verificar el progreso guardado de este programa de pago.',unavailable:'La comprobación de créditos y acceso aún no está disponible. No se ha cobrado nada.'}
}
export function MyCoachPaidCourseIntroButton({course,lang='en',personaId,variant='standard',className}){
 const t=entryCopy[lang]||entryCopy.en,href=paidCourseEntryHref(lang,course.id,variant,personaId||'unassigned')
 return href?<Link href={href} prefetch={false} className={className||styles.details} data-paid-course-intro={course.id}>{t.start}</Link>:null
}
const dialogueCopy={
 en:{checking:'Checking course history…',fresh:'No saved attempt in this format.',active:'I found your saved session. Resume it or start again?',previous:'I found earlier records, but a resumable session in this format is not verified. Start a new introduction?',resume:'Resume saved session',restart:'Start again',author:'AI coach · authored text, not live voice',guest:'Free introduction · sign in to check your history',signin:'Sign in to check your course access.',login:'Open My House',access:'Checking access…',reply:'Your reply',send:'Send',clarify:'Choose one of the actions shown.',retry:'Check again',changed:'Your saved history changed. Review the current choice.',thanks:'Thank you. Before we start, I need to verify your access.'},
 ru:{checking:'Проверяем историю курса…',fresh:'В этом формате пока нет сохранённого прохождения.',active:'Вижу сохранённую сессию. Продолжим с того места или начнём заново?',previous:'Вижу материалы предыдущего прохождения. Продолжение в этом формате не подтверждено. Хотите познакомиться с курсом заново?',resume:'Продолжить сессию',restart:'Начать заново',author:'AI-коуч · авторский текст, не живой голос',guest:'Бесплатное знакомство · история доступна после входа',signin:'Войдите в кабинет, чтобы проверить доступ к курсу.',login:'Открыть Мой дом',access:'Проверяем доступ…',reply:'Ваш ответ',send:'Отправить',clarify:'Выберите одно из предложенных действий.',retry:'Проверить снова',changed:'Сохранённая история изменилась. Проверьте актуальный вариант.',thanks:'Хорошо. Прежде чем мы начнём, нужно проверить ваш доступ.'},
 es:{checking:'Comprobando el historial…',fresh:'No hay un intento guardado en este formato.',active:'Encontré tu sesión guardada. ¿Retomarla o empezar de nuevo?',previous:'Encontré registros anteriores, pero no una sesión reanudable verificada. ¿Empezar una nueva presentación?',resume:'Retomar sesión',restart:'Empezar de nuevo',author:'Coach de IA · texto editorial, no voz en directo',guest:'Presentación gratis · historial tras iniciar sesión',signin:'Inicia sesión para comprobar el acceso.',login:'Abrir Mi casa',access:'Comprobando acceso…',reply:'Tu respuesta',send:'Enviar',clarify:'Elige una de las acciones indicadas.',retry:'Volver a comprobar',changed:'Tu historial cambió. Revisa la opción actual.',thanks:'De acuerdo. Antes de empezar, necesito comprobar tu acceso.'}
}
export default function MyCoachCoursePurchaseModal({course,lang='en',personaId,variant='standard',onClose}){
 const ref=useRef(null),titleId=useId(),noticeId=useId(),t=copy[lang]||copy.en,e=entryCopy[lang]||entryCopy.en,d=dialogueCopy[lang]||dialogueCopy.en
 const selection=variant==='standard'&&course.id==='bright-mind-coaching'?'tao':variant
 const coachId=PUBLIC_COACH_PERSONA_IDS.includes(personaId)?personaId:'unassigned',persona=coachId==='unassigned'?null:getCoachPersona(coachId)
 const tradition=course.id==='bright-mind-coaching'?course.traditions?.find(m=>m.id===selection):null
 const title=tradition?.title||course.title,description=tradition?.description||course.description
 const [entry,setEntry]=useState({stage:'loading',history:'unavailable'})
 const [voiceAvailability,setVoiceAvailability]=useState('checking')
 const [accountId,setAccountId]=useState(null),[busy,setBusy]=useState(false),[draft,setDraft]=useState(''),[feedback,setFeedback]=useState(''),[lastChoice,setLastChoice]=useState('')
 const [retry,setRetry]=useState(0),run=useRef(null),locked=useRef(false),stopPaidVoice=useRef(null),fundingContinuity=useRef(null),navigated=useRef(null)
 const presenting=['presentation','history-choice'].includes(entry.stage),paid=['blocked','payment'].includes(entry.stage)
 const coachName=persona?localCoachText(persona.name,lang):'',approach=persona?localCoachText(persona.approach,lang):''
 const greeting=({ru:'Здравствуйте! Я',en:'Hello! I am',es:'¡Hola! Soy'})[lang]||'Hello! I am'
 const spokenText=entry.stage==='history-choice'?(entry.history==='active'?d.active:d.previous):[coachName?greeting+' '+coachName+'.':'',approach,description,e.ask].filter(Boolean).join(' ')
 const fundingLabel=({ru:'Пополнить счёт',en:'Top up your account',es:'Recargar saldo'})[lang]||'Top up your account'
 const voiceFallbackLabel=({ru:'Резервное озвучивание устройством (не голос коуча)',en:'Device speech fallback (not the coach voice)',es:'Voz del dispositivo (no es la voz del coach)'})[lang]
 const baseDetails=coachCourseLaunchHref(lang,course.id,personaId)
 const details=baseDetails&&selection!=='standard'?baseDetails+(baseDetails.includes('?')?'&':'?')+(course.id==='bright-mind-coaching'?'tradition':'variant')+'='+encodeURIComponent(selection):baseDetails
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal()},[])
 useEffect(()=>{
  const controller=new AbortController();run.current=controller;locked.current=false;fundingContinuity.current=null;navigated.current=null
  setEntry({stage:'loading',history:'unavailable'});setAccountId(null);setBusy(false);setDraft('');setFeedback('');setLastChoice('')
  void (async()=>{
   try{
    const boot=await getCabinetBootstrap('portrait',{refresh:true})
    if(controller.signal.aborted)return
    const id=boot.account.id
    const value=await appFetch('my-coach/paid-course-entry',{action:'prepare',programId:course.id,variant:selection,coachId,locale:lang},'POST',{accountId:id,signal:controller.signal})
    if(!controller.signal.aborted){setAccountId(id);setEntry(readPaidCourseEntryView(value,id,lang))}
   }catch(error){
    if(!controller.signal.aborted){setAccountId(null);setEntry({stage:'presentation',history:'unavailable',guest:error?.status===401,error:error?.status!==401})}
   }
  })()
  return()=>{controller.abort();locked.current=false}
 },[course.id,selection,coachId,lang,retry])
 async function choose(choice,{source='manual'}={}){
  if(!presenting||locked.current)return
  if(source==='manual')stopPaidVoice.current?.()
  if(choice==='decline'){ref.current?.close();return}
  locked.current=true;setDraft('');setFeedback('');setLastChoice(choice)
  if(!accountId||!entry.proof){setEntry({stage:'blocked',history:'unavailable',guest:entry.guest,error:entry.error});locked.current=false;return}
  const controller=run.current;setBusy(true)
  try{
   const value=await appFetch('my-coach/paid-course-entry',{action:'choice',attemptId:entry.attemptId,proof:entry.proof,choice},'POST',{accountId,signal:controller.signal})
   if(controller.signal.aborted)return
   const next=readPaidCourseEntryView(value,accountId,lang);setEntry(next)
   if(next.reason==='HISTORY_CHANGED'){setFeedback(d.changed);setLastChoice('')}
   else if(choice==='restart')setLastChoice('')
   return next
  }catch{
   if(!controller.signal.aborted)setEntry({...entry,stage:'blocked',error:true,retryChoice:choice})
  }finally{if(!controller.signal.aborted){locked.current=false;setBusy(false)}}
 }
 async function recheckAccess(){
  if(locked.current||!accountId||!entry.proof||!['payment','blocked'].includes(entry.stage))return
  locked.current=true;setBusy(true);setFeedback('')
  const controller=run.current
  try{
   const value=await appFetch('my-coach/paid-course-entry',{action:entry.retryChoice?'choice':'recheck',attemptId:entry.attemptId,proof:entry.proof,...(entry.retryChoice?{choice:entry.retryChoice}:{})},'POST',{accountId,signal:controller.signal})
   if(controller.signal.aborted)return
   const next=readPaidCourseEntryView(value,accountId,lang);setEntry(next)
   if(next.reason==='HISTORY_CHANGED'){setFeedback(d.changed);setLastChoice('')}
  }catch{if(!controller.signal.aborted)setFeedback(e.unavailable)}
  finally{if(!controller.signal.aborted){locked.current=false;setBusy(false)}}
 }
 useEffect(()=>{
  if(entry.stage!=='ready'||!entry.launchHref||navigated.current===entry.attemptId)return
  navigated.current=entry.attemptId;stopPaidVoice.current?.();window.location.assign(entry.launchHref)
 },[entry.stage,entry.launchHref,entry.attemptId])
 function submit(event){
  event.preventDefault()
  if(!presenting||busy)return
  const choice=paidCourseTextChoice(draft,lang,entry.stage==='presentation'?'decision':'history-choice',entry.history)
  if(!choice){setFeedback(d.clarify);return}
  void choose(choice)
 }
 return <dialog ref={ref} className={styles.modal} aria-labelledby={titleId} data-coach-purchase-modal={paid?course.id:undefined} data-coach-course-presentation={presenting?course.id:undefined} data-paid-course-entry-stage={entry.stage}
  onClose={onClose} onClick={event=>{event.stopPropagation();if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.currentTarget.close()}}}>
  <header className={styles.header}><span className={styles.brand}><Flower2 size={25} aria-hidden="true"/>Holistic House</span><button type="button" className={styles.close} aria-label={t.close} onClick={()=>ref.current?.close()}><X size={25}/></button></header>
  <div className={styles.hero}><span className={styles.badge}><GraduationCap size={20} aria-hidden="true"/>{paid?t.paid:e.intro}</span><h2 id={titleId}>{title}</h2><p>{description}</p></div>
  <div className={styles.summary}><CalendarDays size={25} aria-hidden="true"/><strong>{coachCourseSessionSummary(lang,course)}</strong></div>
  {entry.stage==='loading'?<p role="status" className={styles.notice}>{d.checking}</p>:presenting?<section className={styles.conversation} aria-label={e.intro}>
   <small>{d.author}</small>
   {entry.stage==='presentation'&&<><p role="status" className={styles.notice}>{entry.guest?d.guest:entry.history==='new'?d.fresh:entry.history==='unavailable'?e.history:''}</p><div className={styles.coachBubble}>{persona&&<><strong>{greeting} {coachName}.</strong><p>{approach}</p></>}<p>{description}</p><p>{e.ask}</p></div></>}
   {entry.stage==='history-choice'&&<div className={styles.coachBubble}>{entry.history==='active'?d.active:d.previous}</div>}
   {voiceAvailability==='unavailable'&&<div data-paid-entry-device-fallback><small>{voiceFallbackLabel}</small><MyCoachCourseGateVoice prompt={{id:[course.id,selection,coachId,entry.attemptId||'guest',entry.stage].join(':'),text:spokenText}} locale={lang} disabled={busy} waiting={busy} onDraft={setDraft} onSubmit={async(_id,text)=>{const choice=paidCourseTextChoice(text,lang,entry.stage==='presentation'?'decision':'history-choice',entry.history);if(!choice){setDraft(text);setFeedback(d.clarify);return false}await choose(choice);return true}}/></div>}
   {busy?<p role="status" className={styles.notice}>{d.access}</p>:<div className={styles.actions}>
    {entry.stage==='history-choice'?<>{entry.history==='active'&&<button type="button" className={styles.pay} onClick={()=>void choose('continue')}>{d.resume}<ArrowRight size={22}/></button>}<button type="button" className={styles.details} onClick={()=>void choose('restart')}>{d.restart}</button></>:<button type="button" className={styles.pay} onClick={()=>void choose('accept')}>{e.yes}<ArrowRight size={22}/></button>}
    <button type="button" className={styles.details} onClick={()=>void choose('decline')}>{e.no}</button>
    <form className={styles.reply} onSubmit={submit}><input value={draft} onChange={event=>setDraft(event.target.value)} aria-label={d.reply} placeholder={d.reply} maxLength={160} autoComplete="off"/><button type="submit" disabled={!draft.trim()}>{d.send}</button></form>
   </div>}
   {feedback&&<p role="status" className={styles.notice}>{feedback}</p>}
  </section>:paid?<><div className={styles.conversation}><div className={styles.clientBubble}>{lastChoice==='continue'?d.resume:e.yes}</div><div className={styles.coachBubble}>{d.thanks}</div></div>
   <section className={payment.paymentCard} data-coach-payment-card aria-label={fundingLabel}><div className={payment.paymentHero}><ShoppingCart size={28} aria-hidden="true"/><h3>{fundingLabel}</h3><p>{title}</p></div>
   {entry.stage==='payment'?<MyCoachCourseFunding accountId={accountId} locale={lang} attemptId={entry.attemptId} quote={entry.walletQuote} busy={busy} onRecheck={recheckAccess} continuity={fundingContinuity}/>:<>
   <p className={payment.paymentNote}>{t.planned}: {course.price}</p>
   <div className={styles.actions}>
    <button type="button" className={payment.primary} disabled aria-describedby={noticeId}><ShoppingCart size={23}/>{fundingLabel}</button>
    <p role="status" className={payment.paymentStatus} id={noticeId}>{entry.guest?d.signin:e.unavailable}</p>
    {entry.guest&&<Link className={styles.details} href={'/'+lang+'/app'} prefetch={false} target="_blank" rel="noopener noreferrer">{d.login}<ArrowRight size={22}/></Link>}
    {entry.proof?<button type="button" className={styles.details} disabled={busy} onClick={()=>void recheckAccess()}>{busy?d.access:d.retry}</button>:(entry.error||entry.guest)&&<button type="button" className={styles.details} onClick={()=>setRetry(v=>v+1)}>{d.retry}</button>}
    {details&&<Link className={styles.details} href={details} prefetch={false} onClick={()=>ref.current?.close()}><BookOpen size={23}/>{t.details}</Link>}
   </div></>}</section>{feedback&&<p role="status" className={styles.notice}>{feedback}</p>}</>:entry.stage==='ready'?<Link href={entry.launchHref} prefetch={false} className={styles.pay} onClick={()=>stopPaidVoice.current?.()}>{e.yes}<ArrowRight size={22}/></Link>:null}
  <MyCoachPaidEntryVoice accountId={accountId} programId={course.id} variant={selection} coachId={coachId} locale={lang} entry={entry} disabled={busy} onChoice={choice=>choose(choice,{source:'voice'})} stopRef={stopPaidVoice} onAvailability={setVoiceAvailability}/>
 </dialog>
}
