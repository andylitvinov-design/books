import {standardVoiceRelayReason} from './standard-voice-status.mjs'
import {isGeminiLivePcmMessage} from './gemini-live-transport.mjs'

// Reuse the ordinary duplex player/capture. A selector has no provider token,
// transcript, recovery of a prior model turn or authority to start a course.
export function connectSmartStartRelay({entry,onReady,onChoice,onProvider,onClosing,onClosed,mode='smart-start',
 location=window.location,Socket=WebSocket}){
 const standard=mode==='standard'
 if(!standard&&mode!=='smart-start')throw Error('INVALID_NATIVE_RELAY_MODE')
 const url=new URL('/api/app/my-coach/live-relay?mode='+(standard?'standard-native':'smart-start-native'),location.href)
 url.protocol=url.protocol==='https:'?'wss:':'ws:'
 const socket=new Socket(url.href)
 let ready=false,closing=false,done=false,sent=false
 let stopReason=null,failureReason=null
 let resolveClosed
 const closed=new Promise(resolve=>{resolveClosed=resolve})
 let deadline=setTimeout(()=>failConnection(),18000)
 function finish(verified,reason=null){
  if(done)return
  done=true;ready=false;clearTimeout(deadline)
  try{socket.close()}catch{}
  const receipt={terminalVerified:verified===true,status:sent?'closed':'not_started',reason:failureReason||(verified===true?(reason||stopReason):'connection')}
  resolveClosed(receipt)
  onClosed(receipt)
 }
 // The renderer is not the lease owner. A local presentation failure must
 // never prevent dispatch of the original stop or its bounded terminal wait.
 function notifyClosing(reason){
  try{onClosing(reason)}catch{failureReason=failureReason||'connection'}
 }
 function stop(reason=null){
  if(done||closing)return false
  closing=true;ready=false;stopReason=reason;clearTimeout(deadline)
  notifyClosing(reason)
  if(!sent||socket.readyState!==1){finish(!sent);return true}
  deadline=setTimeout(()=>finish(false),8000)
  try{socket.send(JSON.stringify({type:'hh_anti_stress_native_stop'}))}catch{finish(false)}
  return true
 }
 // A verified lease release proves only that the resource was released.
 // It must never turn a protocol fault, failed send or overload into success.
 function failConnection(){
  if(done||closing)return false
  failureReason=failureReason||'connection'
  return stop('connection')
 }
 socket.onopen=()=>{
  if(done||closing)return
  try{socket.send(JSON.stringify(entry));sent=true}catch{finish(false)}
 }
 socket.onmessage=({data})=>{
  if(done)return
  try{
   if(typeof data!=='string'||data.length>600000)throw Error()
   const packet=JSON.parse(data)
   if(packet.type==='hh_anti_stress_native_end'){finish(packet.verified,packet.reason==='time_limit'?'time_limit':null);return}
   if(closing)return
   if(standard&&packet.type==='hh_anti_stress_native_error'){
    failureReason=standardVoiceRelayReason(packet.reason)||'connection'
    // The server is already settling. Stop the local capture immediately
    // without sending a duplicate stop or guessing that release succeeded.
    closing=true;ready=false;clearTimeout(deadline)
    deadline=setTimeout(()=>finish(false),8000)
    notifyClosing(failureReason)
    return
   }
   if(failureReason)return
   if(packet.type==='hh_anti_stress_native_ready'&&!ready&&Number.isFinite(packet.remainingMs)&&packet.remainingMs>0&&packet.remainingMs<=(standard?600000:180000)){
    ready=true;clearTimeout(deadline)
    deadline=setTimeout(()=>stop('time_limit'),packet.remainingMs+1000)
    onReady(packet.remainingMs,typeof packet.motionTicket==='string'?packet.motionTicket:null)
    return
   }
   if(!ready)throw Error()
   if(standard){
    if(packet.type!=='hh_standard_module_provider'||!packet.packet?.serverContent)throw Error()
    onProvider(JSON.stringify(packet.packet));return
   }
   if(packet.type==='hh_smart_start_choice'){
    if(packet.choice===null||typeof packet.choice==='string')onChoice(packet.choice)
    return
   }
   const content=packet.type==='hh_anti_stress_native_audio'&&typeof packet.data==='string'?
    {modelTurn:{parts:[{inlineData:{data:packet.data,mimeType:'audio/pcm;rate=24000'}}]}}:
    packet.type==='hh_anti_stress_native_interrupted'?{interrupted:true}:
    packet.type==='hh_smart_start_turn_complete'?{turnComplete:true}:null
   if(!content)throw Error()
   onProvider(JSON.stringify({serverContent:content}))
  }catch{failConnection()}
 }
 socket.onclose=socket.onerror=()=>finish(false)
 const canSend=()=>ready&&!closing&&!done&&socket.readyState===1
 return {closed,pause:()=>stop(),finish:()=>stop(),snapshot:()=>({canSendAudio:canSend()}),
  sendText(text){
   if(!standard||!canSend()||typeof text!=='string'||!text.trim()||text.length>1200||socket.bufferedAmount>256000)return false
   try{socket.send(JSON.stringify({type:'hh_standard_module_text',text}));return true}catch{failConnection();return false}
  },
  sendAudio(packet){
   if(!canSend()||!isGeminiLivePcmMessage(packet))return false
   if(socket.bufferedAmount>256000){failConnection();return false}
   try{socket.send(JSON.stringify(packet));return true}catch{failConnection();return false}
  }}
}
