// SECURITY CRITICAL: this test may apply DDL ONLY in the explicitly isolated
// and disposable CI Postgres database; NEVER in a Vercel or production process.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

const url = process.env.HH_TEST_ADMIN_DATABASE_URL || ''
let isolated = false
try {
  const parsed = new URL(url)
  isolated = process.env.CI === 'true' && process.env.HH_APP_TEST_RUNTIME === 'isolated' &&
    process.env.HH_CLIENT_MEMORY_TEST_APPLY_PROPOSALS === 'synthetic-only' &&
    !process.env.VERCEL && ['127.0.0.1','localhost'].includes(parsed.hostname) &&
    parsed.pathname === '/hh_client_memory_test'
} catch {}
const A='10000000-0000-4000-8000-000000000001'
const B='10000000-0000-4000-8000-000000000002'
const M1='10000000-0000-4000-8000-000000000003'
const M2='10000000-0000-4000-8000-000000000004'
const REQ='20000000-0000-4000-8000-000000000001'
const REC='30000000-0000-4000-8000-000000000001'
const SHARE='40000000-0000-4000-8000-000000000001'
const TASK='50000000-0000-4000-8000-000000000001'
const op=n=>`60000000-0000-4000-8000-${String(n).padStart(12,'0')}`

if(!isolated){
  test('client memory PostgreSQL owner/master isolation requires isolated loopback DB', {skip:true},()=>{})
} else {
  test('actual PostgreSQL RLS: 2 owners, 2 masters, share revocation, tasks',async t=>{
    const {default:pg}=await import('pg')
    const db = new pg.Client({connectionString:url})
    await db.connect()
    try {
      const has = await db.query("select to_regclass('app.accounts') as present")
      if(has.rows[0]?.present)throw Error('Refuse to modify nonempty database')
      await db.query(`
        -- Reuse cluster-wide CI roles if the existing app database suite ran
        -- earlier in this SAME isolated PostgreSQL service.
        do $roles$ begin
          if not exists(select 1 from pg_roles where rolname='anon') then
            create role anon nologin;
          end if;
          if not exists(select 1 from pg_roles where rolname='authenticated') then
            create role authenticated nologin;
          end if;
          if not exists(select 1 from pg_roles where rolname='hh_app_backend') then
            create role hh_app_backend nologin;
          end if;
          if not exists(select 1 from pg_roles where rolname='hh_app_inbox') then
            create role hh_app_inbox nologin;
          end if;
        end $roles$;
        create schema auth; create schema app; create schema app_private;
        create function auth.uid() returns uuid language sql stable as
          $$ select nullif((coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb->>'sub'),'')::uuid $$;
        create table app.accounts (id uuid primary key,status text not null,onboarding_state text not null,
          display_name text,timezone text default 'UTC',updated_at timestamptz default now());
        create table app.practitioners(id uuid primary key,trusted_auth_user_id uuid not null,
           active boolean not null,status text not null,public_profile jsonb not null default '{}'::jsonb);
        create table app.consultation_requests(id uuid primary key, account_id uuid not null references app.accounts(id),
           recipient_practitioner_id uuid not null references app.practitioners(id),status text not null);
        create function app_private.account_active() returns boolean language sql stable security invoker as
          $$ select exists(select 1 from app.accounts where id=auth.uid() and status='active' and onboarding_state='active') $$;
        create function app_private.session_active() returns boolean language sql stable as
          $$ select app_private.account_active() $$;
        grant execute on function app_private.session_active() to hh_app_backend;
        insert into app.accounts(id,status,onboarding_state) values
          ('${A}','active','active'),('${B}','active','active'),
          ('${M1}','active','active'),('${M2}','active','active');
        insert into app.practitioners values
          ('70000000-0000-4000-8000-000000000001','${M1}',true,'approved','{"name":"Synthetic M1"}'),
          ('70000000-0000-4000-8000-000000000002','${M2}',true,'approved','{"name":"Synthetic M2"}');
        insert into app.consultation_requests values
          ('${REQ}','${A}','70000000-0000-4000-8000-000000000001','requested');
        grant usage on schema auth,app,app_private to hh_app_backend;
        grant execute on function auth.uid(),app_private.account_active() to hh_app_backend;
        grant select on app.accounts,app.practitioners,app.consultation_requests to hh_app_backend;
        alter table app.accounts enable row level security; alter table app.accounts force row level security;
        create policy accounts_sel on app.accounts for select to hh_app_backend using(id=auth.uid());
        grant update(display_name,updated_at) on app.accounts to hh_app_backend;
        create policy accounts_self_update on app.accounts for update to hh_app_backend
          using(id=auth.uid()) with check(id=auth.uid());
        alter table app.practitioners enable row level security; alter table app.practitioners force row level security;
        create policy practitioner_sel on app.practitioners for select to hh_app_backend
          using(active AND status='approved' AND (public_profile<>'{}'::jsonb OR trusted_auth_user_id=auth.uid()));
        alter table app.consultation_requests enable row level security;
        alter table app.consultation_requests force row level security;
        create policy request_sel on app.consultation_requests for select to hh_app_backend using(
          account_id=auth.uid() OR EXISTS(SELECT 1 FROM app.practitioners p
          WHERE p.id=recipient_practitioner_id AND p.trusted_auth_user_id=auth.uid() AND p.active AND p.status='approved'));
      `)
      const as = async(actor,fn)=>{
        await db.query('begin')
        try {
          await db.query('set local role hh_app_backend')
          await db.query("select set_config('request.jwt.claims',$1,true)",[JSON.stringify({sub:actor})])
          const val=await fn(db)
          await db.query('commit')
          return val
        }catch(e){await db.query('rollback').catch(()=>{});throw e}
      }
      // Exercise narrow production consent before the full care schema.
      {
      const source = await readFile(new URL('../supabase/migrations/20261106203000_hh_client_memory_care_journey_v1.sql',import.meta.url),'utf8')
      const ownerOnly = await readFile(new URL('../supabase/migrations/20261129135000_hh_coach_profile_owner_consent.sql',import.meta.url),'utf8')
      await db.query(ownerOnly)
      const {updateClientMemoryConsent, readClientMemoryConsentForAccount} = await import('../lib/app/client-memory-store.js')
      const {closeDatabase} = await import('../lib/app/database.js')
      t.after(closeDatabase)
      const ownerId = op(810)
      const actor = {id:ownerId, claims:{sub:ownerId}}
      const config = {databaseUrl:url, test:true, encryptionKey:randomBytes(32), encryptionKeyId:'synthetic'}
      await db.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[ownerId])
      const surfaces = await db.query(`select to_regclass(name) as relation from unnest($1::text[]) as name`, [[
        'app_private.client_ai_memory_items', 'app_private.client_ai_memory_shares',
        'app_private.client_care_tasks', 'app_private.client_care_task_events',
      ]])
      assert.ok(surfaces.rows.every(row=>row.relation===null))
      const initial = await readClientMemoryConsentForAccount(config,actor)
      assert.equal(initial.revision,0)
      assert.equal(initial.memory_enabled,false)
      const intent = {operationId:op(811), expectedRevision:0, values:{memory_enabled:true,sensitive_enabled:true}}
      const saved = await updateClientMemoryConsent(config,actor,intent)
      assert.equal(saved.settings.revision,1)
      assert.equal(saved.settings.sensitive_enabled,true)
      const replay = await updateClientMemoryConsent(config,actor,intent)
      assert.equal(replay.duplicate,true)
      assert.equal(replay.settings.revision,1)
      await assert.rejects(()=>updateClientMemoryConsent(config,actor,{...intent,values:{memory_enabled:false}}),
        {code:'IDEMPOTENCY_CONFLICT'})
      const revoked = await updateClientMemoryConsent(config,actor,{
        operationId:op(812), expectedRevision:1, values:{memory_enabled:false},
      })
      assert.equal(revoked.settings.revision,2)
      assert.equal(revoked.settings.memory_enabled,false)
      assert.equal(revoked.settings.sensitive_enabled,false)
      const receipts = id => as(id,client=>client.query(`select action,operation_id from app_private.client_ai_memory_audit
        where account_id=$1 order by operation_id`,[ownerId]))
      const expectedReceipts = [{action:'consent_enabled',operation_id:op(811)}, {action:'consent_revoked',operation_id:op(812)}]
      assert.deepEqual((await receipts(ownerId)).rows,expectedReceipts)
      for(const outsider of [B,M1]){
        assert.equal((await receipts(outsider)).rowCount,0)
        assert.equal((await as(outsider,client=>client.query(
          'select 1 from app_private.client_ai_memory_settings where account_id=$1',[ownerId]))).rowCount,0)
      }
      // Upgrading a narrow deployment and replaying the narrow migration on a full deployment
      // must both retain consent revisions, audit receipts, and the broader grant/policy behavior below.
      for(const migration of [source,ownerOnly]){
        await db.query(migration)
        assert.deepEqual(await readClientMemoryConsentForAccount(config,actor),revoked.settings)
        assert.deepEqual((await receipts(ownerId)).rows,expectedReceipts)
      }
      }
      await db.query(await readFile(new URL('../supabase/migrations/20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261023183700_hh_personal_coaching_sessions.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261201173000_hh_personal_coaching_force_rls.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261125144854_hh_my_coach_private_protocol_drafts_20261125.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261120190000_hh_context_cloud_grants.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261123023514_hh_daybook_coach_excerpt_consent_20261123.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261129141636_pme_protocol_memory_corrections.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261130161515_hh_coaching_shared_free_allowance.sql',import.meta.url),'utf8'))
      const force = await db.query(`select relname,relrowsecurity,relforcerowsecurity from pg_class
        where oid in ('app_private.client_ai_memory_settings'::regclass,
        'app_private.client_ai_memory_items'::regclass,
        'app_private.client_ai_memory_shares'::regclass,
        'app_private.client_care_tasks'::regclass,
        'app_private.client_care_task_events'::regclass,
        'app_private.client_ai_memory_audit'::regclass)`)
      assert.equal(force.rowCount,6)
      assert.ok(force.rows.every(r=>r.relrowsecurity&&r.relforcerowsecurity))
      await as(A,db=>db.query(`insert into app_private.client_ai_memory_settings
        (account_id,memory_enabled,master_sharing_enabled) values($1,true,true)`,[A]))
      await as(A,db=>db.query(`insert into app_private.client_ai_memory_items
        (id,account_id,category,scope,payload_ciphertext,source_kind,confidence,
         confirmed_at,expires_at,operation_id)
        values($1,$2,'goal','coaching',$3,'client_explicit','client_confirmed',now(),now()+interval '30 days',$4)`,
        [REC,A,'x'.repeat(100),op(1)]))
      assert.equal((await as(B,db=>db.query('select count(*)::int n from app_private.client_ai_memory_items'))).rows[0].n,0)
      // A direct callable helper must never reveal another account's item.
      assert.equal((await as(A,db=>db.query(
        'select app_private.client_ai_share_item_valid($1,$2) allowed',
        [A,REC]))).rows[0].allowed,true)
      assert.equal((await as(B,db=>db.query(
        'select app_private.client_ai_share_item_valid($1,$2) allowed',
        [A,REC]))).rows[0].allowed,false)
      await as(A,db=>db.query(`insert into app_private.client_ai_memory_shares
        (id,account_id,memory_item_id,consultation_request_id,practitioner_account_id,
          scope,consent_version,operation_id,expires_at)
        values($1,$2,$3,$4,$5,'view_one_item','client-ai-share-v2',$6,now()+interval '7 days')`,
        [SHARE,A,REC,REQ,M1,op(2)]))
      assert.equal((await as(M1,db=>db.query('select count(*)::int n from app_private.client_ai_memory_items'))).rows[0].n,1)
      assert.equal((await as(M2,db=>db.query('select count(*)::int n from app_private.client_ai_memory_items'))).rows[0].n,0)
      await as(A,db=>db.query('update app_private.client_ai_memory_settings set memory_enabled=false where account_id=$1',[A]))
      assert.equal((await as(M1,db=>db.query('select count(*)::int n from app_private.client_ai_memory_items'))).rows[0].n,0)
      const share = await as(A,db=>db.query('select revoked_at from app_private.client_ai_memory_shares where id=$1',[SHARE]))
      assert.ok(share.rows[0].revoked_at)
      await as(M1,db=>db.query(`insert into app_private.client_care_tasks
        (id,client_account_id,practitioner_account_id,consultation_request_id,origin,
          task_type,payload_ciphertext,status,operation_id)
        values($1,$2,$3,$4,'master_assignment','practice',$5,'offered',$6)`,[TASK,A,M1,REQ,'x'.repeat(100),op(3)]))
      assert.equal((await as(A,db=>db.query('select count(*)::int n from app_private.client_care_tasks'))).rows[0].n,1)
      assert.equal((await as(M2,db=>db.query('select count(*)::int n from app_private.client_care_tasks'))).rows[0].n,0)
      await as(A,db=>db.query("update app_private.client_care_tasks set status='accepted',revision=revision+1 where id=$1",[TASK]))
      await as(A,db=>db.query("update app_private.client_care_tasks set status='self_reported',revision=revision+1 where id=$1",[TASK]))
      // Client cannot mark their own report as master-reviewed.
      await assert.rejects(()=>as(A,db=>db.query(
        "update app_private.client_care_tasks set status='reviewed',revision=revision+1 where id=$1",[TASK])))
      // A different, active master must neither see nor review this client's task.
      assert.equal((await as(M2,db=>db.query(
        "update app_private.client_care_tasks set status='reviewed',revision=revision+1 where id=$1",[TASK]))).rowCount,0)
      await as(M1,db=>db.query("update app_private.client_care_tasks set status='reviewed',revision=revision+1 where id=$1",[TASK]))
      const status=await as(A,db=>db.query('select status,revision from app_private.client_care_tasks where id=$1',[TASK]))
      assert.deepEqual(status.rows[0],{status:'reviewed',revision:3})
      assert.equal((await as(M2,db=>db.query('select count(*)::int n from app_private.client_ai_memory_settings'))).rows[0].n,0)

      // Sensitive items require a separate consent; a second master cannot be
      // substituted into a valid owner's share request.
      await assert.rejects(()=>as(A,db=>db.query(`insert into app_private.client_ai_memory_items
        (id,account_id,category,scope,privacy_class,payload_ciphertext,source_kind,confidence,
         confirmed_at,expires_at,operation_id)
        values('30000000-0000-4000-8000-000000000002',$1,'goal','coaching','sensitive',$2,
          'client_explicit','client_confirmed',now(),now()+interval '30 days',$3)`,
        [A,'y'.repeat(100),op(4)])))
      await assert.rejects(()=>as(A,db=>db.query(`insert into app_private.client_ai_memory_shares
        (id,account_id,memory_item_id,consultation_request_id,practitioner_account_id,
          scope,consent_version,operation_id,expires_at)
        values('40000000-0000-4000-8000-000000000002',$1,$2,$3,$4,
          'view_one_item','client-ai-share-v2',$5,now()+interval '7 days')`,
        [A,REC,REQ,M2,op(5)])))

      // Source-backed PME extension: same account settings, no duplicated text.
      const protocolA='81000000-0000-4000-8000-000000000001'
      const protocolB='81000000-0000-4000-8000-000000000002'
      const refA='82000000-0000-4000-8000-000000000001'
      const refB='82000000-0000-4000-8000-000000000002'
      const fingerprint='a'.repeat(64)
      await as(A,d=>d.query('update app_private.client_ai_memory_settings set memory_enabled=true,sensitive_enabled=true where account_id=$1',[A]))
      await as(B,d=>d.query('insert into app_private.client_ai_memory_settings(account_id,memory_enabled,sensitive_enabled) values($1,true,true)',[B]))
      const {seal}=await import('../lib/app/crypto.js')
      const {ownerMemoryFingerprint,projectOwnerMemoryArchiveRow}=await import('../lib/app/my-coach-memory-source.js')
      const {manageMyCoachMemorySelection,exportOwnerSelectedMemory}=await import('../lib/app/my-coach-memory-selection.js')
      const {closeDatabase}=await import('../lib/app/database.js')
      const config={test:true,databaseUrl:url,encryptionKey:Buffer.alloc(32,42),encryptionKeyId:'synthetic'}
      const quote='A quiet walk before the meeting helps me.'
      const protocol={id:protocolB,locale:'en',provenance:'client_reviewed_dialogue',clientSummary:'I plan to spend time outside.',
        completedAt:'2026-11-22T10:00:00.000Z',courseSessionId:'clarity_support',
        courseFieldReview:{version:'hh-coach-course-review-v1',courseSessionId:'clarity_support',
          events:[{fieldId:'resources',status:'confirmed',turnIndex:0,quote,revision:1}]},
        turns:[{role:'user',content:quote}]}
      const cipher=seal(protocol,{accountId:B,recordId:protocolB,field:'my_coach.protocol'},config)
      const [sourceItem]=projectOwnerMemoryArchiveRow(config,{id:B},
        {account_id:B,protocol_id:protocolB,schema_version:1,protocol_ciphertext:cipher}).items
      for(const [owner,protocolId,encrypted] of [[A,protocolA,'synthetic-ciphertext'],[B,protocolB,cipher]])
        await as(owner,d=>d.query(
          'insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',
          [owner,protocolId,encrypted]))
      const insertRef=(owner,ref,protocol)=>as(owner,d=>d.query(
        "insert into app_private.client_ai_memory_protocol_refs(account_id,id,protocol_id,field_id,field_revision,turn_index,source_hash) values($1,$2,$3,'resources',1,0,$4)",[owner,ref,protocol,owner===B?ownerMemoryFingerprint(config,B,sourceItem):fingerprint]))
      await insertRef(A,refA,protocolA)
      await insertRef(B,refB,protocolB)
      await assert.rejects(()=>insertRef(B,'82000000-0000-4000-8000-000000000003',protocolA))
      await assert.rejects(()=>insertRef(A,'82000000-0000-4000-8000-000000000004',protocolA))
      assert.equal((await as(B,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_refs where account_id=$1',[A]))).rows[0].n,0)
      assert.equal((await as(B,d=>d.query("update app_private.client_ai_memory_protocol_refs set status='blocked',source_hash=null,revision=revision+1 where account_id=$1 and id=$2",[A,refA]))).rowCount,0)
      await as(A,d=>d.query("insert into app_private.client_ai_memory_protocol_ref_ops(account_id,operation_id,action,request_hash,ref_id) values($1,$2,'save',$3,$4)",[A,op(99),fingerprint,refA]))
      assert.equal((await as(B,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_ref_ops'))).rows[0].n,0)
      const addCorrection=(owner,ref,revision)=>as(owner,d=>d.query(
        "insert into app_private.client_ai_memory_protocol_ref_versions(account_id,ref_id,revision,value_ciphertext) values($1,$2,$3,$4)",
        [owner,ref,revision,"x".repeat(80)]))
      const advanceCorrection=(owner,ref)=>as(owner,d=>d.query(
        "update app_private.client_ai_memory_protocol_refs set revision=revision+1 where account_id=$1 and id=$2 returning revision",
        [owner,ref]))
      await assert.rejects(()=>advanceCorrection(A,refA),/MEMORY_PROTOCOL_REF_IMMUTABLE/)
      await assert.rejects(()=>addCorrection(B,refA,1))
      await assert.rejects(()=>addCorrection(A,refA,2))
      await as(A,async d=>{
        await d.query("insert into app_private.client_ai_memory_protocol_ref_versions(account_id,ref_id,revision,value_ciphertext) values($1,$2,1,$3)",
          [A,refA,"x".repeat(80)])
        const result=await d.query("update app_private.client_ai_memory_protocol_refs set revision=revision+1 where account_id=$1 and id=$2 returning revision",
          [A,refA])
        assert.equal(result.rows[0].revision,1)
      })
      assert.equal((await as(B,d=>d.query("select * from app_private.client_ai_memory_protocol_ref_versions where ref_id=$1",
        [refA]))).rowCount,0)
      assert.equal((await as(A,d=>d.query("delete from app_private.client_ai_memory_protocol_ref_versions where ref_id=$1",
        [refA]))).rowCount,0)
      await assert.rejects(()=>as(A,d=>d.query("update app_private.client_ai_memory_protocol_ref_versions set value_ciphertext=$1",
        ["y".repeat(80)])),/permission denied/)
      await as(A,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=false where account_id=$1',[A]))
      assert.deepEqual((await as(A,d=>d.query('select status,revision,source_hash from app_private.client_ai_memory_protocol_refs where id=$1',[refA]))).rows[0],
        {status:'blocked',revision:2,source_hash:null})
      assert.equal((await as(A,d=>d.query("select * from app_private.client_ai_memory_protocol_ref_versions where ref_id=$1",
        [refA]))).rowCount,0)
      assert.equal((await as(B,d=>d.query('select status from app_private.client_ai_memory_protocol_refs where id=$1',[refB]))).rows[0].status,'active')
      await as(A,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=true where account_id=$1',[A]))
      assert.equal((await as(A,d=>d.query('select status from app_private.client_ai_memory_protocol_refs where id=$1',[refA]))).rows[0].status,'blocked')
      await assert.rejects(()=>as(A,d=>d.query("update app_private.client_ai_memory_protocol_refs set status='active',source_hash=$2,revision=revision+1 where id=$1",[refA,fingerprint])))
      await as(A,d=>d.query('delete from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[A,protocolA]))
      assert.equal((await as(A,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_refs'))).rows[0].n,0)
      assert.equal((await as(A,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_ref_ops'))).rows[0].n,1)
      const actor=id=>({id,claims:{sub:id}})
      await t.test('concurrent selection removal and consent revocation both finish without a deadlock',async()=>{
        const id=randomUUID(),protocolId=randomUUID(),refId=randomUUID()
        await db.query("insert into app.accounts(id,status,onboarding_state) values ($1,'active','active')",[id])
        await as(id,c=>c.query('insert into app_private.client_ai_memory_settings(account_id,memory_enabled,sensitive_enabled) values($1,true,true)',[id]))
        await as(id,c=>c.query('insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[id,protocolId,'synthetic-ciphertext']))
        await insertRef(id,refId,protocolId)
        const {updateClientMemoryConsent}=await import('../lib/app/client-memory-store.js')
        const blocker=new pg.Client({connectionString:url})
        const pending=[]
        const waitForBlocked=async count=>{
          const deadline=Date.now()+5000
          while(Date.now()<deadline){
            const waiters=await db.query("select count(*)::int as n from pg_stat_activity where application_name='holistic-house-app' and wait_event_type='Lock'")
            if(waiters.rows[0].n>=count)return
            await delay(10)
          }
          assert.fail('Expected '+count+' waiting application transactions')
        }
        await blocker.connect()
        try{
          await blocker.query('begin')
          await blocker.query('select account_id from app_private.client_ai_memory_settings where account_id=$1 for update',[id])
          pending.push(manageMyCoachMemorySelection(config,actor(id),{action:'forget',confirmed:true,id:refId,expectedRevision:0,operationId:randomUUID()}))
          await waitForBlocked(1)
          pending.push(updateClientMemoryConsent(config,actor(id),{values:{memory_enabled:false},expectedRevision:0,operationId:randomUUID()}))
          await waitForBlocked(2)
          await blocker.query('commit')
          const [forgot,revoked]=await Promise.all(pending)
          assert.equal(forgot.status,'blocked')
          assert.equal(revoked.settings.memory_enabled,false)
          const saved=await db.query('select action from app_private.client_ai_memory_protocol_ref_ops where account_id=$1',[id])
          assert.deepEqual(saved.rows,[{action:'forget'}])
        }finally{
          await blocker.end()
          await Promise.allSettled(pending)
        }
      })
      const exportFor=id=>manageMyCoachMemorySelection(config,actor(id),{action:'export'})
      try {
        assert.equal((await exportFor(A)).exportStatus,'empty')
        await assert.rejects(()=>manageMyCoachMemorySelection(config,{id:B,claims:{sub:A}},{action:'export'}),
          {code:'ACCOUNT_REQUIRED'})
        // Start an actual server-issued question and advance through explicit skips.
        const {coachOpeningProgress,coachOpeningProtocolSnapshot}=await import('../lib/coaching/coach-opening-protocol.mjs')
        const {coachCourseGateTransition}=await import('../lib/coaching/coach-course-gate-draft.mjs')
        const {recallCoachCourseCheckpoint}=await import('../lib/app/my-coach-protocol-drafts.js')
        const current='81000000-0000-4000-8000-000000000003'
        const openingTurns=['Yes','My name is Anna','New topic','I want to work on a goal','Calm','Yes']
        const opening=coachOpeningProgress({turns:openingTurns,locale:'en',personaId:'mira'})
        const buildCheckpointDraft=priorReview=>{
          let draft={revision:1,...(priorReview?{draftCourseReview:priorReview}:{}),courseSessionId:protocol.courseSessionId,protocol:{id:current,
            courseSessionId:protocol.courseSessionId,locale:'en',personaId:'mira',startedAt:'2026-11-27T09:00:00.000Z',provenance:'client_autosaved_unreviewed_draft',
            opening:coachOpeningProtocolSnapshot(opening),turns:openingTurns.map(content=>({role:'user',content}))}}
          for(const action of ['course-gate-start','course-gate-answer','course-gate-answer']){
            const input={action,id:current,revision:draft.revision,requestId:op(120+draft.revision),consent:true,
              ...(action==='course-gate-answer'?{promptId:draft.courseGate.prompt.id,content:'skip this question'}:{})}
            draft={...draft,...coachCourseGateTransition(draft,input,'2026-11-27T10:00:00.000Z'),revision:draft.revision+1}
          }
          assert.equal(draft.courseGate.prompt.fieldId,'resources')
          return draft
        }
        const modernDraft=buildCheckpointDraft(null)
        const draft=buildCheckpointDraft(protocol.courseFieldReview)
        const draftCipher=seal(draft,{accountId:B,recordId:current,field:'my_coach.draft'},config)
        await as(B,d=>d.query('insert into app_private.my_coach_protocol_drafts(account_id,protocol_id,revision,payload_ciphertext) values($1,$2,$3,$4)',
          [B,current,modernDraft.revision,seal(modernDraft,{accountId:B,recordId:current,field:'my_coach.draft'},config)]))
        // The old archive and the new thematic script reuse a field ID.
        // Only a resumed matching review may reveal its private prior answer.
        assert.deepEqual(await recallCoachCourseCheckpoint(config,actor(B),{action:'course-gate-recall',id:current,
          revision:modernDraft.revision,promptId:modernDraft.courseGate.prompt.id,consent:true}),{status:'no_match',item:null})
        await as(B,d=>d.query('update app_private.my_coach_protocol_drafts set revision=$3,payload_ciphertext=$4 where account_id=$1 and protocol_id=$2',
          [B,current,draft.revision,draftCipher]))
        const request={action:'course-gate-recall',id:current,revision:draft.revision,promptId:draft.courseGate.prompt.id,consent:true}
        const recallFor=(id,changes={})=>recallCoachCourseCheckpoint(config,actor(id),{...request,...changes})
        await assert.rejects(()=>recallFor(A),{code:'MY_COACH_DRAFT_CONFLICT'})
        await assert.rejects(()=>recallFor(B,{revision:request.revision-1}),{code:'MY_COACH_DRAFT_CONFLICT'})
        await assert.rejects(()=>recallFor(B,{promptId:'prompt:1:1'}),{code:'MY_COACH_DRAFT_CONFLICT'})
        await assert.rejects(()=>recallFor(B,{fieldId:'resources'}),{code:'MY_COACH_DRAFT_INVALID'})
        assert.deepEqual(await recallFor(B),{status:'ok',item:{value:quote,sessionEndedAt:protocol.completedAt,
          valueSource:'reviewed_coaching_protocol'}})
        const unchanged=(await as(B,d=>d.query('select revision,payload_ciphertext from app_private.my_coach_protocol_drafts where account_id=$1 and protocol_id=$2',[B,current]))).rows[0]
        assert.deepEqual(unchanged,{revision:draft.revision,payload_ciphertext:draftCipher})
        const original=await exportFor(B)
        assert.equal(original.exportStatus,'ok')
        assert.deepEqual(original.items.map(item=>item.value),[quote])
        const {readApprovedCoachReviewedFields}
          =await import('../lib/app/my-coach-reviewed-field-consent.js')
        const {readMyCoachStagedMemory}=await import('../lib/app/my-coach-staged-memory.js')
        const {createStagedCoachModelContextLoader}=await import('../lib/app/my-coach-model-memory.js')
        const {issueCoachContextSession}=await import('../lib/app/coach-context-session.js')
        const {issueCoachMemoryTicket}=await import('../lib/coaching/coach-staged-memory-ticket.mjs')
        const {projectCoachReviewedFields}=await import('../lib/coaching/coach-preconsulting.mjs')
        const env={HH_COACH_REVIEWED_FIELD_GRANTS_ENABLED:'true',HH_COACH_CONTEXT_ENABLED:'true',
          HH_CLIENT_MEMORY_ENABLED:'true',HH_COACH_MEMORY_SELECTION_ENABLED:'true',
          HH_COACHING_GROQ_ENABLED:'true',HH_COACHING_GROQ_ZDR_CONFIRMED:'true',
          HH_COACHING_GROQ_FREE_TIER_CONFIRMED:'true',HH_FIRST_VIDEO_GROQ_API_KEY:'gsk_'+ 'synthetic-fixture'.repeat(2),
          HH_COACH_CONTEXT_GROQ_POLICY:'synthetic-v1',HH_COACH_CONTEXT_GROQ_NOTICE_EN:'Fixture',
          HH_COACH_CONTEXT_GROQ_NOTICE_RU:'Fixture',HH_COACH_CONTEXT_GROQ_NOTICE_ES:'Fixture'}
        const contextSessionToken=issueCoachContextSession(config,actor(B)).token
        const preview=()=>readMyCoachStagedMemory(config,actor(B),{stage:'identity',provider:'groq',
          consent:{sessionAccepted:true,priorSessions:true,providerSharing:true}},env)
        const identity=await preview()
        const {stageToken}=identity
        const projection=projectCoachReviewedFields(protocol)
        const packetScope={contextSessionToken,stageToken,projection}
        const allow={stage:'reviewed_fields',provider:'groq',decision:'grant',confirmed:true,contextSessionToken,stageToken,
          reviewProof:identity.reviewedFieldProof}
        assert.match(allow.reviewProof,/^[a-f0-9]{64}$/)
        const grantFor=(body=allow)=>readMyCoachStagedMemory(config,actor(B),body,env)
        const fieldsFor=(id=B,body=packetScope,policy=env)=>readApprovedCoachReviewedFields(config,actor(id),body,policy)
        const modelFor=token=>createStagedCoachModelContextLoader(config,actor(B),{
          locale:'ru',personaId:'mira',openingPrior:{name:'Андрей',topic:'Работа'},allowOpeningPrior:true,
          openingHistory:['да','да, верно','Продолжим прошлую','challenge','волнуюсь','да'],
          memoryStageToken:token,contextSessionToken,memorySharePrior:true,memoryShareReviewedFields:true,
        },env)
        let loadModel=modelFor(stageToken)
        const refresh=async()=>{
          const next=await preview()
          assert.match(next.stageToken.split('.')[2],/^r[0-9]+$/)
          packetScope.stageToken=allow.stageToken=next.stageToken
          allow.reviewProof=next.reviewedFieldProof
          loadModel=modelFor(next.stageToken)
        }
        assert.equal(identity.prior.previous[0].clientConclusions,'I plan to spend time outside.')
        assert.doesNotMatch(JSON.stringify(await loadModel('groq',{})),/time outside/)
        assert.deepEqual(await fieldsFor(),[])
        assert.doesNotMatch(JSON.stringify(await loadModel('groq',{voiceTurn:false})),/quiet walk/)
        await assert.rejects(()=>grantFor(),{code:'MY_COACH_MEMORY_GRANT_REQUIRED'})
        await as(B,d=>d.query('update app_private.client_ai_memory_settings set third_party_inference_enabled=true,revision=revision+1 where account_id=$1',[B]))
        await assert.rejects(()=>grantFor(),{code:'MY_COACH_MEMORY_GRANT_REQUIRED'})
        await refresh()
        await assert.rejects(()=>grantFor({...allow,reviewProof:'f'.repeat(64)}),{code:'MY_COACH_MEMORY_REVIEW_STALE'})
        assert.equal((await grantFor()).granted,true)
        assert.ok((await fieldsFor())[0].text.includes(quote))
        assert.match(JSON.stringify(await loadModel('groq',{voiceTurn:false})),/quiet walk/)
        assert.doesNotMatch(JSON.stringify(await loadModel('groq',{voiceTurn:true})),/quiet walk/)
        assert.equal(await loadModel('openrouter',{voiceTurn:false}),null)
        const otherStageToken=issueCoachMemoryTicket({accountId:B,provider:'groq',secret:config.encryptionKey,priorSessions:true})
        assert.deepEqual(await fieldsFor(B,{...packetScope,stageToken:otherStageToken}),[])
        assert.deepEqual(await fieldsFor(A),[])
        assert.deepEqual(await fieldsFor(B,{...packetScope,contextSessionToken:issueCoachContextSession(config,actor(B)).token}),[])
        assert.deepEqual(await fieldsFor(B,packetScope,{...env,HH_COACH_CONTEXT_GROQ_POLICY:'synthetic-v2'}),[])
        assert.deepEqual(await fieldsFor(B,{...packetScope,projection:{...projection,
          fields:projection.fields.map(field=>({...field,revision:field.revision+1}))}}),[])
        assert.equal((await as(A,d=>d.query("select * from app_private.context_cloud_grants where category='reviewed_protocol_fields'"))).rowCount,0)
        const ledger=(await as(B,d=>d.query("select * from app_private.context_cloud_grants where category='reviewed_protocol_fields'"))).rows
        assert.equal(ledger.length,1)
        assert.doesNotMatch(JSON.stringify(ledger),/quiet walk/)
        // A provider opt-out immediately withdraws the ordinary archive,
        // while the owner can still inspect it. Re-enabling requires a fresh ticket.
        const formerReader=loadModel
        assert.match(JSON.stringify(await formerReader('groq',{})),/time outside/)
        await as(B,d=>d.query('update app_private.client_ai_memory_settings set third_party_inference_enabled=false,revision=revision+1 where account_id=$1',[B]))
        assert.deepEqual(await fieldsFor(),[])
        assert.doesNotMatch(JSON.stringify(await formerReader('groq',{})),/time outside|quiet walk/)
        assert.equal((await preview()).prior.previous[0].clientConclusions,'I plan to spend time outside.')
        await as(B,d=>d.query('update app_private.client_ai_memory_settings set third_party_inference_enabled=true,revision=revision+1 where account_id=$1',[B]))
        assert.doesNotMatch(JSON.stringify(await formerReader('groq',{})),/time outside|quiet walk/)
        await assert.rejects(()=>grantFor(),{code:'MY_COACH_MEMORY_GRANT_REQUIRED'})
        await refresh()
        await grantFor()
        assert.ok((await fieldsFor()).length)
        await grantFor({stage:'reviewed_fields',provider:'groq',decision:'revoke',contextSessionToken})
        assert.deepEqual(await fieldsFor(),[])
        await grantFor()
        await manageMyCoachMemorySelection(config,actor(B),{action:'correct',confirmed:true,operationId:op(101),
          id:refB,expectedRevision:0,value:'Walking after lunch works for me.'})
        assert.deepEqual(await fieldsFor(),[])
        assert.doesNotMatch(JSON.stringify(await loadModel('groq',{})),/time outside|quiet walk|Walking after lunch/)
        assert.deepEqual((await preview()).prior.previous,[])
        const accountMemory=await as(B,d=>exportOwnerSelectedMemory(d,config,actor(B)))
        assert.equal(accountMemory.exportStatus,'ok')
        assert.deepEqual(accountMemory.items.map(item=>[item.value,item.valueSource,item.revision,item.source.protocolId,item.source.fieldRevision]),
          [['Walking after lunch works for me.','owner_correction',1,protocolB,1]])
        assert.doesNotMatch(JSON.stringify(accountMemory),/value_ciphertext|source_hash|request_hash|operation_id|encryptionKey|before the meeting/)
        const otherAccountMemory=await as(A,d=>exportOwnerSelectedMemory(d,config,actor(A)))
        assert.equal(otherAccountMemory.exportStatus,'empty')
        assert.doesNotMatch(JSON.stringify(otherAccountMemory),/Walking after lunch/)
        const corrected=await exportFor(B)
        assert.equal(corrected.exportStatus,'ok')
        assert.equal((await recallFor(B)).item.value,'Walking after lunch works for me.')
        assert.deepEqual(corrected.items.map(item=>[item.value,item.valueSource]),
          [['Walking after lunch works for me.','owner_correction']])
        assert.doesNotMatch(JSON.stringify(corrected),/ciphertext|81000000|82000000|before the meeting/)
        await as(B,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=false where account_id=$1',[B]))
        const deniedAccountExport=await as(B,d=>exportOwnerSelectedMemory(d,config,actor(B)))
        assert.equal(deniedAccountExport.exportStatus,'empty');assert.deepEqual(deniedAccountExport.items,[])
        const denied=await exportFor(B)
        assert.equal(denied.exportStatus,'not_authorized')
        assert.deepEqual(await recallFor(B),{status:'not_authorized',item:null})
        assert.deepEqual(denied.items,[])
        const {saveMyCoachProtocol,deleteMyCoachProtocol}=await import('../lib/app/personal-coaching.js')
        const memoryEnv=['HH_COACH_MEMORY_SELECTION_ENABLED','HH_CLIENT_MEMORY_ENABLED']
        const before=memoryEnv.map(key=>process.env[key])
        for(const key of memoryEnv)process.env[key]='true'
        try {
          const permissions=await manageMyCoachMemorySelection(config,actor(A),{action:'permissions'})
          assert.equal(permissions.allowed,true)
          const reviewed=id=>({...protocol,id,personaId:'mira',startedAt:'2026-11-22T09:00:00.000Z',
            turnLayout:'chronological',turns:[...protocol.turns,{role:'assistant',content:'Thank you.',mode:'offline'}]})
          const selected='81000000-0000-4000-8000-000000000021'
          const input={consent:true,protocol:reviewed(selected),expectedMemorySettingsRevision:permissions.settingsRevision}
          const parallel=await Promise.all([saveMyCoachProtocol(config,actor(A),input),saveMyCoachProtocol(config,actor(A),input)])
          assert.deepEqual(parallel.map(r=>r.memorySelection.status).sort(),['already_saved','saved'])
          assert.deepEqual(parallel.map(r=>r.memorySelection.selected).sort(),[0,1])
          assert.deepEqual((await exportFor(A)).items.map(item=>item.value),[quote])
          const stale='81000000-0000-4000-8000-000000000022'
          const staleResult=await saveMyCoachProtocol(config,actor(A),{...input,protocol:reviewed(stale),
            expectedMemorySettingsRevision:permissions.settingsRevision+1})
          assert.deepEqual(staleResult.memorySelection,{status:'stale_consent',selected:0})
          const plain='81000000-0000-4000-8000-000000000023'
          const plainResult=await saveMyCoachProtocol(config,actor(A),{consent:true,protocol:reviewed(plain)})
          assert.equal(plainResult.saved,true)
          assert.equal(Object.hasOwn(plainResult,'memorySelection'),false)
          const unavailable='81000000-0000-4000-8000-000000000024'
          await db.query("alter table app_private.client_ai_memory_protocol_refs add constraint isolated_write_failure check (protocol_id<>'81000000-0000-4000-8000-000000000024')")
          const errorResult=await saveMyCoachProtocol(config,actor(A),{...input,protocol:reviewed(unavailable)})
          assert.deepEqual(errorResult.memorySelection,{status:'unavailable',selected:0})
          const records=await as(A,d=>d.query('select protocol_id from app_private.my_coach_protocol_records where protocol_id=any($1::uuid[])',
            [[selected,stale,plain,unavailable]]))
          assert.equal(records.rowCount,4)
          assert.deepEqual((await as(A,d=>d.query('select protocol_id from app_private.client_ai_memory_protocol_refs'))).rows,[{protocol_id:selected}])
          assert.equal((await as(B,d=>d.query('select protocol_id from app_private.client_ai_memory_protocol_refs where protocol_id=$1',[selected]))).rowCount,0)
          await as(A,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=false where account_id=$1',[A]))
          await as(A,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=true where account_id=$1',[A]))
          const otherPermissions=await manageMyCoachMemorySelection(config,actor(A),{action:'permissions'})
          const retry=await saveMyCoachProtocol(config,actor(A),{...input,expectedMemorySettingsRevision:otherPermissions.settingsRevision})
          assert.deepEqual(retry.memorySelection,{status:'already_saved',selected:0})
          assert.equal((await exportFor(A)).exportStatus,'empty')

          // Resume an owner-approved import over more than 100 distinct encrypted sources.
          await db.query('alter table app_private.client_ai_memory_protocol_refs drop constraint isolated_write_failure')
          const history=Array.from({length:111},(_,i)=>'83000000-0000-4000-8000-'+String(i+1).padStart(12,'0'))
          const snapshots=history.map((id,i)=>seal(i===110?{...reviewed(id),courseSessionId:undefined,courseFieldReview:undefined}:reviewed(id),
            {accountId:A,recordId:id,field:'my_coach.protocol'},config))
          await as(A,d=>d.query(
            'insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext,saved_at) '+
            'select $1,u.id,u.cipher,$4::timestamptz from unnest($2::uuid[],$3::text[]) u(id,cipher)',
            [A,history,snapshots,'2026-11-21T10:00:00.123456Z']))
          const importRequest=(body,id=A)=>manageMyCoachMemorySelection(config,actor(id),body)
          const start={action:'backfill-start',confirmed:true,expectedSettingsRevision:otherPermissions.settingsRevision}
          assert.equal((await importRequest({...start,expectedSettingsRevision:start.expectedSettingsRevision+1})).status,'stale_consent')
          const started=await importRequest(start)
          assert.equal(started.status,'ready')
          assert.equal(started.scanned,0)
          const initialPage={action:'backfill-page',cursor:started.nextCursor}
          await as(B,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=true where account_id=$1',[B]))
          await assert.rejects(()=>importRequest(initialPage,B),{code:'MY_COACH_MEMORY_SELECTION_INVALID'})
          await assert.rejects(()=>importRequest({...initialPage,cursor:'tampered'}),{code:'MY_COACH_MEMORY_SELECTION_INVALID'})
          const first=await importRequest(initialPage)
          assert.equal(first.status,'partial')
          assert.ok(first.nextCursor)
          assert.ok(first.selected>0&&first.scanned<=6)
          const replay=await importRequest(initialPage)
          assert.equal(replay.selected,0)
          assert.equal(replay.scanned,first.scanned)
          const newer='83000000-0000-4000-8000-000000000201'
          await saveMyCoachProtocol(config,actor(A),{consent:true,protocol:reviewed(newer)})
          await deleteMyCoachProtocol(config,actor(A),{id:history[0],confirmed:true})
          let page=first, pages=1
          while(page.nextCursor&&pages<24){
            page=await importRequest({action:'backfill-page',cursor:page.nextCursor})
            assert.ok(page.scanned<=6)
            pages++
          }
          assert.ok(pages>17)
          assert.equal(page.status,'partial') // One historical row is untyped.
          assert.equal(page.nextCursor,null)
          const picked=await as(A,d=>d.query('select protocol_id,status from app_private.client_ai_memory_protocol_refs where protocol_id=any($1::uuid[])',
            [[...history,newer,selected]]))
          assert.equal(picked.rows.filter(r=>r.status==='active').length,109)
          assert.equal(picked.rows.find(r=>r.protocol_id===selected)?.status,'blocked')
          assert.ok(picked.rows.every(r=>![newer,history[0],history.at(-1)].includes(r.protocol_id)))
          const stillSaved=await as(A,d=>d.query('select protocol_ciphertext,saved_at::text from app_private.my_coach_protocol_records where protocol_id=$1',[history[1]]))
          assert.equal(stillSaved.rows[0].protocol_ciphertext,snapshots[1])
          assert.match(stillSaved.rows[0].saved_at,/\.123456/)
          const extra=Array.from({length:50},(_,i)=>'85000000-0000-4000-8000-'+String(i+1).padStart(12,'0'))
          const extraCipher=extra.map(id=>seal(reviewed(id),{accountId:A,recordId:id,field:'my_coach.protocol'},config))
          await as(A,d=>d.query('insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) '+
            'select $1,u.id,u.cipher from unnest($2::uuid[],$3::text[]) u(id,cipher)',[A,extra,extraCipher]))
          let limited=await importRequest(start)
          for(let i=0;i<12&&limited.status!=='limit'&&limited.nextCursor;i++)
            limited=await importRequest({action:'backfill-page',cursor:limited.nextCursor})
          assert.equal(limited.status,'limit')
          const activeCount=async()=>Number((await as(A,d=>d.query(
            "select count(*) as n from app_private.client_ai_memory_protocol_refs where status='active'"))).rows[0].n)
          assert.equal(await activeCount(),150)
          const waiting={action:'backfill-page',cursor:limited.nextCursor}
          assert.equal((await importRequest(waiting)).selected,0)
          const oldRef=(await as(A,d=>d.query('select id,revision from app_private.client_ai_memory_protocol_refs where protocol_id=$1',[history[1]]))).rows[0]
          await importRequest({action:'forget',id:oldRef.id,expectedRevision:oldRef.revision,confirmed:true,operationId:op(188)})
          assert.equal((await importRequest(waiting)).selected,1)
          assert.equal(await activeCount(),150)

          const {updateClientMemoryConsent}=await import('../lib/app/client-memory-store.js')
          const revoked=await updateClientMemoryConsent(config,actor(A),{operationId:op(190),
            expectedRevision:start.expectedSettingsRevision,values:{sensitive_enabled:false}})
          assert.equal((await importRequest(initialPage)).status,'not_authorized')
          await updateClientMemoryConsent(config,actor(A),{operationId:op(191),
            expectedRevision:revoked.settings.revision,values:{sensitive_enabled:true}})
          assert.equal((await importRequest(initialPage)).status,'stale_consent')
          assert.equal((await exportFor(A)).exportStatus,'empty')
        } finally {
          memoryEnv.forEach((key,i)=>{if(before[i]===undefined)delete process.env[key];else process.env[key]=before[i]})
        }
      } finally { await closeDatabase() }
      await as(B,d=>d.query("delete from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2",[B,protocolB]))
      assert.equal((await as(B,d=>d.query("select * from app_private.client_ai_memory_protocol_ref_versions where ref_id=$1",[refB]))).rowCount,0)
      const pmeRls=await db.query("select relrowsecurity,relforcerowsecurity from pg_class where oid in ('app_private.client_ai_memory_protocol_refs'::regclass,'app_private.client_ai_memory_protocol_ref_ops'::regclass,'app_private.client_ai_memory_protocol_ref_versions'::regclass)")
      assert.equal(pmeRls.rowCount,3);assert.ok(pmeRls.rows.every(row=>row.relrowsecurity&&row.relforcerowsecurity))

      // Re-enabling sharing and then deleting settings must revoke every live grant.
      await as(A,db=>db.query(`update app_private.client_ai_memory_settings
        set memory_enabled=true,master_sharing_enabled=true where account_id=$1`,[A]))
      await as(A,db=>db.query(`insert into app_private.client_ai_memory_shares
        (id,account_id,memory_item_id,consultation_request_id,practitioner_account_id,
          scope,consent_version,operation_id,expires_at)
        values('40000000-0000-4000-8000-000000000003',$1,$2,$3,$4,
          'view_one_item','client-ai-share-v2',$5,now()+interval '7 days')`,
        [A,REC,REQ,M1,op(6)]))
      await as(A,db=>db.query('delete from app_private.client_ai_memory_settings where account_id=$1',[A]))
      const deletedSettingsShare=await as(A,db=>db.query(
        "select revoked_at from app_private.client_ai_memory_shares where id='40000000-0000-4000-8000-000000000003'"))
      assert.ok(deletedSettingsShare.rows[0].revoked_at)

      // Neither anon nor authenticated can directly read these private tables.
      for(const role of ['anon','authenticated']){
        await db.query('begin')
        try{
          await db.query(`set local role ${role}`)
          await assert.rejects(()=>db.query('select * from app_private.client_ai_memory_items'))
        }finally{await db.query('rollback')}
      }
      await db.query(await readFile(new URL('../supabase/migrations/20261130183359_protocol_template_registry.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../supabase/migrations/20261201000001_protocol_template_run_bindings.sql',import.meta.url),'utf8'))
      const {seedProtocolTemplates}=await import('../lib/coaching/protocol-template-seed.mjs')
      await seedProtocolTemplates(db)
      await t.test('Mini independent private session safety with the Free Live provider boundary',async()=>{
        const {verifyAntiStressMiniLive}=await import('./helpers/anti-stress-mini-live-postgres.mjs')
        await verifyAntiStressMiniLive(db,url)
      })
      await t.test('exhausted Gemini Live Free minutes never block text or meter private Express',async()=>{
        const {verifyCoachFreeLiveExclusions}=await import('./helpers/coach-free-live-exclusions-postgres.mjs')
        await verifyCoachFreeLiveExclusions(db,url)
      })
      await t.test('verified unbilled Free pilot shares one daily audio allowance and preserves ambiguous holds',async()=>{
        const {verifyAcquaintanceFreeAllowance}=await import('./helpers/acquaintance-free-allowance-postgres.mjs')
        await verifyAcquaintanceFreeAllowance(db,url)
      })
      await t.test('Clarity 420/780 restores the pinned encrypted transcript and pending question in a fresh owner session',async()=>{
        const {verifyClarityRecovery}=await import('./helpers/clarity-recovery-postgres.mjs')
        await verifyClarityRecovery(db,url,A,B)
      })
      await t.test('ordinary thematic sessions retain one server clock across devices, pauses, review and legacy recovery',async()=>{
        const {verifyCoachDraftClock}=await import('./helpers/coach-draft-clock-postgres.mjs')
        await verifyCoachDraftClock(db,url,A,B)
      })
      await t.test('three coaches share one confirmed protocol across reconnect, consent withdrawal and deletion', async child => {
        const {verifyAcquaintance}=await import('./helpers/acquaintance-postgres.mjs')
        await verifyAcquaintance(child,db,url)
      })
      await t.test('a verified Wave checkpoint is encrypted, exact, and resumable only by its owner', async () => {
        await db.query("do $$ begin if not exists(select 1 from pg_roles where rolname='hh_crm_backend') then create role hh_crm_backend nologin; end if; end $$")
        await db.query(await readFile(new URL('../supabase/migrations/20261107075500_hh_agent_chat_history_opt_in_v1.sql',import.meta.url),'utf8'))
        const store=await import('../lib/holistic-support/agent-chat-history-store.js')
        const wave=await import('../lib/holistic-support/wave-session-recovery.mjs')
        const config={databaseUrl:url,test:true,encryptionKey:randomBytes(32),encryptionKeyId:'synthetic'}
        const actor={id:A,claims:{sub:A,session_id:op(801)}}
        const other={id:B,claims:{sub:B,session_id:op(802)}}
        await store.setOwnChatHistoryConsent(config,actor,true)
        await store.setOwnChatHistoryConsent(config,other,true)
        const pair={user:'Synthetic private statement.',assistant:'What feels different today?'}
        const lane='friend',scope={lane,sessionId:op(803)},turnId=op(804)
        const consentRevision=await store.readOwnChatHistoryConsentRevision(config,actor)
        const context={key:config.encryptionKey,actor,now:Date.now(),consentRevision}
        const permission=wave.prepareWaveRecovery(scope,{consent:true,consentRevision,items:[]},context)
        const start=wave.confirmWaveRecovery(scope,{consent:true,consentRevision,items:[]},'start',permission.challenge,context)
        const grant=wave.requireWaveRecovery(lane,start.proof,context)
        const options={waveReceipt:wave.issueWaveArchiveReceipt(grant,turnId,pair,context)}
        const append=(owner=actor,answer=pair.assistant)=>store.appendOwnChatHistory(config,owner,turnId,pair.user,answer,options)
        await assert.rejects(append(other),{status:409})
        await assert.rejects(append(actor,'Changed answer'),{status:409})
        await append()
        await append()
        const latest=await store.readOwnChatHistory(config,actor,{includeConsentRevision:true})
        assert.equal(latest.items.length,1)
        assert.deepEqual(latest.items[0].wave,{lane,protocolId:scope.sessionId,mode:'start',choiceAt:context.now})
        assert.equal((await store.readOwnChatHistory(config,actor)).items[0].wave,undefined)
        assert.deepEqual((await store.readOwnChatHistory(config,other)).items,[])
        const ciphertext=(await db.query('select payload_ciphertext from app_private.agent_chat_history_pairs where account_id=$1',[A])).rows[0].payload_ciphertext
        assert.ok(!ciphertext.includes(pair.user)&&!ciphertext.includes(scope.sessionId))
        const reloadScope={lane,sessionId:op(805)}
        const reloaded=wave.prepareWaveRecovery(reloadScope,latest,context)
        const continued=wave.confirmWaveRecovery(reloadScope,latest,'continue',reloaded.challenge,context)
        assert.equal(wave.requireWaveRecovery(lane,continued.proof,context).protocolId,scope.sessionId)
        assert.equal(continued.history.at(-1).text,pair.assistant)
        const goalCheckpoint={stage:4,topic:'money',asked:'0001000'}
        const preferences={noAdvice:true,noQuestions:true}
        const goalGrant={lane:'goal',protocolId:op(806),mode:'start',choiceAt:context.now,goalCheckpoint,preferences}
        const goalTurn=op(807),goalPair={user:'This approach is manageable.',assistant:'What is the first action?'}
        const goalReceipt=wave.issueWaveArchiveReceipt(goalGrant,goalTurn,goalPair,context)
        await store.appendOwnChatHistory(config,actor,goalTurn,goalPair.user,goalPair.assistant,{waveReceipt:goalReceipt})
        const goalArchive=await store.readOwnChatHistory(config,actor,{includeConsentRevision:true})
        const requestedGoal={lane:'goal',sessionId:op(808)}
        const goalPreview=wave.prepareWaveRecovery(requestedGoal,goalArchive,context)
        assert.deepEqual(goalPreview.goalCheckpoint,goalCheckpoint)
        const goalResume=wave.confirmWaveRecovery(requestedGoal,goalArchive,'continue',goalPreview.challenge,context)
        assert.deepEqual(wave.requireWaveRecovery('goal',goalResume.proof,context).goalCheckpoint,goalCheckpoint)
        assert.deepEqual(wave.requireWaveRecovery('goal',goalResume.proof,context).preferences,preferences)
        await store.setOwnChatHistoryConsent(config,actor,false)
        await store.setOwnChatHistoryConsent(config,actor,true)
        await assert.rejects(append(),{status:409})
        assert.deepEqual((await store.readOwnChatHistory(config,actor)).items,[])
      })
    }finally { await db.end() }
  })
}

// Pure/adapter tests also run without the isolated PostgreSQL service.
test('protocol memory barriers suppress changed sources, reject partial schemas and do not substitute older sessions',async()=>{
 const {memoryCorrectionNoteId,readProtocolMemoryBarriers,selectProtocolMemoryArchive}=await import('../lib/personal-coaching/protocol-memory-barrier.mjs')
 const newer={id:A,completedAt:'2026-11-29T00:00:00Z'},older={id:B,completedAt:'2026-11-28T00:00:00Z'}
 const owner={id:M1}
 let calls=[]
 const db={query:async(sql,args)=>{calls.push({sql,args});return {rows:calls.length===1?[{notes:true,receipts:true,refs:true}]:[{protocol_id:A,blocked:true},{protocol_id:B,blocked:false}]}}}
 const map=await readProtocolMemoryBarriers(db,owner,[A,B])
 assert.equal(calls[1].args[0],M1);assert.deepEqual(calls[1].args[1],[A,B]);assert.equal(calls[1].args[2][0],memoryCorrectionNoteId(A));assert.match(calls[1].sql,/operation='delete'/)
 assert.deepEqual(selectProtocolMemoryArchive([newer,older],older,map),{protocols:[],foundation:null})
 assert.deepEqual(selectProtocolMemoryArchive([newer,older],older,new Map([[A,false],[B,true]])),{protocols:[newer],foundation:null})
 const partial=await readProtocolMemoryBarriers({query:async()=>({rows:[{notes:true,receipts:false,refs:true}]})},owner,[A,B]);assert.deepEqual([...partial.values()],[true,true])
 assert.equal(memoryCorrectionNoteId(A),memoryCorrectionNoteId(A.toUpperCase()))
 const digest=createHashForTest(A);assert.equal(memoryCorrectionNoteId(A),digest)
})
function createHashForTest(id){const bytes=createHash('sha256').update('hh:protocol-correction:v1:'+id).digest().subarray(0,16);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const hex=bytes.toString('hex');return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5')}
