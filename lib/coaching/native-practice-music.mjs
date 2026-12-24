// Session-owned local playback of the existing original Holistic House score.
// No external provider, microphone mix or separate clock; a failed asset must
// never block the Director or its next spoken instruction.
export const NATIVE_PRACTICE_MUSIC_URL='/audio/holistic-house-soft-melody-gentle-waves-96s.wav'
// Original first-party fallback: 24-second loop of soft, slow consonant tones.
// Generate once on demand at a bounded sample rate; avoid network and paid media.
export function createNativePracticeFallback(context){
 const rate=22050,seconds=24,frames=rate*seconds,buffer=context.createBuffer(1,frames,rate),out=buffer.getChannelData(0)
 const chords=[[130.81,196,261.63,329.63],[110,164.81,220,261.63],[87.31,130.81,174.61,261.63],[98,146.83,196,293.66]]
 const tones=chords.map(chord=>chord.map(hz=>Math.round(hz*seconds)/seconds))
 const tau=Math.PI*2
 for(let i=0;i<frames;i++){
  const t=i/rate,section=Math.floor(t/6),phase=(t-section*6)/6,blend=(1-Math.cos(Math.PI*phase))/2
  let a=0,b=0
  for(let j=0;j<4;j++){
   const weight=j===0?.34:j===1?.22:j===2?.17:.12
   a+=weight*Math.sin(tau*tones[section][j]*t+ j*.7)
   b+=weight*Math.sin(tau*tones[(section+1)%4][j]*t+j*.7)
  }
  out[i]=.17*(a*(1-blend)+b*blend)*(.84+.16*Math.cos(tau*t/12))
 }
 return buffer
}
export function createNativePracticeMusic(context,{fetcher=(...args)=>fetch(...args)}={}){
 let disposed=false,wanted=false,loading=false,failed=false,fallbackAttempted=false,buffer=null,source=null,gain=null,offset=0,startedAt=0,fading=false
 const controller=new AbortController()
 function stop(){
  if(!source)return
  if(buffer?.duration>0)offset=(offset+Math.max(0,context.currentTime-startedAt))%buffer.duration
  const old=source,oldGain=gain;source=null;gain=null;fading=false
  try{old.stop()}catch{}
  try{old.disconnect()}catch{}
  try{oldGain?.disconnect()}catch{}
 }
 function play(){
  if(disposed||failed||!wanted||!buffer||source||context.state!=='running')return
  try{
   const node=context.createBufferSource(),volume=context.createGain()
   source=node;gain=volume;node.buffer=buffer;node.loop=true
   // The original score is already quiet. Web Audio gain works independently
   // of iOS HTML audio volume; coach and microphone are not routed through it.
   if(typeof volume.gain.setValueAtTime==='function'&&typeof volume.gain.linearRampToValueAtTime==='function'){
    volume.gain.setValueAtTime(0,context.currentTime);volume.gain.linearRampToValueAtTime(0.16,context.currentTime+0.35)
   }else volume.gain.value=0.16
   node.connect(volume);volume.connect(context.destination)
   startedAt=context.currentTime;node.start(0,offset)
  }catch{stop();failed=true}
 }
 // If the preloaded recording is not ready when quiet begins, pick the
 // locally authored fallback for this session. A stalled fetch/decoder cannot
 // consume the entire pause. Never replace an already playing buffer.
 function prepareFallbackBuffer(){
  if(disposed||buffer||fallbackAttempted)return false
  fallbackAttempted=true
  try{buffer=createNativePracticeFallback(context);return true}catch{return false}
 }
 async function prepare(){
  if(disposed||failed||buffer||loading)return
  loading=true
  try{
   const res=await fetcher(NATIVE_PRACTICE_MUSIC_URL,{signal:controller.signal,credentials:'same-origin'})
   if(disposed||buffer)return
   if(!res.ok)throw Error('PRACTICE_MUSIC_UNAVAILABLE')
   const bytes=await res.arrayBuffer()
   if(disposed||buffer)return
   const decoded=await context.decodeAudioData(bytes)
   if(disposed||buffer)return
   if(!Number.isFinite(decoded.duration)||decoded.duration<=0)throw Error('PRACTICE_MUSIC_INVALID')
   buffer=decoded;play()
  }catch{
   if(!disposed&&!buffer){if(prepareFallbackBuffer())play();else failed=true}
  }
  finally{loading=false}
 }
 function sync(quiet,authorized,remainingMs=null){
  if(disposed)return
  wanted=quiet===true&&authorized===true
  if(!wanted){stop();if(!authorized)offset=0}
  if(authorized===true&&!buffer&&!failed)void prepare()
  if(wanted){
   if(!buffer&&!failed&&prepareFallbackBuffer())controller.abort()
   play()
   // Fade just before a scheduled cue. Unexpected speech still hard-stops.
   if(source&&gain&&!fading&&Number.isFinite(remainingMs)&&remainingMs<=1000&&typeof gain.gain.setTargetAtTime==='function'){
    fading=true;gain.gain.cancelScheduledValues?.(context.currentTime);gain.gain.setTargetAtTime(0,context.currentTime,0.12)
   }
  }
 }
 function dispose(){
  if(disposed)return
  disposed=true;wanted=false;controller.abort();stop();buffer=null
 }
 return {sync,dispose,isPlaying:()=>source!==null}
}
