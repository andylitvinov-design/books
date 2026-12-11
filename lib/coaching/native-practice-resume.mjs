// Existing in-memory nativeWindow remains the sole session owner.
// Never extend a provider deadline or mint a new credential from a browser close.
export function canResumeNativePractice(r,now=Date.now()){
 return Boolean(r?.canResume&&r.started&&r.token&&typeof r.resumeHandle==='string'&&r.resumeHandle.length>0&&r.resumeHandle.length<=8192&&
  Number.isSafeInteger(r.expiresAtMs)&&r.expiresAtMs-now>=5000&&Number.isInteger(r.reconnects)&&r.reconnects>=0&&r.reconnects<4)
}

// Keep the last usable provider checkpoint when an update reports the
// *current* turn is not resumable. Never replace it with null or replay input.
export function updateNativeResumeCheckpoint(r,packet){
 if(packet?.resumable===null||packet?.resumable===undefined)return
 const handle=packet.resumeHandle
 r.checkpointCurrent=packet.resumable===true&&typeof handle==='string'&&handle.length>0&&handle.length<=8192
 if(r.checkpointCurrent)r.resumeHandle=handle
}

// Ordinary browser-direct setup failures can retry the same credential and
// handle only, with the existing three-attempt budget. Relays retain their own
// server-side authority, and a policy denial is never retried.
export function canRetryDirectResume(r,{denied=false,online=true,now=Date.now()}={}){
 return Boolean(r&&!denied&&online&&!r.ended&&!r.paused&&!r.expressIntro&&!r.claritySelection&&!r.nativeAcquaintance&&
  typeof r.resumeHandle==='string'&&r.resumeHandle.length>0&&r.resumeHandle.length<=8192&&
  Number.isInteger(r.reconnects)&&r.reconnects>=0&&r.reconnects<3&&
  Date.parse(r.liveToken?.expiresAt)-now>=5000&&r.stream?.active===true)
}

// GoAway is a warning, not a failed socket. Wait for a resumable, quiet
// boundary instead of closing an otherwise healthy connection mid-turn.
export function nativeGoAwayReady(r,now=Date.now()){
 return Boolean(r?.goAwayPending&&r.checkpointCurrent!==false&&r.ready&&!r.parked&&!r.earlyCompleted&&canResumeNativePractice(r,now)&&
  !r.inputGate?.userSpeech&&!r.inputGate?.coachPending&&!r.inputGate?.playing&&!r.player?.playing)
}

// Only one bounded retry of the SAME one-use credential after the initial
// socket actually closed before setup. Never mint, extend a lease, retry a
// policy/quota rejection, or start a second independent provider session.
export function canRetryNativeStartup(r,socket,code,now=Date.now()){
 return Boolean(r&&!r.closed&&!r.earlyCompleted&&!r.parked&&!r.started&&!r.ready&&r.socketAttempted&&
  r.socket===socket&&socket?.readyState===3&&r.startupRetries===0&&[1006,1011,1012,1013].includes(code)&&
  Number.isSafeInteger(r.token?.connectUntilMs)&&r.token.connectUntilMs-now>=2000&&
  Number.isSafeInteger(r.expiresAtMs)&&r.expiresAtMs-now>=2000)
}

// A known transient provider status may use an existing resume handle. Unknown
// errors, invalid setup, authorization and quota failures remain fail-closed.
export function nativeRetryableProviderError(error){
 return ['INTERNAL','UNAVAILABLE','DEADLINE_EXCEEDED'].includes(error?.status)||
  (error?.status===undefined&&[500,503,504].includes(error?.code))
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
  expected(r){return owner&&r.accountId===owner?attempts.get(key(r))??null:null},
  clear(r){if(owner&&r.accountId===owner)attempts.delete(key(r))}
 }
}
// Only the trusted Continue button for an interrupted attempt may skip a
// repeated Phase 0. Require exact same-scope journal identity, not a guess.
export function nativeInterruptedContinueDecision(recovery,expectedIds){
 if(!Array.isArray(expectedIds)||!expectedIds.length||recovery?.kind!=='resume'||
  typeof recovery.entry?.id!=='string'||!recovery.entry.id||!expectedIds.every(id=>id===recovery.entry.id)||
  !Number.isFinite(recovery.remaining)||recovery.remaining<=0)return null
 return {action:'continue',id:recovery.entry.id,revision:recovery.entry.revision,cursor:recovery.cursor,releaseId:recovery.releaseId,scenarioReleaseId:recovery.scenarioReleaseId,remaining:recovery.remaining}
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

// An explicit presentation re-entry is not a technical reconnect. Only an
// established, still admitted, parked attempt with no unreviewed candidate
// answers can be rebound through a fresh spoken Phase 0 on the same socket.
export function nativeParkedEntryEligible(r,{explicit=false,pinnedEdition=false,now=Date.now()}={}){
 if(!explicit||!pinnedEdition||!r?.parked||r.closed||r.earlyCompleted||!r.started||
  !r.entryReady||!r.entrySaved||r.entrySaving||r.pendingRecovery||r.resolvingRecovery||
  !r.ready||r.socket?.readyState!==1||!r.token||!Number.isSafeInteger(r.expiresAtMs)||
  r.expiresAtMs-now<15000||!r.reviewedSave||!r.protocolCapture)return false
 const snapshot=r.protocolCapture.snapshot(),status=r.reviewedSave.status()
 return Boolean(snapshot?.id&&Array.isArray(snapshot.rows)&&Array.isArray(status?.reviewed)&&
  status.cursor&&status.cursor!=='complete'&&snapshot.rows.every(row=>status.reviewed.some(saved=>
   saved.fieldId===row.fieldId&&saved.status===row.status&&saved.value===row.value)))
}
export function nativeParkedCheckpointMatches(snapshot,status,recovery){
 return Boolean(snapshot?.id&&status&&recovery?.kind==='resume'&&
  recovery.entry?.id===snapshot.id&&recovery.entry.revision===status.revision&&
  status.state==='saved'&&status.pendingOperations===0&&status.revision>0&&
  recovery.cursor===status.cursor&&status.savedCursor===status.cursor&&
  recovery.elapsed===status.elapsed&&status.savedElapsed===status.elapsed&&
  recovery.remaining!==0&&status.savedEntryCheck===status.entryCheck)
}
