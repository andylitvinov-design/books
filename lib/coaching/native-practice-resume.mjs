// Same-document, bounded, nonpersistent checkpoint. Never create a new lease
// from a client assertion that a previous provider socket has stopped.
const MAX_RECONNECTS=4
export function canResumeNativePractice(r,now=Date.now()){
 return Boolean(r?.started&&r.token&&typeof r.resumeHandle==='string'&&r.resumeHandle.length>0&&r.resumeHandle.length<=8192&&
  Number.isSafeInteger(r.expiresAtMs)&&r.expiresAtMs-now>=5000&&
  Number.isInteger(r.reconnects)&&r.reconnects>=0&&r.reconnects<MAX_RECONNECTS)
}
const same=(a,b)=>a.accountId===b.accountId&&a.personaId===b.personaId&&a.locale===b.locale&&a.program===b.program
export class NativePracticeResumeSlot {
 #value=null
 #timer=null
 constructor(now=Date.now){this.now=now}
 #drop(){clearTimeout(this.#timer);this.#timer=null;this.#value=null}
 put(scope,checkpoint){
  if(!scope.accountId||!canResumeNativePractice(checkpoint,this.now()))return false
  this.#drop()
  this.#value={scope:{...scope},checkpoint}
  this.#timer=setTimeout(()=>this.#drop(),Math.max(1,checkpoint.expiresAtMs-this.now()))
  this.#timer?.unref?.()
  return true
 }
 peek(scope,topics){
  const v=this.#value
  if(!v)return null
  if(v.scope.accountId!==scope.accountId||!canResumeNativePractice(v.checkpoint,this.now())){this.#drop();return null}
  return same(v.scope,scope)&&topics.includes(v.checkpoint.courseSessionId)?v.checkpoint:null
 }
 take(scope,topics){
  const v=this.peek(scope,topics)
  if(v)this.#drop()
  return v
 }
 clear(scope){if(this.#value&&same(this.#value.scope,scope))this.#drop()}
}
