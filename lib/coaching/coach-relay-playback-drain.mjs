// Allow only already queued device PCM to drain after the provider closes.
// No network retries, extended admission or background playback. A bounded
// poll also handles AudioContext implementations that never fire onended.
export function waitForCoachRelayPlayback({current,playing,onDone,now=Date.now,schedule=setTimeout,cancel=clearTimeout}){
 const deadline=now()+3500
 let timer=null,active=true
 function check(){
  timer=null
  if(!active)return
  if(!current()||!playing()||now()>=deadline){
   active=false;onDone();return
  }
  timer=schedule(check,Math.min(40,deadline-now()))
 }
 check()
 return ()=>{
  active=false
  if(timer!==null)cancel(timer)
 }
}
