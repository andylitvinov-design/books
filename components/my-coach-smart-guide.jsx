'use client'
import {useEffect,useId,useRef,useState} from 'react'
import {createCoachDirectRecoveryClient} from '@/lib/coaching/coach-direct-recovery-client.mjs'
import {coachRequestSignal} from '@/lib/coaching/coach-stream-client.mjs'
import {SMART_START_DESCRIPTOR as scenario,smartStartCopy} from '@/lib/coaching/scenario-modules/smart-start.mjs'
import {smartStartSuggestion} from '@/lib/coaching/smart-start-guide.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {readNativeVoiceReadiness} from '@/lib/coaching/native-voice-window.mjs'
import MyCoachGeminiLive from './my-coach-gemini-live'
import styles from './my-coach-greeting-gate.module.css'

const labels={
 ru:{ask:'Спросить коуча',voice:'Подобрать голосом',message:'Что вы хотите сделать сегодня?',send:'Отправить',review:'Проверить выбор',back:'К списку программ',stop:'Завершить подбор',closing:'Завершаем голосовой подбор…',waiting:'Коуч отвечает…',failed:'Подбор через Gemini сейчас недоступен. Можно выбрать программу вручную.',unverified:'Закрытие голосового канала не подтверждено. Перед новым звонком нужно проверить доступ.',notice:'Мне есть 18 лет. Согласен на передачу в Google Gemini Free только общих предпочтений. Данные могут использоваться для обучения. Не сообщайте личных данных.',voiceInfo:'После нажатия кнопки старта Google получит звук микрофона.',textInfo:'Отправляется этот вопрос и до двух последних обменов в этом подборе.'},
 en:{ask:'Ask the coach',voice:'Choose by voice',message:'What would you like to do today?',send:'Send',review:'Review choice',back:'Back to programs',stop:'End selection',closing:'Closing the voice conversation…',waiting:'The coach is replying…',failed:'Gemini is unavailable. You can still choose a program manually.',unverified:'Voice closure was not confirmed. Check availability before another call.',notice:'I am 18+ and agree to share only general preferences with Google Gemini Free. Data may be used for training. Please omit personal information.',voiceInfo:'Starting the call sends microphone audio to Google.',textInfo:'This message and up to two recent exchanges in this selection are sent.'},
 es:{ask:'Preguntar al coach',voice:'Elegir por voz',message:'¿Qué te gustaría hacer hoy?',send:'Enviar',review:'Revisar elección',back:'Volver a los programas',stop:'Terminar la selección',closing:'Cerrando la conversación de voz…',waiting:'El coach está respondiendo…',failed:'Gemini no está disponible. Puedes elegir el programa manualmente.',unverified:'No se ha confirmado el cierre de voz. Comprueba la disponibilidad antes de otra llamada.',notice:'Soy mayor de 18 años y acepto compartir solo preferencias generales con Google Gemini Free. Los datos pueden usarse para entrenamiento. Omite los datos personales.',voiceInfo:'Al iniciar la llamada se envía el audio del micrófono a Google.',textInfo:'Se envían este mensaje y hasta dos intercambios recientes de esta selección.'}
}
export const smartGuideLabels=lang=>labels[lang]||labels.en

