// Only fetch the first-party processor code. Attaching the microphone still
// requires the original admission checks, a live stream and a current run.
export async function primeCoachCapture(context,{timeoutMs=900}={}){
 if(!context?.audioWorklet?.addModule||typeof window.AudioWorkletNode!=='function')return false
 let timer
 try{
  const loaded=context.audioWorklet.addModule('/audio/my-coach-gemini-live-worklet.js').then(()=>true)
  // Use the existing capture fallback if the local module is slow. The
  // original promise cannot attach a second graph when it eventually resolves.
  if(typeof context.createScriptProcessor!=='function')return await loaded
  return await Promise.race([loaded,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeoutMs)})])
 }catch{return false}
 finally{clearTimeout(timer)}
}
