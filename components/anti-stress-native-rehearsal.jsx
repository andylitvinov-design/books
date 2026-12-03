'use client'
import {forwardRef,useEffect,useImperativeHandle,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Mic,MicOff,Play,PhoneOff,Video,VideoOff,Volume2,VolumeX,MessageCircle,LoaderCircle,ChevronDown,ArrowLeft,Maximize2,Minimize2} from 'lucide-react'
import {GeminiLivePcmPlayer,GeminiLivePcmResampler,geminiLivePcmMessage,geminiLiveAudioRms,geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerPracticeCanResume,geminiLiveStartMessage,readGeminiLiveServerMessage,appendGeminiLiveTranscript} from '@/lib/coaching/gemini-live-transport.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {ANTI_STRESS_SESSION_IDS} from '@/lib/coaching/coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_COURSE} from '@/lib/coaching/anti-stress-course.mjs'
import MyCoachMotionMedia from './my-coach-motion-media'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import NativeRehearsalProtocol from './native-rehearsal-protocol'
import SessionProgressRail from './session-progress-rail'
import {coachMinuteRuler} from '@/lib/coaching/session-timebox.mjs'
import {createNativeRehearsalCapture,nativeRehearsalProtocolSpec,nativeRehearsalStageRail} from '@/lib/coaching/native-rehearsal-protocol.mjs'
import {createAntiStressGuidedVoicePacer} from '@/lib/coaching/anti-stress-guided-voice.mjs'
import {NativeCoachInputGate} from '@/lib/coaching/native-coach-input-gate.mjs'
import {NativePracticeResumeSlot,canResumeNativePractice} from '@/lib/coaching/native-practice-resume.mjs'
import styles from './my-coach-greeting-gate.module.css'
import dialogue from './my-coach-live-dialogue.module.css'

