'use client'

import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
import {bytesToBase64,geminiLiveAudioRms,GeminiLivePcmResampler,GeminiLivePcmPlayer} from '@/lib/coaching/gemini-live-transport.mjs'
import {createCoachVoiceGate} from '@/lib/personal-coaching/coach-recorded-turn.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {unlockCoachingAudioContext} from '@/lib/personal-coaching/streamed-mp3-playback.mjs'

const words={
 en:{start:'Start voice introduction',resume:'Continue by voice',notice:'Your microphone listens after the coach finishes speaking. You can turn it off at any time.',send:'Send recording',cancel:'Turn off voice',starting:'Connecting microphone…',listening:'Listening…',waiting:'Waiting for Gemini Live…',playing:'Coach is speaking',micDenied:'Microphone access is off. Allow it in your browser or type your reply.',noAudio:'No audio reply was received. Check the conversation and continue by voice or text.',error:'Voice is unavailable. You can try again or type your reply.'},
 ru:{start:'Начать голосовое знакомство',resume:'Продолжить голосом',notice:'Микрофон включается после реплики коуча. Вы можете отключить его в любой момент.',send:'Отправить запись',cancel:'Выключить голосовую связь',starting:'Подключаем микрофон…',listening:'Слушаю…',waiting:'Ожидаем ответ Gemini Live…',playing:'Коуч говорит',micDenied:'Доступ к микрофону выключен. Разрешите его в браузере или напишите ответ.',noAudio:'Звуковой ответ не получен. Проверьте переписку и продолжите голосом или текстом.',error:'Голосовая связь недоступна. Можно повторить попытку или написать ответ.'},
 es:{start:'Iniciar la presentación por voz',resume:'Continuar por voz',notice:'El micrófono escucha cuando el coach termina de hablar. Puedes desactivarlo en cualquier momento.',send:'Enviar grabación',cancel:'Desactivar la voz',starting:'Conectando el micrófono…',listening:'Escuchando…',waiting:'Esperando a Gemini Live…',playing:'El coach está hablando',micDenied:'El acceso al micrófono está desactivado. Permítelo en el navegador o escribe tu respuesta.',noAudio:'No se recibió una respuesta de audio. Revisa la conversación y continúa por voz o por escrito.',error:'La voz no está disponible. Puedes volver a intentarlo o escribir.'}
}
const maxBytes=20*16000*2

async function micFailure(error){
 if(['NotAllowedError','PermissionDeniedError','SecurityError'].includes(error?.name))return 'micDenied'
 if(error?.name==='NotSupportedError'){
  // Some browsers report an unsupported device even when the user explicitly denied the request.
  try{
   const permission=await navigator.permissions?.query({name:'microphone'})
   if(permission?.state==='denied')return 'micDenied'
  }catch{/* Permission status is optional. Keep the original generic fallback. */}
 }
 return 'error'
}

function muteCapture(run){
 clearTimeout(run.timeout)
 run.stream?.getTracks().forEach(track=>{track.enabled=false})
 if(run.processor?.port)run.processor.port.onmessage=null
 if(run.processor)run.processor.onaudioprocess=null
 for(const node of [run.source,run.processor,run.sink])node?.disconnect()
 run.source=null;run.processor=null;run.sink=null
}

