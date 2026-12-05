'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {appFetch,getCabinetBootstrap} from '@/lib/app/client-fetch'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {coachReturningSalutation} from '@/lib/coaching/coach-private-recall.mjs'
import MyCoachGeminiLive from '../my-coach-gemini-live'
import {projectAntiStressPanelClock} from '@/lib/coaching/anti-stress-relay-client.mjs'
import {PUBLIC_COACH_PERSONAS,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {ANTI_STRESS_COURSE} from '@/lib/coaching/anti-stress-course.mjs'
import {antiStressProgressProjection} from '@/lib/coaching/anti-stress-progress.mjs'
import AntiStressProgress from './anti-stress-progress'
import CoachRecoveryActions from '../coach-recovery-actions'
const copy={
 en:{title:'Therapy · Live session',coach:'Choose coach',notice:'Play sends your voice to a private Google Gemini Live connection for this session. AI self-regulation support, not clinical care. Practice requires separate permission.',stop:'End voice connection',refresh:'Refresh saved session',unverified:'Connection stop not verified. Refresh the saved session before continuing.',done:'Session time completed. Review your results.',captions:'Current conversation (on this screen only)',time:'Verified active time'},
 ru:{title:'Терапия · Живая сессия',coach:'Выберите коуча',notice:'Play передаёт голос через приватное соединение Google Gemini Live для этой сессии. Поддержка саморегуляции с ИИ, не медицинская помощь. Для каждой практики нужно отдельное согласие.',stop:'Завершить голосовое соединение',refresh:'Обновить сохранённую сессию',unverified:'Остановка не подтверждена. Обновите сохранённую сессию перед продолжением.',done:'Время сессии завершено. Проверьте результаты.',captions:'Текущий разговор (только на этом экране)',time:'Подтверждённое активное время'},
 es:{title:'Terapia · Sesión en directo',coach:'Elegir coach',notice:'Play envía tu voz por una conexión privada de Google Gemini Live para esta sesión. Apoyo de autorregulación con IA, no atención clínica. Cada práctica requiere permiso separado.',stop:'Cerrar conexión de voz',refresh:'Actualizar sesión guardada',unverified:'Cierre sin verificar. Actualiza la sesión guardada antes de continuar.',done:'Tiempo de sesión completado. Revisa los resultados.',captions:'Conversación actual (solo en esta pantalla)',time:'Tiempo activo verificado'}
}
const firstDay=Object.freeze({day:1,sessionId:ANTI_STRESS_COURSE.sessions[0].id,protocolId:null,status:'not_started',elapsedMs:0})
export default function AntiStressLivePanel({accountId,locale='en',run,day=firstDay,onRefresh}){
 const lang=copy[locale]?locale:'en',t=copy[lang],speech=useRef(null),clockRef=useRef(null)
 const noticeId=useId()
 const [coach,setCoach]=useState('mira'),[clock,setClock]=useState(null),[phase,setPhase]=useState('idle'),[fault,setFault]=useState(false)
 const [input,setInput]=useState(''),[output,setOutput]=useState(''),[stopping,setStopping]=useState(false),[storageConsent,setStorageConsent]=useState(false)
 const [identity,setIdentity]=useState({status:'loading',name:''})
 const identityScope=useRef(accountId);identityScope.current=accountId
 useEffect(()=>{
  const controller=new AbortController();setIdentity({status:'loading',name:''})
  async function readIdentity(){
   try{
    const verified=await getCabinetBootstrap('portrait',{refresh:true})
    if(controller.signal.aborted||identityScope.current!==accountId)return
    if(verified?.account?.id!==accountId)throw Error('ACCOUNT_CHANGED')
    const result=await appFetch('my-coach/protocol?view=greeting-identity',undefined,'GET',{accountId,signal:controller.signal})
    if(controller.signal.aborted||identityScope.current!==accountId)return
    const name=typeof result?.preferredName==='string'?result.preferredName.trim().slice(0,80):''
    setIdentity({status:'ready',name,returning:result?.hasPreviousProtocol===true})
   }catch{if(!controller.signal.aborted&&identityScope.current===accountId)setIdentity({status:'unavailable',name:''})}
  }
  void readIdentity();return()=>controller.abort()
 },[accountId])
 const voiceName=lockedCoachSessionVoice(coach,lang)
 const privateSalutation=identity.name?coachReturningSalutation(({ru:'Здравствуйте, ',en:'Hello, ',es:'Hola, '})[lang]+identity.name+'.',identity.returning,lang):''
 const elapsed=clock?.elapsedMs??day.elapsedMs
 const [protocolRead,setProtocolRead]=useState(null),[protocolRefresh,setProtocolRefresh]=useState(0)
 const runId=run?.id??clock?.runId??null
 const protocolId=day.protocolId??clock?.protocolId??null
 const protocolScope=accountId+':'+runId+':'+protocolId+':'+lang
 const protocolScopeRef=useRef(protocolScope);protocolScopeRef.current=protocolScope
 const minimumReview=useRef({scope:protocolScope,revision:0})
 if(minimumReview.current.scope!==protocolScope)minimumReview.current={scope:protocolScope,revision:0}
 const clockStatus=clock?.status||day.status
 const [preview,setPreview]=useState(null)
 useEffect(()=>{
  if(runId)return
  const controller=new AbortController()
  appFetch('anti-stress/session?view=template',undefined,'GET',{accountId,signal:controller.signal}).then(({template,liveAvailable})=>{
   if(controller.signal.aborted)return
   if(template?.sessionId!==day.sessionId||!template.templateVersion||
      !antiStressProgressProjection({selection:{runId:null,protocolId:null,sessionId:day.sessionId,template},locale:lang}))throw Error('TEMPLATE_BINDING')
   setPreview({scope:protocolScope,template,liveAvailable:liveAvailable===true})
  }).catch(()=>{if(!controller.signal.aborted)setPreview({scope:protocolScope,error:true})})
  return ()=>controller.abort()
 },[accountId,runId,day.sessionId,lang,protocolScope,protocolRefresh])
 const savedProtocol=protocolRead?.scope===protocolScope?protocolRead.data:null
 const template=runId?savedProtocol?.protocol?.template:preview?.scope===protocolScope?preview.template:null
 useEffect(()=>{
  if(!runId||!protocolId)return
  const c=new AbortController(),selection={runId,protocolId,sessionId:day.sessionId,scenarioVersion:day.scenarioVersion}
  const q=new URLSearchParams({runId,sessionId:day.sessionId,locale:lang,view:'protocol'})
  appFetch('anti-stress/session?'+q,undefined,'GET',{accountId,signal:c.signal}).then(data=>{
   if(c.signal.aborted||protocolScopeRef.current!==protocolScope)return
   const checked=antiStressProgressProjection({selection,locale:lang,data})
   if(!checked?.available||data.reviewRevision<minimumReview.current.revision)throw Error('PROTOCOL_BINDING')
   setProtocolRead(prior=>prior?.scope===protocolScope&&(prior.data?.reviewRevision>data.reviewRevision||prior.data?.run?.revision>data.run?.revision)?{...prior,stale:true}:{scope:protocolScope,data,stale:false})
  }).catch(()=>{if(!c.signal.aborted&&protocolScopeRef.current===protocolScope)setProtocolRead(prior=>({scope:protocolScope,data:prior?.scope===protocolScope?prior.data:null,stale:true}))})
  return()=>c.abort()
 },[accountId,runId,protocolId,day.sessionId,lang,protocolScope,day.scenarioVersion,clockStatus,protocolRefresh])
 const completed=clock?.status==='time_limit'||day.status==='time_limit'
 const [recovery,setRecovery]=useState(null)
 const recoveryBusy=useRef(false)
 const liveAvailable=runId?savedProtocol?.liveAvailable===true:preview?.scope===protocolScope&&preview.liveAvailable===true
 const recoveryScope=JSON.stringify([accountId,run?.id??null,day.sessionId,coach,lang,template?.templateVersion,storageConsent,
  run?.revision??0,savedProtocol?.reviewRevision??0])
 const recoveryScopeRef=useRef(recoveryScope);recoveryScopeRef.current=recoveryScope
 useEffect(()=>{
  if(!template||completed||fault||!['idle','paused'].includes(phase))return
  const controller=new AbortController(),scope=recoveryScope
  setRecovery({scope,status:'loading'});recoveryBusy.current=false
  const input={runId:run?.id??null,sessionId:day.sessionId,personaId:coach,locale:lang,templateVersion:template.templateVersion,storageConsent}
  appFetch('anti-stress/session',{type:'prepare_recovery',...input},'PATCH',{accountId,signal:controller.signal}).then(({recovery:prepared})=>{
   if(controller.signal.aborted||recoveryScopeRef.current!==scope)return
   if(!prepared?.request||Object.entries(input).some(([key,value])=>prepared.request[key]!==value)||
      !Array.isArray(prepared.modes)||!prepared.modes.length||prepared.modes.some(mode=>!['start','continue','restart'].includes(mode))||
      typeof prepared.challenge!=='string'||!Array.isArray(prepared.snapshot)||!prepared.preview)throw Error('RECOVERY_BINDING')
   setRecovery({scope,status:'ready',prepared})
  }).catch(()=>{if(!controller.signal.aborted&&recoveryScopeRef.current===scope)setRecovery({scope,status:'error'})})
  return()=>controller.abort()
 },[recoveryScope,phase,completed,fault,protocolRefresh])
 async function confirmRecovery(mode){
  const current=recovery
  if(recoveryBusy.current||current?.scope!==recoveryScope||current.status!=='ready'||!current.prepared.modes.includes(mode)||!liveAvailable)return
  recoveryBusy.current=current;setRecovery({...current,status:'confirming'})
  try{
   const prepared=current.prepared
   const {recovery:grant}=await appFetch('anti-stress/session',{type:'confirm_recovery',request:prepared.request,
    snapshot:prepared.snapshot,challenge:prepared.challenge,mode,confirmed:true},'PATCH',{accountId})
   if(recoveryScopeRef.current!==current.scope)return
   if(grant?.mode!==mode||typeof grant.proof!=='string'||JSON.stringify(grant.request)!==JSON.stringify(prepared.request)||
      JSON.stringify(grant.snapshot)!==JSON.stringify(prepared.snapshot))throw Error('RECOVERY_BINDING')
   // A later, explicit Play gesture supplies voice permission; S00 never captures audio.
   setRecovery({...current,status:'confirmed',grant})
  }catch{if(recoveryScopeRef.current===current.scope)setRecovery({...current,status:'error'})}
  finally{if(recoveryBusy.current===current)recoveryBusy.current=false}
 }
 const recoveryGrant=recovery?.scope===recoveryScope&&recovery.status==='confirmed'?recovery.grant:null
 const canStart=Boolean(liveAvailable&&recoveryGrant&&template&&!protocolRead?.stale&&identity.status==='ready'&&voiceName&&!fault&&!completed&&!stopping&&
  (run?run.access==='free'&&run.currentDay===day.day&&['not_started','paused'].includes(day.status):!clock))
 const selection={accountId,...(template?{expectedTemplateVersion:template.templateVersion,scenarioVersion:template.schemaVersion}:{}),runId:run?.id??null,protocolId:day.protocolId,sessionId:day.sessionId,personaId:coach,minimumElapsedMs:run?elapsed:0,storageConsent,...(recoveryGrant?{recovery:recoveryGrant}:{})}
 function onClosed(receipt){
  if(!receipt.terminalVerified&&receipt.status!=='not_started'){setFault(true);return}
  if(!run&&receipt.terminalVerified&&receipt.binding?.runId===clockRef.current?.runId&&receipt.binding?.protocolId===clockRef.current?.protocolId)onRefresh()
 }
 const onClock=(ack,selected)=>{
  if(selected.personaId!==coach)return false
  const next=projectAntiStressPanelClock({previous:clockRef.current,selection:selected,owner:accountId,ack})
  if(!next)return false
  clockRef.current=next;setClock(next)
  if(ack.reviewRevision>minimumReview.current.revision){
   minimumReview.current={scope:protocolScope,revision:ack.reviewRevision}
   setProtocolRefresh(n=>n+1)
  }
  return true
 }
 async function finish(change=false){
  if(stopping)return false
  setStopping(true)
  try{
   const verified=await speech.current?.finishCourseSegment?.(change)
   if(verified!==true){setFault(true);return false}
   setInput('');setOutput('');setPhase('idle');setProtocolRefresh(n=>n+1)
   return true
  }finally{setStopping(false)}
 }
 async function changeCoach(next){
  if(next===coach)return
  if(['idle','paused'].includes(phase)||await finish(true)){setRecovery(null);setCoach(next)}
 }
 const title=ANTI_STRESS_COURSE.sessions.find(x=>x.id===day.sessionId)?.title[lang]
 return <section data-anti-stress-live-panel style={{display:'grid',gap:10,border:'1px solid #d9cebe',padding:12,borderRadius:12}}>
  <h3>{t.title} · {title}</h3>
  <p id={noticeId}>{t.notice}</p>
  {!voiceName&&<p role="status">{({ru:'Утверждённый голос для этого языка пока недоступен.',en:'An approved voice for this language is not available yet.',es:'Aún no hay una voz aprobada para este idioma.'})[lang]}</p>}
  {identity.status==='unavailable'&&<p role="alert">{({ru:'Не удалось проверить профиль. Обновите сохранённую сессию.',en:'Could not verify your profile. Refresh the saved session.',es:'No se pudo verificar tu perfil. Actualiza la sesión guardada.'})[lang]}</p>}
  <label><input type="checkbox" checked={storageConsent} disabled={stopping||!['idle','paused'].includes(phase)} onChange={e=>setStorageConsent(e.target.checked)}/>{({ru:'Сохранить распознанные завершённые реплики этой части разговора в моём приватном Daybook. При продолжении передать коучу только статусы ранее проверенных полей этой сессии. Незавершённые реплики могут не сохраниться.',en:'Save recognized completed turns from this connection in my private Daybook. On resume, share only the status of previously reviewed fields in this session with the coach. Incomplete turns may not be saved.',es:'Guardar los turnos completos reconocidos de esta conexión en mi Daybook privado. Al reanudar, compartir con el coach solo el estado de los campos revisados de esta sesión. Los turnos incompletos podrían no guardarse.'})[lang]}</label>
  <label>{t.coach} <select value={coach} disabled={stopping||completed||fault||(!run&&!!clock)} onChange={e=>void changeCoach(e.target.value)}>{PUBLIC_COACH_PERSONAS.map(p=><option key={p.id} value={p.id}>{localCoachText(p.name,lang)}</option>)}</select></label>
  {(preview?.scope===protocolScope&&preview.error||protocolRead?.scope===protocolScope&&protocolRead.stale)&&<p role="alert">{({en:'Could not verify the session template.',ru:'Не удалось проверить шаблон сессии.',es:'No se pudo verificar la plantilla de sesión.'})[lang]} <button type="button" onClick={()=>setProtocolRefresh(n=>n+1)}>{t.refresh}</button></p>}
  {template?<AntiStressProgress selection={{...selection,runId,protocolId,template}} locale={lang} elapsedMs={elapsed} data={protocolRead?.scope===protocolScope?protocolRead.data:null} stale={protocolRead?.scope===protocolScope&&protocolRead.stale}/>:<p role="status">{({en:'Loading session checkpoints…',ru:'Загрузка пунктов сессии…',es:'Cargando los puntos de la sesión…'})[lang]}</p>}<span>{Math.floor(elapsed/60000)}:{String(Math.floor(elapsed/1000)%60).padStart(2,'0')} / 15:00</span>
  {!liveAvailable&&<p role="status" data-anti-stress-live-unavailable>{({ru:'Приватный голосовой запуск пока недоступен. Сохранённые записи доступны в Daybook.',en:'Private voice launch is not available yet. Saved records remain available in Daybook.',es:'El inicio de voz privado aún no está disponible. Los registros guardados siguen disponibles en Daybook.'})[lang]}</p>}
  {!completed&&<section data-anti-stress-s00>
   {recovery?.scope===recoveryScope&&recovery.prepared&&<CoachRecoveryActions locale={lang}
    disabled={!liveAvailable||recovery.status!=='ready'||stopping}
    {...recovery.prepared.preview}
    previousCoachName={localCoachText(PUBLIC_COACH_PERSONAS.find(persona=>persona.id===recovery.prepared.preview.previousCoachId)?.name,lang)}
    choices={recovery.prepared.modes.map(id=>({id,label:({
     start:{en:'Start session',ru:'Начать сессию',es:'Comenzar sesión'},
     continue:{en:'Continue',ru:'Продолжить',es:'Continuar'},
     restart:{en:'Restart',ru:'Начать заново',es:'Empezar de nuevo'}
    })[id][lang]}))} onChoose={mode=>void confirmRecovery(mode)}/>}
   {recovery?.status==='loading'&&<p role="status">{({en:'Checking saved session context…',ru:'Проверяем контекст сохранённой сессии…',es:'Comprobando el contexto de la sesión guardada…'})[lang]}</p>}
   {recovery?.status==='error'&&<p role="alert">{({en:'Session context changed or is unavailable. Refresh before continuing.',ru:'Контекст изменился или недоступен. Обновите сессию перед продолжением.',es:'El contexto cambió o no está disponible. Actualiza antes de continuar.'})[lang]}</p>}
  </section>}
  {completed?<p role="status">{t.done}</p>:<MyCoachGeminiLive ref={speech} locale={lang} personaId={coach} courseSessionId={day.sessionId} playNoticeId={noticeId} voiceName={voiceName||''} privateGreetingText={privateSalutation} therapyRelaySelection={selection} onTherapyRelayClock={onClock} onTherapyRelayClosed={onClosed}
    enabled={canStart||(!fault&&['loading','listening','thinking','speaking','paused'].includes(phase))} canStart={canStart} elapsedSeconds={Math.floor(elapsed/1000)}
    onVoiceStateChange={v=>setPhase(v.phase)} onInputInterim={setInput} onOutputInterim={setOutput}
    onInputFinal={text=>{setInput(text);return false}} onOutputFinal={text=>setOutput(text)} />}
  {(input||output)&&<div><small>{t.captions}</small><p>{input}</p><p>{output}</p></div>}
  {fault&&<p role="alert">{t.unverified}</p>}
  {!completed&&phase!=='idle'&&<button type="button" disabled={stopping} onClick={()=>void finish()}>{t.stop}</button>}
  <button type="button" disabled={stopping||!['idle','paused'].includes(phase)} onClick={onRefresh}>{t.refresh}</button>
 </section>
}
