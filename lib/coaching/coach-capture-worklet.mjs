// Only fetch the first-party processor code. Attaching the microphone still
// requires the original admission checks, a live stream and a current run.
export async function primeCoachCapture(context,{timeoutMs=900,workletOnlyTimeoutMs=4000}={}){
 if(!context?.audioWorklet?.addModule||typeof window.AudioWorkletNode!=='function')return false
 let timer
 try{
  const loaded=context.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js').then(()=>true)
  // Use the existing capture fallback if the local module is slow. The
  // original promise cannot attach a second graph when it eventually resolves.
  // A worklet-only browser has no secondary graph and gets a longer but
  // finite deadline. A stalled module must release the startup; the caller
  // uses its existing explicit capture error/teardown, not another provider.
  const deadline=typeof context.createScriptProcessor==='function'?timeoutMs:workletOnlyTimeoutMs
  return await Promise.race([loaded,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),deadline)})])
 }catch{return false}
 finally{clearTimeout(timer)}
}
