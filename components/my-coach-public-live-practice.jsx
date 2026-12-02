'use client'
import {useEffect,useRef,useState} from 'react'
import {PUBLIC_LIVE_PRACTICES,PUBLIC_LIVE_COMMANDS} from '@/lib/coaching/coach-public-live-catalog.mjs'
import {localRelaxationMicAvailable,startLocalRelaxationMic} from '@/lib/coaching/anti-stress-local-mic.mjs'
import {GeminiLivePcmPlayer} from '@/lib/coaching/gemini-live-transport.mjs'
import {supportsPrivateGeminiLiveModel} from '@/lib/coaching/gemini-live-provider.mjs'
import styles from './my-coach-greeting-gate.module.css'

const copy={
 en:{title:'Anti-Stress · private microphone practice',notice:'Speak a general request about the exercise. Your device recognizes it locally and sends only a general instruction code to our server. Gemini Live generates the spoken answer. This is a limited, nonclinical practice, not an unrestricted personal conversation. No microphone recording, transcript, profile or history reaches Google.',course:'Practice',start:'Start voice practice',stop:'End practice',listening:'Listening locally…',busy:'Coach is responding…',error:'Free voice unavailable',unmatched:'Ask about the exercise in general terms, or say stop.',unsupported:'On-device speech recognition is not available. This microphone mode does not use cloud recognition.',checking:'Checking local microphone support…',ended:'Practice ended'},
 ru:{title:'Антистресс · приватный микрофон',notice:'Скажите общий вопрос об упражнении. Устройство распознаёт его локально и отправляет нашему серверу только код общей инструкции. Gemini Live генерирует голосовой ответ. Это ограниченная неклиническая практика, не свободная личная беседа. Запись микрофона, транскрипция, профиль и история не передаются Google.',course:'Практика',start:'Начать голосовую практику',stop:'Завершить',listening:'Слушаю локально…',busy:'Коуч отвечает…',error:'Бесплатный голос недоступен',unmatched:'Задайте общий вопрос об упражнении или скажите «стоп».',unsupported:'Локальное распознавание речи недоступно. Этот режим не использует облачное распознавание.',checking:'Проверяем локальный микрофон…',ended:'Практика завершена'}
}
const providerPath='/api/app/my-coach/acquaintance/free-pilot'

