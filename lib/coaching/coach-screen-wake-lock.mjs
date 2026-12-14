// Browser-only, per admitted call. No silent audio, microphone acquisition,
// timers, provider calls, or persistence. A hidden document never keeps a lock.
export const coachScreenNeedsWake=phase=>phase==='speaking'||phase==='listening'||phase==='thinking'

export function createCoachScreenWakeLock({navigatorLike,documentLike}={}){
 let wanted=false,epoch=0,held=null
 const releaseSentinel=sentinel=>{
  if(!sentinel||sentinel.released)return
  try{void Promise.resolve(sentinel.release()).catch(()=>{})}catch{}
 }
 function release(){
  if(!wanted&&!held)return
  wanted=false;epoch++
  const previous=held;held=null
  releaseSentinel(previous)
 }
 function setActive(active){
  if(active!==true||documentLike?.visibilityState!=='visible'){release();return}
  // Attempt once per active interval. If the OS declines or revokes the lock,
  // respect its battery/user decision; a fresh explicit resume can try again.
  if(wanted)return
  wanted=true
  const generation=++epoch
  try{
   const api=navigatorLike?.wakeLock
   if(typeof api?.request!=='function')return
   void Promise.resolve(api.request('screen')).then(sentinel=>{
    if(!sentinel)return
    if(!wanted||epoch!==generation||documentLike?.visibilityState!=='visible'){
     releaseSentinel(sentinel);return
    }
    held=sentinel
   }).catch(()=>{})
  }catch{}
 }
 return {setActive,release}
}
