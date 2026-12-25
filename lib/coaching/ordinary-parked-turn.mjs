// Ordinary direct Live has a separate, intentional retained-audio path.
// Do not discard an actual reply that was already pending or playing when
// the person paused. Only an idle and completely settled socket can carry
// the stale-provider fence. No audio, captions or credentials are retained.
export function ordinaryIdleParkedTurn(r) {
 if(!r?.ready||!r.introSent||r.socket?.readyState!==1||
    r.lastAssistantTurnFinished!==true||r.pausedPhase!=='listening'||
    r.humanTurnPending||r.speaking||r.player?.playing||r.pendingAudio?.length||
    r.awaitingBargeReply||r.postBarge||r.modelTurnComplete||r.inputEvidence||
    r.inputText||r.interimInput||r.bargeDetector?.userActive)return null
 return {socket:r.socket,pending:false}
}
export function discardOrdinaryIdleParkedFrame(r,frame) {
 const fence=r?.idleParkedTurn
 if(!r?.paused||!fence||fence.socket!==r.socket||!frame)return false
 if(frame.turnComplete||frame.interrupted)fence.pending=false
 else if(frame.audio?.length||frame.output)fence.pending=true
 return true
}