// Browser-memory only: no transcript, handle or credential is written to persistent storage.
const suspendedPractice=new NativePracticeResumeSlot()
const miniTopics=Object.freeze([ANTI_STRESS_MINI_SESSION_ID])
const topics=Object.freeze({'anti-stress':ANTI_STRESS_SESSION_IDS,clarity:['clarity_day_1','clarity_day_2','clarity_day_3'],acquaintance:['acquaintance_public']})
const words={
 en:{titles:{'anti-stress':'Anti-Stress · Inner Balance','clarity':'Goal Clarity','acquaintance':'Meet your coach'},topics:{'anti-stress':['My Ground','My Calm','My Resource'],clarity:['Discover yourself','Find direction and support','Define a goal'],acquaintance:['General introduction']},notice:'18+ · General or fictional examples only. Google may use audio to improve models. No personal, health or confidential information. Existing Free key; billing is not checked live.',agree:'I consent to this nonpersonal voice practice.',start:'Start live microphone',stop:'End conversation',connecting:'Connecting to Gemini…',listening:'Listening',speaking:'Coach speaking',reconnecting:'Reconnecting…',ended:'Conversation ended',you:'You',coach:'Coach',transcript:'Conversation',empty:'Spoken words will appear here.',retry:'Check voice again',prior:'Previously verified practice',local:'Practice transcript is not saved.',errors:{feature_disabled:'The existing Free Gemini voice configuration is unavailable.',allowance_unavailable:'The shared Free Live allowance is unavailable.',connection_check_failed:'Could not check the voice connection.',mic:'Microphone access failed. Check browser permission.',audio:'Audio could not start on this device.',NATIVE_TOKEN_OWNER_REQUIRED:'Owner sign-in required.',NATIVE_TOKEN_CONSENT_REQUIRED:'Voice consent is required.',NATIVE_TOKEN_AUTH:'Google rejected the existing Free key or model access (G-L21).',NATIVE_TOKEN_MODEL:'The selected Gemini Live model is unavailable (G-L22).',NATIVE_TOKEN_SETUP:'Google rejected the voice setup (G-L23).',NATIVE_TOKEN_QUOTA:'Gemini Free quota is unavailable (G-L24).',COACHING_FREE_DAILY_BUSY:'A previous voice window is still reserved.',NATIVE_TOKEN_BUSY:'A previous voice window is still reserved.',COACHING_FREE_DAILY_LIMIT:'Daily Free voice allowance exhausted.',NATIVE_TOKEN_NETWORK:'The token request could not reach Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'The voice token expired before connection (G-L26).',NATIVE_TOKEN_INVALID:'Gemini returned an invalid voice credential (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'The voice credential could not be issued (G-L28).',NATIVE_TOKEN_SELECTION:'Invalid selected session (G-L37).',NATIVE_TOKEN_CONFIG:'Invalid server voice configuration (G-L38).',NATIVE_TOKEN_WINDOW:'Invalid server deadline (G-L39).',NATIVE_TOKEN_WINDOW_EXPIRED:'Voice reservation expired before mint (G-L40).',NATIVE_TOKEN_WINDOW_OVER_MAX:'Reserved deadline exceeds session limit (G-L41).',NATIVE_TOKEN_ABORTED_BEFORE_MINT:'Request stopped before contacting Google (G-L42).',NATIVE_TOKEN_LOCAL_SETUP:'Server could not prepare voice configuration (G-L43).',NATIVE_TOKEN_PROVIDER_TIMEOUT:'Google token request timed out (G-L44).',NATIVE_TOKEN_PROVIDER_OUTAGE:'Google Live token service is temporarily unavailable (G-L34). No automatic paid fallback.',NATIVE_TOKEN_PROVIDER_HTTP:'Google returned an unexpected token-service status (G-L35).',ACCESS_DENIED:'The server denied access to the voice allowance (G-L36).',RATE_LIMITED:'Too many voice starts. Try again after the rate limit resets.',socket:'Gemini WebSocket connection failed (G-L29).',setup:'Gemini did not confirm audio setup (G-L30).',provider:'Gemini rejected or interrupted the connection (G-L31).',playback:'Gemini audio could not be played (G-L32).',buffer:'The audio connection is overloaded (G-L33).'}},
 ru:{titles:{'anti-stress':'Антистресс · Внутренняя опора','clarity':'Ясность цели','acquaintance':'Знакомство с коучем'},topics:{'anti-stress':['Моя опора','Моё спокойствие','Мой ресурс'],clarity:['Познать себя','Понять направление и опору','Определить цель'],acquaintance:['Общее знакомство']},notice:'18+ · Только общие или вымышленные примеры. Google может использовать звук для улучшения моделей. Без личных, медицинских и конфиденциальных данных. Используется существующий Free-ключ; биллинг онлайн не проверяется.',agree:'Согласен на неперсональную голосовую практику.',start:'Начать живой разговор',stop:'Завершить диалог',connecting:'Подключение к Gemini…',listening:'Слушаю',speaking:'Коуч говорит',reconnecting:'Восстанавливаем связь…',ended:'Разговор завершён',you:'Вы',coach:'Коуч',transcript:'Диалог',empty:'Здесь появится расшифровка речи.',retry:'Проверить голос снова',prior:'Ранее подтверждённая практика',local:'Расшифровка практики не сохраняется.',errors:{feature_disabled:'Недоступна существующая конфигурация бесплатного голоса Gemini.',allowance_unavailable:'Общий бесплатный лимит Gemini Live недоступен.',connection_check_failed:'Не удалось проверить голосовое соединение.',mic:'Не удалось открыть микрофон. Проверьте разрешение браузера.',audio:'Не удалось запустить звук на устройстве.',NATIVE_TOKEN_OWNER_REQUIRED:'Требуется вход владельца.',NATIVE_TOKEN_CONSENT_REQUIRED:'Требуется согласие на голосовую практику.',NATIVE_TOKEN_AUTH:'Google отклонил существующий Free-ключ или доступ к модели (G-L21).',NATIVE_TOKEN_MODEL:'Модель Gemini Live недоступна (G-L22).',NATIVE_TOKEN_SETUP:'Google отклонил настройки голоса (G-L23).',NATIVE_TOKEN_QUOTA:'Недоступна бесплатная квота Gemini (G-L24).',COACHING_FREE_DAILY_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',NATIVE_TOKEN_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',COACHING_FREE_DAILY_LIMIT:'Дневной бесплатный голосовой лимит исчерпан.',NATIVE_TOKEN_NETWORK:'Не удалось получить токен Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'Токен голоса истёк до подключения (G-L26).',NATIVE_TOKEN_INVALID:'Gemini вернул некорректный токен (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'Не удалось выдать токен голоса (G-L28).',NATIVE_TOKEN_SELECTION:'Неверно выбрана сессия (G-L37).',NATIVE_TOKEN_CONFIG:'Неверная конфигурация голоса (G-L38).',NATIVE_TOKEN_WINDOW:'Некорректный срок сессии (G-L39).',NATIVE_TOKEN_WINDOW_EXPIRED:'Резерв истёк до выдачи токена (G-L40).',NATIVE_TOKEN_WINDOW_OVER_MAX:'Срок резерва превышает лимит сессии (G-L41).',NATIVE_TOKEN_ABORTED_BEFORE_MINT:'Запрос прерван до обращения к Google (G-L42).',NATIVE_TOKEN_LOCAL_SETUP:'Сервер не сформировал конфигурацию голоса (G-L43).',NATIVE_TOKEN_PROVIDER_TIMEOUT:'Истекло время ответа Google (G-L44).',NATIVE_TOKEN_PROVIDER_OUTAGE:'Сервис голосовых токенов Google временно недоступен (G-L34). Платный режим не включается.',NATIVE_TOKEN_PROVIDER_HTTP:'Неожиданный статус сервиса токенов Google (G-L35).',ACCESS_DENIED:'Сервер отклонил доступ к голосовому лимиту (G-L36).',RATE_LIMITED:'Слишком много запусков. Попробуйте после сброса ограничения.',socket:'Не удалось открыть WebSocket Gemini (G-L29).',setup:'Gemini не подтвердил настройки звука (G-L30).',provider:'Gemini отклонил или прервал соединение (G-L31).',playback:'Не удалось воспроизвести звук Gemini (G-L32).',buffer:'Голосовой канал перегружен (G-L33).'}}
}
const safeError=(t,code)=>t.errors[code]||t.errors.NATIVE_TOKEN_UNAVAILABLE
const clock=seconds=>Math.floor(Math.max(0,seconds)/60)+':'+String(Math.max(0,seconds)%60).padStart(2,'0')

export function nativeVoiceStartNotice(locale){
 return locale==='ru'?'18+ · Выбор голосового формата означает согласие на передачу голоса Google Gemini Free (возможно обучение моделей). Только общие или вымышленные примеры, без личных, медицинских и конфиденциальных данных.':'18+ · Choosing live voice consents to sending audio to Google Gemini Free (may be used to train models). General or fictional examples only; no personal, health or confidential information.'
}
export default forwardRef(function AntiStressNativeRehearsal({accountId,personaId,locale,program='anti-stress',initialTopic=null,onBack},ref){
 const mini=program==='anti-stress'&&initialTopic===ANTI_STRESS_MINI_SESSION_ID
 const t=words[locale],ids=mini?miniTopics:topics[program],active=useRef(null)
 const title=mini?(locale==='ru'?'Антистресс Мини':'Anti-Stress Mini'):t?.titles[program]
 const unit=locale==='ru'?'мин':'min'
 const query='?mode='+program+'-native',path='/api/app/my-coach/live-relay'+query
 const [attempt,setAttempt]=useState(0)
 const [capability,setCapability]=useState(null),[topic,setTopic]=useState(ids?.includes(initialTopic)?initialTopic:ids?.[0]),[phase,setPhase]=useState('idle')
 const [notice,setNotice]=useState(''),[turns,setTurns]=useState([]),[drafts,setDrafts]=useState({user:'',assistant:''}),[remaining,setRemaining]=useState(null)
 const [sampleProtocol,setSampleProtocol]=useState(null),[elapsed,setElapsed]=useState(0),[matchedStageId,setMatchedStageId]=useState(null)
 const transcriptRef=useRef(null),waveRef=useRef(null),readinessRef=useRef(null)
 const [micMuted,setMicMuted]=useState(false),[outputMuted,setOutputMuted]=useState(false),[portraitVisible,setPortraitVisible]=useState(true)
 const [expanded,setExpanded]=useState(false)
 const ru=locale==='ru'
 const persona=getCoachPersona(personaId)
 const name=localCoachText(persona?.name,locale)||t?.coach
 const backLabel=ru?'К выбору сессий':'Back to session selection'
 const controls=ru?{video:'Показать видео',hideVideo:'Скрыть видео',mute:'Выключить микрофон',unmute:'Включить микрофон',speaker:'Выключить звук',speakerOn:'Включить звук',muted:'Микрофон выключен',privacy:'Условия голосового диалога'}:{video:'Show video',hideVideo:'Hide video',mute:'Mute microphone',unmute:'Unmute microphone',speaker:'Mute speaker',speakerOn:'Unmute speaker',muted:'Microphone muted',privacy:'Voice conversation terms'}
 const progress=program==='clarity'?capability?.clarityProgress:null
 const available=capability?.available===true&&capability.model==='gemini-3.1-flash-live-preview'
 const running=['connecting','listening','speaking','reconnecting'].includes(phase)
 const scope={accountId,personaId,locale,program}
 const pausedLabel=ru?'Продолжить диалог':'Resume conversation'
 const spec=useMemo(()=>t&&ids?.includes(topic)?nativeRehearsalProtocolSpec(program,topic,locale):null,[t,ids,program,topic,locale])
 function clean(r){
  if(!r)return
  r.closed=true;r.ready=false;r.abort.abort();r.protocolCapture?.resetBoundary();r.practicePacer?.reset()
  clearTimeout(r.timer);clearTimeout(r.setupTimer);clearTimeout(r.reconnectTimer);clearInterval(r.interval)
  if(r.visibilityHandler)document.removeEventListener('visibilitychange',r.visibilityHandler)
  try{r.socket?.close(1000,'practice ended')}catch{}
  r.token=null;r.resumeHandle=null
  if(r.node?.port)r.node.port.onmessage=null
  if(r.node)r.node.onaudioprocess=null
  for(const node of [r.node,r.source,r.sink])try{node?.disconnect()}catch{}
  r.stream?.getTracks().forEach(track=>track.stop());r.player?.stop()
  void r.context?.close().catch(()=>{});restoreCoachIos27LiveDuplex(navigator)
 }
 function remember(r){
  if(!canResumeNativePractice(r,Date.now()))return false
  return suspendedPractice.put(scope,{
   courseSessionId:r.courseSessionId,token:r.token,resumeHandle:r.resumeHandle,
   expiresAtMs:r.expiresAtMs,connectedAt:r.connectedAt,started:r.started,
   reconnects:r.reconnects,turns:r.turns,protocolCapture:r.protocolCapture
  })
 }
 function stop(r,next='ended',code=null,allowPause=true){
  if(!r||active.current!==r)return
  const paused=(next==='paused'||Boolean(code))&&allowPause&&remember(r)
  active.current=null;clean(r);setPhase(paused?'paused':next==='paused'?'error':next);setRemaining(paused?Math.max(0,Math.ceil((r.expiresAtMs-Date.now())/1000)):null);setMicMuted(false);setOutputMuted(false)
  setDrafts({user:'',assistant:''})
  waveRef.current?.style.setProperty('--coach-mic-level','0')
  setNotice(paused?pausedLabel:code?safeError(t,code):next==='paused'?safeError(t,'provider'):'')
 }
 function end(){
  suspendedPractice.clear(scope)
  if(active.current)stop(active.current)
  else {setPhase('ended');setRemaining(null);setNotice('')}
 }
 function toggleMic(){
  const r=active.current
  if(!r?.ready||r.closed)return
  r.micMuted=!r.micMuted;r.practicePacer?.reset()
  r.stream?.getAudioTracks().forEach(track=>{track.enabled=!r.micMuted})
  if(r.micMuted){
   waveRef.current?.style.setProperty('--coach-mic-level','0')
   try{if(r.socket?.readyState===1)r.socket.send(JSON.stringify({realtimeInput:{audioStreamEnd:true}}))}catch{stop(r,'error','socket');return}
  }
  setMicMuted(r.micMuted)
 }
 function toggleSpeaker(){
  const r=active.current
  if(!r||r.closed)return
  r.outputMuted=!r.outputMuted;r.practicePacer?.reset();r.player?.setMuted(r.outputMuted);setOutputMuted(r.outputMuted)
 }
 useLayoutEffect(()=>{
  setCapability(null);setPhase('idle');setNotice('');setSampleProtocol(null);setElapsed(0);setMatchedStageId(null);setTurns([]);setDrafts({user:'',assistant:''});setMicMuted(false);setOutputMuted(false);setPortraitVisible(true)
  if(!accountId||!t||!ids?.length)return
  const saved=suspendedPractice.peek(scope,ids)
  if(saved){
   setTopic(saved.courseSessionId);setPhase('paused');setNotice(pausedLabel)
   setTurns(saved.turns);setSampleProtocol(saved.protocolCapture.snapshot());setMatchedStageId(saved.protocolCapture.stageId()||null)
   setRemaining(Math.max(0,Math.ceil((saved.expiresAtMs-Date.now())/1000)))
   setElapsed(Math.min(geminiOwnerPracticeWindow(program,saved.courseSessionId),Math.max(0,Math.floor((performance.now()-saved.connectedAt)/1000))))
  }
  const abort=new AbortController()
  readinessRef.current=fetch(path,{credentials:'same-origin',cache:'no-store',signal:abort.signal})
   .then(r=>r.ok?r.json():{available:false,reason:'connection_check_failed'})
   .catch(()=>({available:false,reason:'connection_check_failed'}))
   .then(v=>{if(!abort.signal.aborted){setCapability(v);if(!active.current&&!suspendedPractice.peek(scope,ids)&&!ids.includes(initialTopic)&&ids.includes(v?.clarityProgress?.activeSessionId))setTopic(v.clarityProgress.activeSessionId)}return v})
  return ()=>{abort.abort();readinessRef.current=null;const r=active.current;active.current=null;remember(r);clean(r)}
 },[accountId,personaId,locale,program,t,path,ids,attempt,initialTopic])
 useEffect(()=>{if(transcriptRef.current)transcriptRef.current.scrollTop=transcriptRef.current.scrollHeight},[turns,drafts])
 function flush(r,role){
  const value=(role==='user'?r.input:r.output).trim()
  if(!value)return
  if(role==='user'){r.input='';r.interim=''}else r.output=''
  r.turns=[...r.turns,{role,text:value}].slice(-40);setTurns(r.turns)
 }
 function reconnect(r){
  if(!canResumeNativePractice(r,Date.now())){stop(r,'error','provider',false);return}
  if(document.visibilityState==='hidden'||r.reconnects>=2){stop(r,'paused','provider');return}
  r.reconnects++;r.ready=false;r.practicePacer?.reset();r.player?.stop();r.inputGate.reset(performance.now());r.protocolCapture?.resetBoundary();r.input='';r.interim='';r.output='';setDrafts({user:'',assistant:''})
  const old=r.socket;r.socket=null
  try{old?.close(1000,'resume')}catch{}
  clearTimeout(r.setupTimer);setPhase('reconnecting')
  r.reconnectTimer=setTimeout(()=>{if(active.current===r&&!r.closed)connect(r,true)},350*r.reconnects)
 }
 function connect(r,resume=false){
  if(active.current!==r||r.closed)return
  if(Date.now()>=r.expiresAtMs){stop(r);return}
  let socket
  try{socket=new WebSocket(geminiLiveSocketUrl(r.token.token));socket.binaryType='arraybuffer'}
  catch{stop(r,'error','socket');return}
  r.socket=socket;r.ready=false
  const current=()=>active.current===r&&!r.closed&&r.socket===socket
  socket.onopen=()=>{
   if(!current())return
   try{socket.send(JSON.stringify(geminiOwnerPracticeSetup(r.token.model,r.token.voiceName,locale,program,r.courseSessionId,resume?r.resumeHandle:null)))}
   catch{stop(r,'error','setup')}
  }
  socket.onmessage=e=>{
   if(!current())return
   try{
    const raw=e.data instanceof ArrayBuffer?new TextDecoder('utf-8',{fatal:true}).decode(e.data):e.data
    if(typeof raw!=='string'||raw.length>600000)throw Error()
    const value=JSON.parse(raw)
    if(value.error||value.toolCall){stop(r,'error','provider');return}
    const packet=readGeminiLiveServerMessage(raw)
    if(packet.resumable===true&&packet.resumeHandle)r.resumeHandle=packet.resumeHandle
    if(packet.setupComplete){
     if(r.ready)throw Error()
     clearTimeout(r.setupTimer);r.ready=true;setPhase('listening')
     // Exactly the old application-owned greeting cue, not human speech.
     if(!r.started){r.started=true;r.connectedAt=performance.now();setElapsed(0);r.inputGate.beginCoachTurn();socket.send(JSON.stringify(geminiLiveStartMessage()))}
    }
    if(!r.ready)return
    if(packet.audio.length||packet.output)r.inputGate.beginCoachTurn()
    if(packet.audio.length)r.practicePacer?.noteAudio()
    // Use identical human-input evidence for the transcript, pacer and protocol.
    const observed=r.inputGate.observedContent(value.serverContent)
    r.practicePacer?.observe(observed,Date.now(),Math.max(0,Math.floor((performance.now()-r.connectedAt)/1000)))
    const sample=r.protocolCapture?.observe(observed,Date.now())
    if(sample)setSampleProtocol(sample)
    setMatchedStageId(r.protocolCapture?.stageId()||null)
    if(r.inputGate.userSpeech&&packet.interim)r.interim=packet.interim.slice(0,2000)
    if(r.inputGate.userSpeech&&packet.input){r.input=appendGeminiLiveTranscript(r.input,packet.input,2000);r.interim=''}
    if(packet.output){flush(r,'user');r.output=appendGeminiLiveTranscript(r.output,packet.output,2000)}
    if(packet.interrupted){r.player.stop();r.inputGate.playbackEnd(performance.now());r.inputGate.finishCoachTurn();flush(r,'assistant');setPhase('listening')}
    for(const data of packet.audio)if(!r.player.append(data))throw Error()
    if(packet.turnComplete){flush(r,'user');flush(r,'assistant');r.inputGate.finishCoachTurn()}
    setDrafts({user:r.input||r.interim,assistant:r.output})
    if(packet.goAway){if(r.canResume&&r.resumeHandle)reconnect(r);else stop(r,'error','provider')}
   }catch{stop(r,'error','provider')}
  }
  socket.onerror=()=>{if(current()){if(r.started&&r.resumeHandle&&r.canResume)reconnect(r);else stop(r,'error','socket')}}
  socket.onclose=e=>{
   if(!current())return
   if(Date.now()>=r.expiresAtMs-1000){stop(r);return}
   if(r.started&&r.canResume&&r.resumeHandle&&e.code!==1008){reconnect(r);return}
   stop(r,'error',r.ready?'provider':'socket',e.code!==1008)
  }
  clearTimeout(r.setupTimer);r.setupTimer=setTimeout(()=>{if(current()&&!r.ready){if(resume&&r.resumeHandle)reconnect(r);else stop(r,'error','setup')}},15000)
 }
 async function start(trusted,selectedTopic=topic){
  if(trusted!==true||!accountId||capability?.available===false||active.current||!ids?.includes(selectedTopic)||document.visibilityState==='hidden')return
  const readiness=readinessRef.current
  if(!readiness)return
  const saved=suspendedPractice.take(scope,[selectedTopic])
  const r={courseSessionId:selectedTopic,turns:[],canResume:geminiOwnerPracticeCanResume(program,selectedTopic),ready:false,closed:false,context:null,stream:null,socket:null,abort:new AbortController(),input:'',output:'',interim:'',reconnects:0,started:false,resumeHandle:null,micMuted:false,outputMuted:false,inputGate:new NativeCoachInputGate()}
  // Keep only a local fictional candidate projection, never a provider proof.
  if(saved)Object.assign(r,saved,{reconnects:saved.reconnects+1})
  else r.protocolCapture=createNativeRehearsalCapture(crypto.randomUUID(),nativeRehearsalProtocolSpec(program,selectedTopic,locale))
  if(program==='anti-stress')r.practicePacer=createAntiStressGuidedVoicePacer(selectedTopic,locale)
  active.current=r;setTopic(selectedTopic);setElapsed(saved?Math.max(0,Math.floor((performance.now()-r.connectedAt)/1000)):0);setMatchedStageId(r.protocolCapture.stageId()||null);setSampleProtocol(r.protocolCapture.snapshot());setPhase(saved?'reconnecting':'connecting');setNotice('');setTurns(r.turns);setDrafts({user:'',assistant:''});setRemaining(saved?Math.max(0,Math.ceil((r.expiresAtMs-Date.now())/1000)):null)
  const current=()=>active.current===r&&!r.closed
  r.visibilityHandler=()=>{if(document.visibilityState==='hidden')stop(r,'paused')}
  document.addEventListener('visibilitychange',r.visibilityHandler)
  let step='audio'
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio||!navigator.mediaDevices?.getUserMedia){stop(r,'error','mic');return}
   prepareCoachIos27LiveDuplex(navigator)
   r.context=new Audio({latencyHint:'interactive'})
   const resumed=r.context.resume();void resumed.catch(()=>{})
   // Unlock playback in the trusted click, but never request microphone
   // permission before the actual owner capability has admitted this format.
   const verified=await readiness;if(!current())return
   if(verified?.available!==true||verified.model!=='gemini-3.1-flash-live-preview'){stop(r,'error',verified?.reason==='owner_required'?'NATIVE_TOKEN_OWNER_REQUIRED':verified?.reason||'connection_check_failed');return}
   step='mic'
   r.stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   if(!current()){r.stream.getTracks().forEach(track=>track.stop());return}
   step='audio';await resumed;if(!current())return
   activateCoachIos27LiveDuplex(navigator)
   let resampler=new GeminiLivePcmResampler(r.context.sampleRate)
   let captureHeld=false
   r.player=new GeminiLivePcmPlayer(r.context,{
    onStart:()=>{if(current()){r.inputGate.playbackStart();r.practicePacer?.playbackStart();setPhase('speaking')}},onEnd:()=>{if(current()&&r.ready){r.inputGate.playbackEnd(performance.now());r.practicePacer?.playbackEnd(Date.now());setPhase('listening')}},onError:()=>stop(r,'error','playback')
   })
   r.player.setMuted(r.outputMuted)
   const capture=chunk=>{
    if(!current()||!r.ready||r.micMuted||r.socket?.readyState!==1)return
    if(Date.now()>=r.expiresAtMs){stop(r);return}
     // Suppress speaker audio and acoustic tail on both capture paths.
     if(!r.inputGate.canSend(performance.now())){
      if(!captureHeld){captureHeld=true;resampler=new GeminiLivePcmResampler(r.context.sampleRate)}
      waveRef.current?.style.setProperty('--coach-mic-level','0');return
     }
     captureHeld=false
     try{
     if(r.socket.bufferedAmount>200000)throw Error()
     const samples=chunk instanceof Float32Array?chunk:new Float32Array(chunk)
     const level=geminiLiveAudioRms(samples)
     if(level>0.012)r.practicePacer?.cancelActive()
     waveRef.current?.style.setProperty('--coach-mic-level',String(Math.min(1,level*5)))
     const pcm=resampler.push(samples)
     if(pcm.length){r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)));r.inputGate.noteSentFrame(level,samples.length/r.context.sampleRate*1000)}
    }catch{stop(r,'error','buffer')}
   }
   if(r.context.audioWorklet?.addModule&&typeof window.AudioWorkletNode==='function'){
    try{
     await r.context.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js')
     if(!current())return
     r.node=new window.AudioWorkletNode(r.context,'holistic-gemini-live-capture')
     r.node.port.onmessage=e=>capture(e.data)
    }catch{r.node=null}
   }
   if(!current())return
   if(!r.node){
    r.node=r.context.createScriptProcessor(2048,1,1)
    r.node.onaudioprocess=e=>capture(new Float32Array(e.inputBuffer.getChannelData(0)))
   }
   r.sink=r.context.createGain();r.sink.gain.value=0;r.sink.connect(r.context.destination)
   r.node.connect(r.sink);r.source=r.context.createMediaStreamSource(r.stream);r.source.connect(r.node)
   let token=saved?.token
   if(!saved){
   step='NATIVE_TOKEN_NETWORK'
   const response=await fetch('/api/app/my-coach/native-live-token'+query,{
    method:'POST',credentials:'same-origin',cache:'no-store',signal:r.abort.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({type:'hh_anti_stress_native_enter',accountId,personaId,locale,courseSessionId:r.courseSessionId,adult:true,nonpersonalOnly:true,voiceConsent:true})
   })
   token=await response.json().catch(()=>null)
   if(!current())return
   if(!response.ok){stop(r,'error',token?.error||'NATIVE_TOKEN_UNAVAILABLE');return}
   step='NATIVE_TOKEN_INVALID'
   const now=Date.now()
   if(token?.schema!=='HH_OWNER_NATIVE_DIRECT_V1'||token.model!=='gemini-3.1-flash-live-preview'||
      token.courseSessionId!==r.courseSessionId||token.sessionSeconds!==geminiOwnerPracticeWindow(program,r.courseSessionId)||
      !Number.isSafeInteger(token.expiresAtMs)||token.expiresAtMs<=now||token.expiresAtMs-now>token.sessionSeconds*1000||
      !Number.isSafeInteger(token.connectUntilMs)||token.connectUntilMs<=now||token.connectUntilMs>=token.expiresAtMs)throw Error()
   geminiLiveSocketUrl(token.token)
   geminiOwnerPracticeSetup(token.model,token.voiceName,locale,program,r.courseSessionId)
   r.token=token;r.expiresAtMs=token.expiresAtMs
   }
   const now=Date.now()
   if(!current()||r.expiresAtMs<=now){stop(r);return}
   const tick=()=>{if(current()){
    const now=Date.now();setRemaining(Math.max(0,Math.ceil((r.expiresAtMs-now)/1000)))
    if(r.connectedAt!==undefined){
     const passed=Math.min(token.sessionSeconds,Math.max(0,Math.floor((performance.now()-r.connectedAt)/1000)))
     setElapsed(passed)
     if(r.ready&&r.socket?.readyState===1&&!r.micMuted&&!r.outputMuted&&r.expiresAtMs-now>10000){
      const cue=r.practicePacer?.nextCue(now,passed)
      if(cue)try{if(r.socket.bufferedAmount>200000)throw Error();r.inputGate.beginCoachTurn();r.socket.send(JSON.stringify(cue))}catch{stop(r,'error','buffer')}
     }else r.practicePacer?.reset()
    }
   }}
   tick();r.interval=setInterval(tick,1000)
   r.timer=setTimeout(()=>stop(r),Math.max(1,r.expiresAtMs-now))
   connect(r,Boolean(saved))
  }catch{stop(r,'error',step)}
 }
 useImperativeHandle(ref,()=>({start:trusted=>void start(trusted)}))
 if(!t||!ids||!spec)return null
 const unavailable=Boolean(capability&&!available&&!running)
 const previous=progress?.sessions?.some(s=>s.elapsedSeconds>0)
 const seconds=geminiOwnerPracticeWindow(program,topic)
 const minuteRuler=coachMinuteRuler(elapsed,seconds)
 const stageRail=nativeRehearsalStageRail(spec,sampleProtocol,matchedStageId,program==='anti-stress'?elapsed:null)
 const sessionName=mini||program==='acquaintance'?title:t.topics[program]?.[ids.indexOf(topic)]||title
 const protocolLabel=(ru?'Учебный протокол':'Practice protocol')+' · '+stageRail.recorded+'/'+spec.fields.length
 const stageTitle=(ru?'Шаг ':'Step ')+stageRail.position+(ru?' из ':' of ')+stageRail.rows.length+' · '+sessionName
 return <section className={styles.nativeRehearsal} data-coach-native-rehearsal={program} data-owner-direct-audio="true" data-coach-call-dock-restored data-native-immersive-call>
  {program==='anti-stress'&&!mini&&<small>{ANTI_STRESS_COURSE.durationSeconds/60} {unit} · {ru?'три занятия по 15 мин':'three 15-minute lessons'}</small>}
  {!running&&<small className={styles.nativeLocalNotice} id="hh-native-voice-notice">{nativeVoiceStartNotice(locale)}</small>}
  {ids.length>1&&<select value={topic} disabled={running} aria-describedby={!running?'hh-native-voice-notice':undefined} onChange={e=>{const next=e.target.value;if(e.nativeEvent.isTrusted){void start(true,next)}}} aria-label={title}>
   {ids.map((id,i)=><option key={id} value={id}>{program==='anti-stress'?(i+1)+'. ':''}{t.topics[program][i]} · {geminiOwnerPracticeWindow(program,id)/60} {unit}</option>)}
  </select>}
  <div className={styles.nativePracticePortrait} data-coach-video-visible={portraitVisible?'true':'false'} data-native-hero-expanded={expanded?'true':'false'}>
   {portraitVisible?<MyCoachMotionMedia personaId={personaId} phase={phase==='speaking'||phase==='listening'?phase:'idle'} context="session"/>:<div className={styles.nativePortraitOff}><VideoOff size={36} aria-hidden="true"/><span>{controls.video}</span></div>}
   <div className={styles.nativeHeroShade} aria-hidden="true"/>
   <div className={styles.nativeHeroTop}>
    {onBack&&<button type="button" data-native-hero-back className={styles.nativeHeroIcon} onClick={onBack} aria-label={backLabel}><ArrowLeft size={20} aria-hidden="true"/></button>}
    <span className={styles.nativeHeroBadge}>{ru?'AI-КОУЧ · ЖИВОЙ ДИАЛОГ':'AI COACH · LIVE DIALOGUE'}<i data-live={phase==='listening'||phase==='speaking'?'true':'false'}/></span>
    <button type="button" className={styles.nativeHeroIcon} data-native-hero-expand aria-label={expanded?(ru?'Свернуть видео':'Collapse video'):(ru?'Развернуть видео':'Expand video')} aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={21}/>:<Maximize2 size={21}/>}</button>
   </div>
   <div className={styles.nativeHeroCopy}><h1>{name}</h1></div>
   <div className={styles.nativeHeroProgram}>{sessionName} · {seconds/60} {unit}</div>
   <time className={styles.nativePortraitStatus} role="timer">{remaining!==null?clock(remaining):clock(seconds)}</time>
  <div className={styles.nativeCallDock} ref={waveRef} data-coach-call-dock>
   <button type="button" className={styles.nativeCallSide} aria-label={portraitVisible?controls.hideVideo:controls.video} aria-pressed={portraitVisible} onClick={()=>setPortraitVisible(v=>!v)} data-coach-dock-video>{portraitVisible?<Video size={20}/>:<VideoOff size={20}/>}</button>
   <div className={styles.nativeWave} data-coach-live-wave aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{'--wave-gain':.45+(i%4)*.18}}/>)}</div>
   <button type="button" className={styles.nativeCallMic} disabled={running?!['listening','speaking'].includes(phase):capability?.available===false} aria-describedby={!running?'hh-native-voice-notice':undefined} aria-label={running?(micMuted?controls.unmute:controls.mute):phase==='paused'?pausedLabel:t.start} aria-pressed={running&&!micMuted} onClick={e=>running?toggleMic():void start(e.nativeEvent.isTrusted)} data-coach-microphone-icon>{phase==='connecting'||phase==='reconnecting'?<LoaderCircle size={27}/>:running?(micMuted?<MicOff size={28}/>:<Mic size={28}/>):<Play size={26} fill="currentColor"/>}</button>
   <div className={styles.nativeWave} data-coach-wave-side="right" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{'--wave-gain':.45+(i%4)*.18}}/>)}</div>
   <button type="button" className={styles.nativeCallSide} disabled={!running} aria-label={outputMuted?controls.speakerOn:controls.speaker} aria-pressed={!outputMuted} onClick={toggleSpeaker} data-coach-dock-speaker>{outputMuted?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>
   <button type="button" className={styles.nativeCallEnd} disabled={!running&&phase!=='paused'} onClick={end} aria-label={t.stop} data-coach-native-hangup><PhoneOff size={20}/></button>
   <p className={styles.nativeCallStatus} role="status">{notice||(unavailable?safeError(t,capability.reason):micMuted?controls.muted:phase==='idle'?t.start:phase==='paused'?pausedLabel:t[phase]||t.ended)}</p>
  </div>
  </div>
  <details className={`${dialogue.sessionProgress} ${styles.nativeSessionProgress}`} data-coach-progress-accordion data-native-session-progress
   data-coach-stage-source="native-example-provisional" data-coach-stage-index={stageRail.position} aria-label={ru?'Прогресс сессии и учебного протокола':'Session and practice protocol progress'}>
   <summary className={dialogue.sessionProgressSummary}>
    <div className={dialogue.sessionProgressText}>
     <strong>{stageTitle}</strong>
     <span>{stageRail.description} · {protocolLabel}</span>
    </div>
    <div className={dialogue.sessionProgressRuler} data-coach-progress-ruler>
     <SessionProgressRail className={dialogue.sessionProgressSegments} label={ru?'Этапы сценария (учебный пример)':'Practice scenario stages'} locale={locale}
      stages={stageRail.rows} position={stageRail.position} description={stageRail.description}/>
     <div className={dialogue.sessionMinuteDots} data-coach-minute-ruler role="progressbar"
      aria-label={ru?'Минуты голосовой практики':'Voice practice minutes'}
      aria-valuemin={0} aria-valuemax={minuteRuler.total} aria-valuenow={minuteRuler.completed}>
      {Array.from({length:minuteRuler.total},(_,index)=><i key={index} aria-hidden="true"
       data-coach-minute={index+1} data-elapsed={index<minuteRuler.completed?'true':'false'}/>)}
     </div>
    </div>
    <ChevronDown className={dialogue.sessionProgressChevron} size={20} aria-hidden="true"/>
   </summary>
   <div className={styles.nativeProgressDetails}>
    <div><strong>{protocolLabel}</strong><span>{clock(elapsed)} / {clock(seconds)}</span></div>
    <small>{ru?'Контур — этап по таймеру для Антистресса, иначе начальный или последний распознанный этап; жёлтый — ответы учебного примера, ожидающие проверки. Это не подтверждение прохождения курса.':'Outline: timed Anti-Stress stage or initial/last matched stage for other formats; yellow: example answers awaiting review. Not verified course completion.'}</small>
    <NativeRehearsalProtocol key={sampleProtocol?.id||spec.courseSessionId} spec={spec} snapshot={sampleProtocol} accountId={accountId} running={running}/>
   </div>
  </details>
  {unavailable&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t.retry}</button>}
  <section className={dialogue.liveTranscript} data-coach-live-transcript aria-label={t.transcript}>
   <div className={dialogue.transcriptHeading}><MessageCircle size={16}/><strong>{t.transcript}</strong>{running&&<span>{micMuted?controls.muted:t[phase]}</span>}</div>
   <div ref={transcriptRef} className={`${dialogue.transcriptFeed} ${styles.nativePracticeFeed}`} role="log" aria-live="polite" aria-relevant="additions text">
    {turns.map((turn,i)=><div key={i} className={turn.role==='user'?dialogue.transcriptUser:dialogue.transcriptCoach}><strong>{turn.role==='user'?t.you:name}</strong><p>{turn.text}</p></div>)}
    {drafts.user&&<div className={dialogue.transcriptInterim}><strong>{t.you}</strong><p>{drafts.user}</p></div>}
    {drafts.assistant&&<div className={dialogue.transcriptCoach}><strong>{name}</strong><p>{drafts.assistant}</p></div>}
    {!turns.length&&!drafts.user&&!drafts.assistant&&<p>{t.empty}</p>}
   </div>
   <small className={styles.nativeLocalNotice}>{t.local}</small>
  </section>
  {previous&&<details><summary>{t.prior}</summary>{progress.sessions.map((session,i)=><p key={session.id}>{t.topics.clarity[i]} · {clock(session.elapsedSeconds)} / 20:00</p>)}</details>}
 </section>
})
