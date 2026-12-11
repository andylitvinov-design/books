'use client'
import {useEffect,useRef,useState,useCallback} from 'react'
import Link from 'next/link'
import {appFetch} from '@/lib/app/client-fetch'
import {protocolPageHref,protocolPageSelection,sameProtocolPageRevision} from '@/lib/app/my-coach-protocol-page.mjs'
import {readNativeProtocolPageJournal} from '@/lib/coaching/native-protocol-page.mjs'
import {createJournalSessionGuard} from '@/lib/app/daybook-session-guard.mjs'
import CoachSessionArchiveHeader from './coach-session-archive-header'
import CoachArchiveTranscript from './coach-archive-transcript'
import MyCoachSavedProfileV3 from './my-coach-saved-profile-v3'
import ProtocolClientCorrection from './protocol-client-correction'
import {DraftRow} from './my-coach-draft-archive'
import CoachFormatJournalCard from './coach-format-journal-card'
import CoachFormatCourseMemory from './coach-format-course-memory'
import styles from './my-coaching-plan.module.css'
const copy={
 ru:{title:'Протокол сессии',back:'К моим сессиям',loading:'Проверяем доступ к протоколу…',login:'Войти через Google',private:'Войдите в аккаунт, в котором сохранена сессия.',unavailable:'Протокол недоступен. Проверьте аккаунт или обновите страницу.',retry:'Обновить',saved:'Утверждённый протокол',draft:'Проверьте сохранённую часть диалога. Утверждение отчёта не означает завершение всего курса.',active:'Сессия ещё активна. Завершите её перед утверждением.',goal:'Моя цель',summary:'Мой итог',step:'Мой следующий шаг',you:'Вы',coach:'Коуч',error:'Не удалось подтвердить сохранение. Проверьте актуальное состояние протокола.',ok:'Протокол сохранён и проверен.',empty:'Не указано',changed:'Протокол изменился или доступ не подтверждён. Обновите страницу.'},
 en:{title:'Session protocol',back:'My sessions',loading:'Verifying protocol access…',login:'Sign in with Google',private:'Sign into the account where your session was saved.',unavailable:'Protocol unavailable. Check your account or refresh.',retry:'Refresh',saved:'Approved protocol',draft:'Review the saved part of the conversation. Approving the report does not complete the entire course.',active:'The session is still active. Finish it before approval.',goal:'My goal',summary:'My takeaway',step:'My next step',you:'You',coach:'Coach',error:'Could not verify the save. Check the current protocol state.',ok:'Protocol saved and verified.',empty:'Not specified',changed:'The protocol changed or access was not verified. Refresh the page.'},
 es:{title:'Protocolo de sesión',back:'Mis sesiones',loading:'Verificando acceso…',login:'Entrar con Google',private:'Entra en la cuenta donde guardaste la sesión.',unavailable:'Protocolo no disponible. Comprueba tu cuenta o actualiza.',retry:'Actualizar',saved:'Protocolo aprobado',draft:'Revisa la parte guardada de la conversación. Aprobar el informe no completa todo el curso.',active:'La sesión sigue activa. Termínala antes de aprobar.',goal:'Mi objetivo',summary:'Mi conclusión',step:'Mi próximo paso',you:'Tú',coach:'Coach',error:'No se pudo verificar el guardado. Comprueba el estado actual.',ok:'Protocolo guardado y verificado.',empty:'Sin especificar',changed:'El protocolo cambió o no se verificó el acceso. Actualiza.'}}
async function read(id,accountId,signal){
 try{return await appFetch('my-coach/protocol?view=page&id='+id,undefined,'GET',{accountId,signal})}
 catch(error){
  if(error?.status!==404||error?.code!=='MY_COACH_PROTOCOL_NOT_FOUND')throw error
  // Only an exact authenticated archive miss may fall back to a canonical
  // journal protocol. Ordinary notes are excluded by the strict selection.
  const result=await appFetch('daybook-journal?id='+id,undefined,'GET',{accountId,signal})
  return {kind:'journal',entry:result.entry}
 }
}
const nativeCopy={
 ru:{title:'Сохранённая голосовая практика',closed:'Диалог закрыт',unfinished:'Незавершённая запись',notice:'Это учебная запись и личная самооценка, если она была сохранена. Не утверждённый персональный терапевтический протокол и не подтверждение прохождения курса.'},
 en:{title:'Saved voice practice',closed:'Dialogue closed',unfinished:'Unfinished record',notice:'This is a practice record and optional private self-rating. It is not an approved personal therapy protocol or proof of course completion.'},
 es:{title:'Práctica de voz guardada',closed:'Diálogo cerrado',unfinished:'Registro pendiente',notice:'Es un registro de práctica y una autoevaluación privada opcional. No acredita un curso ni es un protocolo terapéutico personal aprobado.'}}
