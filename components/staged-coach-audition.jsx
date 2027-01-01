'use client'
import {useEffect,useRef,useState} from 'react'
import {GeminiLivePcmPlayer,GeminiLivePcmResampler,geminiLivePcmMessage,geminiLiveSocketUrl,geminiOwnerPracticeSetup,geminiLiveStartMessage,readGeminiLiveServerMessage} from '@/lib/coaching/gemini-live-transport.mjs'

import {standardVoiceNotice} from '@/lib/coaching/standard-voice-status.mjs'
import {GeminiLiveSpeakerGuard} from '@/lib/coaching/gemini-live-echo.mjs'
import {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,restoreCoachIos27LiveDuplex} from '@/lib/personal-coaching/coach-ios-live-duplex.mjs'
import {acceptStagedAuditionToken} from '@/lib/coaching/staged-audition-response.mjs'
import {selectStagedAuditionPersona} from '@/lib/coaching/staged-audition-navigation.mjs'
import CarmenSessionPresence from './carmen-session-presence'
import {ownerDianaContextualPresence,contextualPresenceRole,contextualPresenceMetadataMatches} from '@/lib/coaching/coach-contextual-presence.mjs'
import motionStyles from './my-coach-motion-media.module.css'

const endpoint='/api/app/my-coach/native-live-token?mode=coach-audition'
const words={
 ru:{title:'Проверка живого голоса',intro:'Только для владельца. Тест Gemini Live: 18+, только вымышленные примеры. Google может использовать аудио для улучшения моделей. Не сообщайте личные, медицинские или конфиденциальные данные. Сайт не сохраняет разговор. Это ещё не допуск коуча.',consent:'Согласен на неперсональный голосовой тест',choose:'Выберите коуча',start:'Начать проверку',stop:'Завершить тест',loading:'Проверка доступа…',denied:'Требуется вход владельца или режим недоступен.',microphone:'Ждём разрешение на микрофон',connecting:'Подключение к Gemini…',ready:'Можно говорить',speaking:'Коуч говорит',ended:'Проверка завершена',failed:'Не удалось провести проверку. Можно повторить запуск.',archive:'Записанное приветствие для сравнения',back:'Вернуться к коучам'},
 en:{title:'Live voice audition',intro:'Owner only. Gemini Live test: 18+, fictional examples only. Google may use audio to improve models. Do not share personal, health or confidential information. The site does not save the conversation. This is not coach admission.',consent:'I consent to a nonpersonal voice test',choose:'Select a coach',start:'Start audition',stop:'End test',loading:'Checking access…',denied:'Owner sign-in is required or the mode is unavailable.',microphone:'Waiting for microphone permission',connecting:'Connecting to Gemini…',ready:'Ready to speak',speaking:'Coach speaking',ended:'Audition ended',failed:'The audition failed. You can retry.',archive:'Recorded greeting for comparison',back:'Back to coaches'}
}
function clean(r){
 if(!r)return
 r.closed=true;r.abort.abort();clearTimeout(r.timer)
 if(r.socket){r.socket.onmessage=null;r.socket.onclose=null;r.socket.onerror=null;r.socket.onopen=null;try{r.socket.close()}catch{}}
 try{r.player?.stop()}catch{}
 try{r.processor?.disconnect()}catch{}
 try{r.input?.disconnect()}catch{}
 try{r.sink?.disconnect()}catch{}
 r.stream?.getTracks().forEach(t=>t.stop())
 if(r.context){
  void r.context.close().catch(()=>{})
  restoreCoachIos27LiveDuplex(navigator)
 }
}
// The existing verified-owner discovery is the only entrance. The visual
// mirror observes neutral audition phases, without touching audio or tokens.
function DianaAuditionMotion({pack,phase,opening}){
 const [allowed,setAllowed]=useState(false),[ready,setReady]=useState(false)
 useEffect(()=>{
  const preference=window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const sync=()=>setAllowed(!preference?.matches&&document.visibilityState!=='hidden')
  sync();preference?.addEventListener?.('change',sync);document.addEventListener('visibilitychange',sync)
  return()=>{preference?.removeEventListener?.('change',sync);document.removeEventListener('visibilitychange',sync)}
 },[])
 const kind=phase==='speaking'?(opening?'greeting':'understanding'):'listening'
 const role=contextualPresenceRole(pack,{kind})
 return <div style={{position:'relative',aspectRatio:'1 / 1',maxWidth:320,width:'100%',overflow:'hidden',borderRadius:12}}>
  <span className={motionStyles.media} data-coach-motion-media="diana" data-coach-owner-audition-motion={role} data-coach-motion-ready={ready?'true':'false'} aria-hidden="true">
   <img src={pack.poster} className={motionStyles.poster} alt="" draggable={false}/>
   <CarmenSessionPresence clips={pack.clips} metadataMatches={contextualPresenceMetadataMatches} desired={role} enabled={allowed&&Boolean(role)&&!['ended','failed'].includes(phase)} onReady={setReady}/>
  </span>
 </div>
}
export default function StagedCoachAudition({locale,initialPersonaId=null,studioDraftId=null,studioChoice=null}){
 const studio=Boolean(studioDraftId)
 const selectedEndpoint=studio?'/api/admin/my-coach/coaches/audition':endpoint
 const t=words[locale]||words.en,active=useRef(null)
 const [access,setAccess]=useState(null),[choice,setChoice]=useState(''),[consent,setConsent]=useState(false)
 const [phase,setPhase]=useState(studio?'idle':'loading'),[error,setError]=useState('')
 useEffect(()=>{
  if(studio)return()=>{clean(active.current);active.current=null}
  const controller=new AbortController()
  fetch(endpoint,{credentials:'same-origin',cache:'no-store',signal:controller.signal}).then(async response=>{
   if(!response.ok)throw Error()
   const data=await response.json(),choices=data.choices?.[locale]
   const selectedId=selectStagedAuditionPersona(choices,initialPersonaId)
   if(!data.accountId||!selectedId)throw Error()
   if(!controller.signal.aborted){setAccess({accountId:data.accountId,choices});setChoice(selectedId);setPhase('idle')}
  }).catch(()=>{if(!controller.signal.aborted)setPhase('denied')})
  return()=>{controller.abort();clean(active.current);active.current=null}
 },[locale,initialPersonaId,studio])
 const selected=studio?studioChoice:access?.choices.find(c=>c.personaId===choice)
 const visualPack=!studio&&access&&selected?ownerDianaContextualPresence(selected.personaId,selected.presentationVersion):null
 const busy=['microphone','connecting','ready','speaking'].includes(phase)
 const studioError={
  NATIVE_TOKEN_STUDIO_REVISION_CHANGED:['Ревизия коуча изменилась.','The coach revision changed.'],
  NATIVE_TOKEN_STUDIO_SCENARIO_REVISION_CHANGED:['Ревизия сценария изменилась.','The scenario revision changed.'],
  NATIVE_TOKEN_STUDIO_SCENARIO_INVALID:['Компилятор отклонил сохранённый сценарий.','The saved scenario failed compilation.'],
  NATIVE_TOKEN_STUDIO_SCENARIO_INTERACTIVE:['Для интерактивных полей нужна проверка в полном сценарии.','Interactive fields require a full scenario test.'],
  NATIVE_TOKEN_STUDIO_SCENARIO_UNAVAILABLE:['Черновик сценария недоступен.','The scenario draft is unavailable.'],
 }[error]?.[locale==='ru'?0:1]
 const denial=studioError||(error==='NATIVE_TOKEN_STUDIO_REVISION_CHANGED'?(locale==='ru'?'Откройте актуальную версию.':'Reload the latest saved draft.'):null)||standardVoiceNotice(error.replace(/^NATIVE_TOKEN_/,'').toLowerCase(),locale)||
  (error==='MICROPHONE_PERMISSION'?(locale==='ru'?'Микрофон недоступен или разрешение отклонено.':'Microphone access is unavailable or was denied.'):null)
 function finish(r,next='ended',code=''){
  if(active.current!==r)return
  clean(r);active.current=null;setPhase(next);setError(code)
 }
 async function start(){
  if(!consent||!selected||active.current)return
  const r={abort:new AbortController(),closed:false,ready:false,opening:true,heardOpening:false,guard:new GeminiLiveSpeakerGuard()}
  active.current=r;setError('');setPhase('microphone')
  try{
   const Context=window.AudioContext||window.webkitAudioContext
   if(!Context||!navigator.mediaDevices?.getUserMedia)throw Error('AUDIO_UNAVAILABLE')
   prepareCoachIos27LiveDuplex(navigator)
   r.context=new Context()
   const resumed=r.context.resume()
   const microphone=navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false}).then(stream=>{
    if(r.closed)stream.getTracks().forEach(track=>track.stop())
    else r.stream=stream
   },()=>{throw Error('MICROPHONE_PERMISSION')})
   await Promise.all([resumed,microphone])
   if(r.closed)return
   setPhase('connecting')
   activateCoachIos27LiveDuplex(navigator)
   for(const track of r.stream.getAudioTracks())track.addEventListener('ended',()=>finish(r,'failed','MICROPHONE_ENDED'),{once:true})
   const consentFields={adult:true,nonpersonalOnly:true,voiceConsent:true}
   const scenario=selected.scenario
   const entry=studio
    ?{type:'hh_studio_coach_audition_enter',draftId:studioDraftId,revision:selected.revision,locale,...consentFields,
      ...(scenario?{scenario:{id:scenario.id,revision:scenario.revision}}:{})}
    :{type:'hh_staged_coach_audition_enter',accountId:access.accountId,personaId:selected.personaId,locale,...consentFields}
   r.timer=setTimeout(()=>finish(r,'failed','TOKEN_TIMEOUT'),12000)
   const response=await fetch(selectedEndpoint,{method:'POST',credentials:'same-origin',cache:'no-store',signal:r.abort.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(entry)})
   const token=await response.json()
   if(!response.ok)throw Error(typeof token.error==='string'&&/^NATIVE_TOKEN_[A-Z_]+$/.test(token.error)?token.error:'TOKEN_UNAVAILABLE')
   if(r.closed)return
   clearTimeout(r.timer)
   if(!acceptStagedAuditionToken(token,selected,{locale,studio}))throw Error('IDENTITY_MISMATCH')
   r.player=new GeminiLivePcmPlayer(r.context,{
    onStart:()=>{
     if(active.current!==r)return
     r.heardOpening=true
     r.guard.protect(performance.now())
     setPhase('speaking')
    },
    onEnd:()=>{
     r.guard.protect(performance.now())
     if(active.current===r&&!r.opening)setPhase('ready')
    },
    onError:()=>finish(r,'failed','PLAYBACK'),
   })
   const resampler=new GeminiLivePcmResampler(r.context.sampleRate)
   r.input=r.context.createMediaStreamSource(r.stream)
   r.processor=r.context.createScriptProcessor(2048,1,1);r.sink=r.context.createGain();r.sink.gain.value=0
   r.input.connect(r.processor);r.processor.connect(r.sink);r.sink.connect(r.context.destination)
   r.processor.onaudioprocess=e=>{
    if(!r.ready||r.opening||r.closed||r.socket?.readyState!==WebSocket.OPEN||r.guard.blocks(performance.now(),r.player.playing))return
    if(r.socket.bufferedAmount>128000){finish(r,'failed','BUFFER');return}
    try{const pcm=resampler.push(e.inputBuffer.getChannelData(0));if(pcm.length)r.socket.send(JSON.stringify(geminiLivePcmMessage(pcm)))}catch{finish(r,'failed','MIC')}
   }
   r.socket=new WebSocket(geminiLiveSocketUrl(token.token));r.socket.binaryType='arraybuffer'
   r.timer=setTimeout(()=>finish(r,'failed','SETUP_TIMEOUT'),Math.min(15000,Math.max(1,token.expiresAtMs-Date.now())))
   r.socket.onopen=()=>{try{r.socket.send(JSON.stringify(geminiOwnerPracticeSetup(token.model,token.voiceName,locale,'acquaintance','acquaintance_public',null,null,selected.personaId)))}catch{finish(r,'failed','SETUP')}}
   r.socket.onmessage=e=>{
    if(r.closed)return
    try{
     const frame=readGeminiLiveServerMessage(e.data,locale)
     if(frame.setupComplete&&!r.ready){
      r.ready=true;clearTimeout(r.timer)
      r.endsAt=Math.min(Date.now()+180000,token.expiresAtMs)
      r.timer=setTimeout(()=>finish(r,'failed','NO_LIVE_GREETING'),Math.min(15000,Math.max(1,r.endsAt-Date.now())))
      r.socket.send(JSON.stringify(geminiLiveStartMessage()))
     }
     if(frame.interrupted)r.player.stop()
     if(r.ready)frame.audio.forEach(chunk=>r.player.append(chunk))
     if(r.ready&&r.opening&&frame.turnComplete){
      if(!r.heardOpening&&!r.player.playing){finish(r,'failed','NO_LIVE_GREETING');return}
      r.opening=false
      clearTimeout(r.timer)
      r.timer=setTimeout(()=>finish(r),Math.max(1,r.endsAt-Date.now()))
      if(!r.player.playing)setPhase('ready')
     }
     if(frame.goAway)finish(r,'failed','PROVIDER_WINDOW')
    }catch{finish(r,'failed','FRAME')}
   }
   r.socket.onerror=()=>finish(r,'failed','SOCKET');r.socket.onclose=()=>finish(r,'failed','CONNECTION_CLOSED')
  }catch(e){if(!r.closed)finish(r,'failed',typeof e?.message==='string'&&/^[A-Z_]{1,48}$/.test(e.message)?e.message:'AUDIO_OR_TOKEN')}
 }
 return <main style={{maxWidth:560,margin:'24px auto',padding:20,display:'grid',gap:16}}>
  {studio?<h1>{studioChoice.name} · {studioChoice.voiceName} · {locale.toUpperCase()}</h1>:<h1>{t.title}</h1>}<p>{t.intro}</p>
  {studioChoice?.scenario&&<p>{studioChoice.scenario.title} · {locale==='ru'?'Ревизия сценария':'Scenario revision'} {studioChoice.scenario.revision}</p>}
  {access&&<><label>{t.choose}<select disabled={busy} value={choice} onChange={e=>setChoice(e.target.value)} style={{display:'block',width:'100%',padding:12}}>{access.choices.map(c=><option key={c.personaId} value={c.personaId}>{c.name} · {c.voiceName} {c.presentationVersion}</option>)}</select></label>
  {selected&&!busy&&<label>{t.archive}<audio key={choice} controls preload="none" src={'/api/coaching/intro/'+locale+'/'+choice+'-'+selected.presentationVersion} style={{display:'block',width:'100%'}}/></label>}
  </>}
  {visualPack&&<DianaAuditionMotion key={selected.personaId} pack={visualPack} phase={phase} opening={active.current?.opening===true}/>}
  {(access||studio)&&<>
  <label><input type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/> {t.consent}</label>
  {!busy?<button type="button" disabled={!consent||!selected} onClick={start} style={{padding:14}}>{t.start}</button>:<>
  <button type="button" onClick={()=>finish(active.current)} style={{padding:14}}>{t.stop}</button></>}</>}
  <p role="status">{t[phase]||''}{denial?' '+denial:error?' ('+error+')':''}</p>
  {studioChoice?.scenario ? <a href="/admin/my-coach/scenarios">{locale==='ru'?'К сценариям':'Back to scenarios'}</a> :
   <a href={studio?'/admin/my-coach/coaches/'+studioDraftId:'/'+locale+'/my-coach'}>{studio?(locale==='ru'?'К черновику':'Back to draft'):t.back}</a>}
 </main>
}
