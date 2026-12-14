'use client'
import {useEffect,useRef,useState} from 'react'
import {Mic,PhoneOff} from 'lucide-react'
import {GeminiLivePcmPlayer,GeminiLivePcmResampler,geminiLivePcmMessage,geminiLiveAudioRms,geminiLiveSocketUrl,geminiOwnerPracticeSetup,readGeminiLiveServerMessage,filterGeminiSessionInput} from '@/lib/coaching/gemini-live-transport.mjs'
import {NativeCoachInputGate} from '@/lib/coaching/native-coach-input-gate.mjs'
import {createNativeVoiceSafetyGuard} from '@/lib/coaching/native-voice-safety.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {createPaidEntryVoiceGate,paidEntryVoiceReceiptMatches,paidEntryVoiceControlMessage,paidEntryVoiceAfterRestart} from '@/lib/coaching/scenario-modules/paid-course-entry-voice.mjs'
import styles from './my-coach-course-purchase-modal.module.css'

const words={
 ru:{start:'Начать живой чат бесплатно',stop:'Остановить голос',connecting:'Подключаем голос…',speaking:'Коуч говорит…',listening:'Слушаю ваш выбор…',checking:'Проверяем доступ…',unclear:'Выберите один из вариантов голосом или на экране.',unavailable:'Голос недоступен. Продолжите на экране.',consent:'Пилот владельца, 18+. Google может использовать аудио для улучшения моделей. Только общая презентация и короткий выбор; не сообщайте личные, медицинские или конфиденциальные сведения. Микрофон включается только после реплики коуча.'},
 en:{start:'Start free live chat',stop:'Stop voice',connecting:'Connecting voice…',speaking:'Coach speaking…',listening:'Listening for your choice…',checking:'Checking access…',unclear:'Make one explicit choice by voice or on screen.',unavailable:'Voice is unavailable. Continue on screen.',consent:'Owner pilot, 18+. Google may use audio to improve its models. General presentation and a short choice only; do not disclose personal, medical or confidential information. The microphone is enabled after the coach finishes.'}
}
const allowedPath=()=>typeof window!=='undefined'&&/^\/(ru|en)\/coaching\/sessions\/?$/.test(window.location.pathname)
const eligibleStage=entry=>['presentation','history-choice'].includes(entry?.stage)&&typeof entry.proof==='string'&&typeof entry.attemptId==='string'

