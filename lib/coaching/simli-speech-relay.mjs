import {GeminiLivePcmResampler} from './gemini-live-transport.mjs'
import {clarityCourseDay} from './clarity-course.mjs'

export function blocksSyntheticCoachAvatar(session,playback){
  return !session.enabled||session.personaId!=='caesar'||Boolean(clarityCourseDay(session.courseSessionId)||
    session.liveContextAccess||session.clarityOpeningMemoryStageToken||(session.allowOpeningPrior&&session.openingPrior)||
    playback?.pilotHasRecovery||playback?.openingPrior||playback?.contextSentKey||playback?.claritySelection)
}

// Listening, speaking and thinking are phases of ONE admitted voice run.
// Losing video on a thinking boundary consumes the one-shot provider admission.
export function ownerSimliPhaseAllowsVideo(phase){
  return ['listening','speaking','thinking'].includes(phase)
}

export function ownerSimliPhaseAllowsConnection(phase){
  return phase==='connecting'||ownerSimliPhaseAllowsVideo(phase)
}

// This is ONLY the pre-existing, administrator-authorized synthetic test.
// Never use it as a source of reviewed PCM for the separate customer-video route.
// No recovery, reconnect, personalized director, or history-fed session may enter.
export function syntheticNativeCaesarPreconnectAllowed(scope,run,now=Date.now()){
  if(!scope||!run||scope.enabled!==true||scope.mini!==true||scope.visible!==true||
     !scope.accountId||scope.personaId!=='caesar'||scope.program!=='anti-stress'||
     scope.courseSessionId!=='anti_stress_mini'||!['ru','en'].includes(scope.locale))return false
  const token=run.token
  return run.accountId===scope.accountId&&run.personaId===scope.personaId&&run.locale===scope.locale&&
    run.program===scope.program&&run.courseSessionId===scope.courseSessionId&&
    !run.closed&&!run.parked&&!run.earlyCompleted&&!run.outputMuted&&
    run.entryData?.action==='new'&&run.entryData.source==='automatic'&&run.entryData.checkpoint==null&&
    run.pauseGeneration===0&&run.reconnects===0&&!run.resumeCursor&&!run.pendingRecovery&&!run.resolvingRecovery&&
    !run.turnDirector&&!run.livePracticeGate&&!run.reviewCapture&&
    typeof token?.caesarVideoGrant==='string'&&/^[A-Za-z0-9_-]{43}$/.test(token.caesarVideoGrant)&&
    (run.ownedRelay===true?token.schema==='HH_OWNER_NATIVE_RELAY_V1'&&!Object.hasOwn(token,'token'):token?.schema==='HH_OWNER_NATIVE_DIRECT_V1')&&token.courseSessionId===scope.courseSessionId&&
    token.voiceName===(scope.locale==='ru'?'Algenib':'Alnilam')&&!token.turnDirector&&
    Number.isSafeInteger(token.expiresAtMs)&&token.expiresAtMs>now
}

// No assistant PCM until the exact voice run and its fresh entry are ready.
export function syntheticNativeCaesarAllowed(scope,run,now=Date.now()){
  return syntheticNativeCaesarPreconnectAllowed(scope,run,now)&&run.started===true&&run.entryReady===true&&run.ready===true
}

