'use client'
import {useEffect,useRef,useState} from 'react'
import {GeminiLivePcmPlayer} from '@/lib/coaching/gemini-live-transport.mjs'
import {PUBLIC_COACH_PERSONAS,localCoachText} from '@/lib/coaching/persona-registry.mjs'
import {antiStressMiniScenario} from '@/lib/coaching/anti-stress-course.mjs'

export default function AntiStressMiniProbe({accountId}){
 const [locale,setLocale]=useState('en'),[personaId,setPersona]=useState('mira')
 const [stage,setStage]=useState(0),[status,setStatus]=useState('idle')
 const attempt=useRef(null)
 useEffect(()=>()=>attempt.current?.abort(),[])
 const {stages}=antiStressMiniScenario(locale)
 async function start(){
  if(attempt.current)return
  const controller=new AbortController();attempt.current=controller
  setStage(0);setStatus('running')
  let audioContext,player,reader
  let playingStage,groundEndedAt
  async function awaitAudio(ready,timeoutMs){
   const deadline=performance.now()+timeoutMs
   while(!ready()){
    if(controller.signal.aborted||audioContext.state!=='running'||performance.now()>=deadline)throw Error('playback stopped')
    await new Promise(resolve=>setTimeout(resolve,50))
   }
  }
  const finishCurrentClip=()=>awaitAudio(()=>!player.playing,2000+Math.ceil(player.bufferedSamples/24))
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   audioContext=new Audio();await audioContext.resume()
   player=new GeminiLivePcmPlayer(audioContext,{
    onEnd:()=>{if(playingStage==='ground')groundEndedAt=audioContext.currentTime},
    onError:()=>{setStatus('error');controller.abort()}
   })
   const response=await fetch('/api/app/my-coach/anti-stress-mini/probe',{method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json','X-HH-Account-ID':accountId},body:JSON.stringify({locale,personaId}),signal:controller.signal})
   if(!response.ok||!response.body)throw Error('unavailable')
   reader=response.body.getReader()
   const decoder=new TextDecoder()
   let pending='',index=0,complete=false
   for(;;){
    const {done,value}=await reader.read()
    if(done)break
    pending+=decoder.decode(value,{stream:true})
    if(pending.length>2_000_000)throw Error('response limit')
    const lines=pending.split('\n');pending=lines.pop()
    for(const line of lines){
     const packet=JSON.parse(line)
     if(!complete&&packet.type==='complete'&&packet.stageCount===stages.length&&index===stages.length){complete=true;continue}
     if(complete||packet.type!=='stage'||packet.stageId!==stages[index]?.id||packet.audio?.mimeType!=='audio/pcm;rate=24000'||
        typeof packet.audio.data!=='string')throw Error('unverified response')
     // Network delivery can coalesce the last two frames. Preserve the
     // practice pause on the listener's audio clock before playing the close.
     if(packet.stageId==='integration'){
      await finishCurrentClip()
      if(groundEndedAt===undefined)throw Error('grounding playback incomplete')
      await awaitAudio(()=>audioContext.currentTime-groundEndedAt>=6,8000)
     }else if(player.playing)throw Error('overlapping stages')
     playingStage=packet.stageId
     if(!player.append(packet.audio.data))throw Error('audio unavailable')
     setStage(++index)
    }
   }
   if(!complete||pending.trim())throw Error('incomplete response')
   if(player.playing){
    // The transport deadline has passed. Finish only the PCM already
    // received; a delayed last packet must not cut off the closing words.
    await finishCurrentClip()
   }
   if(!controller.signal.aborted)setStatus('done')
  }catch{
   if(!controller.signal.aborted)setStatus('error')
  }finally{
   await reader?.cancel().catch(()=>{})
   player?.stop()
   await audioContext?.close().catch(()=>{})
   if(attempt.current===controller)attempt.current=null
  }
 }
 function stop(){attempt.current?.abort();setStatus('idle')}
 const busy=status==='running'
 return <div data-anti-stress-mini-synthetic>
  <p>Синтетическая проверка голоса и переподключения. Микрофон и данные аккаунта не отправляются провайдеру.</p>
  <label>Язык <select value={locale} disabled={busy} onChange={event=>setLocale(event.target.value)}>
   <option value="en">English</option><option value="ru">Русский</option><option value="es">Español</option>
  </select></label>{' '}
  <label>Коуч <select value={personaId} disabled={busy} onChange={event=>setPersona(event.target.value)}>
   {PUBLIC_COACH_PERSONAS.map(persona=><option key={persona.id} value={persona.id}>{localCoachText(persona.name,locale)}</option>)}
  </select></label>{' '}
  {busy?<button type="button" onClick={stop}>Остановить проверку</button>:<button type="button" onClick={()=>void start()}>Запустить проверку</button>}
  {stage>0&&<p role="status">{stages[stage-1].label} · {stage}/{stages.length}{status==='done'&&' · Проверка завершена'}</p>}
  {status==='error'&&<p role="alert">Не удалось подтвердить голосовую проверку Free Tier.</p>}
 </div>
}
