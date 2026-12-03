'use client'
import {forwardRef,useEffect,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react'
import {Mic,MicOff,Play,PhoneOff,Video,VideoOff,Volume2,VolumeX,MessageCircle,LoaderCircle,ArrowLeft,Sparkles,Maximize2,Minimize2,ChevronDown} from 'lucide-react'
import {GeminiLivePcmPlayer,GeminiLivePcmResampler,geminiLivePcmMessage,geminiLiveAudioRms,geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerPracticeCanResume,geminiLiveStartMessage,readGeminiLiveServerMessage,appendGeminiLiveTranscript} from '@/lib/coaching/gemini-live-transport.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {ANTI_STRESS_SESSION_IDS} from '@/lib/coaching/coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,antiStressScenario,antiStressMiniScenario,MY_GROUND_TEMPLATE_VERSION} from '@/lib/coaching/anti-stress-course.mjs'
import {getCoachPersona,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {clarityVersionedScenario} from '@/lib/coaching/clarity-course-scenarios.mjs'
import MyCoachMotionMedia from './my-coach-motion-media'
import styles from './my-coach-greeting-gate.module.css'
import dialogue from './my-coach-live-dialogue.module.css'

const miniTopics=Object.freeze([ANTI_STRESS_MINI_SESSION_ID])
const topics=Object.freeze({'anti-stress':ANTI_STRESS_SESSION_IDS,clarity:['clarity_day_1','clarity_day_2','clarity_day_3'],acquaintance:['acquaintance_public']})
const words={
 en:{titles:{'anti-stress':'Anti-Stress · Inner Balance','clarity':'Goal Clarity','acquaintance':'Meet your coach'},topics:{'anti-stress':['My Ground','My Calm','My Resource'],clarity:['Discover yourself','Find direction and support','Define a goal'],acquaintance:['General introduction']},notice:'18+ · General or fictional examples only. Google may use audio to improve models. No personal, health or confidential information. Existing Free key; billing is not checked live.',agree:'I consent to this nonpersonal voice practice.',start:'Start live microphone',stop:'End conversation',connecting:'Connecting to Gemini…',listening:'Listening',speaking:'Coach speaking',reconnecting:'Reconnecting…',ended:'Conversation ended',you:'You',coach:'Coach',transcript:'Conversation',empty:'Spoken words will appear here.',retry:'Check voice again',prior:'Previously verified practice',local:'Practice transcript is not saved.',errors:{feature_disabled:'The existing Free Gemini voice configuration is unavailable.',allowance_unavailable:'The shared Free Live allowance is unavailable.',connection_check_failed:'Could not check the voice connection.',mic:'Microphone access failed. Check browser permission.',audio:'Audio could not start on this device.',NATIVE_TOKEN_OWNER_REQUIRED:'Owner sign-in required.',NATIVE_TOKEN_CONSENT_REQUIRED:'Voice consent is required.',NATIVE_TOKEN_AUTH:'Google rejected the existing Free key or model access (G-L21).',NATIVE_TOKEN_MODEL:'The selected Gemini Live model is unavailable (G-L22).',NATIVE_TOKEN_SETUP:'Google rejected the voice setup (G-L23).',NATIVE_TOKEN_QUOTA:'Gemini Free quota is unavailable (G-L24).',COACHING_FREE_DAILY_BUSY:'A previous voice window is still reserved.',NATIVE_TOKEN_BUSY:'A previous voice window is still reserved.',COACHING_FREE_DAILY_LIMIT:'Daily Free voice allowance exhausted.',NATIVE_TOKEN_NETWORK:'The token request could not reach Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'The voice token expired before connection (G-L26).',NATIVE_TOKEN_INVALID:'Gemini returned an invalid voice credential (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'The voice credential could not be issued (G-L28).',NATIVE_TOKEN_SELECTION:'Invalid selected session (G-L37).',NATIVE_TOKEN_CONFIG:'Invalid server voice configuration (G-L38).',NATIVE_TOKEN_WINDOW:'Invalid server deadline (G-L39).',NATIVE_TOKEN_WINDOW_EXPIRED:'Voice reservation expired before mint (G-L40).',NATIVE_TOKEN_WINDOW_OVER_MAX:'Reserved deadline exceeds session limit (G-L41).',NATIVE_TOKEN_ABORTED_BEFORE_MINT:'Request stopped before contacting Google (G-L42).',NATIVE_TOKEN_LOCAL_SETUP:'Server could not prepare voice configuration (G-L43).',NATIVE_TOKEN_PROVIDER_TIMEOUT:'Google token request timed out (G-L44).',NATIVE_TOKEN_PROVIDER_OUTAGE:'Google Live token service is temporarily unavailable (G-L34). No automatic paid fallback.',NATIVE_TOKEN_PROVIDER_HTTP:'Google returned an unexpected token-service status (G-L35).',ACCESS_DENIED:'The server denied access to the voice allowance (G-L36).',RATE_LIMITED:'Too many voice starts. Try again after the rate limit resets.',socket:'Gemini WebSocket connection failed (G-L29).',setup:'Gemini did not confirm audio setup (G-L30).',provider:'Gemini rejected or interrupted the connection (G-L31).',playback:'Gemini audio could not be played (G-L32).',buffer:'The audio connection is overloaded (G-L33).'}},
 ru:{titles:{'anti-stress':'Антистресс · Внутренняя опора','clarity':'Ясность цели','acquaintance':'Знакомство с коучем'},topics:{'anti-stress':['Моя опора','Моё спокойствие','Мой ресурс'],clarity:['Познать себя','Понять направление и опору','Определить цель'],acquaintance:['Общее знакомство']},notice:'18+ · Только общие или вымышленные примеры. Google может использовать звук для улучшения моделей. Без личных, медицинских и конфиденциальных данных. Используется существующий Free-ключ; биллинг онлайн не проверяется.',agree:'Согласен на неперсональную голосовую практику.',start:'Начать живой разговор',stop:'Завершить диалог',connecting:'Подключение к Gemini…',listening:'Слушаю',speaking:'Коуч говорит',reconnecting:'Восстанавливаем связь…',ended:'Разговор завершён',you:'Вы',coach:'Коуч',transcript:'Диалог',empty:'Здесь появится расшифровка речи.',retry:'Проверить голос снова',prior:'Ранее подтверждённая практика',local:'Расшифровка практики не сохраняется.',errors:{feature_disabled:'Недоступна существующая конфигурация бесплатного голоса Gemini.',allowance_unavailable:'Общий бесплатный лимит Gemini Live недоступен.',connection_check_failed:'Не удалось проверить голосовое соединение.',mic:'Не удалось открыть микрофон. Проверьте разрешение браузера.',audio:'Не удалось запустить звук на устройстве.',NATIVE_TOKEN_OWNER_REQUIRED:'Требуется вход владельца.',NATIVE_TOKEN_CONSENT_REQUIRED:'Требуется согласие на голосовую практику.',NATIVE_TOKEN_AUTH:'Google отклонил существующий Free-ключ или доступ к модели (G-L21).',NATIVE_TOKEN_MODEL:'Модель Gemini Live недоступна (G-L22).',NATIVE_TOKEN_SETUP:'Google отклонил настройки голоса (G-L23).',NATIVE_TOKEN_QUOTA:'Недоступна бесплатная квота Gemini (G-L24).',COACHING_FREE_DAILY_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',NATIVE_TOKEN_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',COACHING_FREE_DAILY_LIMIT:'Дневной бесплатный голосовой лимит исчерпан.',NATIVE_TOKEN_NETWORK:'Не удалось получить токен Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'Токен голоса истёк до подключения (G-L26).',NATIVE_TOKEN_INVALID:'Gemini вернул некорректный токен (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'Не удалось выдать токен голоса (G-L28).',NATIVE_TOKEN_SELECTION:'Неверно выбрана сессия (G-L37).',NATIVE_TOKEN_CONFIG:'Неверная конфигурация голоса (G-L38).',NATIVE_TOKEN_WINDOW:'Некорректный срок сессии (G-L39).',NATIVE_TOKEN_WINDOW_EXPIRED:'Резерв истёк до выдачи токена (G-L40).',NATIVE_TOKEN_WINDOW_OVER_MAX:'Срок резерва превышает лимит сессии (G-L41).',NATIVE_TOKEN_ABORTED_BEFORE_MINT:'Запрос прерван до обращения к Google (G-L42).',NATIVE_TOKEN_LOCAL_SETUP:'Сервер не сформировал конфигурацию голоса (G-L43).',NATIVE_TOKEN_PROVIDER_TIMEOUT:'Истекло время ответа Google (G-L44).',NATIVE_TOKEN_PROVIDER_OUTAGE:'Сервис голосовых токенов Google временно недоступен (G-L34). Платный режим не включается.',NATIVE_TOKEN_PROVIDER_HTTP:'Неожиданный статус сервиса токенов Google (G-L35).',ACCESS_DENIED:'Сервер отклонил доступ к голосовому лимиту (G-L36).',RATE_LIMITED:'Слишком много запусков. Попробуйте после сброса ограничения.',socket:'Не удалось открыть WebSocket Gemini (G-L29).',setup:'Gemini не подтвердил настройки звука (G-L30).',provider:'Gemini отклонил или прервал соединение (G-L31).',playback:'Не удалось воспроизвести звук Gemini (G-L32).',buffer:'Голосовой канал перегружен (G-L33).'}}
}
const safeError=(t,code)=>t.errors[code]||t.errors.NATIVE_TOKEN_UNAVAILABLE
const clock=seconds=>Math.floor(Math.max(0,seconds)/60)+':'+String(Math.max(0,seconds)%60).padStart(2,'0')

export function nativeVoiceStartNotice(locale){
 return locale==='ru'?'18+. Запуск формата означает согласие на передачу голоса Google Gemini Free (возможно обучение моделей). Только общие или вымышленные примеры; без личных, медицинских и конфиденциальных данных.':'18+. Starting a format consents to sending your voice to Google Gemini Free (may be used to train models). General or fictional examples only; no personal, health or confidential information.'
}
// The only automatic launch is an explicit disclosed format click. Mounting,
// account restoration and navigation do not themselves authorize a microphone.
export default forwardRef(function AntiStressNativeRehearsal({accountId,personaId,locale,program='anti-stress',initialTopic=null,onBack},ref){
 const mini=program==='anti-stress'&&initialTopic===ANTI_STRESS_MINI_SESSION_ID
 const t=words[locale],ids=mini?miniTopics:topics[program],active=useRef(null)
 const title=mini?(locale==='ru'?'Антистресс Мини':'Anti-Stress Mini'):t?.titles[program]
 const unit=locale==='ru'?'мин':'min'
 const query='?mode='+program+'-native',path='/api/app/my-coach/live-relay'+query
 const [attempt,setAttempt]=useState(0)
 const [capability,setCapability]=useState(null),[topic,setTopic]=useState(ids?.includes(initialTopic)?initialTopic:ids?.[0]),[phase,setPhase]=useState('idle')
 const [notice,setNotice]=useState(''),[turns,setTurns]=useState([]),[drafts,setDrafts]=useState({user:'',assistant:''}),[remaining,setRemaining]=useState(null)
 const transcriptRef=useRef(null),waveRef=useRef(null),capabilityRequest=useRef(null)
 const [expanded,setExpanded]=useState(false),[planElapsed,setPlanElapsed]=useState(null)
 const persona=getCoachPersona(personaId)
 const [micMuted,setMicMuted]=useState(false),[outputMuted,setOutputMuted]=useState(false),[portraitVisible,setPortraitVisible]=useState(true)
 const ru=locale==='ru'
 const controls=ru?{video:'Показать видео',hideVideo:'Скрыть видео',mute:'Выключить микрофон',unmute:'Включить микрофон',speaker:'Выключить звук',speakerOn:'Включить звук',muted:'Микрофон выключен',privacy:'Условия голосового диалога'}:{video:'Show video',hideVideo:'Hide video',mute:'Mute microphone',unmute:'Unmute microphone',speaker:'Mute speaker',speakerOn:'Unmute speaker',muted:'Microphone muted',privacy:'Voice conversation terms'}
 const progress=program==='clarity'?capability?.clarityProgress:null
 const blocked=capability?.available===false
 const running=['connecting','listening','speaking','reconnecting'].includes(phase)
 function clean(r){
  if(!r)return
  r.closed=true;r.ready=false;r.abort.abort()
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
 function stop(r,next='ended',code=null){
  if(active.current!==r)return
  active.current=null;clean(r);setPhase(next);setRemaining(null);setMicMuted(false);setOutputMuted(false);setPlanElapsed(null)
  waveRef.current?.style.setProperty('--coach-mic-level','0')
  if(code)setNotice(safeError(t,code))
 }
 function toggleMic(){
  const r=active.current
  if(!r?.ready||r.closed)return
  r.micMuted=!r.micMuted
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
  r.outputMuted=!r.outputMuted;r.player?.setMuted(r.outputMuted);setOutputMuted(r.outputMuted)
 }
 useLayoutEffect(()=>{
  setCapability(null);setPhase('idle');setNotice('');setTurns([]);setDrafts({user:'',assistant:''});setMicMuted(false);setOutputMuted(false);setPortraitVisible(true);setPlanElapsed(null)
  if(!accountId||!t||!ids?.length)return
  const abort=new AbortController()
  capabilityRequest.current=fetch(path,{credentials:'same-origin',cache:'no-store',signal:abort.signal})
   .then(r=>r.ok?r.json():{available:false,reason:'connection_check_failed'})
   .catch(()=>({available:false,reason:'connection_check_failed'}))
   .then(v=>{if(!abort.signal.aborted)setCapability(v);return v})
  return ()=>{abort.abort();capabilityRequest.current=null;const r=active.current;active.current=null;clean(r)}
 },[accountId,personaId,locale,program,t,path,ids,attempt,initialTopic])
 useEffect(()=>{if(transcriptRef.current)transcriptRef.current.scrollTop=transcriptRef.current.scrollHeight},[turns,drafts])
 function flush(r,role){
  const value=(role==='user'?r.input:r.output).trim()
  if(!value)return
  if(role==='user'){r.input='';r.interim=''}else r.output=''
  setTurns(previous=>[...previous,{role,text:value}].slice(-40))
 }
 function reconnect(r){
  if(!r.canResume||!r.resumeHandle||r.reconnects>=2||r.expiresAtMs-Date.now()<5000){stop(r,'error','provider');return}
  r.reconnects++;r.ready=false;r.player?.stop()
  const old=r.socket;r.socket=null
  try{old?.close(1000,'resume')}catch{}
  clearTimeout(r.setupTimer);setPhase('reconnecting')
  r.reconnectTimer=setTimeout(()=>{if(active.current===r&&!r.closed)connect(r,true)},350)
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
    if(packet.resumable!==null)r.resumeHandle=packet.resumeHandle
    if(packet.setupComplete){
     if(r.ready)throw Error()
     clearTimeout(r.setupTimer);r.ready=true;setPhase('listening')
     // Exactly the old application-owned greeting cue, not human speech.
     if(!r.started){r.started=true;r.connectedAt=performance.now();setPlanElapsed(0);socket.send(JSON.stringify(geminiLiveStartMessage()))}
    }
    if(!r.ready)return
    if(packet.interim)r.interim=packet.interim.slice(0,2000)
    if(packet.input){r.input=appendGeminiLiveTranscript(r.input,packet.input,2000);r.interim=''}
    if(packet.output){flush(r,'user');r.output=appendGeminiLiveTranscript(r.output,packet.output,2000)}
    if(packet.interrupted){r.player.stop();flush(r,'assistant');setPhase('listening')}
    for(const data of packet.audio)if(!r.player.append(data))throw Error()
    if(packet.turnComplete){flush(r,'user');flush(r,'assistant')}
    setDrafts({user:r.input||r.interim,assistant:r.output})
    if(packet.goAway){if(r.canResume&&r.resumeHandle)reconnect(r);else stop(r)}
   }catch{stop(r,'error','provider')}
  }
  socket.onerror=()=>{if(current()){if(r.started&&r.resumeHandle&&r.canResume)reconnect(r);else stop(r,'error','socket')}}
  socket.onclose=e=>{
   if(!current())return
   if(Date.now()>=r.expiresAtMs-1000){stop(r);return}
   if(r.started&&r.canResume&&r.resumeHandle&&![1008,1011].includes(e.code)){reconnect(r);return}
   stop(r,'error',r.ready?'provider':'socket')
  }
  clearTimeout(r.setupTimer);r.setupTimer=setTimeout(()=>{if(current()&&!r.ready)stop(r,'error','setup')},15000)
 }
 async function start(trusted,selectedTopic=topic){
  if(trusted!==true||!accountId||active.current||!ids?.includes(selectedTopic)||document.visibilityState==='hidden'||blocked)return
  const readiness=capabilityRequest.current
  if(!readiness)return
  const r={courseSessionId:selectedTopic,canResume:geminiOwnerPracticeCanResume(program,selectedTopic),ready:false,closed:false,context:null,stream:null,socket:null,abort:new AbortController(),input:'',output:'',interim:'',reconnects:0,started:false,resumeHandle:null,micMuted:false,outputMuted:false}
  active.current=r;setTopic(selectedTopic);setPhase('connecting');setNotice('');setTurns([]);setDrafts({user:'',assistant:''});setRemaining(null);setPlanElapsed(null)
  const current=()=>active.current===r&&!r.closed
  r.visibilityHandler=()=>{if(document.visibilityState==='hidden')stop(r)}
  document.addEventListener('visibilitychange',r.visibilityHandler)
  let step='audio'
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio||!navigator.mediaDevices?.getUserMedia){stop(r,'error','mic');return}
   prepareCoachIos27LiveDuplex(navigator)
   r.context=new Audio({latencyHint:'interactive'})
   const resumed=r.context.resume();void resumed.catch(()=>{})
   step='mic'
   r.stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   if(!current()){r.stream.getTracks().forEach(track=>track.stop());return}
   step='audio';await resumed;if(!current())return
   const verified=await readiness;if(!current())return
   if(verified?.available!==true||verified.model!=='gemini-3.1-flash-live-preview'){stop(r,'error',verified?.reason==='owner_required'?'NATIVE_TOKEN_OWNER_REQUIRED':verified?.reason||'connection_check_failed');return}
   activateCoachIos27LiveDuplex(navigator)
   const resampler=new GeminiLivePcmResampler(r.context.sampleRate)
   r.player=new GeminiLivePcmPlayer(r.context,{
    onStart:()=>{if(current())setPhase('speaking')},onEnd:()=>{if(current()&&r.ready)setPhase('listening')},onError:()=>stop(r,'error','playback')
   })
   r.player.setMuted(r.outputMuted)
   const capture=chunk=>{
    if(!current()||!r.ready||r.micMuted||r.socket?.readyState!==1)return
    if(Date.now()>=r.expiresAtMs){stop(r);return}
    try{
     if(r.socket.bufferedAmount>200000)throw Error()
     const samples=chunk instanceof Float32Array?chunk:new Float32Array(chunk)
     waveRef.current?.style.setProperty('--coach-mic-level',String(Math.min(1,geminiLiveAudioRms(samples)*5)))
     const pcm=resampler.push(samples)
     if(pcm.length)r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)))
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
   step='NATIVE_TOKEN_NETWORK'
   const response=await fetch('/api/app/my-coach/native-live-token'+query,{
    method:'POST',credentials:'same-origin',cache:'no-store',signal:r.abort.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({type:'hh_anti_stress_native_enter',accountId,personaId,locale,courseSessionId:r.courseSessionId,adult:true,nonpersonalOnly:true,voiceConsent:true})
   })
   const token=await response.json().catch(()=>null)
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
   const tick=()=>{if(current()){setRemaining(Math.max(0,Math.ceil((r.expiresAtMs-Date.now())/1000)));if(r.connectedAt!==undefined)setPlanElapsed(Math.max(0,Math.floor((performance.now()-r.connectedAt)/1000)))}}
   tick();r.interval=setInterval(tick,1000)
   r.timer=setTimeout(()=>stop(r),Math.max(1,r.expiresAtMs-now))
   connect(r)
  }catch{stop(r,'error',step)}
 }
 useImperativeHandle(ref,()=>({start:trusted=>void start(trusted)}))
 if(!t||!ids)return null
 const previous=progress?.sessions?.some(s=>s.elapsedSeconds>0)
 const duration=geminiOwnerPracticeWindow(program,topic)
 const name=localCoachText(persona?.name,locale)||t.coach
 const scenario=program==='anti-stress'?(mini?antiStressMiniScenario(locale):antiStressScenario(topic,locale,{version:topic===ANTI_STRESS_SESSION_IDS[0]?MY_GROUND_TEMPLATE_VERSION:undefined})):program==='clarity'?clarityVersionedScenario(topic,locale):null
 const stages=scenario?.stages||[]
 // Advisory schedule only; the free owner rehearsal cannot certify protocol stages.
 const suggested=program==='anti-stress'&&planElapsed!==null?Math.max(0,stages.findIndex(s=>planElapsed>=s.from&&planElapsed<s.to)):-1
 const status=micMuted?controls.muted:phase==='idle'?t.start:t[phase]||t.ended
 return <section className={styles.nativeRehearsal} data-coach-native-rehearsal={program} data-owner-direct-audio="true" data-coach-call-dock-restored data-native-immersive-call>
  {!running&&<p id="hh-native-call-disclosure" className={styles.nativeLocalNotice}>{nativeVoiceStartNotice(locale)}</p>}
  {ids.length>1&&<select value={topic} disabled={running} aria-describedby={!running?'hh-native-call-disclosure':undefined} onChange={e=>{const next=e.target.value;setTopic(next);setTurns([]);setDrafts({user:'',assistant:''});setNotice('');setPhase('idle');void start(e.nativeEvent.isTrusted,next)}} aria-label={title}>
   {ids.map((id,i)=><option key={id} value={id}>{program==='anti-stress'?(i+1)+'. ':''}{t.topics[program][i]} · {geminiOwnerPracticeWindow(program,id)/60} {unit}</option>)}
  </select>}
  <div className={styles.nativePracticePortrait} data-coach-video-visible={portraitVisible?'true':'false'} data-native-hero-expanded={expanded?'true':'false'}>
   {portraitVisible?<MyCoachMotionMedia personaId={personaId} phase={phase==='speaking'||phase==='listening'?phase:'idle'} context="session"/>:<div className={styles.nativePortraitOff}><VideoOff size={36} aria-hidden="true"/><span>{controls.video}</span></div>}
   <div className={styles.nativeHeroShade} aria-hidden="true"/>
   <div className={styles.nativeHeroTop}>
    <button type="button" className={styles.nativeHeroIcon} onClick={onBack} aria-label={ru?'К выбору сессий':'Back to session selection'}><ArrowLeft size={20}/></button>
    <span className={styles.nativeHeroBadge}><Sparkles size={15} aria-hidden="true"/><span>{ru?'AI-КОУЧ · ЖИВОЙ ДИАЛОГ':'AI COACH · LIVE DIALOGUE'}</span><i data-live={phase==='listening'||phase==='speaking'?'true':'false'}/></span>
    <button type="button" className={styles.nativeHeroIcon} aria-label={expanded?(ru?'Свернуть видео':'Collapse video'):(ru?'Развернуть видео':'Expand video')} aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={21}/>:<Maximize2 size={21}/>}</button>
   </div>
   <div className={styles.nativeHeroCopy}><h1>{name}</h1><p>{localCoachText(persona?.role,locale)}</p><small>{localCoachText(persona?.approach,locale)}</small></div>
   <span className={styles.nativeHeroProgram}>{title} · {duration/60} {unit}</span>
   <time className={styles.nativePortraitStatus} role="timer">{remaining!==null?clock(remaining):clock(duration)}</time>
   <div className={styles.nativeCallDock} ref={waveRef} data-coach-call-dock>
    <button type="button" className={styles.nativeCallSide} aria-label={portraitVisible?controls.hideVideo:controls.video} aria-pressed={portraitVisible} onClick={()=>setPortraitVisible(v=>!v)} data-coach-dock-video>{portraitVisible?<Video size={20}/>:<VideoOff size={20}/>}</button>
    <div className={styles.nativeWave} data-coach-live-wave aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i} style={{'--wave-gain':.45+(i%4)*.18}}/>)}</div>
    <button type="button" className={styles.nativeCallMic} disabled={running?!['listening','speaking'].includes(phase):blocked} aria-describedby={!running?'hh-native-call-disclosure':undefined} aria-label={running?(micMuted?controls.unmute:controls.mute):t.start} aria-pressed={running&&!micMuted} onClick={e=>running?toggleMic():void start(e.nativeEvent.isTrusted)} data-coach-microphone-icon>{phase==='connecting'||phase==='reconnecting'?<LoaderCircle size={27}/>:running?(micMuted?<MicOff size={28}/>:<Mic size={28}/>):<Play size={26} fill="currentColor"/>}</button>
    <div className={styles.nativeWave} data-coach-wave-side="right" aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i} style={{'--wave-gain':.45+(i%4)*.18}}/>)}</div>
    <button type="button" className={styles.nativeCallSide} disabled={!running} aria-label={outputMuted?controls.speakerOn:controls.speaker} aria-pressed={!outputMuted} onClick={toggleSpeaker} data-coach-dock-speaker>{outputMuted?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>
    <button type="button" className={styles.nativeCallEnd} disabled={!running} onClick={()=>stop(active.current)} aria-label={t.stop} data-coach-native-hangup><PhoneOff size={20}/></button>
    <p className={styles.nativeCallStatus} role="status">{status}</p>
   </div>
  </div>
  {(notice||blocked)&&<p className={styles.nativeCallError} role="alert">{notice||(blocked?safeError(t,capability?.reason):'')}{blocked&&<button type="button" onClick={()=>setAttempt(n=>n+1)}>{t.retry}</button>}</p>}
  {stages.length>0&&<details className={styles.nativeStageRail} data-native-session-plan>
   <summary><span><strong>{ru?'План сессии':'Session plan'} · {stages.length} {ru?'этапов':'stages'}</strong><small>{suggested>=0?(ru?'Ориентир: ':'Guide: ')+stages[suggested]?.label:(ru?'Открыть этапы':'View stages')}</small></span><span className={styles.nativeStageTrack} aria-hidden="true">{stages.map((s,i)=><i key={s.id} data-suggested={i===suggested?'true':'false'}/>)}</span><ChevronDown size={20}/></summary>
   <ol>{stages.map(s=><li key={s.id}>{s.label}</li>)}</ol><small>{ru?'План, не подтверждённый прогресс.':'Roadmap, not verified progress.'}</small>
  </details>}
  <section className={dialogue.liveTranscript} data-coach-live-transcript aria-label={t.transcript}>
   <div className={dialogue.transcriptHeading}><MessageCircle size={16}/><strong>{t.transcript} · {ru?'расшифровка':'transcript'}</strong></div>
   <div ref={transcriptRef} className={`${dialogue.transcriptFeed} ${styles.nativePracticeFeed}`} role="log" aria-live="polite">
    {turns.map((turn,i)=><div key={i} className={turn.role==='user'?dialogue.transcriptUser:dialogue.transcriptCoach}><strong>{turn.role==='user'?t.you:name}</strong><p>{turn.text}</p></div>)}
    {drafts.user&&<div className={dialogue.transcriptInterim}><strong>{t.you}</strong><p>{drafts.user}</p></div>}
    {drafts.assistant&&<div className={dialogue.transcriptCoach}><strong>{name}</strong><p>{drafts.assistant}</p></div>}
    {!turns.length&&!drafts.user&&!drafts.assistant&&<p>{t.empty}</p>}
   </div>
   <small className={styles.nativeLocalNotice}>{t.local}</small>
  </section>
  {running&&<details className={styles.nativeCallConsent}><summary>{controls.privacy}</summary><p className={styles.nativePracticeConsent}>{t.notice}</p></details>}
  {previous&&<details><summary>{t.prior}</summary>{progress.sessions.map((session,i)=><p key={session.id}>{t.topics.clarity[i]} · {clock(session.elapsedSeconds)} / 20:00</p>)}</details>}
 </section>
})
