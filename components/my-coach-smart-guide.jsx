'use client'
import {useEffect,useId,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {X,Lightbulb} from 'lucide-react'
import {createCoachDirectRecoveryClient} from '@/lib/coaching/coach-direct-recovery-client.mjs'
import {coachRequestSignal} from '@/lib/coaching/coach-stream-client.mjs'
import {SMART_START_DESCRIPTOR as scenario,smartStartCopy,smartStartTextSelection,smartStartRankedOptions} from '@/lib/coaching/scenario-modules/smart-start.mjs'
import {prepareSmartStartPlayback} from '@/lib/coaching/smart-start-playback-grant.mjs'
import {smartStartQuickSuggestions} from '@/lib/coaching/smart-start-suggestions.mjs'
import {smartStartIntroduction,smartStartSuggestion} from '@/lib/coaching/smart-start-guide.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {readNativeVoiceReadiness} from '@/lib/coaching/native-voice-window.mjs'
import MyCoachGeminiLive from './my-coach-gemini-live'
import styles from './my-coach-greeting-gate.module.css'

const labels={
 ru:{ask:'Спросить коуча',voice:'Подобрать голосом',message:'Что вы хотите сделать сегодня?',send:'Отправить',review:'Проверить выбор',back:'К списку программ',stop:'Завершить подбор',closing:'Завершаем голосовой подбор…',waiting:'Коуч отвечает…',failed:'Подбор через Gemini сейчас недоступен. Можно выбрать программу вручную.',unverified:'Закрытие голосового канала не подтверждено. Перед новым звонком нужно проверить доступ.',voiceNotice:'Включая голос, вы подтверждаете совершеннолетие. Аудио с микрофона передаётся в Google Gemini Free и может использоваться для обучения. Без личных данных.',textNotice:'Отправляя вопрос, вы подтверждаете, что вам есть 18 лет, и разрешаете передать этот вопрос и до двух последних обменов в Google Gemini Free. Данные могут использоваться для обучения. Не сообщайте личных данных.'},
 en:{ask:'Ask the coach',voice:'Choose by voice',message:'What would you like to do today?',send:'Send',review:'Review choice',back:'Back to programs',stop:'End selection',closing:'Closing the voice conversation…',waiting:'The coach is replying…',failed:'Gemini is unavailable. You can still choose a program manually.',unverified:'Voice closure was not confirmed. Check availability before another call.',voiceNotice:'Starting voice confirms you’re an adult and sends microphone audio to Google Gemini Free (may be used for training). No personal details.',textNotice:'By sending, you confirm you’re 18+ and agree to share this message and up to two recent exchanges with Google Gemini Free. They may be used for training. Please omit personal information.'},
 es:{ask:'Preguntar al coach',voice:'Elegir por voz',message:'¿Qué te gustaría hacer hoy?',send:'Enviar',review:'Revisar elección',back:'Volver a los programas',stop:'Terminar la selección',closing:'Cerrando la conversación de voz…',waiting:'El coach está respondiendo…',failed:'Gemini no está disponible. Puedes elegir el programa manualmente.',unverified:'No se ha confirmado el cierre de voz. Comprueba la disponibilidad antes de otra llamada.',voiceNotice:'Al iniciar la voz, confirmas que eres adulto. Google Gemini Free recibe el audio del micrófono y puede usarlo para entrenamiento. Sin datos personales.',textNotice:'Al enviar, confirmas que tienes 18 años o más y aceptas compartir este mensaje y hasta dos intercambios recientes con Google Gemini Free. Pueden usarse para entrenamiento. Omite los datos personales.'}
}
export const smartGuideLabels=lang=>labels[lang]||labels.en

export default function MyCoachSmartGuide({accountId,personaId,lang,mode,options,contextScenarioId,onPick,onBack,onVoicePhase,renderSession,wave,ref,directVoice,actionTitle,destinationVoiceNotice,onStartChoice}){
 const w=smartGuideLabels(lang),notice=useId(),voice=mode==='voice'
 const [consent,setConsent]=useState(false),[message,setMessage]=useState(''),[turns,setTurns]=useState([])
 const [pending,setPending]=useState(false),[problem,setProblem]=useState(''),[suggestion,setSuggestion]=useState(null)
 const [speaking,setSpeaking]=useState(false),[closing,setClosing]=useState(false)
 const [chat,setChat]=useState(false),[hidden,setHidden]=useState(false)
 const copy=({
  ru:{hints:'Подсказки',close:'Скрыть подсказки',input:'Название сессии',unknown:'Уточните название сессии.'},
  en:{hints:'Suggestions',close:'Hide suggestions',input:'Session name',unknown:'Please specify a session name.'},
  es:{hints:'Sugerencias',close:'Ocultar sugerencias',input:'Nombre de la sesión',unknown:'Especifica el nombre de la sesión.'}
 })[lang]
 const admission=useRef(false),closure=useRef(null)
 const [deadlineAt,setDeadlineAt]=useState(null),[remaining,setRemaining]=useState(0)
 useEffect(()=>{
  if(!deadlineAt)return
  const tick=()=>setRemaining(Math.max(0,Math.ceil((deadlineAt-Date.now())/1000)))
  tick();const timer=setInterval(tick,250)
  return ()=>clearInterval(timer)
 },[deadlineAt])
 const speech=useRef(null),request=useRef(null),review=useRef(null),alive=useRef(false)
 const start=trusted=>{
  if(trusted!==true||!voice||!alive.current||!speech.current||closing)return false
  if(!consent)flushSync(()=>setConsent(true))
  return speech.current.startSession()===true
 }
 useImperativeHandle(ref,()=>({start}))
 const [recovery]=useState(()=>createCoachDirectRecoveryClient(()=>accountId))
 const scope={personaId,courseSessionId:scenario.id,courseScenarioVersion:scenario.release}
 // The UI may only narrow the public catalogue. No run identifiers,
 // history or reasons for an unavailable option are sent to the provider.
 const restriction=smartStartSuggestion(options,'life-coaching')?{}:{omitLife:true}
 const recommendation=smartStartSuggestion(options,suggestion)
 const activeContext=contextScenarioId?options.find(item=>item.sessionId===contextScenarioId||item.id===contextScenarioId):null
 const recommendationOffTopic=activeContext&&activeContext.direction!=='both'&&recommendation&&
  ![activeContext.direction,'both'].includes(recommendation.direction)
 const row=(chat&&message.trim())||recommendationOffTopic?null:recommendation
 useLayoutEffect(()=>{
  alive.current=true
  return ()=>{alive.current=false;admission.current=false;request.current?.abort();recovery.reset();review.current?.playback?.release();review.current=null}
 },[recovery])
 async function ask(event){
  event.preventDefault()
  if(voice||!event.nativeEvent.isTrusted||!message.trim()||request.current)return
  const task=new AbortController()
  request.current=task;setPending(true);setProblem('');setSuggestion(null)
  try{
   const headers=await recovery.headers(scope)
   if(task.signal.aborted)return
   const response=await fetch('/api/app/my-coach/smart-start',{method:'POST',cache:'no-store',credentials:'same-origin',
    signal:coachRequestSignal(22000,task.signal),
    headers:{...headers,'Content-Type':'application/json','X-HH-Account-ID':accountId},
    body:JSON.stringify({personaId,locale:lang,adult:true,nonpersonalOnly:true,geminiConsent:true,
     geminiFreeDataConsent:true,message,turns,...restriction})})
   if(!response.ok)throw Error()
   const result=await response.json()
   if(task.signal.aborted)return
   if(!result?.reply||typeof result.reply!=='string'||result.reply.length>420)throw Error()
   setTurns([...turns,{user:message,reply:result.reply}].slice(-2))
   setSuggestion(result.choice);setMessage('')
  }catch{if(!task.signal.aborted)setProblem(w.failed)}
  finally{if(request.current===task){request.current=null;if(alive.current)setPending(false)}}
 }
 const adapter={
  mode:'smart-start',unavailable:w.failed,onStartGesture:start,
  async prepareCapture(signal){
   admission.current=false;closure.current=null
   if(!consent||!voice||!accountId||!lockedCoachSessionVoice(personaId,lang)||signal.aborted||!alive.current)return false
   const result=await readNativeVoiceReadiness('/api/app/my-coach/live-relay?mode=smart-start-native',signal)
   if(signal.aborted||!alive.current)return false
   const accepted=result.available===true&&result.model==='gemini-3.1-flash-live-preview'&&result.voiceWindow?.busy===false
   admission.current=accepted
   if(!accepted)setProblem(w.failed)
   return accepted
  },
  async prepare(signal){
   if(!consent||!voice||!admission.current||!alive.current)throw Error()
   recovery.reset()
   const headers=await recovery.headers(scope)
   if(signal.aborted||!alive.current)throw Error()
   return {type:'hh_smart_start_enter',accountId,personaId,locale:lang,courseSessionId:scenario.id,
    scenarioReleaseId:scenario.release,adult:true,voiceConsent:true,nonpersonalOnly:true,trainingUseConsent:true,...restriction,
    sessionId:headers['X-HH-Coach-Session-ID'],recoveryProof:headers['X-HH-Coach-Recovery']}
  },
  onChoice:key=>{if(alive.current){setSuggestion(key);setHidden(false)}},
  onClosing:()=>{closure.current='closing';if(alive.current)setClosing(true)},
  onClose:receipt=>{
   if(!alive.current)return
   closure.current=receipt.terminalVerified?'closed':'unverified';admission.current=false
   setClosing(false);setSpeaking(false);setConsent(false);setDeadlineAt(null);onVoicePhase?.('idle')
   const selected=review.current
   review.current=null
   if(!receipt.terminalVerified){selected?.playback?.release();setProblem(receipt.status==='not_started'?w.failed:w.unverified);setSuggestion(null);return}
   if(!selected){setSuggestion(null);return}
   try{
    if(selected.playback&&onStartChoice?.(selected.choice,null,selected.playback))return
    onPick(selected.choice)
   }finally{selected.playback?.release()}
  }
 }
 // A recommendation alone cannot start capture. A disclosed, deliberate
 // button action may prime playback, then wait for verified relay closure.
 const destinationNotice=notice+'-destination'
 function reviewChoice(choice,event){
  if(!choice||closing||closure.current==='closing'||closure.current==='unverified')return
  const nativeEvent=event?.nativeEvent
  const direct=voice&&directVoice?.(choice)&&nativeEvent?.isTrusted===true
  if(!voice||!speech.current?.hasLiveSession()){
   if(!direct||!onStartChoice?.(choice,nativeEvent))onPick(choice)
   return
  }
  if(!deadlineAt||review.current)return
  const playback=direct?prepareSmartStartPlayback(nativeEvent,{Audio:window.AudioContext||window.webkitAudioContext}):null
  review.current={choice,playback}
  if(!speech.current.finishAcquaintance()){review.current=null;playback?.release();setProblem(w.failed)}
 }
 const describes=choice=>voice&&directVoice?.(choice)?destinationNotice:undefined
 const label=choice=>voice&&directVoice?.(choice)?actionTitle(choice):choice.title
 const reviewButton=row&&<button type="button" data-smart-review aria-describedby={describes(row)} onClick={event=>reviewChoice(row,event)}>{voice&&directVoice?.(row)?label(row):w.review+' · '+row.title+' · '+row.title} {row.duration}</button>
 if(!voice)return renderSession({content:<section className={styles.smartGuide}>
  <p>{smartStartIntroduction(lang,personaId)}</p>
  <strong>{smartStartCopy(lang).intent}</strong>
  {turns.map(({user,reply},i)=><div key={i}><small>{user}</small><p aria-live="polite">{reply}</p></div>)}
  <p id={notice} className={styles.smartGuideNotice}>{w.textNotice}</p>
   <form onSubmit={ask}>
    <input value={message} autoComplete="off" maxLength={320} disabled={pending} onChange={e=>{setMessage(e.target.value);setSuggestion(null)}}
     aria-label={w.message} placeholder={w.message} data-smart-question/>
    <button type="submit" disabled={pending||!message.trim()} aria-describedby={notice} data-smart-send>{pending?w.waiting:w.send}</button>
   </form>
  {problem&&<p role="alert">{problem}</p>}
  {reviewButton}
  <button type="button" className={styles.topicChoice} onClick={onBack}>{w.back}</button>
 </section>})
 // The voice selector is audio-only. Resolve typed choices locally without
 // starting a second provider or sending arbitrary text to the audio relay.
 const quick=smartStartQuickSuggestions(options,{context:contextScenarioId,recommended:row})
 const match=chat&&message.trim()?smartStartTextSelection(message,lang,options):null
 const choices=match?.kind==='direction'?smartStartRankedOptions(options,match.direction).filter(item=>item.href&&item.credits===0).slice(0,3):
   match?options.filter(item=>item.id===match.id&&item.sessionId===match.sessionId&&item.href&&item.credits===0):[]
 const microphone=<MyCoachGeminiLive ref={speech} locale={lang} personaId={personaId} courseSessionId={scenario.id}
    voiceName={lockedCoachSessionVoice(personaId,lang)} nativeAcquaintance={adapter} playNoticeId={speaking?null:notice}
    onMicLevel={value=>wave.current?.style.setProperty('--coach-mic-level',String(Math.min(1,Math.max(0,Number(value)||0)*3)))}
    enabled={consent} canStart={!closing} onSessionStart={deadline=>{if(alive.current&&Number.isFinite(deadline)&&deadline>Date.now()){setRemaining(Math.ceil((deadline-Date.now())/1000));setDeadlineAt(deadline)}}} onVoiceStateChange={({phase})=>{
     if(!alive.current)return
     onVoicePhase?.(phase)
     setSpeaking(!['paused','idle'].includes(phase))
     if(phase==='loading'){setProblem('');setSuggestion(null);setDeadlineAt(null)}
     if(phase==='idle'||phase==='paused')setDeadlineAt(null)
    }}/>
 const timer=deadlineAt&&<time className={styles.nativePortraitStatus} role="timer" data-smart-start-clock>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</time>
 const chooseQuickHint=(item,event)=>{if(chat&&!directVoice?.(item))setMessage(item.title);else reviewChoice(item,event)}
 const visibleQuick=!message.trim()?quick:[]
 const showSuggestions=!hidden&&Boolean(row||quick.length)
 const destinationOffered=Boolean(destinationVoiceNotice&&[row,...visibleQuick,...(chat?choices:[])].some(item=>item&&directVoice?.(item)))
 const showDestination=(chat||showSuggestions)&&destinationOffered
 const terms=!closing&&(showDestination||!speaking)&&<div className={styles.callTerms}>
   {showDestination?<div id={speaking?undefined:notice}><p id={destinationNotice} className={styles.callVoiceDisclosure}>{destinationVoiceNotice}</p></div>:
    <>{!speaking&&<p id={notice} className={styles.callVoiceDisclosure}>{w.voiceNotice}</p>}</>}
 </div>
 const overlay=(closing||!speaking||problem||chat||showSuggestions)&&<aside className={styles.callHints} data-coach-call-hints>
  {closing?<p role="status">{w.closing}</p>:<>
   {problem&&<p role="alert">{problem}</p>}
   {(chat||showSuggestions)&&<>
    <header><Lightbulb size={19} aria-hidden="true"/>
     {chat?<input autoComplete="off" maxLength={160} value={message} aria-label={copy.input} placeholder={copy.input+' · '+copy.hints} onChange={event=>setMessage(event.target.value)}/>:<strong>{copy.hints}</strong>}
     <button type="button" aria-label={copy.close} onClick={()=>{setHidden(true);setChat(false);setMessage('')}}><X size={18}/></button>
    </header>
    {reviewButton}
    {!message.trim()&&quick.length>0&&<div data-coach-first-screen-suggestions>{quick.map(item=><button type="button" key={item.sessionId||item.id} aria-describedby={describes(item)} onClick={event=>chooseQuickHint(item,event)}>{label(item)}</button>)}</div>}
    {chat&&<>
     {message.trim()&&!choices.length&&<p role="status">{copy.unknown}</p>}
     {choices.map(item=><button key={item.sessionId||item.id} type="button" aria-describedby={describes(item)} onClick={event=>reviewChoice(item,event)}>{label(item)} · {item.duration}</button>)}
    </>}
   </>}
  </>}
 </aside>
 return renderSession({microphone,timer,overlay,terms,closing,connecting:speaking&&!deadlineAt,onSelect:reviewChoice,onChat:()=>{setChat(true);setHidden(false)}})
}
