'use client'
import {useEffect,useRef,useState} from 'react'
import {Play,Mic,MicOff,PhoneOff,Video,VideoOff,Volume2,VolumeX,MessageCircle,LoaderCircle} from 'lucide-react'
import {GeminiLivePcmPlayer,GeminiLivePcmResampler,geminiLivePcmMessage,geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiOwnerPracticeWindow,geminiOwnerPracticeCanResume,geminiLiveStartMessage,readGeminiLiveServerMessage,appendGeminiLiveTranscript} from '@/lib/coaching/gemini-live-transport.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {ANTI_STRESS_SESSION_IDS} from '@/lib/coaching/coach-program-mode.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_COURSE} from '@/lib/coaching/anti-stress-course.mjs'
import MyCoachMotionMedia from './my-coach-motion-media'
import styles from './my-coach-greeting-gate.module.css'
import dialogue from './my-coach-live-dialogue.module.css'

const miniTopics=Object.freeze([ANTI_STRESS_MINI_SESSION_ID])
const topics=Object.freeze({'anti-stress':ANTI_STRESS_SESSION_IDS,clarity:['clarity_day_1','clarity_day_2','clarity_day_3'],acquaintance:['acquaintance_public']})
const words={
 en:{titles:{'anti-stress':'Anti-Stress · Inner Balance','clarity':'Goal Clarity','acquaintance':'Meet your coach'},topics:{'anti-stress':['My Ground','My Calm','My Resource'],clarity:['Discover yourself','Find direction and support','Define a goal'],acquaintance:['General introduction']},notice:'18+ · General or fictional examples only. Google may use audio to improve models. No personal, health or confidential information. Existing Free key; billing is not checked live.',agree:'I consent to this nonpersonal voice practice.',start:'Start live microphone',stop:'End conversation',connecting:'Connecting to Gemini…',listening:'Listening',speaking:'Coach speaking',reconnecting:'Reconnecting…',ended:'Conversation ended',you:'You',coach:'Coach',transcript:'Conversation',empty:'Spoken words will appear here.',retry:'Check voice again',prior:'Previously verified practice',local:'Practice transcript is not saved.',errors:{ACCESS_DENIED:'The voice session could not be authorized (G-L34).',ORIGIN_DENIED:'The voice request origin was rejected (G-L35).',SIGN_IN_REQUIRED:'Sign in to use live voice.',RATE_LIMITED:'The voice connection limit has been reached.',COACHING_FREE_DAY_UNAVAILABLE:'The daily voice allowance is unavailable.',feature_disabled:'The existing Free Gemini voice configuration is unavailable.',allowance_unavailable:'The shared Free Live allowance is unavailable.',connection_check_failed:'Could not check the voice connection.',mic:'Microphone access failed. Check browser permission.',audio:'Audio could not start on this device.',NATIVE_TOKEN_OWNER_REQUIRED:'Owner sign-in required.',NATIVE_TOKEN_CONSENT_REQUIRED:'Voice consent is required.',NATIVE_TOKEN_AUTH:'Google rejected the existing Free key or model access (G-L21).',NATIVE_TOKEN_MODEL:'The selected Gemini Live model is unavailable (G-L22).',NATIVE_TOKEN_SETUP:'Google rejected the voice setup (G-L23).',NATIVE_TOKEN_QUOTA:'Gemini Free quota is unavailable (G-L24).',COACHING_FREE_DAILY_BUSY:'A previous voice window is still reserved.',NATIVE_TOKEN_BUSY:'A previous voice window is still reserved.',COACHING_FREE_DAILY_LIMIT:'Daily Free voice allowance exhausted.',NATIVE_TOKEN_NETWORK:'The token request could not reach Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'The voice token expired before connection (G-L26).',NATIVE_TOKEN_INVALID:'Gemini returned an invalid voice credential (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'The voice credential could not be issued (G-L28).',socket:'Gemini WebSocket connection failed (G-L29).',setup:'Gemini did not confirm audio setup (G-L30).',provider:'Gemini rejected or interrupted the connection (G-L31).',playback:'Gemini audio could not be played (G-L32).',buffer:'The audio connection is overloaded (G-L33).'}},
 ru:{titles:{'anti-stress':'Антистресс · Внутренняя опора','clarity':'Ясность цели','acquaintance':'Знакомство с коучем'},topics:{'anti-stress':['Моя опора','Моё спокойствие','Мой ресурс'],clarity:['Познать себя','Понять направление и опору','Определить цель'],acquaintance:['Общее знакомство']},notice:'18+ · Только общие или вымышленные примеры. Google может использовать звук для улучшения моделей. Без личных, медицинских и конфиденциальных данных. Используется существующий Free-ключ; биллинг онлайн не проверяется.',agree:'Согласен на неперсональную голосовую практику.',start:'Начать живой разговор',stop:'Завершить диалог',connecting:'Подключение к Gemini…',listening:'Слушаю',speaking:'Коуч говорит',reconnecting:'Восстанавливаем связь…',ended:'Разговор завершён',you:'Вы',coach:'Коуч',transcript:'Диалог',empty:'Здесь появится расшифровка речи.',retry:'Проверить голос снова',prior:'Ранее подтверждённая практика',local:'Расшифровка практики не сохраняется.',errors:{ACCESS_DENIED:'Не удалось подтвердить доступ к голосовой сессии (G-L34).',ORIGIN_DENIED:'Источник голосового запроса отклонён (G-L35).',SIGN_IN_REQUIRED:'Войдите, чтобы использовать живой голос.',RATE_LIMITED:'Достигнут лимит голосовых подключений.',COACHING_FREE_DAY_UNAVAILABLE:'Дневной голосовой лимит недоступен.',feature_disabled:'Недоступна существующая конфигурация бесплатного голоса Gemini.',allowance_unavailable:'Общий бесплатный лимит Gemini Live недоступен.',connection_check_failed:'Не удалось проверить голосовое соединение.',mic:'Не удалось открыть микрофон. Проверьте разрешение браузера.',audio:'Не удалось запустить звук на устройстве.',NATIVE_TOKEN_OWNER_REQUIRED:'Требуется вход владельца.',NATIVE_TOKEN_CONSENT_REQUIRED:'Требуется согласие на голосовую практику.',NATIVE_TOKEN_AUTH:'Google отклонил существующий Free-ключ или доступ к модели (G-L21).',NATIVE_TOKEN_MODEL:'Модель Gemini Live недоступна (G-L22).',NATIVE_TOKEN_SETUP:'Google отклонил настройки голоса (G-L23).',NATIVE_TOKEN_QUOTA:'Недоступна бесплатная квота Gemini (G-L24).',COACHING_FREE_DAILY_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',NATIVE_TOKEN_BUSY:'Предыдущее голосовое окно ещё зарезервировано.',COACHING_FREE_DAILY_LIMIT:'Дневной бесплатный голосовой лимит исчерпан.',NATIVE_TOKEN_NETWORK:'Не удалось получить токен Gemini (G-L25).',NATIVE_TOKEN_EXPIRED:'Токен голоса истёк до подключения (G-L26).',NATIVE_TOKEN_INVALID:'Gemini вернул некорректный токен (G-L27).',NATIVE_TOKEN_UNAVAILABLE:'Не удалось выдать токен голоса (G-L28).',socket:'Не удалось открыть WebSocket Gemini (G-L29).',setup:'Gemini не подтвердил настройки звука (G-L30).',provider:'Gemini отклонил или прервал соединение (G-L31).',playback:'Не удалось воспроизвести звук Gemini (G-L32).',buffer:'Голосовой канал перегружен (G-L33).'}}
}
const safeError=(t,code)=>t.errors[code]||t.errors.NATIVE_TOKEN_UNAVAILABLE
const clock=seconds=>Math.floor(Math.max(0,seconds)/60)+':'+String(Math.max(0,seconds)%60).padStart(2,'0')

export default function AntiStressNativeRehearsal({accountId,personaId,locale,program='anti-stress',initialTopic=null}){
 const mini=program==='anti-stress'&&initialTopic===ANTI_STRESS_MINI_SESSION_ID
 const t=words[locale],ids=mini?miniTopics:topics[program],active=useRef(null)
 const title=mini?(locale==='ru'?'Антистресс Мини':'Anti-Stress Mini'):t?.titles[program]
 const unit=locale==='ru'?'мин':'min'
 const query='?mode='+program+'-native',path='/api/app/my-coach/live-relay'+query
 const [attempt,setAttempt]=useState(0)
 const [capability,setCapability]=useState(null),[agree,setAgree]=useState(false),[topic,setTopic]=useState(ids?.includes(initialTopic)?initialTopic:ids?.[0]),[phase,setPhase]=useState('idle')
 const [notice,setNotice]=useState(''),[turns,setTurns]=useState([]),[drafts,setDrafts]=useState({user:'',assistant:''}),[remaining,setRemaining]=useState(null)
 const transcriptRef=useRef(null),mutedRef=useRef(false)
 const [muted,setMuted]=useState(false),[micMuted,setMicMuted]=useState(false),[portraitVisible,setPortraitVisible]=useState(true)
 const labels=locale==='ru'?{video:'Показать портрет',hideVideo:'Скрыть портрет',mute:'Выключить звук',unmute:'Включить звук',muteMic:'Выключить микрофон',unmuteMic:'Включить микрофон',details:'Условия голосовой связи',consent:'Мне 18+, согласен на передачу неперсональной речи Google (данные могут использоваться для улучшения моделей).',start:'Начать голосовой диалог'}:{video:'Show coach portrait',hideVideo:'Hide coach portrait',mute:'Mute speaker',unmute:'Unmute speaker',muteMic:'Mute microphone',unmuteMic:'Unmute microphone',details:'Voice privacy details',consent:'I am 18+ and consent to sending nonpersonal speech to Google (audio may improve models).',start:'Start voice conversation'}
 const progress=program==='clarity'?capability?.clarityProgress:null
 const available=capability?.available===true&&capability.model==='gemini-3.1-flash-live-preview'
 const running=['connecting','listening','speaking','reconnecting'].includes(phase)
 function clean(r){
  if(!r)return
  r.closed=true;r.ready=false;r.abort.abort()
  clearTimeout(r.timer);clearTimeout(r.setupTimer);clearTimeout(r.reconnectTimer);clearInterval(r.interval)
  if(r.visibilityHandler)document.removeEventListener('visibilitychange',r.visibilityHandler)
  try{r.socket?.close(1000,'practice ended')}catch{}
  r.token=null;r.resumeHandle=null
  if(r.node?.port)r.node.port.onmessage=null
  if(r.node)r.node.onaudioprocess=null
  for(const node of [r.node,r.source,r.sink])try{node?.disconnect()}catch{}
  r.stream?.getTracks().forEach(track=>track.stop());r.player?.stop()
  void r.context?.close().catch(()=>{});restoreCoachIos27LiveDuplex(navigator)
 }
 function stop(r,next='ended',code=null){
  if(active.current!==r)return
  active.current=null;clean(r);setPhase(next);setRemaining(null);setMicMuted(false)
  if(code)setNotice(safeError(t,code))
 }
 useEffect(()=>{
  setCapability(null);setAgree(false);setPhase('idle');setNotice('');setTurns([]);setDrafts({user:'',assistant:''})
  if(!accountId||!t||!ids?.length)return
  const abort=new AbortController()
  fetch(path,{credentials:'same-origin',cache:'no-store',signal:abort.signal})
   .then(r=>r.ok?r.json():{available:false,reason:'connection_check_failed'})
   .then(v=>{if(!abort.signal.aborted&&v?.reason!=='owner_required'){setCapability(v);if(!ids.includes(initialTopic)&&ids.includes(v?.clarityProgress?.activeSessionId))setTopic(v.clarityProgress.activeSessionId)}})
   .catch(()=>{if(!abort.signal.aborted)setCapability({available:false,reason:'connection_check_failed'})})
  return ()=>{abort.abort();const r=active.current;active.current=null;clean(r)}
 },[accountId,personaId,locale,program,t,path,ids,attempt,initialTopic])
 useEffect(()=>{if(transcriptRef.current)transcriptRef.current.scrollTop=transcriptRef.current.scrollHeight},[turns,drafts])
 function flush(r,role){
  const value=(role==='user'?r.input:r.output).trim()
  if(!value)return
  if(role==='user'){r.input='';r.interim=''}else r.output=''
  setTurns(previous=>[...previous,{role,text:value}].slice(-40))
 }
 function toggleSpeaker(){
  mutedRef.current=!mutedRef.current;active.current?.player?.setMuted(mutedRef.current);setMuted(mutedRef.current)
 }
 function toggleMicrophone(){
  const r=active.current;if(!r?.ready||!r.stream)return
  r.micMuted=!r.micMuted;r.stream.getAudioTracks().forEach(track=>{track.enabled=!r.micMuted});setMicMuted(r.micMuted)
 }
 function reconnect(r){
  if(!r.canResume||!r.resumeHandle||r.reconnects>=2||r.expiresAtMs-Date.now()<5000){stop(r,'error','provider');return}
  r.reconnects++;r.ready=false;r.player?.stop()
  const old=r.socket;r.socket=null
  try{old?.close(1000,'resume')}catch{}
  clearTimeout(r.setupTimer);setPhase('reconnecting')
  r.reconnectTimer=setTimeout(()=>{if(active.current===r&&!r.closed)connect(r,true)},350)
 }
 function connect(r,resume=false){
  if(active.current!==r||r.closed)return
  if(Date.now()>=r.expiresAtMs){stop(r);return}
  let socket
  try{socket=new WebSocket(geminiLiveSocketUrl(r.token.token));socket.binaryType='arraybuffer'}
  catch{stop(r,'error','socket');return}
  r.socket=socket;r.ready=false
  const current=()=>active.current===r&&!r.closed&&r.socket===socket
  socket.onopen=()=>{
   if(!current())return
   try{socket.send(JSON.stringify(geminiOwnerPracticeSetup(r.token.model,r.token.voiceName,locale,program,r.courseSessionId,resume?r.resumeHandle:null)))}
   catch{stop(r,'error','setup')}
  }
  socket.onmessage=e=>{
   if(!current())return
   try{
    const raw=e.data instanceof ArrayBuffer?new TextDecoder('utf-8',{fatal:true}).decode(e.data):e.data
    if(typeof raw!=='string'||raw.length>600000)throw Error()
    const value=JSON.parse(raw)
    if(value.error||value.toolCall){stop(r,'error','provider');return}
    const packet=readGeminiLiveServerMessage(raw)
    if(packet.resumable!==null)r.resumeHandle=packet.resumeHandle
    if(packet.setupComplete){
     if(r.ready)throw Error()
     clearTimeout(r.setupTimer);r.ready=true;setPhase('listening')
     // Exactly the old application-owned greeting cue, not human speech.
     if(!r.started){r.started=true;socket.send(JSON.stringify(geminiLiveStartMessage()))}
    }
    if(!r.ready)return
    if(packet.interim)r.interim=packet.interim.slice(0,2000)
    if(packet.input){r.input=appendGeminiLiveTranscript(r.input,packet.input,2000);r.interim=''}
    if(packet.output){flush(r,'user');r.output=appendGeminiLiveTranscript(r.output,packet.output,2000)}
    if(packet.interrupted){r.player.stop();flush(r,'assistant');setPhase('listening')}
    for(const data of packet.audio)if(!r.player.append(data))throw Error()
    if(packet.turnComplete){flush(r,'user');flush(r,'assistant')}
    setDrafts({user:r.input||r.interim,assistant:r.output})
    if(packet.goAway){if(r.canResume&&r.resumeHandle)reconnect(r);else stop(r)}
   }catch{stop(r,'error','provider')}
  }
  socket.onerror=()=>{if(current()){if(r.started&&r.resumeHandle&&r.canResume)reconnect(r);else stop(r,'error','socket')}}
  socket.onclose=e=>{
   if(!current())return
   if(Date.now()>=r.expiresAtMs-1000){stop(r);return}
   if(r.started&&r.canResume&&r.resumeHandle&&![1008,1011].includes(e.code)){reconnect(r);return}
   stop(r,'error',r.ready?'provider':'socket')
  }
  clearTimeout(r.setupTimer);r.setupTimer=setTimeout(()=>{if(current()&&!r.ready)stop(r,'error','setup')},15000)
 }
 async function start(){
  if(!available||!agree||active.current||!ids?.includes(topic)||document.visibilityState==='hidden')return
  const r={courseSessionId:topic,canResume:geminiOwnerPracticeCanResume(program,topic),micMuted:false,ready:false,closed:false,context:null,stream:null,socket:null,abort:new AbortController(),input:'',output:'',interim:'',reconnects:0,started:false,resumeHandle:null}
  active.current=r;setMicMuted(false);setPhase('connecting');setNotice('');setTurns([]);setDrafts({user:'',assistant:''});setRemaining(null)
  const current=()=>active.current===r&&!r.closed
  r.visibilityHandler=()=>{if(document.visibilityState==='hidden')stop(r)}
  document.addEventListener('visibilitychange',r.visibilityHandler)
  let step='audio'
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio||!navigator.mediaDevices?.getUserMedia){stop(r,'error','mic');return}
   prepareCoachIos27LiveDuplex(navigator)
   r.context=new Audio({latencyHint:'interactive'})
   const resumed=r.context.resume();void resumed.catch(()=>{})
   step='mic'
   r.stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   if(!current()){r.stream.getTracks().forEach(track=>track.stop());return}
   step='audio';await resumed;if(!current())return
   activateCoachIos27LiveDuplex(navigator)
   const resampler=new GeminiLivePcmResampler(r.context.sampleRate)
   r.player=new GeminiLivePcmPlayer(r.context,{
    onStart:()=>{if(current())setPhase('speaking')},onEnd:()=>{if(current()&&r.ready)setPhase('listening')},onError:()=>stop(r,'error','playback')
   })
   r.player.setMuted(mutedRef.current)
   const capture=chunk=>{
    if(!current()||!r.ready||r.socket?.readyState!==1||r.micMuted)return
    if(Date.now()>=r.expiresAtMs){stop(r);return}
    try{
     if(r.socket.bufferedAmount>200000)throw Error()
     const pcm=resampler.push(chunk instanceof Float32Array?chunk:new Float32Array(chunk))
     if(pcm.length)r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)))
    }catch{stop(r,'error','buffer')}
   }
   if(r.context.audioWorklet?.addModule&&typeof window.AudioWorkletNode==='function'){
    try{
     await r.context.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js')
     if(!current())return
     r.node=new window.AudioWorkletNode(r.context,'holistic-gemini-live-capture')
     r.node.port.onmessage=e=>capture(e.data)
    }catch{r.node=null}
   }
   if(!current())return
   if(!r.node){
    r.node=r.context.createScriptProcessor(2048,1,1)
    r.node.onaudioprocess=e=>capture(new Float32Array(e.inputBuffer.getChannelData(0)))
   }
   r.sink=r.context.createGain();r.sink.gain.value=0;r.sink.connect(r.context.destination)
   r.node.connect(r.sink);r.source=r.context.createMediaStreamSource(r.stream);r.source.connect(r.node)
   step='NATIVE_TOKEN_NETWORK'
   const response=await fetch('/api/app/my-coach/native-live-token'+query,{
    method:'POST',credentials:'same-origin',cache:'no-store',signal:r.abort.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({type:'hh_anti_stress_native_enter',accountId,personaId,locale,courseSessionId:r.courseSessionId,adult:true,nonpersonalOnly:true,voiceConsent:true})
   })
   const token=await response.json().catch(()=>null)
   if(!current())return
   if(!response.ok){stop(r,'error',token?.error||'NATIVE_TOKEN_UNAVAILABLE');return}
   step='NATIVE_TOKEN_INVALID'
   const now=Date.now()
   if(token?.schema!=='HH_OWNER_NATIVE_DIRECT_V1'||token.model!=='gemini-3.1-flash-live-preview'||
      token.courseSessionId!==r.courseSessionId||token.sessionSeconds!==geminiOwnerPracticeWindow(program,r.courseSessionId)||
      !Number.isSafeInteger(token.expiresAtMs)||token.expiresAtMs<=now||token.expiresAtMs-now>token.sessionSeconds*1000||
      !Number.isSafeInteger(token.connectUntilMs)||token.connectUntilMs<=now||token.connectUntilMs>=token.expiresAtMs)throw Error()
   geminiLiveSocketUrl(token.token)
   geminiOwnerPracticeSetup(token.model,token.voiceName,locale,program,r.courseSessionId)
   r.token=token;r.expiresAtMs=token.expiresAtMs
   const tick=()=>{if(current())setRemaining(Math.max(0,Math.ceil((r.expiresAtMs-Date.now())/1000)))}
   tick();r.interval=setInterval(tick,1000)
   r.timer=setTimeout(()=>stop(r),Math.max(1,r.expiresAtMs-now))
   connect(r)
  }catch{stop(r,'error',step)}
 }
 if(!capability||!t||!ids)return null
 if(!available)return <section className={styles.nativeRehearsal} data-coach-native-rehearsal={program}><strong>{title}</strong><p role="status">{safeError(t,capability.reason)}</p><button type="button" onClick={()=>setAttempt(n=>n+1)}>{t.retry}</button></section>
 const previous=progress?.sessions?.some(s=>s.elapsedSeconds>0)
 const busy=phase==='connecting'||phase==='reconnecting'
 const micLabel=running?(micMuted?labels.unmuteMic:labels.muteMic):labels.start
 return <section className={styles.nativeRehearsal} data-coach-native-rehearsal={program} data-owner-direct-audio="true" data-owner-native-call>
  <div className={styles.nativeCallHeading}>
   <strong>{title}</strong>
   <small>Gemini Live · {clock(remaining??geminiOwnerPracticeWindow(program,topic))}</small>
  </div>
  {program==='anti-stress'&&<small>{mini?'3 '+unit:(ANTI_STRESS_COURSE.durationSeconds/60)+' '+unit+' · '+(locale==='ru'?'три занятия по 15 мин':'three 15-minute lessons')}</small>}
  {ids.length>1&&<select value={topic} disabled={running} onChange={e=>{setTopic(e.target.value);setTurns([]);setDrafts({user:'',assistant:''});setNotice('');setPhase('idle')}} aria-label={title}>
   {ids.map((id,i)=><option key={id} value={id}>{program==='anti-stress'?(i+1)+'. ':''}{t.topics[program][i]} · {geminiOwnerPracticeWindow(program,id)/60} {unit}</option>)}
  </select>}
  {portraitVisible&&<div className={styles.nativePracticePortrait}><MyCoachMotionMedia personaId={personaId} phase={phase==='speaking'||phase==='listening'?phase:'idle'} context="session"/></div>}
  <div className={styles.nativeCallDock} data-coach-call-dock>
   <button type="button" className={styles.nativeRoundControl} aria-label={portraitVisible?labels.hideVideo:labels.video} title={portraitVisible?labels.hideVideo:labels.video} aria-pressed={portraitVisible} onClick={()=>setPortraitVisible(v=>!v)}>{portraitVisible?<Video size={22}/>:<VideoOff size={22}/>}</button>
   <div className={dialogue.voiceCenter} data-voice-active={running?'true':undefined}>
    <div data-my-coach-voice={busy?'loading':running?phase:'idle'}>
     <button type="button" disabled={busy||(!running&&!agree)} aria-label={micLabel} title={micLabel} aria-pressed={running&&!micMuted} onClick={()=>running?toggleMicrophone():void start()}>
      {busy?<LoaderCircle size={30} className={styles.nativeLoading}/>:running?(micMuted?<MicOff size={30}/>:<Mic size={30} data-coach-microphone-icon/>):<Play size={30} fill="currentColor"/>}<span>{micLabel}</span>
     </button>
    </div>
   </div>
   <button type="button" className={styles.nativeRoundControl} aria-label={muted?labels.unmute:labels.mute} title={muted?labels.unmute:labels.mute} aria-pressed={!muted} onClick={toggleSpeaker}>{muted?<VolumeX size={22}/>:<Volume2 size={22}/>}</button>
   <button type="button" className={styles.nativeHangup} disabled={!running} aria-label={t.stop} title={t.stop} onClick={()=>stop(active.current)}><PhoneOff size={22}/></button>
  </div>
  {phase!=='idle'&&<p className={styles.nativeCallStatus} role="status">{notice||t[phase]||t.ended}{remaining!==null?' · '+clock(remaining):''}</p>}
  {!running&&<div className={styles.nativeCallConsent}><label><input type="checkbox" checked={agree} onChange={e=>setAgree(e.target.checked)}/><span>{labels.consent} {locale==='ru'?'Не сообщайте личные, медицинские или конфиденциальные сведения.':'Do not share personal, health or confidential information.'}</span></label></div>}
  <div className={dialogue.conversationPanel}>
   <section className={dialogue.liveTranscript} data-coach-live-transcript aria-label={t.transcript}>
    <div className={dialogue.transcriptHeading}><MessageCircle size={18} aria-hidden="true"/><strong>{t.transcript}</strong>{running&&<span>{t[phase]}</span>}</div>
    <div ref={transcriptRef} className={dialogue.transcriptFeed+' '+styles.nativePracticeFeed} role="log" aria-live="polite" aria-relevant="additions">
     {turns.map((turn,i)=><div key={i} className={turn.role==='user'?dialogue.transcriptUser:dialogue.transcriptCoach}><strong>{t[turn.role==='user'?'you':'coach']}</strong><p>{turn.text}</p></div>)}
     {drafts.user&&<div className={dialogue.transcriptInterim} aria-live="off"><strong>{t.you}</strong><p>{drafts.user}</p></div>}
     {drafts.assistant&&<div className={dialogue.transcriptCoach} aria-live="off"><strong>{t.coach}</strong><p>{drafts.assistant}</p></div>}
     {!turns.length&&!drafts.user&&!drafts.assistant&&<p className={dialogue.transcriptHint}>{t.empty}</p>}
    </div>
    <small className={styles.nativeLocalNotice}>{t.local}</small>
   </section>
  </div>
  {previous&&<details><summary>{t.prior}</summary>{progress.sessions.map((session,i)=><p key={session.id}>{t.topics.clarity[i]} · {clock(session.elapsedSeconds)} / 20:00</p>)}</details>}
  <details className={styles.nativePrivacy}><summary>{labels.details}</summary><p>{t.notice}</p></details>
 </section>
}
