'use client'

import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
import {bytesToBase64,geminiLiveAudioRms,GeminiLivePcmResampler,GeminiLivePcmPlayer} from '@/lib/coaching/gemini-live-transport.mjs'
import {createCoachVoiceGate} from '@/lib/personal-coaching/coach-recorded-turn.mjs'

const words={
 en:{start:'Speak to the coach',send:'Send recording',cancel:'Cancel',listening:'Listening…',waiting:'Waiting for Gemini Live…',playing:'Coach is speaking',error:'Voice is unavailable. You can type your reply.'},
 ru:{start:'Говорить с коучем',send:'Отправить запись',cancel:'Отмена',listening:'Слушаю…',waiting:'Ожидаем ответ Gemini Live…',playing:'Коуч говорит',error:'Голосовая связь недоступна. Можно написать ответ.'},
 es:{start:'Hablar con el coach',send:'Enviar grabación',cancel:'Cancelar',listening:'Escuchando…',waiting:'Esperando a Gemini Live…',playing:'El coach está hablando',error:'La voz no está disponible. Puedes escribir tu respuesta.'}
}
const maxBytes=20*16000*2

function releaseMic(run){
 clearTimeout(run.timeout)
 run.stream?.getTracks().forEach(track=>track.stop())
 if(run.processor?.port)run.processor.port.onmessage=null
 if(run.processor)run.processor.onaudioprocess=null
 for(const node of [run.source,run.processor,run.sink])node?.disconnect()
 run.stream=null;run.source=null;run.processor=null;run.sink=null
}

