'use client'
import {forwardRef,useEffect,useId,useImperativeHandle,useLayoutEffect,useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {createCoachDirectRecoveryClient} from '@/lib/coaching/coach-direct-recovery-client.mjs'
import {coachRequestSignal} from '@/lib/coaching/coach-stream-client.mjs'
import {SMART_START_DESCRIPTOR as scenario,smartStartCopy} from '@/lib/coaching/scenario-modules/smart-start.mjs'
import {smartStartSuggestion} from '@/lib/coaching/smart-start-guide.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {readNativeVoiceReadiness} from '@/lib/coaching/native-voice-window.mjs'
import MyCoachGeminiLive from './my-coach-gemini-live'
import styles from './my-coach-greeting-gate.module.css'

const labels={
 ru:{ask:'Спросить коуча',voice:'Подобрать голосом',message:'Что вы хотите сделать сегодня?',send:'Отправить',review:'Проверить выбор',back:'К списку программ',stop:'Завершить подбор',closing:'Завершаем голосовой подбор…',waiting:'Коуч отвечает…',failed:'Подбор через Gemini сейчас недоступен. Можно выбрать программу вручную.',unverified:'Закрытие голосового канала не подтверждено. Перед новым звонком нужно проверить доступ.',portraitNotice:'Нажимая «Чат», вы подтверждаете, что вам есть 18 лет, и соглашаетесь передать звук микрофона в Google Gemini Free. Данные могут использоваться для обучения. Не сообщайте личных данных.',voiceNotice:'Запуская разговор, вы подтверждаете, что вам есть 18 лет, и соглашаетесь передать звук микрофона в Google Gemini Free. Данные могут использоваться для обучения. Не сообщайте личных данных.',textNotice:'Отправляя вопрос, вы подтверждаете, что вам есть 18 лет, и разрешаете передать этот вопрос и до двух последних обменов в Google Gemini Free. Данные могут использоваться для обучения. Не сообщайте личных данных.'},
 en:{ask:'Ask the coach',voice:'Choose by voice',message:'What would you like to do today?',send:'Send',review:'Review choice',back:'Back to programs',stop:'End selection',closing:'Closing the voice conversation…',waiting:'The coach is replying…',failed:'Gemini is unavailable. You can still choose a program manually.',unverified:'Voice closure was not confirmed. Check availability before another call.',portraitNotice:'By tapping Chat, you confirm you’re 18+ and agree to send microphone audio to Google Gemini Free. It may be used for training. Please omit personal information.',voiceNotice:'By starting the call, you confirm you’re 18+ and agree to send microphone audio to Google Gemini Free. It may be used for training. Please omit personal information.',textNotice:'By sending, you confirm you’re 18+ and agree to share this message and up to two recent exchanges with Google Gemini Free. They may be used for training. Please omit personal information.'},
 es:{ask:'Preguntar al coach',voice:'Elegir por voz',message:'¿Qué te gustaría hacer hoy?',send:'Enviar',review:'Revisar elección',back:'Volver a los programas',stop:'Terminar la selección',closing:'Cerrando la conversación de voz…',waiting:'El coach está respondiendo…',failed:'Gemini no está disponible. Puedes elegir el programa manualmente.',unverified:'No se ha confirmado el cierre de voz. Comprueba la disponibilidad antes de otra llamada.',portraitNotice:'Al pulsar Chat, confirmas que tienes 18 años o más y aceptas enviar el audio del micrófono a Google Gemini Free. Puede usarse para entrenamiento. Omite los datos personales.',voiceNotice:'Al iniciar la llamada, confirmas que tienes 18 años o más y aceptas enviar el audio del micrófono a Google Gemini Free. Puede usarse para entrenamiento. Omite los datos personales.',textNotice:'Al enviar, confirmas que tienes 18 años o más y aceptas compartir este mensaje y hasta dos intercambios recientes con Google Gemini Free. Pueden usarse para entrenamiento. Omite los datos personales.'}
}
export const smartGuideLabels=lang=>labels[lang]||labels.en

export default forwardRef(function MyCoachSmartGuide({accountId,personaId,lang,mode,options,onPick,onBack,onVoicePhase},ref){
 const w=smartGuideLabels(lang),notice=useId(),voice=mode==='voice'
 const [consent,setConsent]=useState(false),[message,setMessage]=useState(''),[turns,setTurns]=useState([])
 const [pending,setPending]=useState(false),[problem,setProblem]=useState(''),[suggestion,setSuggestion]=useState(null)
 const [speaking,setSpeaking]=useState(false),[closing,setClosing]=useState(false)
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
 const row=smartStartSuggestion(options,suggestion)
 useLayoutEffect(()=>{
  alive.current=true
  return ()=>{alive.current=false;admission.current=false;request.current?.abort();recovery.reset();review.current=null}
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
  onChoice:key=>{if(alive.current)setSuggestion(key)},
  onClosing:()=>{closure.current='closing';if(alive.current)setClosing(true)},
  onClose:receipt=>{
   if(!alive.current)return
   closure.current=receipt.terminalVerified?'closed':'unverified';admission.current=false
   setClosing(false);setSpeaking(false);setConsent(false);setDeadlineAt(null);onVoicePhase?.('idle')
   const selected=review.current
   review.current=null
   if(!receipt.terminalVerified){setProblem(receipt.status==='not_started'?w.failed:w.unverified);setSuggestion(null);return}
   if(selected)onPick(selected)
   else setSuggestion(null)
  }
 }
 const reviewChoice=()=>{
  if(!row||closing||closure.current==='closing'||closure.current==='unverified')return
  if(voice){
   if(!speech.current?.hasLiveSession())return
   review.current=row
   if(!speech.current.finishAcquaintance()){review.current=null;setProblem(w.failed)}
  }else onPick(row)
 }
 return <section className={styles.smartGuide} data-smart-guide={mode}>
  {!voice&&<strong>{smartStartCopy(lang).intent}</strong>}
  {turns.map(({user,reply},i)=><div key={i}><small>{user}</small><p aria-live="polite">{reply}</p></div>)}
  {(!voice||!speaking)&&<p id={notice} className={styles.smartGuideNotice}>{voice?w.voiceNotice:w.textNotice}</p>}
  {voice?<MyCoachGeminiLive ref={speech} locale={lang} personaId={personaId} courseSessionId={scenario.id}
    voiceName={lockedCoachSessionVoice(personaId,lang)} nativeAcquaintance={adapter} playNoticeId={speaking?null:notice}
    enabled={consent} canStart={!closing} onSessionStart={deadline=>{if(alive.current&&Number.isFinite(deadline)&&deadline>Date.now()){setRemaining(Math.ceil((deadline-Date.now())/1000));setDeadlineAt(deadline)}}} onVoiceStateChange={({phase})=>{
     if(!alive.current)return
     onVoicePhase?.(phase)
     setSpeaking(!['paused','idle'].includes(phase))
     if(phase==='loading'){setProblem('');setSuggestion(null);setDeadlineAt(null)}
     if(phase==='idle'||phase==='paused')setDeadlineAt(null)
    }}/>:
   <form onSubmit={ask}>
    <input value={message} autoComplete="off" maxLength={320} disabled={pending} onChange={e=>{setMessage(e.target.value);setSuggestion(null)}}
     aria-label={w.message} placeholder={w.message} data-smart-question/>
    <button type="submit" disabled={pending||!message.trim()} aria-describedby={notice} data-smart-send>{pending?w.waiting:w.send}</button>
   </form>}
  {voice&&deadlineAt&&<time role="timer" data-smart-start-clock>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</time>}
  {problem&&<p role="alert">{problem}</p>}
  {closing?<p role="status">{w.closing}</p>:<>
   {row&&<button type="button" data-smart-review onClick={reviewChoice}>{w.review} · {row.title} {row.duration}</button>}
   {speaking?<button type="button" className={styles.topicChoice} onClick={()=>speech.current?.stop()}>{w.stop}</button>:
    <button type="button" className={styles.topicChoice} onClick={onBack}>{voice?({ru:'Выбрать без голоса',en:'Choose without voice',es:'Elegir sin voz'})[lang]:w.back}</button>}
  </>}
 </section>
})
