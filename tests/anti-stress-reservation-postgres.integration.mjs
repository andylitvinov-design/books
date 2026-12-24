import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import pg from 'pg'
import { reserveAntiStressRunCredentialInTransaction, retireAntiStressCredentialInTransaction, prepareOwnedAntiStressRecoveryInTransaction, confirmOwnedAntiStressRecoveryInTransaction } from '../lib/app/anti-stress-runs.js'
import { readClientMemoryConsent } from '../lib/app/client-memory-store.js'
import { requireAntiStressRecovery } from '../lib/app/anti-stress-session-recovery.js'
import { seal } from '../lib/app/crypto.js'
import { resolveProtocolTemplate, writeProtocolStudio } from '../lib/app/protocol-template-registry.js'
import { antiStressBatchReviewEcho, antiStressObservedBatch } from '../lib/coaching/anti-stress-observed-review.mjs'
import { advanceAntiStressRun, appendAntiStressObservation } from '../lib/coaching/anti-stress-runs.mjs'
import { seedProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'

const connectionString = process.env.HH_ANTI_STRESS_RESERVATION_TEST_URL
const sessionId = 'anti_stress_ground'
const config = { encryptionKey: Buffer.alloc(32, 5), encryptionKeyId: 'synthetic' }

async function bootstrap(db) {
  for (const role of ['anon', 'authenticated', 'hh_app_backend']) {
    if (!(await db.query('select 1 from pg_roles where rolname=$1', [role])).rowCount) {
      await db.query('create role ' + role + ' nologin nobypassrls')
    }
  }
  assert.equal((await db.query("select rolsuper or rolbypassrls as unsafe from pg_roles where rolname='hh_app_backend'")).rows[0].unsafe, false)
  await db.query(`create schema auth; create schema app; create schema app_private;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table app.accounts(id uuid primary key, status text not null, onboarding_state text not null, timezone text not null);
    create table app_private.my_coach_protocol_records(account_id uuid,protocol_id uuid, primary key(account_id,protocol_id));
    create function app_private.account_active() returns boolean language sql stable as
      $$ select exists(select 1 from app.accounts where id=auth.uid() and status='active') $$;
    create function app_private.session_active() returns boolean language sql stable as $$ select app_private.account_active() $$;
    grant usage on schema auth,app,app_private to hh_app_backend;
    grant select,update on app.accounts to hh_app_backend;`)
  for (const file of [
    '20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql',
    '20261130161515_hh_coaching_shared_free_allowance.sql',
    '20261130162459_hh_anti_stress_shared_credential_storage.sql',
    '20261130183359_protocol_template_registry.sql',
  ]) {
    await db.query(await readFile(new URL('../supabase/migrations/' + file, import.meta.url), 'utf8'))
  }
  await seedProtocolTemplates(db)
  // Existing memory consent reader, scoped to a minimal isolated owner table.
  // No private provider or production flag is changed by this rehearsal.
  await db.query(`create table app_private.client_ai_memory_settings(
    account_id uuid primary key references app.accounts(id),revision bigint not null default 0,
    memory_enabled boolean not null default false,sensitive_enabled boolean not null default false,
    chat_history_enabled boolean not null default false,master_sharing_enabled boolean not null default false,
    reminders_enabled boolean not null default false,third_party_inference_enabled boolean not null default false);
    alter table app_private.client_ai_memory_settings enable row level security;
    alter table app_private.client_ai_memory_settings force row level security;
    create policy owner_consent on app_private.client_ai_memory_settings for all to hh_app_backend
      using(account_id=auth.uid() and app_private.session_active()) with check(account_id=auth.uid() and app_private.session_active());
    grant select,insert,update on app_private.client_ai_memory_settings to hh_app_backend;`)
}

function pausedReview(reservation) {
  // Advance the synthetic fixture from an earlier observed connection, avoiding wall-clock sleeps.
  const atMs = reservation.now - 30000
  const run = { ...reservation.run, createdAt: atMs }
  const template = run.protocolTemplates[0]
  const protocolId = run.protocolIds[0]
  const binding = { courseRunId: run.id, sessionId, protocolId, day: 1, coachId: 'mira',
    scenarioVersion: template.schemaVersion, connectionId: reservation.leaseId, segmentId: randomUUID() }
  const started = advanceAntiStressRun(run, { ...binding, type: 'begin', expectedRevision: 0, atMs,
    consent: { kind: 'explicit_client_session_consent', decision: 'start', protocolId,
      connectionId: binding.connectionId, coachId: binding.coachId, atMs, turnId: 'consent:test' } })
  const fields = ['name', 'context'].map(id => template.fields.find(field => field.id === id))
  const answers = ['My name is Robin', 'Work has been busy']
  const echo = antiStressBatchReviewEcho(fields.map((field, i) => ({ label: field.label.en, quote: answers[i] })))
  const turns = [['coach', fields[0].question.en], ['client', answers.join('. ')], ['coach', echo], ['client', 'Yes']]
  let log = null
  for (const [i, [role, text]] of turns.entries()) {
    log = appendAntiStressObservation(started, sessionId, protocolId, log, { ...binding, kind: 'turn',
      proof: 'server_observed_final_turn', role, text, expectedRevision: i, eventId: 'evt:' + i, turnId: 'turn:' + i, atMs })
  }
  const batch = antiStressObservedBatch({ sessionId, scenarioVersion: template.schemaVersion, template, turns: log.turns, decision: true })
  log = appendAntiStressObservation(started, sessionId, protocolId, log, { ...batch, expectedRevision: 4, eventId: 'review:batch' })
  assert.deepEqual(log.rows.map(row => row.value), answers)
  const observed = advanceAntiStressRun(started, { ...binding, type: 'observe', evidence: 'server_observed_connected',
    atMs: atMs + 12000, expectedRevision: started.clock.revision })
  const paused = advanceAntiStressRun(observed, { ...binding, type: 'pause', evidence: 'server_observed_stop',
    atMs: atMs + 12000, expectedRevision: observed.clock.revision })
  return { paused, log, ledger: { courseRunId: run.id, sessionId, protocolId, scenarioVersion: template.schemaVersion,
    revision: log.revision, rows: log.rows, pendingFieldIds: [] } }
}

test('Private Therapy preserves its900-second clock and reviewed protocol independently of exhausted Free audio',
  { skip: !connectionString }, async () => {
    const url = new URL(connectionString)
    assert.ok(url.hostname === '127.0.0.1' && url.pathname === '/hh_anti_stress_reservation_test')
    const db = new pg.Client({ connectionString })
    await db.connect()
    const owner = { id: randomUUID(), claims:{session_id:randomUUID()} }, other = { id: randomUUID(), claims:{session_id:randomUUID()} }
    const tx = async (actor, work) => {
      await db.query('begin')
      try {
        await db.query('set local role hh_app_backend')
        await db.query("select set_config('request.jwt.claim.sub',$1,true)", [actor.id])
        const value = await work()
        await db.query('commit')
        return value
      } catch (error) { await db.query('rollback'); throw error }
    }
    const originalMemoryFlag=process.env.HH_CLIENT_MEMORY_ENABLED
    process.env.HH_CLIENT_MEMORY_ENABLED='true'
    try {
      await bootstrap(db)
      // Both accounts have ample time left before their local day reset, irrespective of CI wall time.
      await db.query(`insert into app.accounts select id,'active','active',case when
        extract(hour from now() at time zone 'UTC') between 6 and 18 then 'UTC' else 'Etc/GMT-12' end
        from unnest($1::uuid[]) as id`, [[owner.id, other.id]])
      // Actual Free provider usage may be exhausted without affecting a
      // separately gated private Therapy session or its owned history.
      await db.query(`insert into app_private.coaching_free_allowance_leases
        (account_id,operation_id,protocol_id,calendar_day,started_at,expires_at,reserved_seconds,verified_seconds)
        select id,$2,$3,(at at time zone timezone)::date,at-interval '1 hour',at-interval '15 minutes',2700,2700
        from app.accounts cross join (select clock_timestamp() at) tick where id=$1`,[owner.id,randomUUID(),randomUUID()])
      const freeUsage=async()=>(await db.query('select * from app_private.coaching_free_allowance_leases where account_id=$1 order by operation_id',[owner.id])).rows
      const freeBefore=await freeUsage()
      assert.equal((await tx(owner,()=>db.query('select remaining_seconds from app_private.read_coaching_free_allowance()'))).rows[0].remaining_seconds,0)
      const initialTemplate = await tx(owner, () => resolveProtocolTemplate(db, { sessionId }))
      const { templateVersion } = initialTemplate
      const entryInput={runId:null,sessionId,personaId:'mira',locale:'en',templateVersion,storageConsent:true}
      const prepared=await tx(owner,()=>prepareOwnedAntiStressRecoveryInTransaction(db,config,owner,entryInput))
      const confirmation={request:prepared.request,mode:'start',challenge:prepared.challenge,snapshot:prepared.snapshot,confirmed:true}
      await assert.rejects(tx(owner,()=>confirmOwnedAntiStressRecoveryInTransaction(db,config,owner,{...confirmation,confirmed:false})),/COACH_RECOVERY_REQUIRED/)
      await assert.rejects(tx(other,()=>confirmOwnedAntiStressRecoveryInTransaction(db,config,other,confirmation)),/COACH_RECOVERY_REQUIRED/)
      const grant=await tx(owner,()=>confirmOwnedAntiStressRecoveryInTransaction(db,config,owner,confirmation))
      assert.deepEqual(await tx(owner,()=>confirmOwnedAntiStressRecoveryInTransaction(db,config,owner,confirmation)),grant)
      assert.equal((await db.query('select count(*)::int as n from app_private.anti_stress_runs')).rows[0].n,0)
      assert.equal((await db.query('select count(*)::int as n from app_private.clarity_live_credential_windows')).rows[0].n,0)
      const runId=prepared.request.candidateRunId,firstProtocolIds=prepared.request.protocolIds
      const protocolId = firstProtocolIds[0]
      const reserve = (actor, options = {}) => tx(actor, () => reserveAntiStressRunCredentialInTransaction(db, actor, config,
        { runId, sessionId, protocolId, expectedTemplateVersion: templateVersion,
          entitlement: { verified: true, accountId: actor.id, programId: 'anti-stress-three-session', courseRunId: runId, access: 'free' }, ...options }))
      await assert.rejects(reserve(owner, { firstProtocolIds, expectedTemplateVersion: 'unpublished' }), /ANTI_STRESS_CONFLICT/)
      const proofFor=(proof,log=null,actor=owner)=>({verifyLocked:async(lockedDb,current)=>requireAntiStressRecovery(proof,{key:config.encryptionKey,actor,
        request:proof.request,run:current,log,template:current.protocolTemplates[0],consentRevision:(await readClientMemoryConsent(lockedDb,actor.id,{lockOwner:true})).revision})})
      await assert.rejects(reserve(owner,{firstProtocolIds,recovery:proofFor(grant,null,other)}),/COACH_RECOVERY_REQUIRED/)
      assert.equal((await db.query('select count(*)::int as n from app_private.clarity_live_credential_windows')).rows[0].n,0)
      const first = await reserve(owner, { firstProtocolIds,recovery:proofFor(grant) })
      assert.equal(first.run.protocolTemplates.length, 3)
      assert.equal(first.run.clock.dailyPolicy, 'shared_allowance')
      assert.equal(Date.parse(first.expiresAt) - first.now, 900000)
      assert.equal(first.reviewRevision, 0)
      assert.equal(first.dailyAllowanceDeadlineAtMs, null)
      assert.equal((await db.query('select count(*)::int as n from app_private.anti_stress_runs')).rows[0].n, 0)
      await assert.rejects(reserve(owner, { firstProtocolIds }), /ANTI_STRESS_CREDENTIAL_BUSY/)
      const { paused, ledger, log } = pausedReview(first)
      const encrypt = (id, field, payload) => seal(payload, { accountId: owner.id, recordId: id, field }, config)
      // Age only the independent credential before the historical twelve-second segment.
      assert.deepEqual(await freeUsage(),freeBefore)
      await db.query('update app_private.clarity_live_credential_windows set reserved_at_ms=reserved_at_ms-30000,possible_expires_at_ms=possible_expires_at_ms-30000 where account_id=$1', [owner.id])
      await tx(owner, async () => {
        await db.query('insert into app_private.anti_stress_runs(account_id,id,revision,payload_ciphertext) values($1,$2,$3,$4)',
          [owner.id, runId, paused.clock.revision, encrypt(runId, 'anti_stress.run', paused)])
        await db.query(`insert into app_private.anti_stress_sessions(account_id,course_run_id,session_number,protocol_id,
          review_revision,ledger_ciphertext,log_ciphertext,last_reviewed_at_ms) values($1,$2,1,$3,$4,$5,$6,$7)`,
          [owner.id, runId, protocolId, log.revision, encrypt(protocolId, 'anti_stress.ledger', ledger),
            encrypt(protocolId, 'anti_stress.log', log), log.rows[0].confirmedAt])
      })
      const retire = leaseId => tx(owner, () => retireAntiStressCredentialInTransaction(db, owner, config,
        { leaseId, courseRunId: runId, day: 1, protocolId, sharedAllowance: true }))
      assert.equal(await retire(first.leaseId), true)
      assert.equal(await retire(first.leaseId), true)
      assert.deepEqual(await freeUsage(),freeBefore,'private normal close must not settle Free usage, even with a stale sharedAllowance:true argument')
      const newHead = await tx(owner, async () => {
        await db.query("select set_config('hh.protocol_editor','1',true)")
        const request = { sessionId, expectedHeadRevision: 1, expectedDraftRevision: 0 }
        await writeProtocolStudio(db, owner.id, { ...request, action: 'save', edits: [{ collection: 'stages',
          id: first.run.protocolTemplates[0].stages[0].id, property: 'label', locale: 'en', text: 'Updated studio label' }] })
        await writeProtocolStudio(db, owner.id, { ...request, action: 'publish', expectedDraftRevision: 1 })
        return resolveProtocolTemplate(db, { sessionId })
      })
      assert.notEqual(newHead.templateVersion, templateVersion)
      await assert.rejects(reserve(other), /ANTI_STRESS_NOT_FOUND/)
      await assert.rejects(reserve(owner, { expectedTemplateVersion: newHead.templateVersion }), /ANTI_STRESS_CONFLICT/)
      const resumedPreview=await tx(owner,()=>prepareOwnedAntiStressRecoveryInTransaction(db,config,owner,{...entryInput,runId}))
      assert.equal(resumedPreview.request.templateVersion,templateVersion)
      assert.equal(resumedPreview.preview.elapsedSeconds,12)
      assert.equal(resumedPreview.preview.remainingSeconds,888)
      assert.deepEqual(resumedPreview.preview.facts,['My name is Robin','Work has been busy'])
      assert.equal(resumedPreview.preview.previousCoachId,'mira')
      assert.equal(resumedPreview.preview.previousMeetingAt,new Date(log.turns.at(-1).atMs).toISOString())
      await assert.rejects(tx(other,()=>prepareOwnedAntiStressRecoveryInTransaction(db,config,other,{...entryInput,runId})),/ANTI_STRESS_NOT_FOUND/)
      const resumedGrant=await tx(owner,()=>confirmOwnedAntiStressRecoveryInTransaction(db,config,owner,{request:resumedPreview.request,
        mode:'continue',challenge:resumedPreview.challenge,snapshot:resumedPreview.snapshot,confirmed:true}))
      await tx(owner,()=>db.query('insert into app_private.client_ai_memory_settings(account_id,revision) values($1,1)',[owner.id]))
      await assert.rejects(reserve(owner,{recovery:proofFor(resumedGrant,log)}),/COACH_RECOVERY_REQUIRED/)
      const renewedPreview=await tx(owner,()=>prepareOwnedAntiStressRecoveryInTransaction(db,config,owner,{...entryInput,runId}))
      const renewedGrant=await tx(owner,()=>confirmOwnedAntiStressRecoveryInTransaction(db,config,owner,{request:renewedPreview.request,
        mode:'continue',challenge:renewedPreview.challenge,snapshot:renewedPreview.snapshot,confirmed:true}))
      const resume = await reserve(owner,{recovery:proofFor(renewedGrant,log)})
      assert.deepEqual(resume.run.protocolTemplates, first.run.protocolTemplates)
      assert.equal(resume.reviewRevision, log.revision)
      assert.equal(resume.run.clock.days[0].elapsedMs, 12000)
      assert.equal(Date.parse(resume.expiresAt) - resume.now, 888000)
      assert.equal(await retire(resume.leaseId), true)
      const nextPrivate = await reserve(owner)
      assert.equal(nextPrivate.dailyAllowanceDeadlineAtMs,null)
      assert.equal(nextPrivate.allowanceExpiresAtMs,undefined)
      assert.equal(Date.parse(nextPrivate.expiresAt)-nextPrivate.now,888000)
      assert.equal(nextPrivate.reviewRevision,log.revision)
      assert.equal(nextPrivate.run.clock.days[0].elapsedMs,12000)
      assert.deepEqual(await freeUsage(),freeBefore,'private resume neither debits nor resets exhausted Free audio')
      assert.equal((await tx(owner,()=>db.query('select remaining_seconds from app_private.read_coaching_free_allowance()'))).rows[0].remaining_seconds,0)

    } finally {
      if(originalMemoryFlag===undefined)delete process.env.HH_CLIENT_MEMORY_ENABLED
      else process.env.HH_CLIENT_MEMORY_ENABLED=originalMemoryFlag
      await db.end()
    }
  })
