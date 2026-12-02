'use client'
import {useEffect,useRef,useState} from 'react'
import {GeminiLivePcmPlayer,GeminiLivePcmResampler,geminiLivePcmMessage} from '@/lib/coaching/gemini-live-transport.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import styles from './my-coach-greeting-gate.module.css'
const paths=Object.freeze({'anti-stress':'/api/app/my-coach/live-relay?mode=anti-stress-native',clarity:'/api/app/my-coach/live-relay?mode=clarity-native',acquaintance:'/api/app/my-coach/live-relay?mode=acquaintance-native'})
const words={
 en:{title:'Anti-Stress · native Gemini Live Free',notice:'Owner rehearsal, 18+ only. Google receives microphone audio and may use it to improve its models. This is not anonymous or clinical care. Speak only nonpersonal, nonconfidential content; do not share client recordings or health information.',agree:'I am 18+ and will use only nonpersonal speech.',start:'Start live microphone',stop:'End',connecting:'Connecting…',listening:'Listening',speaking:'Speaking',ended:'Ended',error:'Live unavailable',topics:['Mini relaxation','Grounding','Calm','Resources']},
 ru:{title:'Антистресс · Gemini Live Free Audio-to-Audio',notice:'Репетиция владельца, только 18+. Google получает звук микрофона и может использовать его для улучшения моделей. Это не анонимизация и не терапия. Говорите только неперсональные и неконфиденциальные фразы; не используйте записи клиентов и не сообщайте сведения о здоровье.',agree:'Мне 18+; буду говорить только неперсональные фразы.',start:'Начать живой разговор',stop:'Завершить',connecting:'Подключение…',listening:'Слушаю',speaking:'Коуч говорит',ended:'Завершено',error:'Живой голос недоступен',topics:['Мини-расслабление','Опора','Спокойствие','Ресурсы']}
}
const topics=Object.freeze({'anti-stress':['anti_stress_mini','anti_stress_ground','anti_stress_calm','anti_stress_resource'],clarity:['clarity_day_1','clarity_day_2','clarity_day_3'],acquaintance:['acquaintance_public']})
const clarityWords=Object.freeze({
 en:{...words.en,title:'Goal Clarity · native Gemini Live Free',notice:'Owner voice practice, 18+ only, three sessions of 20 minutes. Verified time is saved between connections. Google receives microphone audio and may use it to improve its models. Discuss an imaginary example of goal-setting, not your personal profile, real goals, history or confidential information. This records voice practice time, not personal coaching results.',topics:['Discover yourself (fictional)','Find direction and support (fictional)','Define a goal (fictional)']},
 ru:{...words.ru,title:'Ясность цели · Gemini Live Free Audio-to-Audio',notice:'Голосовая практика владельца, 18+, три занятия по 20 минут. Подтверждённое время сохраняется при переподключении. Google получает звук микрофона и может использовать его для улучшения моделей. Обсуждайте вымышленный пример постановки цели, а не свой профиль, реальные цели, историю или конфиденциальные сведения. Сохраняется время голосовой практики, а не личные результаты коучинга.',topics:['Познать себя (пример)','Понять себя и найти опору (пример)','Определить цель (пример)']}
})
const acquaintanceWords=Object.freeze({
 en:{...words.en,title:'Meet your coach · Gemini Live Free',notice:'Owner voice practice, 18+, up to 3 minutes. Google receives the microphone audio and may use it to improve models. Ask about general coaching methods or fictional examples; do not share your name, personal circumstances or confidential information. No private profile is created.',topics:['General introduction to the coach']},
 ru:{...words.ru,title:'Знакомство · Gemini Live Free',notice:'Голосовая практика владельца, 18+, до 3 минут. Google получает звук микрофона и может использовать его для улучшения моделей. Обсуждайте общие методы коучинга и вымышленные примеры без имени, личных обстоятельств и конфиденциальных сведений. Личный профиль не создаётся.',topics:['Общее знакомство с коучем']}
})
const unavailableCopy={
 en:{feature_disabled:'The existing Free Gemini voice configuration is unavailable.',allowance_unavailable:'The shared Free Live allowance is unavailable.',project_reader_unavailable:'The voice configuration is unavailable.',google_read_authorization_required:'The voice configuration is unavailable.',connection_check_failed:'Could not check the voice connection.'},
 ru:{feature_disabled:'Недоступна существующая конфигурация бесплатного голоса Gemini.',allowance_unavailable:'Общий бесплатный лимит Gemini Live недоступен.',project_reader_unavailable:'Конфигурация голосовой связи недоступна.',google_read_authorization_required:'Конфигурация голосовой связи недоступна.',connection_check_failed:'Не удалось проверить голосовое соединение.'}
}
export default function AntiStressNativeRehearsal({accountId,personaId,locale,program='anti-stress',initialTopic=null}){
 const t=(program==='clarity'?clarityWords:program==='acquaintance'?acquaintanceWords:words)[locale],active=useRef(null)
 const ids=topics[program],path=paths[program]
 const [attempt,setAttempt]=useState(0)
 const [capability,setCapability]=useState(null),[agree,setAgree]=useState(false),[topic,setTopic]=useState(ids?.includes(initialTopic)?initialTopic:ids?.[0]),[phase,setPhase]=useState('idle')
 const progress=program==='clarity'?capability?.clarityProgress:null
 const available=capability?.available===true&&capability.model==='gemini-3.1-flash-live-preview'&&(program!=='clarity'||Boolean(progress?.activeSessionId))
 function clean(r){
  if(!r)return
  r.closed=true;r.ready=false;clearTimeout(r.timer)
  if(r.visibilityHandler)document.removeEventListener('visibilitychange',r.visibilityHandler)
  if(r.socket){try{if(r.socket.readyState===1)r.socket.send(JSON.stringify({type:'hh_anti_stress_native_stop'}));r.socket.close()}catch{}}
  if(r.node?.port)r.node.port.onmessage=null
  if(r.node)r.node.onaudioprocess=null
  for(const node of [r.node,r.source,r.sink])try{node?.disconnect()}catch{}
  r.stream?.getTracks().forEach(track=>track.stop());r.player?.stop()
  void r.context?.close().catch(()=>{});restoreCoachIos27LiveDuplex(navigator)
 }
 function stop(r,next='ended'){
  if(active.current!==r)return
  active.current=null;clean(r);setPhase(next)
 }
 useEffect(()=>{
  setCapability(null);setAgree(false);setPhase('idle')
  if(!accountId||!t||!path||!ids?.length)return
  const abort=new AbortController()
  fetch(path,{credentials:'same-origin',cache:'no-store',signal:abort.signal})
   .then(r=>r.ok?r.json():{available:false,reason:'connection_check_failed'}).then(v=>{if(!abort.signal.aborted&&v?.reason!=='owner_required'){setCapability(v);if(v?.clarityProgress?.activeSessionId)setTopic(v.clarityProgress.activeSessionId)}}).catch(()=>{if(!abort.signal.aborted)setCapability({available:false,reason:'connection_check_failed'})})
  return ()=>{abort.abort();const r=active.current;active.current=null;clean(r)}
 },[accountId,personaId,locale,program,t,path,ids,attempt])
 // Re-read actual server settlements, never infer completion from local timers.
 useEffect(()=>{
  if(program!=='clarity'||!['ended','error'].includes(phase)||!accountId)return
  const abort=new AbortController()
  fetch(path,{credentials:'same-origin',cache:'no-store',signal:abort.signal})
   .then(r=>r.ok?r.json():null).then(v=>{if(!abort.signal.aborted&&v){setCapability(v);if(v.clarityProgress?.activeSessionId)setTopic(v.clarityProgress.activeSessionId)}}).catch(()=>{})
  return ()=>abort.abort()
 },[phase,accountId,path,program])
 function requestStop(r){
  if(program!=='clarity'||r?.socket?.readyState!==1){stop(r);return}
  if(r.stopping)return
  r.stopping=true;r.ready=false;clearTimeout(r.timer)
  r.stream?.getTracks().forEach(track=>track.stop());r.player?.stop()
  try{r.socket.send(JSON.stringify({type:'hh_anti_stress_native_stop'}));setPhase('settling');r.timer=setTimeout(()=>stop(r,'error'),5000)}
  catch{stop(r,'error')}
 }
 async function start(){
  if(!available||!agree||active.current||!ids?.includes(topic)||document.visibilityState==='hidden'||(program==='clarity'&&topic!==progress?.activeSessionId))return
  const r={ready:false,closed:false,context:null,stream:null,socket:null,visibilityHandler:null}
  active.current=r;setPhase('connecting')
  const current=()=>active.current===r&&!r.closed
  r.visibilityHandler=()=>{if(document.visibilityState==='hidden')stop(r)}
  document.addEventListener('visibilitychange',r.visibilityHandler)
  try{
   const Audio=window.AudioContext||window.webkitAudioContext
   if(!Audio||!navigator.mediaDevices?.getUserMedia)throw Error()
   prepareCoachIos27LiveDuplex(navigator)
   r.context=new Audio({latencyHint:'interactive'})
   const resumed=r.context.resume();void resumed.catch(()=>{})
   r.stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
   if(!current()){r.stream.getTracks().forEach(track=>track.stop());return}
   await resumed;if(!current())return
   activateCoachIos27LiveDuplex(navigator)
   const resampler=new GeminiLivePcmResampler(r.context.sampleRate)
   r.player=new GeminiLivePcmPlayer(r.context,{
    onStart:()=>{if(current())setPhase('speaking')},onEnd:()=>{if(current()&&r.ready)setPhase('listening')},onError:()=>stop(r,'error')
   })
   const capture=chunk=>{
    if(!current()||!r.ready||r.socket?.readyState!==1)return
    try{
     if(r.socket.bufferedAmount>200000)throw Error()
     const pcm=resampler.push(chunk instanceof Float32Array?chunk:new Float32Array(chunk))
     if(pcm.length)r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)))
    }catch{stop(r,'error')}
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
   const url=new URL(path,window.location.origin);url.protocol=url.protocol==='https:'?'wss:':'ws:'
   r.socket=new WebSocket(url)
   r.socket.onopen=()=>{if(current())r.socket.send(JSON.stringify({type:'hh_anti_stress_native_enter',accountId,personaId,locale,courseSessionId:topic,adult:true,nonpersonalOnly:true,voiceConsent:true}))}
   r.socket.onmessage=e=>{
    if(!current())return
    try{
     const packet=JSON.parse(e.data)
     if(r.stopping&&['hh_anti_stress_native_audio','hh_anti_stress_native_interrupted'].includes(packet.type))return
     if(packet.type==='hh_anti_stress_native_ready'&&!r.ready&&!r.stopping&&Number.isSafeInteger(packet.remainingMs)&&packet.remainingMs>0&&packet.remainingMs<=(program==='clarity'?600000:180000)){
      r.ready=true;clearTimeout(r.timer);r.timer=setTimeout(()=>requestStop(r),packet.remainingMs);setPhase('listening')
     }else if(packet.type==='hh_anti_stress_native_audio'&&r.ready){if(!r.player.append(packet.data))throw Error()}
     else if(packet.type==='hh_anti_stress_native_interrupted'&&r.ready){r.player.stop();setPhase('listening')}
     else if(packet.type==='hh_anti_stress_native_end')stop(r,packet.verified?'ended':'error')
     else if(packet.type==='hh_anti_stress_native_error')stop(r,'error')
     else throw Error()
    }catch{stop(r,'error')}
   }
   r.socket.onerror=()=>stop(r,'error');r.socket.onclose=()=>stop(r,'error')
   r.timer=setTimeout(()=>stop(r,'error'),30000)
  }catch{stop(r,'error')}
 }
 if(!capability||!t||!ids)return null
 const reason=unavailableCopy[locale]?.[capability.reason]
 if(!available&&!progress?.complete)return reason?<section className={styles.nativeRehearsal} data-coach-native-rehearsal={program}><strong>{t.title}</strong><p role="status">{reason}</p><button type="button" onClick={()=>setAttempt(n=>n+1)}>{locale==='ru'?'Проверить голос снова':'Check voice again'}</button>{['feature_disabled','connection_check_failed','google_read_authorization_required','project_reader_unavailable'].includes(capability.reason)&&<a href="/api/app/my-coach/google-free-proof?check=key" target="_blank" rel="noopener noreferrer">{locale==='ru'?'Проверить ключ Gemini':'Check Gemini key'}</a>}</section>:null
 const running=['connecting','listening','speaking','settling'].includes(phase)
 return <section className={styles.nativeRehearsal} data-coach-native-rehearsal={program}>
  <strong>{t.title}</strong><p>{t.notice}</p>
  <p>{locale==='ru'?'Используется ключ, подтверждённый владельцем как Free Tier. Текущий биллинг автоматически не проверяется. Если тариф изменён, не начинайте разговор.':'Uses the owner-confirmed Free Tier key. Billing is not checked automatically. Do not start if the project tier has changed.'}</p>
  <select value={topic} disabled={running} onChange={e=>setTopic(e.target.value)} aria-label={t.title}>
   {ids.map((id,i)=><option key={id} value={id} disabled={Boolean(progress)&&id!==progress.activeSessionId}>{t.topics[i]}</option>)}
  </select>
  {progress&&<div>{progress.sessions.map((session,i)=><p key={session.id}>{i+1}. {t.topics[i]} · {Math.floor(session.elapsedSeconds/60)}:{String(session.elapsedSeconds%60).padStart(2,'0')} / 20:00</p>)}</div>}
  <label><input type="checkbox" checked={agree} disabled={running||progress?.complete} onChange={e=>setAgree(e.target.checked)}/>{t.agree}</label>
  <button type="button" disabled={phase==='settling'||Boolean(progress?.complete)||(!running&&!agree)} onClick={()=>running?requestStop(active.current):void start()}>{running?t.stop:program==='clarity'&&progress?.sessions?.some(v=>v.id===topic&&v.elapsedSeconds>0)?(locale==='ru'?'Продолжить голосовое занятие':'Continue live voice session'):t.start}</button>
  {progress?.complete&&<p role="status">{locale==='ru'?'60 минут голосовой практики завершены.':'60 minutes of voice practice complete.'}</p>}
  {phase!=='idle'&&<p role="status">{phase==='settling'?(locale==='ru'?'Сохраняем подтверждённое время…':'Saving verified time…'):t[phase]}</p>}
  {phase==='error'&&<a href="/api/app/my-coach/google-free-proof?check=key" target="_blank" rel="noopener noreferrer">{locale==='ru'?'Проверить ключ Gemini':'Check Gemini key'}</a>}
 </section>
}
