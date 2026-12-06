'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import manifest from '@/data/assessments/audio-manifest.json'
import {localVoice,recordingFor,validAudioItem,VOICE_SPEEDS} from '@/lib/assessments/assessment-audio.mjs'
import styles from './assessment-voice.module.css'

const COPY={
 ru:{group:'Формат прохождения',text:'Текст',audio:'Аудио',replay:'Прослушать / повторить',stop:'Остановить',speed:'Скорость',playing:'Озвучивание…',ready:'Можно прослушать снова.',blocked:'Нажмите «Прослушать», чтобы включить звук.',missing:'Запись и локальный голос недоступны. Продолжайте по тексту.',local:'До готовности записи используется локальный голос устройства. Текст вопроса не меняется.',inactive:'На этом экране озвучивание недоступно.'},
 en:{group:'Presentation format',text:'Text',audio:'Audio',replay:'Listen / replay',stop:'Stop',speed:'Speed',playing:'Playing…',ready:'You can listen again.',blocked:'Tap Listen to enable sound.',missing:'No recording or local voice is available. Continue using the text.',local:'Until a recording is available, use the device’s local voice. The question text is unchanged.',inactive:'Audio is not available on this screen.'},
 es:{group:'Formato',text:'Texto',audio:'Audio',replay:'Escuchar / repetir',stop:'Detener',speed:'Velocidad',playing:'Reproduciendo…',ready:'Puedes escuchar de nuevo.',blocked:'Pulsa Escuchar para activar el sonido.',missing:'No hay grabación ni voz local. Continúa con el texto.',local:'Hasta que haya una grabación, se usa la voz local del dispositivo. El texto no cambia.',inactive:'El audio no está disponible en esta pantalla.'}
}
export default function AssessmentVoice({item,locale='en',mode='text',onModeChange,enabled=true,variant='default'}) {
 const t=COPY[locale]||COPY.en
 const [speed,setSpeed]=useState(1),[status,setStatus]=useState('idle'),[source,setSource]=useState(null)
 const active=useRef(null),epoch=useRef(0)
 const id=item?.id,lang=item?.locale,question=item?.text
 const stop=useCallback(()=>{
  epoch.current++
  const previous=active.current
  active.current=null
  if(previous?.kind==='recording'){previous.audio.onended=null;previous.audio.onerror=null;previous.audio.pause();previous.audio.removeAttribute('src');previous.audio.load()}
  if(previous?.kind==='local'){previous.utterance.onend=null;previous.utterance.onerror=null;previous.synth.cancel()}
 },[])
 const play=useCallback(async()=>{
  stop()
  if(!enabled||mode!=='audio'||document.visibilityState==='hidden'||!validAudioItem({id,locale:lang,text:question}))return
  const token=epoch.current
  setStatus('idle');setSource(null)
  const current=()=>epoch.current===token&&document.visibilityState!=='hidden'
  let asset=null
  try{asset=await recordingFor(manifest,{id,locale:lang,text:question})}catch{}
  if(!current())return
  if(asset){
   const audio=new Audio(asset.src)
   audio.playbackRate=speed
   active.current={kind:'recording',audio}
   audio.onended=()=>{if(current()){active.current=null;setStatus('ready')}}
   audio.onerror=()=>{if(current()){stop();setStatus('blocked')}}
   try{await audio.play();if(current()){setSource('recording');setStatus('playing')}}
   catch{if(current()){stop();setStatus('blocked')}}
   return
  }
  // Explicitly reject network voices. No API request, microphone, or account data.
  const synth=window.speechSynthesis
  const voice=synth&&localVoice(synth.getVoices(),lang)
  if(!voice||typeof window.SpeechSynthesisUtterance!=='function'){setStatus('missing');return}
  try{
   const utterance=new window.SpeechSynthesisUtterance(question)
   utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=speed
   active.current={kind:'local',synth,utterance}
   utterance.onend=()=>{if(current()){active.current=null;setStatus('ready')}}
   utterance.onerror=()=>{if(current()){active.current=null;setStatus('blocked')}}
   setSource('local');setStatus('playing');synth.speak(utterance)
  }catch{if(current()){stop();setStatus('blocked')}}
 },[enabled,mode,id,lang,question,speed,stop])
 useEffect(()=>{if(mode==='audio'&&enabled&&id)void play();else{stop();setStatus('idle');setSource(null)}return stop},[play,mode,enabled,id,stop])
 useEffect(()=>{
  const hidden=()=>{if(document.visibilityState==='hidden'){stop();setStatus('ready')}}
  const leave=()=>{stop();setStatus('ready')}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',leave)
  return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',leave);stop()}
 },[stop])
 if(variant==='portrait')return <div className={styles.portrait} data-assessment-voice={mode}>
  <button type="button" className={styles.play} disabled={!enabled||!id} aria-label={status==='playing'?t.stop:t.replay} onClick={()=>{if(status==='playing'){stop();setStatus('ready')}else if(mode==='text')onModeChange('audio');else void play()}}>{status==='playing'?'■':'▶'}</button>
  <div className={styles.audioLabel}><strong>{t.audio}</strong><small role="status">{t[status]||t.replay}</small>{source==='local'&&<small>{t.local}</small>}</div>
  {mode==='audio'&&<button type="button" className={styles.portraitText} onClick={()=>{stop();onModeChange('text')}}>{t.text}</button>}
 </div>
 return <div className={styles.panel} data-assessment-voice={mode}>
  <div className={styles.switch} role="group" aria-label={t.group}>
   <button type="button" aria-pressed={mode==='text'} onClick={()=>{stop();onModeChange('text')}}>{t.text}</button>
   <button type="button" aria-pressed={mode==='audio'} onClick={()=>onModeChange('audio')}>{t.audio}</button>
  </div>
  {mode==='audio'&&<><div className={styles.controls}>
   <button type="button" disabled={!enabled||!id} onClick={()=>void play()}>{t.replay}</button>
   <button type="button" disabled={!enabled||status!=='playing'} onClick={()=>{stop();setStatus('ready')}}>{t.stop}</button>
   <label>{t.speed} <select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{VOICE_SPEEDS.map(s=><option key={s} value={s}>{s}×</option>)}</select></label>
  </div><small role="status">{!enabled||!id?t.inactive:t[status]||''}</small>{source==='local'&&<small>{t.local}</small>}</>}
 </div>
}
