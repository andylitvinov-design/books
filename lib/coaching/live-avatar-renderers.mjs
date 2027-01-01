// Browser transports: only approved speech-producing audio, never the human microphone.
export const AVATAR_SAMPLE_SECONDS=15
export function avatarSamplePcm16(buffer,maxSeconds=AVATAR_SAMPLE_SECONDS){
  if(!buffer||!Number.isFinite(buffer.sampleRate)||buffer.sampleRate<8000||buffer.sampleRate>192000||!Number.isInteger(buffer.numberOfChannels)||buffer.numberOfChannels<1||buffer.numberOfChannels>32||!Number.isInteger(buffer.length)||buffer.length<1||!Number.isFinite(maxSeconds)||maxSeconds<=0||maxSeconds>AVATAR_SAMPLE_SECONDS)throw Error('AVATAR_SAMPLE_INVALID')
  const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i))
  const count=Math.floor(Math.min(buffer.length/buffer.sampleRate,maxSeconds)*16000)
  const result=new Uint8Array(count*2),view=new DataView(result.buffer)
  for(let i=0;i<count;i++){
    const pos=i*buffer.sampleRate/16000,lo=Math.floor(pos),hi=Math.min(lo+1,buffer.length-1),frac=pos-lo
    let value=0
    for(const channel of channels)value+=(channel[lo]||0)*(1-frac)+(channel[hi]||0)*frac
    value=Math.max(-1,Math.min(1,value/channels.length))
    view.setInt16(i*2,Math.round(value*(value<0?32768:32767)),true)
  }
  return result
}
function checkActive(signal){if(signal?.aborted)throw Error('AVATAR_CANCELLED')}
// LiveKit 2.23.0's attachToElement sets element.muted=false on an audio
// track, including later attachments. For a speech mirror only, pin the
// native muted setter on these two dedicated elements before SDK startup.
// Do not patch HTMLMediaElement.prototype or silence audible avatar previews.
function lockMutedAvatarElement(element){
  if(!element)throw Error('SIMLI_MUTE_LOCK_UNAVAILABLE')
  const previous=Object.getOwnPropertyDescriptor(element,'muted')
  let descriptor=previous
  for(let p=Object.getPrototypeOf(element);p&&!descriptor;p=Object.getPrototypeOf(p))descriptor=Object.getOwnPropertyDescriptor(p,'muted')
  if(!descriptor?.get||!descriptor?.set||previous?.configurable===false)throw Error('SIMLI_MUTE_LOCK_UNAVAILABLE')
  const enforce=()=>{if(!descriptor.get.call(element))descriptor.set.call(element,true)}
  enforce()
  Object.defineProperty(element,'muted',{configurable:true,enumerable:descriptor.enumerable,
    get:()=>descriptor.get.call(element),set:()=>enforce()})
  element.addEventListener?.('volumechange',enforce)
  return ()=>{
    enforce()
    element.removeEventListener?.('volumechange',enforce)
    if(previous)Object.defineProperty(element,'muted',previous)
    else delete element.muted
  }
}
export async function connectSimliAvatar({sdk,sessionToken,video,audio,signal,onDisconnect,onSpeaking,onSilent,silentOutput=false,scheduleTimer=setTimeout,cancelTimer=clearTimeout}){
  checkActive(signal)
  if(!sdk?.SimliClient||sdk.LogLevel?.ERROR===undefined)throw Error('SIMLI_SDK_NOT_INSTALLED')
  const unlock=[]
  const releaseMute=()=>{for(const release of unlock.splice(0).reverse())release()}
  let client
  try{
    if(silentOutput)for(const element of new Set([video,audio]))unlock.push(lockMutedAvatarElement(element))
    client=new sdk.SimliClient(sessionToken,video,audio,null,sdk.LogLevel.ERROR)
  }catch(error){releaseMute();throw error}
  let stopped=false,stopPromise=null,startSettled=false,stopConfirmed=false,cleanupGeneration=0
  let rejectConnection
  const interrupted=new Promise((_,reject)=>{rejectConnection=reject})
  // Cancellation can happen synchronously inside SDK startup. Attach the
  // rejection handler now, before the race below is installed.
  void interrupted.catch(()=>{})
  const media=[...new Set([video,audio])].filter(Boolean)
  const detachMedia=()=>{
    for(const element of media){
      try{element.pause?.()}catch{}
      try{element.srcObject=null}catch{}
    }
  }
  // LiveKit can attach a track on a later task after local cancellation.
  // These handlers belong only to this attempt's captured media elements.
  const stopLatePlayback=()=>{if(stopped)detachMedia()}
  const removeStoppedPlayback=()=>{
    for(const element of media)for(const event of ['loadedmetadata','canplay','playing'])element.removeEventListener?.(event,stopLatePlayback)
  }
  // A competing LiveKit play()/pause() can reject the first muted inline
  // play with AbortError after canplay has already fired. Retry only local
  // playback, within this same SDK attempt; never reconnect or mint again.
  let playPending=false,playRetryTimer=null,playAttempts=0
  const playInlineVideo=()=>{
    if(stopped||startSettled||playPending||playRetryTimer!==null||playAttempts>=3||!video.paused||video.readyState<1)return
    playPending=true;playAttempts++
    let retry=false
    void Promise.resolve().then(()=>{if(!stopped&&!startSettled&&video.paused)return video.play()})
      .catch(error=>{retry=error?.name==='AbortError'||error?.name==='NotAllowedError'})
      .finally(()=>{
        playPending=false
        if(retry&&!stopped&&!startSettled&&video.paused&&playAttempts<3){
          playRetryTimer=scheduleTimer(()=>{playRetryTimer=null;playInlineVideo()},250)
        }
      })
  }
  const removeStartupPlayback=()=>{
    if(!silentOutput)return
    if(playRetryTimer!==null){cancelTimer(playRetryTimer);playRetryTimer=null}
    video.removeEventListener?.('loadedmetadata',playInlineVideo)
    video.removeEventListener?.('canplay',playInlineVideo)
  }
  const releaseIfSettled=()=>{
    if(!startSettled||!stopConfirmed)return
    detachMedia();removeStoppedPlayback();releaseMute()
  }
  const cleanup=()=>{
    const generation=++cleanupGeneration
    stopConfirmed=false
    let stopping
    // Simli 3.2 sets shouldStop synchronously before its first await. Deferring
    // this call by a microtask lets startup_error enter the SDK retry loop.
    try{stopping=client.stop()}catch(error){stopping=Promise.reject(error)}
    const completion=Promise.resolve(stopping).then(()=>new Promise(resolve=>scheduleTimer(resolve,0))).then(()=>{
      detachMedia()
      if(generation===cleanupGeneration){stopConfirmed=true;releaseIfSettled()}
    })
    return new Promise((resolve,reject)=>{
      const timer=scheduleTimer(()=>reject(Error('SIMLI_STOP_TIMEOUT')),2000)
      completion.then(value=>{cancelTimer(timer);resolve(value)},error=>{cancelTimer(timer);reject(error)})
    })
  }
  const stop=()=>{
    if(stopPromise)return stopPromise
    stopped=true;signal?.removeEventListener('abort',onAbort);removeStartupPlayback()
    rejectConnection(Error('AVATAR_CANCELLED'))
    for(const element of media)for(const event of ['loadedmetadata','canplay','playing'])element.addEventListener?.(event,stopLatePlayback)
    detachMedia()
    // A failed/ambiguous stop must not let an old SDK attachment become audible.
    stopPromise=cleanup()
    return stopPromise
  }
  const onAbort=()=>{void stop().catch(()=>{})}
  const failed=()=>{
    if(stopped)return
    rejectConnection(Error('SIMLI_TRANSPORT_CLOSED'))
    onAbort()
    try{onDisconnect?.()}catch{}
  }
  // Stop on the first network startup failure, instead of SDK retry loops.
  client.on?.('startup_error',failed);client.on?.('error',failed);client.on?.('stop',failed)
  client.on?.('speaking',()=>{if(!stopped)onSpeaking?.()});client.on?.('silent',()=>{if(!stopped)onSilent?.()})
  signal?.addEventListener('abort',onAbort,{once:true})
  try{
    checkActive(signal)
    // Simli start() waits for a rendered frame. Nudge muted playback when
    // the remote track arrives, before start() can resolve on mobile Safari.
    if(silentOutput){
      video.addEventListener?.('loadedmetadata',playInlineVideo)
      video.addEventListener?.('canplay',playInlineVideo)
    }
    let starting
    try{starting=Promise.resolve(client.start())}catch(error){startSettled=true;throw error}
    void starting.then(()=>{
      startSettled=true;removeStartupPlayback()
      if(stopped){
        // A late successful start can reattach media after the first stop.
        // Clean up the SAME SDK instance; never reconnect or request a token.
        cleanupGeneration++;stopConfirmed=false;detachMedia()
        const lateCleanup=stopPromise.catch(()=>{}).then(cleanup)
        void lateCleanup.catch(()=>{})
      }
    },()=>{startSettled=true;removeStartupPlayback();releaseIfSettled()})
    if(silentOutput)playInlineVideo()
    // SDK stop() does not settle every pending start() promise. The local
    // connection must still settle on abort or terminal transport failure.
    await Promise.race([starting,interrupted])
    if(stopped)throw Error('AVATAR_CANCELLED')
    checkActive(signal)
  }
  catch(error){try{await stop()}catch{};throw error}
  finally{removeStartupPlayback();releaseIfSettled()}
  return {
    sendPcm16(bytes){if(stopped||!(bytes instanceof Uint8Array)||!bytes.length||bytes.length%2)throw Error('SIMLI_PCM_INVALID');client.sendAudioData(bytes)},
    interrupt(){if(!stopped)client.ClearBuffer()},stop
  }
}
export async function connectSequencerAvatar({sdk,session,context,video,audio,onDisconnect,signal}){
  checkActive(signal)
  const {Room,RoomEvent,Track}=sdk
  const room=new Room()
  const destination=context.createMediaStreamDestination()
  const speechTrack=destination.stream.getAudioTracks()[0]
  if(!speechTrack)throw Error('AVATAR_AUDIO_TRACK_UNAVAILABLE')
  const attached=new Map(),sources=new Set()
  let stopped=false,stopPromise=null
  room.on(RoomEvent.TrackSubscribed,track=>{
    const target=track.kind===Track.Kind.Video?video:track.kind===Track.Kind.Audio?audio:null
    if(!target||stopped)return
    track.attach(target);attached.set(track,target)
  })
  room.on(RoomEvent.TrackUnsubscribed,track=>{
    const target=attached.get(track)
    if(target){track.detach(target);attached.delete(track)}
  })
  room.on(RoomEvent.Disconnected,()=>{if(!stopped)onDisconnect?.()})
  function interrupt(){
    for(const source of sources){try{source.stop()}catch{};try{source.disconnect()}catch{}}
    sources.clear()
  }
  const stop=()=>{
    if(stopPromise)return stopPromise
    stopped=true;signal?.removeEventListener('abort',onAbort);interrupt()
    for(const [track,target] of attached){try{track.detach(target)}catch{}}
    attached.clear()
    try{speechTrack.stop()}catch{}
    stopPromise=Promise.resolve().then(()=>room.disconnect())
    return stopPromise
  }
  const onAbort=()=>{void stop().catch(()=>{})}
  signal?.addEventListener('abort',onAbort,{once:true})
  try{
    checkActive(signal);await room.connect(session.livekitUrl,session.livekitClientToken)
    checkActive(signal);if(stopped)throw Error('AVATAR_CANCELLED')
    await room.startAudio()
    checkActive(signal);if(stopped)throw Error('AVATAR_CANCELLED')
    await room.localParticipant.publishTrack(speechTrack,{source:Track.Source.Microphone,dtx:false})
    checkActive(signal);if(stopped)throw Error('AVATAR_CANCELLED')
  }catch(error){try{await stop();await room.disconnect()}catch{};throw error}
  return {destination,playSample(buffer){
    if(stopped)throw Error('AVATAR_STOPPED')
    const source=context.createBufferSource();source.buffer=buffer
    source.connect(destination);sources.add(source)
    source.onended=()=>{sources.delete(source);try{source.disconnect()}catch{}}
    source.start(0,0,Math.min(buffer.duration,AVATAR_SAMPLE_SECONDS))
  },interrupt,stop}
}
