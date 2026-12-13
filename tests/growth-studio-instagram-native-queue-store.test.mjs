import test from 'node:test'
import assert from 'node:assert/strict'
import {sealEditorialApproval,cancelQueueRecord} from '../lib/growth-studio/instagram-native-queue.mjs'
import {createNativeQueueStore} from '../lib/growth-studio/instagram-native-queue-store.mjs'
const now=1797119800000
const a=sealEditorialApproval({target:'wizards_secrets',accountId:'100001',project:'holistic_house',locale:'en',format:'reel',
 assets:[{sha256:'a'.repeat(64),type:'video'}],caption:'Approved',ai:true,scheduleAt:now,sourceId:'a1',sourceRevision:2,approvalId:'ok1'})
function fake(){
 const records=new Map(), due=new Map()
 const source={id:a.sourceId,revision:2,status:'approved',channel:'instagram',socialAccountId:a.target,locale:'en',brand:'holistic_house',caption:'Approved'}
 const command=async([op,...args])=>{
  if(op==='HGET')return records.get(args[1])??null
  if(op==='ZRANGEBYSCORE'){
   assert.deepEqual(args.slice(1,5),['-inf',now,'LIMIT',0])
   return [...due].filter(([,when])=>when<=args[2]).slice(0,args[5]).map(([id])=>id)
  }
  assert.equal(op,'EVAL')
  const [script,keyCount,...v]=args
  if(keyCount===3){
   const [editorial,recordKey,dueKey,id,revision,jobId,serialized,when,limitOrExpected]=v
   assert.match(editorial,/:editorial:v1$/)
   assert.match(recordKey,/:instagram-native-queue:v1$/)
   assert.match(dueKey,/:instagram-native-due:v1$/)
   assert.match(script,/ref\.status ~= 'approved'/)
   assert.match(script,/ref\.socialAccountId ~= env\.target/)
   const {approved}=JSON.parse(serialized)
   if(source.id!==id||source.revision!==revision||source.status!=='approved'||
    source.socialAccountId!==approved.target||source.caption!==approved.caption)return -3
   if(script.includes("redis.call('HGET',KEYS[2],ARGV[3])")){
    if(records.get(jobId)!==limitOrExpected)return 0
   }else if(records.has(jobId))return 2
   records.set(jobId,serialized);due.set(jobId,when);return 1
  }
  assert.equal(keyCount,2)
  assert.match(script,/raw ~= ARGV\[2\]/)
  const [,,id,before,after,when]=v
  if(records.get(id)!==before)return 0
  records.set(id,after)
  if(when==='')due.delete(id);else due.set(id,when)
  return 1
 }
 return {store:createNativeQueueStore({command}),source,records}
}
test('atomic enqueue uses current editorial approval and idempotently reuses only the exact intent',async()=>{
 const {store,source}=fake()
 source.revision++
 await assert.rejects(store.enqueue(a,now),/editorial_changed/)
 source.revision--
 assert.equal((await store.enqueue(a,now)).reused,false)
 assert.equal((await store.enqueue(a,now)).reused,true)
 await assert.rejects(store.enqueue(sealEditorialApproval({...a,scheduleAt:now+2000}),now),/duplicate_delivery/)
 assert.deepEqual(await store.due(now),[a.deliveryKey])
})
test('two writers cannot both claim the same record; intent cannot be cancelled',async()=>{
 const {store,records}=fake()
 const {record:q}=await store.enqueue(a,now)
 const b={...q,state:'building',revision:2}
 const results=await Promise.all([store.cas(q.id,1,b),store.cas(q.id,1,b)])
 assert.deepEqual(results.sort(),[false,true])
 const p={...b,state:'container_pending',revision:3,containerId:'200001'}
 assert.equal(await store.cas(q.id,2,p),true)
 const x={...p,state:'publish_intent',revision:4}
 assert.equal(await store.cas(q.id,3,x),true)
 assert.deepEqual(await cancelQueueRecord({store,id:q.id,expectedRevision:4,now}),{state:'conflict'})
 await assert.rejects(store.cas(q.id,4,{...x,revision:5,state:'paused'}),/invalid_transition/)
 assert.equal(JSON.parse(records.get(q.id)).state,'publish_intent')
})
test('cancel removes the due entry but keeps an immutable duplicate-delivery record',async()=>{
 const {store}=fake()
 const {record:q}=await store.enqueue(a,now)
 assert.deepEqual(await cancelQueueRecord({store,id:q.id,expectedRevision:1,now}),{state:'cancelled'})
 assert.deepEqual(await store.due(now),[])
 assert.equal((await store.enqueue(a,now)).record.state,'cancelled')
 await assert.rejects(store.due(now,21),/invalid_window/)
})
test('a fresh approval reschedules only a definitely unsent row through the original ID and CAS',async()=>{
 const {store,source}=fake()
 const {record:q}=await store.enqueue(a,now)
 await cancelQueueRecord({store,id:q.id,expectedRevision:1,now})
 const fresh=sealEditorialApproval({...a,sourceRevision:3,approvalId:'ok2',scheduleAt:now+90000})
 await assert.rejects(store.reschedule(fresh,2,now),/editorial_changed/)
 source.revision=3
 const r=await Promise.all([store.reschedule(fresh,2,now),store.reschedule(fresh,2,now)])
 assert.deepEqual(r.map(Boolean).sort(),[false,true])
 assert.equal((await store.get(q.id)).revision,3)
 assert.equal((await store.get(q.id)).approved.scheduleAt,now+90000)
 assert.deepEqual(await store.due(now),[q.id])
})
test('a possible accepted publish is a tombstone even if the editor approves a new schedule',async()=>{
 const {store,source}=fake()
 const {record:q}=await store.enqueue(a,now)
 const b={...q,state:'building',revision:2}
 assert.equal(await store.cas(q.id,1,b),true)
 const p={...b,state:'container_pending',revision:3,containerId:'200001'}
 assert.equal(await store.cas(q.id,2,p),true)
 const x={...p,state:'publish_intent',publishBoundary:'entered',revision:4}
 assert.equal(await store.cas(q.id,3,x),true)
 source.revision=3
 const fresh=sealEditorialApproval({...a,sourceRevision:3,approvalId:'ok2',scheduleAt:now+90000})
 await assert.rejects(store.reschedule(fresh,4,now),/reschedule_not_eligible/)
 assert.equal(await store.cas(q.id,4,{...x,revision:5,state:'receipt_pending',providerPostId:'300001'}),true)
 assert.equal(await store.cas(q.id,5,{...x,revision:6,state:'published',providerPostId:'300001'}),true)
 await assert.rejects(store.reschedule(fresh,6,now),/reschedule_not_eligible/)
})
