'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import manifest from '@/data/assessments/audio-manifest.json'
import {localVoice,recordingFor,validAudioItem,audioTextHash} from '@/lib/assessments/assessment-audio.mjs'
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
 const speed=1
 const [status,setStatus]=useState('idle'),[source,setSource]=useState(null)
 const active=useRef(null),epoch=useRef(0),manualStart=useRef(null),verifiedRecording=useRef(null),coachHash=useRef(null)
 const id=item?.id,lang=item?.locale,question=item?.text
 // Verify reviewed recording metadata before a tap, so a ready recording can play in the browser gesture.
 useEffect(()=>{
  let live=true
  verifiedRecording.current=null
  if(manifest.some(row=>row.id===id&&row.locale===lang))void recordingFor(manifest,{id,locale:lang,text:question}).then(asset=>{if(live)verifiedRecording.current={id,lang,question,asset}}).catch(()=>{})
  return()=>{live=false}
 },[id,lang,question])
 const stop=useCallback(()=>{
  epoch.current++
  const previous=active.current
  active.current=null
  if(previous?.kind==='recording'){previous.audio.onended=null;previous.audio.onerror=null;previous.audio.onplaying=null;previous.audio.pause();previous.audio.removeAttribute('src');previous.audio.load()}
  if(previous?.kind==='local'){previous.utterance.onend=null;previous.utterance.onerror=null;previous.synth.cancel()}
 },[])
 const play=useCallback(async(deviceOnly=false)=>{
  stop()
  if(!enabled||document.visibilityState==='hidden'||!validAudioItem({id,locale:lang,text:question}))return
  const token=epoch.current
  setStatus('idle');setSource(null)
  const current=()=>epoch.current===token&&document.visibilityState!=='hidden'
  if(coachId&&!deviceOnly){
   const parts=discoveryAudioParts(question)
   const cachedHash=coachHash.current
   const hash=cachedHash?.question===question?cachedHash.hash:await audioTextHash(question).catch(()=>null)
   if(hash)coachHash.current={question,hash}
   if(!current())return
   const first=discoveryCoachAudioHref({id,locale:lang,coachId,part:0,hash})
   if(!parts.length||!first){setStatus('coachMissing');return}
   const audio=new Audio();audio.playbackRate=speed;active.current={kind:'recording',audio};let part=0
   const fail=()=>{if(current()){stop();setStatus('coachMissing')}}
   const next=()=>{if(!current())return;const url=discoveryCoachAudioHref({id,locale:lang,coachId,part,hash});if(!url){fail();return}setStatus('loading');audio.src=url;audio.play().catch(error=>{if(current()){stop();setStatus(error?.name==='NotAllowedError'?'blocked':'coachMissing')}})}
   audio.onplaying=()=>{if(current()){setSource('coach');setStatus('playing')}}
   audio.onerror=fail;audio.onended=()=>{if(!current())return;part++;if(part<parts.length)next();else{active.current=null;setStatus('ready')}}
   next();return
  }
  let asset=null
  // With no matching recording, speak locally synchronously inside the user's click (iOS).
  if(!deviceOnly&&manifest.some(row=>row.id===id&&row.locale===lang)){
   const cached=verifiedRecording.current
   if(cached?.id===id&&cached.lang===lang&&cached.question===question)asset=cached.asset
   else{setStatus('loading');try{asset=await recordingFor(manifest,{id,locale:lang,text:question})}catch{}}
  }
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
 },[enabled,id,lang,question,speed,stop,coachId])
 useEffect(()=>{
  if(mode==='audio'&&enabled&&id){
   // A direct tap already started this exact question; do not cancel/restart it.
   if(manualStart.current===play){manualStart.current=null;return}
   manualStart.current=null;void play()
  }else{manualStart.current=null;stop();setStatus('idle');setSource(null)}
 },[play,mode,enabled,id,stop])
 useEffect(()=>{
  const hidden=()=>{if(document.visibilityState==='hidden'){stop();setStatus('ready')}}
  const leave=()=>{stop();setStatus('ready')}
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',leave)
  return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',leave);stop()}
 },[stop])
 const startAudio=()=>{
  if(mode==='text'){
   if(enabled&&id){manualStart.current=play;void play()}
   onModeChange('audio')
  }else void play()
 }
 if(variant==='portraitOverlay'){
  const playing=['playing','loading'].includes(status)
  const failure=['blocked','coachMissing'].includes(status)
  return <div className={styles.portraitOverlay} data-assessment-voice={mode}>
   <button type="button" className={styles.overlayPlay} disabled={!enabled||!id} aria-label={playing?t.stop:t.replay} onClick={()=>{if(playing){stop();setStatus('ready');onModeChange('text')}else startAudio()}}><span aria-hidden="true">{playing?'■':'▶'}</span></button>
   {failure&&<small role="status">{t[status]}</small>}
   {status==='coachMissing'&&<button type="button" className={styles.portraitText} onClick={()=>void play(true)}>{t.device}</button>}
  </div>
 }
 if(variant==='portrait')return <div className={styles.portrait} data-assessment-voice={mode}>
  <button type="button" className={styles.play} disabled={!enabled||!id} aria-label={['playing','loading'].includes(status)?t.stop:t.replay} onClick={()=>{if(['playing','loading'].includes(status)){stop();setStatus('ready')}else if(mode==='text')onModeChange('audio');else void play()}}>{['playing','loading'].includes(status)?'■':'▶'}</button>
  <div className={styles.audioLabel}><strong>{source==='local'?t.device:coachId?t.coach:t.audio}</strong><small role="status">{t[status]||t.replay}</small>{source==='local'&&<small>{t.local}</small>}</div>
  {mode==='audio'&&status==='coachMissing'&&<button type="button" className={styles.portraitText} onClick={()=>void play(true)}>{t.device}</button>}
  {mode==='audio'&&<button type="button" className={styles.portraitText} onClick={()=>{stop();onModeChange('text')}}>{t.text}</button>}
 </div>
 // The assessment has one compact control, never a second text/audio panel.
 if(!id)return null
 const playing=['playing','loading'].includes(status)
 const failure=mode==='audio'&&['missing','blocked','coachMissing'].includes(status)
 return <div className={styles.compact} data-assessment-voice={mode}>
  <button type="button" className={styles.audioButton} disabled={!enabled&&mode==='audio'} aria-label={playing?t.stop:t.audio} onClick={()=>{if(playing){stop();setStatus('ready');onModeChange('text')}else startAudio()}}><span aria-hidden="true">{playing?'■':'▶'}</span>{playing?t.stop:t.audio}</button>
  {failure&&<small role="status">{status==='blocked'?(locale==='ru'?'Нажмите «Аудио» ещё раз.':locale==='es'?'Pulsa Audio de nuevo.':'Tap Audio again.'):t[status]}</small>}
  {mode==='audio'&&status==='coachMissing'&&<button type="button" className={styles.audioButton} onClick={()=>void play(true)}>{t.device}</button>}
 </div>
}
