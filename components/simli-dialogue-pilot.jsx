'use client'
import {forwardRef,useEffect,useImperativeHandle,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {connectSimliAvatar} from '@/lib/coaching/live-avatar-renderers.mjs'
import {watchLukasVideo} from '@/lib/coaching/lukas-video-evidence.mjs'
import {motionEncoder,motionFrame} from '@/lib/coaching/caesar-mouth-shapes.mjs'
import {createSimliSpeechRelay,ownerSimliPhaseAllowsConnection} from '@/lib/coaching/simli-speech-relay.mjs'
import {GeminiLivePcmResampler} from '@/lib/coaching/gemini-live-transport.mjs'
import {OWNER_NATIVE_CAESAR_VIDEO_SECONDS,remainingCaesarVideoMs} from '@/lib/coaching/live-avatar-pilot.mjs'
import {watchNativeCaesarStartup} from '@/lib/coaching/native-caesar-video-opening.mjs'
import {createNativeCaesarMediaReceipt} from '@/lib/coaching/native-caesar-media-receipt.mjs'
const adminEndpoint='/api/admin/coach-live-avatar'
const nativeOwnerEndpoint='/api/app/my-coach/owner-caesar-video'
const copy={
 ru:{coach:'Caesar · тест видео коуча',chatbot:'Lukas · видеоответ Ali',consent:'Только неперсональный тест. Разрешаю передать речь ответа в Simli, для Ali — также в бесплатный Gemini TTS (возможное улучшение моделей). Без данных клиентов, здоровья и истории.',start:'Начать тест',stop:'Закрыть видео',connecting:'Подключение…',ready:'До 60 секунд. Обычный диалог не меняется.',mirror:'Звук коуча остаётся локальным; видео может запаздывать.',reply:'Текущий ответ до 500 символов. Обычное озвучивание доступно отдельно.',failed:'Видео недоступно. Продолжайте обычный диалог.',playing:'Тест видео',ended:'Тест завершён',stopping:'Останавливаем видео…',unconfirmed:'Остановка не подтверждена. Проверьте расход минут в Simli; повтор отключён.'},
 en:{coach:'Caesar · coach video test',chatbot:'Lukas · Ali video reply',consent:'Non-personal test only. I allow assistant speech to Simli and, for Ali, free Gemini TTS (possible model improvement use). No client, health or history data.',start:'Start test',stop:'Close video',connecting:'Connecting…',ready:'Up to 60 seconds. Normal dialogue is unchanged.',mirror:'Coach audio stays local; video may lag.',reply:'Current reply only, up to 500 characters. Normal voice remains available separately.',failed:'Video unavailable. Continue normal dialogue.',playing:'Video test',ended:'Test ended',stopping:'Stopping video…',unconfirmed:'Stop not confirmed. Check Simli usage; retry is disabled.'},
 es:{coach:'Caesar · prueba de vídeo',chatbot:'Lukas · respuesta de Ali en vídeo',consent:'Solo prueba no personal. Autorizo el audio de la respuesta a Simli y, para Ali, Gemini TTS gratis (posible mejora de modelos). Sin datos de clientes, salud ni historial.',start:'Iniciar prueba',stop:'Cerrar vídeo',connecting:'Conectando…',ready:'Hasta 60 segundos. El diálogo normal no cambia.',mirror:'El audio del coach sigue local; el vídeo puede retrasarse.',reply:'Solo la respuesta actual, hasta 500 caracteres. La voz normal sigue disponible.',failed:'Vídeo no disponible. Continúa el diálogo normal.',playing:'Prueba de vídeo',ended:'Prueba finalizada',stopping:'Deteniendo vídeo…',unconfirmed:'Cierre no confirmado. Revisa el uso en Simli; reintento desactivado.'}
}
async function post(endpoint,body,signal,proof){
  const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json',...(endpoint===nativeOwnerEndpoint&&proof?{'x-hh-caesar-video':proof}:{})},body:JSON.stringify(body),signal})
  if(!response.ok){
    let code
    try{code=(await response.json()).error}catch{}
    throw Error(['FREE_PILOT_DISABLED','ACCESS_DENIED','OWNER_VOICE_WINDOW_REQUIRED','RATE_LIMITED','AVATAR_UNAVAILABLE'].includes(code)?code:'AVATAR_UNAVAILABLE')
  }
  return response
}
const testConsent={freeOnly:true,nonSensitiveTest:true,privacyConsent:true}
const SimliDialoguePilot=forwardRef(function SimliDialoguePilot({target='coach',locale='en',personaId='alex',text='',revision='',phase='',blocked=false,portraitTarget=null,autoStart=false,videoGrant,onAutoAttempt,onDiagnostics},ref){
  const t=copy[locale]||copy.en
  const endpoint=portraitTarget?nativeOwnerEndpoint:adminEndpoint
  const automatic=autoStart===true&&Boolean(portraitTarget)&&target==='coach'
  // Only the native fresh Caesar host supplies this one-shot admission callback.
  // The POST start route itself rechecks identity, window, provider and quota.
  const directOwnerStart=automatic&&personaId==='caesar'&&['ru','en'].includes(locale)&&typeof onAutoAttempt==='function'
  const [available,setAvailable]=useState(false),[checked,setChecked]=useState(false),[consent,setConsent]=useState(false),[state,setState]=useState('idle'),[failure,setFailure]=useState('')
  const [startupTiming,setStartupTiming]=useState(null)
  const video=useRef(null),audio=useRef(null),run=useRef(null),mounted=useRef(false)
  function report(value){if(mounted.current)setState(value)}
  function stop(current=run.current,status='ended',reason=null){
    if(!current||current.stopped)return
    current.stopped=true
    current.startup?.stop()
    current.receipt?.finish(status,reason)
    clearTimeout(current.timer);clearInterval(current.pacer)
    current.relay?.close()
    current.videoEvidence?.stop()
    // Cut off the returned media immediately, before async SDK cleanup.
    try{if(audio.current){audio.current.pause();audio.current.srcObject=null}}catch{}
    try{if(video.current){video.current.pause();video.current.srcObject=null}}catch{}
    current.controller.abort()
    report('stopping')
    // Dynamic import and provider SDK promises cannot always be cancelled.
    // Keep the attempt locked, but never leave the UI spinning indefinitely.
    const cleanupTimer=setTimeout(()=>{if(run.current===current)report('unconfirmed')},2500)
    // Keep the run locked until a pending start and its cleanup actually settle.
    // A late provider response must not attach media to a newer run.
    void current.startSettled.then(async()=>{
      let confirmed=!current.cleanupUnconfirmed
      try{await current.renderer?.stop()}catch{confirmed=false}
      try{await current.context?.close()}catch{}
      clearTimeout(cleanupTimer)
      if(run.current!==current)return
      if(confirmed)run.current=null
      report(confirmed?status:'unconfirmed')
    })
  }
  useImperativeHandle(ref,()=>({
    schedule:(samples,start,ctx,canSend)=>{
      const current=run.current
      if(typeof canSend==='function'&&current?.relay&&!current.stopped){
        current.receipt?.scheduled(start,ctx)
        current.relay.schedule(samples,start,ctx,canSend)
      }
    },
    clear:()=>{run.current?.receipt?.clear();run.current?.relay?.clear()},
    stop:()=>stop(),
  }),[])
  useEffect(()=>{
    mounted.current=true
    const controller=new AbortController()
    // Automatic native Caesar already has the exact fresh voice run.
    // Arm local media without a second authentication/window round trip.
    // This is NOT provider admission: start(true) still requires onAutoAttempt
    // and the same authoritative POST start. Manual/other pilots keep preflight.
    if(directOwnerStart){
      setAvailable(true);setChecked(false)
    }else{
      setAvailable(false);setChecked(false)
      const readiness=endpoint===nativeOwnerEndpoint?post(endpoint,{action:'status'},controller.signal):fetch(endpoint,{credentials:'same-origin',cache:'no-store',signal:controller.signal})
      readiness.then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted){setAvailable(data?.[target]===true);setChecked(true)}}).catch(error=>{if(!controller.signal.aborted){setFailure(error?.message||'AVATAR_UNAVAILABLE');setChecked(true)}})
    }
    const hide=()=>{if(document.hidden)stop()}
    const leave=()=>stop()
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',leave)
    return()=>{mounted.current=false;controller.abort();stop();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave)}
  },[target,endpoint,directOwnerStart])
  useEffect(()=>{stop();setConsent(false)},[revision,text,personaId,locale])
  useEffect(()=>{if(blocked||phase==='paused'||phase==='idle')stop()},[blocked,phase])
  useEffect(()=>{
    if(automatic&&available&&!blocked&&ownerSimliPhaseAllowsConnection(phase)&&state==='idle')void start(true)
  },[automatic,available,blocked,phase,state])
  async function start(fromSession=false){
    if(!available||(!consent&&!(automatic&&fromSession===true))||blocked||run.current||document.hidden||!video.current||!audio.current)return
    if(fromSession===true){
      if(!automatic)return
      // Hiding the portrait can tear down the one authorized attempt.
      // If it is shown again in that voice session, end the loading state.
      if(onAutoAttempt?.()!==true){report('ended');return}
    }
    if(target==='chatbot'&&(!text.trim()||text.length>500))return
    let settleStart
    const current={controller:new AbortController(),stopped:false,startSettled:new Promise(resolve=>{settleStart=resolve})}
    run.current=current;setFailure('');report('connecting')
    // Keep the existing DOM timing attributes and pass a bounded receipt
    // to the exact native host so a failed/unmounted portrait is diagnosable.
    current.receipt=directOwnerStart?createNativeCaesarMediaReceipt({onChange:receipt=>{
      if(run.current!==current)return
      if(mounted.current)setStartupTiming(receipt)
      try{onDiagnostics?.(receipt)}catch{}
    }}):null
    if(directOwnerStart)current.startup=watchNativeCaesarStartup(stage=>{
      if(current.stopped||run.current!==current)return
      const reason={sdk:'SIMLI_SDK_TIMEOUT',token:'SIMLI_ADMISSION_TIMEOUT',transport:'SIMLI_FIRST_FRAME_TIMEOUT'}[stage]
      if(mounted.current)setFailure(reason)
      stop(current,'failed',reason)
    })
    const stamp=stage=>{
      if(current.stopped||run.current!==current)return
      current.startup?.mark(stage)
      current.receipt?.mark(stage)
    }
    // Retain only still-future Web Audio packets during the one admitted
    // startup. The relay rechecks the exact run again when media is ready.
    if(target==='coach')current.relay=createSimliSpeechRelay(null,{recoverLatePackets:automatic,onFailure:reason=>{if(mounted.current)setFailure(reason);stop(current,'failed',reason)}})
    // Count startup time against the browser budget, not only playback.
    const videoStartedAt=performance.now()
    current.timer=setTimeout(()=>stop(current),automatic?OWNER_NATIVE_CAESAR_VIDEO_SECONDS*1000:55000)
    try{
      const signal=current.controller.signal
      let sample
      if(target==='chatbot'){
        const Audio=window.AudioContext||window.webkitAudioContext
        current.context=new Audio()
        await current.context.resume()
        const response=await post(endpoint,{action:'ali-audio',target,locale,personaId,text,...testConsent,trainingConsent:true},signal)
        sample=await current.context.decodeAudioData(await response.arrayBuffer())
        if(current.stopped)return
        if(sample.numberOfChannels!==1||sample.duration>35||sample.sampleRate<16000)throw Error('AVATAR_SAMPLE_INVALID')
      }
      const sdk=await import('simli-client')
      if(current.stopped)return
      stamp('sdk')
      current.tokenRequested=true
      const response=await post(endpoint,{action:'start-dialogue',provider:'simli',target,...testConsent},signal,automatic?videoGrant:null)
      const session=await response.json()
      if(session.target!==target||typeof session.sessionToken!=='string')throw Error('AVATAR_ROLE_MISMATCH')
      if(current.stopped)return
      if(directOwnerStart){
        // Shorter sessions keep their own cutoff even if the provider's stop is delayed.
        const remaining=remainingCaesarVideoMs(session.videoSeconds,performance.now()-videoStartedAt)
        if(!remaining)throw Error('AVATAR_WINDOW_EXPIRED')
        clearTimeout(current.timer)
        current.timer=setTimeout(()=>stop(current),remaining)
      }
      stamp('token')
      const renderer=await connectSimliAvatar({sdk,sessionToken:session.sessionToken,video:video.current,audio:audio.current,signal,silentOutput:target==='coach',onSpeaking:()=>current.receipt?.mark('simliSpeaking'),onDisconnect:()=>{if(mounted.current)setFailure('SIMLI_TRANSPORT_CLOSED');stop(current,'failed','SIMLI_TRANSPORT_CLOSED')}})
      current.renderer=renderer
      if(current.stopped)return
      stamp('transport')
      if(target==='coach'){
        // A token and SDK connection are not evidence of moving video frames.
        // The coach's original voice stays on the local speaker. Only
        // fixed synthetic frames reach this renderer, even for the owner.
        const shape=motionEncoder(code=>{
          if(current.stopped||run.current!==current)return
          const bytes=motionFrame(code)
          renderer.sendPcm16(bytes);stamp('simliSent')
        })
        const relayRenderer={sendPcm16:shape.push,interrupt(){shape.reset();renderer.interrupt()}}
        if(!current.relay.attach(relayRenderer)||current.stopped)return
        // Safari may suspend a completely transparent inline video. Keep the
        // pending layer on screen and explicitly request muted playback.
        const element=video.current
        current.videoEvidence=watchLukasVideo(element,{signal,recoveryMs:automatic?4000:0,onRecovery:recovering=>{
          if(current.stopped||run.current!==current)return
          current.receipt?.setRecovering(recovering)
           report(recovering?'recovering':'playing')
          // Safari may temporarily pause an attached track. One local play
          // request per recovery, never another provider token or SDK start.
          if(recovering&&element.paused)void Promise.resolve().then(()=>element.play()).catch(()=>{})
        },onFailure:()=>{if(mounted.current)setFailure('VIDEO_FRAME_UNAVAILABLE');stop(current,'failed','VIDEO_FRAME_UNAVAILABLE')}})
        // LiveKit may also be calling play(); AbortError from competing
        // requests is not a dead stream. Let the frame watchdog decide.
        void Promise.resolve().then(()=>element.play()).catch(()=>{})
        await current.videoEvidence.ready
        if(current.stopped||run.current!==current)return
        stamp('frame')
        report('playing')
      }else{
        report('playing')
        const samples=sample.getChannelData(0),resampler=new GeminiLivePcmResampler(sample.sampleRate)
        let offset=0
        const send=()=>{
          if(current.stopped||offset>=samples.length){clearInterval(current.pacer);return}
          try{
            const end=Math.min(offset+Math.round(sample.sampleRate/10),samples.length)
            const bytes=resampler.push(samples.subarray(offset,end))
            if(bytes.length)renderer.sendPcm16(bytes)
            offset=end
          }catch{stop(current,'failed')}
        }
        current.pacer=setInterval(send,100);send()
      }
    }catch(error){
      if(mounted.current&&!current.stopped)setFailure(error?.message||'AVATAR_UNAVAILABLE')
      // If token allocation or SDK startup failed, provider cleanup cannot
      // be proven by the UI. Do not offer an automatic/new attempt in this tab.
      if(current.tokenRequested&&!current.renderer)current.cleanupUnconfirmed=true
      stop(current,'failed',error?.message)
    }finally{
      if(current.tokenRequested&&!current.renderer)current.cleanupUnconfirmed=true
      settleStart()
    }
  }
  const videoStatus=state==='playing'?'live':state==='recovering'?'recovering':state==='ended'?'ended':failure==='RATE_LIMITED'?'rate':state==='unconfirmed'?'unconfirmed':failure==='OWNER_VOICE_WINDOW_REQUIRED'?'window':failure==='ACCESS_DENIED'||failure==='FREE_PILOT_DISABLED'?'unavailable':failure||state==='failed'||checked&&!available?'failed':'connecting'
  const statusCopy={ru:{live:'Живое видео · Simli',recovering:'Восстанавливаем видео · голос продолжается',ended:'Видеотест завершён · голос продолжается',unconfirmed:'Видео остановлено · повтор пока недоступен',rate:'Лимит видеотеста · продолжаем голосом',window:'Видеотесту требуется новая допустимая сессия',unavailable:'Видеотест недоступен для этого аккаунта',failed:'Не удалось подключить видео · только голос',connecting:'Подключаем живое видео…'},en:{live:'Live video · Simli',recovering:'Recovering video · voice continues',ended:'Video test ended · voice continues',unconfirmed:'Video stopped · retry unavailable',rate:'Video test limit · voice continues',window:'Video requires a new eligible session',unavailable:'Video test unavailable for this account',failed:'Could not connect video · voice only',connecting:'Connecting live video…'},es:{live:'Vídeo en directo · Simli',recovering:'Recuperando vídeo · continúa la voz',ended:'Prueba finalizada · continúa la voz',unconfirmed:'Vídeo detenido · reintento no disponible',rate:'Límite de prueba · continúa la voz',window:'El vídeo requiere una sesión nueva elegible',unavailable:'Prueba no disponible para esta cuenta',failed:'No se pudo conectar el vídeo · solo voz',connecting:'Conectando vídeo en directo…'}}
  const statusElement=automatic?createPortal(<small role="status" data-owner-simli-dialogue="coach" data-caesar-video-status={videoStatus} data-caesar-sdk-ms={startupTiming?.sdk} data-caesar-token-ms={startupTiming?.token} data-caesar-transport-ms={startupTiming?.transport} data-caesar-frame-ms={startupTiming?.frame} data-caesar-video-failure={['SIMLI_SDK_TIMEOUT','SIMLI_ADMISSION_TIMEOUT','SIMLI_FIRST_FRAME_TIMEOUT','SIMLI_MUTE_LOCK_UNAVAILABLE','SIMLI_TRANSPORT_CLOSED','SIMLI_PCM_CLOCK','SIMLI_PCM_SCOPE_LOST','SIMLI_PCM_QUEUE','SIMLI_PCM_SEND_FAILED','VIDEO_FRAME_UNAVAILABLE','RATE_LIMITED','OWNER_VOICE_WINDOW_REQUIRED','ACCESS_DENIED','FREE_PILOT_DISABLED','AVATAR_UNAVAILABLE'].includes(failure)?failure:undefined} style={{position:'absolute',top:66,left:12,right:12,zIndex:2,color:'white',textShadow:'0 1px 4px #000',fontSize:12}}>{(statusCopy[locale]||statusCopy.en)[videoStatus]}</small>,portraitTarget):null
  if(!available)return statusElement
  const busy=['connecting','playing','recovering','stopping','unconfirmed'].includes(state)
  const visibleMedia=state==='connecting'||state==='playing'||state==='recovering'
  const videoElement=<video ref={video} autoPlay playsInline muted aria-label={t[target]} style={portraitTarget?{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',objectPosition:'center 30%',opacity:state==='playing'?1:state==='connecting'||state==='recovering'?0.02:0,pointerEvents:'none'}:{display:visibleMedia?'block':'none',width:'100%',maxHeight:'30vh',objectFit:'contain',background:'#222'}}/>
  if(automatic)return <>{createPortal(videoElement,portraitTarget)}<audio ref={audio} autoPlay muted style={{display:'none'}}/>{statusElement}</>
  return <section aria-label={t[target]} data-owner-simli-dialogue={target} style={{width:'100%',padding:'8px 0',display:'grid',gap:6}}>
    <strong>{t[target]}</strong>
    <small>{t.ready} {target==='coach'?t.mirror:t.reply}</small>
    {portraitTarget&&<small>{locale==='ru'?'Только вымышленные примеры. Не называйте имён, контактов, данных о здоровье или частных обстоятельств. Это личный тест владельца, не клиентская видеосессия.':'Fictional examples only. Do not mention names, contact information, health data or private circumstances. This is an owner-only test, not a customer video session.'}</small>}
    <label style={{fontSize:12}}><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> {t.consent}</label>
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
      <button type="button" disabled={busy||blocked||!consent||(target==='chatbot'&&(!text.trim()||text.length>500))} onClick={start}>{t.start}</button>
      {visibleMedia&&<button type="button" onClick={()=>stop()}>{t.stop}</button>}
    </div>
    {portraitTarget?createPortal(videoElement,portraitTarget):videoElement}
    <audio ref={audio} autoPlay muted={target==='coach'} controls={target==='chatbot'&&visibleMedia} style={{display:target==='chatbot'&&visibleMedia?'block':'none',width:'100%'}}/>
    {state!=='idle'&&<small role="status">{t[state]||t.failed}</small>}
  </section>
})
export default SimliDialoguePilot
