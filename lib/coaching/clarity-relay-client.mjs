import {miniLiveViewMatches,miniLiveRecoveryMatches} from './anti-stress-mini-live-view.mjs'
import {readCoachingAllowanceNotice} from './coaching-allowance-live.mjs'
import {isGeminiLivePcmMessage} from './gemini-live-transport.mjs'

// Browser-side control protocol for the existing owner-authenticated relay.
// No provider credentials, persistence, auto-reconnect or microphone access.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const id=v=>typeof v==='string'&&UUID.test(v)
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const exact=(v,keys)=>obj(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const invalid=()=>{throw Error('CLARITY_RELAY_CLIENT_INVALID')}
const MAX_BUFFERED_SOCKET_BYTES=200000
// The private analysis relay can admit up to 720 seconds per connection.
// Observe its actual server deadline, with a bounded 5s terminal ACK margin.
// This does not extend the server lease or allow a new connection.
const ANALYSIS_OBSERVATION_MAX_MS=725000
const canSend=s=>Number.isSafeInteger(s.bufferedAmount)&&s.bufferedAmount>=0&&s.bufferedAmount<=MAX_BUFFERED_SOCKET_BYTES
export function createClarityRelayClient({accountId,runId=null,protocolId=null,day,body,minimumElapsedMs=0}){
 if(!id(accountId)||!(runId===null||id(runId))||!(protocolId===null||id(protocolId))||
    (runId===null&&(day!==1||protocolId!==null||minimumElapsedMs!==0))||
    ![1,2,3].includes(day)||!Number.isSafeInteger(minimumElapsedMs)||minimumElapsedMs<0||minimumElapsedMs>=1200000||
    !obj(body)||body.courseSessionId!=='clarity_day_'+day||body.consent!==true||body.voiceConsent!==true||
    body.trainingUseConsent!==true)invalid()
 const entry=JSON.stringify({type:'hh_clarity_enter',accountId,runId,day,body})
 if(entry.length>4096)invalid()
 let phase='entry',binding=null,decision=null,elapsedMs=minimumElapsedMs,committed=false,visit=null
 function receive(raw){
  if(phase==='closed'||phase==='paused'||phase==='time_limit')invalid()
  if(typeof raw!=='string'||raw.length>400000)invalid()
  let msg;try{msg=JSON.parse(raw)}catch{invalid()}
  if(exact(msg,['type'])&&msg.type==='hh_clarity_unavailable'){phase='closed';return {kind:'unavailable'}}
  if(phase==='entry'&&exact(msg,['type','runId','day','protocolId'])&&msg.type==='hh_clarity_selection'){
   if(!id(msg.runId)||!id(msg.protocolId)||msg.runId===msg.protocolId||msg.day!==day||
      (runId!==null&&msg.runId!==runId)||(protocolId!==null&&msg.protocolId!==protocolId))invalid()
   binding=Object.freeze({runId:msg.runId,day,protocolId:msg.protocolId});phase='selected'
   return {kind:'selection',binding} // candidate, not durable enrollment
  }
  if(phase==='selected'&&exact(msg,['type','decision'])&&msg.type==='hh_clarity_ready'){
   if(!['start','continue'].includes(msg.decision)||(runId===null&&msg.decision!=='start')||
      (minimumElapsedMs>0&&msg.decision!=='continue'))invalid()
   decision=msg.decision;phase='ready';return {kind:'ready',decision}
  }
  if(['consenting','active','pausing'].includes(phase)&&msg?.type==='hh_clarity_clock'&&(exact(msg,['type','day','elapsedMs','status'])||exact(msg,['type','day','elapsedMs','status','visitId','coachId']))){
   const tagged=Object.hasOwn(msg,'visitId')
   if((visit&&!tagged)||(tagged&&(!id(msg.visitId)||msg.coachId!==body.personaId||(visit&&visit.visitId!==msg.visitId))))invalid()
   if(msg.day!==day||!Number.isSafeInteger(msg.elapsedMs)||msg.elapsedMs<elapsedMs||msg.elapsedMs>1200000||
      !['active','paused','time_limit'].includes(msg.status)||(msg.status==='time_limit')!==(msg.elapsedMs===1200000)||
      (phase==='consenting'&&(msg.status!=='active'||(runId===null&&msg.elapsedMs!==0))))invalid()
   // A durable begin ACK may race a local pause. Accept its time without
   // reopening capture; only a terminal pause ACK releases this interlock.
   elapsedMs=msg.elapsedMs;committed=true
   if(tagged)visit=Object.freeze({visitId:msg.visitId,coachId:msg.coachId})
   if(phase==='pausing'&&msg.status==='active')return {kind:'clock',binding,elapsedMs,status:'pausing',...(visit||{})}
   phase=msg.status
   return {kind:'clock',binding,elapsedMs,status:phase,...(visit||{})}
  }
  const allowance=readCoachingAllowanceNotice(msg,phase)
  if(allowance)return allowance
  if(exact(msg,['serverContent'])&&obj(msg.serverContent)){
   if(phase==='active')return {kind:'provider',packet:raw}
   // A packet already in flight may arrive before the durable stop ACK.
   // Keep it distinguishable for private transcript handling, but never
   // feed it into live playback or treat it as a completed/confirmed turn.
   if(phase==='pausing')return {kind:'draining-provider',packet:raw,playAudio:false}
  }
  invalid()
 }
 function consent({foreground,explicitPlay}={}){
  if(phase!=='ready'||foreground!==true||explicitPlay!==true)invalid()
  phase='consenting';return JSON.stringify({type:'hh_clarity_consent',decision})
 }
 function requestStop(type){
  if(!['active','consenting'].includes(phase))invalid()
  phase='pausing';return JSON.stringify({type})
 }
 function pause(){return requestStop('hh_clarity_pause')}
 function changeCoach(){return requestStop('hh_clarity_change_coach')}
 function close(){phase='closed'}
 return Object.freeze({entry,receive,consent,pause,changeCoach,close,
  snapshot:()=>({phase,binding,elapsedMs,committed,canSendAudio:phase==='active'})})
}


// The browser connects only to its own origin. No vendor token, raw setup,
// Director packet, clock write, fallback mint or automatic reconnect.
export function connectClarityBrowserRelay({selection,explicitPlay,isForeground,onClock,onProvider,
 onSelection=()=>{},onDrainingProvider=()=>{},onClosed=()=>{},onAllowance=()=>{},onAcquaintanceCommit=()=>{},onMiniCommit=()=>{},
 origin=globalThis.location?.origin,WebSocketImpl=globalThis.WebSocket,
 schedule=setTimeout,cancel=clearTimeout,now=Date.now,documentTarget=globalThis.document,windowTarget=globalThis.window}={}){
 if(explicitPlay!==true||typeof isForeground!=='function'||isForeground()!==true||
    typeof onClock!=='function'||typeof onProvider!=='function'||typeof onClosed!=='function'||
    typeof WebSocketImpl!=='function'||typeof origin!=='string'||!/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]{1,5})?$/.test(origin)||
    (globalThis.location?.origin&&origin!==globalThis.location.origin))invalid()
 const analysis=selection?.mode==='analysis',express=analysis||selection?.mode==='express'
 const acquaintance=selection?.mode==='acquaintance',mini=selection?.mode==='mini'
 const control=express?createExpressRelayClient(selection):mini?createMiniRelayClient(selection):acquaintance?createAcquaintanceRelayClient(selection):createClarityRelayClient(selection)
 const socket=new WebSocketImpl('wss://'+origin.slice(8)+(analysis?'/api/app/my-coach/express-analysis-live':'/api/app/my-coach/live-relay'))
 let done=false,opened=false,consentSent=false,terminalVerified=false,lastClock=null,timer=null
 function clearTimer(){if(timer!==null){cancel(timer);timer=null}}
 function send(raw){if(done||socket.readyState!==1||!canSend(socket))return false;try{socket.send(raw);return true}catch{return false}}
 function finish(reason){
  if(done)return
  done=true;clearTimer()
  documentTarget?.removeEventListener?.('visibilitychange',visibility)
  windowTarget?.removeEventListener?.('pagehide',background)
  windowTarget?.removeEventListener?.('offline',background)
  const snapshot=control.snapshot()
  control.close()
  if(socket.readyState===0||socket.readyState===1)try{socket.close(1000,'course relay closed')}catch{}
  // A candidate or lost connection cannot be promoted to a completed course.
  // After sending consent without an ACK, enrollment may have committed.
  try{onClosed({reason,binding:snapshot.committed?snapshot.binding:null,committed:snapshot.committed,
   elapsedMs:snapshot.committed?snapshot.elapsedMs:null,status:terminalVerified?lastClock.status:consentSent?'unverified':'not_started',terminalVerified})}catch{}
 }
 // A cancelled timer may already be queued by the browser. Only the
 // current watchdog may close this connection.
 let watchdogGeneration=0
 function arm(ms,reason){
  clearTimer();const generation=++watchdogGeneration
  timer=schedule(()=>{if(done||generation!==watchdogGeneration)return;timer=null;finish(reason)},ms)
 }
 function requestStop(change=false){
  if(done)return false
  if(acquaintance||mini||express){finish('detached');return true}
  const phase=control.snapshot().phase
  if(phase==='pausing'||phase==='paused'||phase==='time_limit')return true
  if(phase!=='active'&&phase!=='consenting'){finish('cancelled_before_consent');return true}
  // Stop audio immediately, even if the server stop ACK is delayed.
  if(!send(change?control.changeCoach():control.pause())){finish('stop_unverified');return false}
  arm(5000,'stop_unverified');return true
 }
 function background(){requestStop()}
 function visibility(){if(isForeground()!==true)requestStop()}
 socket.onopen=()=>{
  if(done||opened)return
  opened=true
  if(isForeground()!==true){finish('cancelled_before_consent');return}
  // Server entry initialization is bounded at 30s; leave a small network margin.
  arm(35000,'entry_unverified')
  if(!send(control.entry))finish('entry_failed')
 }
 socket.onmessage=event=>{
  if(done)return
  try{
   const message=control.receive(event.data)
   if(message.kind==='unavailable'){finish('unavailable');return}
   if(message.kind==='selection'){
    // A server-selected run is not enrollment. The remaining initialization
    // plus the reserved provider setup window may exceed the connect watchdog.
    arm(80000,'provider_setup_unverified');onSelection(message.binding);return
   }
   if(message.kind==='ready'){
    if(isForeground()!==true){finish('cancelled_before_consent');return}
    const consent=control.consent({foreground:true,explicitPlay:true})
    consentSent=true
    // Only a durable begin ACK releases capture. Bound this separately from setup.
    arm(20000,'consent_unverified')
    if(!send(consent))finish('consent_unverified')
    return
   }
   if(message.kind==='clock'){
    lastClock=message
    if(['paused','time_limit','stopped','safety'].includes(message.status))terminalVerified=true
    if(onClock(message)!==true){requestStop();if(!done&&terminalVerified)finish('terminal');return}
    if(terminalVerified){finish('terminal');return}
    if(message.status==='active'&&control.snapshot().phase==='active'&&!done){
     if(isForeground()!==true)requestStop()
     else if(analysis){
      const remaining=message.deadlineAt-now()
      if(!Number.isFinite(remaining)||remaining<=0){finish('observation_unverified');return}
      arm(Math.min(ANALYSIS_OBSERVATION_MAX_MS,remaining+5000),'observation_unverified')
     }else arm(express?125000:acquaintance||mini?190000:20000,'observation_unverified')
    }
    return
   }
   if(message.kind==='acquaintance-commit'){onAcquaintanceCommit(message);return}
   if(message.kind==='mini-commit'){onMiniCommit(message);return}
   if(message.kind==='allowance'){onAllowance(message.level);return}
   if(message.kind==='provider'){
    if(isForeground()!==true){requestStop();onDrainingProvider(message.packet);return}
    onProvider(message.packet);return
   }
   if(message.kind==='draining-provider')onDrainingProvider(message.packet)
  }catch{finish('protocol_unverified')}
 }
 socket.onerror=()=>finish('connection_unverified')
 socket.onclose=()=>finish(terminalVerified?'terminal':'connection_unverified')
 documentTarget?.addEventListener?.('visibilitychange',visibility)
 windowTarget?.addEventListener?.('pagehide',background)
 windowTarget?.addEventListener?.('offline',background)
 arm(20000,'startup_unverified')
 function sendAudio(packet){
  if(done||!control.snapshot().canSendAudio)return false
  if(isForeground()!==true){requestStop();return false}
  if(!isGeminiLivePcmMessage(packet))return false
  if(!canSend(socket)){finish('audio_backpressure_unverified');return false}
  if(send(JSON.stringify(packet)))return true
  finish('connection_unverified');return false
 }
 function finishAcquaintance(){
  if(done||!(acquaintance||mini)||control.snapshot().phase!=='active')return false
  if(!send(control.stop())){finish('stop_unverified');return false}
  arm(5000,'stop_unverified');return true
 }
 return Object.freeze({sendAudio,pause:()=>requestStop(),changeCoach:()=>requestStop(true),finish:finishAcquaintance,
  snapshot:()=>({...control.snapshot(),terminalVerified,closed:done})})
}

