// One authenticated browser socket owns one reservation and one upstream.
// No provider token, provider URL, raw provider event or error is returned.
import {parseCaesarVideoAction} from './lukas-video-session-coordinator.mjs'
import {CAESAR_VIDEO_MAX_SECONDS} from './lukas-simli-lifecycle.mjs'

const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const backlog=64000
// Only short-lived WebRTC discovery/relay parameters are intended for a peer.
// Never forward a raw API response, API key or Compose credential.
export async function caesarIceServers(key,fetcher=fetch){
 if(typeof key!=='string'||!key.trim())throw Error('ICE_UNAVAILABLE')
 const response=await fetcher('https://api.simli.ai/compose/ice',{
  method:'GET',headers:{'x-simli-api-key':key,accept:'application/json'},
  redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000)
 })
 if(!response.ok)throw Error('ICE_UNAVAILABLE')
 const entries=await response.json()
 if(!Array.isArray(entries)||!entries.length||entries.length>24)throw Error('ICE_UNAVAILABLE')
 return entries.map(entry=>{
  const urls=Array.isArray(entry?.urls)?entry.urls:[entry?.urls]
  if(!urls.length||urls.length>24||urls.some(url=>typeof url!=='string'||url.length>512||
     !/^(?:stuns?|turns?):[a-z0-9.-]+(?::[0-9]{1,5})?(?:\?transport=(?:udp|tcp))?$/i.test(url)))throw Error('ICE_UNAVAILABLE')
  const peer={urls}
  if(urls.some(url=>/^turn/i.test(url))){
   for(const name of ['username','credential']){
    if(typeof entry[name]!=='string'||!entry[name]||entry[name].length>1024)throw Error('ICE_UNAVAILABLE')
    peer[name]=entry[name]
   }
  }
  if(JSON.stringify(peer).includes(key))throw Error('ICE_UNAVAILABLE')
  return peer
 })
}

function description(data,type){
 const value=JSON.parse(data)
 if(value?.type!==type||typeof value.sdp!=='string'||!value.sdp.startsWith('v=0\r\n')||
    value.sdp.length>48000||!value.sdp.includes('\r\nm=video ')||value.sdp.includes('\r\nm=application '))throw Error('INVALID_DESCRIPTION')
 if(type==='offer'){
  const media=value.sdp.split('\r\nm=').slice(1)
  if(media.length!==2||!media[0].startsWith('audio ')||!media[1].startsWith('video ')||
     media.some(section=>!(section+'\r\n').includes('\r\na=recvonly\r\n'))||/\r\na=send(only|recv)/.test(value.sdp))throw Error('RECEIVE_ONLY')
 }
 return JSON.stringify({type,sdp:value.sdp})
}

