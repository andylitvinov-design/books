import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createAcquaintanceFreeAllowance} from '../../lib/app/acquaintance-free-allowance.js'
import {authorizedAcquaintanceFreeProject,authorizedAntiStressMiniFreeProject} from '../../lib/coaching/gemini-unbilled-project.mjs'
import {readTrustedFreeCoachingAllowance} from '../../lib/app/coaching-free-day-quota.js'
import {closeDatabase,transaction} from '../../lib/app/database.js'

// Existing disposable memory/PostgreSQL harness only. Google responses are
// synthetic local fixtures; account locks, SQL reservation, RLS and settlement
// run through the actual application adapter and registered ledger.
export async function verifyAcquaintanceFreeAllowance(db,url){
 const parsed=new URL(url)
 assert.ok(['127.0.0.1','localhost'].includes(parsed.hostname)&&parsed.pathname==='/hh_client_memory_test')
 assert.equal(process.env.HH_APP_TEST_RUNTIME,'isolated')
 assert.equal(process.env.HH_CLIENT_MEMORY_TEST_APPLY_PROPOSALS,'synthetic-only')
 assert.ok(!process.env.VERCEL)
 const config={databaseUrl:url,test:true},env={HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:'true'},owners=[]
 // These cases intentionally assert full-duration reservations. Choose a safe
 // synthetic account zone from the database clock, not the runner's timezone.
 // Explicit midnight/DST behavior is covered by the isolated allowance SQL.
 const timezone=(await db.query("select case when extract(hour from clock_timestamp() at time zone 'UTC') between 4 and 19 then 'UTC' else 'Pacific/Honolulu' end as zone")).rows[0].zone
 const make=async()=>{
  const id=randomUUID(),actor={id,claims:{sub:id,session_id:randomUUID()}}
  await db.query('insert into auth.users(id) values($1)',[id])
  await db.query("insert into app.accounts(id,status,onboarding_state,timezone) values($1,'active','active',$2)",[id,timezone])
  owners.push(actor);return actor
 }
 const stamp=async()=>Number((await db.query('select floor(extract(epoch from clock_timestamp())*1000)::bigint as ms')).rows[0].ms)
 const proof=async(mini=false)=>{
  const projectId='hh-synthetic-pilot',number='123456789012',parent='projects/'+number+'/locations/global'
  const authorize=mini?authorizedAntiStressMiniFreeProject:authorizedAcquaintanceFreeProject
  return authorize({country:'CA',getAccessToken:async()=> 'synthetic-read',
   env:{HH_GEMINI_FREE_API_KEY:'AIza'+'x'.repeat(35),HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:mini?'false':'true',
    HH_COACH_ACQUAINTANCE_ENABLED:mini?'false':'true',HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED:mini?'true':'false',
    HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:number,HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:projectId},
   fetcher:async input=>{
    const host=new URL(input).hostname
    return Response.json(host==='apikeys.googleapis.com'?{parent,name:parent+'/keys/fixture'}:
     host==='cloudresourcemanager.googleapis.com'?{name:'projects/'+number,projectId,state:'ACTIVE'}:
     {name:'projects/'+projectId+'/billingInfo',projectId,billingEnabled:false})
   }})
 }
 try{
  const owner=await make(),other=await make(),protocolId=randomUUID()
  const lane=createAcquaintanceFreeAllowance(config,owner,{env})
  await assert.rejects(()=>lane.reserveConnection({project:{provider:'gemini_live_free'},protocolId,maxSeconds:180}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
  assert.equal((await db.query('select 1 from app_private.coaching_free_allowance_leases where account_id=$1',[owner.id])).rowCount,0)
  const checked=await proof()
  const binding=await lane.reserveConnection({project:checked,protocolId,maxSeconds:180})
  assert.equal(binding.reservedSeconds,180)
  assert.equal(binding.startDelaySeconds,12)
  assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,2520)
  assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).busy,true)
  const liveBalance=await readTrustedFreeCoachingAllowance(config,owner)
  assert.deepEqual(lane.snapshot(),{accountId:owner.id,available:true,remainingSeconds:2700,
   resetAt:liveBalance.resetAt,timezone,busy:true},'The owner-held window is not yet active debit')
  const foreign=createAcquaintanceFreeAllowance(config,other,{env})
  await assert.rejects(async()=>foreign.settleConnection(binding,{elapsedMs:0,observedEndMs:await stamp()}),{code:'COACHING_FREE_DAY_UNAVAILABLE'})
  assert.equal((await transaction(config,other,tx=>tx.query('select 1 from app_private.coaching_free_allowance_leases where account_id=$1',[owner.id]))).rowCount,0)
  const setup={elapsedMs:0,observedEndMs:await stamp()}
  assert.equal(await lane.settleConnection(binding,setup),true)
  assert.equal(await lane.settleConnection(binding,setup),true)
  assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,2700)
  assert.equal(lane.snapshot().remainingSeconds,2700)
  assert.equal(lane.snapshot().busy,false)

  const active=await lane.reserveConnection({project:await proof(),protocolId,maxSeconds:120})
  await db.query('select pg_sleep(0.01)')
  assert.equal(await lane.settleConnection(active,{elapsedMs:5,observedEndMs:await stamp()}),true)
  assert.equal((await readTrustedFreeCoachingAllowance(config,owner)).remainingSeconds,2699)
  assert.equal(lane.snapshot().remainingSeconds,2699)
  assert.equal(Number((await db.query('select verified_seconds from app_private.coaching_free_allowance_leases where account_id=$1 and operation_id=$2',[owner.id,active.operationId])).rows[0].verified_seconds),1)

  const raceOwner=await make()
  const racers=[createAcquaintanceFreeAllowance(config,raceOwner,{env}),createAcquaintanceFreeAllowance(config,raceOwner,{env})]
  // Distinct synthetic transports share one owner-wide live allowance. Mini
  // obtains its own verified proof even while the Acquaintance rollout is off.
  const entries=await Promise.all(racers.map(async(candidate,index)=>({candidate,project:await proof(index===1),protocolId:randomUUID()})))
  assert.notEqual(entries[0].project,entries[1].project)
  assert.equal(entries[1].project.provider,'gemini_live_free')
  assert.notEqual(entries[0].protocolId,entries[1].protocolId)
  const raced=await Promise.allSettled(entries.map(entry=>entry.candidate.reserveConnection({
   project:entry.project,protocolId:entry.protocolId,maxSeconds:180})))
  assert.equal(raced.filter(row=>row.status==='fulfilled').length,1)
  assert.equal(raced.filter(row=>row.status==='rejected'&&row.reason.code==='COACHING_FREE_DAILY_BUSY').length,1)
  assert.equal((await db.query('select 1 from app_private.coaching_free_allowance_leases where account_id=$1',[raceOwner.id])).rowCount,1)
  const winner=raced.findIndex(row=>row.status==='fulfilled'),held=raced[winner].value
  assert.equal(await racers[winner].settleConnection(held,null),false)
  assert.equal(racers[winner].snapshot(),null,'Ambiguous close must not claim a refreshed balance')
  assert.equal((await readTrustedFreeCoachingAllowance(config,raceOwner)).remainingSeconds,2520)
  assert.equal((await readTrustedFreeCoachingAllowance(config,raceOwner)).busy,true)

  const short=await make()
  await db.query(`insert into app_private.coaching_free_allowance_leases(account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
   select $1,$2,$3,(at at time zone $4)::date,at-interval '1 hour',at-interval '15 minutes',2700,2690 from (select clock_timestamp() at) t`,
   [short.id,randomUUID(),randomUUID(),timezone])
  const brief=createAcquaintanceFreeAllowance(config,short,{env})
  const shortBinding=await brief.reserveConnection({project:await proof(),protocolId:randomUUID(),maxSeconds:180})
  assert.equal(shortBinding.reservedSeconds,10)
  assert.equal(shortBinding.remainingSeconds,0)
  assert.equal(await brief.settleConnection(shortBinding,{elapsedMs:0,observedEndMs:await stamp()}),true)
  assert.equal((await readTrustedFreeCoachingAllowance(config,short)).remainingSeconds,10)

  const role=(await transaction(config,other,tx=>tx.query('select current_user as role,rolsuper,rolbypassrls from pg_roles where rolname=current_user'))).rows[0]
  assert.deepEqual(role,{role:'hh_app_backend',rolsuper:false,rolbypassrls:false})
 }finally{
  await closeDatabase()
  for(const owner of owners){await db.query('delete from auth.users where id=$1',[owner.id]);await db.query('delete from app.accounts where id=$1',[owner.id])}
 }
}