export default function MyCoachPublicLivePractice({accountId,personaId,locale}){
 const [available,setAvailable]=useState(false),[localMic,setLocalMic]=useState('checking')
 const [selected,setSelected]=useState('anti_stress_mini')
 const [status,setStatus]=useState('idle'),[caption,setCaption]=useState('')
 const attemptRef=useRef(null)
 const labels=copy[locale]
 const release=attempt=>{
  if(!attempt)return
  clearTimeout(attempt.deadline);clearTimeout(attempt.rearm)
  attempt.controller.abort()
  attempt.stopMic?.();attempt.player?.stop()
  void attempt.context?.close().catch(()=>{})
 }
 useEffect(()=>{
   setAvailable(false);setLocalMic('checking');setStatus('idle');setCaption('')
   if(!accountId||!labels)return
   const controller=new AbortController()
   fetch(providerPath,{credentials:'same-origin',cache:'no-store',
     headers:{'X-HH-Account-ID':accountId},signal:controller.signal}).then(r=>r.ok?r.json():null)
     .then(value=>{if(!controller.signal.aborted)setAvailable(value?.available===true&&supportsPrivateGeminiLiveModel(value.model))})
     .catch(()=>{})
   void localRelaxationMicAvailable(locale,window).then(ok=>{if(!controller.signal.aborted)setLocalMic(ok?'ready':'unsupported')})
   return ()=>{controller.abort();const a=attemptRef.current;attemptRef.current=null;release(a)}
 },[accountId,personaId,locale,labels])
 function current(attempt){return attemptRef.current===attempt&&!attempt.controller.signal.aborted}
 function end(attempt,next='ended'){
  if(attemptRef.current!==attempt)return
  attemptRef.current=null;release(attempt);setStatus(next)
 }
 function arm(attempt,unmatched=false){
  if(!current(attempt))return
  setStatus(unmatched?'unmatched':'listening')
  try{
   attempt.stopMic=startLocalRelaxationMic(locale,{
    environment:window,onError:()=>end(attempt,'error'),
    onIntent:id=>{
     attempt.stopMic=null
     if(!current(attempt))return
     if(id==='stop'){end(attempt);return}
     if(!PUBLIC_LIVE_COMMANDS.some(x=>x.id===id)){
       // Silence/unmatched speech never produces a network request.
       attempt.rearm=setTimeout(()=>arm(attempt,true),500);return
     }
     void reply(attempt,id)
    }
   })
  }catch{end(attempt,'error')}
 }
 async function reply(attempt,commandId){
   if(!current(attempt))return
   const {controller,context,courseSessionId}=attempt
   let reader,drain,timer,received=0,receipt=false,turn=false,stage=false,started=false
   try{
     setStatus('busy');setCaption('')
     const player=new GeminiLivePcmPlayer(context,{onEnd:()=>{if(!player.playing)drain?.()},onError:()=>end(attempt,'error')})
     attempt.player=player
     // The microphone adapter exposes only a static editorial ID.
     const response=await fetch(providerPath,{method:'POST',credentials:'same-origin',cache:'no-store',
       signal:controller.signal,headers:{'Content-Type':'application/json','X-HH-Account-ID':accountId},
       body:JSON.stringify({locale,personaId,courseSessionId,commandId,syntheticAudioConsent:true})})
     if(!response.ok||!response.body)throw Error('UNAVAILABLE')
     reader=response.body.getReader()
     const decoder=new TextDecoder();let pending=''
     for(;;){
       const packet=await reader.read()
       if(!current(attempt))return
       if(packet.done)break
       pending+=decoder.decode(packet.value,{stream:true})
       if(pending.length>2000000)throw Error('INVALID_STREAM')
       const lines=pending.split('\n');pending=lines.pop()
       for(const line of lines){
         if(!line||receipt||line.length>2000000)throw Error('INVALID_STREAM')
         const e=JSON.parse(line)
         if(e.type==='error')throw Error('UNAVAILABLE')
         if(e.type==='started'&&!started){started=true;continue}
         if(!started)throw Error('INVALID_STREAM')
         if(e.type==='clock')continue
         if(e.type==='stage'&&e.stageId==='practice'&&!stage){stage=true;continue}
         if(e.type==='audio'&&e.stageId==='practice'&&stage&&!turn){
           if(e.audio?.mimeType!=='audio/pcm;rate=24000'||!player.append(e.audio.data))throw Error('INVALID_AUDIO')
           const s=e.audio.data;received+=s.length*3/4-(s.endsWith('==')?2:Number(s.endsWith('=')));continue
         }
         if(e.type==='turn'&&e.stageId==='practice'&&stage&&!turn&&typeof e.outputTranscript==='string'&&e.outputTranscript.trim()&&received>=4800){
           turn=true;setCaption(e.outputTranscript);continue
         }
         const r=e.receipt
         if(e.type==='complete'&&turn&&r?.scope==='public_practice'&&r.closed===true&&r.courseSessionId===courseSessionId&&r.commandId===commandId&&
           supportsPrivateGeminiLiveModel(r.model)&&r.outputBytes===received){receipt=true;continue}
         throw Error('INVALID_STREAM')
       }
     }
     if(!receipt||pending.trim())throw Error('INCOMPLETE')
     if(player.playing)await new Promise((resolve,reject)=>{drain=resolve;timer=setTimeout(()=>reject(Error('AUDIO_TIMEOUT')),61000);controller.signal.addEventListener('abort',resolve,{once:true})})
     if(current(attempt)){player.stop();attempt.player=null;arm(attempt)}
   }catch{if(current(attempt))end(attempt,'error')}
   finally{clearTimeout(timer);await reader?.cancel().catch(()=>{})}
 }
 async function begin(){
  if(!available||localMic!=='ready'||!accountId||attemptRef.current)return
  const attempt={controller:new AbortController(),courseSessionId:selected,context:null,stopMic:null,player:null}
  attemptRef.current=attempt;setCaption('')
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio)throw Error('AUDIO_UNAVAILABLE')
   // Unlock the same audio context directly from the explicit Start gesture.
   attempt.context=new Audio()
   await attempt.context.resume()
   if(!current(attempt))return
   attempt.deadline=setTimeout(()=>end(attempt),180000)
   arm(attempt)
  }catch{end(attempt,'error')}
 }
 if(!available||!labels)return null
 const running=['listening','busy','unmatched'].includes(status)
 return <section data-coach-public-live-practice className={styles.publicLivePractice}>
   <h2>{labels.title}</h2><p>{labels.notice}</p>
   <label>{labels.course}<select value={selected} disabled={running} onChange={e=>{setSelected(e.target.value);setCaption('');setStatus('idle')}}>
     {PUBLIC_LIVE_PRACTICES.map(item=><option key={item.id} value={item.id}>{item.title[locale]}</option>)}
   </select></label>
   <button type="button" disabled={!running&&localMic!=='ready'} onClick={()=>running?end(attemptRef.current):void begin()}>{running?labels.stop:labels.start}</button>
   {localMic!=='ready'&&<p role="status">{labels[localMic]}</p>}
   {status!=='idle'&&<p role="status">{labels[status]}</p>}
   {caption&&<p aria-live="polite">{caption}</p>}
 </section>
}