export default function MyCoachSmartGuide({accountId,personaId,lang,mode,options,onPick,onBack,onVoicePhase}){
 const w=smartGuideLabels(lang),notice=useId(),voice=mode==='voice'
 const [consent,setConsent]=useState(false),[message,setMessage]=useState(''),[turns,setTurns]=useState([])
 const [pending,setPending]=useState(false),[problem,setProblem]=useState(''),[suggestion,setSuggestion]=useState(null)
 const [speaking,setSpeaking]=useState(false),[closing,setClosing]=useState(false)
 const [voiceReady,setVoiceReady]=useState(false)
 useEffect(()=>{
  if(!voice)return
  const controller=new AbortController()
  void readNativeVoiceReadiness('/api/app/my-coach/live-relay?mode=smart-start-native',controller.signal).then(result=>{
   if(controller.signal.aborted)return
   if(result.available===true&&result.voiceWindow?.busy===false)setVoiceReady(true)
   else setProblem(w.failed)
  })
  return ()=>controller.abort()
 },[voice,w])
 const speech=useRef(null),request=useRef(null),review=useRef(null),alive=useRef(false)
 const [recovery]=useState(()=>createCoachDirectRecoveryClient(()=>accountId))
 const scope={personaId,courseSessionId:scenario.id,courseScenarioVersion:scenario.release}
 // The UI may only narrow the public catalogue. No run identifiers,
 // history or reasons for an unavailable option are sent to the provider.
 const restriction=smartStartSuggestion(options,'life-coaching')?{}:{omitLife:true}
 const row=smartStartSuggestion(options,suggestion)
 useEffect(()=>{
  alive.current=true
  return ()=>{alive.current=false;request.current?.abort();recovery.reset();review.current=null}
 },[recovery])
 async function ask(event){
  event.preventDefault()
  if(voice||!event.nativeEvent.isTrusted||!consent||!message.trim()||request.current)return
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
  mode:'smart-start',unavailable:w.failed,
  async prepare(signal){
   if(!consent||!voice||!voiceReady||!alive.current)throw Error()
   recovery.reset()
   const headers=await recovery.headers(scope)
   if(signal.aborted||!alive.current)throw Error()
   return {type:'hh_smart_start_enter',accountId,personaId,locale:lang,courseSessionId:scenario.id,
    scenarioReleaseId:scenario.release,adult:true,voiceConsent:true,nonpersonalOnly:true,trainingUseConsent:true,...restriction,
    sessionId:headers['X-HH-Coach-Session-ID'],recoveryProof:headers['X-HH-Coach-Recovery']}
  },
  onChoice:key=>{if(alive.current)setSuggestion(key)},
  onClosing:()=>{if(alive.current)setClosing(true)},
  onClose:receipt=>{
   if(!alive.current)return
   setClosing(false);setSpeaking(false);onVoicePhase?.('idle')
   const selected=review.current
   review.current=null
   if(!receipt.terminalVerified){setProblem(receipt.status==='not_started'?w.failed:w.unverified);setSuggestion(null);return}
   if(selected)onPick(selected)
  }
 }
 const reviewChoice=()=>{
  if(!row||closing)return
  if(voice&&speech.current?.hasLiveSession()){
   review.current=row
   if(!speech.current.finishAcquaintance()){review.current=null;setProblem(w.failed)}
  }else onPick(row)
 }
 return <section className={styles.smartGuide} data-smart-guide={mode}>
  {!voice&&<strong>{smartStartCopy(lang).intent}</strong>}
  {turns.map(({user,reply},i)=><div key={i}><small>{user}</small><p aria-live="polite">{reply}</p></div>)}
  <label id={notice}><input type="checkbox" checked={consent} disabled={pending||speaking||closing}
    onChange={e=>{setConsent(e.target.checked);setTurns([]);setSuggestion(null);setProblem('');recovery.reset()}}/>
   {w.notice} {voice?w.voiceInfo:w.textInfo}</label>
  {voice?<MyCoachGeminiLive ref={speech} locale={lang} personaId={personaId} courseSessionId={scenario.id}
    voiceName={lockedCoachSessionVoice(personaId,lang)} nativeAcquaintance={adapter} playNoticeId={notice}
    enabled={consent&&voiceReady} canStart={consent&&voiceReady&&!closing} onVoiceStateChange={({phase})=>{
     if(!alive.current)return
     onVoicePhase?.(phase)
     setSpeaking(!['paused','idle'].includes(phase))
     if(phase==='loading'){setProblem('');setSuggestion(null)}
    }}/>:
   <form onSubmit={ask}>
    <input value={message} autoComplete="off" maxLength={320} disabled={pending} onChange={e=>{setMessage(e.target.value);setSuggestion(null)}}
     aria-label={w.message} placeholder={w.message} data-smart-question/>
    <button type="submit" disabled={!consent||pending||!message.trim()} data-smart-send>{pending?w.waiting:w.send}</button>
   </form>}
  {voice&&!voiceReady&&!problem&&<p role="status">{{ru:'Проверяем голосовую связь…',en:'Checking voice availability…',es:'Comprobando la conexión de voz…'}[lang]}</p>}
  {problem&&<p role="alert">{problem}</p>}
  {closing?<p role="status">{w.closing}</p>:<>
   {row&&<button type="button" data-smart-review onClick={reviewChoice}>{w.review} · {row.title} {row.duration}</button>}
   {speaking?<button type="button" className={styles.topicChoice} onClick={()=>speech.current?.stop()}>{w.stop}</button>:
    <button type="button" className={styles.topicChoice} onClick={onBack}>{voice?({ru:'Выбрать без голоса',en:'Choose without voice',es:'Elegir sin voz'})[lang]:w.back}</button>}
  </>}
 </section>
}
