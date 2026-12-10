// Execute the exact unregistered SQL proposal in a second synthetic database
// on the EXISTING Free Express GitHub PG17 service. Never run on a real DB.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const FIXTURE='postgres://postgres:synthetic-ci-admin@127.0.0.1:5432/hh_app_test'
const DB='hh_analysis_drawing_test'
const isolated=process.env.CI==='true'&&process.env.GITHUB_ACTIONS==='true'&&process.env.NODE_ENV==='test'&&
 process.env.HH_APP_TEST_RUNTIME==='isolated'&&process.env.HH_FREE_EXPRESS_TEST_APPLY_PROPOSALS==='synthetic-only'&&
 !process.env.VERCEL&&process.env.HH_TEST_ADMIN_DATABASE_URL===FIXTURE
const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0')
const hash=letter=>letter.repeat(64)
const practitioner='246aa1a3-a371-5a83-9f4b-cd23ff027a76'
const A=id(1),B=id(2),owner=id(3),tgAccount=id(4),waAccount=id(5),tgContact=id(6),waContact=id(7),tgThread=id(8),waThread=id(9)
const waEnquiry=id(11),tgEnquiry=id(12),otherEnquiry=id(13),tgItem=id(21),waItem=id(22),neutralItem=id(23)
const waRef='HH-AAAAAAAAAAAA',tgRef='HH-BBBBBBBBBBBB',otherRef='HH-CCCCCCCCCCCC'
const tgBusiness=hash('a'),tgPeer=hash('b'),waBusiness=hash('c'),waPeer=hash('d'),chat=hash('e')
const roles=['anon','authenticated','service_role','hh_app_backend','hh_app_inbox','hh_crm_backend']
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const fn={
 target:'app_private.hh_express_analysis_drawing_target_v1(text,text,text,text,timestamptz)',
 bind:'app_private.hh_express_analysis_drawing_bind_v1(text,text,text,text,timestamptz,text,uuid,text)',
 received:'app_private.hh_express_analysis_drawing_received_v1(uuid,text)',
 peer:'app_private.hh_express_whatsapp_peer_verified_v1(text,text)'
}
if(!isolated){
 test('messenger SQL rehearsal requires the exact isolated CI database',{skip:true},()=>{})
}else test('PG17 exact peer / reference / consent / idempotency / RLS and rollback acceptance',async()=>{
 const {default:pg}=await import('pg')
 const admin=new pg.Client({connectionString:FIXTURE,ssl:false,statement_timeout:10000})
 let db,second,created=false
 await admin.connect()
 try{
  const identity=(await admin.query("select current_database() as db,current_user as role,current_setting('server_version_num')::int as version")).rows[0]
  assert.equal(identity.db,'hh_app_test');assert.equal(identity.role,'postgres');assert.ok(identity.version>=170000&&identity.version<180000)
  assert.equal((await admin.query('select 1 from pg_database where datname=$1',[DB])).rowCount,0,'fresh fixture only')
  for(const role of roles){
   const existing=(await admin.query('select rolcanlogin,rolsuper,rolbypassrls from pg_roles where rolname=$1',[role])).rows[0]
   if(existing)assert.deepEqual(existing,{rolcanlogin:false,rolsuper:false,rolbypassrls:false})
   else await admin.query('create role '+role+' nologin nosuperuser nobypassrls')
  }
  await admin.query('create database '+DB);created=true
  const url=FIXTURE.replace('/hh_app_test','/'+DB)
  db=new pg.Client({connectionString:url,ssl:false,statement_timeout:10000})
  second=new pg.Client({connectionString:url,ssl:false,statement_timeout:10000})
  await db.connect();await second.connect()
  assert.equal((await db.query('select current_database() as db')).rows[0].db,DB)
  await db.query('create schema app; create schema app_private; create schema auth;')
  await db.query('grant usage on schema app,app_private,auth to '+roles.join(','))
  // Minimal synthetic dependencies with actual columns and private grants.
  await db.query("create table app.accounts(id uuid primary key,status text not null default 'active',onboarding_state text not null default 'active');"+
   "create table app.practitioners(id uuid primary key,trusted_auth_user_id uuid,active boolean not null,status text not null,public_profile jsonb not null);"+
   "create table app.crm_msg_accounts(id uuid primary key,owner_id uuid not null,channel text not null,external_hash text not null,enabled boolean not null default true,unique(channel,external_hash));"+
   "create table app.crm_contacts(id uuid primary key,owner_id uuid not null,suppressed boolean not null default false,lifecycle text not null default 'lead');"+
   "create table app.crm_msg_threads(id uuid primary key,owner_id uuid not null,account_id uuid not null,contact_id uuid not null,user_hash text not null,suppressed boolean not null default false,last_inbound_at timestamptz not null default now(),unique(account_id,user_hash));"+
   "create table app.crm_msg_items(id uuid primary key,owner_id uuid not null,thread_id uuid not null references app.crm_msg_threads(id),direction text not null,status text not null,provider_hash text not null,unique(thread_id,provider_hash));"+
   "create table app_private.notification_telegram_links(account_id uuid primary key,chat_hash text not null);"+
   "create table app_private.crm_google_telegram_links(account_id uuid primary key,crm_owner_id uuid not null,chat_hash text not null,crm_bot_hash text not null,crm_user_hash text not null,notice_version text not null default 'hh-telegram-google-crm-link-v1',unique(crm_bot_hash,crm_user_hash));"+
   "create table app_private.crm_google_whatsapp_links(account_id uuid primary key,crm_owner_id uuid not null,business_hash text not null,user_hash text not null,notice_version text not null default 'hh-whatsapp-account-link-v1',unique(business_hash,user_hash));"+
   "create table app_private.crm_tg_diagnostic_sessions(business_hash text,user_hash text,stage text,consent_at timestamptz,primary key(business_hash,user_hash));"+
   "create table app_private.crm_wa_diagnostic_sessions(business_hash text,user_hash text,stage text,consent_at timestamptz,primary key(business_hash,user_hash));"+
   "create table app_private.crm_tg_companion_sessions(business_hash text,user_hash text,stopped_at timestamptz,primary key(business_hash,user_hash));"+
   "create function auth.uid() returns uuid language sql stable as $fixture$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $fixture$;"+
   "create function app_private.session_active() returns boolean language sql stable security definer set search_path='' as $fixture$ select exists(select 1 from app.accounts where id=auth.uid() and status='active' and onboarding_state='active') $fixture$;"+
   "create function app_private.account_active() returns boolean language sql stable as $fixture$ select app_private.session_active() $fixture$;"+
   "grant select on app.practitioners,app.accounts to hh_app_backend;")
  // Raw CRM relations remain FORCE RLS and have no direct client or inbox grants.
  for(const table of ['app.crm_msg_accounts','app.crm_contacts','app.crm_msg_threads','app.crm_msg_items',
    'app_private.notification_telegram_links','app_private.crm_google_telegram_links','app_private.crm_google_whatsapp_links',
    'app_private.crm_tg_diagnostic_sessions','app_private.crm_wa_diagnostic_sessions','app_private.crm_tg_companion_sessions']){
   await db.query('alter table '+table+' enable row level security; alter table '+table+' force row level security;')
  }
  // Actual legacy enquiry grants, constraints and policies, rather than a permissive mock.
  await db.query(source('supabase/migrations/20261019152000_hh_public_service_enquiries_secure.sql'))
  await db.query("alter table app.public_service_enquiries add column telegram_thread_id uuid references app.crm_msg_threads(id) on delete set null;"+
   "create table app_private.free_express_account_links(enquiry_id uuid primary key references app.public_service_enquiries(id) on delete cascade,account_id uuid not null,reference_code text not null,locale text not null,recipient_practitioner_id uuid not null);"+
   "alter table app_private.free_express_account_links enable row level security;alter table app_private.free_express_account_links force row level security;")
  await db.query(source('sql/express-analysis-whatsapp-crm-proposed.sql'))
  const security=(await db.query("select relrowsecurity,relforcerowsecurity from pg_class where oid='app_private.express_analysis_drawing_receipts'::regclass")).rows[0]
  assert.deepEqual(security,{relrowsecurity:true,relforcerowsecurity:true})
  for(const role of ['anon','authenticated','service_role','hh_crm_backend']){
   for(const signature of Object.values(fn))
    assert.equal((await db.query("select has_function_privilege($1,$2,'EXECUTE') as ok",[role,signature])).rows[0].ok,false,role+' '+signature)
  }
  for(const role of ['hh_app_backend','hh_app_inbox','anon','authenticated'])
   assert.equal((await db.query("select has_table_privilege($1,'app_private.express_analysis_drawing_receipts','SELECT') as ok",[role])).rows[0].ok,false)
  assert.equal((await db.query("select has_function_privilege('hh_app_backend',$1,'EXECUTE') as ok",[fn.received])).rows[0].ok,true)
  assert.equal((await db.query("select has_function_privilege('hh_app_backend',$1,'EXECUTE') as ok",[fn.bind])).rows[0].ok,false)
  await db.query('insert into app.accounts(id) values ($1),($2),($3)',[A,B,owner])
  await db.query("insert into app.practitioners values($1,$2,true,'approved','{\"title\":\"Synthetic\"}')",[practitioner,owner])
  await db.query("insert into app.crm_msg_accounts(id,owner_id,channel,external_hash) values($1,$2,'telegram',$3),($4,$2,'whatsapp',$5)",[tgAccount,owner,tgBusiness,waAccount,waBusiness])
  await db.query('insert into app.crm_contacts(id,owner_id) values($1,$2),($3,$2)',[tgContact,owner,waContact])
  await db.query('insert into app.crm_msg_threads(id,owner_id,account_id,contact_id,user_hash) values($1,$2,$3,$4,$5),($6,$2,$7,$8,$9)',[tgThread,owner,tgAccount,tgContact,tgPeer,waThread,waAccount,waContact,waPeer])
  await db.query('insert into app_private.notification_telegram_links values($1,$2)',[A,chat])
  await db.query('insert into app_private.crm_google_telegram_links(account_id,crm_owner_id,chat_hash,crm_bot_hash,crm_user_hash) values($1,$2,$3,$4,$5)',[A,owner,chat,tgBusiness,tgPeer])
  await db.query('insert into app_private.crm_google_whatsapp_links(account_id,crm_owner_id,business_hash,user_hash) values($1,$2,$3,$4)',[B,owner,waBusiness,waPeer])
  await db.query("insert into app_private.crm_tg_diagnostic_sessions values($1,$2,'done',now())",[tgBusiness,tgPeer])
  await db.query("insert into app_private.crm_wa_diagnostic_sessions values($1,$2,'done',now())",[waBusiness,waPeer])
  async function insertEnquiry(e,reference,channel,thread){
   const column=channel==='telegram'?'telegram_thread_id':'whatsapp_thread_id'
   await db.query("insert into app.public_service_enquiries(id,recipient_practitioner_id,service_title,source_path,locale,reference_code,description_ciphertext,contact_channel,"+column+",operation_id,operation_hash) values($1,$2,'Free personal express review','/en/services/free-situation-review','en',$3,repeat('Z',90),$4,$5,$1,repeat('a',64))",[e,practitioner,reference,channel,thread])
  }
  await insertEnquiry(tgEnquiry,tgRef,'telegram',tgThread)
  await insertEnquiry(waEnquiry,waRef,'whatsapp',waThread)
  await insertEnquiry(otherEnquiry,otherRef,'whatsapp',waThread)
  await db.query("insert into app_private.free_express_account_links values($1,$2,$3,'en',$4),($5,$6,$7,'en',$4),($8,$6,$9,'en',$4)",[tgEnquiry,A,tgRef,practitioner,waEnquiry,B,waRef,otherEnquiry,otherRef])
  await db.query("insert into app.crm_msg_items values($1,$2,$3,'in','received',$4),($5,$2,$6,'in','received',$7),($8,$2,$6,'in','received',$9)",[tgItem,owner,tgThread,hash('1'),waItem,waThread,hash('2'),neutralItem,hash('3')])
  async function role(name,actor,work){
   await db.query('begin')
   try{
    await db.query('set local role '+name)
    assert.equal((await db.query('select current_user as role')).rows[0].role,name)
    await db.query("select set_config('request.jwt.claim.sub',$1,true)",[actor||''])
    const value=await work();await db.query('commit');return value
   }catch(error){await db.query('rollback');throw error}
  }
  const sent=new Date().toISOString()
  const tg=['telegram',tgBusiness,tgPeer,tgRef,sent],wa=['whatsapp',waBusiness,waPeer,waRef,sent]
  const target=async args=>(await db.query('select enquiry_id,thread_id,locale from app_private.hh_express_analysis_drawing_target_v1($1,$2,$3,$4,$5)',args)).rows
  const bind=async(args,provider,item=null,kind='drawing')=>(await db.query('select app_private.hh_express_analysis_drawing_bind_v1($1,$2,$3,$4,$5,$6,$7,$8) as ok',[...args,provider,item,kind])).rows[0].ok
  const received=async(e,kind='drawing')=>(await db.query('select app_private.hh_express_analysis_drawing_received_v1($1,$2) as ok',[e,kind])).rows[0].ok
  // Authenticated receipt guard: a public reference or UUID is not authority.
  await role('hh_app_backend',A,async()=>{
   assert.equal(await received(tgEnquiry),false)
   const lookup=(await db.query('select * from app_private.hh_express_whatsapp_self_thread_v1($1,false)',[waBusiness])).rows[0]
   assert.equal(lookup.thread_id,null)
  })
  await role('hh_app_backend',B,async()=>{
   const lookup=(await db.query('select * from app_private.hh_express_whatsapp_self_thread_v1($1,true)',[waBusiness])).rows[0]
   assert.equal(lookup.thread_id,waThread)
  })
  await assert.rejects(role('anon',A,()=>received(tgEnquiry)),{code:'42501'})
  await assert.rejects(role('hh_app_backend',A,()=>bind(tg,hash('1'),tgItem)),{code:'42501'})
  await role('hh_app_inbox',null,async()=>{
   assert.deepEqual(await target(tg),[{enquiry_id:tgEnquiry,thread_id:tgThread,locale:'en'}])
   assert.deepEqual(await target(wa),[{enquiry_id:waEnquiry,thread_id:waThread,locale:'en'}])
   for(const wrong of [['telegram',tgBusiness,tgPeer,waRef,sent],['whatsapp',waBusiness,tgPeer,waRef,sent],
    ['telegram',waBusiness,waPeer,waRef,sent],['whatsapp',waBusiness,waPeer,waRef,new Date(Date.now()-700000).toISOString()]])
    assert.deepEqual(await target(wrong),[])
   assert.equal(await bind(wa,hash('3')),false,'neutral inbound is not a drawing replay')
   assert.equal(await bind(wa,hash('1'),tgItem),false,'wrong thread')
   assert.equal(await bind(tg,hash('1'),tgItem),true)
   assert.equal(await bind(tg,hash('1')),true,'verified duplicate')
   assert.equal(await bind(wa,hash('2'),waItem,'portrait'),true)
   assert.equal(await bind(wa,hash('2'),null,'portrait'),true)
   assert.equal(await bind(wa,hash('2'),null,'drawing'),false)
   assert.equal(await bind(['whatsapp',waBusiness,waPeer,otherRef,sent],hash('2'),waItem),false,'same file cannot be assigned twice')
   // Target holds the exact thread lock until ingestion/binding transaction ends.
   await second.query('begin')
   try{
    await second.query("set local lock_timeout='250ms'")
    await assert.rejects(second.query('update app.crm_msg_threads set suppressed=true where id=$1',[waThread]),{code:'55P03'})
   }finally{await second.query('rollback')}
  })
  await role('hh_app_backend',A,async()=>{assert.equal(await received(tgEnquiry),true);assert.equal(await received(waEnquiry),false)})
  await role('hh_app_backend',B,async()=>{assert.equal(await received(waEnquiry),false);assert.equal(await received(waEnquiry,'portrait'),true);assert.equal(await received(tgEnquiry,'portrait'),false);assert.equal(await received(tgEnquiry),false);assert.equal(await received(otherEnquiry),false)})
  await role('hh_app_backend',null,async()=>assert.equal(await received(waEnquiry),false))
  // Legacy insert stays possible; the new restrictive insert policy refuses a
  // wrong account's WhatsApp thread even with the legacy operation GUC.
  const newId=id(40)
  await assert.rejects(role('hh_app_backend',A,async()=>{
   await db.query("select set_config('hh.public_enquiry_operation',$1,true)",[newId])
   await insertEnquiry(newId,'HH-DDDDDDDDDDDD','whatsapp',waThread)
  }),{code:'42501'})
  await role('hh_app_backend',null,async()=>{
   await db.query("select set_config('hh.public_enquiry_operation',$1,true)",[newId])
   await db.query("insert into app.public_service_enquiries(id,recipient_practitioner_id,service_title,source_path,locale,reference_code,description_ciphertext,operation_id,operation_hash) values($1,$2,'Legacy','/en/services','en','HH-DDDDDDDDDDDD',repeat('Z',90),$1,repeat('a',64))",[newId,practitioner])
  })
  await db.query("update app_private.crm_wa_diagnostic_sessions set stage='stopped',consent_at=null where business_hash=$1 and user_hash=$2",[waBusiness,waPeer])
  await role('hh_app_inbox',null,async()=>assert.deepEqual(await target(wa),[]))
  await db.query("update app_private.crm_wa_diagnostic_sessions set stage='done',consent_at=now() where business_hash=$1 and user_hash=$2",[waBusiness,waPeer])
  await db.query('delete from app_private.crm_google_whatsapp_links where account_id=$1',[B])
  await role('hh_app_inbox',null,async()=>assert.deepEqual(await target(wa),[]))
  await db.query("insert into app_private.crm_tg_companion_sessions values($1,$2,now())",[tgBusiness,tgPeer])
  await role('hh_app_inbox',null,async()=>assert.deepEqual(await target(tg),[]))
  // Deletion/retention of the encrypted CRM item removes the private receipt.
  await db.query('delete from app.crm_msg_items where id=$1',[tgItem])
  await role('hh_app_backend',A,async()=>assert.equal(await received(tgEnquiry),false))
  assert.equal((await db.query('select count(*)::int as n from app_private.express_analysis_drawing_receipts')).rows[0].n,1)
 }finally{
  if(second)await second.end().catch(()=>{})
  if(db)await db.end().catch(()=>{})
  if(created)await admin.query('drop database '+DB).catch(()=>{})
  await admin.end()
 }
})
