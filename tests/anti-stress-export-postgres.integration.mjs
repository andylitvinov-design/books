// Run only against a newly created local disposable database with this exact name.
import test from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import {createAntiStressRun,advanceAntiStressRun,appendAntiStressObservation,applyAntiStressOwnerBatch,finalizeAntiStressProtocol} from '../lib/coaching/anti-stress-runs.mjs'
import {antiStressScenario,MY_GROUND_TEMPLATE_VERSION} from '../lib/coaching/anti-stress-course.mjs'
import {antiStressBatchReviewEcho,antiStressObservedBatch} from '../lib/coaching/anti-stress-observed-review.mjs'
import {readAntiStressExportRows} from '../lib/coaching/anti-stress-export.mjs'
import {seal,openSealed} from '../lib/app/crypto.js'

const url=process.env.HH_ANTI_STRESS_EXPORT_TEST_URL
test('real PostgreSQL export isolates owners and rejects inconsistent storage',{skip:!url},async()=>{
 const parsed=new URL(url)
 assert.equal(parsed.hostname,'127.0.0.1')
 assert.equal(parsed.pathname,'/hh_anti_stress_export_test')
 const db=new pg.Client({connectionString:url})
 await db.connect()
 try{
  assert.equal((await db.query('select current_database() as name')).rows[0].name,'hh_anti_stress_export_test')
  const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`
  const A={id:id(1)},B={id:id(2)},config={encryptionKey:Buffer.alloc(32,7),encryptionKeyId:'test'}
  const ctx=(owner,recordId,field)=>({accountId:owner.id,recordId,field})
  const open=(owner,recordId,field,value)=>openSealed(value,ctx(owner,recordId,field),config)
  assert.deepEqual(await readAntiStressExportRows(db,A,open),[])
  await db.query('create schema app_private')
  await db.query('create table app_private.anti_stress_runs(account_id uuid not null,id uuid not null,revision bigint not null,payload_ciphertext text not null)')
  await assert.rejects(()=>readAntiStressExportRows(db,A,open))
  await db.query('create table app_private.anti_stress_sessions(account_id uuid not null,course_run_id uuid not null,session_number int not null,protocol_id uuid not null,review_revision bigint not null,ledger_ciphertext text,log_ciphertext text,last_reviewed_at_ms bigint,meditation_revision bigint not null,meditation_ciphertext text)')
  const facts=['My name is Robin','Work has been busy','I feel tense today']
  for(const [owner,n] of [[A,10],[B,20]]){
   const initial=createAntiStressRun({id:id(n),protocolIds:[id(n+1),id(n+2),id(n+3)],createdAt:0,access:'free',...(owner===A?{groundTemplateVersion:MY_GROUND_TEMPLATE_VERSION}:{})})
   const protocolId=initial.protocolIds[0],segmentId=id(n+50),connectionId=id(n+100),coachId='mira'
   const run=advanceAntiStressRun(initial,{courseRunId:initial.id,sessionId:'anti_stress_ground',protocolId,day:1,type:'begin',atMs:0,expectedRevision:0,segmentId,connectionId,coachId,consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId,atMs:0,turnId:'consent:test'}})
   await db.query('insert into app_private.anti_stress_runs values($1,$2,$3,$4)',[owner.id,run.id,run.clock.revision,seal(run,ctx(owner,run.id,'anti_stress.run'),config)])
   for(let i=0;i<3;i++)await db.query('insert into app_private.anti_stress_sessions values($1,$2,$3,$4,0,null,null,null,0,null)',[owner.id,run.id,i+1,run.protocolIds[i]])
   if(owner===A){
    const sessionId='anti_stress_ground',scenarioVersion=MY_GROUND_TEMPLATE_VERSION
    const binding={courseRunId:run.id,protocolId,sessionId,scenarioVersion}
    const fields=antiStressScenario(sessionId,'en',{version:scenarioVersion}).fields.filter(field=>['name','context','initial_state'].includes(field.id))
    const echo=antiStressBatchReviewEcho(fields.map((field,i)=>({label:field.label,quote:facts[i]})))
    const turns=[['coach',fields[0].question],['client',facts.join('. ')],['coach',echo],['client','Yes']]
    let log=null
    for(const [index,[role,text]] of turns.entries()){
     log=appendAntiStressObservation(run,sessionId,protocolId,log,{...binding,segmentId,connectionId,coachId,role,text,
      kind:'turn',proof:'server_observed_final_turn',expectedRevision:index,eventId:'event:'+index,turnId:'turn:'+index,atMs:0})
    }
    const review=antiStressObservedBatch({sessionId,scenarioVersion,turns:log.turns,decision:true})
    log=appendAntiStressObservation(run,sessionId,protocolId,log,{...review,expectedRevision:4,eventId:'review:batch'})
    const ledger={...binding,revision:log.revision,rows:log.rows,pendingFieldIds:[]}
    const changed=await db.query('update app_private.anti_stress_sessions set review_revision=$4,ledger_ciphertext=$5,log_ciphertext=$6,last_reviewed_at_ms=0 where account_id=$1 and course_run_id=$2 and protocol_id=$3 and review_revision=0',
     [owner.id,run.id,protocolId,ledger.revision,seal(ledger,ctx(owner,protocolId,'anti_stress.ledger'),config),seal(log,ctx(owner,protocolId,'anti_stress.log'),config)])
    assert.equal(changed.rowCount,1)
    const continued=[['coach',fields[0].question],['client',facts.join('. ')],['coach',echo]]
    for(const [i,[role,text]] of continued.entries()){
     log=appendAntiStressObservation(run,sessionId,protocolId,log,{...binding,segmentId,connectionId,coachId,role,text,
      kind:'turn',proof:'server_observed_final_turn',expectedRevision:4+i,eventId:'continued:'+i,turnId:'next:'+i,atMs:0})
    }
    const pending={...log,pendingFieldIds:fields.map(field=>field.id),pendingEchoTurnId:'next:2'}
    const paused=advanceAntiStressRun(run,{...binding,segmentId,connectionId,coachId,day:1,type:'pause',
     expectedRevision:run.clock.revision,atMs:0,evidence:'server_observed_stop'})
    await db.query('update app_private.anti_stress_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',
     [owner.id,run.id,paused.clock.revision,seal(paused,ctx(owner,run.id,'anti_stress.run'),config)])
    const storeProjection=async(log,expected)=>{
     const ledger={...binding,revision:log.revision,rows:log.rows,pendingFieldIds:log.pendingFieldIds,...(log.finalization?{finalization:log.finalization}:{})}
     return db.query('update app_private.anti_stress_sessions set review_revision=$4,ledger_ciphertext=$5,log_ciphertext=$6,last_reviewed_at_ms=$7 where account_id=$1 and course_run_id=$2 and protocol_id=$3 and review_revision=$8',
      [owner.id,run.id,protocolId,ledger.revision,seal(ledger,ctx(owner,protocolId,'anti_stress.ledger'),config),
       seal(log,ctx(owner,protocolId,'anti_stress.log'),config),Math.max(...ledger.rows.map(row=>row.confirmedAt)),expected])
    }
    assert.equal((await storeProjection(pending,4)).rowCount,1)
    const edited=applyAntiStressOwnerBatch(paused,sessionId,protocolId,pending,{eventId:'owner:batch',batchId:'next:2',expectedRevision:7,atMs:1,
     decisions:[{fieldId:'name',decision:'confirm'},{fieldId:'context',decision:'correct',value:'My week was busy'},{fieldId:'initial_state',decision:'skip'}]})
    assert.equal((await storeProjection(edited,7)).rowCount,1)
    assert.equal((await storeProjection(edited,7)).rowCount,0)
    const segment={...binding,coachId,day:1,segmentId:id(n+51),connectionId:id(n+101)}
    let completed=advanceAntiStressRun(paused,{...segment,type:'begin',expectedRevision:paused.clock.revision,atMs:1,
     consent:{kind:'explicit_client_session_consent',decision:'continue',protocolId,connectionId:segment.connectionId,coachId,atMs:1,turnId:'continue:test'}})
    for(let ms=10001;ms<=900001;ms+=10000){
     completed=advanceAntiStressRun(completed,{...segment,type:'observe',expectedRevision:completed.clock.revision,
      atMs:ms,evidence:'server_observed_connected'})
    }
    await db.query('update app_private.anti_stress_runs set revision=$3,payload_ciphertext=$4 where account_id=$1 and id=$2',
     [owner.id,run.id,completed.clock.revision,seal(completed,ctx(owner,run.id,'anti_stress.run'),config)])
    const finished=finalizeAntiStressProtocol(completed,sessionId,protocolId,edited,{eventId:'final:1',expectedRevision:8,atMs:900002})
    assert.equal(finalizeAntiStressProtocol(completed,sessionId,protocolId,finished,{eventId:'final:2',expectedRevision:8,atMs:900003}),finished)
    assert.equal((await storeProjection(finished,8)).rowCount,1)
    assert.equal((await storeProjection(finished,8)).rowCount,0)
   }
  }
  await db.query('create role hh_export_test nologin')
  await db.query('grant usage on schema app_private to hh_export_test')
  await db.query('grant select on all tables in schema app_private to hh_export_test')
  for(const table of ['anti_stress_runs','anti_stress_sessions']){
   await db.query(`alter table app_private.${table} enable row level security`)
   await db.query(`alter table app_private.${table} force row level security`)
   await db.query(`create policy owner_read on app_private.${table} for select to hh_export_test using(account_id=current_setting('test.actor')::uuid)`)
  }
  await db.query('set role hh_export_test')
  await db.query("select set_config('test.actor',$1,false)",[A.id])
  const a=await readAntiStressExportRows(db,A,open)
  assert.equal(a.length,1);assert.equal(a[0].run.id,id(10))
  assert.equal(a[0].sessions[0].ledger.revision,9)
  assert.equal(a[0].sessions[0].ledger.finalization.eventId,'final:1')
  assert.deepEqual(a[0].sessions[0].ledger.rows.map(row=>row.value),[facts[0],'My week was busy',null])
  assert.equal(a[0].sessions[0].log.reviews.length,3)
  assert.equal(a[0].sessions[0].log.reviews[1].proof,'authenticated_owner_batch_review')
  assert.deepEqual(a[0].sessions[0].log.turns.filter(turn=>turn.role==='client').map(turn=>turn.text),[facts.join('. '),'Yes',facts.join('. ')])
  assert.deepEqual(await readAntiStressExportRows(db,B,open),[])
  await db.query("select set_config('test.actor',$1,false)",[B.id])
  const b=await readAntiStressExportRows(db,B,open)
  assert.equal(b.length,1);assert.equal(b[0].run.id,id(20))
  await db.query('reset role')
  await db.query('update app_private.anti_stress_sessions set protocol_id=$1 where account_id=$2 and session_number=1',[id(99),A.id])
  await db.query('set role hh_export_test')
  await db.query("select set_config('test.actor',$1,false)",[A.id])
  await assert.rejects(()=>readAntiStressExportRows(db,A,open))
 }finally{await db.end()}
})
