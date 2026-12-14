'use client'

import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
import {localCoachRecognitionAvailable,createLocalCoachRecognition} from '@/lib/coaching/coach-private-greeting.mjs'
import {appFetch} from '@/lib/app/client-fetch'
import {GeminiLivePcmPlayer} from '@/lib/coaching/gemini-live-transport.mjs'
import {unlockCoachingAudioContext} from '@/lib/personal-coaching/streamed-mp3-playback.mjs'
import {startDirectCoachIntroAudio} from '@/lib/personal-coaching/direct-coach-intro-audio.mjs'

export const acquaintanceVoiceCopy={
 en:{question:'Hear the coach’s question',greeting:'Start the introduction with the recorded greeting',replayGreeting:'Hear the recorded greeting again',stop:'Stop playback',notice:'Gemini reads the prepared questions. Type your answers in your private session.',archive:'Play starts your three-minute introduction with the coach’s recorded greeting. You can answer the questions in writing.',failed:'Audio is unavailable. You can answer the question in writing.'},
 ru:{question:'Послушать вопрос коуча',greeting:'Начать знакомство с записи приветствия',replayGreeting:'Послушать запись приветствия',stop:'Остановить воспроизведение',notice:'Gemini озвучивает подготовленные вопросы. Ответы можно написать в личном диалоге.',archive:'Play начинает трёхминутное знакомство с записи приветствия коуча. На вопросы можно ответить письменно.',failed:'Аудио недоступно. На вопрос можно ответить письменно.'},
 es:{question:'Escuchar la pregunta del coach',greeting:'Empezar la presentación con el saludo grabado',replayGreeting:'Escuchar el saludo grabado',stop:'Detener la reproducción',notice:'Gemini lee las preguntas preparadas. Escribe tus respuestas en la sesión privada.',archive:'Al pulsar Reproducir comienzas la presentación de tres minutos con el saludo grabado del coach. Puedes responder por escrito.',failed:'El audio no está disponible. Puedes responder por escrito.'},
}

const AcquaintanceQuestionVoice=forwardRef(function AcquaintanceQuestionVoice(props,ref){
 const {accountId,locale,available,archive,muted,disabled,voiceDeadline}=props
 const labels=acquaintanceVoiceCopy[locale]
 const latest=useRef(props)
 latest.current=props
 const sound=useRef(null),request=useRef(null),context=useRef(null),armed=useRef(false)
 const [phase,setPhase]=useState('idle'),[failed,setFailed]=useState(false)
 function change(phase){
  setPhase(phase)
  latest.current.onPhase({phase,beat:0})
 }
 function stopQuestion(){
  request.current?.abort()
  request.current=null
  sound.current?.cancel()
  sound.current=null
  change('idle')
 }
 function stop(){
  armed.current=false
  stopQuestion()
  const output=context.current
  context.current=null
  if(output&&output.state!=='closed')void output.close().catch(()=>{})
 }
 useEffect(()=>{
  const hide=()=>{if(document.visibilityState==='hidden')stop()}
  document.addEventListener('visibilitychange',hide)
  window.addEventListener('pagehide',stop)
  return ()=>{
   document.removeEventListener('visibilitychange',hide)
   window.removeEventListener('pagehide',stop)
   stop()
  }
 },[])
 useEffect(()=>{if(muted)stop()},[muted])
 useEffect(()=>{
  if(!Number.isFinite(voiceDeadline))return
  const remaining=voiceDeadline-performance.now()
  if(remaining<=0){stop();return}
  const timer=setTimeout(stop,remaining)
  return ()=>clearTimeout(timer)
 },[voiceDeadline])

 function valid(controller){
  const p=latest.current
  return request.current===controller&&!controller.signal.aborted&&!p.muted&&p.isOwner()&&document.visibilityState!=='hidden'
 }
 async function question(controller,encounter){
  const questionId=encounter?.protocol?.currentQuestion?.questionId
  const matches=()=>{
   const current=latest.current.snapshot()
   return valid(controller)&&questionId&&current?.id===encounter.id&&current.revision===encounter.revision&&
    current.transport==='first_party_text'&&current.phase!=='ended'&&current.protocol?.currentQuestion?.questionId===questionId&&
    ['awaiting_answer','needs_clarification'].includes(current.protocol.currentQuestion.status)&&
    latest.current.voiceRemaining()>0
  }
  if(!matches()){if(valid(controller))stopQuestion();return}
  const timer=setTimeout(()=>{if(valid(controller))stop()},latest.current.voiceRemaining())
  sound.current={cancel:()=>clearTimeout(timer)}
  const {id:encounterId,revision}=encounter
  const response=await appFetch('my-coach/acquaintance',{action:'speak-question',encounterId,revision,questionId,operationId:crypto.randomUUID()},'POST',{accountId,signal:controller.signal})
  if(!matches()){if(valid(controller))stopQuestion();return}
  if(response.provider!=='gemini_live_free'||response.voiceMode!=='public_prompts'||response.encounterId!==encounterId||
     response.questionId!==questionId||response.revision!==revision||response.voiceDeadlineAt!==encounter.deadlineAt-35000||
     response.audio?.mimeType!=='audio/pcm;rate=24000'||typeof response.audio.data!=='string'||!response.audio.data.length||
     response.audio.data.length>1920000)throw Error('INVALID_QUESTION_AUDIO')
  const done=()=>{if(valid(controller))stopQuestion()}
  const player=new GeminiLivePcmPlayer(context.current,{
   onEnd:done,onError:()=>{if(valid(controller)){setFailed(true);stop()}},
  })
  sound.current={cancel:()=>{clearTimeout(timer);player.stop()}}
  // The server returns one full utterance. Each 320000-character slice
  // represents 240000 PCM16 bytes, on both base64 and sample boundaries.
  for(let offset=0;offset<response.audio.data.length;offset+=320000){
   if(!player.append(response.audio.data.slice(offset,offset+320000)))throw Error('AUDIO_UNAVAILABLE')
  }
  change('speaking')
 }

 async function play(gesture,encounter){
  const p=latest.current
  if(p.muted||!p.isOwner()||document.visibilityState==='hidden'||(gesture&&p.disabled)||
     (!gesture&&(!armed.current||!p.available)))return
  if(gesture&&request.current){stop();return}
  stopQuestion()
  const controller=new AbortController()
  request.current=controller
  setFailed(false)
  try{
   change('loading')
   if(p.available){
    if(gesture){
     armed.current=true
     context.current??=unlockCoachingAudioContext()
     if(!context.current)throw Error('AUDIO_UNAVAILABLE')
     await context.current.resume()
    }
    if(!valid(controller))return
    const active=encounter||p.snapshot()||await p.startText(controller.signal)
    if(!valid(controller))return
    if(!active||latest.current.voiceRemaining()<=0){stopQuestion();return}
    await question(controller,active)
   }else if(gesture&&p.archive){
    const audio=startDirectCoachIntroAudio(p.archive,{archiveOnly:true,
     onStart:()=>{if(valid(controller))change('speaking')},
     onEnd:()=>{if(valid(controller))stopQuestion()},
     onBlocked:()=>{if(valid(controller)){setFailed(true);stop()}},
     onError:()=>{if(valid(controller)){setFailed(true);stop()}},
    })
    if(valid(controller))sound.current=audio
    else audio.cancel()
    if(!p.snapshot()){
     const active=await p.startText()
     if(!active&&valid(controller))stop()
    }
   }else stopQuestion()
  }catch{
   if(valid(controller)){setFailed(true);stop()}
  }
 }
 useImperativeHandle(ref,()=>({
  startSession:()=>void play(true),stop,pauseSession:stop,stopQuestion,
  nextQuestion:encounter=>void play(false,encounter),
 }))
 return <><button type="button" className={props.className} data-coach-acquaintance-hear-question={available?'question':'greeting'}
   aria-describedby="hh-coach-voice-play-notice" disabled={disabled||muted} onClick={()=>void play(true)}>
   {phase!=='idle'?labels.stop:props.playLabel}
  </button>{failed&&<span role="status">{labels.failed}</span>}</>
})
export default AcquaintanceQuestionVoice