function createAcquaintanceRelayClient({accountId,encounterId,personaId,locale,deadlineAt}){
 if(!id(accountId)||!id(encounterId)||typeof personaId!=='string'||!['ru','en','es'].includes(locale)||
    !Number.isSafeInteger(deadlineAt)||deadlineAt<=0)invalid()
 const entry=JSON.stringify({type:'hh_acquaintance_enter',accountId,encounterId,personaId,locale})
 let phase='entry',revision=null
 function receive(raw){
  if(typeof raw!=='string'||raw.length>400000)invalid()
  const msg=JSON.parse(raw)
  if(exact(msg,['type'])&&msg.type==='hh_acquaintance_unavailable')return {kind:'unavailable'}
  if(phase==='entry'&&exact(msg,['type','encounterId','deadlineAt','revision'])&&msg.type==='hh_acquaintance_active'&&
     msg.encounterId===encounterId&&msg.deadlineAt===deadlineAt&&Number.isSafeInteger(msg.revision)&&msg.revision>=0){
   phase='active';revision=msg.revision
   return {kind:'clock',encounterId,deadlineAt,status:phase,revision}
  }
  if(['active','ending'].includes(phase)&&exact(msg,['type','encounterId','revision'])&&msg.type==='hh_acquaintance_committed'&&
     msg.encounterId===encounterId&&Number.isSafeInteger(msg.revision)&&msg.revision>=revision){
   revision=msg.revision
   return {kind:'acquaintance-commit',encounterId,revision}
  }
  if(['active','ending'].includes(phase)&&exact(msg,['type','encounterId','reason','revision'])&&msg.type==='hh_acquaintance_ended'&&
     msg.encounterId===encounterId&&['time_limit','stopped','safety'].includes(msg.reason)&&Number.isSafeInteger(msg.revision)&&msg.revision>=revision){
   phase=msg.reason;revision=msg.revision
   return {kind:'clock',encounterId,deadlineAt,status:phase,revision}
  }
  const allowance=readCoachingAllowanceNotice(msg,phase)
  if(allowance)return allowance
  if(exact(msg,['serverContent'])&&obj(msg.serverContent)){
   if(phase==='active')return {kind:'provider',packet:raw}
   if(phase==='ending')return {kind:'draining-provider',packet:raw,playAudio:false}
  }
  invalid()
 }
 function stop(){phase='ending';return JSON.stringify({type:'hh_acquaintance_stop'})}
 return {entry,receive,stop,close:()=>{phase='closed'},snapshot:()=>({phase,canSendAudio:phase==='active',committed:revision!==null})}
}

