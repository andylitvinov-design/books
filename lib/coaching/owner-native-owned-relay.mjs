import {geminiOwnerPracticeSetup,isGeminiLivePcmMessage} from './gemini-live-transport.mjs'

// The provider credential never leaves this server closure. Existing direct
// admission, model, voice, scenario and reservation are authoritative.
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const parse=(raw,max)=>{const s=typeof raw==='string'?raw:raw.toString('utf8');if(s.length>max)throw Error('frame');return JSON.parse(s)}
const control=(v,type)=>exact(v,['type'])&&v.type===type
const appCue=text=>typeof text==='string'&&text.length>0&&text.length<=5000&&/^\[APPLICATION [A-Z][A-Z _-]*[^\]]*\]/.test(text)
export function nativeOwnedRelayInput(v){
 if(isGeminiLivePcmMessage(v))return true
 if(exact(v,['realtimeInput'])&&exact(v.realtimeInput,['audioStreamEnd'])&&v.realtimeInput.audioStreamEnd===true)return true
 if(exact(v,['realtimeInput'])&&exact(v.realtimeInput,['text']))return appCue(v.realtimeInput.text)
 if(!exact(v,['clientContent']))return false
 const c=v.clientContent
 if(!exact(c,['turns','turnComplete'])||typeof c.turnComplete!=='boolean'||!Array.isArray(c.turns)||c.turns.length!==1)return false
 const turn=c.turns[0]
 if(!exact(turn,['role','parts'])||turn.role!=='user'||!Array.isArray(turn.parts)||turn.parts.length!==1||!exact(turn.parts[0],['text']))return false
 const text=turn.parts[0].text
 return appCue(text)
}

