// An iOS AudioContext can resume without another Gemini frame arriving.
export function bindNativeAudioRecovery(context, player, {active, onError}) {
 if(typeof context?.addEventListener!=='function'||typeof context?.removeEventListener!=='function')return ()=>{}
 let disposed=false
 const recover=()=>{
  if(disposed||context.state!=='running'||!active()||!player.playing)return
  try{player.resume()}catch{onError()}
 }
 context.addEventListener('statechange',recover)
 return ()=>{
  if(disposed)return
  disposed=true
  context.removeEventListener('statechange',recover)
 }
}
