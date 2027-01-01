import pg from 'pg'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {readClientCoachInTransaction,saveClientCoachInTransaction,listClientCoachesInTransaction,discardClientCoachInTransaction} from '../lib/app/client-coach-store-core.mjs'
import {clientCoachVoiceOptions} from '../lib/coaching/client-coach-draft.mjs'
import {seal,openSealed} from '../lib/app/crypto.js'
const connectionString=process.env.HH_CLIENT_COACH_TEST_URL
test('isolated private client coach schema, owner RLS and store operations',{skip:!connectionString},async()=>{
 const url=new URL(connectionString)
 assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&url.pathname==='/hh_client_coach_test')
 const client=new pg.Client({connectionString})
 await client.connect()
 const db={query:(...args)=>client.query(...args),exec:sql=>client.query(sql),
  async transaction(fn){
   await client.query('savepoint owner_test')
   try{const result=await fn(db);await client.query('reset role');await client.query('release savepoint owner_test');return result}
   catch(error){await client.query('rollback to savepoint owner_test');await client.query('release savepoint owner_test');throw error}
  }}
 await client.query('begin')
const actor={id:'77c41d05-876e-4d19-98a1-000000000001'},other={id:'77c41d05-876e-4d19-98a1-000000000002'}
const id='12f2c794-98b4-4577-bc65-b4228ad21570'
const draft={id,revision:0,name:'My Coach',description:'Synthetic private content',voices:{en:clientCoachVoiceOptions('en')[0].name},tone:'calm',pace:'balanced',methods:['GROW'],skillScores:{}}
const config={encryptionKey:Buffer.alloc(32,13),encryptionKeyId:'test'}
const codec={seal:(value,ctx)=>seal(value,ctx,config),open:(value,ctx)=>openSealed(value,ctx,config)}
try{
 for(const role of ['anon','authenticated','service_role','hh_app_inbox','hh_crm_backend','hh_app_backend']){
  if(!(await client.query('select 1 from pg_roles where rolname=$1',[role])).rowCount)
   await client.query('create role '+role+' nologin nobypassrls')
 }
 await db.exec(`create schema app; create schema app_private; create schema auth;
 create function auth.uid() returns uuid stable language sql as $$select (current_setting('request.jwt.claims',true)::json->>'sub')::uuid$$;
 create table app.accounts(id uuid primary key,status text,onboarding_state text);
 create function app_private.account_active() returns boolean stable language sql as $$select exists(select 1 from app.accounts where id=auth.uid() and status='active')$$;
 grant usage on schema app,app_private,auth to hh_app_backend;
 grant usage on schema app_private to anon,authenticated;
 grant select on app.accounts to hh_app_backend;`)
 await db.query("insert into app.accounts values($1,'active','active'),($2,'active','active')",[actor.id,other.id])
 await db.exec(await readFile(new URL('../supabase/migrations/20261226134229_hh_private_client_coach_drafts.sql',import.meta.url),'utf8'))
 const table='app_private.client_coach_drafts'
 const meta=(await db.query('select relrowsecurity,relforcerowsecurity from pg_class where oid=$1::regclass',[table])).rows[0]
 assert.deepEqual(meta,{relrowsecurity:true,relforcerowsecurity:true})
 for(const role of ['anon','authenticated','service_role','hh_app_inbox','hh_crm_backend']){
  assert.equal((await db.query("select has_any_column_privilege($1,$2,'SELECT,INSERT,UPDATE,REFERENCES') as granted",[role,table])).rows[0].granted,false)
 }
 assert.equal((await db.query("select has_table_privilege('hh_app_backend',$1,'DELETE,TRUNCATE,UPDATE') as mutable",[table])).rows[0].mutable,false)
 const run=(a,fn)=>db.transaction(async t=>{
  await t.exec('set local role hh_app_backend')
  await t.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:a.id})])
  return fn(t)
 })
 const first=await run(actor,t=>saveClientCoachInTransaction(t,actor,codec,draft))
 assert.equal(first.revision,1)
 assert.deepEqual(await run(actor,t=>saveClientCoachInTransaction(t,actor,codec,draft)),first)
 assert.deepEqual(await run(other,t=>listClientCoachesInTransaction(t,other,codec)),[])
 assert.equal(await run(other,t=>readClientCoachInTransaction(t,other,codec,id)),null)
 assert.equal((await run(other,t=>t.query('select * from app_private.client_coach_drafts'))).rows.length,0)
 await assert.rejects(run(other,t=>t.query("insert into app_private.client_coach_drafts(account_id,coach_id,revision,payload_ciphertext) values($1,$2,1,'fake')",[actor.id,id])))
 await assert.rejects(run(actor,t=>t.query('update app_private.client_coach_drafts set account_id=$1 where coach_id=$2',[other.id,id])))
 for(const role of ['anon','authenticated']){
  await assert.rejects(db.transaction(async t=>{await t.exec('set local role '+role);return t.query('select * from app_private.client_coach_drafts')}))
 }
 const saved=await run(actor,t=>saveClientCoachInTransaction(t,actor,codec,{...draft,name:'Updated',revision:1}))
 assert.equal(saved.revision,2)
 await assert.rejects(run(actor,t=>saveClientCoachInTransaction(t,actor,codec,draft)))
 await assert.rejects(run(other,t=>discardClientCoachInTransaction(t,other,id,2)))
 const del=await run(actor,t=>discardClientCoachInTransaction(t,actor,id,2))
 assert.deepEqual(await run(actor,t=>discardClientCoachInTransaction(t,actor,id,2)),del)
 assert.deepEqual(await run(actor,t=>listClientCoachesInTransaction(t,actor,codec)),[])
 assert.equal((await db.query('select payload_ciphertext from app_private.client_coach_drafts')).rows[0].payload_ciphertext,null)
 await assert.rejects(run(actor,t=>saveClientCoachInTransaction(t,actor,codec,draft)))
 await run(other,t=>saveClientCoachInTransaction(t,other,codec,draft))
 await db.query("update app.accounts set status='inactive' where id=$1",[other.id])
 assert.equal(await run(other,t=>readClientCoachInTransaction(t,other,codec,id)),null)
 await db.query('delete from app.accounts where id=$1',[other.id])
 assert.equal((await db.query('select * from app_private.client_coach_drafts')).rows.length,1)

}finally{await client.query('rollback').catch(()=>{});await client.end()}
})
