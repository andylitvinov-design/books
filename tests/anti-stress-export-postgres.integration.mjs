// Run only against a newly created local disposable database with this exact name.
import test from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import {createAntiStressRun,advanceAntiStressRun} from '../lib/coaching/anti-stress-runs.mjs'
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
  for(const [owner,n] of [[A,10],[B,20]]){
   const initial=createAntiStressRun({id:id(n),protocolIds:[id(n+1),id(n+2),id(n+3)],createdAt:0,access:'free'})
   const protocolId=initial.protocolIds[0],segmentId=id(n+50),connectionId=id(n+100),coachId='mira'
   const run=advanceAntiStressRun(initial,{courseRunId:initial.id,sessionId:'anti_stress_ground',protocolId,day:1,type:'begin',atMs:0,expectedRevision:0,segmentId,connectionId,coachId,consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId,atMs:0,turnId:'consent:test'}})
   await db.query('insert into app_private.anti_stress_runs values($1,$2,$3,$4)',[owner.id,run.id,run.clock.revision,seal(run,ctx(owner,run.id,'anti_stress.run'),config)])
   for(let i=0;i<3;i++)await db.query('insert into app_private.anti_stress_sessions values($1,$2,$3,$4,0,null,null,null,0,null)',[owner.id,run.id,i+1,run.protocolIds[i]])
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
