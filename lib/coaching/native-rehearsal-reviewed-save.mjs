// First-party reviewed example storage only. No raw transcript, private facts,
// provider credentials, verified personal protocol or course credit.
import {nativeRehearsalJournalDraft,nativeRehearsalReviewedRow} from './native-rehearsal-protocol.mjs'

export function createNativeReviewedAutosave({sessionId,accountId,spec,save,timezone,localDay}){
 if(!sessionId||!accountId||!spec?.fields?.length||typeof save!=='function')throw Error('NATIVE_REVIEW_SAVE_INVALID')
 let revision=0,desired=new Map(),saved=new Map(),pending=null,inFlight=null,state='idle',closed=false
 const listeners=new Set()
 const same=(a,b)=>a.size===b.size&&[...a].every(([key,value])=>b.get(key)?.value===value.value&&b.get(key)?.status===value.status)
 const status=()=>({state,revision,reviewed:[...desired.values()],saved:[...saved.values()]})
 const publish=()=>{for(const listener of listeners)listener(status())}
 const valid=snapshot=>snapshot?.id===sessionId&&snapshot.program===spec.program&&snapshot.courseSessionId===spec.courseSessionId&&snapshot.locale===spec.locale&&snapshot.version===spec.version&&snapshot.mode===spec.mode&&snapshot.releaseId===spec.releaseId&&snapshot.coachId===spec.coachId
 function approve(snapshot,fieldId,value,status){
  if(closed||!valid(snapshot)||!Array.isArray(snapshot.rows)||!['candidate','skipped'].includes(status))return false
  const row=snapshot.rows.find(x=>x.fieldId===fieldId&&x.value===value&&x.status===status)
  const verified=nativeRehearsalReviewedRow(spec,row)
  if(!verified)return false
  desired.set(fieldId,verified)
  if(!same(desired,saved))state='saving'
  publish();void flush();return true
 }
 async function drain(){
  while(!closed){
   if(!pending){
    if(same(desired,saved)){state=revision?'saved':'idle';publish();return true}
    const rows=new Map(desired)
    const snapshot={id:sessionId,program:spec.program,courseSessionId:spec.courseSessionId,locale:spec.locale,version:spec.version,...(spec.mode?{mode:spec.mode}:{}),...(spec.coachId?{coachId:spec.coachId}:{}),...(spec.releaseId?{releaseId:spec.releaseId}:{}),rows:[...rows.values()]}
    pending={rows,draft:{...nativeRehearsalJournalDraft(snapshot,{timezone,localDay}),revision}}
   }
   state='saving';publish()
   try{
    const ack=await save(pending.draft)
    if(closed)return false
    if(ack?.id!==sessionId||ack.revision!==revision+1)throw Error('NATIVE_REVIEW_SAVE_UNCONFIRMED')
    revision=ack.revision;saved=pending.rows;pending=null
   }catch{if(!closed){state='error';publish()}return false}
  }
  return false
 }
 function flush(){
  if(closed)return Promise.resolve(false)
  if(!inFlight)inFlight=Promise.resolve().then(drain).finally(()=>{inFlight=null;if(!closed&&state==='saved'&&!same(desired,saved))void flush()})
  return inFlight
 }
 return {approve,flush,status,subscribe(listener){listeners.add(listener);listener(status());return ()=>listeners.delete(listener)},close(){closed=true;desired.clear();saved.clear();pending=null;listeners.clear()}}
}

// Session-local cache survives an in-document call view remount. No storage of
// raw voice or unreviewed captions. Account switch discards the previous scope.
let scopeAccount=null
const sessions=new Map()
export function nativeReviewedSaveSession({accountId,sessionId,create,now=Date.now()}){
 if(!accountId||!sessionId||typeof create!=='function')return null
 if(scopeAccount!==accountId){for(const item of sessions.values())item.controller.close();sessions.clear();scopeAccount=accountId}
 for(const [id,item] of sessions)if(item.expires<=now){item.controller.close();sessions.delete(id)}
 let item=sessions.get(sessionId)
 if(!item){
  // Keep the most recent bounded set of reviewed example sessions.
  if(sessions.size>=8){const [id,old]=sessions.entries().next().value;old.controller.close();sessions.delete(id)}
  item={controller:create(),expires:now+3600000};sessions.set(sessionId,item)
 }
 item.expires=now+3600000
 return item.controller
}
export function clearNativeReviewedSaveSessions(accountId){
 if(accountId!==scopeAccount)return
 for(const item of sessions.values())item.controller.close()
 sessions.clear();scopeAccount=null
}
