'use client'

import {forwardRef,useCallback,useEffect,useImperativeHandle,useRef,useState} from 'react'
import MyCoachGeminiLive from './my-coach-gemini-live'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {deviceSpeechLanguage} from '@/lib/mandala/device-audio-stt.mjs'

const copy={
 en:{start:'Start voice introduction',resume:'Continue by voice',prompt:'Hear the coach',local:'Dictate a draft on this device',stop:'Stop dictation',failed:'On-device dictation is unavailable. You can type your answer.'},
 ru:{start:'Начать голосовое знакомство',resume:'Продолжить голосом',prompt:'Послушать коуча',local:'Надиктовать черновик на устройстве',stop:'Остановить диктовку',failed:'Диктовка на устройстве недоступна. Ответ можно набрать.'},
 es:{start:'Iniciar la presentación por voz',resume:'Continuar por voz',prompt:'Escuchar al coach',local:'Dictar un borrador en este dispositivo',stop:'Detener el dictado',failed:'El dictado en este dispositivo no está disponible. Puedes escribir tu respuesta.'},
}

// Browser speech recognition can use the cloud. Check the local language pack
// on the dictation gesture, then explicitly select the on-device engine.
export function DeviceDraft({locale,onDraft,deadlineAt,disabled}){
 const t=copy[locale]||copy.en,language=deviceSpeechLanguage(locale)
 const [supported,setSupported]=useState(false),[recording,setRecording]=useState(false),[error,setError]=useState(false),[checking,setChecking]=useState(false)
 const current=useRef(null),pending=useRef(0),latest=useRef({})
 latest.current={onDraft,disabled,deadlineAt,language}
 const stop=useCallback(()=>{
   pending.current++;setChecking(false)
   const engine=current.current
   current.current=null
   if(engine){
     engine.onresult=null;engine.onerror=null;engine.onend=null
     try{engine.abort()}catch{}
   }
   setRecording(false)
 },[])
 useEffect(()=>{
   setError(false)
   const Ctor=window.SpeechRecognition||window.webkitSpeechRecognition
   // Reading the advertised API is side-effect-free. Some devices cannot bind
   // the native speech service until explicitly requested by the person.
   setSupported(Boolean(Ctor?.prototype&&'processLocally' in Ctor.prototype&&typeof Ctor.available==='function'))
   const hide=()=>{if(document.visibilityState==='hidden')stop()}
   document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',stop)
   return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',stop);stop()}
 },[language,stop])
 useEffect(()=>{
   if(disabled){stop();return}
   if(Number.isFinite(deadlineAt)){const timer=setTimeout(stop,Math.max(0,deadlineAt-Date.now()));return()=>clearTimeout(timer)}
 },[disabled,deadlineAt,stop])
 if(!supported)return null
 async function start(){
   if(current.current){try{current.current.stop()}catch{stop()}return}
   if(checking||disabled||Date.now()>=deadlineAt||document.visibilityState==='hidden')return
   const ticket=++pending.current
   const valid=()=>pending.current===ticket&&!latest.current.disabled&&latest.current.language===language&&
     Date.now()<latest.current.deadlineAt&&document.visibilityState!=='hidden'
   let engine
   try{
     const Ctor=window.SpeechRecognition||window.webkitSpeechRecognition
     setChecking(true);setError(false)
     const pack=await Ctor.available({langs:[language],processLocally:true})
     if(!valid())return
     setChecking(false)
     if(pack!=='available'){setError(true);return}
     engine=new Ctor()
     if(!('processLocally' in engine)){setError(true);return}
     engine.processLocally=true
     if(engine.processLocally!==true){setError(true);return}
     engine.lang=language;engine.continuous=false;engine.interimResults=false;engine.maxAlternatives=1
     current.current=engine;setError(false)
     engine.onresult=event=>{
       if(current.current!==engine||latest.current.disabled||latest.current.language!==language||
         Date.now()>=latest.current.deadlineAt||document.visibilityState==='hidden')return
       const words=Array.from(event.results||[]).slice(event.resultIndex||0).filter(result=>result.isFinal)
         .map(result=>result[0]?.transcript?.trim()).filter(Boolean).join(' ')
       if(words)latest.current.onDraft?.(words)
     }
     engine.onerror=()=>{if(current.current===engine){stop();setError(true)}}
     engine.onend=()=>{if(current.current===engine){current.current=null;setRecording(false)}}
     engine.start();setRecording(true)
   }catch{if(valid()){stop();setError(true)}}
 }
 return <><button type="button" disabled={disabled||checking} aria-pressed={recording} onClick={start}>{recording?t.stop:t.local}</button>
   {error&&<span role="status">{t.failed}</span>}</>
}

const AcquaintanceVoice=forwardRef(function AcquaintanceVoice({locale,personaId,voiceMode,encounterId,deadlineAt,
 busy,allowed,playbackApproved,onOpen,onTurn,onActiveChange,onDraft},ref){
 const shared=useRef(null),[phase,setPhase]=useState('idle'),latest=useRef({})
 latest.current={busy,playbackApproved,onTurn,onActiveChange}
 const t=copy[locale]||copy.en
 const active=phase!=='idle'&&phase!=='paused'
 const voiceName=lockedCoachSessionVoice(personaId,locale)
 const enabled=Boolean(voiceName)&&['private_dialogue','public_prompts'].includes(voiceMode)
 const change=useCallback(({phase:next})=>{setPhase(next);latest.current.onActiveChange?.(next!=='idle'&&next!=='paused')},[])
 useEffect(()=>{
   if(!allowed||!enabled)shared.current?.stop()
   if(!Number.isFinite(deadlineAt))return
   const timer=setTimeout(()=>shared.current?.stop(),Math.max(0,deadlineAt-Date.now()))
   return()=>clearTimeout(timer)
 },[allowed,deadlineAt,enabled])
 useEffect(()=>()=>{latest.current.onActiveChange?.(false)},[])
 useImperativeHandle(ref,()=>({
   startSession:()=>shared.current?.startSession(),
   cancel:()=>shared.current?.stop(),
   sendText(message){
     const p=latest.current
     if(p.busy||!allowed||shared.current?.hasLiveSession())return
     if(!p.playbackApproved||!enabled)return p.onTurn({message})
     if(!shared.current?.sendAcquaintanceText(message))return p.onTurn({message})
   },
 }),[allowed,enabled])
 return <div data-acquaintance-voice={phase} data-acquaintance-voice-mode={voiceMode}>
   <MyCoachGeminiLive ref={shared} locale={locale} personaId={personaId} voiceName={voiceName}
     courseSessionId="acquaintance" enabled={enabled} canStart={allowed&&!busy&&enabled} onVoiceStateChange={change}
     acquaintanceVoice={{mode:voiceMode,encounterId,deadlineAt,onOpen,onTurn,
       startLabel:voiceMode==='public_prompts'?t.prompt:encounterId?t.resume:t.start}}/>
   {voiceMode==='public_prompts'&&encounterId&&onDraft&&<DeviceDraft key={encounterId} locale={locale} deadlineAt={deadlineAt}
     disabled={active||busy||!allowed} onDraft={onDraft}/>}
 </div>
})
export default AcquaintanceVoice
