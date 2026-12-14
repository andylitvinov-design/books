// Same-browser recovery of consented first-party drafts. Only ciphertext and
// a nonextractable key reach IndexedDB. No audio, cookies or provider tokens.
import {canonicalJSON} from '../assessments/contracts.js'

const DB='hh-coach-encrypted-pending-v1',STORE='operations'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu
const fail=code=>Object.assign(Error(code),{code})
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
function completed(tx){return new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||fail('COACH_OUTBOX_STORAGE'));tx.onerror=()=>{}})}
function open(timeoutMs){
 if(!globalThis.indexedDB||!globalThis.crypto?.subtle||!globalThis.crypto?.randomUUID)throw fail('COACH_OUTBOX_STORAGE')
 return new Promise((resolve,reject)=>{
  let r,settled=false
  const rejectStorage=()=>{if(settled)return;settled=true;clearTimeout(timer);reject(fail('COACH_OUTBOX_STORAGE'))}
  const timer=setTimeout(rejectStorage,timeoutMs)
  try{r=indexedDB.open(DB,1)}catch{rejectStorage();return}
  r.onupgradeneeded=()=>{
   if(settled){try{r.transaction?.abort()}catch{};return}
   const store=r.result.createObjectStore(STORE,{keyPath:'recordKey'});store.createIndex('ownerScope','ownerScope')
  }
  r.onblocked=rejectStorage
  r.onerror=rejectStorage
  r.onsuccess=()=>{if(settled){r.result.close();return}settled=true;clearTimeout(timer);r.result.onversionchange=()=>r.result.close();resolve(r.result)}
 })
}
async function transact(mode,action,timeoutMs){
 const db=await open(timeoutMs)
 try{
  let tx
  try{tx=db.transaction(STORE,mode,...(mode==='readwrite'?[{durability:'strict'}]:[]))}
  catch{tx=db.transaction(STORE,mode)}
  const done=completed(tx);void done.catch(()=>{})
  let timer
  try{
   // A stalled browser database must not hold the server save or page
   // departure indefinitely. Abort the transaction; a late open is closed.
   return await Promise.race([(async()=>{const result=await action(tx.objectStore(STORE));await done;return result})(),
    new Promise((_,reject)=>{timer=setTimeout(()=>{try{tx.abort()}catch{};reject(fail('COACH_OUTBOX_STORAGE'))},timeoutMs)})])
  }catch(error){try{tx.abort()}catch{};throw error}
  finally{clearTimeout(timer)}
 }catch(error){if(typeof error?.code==='string'&&error.code.startsWith('COACH_OUTBOX_'))throw error;throw fail('COACH_OUTBOX_STORAGE')}
 finally{db.close()}
}
export function createEncryptedCoachOutbox({namespace,maxEntries=512,maxBytes=1800000,storageTimeoutMs=5000}={}){
 if(typeof namespace!=='string'||!/^[a-z0-9_-]{1,80}$/u.test(namespace)||!Number.isSafeInteger(maxEntries)||maxEntries<1||maxEntries>1024||!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>2000000||!Number.isSafeInteger(storageTimeoutMs)||storageTimeoutMs<1||storageTimeoutMs>30000)throw fail('COACH_OUTBOX_SCOPE')
 const transaction=(mode,action)=>transact(mode,action,storageTimeoutMs)
 const ownerScope=owner=>{
  if(typeof owner!=='string'||!owner||owner.length>160)throw fail('COACH_OUTBOX_SCOPE')
  return JSON.stringify([namespace,owner])
 }
 const key=(scope,identity,revision)=>{
  if(typeof identity!=='string'||!identity||identity.length>1000||!Number.isSafeInteger(revision)||revision<0)throw fail('COACH_OUTBOX_SCOPE')
  return JSON.stringify([scope,identity,revision])
 }
 const aad=row=>encoder.encode(JSON.stringify([DB,row.ownerScope,row.recordKey,row.operationId]))
 async function unpack(row,scope){
  if(!row||row.ownerScope!==scope||row.recordKey!==key(scope,row.identity,row.revision)||!uuid.test(row.operationId)||
   !row.cryptoKey||row.cryptoKey.extractable!==false||row.cryptoKey.algorithm?.name!=='AES-GCM'||!(row.iv instanceof Uint8Array)||row.iv.byteLength!==12||
   !(row.ciphertext instanceof ArrayBuffer)||row.ciphertext.byteLength>maxBytes+16)throw fail('COACH_OUTBOX_INVALID')
  let value
  try{value=JSON.parse(decoder.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(row)},row.cryptoKey,row.ciphertext)))}
  catch{throw fail('COACH_OUTBOX_INVALID')}
  return {recordKey:row.recordKey,identity:row.identity,revision:row.revision,operationId:row.operationId,value}
 }
 return {
  async stage(owner,identity,revision,value){
   const scope=ownerScope(owner),recordKey=key(scope,identity,revision),serialized=JSON.stringify(value)
   if(typeof serialized!=='string'||encoder.encode(serialized).byteLength>maxBytes)throw fail('COACH_OUTBOX_TOO_LARGE')
   const immutable=JSON.parse(serialized)
   const existing=await transaction('readonly',store=>request(store.get(recordKey)))
   if(existing){const op=await unpack(existing,scope);if(canonicalJSON(op.value)!==canonicalJSON(immutable))throw fail('COACH_OUTBOX_CONFLICT');return op}
   const row={ownerScope:scope,recordKey,identity,revision,operationId:crypto.randomUUID(),
    cryptoKey:await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),iv:crypto.getRandomValues(new Uint8Array(12))}
   row.ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(row)},row.cryptoKey,encoder.encode(serialized))
   const winner=await transaction('readwrite',async store=>{
    const prior=await request(store.get(recordKey));if(prior)return prior
    if(await request(store.index('ownerScope').count(scope))>=maxEntries)throw fail('COACH_OUTBOX_FULL')
    await request(store.add(row));return row
   })
   const op=await unpack(winner,scope)
   if(canonicalJSON(op.value)!==canonicalJSON(immutable))throw fail('COACH_OUTBOX_CONFLICT')
   return op
  },
  async list(owner){
   const scope=ownerScope(owner),rows=await transaction('readonly',store=>request(store.index('ownerScope').getAll(scope,maxEntries+1)))
   if(rows.length>maxEntries)throw fail('COACH_OUTBOX_FULL')
   return Promise.all(rows.map(row=>unpack(row,scope)))
  },
  async remove(owner,operation){
   const scope=ownerScope(owner)
   if(operation?.recordKey!==key(scope,operation?.identity,operation?.revision)||!uuid.test(operation.operationId))throw fail('COACH_OUTBOX_SCOPE')
   await transaction('readwrite',async store=>{
    const row=await request(store.get(operation.recordKey));if(!row)return
    if(row.ownerScope!==scope||row.operationId!==operation.operationId)throw fail('COACH_OUTBOX_CONFLICT')
    await request(store.delete(operation.recordKey))
   })
  },
 }
}
