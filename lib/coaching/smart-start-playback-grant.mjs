const grants=new WeakSet()
export const usableSmartStartPlayback=grant=>grants.has(grant)&&grant.available()
// A deliberate, disclosed tap may prime output while the previous voice relay closes.
// This never acquires a microphone or authorizes the destination provider.
export function prepareSmartStartPlayback(event,{Audio,now=Date.now}={}){
 if(event?.isTrusted!==true||typeof Audio!=='function')return null
 let context,playback
 try{
  context=new Audio({latencyHint:'interactive'})
  playback=Promise.resolve(context.resume())
  void playback.catch(()=>{})
 }catch{
  if(context)try{void Promise.resolve(context.close()).catch(()=>{})}catch{}
  return null
 }
 const until=now()+15000
 let expiry
 const available=()=>Boolean(context&&now()<until&&context.state!=='closed')
 const release=()=>{
  clearTimeout(expiry)
  if(!context)return
  const retired=context;context=null
  try{void Promise.resolve(retired.close()).catch(()=>{})}catch{}
 }
 const grant=Object.freeze({available,release,take(){
  if(!context)return null
  if(!available()){release();return null}
  clearTimeout(expiry)
  const primed={context,resumed:playback};context=null
  return primed
 }})
 grants.add(grant)
 expiry=setTimeout(release,15000);expiry?.unref?.()
 return grant
}