// Owner-only pilot. The caller authenticates before upgrade and admits the
// exact entry through the existing token service. No upstream on a failed
// admission and no browser-only close may settle the reservation.
export function attachOwnedNativeRelay(client,{admit,openProvider,program,deadlineAt,now=Date.now,schedule=setTimeout,cancel=clearTimeout,onSettlement=()=>{}}){
 if(client?.readyState!==1||typeof admit!=='function'||typeof openProvider!=='function'||!Number.isSafeInteger(deadlineAt))throw Error('relay unavailable')
 let phase='entry',grant=null,provider=null,openedAt=null,attempted=false,finished=false,timer=null,forced=false
 let work=Promise.resolve(),beginAt=null,bytes=0
 const abort=new AbortController()
 let finishTerminal
 const terminal=new Promise(resolve=>{finishTerminal=resolve})
 const report=status=>{try{onSettlement(status)}catch{}}
 const clear=()=>{if(timer!==null)cancel(timer);timer=null}
 const arm=(ms,fn)=>{clear();timer=schedule(fn,Math.max(0,ms))}
 const send=v=>{if(client.readyState!==1||Number(client.bufferedAmount??0)>256000)throw Error('client unavailable');client.send(JSON.stringify(v))}
 const closeClient=()=>{try{client.close(1000,'relay ended')}catch{}}
 async function finish(clean,unused=false){
  if(finished)return
  finished=true;phase='ended';clear()
  let released=false
  if(unused&&grant&&!attempted){
   try{released=await grant.finalizeUnusedServerToken()===true}catch{}
  }else if(clean&&!forced&&grant&&openedAt!==null){
   // A real normal close of the exclusively server-owned credential proves
   // transport settlement, even after browser network loss. Not session completion.
   try{released=await grant.finalizeServerClose(openedAt,now())===true}catch{}
  }
  abort.abort()
  report(grant?(released?'released':'retained'):'no-grant')
  try{send({type:'hh_native_relay_end',released})}catch{}
  closeClient()
  finishTerminal()
 }
 function stop(){
  if(phase==='closing'||phase==='ended')return
  phase='closing';clear()
  if(!provider){void finish(false,Boolean(grant&&!attempted));return}
  try{provider.close(1000,'relay ended')}catch{forced=true;try{provider.terminate()}catch{};void finish(false);return}
  if(!finished)arm(2000,()=>{forced=true;try{provider.terminate()}catch{};void finish(false)})
 }
 async function prepare(entry){
  try{
   const a=await admit(entry,abort.signal)
   if(phase!=='admitting'||abort.signal.aborted){
    let released=false
    try{released=await a?.finalizeUnusedServerToken?.()===true}catch{}
    report(released?'late-unused-released':'late-unused-retained');return
   }
   // Retain cleanup for this exact unused server grant even if local
   // metadata validation fails. No upstream socket has opened.
   if(typeof a?.finalizeServerClose!=='function'||typeof a.finalizeUnusedServerToken!=='function')throw Error('admission')
   grant=a
   if(!a.token||a.token.turnDirector||a.token.navigationMode!==undefined||!Number.isSafeInteger(a.token.sessionSeconds)||a.token.sessionSeconds<=0||a.token.sessionSeconds>600||
      !Number.isSafeInteger(a.token.expiresAtMs)||a.token.expiresAtMs>deadlineAt||a.token.expiresAtMs<=now()||
      !Number.isSafeInteger(a.token.connectUntilMs)||a.token.connectUntilMs<=now()||a.token.connectUntilMs>=a.token.expiresAtMs||
      typeof a.token.token!=='string'||!a.token.token)throw Error('admission')
   phase='admitted'
   const {token:credential,...meta}=a.token
   if(typeof credential!=='string')throw Error('admission')
   send({type:'hh_native_relay_admitted',session:{...meta,schema:'HH_OWNER_NATIVE_RELAY_V1'}})
   arm(Math.min(10000,a.token.connectUntilMs-now()),()=>stop())
  }catch{try{send({type:'hh_native_relay_error'})}catch{};stop()}
 }
 function begin(){
  const t=grant.token
  if(now()>=t.connectUntilMs)throw Error('expired')
  phase='opening';attempted=true
  provider=openProvider(t.token)
  provider.on('open',()=>{
   if(openedAt!==null)return
   openedAt=now()
   if(phase!=='opening')return
   try{provider.send(JSON.stringify(geminiOwnerPracticeSetup(t.model,t.voiceName,grant.locale,program,t.courseSessionId,null,null,grant.personaId,null,t.transcriptionVocabularyProfile??null,t.scenarioReleaseId)))}catch{stop()}
  })
  provider.on('message',raw=>{
   if(phase!=='opening'&&phase!=='live')return
   try{
    const v=parse(raw,600000)
    if(v.error||v.toolCall||v.toolCallCancellation){stop();return}
    // The relay owns the credential. Never forward a resumption handle.
    if(Object.hasOwn(v,'sessionResumptionUpdate')){
     delete v.sessionResumptionUpdate
     if(!Object.keys(v).length)return
    }
    if(v.setupComplete){if(phase!=='opening')throw Error('duplicate setup');phase='live';beginAt=now();arm(Math.min(t.expiresAtMs,deadlineAt)-now(),()=>stop())}
    else if(phase!=='live')throw Error('premature frame')
    send(v)
   }catch{stop()}
  })
  provider.on('error',()=>stop())
  provider.on('close',code=>{void finish(code===1000)})
  arm(Math.min(15000,t.expiresAtMs-now()),()=>stop())
 }
 client.on('message',raw=>{
  if(phase==='closing'||phase==='ended')return
  try{
   const v=parse(raw,23000)
   if(phase==='entry'){phase='admitting';arm(20000,()=>stop());work=prepare(v);return}
   if(control(v,'hh_native_relay_stop')){stop();return}
   if(phase==='admitted'&&control(v,'hh_native_relay_begin')){begin();return}
   if(phase!=='live'||!nativeOwnedRelayInput(v)||Number(provider.bufferedAmount??0)>200000)throw Error('input')
   if(isGeminiLivePcmMessage(v)){
    const data=v.realtimeInput.audio.data
    bytes+=data.length/4*3-(data.endsWith('==')?2:data.endsWith('=')?1:0)
    if(bytes>32000*((now()-beginAt)/1000+1))throw Error('audio rate')
   }
   provider.send(JSON.stringify(v))
  }catch{stop()}
 })
 client.on('close',()=>stop())
 client.on('error',()=>stop())
 arm(10000,()=>stop())
 // Also wait for a grant arriving after browser loss during admission.
 return {settled:()=>work,completed:()=>terminal.then(()=>work),close:()=>stop()}
}
