import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceQueueItem,cancelQueueRecord,sealEditorialApproval,startQueueRecord} from '../lib/growth-studio/instagram-native-queue.mjs'
const now=1797119800000
const material={target:'wizards_secrets',accountId:'100001',project:'carmen',locale:'en',format:'reel',
 assets:[{sha256:'a'.repeat(64),type:'video'}],caption:'Approved',ai:true,scheduleAt:now,sourceId:'a1',sourceRevision:2,approvalId:'ok1'}
function fixture(input=material){
 const approved=sealEditorialApproval(input)
 let record=startQueueRecord(approved,{now})
 const notes=[]
 const store={async get(id){return id===record.id?structuredClone(record):null},
  async cas(id,rev,next){if(id!==record.id||rev!==record.revision)return false;record=structuredClone(next);return true}}
 const provider={async createContainer(){notes.push('create');return '200001'},
  async createChild(){notes.push('child');return String(200002+notes.length)},
  async containerStatus(){return 'FINISHED'},
  async publishContainer(){notes.push('publish');return '300001'},
  async readMedia(id){return {id,accountId:input.accountId,permalink:'https://www.instagram.com/reel/verified/',isAiGenerated:true}}}
 const tick=(ms=0,checkPolicy=async()=>true)=>advanceQueueItem({store,id:record.id,provider,resolveAsset:async()=>({verified:true}),checkPolicy,now:now+ms})
 return {notes,tick,store,provider,id:record.id,get record(){return record}}
}
test('changed caption requires a new approval and continues to deduplicate same asset + account',()=>{
 const a=sealEditorialApproval(material), b=sealEditorialApproval({...material,caption:'different'})
 assert.equal(a.deliveryKey,b.deliveryKey);assert.notEqual(a.approvalHash,b.approvalHash)
 assert.throws(()=>startQueueRecord({...a,caption:'changed'}),/approval_changed/)
})
test('no send sooner than due; exact receipt with AI disclosure marks as published',async()=>{
 const t=fixture()
 assert.equal((await t.tick(-1)).state,'queued');assert.deepEqual(t.notes,[])
 assert.equal((await t.tick()).state,'container_pending')
 await Promise.all([t.tick(60_000),t.tick(60_000)])
 assert.deepEqual(t.notes,['create','publish'])
 assert.equal((await t.tick(120_000)).state,'published')
})
test('unconfirmed provider return never re-publishes; PUBLISHED without id needs reconciliation',async()=>{
 const t=fixture()
 await t.tick()
 t.provider.publishContainer=async()=>{t.notes.push('publish');throw new Error('simulated transport timeout')}
 await t.tick(60_000);assert.equal(t.record.state,'publish_intent')
 t.provider.containerStatus=async()=> 'PUBLISHED'
 assert.equal((await t.tick(120_000)).state,'reconcile')
 await t.tick(180_000)
 assert.deepEqual(t.notes,['create','publish'])
})
test('cancel is CAS and prevents sending; policy rechecked before publish',async()=>{
 const t=fixture()
 await t.tick()
 const r=t.record
 assert.deepEqual(await cancelQueueRecord({store:t.store,id:t.id,expectedRevision:r.revision-1}),{state:'conflict'})
 assert.deepEqual(await cancelQueueRecord({store:t.store,id:t.id,expectedRevision:r.revision}),{state:'cancelled'})
 await t.tick(60_000);assert.deepEqual(t.notes,['create'])
 const p=fixture()
 await p.tick()
 assert.equal((await p.tick(60_000,async()=>false)).state,'paused')
 assert.deepEqual(p.notes,['create'])
})
test('missing native AI disclosure is not accepted as verified',async()=>{
 const t=fixture()
 await t.tick()
 await t.tick(60_000)
 t.provider.readMedia=async(id)=>({id,accountId:material.accountId,permalink:'https://www.instagram.com/reel/ok/'})
 for(let i=2;i<=6;i++)await t.tick(i*60_000)
 assert.equal(t.record.state,'reconcile')
 assert.deepEqual(t.notes,['create','publish'])
})
test('carousel persists distinct ordered child identifiers before parent and sends only parent',async()=>{
 const t=fixture({...material,format:'carousel',assets:[{sha256:'a'.repeat(64),type:'image'},{sha256:'b'.repeat(64),type:'video'}]})
 const original=t.provider.createContainer
 t.provider.createContainer=async(input)=>{assert.deepEqual(input.children,['200003','200004']);return original(input)}
 for(let i=0;i<=4;i++)await t.tick(i*60_000)
 assert.deepEqual(t.notes,['child','child','create','publish'])
 assert.equal(t.record.state,'published')
})

test('a later editorial pause cannot replace an unresolved send or erase a confirmed receipt',async()=>{
 const t=fixture()
 await t.tick()
 await t.tick(60_000)
 assert.equal(t.record.state,'receipt_pending')
 assert.equal((await t.tick(120_000,async()=>false)).state,'published')
 assert.deepEqual(t.notes,['create','publish'])
 const q=fixture()
 await q.tick()
 q.provider.publishContainer=async()=>{q.notes.push('publish');throw new Error('ambiguous')}
 await q.tick(60_000)
 q.provider.containerStatus=async()=> 'PUBLISHED'
 assert.equal((await q.tick(120_000,async()=>false)).state,'reconcile')
 assert.deepEqual(q.notes,['create','publish'])
})
