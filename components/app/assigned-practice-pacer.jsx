'use client'
import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
import {createAssignedPracticePacer,PRACTICE_TIMED_LIMIT} from '@/lib/app/assigned-practice-pacer.mjs'
import styles from './daybook-assigned-express-practice.module.css'
const COPY={
 en:{timed:'Optional timer',start:'Start timer',pause:'Pause timer',resume:'Resume timer',done:'Three timed minutes recorded. Continue or stop when you wish.',audio:'Read instruction aloud',silence:'Stop audio',noAudio:'No local voice for this language is available on this device.',error:'Local audio could not play.'},
 ru:{timed:'Таймер (необязательно)',start:'Запустить таймер',pause:'Пауза таймера',resume:'Продолжить таймер',done:'Три минуты по таймеру записаны. Продолжайте или остановитесь, как вам удобно.',audio:'Озвучить инструкцию',silence:'Остановить звук',noAudio:'На этом устройстве нет локального голоса для выбранного языка.',error:'Не удалось воспроизвести локальный голос.'},
 es:{timed:'Temporizador opcional',start:'Iniciar temporizador',pause:'Pausar temporizador',resume:'Continuar temporizador',done:'Tres minutos registrados. Continúa o para cuando quieras.',audio:'Leer la instrucción',silence:'Detener audio',noAudio:'No hay una voz local para este idioma en el dispositivo.',error:'No se pudo reproducir la voz local.'}
}
function stopOwnAudio(ref){
 const utterance=ref.current
 if(!utterance)return
 ref.current=null
 try{window.speechSynthesis.cancel()}catch{}
}
export default forwardRef(function AssignedPracticePacer({locale='en',savedSeconds,instruction,disabled,onCheckpoint},ref){
 const t=COPY[locale]||COPY.en
 const pace=useRef(null)
 if(!pace.current)pace.current=createAssignedPracticePacer({savedSeconds})
 const [state,setState]=useState(()=>pace.current.snapshot()),[voice,setVoice]=useState(null),[speaking,setSpeaking]=useState(false),[audioError,setAudioError]=useState(false)
 const audio=useRef(null),checkpoint=useRef(onCheckpoint);checkpoint.current=onCheckpoint
 function freeze(){
  const next=pace.current.pause();setState(next);stopOwnAudio(audio);setSpeaking(false)
  return next.used?next.seconds:undefined
 }
 useImperativeHandle(ref,()=>({freeze}))
 useEffect(()=>{
  const synth=typeof window!=='undefined'?window.speechSynthesis:null
  if(!synth||typeof window.SpeechSynthesisUtterance!=='function')return
  const update=()=>setVoice(synth.getVoices().find(v=>v.localService===true&&v.lang?.toLowerCase().split(/[-_]/)[0]===locale)||null)
  update();synth.addEventListener?.('voiceschanged',update)
  return()=>{synth.removeEventListener?.('voiceschanged',update);stopOwnAudio(audio)}
 },[locale])
 useEffect(()=>{
  if(!state.running)return
  const tick=()=>{const next=pace.current.sample();setState(next);if(!next.running&&next.done)checkpoint.current?.(next.seconds)}
  const interval=window.setInterval(tick,200)
  return()=>window.clearInterval(interval)
 },[state.running])
 useEffect(()=>{
  const hide=()=>{if(!document.hidden)return;const wasRunning=pace.current.snapshot().running;const seconds=freeze();if(wasRunning&&seconds!==undefined)checkpoint.current?.(seconds)}
  const pagehide=()=>{const wasRunning=pace.current.snapshot().running;const seconds=freeze();if(wasRunning&&seconds!==undefined)checkpoint.current?.(seconds)}
  document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',pagehide)
  return()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',pagehide);pace.current.pause();stopOwnAudio(audio)}
 },[])
 useEffect(()=>{if(disabled)freeze()},[disabled])
 function toggleTimer(){
  if(disabled||document.hidden)return
  if(state.running){const seconds=freeze();if(seconds!==undefined)checkpoint.current?.(seconds)}
  else setState(pace.current.start())
 }
 function speak(){
  if(speaking){stopOwnAudio(audio);setSpeaking(false);return}
  if(disabled||document.hidden||voice?.localService!==true||typeof instruction!=='string'||!instruction)return
  const synth=window.speechSynthesis
  if(!synth||!synth.getVoices().some(v=>v.localService===true&&v.voiceURI===voice.voiceURI))return
  const utterance=new window.SpeechSynthesisUtterance(instruction)
  utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.88
  utterance.onend=()=>{if(audio.current===utterance){audio.current=null;setSpeaking(false)}}
  utterance.onerror=()=>{if(audio.current===utterance){audio.current=null;setSpeaking(false);setAudioError(true)}}
  audio.current=utterance;setAudioError(false);setSpeaking(true)
  try{synth.speak(utterance)}catch{audio.current=null;setSpeaking(false);setAudioError(true)}
 }
 const left=PRACTICE_TIMED_LIMIT-state.seconds
 return <div className={styles.pacer} data-assigned-practice-timer>
  <small>{t.timed}</small><div className={styles.timerReadout}><strong role="timer">{Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</strong><progress max={PRACTICE_TIMED_LIMIT} value={state.seconds} aria-label={t.timed}/></div>
  {state.done?<p role="status">{t.done}</p>:<button type="button" disabled={disabled} onClick={toggleTimer}>{state.running?t.pause:state.used?t.resume:t.start}</button>}
  {voice?<button type="button" disabled={disabled} onClick={speak}>{speaking?t.silence:t.audio}</button>:<small>{t.noAudio}</small>}
  {audioError&&<small role="status">{t.error}</small>}
 </div>
})
