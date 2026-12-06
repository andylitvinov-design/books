'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import manifest from '@/data/assessments/audio-manifest.json'
import {localVoice,recordingFor,validAudioItem,VOICE_SPEEDS,audioTextHash} from '@/lib/assessments/assessment-audio.mjs'
import styles from './assessment-voice.module.css'
import {discoveryAudioParts,discoveryCoachAudioHref} from '@/lib/app/discovery-coach-profile.mjs'
const COACH_COPY={ru:{loading:'Загрузка голоса коуча…',coachMissing:'Голос коуча сейчас недоступен. Можно продолжить по тексту или явно выбрать голос устройства.',device:'Голос устройства',coach:'Голос коуча'},en:{loading:'Loading coach audio…',coachMissing:'Coach audio is unavailable. Continue with text or explicitly choose the device voice.',device:'Device voice',coach:'Coach voice'},es:{loading:'Cargando voz del coach…',coachMissing:'La voz del coach no está disponible. Lee el texto o elige la voz del dispositivo.',device:'Voz del dispositivo',coach:'Voz del coach'}}

const COPY={
 ru:{group:'Формат прохождения',text:'Текст',audio:'Аудио',replay:'Прослушать / повторить',stop:'Остановить',speed:'Скорость',playing:'Озвучивание…',ready:'Можно прослушать снова.',blocked:'Нажмите «Прослушать», чтобы включить звук.',missing:'Запись и локальный голос недоступны. Продолжайте по тексту.',local:'До готовности записи используется локальный голос устройства. Текст вопроса не меняется.',inactive:'На этом экране озвучивание недоступно.'},
 en:{group:'Presentation format',text:'Text',audio:'Audio',replay:'Listen / replay',stop:'Stop',speed:'Speed',playing:'Playing…',ready:'You can listen again.',blocked:'Tap Listen to enable sound.',missing:'No recording or local voice is available. Continue using the text.',local:'Until a recording is available, use the device’s local voice. The question text is unchanged.',inactive:'Audio is not available on this screen.'},
 es:{group:'Formato',text:'Texto',audio:'Audio',replay:'Escuchar / repetir',stop:'Detener',speed:'Velocidad',playing:'Reproduciendo…',ready:'Puedes escuchar de nuevo.',blocked:'Pulsa Escuchar para activar el sonido.',missing:'No hay grabación ni voz local. Continúa con el texto.',local:'Hasta que haya una grabación, se usa la voz local del dispositivo. El texto no cambia.',inactive:'El audio no está disponible en esta pantalla.'}
}
export default function AssessmentVoice({item,locale='en',mode='text',onModeChange,enabled=true,variant='default',coachId=null}) {
 const t={...(COPY[locale]||COPY.en),...(COACH_COPY[locale]||COACH_COPY.en)}
 const [speed,setSpeed]=useState(1),[status,setStatus]=useState('idle'),[source,setSource]=useState(null)
 const active=useRef(null),epoch=useRef(0)
 const id=item?.id,lang=item?.locale,question=item?.text
 const stop=useCallback(()=>{
  epoch.current++
  const previous=active.current
  active.current=null
  if(previous?.kind==='recording'){previous.audio.onended=null;previous.audio.onerror=null;previous.audio.onplaying=null;previous.audio.pause();previous.audio.removeAttribute('src');previous.audio.load()}
  if(previous?.kind==='local'){previous.utterance.onend=null;previous.utterance.onerror=null;previous.synth.cancel()}
 },[])
 const play=useCallback(async(deviceOnly=false)=>{
  stop()
  if(!enabled||mode!=='audio'||document.visibilityState==='hidden'||!validAudioItem({id,locale:lang,text:question}))return
  const token=epoch.current
  setStatus('idle');setSource(null)
  const current=()=>epoch.current===token&&document.visibilityState!=='hidden'
  if(coachId&&!deviceOnly){
   const parts=discoveryAudioParts(question)
   const hash=await audioTextHash(question).catch(()=>null)
   if(!current())return
   const first=discoveryCoachAudioHref({id,locale:lang,coachId,part:0,hash})
   if(!parts.length||!first){setStatus('coachMissing');return}
   const audio=new Audio();audio.playbackRate=speed;active.current={kind:'recording',audio};let part=0
   const fail=()=>{if(current()){stop();setStatus('coachMissing')}}
   const next=()=>{if(!current())return;const url=discoveryCoachAudioHref({id,locale:lang,coachId,part,hash});if(!url){fail();return}setStatus('loading');audio.src=url;audio.play().catch(fail)}
   audio.onplaying=()=>{if(current()){setSource('coach');setStatus('playing')}}
   audio.onerror=fail;audio.onended=()=>{if(!current())return;part++;if(part<parts.length)next();else{active.current=null;setStatus('ready')}}
   next();return
  }
  let asset=null
  try{if(!deviceOnly)asset=await recordingFor(manifest,{id,locale:lang,text:question})}catch{}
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
  // Device fallback is local only. Standardized questionnaires never request coach synthesis.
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
 },[enabled,mode,id,lang,question,speed,stop,coachId])
 useEffect(()=>{if(mode==='audio'&&enabled&&id)void play();else{stop();setStatus('idle');setSource(null)}return stop},[play,mode,enabled,id,stop])
 useEffect(()=>{
  const hidden=()=>{if(document.visibilityState==='hidden'){stop();setStatus('ready')}}
  const leave=()=>{stop();setStatus('ready')}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',leave)
  return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',leave);stop()}
 },[stop])
 if(variant==='portrait')return <div className={styles.portrait} data-assessment-voice={mode}>
  <button type="button" className={styles.play} disabled={!enabled||!id} aria-label={['playing','loading'].includes(status)?t.stop:t.replay} onClick={()=>{if(['playing','loading'].includes(status)){stop();setStatus('ready')}else if(mode==='text')onModeChange('audio');else void play()}}>{['playing','loading'].includes(status)?'■':'▶'}</button>
  <div className={styles.audioLabel}><strong>{source==='local'?t.device:coachId?t.coach:t.audio}</strong><small role="status">{t[status]||t.replay}</small>{source==='local'&&<small>{t.local}</small>}</div>
  {mode==='audio'&&status==='coachMissing'&&<button type="button" className={styles.portraitText} onClick={()=>void play(true)}>{t.device}</button>}
  {mode==='audio'&&<button type="button" className={styles.portraitText} onClick={()=>{stop();onModeChange('text')}}>{t.text}</button>}
 </div>
 return <div className={styles.panel} data-assessment-voice={mode}>
  <div className={styles.switch} role="group" aria-label={t.group}>
   <button type="button" aria-pressed={mode==='text'} onClick={()=>{stop();onModeChange('text')}}>{t.text}</button>
   <button type="button" aria-pressed={mode==='audio'} onClick={()=>onModeChange('audio')}>{t.audio}</button>
  </div>
  {mode==='audio'&&<><div className={styles.controls}>
   <button type="button" disabled={!enabled||!id} onClick={()=>void play()}>{t.replay}</button>
   <button type="button" disabled={!enabled||!['playing','loading'].includes(status)} onClick={()=>{stop();setStatus('ready')}}>{t.stop}</button>
   <label>{t.speed} <select value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{VOICE_SPEEDS.map(s=><option key={s} value={s}>{s}×</option>)}</select></label>
  </div><small role="status">{!enabled||!id?t.inactive:t[status]||''}</small>{status==='coachMissing'&&<button type="button" onClick={()=>void play(true)}>{t.device}</button>}{source==='local'&&<small>{t.local}</small>}</>}
 </div>
}