// The presentation/Daybook binding must also match the current signed-in owner.
// This is a projection of relay ACKs, never a client clock event or entitlement.
export function projectClarityPanelClock({previous=null,selection,owner,ack}={}){
 if(!id(owner)||selection?.accountId!==owner||![1,2,3].includes(selection.day)||
    ack?.kind!=='clock'||!id(ack.binding?.runId)||!id(ack.binding?.protocolId)||
    (selection.personaId!==undefined&&(!id(ack.visitId)||ack.coachId!==selection.personaId))||
    ack.binding.day!==selection.day||ack.binding.runId===ack.binding.protocolId||
    (selection.runId!=null&&selection.runId!==ack.binding.runId)||
    (selection.protocolId!=null&&selection.protocolId!==ack.binding.protocolId)||
    !Number.isSafeInteger(ack.elapsedMs)||ack.elapsedMs<0||ack.elapsedMs>1200000||
    !['active','pausing','paused','time_limit'].includes(ack.status)||
    (ack.status==='time_limit')!==(ack.elapsedMs===1200000)||
    (Number.isSafeInteger(selection.minimumElapsedMs)&&ack.elapsedMs<selection.minimumElapsedMs))return null
 if(previous&&(previous.accountId!==owner||previous.runId!==ack.binding.runId||
    previous.protocolId!==ack.binding.protocolId||previous.day!==ack.binding.day||
    previous.status==='time_limit'||ack.elapsedMs<previous.elapsedMs))return null
 return Object.freeze({accountId:owner,runId:ack.binding.runId,protocolId:ack.binding.protocolId,
  day:ack.binding.day,elapsedMs:ack.elapsedMs,status:ack.status,...(id(ack.visitId)?{visitId:ack.visitId,coachId:ack.coachId}:{})})
}

