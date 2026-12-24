// Opt-in native guided practice only. Drain already scheduled, complete coach
// audio with the mic physically released. No background resume, provider call,
// fabricated silence, storage, or extra token. The owner retains the pause.
export function startParkedMeditationDrain({context,player,expiresAtMs,selectPlayback,restoreRoute,onResult,now=()=>Date.now(),schedule=setTimeout,cancel=clearTimeout}={}){
 if(context?.state!=='running'||player?.playing!==true||
    !Number.isSafeInteger(expiresAtMs)||typeof onResult!=='function'||
    typeof context.addEventListener!=='function'||typeof context.removeEventListener!=='function')return null
 const samples=player.bufferedSamples
 const at=now()
 // Existing PCM queue is 24 kHz, capped at 60s. Leave a two-second
 // allowance for scheduled edges and never extend the provider reservation.
 if(!Number.isFinite(samples)||samples<=0||samples>1440000||
    !Number.isFinite(at)||expiresAtMs-at<Math.ceil(samples/24)+2000)return null
 let active=true,timer=null,selected=false
 const stateChange=()=>{if(context.state!=='running')finish(false)}
 function finish(completed){
  if(!active)return false
  active=false
  try{if(timer!==null)cancel(timer)}catch{}
  try{context.removeEventListener('statechange',stateChange)}catch{}
  // Only an actual exhausted queue and running audio clock may retire replay.
  const drained=completed===true&&context.state==='running'&&!player.playing&&now()<expiresAtMs
  try{player.stop()}catch{}
  try{void Promise.resolve(context.suspend()).catch(()=>{})}catch{}
  if(selected)try{restoreRoute?.()}catch{}
  onResult(drained)
  return true
 }
 try{
  selected=selectPlayback?.()===true
  if(!selected){active=false;return null}
  context.addEventListener('statechange',stateChange)
  if(context.state!=='running'){finish(false);return null}
  // A frozen page can delay this callback. No further PCM is admitted while
  // parked, so the already bounded queue is the hard audio-duration ceiling.
  timer=schedule(()=>finish(false),Math.min(62000,expiresAtMs-at))
  return {finish,isActive:()=>active}
 }catch{
  if(selected)finish(false)
  return null
 }
}
