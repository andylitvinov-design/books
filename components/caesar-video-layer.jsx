'use client'
import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
import {createCaesarVideoHttp} from '@/lib/coaching/caesar-video-http.mjs'
import {Video,VideoOff} from 'lucide-react'
import {createCaesarVideoSession} from '@/lib/coaching/caesar-video-session-client.mjs'
import {createCaesarRelayTransport} from '@/lib/coaching/caesar-video-relay-client.mjs'
import {watchLukasVideo} from '@/lib/coaching/lukas-video-evidence.mjs'
import {createSimliSpeechRelay} from '@/lib/coaching/simli-speech-relay.mjs'
import styles from './caesar-video-layer.module.css'

const words={
 en:{entry:'Video with Caesar',consent:'I agree to send only reviewed, non-identifying coach reply audio to Simli for video rendering. Do not discuss personal or sensitive details in video mode.',start:'Start video',cancel:'Cancel',stop:'Turn off video',connecting:'Connecting video…',playing:'Live video',stopping:'Closing video…',ended:'Video ended. Your coaching conversation can continue.',failed:'Video unavailable. Continue with your coach by voice.',unavailable:'Video currently unavailable.',unconfirmed:'Video closed; provider confirmation is pending. Continue by voice.',idle:''},
 ru:{entry:'Видео с Цезарем',consent:'Я согласен на передачу в Simli для создания видео только проверенной озвучки ответов коуча без идентифицирующих сведений. Не обсуждайте личные или чувствительные сведения в видеорежиме.',start:'Начать видео',cancel:'Отмена',stop:'Выключить видео',connecting:'Подключение видео…',playing:'Живое видео',stopping:'Закрываем видео…',ended:'Видео завершено. Можно продолжить разговор с коучем.',failed:'Видео недоступно. Продолжайте разговор голосом.',unavailable:'Видео сейчас недоступно.',unconfirmed:'Видео закрыто, ожидается подтверждение провайдера. Продолжайте голосом.',idle:''},
 es:{entry:'Vídeo con César',consent:'Autorizo el envío a Simli únicamente del audio revisado de las respuestas del coach, sin datos identificativos, para generar vídeo. No compartas datos personales ni sensibles en el modo de vídeo.',start:'Iniciar vídeo',cancel:'Cancelar',stop:'Apagar vídeo',connecting:'Conectando vídeo…',playing:'Vídeo en directo',stopping:'Cerrando vídeo…',ended:'El vídeo terminó. Puedes continuar la conversación.',failed:'Vídeo no disponible. Continúa por voz.',unavailable:'Vídeo no disponible ahora.',unconfirmed:'Vídeo cerrado; confirmación del proveedor pendiente. Continúa por voz.',idle:''}
}

// Opening the entry starts a first-party eligibility check. The separate consent control owns allocation.
export function CaesarVideoEntry({personaId,disabled=false,locale='en',onRequest}){
  if(personaId!=='caesar'||typeof onRequest!=='function')return null
  return <button type="button" disabled={disabled} className={styles.entry} data-caesar-video-entry onClick={onRequest}><Video size={16} aria-hidden="true"/>{(words[locale]||words.en).entry}</button>
}

