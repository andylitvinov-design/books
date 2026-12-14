import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {AppError} from '../lib/assessments/contracts.js'
import {isMyCoachProtocolId} from '../lib/personal-coaching/protocol-archive.mjs'
import {createClarityRun,beginFreeClarityRun,validateClarityRun,isClarityRunId,clarityRunCredentialWindow} from '../lib/coaching/clarity-course-runs.mjs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const load=(path,names,deps)=>new Function(...Object.keys(deps),read(path)
 .replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')+'\nreturn {'+names.join(',')+'}')(...Object.values(deps))
function fixture({access='free'}={}){
 const actor={id:randomUUID()},run=createClarityRun({id:randomUUID(),ordinal:access==='free'?1:2,access,
  protocolIds:Array.from({length:3},()=>randomUUID()),createdAt:1000})
 const state={now:1000000,queries:[],lease:null,direct:null,stored:null,legacyClaims:[],archives:new Set(),drafts:new Set()}
 const db={query:async(sql,args=[])=>{
  state.queries.push(sql)
  assert.doesNotMatch(sql,/coaching_free_allowance|reserve_coaching_free|settle_coaching_free/,'unverified relay must never read or mutate the Free ledger')
  if(sql.startsWith('select status,onboarding_state'))return {rows:args[0]===actor.id?[{status:'active',onboarding_state:'active'}]:[]}
  if(sql.startsWith('select floor('))return {rows:[{now_ms:state.now}]}
  if(sql.startsWith('select possible_expires_at_ms from app_private.coaching_direct_live_windows'))return {rows:state.direct?[state.direct]:[]}
  if(sql.startsWith('select possible_expires_at_ms,provider_closed_at_ms')||sql.startsWith('select lease_id,'))return {rows:state.lease?[{...state.lease}]:[]}
  if(sql.startsWith('select protocol_id from app_private.coaching_free_session_days'))return {rows:state.legacyClaims}
  if(sql.startsWith('select course_run_id,course_day from app_private.clarity_course_run_sessions'))return {rows:[{course_run_id:run.id,course_day:run.protocolIds.indexOf(args[1])+1}]}
  if(sql.startsWith('select protocol_id from app_private.my_coach_protocol_records'))return {rows:state.archives.has(args[1])?[{protocol_id:args[1]}]:[]}
  if(sql.startsWith('select protocol_id from app_private.my_coach_protocol_drafts'))return {rows:state.drafts.has(args[1])?[{protocol_id:args[1]}]:[]}
  if(sql.startsWith('insert into app_private.clarity_live_credential_windows')){
   if(state.lease&&state.lease.possible_expires_at_ms>state.now&&state.lease.provider_closed_at_ms===null)return {rows:[]}
   const [account_id,lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms]=args
   assert.equal(account_id,actor.id)
   state.lease={lease_id,course_run_id,course_day,protocol_id,reserved_at_ms,possible_expires_at_ms,provider_closed_at_ms:null,program_kind:'clarity'}
   return {rows:[{lease_id}]}
  }
  if(sql.startsWith('select id,ordinal,access,revision,payload_ciphertext'))return {rows:state.stored?[{
   id:state.stored.id,ordinal:state.stored.ordinal,access:state.stored.access,revision:state.stored.clock.revision,
   payload_ciphertext:JSON.stringify(state.stored)}]:[]}
  if(sql.startsWith('update app_private.clarity_live_credential_windows')){
   assert.equal(args[0],actor.id);assert.equal(args[1],state.lease.lease_id)
   state.lease.provider_closed_at_ms=args[2];return {rows:[{lease_id:args[1]}]}
  }
  if(sql.startsWith('insert into app_private.coaching_direct_live_windows')){
   state.direct={possible_expires_at_ms:Math.max(state.direct?.possible_expires_at_ms??0,args[1])}
   return {rows:[state.direct]}
  }
  throw Error('Unexpected fixture SQL: '+sql)
 }}
 const transaction=async(_config,selected,work)=>{assert.equal(selected.id,actor.id);return work(db)}
 const quota=load('lib/app/coaching-free-day-quota.js',['assertFreeCoachingDayAvailable','directCoachingWindowActive'],{
  AppError,isMyCoachProtocolId,transaction,verifiedCoachingQuotaOwner:()=>false,COACHING_FREE_DAILY_SECONDS:2700,process:{env:{}}})
 const lockCourseOwner=async(db,selected)=>{
  if(!(await db.query('select status,onboarding_state from app.accounts where id=$1 for update',[selected.id])).rows[0])
   throw new AppError('ACCOUNT_UNAVAILABLE',403)
 }
 const api=load('lib/app/clarity-course-runs.js',['reserveOrdinaryGeminiWindowInTransaction','reserveClarityCredentialInTransaction','retireClarityCredentialInTransaction','readClarityBoundStart'],{
  AppError,randomUUID,isClarityRunId,validateClarityRun,clarityRunCredentialWindow,lockCourseOwner,transaction,
  GEMINI_DIRECT_SESSION_MAX_MS:20*60000,
  reserveTrustedFreeCoachingTime:()=>assert.fail('unverified Clarity/direct path reserved Free audio'),
  settleTrustedFreeCoachingTime:()=>assert.fail('unverified Clarity path settled Free audio'),
  hasTrustedFreeCoachingWindow:()=>assert.fail('unverified Clarity path read Free audio'),
  process:{env:{HH_CLARITY_RUNS_ENABLED:'true'}},openSealed:JSON.parse,bindClarityRunTemplates:async(_db,run)=>run,...quota})
 const selection={day:1,protocolId:run.protocolIds[0],sharedAllowance:true}
 return {actor,run,state,db,api,selection,reserve:()=>api.reserveClarityCredentialInTransaction(db,actor,run,selection),
  retire:binding=>api.retireClarityCredentialInTransaction(db,actor,{},binding)}
}

