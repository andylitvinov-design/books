// A paused native window may receive the tail of a provider turn after
// audioStreamEnd. That old traffic must never arm the resumed live input gate.
export function parkNativeProviderTurn(previous,socket,gate,bargeFence){
 const outstanding=Boolean(gate&&!gate.awaitingInputCompletion()&&
  (gate.coachPending||gate.userSpeech||gate.voicedMs||bargeFence?.waiting))
 if(previous&&previous.socket===socket){
  if(outstanding){previous.pending=true;previous.terminalObserved=false}
  return previous
 }
 return {socket,pending:outstanding,terminalObserved:Boolean(gate?.awaitingInputCompletion())}
}
// Keep only boundary flags; never retain hidden PCM, captions or tool arguments.
// A caption can arrive separately after turnComplete. It is not another
// provider turn. Preserve the observed terminal until actual new media arrives.
export function observeParkedProviderBoundary(fence,{terminal=false,media=false,caption=false}){
 if(terminal){fence.pending=false;fence.terminalObserved=true;return}
 if(media){fence.pending=true;fence.terminalObserved=false;return}
 if(caption&&!fence.terminalObserved)fence.pending=true
}
export function observeParkedProviderTurn(fence,socket,packet,modelTurnSeen=false){
 if(!fence||fence.socket!==socket||!packet)return
 observeParkedProviderBoundary(fence,{terminal:packet.turnComplete===true||packet.interrupted===true,
  media:hasParkedProviderAudio(packet),caption:Boolean(packet.output||modelTurnSeen)})
}
// Parsed frames may contain empty PCM strings. A non-audio modelTurn is
// treated like a caption, never new media after an observed terminal.
export function hasParkedProviderAudio(packet){
 return Array.isArray(packet?.audio)&&packet.audio.some(chunk=>typeof chunk==='string'&&chunk.length>0)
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