const blank=(phase='loading')=>({phase,accountId:null,value:null,notice:''})
export default function MyCoachProtocolPage({locale,protocolId}){
 const [state,setState]=useState(()=>blank()),[busy,setBusy]=useState(false)
 const epoch=useRef(0),inFlight=useRef(false),guard=useRef(null)
 const clear=useCallback((phase='loading')=>{epoch.current++;guard.current?.dispose();guard.current=null;inFlight.current=false;setBusy(false);setState(blank(phase))},[])
 const load=useCallback(async()=>{
  clear()
  const token=epoch.current
  try{
   const boot=await appFetch('bootstrap?view=portrait')
   const accountId=boot?.account?.id
   if(!accountId){if(token===epoch.current)setState(blank('login'));return}
   const result=protocolPageSelection(await read(protocolId,accountId),protocolId,readNativeProtocolPageJournal)
   if(!result)throw Error('PROTOCOL_SCOPE')
   if(token!==epoch.current)return
   const session=createJournalSessionGuard(()=>read(protocolId,accountId).then(next=>{
    if(!sameProtocolPageRevision(result,next,protocolId,readNativeProtocolPageJournal))throw Error('PROTOCOL_CHANGED')
   }),accountId,{
    lock:()=>{if(token===epoch.current)setState(s=>({...s,phase:'checking'}))},
    ready:()=>{if(token===epoch.current)setState(s=>({...s,phase:'ready'}))},
    invalid:()=>clear('login'),
    unavailable:()=>{if(token===epoch.current)setState(s=>({...s,phase:'changed'}))}
   })
   guard.current=session
   setState({phase:'ready',accountId,value:result,notice:''})
   if(document.visibilityState==='hidden')session.suspend()
  }catch(error){if(token===epoch.current)setState(blank(error?.status===401||error?.status===403||error?.code==='ACCOUNT_CHANGED'?'login':'unavailable'))}
 },[clear,protocolId])
 useEffect(()=>{
  void load()
  const onVisibility=()=>{if(document.visibilityState==='hidden')guard.current?.suspend();else void guard.current?.verify()}
  const onFocus=()=>{if(document.visibilityState==='visible')void guard.current?.verify()}
  const onHide=()=>clear()
  const onShow=e=>{if(e.persisted)void load()}
  let channel
  try{channel=new BroadcastChannel('hh-app-session');channel.onmessage=e=>{if(e.data==='signed-out')clear('login')}}catch{}
  document.addEventListener('visibilitychange',onVisibility)
  window.addEventListener('focus',onFocus)
  window.addEventListener('pagehide',onHide)
  window.addEventListener('pageshow',onShow)
  return()=>{epoch.current++;guard.current?.dispose();guard.current=null;channel?.close();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('focus',onFocus);window.removeEventListener('pagehide',onHide);window.removeEventListener('pageshow',onShow)}
 },[load,clear])
 async function approve(item,protocol){
  if(inFlight.current||busy||state.phase!=='ready'||state.value?.kind!=='draft'||item.id!==protocolId||item.revision!==state.value.draft.revision||!protocol||state.value.draft.logicalTime?.status==='active')return
  const token=epoch.current,accountId=state.accountId
  inFlight.current=true;setBusy(true)
  try{
   const receipt=await appFetch('my-coach/protocol',{action:'save',consent:true,protocol,draftRevision:item.revision},'POST',{accountId})
   if(receipt?.saved!==true||receipt.id!==protocolId)throw Error('PROTOCOL_SAVE')
   const confirmed=protocolPageSelection(await read(protocolId,accountId),protocolId)
   if(confirmed?.kind!=='saved'||confirmed.protocol.locale!==item.protocol.locale)throw Error('PROTOCOL_READBACK')
   if(token!==epoch.current)return
   await load()
   setState(s=>s.value?.kind==='saved'?{...s,notice:'ok'}:s)
  }catch(error){if(token===epoch.current){if(error?.status===401||error?.status===403||error?.code==='ACCOUNT_CHANGED')clear('login');else setState(s=>({...s,notice:'error'}))}}
  finally{if(token===epoch.current){inFlight.current=false;setBusy(false)}}
 }
 async function login(){
  if(inFlight.current)return
  inFlight.current=true;setBusy(true)
  try{
   const result=await appFetch('auth/start',{locale,continueTo:'my-coach-action',returnPath:protocolPageHref(locale,protocolId)},'POST')
   if(typeof result?.redirectUrl!=='string')throw Error('AUTH_START')
   window.location.assign(result.redirectUrl)
  }catch{inFlight.current=false;setBusy(false);setState(blank('unavailable'))}
 }
 const value=state.value,protocol=value?.kind==='saved'?value.protocol:value?.draft?.protocol
 const lang=protocol?.locale||value?.entry?.locale||locale,t=copy[lang]||copy.en
 const active=value?.draft?.logicalTime?.status==='active'
 const native=value?.kind==='journal'?readNativeProtocolPageJournal(value.entry):null,nativeWords=nativeCopy[lang]||nativeCopy.en
 return <main className={styles.root} lang={lang} data-protocol-page={protocolId}>
  <Link href={'/'+locale+'/app/profile'} prefetch={false}>{t.back}</Link>
  <h1>{t.title}</h1>
  {state.phase==='login'&&<section><p>{t.private}</p><button className={styles.primaryButton} disabled={busy} onClick={()=>void login()}>{t.login}</button></section>}
  {['loading','checking'].includes(state.phase)&&<p role="status">{t.loading}</p>}
  {['unavailable','changed'].includes(state.phase)&&<section><p role="alert">{state.phase==='changed'?t.changed:t.unavailable}</p><button type="button" onClick={()=>void load()}>{t.retry}</button></section>}
  {state.phase==='ready'&&state.notice&&<p role="status">{t[state.notice]} {state.notice==='error'&&<button onClick={()=>void load()}>{t.retry}</button>}</p>}
  {value&&<div hidden={state.phase!=='ready'} key={state.accountId+':'+protocolId+':'+value.kind}>
   {value.kind==='journal'?<article className={styles.reportCard}>{native?<><h2>{nativeWords.title}</h2><p>{native.coachId} · <time dateTime={value.entry.localDay}>{value.entry.localDay}</time> · {native.closed?nativeWords.closed:nativeWords.unfinished}</p><p>{nativeWords.notice}</p><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{value.entry.text}</p></>:<><CoachFormatJournalCard entry={value.entry} locale={lang} standalone/>{state.phase==='ready'&&value.entry.coachFormatProtocol&&<CoachFormatCourseMemory key={state.accountId+':'+protocolId+':'+value.entry.revision} accountId={state.accountId} anchor={value.entry.coachFormatProtocol}/>}</>}{(native||value.entry.coachFormatProtocol?.status==='reviewed')&&<ProtocolClientCorrection accountId={state.accountId} protocolId={protocolId} locale={lang} openFromLink/>}</article>:value.kind==='draft'?<section><p>{active?t.active:t.draft}</p>{!active&&<DraftRow item={value.draft} lang={lang} onAction={approve} busy={busy||state.phase!=='ready'} standalone/>}</section>:<article className={styles.reportCard}>
    <h2>{t.saved}</h2><CoachSessionArchiveHeader protocol={protocol} locale={lang} reviewed/>
    {[[t.goal,protocol.goal],[t.summary,protocol.clientSummary],[t.step,protocol.clientNextStep]].map(([label,body])=><section className={styles.reportSection} key={label}><h3>{label}</h3><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{body||t.empty}</p></section>)}
    <MyCoachSavedProfileV3 protocol={protocol} locale={lang}/>
    <CoachArchiveTranscript protocol={protocol} locale={lang} you={t.you} coach={t.coach} saved/>
    <ProtocolClientCorrection accountId={state.accountId} protocolId={protocolId} locale={lang} openFromLink/>
   </article>}
  </div>}
 </main>
}
