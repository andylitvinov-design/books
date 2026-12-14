import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AppError} from '../lib/assessments/contracts.js'
import {beginFreeClarityRun,advanceClarityRun,validateClarityRun,expireClarityRunObservation,clarityRunSummary,isClarityRunId} from '../lib/coaching/clarity-course-runs.mjs'

const source=readFileSync(new URL('../lib/app/clarity-course-runs.js',import.meta.url),'utf8')
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const actor={id:id(1),claims:{sub:id(1),session_id:id(2)}}
function fixture(){
 const protocolIds=[id(4),id(5),id(6)],runId=id(3),connectionId=id(7),segmentId=id(8)
 const event=(type,atMs,expectedRevision)=>({courseRunId:runId,protocolId:protocolIds[0],day:1,type,atMs,expectedRevision,
  connectionId,segmentId,coachId:'mira',...(type==='begin'?{consent:{kind:'explicit_client_session_consent',
   decision:'start',protocolId:protocolIds[0],connectionId,coachId:'mira',atMs,turnId:'synthetic-start'}}:{evidence:'server_observed_connected'})})
 let run=beginFreeClarityRun({id:runId,ordinal:1,access:'free',protocolIds,createdAt:1000},event('begin',1000,0))
 run=advanceClarityRun(run,event('observe',11000,run.clock.revision))
 const state={run,lease:{lease_id:connectionId,course_run_id:runId,course_day:1,protocol_id:protocolIds[0],
  reserved_at_ms:900,possible_expires_at_ms:15000,provider_closed_at_ms:null,program_kind:'clarity'},now:40000,
  direct:null,writes:0,queries:[],allowWrite:false}
 const db={query:async(sql,args=[])=>{
  state.queries.push(sql)
  if(sql.startsWith('select status,onboarding_state'))return {rows:args[0]===actor.id?[{status:'active',onboarding_state:'active'}]:[]}
  if(sql.startsWith('select id,ordinal,access,revision,payload_ciphertext'))return {rows:args[0]===actor.id&&args[1]===state.run.id?
   [{id:state.run.id,ordinal:state.run.ordinal,access:state.run.access,revision:state.run.clock.revision,payload_ciphertext:JSON.stringify(state.run)}]:[]}
  if(sql.startsWith('select lease_id,'))return {rows:state.lease?[{...state.lease}]:[]}
  if(sql.startsWith('select floor('))return {rows:[{now_ms:state.now}]}
  if(sql.startsWith('select possible_expires_at_ms from app_private.coaching_direct_live_windows'))return {rows:state.direct?[state.direct]:[]}
  if(sql.startsWith('update app_private.clarity_course_runs')){
   assert.equal(state.allowWrite,true,'preparation cannot write')
   assert.equal(args[0],actor.id)
   if(args[5]!==state.run.clock.revision)return {rows:[]}
   state.run=JSON.parse(args[3]);state.writes++
   return {rows:[{id:state.run.id}]}
  }
  throw Error('Unexpected SQL in recovery fixture: '+sql)
 }}
 const env={HH_CLARITY_RUNS_ENABLED:'true'}
 const dependencies={
  process:{env},AppError,transaction:async(_config,selected,work)=>{assert.equal(selected.id,actor.id);return work(db)},
  seal:value=>JSON.stringify(value),openSealed:value=>JSON.parse(value),operationHash:value=>JSON.stringify(value),
  bindClarityRunTemplates:async(_db,run)=>run,
  lockCourseOwner:async(db,selected)=>{if(!(await db.query('select status,onboarding_state from app.accounts where id=$1 for update',[selected.id])).rows[0])throw new AppError('ACCOUNT_UNAVAILABLE',403)},
  isClarityRunId,validateClarityRun,expireClarityRunObservation,clarityRunSummary,
  directCoachingWindowActive:async(db,selected,now)=>{const row=(await db.query('select possible_expires_at_ms from app_private.coaching_direct_live_windows where account_id=$1 for update',[selected.id])).rows[0];return Boolean(row&&Number(row.possible_expires_at_ms)>now)}
 }
 // Load the actual production adapter with a bounded database/crypto unit
 // seam. The existing PostgreSQL helper separately executes real RLS,
 // encryption, HMAC and atomic S00 confirmation.
 const code=source.replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')
 const exports=new Function(...Object.keys(dependencies),code+'\nreturn {clarityRunStorageEnabled,clarityRunLiveEnabled,prepareClarityRunRecoveryInTransaction,readClarityRunForRelay,reserveClarityRunCredential,startFirstClarityRun,applyTrustedClarityRunEvent,retireClarityCredential,createPaidClarityRunFromSettledOrder,recoverExpiredClarityRun};')(...Object.values(dependencies))
 return {state,db,env,api:exports,prepare:(selected=actor,scope={day:1,protocolId:protocolIds[0]})=>exports.prepareClarityRunRecoveryInTransaction(db,selected,{},runId,scope)}
}
test('owner storage readiness never admits live credentials, observations or checkout',async()=>{
 const f=fixture()
 assert.equal(f.api.clarityRunStorageEnabled({}),false)
 assert.equal(f.api.clarityRunStorageEnabled(f.env),true)
 assert.equal(f.api.clarityRunLiveEnabled(f.env),false)
 for(const work of [
  ()=>f.api.readClarityRunForRelay({},actor,id(3)),
  ()=>f.api.reserveClarityRunCredential({},actor,{runId:id(3),protocolId:id(4),day:1}),
  ()=>f.api.startFirstClarityRun({},actor,{id:id(3),protocolIds:[id(4),id(5),id(6)],event:{}}),
  ()=>f.api.applyTrustedClarityRunEvent({},actor,{}),
  ()=>f.api.retireClarityCredential({},actor,{}),
  ()=>f.api.recoverExpiredClarityRun({},actor,id(3)),
  ()=>f.api.createPaidClarityRunFromSettledOrder({},actor,id(9))
 ])await assert.rejects(work,{code:'CLARITY_RUN_UNAVAILABLE'})
 assert.equal(f.state.queries.length,0)
})
test('expired exact lease projects paused time without writes and commits only the original credited time',async()=>{
 const f=fixture(),before=JSON.stringify(f.state.run),lease=JSON.stringify(f.state.lease)
 const recovery=await f.prepare()
 assert.equal(JSON.stringify(f.state.run),before)
 assert.equal(f.state.writes,0)
 assert.equal(recovery.before.clock.days[0].status,'active')
 assert.equal(recovery.after.clock.days[0].status,'paused')
 assert.equal(recovery.after.clock.days[0].elapsedMs,10000)
 assert.equal(recovery.after.protocolIds[0],id(4))
 assert.equal(recovery.after.dialogueRelease,recovery.before.dialogueRelease)
 assert.ok(f.state.queries[0].includes('app.accounts'))
 f.state.allowWrite=true
 await recovery.commit()
 assert.equal(f.state.writes,1)
 assert.equal(f.state.run.clock.days[0].elapsedMs,10000)
 assert.equal(JSON.stringify(f.state.lease),lease,'recovery never releases or renews provider capacity')
 const replay=await f.prepare()
 await replay.commit()
 assert.equal(f.state.writes,1)
})
test('missing, changed, future or foreign credentials cannot recover a clock',async()=>{
 const invalid=[
  f=>{f.state.lease=null},
  f=>{f.state.lease.program_kind='therapy'},
  f=>{f.state.lease.lease_id=id(50)},
  f=>{f.state.lease.course_run_id=id(50)},
  f=>{f.state.lease.course_day=2},
  f=>{f.state.lease.protocol_id=id(50)},
  f=>{f.state.lease.possible_expires_at_ms=f.state.now+1000},
  f=>{f.state.lease.provider_closed_at_ms=10000},
  f=>{f.state.lease.possible_expires_at_ms='invalid'},
  f=>{f.state.direct={possible_expires_at_ms:f.state.now+1000}}
 ]
 for(const change of invalid){
  const f=fixture();change(f);const before=JSON.stringify(f.state.run)
  await assert.rejects(()=>f.prepare(),{code:'CLARITY_RUN_CONFLICT'})
  assert.equal(JSON.stringify(f.state.run),before)
  assert.equal(f.state.writes,0)
 }
 const wrong=fixture()
 await assert.rejects(()=>wrong.prepare({id:id(99)}),{code:'ACCOUNT_UNAVAILABLE'})
 await assert.rejects(()=>wrong.prepare(actor,{day:2,protocolId:id(4)}),{code:'CLARITY_RUN_CONFLICT'})
 assert.equal(wrong.state.writes,0)
})
test('lease proof changes on a valid lease revision and a stale clock CAS fails closed',async()=>{
 const f=fixture(),first=await f.prepare()
 f.state.lease.possible_expires_at_ms++
 const second=await f.prepare()
 assert.notEqual(second.leaseProof,first.leaseProof)
 f.state.run={...f.state.run,clock:{...f.state.run.clock,revision:f.state.run.clock.revision+1}}
 f.state.allowWrite=true
 await assert.rejects(()=>first.commit(),{code:'CLARITY_RUN_CONFLICT'})
 assert.equal(f.state.writes,0)
})
test('S00 prepares a preview and commits recovery only after proof and draft CAS in the same transaction',()=>{
 const text=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 const body=text.slice(text.indexOf('export async function resumeCoachDraftInTransaction'),text.indexOf('// A bearer for the direct transports'))
 const prepare=body.slice(body.indexOf('if(preparing){'),body.indexOf(" const {recoveryMode:mode"))
 assert.doesNotMatch(prepare,/\.commit\(|update app_private/)
 assert.match(body,/clarityDecisionReplay=row\.revision===input\.revision\+1/)
 assert.match(body,/\['clarity-clock',clarityClockRevision,clarityLeaseProof\]/)
 assert.ok(body.indexOf('verifyCoachRecoveryProof')<body.indexOf('clarityRecovery.commit()'))
 assert.ok(body.indexOf("update app_private.my_coach_protocol_drafts")<body.indexOf('clarityRecovery.commit()'))
 assert.match(body,/if\(clarityRecovery\)await clarityRecovery\.commit\(\)/)
})
