import {motionEncoder} from './caesar-motion.mjs'
import {CAESAR_VIDEO_ENDPOINT,CAESAR_VIDEO_CONSENT_VERSION} from './caesar-video-http.mjs'

// Receive-only peer. The browser only connects to the authenticated first-party
// socket for signalling. The original coach player is the only audible output.
export function createCaesarRelayTransport({motionTicket,origin=location.origin,createSocket=url=>new WebSocket(url),createPeer=config=>new RTCPeerConnection(config),createStream=track=>new MediaStream([track]),setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let active=null
 function close(run){
  if(!run||run.closed)return
  run.closed=true
  clearTimer(run.timer)
  clearTimer(run.playTimer)
  if(active===run)active=null
  try{run.socket.close()}catch{}
  try{run.peer?.close()}catch{}
  try{run.stream?.getTracks().forEach(track=>track.stop())}catch{}
  try{if(run.video?.srcObject===run.stream){run.video.pause();run.video.srcObject=null}}catch{}
 }
 function fail(run){
  if(run.closed)return
  close(run)
  run.reject?.(Error('VIDEO_UNAVAILABLE'))
  run.failure?.()
 }
 function send(run,value){
  if(run.closed||run.socket.readyState!==1||run.socket.bufferedAmount>64000)throw Error('VIDEO_UNAVAILABLE')
  run.socket.send(value)
 }
 function requestStart(intent,signal){
  return new Promise((resolve,reject)=>{
   if(typeof motionTicket!=='string'||!motionTicket||motionTicket.length>160)throw Error('VOICE_REQUIRED')
   if(active||signal?.aborted||intent?.action!=='start'||intent.privacyConsentVersion!==CAESAR_VIDEO_CONSENT_VERSION||
      intent.nonSensitiveConsent!==true||Object.keys(intent).length!==3)throw Error('CONSENT_REQUIRED')
   const url=new URL(CAESAR_VIDEO_ENDPOINT,origin)
   if(url.protocol!=='https:')throw Error('SECURE_ORIGIN_REQUIRED')
   url.protocol='wss:'
   const socket=createSocket(url.href)
   const run=active={socket,reject,phase:'grant'}
   signal?.addEventListener('abort',()=>{if(run.closed)return;close(run);run.reject?.(Error('CANCELLED'))},{once:true})
   run.timer=setTimer(()=>fail(run),52000)
   socket.onerror=socket.onclose=()=>fail(run)
   socket.onopen=()=>{try{send(run,JSON.stringify({...intent,motionTicket,motionConsent:'timing-v1'}))}catch{fail(run)}}
   socket.onmessage=async event=>{
    if(run.closed)return
    try{
     const message=JSON.parse(event.data)
     if(run.phase==='grant'){
      clearTimer(run.timer)
      if(message?.allowed===false&&message.allocation==='none'){close(run);resolve({allowed:false});return}
      if(message?.transport!=='relay'||message.allowed!==true||message.provider!=='simli'||message.target!=='coach'||
         typeof message.sessionId!=='string'||!Number.isSafeInteger(message.maxVideoSeconds)||Object.hasOwn(message,'sessionToken'))throw Error('GRANT')
      if(!Array.isArray(message.iceServers)||!message.iceServers.length)throw Error('ICE_UNAVAILABLE')
      run.iceServers=message.iceServers
      run.id=message.sessionId;run.phase='peer';resolve(message);return
     }
     if(run.phase!=='answer'||message?.type!=='answer'||typeof message.sdp!=='string')throw Error('INVALID_STATE')
     run.phase='media'
     await run.peer.setRemoteDescription({type:'answer',sdp:message.sdp})
    }catch{fail(run)}
   }
  })
 }
 function connect({sessionId,video,onDisconnect,signal}){
  return new Promise((resolve,reject)=>{
   const run=active
   if(!run||run.closed||run.id!==sessionId||signal.aborted||run.phase!=='peer')throw Error('INVALID_SESSION')
   run.failure=onDisconnect;run.reject=reject
   run.timer=setTimer(()=>fail(run),18000)
   try{
    const peer=run.peer=createPeer({iceServers:run.iceServers})
    peer.addTransceiver('audio',{direction:'recvonly'})
    peer.addTransceiver('video',{direction:'recvonly'})
    peer.onconnectionstatechange=()=>{if(['failed','closed'].includes(peer.connectionState))fail(run)}
    peer.ontrack=event=>{
     if(run.closed||event.track.kind!=='video'||run.stream)return
     clearTimer(run.timer)
     run.stream=createStream(event.track);run.video=video
     video.muted=true;video.playsInline=true;video.autoplay=true;video.srcObject=run.stream
     event.track.onended=()=>fail(run)
     // Safari may abort an inline play while the remote track is attaching.
     // Retry only the local media element, never signalling or allocation.
     let attempts=0
     const play=()=>{
      if(run.closed||video.srcObject!==run.stream)return
      attempts++
      void Promise.resolve().then(()=>{if(!run.closed&&video.srcObject===run.stream)return video.play()}).catch(error=>{
       if(run.closed)return
       if(attempts<3&&['AbortError','NotAllowedError'].includes(error?.name)){
        run.playTimer=setTimer(()=>{run.playTimer=null;play()},250)
       }else fail(run)
      })
     }
     play()
     const motion=motionEncoder(code=>send(run,code))
     resolve({sendPcm16:motion.push,interrupt:()=>{motion.reset();send(run,'SKIP')},stop:()=>close(run)})
    }
    const offer=()=>{
     if(run.closed||run.phase!=='peer'||peer.iceGatheringState!=='complete'||!peer.localDescription)return
     run.phase='answer'
     try{send(run,JSON.stringify(peer.localDescription))}catch{fail(run)}
    }
    peer.onicegatheringstatechange=offer
    peer.createOffer().then(value=>peer.setLocalDescription(value)).then(offer).catch(()=>fail(run))
   }catch{fail(run)}
  })
 }
 // The server owns stop and settlement even when the browser disappears.
 // A closed WebSocket cannot certify a final provider receipt.
 return {requestStart,connect}
}