// The original voice player remains authoritative; video can fail independently.
export function createSimliSpeechRelay(renderer,{scheduleTimer=setTimeout,cancelTimer=clearTimeout,onFailure=()=>{},recoverLatePackets=false}={}){
  let converter=new GeminiLivePcmResampler(24000),closed=false,generation=0,lateBurst=false
  let pending=[]
  const timers=new Set()
  function cancelPending(){
    generation++
    for(const id of timers)cancelTimer(id)
    timers.clear()
    converter=new GeminiLivePcmResampler(24000)
    lateBurst=false
    pending=[]
  }
  function clear(){
    if(closed)return
    cancelPending()
    try{renderer?.interrupt()}catch{fail('SIMLI_PCM_SEND_FAILED')}
  }
  function close(){
    if(closed)return
    closed=true;cancelPending()
    try{renderer?.interrupt()}catch{}
  }
  function fail(reason='SIMLI_PCM_SEND_FAILED'){if(closed)return;close();try{onFailure(reason)}catch{}}
  // The optional native Caesar mirror must not replay speech that Web Audio
  // has already spoken. Flush the provider's old queue once per late burst,
  // discard only stale packets and keep the same admitted connection.
  function skipLate(){
    if(!recoverLatePackets){fail('SIMLI_PCM_CLOCK');return}
    if(lateBurst)return
    lateBurst=true
    try{renderer.interrupt()}catch{fail('SIMLI_PCM_SEND_FAILED')}
  }
  function schedule(samples,start,ctx,canSend=()=>true){
    if(closed)return
    if(!(samples instanceof Float32Array)||!samples.length||samples.length>12000||
       !Number.isFinite(start)||!Number.isFinite(ctx?.currentTime)||ctx.state!=='running')return
    const delay=start-ctx.currentTime
    if(delay>2.6){fail('SIMLI_PCM_CLOCK');return}
    try{
      if(!canSend()){fail('SIMLI_PCM_SCOPE_LOST');return}
      if(delay < -0.25&&!recoverLatePackets){fail('SIMLI_PCM_CLOCK');return}
      if(!renderer){
        // Web Audio may already have scheduled the next 2.5 seconds while
        // Simli is connecting. Retain only that bounded future speech, with
        // its original clock and scope; never buffer a conversation/history.
        pending=pending.filter(item=>item.start+item.samples.length/24000>item.ctx.currentTime)
        if(start+samples.length/24000<=ctx.currentTime)return
        if(pending.length>=256||pending.reduce((n,item)=>n+item.samples.length,0)+samples.length>74400){fail('SIMLI_PCM_QUEUE');return}
        pending.push({samples:samples.slice(),start,ctx,canSend})
        return
      }
      const bytes=converter.push(samples)
      for(let i=0;i<bytes.length;i+=3200){
        // Gemini may schedule 20ms packets across its 2.5s playback horizon.
        // 32 timers falsely killed valid speech bursts. Keep a bounded cap.
        if(timers.size>=256){fail('SIMLI_PCM_QUEUE');return}
        const packet=bytes.subarray(i,Math.min(i+3200,bytes.length))
        const scheduledGeneration=generation, due=start+i/32000
        const id=scheduleTimer(()=>{
          timers.delete(id)
          if(closed||scheduledGeneration!==generation)return
          // Scope loss is terminal even when a packet is late. Never send a
          // stale packet, and never use recovery to bypass consent/visibility.
          if(ctx.state!=='running'||!Number.isFinite(ctx.currentTime)){fail('SIMLI_PCM_CLOCK');return}
          try{
            if(!canSend()){fail('SIMLI_PCM_SCOPE_LOST');return}
            if(ctx.currentTime-due>0.25){skipLate();return}
            renderer.sendPcm16(packet)
            lateBurst=false
          }catch{fail('SIMLI_PCM_SEND_FAILED')}
        },Math.max(0,(delay+i/32000)*1000))
        timers.add(id)
      }
    }catch{fail()}
  }
  function attach(nextRenderer){
    if(closed||renderer||!nextRenderer)return false
    renderer=nextRenderer
    const queued=pending;pending=[]
    for(const item of queued){
      if(closed)break
      try{
        if(item.ctx.state!=='running'||!Number.isFinite(item.ctx.currentTime)){fail('SIMLI_PCM_CLOCK');break}
        if(!item.canSend()){fail('SIMLI_PCM_SCOPE_LOST');break}
        // Startup must not replay audio that the original player has already
        // spoken. A partly played packet contributes only its future samples.
        const offset=Math.max(0,Math.ceil((item.ctx.currentTime-item.start)*24000))
        if(offset<item.samples.length)schedule(item.samples.subarray(offset),item.start+offset/24000,item.ctx,item.canSend)
      }catch{fail('SIMLI_PCM_SCOPE_LOST')}
    }
    return !closed
  }
  return {schedule,clear,close,attach}
}
