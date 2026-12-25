// A paused native window may receive the tail of a provider turn after
// audioStreamEnd. That old traffic must never arm the resumed live input gate.
export function parkNativeProviderTurn(previous,socket,gate,bargeFence){
 const outstanding=Boolean(gate&&!gate.awaitingInputCompletion()&&
  (gate.coachPending||gate.userSpeech||gate.voicedMs||bargeFence?.waiting))
 if(previous&&previous.socket===socket){previous.pending ||= outstanding;return previous}
 return {socket,pending:outstanding}
}
// Keep only a boolean; never retain hidden PCM, captions or tool arguments.
export function observeParkedProviderTurn(fence,socket,content){
 if(!fence||fence.socket!==socket||!content)return
 if(content.turnComplete===true||content.interrupted===true){fence.pending=false;return}
 if(content.modelTurn||content.outputTranscription)fence.pending=true
}
// An already clean parked socket has no added delay. A known outstanding
// old turn must settle before a fresh continuation can be issued. If it
// doesn't, leave the existing session parked rather than overlap turns.
export async function waitForParkedProviderTurn(fence,{current,socket,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),timeoutMs=1200}){
 const deadline=now()+timeoutMs
 while(current()&&fence&&fence.socket===socket()&&fence.pending&&fence.socket?.readyState===1){
  const left=deadline-now()
  if(left<=0)return false
  await sleep(Math.min(40,left))
 }
 return current()
}
