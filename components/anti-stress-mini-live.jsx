'use client'
import {useEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {useSearchParams} from 'next/navigation'
import {appFetch} from '@/lib/app/client-fetch'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_VERSION,antiStressMiniScenario} from '@/lib/coaching/anti-stress-course.mjs'
import {miniLiveRecoveryMatches,miniLiveViewMatches} from '@/lib/coaching/anti-stress-mini-live-view.mjs'
import {antiStressMiniVoice} from '@/lib/coaching/anti-stress-mini.mjs'
import MyCoachGeminiLive from './my-coach-gemini-live'
import AntiStressMiniPreview from './anti-stress-mini-preview'
import AntiStressProgress from './app/anti-stress-progress'
import {PendingBatchReview} from './app/anti-stress-archive'
import AntiStressResult from './anti-stress-result'
import styles from './my-coach-greeting-gate.module.css'

const copy={
 en:{checking:'Checking private session access…',unavailable:'Private Relax voice is currently unavailable. You can review the session outline.',consent:'This private 3-minute session uses Google Gemini. Your voice and transcript require your current private-memory, sensitive-data and provider permissions. Starting voice is your explicit consent to this session. You can stop or skip a practice at any time.',
  start:'Start session',continue:'Continue session',retry:'Check again',close:'Close',finish:'End session',paused:'Voice is paused. Recheck the same session before continuing; its original deadline remains.',ended:'Session ended',error:'The private session could not be verified. Recheck before continuing.',time:'Remaining session time'},
 ru:{checking:'Проверяем доступ к приватной сессии…',unavailable:'Приватный голосовой релакс сейчас недоступен. Можно посмотреть план сессии.',consent:'Эта приватная 3-минутная сессия использует Google Gemini. Для голоса и расшифровки нужны действующие разрешения на приватную память, чувствительные данные и передачу провайдеру. Запуск голоса означает явное согласие на эту сессию. Можно остановиться или пропустить практику в любой момент.',
  start:'Начать сессию',continue:'Продолжить сессию',retry:'Проверить снова',close:'Закрыть',finish:'Завершить сессию',paused:'Голос на паузе. Перед продолжением проверьте ту же сессию; её исходный срок не меняется.',ended:'Сессия завершена',error:'Не удалось проверить приватную сессию. Проверьте её перед продолжением.',time:'Осталось времени сессии'},
 es:{checking:'Comprobando el acceso a la sesión privada…',unavailable:'La voz privada de relajación no está disponible ahora. Puedes consultar el plan.',consent:'Esta sesión privada de 3 minutos usa Google Gemini. Tu voz y transcripción requieren permisos actuales de memoria privada, datos sensibles y proveedor. Al iniciar la voz das tu consentimiento explícito a esta sesión. Puedes parar u omitir una práctica en cualquier momento.',
  start:'Comenzar sesión',continue:'Continuar sesión',retry:'Comprobar de nuevo',close:'Cerrar',finish:'Terminar sesión',paused:'La voz está en pausa. Comprueba la misma sesión antes de continuar; conserva su plazo original.',ended:'Sesión terminada',error:'No se pudo verificar la sesión privada. Compruébala antes de continuar.',time:'Tiempo restante'}
}

