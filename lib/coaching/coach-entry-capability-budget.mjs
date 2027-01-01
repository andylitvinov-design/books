export const COACH_ENTRY_CAPABILITY_BUDGET_MS=5000

// Bound the initial capability read and its one fast retry together.
// No audio, session text, provider calls, or grants pass through this helper.
export async function readCoachEntryCapabilities(read,{signal,timeoutMs=COACH_ENTRY_CAPABILITY_BUDGET_MS,
 setTimer=setTimeout,clearTimer=clearTimeout}={}){
 const unavailable={kind:'unavailable'}
 if(signal?.aborted)return unavailable
 const controller=new AbortController()
 const stop=()=>controller.abort()
 signal?.addEventListener('abort',stop,{once:true})
 let timer
 try{
  const deadline=new Promise(resolve=>{
   controller.signal.addEventListener('abort',()=>resolve(unavailable),{once:true})
   timer=setTimer(stop,timeoutMs)
  })
  const attempt=async()=>{
   for(let i=0;i<2&&!controller.signal.aborted;i++){
    let status
    try{status=await read(controller.signal)}catch{status=unavailable}
    if(controller.signal.aborted)return unavailable
    if(status?.kind==='ok'||status?.kind==='login')return status
   }
   return unavailable
  }
  return await Promise.race([deadline,attempt()])
 }finally{
  clearTimer(timer)
  signal?.removeEventListener('abort',stop)
 }
}