test('a deprecated protocol-only Free allowance option is rejected before any database operation',async()=>{
 const f=fixture()
 await assert.rejects(()=>f.api.reserveOrdinaryGeminiWindowInTransaction(f.db,f.actor,{allowanceProtocolId:randomUUID()}),{code:'MY_COACH_GEMINI_LIVE_ELIGIBLE_ENTRY_REQUIRED'})
 assert.deepEqual(f.state.queries,[])
})

test('ordinary direct-window tracking preserves its independent maximum without a Free ledger',async()=>{
 const f=fixture(),stamp=await f.api.reserveOrdinaryGeminiWindowInTransaction(f.db,f.actor)
 assert.equal(stamp,f.state.now)
 assert.equal(f.state.direct.possible_expires_at_ms,stamp+21*60000)
 f.state.now+=1000
 assert.equal(await f.api.reserveOrdinaryGeminiWindowInTransaction(f.db,f.actor),f.state.now)
 assert.equal(f.state.direct.possible_expires_at_ms,f.state.now+21*60000)
})

test('unverified free and paid Clarity offers reserve only the existing course credential even with a stale allowance option',async()=>{
 for(const access of ['free','paid']){
  const f=fixture({access}),lease=await f.reserve()
  assert.equal(lease.protocolId,f.run.protocolIds[0])
  assert.equal(lease.run.clock,f.run.clock)
  assert.equal(lease.allowanceExpiresAtMs,undefined)
  assert.equal(lease.dailyAllowanceDeadlineAtMs,null)
  assert.ok(Date.parse(lease.expiresAt)>f.state.now)
  assert.ok(Date.parse(lease.expiresAt)-f.state.now<=1200000)
  await assert.rejects(f.reserve,{code:'CLARITY_CREDENTIAL_BUSY'})
  assert.equal(f.state.queries.some(sql=>sql.includes('coaching_free_session_days')),access==='free')
 }
})

test('legacy course-day and independent direct credential fences remain effective before a Clarity credential is written',async()=>{
 const slot=fixture()
 slot.state.legacyClaims=[{protocol_id:randomUUID()}]
 await assert.rejects(slot.reserve,{code:'COACHING_FREE_DAILY_LIMIT'})
 assert.equal(slot.state.lease,null)
 const direct=fixture()
 direct.state.direct={possible_expires_at_ms:direct.state.now+1000}
 await assert.rejects(direct.reserve,{code:'CLARITY_CREDENTIAL_BUSY'})
 assert.equal(direct.state.lease,null)
})

test('unverified Clarity retirement remains exact, replayable and refuses an active course without settling Free time',async()=>{
 const f=fixture(),lease=await f.reserve()
 const binding={leaseId:lease.leaseId,courseRunId:f.run.id,day:1,protocolId:f.run.protocolIds[0],sharedAllowance:true}
 assert.equal(await f.retire({...binding,leaseId:randomUUID()}),false)
 const event={courseRunId:f.run.id,protocolId:f.run.protocolIds[0],day:1,type:'begin',atMs:f.state.now,
  expectedRevision:0,segmentId:randomUUID(),connectionId:lease.leaseId,coachId:'mira',
  consent:{kind:'explicit_client_session_consent',decision:'start',protocolId:f.run.protocolIds[0],
   connectionId:lease.leaseId,coachId:'mira',atMs:f.state.now,turnId:'fixture:consent'}}
 f.state.stored=beginFreeClarityRun({id:f.run.id,protocolIds:f.run.protocolIds,ordinal:1,access:'free',createdAt:1000},event)
 await assert.rejects(()=>f.retire(binding),{code:'CLARITY_RUN_CONFLICT'})
 assert.equal(f.state.lease.provider_closed_at_ms,null)
 f.state.stored=null
 assert.equal(await f.retire(binding),true)
 const before=JSON.stringify(f.state.lease)
 assert.equal(await f.retire(binding),true)
 assert.equal(JSON.stringify(f.state.lease),before)
})


test('an unstarted owner course remains discoverable without reading the unrelated Free audio balance',async()=>{
 for(const access of ['free','paid']){
  const f=fixture({access});f.state.stored=f.run
  const before=JSON.stringify(f.state.stored)
  const read=()=>f.api.readClarityBoundStart(f.db,f.actor,{},f.run.id,1)
  const start=await read()
  assert.equal(start.courseRunId,f.run.id)
  assert.equal(start.protocolId,f.run.protocolIds[0])
  assert.equal(start.day,1)
  assert.equal(JSON.stringify(f.state.stored),before)
  if(access==='free'){
   f.state.legacyClaims=[{protocol_id:randomUUID()}]
   assert.equal(await read(),null,'the existing course-day fence is independent and retained')
  }
 }
})