export default function AntiStressMiniLive({accountId,personaId,locale='en',outputMuted=false,onClose,initialRecovery=null}){
 const searchParams=useSearchParams()
 const t=copy[locale]||copy.en,voice=antiStressMiniVoice(personaId,locale),scenario=antiStressMiniScenario(locale)
 const [state,setState]=useState({phase:'checking'}),[retry,setRetry]=useState(0),[now,setNow]=useState(Date.now)
 const audio=useRef(null),active=useRef(false),prepared=useRef(null),selected=useRef(null),latest=useRef(null),request=useRef(null),confirmingVoice=useRef(false)
 const scope=[accountId,personaId,locale].join('/')
 const currentScope=useRef(scope);currentScope.current=scope
 function same(){return active.current&&currentScope.current===scope}
 function acceptView(view){
  const entry=selected.current
  if(!same()||!entry||!miniLiveViewMatches(view,entry)||latest.current&&view.revision<latest.current.revision)return false
  latest.current=view;setState(previous=>({...previous,view}));return true
 }
 useEffect(()=>{
  active.current=true;prepared.current=null;selected.current=null;latest.current=null;confirmingVoice.current=false
  const controller=new AbortController();request.current=controller
  const isCurrent=()=>same()&&request.current===controller&&!controller.signal.aborted
  const timeout=setTimeout(()=>{
   if(!isCurrent())return
   controller.abort()
   setState({phase:'unavailable'})
  },10000)
  setState({phase:'checking'})
  const lookup=retry===0&&miniLiveRecoveryMatches(initialRecovery,{personaId,locale})?Promise.resolve({recovery:initialRecovery}):
    appFetch('my-coach/anti-stress-mini',{action:'prepare',personaId,locale},'POST',{accountId,signal:controller.signal})
  lookup.then(result=>{
   if(!isCurrent())return
   if(!voice||!miniLiveRecoveryMatches(result?.recovery,{personaId,locale}))throw Error('MINI_SESSION_INVALID')
   prepared.current=result.recovery;setState({phase:'ready'})
  }).catch(()=>{if(isCurrent())setState({phase:'unavailable'})}).finally(()=>{
   clearTimeout(timeout)
   if(request.current===controller)request.current=null
  })
  return()=>{
   active.current=false;controller.abort();clearTimeout(timeout);request.current=null
   audio.current?.stop();prepared.current=null;selected.current=null;latest.current=null
  }
 },[scope,retry])
 useEffect(()=>{
  if(!state.deadlineAt)return
  const timer=setInterval(()=>setNow(Date.now()),1000)
  return()=>clearInterval(timer)
 },[state.deadlineAt])
 async function prepareSession(signal){
  const recovery=prepared.current
  if(!same()||state.phase!=='armed'||!miniLiveRecoveryMatches(recovery,{personaId,locale}))throw Error('MINI_SESSION_UNAVAILABLE')
  try{
  const entry=await appFetch('my-coach/anti-stress-mini',{action:'start',recovery,consent:true,voiceConsent:true},'POST',{accountId,signal})
  if(signal.aborted||!same()||prepared.current!==recovery||entry?.accountId!==accountId||entry.personaId!==personaId||entry.locale!==locale||
     entry.runId!==recovery.runId||entry.protocolId!==recovery.protocolId||entry.templateVersion!==recovery.templateVersion||
     !miniLiveRecoveryMatches(entry.recovery,{personaId,locale})||
     (entry.recovery.mode==='start'?entry.view!==null||entry.deadlineAt!==null:!miniLiveViewMatches(entry.view,entry)))throw Error('MINI_SESSION_INVALID')
  selected.current=entry
  if(entry.view&&!acceptView(entry.view))throw Error('MINI_SESSION_INVALID')
  return entry
  }catch(error){if(!signal.aborted&&same()&&prepared.current===recovery)setState(previous=>({...previous,phase:'error'}));throw error}
 }
 async function refreshView(){
  const entry=selected.current
  if(!same()||!entry)return
  request.current?.abort()
  const controller=new AbortController();request.current=controller
  const timeout=setTimeout(()=>controller.abort(),10000)
  try{
   const view=await appFetch('my-coach/anti-stress-mini?runId='+entry.runId+'&protocolId='+entry.protocolId,undefined,'GET',{accountId,signal:controller.signal})
   if(controller.signal.aborted||!same())return
   if(!acceptView(view))throw Error('MINI_SESSION_INVALID')
  }catch{if(!controller.signal.aborted&&same())setState(previous=>({...previous,phase:'error'}))}
  finally{clearTimeout(timeout);if(request.current===controller)request.current=null}
 }
 function confirmVoiceStart(trusted){
  if(trusted!==true||!same()||state.phase!=='ready'||!prepared.current||confirmingVoice.current)return false
  confirmingVoice.current=true
  // Commit the admitted S00 choice before invoking the existing voice engine.
  // No await: Safari needs the same user activation for audio and microphone.
  flushSync(()=>setState({phase:'armed'}))
  audio.current?.startSession?.()
  return true
 }
 function recheck(){audio.current?.stop();setRetry(value=>value+1)}
 function close(){request.current?.abort();audio.current?.stop();onClose?.()}
 const terminal=state.phase==='ended'
 const remaining=state.deadlineAt?Math.max(0,Math.ceil((state.deadlineAt-now)/1000)):prepared.current?.remainingSeconds
 return <section className={styles.miniOutline} data-coach-mini-live data-coach-fresh-s00={state.phase==='ready'?true:undefined} aria-label={scenario.title}>
  <h3>{scenario.title}</h3>
  {state.phase==='checking'&&<p role="status">{t.checking}</p>}
  {state.phase==='unavailable'&&<><p role="status" data-coach-mini-unavailable>{t.unavailable}</p><AntiStressMiniPreview locale={locale}/></>}
  {state.phase==='ready'&&<><p>{t.consent}</p><button type="button" data-coach-mini-s00-confirm onClick={event=>confirmVoiceStart(event.nativeEvent?.isTrusted===true)}>{prepared.current?.mode==='continue'?t.continue:t.start}</button></>}
  {['armed','active','paused','ended','error'].includes(state.phase)&&<>
   <p id="coach-mini-private-notice">{t.consent}</p>
   {Number.isInteger(remaining)&&<time role="timer" aria-label={t.time}>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</time>}
   <MyCoachGeminiLive ref={audio} locale={locale} personaId={personaId} settings={{type:'therapy'}}
    courseSessionId={ANTI_STRESS_MINI_SESSION_ID} courseScenarioVersion={ANTI_STRESS_MINI_VERSION}
    voiceName={voice?.voiceName} outputMuted={outputMuted} playNoticeId="coach-mini-private-notice"
    enabled={['armed','active'].includes(state.phase)} canStart={state.phase==='armed'}
    nativeMini={{mode:'mini',prepare:prepareSession,unavailable:t.unavailable,
     onClock:ack=>{
      if(!same()||!selected.current||ack.runId!==selected.current.runId||ack.protocolId!==selected.current.protocolId)return false
      if(selected.current.deadlineAt===null&&ack.status==='active')selected.current={...selected.current,deadlineAt:ack.deadlineAt}
      if(!acceptView(ack.view))return false
      setNow(Date.now())
      setState(previous=>({...previous,phase:ack.status==='active'?'active':'ended',deadlineAt:ack.providerDeadlineAt}))
      return true
     },onCommit:ack=>acceptView(ack.view),onClose:receipt=>{
      if(same()&&!receipt.terminalVerified)setState(previous=>({...previous,phase:receipt.reason==='detached'?'paused':'error'}))
     }}}/>
   {state.phase==='active'&&<button type="button" data-coach-mini-finish onClick={()=>audio.current?.finishAcquaintance()}>{t.finish}</button>}
   {state.phase==='paused'&&<p role="status">{t.paused}</p>}
   {state.phase==='error'&&<p role="alert">{t.error}</p>}
   {terminal&&<p role="status">{t.ended}</p>}
   {state.view&&<AntiStressProgress locale={locale} savedView={state.view.progress} expanded/>}
   {state.view?.pendingReview&&!terminal&&<PendingBatchReview key={scope+'/'+state.view.revision} accountId={accountId} locale={locale}
    run={{id:selected.current.runId}} day={{sessionId:ANTI_STRESS_MINI_SESSION_ID,protocolId:selected.current.protocolId}}
    endpoint="my-coach/anti-stress-mini" t={t} maxCorrection={300} minFields={1}
    data={{reviewRevision:state.view.revision,protocol:{pendingReview:state.view.pendingReview,rows:state.view.progress.groups.flatMap(group=>group.children)}}}
    onSaved={value=>{if(!acceptView(value))void refreshView()}}/>}
   {state.view?.daybook&&<AntiStressResult miniReceipt={state.view.daybook} locale={locale} accountId={accountId} hideMeditation
    completionCoachId={terminal&&searchParams?.get('expressRelax')===personaId?personaId:undefined}
    onSessionLost={()=>setState({phase:'unavailable'})}/>}
  </>}
  {['unavailable','paused','error'].includes(state.phase)&&<button type="button" onClick={recheck}>{t.retry}</button>}
  <button type="button" onClick={close}>{t.close}</button>
 </section>
}