// Only the exact private paused course may offer fresh voice continuation.
// No draft transcript or stored context is returned to the provider.
export function restoredClarityRelayBinding({owner,runId,protocol,courseSessionId,time,personaId,structured=false,handoff=false}={}){
 if(structured||!id(owner)||!id(runId)||!id(protocol?.id)||runId===protocol.id||
    (protocol.personaId!==personaId&&handoff!==true)||protocol.courseSessionId!==courseSessionId||
    !/^clarity_day_[123]$/.test(courseSessionId)||time?.status!=='paused'||
    !Number.isInteger(time.elapsedSeconds)||time.elapsedSeconds<0||time.elapsedSeconds>=1200||
    time.remainingSeconds!==1200-time.elapsedSeconds)return null
 return Object.freeze({accountId:owner,runId,protocolId:protocol.id,day:Number(courseSessionId.slice(-1)),
  elapsedMs:time.elapsedSeconds*1000,status:'paused'})
}

export function createExpressRelayClient({mode,sessionId,personaId,locale,recoveryProof,consent,accountId,voiceConsent,storageConsent}){
 const analysis=mode==='analysis'
 if(!id(sessionId)||typeof personaId!=='string'||!['en','ru','es'].includes(locale)||consent!==true||
    (analysis?(!id(accountId)||voiceConsent!==true||storageConsent!==true||!['en','ru'].includes(locale)):
     (typeof recoveryProof!=='string'||!recoveryProof.length||recoveryProof.length>1024)))invalid()
 const entry=JSON.stringify(analysis?{type:'hh_analysis_enter',accountId,sessionId,personaId,locale,consent,voiceConsent,storageConsent}:
  {type:'hh_express_enter',sessionId,personaId,locale,recoveryProof,consent})
 let phase='entry',deadlineAt=null
 function receive(raw){
  if(typeof raw!=='string'||raw.length>400000)invalid()
  const msg=JSON.parse(raw)
  if(exact(msg,['type'])&&msg.type==='hh_express_unavailable')return {kind:'unavailable'}
  if(analysis&&phase==='entry'&&exact(msg,['type','sessionId'])&&msg.type==='hh_analysis_time_limit'&&msg.sessionId===sessionId){phase='time_limit';return {kind:'clock',status:phase,deadlineAt:null}}
  if(phase==='entry'&&exact(msg,['type','sessionId','deadlineAt'])&&msg.type==='hh_express_active'&&msg.sessionId===sessionId&&Number.isSafeInteger(msg.deadlineAt)){
   deadlineAt=msg.deadlineAt;phase='active'
   return {kind:'clock',status:phase,deadlineAt}
  }
  if(phase==='active'&&exact(msg,['type','sessionId'])&&msg.type==='hh_express_ended'&&msg.sessionId===sessionId){
   phase='time_limit'
   return {kind:'clock',status:phase,deadlineAt}
  }
  if(phase==='active'&&exact(msg,['serverContent'])&&obj(msg.serverContent))return {kind:'provider',packet:raw}
  invalid()
 }
 return {entry,receive,close:()=>{phase='closed'},snapshot:()=>({phase,canSendAudio:phase==='active',committed:deadlineAt!==null})}
}

