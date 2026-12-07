// Browser-local barge-in admission. Never send a speculative speaker-overlap
// candidate to Gemini. Probe by muting the speaker, confirm sustained residual
// voice, then release the bounded, independently voiced onset in order.
export class NativeDuplexCapture {
 constructor(){this.reset()}
 reset(){this.held=[];this.heldMs=0;this.voiced=0;this.quiet=0;this.age=0;this.afterMute=0;this.probing=false;this.admitted=false}
 sample({samples,level,residual=null,frameMs,blocked,audible=false,echoRecent=false}){
  const ms=Math.max(0,Math.min(100,frameMs||0))
  const independent=level>=.012&&(residual===null||residual>=Math.max(.012,level*.32))
  const clean=residual===null||residual>=level*.65
  const frame={samples,level:residual??level,ms}
  if(!blocked){const action=this.probing?'restore':null;this.reset();return {action,frames:[frame]}}
  if(this.admitted){
   this.quiet=independent?0:this.quiet+ms
   // Retain quiet phonemes/silence for VAD, but never transmit a known echo.
   const frames=[clean?frame:{samples:new Float32Array(samples.length),level:0,ms}]
   // The cancelled playback tail belongs to this same admitted human turn.
   // A quiet gap must not trigger a second interruption before it clears.
   return {action:null,frames}
  }
  if(!this.voiced&&!this.probing&&!independent)return {action:null,frames:[]}
  let action=null
  if(!this.voiced&&!this.probing&&audible){this.probing=true;action='probe'}
  this.age+=ms
  this.quiet=independent?0:this.quiet+ms
  if(independent){
   this.voiced+=ms
   if(this.probing&&this.age>=140)this.afterMute+=ms
  }
  // The local onset may contain quiet syllables but not dominant speaker echo.
  if(clean){this.held.push(frame);this.heldMs+=ms}
  while(this.heldMs>420||this.held.length>32){this.heldMs-=this.held.shift().ms}
  const confirmed=this.probing?this.voiced>=240&&this.afterMute>=100:this.voiced>=(echoRecent?160:80)
  if(confirmed&&this.held.length){
   const frames=this.held;this.reset();this.admitted=true
   return {action:'interrupt',frames}
  }
  if(this.quiet>=80||this.age>=440){const restore=this.probing;this.reset();return {action:restore?'restore':null,frames:[]}}
  return {action,frames:[]}
 }
}

// A local cut precedes Gemini's cancellation acknowledgement. The cancelled
// model turn may still arrive in the socket. Its audio/captions/boundary must
// not be played or interpreted as the next client's completed answer.
export class NativeBargeFence {
 constructor(){this.reset()}
 reset(){this.waiting=false;this.awaitFresh=false;this.freshInput=false}
 interrupt(providerPending){this.reset();this.waiting=Boolean(providerPending);this.awaitFresh=true}
 markFresh(){if(!this.waiting)this.awaitFresh=false}
 filter(content,packet){
  if(!this.awaitFresh)return content
  if(this.waiting){
   if(packet.interrupted||packet.turnComplete)this.waiting=false
  }else if(!packet.interrupted){
   // A new input caption after the cancellation boundary may have a genuinely
   // silent response. A duplicate old empty boundary is not such evidence.
   if(packet.input||packet.interim)this.freshInput=true
   if(packet.audio.length||packet.output||(packet.turnComplete&&this.freshInput)){
    this.markFresh();return content
   }
  }
  if(!content)return content
  const {modelTurn,outputTranscription,interrupted,turnComplete,...input}=content
  return input
 }
}
