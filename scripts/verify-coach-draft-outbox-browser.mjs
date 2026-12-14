import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Real browser crypto/storage; every document and network response is synthetic.
// The established browser acceptance workflow calls this without a new build.
export async function verifyCoachDraftOutboxStorage(browser,browserName,origin='https://hh-coach-fixture.test'){
 const prefix=origin+'/__hh_draft_outbox_fixture/'
 const paths=['lib/personal-coaching/encrypted-coach-outbox.mjs','lib/personal-coaching/protocol-draft-queue.mjs','lib/assessments/contracts.js']
 const routes=new Map([['index.html',['text/html','<!doctype html><meta charset="utf-8"><title>Synthetic draft recovery</title>']]])
 for(const path of paths)routes.set(path,['text/javascript',await readFile(new URL('../'+path,import.meta.url),'utf8')])
 const context=await browser.newContext({serviceWorkers:'block'})
 try{
  await context.route('**/*',route=>{
   const url=route.request().url(),entry=url.startsWith(prefix)?routes.get(url.slice(prefix.length)):null
   return entry?route.fulfill({status:200,contentType:entry[0],body:entry[1]}):route.abort()
  })
  const page=await context.newPage();await page.goto(prefix+'index.html')
  const first=await page.evaluate(async()=>{
   const {createCoachDraftQueue,coachDraftOutbox}=await import('./lib/personal-coaching/protocol-draft-queue.mjs')
   const {createEncryptedCoachOutbox}=await import('./lib/personal-coaching/encrypted-coach-outbox.mjs')
   const owner='synthetic-browser-owner',outbox=coachDraftOutbox(),id='11111111-1111-4111-8111-111111111111'
   const queue=createCoachDraftQueue(async()=>new Promise(()=>{}),()=>{},0,{ownerId:owner,outbox})
   for(let count=1;count<=3;count++)queue.offer({courseSessionId:'introductory',protocol:{id,personaId:'mira',locale:'en',turns:Array.from({length:count},()=>({role:'user',content:'Synthetic private draft only'}))}})
   await queue.settleLocal()
   const operations=await outbox.list(owner),op=operations[0]
   const identical=await outbox.stage(owner,op.identity,op.revision,op.value)
   let conflict=false
   try{await outbox.stage(owner,op.identity,op.revision,{...op.value,changed:true})}catch(error){conflict=error.code==='COACH_OUTBOX_CONFLICT'}
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('hh-coach-encrypted-pending-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
   const rows=await new Promise((resolve,reject)=>{const r=db.transaction('operations').objectStore('operations').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
   db.close()
   const encrypted=rows.every(row=>row.ciphertext instanceof ArrayBuffer&&row.cryptoKey.extractable===false&&row.cryptoKey.algorithm.name==='AES-GCM'&&!['value','text','protocol','turns','token','cookie'].some(key=>Object.hasOwn(row,key)))
   return {owner,id,count:operations.length,encrypted,conflict,identical:op.operationId===identical.operationId,
    otherOwner:(await outbox.list('another-owner')).length,otherPurpose:(await createEncryptedCoachOutbox({namespace:'separate-native-fixture'}).list(owner)).length}
  })
  assert.equal(first.count,3,browserName+': later turns staged while network waits')
  assert.ok(first.encrypted&&first.conflict&&first.identical,browserName+': immutable encrypted operations')
  assert.equal(first.otherOwner,0);assert.equal(first.otherPurpose,0)
  await page.close()
  const restored=await context.newPage();await restored.goto(prefix+'index.html')
  const second=await restored.evaluate(async({owner,id})=>{
   const {coachDraftOutbox,recoverCoachDraftOutbox}=await import('./lib/personal-coaching/protocol-draft-queue.mjs')
   const outbox=coachDraftOutbox(),rows=await outbox.list(owner),op=rows[0];let rejected=false
   try{await outbox.remove(owner,{...op,operationId:'22222222-2222-4222-8222-222222222222'})}catch(error){rejected=error.code==='COACH_OUTBOX_CONFLICT'}
   const before=(await outbox.list(owner)).length,sent=[]
   const result=await recoverCoachDraftOutbox({ownerId:owner,outbox,send:async(revision,value)=>{sent.push([revision,value.protocol.turns.length]);return {saved:true,id,revision}}})
   return {before,rejected,result,sent,remaining:(await outbox.list(owner)).length}
  },first)
  assert.equal(second.before,3);assert.ok(second.rejected)
  assert.deepEqual(second.sent,[[1,1],[2,2],[3,3]])
  assert.deepEqual(second.result,{recovered:3,blocked:[]});assert.equal(second.remaining,0)
  return {label:browserName+' encrypted coaching draft recovery',ok:true,fixture:'real IndexedDB/WebCrypto; document close/reopen; ordered ACK; synthetic data only'}
 }finally{await context.close()}
}
