// A real, disclosed voice tap can precede two recovery requests. Unlock only
// silent output here. The admitted player owns microphone and network access.
export function primeStandardVoiceOutput({owner,personaId,locale,courseSessionId,protocolId}){
 if(!owner||!personaId||!['ru','en'].includes(locale)||!courseSessionId||!protocolId||
    document.visibilityState!=='visible'||!navigator.mediaDevices?.getUserMedia)return null
 let context,timer
 const release=()=>{
   clearTimeout(timer)
   document.removeEventListener('visibilitychange',cancel)
   window.removeEventListener('pagehide',cancel)
   const output=context
   context=null
   return output
 }
 function cancel(){
   try{void release()?.close()?.catch?.(()=>{})}catch{}
 }
 try{
   const Ctx=window.AudioContext||window.webkitAudioContext
   context=new Ctx({latencyHint:'interactive'})
   void context.resume()?.catch?.(cancel)
   const source=context.createBufferSource()
   source.buffer=context.createBuffer(1,128,context.sampleRate)
   source.connect(context.destination)
   source.start(0)
   document.addEventListener('visibilitychange',cancel)
   window.addEventListener('pagehide',cancel)
   timer=setTimeout(cancel,15000)
 }catch{cancel();return null}
 return {cancel,take(scope){
   if(!context||context.state==='closed'||document.visibilityState!=='visible'||
      owner!==scope.owner||personaId!==scope.personaId||locale!==scope.locale||
      courseSessionId!==scope.courseSessionId||protocolId!==scope.protocolId){cancel();return null}
   return release()
 }}
}
