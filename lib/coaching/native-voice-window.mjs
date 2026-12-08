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
