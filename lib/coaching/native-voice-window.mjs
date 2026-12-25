// Read-only presentation of trusted voice-window boundaries.
const MAX_WAIT_SECONDS=90000
export function nativeVoiceWindowSnapshot(nowMs,deadlines){
 if(!Number.isSafeInteger(nowMs)||nowMs<=0||!Array.isArray(deadlines))throw Error('Invalid voice window')
 const ends=deadlines.filter(value=>value!==null).map(value=>{
  if(typeof value!=='number'&&(typeof value!=='string'||!/^\d+$/.test(value)))throw Error('Invalid voice window')
  const ms=Number(value)
  if(!Number.isSafeInteger(ms)||ms<0)throw Error('Invalid voice window')
  return ms
 })
 const retryAfterSeconds=Math.max(0,Math.ceil((Math.max(nowMs,...ends)-nowMs)/1000))
 if(retryAfterSeconds>MAX_WAIT_SECONDS)throw Error('Invalid voice window')
 return {busy:retryAfterSeconds>0,retryAfterSeconds}
}
export function nativeVoiceWaitDeadline(window,monotonicNow){
 const seconds=window?.retryAfterSeconds
 if(window?.busy!==true||!Number.isSafeInteger(seconds)||seconds<1||seconds>MAX_WAIT_SECONDS||!Number.isFinite(monotonicNow)||monotonicNow<0)return null
 return monotonicNow+seconds*1000
}
export function nativeVoiceWaitSeconds(deadline,monotonicNow){
 if(!Number.isFinite(deadline)||!Number.isFinite(monotonicNow))return 0
 return Math.max(0,Math.ceil((deadline-monotonicNow)/1000))
}
export function canEndPreviousNativeWindow(previous,current,owner){
 return Boolean(owner&&previous&&previous===current&&!previous.closed&&previous.accountId===owner)
}

// Only retire the exact detached, parked runtime after both its wall-clock and
// monotonic deadline. This is local cleanup, never provider-lease settlement.
export function canRetireExpiredNativeWindow(previous,current,owner,wallNow,monotonicNow){
 return Boolean(canEndPreviousNativeWindow(previous,current,owner)&&previous.parked===true&&
  !previous.view&&!previous.resuming&&typeof previous.expire==='function'&&
  Number.isSafeInteger(previous.expiresAtMs)&&previous.expiresAtMs>0&&
  Number.isSafeInteger(wallNow)&&wallNow>=previous.expiresAtMs&&
  Number.isFinite(previous.expiryMonotonic)&&previous.expiryMonotonic>=0&&
  Number.isFinite(monotonicNow)&&monotonicNow>=previous.expiryMonotonic)
}


// Read-only capability lookup, shared by the initial tap and the retry button.
// Keep the view's cancellation signal separate so a timeout can still render
// the retry UI. Race the body read too, even if the network ignores abort.
export async function readNativeVoiceReadiness(path,signal){
 const failed={available:false,reason:'connection_check_failed'}
 if(signal.aborted)return failed
 const request=new AbortController()
 let timer,cancel
 const stopped=new Promise(resolve=>{
  cancel=()=>{resolve(failed);request.abort()}
  signal.addEventListener('abort',cancel,{once:true})
  timer=setTimeout(cancel,8000)
 })
 try{
  const read=async()=>{
   const response=await fetch(path,{credentials:'same-origin',cache:'no-store',signal:request.signal})
   if(!response.ok)return failed
   const value=await response.json()
   return typeof value?.available==='boolean'?value:failed
  }
  return await Promise.race([read(),stopped])
 }catch{return failed}
 finally{clearTimeout(timer);signal.removeEventListener('abort',cancel)}
}

// A trusted gesture may prime local playback, but only an admitted active
// view can request microphone permission after an asynchronous preflight.
export async function captureAfterCoachVoiceAdmission({prepare,signal,isCurrent,capture}){
 if(signal.aborted||!isCurrent())throw Error('COACH_VOICE_NOT_ADMITTED')
 const allowed=await prepare(signal)
 if(allowed!==true||signal.aborted||!isCurrent())throw Error('COACH_VOICE_NOT_ADMITTED')
 return capture()
}

// A browser close does not release a reservation. A lost relay acknowledgement
// gets one bounded, read-only retry on the current view, not only the old
// coach view. Even a confirmed close may race the first busy readiness read;
// check that contradiction once after a shorter delay, never infer release.
export async function readNativeVoiceAfterRelayClose(read,closing,signal,delayMs=2500){
 if(!closing)return read()
 const receipt=await closing
 const first=await read()
 if(first?.voiceWindow?.busy!==true||signal.aborted)return first
 const followupDelay=receipt===true?Math.min(250,delayMs):delayMs
 await new Promise(resolve=>{
  const settle=()=>{clearTimeout(timer);signal.removeEventListener('abort',settle);resolve()}
  const timer=setTimeout(settle,followupDelay)
  signal.addEventListener('abort',settle,{once:true})
 })
 return signal.aborted?first:read()
}