export function attachCaesarSimliRelay(client,{handle,openProvider,readIce,deadline,now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout}){
 let phase='consent',provider=null,sessionId=null,clock=null,stopped=false,settling=false,pending=false,started=0,mediaEnd=0,bytes=0,lastSkip=-Infinity
 let finish
 const completed=new Promise(resolve=>{finish=resolve})
 const send=(socket,data)=>{
  if(socket?.readyState!==1||socket.bufferedAmount>backlog)throw Error('BACKPRESSURE')
  socket.send(data)
 }
 function arm(ms){
  clearTimer(clock)
  if(!Number.isFinite(ms)||ms<=0)throw Error('DEADLINE')
  clock=setTimer(stop,ms)
 }
 async function settle(){
  if(pending||settling)return
  settling=true
  try{if(sessionId)await handle({action:'end',sessionId})}catch{/* The reservation remains held. */}
  finally{finish()}
 }
 function stop(){
  if(stopped)return
  stopped=true
  clearTimer(clock)
  try{if(provider?.readyState===1)provider.send('DONE')}catch{}
  try{provider?.close()}catch{}
  try{client.close(1000,'video ended')}catch{}
  void settle()
 }
 async function start(intent){
  phase='admitting';pending=true;started=now()
  try{
   if(!Number.isSafeInteger(deadline)||deadline-started<CAESAR_VIDEO_MAX_SECONDS*1000+15000)throw Error('DEADLINE')
   arm(35000)
   const {body}=await handle(intent)
   if(!body?.allowed){
    if(!stopped&&body?.allocation==='none')send(client,JSON.stringify({allowed:false,code:'UNAVAILABLE',allocation:'none'}))
    stop();return
   }
   if(typeof body.sessionId!=='string'||!uuid.test(body.sessionId))throw Error('RESERVATION')
   sessionId=body.sessionId
   if(stopped||client.readyState!==1||body.provider!=='simli'||body.target!=='coach'||
      typeof body.sessionToken!=='string'||!body.sessionToken.trim()||body.sessionToken.length>16384||
      !Number.isSafeInteger(body.maxVideoSeconds)||body.maxVideoSeconds<1||body.maxVideoSeconds>CAESAR_VIDEO_MAX_SECONDS)throw Error('GRANT')
   const end=started+body.maxVideoSeconds*1000
   mediaEnd=end
   arm(Math.min(end-now(),20000))
   const iceServers=await readIce()
   if(stopped||client.readyState!==1||now()>=end||!Array.isArray(iceServers)||!iceServers.length||
      JSON.stringify(iceServers).includes(body.sessionToken))throw Error('ICE_UNAVAILABLE')
   phase='opening'
   provider=openProvider(body.sessionToken)
   provider.on('close',stop)
   provider.on('error',stop)
   provider.on('open',()=>{
    if(stopped){try{provider.close()}catch{};return}
    try{
     if(phase!=='opening')throw Error('REPLAY')
     phase='offer'
     arm(Math.min(end-now(),15000))
     send(client,JSON.stringify({allowed:true,transport:'relay',iceServers,provider:'simli',target:'coach',sessionId,maxVideoSeconds:body.maxVideoSeconds}))
    }catch{stop()}
   })
   provider.on('message',(raw,binary)=>{
    if(stopped)return
    try{
     if(binary||raw.length>64000)throw Error('INVALID_SIGNAL')
     const data=String(raw)
     if(/^(STOP|RATE|ERROR:?|CLOSING|ENDFRAME)( |$)/i.test(data)){stop();return}
     if(phase!=='answer'||!data.startsWith('{'))return
     if(JSON.parse(data)?.type!=='answer')return
     const answer=description(data,'answer')
     if(answer.includes(body.sessionToken))throw Error('INVALID_ANSWER')
     phase='media'
     arm(end-now())
     send(client,answer)
    }catch{stop()}
   })
  }catch{stop()}
  finally{pending=false;if(stopped)void settle()}
 }
 client.on('close',stop)
 client.on('error',stop)
 client.on('message',(raw,binary)=>{
  if(stopped)return
  try{
   if(phase==='consent'&&!binary&&raw.length<=512){
    const intent=JSON.parse(String(raw))
    if(parseCaesarVideoAction(intent)?.action!=='start')throw Error('CONSENT')
    void start(intent);return
   }
   if(phase==='offer'&&!binary&&raw.length<=64000){
    phase='answer';send(provider,description(String(raw),'offer'));return
   }
   if(phase!=='media'||now()>=mediaEnd)throw Error('INVALID_STATE')
   if(!binary&&String(raw)==='SKIP'){
    if(now()-lastSkip>=100){send(provider,'SKIP');lastSkip=now()}
    return
   }
   // 16 kHz mono PCM16, <=100ms per packet, bounded jitter allowance.
   if(!binary||!raw.length||raw.length%2||raw.length>3200)throw Error('INVALID_PACKET')
   bytes+=raw.length
   if(bytes>32000+32*(now()-started))throw Error('RATE')
   send(provider,raw)
  }catch{stop()}
 })
 arm(8000)
 return {completed,stop}
}