const AcquaintanceVoice=forwardRef(function AcquaintanceVoice({locale,deadlineAt,busy,playbackApproved,onTurn},ref){
 const t=words[locale]||words.en
 const [phase,setPhase]=useState('idle')
 const current=useRef(null),latest=useRef({})
 latest.current={onTurn,playbackApproved,deadlineAt}
 const valid=run=>current.current===run&&document.visibilityState==='visible'&&Date.now()<latest.current.deadlineAt
 function cancel(next='idle'){
  const run=current.current
  current.current=null
  if(run){
   releaseMic(run);run.player?.stop();run.chunks=[]
   if(run.context&&run.context.state!=='closed')void run.context.close().catch(()=>{})
  }
  setPhase(next)
 }
 useEffect(()=>{
  const hide=()=>{if(document.visibilityState==='hidden')cancel()}
  document.addEventListener('visibilitychange',hide)
  window.addEventListener('pagehide',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);cancel()}
 },[])
 useEffect(()=>{if(!playbackApproved&&current.current?.player)cancel()},[playbackApproved])

 async function finish(run){
  if(!run||!valid(run)||run.submitted)return
  run.submitted=true;releaseMic(run)
  if(!run.gate.heard||!run.bytes){cancel();return}
  const pcm=new Uint8Array(run.bytes)
  let at=0
  for(const chunk of run.chunks){pcm.set(chunk,at);at+=chunk.length}
  run.chunks=[]
  // A multiple of three keeps base64 padding confined to the last block.
  const pieces=[]
  for(let i=0;i<pcm.length;i+=240000)pieces.push(bytesToBase64(pcm.subarray(i,i+240000)))
  await submit(run,{audio:{mimeType:'audio/pcm;rate=16000',data:pieces.join('')}})
 }

 async function submit(run,content){
  setPhase('waiting')
  try{
   const result=await latest.current.onTurn(content)
   if(!valid(run)){if(current.current===run)cancel();return}
   const audio=result?.provider==='gemini_live'&&result?.audio
   if(!latest.current.playbackApproved||!audio){cancel();return}
   if(!run.context||audio.mimeType!=='audio/pcm;rate=24000'||typeof audio.data!=='string'||!audio.data.length||audio.data.length>1920000)throw Error()
   run.player=new GeminiLivePcmPlayer(run.context,{
    onStart:()=>{if(valid(run))setPhase('playing')},
    onEnd:()=>{if(current.current===run)cancel()},
    onError:()=>{if(current.current===run)cancel('error')}
   })
   for(let i=0;i<audio.data.length;i+=240000){
    if(!run.player.append(audio.data.slice(i,i+240000)))throw Error()
   }
  }catch{if(current.current===run)cancel('error')}
 }
 useImperativeHandle(ref,()=>({
  async sendText(message){
   if(busy)return
   cancel()
   if(!latest.current.playbackApproved){await latest.current.onTurn({message});return}
   const Context=window.AudioContext||window.webkitAudioContext
   const run={context:null,chunks:[]}
   current.current=run
   try{if(Context){run.context=new Context();await run.context.resume()}}catch{/* Text input remains available without audio output. */}
   if(valid(run))await submit(run,{message})
  }
 }))

 async function start(){
  if(current.current||busy||Date.now()>=deadlineAt||document.visibilityState!=='visible')return
  const AudioContext=window.AudioContext||window.webkitAudioContext
  if(!AudioContext||!navigator.mediaDevices?.getUserMedia){setPhase('error');return}
  let run
  try{
   const context=new AudioContext()
   run={context,chunks:[],bytes:0,submitted:false,gate:createCoachVoiceGate({silenceMs:1000,longSilenceMs:1400,longSpeechAfterMs:6000})}
   current.current=run;setPhase('starting')
   const ready=context.resume().then(()=>true,()=>false)
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false})
   if(!valid(run)){stream.getTracks().forEach(track=>track.stop());if(current.current===run)cancel();return}
   run.stream=stream
   if(!await ready)throw Error()
   if(!valid(run)){if(current.current===run)cancel();return}
   const resampler=new GeminiLivePcmResampler(context.sampleRate)
   const frame=input=>{
    if(!valid(run)){if(current.current===run)cancel();return}
    if(run.submitted)return
    const pcm=resampler.push(input).subarray(0,maxBytes-run.bytes)
    run.chunks.push(pcm);run.bytes+=pcm.length
    const status=run.gate.update(performance.now(),geminiLiveAudioRms(input))
    if(status==='finish'||run.bytes===maxBytes)void finish(run)
   }
   if(context.audioWorklet&&window.AudioWorkletNode){
    try{
     await context.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js')
     if(!valid(run)){if(current.current===run)cancel();return}
     run.processor=new AudioWorkletNode(context,'holistic-gemini-live-capture')
     run.processor.port.onmessage=e=>frame(e.data)
    }catch{/* Older WebKit uses the same PCM resampler with a ScriptProcessor. */}
   }
   if(!valid(run)){if(current.current===run)cancel();return}
   if(!run.processor){
    run.processor=context.createScriptProcessor(2048,1,1)
    run.processor.onaudioprocess=e=>frame(e.inputBuffer.getChannelData(0))
   }
   run.source=context.createMediaStreamSource(stream);run.sink=context.createGain()
   run.sink.gain.value=0
   run.source.connect(run.processor);run.processor.connect(run.sink);run.sink.connect(context.destination)
   run.timeout=setTimeout(()=>{if(valid(run))void finish(run);else if(current.current===run)cancel()},Math.min(20000,deadlineAt-Date.now()))
   setPhase('listening')
  }catch{if(!run||current.current===run)cancel('error')}
 }

 return <div data-acquaintance-voice={phase}>
  {(phase==='idle'||phase==='error')&&<button type="button" disabled={busy} onClick={start}>{t.start}</button>}
  {phase==='listening'&&<button type="button" onClick={()=>void finish(current.current)}>{t.send}</button>}
  {['starting','listening','playing'].includes(phase)&&<button type="button" onClick={()=>cancel()}>{t.cancel}</button>}
  <span role="status">{t[phase]||''}</span>
 </div>
})
export default AcquaintanceVoice