// Mount in the existing coach portrait; bind only the existing approved
// assistant PCM playback hook to schedule/clear. Never mount a second coach.
// No connection until the user explicitly confirms the inline disclosure.
export const CaesarVideoLayer=forwardRef(function CaesarVideoLayer({available=false,motionTicket=null,locale='en',identity='',requested=false,onCancel,onReady,onState},ref){
  const t=words[locale]||words.en
  const video=useRef(null),audio=useRef(null),session=useRef(null)
  const latest=useRef({available,onReady,onState});latest.current={available,onReady,onState}
  const [consent,setConsent]=useState(false),[state,setState]=useState('idle'),[remaining,setRemaining]=useState(0)
  useEffect(()=>{
    setConsent(false);setState('idle');setRemaining(0)
    if(available!==true)return
    const adapter=createCaesarVideoSession({
      ...createCaesarRelayTransport({motionTicket}),video:video.current,audio:audio.current,
      watch:watchLukasVideo,createRelay:createSimliSpeechRelay,
      onState:next=>{setState(next);if(!['connecting','playing'].includes(next))setConsent(false);setRemaining(session.current?.remainingSeconds()||0);latest.current.onState?.(next)}
    })
    session.current=adapter
    const stop=()=>{void adapter.stop()}
    const visibility=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',stop)
    return()=>{session.current=null;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',stop);void adapter.dispose()}
  },[available,identity,locale,motionTicket])
  useEffect(()=>{if(!['connecting','playing'].includes(state))return;const timer=window.setInterval(()=>setRemaining(session.current?.remainingSeconds()||0),250);return()=>window.clearInterval(timer)},[state])
  useImperativeHandle(ref,()=>({schedule:(samples,start,ctx,canSend)=>session.current?.schedule(samples,start,ctx,canSend)===true,activeSessionId:()=>session.current?.activeSessionId(),clear:()=>session.current?.clear(),stop:()=>session.current?.stop()}),[])
  async function start(){
    if(!consent||latest.current.available!==true||!session.current||document.hidden)return
    const adapter=session.current
    const connected=await adapter.start({consent:true})
    // onReady is a status notification, not permission to open a microphone.
    if(connected&&session.current===adapter&&adapter.getState()==='playing')latest.current.onReady?.()
  }
  const active=['connecting','playing'].includes(state),canOffer=available===true&&requested&&['idle','ended','failed','unavailable'].includes(state)
  const time=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0')
  return <>
    <video ref={video} autoPlay muted playsInline className={styles.media} data-caesar-video-live={state==='playing'?'true':'false'} aria-label="Caesar"/>
    <audio ref={audio} autoPlay muted hidden/>
    {canOffer&&<div className={styles.controls} data-caesar-video-consent>
      <label><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/>{motionTicket?motionConsent[locale]||motionConsent.en:t.consent}</label>
      <div className={styles.actions}><button type="button" disabled={!consent} onClick={()=>void start()}>{t.start}</button><button type="button" onClick={()=>{setConsent(false);onCancel?.()}}>{t.cancel}</button></div>
    </div>}
    {state!=='idle'&&<div className={styles.controls} data-caesar-video-status={state}>
      <span role="status">{t[state]||t.failed}{active?' · '+time:''}
      </span>
      {active&&<button type="button" onClick={()=>void session.current?.stop()}><VideoOff size={16} aria-hidden="true"/>{t.stop}</button>}
    </div>}
  </>
})

const motionConsent={
 en:'I agree to send synthetic sounds matching the rhythm of Caesar’s speech to Simli. Lip movements are approximate. Your voice and the words of the conversation stay out of this video feed.',
 ru:'Разрешаю передавать в Simli синтетические звуки в ритме речи Цезаря. Движения губ приблизительные. Ваш голос и слова беседы в этот видеоканал не передаются.',
 es:'Acepto enviar a Simli sonidos sintéticos al ritmo del habla de César. El movimiento de los labios es aproximado. Tu voz y las palabras de la conversación quedan fuera de este canal de vídeo.'
}

// This experimental choice remains off until a reviewed server admission.
// Status alone never opens the socket, requests a microphone or buys time.
export function CaesarMotionPortrait({source,locale,onLive}){
 const [authorized,setAuthorized]=useState(null),[selected,setSelected]=useState(null)
 const layer=useRef(null)
 useEffect(()=>{
  if(!source?.active())return
  let current=true
  void createCaesarVideoHttp().requestStatus().then(status=>{
   if(current&&source.active()&&status?.approvedForConsent===true)setAuthorized(source)
  }).catch(()=>{})
  return ()=>{current=false;onLive(false)}
 },[source,onLive])
 useEffect(()=>{
  if(!source||selected!==source||authorized!==source)return
  const unbind=source.bind(layer.current)
  if(!unbind){void layer.current?.stop();return}
  return ()=>{unbind();onLive(false)}
 },[source,selected,authorized,onLive])
 if(!source||authorized!==source||!source.active())return null
 if(selected!==source)return <div style={{position:'absolute',top:74,right:12,zIndex:3,pointerEvents:'auto'}}>
  <CaesarVideoEntry personaId="caesar" locale={locale} onRequest={()=>setSelected(source)}/>
 </div>
 return <CaesarVideoLayer ref={layer} available requested locale={locale} motionTicket={source.ticket}
   onState={state=>onLive(state==='playing')} onCancel={()=>setSelected(null)}/>
}