const AcquaintanceVoice=forwardRef(function AcquaintanceVoice({locale,encounterId,deadlineAt,busy,allowed,playbackApproved,onOpen,onTurn,onActiveChange},ref){
 const t=words[locale]||words.en
 const [phase,setPhase]=useState('idle')
 const current=useRef(null),latest=useRef({})
 latest.current={onOpen,onTurn,onActiveChange,playbackApproved,allowed,encounterId,deadlineAt}
 const valid=run=>current.current===run&&latest.current.allowed&&document.visibilityState==='visible'&&Date.now()<latest.current.deadlineAt&&
  Date.now()<(run.voiceDeadlineAt??Infinity)&&(!run.encounterId||!latest.current.encounterId||run.encounterId===latest.current.encounterId)
 function cancel(next='idle'){
  const run=current.current
  current.current=null
  if(run){
   run.abort.abort();clearTimeout(run.listenTimer);muteCapture(run)
   run.stream?.getTracks().forEach(track=>{track.onended=null;track.stop()})
   if(run.iosDuplex)restoreCoachIos27LiveDuplex(navigator)
   run.player?.stop();run.player?.output?.disconnect();run.chunks=[]
   if(run.context&&run.context.state!=='closed')void run.context.close().catch(()=>{})
   latest.current.onActiveChange(false)
  }
  setPhase(next)
 }
 useEffect(()=>{
  const hide=()=>{if(document.visibilityState!=='visible')cancel()}
  const leave=()=>cancel()
  document.addEventListener('visibilitychange',hide)
  window.addEventListener('pagehide',leave)
  return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave);cancel()}
 },[])
 useEffect(()=>{
  const run=current.current
  if(run&&(!valid(run)||(!run.handsFree&&!playbackApproved)))cancel()
  if(!run||!Number.isFinite(deadlineAt))return
  const timer=setTimeout(()=>{if(current.current===run)cancel()},Math.max(0,deadlineAt-Date.now()))
  return ()=>clearTimeout(timer)
 },[allowed,encounterId,deadlineAt,playbackApproved,phase])

 async function listen(run){
  if(!valid(run))return
  const {context,stream}=run
  try{
   if(context.state!=='running'||!stream?.getTracks().some(track=>track.readyState!=='ended'))throw Error()
   run.gate=createCoachVoiceGate({silenceMs:1000,longSilenceMs:1400,longSpeechAfterMs:6000})
   run.chunks=[];run.bytes=0;run.submitted=false
   const resampler=new GeminiLivePcmResampler(context.sampleRate)
   const frame=input=>{
    if(!valid(run)||run.submitted)return
    const pcm=resampler.push(input).subarray(0,maxBytes-run.bytes)
    run.chunks.push(pcm);run.bytes+=pcm.length
    const status=run.gate.update(performance.now(),geminiLiveAudioRms(input))
    if(status==='finish'||run.bytes===maxBytes)void finish(run)
   }
   if(context.audioWorklet&&window.AudioWorkletNode){
    try{
     if(!run.workletLoaded){await context.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js');run.workletLoaded=true}
     if(!valid(run))return
     run.processor=new AudioWorkletNode(context,'holistic-gemini-live-capture')
     run.processor.port.onmessage=e=>frame(e.data)
    }catch{/* Older WebKit supports ScriptProcessor with the same PCM resampler. */}
   }
   if(!valid(run))return
   if(!run.processor){
    run.processor=context.createScriptProcessor(2048,1,1)
    run.processor.onaudioprocess=e=>frame(e.inputBuffer.getChannelData(0))
   }
   run.source=context.createMediaStreamSource(stream);run.sink=context.createGain()
   run.sink.gain.value=0
   run.source.connect(run.processor);run.processor.connect(run.sink);run.sink.connect(context.destination)
   stream.getTracks().forEach(track=>{track.enabled=true})
   run.timeout=setTimeout(()=>{if(valid(run))void finish(run);else if(current.current===run)cancel()},Math.min(20000,latest.current.deadlineAt-Date.now()))
   setPhase('listening')
  }catch{if(current.current===run)cancel('error')}
 }
 function play(run,result){
  if(!valid(run))return
  const audio=result?.provider==='gemini_live'&&result?.audio
  if(!audio){cancel('noAudio');return}
  if(audio.mimeType!=='audio/pcm;rate=24000'||typeof audio.data!=='string'||!audio.data.length||audio.data.length>1920000)throw Error()
  if(!run.player)run.player=new GeminiLivePcmPlayer(run.context,{
   onStart:()=>{if(valid(run))setPhase('playing')},
   onEnd:()=>{
    if(!valid(run)||!run.handsFree){if(current.current===run)cancel();return}
    // Leave the microphone muted while the output device drains its last samples.
    run.listenTimer=setTimeout(()=>{void listen(run)},180)
   },
   onError:()=>{if(current.current===run)cancel('error')}
  })
  for(let i=0;i<audio.data.length;i+=240000){
   if(!run.player.append(audio.data.slice(i,i+240000)))throw Error()
  }
 }
 async function finish(run){
  if(!run||!valid(run)||run.submitted)return
  run.submitted=true;muteCapture(run)
  if(!run.gate.heard||!run.bytes){cancel();return}
  const pcm=new Uint8Array(run.bytes)
  let at=0
  for(const chunk of run.chunks){pcm.set(chunk,at);at+=chunk.length}
  run.chunks=[]
  const pieces=[]
  for(let i=0;i<pcm.length;i+=240000)pieces.push(bytesToBase64(pcm.subarray(i,i+240000)))
  setPhase('waiting')
  try{play(run,await latest.current.onTurn({audio:{mimeType:'audio/pcm;rate=16000',data:pieces.join('')}},run.abort.signal))}
  catch{if(current.current===run)cancel('error')}
 }
 function newRun(handsFree){
  const Context=window.AudioContext||window.webkitAudioContext
  // iPhone Safari can retain the greeting MP3 output route when switching to the live microphone.
  const iosDuplex=handsFree&&prepareCoachIos27LiveDuplex(navigator)
  const context=iosDuplex?unlockCoachingAudioContext(window):new Context({latencyHint:'interactive'})
  if(!context){if(iosDuplex)restoreCoachIos27LiveDuplex(navigator);throw Error()}
  const run={context,iosDuplex,abort:new AbortController(),handsFree,chunks:[],encounterId:latest.current.encounterId}
  current.current=run;latest.current.onActiveChange(true);setPhase('starting')
  return run
 }
 useImperativeHandle(ref,()=>({
  async sendText(message){
   if(busy||current.current)return
   if(!latest.current.playbackApproved){await latest.current.onTurn({message});return}
   let run
   try{
    run=newRun(false)
    await run.context.resume()
   }catch{
    if(run&&current.current!==run)return
    cancel('error');await latest.current.onTurn({message});return
   }
   if(!valid(run))return
   setPhase('waiting')
   try{play(run,await latest.current.onTurn({message},run.abort.signal))}
   catch{if(current.current===run)cancel('error')}
  }
 }))
 async function start(){
  if(current.current||busy||!allowed||Date.now()>=deadlineAt||document.visibilityState!=='visible')return
  let run,requestingMic=false
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error()
   run=newRun(true)
   // Safari needs both devices requested in the initiating tap, before account or provider I/O.
   const ready=run.context.resume().then(()=>true,()=>false)
   requestingMic=true
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false})
   requestingMic=false
   if(!valid(run)){stream.getTracks().forEach(track=>track.stop());return}
   run.stream=stream
   stream.getTracks().forEach(track=>{track.enabled=false;track.onended=()=>{if(current.current===run)cancel('error')}})
   if(run.iosDuplex)activateCoachIos27LiveDuplex(navigator)
   if(!await ready)throw Error()
   if(!valid(run))return
   setPhase('waiting')
   const result=await latest.current.onOpen(()=>valid(run),run.abort.signal)
   if(!valid(run))return
   if(!result?.encounterId)throw Error()
   run.encounterId=result.encounterId;run.voiceDeadlineAt=result.voiceDeadlineAt
   play(run,result)
  }catch(error){
   const next=requestingMic?await micFailure(error):'error'
   if(!run||current.current===run)cancel(next)
  }
 }

 const canBegin=['idle','error','micDenied','noAudio'].includes(phase)
 return <div data-acquaintance-voice={phase}>
  {canBegin&&<><p>{t.notice}</p><button type="button" data-acquaintance-voice-start disabled={busy||!allowed} onClick={start}>{encounterId?t.resume:t.start}</button></>}
  {phase==='listening'&&<button type="button" onClick={()=>void finish(current.current)}>{t.send}</button>}
  {!canBegin&&<button type="button" onClick={()=>cancel()}>{t.cancel}</button>}
  <span role="status">{t[phase]||''}</span>
 </div>
})
export default AcquaintanceVoice