export function AcquaintanceDraftDictation({locale,disabled,deadline,onDraft}){
 const [pack,setPack]=useState(null),[recording,setRecording]=useState(false),[failed,setFailed]=useState(false)
 const current=useRef(null),latest=useRef(null)
 latest.current={disabled,deadline,onDraft}
 function stop(){
  const recognizer=current.current
  current.current=null
  if(recognizer){
   recognizer.onresult=recognizer.onend=recognizer.onerror=null
   try{recognizer.abort()}catch{}
  }
  setRecording(false)
 }
 useEffect(()=>{
  let mounted=true
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
  void localCoachRecognitionAvailable(Recognition,locale).then(available=>{
   if(mounted)setPack(available?{locale,Recognition}:null)
  })
  const hide=()=>{if(document.visibilityState==='hidden')stop()}
  document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',stop)
  return ()=>{mounted=false;document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',stop);stop()}
 },[locale])
 useEffect(()=>{
  if(disabled||!Number.isFinite(deadline)){stop();return}
  const timer=setTimeout(stop,Math.max(0,deadline-performance.now()))
  return ()=>clearTimeout(timer)
 },[deadline,disabled])
 if(pack?.locale!==locale)return null
 function toggle(){
  const active=current.current
  if(active){try{active.stop()}catch{stop()}return}
  const ready=()=>!latest.current.disabled&&Number.isFinite(latest.current.deadline)&&performance.now()<latest.current.deadline&&document.visibilityState!=='hidden'
  if(!ready())return
  const voice=createLocalCoachRecognition(pack.Recognition,locale)
  if(!voice){setFailed(true);return}
  current.current=voice
  voice.onresult=event=>{
   if(current.current!==voice||!ready())return
   const words=Array.from(event.results||[]).slice(event.resultIndex||0).filter(result=>result.isFinal)
    .map(result=>result[0]?.transcript?.trim()).filter(Boolean).join(' ')
   if(words)latest.current.onDraft(words)
  }
  voice.onend=()=>{if(current.current===voice)stop()}
  voice.onerror=()=>{if(current.current===voice){stop();setFailed(true)}}
  try{setFailed(false);voice.start();setRecording(true)}catch{stop();setFailed(true)}
 }
 const label=recording?{ru:'Остановить диктовку',en:'Stop dictation',es:'Detener el dictado'}:
  {ru:'Надиктовать черновик на устройстве',en:'Dictate a draft on this device',es:'Dictar un borrador en este dispositivo'}
 return <><button type="button" data-coach-acquaintance-dictate disabled={disabled} aria-pressed={recording} onClick={toggle}>{label[locale]}</button>
  {failed&&<span role="status">{{ru:'Диктовка недоступна. Можно ввести ответ.',en:'Dictation is unavailable. You can type your answer.',es:'El dictado no está disponible. Puedes escribir tu respuesta.'}[locale]}</span>}</>
}
