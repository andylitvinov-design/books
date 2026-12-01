// SECURITY CRITICAL: this test may apply DDL ONLY in the explicitly isolated
// and disposable CI Postgres database; NEVER in a Vercel or production process.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'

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
          display_name text,updated_at timestamptz default now());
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
      // Real SQL executes BEGIN/COMMIT. This test owns its disposable DB.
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
      await db.query(await readFile(new URL('../supabase/migrations/20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql',import.meta.url),'utf8'))
      await db.query(await readFile(new URL('../docs/coaching/PERSONAL_MEMORY_PROTOCOL_REFS_DRAFT.sql',import.meta.url),'utf8'))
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
      for(const [owner,protocol] of [[A,protocolA],[B,protocolB]])await as(owner,d=>d.query(
        'insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[owner,protocol,'synthetic-ciphertext']))
      const insertRef=(owner,ref,protocol)=>as(owner,d=>d.query(
        "insert into app_private.client_ai_memory_protocol_refs(account_id,id,protocol_id,field_id,field_revision,turn_index,source_hash) values($1,$2,$3,'resources',1,0,$4)",[owner,ref,protocol,fingerprint]))
      await insertRef(A,refA,protocolA)
      await insertRef(B,refB,protocolB)
      await assert.rejects(()=>insertRef(B,'82000000-0000-4000-8000-000000000003',protocolA))
      await assert.rejects(()=>insertRef(A,'82000000-0000-4000-8000-000000000004',protocolA))
      assert.equal((await as(B,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_refs where account_id=$1',[A]))).rows[0].n,0)
      assert.equal((await as(B,d=>d.query("update app_private.client_ai_memory_protocol_refs set status='blocked',source_hash=null,revision=revision+1 where account_id=$1 and id=$2",[A,refA]))).rowCount,0)
      await as(A,d=>d.query("insert into app_private.client_ai_memory_protocol_ref_ops(account_id,operation_id,action,request_hash,ref_id) values($1,$2,'save',$3,$4)",[A,op(99),fingerprint,refA]))
      assert.equal((await as(B,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_ref_ops'))).rows[0].n,0)
      await as(A,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=false where account_id=$1',[A]))
      assert.deepEqual((await as(A,d=>d.query('select status,revision,source_hash from app_private.client_ai_memory_protocol_refs where id=$1',[refA]))).rows[0],
        {status:'blocked',revision:1,source_hash:null})
      assert.equal((await as(B,d=>d.query('select status from app_private.client_ai_memory_protocol_refs where id=$1',[refB]))).rows[0].status,'active')
      await as(A,d=>d.query('update app_private.client_ai_memory_settings set sensitive_enabled=true where account_id=$1',[A]))
      assert.equal((await as(A,d=>d.query('select status from app_private.client_ai_memory_protocol_refs where id=$1',[refA]))).rows[0].status,'blocked')
      await assert.rejects(()=>as(A,d=>d.query("update app_private.client_ai_memory_protocol_refs set status='active',source_hash=$2,revision=revision+1 where id=$1",[refA,fingerprint])))
      await as(A,d=>d.query('delete from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[A,protocolA]))
      assert.equal((await as(A,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_refs'))).rows[0].n,0)
      assert.equal((await as(A,d=>d.query('select count(*)::int n from app_private.client_ai_memory_protocol_ref_ops'))).rows[0].n,1)
      const pmeRls=await db.query("select relrowsecurity,relforcerowsecurity from pg_class where oid in ('app_private.client_ai_memory_protocol_refs'::regclass,'app_private.client_ai_memory_protocol_ref_ops'::regclass)")
      assert.equal(pmeRls.rowCount,2);assert.ok(pmeRls.rows.every(row=>row.relrowsecurity&&row.relforcerowsecurity))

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
