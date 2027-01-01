// Implementation-only. No route, provider credential, schedule or publish flag is wired here.
import {sealEditorialApproval,startQueueRecord} from './instagram-native-queue.mjs'

const EDITORIAL='holistic-house:growth-studio:editorial:v1'
const ROWS='holistic-house:growth-studio:instagram-native-queue:v1'
const DUE='holistic-house:growth-studio:instagram-native-due:v1'
const LIMIT=1200
const MAX_ROW=12000
const key=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const pending=new Set(['queued','building','container_pending','publish_intent','receipt_pending'])
const graph={
 queued:['building','paused','cancelled','reconcile'],
 building:['queued','container_pending','paused','reconcile'],
 container_pending:['container_pending','publish_intent','failed','reconcile','paused','cancelled'],
 publish_intent:['publish_intent','receipt_pending','reconcile','paused'],
 receipt_pending:['receipt_pending','published','reconcile'],
 paused:['cancelled'],
}
const time=x=>Number.isSafeInteger(x)&&x>0
const failure=code=>{throw new Error('native_queue_'+code)}
const requireEditorial=[
 "local src = redis.call('HGET',KEYS[1],ARGV[1])",
 "if not src then return -3 end",
 "local ok, ref = pcall(cjson.decode,src)",
 "local good, row = pcall(cjson.decode,ARGV[4])",
 "if not ok or type(ref) ~= 'table' or not good or type(row) ~= 'table' then return -3 end",
 "local env=row.approved",
 "if type(env) ~= 'table' or ref.id ~= ARGV[1] or ref.revision ~= tonumber(ARGV[2]) or ref.status ~= 'approved' or ref.channel ~= 'instagram' or ref.locale ~= env.locale or ref.brand ~= env.project or ref.socialAccountId ~= env.target or (ref.caption or '') ~= env.caption then return -3 end",
].join('\n')
const enqueueScript=[requireEditorial,
 "if redis.call('HEXISTS',KEYS[2],ARGV[3]) == 1 then return 2 end",
 "if redis.call('HLEN',KEYS[2]) >= tonumber(ARGV[6]) then return -1 end",
 "redis.call('HSET',KEYS[2],ARGV[3],ARGV[4])",
 "redis.call('ZADD',KEYS[3],ARGV[5],ARGV[3])",
 "return 1",
].join('\n')
const renewScript=[requireEditorial,
 "if redis.call('HGET',KEYS[2],ARGV[3]) ~= ARGV[6] then return 0 end",
 "redis.call('HSET',KEYS[2],ARGV[3],ARGV[4])",
 "redis.call('ZADD',KEYS[3],ARGV[5],ARGV[3])",
 "return 1",
].join('\n')
const casScript=[
 "local raw=redis.call('HGET',KEYS[1],ARGV[1])",
 "if not raw or raw ~= ARGV[2] then return 0 end",
 "redis.call('HSET',KEYS[1],ARGV[1],ARGV[3])",
 "if ARGV[4] == '' then redis.call('ZREM',KEYS[2],ARGV[1]) else redis.call('ZADD',KEYS[2],ARGV[4],ARGV[1]) end",
 "return 1",
].join('\n')
function rowText(row){
 if(!row||!key(row.id)||!Number.isSafeInteger(row.revision)||row.revision<1||
  !time(row.updatedAt)||!time(row.nextAt)||(!(Object.hasOwn(graph,row.state))&&!['failed','published','reconcile','cancelled'].includes(row.state)))failure('invalid_record')
 const a=sealEditorialApproval(row.approved)
 if(a.deliveryKey!==row.id||a.approvalHash!==row.approved.approvalHash)failure('invalid_record')
 const raw=JSON.stringify(row)
 if(raw.length>MAX_ROW)failure('capacity')
 return raw
}
function parse(raw,id){
 if(typeof raw!=='string'||raw.length>MAX_ROW)failure('invalid_record')
 let row
 try{row=JSON.parse(raw);rowText(row)}catch{failure('invalid_record')}
 if(row.id!==id)failure('invalid_record')
 return row
}
export function createNativeQueueStore({command}={}){
 if(typeof command!=='function')failure('storage_required')
 const rawRow=async id=>{
  if(!key(id))failure('invalid_id')
  return await command(['HGET',ROWS,id])
 }
 const get=async id=>{
  const raw=await rawRow(id)
  return raw===null?null:parse(raw,id)
 }
 return {
  get,
  async enqueue(approval,now=Date.now()){
   // Approval must be read from a trusted owner-reviewed manifest. This layer
   // additionally compares the current editorial revision and account in Redis.
   const row=startQueueRecord(approval,{now})
   const raw=rowText(row)
   const code=Number(await command(['EVAL',enqueueScript,3,EDITORIAL,ROWS,DUE,approval.sourceId,
    approval.sourceRevision,row.id,raw,row.nextAt,LIMIT]))
   if(code===-3)failure('editorial_changed')
   if(code===-1)failure('capacity')
   if(code===1)return {record:row,reused:false}
   if(code===2){
    const prior=await get(row.id)
    if(!prior||prior.approved.approvalHash!==approval.approvalHash)failure('duplicate_delivery')
    return {record:prior,reused:true}
   }
   return failure('storage_unavailable')
  },
  async reschedule(approval,expectedRevision,now=Date.now()){
   // Only an explicit new editorial approval can update an existing tombstone.
   // The delivery key and revision fence remain in place; old containers expire.
   const next=startQueueRecord(approval,{now})
   const raw=await rawRow(next.id)
   if(raw===null)return false
   const prior=parse(raw,next.id)
   if(prior.revision!==expectedRevision)return false
   if(!['paused','cancelled'].includes(prior.state)||prior.providerPostId||
     (prior.publishBoundary!=null&&prior.publishBoundary!=='proven_no_dispatch')||
     prior.approved.sourceId!==approval.sourceId||prior.approved.target!==approval.target||
     prior.approved.project!==approval.project||prior.approved.locale!==approval.locale||
     prior.approved.sourceRevision>=approval.sourceRevision||prior.approved.approvalId===approval.approvalId||
     approval.scheduleAt<=now||approval.scheduleAt===prior.approved.scheduleAt||now<prior.updatedAt)
      failure('reschedule_not_eligible')
   next.revision=prior.revision+1
   const code=Number(await command(['EVAL',renewScript,3,EDITORIAL,ROWS,DUE,approval.sourceId,
    approval.sourceRevision,next.id,rowText(next),next.nextAt,raw]))
   if(code===-3)failure('editorial_changed')
   if(code===0)return false
   if(code!==1)failure('storage_unavailable')
   return {record:next}
  },
  async due(now=Date.now(),limit=10){
   if(!time(now)||!Number.isSafeInteger(limit)||limit<1||limit>20)failure('invalid_window')
   const ids=await command(['ZRANGEBYSCORE',DUE,'-inf',now,'LIMIT',0,limit])
   if(!Array.isArray(ids)||ids.length>limit||ids.some(id=>!key(id)))failure('storage_unavailable')
   return ids
  },
  async cas(id,expected,next){
   const raw=await rawRow(id)
   if(raw===null)return false
   const prev=parse(raw,id)
   if(prev.revision!==expected)return false
   const published=next?.state==='published'
   const knownLocalRefusal=prev.state==='publish_intent'&&next?.state==='paused'&&
    prev.publishBoundary==='entered'&&next.publishBoundary==='proven_no_dispatch'&&
    !prev.providerPostId&&next.reason==='provider_refused_before_dispatch'
   if((prev.state==='publish_intent'&&next?.state==='paused'&&!knownLocalRefusal)||
    (prev.publishBoundary==='entered'&&next?.publishBoundary!=='entered'&&!knownLocalRefusal)||
    (next?.publishBoundary==='proven_no_dispatch'&&prev.publishBoundary!=='proven_no_dispatch'&&!knownLocalRefusal)||
    next?.id!==id||next.revision!==expected+1||next.updatedAt<prev.updatedAt||
    !graph[prev.state]?.includes(next.state)||JSON.stringify(next.approved)!==JSON.stringify(prev.approved)||
    (prev.providerPostId&&prev.providerPostId!==next.providerPostId)||
    (published&&!next.providerPostId))failure('invalid_transition')
   const result=Number(await command(['EVAL',casScript,2,ROWS,DUE,id,raw,rowText(next),pending.has(next.state)?next.nextAt:'']))
   if(result===0)return false
   if(result!==1)failure('storage_unavailable')
   return true
  },
 }
}
