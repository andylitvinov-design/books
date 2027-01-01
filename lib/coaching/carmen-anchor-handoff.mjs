// Silent first-party media only. This controller never touches audio or speech.
// Each node is permanently bound to one verified asset. A requested phase
// changes selection only at an anchor, after decoding a real incoming frame.
export const ANCHOR_SECONDS=.30
export function createCarmenAnchorHandoff({prepare,show,stop,cancel,onReady}){
  let active=null,requested=null,pending=null,enabled=false,epoch=0,previous=null
  const failed=new Set()
  const target=()=>failed.has(requested)&&!failed.has('idle')?'idle':requested
  const resetPending=()=>{if(pending){cancel(pending.role);pending=null};++epoch}
  function begin(role){
    if(!enabled||!role||failed.has(role)||pending||role===active)return
    const token=++epoch
    pending={role,token}
    prepare(role,token)
  }
  return {
    enable(value){
      enabled=Boolean(value)
      if(!enabled){resetPending();if(active)stop(active);active=null;previous=null;onReady(false);return}
      if(!active)begin(target())
    },
    request(role){
      if(role===requested)return
      requested=role
      if(pending&&pending.role!==target())resetPending()
      if(!active)begin(target())
    },
    frame(role,time,duration){
      if(!enabled||role!==active||!Number.isFinite(time)||!Number.isFinite(duration))return
      const wrapped=previous!==null&&previous>=duration-.6&&time<=ANCHOR_SECONDS&&previous-time>1
      previous=time
      if(pending&&time>ANCHOR_SECONDS)resetPending()
      if(wrapped&&active!==target())begin(target())
    },
    decoded(role,token,time){
      if(!enabled||!pending||pending.role!==role||pending.token!==token||target()!==role)return false
      if(!Number.isFinite(time)||time<0||time>ANCHOR_SECONDS)return false
      if(active&&previous>ANCHOR_SECONDS){resetPending();return false}
      const outgoing=active
      active=role;pending=null;previous=time
      // The host keeps outgoing motion alive during the short fade and stops
      // only that stale layer after the incoming frame is actually visible.
      show(role,outgoing,token)
      onReady(true)
      return true
    },
    failed(role){
      failed.add(role)
      if(pending?.role===role)resetPending()
      if(active===role){
        // The host's onReady(false) pauses both physical nodes and revokes
        // their tokens. Revoke any candidate first so it can be freshly
        // prepared after the visible clip has failed.
        resetPending();stop(role);active=null;previous=null;onReady(false)
      }
      if(!active)begin(target())
    },
    retry(role){failed.delete(role);if(!active)begin(target())},
    snapshot(){return {active,requested,pending:pending&&{...pending},enabled}}
  }
}
