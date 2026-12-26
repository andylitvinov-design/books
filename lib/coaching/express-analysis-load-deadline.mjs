// A stalled browser/storage request must not leave the private intake on its
// first spinner. This cancels presentation only; no draft or save is discarded.
export async function withExpressAnalysisLoadDeadline(load,{signal,timeoutMs=10000}={}){
 if(signal?.aborted)throw signal.reason
 const controller=new AbortController()
 let timer,abort
 const deadline=new Promise((_,reject)=>{
  const stop=reason=>{controller.abort(reason);reject(reason)}
  abort=()=>stop(signal.reason)
  signal?.addEventListener('abort',abort,{once:true})
  timer=setTimeout(()=>stop(Object.assign(Error('ANALYSIS_PREFLIGHT_TIMEOUT'),{code:'ANALYSIS_PREFLIGHT_TIMEOUT'})),timeoutMs)
 })
 try{return await Promise.race([Promise.resolve().then(()=>load(controller.signal)),deadline])}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);if(!controller.signal.aborted)controller.abort()}
}
