import {registeredCoachAccount} from '../lib/app/coach-practice-access.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {AppError} from '../lib/assessments/contracts.js'
import {isMyCoachProtocolId} from '../lib/personal-coaching/protocol-archive.mjs'
import {authorizedAcquaintanceFreeProject,isVerifiedAcquaintanceFreeProject,consumeVerifiedAcquaintanceFreeProject,authorizeNativeOwnerDirectFreeProject,consumeNativeOwnerDirectAdmission} from '../lib/coaching/gemini-unbilled-project.mjs'

const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const loadSourceModule=(path,names,deps)=>new Function(...Object.keys(deps),source(path)
 .replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')+'\nreturn {'+names.join(',')+'};')(...Object.values(deps))
async function project(){
 const projectNumber='123456789012',projectId='hh-synthetic-pilot',parent='projects/'+projectNumber+'/locations/global'
 return authorizedAcquaintanceFreeProject({country:'CA',getAccessToken:async()=> 'read-fixture',
  env:{HH_GEMINI_FREE_API_KEY:'AIza'+'x'.repeat(35),HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'true',
   HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:projectNumber,HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:projectId},
  fetcher:async input=>{
   const host=new URL(input).hostname
   return Response.json(host==='apikeys.googleapis.com'?{parent,name:parent+'/keys/fixture'}:
    host==='cloudresourcemanager.googleapis.com'?{name:'projects/'+projectNumber,projectId,state:'ACTIVE'}:
    {name:'projects/'+projectId+'/billingInfo',projectId,billingEnabled:false})
  }})
}
function fixture({remaining=2700,onReserve,reservationSnapshot={},administrator=false}={}){
 let time=1000000
 const calls=[],leases=new Map(),actor={id:randomUUID(),isAnonymous:false,claims:{role:'authenticated',session_id:randomUUID()}}
 actor.claims.sub=actor.id
 const db={query:async(sql,params)=>{
  calls.push({sql,params})
  if(sql.startsWith('select clock_timestamp() as now_at'))return {rows:[{now_at:new Date(time),timezone:'UTC',busy:[...leases.values()].some(row=>row.verified===null&&row.expires>time)}]}
  if(sql.startsWith('select possible_expires_at_ms'))return {rows:[]}
  if(sql.startsWith('insert into app_private.coaching_free_allowance_accounts'))return {rows:[]}
  if(sql.startsWith('insert into app_private.coaching_free_allowance_leases')){
   assert.equal(params[0],actor.id)
   const [accountId,operationId,protocol,startedAt,zone,seconds,delay]=params
   assert.equal(startedAt.getTime(),time);assert.equal(zone,'UTC')
   const expires=time+(seconds+delay)*1000
   leases.set(operationId,{protocol,seconds,expires,verified:null,unlimited:true})
   return {rows:[{expires_ms:expires,reserved_seconds:seconds}]}
  }
  if(sql.startsWith('select coalesce(sum(coalesce(verified_seconds,reserved_seconds))')){
   assert.equal(params[0],actor.id)
   const seconds=[...leases.values()].filter(l=>l.protocol===params[1]).reduce((n,l)=>n+(l.verified??l.seconds),0)
   return {rows:[{seconds}]}
  }
  if(sql.includes('reserve_coaching_free_allowance')){
   if([...leases.values()].some(row=>row.verified===null))return{rows:[{result:'busy'}]}
   if(remaining<=0)return{rows:[{result:'exhausted'}]}
   const seconds=Math.min(params[2],remaining),expires=time+(seconds+(params[3]??0))*1000
   remaining-=seconds
   leases.set(params[0],{protocol:params[1],seconds,expires,verified:null})
   await onReserve?.()
   return{rows:[{result:'reserved',reserved_seconds:seconds,remaining_seconds:remaining,expires_ms:expires,
    reset_ms:86400000,timezone:'UTC',...reservationSnapshot}]}
  }
  if(sql.includes('settle_coaching_free_allowance')){
   const row=leases.get(params[0])
   assert.equal(row.protocol,params[1])
   assert.ok(params[2]>=0&&params[2]<=row.seconds)
   row.verified=params[2];if(!row.unlimited)remaining+=row.seconds-params[2]
   return{rows:[{result:'settled'}]}
  }
  assert.fail('unexpected SQL')
 }}
 let rollbacks=0
 const transaction=async(_config,who,work)=>{
  assert.equal(who,actor)
  const priorRemaining=remaining,priorLeases=new Map([...leases].map(([key,row])=>[key,{...row}]))
  try{return await work(db)}catch(error){
   rollbacks++;remaining=priorRemaining;leases.clear()
   for(const [key,row] of priorLeases)leases.set(key,row)
   throw error
  }
 }
 const verifiedCoachingQuotaOwner=selected=>administrator&&selected===actor&&selected.claims.sub===selected.id
 const quota=loadSourceModule('lib/app/coaching-free-day-quota.js',
  ['sharedFreeCoachingAllowanceEnabled','reserveTrustedFreeCoachingTime','reserveUnlimitedOwnerCoachingTime','settleTrustedFreeCoachingTime'],
  {AppError,isMyCoachProtocolId,transaction,verifiedCoachingQuotaOwner,lockCourseOwner:async(_db,selected)=>assert.equal(selected,actor),COACHING_FREE_DAILY_SECONDS:2700,process:{env:{}}})
 const adapter=loadSourceModule('lib/app/acquaintance-free-allowance.js',['createAcquaintanceFreeAllowance'],{
  lockCourseOwner:async(_db,selected)=>assert.equal(selected,actor),STANDARD_MODULE_SEGMENT_SECONDS:600,STANDARD_MODULE_LIVE_SECONDS:1200,
  registeredCoachAccount,randomUUID,AppError,isMyCoachProtocolId,consumeVerifiedAcquaintanceFreeProject,consumeNativeOwnerDirectAdmission,transaction,verifiedCoachingQuotaOwner,...quota,process:{env:{}}})
 const config={test:true},env={HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:'true'}
 return {calls,leases,actor,config,env,adapter,lane:adapter.createAcquaintanceFreeAllowance(config,actor,{env}),
  now:()=>time,move:value=>{time=value},remaining:()=>remaining,rollbacks:()=>rollbacks}
}

test('only the exact server-verified immutable Google project can reserve Free Live time',async()=>{
 const checked=await project()
 assert.equal(isVerifiedAcquaintanceFreeProject(checked),true)
 assert.equal(Object.isFrozen(checked),true)
 const f=fixture(),protocolId=randomUUID()
 for(const denied of [null,{provider:'gemini_live_free'},{...checked},{...checked,provider:'gemini_live'}]){
  await assert.rejects(()=>f.lane.reserveConnection({project:denied,protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 }
 assert.equal(f.calls.length,0)
 const binding=await f.lane.reserveConnection({project:checked,protocolId,maxSeconds:180})
 assert.equal(binding.reservedSeconds,180)
 assert.equal(binding.startDelaySeconds,12)
 assert.equal(binding.expiresAtMs,f.now()+192000)
 assert.deepEqual(f.lane.snapshot(),{accountId:f.actor.id,available:true,remainingSeconds:2700,
  resetAt:'1970-01-02T00:00:00.000Z',timezone:'UTC',busy:true},'A held reservation is not active usage')
 const copy=f.lane.snapshot();copy.remainingSeconds=0
 assert.equal(f.lane.snapshot().remainingSeconds,2700,'Callers cannot mutate the trusted projection')
 assert.match(f.calls[0].sql,/reserve_coaching_free_allowance\(\$1,\$2,\$3,\$4\)/)
 assert.deepEqual(f.calls[0].params.slice(1),[protocolId,180,12])
})

test('disabled allowance or a mismatched authenticated owner cannot create a pilot adapter',()=>{
 const f=fixture()
 assert.throws(()=>f.adapter.createAcquaintanceFreeAllowance(f.config,f.actor,{env:{}}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 assert.throws(()=>f.adapter.createAcquaintanceFreeAllowance(f.config,{...f.actor,claims:{sub:randomUUID()}},{env:f.env}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 assert.equal(f.calls.length,0)
})

test('daily remainder caps admission and an exhausted account never receives a connection binding',async()=>{
 const checked=await project(),protocolId=randomUUID(),short=fixture({remaining:20})
 const binding=await short.lane.reserveConnection({project:checked,protocolId,maxSeconds:180})
 assert.equal(binding.reservedSeconds,20);assert.equal(binding.remainingSeconds,0)
 const empty=fixture({remaining:0}),fresh=await project()
 await assert.rejects(()=>empty.lane.reserveConnection({project:fresh,protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAILY_LIMIT'})
 assert.equal(empty.leases.size,0)
})

test('setup is refunded only after its server close receipt and active fractional carry survives reconnect',async()=>{
 const checked=await project(),f=fixture(),protocolId=randomUUID()
 let binding=await f.lane.reserveConnection({project:checked,protocolId,maxSeconds:180})
 f.move(f.now()+5000)
 const setup={elapsedMs:0,observedEndMs:f.now()}
 assert.equal(await f.lane.settleConnection(binding,setup),true)
 assert.equal(f.remaining(),2700)
 assert.equal(f.lane.snapshot().remainingSeconds,2700)
 assert.equal(f.lane.snapshot().busy,false)
 assert.equal(await f.lane.settleConnection(binding,setup),true)
 assert.equal(f.calls.filter(row=>row.sql.includes('settle_coaching')).length,1)
 await assert.rejects(()=>f.lane.settleConnection(binding,{...setup,elapsedMs:1}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 for(let i=0;i<2;i++){
  binding=await f.lane.reserveConnection({project:await project(),protocolId,maxSeconds:120})
  f.move(f.now()+400)
  assert.equal(await f.lane.settleConnection(binding,{elapsedMs:400,observedEndMs:f.now()}),true)
 }
 assert.deepEqual(f.calls.filter(row=>row.sql.includes('settle_coaching')).map(row=>row.params[2]),[0,1,0])
 assert.equal(f.remaining(),2699)
 assert.equal(f.lane.snapshot().remainingSeconds,2699,'Snapshot follows cumulative settlement rounding')
})

test('ambiguous closure, forged binding or another protocol cannot authorize overlapping/replayed socket admission',async()=>{
 const checked=await project(),f=fixture(),protocolId=randomUUID()
 const binding=await f.lane.reserveConnection({project:checked,protocolId,maxSeconds:180})
 await assert.rejects(()=>f.lane.settleConnection({...binding},{elapsedMs:0,observedEndMs:f.now()}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 assert.equal(await f.lane.settleConnection(binding,null),false)
 assert.equal(f.lane.snapshot(),null,'An unknown provider close cannot claim a refunded balance')
 assert.equal(f.calls.filter(row=>row.sql.includes('settle_coaching')).length,0)
 await assert.rejects(()=>f.lane.reserveConnection({project:checked,protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 const g=fixture(),first=await g.lane.reserveConnection({project:await project(),protocolId,maxSeconds:180})
 await g.lane.settleConnection(first,{elapsedMs:0,observedEndMs:g.now()})
 await assert.rejects(()=>g.lane.reserveConnection({project:checked,protocolId:randomUUID(),maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
})

test('elapsed or end values outside the existing bounded server reservation cannot settle',async()=>{
 for(const receipt of [{elapsedMs:180001,observedEndMs:1005000},{elapsedMs:1,observedEndMs:999999},
  {elapsedMs:1,observedEndMs:1192001},{elapsedMs:-1,observedEndMs:1005000},
  {elapsedMs:1,observedEndMs:1005000,accountId:'client-override'}]){
  const checked=await project(),f=fixture(),binding=await f.lane.reserveConnection({project:checked,protocolId:randomUUID(),maxSeconds:180})
  await assert.rejects(()=>f.lane.settleConnection(binding,receipt),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
  assert.equal(f.calls.filter(row=>row.sql.includes('settle_coaching')).length,0)
 }
})

test('a proof is fresh for one connection only and an old branded identity cannot be replayed',async()=>{
 const checked=await project(),f=fixture(),protocolId=randomUUID()
 const binding=await f.lane.reserveConnection({project:checked,protocolId,maxSeconds:180})
 assert.equal(isVerifiedAcquaintanceFreeProject(checked),false)
 await f.lane.settleConnection(binding,{elapsedMs:0,observedEndMs:f.now()})
 await assert.rejects(()=>f.lane.reserveConnection({project:checked,protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 const original=Date.now
 let at=original()
 try{
  Date.now=()=>at
  const stale=await project()
  at+=30001
  assert.equal(isVerifiedAcquaintanceFreeProject(stale),false)
  await assert.rejects(()=>f.lane.reserveConnection({project:stale,protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 }finally{Date.now=original}
})


test('an owner lock wait cannot carry expired Google proof into a committed connection reservation',async()=>{
 const original=Date.now
 let at=original()
 try{
  Date.now=()=>at
  const checked=await project(),f=fixture({onReserve:()=>{at+=30001}})
  await assert.rejects(()=>f.lane.reserveConnection({project:checked,protocolId:randomUUID(),maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
  assert.equal(f.rollbacks(),1,'staleness is raised inside the owner transaction')
  assert.equal(f.leases.size,0)
  assert.equal(f.remaining(),2700)
  assert.equal(isVerifiedAcquaintanceFreeProject(checked),false,'a consumed stale proof cannot be retried')
 }finally{Date.now=original}
})

test('deployment opt-in can enable the verified adapter without a test-runtime bypass',async()=>{
 const f=fixture()
 for(const value of [undefined,'false','TRUE',true,'1']){
  assert.throws(()=>f.adapter.createAcquaintanceFreeAllowance({test:false},f.actor,{env:{HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:value}}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 }
 const realMode=f.adapter.createAcquaintanceFreeAllowance({test:false},f.actor,{env:f.env})
 await assert.rejects(()=>realMode.reserveConnection({project:{provider:'gemini_live_free'},protocolId:randomUUID(),maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 assert.equal(f.calls.length,0,'The explicit flag does not replace actual project admission')
})

test('invalid DB snapshot metadata rolls back admission before any connection binding',async()=>{
 for(const reservationSnapshot of [{reset_ms:null},{reset_ms:'broken'},{timezone:'Untrusted/Unknown'},{timezone:''},{remaining_seconds:2700}]){
  const f=fixture({reservationSnapshot})
  const checked=await project()
  await assert.rejects(()=>f.lane.reserveConnection({project:checked,protocolId:randomUUID(),maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
  assert.equal(f.leases.size,0)
  assert.equal(f.remaining(),2700)
  assert.equal(f.lane.snapshot(),null)
 }
})

test('missing allowance schema fails before a connection can be admitted',async()=>{
 const f=fixture({onReserve:()=>{throw Error('SCHEMA_UNAVAILABLE')}}),checked=await project()
 await assert.rejects(()=>f.lane.reserveConnection({project:checked,protocolId:randomUUID(),maxSeconds:180}),{message:'SCHEMA_UNAVAILABLE'})
 assert.equal(f.leases.size,0)
 assert.equal(f.remaining(),2700)
 assert.equal(f.lane.snapshot(),null)
})


test('direct owner-native admission ignores exhausted daily allowance without Cloud and cannot cross lanes',async()=>{
 const f=fixture({administrator:true,remaining:0}),owner=f.actor.id,program='anti-stress'
 const env={...f.env,HH_GEMINI_FREE_API_KEY:'AIza'+'x'.repeat(35),HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_ANTI_STRESS_PUBLIC_LIVE_ENABLED:'true'}
 const direct=()=>authorizeNativeOwnerDirectFreeProject({env,country:'CA',program,owner})
 const ordinary=fixture({remaining:0})
 const metered=ordinary.adapter.createAcquaintanceFreeAllowance(ordinary.config,ordinary.actor,{env,nativeProgram:program})
 await assert.rejects(metered.reserveConnection({project:direct(),protocolId:randomUUID(),maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 const ownProof=authorizeNativeOwnerDirectFreeProject({env,country:'CA',program,owner:ordinary.actor.id})
 await assert.rejects(metered.reserveConnection({project:ownProof,protocolId:randomUUID(),maxSeconds:180}),{code:'COACHING_FREE_DAILY_LIMIT'})
 assert.equal(ordinary.leases.size,0)
 const lane=f.adapter.createAcquaintanceFreeAllowance(f.config,f.actor,{env,nativeProgram:program})
 const protocolId=randomUUID()
 await assert.rejects(f.lane.reserveConnection({project:direct(),protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 await assert.rejects(lane.reserveConnection({project:await project(),protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 await assert.rejects(lane.reserveConnection({project:{...direct()},protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 await assert.rejects(lane.reserveConnection({project:authorizeNativeOwnerDirectFreeProject({env,country:'CA',program,owner:'another-owner'}),protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 assert.equal(f.calls.length,0)
 const receipt=direct(),binding=await lane.reserveConnection({project:receipt,protocolId,maxSeconds:180})
 assert.equal(binding.reservedSeconds,180);assert.equal(f.remaining(),0)
 assert.deepEqual(lane.snapshot(),{accountId:owner,available:true,unlimited:true,remainingSeconds:null,busy:true})
 await lane.settleConnection(binding,{elapsedMs:1000,observedEndMs:f.now()+1000})
 assert.equal(f.remaining(),0)
 assert.equal(lane.snapshot().unlimited,true)
 for(let i=0;i<21;i++){
  f.move(f.now()+2000)
  const next=await lane.reserveConnection({project:direct(),protocolId,maxSeconds:180})
  assert.equal(next.reservedSeconds,180)
  await lane.settleConnection(next,{elapsedMs:1000,observedEndMs:f.now()+1000})
 }
 assert.equal(f.remaining(),0)
 await assert.rejects(lane.reserveConnection({project:receipt,protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
 assert.throws(()=>f.adapter.createAcquaintanceFreeAllowance(f.config,f.actor,{env,nativeProgram:'clarity',nativeClarity:false}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
})

test('ordinary standard voice uses the account ledger and the same protocol across reconnects',async()=>{
 const f=fixture({remaining:700}),program='standard',owner=f.actor.id,protocolId=randomUUID()
 const env={...f.env,HH_GEMINI_FREE_API_KEY:'AIza'+'x'.repeat(35),HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',
  HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_STANDARD_MODULE_LIVE_ENABLED:'true'}
 const lane=f.adapter.createAcquaintanceFreeAllowance(f.config,f.actor,{env,nativeProgram:program})
 const reserve=()=>lane.reserveConnection({project:authorizeNativeOwnerDirectFreeProject({env,country:'CA',program,owner}),protocolId,maxSeconds:600})
 const first=await reserve()
 assert.equal(first.reservedSeconds,600)
 assert.equal(lane.snapshot().unlimited,undefined)
 assert.equal(f.remaining(),100)
 f.move(f.now()+512000)
 await lane.settleConnection(first,{elapsedMs:500000,observedEndMs:f.now()})
 assert.equal(f.remaining(),200)
 const last=await reserve()
 assert.equal(last.reservedSeconds,200)
 assert.equal(last.protocolId,protocolId)
 assert.equal(f.remaining(),0)
 assert.equal(f.calls.some(q=>q.sql.startsWith('insert into app_private.coaching_free_allowance_leases')),false)
})

test('direct voice only mints against a complete daily window and lets the transaction roll back short grants',async()=>{
 const src=source('lib/app/owner-native-direct-token.js')
 const body=src.slice(src.indexOf('async function reserve('),src.indexOf('// A definitive local pre-mint'))
 const actor={id:'member'},written=[]
 for(const seconds of [100,270]){
  const deps={transaction:(_config,_actor,work)=>work({query:async(sql,args)=>{
   if(sql.startsWith('select possible_expires'))return {rows:[]}
   assert.match(sql,/insert into app_private.coaching_direct_live_windows/)
   written.push(args[0]);return {rows:[{possible_expires_at_ms:args[1]}]}
  }}),lockCourseOwner:async()=>{},clock:Date.now,directCoachingWindowActive:async()=>false,
  consumeNativeOwnerDirectAdmission:()=>({expiresAtMs:Date.now()+30000}),randomUUID,AppError,
  verifiedCoachingQuotaOwner:()=>false,reserveUnlimitedOwnerCoachingTime:()=>assert.fail('unlimited grant'),
  reserveTrustedFreeCoachingTime:(_db,_id,_protocol,max,options)=>{
   assert.equal(max,270);assert.equal(options.withReservation,true)
   return {reservedSeconds:seconds,expiresAtMs:Date.now()+seconds*1000}
  }}
  const reserve=Function(...Object.keys(deps),body+';return reserve')(...Object.values(deps))
  if(seconds===100)await assert.rejects(reserve({},actor,{},'acquaintance',270),{code:'COACHING_FREE_DAILY_LIMIT'})
  else assert.equal((await reserve({},actor,{},'acquaintance',270)).reservedSeconds,270)
 }
 assert.deepEqual(written,['member'])
})