// Bounded owner-only pre-lesson voice. Uses the existing native constrained
// token route, PCM player, resampler, caption evidence, safety and iOS duplex
// lifecycle. No personal transcript, journal write, billing or extra provider.
export default function MyCoachPaidEntryVoice({accountId,programId,variant,coachId,locale,entry,onChoice,stopRef,disabled=false,onAvailability}){
 const t=words[locale],runtime=useRef(null),mounted=useRef(false),latest=useRef(null),started=useRef(null)
 const [available,setAvailable]=useState(false),[running,setRunning]=useState(false),[status,setStatus]=useState('')
 latest.current={entry,onChoice,accountId,programId,variant,coachId,locale}
 const scopeKey=[accountId,programId,variant,coachId,locale,entry?.attemptId].join(':')
 const current=r=>mounted.current&&runtime.current===r&&!r.abort.signal.aborted
 function mic(r,on){for(const track of r.stream?.getAudioTracks()||[])track.enabled=on===true}
 function stop(r,message=''){
  if(!r||runtime.current!==r)return
  runtime.current=null;r.abort.abort();clearTimeout(r.timer);clearTimeout(r.inputTimer)
  r.gate?.close();r.player?.stop()
  if(r.socket){r.socket.onopen=null;r.socket.onmessage=null;r.socket.onerror=null;r.socket.onclose=null;try{r.socket.close(1000)}catch{}}
  if(r.node){if(r.node.port)r.node.port.onmessage=null;else r.node.onaudioprocess=null;try{r.node.disconnect()}catch{}}
  try{r.source?.disconnect();r.sink?.disconnect()}catch{}
  for(const track of r.stream?.getTracks()||[])track.stop()
  try{void r.context?.close().catch(()=>{})}catch{}
  restoreCoachIos27LiveDuplex(navigator)
  if(mounted.current){setRunning(false);setStatus(message);if(message===t?.unavailable)onAvailability?.('unavailable')}
 }
 useEffect(()=>{
  mounted.current=true
  const manualStop=()=>stop(runtime.current)
  stopRef.current=manualStop
  const hidden=()=>{if(document.visibilityState!=='visible')manualStop()}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',manualStop)
  return()=>{mounted.current=false;if(stopRef.current===manualStop)stopRef.current=null;document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',manualStop);manualStop()}
 },[stopRef])
 useEffect(()=>{
  const controller=new AbortController()
  started.current=null;setAvailable(false);setStatus('');onAvailability?.('checking')
  if(t&&allowedPath()&&accountId&&eligibleStage(entry)&&lockedCoachSessionVoice(coachId,locale)){
   void fetch('/api/app/my-coach/live-relay?mode=acquaintance-native',{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async response=>{
    const capability=response.ok?await response.json():null
    if(controller.signal.aborted)return
    const ready=capability?.available===true&&capability.model==='gemini-3.1-flash-live-preview'&&capability.voiceWindow?.busy===false
    setAvailable(ready);onAvailability?.(ready?'available':'unavailable')
   }).catch(()=>{if(!controller.signal.aborted)onAvailability?.('unavailable')})
  }else onAvailability?.('unavailable')
  return()=>{controller.abort();stop(runtime.current)}
 // A verified restart retains the same attempt and voice connection.
 },[scopeKey])
 async function applyAction(r,action){
  if(!current(r)||r.processing)return
  r.processing=true;mic(r,false);setStatus(t.checking)
  try{
   const next=await latest.current.onChoice(action)
   if(!current(r))return
   if(next?.attemptId!==r.attemptId||next?.reason==='HISTORY_CHANGED'){stop(r);return}
   if(action==='restart'&&next.stage==='presentation'&&typeof next.proof==='string'&&r.descriptor.stage==='history-choice'){
    r.descriptor=paidEntryVoiceAfterRestart(r.descriptor);r.gate.close();r.gate=createPaidEntryVoiceGate(r.descriptor)
    r.inputGate.reset(performance.now());r.safety.reset();r.resampler=new GeminiLivePcmResampler(r.context.sampleRate)
    r.processing=false;r.inputGate.beginCoachTurn()
    r.socket.send(JSON.stringify(paidEntryVoiceControlMessage('restart')));return
   }
   if(['accept','continue'].includes(action)&&['blocked','payment'].includes(next.stage)&&!next.error&&!next.guest){
    r.noticeOnly=true;r.gate.close();r.gate=createPaidEntryVoiceGate(r.descriptor,{noticeOnly:next.stage==='payment'?'payment':true})
    r.inputGate.reset(performance.now());r.inputGate.beginCoachTurn()
    r.socket.send(JSON.stringify(paidEntryVoiceControlMessage(next.stage)));return
   }
   stop(r)
  }catch{stop(r,t.unavailable)}
 }
 function processContent(r,content,audio=[]){
  if(!current(r)||!r.gate||!content)return
  const now=performance.now()
  let observed=r.inputGate.reconcileInputCompletion(filterGeminiSessionInput(content,locale,{markRejected:true}),now)
  const waiting=r.inputGate.inputCompletionWait(now)
  if(waiting!==null){
   clearTimeout(r.inputTimer);r.inputTimer=setTimeout(()=>{
    const boundary=r.inputGate.expireInputCompletion(performance.now())
    if(boundary&&current(r))processContent(r,boundary)
   },Math.max(1,Math.ceil(waiting)+1))
  }else{clearTimeout(r.inputTimer);r.inputTimer=null}
  observed=r.inputGate.observedContent(observed)
  const human=r.inputGate.userSpeech===true
  const safety=r.safety.observe(observed,{humanSpeech:human,atMs:Date.now()})
  if(safety){stop(r,safety.notice);return}
  if(audio.length||observed?.outputTranscription)r.inputGate.beginCoachTurn()
  if(observed?.interrupted===true){
   r.player.stop();r.inputGate.playbackEnd(now);r.inputGate.finishCoachTurn()
   // A partially delivered navigation question never authorizes a choice.
   stop(r,t.unavailable);return
  }
  const result=r.gate.observe(observed,audio,{humanSpeech:human,now:Date.now()})
  if(observed?.turnComplete===true)r.inputGate.finishCoachTurn()
  if(result.failed){stop(r,t.unavailable);return}
  if(result.action){r.pendingAction=result.action;mic(r,false)}
  if(result.audio.length){
   try{for(const pcm of result.audio)if(!r.player.append(pcm))throw Error('VOICE_PLAYBACK')}
   catch{stop(r,t.unavailable)}
  }else if(result.action){
   const action=r.pendingAction;r.pendingAction=null;void applyAction(r,action)
  }else if(observed?.turnComplete===true&&human&&r.gate.phase()==='listening')setStatus(t.unclear)
 }
 async function start(event){
  if(disabled||!event.nativeEvent.isTrusted||!available||!allowedPath()||runtime.current||!t||document.visibilityState!=='visible'||!eligibleStage(entry)||started.current===scopeKey)return
  started.current=scopeKey
  const r={abort:new AbortController(),attemptId:entry.attemptId,inputGate:new NativeCoachInputGate(),safety:createNativeVoiceSafetyGuard(locale),processing:false}
  runtime.current=r;setRunning(true);setStatus(t.connecting);r.timer=setTimeout(()=>stop(r,t.unavailable),25000)
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio||!navigator.mediaDevices?.getUserMedia)throw Error('VOICE_UNAVAILABLE')
   prepareCoachIos27LiveDuplex(navigator)
   r.context=new Audio({latencyHint:'interactive'})
   await r.context.resume()
   if(!current(r))return
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false})
   if(!current(r)){for(const track of stream.getTracks())track.stop();return}
   r.stream=stream;mic(r,false);activateCoachIos27LiveDuplex(navigator)
   await r.context.resume()
   if(!current(r))return
   r.player=new GeminiLivePcmPlayer(r.context,{
    personaId:coachId,locale,
    onStart:()=>{if(current(r)){mic(r,false);r.inputGate.playbackStart();setStatus(t.speaking)}},
    onEnd:()=>{
     if(!current(r))return
     r.inputGate.playbackEnd(performance.now())
     if(r.pendingAction){const action=r.pendingAction;r.pendingAction=null;void applyAction(r,action);return}
     if(r.gate?.phase()==='invite-playback'){r.gate.invitationDrained();if(r.noticeOnly){stop(r);return}mic(r,true);setStatus(t.listening)}
    },onError:()=>stop(r,t.unavailable)
   })
   r.resampler=new GeminiLivePcmResampler(r.context.sampleRate)
   const capture=chunk=>{
    if(!current(r)||r.processing||r.gate?.phase()!=='listening'||r.socket?.readyState!==1||!r.inputGate.canSend(performance.now())||r.player.playing||r.player.reference.recent(r.context.currentTime))return
    try{
     if(r.socket.bufferedAmount>200000)throw Error('VOICE_BUFFER')
     const samples=chunk instanceof Float32Array?chunk:new Float32Array(chunk),pcm=r.resampler.push(samples)
     if(pcm.length){r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)));r.inputGate.noteSentFrame(geminiLiveAudioRms(samples),samples.length/r.context.sampleRate*1000)}
    }catch{stop(r,t.unavailable)}
   }
   if(r.context.audioWorklet?.addModule&&typeof window.AudioWorkletNode==='function'){
    try{
     await r.context.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js')
     if(!current(r))return
     r.node=new window.AudioWorkletNode(r.context,'holistic-gemini-live-capture');r.node.port.onmessage=e=>capture(e.data)
    }catch{r.node=null}
   }
   if(!current(r))return
   if(!r.node){r.node=r.context.createScriptProcessor(2048,1,1);r.node.onaudioprocess=e=>capture(new Float32Array(e.inputBuffer.getChannelData(0)))}
   r.sink=r.context.createGain();r.sink.gain.value=0;r.sink.connect(r.context.destination)
   r.node.connect(r.sink);r.source=r.context.createMediaStreamSource(r.stream);r.source.connect(r.node)
   const response=await fetch('/api/app/my-coach/native-live-token?mode=paid-course-entry-native',{
    method:'POST',credentials:'same-origin',cache:'no-store',signal:r.abort.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({type:'hh_anti_stress_native_enter',accountId,personaId:coachId,locale,courseSessionId:'acquaintance_public',adult:true,nonpersonalOnly:true,voiceConsent:true,paidEntry:{attemptId:entry.attemptId,proof:entry.proof}})
   })
   const token=await response.json().catch(()=>null)
   if(!current(r))return
   if(!response.ok||token?.schema!=='HH_OWNER_NATIVE_DIRECT_V1'||token.model!=='gemini-3.1-flash-live-preview'||token.courseSessionId!=='acquaintance_public'||token.voiceName!==lockedCoachSessionVoice(coachId,locale)||token.sessionSeconds!==180||
    !Number.isSafeInteger(token.connectUntilMs)||token.connectUntilMs<=Date.now()||!Number.isSafeInteger(token.expiresAtMs)||token.expiresAtMs<=Date.now()||
    !paidEntryVoiceReceiptMatches(token.paidEntryVoice,{attemptId:entry.attemptId,programId,variant,coachId,locale,stage:entry.stage}))throw Error('VOICE_ADMISSION')
   r.descriptor=token.paidEntryVoice;r.gate=createPaidEntryVoiceGate(r.descriptor);r.player.setVoicePreferences(token.voicePreferences)
   const socket=new WebSocket(geminiLiveSocketUrl(token.token));socket.binaryType='arraybuffer';r.socket=socket
   socket.onopen=()=>{
    if(!current(r))return
    try{socket.send(JSON.stringify(geminiOwnerPracticeSetup(token.model,token.voiceName,locale,'acquaintance','acquaintance_public',null,null,coachId,null,null)))}
    catch{stop(r,t.unavailable)}
   }
   socket.onmessage=e=>{
    if(!current(r))return
    try{
     const packet=readGeminiLiveServerMessage(e.data,locale)
     const raw=e.data instanceof ArrayBuffer?new TextDecoder('utf-8',{fatal:true}).decode(e.data):e.data
     const message=JSON.parse(raw)
     if(message.error||message.toolCall||message.toolCallCancellation||packet.goAway)throw Error('VOICE_PROVIDER')
     if(packet.setupComplete){
      if(r.ready)throw Error('VOICE_SETUP')
      r.ready=true;clearTimeout(r.timer);r.timer=setTimeout(()=>stop(r,t.unavailable),Math.max(1,Math.min(180000,token.expiresAtMs-Date.now())))
      r.inputGate.beginCoachTurn();socket.send(JSON.stringify(paidEntryVoiceControlMessage('start')))
     }
     if(r.ready&&message.serverContent)processContent(r,message.serverContent,packet.audio)
    }catch{stop(r,t.unavailable)}
   }
   socket.onerror=()=>stop(r,t.unavailable);socket.onclose=()=>stop(r,t.unavailable)
  }catch{stop(r,t.unavailable)}
 }
 if(!t||(!running&&(!available||!eligibleStage(entry)||started.current===scopeKey)&&!status))return null
 return <div className={styles.conversation} data-paid-course-entry-voice="owner-only">
  {running?<button type="button" className={styles.details} onClick={()=>stop(runtime.current)}><PhoneOff size={19}/>{t.stop}</button>:available&&eligibleStage(entry)&&started.current!==scopeKey?<><p className={styles.notice}>{t.consent}</p><button type="button" className={styles.details} disabled={disabled} onClick={start}><Mic size={19}/>{t.start}</button></>:null}
  {status&&<p role="status" className={styles.notice}>{status}</p>}
 </div>
}
