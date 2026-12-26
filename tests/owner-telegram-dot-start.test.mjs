import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {claimOwnerTelegramExecution as claim,recordOwnerTelegramStart as start,
 reserveOwnerTelegramStartNotice as reserve,settleOwnerTelegramStartNotice as settle,deliverCommittedOwnerTelegramStart as deliver,admitNewPrivateTelegramTask as admit,newestPrivateTelegramExecution as next,readClaimedOwnerTelegramText as loadText} from '../lib/practitioners/owner-telegram-dot-start.mjs';
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
const runId='33333333-3333-4333-8333-333333333333';
const receipt='HH-DOT-'+'A'.repeat(32), digest='a'.repeat(64);
const input={practitionerId:owner,receipt,approvedDigest:digest,issue:10,runId,generation:1};
const table='app_private.telegram_owner_router_drafts';
test('private atomic claim and actual start, durable once-only notice; fail closed with wrong owner, digest, generation or ambiguous send',async t=>{
 const require=createRequire(import.meta.url);
 let PGlite;
 try{({PGlite}=require(process.env.HH_PGLITE_MODULE??'@electric-sql/pglite'));}
 catch(error){if(error.code==='MODULE_NOT_FOUND'&&!process.env.HH_PGLITE_MODULE){t.skip('Requires isolated PGlite fixture');return;}throw error;}
 const db=new PGlite();
 try{
  await db.exec(`CREATE SCHEMA app_private;
   CREATE TABLE ${table}(practitioner_id uuid,task_id uuid,dot_reference text,github_issue_number bigint,
    github_approved_digest text,github_publication_state text,status text,chosen_target text,settled_at timestamptz,claimed_update_id bigint,kind text,id uuid,payload_ciphertext text);
   ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY;
   ALTER TABLE ${table} FORCE ROW LEVEL SECURITY;
   CREATE ROLE fixture_owner; CREATE ROLE fixture_guest;
   GRANT USAGE ON SCHEMA app_private TO fixture_owner,fixture_guest;
   GRANT SELECT,UPDATE ON ${table} TO fixture_owner;
   CREATE POLICY fixture_guard ON ${table} TO fixture_owner USING (practitioner_id::text=current_setting('hh.fixture_owner',true));`);
  await db.exec(readFileSync(new URL('../supabase/migrations/20261218182000_hh_owner_telegram_dot_start.sql',import.meta.url),'utf8'));
  await db.query(`INSERT INTO ${table} VALUES($1,$2,$3,10,$4,'verified','queued','dots'),
    ($1,$2,$5,NULL,$4,'pending','queued','dots')`,[owner,other,receipt,digest,'HH-DOT-'+'B'.repeat(32)]);
  await db.exec('SET ROLE fixture_guest');
  await assert.rejects(claim(db,input),/permission denied/);
  await db.exec('SET ROLE fixture_owner');
  const principal=id=>db.query("SELECT set_config('hh.fixture_owner',$1,false)",[id]);
  await principal(other);
  assert.equal(await claim(db,input),null);
  await principal(owner);
  assert.equal(await claim(db,{...input,approvedDigest:'b'.repeat(64)}),null);
  assert.equal(await claim(db,{...input,receipt:'HH-DOT-'+'B'.repeat(32)}),null);
  assert.equal(await reserve(db,input),null);
  const attempts=await Promise.all([claim(db,input),claim(db,{...input,runId:other})]);
  assert.equal(attempts.filter(Boolean).length,1);
  const active={...input,runId:attempts[0]?runId:other};
  assert.equal(await reserve(db,active),null);
  assert.equal(await start(db,{...active,generation:2}),false);
  assert.equal(await start(db,active),true);
  assert.equal(await start(db,active),false);
  const alerts=await Promise.all([reserve(db,active),reserve(db,active)]);
  assert.equal(alerts.filter(Boolean).length,1);
  assert.equal(alerts.find(Boolean).text,'✅ Взято в работу\nНомер: '+receipt);
  assert.equal(await settle(db,active,{message_id:13,chat:{id:11111,type:'private'}},{pairedChat:'22222'}),'unknown');
  assert.equal(await reserve(db,active),null);
  assert.equal(await claim(db,{...active,runId:owner}),null);
  assert.equal(await settle(db,active,{message_id:14,chat:{id:22222,type:'private'}},{pairedChat:'22222'}),null);
  const second={...input,receipt:'HH-DOT-'+'C'.repeat(32),issue:11};
  await db.exec('RESET ROLE');
  await db.query(`INSERT INTO ${table}(practitioner_id,task_id,dot_reference,github_issue_number,github_approved_digest,github_publication_state,status,chosen_target)
   VALUES($1,$2,$3,11,$4,'verified','queued','dots')`,[owner,other,second.receipt,digest]);
  await db.exec('SET ROLE fixture_owner');
  await principal(owner);
  assert.ok(await claim(db,second));assert.equal(await start(db,second),true);
  let writes=0,inTx=false;
  const transaction=fn=>db.transaction(async tx=>{inTx=true;try{return await fn(tx)}finally{inTx=false}});
  const options={transaction,pairedChat:'22222',send:async message=>{
   assert.equal(inTx,false);writes++;assert.deepEqual(message,{text:'✅ Взято в работу\nНомер: '+second.receipt});
   return {message_id:21,chat:{id:22222,type:'private'}};
  }};
  assert.deepEqual(await deliver(second,{...options,pairedChat:null}),{status:'pairing_unavailable'});
  assert.deepEqual(await deliver(second,options),{status:'sent'});
  assert.deepEqual(await deliver(second,options),{status:'not_pending'});
  assert.equal(writes,1);
  const plain={practitionerId:owner,receipt:'HH-DOT-'+'D'.repeat(32),runId,generation:1,route:'private'};
  const legacy={...plain,receipt:'HH-DOT-'+'E'.repeat(32)};
  await db.exec('RESET ROLE');
  await db.query(`INSERT INTO ${table}(practitioner_id,task_id,dot_reference,status,chosen_target,settled_at,claimed_update_id,kind)
   VALUES($1,$2,$3,'queued','dots',now()-interval '1 day',51,'text'),
    ($1,$2,$4,'queued','dots',NULL,52,'text')`,[owner,other,legacy.receipt,plain.receipt]);
  await db.exec('SET ROLE fixture_owner');
  await principal(owner);
  assert.equal(await admit(db,{...legacy,updateId:51}),false);
  assert.equal(await claim(db,legacy),null);
  assert.equal(await claim(db,plain),null);
  const openPayload=(cipher,id)=>{assert.equal(cipher,'sealed-test');assert.equal(id,other);return {text:'Synthetic owner task'};};
  assert.equal(await loadText(db,plain,{openPayload}),null);
  assert.equal(await next(db,owner),null,'legacy and /github receipts are not private candidates');
  await db.transaction(async tx=>{
   await tx.query(`UPDATE ${table} SET settled_at=now(),id=$2,payload_ciphertext=$3 WHERE dot_reference=$1`,[plain.receipt,other,'sealed-test']);
   assert.equal(await admit(tx,{...plain,updateId:51}),false);
   assert.equal(await admit(tx,{...plain,updateId:52}),true);
   assert.equal(await admit(tx,{...plain,updateId:52}),false);
  });
  assert.deepEqual(await next(db,owner),{receipt:plain.receipt,route:'private'});
  assert.equal(await next(db,other),null);
  assert.equal(await claim(db,{...input,receipt:plain.receipt}),null);
  assert.deepEqual(await claim(db,plain),{generation:1});
  assert.equal(await next(db,owner),null,'claimed task is no longer selectable');
  assert.equal(await reserve(db,plain),null,'private claim is not an actual start');
  assert.deepEqual(await loadText(db,plain,{openPayload}),{text:'Synthetic owner task'});
  assert.equal(await loadText(db,{...plain,runId:other},{openPayload}),null);
  assert.equal(await loadText(db,plain,{openPayload:()=>({purpose:'github_public_summary_v1',text:'not a private task'})}),null);
  assert.equal(await start(db,plain),true);
  assert.equal(await loadText(db,plain,{openPayload}),null);
  assert.match((await reserve(db,plain)).text,/Взято в работу/);

 }finally{await db.close();}
});

test('private selector orders by latest admission, ignores leased rows and only asks for an identifier',async()=>{
 const result=await next({query:async(sql,args)=>{
  assert.deepEqual(args,[owner]);
  assert.match(sql,/^SELECT dot_reference FROM /);
  assert.doesNotMatch(sql,/payload_ciphertext|github_issue_number/);
  assert.match(sql,/dot_execution_run IS NULL ORDER BY dot_private_admitted_at DESC,settled_at DESC,dot_reference DESC LIMIT 1/);
  return {rows:[{dot_reference:receipt}]};
 }},owner);
 assert.deepEqual(result,{receipt,route:'private'});
});
