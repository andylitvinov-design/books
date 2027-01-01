// Bounded lifecycle for one explicit, already-approved profile practice clip.
// The caller supplies the media element and immutable source; no network work
// occurs before a deliberate gesture and no automatic retry is performed.
export function createProfilePracticePlayback({onError=()=>{},schedule=setTimeout,cancel=clearTimeout}={}){
 let active=null
 const clear=a=>{if(a?.timer!==null&&a?.timer!==undefined){cancel(a.timer);a.timer=null}}
 const owns=a=>Boolean(a&&a===active&&a.el.getAttribute('src')===a.src&&
  (!a.el.currentSrc||a.el.currentSrc===a.src))
 function stop(){
  const a=active;active=null
  if(!a)return
  clear(a)
  try{a.el.pause()}catch{}
  try{a.el.removeAttribute('src');a.el.load()}catch{}
 }
 function fail(a){
  if(a!==active)return
  stop();onError(true)
 }
 function playing(el){
  const a=active
  if(owns(a)&&a.el===el&&!el.paused){a.pending=false;clear(a)}
 }
 function mediaError(el){
  const a=active
  if(owns(a)&&a.el===el&&el.error)fail(a)
 }
 function ended(el){
  const a=active
  if(!owns(a)||a.el!==el||!el.ended)return false
  stop();return true
 }
 function start(el,src){
  if(!el||typeof src!=='string'||!src||active?.pending)return false
  stop()
  const a={el,src,pending:true,timer:null};active=a
  onError(false)
  try{
   el.src=src;el.muted=false
   a.timer=schedule(()=>fail(a),12000)
   // Must remain synchronous in the user's tap for Safari media activation.
   void el.play()?.then(()=>{if(active===a)playing(el)},()=>{if(active===a)fail(a)})
  }catch{fail(a)}
  return true
 }
 return {start,stop,playing,mediaError,ended}
}