export function createMiniRelayClient({accountId,runId,protocolId,personaId,locale,templateVersion,deadlineAt,recovery,consent,voiceConsent}){
 if(!id(accountId)||!id(runId)||!id(protocolId)||runId===protocolId||typeof personaId!=='string'||
    !['ru','en','es'].includes(locale)||typeof templateVersion!=='string'||!templateVersion||templateVersion.length>128||
    !(deadlineAt===null||Number.isSafeInteger(deadlineAt)&&deadlineAt>0)||!miniLiveRecoveryMatches(recovery,{personaId,locale})||
    recovery.runId!==runId||recovery.protocolId!==protocolId||recovery.templateVersion!==templateVersion||
    (recovery.mode==='continue'&&deadlineAt===null)||consent!==true||voiceConsent!==true)invalid()
 const entry=JSON.stringify({type:'hh_mini_enter',accountId,runId,protocolId,personaId,locale,recovery,consent,voiceConsent})
 const selection={runId,protocolId,locale,templateVersion,deadlineAt}
 const identityKeys=['runId','protocolId','sessionId','templateVersion']
 let phase='entry',revision=null,providerDeadlineAt=null
 const bound=msg=>msg.runId===runId&&msg.protocolId===protocolId&&msg.sessionId==='anti_stress_mini'&&msg.templateVersion===templateVersion
 const viewed=msg=>miniLiveViewMatches(msg.view,{...selection,deadlineAt:selection.deadlineAt??msg.deadlineAt})&&msg.view.revision===msg.revision
 function receive(raw){
  if(typeof raw!=='string'||raw.length>400000||phase==='closed')invalid()
  const msg=JSON.parse(raw)
  if(exact(msg,['type'])&&msg.type==='hh_mini_unavailable')return {kind:'unavailable'}
  if(phase==='entry'&&exact(msg,['type',...identityKeys,'deadlineAt','providerDeadlineAt','revision','view'])&&
     msg.type==='hh_mini_active'&&bound(msg)&&Number.isSafeInteger(msg.deadlineAt)&&msg.deadlineAt>0&&
     (deadlineAt===null||msg.deadlineAt===deadlineAt)&&Number.isSafeInteger(msg.providerDeadlineAt)&&
     msg.providerDeadlineAt>0&&msg.providerDeadlineAt<=msg.deadlineAt&&viewed(msg)){
   phase='active';revision=msg.revision;providerDeadlineAt=msg.providerDeadlineAt;deadlineAt=msg.deadlineAt;selection.deadlineAt=deadlineAt
   return {kind:'clock',runId,protocolId,deadlineAt,providerDeadlineAt,status:phase,revision,view:msg.view}
  }
  if(['active','ending'].includes(phase)&&exact(msg,['type',...identityKeys,'revision','view'])&&msg.type==='hh_mini_committed'&&
     bound(msg)&&Number.isSafeInteger(msg.revision)&&msg.revision>=revision&&viewed(msg)){
   revision=msg.revision;return {kind:'mini-commit',runId,protocolId,revision,view:msg.view}
  }
  if(['active','ending'].includes(phase)&&exact(msg,['type',...identityKeys,'reason','revision','view'])&&msg.type==='hh_mini_ended'&&
     bound(msg)&&['time_limit','stopped','safety'].includes(msg.reason)&&Number.isSafeInteger(msg.revision)&&msg.revision>=revision&&viewed(msg)){
   phase=msg.reason;revision=msg.revision
   return {kind:'clock',runId,protocolId,deadlineAt,providerDeadlineAt,status:phase,revision,view:msg.view}
  }
  const allowance=readCoachingAllowanceNotice(msg,phase)
  if(allowance)return allowance
  if(exact(msg,['serverContent'])&&obj(msg.serverContent)){
   if(phase==='active')return {kind:'provider',packet:raw}
   if(phase==='ending')return {kind:'draining-provider',packet:raw,playAudio:false}
  }
  invalid()
 }
 function stop(){if(phase!=='active')invalid();phase='ending';return JSON.stringify({type:'hh_mini_stop'})}
 return {entry,receive,stop,close:()=>{phase='closed'},snapshot:()=>({phase,canSendAudio:phase==='active',committed:revision!==null})}
}
