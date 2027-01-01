// Optional approximate mouth movement. The coach remains audible through
// the existing speaker. Only one of four 80 ms movement codes leaves the player.
// No raw samples, text, pitch, phonemes or microphone stream are forwarded.
export function motionEncoder(emit){
 let count=0,energy=0,edges=0,previous=0
 function reset(){count=0;energy=0;edges=0;previous=0}
 function push(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength%2||bytes.byteLength>3200)throw Error('INVALID_TIMING')
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  for(let i=0;i<bytes.byteLength;i+=2){
   const v=view.getInt16(i,true)/32768
   // A short-window measure of brightness helps distinguish an open
   // vowel from a rounder or narrower mouth. Discard the measurement.
   if(count)edges+=(v-previous)**2
   previous=v
   energy+=v*v
   if(++count!==1280)continue
   const rms=Math.sqrt(energy/count)
   const brightness=edges/Math.max(energy,1e-9)
   const code=rms<0.012?'M0':brightness>0.28?'M3':brightness<0.04||rms<0.045?'M1':'M2'
   reset()
   emit(code)
  }
 }
 return {push,reset}
}

// These four fixed, nonverbal frames are the entire vendor audio alphabet.
// Create fresh PCM16 at 16 kHz. The provider receives no source samples.
export function motionFrame(code){
 if(!['M0','M1','M2','M3'].includes(code))throw Error('INVALID_MOTION')
 const packet=new Uint8Array(2560)
 if(code==='M0')return packet
 const view=new DataView(packet.buffer)
 const [low,high,level]=code==='M1'?[3,7,5500]:code==='M2'?[6,10,11000]:[3,18,7200]
 for(let i=0;i<1280;i++){
  const phase=2*Math.PI*125*i/16000
  const envelope=Math.min(1,i/60,(1279-i)/60)
  const sample=Math.sin(phase)*0.32+Math.sin(phase*low)*0.43+Math.sin(phase*high)*0.25
  view.setInt16(2*i,Math.round(sample*envelope*level),true)
 }
 return packet
}
