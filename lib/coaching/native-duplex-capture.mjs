// Browser-local barge-in admission. Never change speaker gain to test a mic
// candidate. Confirm sustained independent voice against the scheduled PCM;
// ambiguous overlap stays local and does not interrupt an audible reply.
export class NativeDuplexCapture {
 constructor(){this.reset()}
 reset(){this.held=[];this.heldMs=0;this.voiced=0;this.strongMs=0;this.cleanMs=0;this.weakMs=0;this.quiet=0;this.age=0;this.probing=false;this.admitted=false;this.forwarded=false}
 sample({samples,level,residual=null,frameMs,blocked,audible=false,echoRecent=false,weakSpeech=false}){
  const ms=Math.max(0,Math.min(100,frameMs||0))
  const echoRisk=audible||echoRecent
  const measured=Number.isFinite(residual)
  const independent=level>=.012&&(!echoRisk||(measured&&residual>=Math.max(.012,level*.20)))
  const clean=!echoRisk||(measured&&residual>=level*.65)
  const frame={samples,level:measured?residual:level,ms}
  if(!blocked){this.reset();return {action:null,frames:[frame]}}
  if(this.admitted){
   // Never grant human speech evidence for an echo-only or uncertain frame.
   // If the caller was quieter than the speaker, wait for their first clean
   // frame after the confirmed cut, then forward the rest of that same turn.
   if(!this.forwarded){
    if(!clean||!independent)return {action:null,frames:[]}
    this.forwarded=true;return {action:'onset',frames:[frame]}
   }
   return {action:null,frames:[clean?frame:{samples:new Float32Array(samples.length),level:0,ms}]}
  }
  if(!this.voiced&&!this.probing&&!independent)return {action:null,frames:[]}
  if(!this.voiced&&!this.probing&&audible)this.probing=true
  this.age+=ms
  this.quiet=independent?0:this.quiet+ms
  if(independent)this.voiced+=ms
   // Faster confirmation only for sustained, measured clean independent speech.
   const strong=independent&&clean&&measured&&residual>=.018&&residual>=level*.85
   this.strongMs=strong?this.strongMs+ms:0
   this.cleanMs=independent&&clean?this.cleanMs+ms:0
   if(independent&&weakSpeech===true)this.weakMs+=ms
   if(clean){this.held.push(frame);this.heldMs+=ms}
  while(this.heldMs>420||this.held.length>32){this.heldMs-=this.held.shift().ms}
  const confirmed=this.probing
    ?this.strongMs>=120||this.cleanMs>=160||this.weakMs>=240
    :echoRisk?this.cleanMs>=160||this.weakMs>=240:this.voiced>=80
  if(confirmed){
   // Only clean independent evidence or sustained calibrated coherent
   // residual can cut the speaker. Mixed onset stays local until clean.
   const frames=this.held.some(f=>f.level>=.012)?this.held:[]
   if(!frames.length&&this.weakMs<240){this.reset();return {action:null,frames:[]}}
   this.reset();this.admitted=true;this.forwarded=frames.length>0
   return {action:'interrupt',frames}
  }
  if(this.quiet>=80||this.age>=440)this.reset()
  return {action:null,frames:[]}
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
  const {modelTurn,outputTranscription,interrupted,generationComplete,turnComplete,...input}=content
  return input
 }
}
