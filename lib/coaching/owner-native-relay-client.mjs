// Browser side of the gated owner relay. No provider credential is exposed.
function relayMessage(event){
 try{return JSON.parse(typeof event.data==='string'?event.data:new TextDecoder('utf-8',{fatal:true}).decode(event.data))}catch{return null}
}
export function openOwnedNativeRelay(path,entry,{signal,createSocket=url=>new WebSocket(url),origin=globalThis.location?.origin}={}){
 return new Promise((resolve,reject)=>{
  let socket,timer,done=false
  const cleanup=()=>{clearTimeout(timer);signal?.removeEventListener('abort',fail);socket?.removeEventListener('open',open);socket?.removeEventListener('message',message);socket?.removeEventListener('error',fail);socket?.removeEventListener('close',fail)}
  function fail(){if(done)return;done=true;cleanup();try{socket?.close()}catch{};reject(Error('NATIVE_TOKEN_UNAVAILABLE'))}
  function open(){try{socket.send(JSON.stringify(entry))}catch{fail()}}
  function message(event){
   const v=relayMessage(event)
   if(v?.type!=='hh_native_relay_admitted'||v.session?.schema!=='HH_OWNER_NATIVE_RELAY_V1'||Object.hasOwn(v.session,'token')){fail();return}
   done=true;cleanup();resolve({socket,token:v.session})
  }
  try{
   if(signal?.aborted||typeof origin!=='string'||!path.startsWith('/api/app/my-coach/native-live-relay?')){fail();return}
   const url=new URL(path,origin)
   if(url.origin!==origin){fail();return}
   url.protocol=url.protocol==='https:'?'wss:':'ws:'
   socket=createSocket(url.href);socket.binaryType='arraybuffer'
   socket.addEventListener('open',open);socket.addEventListener('message',message);socket.addEventListener('error',fail);socket.addEventListener('close',fail)
   signal?.addEventListener('abort',fail,{once:true});timer=setTimeout(fail,25000)
  }catch{fail()}
 })
}
export function closeOwnedNativeRelay(socket,{timeoutMs=3500}={}){
 if(socket?.readyState!==1){try{socket?.close()}catch{};return Promise.resolve(false)}
 return new Promise(resolve=>{
  let done=false,timer
  const finish=released=>{
   if(done)return;done=true;clearTimeout(timer)
   socket.removeEventListener('message',message);socket.removeEventListener('close',closed);socket.removeEventListener('error',closed)
   try{socket.close(1000,'practice ended')}catch{}
   resolve(released)
  }
  const closed=()=>finish(false)
  const message=event=>{const v=relayMessage(event);if(v?.type==='hh_native_relay_end')finish(v.released===true)}
  socket.addEventListener('message',message);socket.addEventListener('close',closed);socket.addEventListener('error',closed)
  timer=setTimeout(closed,timeoutMs)
  try{socket.send(JSON.stringify({type:'hh_native_relay_stop'}))}catch{closed()}
 })
}
