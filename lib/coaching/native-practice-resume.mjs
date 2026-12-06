// Existing in-memory nativeWindow remains the sole session owner.
// Never extend a provider deadline or mint a new credential from a browser close.
export function canResumeNativePractice(r,now=Date.now()){
 return Boolean(r?.canResume&&r.started&&r.token&&typeof r.resumeHandle==='string'&&r.resumeHandle.length>0&&r.resumeHandle.length<=8192&&
  Number.isSafeInteger(r.expiresAtMs)&&r.expiresAtMs-now>=5000&&Number.isInteger(r.reconnects)&&r.reconnects>=0&&r.reconnects<4)
}

// Browser-local recovery fence. Only immutable scope and attempt ID; never
// audio, captions, credentials, permissions, private ratings or answers.
export function createNativeRecoveryFence(){
 let owner=null
 const attempts=new Map()
 const key=r=>JSON.stringify([r.personaId,r.locale,r.program,r.courseSessionId,r.captureSpec?.version??null,r.captureSpec?.releaseId??null])
 function setAccount(accountId){
  if(owner!==accountId){attempts.clear();owner=accountId}
 }
 return {
  setAccount,
  remember(r,id){if(owner&&r.accountId===owner&&typeof id==='string'&&id.length>0)attempts.set(key(r),id)},
  matches(r,recovery){
   if(!owner||r.accountId!==owner)return false
   const expected=attempts.get(key(r))
   return !expected||recovery?.kind==='resume'&&recovery.entry?.id===expected
  },
  clear(r){if(owner&&r.accountId===owner)attempts.delete(key(r))}
 }
}
export function nativeInterruptedAttemptId(r){
 if(r?.pendingRecovery?.kind==='resume')return r.pendingRecovery.entry?.id??null
 if(!r?.started||!r.reviewedSave||!r.protocolCapture)return null
 const cursor=r.reviewedSave.status().cursor
 return cursor&&cursor!=='complete'?r.protocolCapture.snapshot().id:null
}
export function nativePendingChoiceAction(r){
 if(!r?.started||!r.pendingRecovery||r.parked||!r.ready||r.resolvingRecovery||r.socket?.readyState!==1)return 'wait'
 if(r.recoveryAction)return 'resolve'
 if(r.inputGate.coachPending||r.inputGate.playing||r.inputGate.userSpeech||r.inputGate.waitingForAnswer())return 'wait'
 return 'clarify'
}
