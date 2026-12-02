'use client'
import {useEffect,useRef,useState} from 'react'
import {PUBLIC_LIVE_PRACTICES,PUBLIC_LIVE_COMMANDS} from '@/lib/coaching/coach-public-live-catalog.mjs'
import {GeminiLivePcmPlayer} from '@/lib/coaching/gemini-live-transport.mjs'
import {supportsPrivateGeminiLiveModel} from '@/lib/coaching/gemini-live-provider.mjs'
import styles from './my-coach-greeting-gate.module.css'
const copy={
 en:{title:'Free voice practice · no personal data',notice:'Choose a public instruction. Google receives only the selected general topic and instruction, not your microphone, profile or history. Replies are generated live. This is not a personal course session or therapy.',course:'Practice',stop:'Stop',busy:'Coach is responding…',error:'Free voice unavailable',ready:'Choose another instruction'},
 ru:{title:'Бесплатная голосовая практика · без личных данных',notice:'Выберите готовую общую реплику. Google получает только тему и общую инструкцию, не ваш микрофон, профиль или историю. Ответ генерируется вживую. Это не личная сессия курса и не терапия.',course:'Практика',stop:'Остановить',busy:'Коуч отвечает…',error:'Бесплатный голос недоступен',ready:'Выберите следующую реплику'}
}
export default function MyCoachPublicLivePractice({accountId,personaId,locale}){
 const [available,setAvailable]=useState(false),[selected,setSelected]=useState('clarity_day_1')
 const [status,setStatus]=useState('idle'),[caption,setCaption]=useState('')
 const attemptRef=useRef(null)
 const labels=copy[locale]
 useEffect(()=>{
   setAvailable(false);setStatus('idle');setCaption('')
   if(!accountId||!labels)return
   const controller=new AbortController()
   fetch('/api/app/my-coach/acquaintance/free-pilot',{credentials:'same-origin',cache:'no-store',
     headers:{'X-HH-Account-ID':accountId},signal:controller.signal}).then(r=>r.ok?r.json():null)
     .then(value=>{if(!controller.signal.aborted)setAvailable(value?.available===true&&supportsPrivateGeminiLiveModel(value.model))})
     .catch(()=>{})
   return ()=>{controller.abort();const a=attemptRef.current;attemptRef.current=null;a?.controller.abort();a?.player?.stop()}
 },[accountId,personaId,locale,labels])
 async function start(commandId){
   if(!available||!accountId||attemptRef.current)return
   const controller=new AbortController(),attempt={controller,player:null}
   attemptRef.current=attempt
   const current=()=>attemptRef.current===attempt&&!controller.signal.aborted
   let context,reader,drain,timer,received=0,receipt=false,turn=false,stage=false,started=false
   try{
     setStatus('busy');setCaption('')
     const Audio=window.AudioContext||window.webkitAudioContext
     if(!Audio)throw Error('AUDIO_UNAVAILABLE')
     context=new Audio();await context.resume()
     if(!current())return
     const player=new GeminiLivePcmPlayer(context,{onEnd:()=>{if(!player.playing)drain?.()},onError:()=>controller.abort()})
     attempt.player=player
     const response=await fetch('/api/app/my-coach/acquaintance/free-pilot',{method:'POST',credentials:'same-origin',cache:'no-store',
       signal:controller.signal,headers:{'Content-Type':'application/json','X-HH-Account-ID':accountId},
       body:JSON.stringify({locale,personaId,courseSessionId:selected,commandId,syntheticAudioConsent:true})})
     if(!response.ok||!response.body)throw Error('UNAVAILABLE')
     reader=response.body.getReader()
     const decoder=new TextDecoder();let pending=''
     for(;;){
       const packet=await reader.read()
       if(!current())return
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
         if(e.type==='complete'&&turn&&r?.scope==='public_practice'&&r.closed===true&&r.courseSessionId===selected&&r.commandId===commandId&&
           supportsPrivateGeminiLiveModel(r.model)&&r.outputBytes===received){receipt=true;continue}
         throw Error('INVALID_STREAM')
       }
     }
     if(!receipt||pending.trim())throw Error('INCOMPLETE')
     if(player.playing)await new Promise((resolve,reject)=>{drain=resolve;timer=setTimeout(()=>reject(Error('AUDIO_TIMEOUT')),61000);controller.signal.addEventListener('abort',resolve,{once:true})})
     if(current())setStatus('ready')
   }catch{if(current())setStatus('error')}
   finally{
     clearTimeout(timer);controller.abort();await reader?.cancel().catch(()=>{})
     attempt.player?.stop();await context?.close().catch(()=>{})
     if(attemptRef.current===attempt){attemptRef.current=null;setStatus(s=>s==='busy'?'error':s)}
   }
 }
 function stop(){const a=attemptRef.current;attemptRef.current=null;a?.controller.abort();a?.player?.stop();setStatus('idle')}
 if(!available||!labels)return null
 return <section data-coach-public-live-practice className={styles.publicLivePractice}>
   <h2>{labels.title}</h2><p>{labels.notice}</p>
   <label>{labels.course}<select value={selected} disabled={status==='busy'} onChange={e=>{setSelected(e.target.value);setCaption('');setStatus('idle')}}>
     {PUBLIC_LIVE_PRACTICES.map(item=><option key={item.id} value={item.id}>{item.title[locale]}</option>)}
   </select></label>
   <div className={styles.publicLiveCommands}>{PUBLIC_LIVE_COMMANDS.map(command=><button type="button" key={command.id}
     disabled={status==='busy'} onClick={()=>void start(command.id)}>{command.label[locale]}</button>)}</div>
   {status==='busy'&&<button type="button" onClick={stop}>{labels.stop}</button>}
   {status!=='idle'&&<p role="status">{labels[status]}</p>}
   {caption&&<p aria-live="polite">{caption}</p>}
 </section>
}
