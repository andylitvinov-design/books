// Native reviewed practice uses only exact reviewed neutral drafts. The low-level
// encrypted storage also supports a separate explicitly consented private intake
// namespace, validated by its own adapter. Never store raw audio or credentials.
// Same-browser recovery, not protection against a compromised origin.
import {canonicalJSON} from '../assessments/contracts.js'
import {journalWrite} from '../app/daybook-journal-contract.mjs'
import {createJournalSaver} from '../app/daybook-journal-save.mjs'
import {nativeContinuitySupported} from './native-session-continuity.mjs'
import {readNativeCheckpoint} from './native-rehearsal-reviewed-save.mjs'

const DB='hh-native-reviewed-outbox-v1',PRIVATE_INTAKE_DB='hh-express-analysis-outbox-v1',STORE='operations',MAX=64
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu
const fail=code=>Object.assign(Error(code),{code})
// A lost write or readback response must release the same immutable operation
// for retry. Race as well as abort: an injected/browser fetcher may ignore abort.
function deadlineFetcher(fetcher,{signal,timeoutMs=15000,schedule=setTimeout,cancel=clearTimeout}={}){
 return async(path,body,method,options={})=>{
  const signals=[...new Set([signal,options.signal].filter(Boolean))]
  if(signals.some(value=>value.aborted))throw fail('NATIVE_OUTBOX_CANCELLED')
  const controller=new AbortController()
  let timer,rejectDeadline
  const deadline=new Promise((_,reject)=>{rejectDeadline=reject})
  const abort=()=>{const error=fail('NATIVE_OUTBOX_CANCELLED');rejectDeadline(error);controller.abort(error)}
  for(const value of signals)value.addEventListener('abort',abort,{once:true})
  timer=schedule(()=>{
   const error=Object.assign(fail('NATIVE_JOURNAL_TIMEOUT'),{status:408})
   rejectDeadline(error);controller.abort(error)
  },timeoutMs)
  try{return await Promise.race([Promise.resolve().then(()=>fetcher(path,body,method,{...options,signal:controller.signal})),deadline])}
  finally{cancel(timer);for(const value of signals)value.removeEventListener('abort',abort)}
 }
}
const scopeFor=(accountId,spec)=>{
 if(typeof accountId!=='string'||!accountId||accountId.length>160||!nativeContinuitySupported(spec))throw fail('NATIVE_OUTBOX_SCOPE')
 return JSON.stringify([accountId,spec.program,spec.courseSessionId,spec.coachId??spec.resumeCoachId,spec.locale,spec.version,spec.releaseId??null])
}
const legacyKey=(scope,id)=>JSON.stringify([scope,id])
const keyFor=(scope,id,revision)=>JSON.stringify([scope,id,revision])
const validKey=(scope,draft,key)=>key===keyFor(scope,draft?.id,draft?.revision)||key===legacyKey(scope,draft?.id)
function verify(draft,spec){
 if(!draft||!uuid.test(draft.id)||!Number.isSafeInteger(draft.revision)||draft.revision<0||
    !readNativeCheckpoint({...draft,revision:draft.revision+1},spec))throw fail('NATIVE_OUTBOX_DRAFT_INVALID')
 // Apply the same contract used by the authenticated journal write.
 journalWrite({...draft,operationId:draft.id})
 return draft
}
const same=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
function completed(tx){return new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||fail('NATIVE_OUTBOX_STORAGE'));tx.onerror=()=>{}})}
function open(dbName,timeoutMs){
 if(!globalThis.indexedDB||!globalThis.crypto?.subtle||!globalThis.crypto?.randomUUID)throw fail('NATIVE_OUTBOX_STORAGE')
 return new Promise((resolve,reject)=>{
  let r,settled=false
  const failed=()=>{if(settled)return;settled=true;clearTimeout(timer);reject(fail('NATIVE_OUTBOX_STORAGE'))}
  const timer=setTimeout(failed,timeoutMs)
  try{r=indexedDB.open(dbName,1)}catch{failed();return}
  r.onupgradeneeded=()=>{
   if(settled){try{r.transaction?.abort()}catch{};return}
   const store=r.result.createObjectStore(STORE,{keyPath:'recordKey'});store.createIndex('scope','scope')
  }
  r.onblocked=failed;r.onerror=failed
  r.onsuccess=()=>{if(settled){r.result.close();return}settled=true;clearTimeout(timer);r.result.onversionchange=()=>r.result.close();resolve(r.result)}
 })
}
async function transact(dbName,mode,action,timeoutMs){
 const db=await open(dbName,timeoutMs)
 try{
  let tx
  try{tx=db.transaction(STORE,mode,...(mode==='readwrite'?[{durability:'strict'}]:[]))}
  catch{tx=db.transaction(STORE,mode)}
  const done=completed(tx);void done.catch(()=>{})
  let timer
  try{
   return await Promise.race([(async()=>{const value=await action(tx.objectStore(STORE));await done;return value})(),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(fail('NATIVE_OUTBOX_STORAGE')),timeoutMs)})])
  }catch(error){try{tx.abort()}catch{};throw error}
  finally{clearTimeout(timer)}
 }finally{db.close()}
}
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
const aad=(dbName,scope,recordKey,operationId)=>encoder.encode(JSON.stringify([dbName,scope,recordKey,operationId]))
async function unpack(row,scope,dbName){
 if(!row||row.scope!==scope||!uuid.test(row.operationId)||typeof row.recordKey!=='string'||!row.cryptoKey||!(row.iv instanceof Uint8Array)||row.iv.byteLength!==12||!(row.ciphertext instanceof ArrayBuffer)||row.ciphertext.byteLength>120000)throw fail('NATIVE_OUTBOX_INVALID')
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(dbName,scope,row.recordKey,row.operationId)},row.cryptoKey,row.ciphertext)
 const draft=JSON.parse(decoder.decode(data))
 if(!validKey(scope,draft,row.recordKey))throw fail('NATIVE_OUTBOX_INVALID')
 return {recordKey:row.recordKey,operationId:row.operationId,draft}
}
export function browserNativeJournalOutbox({purpose='native-reviewed',storageTimeoutMs=5000}={}){
 const dbName=purpose==='native-reviewed'?DB:purpose==='express-analysis-consented'?PRIVATE_INTAKE_DB:null
 if(!dbName||!Number.isSafeInteger(storageTimeoutMs)||storageTimeoutMs<1||storageTimeoutMs>30000)throw fail('NATIVE_OUTBOX_SCOPE')
 const transaction=(mode,action)=>transact(dbName,mode,action,storageTimeoutMs)
 return {
  async stage(scope,draft){
   const recordKey=keyFor(scope,draft.id,draft.revision)
   const existing=await transaction('readonly',store=>request(store.get(recordKey)))
   if(existing){const op=await unpack(existing,scope,dbName);if(!same(op.draft,draft))throw fail('NATIVE_OUTBOX_CONFLICT');return op}
   // A legacy one-entry operation is still recoverable; never duplicate it.
   const legacy=await transaction('readonly',store=>request(store.get(legacyKey(scope,draft.id))))
   if(legacy){const op=await unpack(legacy,scope,dbName);if(op.draft.revision===draft.revision){if(!same(op.draft,draft))throw fail('NATIVE_OUTBOX_CONFLICT');return op}}
   const operationId=crypto.randomUUID(),cryptoKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),iv=crypto.getRandomValues(new Uint8Array(12))
   const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(dbName,scope,recordKey,operationId)},cryptoKey,encoder.encode(JSON.stringify(draft)))
   const row={scope,recordKey,operationId,cryptoKey,iv,ciphertext}
   // Atomic add, not put: another tab cannot replace an unacknowledged operation.
   const winner=await transaction('readwrite',async store=>{
    const current=await request(store.get(recordKey))
    if(current)return current
    const count=await request(store.index('scope').count(scope))
    if(count>=MAX)throw fail('NATIVE_OUTBOX_FULL')
    await request(store.add(row));return row
   })
   const op=await unpack(winner,scope,dbName)
   if(!same(op.draft,draft))throw fail('NATIVE_OUTBOX_CONFLICT')
   return op
  },
  async list(scope){
   const rows=await transaction('readonly',store=>request(store.index('scope').getAll(scope,MAX+1)))
   if(rows.length>MAX)throw fail('NATIVE_OUTBOX_FULL')
   return Promise.all(rows.map(row=>unpack(row,scope,dbName)))
  },
  async remove(scope,op){
   await transaction('readwrite',async store=>{
    const row=await request(store.get(op.recordKey))
    if(!row)return
    if(row.scope!==scope||row.operationId!==op.operationId)throw fail('NATIVE_OUTBOX_CONFLICT')
    await request(store.delete(op.recordKey))
   })
  },
 }
}
async function replay(fetcher,accountId,spec,scope,outbox,op,{recovering=false}={}){
 verify(op?.draft,spec)
 if(!uuid.test(op.operationId)||!validKey(scope,op.draft,op.recordKey))throw fail('NATIVE_OUTBOX_INVALID')
 const saver=createJournalSaver(fetcher,accountId,()=>op.operationId)
 try{
  const result=await saver.save(op.draft)
  await outbox.remove(scope,op)
  return result
 }catch(error){
  // An authenticated deletion tombstone cancels this exact queued write. It
  // must never resurrect the deleted note or count as a successful save.
  if(error?.code==='JOURNAL_ENTRY_DELETED'&&error?.status===410){
   await outbox.remove(scope,op)
   if(recovering)return null
  }
  // Server returns REVISION_ADVANCED only after verifying the exact stored
  // operation receipt and fingerprint. Do not overwrite newer remote edits.
  if(recovering&&error?.code==='JOURNAL_REVISION_ADVANCED'){
   await outbox.remove(scope,op);return null
  }
  // Other conflicts retain the local operation for explicit resolution.
  throw error
 }
}
export function createNativeJournalSaver(fetcher,accountId,spec,{outbox=browserNativeJournalOutbox(),timeoutMs=15000,schedule=setTimeout,cancel=clearTimeout}={}){
 if(!nativeContinuitySupported(spec))return createJournalSaver(deadlineFetcher(fetcher,{timeoutMs,schedule,cancel}),accountId)
 const scope=scopeFor(accountId,spec)
 const stage=async draft=>{verify(draft,spec);return outbox.stage(scope,draft)}
 return {stage,async save(draft,operation,{signal}={}){
  if(signal?.aborted)throw fail('NATIVE_OUTBOX_CANCELLED')
  verify(draft,spec)
  const op=operation??await stage(draft)
  if(!same(op?.draft,draft))throw fail('NATIVE_OUTBOX_CONFLICT')
  return replay(deadlineFetcher(fetcher,{signal,timeoutMs,schedule,cancel}),accountId,spec,scope,outbox,op)
 }}
}
export async function recoverNativeJournalOutbox({fetcher,accountId,spec,signal,outbox=browserNativeJournalOutbox(),timeoutMs=15000,schedule=setTimeout,cancel=clearTimeout}){
 if(!nativeContinuitySupported(spec))return 0
 const scope=scopeFor(accountId,spec)
 let count=0
 const ops=await outbox.list(scope)
 if(!Array.isArray(ops)||ops.length>MAX)throw fail('NATIVE_OUTBOX_INVALID')
 const seen=new Set()
 for(const op of ops){
  verify(op?.draft,spec)
  const key=keyFor(scope,op.draft.id,op.draft.revision)
  if(seen.has(key)||!validKey(scope,op.draft,op.recordKey)||!uuid.test(op.operationId))throw fail('NATIVE_OUTBOX_CONFLICT')
  seen.add(key)
 }
 const ordered=[...ops].sort((a,b)=>a.draft.id.localeCompare(b.draft.id)||a.draft.revision-b.draft.revision)
 const boundedFetch=deadlineFetcher(fetcher,{signal,timeoutMs,schedule,cancel})
 for(const op of ordered){
  if(signal?.aborted)throw fail('NATIVE_OUTBOX_CANCELLED')
  await replay(boundedFetch,accountId,spec,scope,outbox,op,{recovering:true})
  count++
 }
 if(signal?.aborted)throw fail('NATIVE_OUTBOX_CANCELLED')
 return count
}
