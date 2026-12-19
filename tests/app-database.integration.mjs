import { BACH_V2_DEFINITIONS } from '../data/assessments/bach-flower-v2.js'
import {verifySelfDiscoveryRuCompletion} from './helpers/self-discovery-ru-completion-db.mjs'
import {verifyNativeCourseCompletion} from './helpers/native-course-completion-db.mjs'
import { HH_SPLIT_V2_DEFINITIONS } from '../data/assessments/hh-split-reflections-v2.js'
import test, { before, after } from 'node:test'
import { syntheticTraumaContext } from './helpers/trauma-context-fixtures.mjs'
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { createAppRepository } from '../lib/app/repository.js'
import { createGuestRepository } from '../lib/app/guest-repository.js'
import { createGuestCredential } from '../lib/app/guest-session.js'
import { createGuestSaveIntent, createLegacyDocumentSaveIntent, createReportSaveIntent } from '../lib/app/save-intents.js'
import {
  authorizeReportViewer,
  commitReportSaveIntent,
  exchangeReportViewer,
  issueReportGrant,
  listPersonalAnalysisReports,
  readSavedReport,
  rotateReportGrant,
} from '../lib/app/report-flow.js'
import * as maintenance from '../lib/app/maintenance.js'
const { appHousekeepingStatus, runAppHousekeeping } = maintenance
import { getAppConfig } from '../lib/app/config.js'
import { closeDatabase, transaction } from '../lib/app/database.js'
import { A, B, SB, actor, setup, adminClient, rawAs } from './helpers/app-db-setup.mjs'
import { verifyClarityGreetingReads } from './helpers/clarity-greeting-reads.mjs'
import { verifySnapshotDimensionIdentity } from './helpers/snapshot-dimension-identity-db.mjs'
import { getAssessmentDefinition } from '../lib/assessments/definitions.js'
import { MONITORING_CATALOG } from '../data/assessments/catalog.js'
import { APP_SERVICES } from '../data/app-services.js'
import { createPractitionerRepository } from '../lib/practitioners/repository.js'
import { createArticleRepository } from '../lib/practitioners/article-repository.js'
import { bindLegacyClientToAccount,listLegacyClientIdsForAccount } from '../lib/app/client-account-binding.js'
import { commitLegacyDocumentSaveIntent, readSavedDocument } from '../lib/app/legacy-document-flow.js'
import { createMemoryPrescriptionStore } from '../lib/prescriptions/store.js'
import { createPaymentDocument } from '../lib/documents/payment.js'
import { legacyDocumentSourceHash } from '../lib/app/legacy-document.js'
import { seal } from '../lib/app/crypto.js'
import {readDevelopmentGoals,saveDevelopmentGoals} from '../lib/app/development-goals.js'
import {vectorHistoryRows} from '../lib/profile/self-discovery-vector-history.mjs'
import {emptyDevelopmentVectors} from '../lib/profile/development-vectors.mjs'
import { createSessionSaveIntent,commitSessionSaveIntent,readSavedSession,removeSavedSession } from '../lib/app/client-session-save-flow.js'
const config = getAppConfig(),
  repo = createAppRepository(config),
  practiceRepo = createPractitionerRepository(config),
  a = actor(),
  b = actor(B, SB),
  v2Actor = actor('10000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003')
const en = getAssessmentDefinition('hh-current-state', 'v1', 'en'),
  enV2 = getAssessmentDefinition('hh-current-state', 'v2', 'en'),
  ru = getAssessmentDefinition('hh-current-state', 'v1', 'ru'),
  weekly = getAssessmentDefinition('hh-weekly-pulse', 'v1', 'en'),
  mini = getAssessmentDefinition('mini-ipip-20', 'v1', 'en')
const answer = (def, value = 3) => Object.fromEntries(def.questions.map((q) => [q.id, value]))

test('Current State v2 is seeded as a new immutable definition and retains encrypted optional context', async () => {
  const db = await adminClient()
  try {
    await db.query('insert into auth.users(id,email) values($1,$2)', [v2Actor.id, 'v2@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [
      v2Actor.claims.session_id,
      v2Actor.id,
    ])
  } finally {
    await db.end()
  }
  await repo.ensureAccount(v2Actor)
  await repo.onboarding(v2Actor, {
    adult: true,
    necessary: true,
    marketing: false,
    displayName: 'Synthetic v2',
    uiLocale: 'en',
    timezone: 'America/Toronto',
    goal: 'explore',
  })
  const run = await start(v2Actor, enV2)
  const saved = await repo.saveRun(v2Actor, run.id, {
    answers: answer(enV2, 4),
    context: { trigger: 'Synthetic trigger', desired_change: 'Synthetic desired change' },
    progress: enV2.questions.length,
    expectedRevision: run.revision,
    operationId: randomUUID(),
  })
  assert.equal(saved.definitionVersion, 'v2')
  assert.deepEqual(saved.context, { trigger: 'Synthetic trigger', desired_change: 'Synthetic desired change' })
  const result = await repo.submitRun(v2Actor, run.id, { expectedRevision: saved.revision })
  assert.equal(result.definitionVersion, 'v2')
  assert.deepEqual(result.dimensions.map((dimension) => dimension.value), [4, 4, 4, 4, 4])
  assert.deepEqual((await repo.getResult(v2Actor, result.id)).context, {
    trigger: 'Synthetic trigger',
    desired_change: 'Synthetic desired change',
  })
})
test('My Practice bootstrap keeps verified account but excludes unrelated assessments', async () => {
  const full = await repo.bootstrap(v2Actor)
  assert.ok(full.results.length > 0, 'fixture has private result data')
  const lite = await repo.bootstrap(v2Actor, { view: 'practice' })
  assert.equal(lite.account.id, v2Actor.id)
  assert.equal(lite.account.onboardingState, 'active')
  assert.deepEqual(lite.results, [])
  assert.deepEqual(lite.runs, [])
  assert.deepEqual(lite.requests, [])
  assert.deepEqual(lite.services, [])
  assert.deepEqual(lite.savedReports, [])
  assert.equal(lite.snapshot, null)
  assert.deepEqual(Object.keys(lite).sort(), Object.keys(full).sort())
  const another = await repo.bootstrap(b, { view: 'practice' })
  assert.equal(another.account.id, b.id)
  assert.deepEqual(another.results, [])
})

const start = (who = a, def = en) =>
  repo.startRun(who, {
    definitionKey: def.key,
    definitionVersion: def.version,
    instrumentLocale: def.instrumentLocale,
    operationId: randomUUID(),
  })
async function save(run, who = a, value = 3) {
  return repo.saveRun(who, run.id, {
    answers: answer(
      getAssessmentDefinition(run.definitionKey, run.definitionVersion, run.instrumentLocale),
      value,
    ),
    context: {},
    progress: 0,
    expectedRevision: run.revision,
    operationId: randomUUID(),
  })
}
let firstResult
before(async () => {
  await setup()
  for (const who of [a, b]) {
    await repo.ensureAccount(who)
    await repo.onboarding(who, {
      adult: true,
      necessary: true,
      marketing: false,
      displayName: 'Synthetic',
      uiLocale: 'en',
      timezone: 'America/Toronto',
      goal: 'explore',
    })
  }
})
after(closeDatabase)
test('Self Discovery RU completion persists exact editions, private bilingual receipts and source integrity',async()=>{
  await verifySelfDiscoveryRuCompletion(config,repo)
})
test('BRS native registration, real EN/RU/ES scoring, persisted results and owner isolation',async()=>{
  const {verifyBrsNativeDatabase}=await import('./helpers/brs-native-db-cases.mjs')
  const evidence=await verifyBrsNativeDatabase()
  assert.deepEqual(evidence,{definitions:3,results:12,locales:['en','ru','es'],crossOwnerDenied:12,registration:'idempotent-exact',retiredSourceRejected:true})
})

test('Native course completion persists source editions, scores, encrypted receipts and private history',async()=>{
  await verifyNativeCourseCompletion(config,repo)
})
test('new profile saves once, reloads settings and rejects a stale consent change from another tab', async () => {
  const id = randomUUID(), session = randomUUID(), user = actor(id, session)
  const db = await adminClient()
  try {
    await db.query('insert into auth.users(id,email) values($1,$2)', [id, 'new-profile@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [session, id])
    const [first, concurrent] = await Promise.all([repo.ensureAccount(user), repo.ensureAccount(user)])
    assert.equal(first.onboardingState, 'new')
    assert.deepEqual(first, concurrent)
    const initial = { adult: true, necessary: true, marketing: false, displayName: 'Nuevo perfil', uiLocale: 'es', timezone: 'America/Toronto', goal: 'resource' }
    await assert.rejects(repo.onboarding(user, { ...initial, necessary: false }), { code: 'CONSENT_REQUIRED' })
    assert.equal((await repo.bootstrap(user)).account.onboardingState, 'new')
    const active = await repo.onboarding(user, initial)
    assert.equal(active.onboardingState, 'active')
    assert.equal(active.uiLocale, 'es')
    assert.deepEqual(await repo.onboarding(user, { ...initial, marketing: true }), active)
    const firstView = await repo.bootstrap(user)
    assert.equal(firstView.consents.filter(e => e.purpose === 'marketing').length, 1)
    assert.equal(firstView.consents.find(e => e.purpose === 'marketing').accepted, false)
    const edits = { displayName: ' Second name ', uiLocale: 'en', timezone: 'Europe/Madrid', goal: 'business',
      marketing: true, expectedRevision: firstView.account.preferencesRevision }
    const saved = await repo.preferences(user, edits)
    assert.equal(saved.accountId, id)
    assert.notEqual(saved.preferencesRevision, edits.expectedRevision)
    const secondView = await repo.bootstrap(user)
    assert.equal(secondView.account.preferencesRevision, saved.preferencesRevision)
    assert.equal(secondView.account.displayName, 'Second name')
    for (const field of ['uiLocale', 'timezone', 'goal']) assert.equal(secondView.account[field], edits[field])
    const current = { ...edits, expectedRevision: saved.preferencesRevision }
    await repo.preferences(user, { ...current, uiLocale: 'es', marketing: false })
    await assert.rejects(repo.preferences(user, current), { code: 'REVISION_CONFLICT' })
    const reloaded = await repo.bootstrap(user)
    assert.equal(reloaded.account.uiLocale, 'es')
    assert.deepEqual(reloaded.consents.filter(e => e.purpose === 'marketing').map(e => e.accepted), [false, true, false])
    assert.equal((await repo.bootstrap(b)).account.displayName, 'Synthetic')
  } finally {
    await db.query('delete from auth.users where id=$1', [id])
    await db.end()
  }
})

test('authenticated Clarity greeting reads the migrated owner catalog while writes are disabled',t=>verifyClarityGreetingReads(t,config,a,b))
test('coaching report storage enforces owner RLS, immutable versions and deletion tombstones',async()=>{
  const db=await adminClient()
  const reportId='30000000-0000-4000-8000-000000000001',sessionId='30000000-0000-4000-8000-000000000002'
  const versionId='30000000-0000-4000-8000-000000000003',operationId='30000000-0000-4000-8000-000000000004'
  try{
    const roles=(await db.query("select relname,relrowsecurity,relforcerowsecurity from pg_class join pg_namespace n on n.oid=relnamespace where n.nspname='app_private' and relname=any($1::text[])",[['coaching_reports','coaching_report_versions','coaching_report_receipts']])).rows
    assert.equal(roles.length,3)
    assert.ok(roles.every(row=>row.relrowsecurity))
    assert.equal(roles.find(row=>row.relname==='coaching_report_receipts').relforcerowsecurity,true)
    for(const name of ['coaching_reports','coaching_report_versions','coaching_report_receipts']){
      const grants=(await db.query("select has_table_privilege('authenticated',$1,'SELECT') as can_read",['app_private.'+name])).rows[0]
      assert.equal(grants.can_read,false)
    }
    await rawAs(a,'hh_app_backend',async client=>{
      await client.query("insert into app_private.coaching_session_records(id,account_id,scheme_key,model_key,status,current_phase,prompt_version,method_version,persona_version,idempotency_key,completed_at) values($1,$2,'grow_quick_v1','grow_v1','completed','complete','unknown','unknown','unknown',$1,now())",[sessionId,A])
    })
    await assert.rejects(()=>rawAs(a,'hh_app_backend',client=>client.query("insert into app_private.coaching_session_events(session_id,account_id,revision,event_type,actor_type) values($1,$2,1,'session_started','client')",[sessionId,A])),err=>err.code==='42501')
    await assert.rejects(()=>rawAs(a,'hh_app_backend',client=>client.query("insert into app_private.coaching_reports(id,account_id,session_id,authorship,schema_version,locale,status,report_ciphertext,evidence_manifest_ciphertext,content_hash,current_revision,confirmed_at) values($1,$2,$3,'ai','test','en','confirmed',$4,$4,$5,1,now())",[reportId,A,sessionId,'x'.repeat(128),'a'.repeat(64)])),err=>err.code==='42501')
    await rawAs(a,'hh_app_backend',async client=>{
      await client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose) values($1,$2,'session_persistence',true,'test','synthetic session persistence'),($1,$2,'message_archive',true,'test','synthetic message archive')",[sessionId,A])
      await client.query("insert into app_private.coaching_session_events(session_id,account_id,revision,event_type,actor_type) values($1,$2,1,'session_started','client')",[sessionId,A])
      await client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose) values($1,$2,'report_storage',true,'test','synthetic report storage')",[sessionId,A])
      await client.query("insert into app_private.coaching_reports(id,account_id,session_id,authorship,schema_version,locale,status,report_ciphertext,evidence_manifest_ciphertext,content_hash,current_revision,confirmed_at) values($1,$2,$3,'ai','test','en','confirmed',$4,$4,$5,1,now())",[reportId,A,sessionId,'x'.repeat(128),'a'.repeat(64)])
      await client.query("insert into app_private.coaching_report_versions(id,report_id,account_id,revision,report_ciphertext,evidence_manifest_ciphertext,content_hash,change_reason,editor_kind) values($1,$2,$3,1,$4,$4,$5,'client_confirmation','client')",[versionId,reportId,A,'x'.repeat(128),'a'.repeat(64)])
      await client.query("insert into app_private.coaching_report_receipts(account_id,operation_id,report_id,report_revision,request_fingerprint,state) values($1,$2,$3,1,$4,'saved')",[A,operationId,reportId,'a'.repeat(64)])
    })
    const olderVoice='30000000-0000-4000-8000-000000000010',currentVoice='30000000-0000-4000-8000-000000000011'
    await rawAs(a,'hh_app_backend',client=>client.query("insert into app_private.coaching_session_consents(id,session_id,account_id,consent_type,accepted,policy_version,purpose,occurred_at) values($1,$3,$4,'voice_transcript_storage',true,'test','synthetic transcript',now()-interval '1 second'),($2,$3,$4,'voice_transcript_storage',true,'test','synthetic transcript',now())",[olderVoice,currentVoice,sessionId,A]))
    const insertTranscript=(client,consentId)=>client.query("insert into app_private.coaching_session_messages(session_id,account_id,sequence_no,turn_id,speaker,content_kind,content_ciphertext,content_hash,input_mode,locale,consent_event_id) values($1,$2,1,$3,'client','consented_transcript',$4,$5,'voice','en',$6)",[sessionId,A,'30000000-0000-4000-8000-000000000012','x'.repeat(128),'a'.repeat(64),consentId])
    await assert.rejects(()=>rawAs(a,'hh_app_backend',client=>insertTranscript(client,olderVoice)),err=>err.code==='42501')
    await rawAs(a,'hh_app_backend',client=>insertTranscript(client,currentVoice))
    await rawAs(a,'hh_app_backend',client=>client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose,occurred_at) values($1,$2,'voice_transcript_storage',false,'test','synthetic revocation',now()+interval '1 second')",[sessionId,A]))
    await assert.rejects(()=>rawAs(a,'hh_app_backend',client=>client.query("insert into app_private.coaching_session_messages(session_id,account_id,sequence_no,turn_id,speaker,content_kind,content_ciphertext,content_hash,input_mode,locale,consent_event_id) values($1,$2,2,$3,'client','consented_transcript',$4,$5,'voice','en',$6)",[sessionId,A,'30000000-0000-4000-8000-000000000013','x'.repeat(128),'a'.repeat(64),currentVoice])),err=>err.code==='42501')
    for(const name of ['coaching_reports','coaching_report_versions','coaching_report_receipts'])
      assert.equal((await rawAs(b,'hh_app_backend',client=>client.query('select * from app_private.'+name))).rowCount,0)
    await assert.rejects(()=>rawAs(b,'hh_app_backend',client=>client.query("insert into app_private.coaching_report_versions(id,report_id,account_id,revision,report_ciphertext,evidence_manifest_ciphertext,content_hash,change_reason,editor_kind) values($1,$2,$3,2,$4,$4,$5,'client_confirmation','client')",['30000000-0000-4000-8000-000000000006',reportId,B,'x'.repeat(128),'a'.repeat(64)])))
    await assert.rejects(()=>rawAs(b,'hh_app_backend',client=>client.query("insert into app_private.coaching_reports(id,account_id,session_id,authorship,schema_version,locale,status,report_ciphertext,evidence_manifest_ciphertext,content_hash,current_revision,confirmed_at) values($1,$2,$3,'ai','test','en','confirmed',$4,$4,$5,1,now())",['30000000-0000-4000-8000-000000000005',A,sessionId,'x'.repeat(128),'a'.repeat(64)])))
    await assert.rejects(()=>rawAs(a,'hh_app_backend',client=>client.query('update app_private.coaching_report_versions set report_ciphertext=$1 where id=$2',['y'.repeat(128),versionId])))
    await assert.rejects(()=>rawAs(a,'hh_app_backend',client=>client.query('update app_private.coaching_reports set account_id=$1 where id=$2',[B,reportId])))
    assert.equal((await rawAs(b,'hh_app_backend',client=>client.query('delete from app_private.coaching_reports where id=$1',[reportId]))).rowCount,0)
    assert.equal((await rawAs(a,'hh_app_backend',client=>client.query('delete from app_private.coaching_reports where id=$1',[reportId]))).rowCount,1)
    assert.equal((await rawAs(a,'hh_app_backend',client=>client.query('select * from app_private.coaching_report_versions where report_id=$1',[reportId]))).rowCount,0)
    assert.equal((await rawAs(a,'hh_app_backend',client=>client.query('select state from app_private.coaching_report_receipts where operation_id=$1',[operationId]))).rows[0].state,'deleted')
    await assert.rejects(()=>rawAs(a,'hh_app_backend',client=>client.query("insert into app_private.coaching_report_receipts(account_id,operation_id,report_id,report_revision,request_fingerprint,state) values($1,$2,$3,1,$4,'saved')",[A,operationId,reportId,'a'.repeat(64)])),err=>err.code==='23505')
    const C='30000000-0000-4000-8000-000000000007',SC='30000000-0000-4000-8000-000000000008'
    const c=actor(C,SC)
    await db.query('insert into auth.users(id,email) values($1,$2)',[C,'coaching-storage@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[SC,C])
    await db.query("insert into app.accounts(id,status,onboarding_state) values($1,'active','active')",[C])
    await assert.rejects(()=>rawAs(c,'hh_app_backend',client=>client.query("insert into app_private.coaching_action_items(id,goal_id,account_id,description_ciphertext) values($1,$2,$3,'synthetic-cipher')",[randomUUID(),randomUUID(),C])),err=>err.code==='23503')
    let ownedAreaId,ownedGoalId
    await rawAs(c,'hh_app_backend',async client=>{
      const cSession='30000000-0000-4000-8000-000000000009'
      await client.query("insert into app_private.coaching_session_records(id,account_id,scheme_key,model_key,status,current_phase,prompt_version,method_version,persona_version,idempotency_key,completed_at) values($1,$2,'grow_quick_v1','grow_v1','completed','complete','unknown','unknown','unknown',$1,now())",[cSession,C])
      await client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose) values($1,$2,'report_storage',true,'test','synthetic report storage')",[cSession,C])
      await client.query("insert into app_private.coaching_reports(id,account_id,session_id,authorship,schema_version,locale,status,report_ciphertext,evidence_manifest_ciphertext,content_hash,current_revision,confirmed_at) values($1,$2,$3,'ai','test','en','confirmed',$4,$4,$5,1,now())",[reportId,C,cSession,'x'.repeat(128),'a'.repeat(64)])
      await client.query("insert into app_private.coaching_report_versions(id,report_id,account_id,revision,report_ciphertext,evidence_manifest_ciphertext,content_hash,change_reason,editor_kind) values($1,$2,$3,1,$4,$4,$5,'client_confirmation','client')",[versionId,reportId,C,'x'.repeat(128),'a'.repeat(64)])
      await client.query("insert into app_private.coaching_report_receipts(account_id,operation_id,report_id,report_revision,request_fingerprint,state) values($1,$2,$3,1,$4,'saved')",[C,operationId,reportId,'a'.repeat(64)])
      const planId=randomUUID(),areaId=randomUUID(),goalId=randomUUID(),actionId=randomUUID()
      ownedAreaId=areaId;ownedGoalId=goalId
      await client.query('insert into app_private.coaching_life_plans(id,account_id) values($1,$2)',[planId,C])
      await client.query("insert into app_private.coaching_life_plan_areas(id,plan_id,account_id,area_key,source_report_id) values($1,$2,$3,'body_health',$4)",[areaId,planId,C,reportId])
      await client.query("insert into app_private.coaching_goals(id,area_id,account_id,source_session_id,source_report_id,title_ciphertext,idempotency_key) values($1,$2,$3,$4,$5,'synthetic-cipher',$1)",[goalId,areaId,C,cSession,reportId])
      await client.query("insert into app_private.coaching_action_items(id,goal_id,account_id,source_session_id,source_report_id,description_ciphertext) values($1,$2,$3,$4,$5,'synthetic-cipher')",[actionId,goalId,C,cSession,reportId])
    })
    // Privileged writes still cannot commit child references owned by another account.
    for(const [sql,params] of [
      ["insert into app_private.coaching_goals(id,area_id,account_id,title_ciphertext,idempotency_key) values($1,$2,$3,'synthetic-cipher',$1)",[randomUUID(),ownedAreaId,A]],
      ["insert into app_private.coaching_action_items(id,goal_id,account_id,description_ciphertext) values($1,$2,$3,'synthetic-cipher')",[randomUUID(),ownedGoalId,A]],
    ]){
      await db.query('begin')
      try{
        await db.query(sql,params)
        await assert.rejects(db.query('commit'),err=>err.code==='23503')
      }finally{await db.query('rollback')}
    }
    await db.query('delete from auth.users where id=$1',[C])
    for(const name of ['coaching_reports','coaching_report_versions','coaching_report_receipts','coaching_life_plans','coaching_life_plan_areas','coaching_goals','coaching_action_items'])
      assert.equal((await db.query('select * from app_private.'+name+' where account_id=$1',[C])).rowCount,0)
  }finally{await db.end()}
})
test('cross-session permission remains revocable without a plan and is owner scoped',async()=>{
  const db=await adminClient()
  const C=randomUUID(),SC=randomUUID(),session=randomUUID(),c=actor(C,SC)
  try{
    await db.query('insert into auth.users(id,email) values($1,$2)',[C,'context-consent@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[SC,C])
    await db.query("insert into app.accounts(id,status,onboarding_state) values($1,'active','active')",[C])
    await rawAs(c,'hh_app_backend',async client=>{
      await client.query("insert into app_private.coaching_session_records(id,account_id,scheme_key,model_key,status,current_phase,prompt_version,method_version,persona_version,idempotency_key,completed_at) values($1,$2,'grow_quick_v1','grow_v1','completed','complete','test','test','test',$1,now())",[session,C])
      await client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose,occurred_at) values($1,$2,'cross_session_context',true,'test','synthetic permission',clock_timestamp()+interval '1 minute')",[session,C])
    })
    const {readCoachingLifePlan,revokeCoachingPlanContext}=await import('../lib/app/coaching-life-plan.js')
    const before=await readCoachingLifePlan(config,c)
    assert.equal(before.plan,null)
    assert.equal(before.contextPermissions[0].sessionId,session)
    await assert.rejects(()=>revokeCoachingPlanContext(config,b,{sessionId:session,confirmed:true}),err=>err.code==='COACHING_PLAN_SESSION_NOT_FOUND')
    await assert.rejects(()=>revokeCoachingPlanContext(config,c,{sessionId:session,confirmed:false}),err=>err.code==='COACHING_PLAN_CONFIRMATION_REQUIRED')
    assert.equal((await revokeCoachingPlanContext(config,c,{sessionId:session,confirmed:true})).revoked,true)
    assert.equal((await revokeCoachingPlanContext(config,c,{sessionId:session,confirmed:true})).revoked,true)
    assert.equal((await readCoachingLifePlan(config,c)).contextPermissions.length,0)
    const ledger=(await db.query("select accepted from app_private.coaching_session_consents where account_id=$1 and session_id=$2 and consent_type='cross_session_context' order by occurred_at,id",[C,session])).rows
    assert.deepEqual(ledger.map(row=>row.accepted),[true,false])
  }finally{await db.query('delete from auth.users where id=$1',[C]);await db.end()}
})
test('coaching report preview reads only the authenticated owner session without writing',async()=>{
  const db=await adminClient()
  try{
    const {readFile}=await import('node:fs/promises')
    await db.query(await readFile(new URL('../supabase/migrations/20261023183700_hh_personal_coaching_sessions.sql',import.meta.url),'utf8'))
    const {savePersonalCoaching}=await import('../lib/app/personal-coaching.js')
    const {readCoachingReportDraft}=await import('../lib/app/coaching-report-v2.js')
    let state=await savePersonalCoaching(config,a,{action:'start',revision:0})
    state=await savePersonalCoaching(config,a,{action:'answer',revision:state.revision,questionId:'topic',answer:'Make room for rest'})
    state=await savePersonalCoaching(config,a,{action:'answer',revision:state.revision,questionId:'first_step',answer:'Take a short walk'})
    state=await savePersonalCoaching(config,a,{action:'complete',revision:state.revision})
    const request={sessionId:state.course.current.id,revision:state.revision,locale:'en'}
    const before=(await db.query('select payload_ciphertext,revision from app_private.personal_coaching_sessions where account_id=$1',[A])).rows[0]
    const preview=await readCoachingReportDraft(config,a,request)
    assert.equal(preview.report.sessionId,request.sessionId)
    assert.equal(preview.report.generation.sourceRevision,state.revision)
    assert.ok(preview.report.evidence.some(item=>item.value==='Make room for rest'))
    assert.equal(preview.report.actionCandidates[0].status,'draft')
    await assert.rejects(()=>readCoachingReportDraft(config,b,{...request,revision:0}),err=>err.code==='COACHING_REPORT_SESSION_NOT_FOUND')
    await assert.rejects(()=>readCoachingReportDraft(config,a,{...request,revision:state.revision-1}),err=>err.code==='PERSONAL_COACH_REVISION_CONFLICT')
    await assert.rejects(()=>readCoachingReportDraft(config,a,{...request,answers:{topic:'forged'}}),err=>err.code==='UNKNOWN_FIELD')
    const {saveCoachingReport}=await import('../lib/app/coaching-report-store.js')
    await assert.rejects(()=>saveCoachingReport(config,a,{...request,operationId:randomUUID(),saveConsent:true,decisions:preview.report.actionCandidates.map(candidate=>({candidateId:candidate.candidateId,status:'accepted'}))}),err=>err.code==='COACHING_REPORT_SOURCE_UNVERSIONED')
    const after=(await db.query('select payload_ciphertext,revision from app_private.personal_coaching_sessions where account_id=$1',[A])).rows[0]
    assert.deepEqual(after,before)
    assert.equal(after.payload_ciphertext.includes('Make room for rest'),false)
  }finally{await db.end()}
})
test('catalog preferences sync only within the verified active account after schema initialization',async()=>{
  const id=randomUUID(),session=randomUUID(),user=actor(id,session)
  const db=await adminClient()
  try{
    const {readFile}=await import('node:fs/promises')
    if(!(await db.query("select to_regclass('app_private.personal_coaching_sessions') as table")).rows[0].table)
      await db.query(await readFile(new URL('../supabase/migrations/20261023183700_hh_personal_coaching_sessions.sql',import.meta.url),'utf8'))
    await db.query('insert into auth.users(id,email) values($1,$2)',[id,'catalog-preferences@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[session,id])
    await repo.ensureAccount(user)
    const {readMyCoachCatalogPreferences,writeMyCoachCatalogPreferences}=await import('../lib/app/personal-coaching.js')
    await assert.rejects(readMyCoachCatalogPreferences(config,user),{code:'ACCOUNT_REQUIRED'})
    await repo.onboarding(user,{adult:true,necessary:true,marketing:false,displayName:'Synthetic catalog',uiLocale:'en',timezone:'UTC',goal:'explore'})
    const otherChoices=await readMyCoachCatalogPreferences(config,b)
    assert.deepEqual(await readMyCoachCatalogPreferences(config,user),{accountId:id,version:null,favorites:[],courseId:null})
    const favorite={action:'set-favorite',personaId:'mira',selected:true,expectedVersion:null}
    const [one,two]=await Promise.allSettled([
      writeMyCoachCatalogPreferences(config,user,favorite),
      writeMyCoachCatalogPreferences(config,user,{...favorite,personaId:'max'})
    ])
    const winner=[one,two].find(x=>x.status==='fulfilled').value
    const loser=[one,two].find(x=>x.status==='rejected').reason
    assert.equal(loser.code,'MY_COACH_CATALOG_CONFLICT')
    assert.equal(winner.favorites.length,1)
    const selected=await writeMyCoachCatalogPreferences(config,user,{action:'select-course',courseId:'dreams-coaching',expectedVersion:winner.version})
    assert.equal(selected.courseId,'dreams-coaching')
    assert.deepEqual(selected.favorites,winner.favorites)
    assert.deepEqual(await readMyCoachCatalogPreferences(config,user),{accountId:id,version:selected.version,favorites:selected.favorites,courseId:'dreams-coaching'})
    await assert.rejects(writeMyCoachCatalogPreferences(config,user,{action:'select-course',courseId:'fake-course',expectedVersion:selected.version}),{code:'MY_COACH_CATALOG_INVALID'})
    assert.deepEqual(await readMyCoachCatalogPreferences(config,b),otherChoices)
    const stored=(await db.query('select payload_ciphertext from app_private.personal_coaching_sessions where account_id=$1',[id])).rows[0]
    assert.ok(stored?.payload_ciphertext)
    assert.equal(stored.payload_ciphertext.includes('dreams-coaching'),false)
  }finally{await db.query('delete from auth.users where id=$1',[id]);await db.end()}
})
test('coaching report save requires consent, binds the owner source and survives retries without resurrection',async()=>{
  const db=await adminClient(),C=randomUUID(),SC=randomUUID(),c=actor(C,SC)
  try{
    const {readFile}=await import('node:fs/promises')
    if(!(await db.query("select to_regclass('app_private.personal_coaching_sessions') as table")).rows[0].table)
      await db.query(await readFile(new URL('../supabase/migrations/20261023183700_hh_personal_coaching_sessions.sql',import.meta.url),'utf8'))
    if(!(await db.query("select to_regclass('app_private.coaching_reports') as table")).rows[0].table)
      await db.query(await readFile(new URL('../supabase/migrations/20261110153118_hh_coaching_report_storage_v1.sql',import.meta.url),'utf8'))
    await db.query('insert into auth.users(id,email) values($1,$2)',[C,'coaching-report-save@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[SC,C])
    await repo.ensureAccount(c)
    await repo.onboarding(c,{adult:true,necessary:true,marketing:false,displayName:'Synthetic',uiLocale:'en',timezone:'America/Toronto',goal:'explore'})
    const {savePersonalCoaching}=await import('../lib/app/personal-coaching.js')
    const {readCoachingReportDraft}=await import('../lib/app/coaching-report-v2.js')
    const {saveCoachingReport,listCoachingReports,exportCoachingReports,readCoachingReport,deleteCoachingReport}=await import('../lib/app/coaching-report-store.js')
    const {loadSchemeQuestions}=await import('../lib/app/personal-coaching-catalog.js')
    const scheme=await loadSchemeQuestions(db,'grow_quick_v1',{publishedOnly:true})
    let state=await savePersonalCoaching(config,c,{action:'start',revision:0,schemeKey:'grow_quick_v1',clientQuestion:'How can I make room for rest?'})
    for(const question of scheme.questions){
      const answer=question.stepKey==='will'?'Take a short walk':'Make room for rest'
      state=await savePersonalCoaching(config,c,{action:'answer',revision:state.revision,questionId:question.id,answer})
    }
    state=await savePersonalCoaching(config,c,{action:'complete',revision:state.revision})
    const preview=await readCoachingReportDraft(config,c,{sessionId:state.course.current.id,revision:state.revision,locale:'en'})
    const request={sessionId:state.course.current.id,revision:state.revision,locale:'en',operationId:randomUUID(),saveConsent:true,decisions:[{candidateId:preview.report.actionCandidates[0].candidateId,status:'accepted'}]}
    await assert.rejects(()=>saveCoachingReport(config,c,{...request,saveConsent:false}),err=>err.code==='COACHING_REPORT_CONSENT_REQUIRED')
    await assert.rejects(()=>saveCoachingReport(config,c,{...request,report:{status:'reviewed'}}),err=>err.code==='UNKNOWN_FIELD')
    const [one,two]=await Promise.all([saveCoachingReport(config,c,request),saveCoachingReport(config,c,request)])
    assert.equal(one.id,two.id);assert.equal(one.revision,1);assert.equal(two.revision,1)
    await assert.rejects(()=>saveCoachingReport(config,c,{...request,decisions:[{candidateId:request.decisions[0].candidateId,status:'declined'}]}),err=>err.code==='COACHING_REPORT_OPERATION_REUSED')
    const saved=(await readCoachingReport(config,c,one.id)).report
    assert.equal(saved.report.review.status,'confirmed')
    assert.equal(saved.report.actionCandidates[0].status,'accepted')
    assert.equal((await listCoachingReports(config,c)).reports.length,1)
    await assert.rejects(()=>readCoachingReport(config,b,one.id),err=>err.code==='COACHING_REPORT_NOT_FOUND')
    const {importCoachingReportActions,updateCoachingLifePlanArea,exportCoachingLifePlan,revokeCoachingPlanContext,deleteCoachingPlanAction}=await import('../lib/app/coaching-life-plan.js')
    const planRequest={reportId:one.id,reportRevision:1,areaKey:'body_health',candidateIds:[request.decisions[0].candidateId],planConsent:true}
    await rawAs(c,'hh_app_backend',client=>client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose,occurred_at) values($1,$2,'report_storage',false,'test','synthetic revocation',now()+interval '1 second')",[request.sessionId,C]))
    await assert.rejects(()=>importCoachingReportActions(config,c,planRequest),err=>err.code==='COACHING_REPORT_CONSENT_REQUIRED')
    for(const table of ['coaching_life_plans','coaching_life_plan_areas','coaching_goals','coaching_action_items','coaching_life_plan_changes'])assert.equal((await db.query('select count(*)::int as n from app_private.'+table+' where account_id=$1',[C])).rows[0].n,0)
    assert.equal((await db.query("select count(*)::int as n from app_private.coaching_session_consents where account_id=$1 and consent_type='cross_session_context'",[C])).rows[0].n,0)
    await rawAs(c,'hh_app_backend',client=>client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose,occurred_at) values($1,$2,'report_storage',true,'test','synthetic renewed consent',now()+interval '2 seconds')",[request.sessionId,C]))
    await rawAs(c,'hh_app_backend',client=>client.query("insert into app_private.coaching_session_consents(session_id,account_id,consent_type,accepted,policy_version,purpose,occurred_at) values($1,$2,'cross_session_context',false,'test','synthetic past withdrawal',clock_timestamp()+interval '1 minute')",[request.sessionId,C]))
    await assert.rejects(()=>importCoachingReportActions(config,b,planRequest),err=>err.code==='COACHING_REPORT_NOT_FOUND')
    const imported=await importCoachingReportActions(config,c,planRequest)
    assert.equal(imported.imported,1)
    assert.equal((await db.query("select accepted from app_private.coaching_session_consents where account_id=$1 and session_id=$2 and consent_type='cross_session_context' order by occurred_at desc,id desc limit 1",[C,request.sessionId])).rows[0].accepted,true)
    assert.equal((await db.query('select count(*)::int as n from app_private.coaching_action_items where account_id=$1',[C])).rows[0].n,1)
    await revokeCoachingPlanContext(config,c,{sessionId:request.sessionId,confirmed:true})
    assert.equal((await importCoachingReportActions(config,c,planRequest)).imported,0)
    assert.equal((await db.query("select accepted from app_private.coaching_session_consents where account_id=$1 and session_id=$2 and consent_type='cross_session_context' order by occurred_at desc,id desc limit 1",[C,request.sessionId])).rows[0].accepted,false)
    await updateCoachingLifePlanArea(config,c,{areaKey:'body_health',revision:1,currentState:'Synthetic current state',desiredState:'Synthetic desired state',obstacles:'Synthetic obstacle',selfRating:4})
    const exportedPlan=await exportCoachingLifePlan(config,c)
    assert.equal(exportedPlan.areas[0].currentState,'Synthetic current state')
    assert.equal(exportedPlan.actions.length,1)
    assert.ok(exportedPlan.changes.some(change=>change.snapshot.currentState==='Synthetic current state'))
    assert.ok(exportedPlan.consents.some(event=>event.consent_type==='cross_session_context'))
    assert.doesNotMatch(JSON.stringify(exportedPlan),/ciphertext/)
    assert.equal((await exportCoachingLifePlan(config,b)).plans.some(plan=>plan.account_id===C),false)
    const actionRow=(await db.query('select id,description_ciphertext from app_private.coaching_action_items where account_id=$1',[C])).rows[0]
    await assert.rejects(()=>rawAs(b,'hh_app_backend',client=>client.query('select app_private.erase_own_coaching_action($1)',[actionRow.id])),err=>err.code==='42501')
    await assert.rejects(()=>rawAs(c,'hh_app_backend',client=>client.query("delete from app_private.coaching_life_plan_changes where entity_kind='action' and entity_id=$1",[actionRow.id])),err=>err.code==='42501')
    await assert.rejects(()=>rawAs(c,'hh_app_backend',client=>client.query('insert into app_private.coaching_erased_action_receipts(account_id,source_key) values($1,$2)',[C,'a'.repeat(64)])),err=>err.code==='42501')
    await assert.rejects(()=>rawAs(c,'hh_app_backend',async client=>{await client.query('select app_private.erase_own_coaching_action($1)',[actionRow.id]);throw new Error('synthetic rollback')}),/synthetic rollback/)
    assert.equal((await db.query('select count(*)::int as n from app_private.coaching_action_items where id=$1',[actionRow.id])).rows[0].n,1)
    assert.equal((await db.query('select count(*)::int as n from app_private.coaching_erased_action_receipts where account_id=$1',[C])).rows[0].n,0)
    await db.query('update app_private.coaching_action_items set description_ciphertext=$1 where id=$2',['unknown',actionRow.id])
    await assert.rejects(()=>exportCoachingLifePlan(config,c),err=>err.code==='PRIVATE_DATA_UNAVAILABLE')
    await db.query('update app_private.coaching_action_items set description_ciphertext=$1 where id=$2',[actionRow.description_ciphertext,actionRow.id])
    await assert.rejects(()=>deleteCoachingPlanAction(config,b,actionRow.id,{confirmed:true}),err=>err.code==='COACHING_PLAN_ACTION_NOT_FOUND')
    await assert.rejects(()=>deleteCoachingPlanAction(config,c,actionRow.id,{confirmed:false}),err=>err.code==='COACHING_PLAN_CONFIRMATION_REQUIRED')
    assert.equal((await deleteCoachingPlanAction(config,c,actionRow.id,{confirmed:true})).deleted,true)
    assert.equal((await db.query("select count(*)::int as n from app_private.coaching_life_plan_changes where account_id=$1 and entity_kind='action' and entity_id=$2",[C,actionRow.id])).rows[0].n,0)
    assert.equal((await db.query('select count(*)::int as n from app_private.coaching_action_items where account_id=$1',[C])).rows[0].n,0)
    assert.match((await db.query('select source_key from app_private.coaching_erased_action_receipts where account_id=$1',[C])).rows[0].source_key,/^[a-f0-9]{64}$/)
    assert.equal((await rawAs(b,'hh_app_backend',client=>client.query('select * from app_private.coaching_erased_action_receipts'))).rowCount,0)
    assert.equal((await readCoachingReport(config,c,one.id)).report.id,one.id)
    await assert.rejects(()=>importCoachingReportActions(config,c,planRequest),err=>err.code==='COACHING_PLAN_ACTION_DELETED')
    await assert.rejects(()=>importCoachingReportActions(config,c,{...planRequest,reportId:one.id.toUpperCase()}),err=>err.code==='COACHING_PLAN_ACTION_DELETED')
    await db.query('delete from app_private.coaching_life_plans where account_id=$1',[C])
    const cipher=(await db.query('select report_ciphertext from app_private.coaching_report_versions where account_id=$1',[C])).rows[0].report_ciphertext
    assert.equal(cipher.includes('Make room for rest'),false)
    const consent=(await db.query("select accepted from app_private.coaching_session_consents where account_id=$1 and session_id=$2 and consent_type='report_storage'",[C,request.sessionId])).rows
    assert.equal(consent.length,3);assert.equal(consent.filter(event=>event.accepted).length,2)
    assert.equal((await exportCoachingReports(config,c)).reports.length,1)
    const otherReport=randomUUID()
    await rawAs(c,'hh_app_backend',client=>client.query("insert into app_private.coaching_reports(id,account_id,session_id,report_kind,authorship,schema_version,locale,status,report_ciphertext,evidence_manifest_ciphertext,content_hash,current_revision,confirmed_at) values($1,$2,$3,'human_specialist','human','other','en','confirmed',$4,$4,$5,1,now())",[otherReport,C,request.sessionId,'x'.repeat(128),'a'.repeat(64)]))
    await assert.rejects(()=>exportCoachingReports(config,c),err=>err.code==='PRIVATE_DATA_UNAVAILABLE')
    await assert.rejects(()=>deleteCoachingReport(config,c,otherReport,{confirmed:true}),err=>err.code==='COACHING_REPORT_NOT_FOUND')
    assert.equal((await rawAs(c,'hh_app_backend',client=>client.query('delete from app_private.coaching_reports where id=$1',[otherReport]))).rowCount,1)
    await assert.rejects(()=>deleteCoachingReport(config,c,one.id,{confirmed:false}),err=>err.code==='COACHING_REPORT_CONFIRMATION_REQUIRED')
    assert.equal((await deleteCoachingReport(config,c,one.id,{confirmed:true})).deleted,true)
    assert.equal((await listCoachingReports(config,c)).reports.length,0)
    await assert.rejects(()=>saveCoachingReport(config,c,request),err=>err.code==='COACHING_REPORT_DELETED')
    // Recreate the source row with the same revision while another save waits.
    // A pre-lock read would save the old session despite its replacement.
    const replacement=structuredClone(state.course)
    replacement.current.id=randomUUID()
    const replacementCipher=seal(replacement,{accountId:C,recordId:C,field:'personal.coaching'},config)
    const observer=await adminClient()
    try{
      await db.query('begin')
      await db.query('delete from app_private.personal_coaching_sessions where account_id=$1',[C])
      await db.query('insert into app_private.personal_coaching_sessions(account_id,payload_ciphertext,revision) values($1,$2,$3)',[C,replacementCipher,state.revision])
      const waiting=saveCoachingReport(config,c,{...request,operationId:randomUUID()}).then(value=>({value}),error=>({error}))
      let blocked=false
      for(let attempt=0;attempt<100&&!blocked;attempt++){
        const result=await observer.query("select exists(select 1 from pg_stat_activity where application_name='holistic-house-app' and cardinality(pg_blocking_pids(pid))>0) as blocked")
        blocked=result.rows[0].blocked
        if(!blocked)await new Promise(resolve=>setTimeout(resolve,20))
      }
      assert.equal(blocked,true,'save must be waiting on the replacing transaction')
      await db.query('commit')
      const outcome=await waiting
      assert.equal(outcome.error?.code,'COACHING_REPORT_SESSION_NOT_FOUND')
      assert.equal((await db.query('select count(*)::int as count from app_private.coaching_reports where account_id=$1',[C])).rows[0].count,0)
    }finally{await db.query('rollback').catch(()=>{});await observer.end()}
  }finally{await db.query('delete from auth.users where id=$1',[C]);await db.end()}
})
test('snapshot SQL uses exact definition-scale identity and retains source security', async t => {
  const db = await adminClient()
  try {
    await verifySnapshotDimensionIdentity(db, t)
  } finally {
    await db.end()
  }
})
test('actual grants: own reads allowed; account status and identity updates denied', async () => {
  assert.equal(
    (await rawAs(a, 'authenticated', (db) => db.query('select id from app.accounts'))).rows.length,
    1,
  )
  await assert.rejects(
    () =>
      rawAs(a, 'authenticated', (db) =>
        db.query("update app.accounts set status='active' where id=$1", [A]),
      ),
    (e) => e.code === '42501',
  )
  await assert.rejects(
    () =>
      rawAs(a, 'authenticated', (db) =>
        db.query('update app.accounts set id=$1 where id=$2', [B, A]),
      ),
    (e) => e.code === '42501',
  )
  assert.equal(
    (await rawAs(a, 'authenticated', (db) => db.query('select * from app.assessment_results'))).rows
      .length,
    0,
  )
  assert.equal(
    (await rawAs(a, 'authenticated', (db) => db.query('select * from app.profile_snapshots'))).rows
      .length,
    0,
  )
})
test('Psi-Monitoring mood is private/idempotent and Weekly Pulse persists through the canonical runner', async () => {
  const operationId = randomUUID()
  const firstMood = await repo.moodCheckin(a, {
    mood: 'sad',
    category: null,
    timezone: 'America/Toronto',
    sourceSurface: 'monitoring',
    operationId,
  })
  const updatedMood = await repo.moodCheckin(a, {
    mood: 'sad',
    category: 'energy',
    timezone: 'America/Toronto',
    sourceSurface: 'monitoring',
    operationId,
  })
  assert.equal(updatedMood.id, firstMood.id)
  assert.equal(updatedMood.category, 'energy')
  assert.equal((await repo.bootstrap(a)).moodCheckins[0].id, firstMood.id)
  assert.equal(
    (await rawAs(b, 'authenticated', (db) => db.query('select id from app.mood_checkins'))).rows.length,
    0,
  )

  const weeklyRun = await start(v2Actor, weekly)
  const weeklySaved = await repo.saveRun(v2Actor, weeklyRun.id, {
    answers: answer(weekly, 5),
    context: {},
    progress: weekly.questions.length,
    expectedRevision: weeklyRun.revision,
    operationId: randomUUID(),
  })
  const weeklyResult = await repo.submitRun(v2Actor, weeklyRun.id, {
    expectedRevision: weeklySaved.revision,
  })
  assert.equal(weeklyResult.definitionKey, 'hh-weekly-pulse')
  assert.equal(weeklyResult.dimensions.length, 8)
  assert.deepEqual(
    [...new Set(weeklyResult.dimensions.map((dimension) => dimension.dimensionClass))].sort(),
    ['function', 'resources', 'state', 'symptoms'],
  )

  const guestRepo = createGuestRepository(config)
  const credential = createGuestCredential()
  await guestRepo.createSession(credential, {
    adult: true,
    necessary: true,
    uiLocale: 'en',
    timezone: 'America/Toronto',
  })
  const guestMood = await guestRepo.moodCheckin(credential, {
    mood: 'happy',
    category: 'relationships',
    timezone: 'America/Toronto',
    sourceSurface: 'cabinet_landing',
    operationId: randomUUID(),
  })
  assert.equal(guestMood.mood, 'happy')
  assert.equal((await guestRepo.bootstrap(credential)).moodCheckins.length, 1)
})

test('explicit save can bind one legacy Client to one Google Account without silent reassignment', async () => {
  const legacyClientId = randomUUID()
  const sourceId = randomUUID()
  const first = await transaction(config, a, (db) =>
    bindLegacyClientToAccount(db, a, {
      legacyClientId,
      sourceKind: 'legacy_document',
      sourceId,
    }),
  )
  assert.equal(first.legacyClientId, legacyClientId)
  assert.equal(first.linked, true)

  const repeated = await transaction(config, a, (db) =>
    bindLegacyClientToAccount(db, a, {
      legacyClientId,
      sourceKind: 'legacy_document',
      sourceId,
    }),
  )
  assert.equal(repeated.linked, true)

  await assert.rejects(
    () =>
      transaction(config, b, (db) =>
        bindLegacyClientToAccount(db, b, {
          legacyClientId,
          sourceKind: 'legacy_document',
          sourceId,
        }),
      ),
    (error) => error?.code === 'CLIENT_ACCOUNT_ALREADY_LINKED',
  )

  const db = await adminClient()
  try {
    const row = (
      await db.query(
        'select account_id from app_private.client_account_bindings where legacy_client_id=$1',
        [legacyClientId],
      )
    ).rows[0]
    assert.equal(row.account_id, A)
  } finally {
    await db.end()
  }
})

test('private receipt save links legacy Client to one Account and reopens from Google Cabinet', async () => {
  const legacyClientId = randomUUID()
  const record = {
    ...createPaymentDocument(
      {
        patientName: 'Synthetic Receipt Client',
        dateOfService: '2026-10-05',
        dateIssued: '2026-10-05',
        amount: '125.50',
        service: 'Synthetic consultation',
        paymentStatus: 'received',
        status: 'active',
      },
      '2026-10-05T18:00:00.000Z',
    ),
    clientId: legacyClientId,
  }
  const store = createMemoryPrescriptionStore([record])

  const intent = await createLegacyDocumentSaveIntent(config, record, randomUUID())
  const db = await adminClient()
  let proof
  try {
    proof = (
      await db.query(
        'select browser_secret_hash from app_private.save_intents where id=$1',
        [intent.id],
      )
    ).rows[0]?.browser_secret_hash
  } finally {
    await db.end()
  }
  assert.match(proof, /^[a-f0-9]{64}$/)

  const saved = await commitLegacyDocumentSaveIntent(config, store, a, intent.id, proof)
  const opened = await readSavedDocument(config, store, a, saved.id, 'en')
  assert.equal(opened.kind, 'receipt')
  assert.equal(opened.document.patientName, 'Synthetic Receipt Client')
  assert.equal(opened.document.amount, 12550)

  const verifyDb = await adminClient()
  try {
    const binding = (
      await verifyDb.query(
        'select account_id from app_private.client_account_bindings where legacy_client_id=$1',
        [legacyClientId],
      )
    ).rows[0]
    assert.equal(binding.account_id, A)
    const ref = (
      await verifyDb.query(
        'select account_id,source_document_id,legacy_client_id,source_hash from app.saved_documents where id=$1',
        [saved.id],
      )
    ).rows[0]
    assert.deepEqual(ref, {
      account_id: A,
      source_document_id: record.id,
      legacy_client_id: legacyClientId,
      source_hash: legacyDocumentSourceHash(record),
    })
  } finally {
    await verifyDb.end()
  }

  const secondIntent = await createLegacyDocumentSaveIntent(config, record, randomUUID())
  const proofDb = await adminClient()
  let secondProof
  try {
    secondProof = (
      await proofDb.query(
        'select browser_secret_hash from app_private.save_intents where id=$1',
        [secondIntent.id],
      )
    ).rows[0]?.browser_secret_hash
  } finally {
    await proofDb.end()
  }
  await assert.rejects(
    () => commitLegacyDocumentSaveIntent(config, store, b, secondIntent.id, secondProof),
    (error) => error?.code === 'CLIENT_ACCOUNT_ALREADY_LINKED',
  )
})

test('blocked account cannot self-unblock or create/read private results', async () => {
  const db = await adminClient()
  try {
    await db.query("update app.accounts set status='blocked' where id=$1", [B])
    await assert.rejects(
      () =>
        rawAs(b, 'authenticated', (q) =>
          q.query("update app.accounts set status='active' where id=$1", [B]),
        ),
      (e) => e.code === '42501',
    )
    await assert.rejects(() => start(b), /ACCOUNT_UNAVAILABLE/)
    assert.equal(
      (await rawAs(b, 'authenticated', (q) => q.query('select * from app.assessment_runs'))).rows
        .length,
      0,
    )
  } finally {
    await db.query("update app.accounts set status='active' where id=$1", [B])
    await db.end()
  }
})
test('durable result and one snapshot survive repository reconstruction; B cannot read A', async () => {
  const run = await save(await start())
  firstResult = await repo.submitRun(a, run.id, { expectedRevision: run.revision })
  assert.equal(firstResult.accountId, A)
  assert.equal(firstResult.dimensions.length, 5)
  assert.deepEqual(await createAppRepository(config).getResult(a, firstResult.id), firstResult)
  assert.equal(
    (await rawAs(a, 'authenticated', (q) => q.query('select id from app.assessment_results'))).rows
      .length,
    1,
  )
  assert.equal(
    (await rawAs(b, 'authenticated', (q) => q.query('select id from app.assessment_results'))).rows
      .length,
    0,
  )
  await assert.rejects(() => repo.getResult(b, firstResult.id), /NOT_FOUND/)
  await assert.rejects(
    () =>
      rawAs(a, 'authenticated', (q) =>
        q.query(
          'insert into app.profile_snapshots(id,account_id,generating_result_id,dimensions) values($1,$2,$3,$4)',
          [randomUUID(), A, firstResult.id, '[]'],
        ),
      ),
    (e) => e.code === '42501',
  )
})
test('simultaneous saves accept one revision; concurrent submit returns one result', async () => {
  const run = await start(),
    writes = await Promise.allSettled([save(run, a, 4), save(run, a, 5)])
  assert.equal(writes.filter((x) => x.status === 'fulfilled').length, 1)
  assert.match(writes.find((x) => x.status === 'rejected').reason.message, /REVISION_CONFLICT/)
  const saved = writes.find((x) => x.status === 'fulfilled').value
  const [one, two] = await Promise.all([
    repo.submitRun(a, saved.id, { expectedRevision: saved.revision }),
    repo.submitRun(a, saved.id, { expectedRevision: saved.revision }),
  ])
  assert.equal(one.id, two.id)
  assert.equal(
    (
      await rawAs(a, 'authenticated', (q) =>
        q.query('select id from app.profile_snapshots where generating_result_id=$1', [one.id]),
      )
    ).rows.length,
    1,
  )
})
test('uncertain save retry is idempotent; same key with different content conflicts', async () => {
  const run = await start(),
    body = {
      answers: answer(en, 2),
      context: { note: 'Synthetic private note' },
      progress: 1,
      expectedRevision: run.revision,
      operationId: randomUUID(),
    }
  const one = await repo.saveRun(a, run.id, body),
    two = await repo.saveRun(a, run.id, body)
  assert.equal(one.revision, two.revision)
  await assert.rejects(
    () => repo.saveRun(a, run.id, { ...body, progress: 2 }),
    /IDEMPOTENCY_CONFLICT/,
  )
  const db = await adminClient()
  try {
    const row = (
      await db.query('select context_ciphertext,answers from app.assessment_runs where id=$1', [
        run.id,
      ])
    ).rows[0]
    assert.ok(!row.context_ciphertext.includes('Synthetic private note'))
    assert.ok(!JSON.stringify(row.answers).includes('Synthetic private note'))
  } finally {
    await db.end()
  }
  await repo.discardRun(a, run.id, { expectedRevision: one.revision })
})
test('draft source cannot be rebound; submitted answer/result content is immutable', async () => {
  const run = await start(),
    saved = await save(run)
  await assert.rejects(
    () =>
      transaction(config, a, (q) =>
        q.query(
          'update app.assessment_runs set assessment_version_id=$2,revision=revision+1 where id=$1',
          [run.id, ru.id],
        ),
      ),
    /IMMUTABLE_IDENTITY/,
  )
  const result = await repo.submitRun(a, run.id, { expectedRevision: saved.revision })
  await assert.rejects(
    () =>
      repo.saveRun(a, run.id, {
        answers: {},
        context: {},
        progress: 0,
        expectedRevision: saved.revision + 2,
        operationId: randomUUID(),
      }),
    /IMMUTABLE_RUN/,
  )
  await assert.rejects(
    () =>
      rawAs(a, 'authenticated', (q) =>
        q.query('update app.assessment_results set dimensions=$1 where id=$2', ['[]', result.id]),
      ),
    (e) => e.code === '42501',
  )
})
test('injected snapshot failure rolls back provisional submission and result', async () => {
  const run = await save(await start()),
    db = await adminClient()
  try {
    await db.query(
      "create function app_private.ci_fail_snapshot() returns trigger language plpgsql as $$ begin raise exception 'CI_INJECTED_FAILURE'; end $$;create trigger ci_fail_snapshot before insert on app.profile_snapshots for each row execute function app_private.ci_fail_snapshot();",
    )
    await assert.rejects(
      () => repo.submitRun(a, run.id, { expectedRevision: run.revision }),
      /CI_INJECTED_FAILURE/,
    )
    assert.equal((await repo.getRun(a, run.id)).status, 'in_progress')
    assert.equal(
      (await db.query('select id from app.assessment_results where run_id=$1', [run.id])).rows
        .length,
      0,
    )
  } finally {
    await db.query(
      'drop trigger if exists ci_fail_snapshot on app.profile_snapshots;drop function if exists app_private.ci_fail_snapshot()',
    )
    await db.end()
  }
  await repo.submitRun(a, run.id, { expectedRevision: run.revision })
})
test('submit racing autosave cannot silently include a newer unacknowledged revision', async () => {
  const saved = await save(await start()),
    attempts = await Promise.allSettled([
      repo.submitRun(a, saved.id, { expectedRevision: saved.revision }),
      repo.saveRun(a, saved.id, {
        answers: { 'state.tension': 9 },
        context: {},
        progress: 5,
        expectedRevision: saved.revision,
        operationId: randomUUID(),
      }),
    ])
  assert.equal(attempts.filter((x) => x.status === 'fulfilled').length, 1)
  const current = await repo.getRun(a, saved.id)
  if (current.status === 'in_progress')
    await repo.submitRun(a, saved.id, { expectedRevision: current.revision })
})
test('a second instrument carries only unaffected axes with their original dates', async () => {
  const p = await save(await start(a, mini)),
    traitResult = await repo.submitRun(a, p.id, { expectedRevision: p.revision }),
    state = await save(await start()),
    stateResult = await repo.submitRun(a, state.id, { expectedRevision: state.revision }),
    bootstrap = await repo.bootstrap(a),
    dimensions = bootstrap.snapshot.dimensions
  assert.equal(dimensions.length, 10)
  assert.equal(new Set(dimensions.map((d) => d.key)).size, 10)
  assert.ok(
    dimensions
      .filter((d) => d.dimensionClass === 'trait')
      .every((d) => d.measurementAt === traitResult.measurementAt && !d.remeasured),
  )
  assert.ok(
    dimensions
      .filter((d) => d.dimensionClass === 'state')
      .every((d) => d.sourceResultId === stateResult.id && d.remeasured),
  )
})
test('master network approval, publication and practitioner isolation use the existing request model', async () => {
  let practitioner = await practiceRepo.saveProfile(a, {
    profile: {
      displayName: 'Practitioner A',
      professionalTitle: 'Synthetic practitioner',
      shortBio: 'Synthetic public profile for isolated database testing.',
      fullBio: '',
      languages: ['en','ru'],
      city: 'Toronto',
      region: 'Ontario',
      country: 'Canada',
      formats: ['online'],
      areas: ['personal_development'],
      methods: ['Synthetic method'],
      yearsExperience: 1,
      websiteUrl: '',
      socialUrls: [],
      photoPath: '',
    },
  })
  practitioner = await practiceRepo.submitProfile(a, { expectedRevision: practitioner.revision })
  practitioner = await practiceRepo.moderateProfile(practitioner.id, { action: 'approve' })
  assert.equal(practitioner.status, 'approved')

  const credential = await practiceRepo.saveCredential(a, null, {
    title: 'Synthetic credential',
    issuer: 'Synthetic Institute',
    jurisdiction: 'Ontario',
    reference: 'TEST-1',
    public: true,
    expiresOn: null,
  })
  assert.equal((await practiceRepo.moderateCredential(credential.id, { action: 'verify' })).verificationStatus, 'verified')

  let service = await practiceRepo.saveService(a, null, {
    draft: {
      copy: {
        en: { title: 'Synthetic coaching session', shortDescription: 'Synthetic EN description.', description: 'Synthetic EN description.' },
        ru: { title: 'Синтетическая сессия', shortDescription: 'Синтетическое описание.', description: 'Синтетическое описание.' },
      },
      areaKey: 'personal_development',
      offeringType: 'session',
      deliveryFormat: 'online',
      locationLabel: '',
      languages: ['en','ru'],
      pricingMode: 'contact',
      confirmedPrice: null,
      currency: '',
      durationMinutes: 60,
      imagePath: '',
    },
  })
  service = await practiceRepo.submitService(a, service.id, { expectedRevision: service.revision })
  service = await practiceRepo.moderateService(service.id, { action: 'approve' })
  assert.equal(service.status, 'published')
  const publicService = (await practiceRepo.listPublicServices('en')).find(item => item.id === service.id)
  assert.equal(publicService.practitionerName, 'Practitioner A')

  const request = await repo.createRequest(b, {
    serviceId: service.id,
    operationId: randomUUID(),
    contact: 'b@example.invalid',
    message: 'Synthetic multi-practitioner request',
    shareResultId: null,
    shareConfirmed: false,
  })
  assert.equal(request.sharedExcerpt, null)
  assert.ok((await practiceRepo.getMyPractice(a)).requests.some(item => item.id === request.id))

  let second = await practiceRepo.saveProfile(b, {
    profile: {
      displayName: 'Practitioner B',
      professionalTitle: 'Synthetic second practitioner',
      shortBio: 'Second synthetic practitioner.',
      fullBio: '',
      languages: ['en'],
      city: '',
      region: '',
      country: '',
      formats: ['online'],
      areas: ['business_money'],
      methods: [],
      yearsExperience: null,
      websiteUrl: '',
      socialUrls: [],
      photoPath: '',
    },
  })
  second = await practiceRepo.submitProfile(b, { expectedRevision: second.revision })
  await practiceRepo.moderateProfile(second.id, { action: 'approve' })
  assert.equal((await practiceRepo.getMyPractice(b)).requests.length, 0)
})

test('selected public master alias: real owner transaction, collision, RLS and old URL permanence',async()=>{
  const before=await practiceRepo.getMyPractice(a)
  const originalSlug=before.practitioner.slug
  const first='qa-master-a'
  const second='qa-master-a-renamed'
  assert.deepEqual(await practiceRepo.checkPublicAlias(a,first),{
    alias:first,available:true,mine:false,
  })
  assert.deepEqual(await practiceRepo.savePublicAlias(a,{alias:first}),{
    alias:first,changed:true,
  })
  assert.equal((await practiceRepo.getMyPractice(a)).practitioner.publicAlias,first)
  assert.equal(await practiceRepo.resolvePublicAlias(first),originalSlug)
  assert.equal((await practiceRepo.checkPublicAlias(b,first)).available,false)
  await assert.rejects(()=>practiceRepo.savePublicAlias(b,{alias:first}),e=>e?.code==='ALIAS_TAKEN')
  await assert.rejects(()=>practiceRepo.savePublicAlias(a,{alias:'admin'}),e=>e?.code==='ALIAS_RESERVED')
  await assert.rejects(()=>practiceRepo.savePublicAlias(a,{alias:'bad--alias'}),e=>e?.code==='INVALID_ALIAS')
  await assert.rejects(()=>rawAs(a,'authenticated',db=>db.query(
    'select alias from app.practitioner_profile_aliases'
  )),e=>e?.code==='42501')
  const unauthorized=await rawAs(b,'hh_app_backend',db=>db.query(
    'update app.practitioner_profile_aliases set is_primary=false where alias=$1',[first],
  ))
  assert.equal(unauthorized.rowCount,0,'Other masters cannot change this URL even with the backend SQL role')
  assert.deepEqual(await practiceRepo.savePublicAlias(a,{alias:second}),{
    alias:second,changed:true,
  })
  assert.equal((await practiceRepo.getMyPractice(a)).practitioner.publicAlias,second)
  assert.equal(await practiceRepo.resolvePublicAlias(first),originalSlug,
    'Previously shared/printed link must keep working')
  assert.equal(await practiceRepo.resolvePublicAlias(second),originalSlug)
  assert.equal((await practiceRepo.checkPublicAlias(a,first)).mine,true)
  assert.equal((await practiceRepo.checkPublicAlias(b,first)).available,false)
})

test('article folders: real database ownership, search metadata, archival safety and public draft privacy',async()=>{
 const articleRepo=createArticleRepository(config)
 const folder=await articleRepo.createFolder(a,{name:'Synthetic QA Remedy Cards'})
 assert.equal(folder.name,'Synthetic QA Remedy Cards')
 await assert.rejects(()=>articleRepo.createFolder(a,{name:' synthetic qa remedy cards '}),{code:'FOLDER_EXISTS'})
 const article=await articleRepo.save(a,null,{
  draft:{
   locale:'ru',title:'Synthetic QA article',
   excerpt:'Synthetic article for checking owner-only folders and private publication.',
   body:'## Описание\n\n'+('Тестовый безопасный материал для проверки структуры. ').repeat(7),
   coverPath:'',sourceUrls:[],linkedServiceIds:[],tags:['Тест','Test'],
  },
  folderId:folder.id,
 })
 assert.equal(article.folderId,folder.id)
 assert.deepEqual(article.draft.tags,['Тест','Test'])
 const mine=await articleRepo.library(a)
 assert.ok(mine.folders.some(x=>x.id===folder.id))
 assert.ok(mine.items.some(x=>x.id===article.id))
 const others=await articleRepo.library(b)
 assert.equal(others.items.some(x=>x.id===article.id),false)
 assert.equal(others.folders.some(x=>x.id===folder.id),false)
 await assert.rejects(()=>articleRepo.renameFolder(b,folder.id,{name:'Not yours',expectedRevision:0}),
   e=>['REVISION_CONFLICT','PRACTITIONER_REQUIRED'].includes(e.code))
 const renamed=await articleRepo.renameFolder(a,folder.id,{name:'Renamed QA folder',expectedRevision:folder.revision})
 assert.equal(renamed.name,'Renamed QA folder')
 assert.equal(renamed.revision,1)
 assert.equal((await articleRepo.publicList('ru')).some(x=>x.id===article.id),false)
 await articleRepo.removeFolder(a,renamed.id)
 const after=(await articleRepo.library(a)).items.find(x=>x.id===article.id)
 assert.equal(after.folderId,null,'folder deletion must keep its linked article in Unfiled')
 assert.equal((await articleRepo.publicList('ru')).some(x=>x.id===article.id),false)
 const submitted=await articleRepo.submit(a,article.id,{expectedRevision:after.revision})
 assert.equal(submitted.status,'submitted')
 const approved=await articleRepo.moderate(article.id,{action:'approve'})
 assert.equal(approved.status,'published')
 const publicArticle=await articleRepo.publicArticle('ru',article.slug)
 assert.equal(publicArticle.published.title,'Synthetic QA article')
 assert.equal(Object.hasOwn(publicArticle,'draft'),false)
 assert.equal(Object.hasOwn(publicArticle,'folderId'),false)
 assert.equal(Object.hasOwn(publicArticle,'reviewNote'),false)
 const publicList=(await articleRepo.publicList('ru')).find(x=>x.id===article.id)
 assert.ok(publicList)
 assert.equal(Object.hasOwn(publicList,'draft'),false)
 const changed=await articleRepo.save(a,article.id,{
  expectedRevision:approved.revision,
  folderId:null,
  draft:{...approved.draft,body:approved.draft.body+'\n\nPRIVATE_PENDING_CHANGES'},
 })
 assert.notEqual(changed.draft.body,approved.published.body)
 const publishedAgain=await articleRepo.publicArticle('ru',article.slug)
 assert.equal(publishedAgain.published.body,approved.published.body)
 assert.equal(Object.hasOwn(publishedAgain,'draft'),false)
 await articleRepo.archive(a,article.id,{expectedRevision:changed.revision})
 await assert.rejects(()=>articleRepo.publicArticle('ru',article.slug),{code:'NOT_FOUND'})
})

test('public service funnel stores daily clicks and keeps practitioner report private', async () => {
  const owned=(await practiceRepo.getMyPractice(a)).services.find(s=>s.status==='published')
  assert.ok(owned,'Fixture must contain published service for Practitioner A')
  await practiceRepo.recordPublicServiceEvent(owned.id,'impression')
  await practiceRepo.recordPublicServiceEvent(owned.id,'order')
  await practiceRepo.recordPublicServiceEvent(owned.id,'whatsapp')
  await practiceRepo.recordPublicServiceEvent(owned.id,'telegram')
  await assert.rejects(
    () => practiceRepo.recordPublicServiceEvent(randomUUID(),'order'),
    error => error?.code === 'NOT_FOUND',
  )

  const admin=await adminClient()
  try {
    await admin.query(`
      insert into app_private.service_funnel_daily (service_id,day,impressions,order_clicks,whatsapp_clicks,telegram_clicks)
      values ($1,(now() at time zone 'America/Toronto')::date-1,9,4,2,1)
    `,[owned.id])
  } finally { await admin.end() }
  const own=(await practiceRepo.getMyPractice(a)).serviceAnalytics
  const item=own.services.find(s=>s.id===owned.id)
  assert.deepEqual(item.yesterday,{impressions:9,orders:4,whatsapp:2,telegram:1})
  assert.deepEqual(item.week,{impressions:9,orders:4,whatsapp:2,telegram:1})
  assert.equal((await practiceRepo.getMyPractice(b)).serviceAnalytics.services.some(s=>s.id===owned.id),false)
  await assert.rejects(
    () => rawAs(a,'authenticated',db=>db.query('select * from app_private.service_funnel_daily')),
    error => error?.code === '42501',
  )
})

test('isolated service photos fixture matches the observed existing JSON-array contract', async () => {
  const owned = (await practiceRepo.getMyPractice(a)).services.find(service => service.status === 'published')
  assert.ok(owned, 'Use the existing synthetic published-service fixture')
  assert.deepEqual(owned.photos, [], 'The existing column defaults to an empty JSON array')
  const db = await adminClient()
  try {
    await db.query('begin')
    const photos = Array.from({ length: 5 }, (_, index) => `https://example.invalid/synthetic-photo-${index}.jpg`)
    const result = await db.query('update app.service_offerings set photos=$1::jsonb where id=$2 returning photos', [JSON.stringify(photos), owned.id])
    assert.deepEqual(result.rows[0].photos, photos)
    for (const [invalid, code] of [[{}, '23514'], [Array(6).fill('synthetic'), '23514'], [null, '23502']]) {
      await db.query('savepoint invalid_photos')
      await assert.rejects(
        db.query('update app.service_offerings set photos=$1::jsonb where id=$2', [invalid === null ? null : JSON.stringify(invalid), owned.id]),
        error => error.code === code,
      )
      await db.query('rollback to savepoint invalid_photos')
      assert.deepEqual((await db.query('select photos from app.service_offerings where id=$1', [owned.id])).rows[0].photos, photos)
    }
  } finally {
    await db.query('rollback')
    await db.end()
  }
  assert.deepEqual((await practiceRepo.getMyPractice(a)).services.find(service => service.id === owned.id).photos, [])
})

test('requests are idempotent and share only an explicit excerpt; unshare and cancel work', async () => {
  const payload = {
      serviceId: APP_SERVICES[0].id,
      operationId: randomUUID(),
      contact: 'synthetic@example.invalid',
      message: 'Private synthetic message',
      shareResultId: firstResult.id,
      shareConfirmed: true,
    },
    request = await repo.createRequest(a, payload)
  assert.equal((await repo.createRequest(a, payload)).id, request.id)
  await assert.rejects(
    () => repo.createRequest(b, { ...payload, operationId: randomUUID() }),
    /NOT_FOUND/,
  )
  const found = (await repo.inbox()).find((r) => r.id === request.id)
  assert.equal(found.contact, payload.contact)
  assert.equal(found.sharedExcerpt.resultId, firstResult.id)
  assert.equal(found.answers, undefined)
  const next = await repo.inboxUpdate(request.id, {
      status: 'contacted',
      expectedRevision: request.revision,
    }),
    unshared = await repo.updateRequest(a, request.id, {
      action: 'unshare',
      expectedRevision: next.revision,
    })
  assert.equal((await repo.inbox()).find((r) => r.id === request.id).sharedExcerpt, null)
  const cancelled = await repo.updateRequest(a, request.id, {
    action: 'cancel',
    expectedRevision: unshared.revision,
  })
  assert.equal(cancelled.status, 'cancelled')
  // SELECT FOR UPDATE also applies the UPDATE RLS policy: cancelled requests are not mutable.
  await assert.rejects(
    () => repo.inboxUpdate(request.id, { status: 'closed', expectedRevision: cancelled.revision }),
    /NOT_FOUND/,
  )
  assert.equal((await repo.inbox()).find((r) => r.id === request.id).status, 'cancelled')
})
test('inbox role cannot query accounts/results; wrong recipient sees nothing', async () => {
  await assert.rejects(
    () => rawAs(a, 'hh_app_inbox', (q) => q.query('select * from app.assessment_results')),
    (e) => e.code === '42501',
  )
  await assert.rejects(
    () => rawAs(a, 'hh_app_inbox', (q) => q.query('select * from app.accounts')),
    (e) => e.code === '42501',
  )
  const other = await rawAs(a, 'hh_app_inbox', async (q) => {
    await q.query("select set_config('hh.practitioner_id',$1,true)", [randomUUID()])
    return q.query('select * from app.consultation_requests')
  })
  assert.equal(other.rows.length, 0)
})
test('encrypted context edit and own complete export preserve privacy and revisions', async () => {
  const event = await repo.contextEvent(a, null, {
    label: 'Synthetic move',
    note: 'Sensitive synthetic context',
    occurredAt: '2026-10-01T10:00:00Z',
    timezone: 'America/Toronto',
  })
  await assert.rejects(
    () => repo.contextEvent(b, event.id, { action: 'delete', expectedRevision: 0 }),
    /NOT_FOUND/,
  )
  const updated = await repo.contextEvent(a, event.id, {
    label: 'Synthetic new job',
    note: 'Private update',
    occurredAt: '2026-10-02T10:00:00Z',
    timezone: 'UTC',
    expectedRevision: 0,
  })
  assert.equal(updated.revision, 1)
  const exported = await repo.exportData(a)
  assert.equal(exported.format,'holistic-house-app-export-v1')
  assert.equal(exported.selectedMemory.exportStatus,'schema_unavailable')
  assert.deepEqual(exported.selectedMemory.items,[])
  assert.ok(exported.contextEvents.some((e) => e.label === 'Synthetic new job'))
  assert.ok(exported.results.every((e) => e.accountId === A))
  assert.ok(exported.runs.length >= exported.results.length)
  await repo.contextEvent(a, event.id, { action: 'delete', expectedRevision: 1 })
})
test('revoked session denied even when token expiry is still in the future', async () => {
  const db = await adminClient()
  try {
    await db.query('delete from auth.sessions where id=$1', [SB])
    await assert.rejects(() => repo.bootstrap(b), /SIGN_IN_REQUIRED/)
    assert.equal(
      (await rawAs(b, 'authenticated', (q) => q.query('select * from app.accounts'))).rows.length,
      0,
    )
  } finally {
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [SB, B])
    await db.end()
  }
})
test('guest result save is explicit, idempotent and preserves an existing account draft', async () => {
  const guestRepo = createGuestRepository(config)
  const credential = createGuestCredential()
  await guestRepo.createSession(credential, {
    adult: true,
    necessary: true,
    uiLocale: 'en',
    timezone: 'UTC',
  })
  let guestRun = await guestRepo.startRun(credential, {
    definitionKey: en.key,
    definitionVersion: en.version,
    instrumentLocale: en.instrumentLocale,
    operationId: randomUUID(),
  })
  guestRun = await guestRepo.saveRun(credential, guestRun.id, {
    answers: answer(en, 4),
    context: {},
    progress: en.questions.length,
    expectedRevision: guestRun.revision,
    operationId: randomUUID(),
  })
  const guestResult = await guestRepo.submitRun(credential, guestRun.id, {
    expectedRevision: guestRun.revision,
  })
  const intent = await createGuestSaveIntent(config, credential, {
    sourceId: guestResult.id,
    operationId: randomUUID(),
  })
  const admin = await adminClient()
  let proof
  try {
    proof = (
      await admin.query('select browser_secret_hash from app_private.save_intents where id=$1', [intent.id])
    ).rows[0].browser_secret_hash
  } finally {
    await admin.end()
  }

  const accountDraft = await repo.startRun(b, {
    definitionKey: en.key,
    definitionVersion: en.version,
    instrumentLocale: en.instrumentLocale,
    operationId: randomUUID(),
  })
  const saved = await repo.commitGuestSaveIntent(b, { intentId: intent.id, browserProof: proof })
  const replay = await repo.commitGuestSaveIntent(b, { intentId: intent.id, browserProof: proof })
  assert.equal(replay.id, saved.id)
  assert.equal(saved.measurementAt, guestResult.measurementAt)
  const after = await repo.bootstrap(b)
  assert.ok(after.runs.some((run) => run.id === accountDraft.id))
  assert.equal(after.results.filter((result) => result.id === saved.id).length, 1)
  assert.equal(
    (
      await rawAs(a, 'authenticated', (db) =>
        db.query('select id from app.assessment_results where id=$1', [saved.id]),
      )
    ).rows.length,
    0,
  )
})
test('housekeeping removes expired guest payloads but preserves committed retry receipt', async () => {
  const guestRepo = createGuestRepository(config)
  const credential = createGuestCredential()
  await guestRepo.createSession(credential, {
    adult: true,
    necessary: true,
    uiLocale: 'en',
    timezone: 'UTC',
  })
  let run = await guestRepo.startRun(credential, {
    definitionKey: mini.key,
    definitionVersion: mini.version,
    instrumentLocale: mini.instrumentLocale,
    operationId: randomUUID(),
  })
  run = await guestRepo.saveRun(credential, run.id, {
    answers: answer(mini, 3),
    context: {},
    progress: mini.questions.length,
    expectedRevision: run.revision,
    operationId: randomUUID(),
  })
  const result = await guestRepo.submitRun(credential, run.id, {
    expectedRevision: run.revision,
  })
  const intent = await createGuestSaveIntent(config, credential, {
    sourceId: result.id,
    operationId: randomUUID(),
  })
  const admin = await adminClient()
  let proof
  try {
    proof = (
      await admin.query('select browser_secret_hash from app_private.save_intents where id=$1', [intent.id])
    ).rows[0].browser_secret_hash
  } finally {
    await admin.end()
  }
  const saved = await repo.commitGuestSaveIntent(a, { intentId: intent.id, browserProof: proof })

  const expire = await adminClient()
  try {
    await expire.query(
      "update app_private.guest_sessions set created_at=now()-interval '8 days',expires_at=now()-interval '1 second' where id=$1",
      [credential.id],
    )
  } finally {
    await expire.end()
  }

  const cleaned = await runAppHousekeeping(config, { batchSize: 100 })
  assert.equal(cleaned.status, 'completed')
  assert.ok(cleaned.guestSessionsDeleted >= 1)

  const verify = await adminClient()
  try {
    assert.equal(
      (await verify.query('select count(*)::int as count from app_private.guest_sessions where id=$1', [credential.id])).rows[0].count,
      0,
    )
    assert.equal(
      (await verify.query('select count(*)::int as count from app_private.guest_results where id=$1', [result.id])).rows[0].count,
      0,
    )
    const receipt = (
      await verify.query(
        'select status,source_guest_session_id,resource_id from app_private.save_intents where id=$1',
        [intent.id],
      )
    ).rows[0]
    assert.equal(receipt.status, 'committed')
    assert.equal(receipt.source_guest_session_id, null)
    assert.equal(receipt.resource_id, saved.id)
  } finally {
    await verify.end()
  }

  const replay = await repo.commitGuestSaveIntent(a, { intentId: intent.id, browserProof: proof })
  assert.equal(replay.id, saved.id)
  const status = await appHousekeepingStatus(config)
  assert.equal(status.id, cleaned.id)
})
test('housekeeping records failed attempts and limits dependent guest-intent cleanup', async () => {
  assert.equal(typeof maintenance.recordAppHousekeepingFailure, 'function')
  const guestRepo = createGuestRepository(config)
  const credential = createGuestCredential()
  await guestRepo.createSession(credential, {
    adult: true,
    necessary: true,
    uiLocale: 'en',
    timezone: 'UTC',
  })
  let run = await guestRepo.startRun(credential, {
    definitionKey: mini.key,
    definitionVersion: mini.version,
    instrumentLocale: mini.instrumentLocale,
    operationId: randomUUID(),
  })
  run = await guestRepo.saveRun(credential, run.id, {
    answers: answer(mini, 3),
    context: {},
    progress: mini.questions.length,
    expectedRevision: run.revision,
    operationId: randomUUID(),
  })
  const result = await guestRepo.submitRun(credential, run.id, {
    expectedRevision: run.revision,
  })
  for (let index = 0; index < 101; index += 1) {
    await createGuestSaveIntent(config, credential, {
      sourceId: result.id,
      operationId: randomUUID(),
    })
  }
  const expire = await adminClient()
  try {
    await expire.query(
      "update app_private.guest_sessions set created_at=now()-interval '8 days',expires_at=now()-interval '1 second' where id=$1",
      [credential.id],
    )
  } finally {
    await expire.end()
  }

  const first = await runAppHousekeeping(config, { batchSize: 100 })
  assert.equal(first.guestSessionsDeleted, 0)
  assert.equal(first.intentsDeleted, 100)
  const second = await runAppHousekeeping(config, { batchSize: 100 })
  assert.ok(second.guestSessionsDeleted >= 1)

  const failed = await maintenance.recordAppHousekeepingFailure(config)
  assert.equal(failed.status, 'failed')
  const verify = await adminClient()
  try {
    const row = (
      await verify.query('select status,completed_at from app_private.housekeeping_runs where id=$1', [failed.id])
    ).rows[0]
    assert.equal(row.status, 'failed')
    assert.ok(row.completed_at)
  } finally {
    await verify.end()
  }
})
test('report save race binds one account, stays idempotent and rotation does not free ownership', async () => {
  const sourceAssessmentId = '30000000-0000-4000-8000-000000000011'
  const sourceClientId = '30000000-0000-4000-8000-000000000012'
  const reportRecord = {
    id: sourceAssessmentId,
    clientId: sourceClientId,
    kind: 'research_result',
    title: 'Synthetic delivered report',
    occurredOn: '2026-09-20',
    language: 'en',
    sourceName: 'Synthetic source',
    sourceVersion: 'v1',
    description: 'Synthetic description',
    originalResult: 'Synthetic result',
    practitionerComment: 'Synthetic comment',
    relatedDocumentIds: ['30000000-0000-4000-8000-000000000013'],
    status: 'shared',
    revision: 4,
  }
  const store = {
    async findClientAssessment(id) {
      return id === sourceAssessmentId ? { ...reportRecord } : undefined
    },
    async findClientById(id) {
      return id === sourceClientId ? { id, status: 'active' } : undefined
    },
  }
  const issued = await issueReportGrant(config, store, {
    sourceAssessmentId,
    locale: 'en',
    saveAllowed: true,
    expiresInDays: 30,
  })
  const one = await exchangeReportViewer(config, store, {
    selector: issued.selector,
    secret: issued.secret,
  })
  const two = await exchangeReportViewer(config, store, {
    selector: issued.selector,
    secret: issued.secret,
  })
  const intentA = await createReportSaveIntent(config, one.grant, randomUUID())
  const intentB = await createReportSaveIntent(config, two.grant, randomUUID())
  const admin = await adminClient()
  let proofA, proofB
  try {
    const proofs = (
      await admin.query(
        'select id,browser_secret_hash from app_private.save_intents where id=any($1::uuid[])',
        [[intentA.id, intentB.id]],
      )
    ).rows
    proofA = proofs.find((row) => row.id === intentA.id).browser_secret_hash
    proofB = proofs.find((row) => row.id === intentB.id).browser_secret_hash
  } finally {
    await admin.end()
  }

  const raced = await Promise.allSettled([
    commitReportSaveIntent(config, store, a, intentA.id, proofA),
    commitReportSaveIntent(config, store, b, intentB.id, proofB),
  ])
  assert.equal(raced.filter((item) => item.status === 'fulfilled').length, 1)
  assert.equal(raced.filter((item) => item.status === 'rejected').length, 1)
  assert.match(raced.find((item) => item.status === 'rejected').reason.message, /SAVE_UNAVAILABLE/)
  const winnerIndex = raced.findIndex((item) => item.status === 'fulfilled')
  const winner = winnerIndex === 0 ? a : b
  const winnerIntent = winnerIndex === 0 ? intentA : intentB
  const winnerProof = winnerIndex === 0 ? proofA : proofB
  const saved = raced[winnerIndex].value
  const replay = await commitReportSaveIntent(config, store, winner, winnerIntent.id, winnerProof)
  assert.equal(replay.id, saved.id)
  assert.equal(replay.report.title, 'Synthetic delivered report')
  const winnerList = await listPersonalAnalysisReports(config, store, winner)
  const pinned = winnerList.reports.find((item) => item.id === saved.id)
  assert.deepEqual({ title: pinned.title, kind: pinned.kind, unread: pinned.unread, available: pinned.available }, {
    title: 'Synthetic delivered report', kind: 'research_result', unread: true, available: true,
  })
  const loserList = await listPersonalAnalysisReports(config, store, winnerIndex === 0 ? b : a)
  assert.equal(loserList.reports.some((item) => item.id === saved.id), false, 'cross-account report title must not leak')
  const opened = await readSavedReport(config, store, winner, saved.id)
  assert.equal(opened.report.id, sourceAssessmentId)
  assert.equal(opened.report.relatedDocumentIds, undefined)
  const openedList = await listPersonalAnalysisReports(config, store, winner)
  assert.equal(openedList.reports.find((item) => item.id === saved.id)?.unread, false, 'listing does not mark reports as read')

  await assert.rejects(
    () => authorizeReportViewer(config, store, issued.selector, {
      id: one.viewer.id,
      secretHash: createHash('sha256').update(one.viewer.secret).digest('hex'),
    }),
    /REPORT_UNAVAILABLE/,
  )
  await assert.rejects(
    () => exchangeReportViewer(config, store, {
      selector: issued.selector,
      secret: issued.secret,
    }),
    /REPORT_UNAVAILABLE/,
  )
  await assert.rejects(() => rotateReportGrant(config, store, issued.id, 7), /REPORT_UNAVAILABLE/)
  await assert.rejects(
    () =>
      issueReportGrant(config, store, {
        sourceAssessmentId,
        locale: 'en',
        saveAllowed: true,
        expiresInDays: 7,
      }),
    /REPORT_ALREADY_BOUND/,
  )
  const adminAfter = await adminClient()
  try {
    const viewers = (
      await adminAfter.query(
        'select count(*)::int as count from app_private.report_viewer_sessions where grant_id=$1 and revoked_at is not null',
        [issued.id],
      )
    ).rows[0].count
    assert.equal(viewers, 2)
    const grant = (
      await adminAfter.query(
        'select status,bound_account_id from app_private.report_grants where id=$1',
        [issued.id],
      )
    ).rows[0]
    assert.equal(grant.status, 'revoked')
    assert.equal(grant.bound_account_id, winner.id)
    // Unsharing a report invalidates the live source. Existing archive entry remains
    // visible but offers neither content nor a false promise of a downloadable PDF.
    reportRecord.status = 'draft'
    const unavailable = await listPersonalAnalysisReports(config, store, winner)
    const entry = unavailable.reports.find((item) => item.id === saved.id)
    assert.equal(entry.available, false)
    assert.equal(entry.title, undefined)
  } finally {
    await adminAfter.end()
  }
})

test('deletion request disables access without pretending provider data was erased', async () => {
  const result = await repo.requestDeletion(b, { confirmation: 'DELETE' })
  assert.equal(result.status, 'requested')
  assert.equal(result.deleted, false)
  await assert.rejects(() => repo.bootstrap(b), /DELETION_REQUESTED/)
  await assert.rejects(
    () =>
      rawAs(b, 'authenticated', (q) =>
        q.query("update app.accounts set status='active' where id=$1", [B]),
      ),
    (e) => e.code === '42501',
  )
})


function minimumMonitoringAnswers(definition) {
  return Object.fromEntries(
    definition.questions.map((question) => [
      question.id,
      question.min ?? definition.answerScale?.min ?? 0,
    ]),
  )
}

test('every published monitoring test completes through the repository and returns a readable result', async () => {
  const items = MONITORING_CATALOG.filter((item) => item.startable).flatMap(item => {
    const primaryLocale = item.instrumentLocale === 'dynamic' ? 'en' : item.instrumentLocale
    const locales = ['tipi-10', 'k10-nsw-4w'].includes(item.key) ? [primaryLocale, 'ru'] : [primaryLocale]
    return locales.map(instrumentLocale => ({...item,instrumentLocale}))
  })
  assert.ok(items.length >= 42, 'the published catalog should not shrink when adding instruments')
  // Fail with the exact missing source version instead of a late generic 503.
  // This is a read-only CI seed parity check, never a synthetic enrollment.
  const expectedVersions = items.map((item) => {
    const locale = item.instrumentLocale === 'dynamic' ? 'en' : item.instrumentLocale
    const def = getAssessmentDefinition(item.key, item.version, locale)
    return { id: def.id, key: item.key, version: item.version, locale, hash: def.contentHash }
  })
  const admin = await adminClient()
  let storedVersions
  try {
    storedVersions = (await admin.query(
      'select id,content_hash from app.assessment_versions where id=any($1::uuid[])',
      [expectedVersions.map((version) => version.id)],
    )).rows
  } finally {
    await admin.end()
  }
  const actualHashes = new Map(storedVersions.map((row) => [row.id, row.content_hash]))
  const missingVersions = expectedVersions.filter((v) => actualHashes.get(v.id) !== v.hash)
  assert.equal(
    missingVersions.length, 0,
    'UNSEEDED_MONITORING_FIXTURE: ' + missingVersions
      .map((v) => v.key + '@' + v.version + '/' + v.locale)
      .join(', '),
  )

  const created = []

  for (const item of items) {
    const instrumentLocale = item.instrumentLocale === 'dynamic' ? 'en' : item.instrumentLocale
    const definition = getAssessmentDefinition(item.key, item.version, instrumentLocale)
    const run = await repo.startRun(a, {
      definitionKey: definition.key,
      definitionVersion: definition.version,
      instrumentLocale: definition.instrumentLocale,
      operationId: randomUUID(),
    })
    const context = syntheticTraumaContext(definition)
    let ready = run
    if (Object.keys(context).length) {
      await assert.rejects(repo.saveRun(a, run.id, {
        answers: minimumMonitoringAnswers(definition), context: {},
        progress: definition.questions.length, expectedRevision: run.revision,
        operationId: randomUUID(),
      }), error => error.code === 'REQUIRED_CONTEXT')
      await assert.rejects(repo.saveRun(a, run.id, {
        answers: minimumMonitoringAnswers(definition), context,
        progress: definition.questions.length, expectedRevision: run.revision,
        operationId: randomUUID(),
      }), error => error.code === 'REQUIRED_CONTEXT')
      ready = await repo.saveRun(a, run.id, {
        answers: {}, context, progress: 0, expectedRevision: run.revision,
        operationId: randomUUID(),
      })
      assert.deepEqual(ready.context, context)
      assert.deepEqual(ready.answers, {})
    }
    const saved = await repo.saveRun(a, run.id, {
      answers: minimumMonitoringAnswers(definition),
      context,
      progress: definition.questions.length,
      expectedRevision: ready.revision,
      operationId: randomUUID(),
    })
    const result = await repo.submitRun(a, run.id, { expectedRevision: saved.revision })
    assert.equal(result.definitionKey, item.key)
    assert.equal(result.definitionVersion, item.version)
    assert.equal(result.instrumentLocale, instrumentLocale)
    assert.ok(result.dimensions.length > 0, item.key + ' must have result dimensions')
    assert.deepEqual((await repo.getResult(a, result.id)).dimensions, result.dimensions)
    created.push(result.id)
  }

  const bootstrap = await repo.bootstrap(a)
  for (const id of created)
    assert.ok(bootstrap.results.some((result) => result.id === id), id + ' missing from history')
})

test('durable guest and account assessment plans enforce ordered private sequential batteries', async () => {
  const guestRepo = createGuestRepository(config)
  const credential = createGuestCredential()
  const otherCredential = createGuestCredential()
  await Promise.all([credential, otherCredential].map((guest) => guestRepo.createSession(guest, {
    adult: true,
    necessary: true,
    uiLocale: 'en',
    timezone: 'UTC',
  })))

  await assert.rejects(
    guestRepo.startRun(credential, {
      definitionKey: 'phq-8',
      definitionVersion: 'v1',
      instrumentLocale: 'en',
      operationId: randomUUID(),
    }),
    (error) => error.code === 'GUEST_TEST_UNAVAILABLE',
  )
  const guestPlanInput = {
    items: [enV2, weekly].map((definition) => ({ definitionKey: definition.key, definitionVersion: definition.version, instrumentLocale: definition.instrumentLocale })),
    operationId: randomUUID(),
  }
  const guestPlan = await guestRepo.createTestPlan(credential, guestPlanInput)
  assert.equal((await guestRepo.createTestPlan(credential, guestPlanInput)).id, guestPlan.id)
  assert.equal(guestPlan.currentIndex, 0)
  assert.equal((await guestRepo.bootstrap(credential)).activeTestPlan.id, guestPlan.id)
  await assert.rejects(() => guestRepo.getTestPlan(otherCredential, guestPlan.id), /NOT_FOUND/)
  await assert.rejects(() => guestRepo.createTestPlan(credential, {
    items: [{ definitionKey: 'phq-9', definitionVersion: 'v1', instrumentLocale: 'en' }],
    operationId: randomUUID(),
  }), /GUEST_TEST_UNAVAILABLE/)

  let guestRun = await guestRepo.startRun(credential, {
    definitionKey: enV2.key,
    definitionVersion: enV2.version,
    instrumentLocale: enV2.instrumentLocale,
    operationId: randomUUID(),
  })
  guestRun = await guestRepo.saveRun(credential, guestRun.id, {
    answers: answer(enV2), context: {}, progress: enV2.questions.length, expectedRevision: guestRun.revision, operationId: randomUUID(),
  })
  const guestResult = await guestRepo.submitRun(credential, guestRun.id, { expectedRevision: guestRun.revision })
  const progressedGuestPlan = await guestRepo.advanceTestPlan(credential, guestPlan.id, {
    completedRunId: guestResult.runId,
    expectedRevision: guestPlan.revision,
  })
  assert.equal(progressedGuestPlan.currentIndex, 1)
  assert.equal(progressedGuestPlan.status, 'active')
  assert.deepEqual(progressedGuestPlan.completedRunIds, [guestResult.runId])

  const accountPlan = await repo.createTestPlan(a, {
    items: [mini].map((definition) => ({ definitionKey: definition.key, definitionVersion: definition.version, instrumentLocale: definition.instrumentLocale })),
    operationId: randomUUID(),
  })
  const accountRun = await start(a, mini)
  const savedAccountRun = await save(accountRun, a)
  const accountResult = await repo.submitRun(a, accountRun.id, { expectedRevision: savedAccountRun.revision })
  const completedAccountPlan = await repo.advanceTestPlan(a, accountPlan.id, {
    completedRunId: accountResult.runId,
    expectedRevision: accountPlan.revision,
  })
  assert.equal(completedAccountPlan.status, 'completed')
  assert.equal(completedAccountPlan.currentIndex, 1)
  assert.deepEqual(completedAccountPlan.completedRunIds, [accountResult.runId])
  await assert.rejects(
    () => rawAs(a, 'authenticated', (db) => db.query('select * from app_private.assessment_plans')),
    (error) => error.code === '42501',
  )
})


test('a fresh selection appends to existing saved tests and keeps draft/completed progress', async () => {
  const toItem = (def) => ({
    definitionKey: def.key, definitionVersion: def.version,
    instrumentLocale: def.instrumentLocale,
  })
  const original = await repo.createTestPlan(v2Actor, {
    items: [enV2, weekly].map(toItem), operationId: randomUUID(), replaceActive: true,
  })
  const draft = await start(v2Actor, weekly)
  const run = await start(v2Actor, enV2)
  const saved = await save(run, v2Actor)
  const result = await repo.submitRun(v2Actor, run.id, { expectedRevision: saved.revision })
  const progressed = await repo.advanceTestPlan(v2Actor, original.id, {
    completedRunId: result.runId, expectedRevision: original.revision,
  })
  assert.equal(progressed.status, 'active')
  const added = await repo.createTestPlan(v2Actor, {
    items: [mini, weekly].map(toItem), operationId: randomUUID(),
    appendActive: true, selectionPreferences: { focus: ['anxiety'] },
  })
  assert.equal(added.id, original.id, 'preserves the active plan identity')
  assert.deepEqual(added.definitionIds, [enV2.id, weekly.id, mini.id])
  assert.deepEqual(added.completedRunIds, [result.runId])
  assert.equal(added.currentIndex, progressed.currentIndex)
  const retry = await repo.createTestPlan(v2Actor, {
    items: [mini, weekly].map(toItem), operationId: randomUUID(), appendActive: true,
    selectionPreferences: { focus: ['anxiety'] },
  })
  assert.deepEqual(retry.definitionIds, added.definitionIds, 'retry adds no duplicates')
  assert.equal(retry.revision, added.revision, 'unchanged append is idempotent')
  const after = await repo.bootstrap(v2Actor)
  assert.equal(after.activeTestPlan.id, original.id)
  assert.ok(after.runs.some((row) => row.id === draft.id), 'unfinished answers are not removed')
  assert.ok(after.results.some((row) => row.id === result.id), 'completed result is not removed')
  await assert.rejects(
    () => repo.getTestPlan(a, original.id),
    (error) => error.code === 'NOT_FOUND',
  )
})

test('new tests reactivate an already completed selection, preserving its recorded result', async () => {
  const toItem = (def) => ({
    definitionKey: def.key, definitionVersion: def.version,
    instrumentLocale: def.instrumentLocale,
  })
  const original = await repo.createTestPlan(v2Actor, {
    items: [mini].map(toItem), operationId: randomUUID(), replaceActive: true,
  })
  const run = await start(v2Actor, mini)
  const saved = await save(run, v2Actor)
  const result = await repo.submitRun(v2Actor, run.id, { expectedRevision: saved.revision })
  const completed = await repo.advanceTestPlan(v2Actor, original.id, {
    completedRunId: result.runId, expectedRevision: original.revision,
  })
  assert.equal(completed.status, 'completed')
  const reactivated = await repo.createTestPlan(v2Actor, {
    items: [weekly].map(toItem), operationId: randomUUID(), appendActive: true,
  })
  assert.equal(reactivated.id, completed.id)
  assert.equal(reactivated.status, 'active')
  assert.deepEqual(reactivated.definitionIds, [mini.id, weekly.id])
  assert.deepEqual(reactivated.completedRunIds, [result.runId])
  assert.equal(reactivated.currentIndex, 1)
  assert.equal((await repo.bootstrap(v2Actor)).activeTestPlan.id, original.id)
})

test('owner can remove saved selections atomically without erasing answers, results or other plan items', async () => {
  const chosen=[enV2,weekly,mini]
  const plan=await repo.createTestPlan(v2Actor,{
    items:chosen.map(def=>({
      definitionKey:def.key,definitionVersion:def.version,
      instrumentLocale:def.instrumentLocale,
    })),
    operationId:randomUUID(),replaceActive:true,
  })
  assert.equal(plan.definitionIds.length,3)
  const unfinishedRun=await start(v2Actor,weekly)
  const started=await start(v2Actor,enV2)
  const saved=await save(started,v2Actor)
  const recorded=await repo.submitRun(v2Actor,started.id,{expectedRevision:saved.revision})
  const inProgressPlan=await repo.advanceTestPlan(v2Actor,plan.id,{
    completedRunId:recorded.runId,expectedRevision:plan.revision,
  })
  assert.equal(inProgressPlan.status,'active')
  assert.equal(inProgressPlan.completedRunIds.length,1)
  await assert.rejects(
    ()=>repo.removeTestPlanItem(a,plan.id,{definitionId:weekly.id,expectedRevision:inProgressPlan.revision}),
    error=>error.code==='NOT_FOUND',
  )
  await assert.rejects(
    ()=>repo.removeTestPlanItem(v2Actor,plan.id,{definitionId:weekly.id,expectedRevision:plan.revision}),
    error=>error.code==='REVISION_CONFLICT',
  )
  await assert.rejects(
    ()=>repo.removeTestPlanItem(v2Actor,plan.id,{
      definitionId:weekly.id,expectedRevision:inProgressPlan.revision,extra:'invalid',
    }),
    error=>error.code==='UNKNOWN_FIELD',
  )
  const removed=await repo.removeTestPlanItem(v2Actor,plan.id,{
    definitionId:weekly.id,expectedRevision:inProgressPlan.revision,
  })
  assert.deepEqual(removed.definitionIds,[enV2.id,mini.id])
  assert.deepEqual(removed.completedRunIds,[recorded.runId])
  assert.equal(removed.currentIndex,1)
  assert.equal(removed.status,'active')
  const after=await repo.bootstrap(v2Actor)
  assert.equal(after.activeTestPlan.id,plan.id)
  assert.ok(after.results.some(x=>x.id===recorded.id))
  assert.ok(after.runs.some(x=>x.id===unfinishedRun.id),'unfinished draft must survive removing its test from the plan')
  // Removing a completed test detaches its *plan credit*, not its private report.
  const reduced=await repo.removeTestPlanItem(v2Actor,plan.id,{
    definitionId:enV2.id,expectedRevision:removed.revision,
  })
  assert.deepEqual(reduced.definitionIds,[mini.id])
  assert.deepEqual(reduced.completedRunIds,[])
  assert.equal(reduced.currentIndex,0)
  assert.ok((await repo.getResult(v2Actor,recorded.id)).dimensions.length)
  const empty=await repo.removeTestPlanItem(v2Actor,plan.id,{
    definitionId:mini.id,expectedRevision:reduced.revision,
  })
  assert.equal(empty.status,'cancelled')
  assert.equal((await repo.bootstrap(v2Actor)).activeTestPlan,null)
  assert.ok((await repo.getResult(v2Actor,recorded.id)).dimensions.length)
  await assert.rejects(
    ()=>repo.removeTestPlanItem(v2Actor,plan.id,{definitionId:mini.id,expectedRevision:empty.revision}),
    error=>error.code==='REVISION_CONFLICT',
  )
})

// Bach profile: real private account persistence, all 38 dimensions, and cross-account isolation.
test('Bach Flower Emotional Profile saves 115 answers in the authorized Google account', async () => {
  const definition = getAssessmentDefinition('hh-bach-flower-profile','v1','en')
  const run = await start(a, definition)
  const answers = Object.fromEntries(definition.questions.map(question => [question.id, 0]))
  answers['bach.situation.21'] = 4
  answers['bach.character.04'] = 3
  answers['bach.control.04'] = 5
  const saved = await repo.saveRun(a, run.id, {
    answers, context: {}, progress: definition.questions.length,
    expectedRevision: run.revision, operationId: randomUUID(),
  })
  const submitted = await repo.submitRun(a, run.id, { expectedRevision: saved.revision })
  assert.equal(submitted.definitionKey, 'hh-bach-flower-profile')
  assert.equal(submitted.dimensions.length, 38)
  assert.equal(submitted.dimensions.find(d => d.sourceConstruct === 'Olive').value, 23)
  const stored = await repo.getResult(a, submitted.id)
  assert.equal(stored.dimensions.find(d => d.key === 'bach.olive').value, 23)
  // Earlier integration cases intentionally put account B into deletion state.
  // Verify true cross-client privacy using a fresh, fully active synthetic account.
  const outsider = actor('10000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000004')
  const db = await adminClient()
  try {
    await db.query('insert into auth.users(id,email) values($1,$2)', [outsider.id, 'bach-outsider@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [outsider.claims.session_id, outsider.id])
  } finally { await db.end() }
  await repo.ensureAccount(outsider)
  await repo.onboarding(outsider, { adult:true, necessary:true, marketing:false,
    displayName:'Bach isolation test', uiLocale:'en', timezone:'America/Toronto', goal:'explore' })
  await assert.rejects(() => repo.getResult(outsider, submitted.id), error =>
    error.code === 'NOT_FOUND')
})

test('compassion registration is identical, idempotent and rejects ID/hash/content collisions', async () => {
  const { readFile } = await import('node:fs/promises')
  const { COMPASSION_DEFINITIONS } = await import('../data/assessments/compassion-2026.js')
  const sql = await readFile(new URL('../supabase/migrations/20261012033100_hh_compassion_research_measures.sql', import.meta.url), 'utf8')
  const db = await adminClient()
  try {
    await db.query(sql)
    await db.query(sql)
    for (const d of COMPASSION_DEFINITIONS) {
      const rows = (await db.query('select id, definition, content_hash from app.assessment_versions where definition_key=$1 and definition_version=$2 and instrument_locale=$3', [d.key, d.version, d.instrumentLocale])).rows
      assert.equal(rows.length, 1)
      assert.equal(rows[0].id, d.id)
      assert.equal(rows[0].content_hash, d.contentHash)
      assert.deepEqual(rows[0].definition, d)
    }
    const first = COMPASSION_DEFINITIONS[0]
    for (const broken of [sql.replace(first.id, randomUUID()), sql.replace(first.contentHash, 'sha256:'+'0'.repeat(64)), sql.replace('HOW I TYPICALLY', 'CHANGED I TYPICALLY')]) {
      await assert.rejects(() => db.query(broken), /Conflicting professional assessment ID|Different content already published/)
      await db.query('rollback')
    }
    assert.deepEqual((await db.query('select definition from app.assessment_versions where id=$1',[first.id])).rows[0].definition, first)
  } finally { await db.end() }
})

test('both compassion instruments preserve source means in private guest saves and reports', async () => {
  const { buildAssessmentResultReport } = await import('../lib/assessments/result-report.js')
  const guestRepo = createGuestRepository(config)
  const credential = createGuestCredential(), other = createGuestCredential()
  for (const who of [credential, other]) await guestRepo.createSession(who, {adult:true,necessary:true,uiLocale:'ru',timezone:'UTC'})
  for (const [key,expected] of [['scs-sf',[3]],['compassion-scale',[2,1,1,1,5]]]) {
    const d = getAssessmentDefinition(key,'v1','en')
    let run = await guestRepo.startRun(credential,{definitionKey:key,definitionVersion:'v1',instrumentLocale:'en',operationId:randomUUID()})
    run = await guestRepo.saveRun(credential,run.id,{answers:answer(d,1),context:{},progress:d.questions.length,expectedRevision:run.revision,operationId:randomUUID()})
    const result = await guestRepo.submitRun(credential,run.id,{expectedRevision:run.revision})
    assert.deepEqual(result.dimensions.map(s=>s.value),expected)
    assert.equal(result.contentHash,d.contentHash)
    assert.deepEqual((await guestRepo.getResult(credential,result.id)).dimensions,result.dimensions)
    await assert.rejects(()=>guestRepo.getResult(other,result.id),/NOT_FOUND/)
    for (const locale of ['en','ru']) {
      const report=buildAssessmentResultReport(result,locale)
      assert.equal(report.sections.length,expected.length)
      assert.ok(report.sections.every(s=>s.source===d.source.scoringUrl))
    }
  }
})


test('existing relationship registration is exact and idempotent for all sixteen published forms', async () => {
  const { readFile } = await import('node:fs/promises')
  const { RELATIONSHIPS_INTIMACY_DEFINITIONS: defs } = await import('../data/assessments/relationships-intimacy-v1.js')
  const sql = await readFile(new URL('../supabase/migrations/20261011211746_hh_love_intimacy_assessments.sql', import.meta.url),'utf8')
  const db = await adminClient()
  try {
    await db.query(sql)
    await db.query(sql)
    for(const d of defs){
      const rows=(await db.query('select id,definition,content_hash,status from app.assessment_versions where definition_key=$1 and definition_version=$2 and instrument_locale=$3',[d.key,d.version,d.instrumentLocale])).rows
      assert.equal(rows.length,1)
      assert.equal(rows[0].id,d.id)
      assert.equal(rows[0].status,'published')
      assert.equal(rows[0].content_hash,d.contentHash)
      assert.deepEqual(rows[0].definition,d)
    }
    await assert.rejects(()=>db.query(sql.replace(defs[0].contentHash,'sha256:'+'0'.repeat(64))),/Refusing to overwrite published intimacy questionnaire/)
    await db.query('rollback')
    assert.deepEqual((await db.query('select definition from app.assessment_versions where id=$1',[defs[0].id])).rows[0].definition,defs[0])
  } finally { await db.end() }
})

test('all relationship forms save independent means privately and reject another guest', async () => {
  const { RELATIONSHIPS_INTIMACY_DEFINITIONS: defs } = await import('../data/assessments/relationships-intimacy-v1.js')
  const guestRepo=createGuestRepository(config)
  const owner=createGuestCredential(),other=createGuestCredential()
  for(const who of [owner,other])await guestRepo.createSession(who,{adult:true,necessary:true,uiLocale:'ru',timezone:'UTC'})
  for(const d of defs){
    let run=await guestRepo.startRun(owner,{definitionKey:d.key,definitionVersion:d.version,instrumentLocale:d.instrumentLocale,operationId:randomUUID()})
    run=await guestRepo.saveRun(owner,run.id,{answers:Object.fromEntries(d.questions.map((q,i)=>[q.id,[0,1,4,4,2,0][i]])),context:{},progress:6,expectedRevision:run.revision,operationId:randomUUID()})
    const result=await guestRepo.submitRun(owner,run.id,{expectedRevision:run.revision})
    assert.equal(result.contentHash,d.contentHash)
    assert.deepEqual(result.dimensions.map(s=>s.value),[1.67,2])
    assert.deepEqual((await guestRepo.getResult(owner,result.id)).dimensions,result.dimensions)
    await assert.rejects(()=>guestRepo.getResult(other,result.id),/NOT_FOUND/)
  }
})

test('original typology registration is identical, idempotent and rejects ID/hash/content collisions', async () => {
  const { readFile } = await import('node:fs/promises')
  const { PERSONALITY_TYPE_DEFINITIONS } = await import('../data/assessments/personality-types-original-2026.js')
  const sql = await readFile(new URL('../supabase/migrations/20261011230000_hh_personality_types_original.sql', import.meta.url), 'utf8')
  const db = await adminClient()
  try {
    await db.query(sql)
    await db.query(sql)
    for (const d of PERSONALITY_TYPE_DEFINITIONS) {
      const rows = (await db.query('select id, definition, content_hash from app.assessment_versions where definition_key=$1 and definition_version=$2 and instrument_locale=$3', [d.key, d.version, d.instrumentLocale])).rows
      assert.equal(rows.length, 1)
      assert.equal(rows[0].id, d.id)
      assert.equal(rows[0].content_hash, d.contentHash)
      assert.deepEqual(rows[0].definition, d)
    }
    const first = PERSONALITY_TYPE_DEFINITIONS[0]
    for (const broken of [sql.replace(first.id, randomUUID()), sql.replace(first.contentHash, 'sha256:'+'0'.repeat(64)), sql.replace('Exchanging ideas with others', 'CHANGED original question')]) {
      await assert.rejects(() => db.query(broken), /Conflicting immutable assessment version|Different content already published/)
      await db.query('rollback')
    }
    assert.deepEqual((await db.query('select definition from app.assessment_versions where id=$1',[first.id])).rows[0].definition, first)
  } finally { await db.end() }
})

test('MHC-SF registration is identical, idempotent and rejects ID/hash/content collisions', async () => {
  const { readFile } = await import('node:fs/promises')
  const { MHC_SF_DEFINITIONS } = await import('../data/assessments/mhc-sf-adult-dec2011.js')
  const sql = await readFile(new URL('../supabase/migrations/20261012041529_hh_mhc_sf_adult_dec2011.sql', import.meta.url), 'utf8')
  const db = await adminClient()
  try {
    await db.query(sql)
    await db.query(sql)
    for (const d of MHC_SF_DEFINITIONS) {
      const rows = (await db.query('select id, definition, content_hash from app.assessment_versions where definition_key=$1 and definition_version=$2 and instrument_locale=$3', [d.key, d.version, d.instrumentLocale])).rows
      assert.equal(rows.length, 1)
      assert.equal(rows[0].id, d.id)
      assert.equal(rows[0].content_hash, d.contentHash)
      assert.deepEqual(rows[0].definition, d)
    }
    const first = MHC_SF_DEFINITIONS[0]
    for (const broken of [sql.replace(first.id, randomUUID()), sql.replace(first.contentHash, 'sha256:'+'0'.repeat(64)), sql.replace('Adult MHC-SF', 'CHANGED MHC-SF')]) {
      await assert.rejects(() => db.query(broken), /Conflicting professional assessment ID|Different content already published/)
      await db.query('rollback')
    }
    assert.deepEqual((await db.query('select definition from app.assessment_versions where id=$1',[first.id])).rows[0].definition, first)
  } finally { await db.end() }
})


test('MHC-SF guest persistence retains zero, source sums and private bilingual reports', async () => {
  const { buildAssessmentResultReport } = await import('../lib/assessments/result-report.js')
  const guestRepo = createGuestRepository(config)
  const credential = createGuestCredential(), other = createGuestCredential()
  for (const who of [credential, other]) await guestRepo.createSession(who, {adult:true,necessary:true,uiLocale:'ru',timezone:'UTC'})
  const d = getAssessmentDefinition('mhc-sf','v1','en')
  for (const [value,expected] of [[0,[0,0,0,0]],[5,[70,15,25,30]]]) {
    let run = await guestRepo.startRun(credential,{definitionKey:d.key,definitionVersion:'v1',instrumentLocale:'en',operationId:randomUUID()})
    run = await guestRepo.saveRun(credential,run.id,{answers:answer(d,value),context:{},progress:14,expectedRevision:run.revision,operationId:randomUUID()})
    assert.deepEqual((await guestRepo.getRun(credential,run.id)).answers,answer(d,value))
    const result = await guestRepo.submitRun(credential,run.id,{expectedRevision:run.revision})
    assert.deepEqual(result.dimensions.map(s=>s.value),expected)
    assert.equal(result.contentHash,d.contentHash)
    assert.deepEqual((await guestRepo.getResult(credential,result.id)).dimensions,result.dimensions)
    await assert.rejects(()=>guestRepo.getResult(other,result.id),/NOT_FOUND/)
    for (const locale of ['en','ru']) {
      const report=buildAssessmentResultReport(result,locale)
      assert.equal(report.sections.length,4)
      assert.ok(report.sections.every(s=>s.source===d.source.scoringUrl && s.bandBasis==='descriptive'))
    }
  }
})

// Synthetic V4 regression: exercise the real restricted-role repository read and
// session insert for the non-primary selected scale. This suite is loopback-only.
test('V4 new cycle preserves primary focus, original 84 tracks and private EN/RU session validation', async () => {
  const { createDailyCourseRepository } = await import('../lib/app/growth-daily.js')
  const { buildCourseSlides } = await import('../lib/inner-growth/course-slide-sequence.js')
  const { lessonFor, COURSE_CONTENT_VERSION, COURSE_CONTENT_V3, COURSE_CONTENT_V4 } = await import('../lib/inner-growth/lesson-library.js')
  const dailyRepo = createDailyCourseRepository(config)
  for (const locale of ['en','ru']) {
    const who = actor(randomUUID(),randomUUID()), courseId = randomUUID()
    const db = await adminClient()
    try {
      await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,'synthetic-course-'+locale+'@example.invalid'])
      await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
      await repo.ensureAccount(who)
      await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic R3 course',uiLocale:locale,timezone:'UTC',goal:'explore'})
      await db.query(`insert into app_private.growth_courses
        (id,account_id,stage,goals,scale_keys,consented_at,chosen_at,started_at)
        values($1,$2,4,$3,$4,now(),now(),now())`,[courseId,who.id,
        ['calm_regulation','attention_clarity','connection_boundaries'],
        ['hh-weekly-pulse::weekly.tension','hh-weekly-pulse::weekly.clarity','hh-weekly-pulse::weekly.connection']])
      let value = await dailyRepo.command(who,'activate',{problemLabel:'Synthetic everyday concern',timeZone:'UTC'},locale)
      await db.query("update app_private.growth_cycles set start_local_date=(now() at time zone 'UTC')::date-1 where id=$1",[value.cycle.id])
      value = await dailyRepo.command(who,'preferences',{expectedRevision:value.cycle.revision,length:'quick',imagery:'optional',checkinFrequency:'daily'},locale)
      // Advancing the original calendar start must not skip an unfinished first lesson.
      assert.equal(value.cycle.day,1)
      assert.equal(value.cycle.activeGoal,'calm_regulation')
      assert.equal(value.cycle.contentVersion,COURSE_CONTENT_V4)
      assert.ok(value.lesson.practiceV4?.symbol)
      assert.deepEqual(value.lesson.sections,lessonFor('calm_regulation',1,locale,'quick',COURSE_CONTENT_V3).sections)
      assert.equal(value.lesson.id,lessonFor('calm_regulation',1,locale,'quick',COURSE_CONTENT_V4).id)
      const originalLessonId = value.lesson.id
      const first = {operationId:randomUUID(),day:1,lessonId:originalLessonId,feedback:'neutral',beforeNow:null,afterNow:null,reflection:'',visitedSlideKeys:buildCourseSlides(value.lesson).map(slide=>slide.key)}
      await assert.rejects(dailyRepo.command(who,'session',{...first,day:2,lessonId:lessonFor('calm_regulation',2,locale,'quick',COURSE_CONTENT_V4).id},locale),{code:'COURSE_DAY_NOT_DUE'})
      await assert.rejects(dailyRepo.command(who,'session',{...first,operationId:randomUUID(),visitedSlideKeys:[]},locale),{code:'COURSE_SLIDES_INCOMPLETE'})
      const firstSaved = await dailyRepo.command(who,'session',first,locale)
      assert.equal(firstSaved.cycle.day,1)
      assert.ok(firstSaved.currentSession.completedAt)
      await dailyRepo.command(who,'session',first,locale)
      await assert.rejects(dailyRepo.command(who,'session',{...first,operationId:randomUUID()},locale),{code:'COURSE_NEXT_DAY_ONLY'})
      // Simulate a local date rollover on synthetic private data without waiting
      // until tomorrow; the next lesson must now open from the saved day number.
      await db.query("update app_private.growth_sessions set local_date=(now() at time zone 'UTC')::date-1 where account_id=$1 and cycle_id=$2 and day_number=1",
        [who.id,value.cycle.id])
      value = await dailyRepo.read(who,locale)
      assert.equal(value.cycle.day,2)
      assert.equal(value.cycle.activeGoal,'calm_regulation')
      assert.deepEqual(value.lesson.sections,lessonFor('calm_regulation',2,locale,'quick',COURSE_CONTENT_V3).sections)
      assert.equal(value.lesson.id,lessonFor('calm_regulation',2,locale,'quick',COURSE_CONTENT_V4).id)
      const second = {operationId:randomUUID(),day:2,lessonId:value.lesson.id,feedback:'neutral',beforeNow:null,afterNow:null,reflection:'',visitedSlideKeys:buildCourseSlides(value.lesson).map(slide=>slide.key)}
      await assert.rejects(dailyRepo.command(who,'session',{...second,lessonId:lessonFor('attention_clarity',2,locale,'quick',COURSE_CONTENT_V4).id},locale),{code:'INVALID_LESSON_ID'})
      const secondSaved = await dailyRepo.command(who,'session',second,locale)
      assert.equal(secondSaved.cycle.day,2)
      assert.ok(secondSaved.currentSession.completedAt)
      await dailyRepo.command(who,'session',second,locale)
      const rows = (await db.query('select day_number,lesson_id,content_version from app_private.growth_sessions where account_id=$1 and cycle_id=$2 order by day_number',[who.id,value.cycle.id])).rows
      assert.equal(rows.length,2)
      assert.deepEqual(rows.map(row=>row.day_number),[1,2])
      assert.equal(rows[0].lesson_id,originalLessonId)
      assert.equal(rows[1].lesson_id,value.lesson.id)
      assert.ok(rows.every(row=>row.content_version===COURSE_CONTENT_V4))
      assert.equal((await dailyRepo.read(who,locale)).lesson.id,value.lesson.id)
    } finally { await db.end() }
  }
})

// ASRS6 coverage is intentionally append-only. This suite's existing setup guard
// permits only the empty synthetic loopback database; no production data is used.
test('ASRS6 EN/RU registration is exact and idempotent and rejects ID/hash/content collisions', async () => {
  const { readFile } = await import('node:fs/promises')
  const { ASRS6_DEFINITIONS: definitions } = await import('../data/assessments/asrs-v1-6-nyu.js')
  const sql = await readFile(new URL('../supabase/migrations/20261012202000_hh_asrs6_nyu_classic.sql', import.meta.url), 'utf8')
  const db = await adminClient()
  try {
    await db.query(sql)
    await db.query(sql)
    for (const definition of definitions) {
      const rows = (await db.query(`select id, definition, questions, answer_schema,
        translation_version, scoring_key, scoring_version, result_schema,
        timeframe, source_metadata, content_hash, status
        from app.assessment_versions where definition_key=$1 and definition_version=$2 and instrument_locale=$3`,
      [definition.key, definition.version, definition.instrumentLocale])).rows
      assert.equal(rows.length, 1)
      const row = rows[0]
      assert.equal(row.id, definition.id)
      assert.equal(row.status, 'published')
      assert.equal(row.content_hash, definition.contentHash)
      assert.deepEqual(row.definition, definition)
      assert.deepEqual(row.questions, definition.questions)
      assert.deepEqual(row.answer_schema, { type: 'integer', minimum: 0, maximum: 4 })
      assert.equal(row.translation_version, definition.translationVersion)
      assert.equal(row.scoring_key, definition.scoringKey)
      assert.equal(row.scoring_version, definition.scoringVersion)
      assert.deepEqual(row.result_schema, { version: definition.resultVersion })
      assert.equal(row.timeframe, 'past-6-months')
      assert.deepEqual(row.source_metadata, definition.source)
      for (const broken of [
        sql.replace(definition.id, randomUUID()),
        sql.replace(definition.contentHash, 'sha256:' + '0'.repeat(64)),
        sql.replace(definition.questions[0].text, 'Synthetic changed ASRS6 source item'),
      ]) {
        await assert.rejects(() => db.query(broken), /Conflicting professional assessment ID|Different content already published/)
        await db.query('rollback')
      }
      assert.deepEqual((await db.query('select definition from app.assessment_versions where id=$1', [definition.id])).rows[0].definition, definition)
    }
    assert.equal((await db.query("select id from app.assessment_versions where definition_key in ('asrs-v1-18','asrs-5')")).rowCount, 0)
  } finally { await db.end() }
})

test('ASRS6 EN/RU guest zero and mixed saves retain exact report provenance and reject cross-guest access', async () => {
  const { ASRS6_DEFINITIONS: definitions } = await import('../data/assessments/asrs-v1-6-nyu.js')
  const { provenance } = await import('../lib/assessments/definitions.js')
  const { buildAssessmentResultReport } = await import('../lib/assessments/result-report.js')
  const { exactAsrs6DefinitionForResult } = await import('../lib/assessments/interpretation-registry.js')
  const guestRepo = createGuestRepository(config)
  const owner = createGuestCredential(), outsider = createGuestCredential()
  for (const credential of [owner, outsider]) await guestRepo.createSession(credential, { adult: true, necessary: true, uiLocale: 'ru', timezone: 'UTC' })
  for (const definition of definitions) for (const [values, expected] of [[Array(6).fill(0), 0], [[2, 2, 2, 3, 0, 0], 4]]) {
    const answers = Object.fromEntries(definition.questions.map((question, index) => [question.id, values[index]]))
    let run = await guestRepo.startRun(owner, { definitionKey: definition.key, definitionVersion: definition.version, instrumentLocale: definition.instrumentLocale, operationId: randomUUID() })
    // Persist zero before the rest; missing entries must not silently become Never.
    run = await guestRepo.saveRun(owner, run.id, { answers: { [definition.questions[0].id]: 0 }, context: {}, progress: 1, expectedRevision: run.revision, operationId: randomUUID() })
    assert.deepEqual((await guestRepo.getRun(owner, run.id)).answers, { [definition.questions[0].id]: 0 })
    await assert.rejects(() => guestRepo.submitRun(owner, run.id, { expectedRevision: run.revision }), /REQUIRED_ANSWER/)
    run = await guestRepo.saveRun(owner, run.id, { answers, context: {}, progress: 6, expectedRevision: run.revision, operationId: randomUUID() })
    assert.deepEqual((await guestRepo.getRun(owner, run.id)).answers, answers)
    const submitted = await guestRepo.submitRun(owner, run.id, { expectedRevision: run.revision })
    const stored = await guestRepo.getResult(owner, submitted.id)
    assert.deepEqual(stored.dimensions, submitted.dimensions)
    assert.deepEqual(stored.dimensions.map(dimension => dimension.value), [expected])
    for (const [key, value] of Object.entries(provenance(definition))) assert.equal(stored[key], value, key)
    assert.equal(exactAsrs6DefinitionForResult(stored), definition)
    await assert.rejects(() => guestRepo.getResult(outsider, submitted.id), /NOT_FOUND/)
    for (const locale of ['en', 'ru']) {
      const report = buildAssessmentResultReport(stored, locale)
      assert.equal(report.sections.length, 1)
      assert.equal(report.sections[0].value, expected)
      assert.equal(report.sections[0].bandBasis, 'screening')
      assert.equal(report.sections[0].recommendedReview, expected >= 4)
      assert.equal(report.sections[0].source, definition.source.scoringUrl)
      assert.equal(report.instrumentText.instrumentLocale, definition.instrumentLocale)
      assert.equal(report.instrumentText.safetyText, definition.safetyText)
      assert.equal(report.instrumentText.printedScoringText, definition.printedScoringText)
      assert.equal(report.instrumentText.requiredSiteAttribution, definition.requiredSiteAttribution)
      assert.equal(report.instrumentText.formCopyright, definition.formCopyright)
      assert.equal(report.personalityType, null)
      if (definition.instrumentLocale === 'ru') assert.match(report.contextNote, locale === 'ru' ? /не подтверждена/ : /has not been established/)
    }
  }
})

test('ASRS6 EN/RU account zero and mixed results preserve discrete counts and all stored provenance fields', async () => {
  const { ASRS6_DEFINITIONS: definitions } = await import('../data/assessments/asrs-v1-6-nyu.js')
  const { provenance } = await import('../lib/assessments/definitions.js')
  const { buildAssessmentResultReport } = await import('../lib/assessments/result-report.js')
  const { exactAsrs6DefinitionForResult } = await import('../lib/assessments/interpretation-registry.js')
  const owner = actor(randomUUID(), randomUUID())
  const db = await adminClient()
  try {
    await db.query('insert into auth.users(id,email) values($1,$2)', [owner.id, 'synthetic-asrs6@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [owner.claims.session_id, owner.id])
  } finally { await db.end() }
  await repo.ensureAccount(owner)
  await repo.onboarding(owner, { adult: true, necessary: true, marketing: false, displayName: 'Synthetic ASRS6', uiLocale: 'en', timezone: 'UTC', goal: 'explore' })
  for (const definition of definitions) for (const [values, expected] of [[Array(6).fill(0), 0], [[2, 2, 2, 3, 0, 0], 4]]) {
    const answers = Object.fromEntries(definition.questions.map((question, index) => [question.id, values[index]]))
    const run = await start(owner, definition)
    const saved = await repo.saveRun(owner, run.id, { answers, context: {}, progress: 6, expectedRevision: run.revision, operationId: randomUUID() })
    assert.deepEqual((await repo.getRun(owner, run.id)).answers, answers)
    const submitted = await repo.submitRun(owner, run.id, { expectedRevision: saved.revision })
    const stored = await repo.getResult(owner, submitted.id)
    for (const [key, value] of Object.entries(provenance(definition))) assert.equal(stored[key], value, key)
    assert.equal(exactAsrs6DefinitionForResult(stored), definition)
    assert.equal(stored.dimensions.length, 1)
    assert.equal(stored.dimensions[0].value, expected)
    assert.equal(stored.dimensions[0].unit, 'qualifying-responses')
    assert.equal(stored.dimensions[0].displayKind, 'screening-count')
    for (const locale of ['en', 'ru']) {
      const report = buildAssessmentResultReport(stored, locale)
      assert.equal(report.sections[0].value, expected)
      assert.equal(report.sections[0].bandBasis, 'screening')
      assert.equal(report.sections[0].recommendedReview, expected >= 4)
      assert.equal(report.instrumentText.instrumentLocale, definition.instrumentLocale)
      assert.equal(report.instrumentText.safetyText, definition.safetyText)
      assert.equal(report.instrumentText.requiredSiteAttribution, definition.requiredSiteAttribution)
      if (definition.instrumentLocale === 'ru') assert.match(report.contextNote, locale === 'ru' ? /не подтверждена/ : /has not been established/)
    }
  }
})


test('push subscriptions and preferences are account-owned, RLS-protected and removable', async () => {
  const {createECDH,randomBytes} = await import('node:crypto')
  const {createNotificationRepository} = await import('../lib/app/notification-repository.js')
  const {pushConfig} = await import('../lib/app/web-push.js')
  // OpenSSL may omit leading zero bytes from a valid synthetic scalar.
  const fixedPrivateKey = key => {
    const scalar=key.getPrivateKey(),padded=Buffer.alloc(32)
    scalar.copy(padded,padded.length-scalar.length)
    return padded.toString('base64url')
  }
  const short=createECDH('prime256v1');short.setPrivateKey(Buffer.from([1]))
  const shortEnv={HH_PUSH_PUBLIC_KEY:short.getPublicKey().toString('base64url'),
    HH_PUSH_PRIVATE_KEY:short.getPrivateKey().toString('base64url'),
    HH_PUSH_SUBJECT:'mailto:tests@example.invalid'}
  assert.equal(short.getPrivateKey().length,1,'deterministic leading-zero regression fixture')
  assert.equal(pushConfig(shortEnv).supported,false,'production still rejects non-32-byte encoding')
  assert.equal(pushConfig({...shortEnv,HH_PUSH_PRIVATE_KEY:fixedPrivateKey(short)}).supported,true)
  const vapid=createECDH('prime256v1');vapid.generateKeys()
  const env={HH_PUSH_PUBLIC_KEY:vapid.getPublicKey().toString('base64url'),
    HH_PUSH_PRIVATE_KEY:fixedPrivateKey(vapid),
    HH_PUSH_SUBJECT:'mailto:tests@example.invalid'}
  const push=createNotificationRepository(config,env)
  const key=createECDH('prime256v1');key.generateKeys()
  const subscription={endpoint:'https://web.push.apple.com/synthetic-test-'+randomUUID(),keys:{
    p256dh:key.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')}}
  const initial=await push.state(a)
  assert.equal(initial.ready,true,'synthetic VAPID fixture must be valid')
  assert.equal(initial.enabled,false)
  const saved=await push.subscribe(a,{subscription,locale:'ru',timeZone:'America/Toronto'})
  assert.equal(saved.enabled,true);assert.equal(saved.deviceCount,1);assert.equal(saved.locale,'ru')
  const changed=await push.preferences(a,{enabled:true,courseReminders:false,
    reminderHour:20,timeZone:'America/Toronto',locale:'ru'})
  assert.equal(changed.reminderHour,20);assert.equal(changed.courseReminders,false)
  assert.equal((await transaction(config,v2Actor,db=>db.query('select id from app_private.push_subscriptions'))).rows.length,0)
  assert.equal((await transaction(config,v2Actor,db=>db.query('select account_id from app_private.notification_preferences'))).rows.length,0)
  await assert.rejects(()=>rawAs(a,'authenticated',db=>db.query('select * from app_private.push_subscriptions')),
    error=>error.code==='42501')
  await assert.rejects(()=>push.subscribe(v2Actor,{subscription,locale:'ru',timeZone:'America/Toronto'}),
    error=>error.code==='DEVICE_ALREADY_REGISTERED')
  const removed=await push.unsubscribe(a,{endpoint:null})
  assert.equal(removed.enabled,false);assert.equal(removed.deviceCount,0)
})


// End-to-end restricted-role OPORA handoff: a real synthetic Weekly Pulse
// result, encrypted module choice, growth-course transaction and Day 1 read.
// This runs only against the isolated Postgres CI fixture, never production.
test('OPORA stage-3 consent creates exactly one Day 1 cycle and keeps saved testing', async () => {
  const {createGrowthCourseRepository} = await import('../lib/app/growth-course.js')
  const {createDailyCourseRepository} = await import('../lib/app/growth-daily.js')
  const {courseMeasuredProfile} = await import('../lib/inner-growth/course-strategy.js')
  const {ANTISTRESS_MODULE_FINDER_ITEMS} = await import('../lib/inner-growth/antistress-module-router.js')
  const who=actor(randomUUID(),randomUUID())
  const growth=createGrowthCourseRepository(config)
  const daily=createDailyCourseRepository(config)
  const db=await adminClient()
  try {
    await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,'synthetic-opora@example.invalid'])
    await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
    await repo.ensureAccount(who)
    await repo.onboarding(who,{
      adult:true,necessary:true,marketing:false,displayName:'Synthetic OPORA learner',
      uiLocale:'en',timezone:'UTC',goal:'explore',
    })
    let course=await growth.command(who,{action:'start',consent:true})
    course=await growth.command(who,{
      action:'intake',expectedRevision:course.course.revision,
      concerns:'Synthetic stress during ordinary activities',
      focusTags:['stress','mood','energy'],
    })
    assert.equal(course.course.stage,2)
    const run=await repo.startRun(who,{
      definitionKey:weekly.key,definitionVersion:weekly.version,
      instrumentLocale:weekly.instrumentLocale,operationId:randomUUID(),
    })
    const saved=await repo.saveRun(who,run.id,{
      answers:answer(weekly,5),context:{},progress:weekly.questions.length,
      expectedRevision:run.revision,operationId:randomUUID(),
    })
    const completed=await repo.submitRun(who,run.id,{expectedRevision:saved.revision})
    const profile=courseMeasuredProfile({
      results:[completed],testKeys:['hh-weekly-pulse'],locale:'en',
    })
    const selected=profile.eligible.slice(0,Math.min(3,profile.eligible.length)).map(x=>x.id)
    assert.ok(selected.length>0,'Synthetic Weekly Pulse has current measured practice scales')
    // Earlier stages are exercised by the existing plan tests; advance the
    // synthetic course to the real module decision with its completed test.
    await db.query(`update app_private.growth_courses
      set stage=3,test_keys=ARRAY['hh-weekly-pulse']::text[],revision=revision+1,updated_at=now()
      where account_id=$1`,[who.id])
    course=await growth.read(who)
    assert.equal(course.course.stage,3)
    assert.equal(course.assessments.selectedTests[0].completed,true)
    const request={
      action:'choose-goals',expectedRevision:course.course.revision,
      scaleKeys:selected,consent:true,durationDays:14,
      moduleId:'AS5',moduleGoal:'undecided',
      moduleAnswers:Object.fromEntries(ANTISTRESS_MODULE_FINDER_ITEMS.map(x=>[x.id,null])),
      problemLabel:'Synthetic daily stress observation',intention:'',timeZone:'UTC',
    }
    const started=await growth.command(who,request)
    assert.equal(started.course.stage,4)
    assert.equal(started.course.moduleChoice.id,'AS5')
    assert.equal(started.assessments.selectedTests[0].completed,true)
    const today=await daily.read(who,'en')
    assert.equal(today.cycle.moduleId,'AS5')
    assert.equal(today.cycle.day,1)
    assert.equal(today.cycle.preferences.length,'standard')
    assert.equal(today.cycle.preferences.imagery,'optional')
    assert.equal(today.cycle.preferences.checkinFrequency,'daily')
    assert.equal(today.roadmap.length,14)
    assert.ok(today.lesson?.id)
    await assert.rejects(growth.command(who,request),{code:'REVISION_CONFLICT'})
    const cycleCount=await db.query('select count(*)::int as n from app_private.growth_cycles where account_id=$1',[who.id])
    const resultCount=await db.query('select count(*)::int as n from app.assessment_results where account_id=$1',[who.id])
    assert.equal(cycleCount.rows[0].n,1)
    assert.equal(resultCount.rows[0].n,1)
  } finally {
    await db.end()
  }
})


test('private session share grants enforce per-consultation ownership under real Postgres roles', async()=>{
  // Synthetic A/B test uses the exact deployed migration; never a production DB.
  const {readFile}=await import('node:fs/promises')
  const db=await adminClient()
  try{
    await db.query('create schema if not exists storage')
    await db.query('create table if not exists storage.buckets (id text primary key,name text not null,public boolean,file_size_limit bigint,allowed_mime_types text[])')
    const sql=await readFile(new URL('../sql/client-delivery-sessions-20261015.sql',import.meta.url),'utf8')
    // setup() already applied the approved SQL once; duplicate CREATE POLICY fails.
    assert.match(sql,/create policy hh_delivery_server_only/)
    const parents=await db.query("select to_regclass('app_private.client_delivery_sessions') as sessions,to_regclass('app_private.client_delivery_assets') as assets")
    assert.ok(parents.rows[0].sessions&&parents.rows[0].assets)
    // The private PDF extension is additive and does not grant browser DB access.
    const pdfExtension=await readFile(new URL('../sql/client-delivery-session-private-pdfs-20261015.sql',import.meta.url),'utf8')
    await db.query(pdfExtension)
    const permittedMime=(await db.query("select allowed_mime_types from storage.buckets where id='hh-client-private-media'")).rows[0].allowed_mime_types
    assert.ok(permittedMime.includes('application/pdf'))
    const bucket=(await db.query("select public,file_size_limit from storage.buckets where id='hh-client-private-media'")).rows[0]
    assert.ok(bucket)
    assert.equal(bucket.public,false)
    assert.equal(Number(bucket.file_size_limit),50_000_000)
    const clientA=randomUUID(),clientB=randomUUID(),sessionA=randomUUID(),sessionB=randomUUID()
    const pdfConstraint=(await db.query("select pg_get_constraintdef(c.oid) as definition from pg_constraint c where c.conname='client_delivery_assets_asset_kind_check'")).rows[0].definition
    assert.match(pdfConstraint,/pdf/)

    for(const [id,clientId] of [[sessionA,clientA],[sessionB,clientB]]){
      await db.query("insert into app_private.client_delivery_sessions(id,legacy_client_id,occurred_on,draft_payload,status) values($1,$2,'2026-10-15','synthetic-encrypted-fixture','draft')",[id,clientId])
    }
    const grant=randomUUID()
    await db.query("insert into app_private.client_session_share_grants(id,session_id,legacy_client_id,selector,secret_hash,expires_at) values($1,$2,$3,$4,$5,now()+interval '30 days')",[grant,sessionA,clientA,'aaaaaaaaaaaaaaaaaaaaaa','a'.repeat(64)])
    // A grant for Session B cannot be spoofed as Client A, even with Session B's UUID.
    await assert.rejects(db.query("insert into app_private.client_session_share_grants(id,session_id,legacy_client_id,selector,secret_hash,expires_at) values($1,$2,$3,$4,$5,now()+interval '30 days')",[randomUUID(),sessionB,clientA,'bbbbbbbbbbbbbbbbbbbbbb','b'.repeat(64)]),e=>e.code==='23503')
    await assert.rejects(db.query("insert into app_private.client_delivery_assets(id,legacy_client_id,session_id,asset_kind,scope,object_key,mime,max_bytes,status) values($1,$2,$3,'audio','practitioner','synthetic-path','audio/mp4',1024,'pending')",[randomUUID(),clientB,sessionA]),e=>e.code==='23503')
    for(const table of ['client_delivery_sessions','client_delivery_assets','client_session_share_grants','client_session_viewer_sessions']){
      await assert.rejects(rawAs(a,'authenticated',database=>database.query('select * from app_private.'+table)),e=>e.code==='42501')
      assert.equal((await db.query('select relrowsecurity from pg_class where oid=$1::regclass',['app_private.'+table])).rows[0].relrowsecurity,true)
    }
    const permitted=await rawAs(a,'hh_app_backend',database=>database.query('select count(*)::int as total from app_private.client_delivery_sessions'))
    assert.equal(permitted.rows[0].total,2)
    // Two isolated connections exercise both winners of finalization vs cleanup.
    // Only pending, never-ready rows may be claimed; published/ready keys survive.
    const finishing=await adminClient(),cleaning=await adminClient()
    const assetA=randomUUID(),assetB=randomUUID()
    const claim="update app_private.client_delivery_assets set status='removed' where id in (select id from app_private.client_delivery_assets where legacy_client_id=$1 and session_id=$2 and ready_at is null and status in ('pending','removed') and created_at < now()-interval '24 hours' order by created_at limit 30 for update skip locked) and ready_at is null and status in ('pending','removed') returning object_key"
    try {
      for(const id of [assetA,assetB])await db.query("insert into app_private.client_delivery_assets(id,legacy_client_id,session_id,asset_kind,scope,object_key,mime,max_bytes,status,created_at) values($1,$2,$3,'audio','client',$4,'audio/mp4',512,'pending',now()-interval '2 days')",[id,clientA,sessionA,'synthetic-race-'+id])
      await finishing.query('begin');await finishing.query('set local role hh_app_backend')
      await finishing.query("update app_private.client_delivery_assets set status='ready',ready_at=now(),bytes=512 where id=$1 and status='pending'",[assetA])
      await cleaning.query('begin');await cleaning.query('set local role hh_app_backend')
      await cleaning.query("set local statement_timeout='2s'")
      const claimed=await cleaning.query(claim,[clientA,sessionA])
      assert.deepEqual(claimed.rows.map(row=>row.object_key),['synthetic-race-'+assetB])
      // A concurrent finalizer can no longer turn the claimed row ready.
      const rejectedFinish=finishing.query("update app_private.client_delivery_assets set status='ready',ready_at=now(),bytes=512 where id=$1 and status='pending' returning id",[assetB])
      await cleaning.query('commit')
      assert.equal((await rejectedFinish).rowCount,0)
      await finishing.query('commit')
      const retryClaim=await cleaning.query(claim,[clientA,sessionA])
      assert.deepEqual(retryClaim.rows.map(row=>row.object_key),['synthetic-race-'+assetB])
      assert.equal((await db.query('select status from app_private.client_delivery_assets where id=$1',[assetA])).rows[0].status,'ready')
    } finally {
      await cleaning.query('rollback');await finishing.query('rollback')
      await finishing.end();await cleaning.end()
    }

  }finally{await db.end()}
})



test('verified Google report claim atomically links one client/CRM contact and pins the saved publication', async()=>{
  const {readFile}=await import('node:fs/promises')
  const admin=await adminClient()
  const clientId=randomUUID(),sessionId=randomUUID(),grantId=randomUUID(),selector='save'+randomUUID().replaceAll('-','').slice(0,18)
  const recipient=actor(randomUUID(),randomUUID()),accountB=actor(randomUUID(),randomUUID()),owner=actor(randomUUID(),randomUUID())
  const googleEmail='report-'+recipient.id+'@example.invalid'
  const store={findClientById:async id=>id===clientId?{id,status:'active',fullName:'Synthetic report client',email:googleEmail,locale:'en'}:null}
  const practitionerId='246aa1a3-a371-5a83-9f4b-cd23ff027a76'
  const previous=(await admin.query('select trusted_auth_user_id,active,status,public_profile from app.practitioners where id=$1',[practitionerId])).rows[0]
  const oldCrm=process.env.HH_CRM_ENABLED
  try{
    process.env.HH_CRM_ENABLED='true'
    for(const who of [recipient,accountB,owner]){
      await admin.query('insert into auth.users(id,email) values($1,$2)',[who.id,who===recipient?googleEmail:who.id+'@example.invalid'])
      await admin.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
      await repo.ensureAccount(who)
      await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic report account',uiLocale:'en',timezone:'America/Toronto',goal:'explore'})
    }
    assert.ok(previous,'seeded primary practitioner exists')
    await admin.query("update app.practitioners set trusted_auth_user_id=$2,active=true,status='approved',public_profile=$3 where id=$1",[practitionerId,owner.id,JSON.stringify({name:'Synthetic practitioner'})])
    // Apply only the actual prerequisite migrations and proposed SQL in the
    // guarded loopback fixture, never production. No mock schema or RLS bypass.
    for(const file of [
      '20261018122353_hh_crm_owner_contacts_secure_activation_20261018.sql',
      '20261018123830_hh_crm_contact_lifecycle.sql',
      '20261018183403_hh_crm_followups_activity_sources_20261018.sql',
      '20261018184529_hh_crm_phone_first_contacts_20261018.sql',
      '20261020165000_hh_public_service_crm_contact_intake_20261020.sql',
    ])await admin.query(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'))
    const sql=await readFile(new URL('../sql/client-session-google-save-20261015.sql',import.meta.url),'utf8')
    await admin.query(sql)
    await admin.query(await readFile(new URL('../supabase/migrations/20261126153747_hh_client_report_google_crm_claim_20261126.sql',import.meta.url),'utf8'))
    const payload=(version)=>seal({title:'Private session v'+version,summary:'Approved synthetic content',
      reportDocumentId:null,media:[],plan:{}},{accountId:clientId,recordId:sessionId,field:'session.published'},config)
    await admin.query(
      "insert into app_private.client_delivery_sessions(id,legacy_client_id,occurred_on,draft_payload,published_payload,status,draft_revision,published_revision) values($1,$2,'2026-10-15','synthetic-owner-draft',$3,'published',1,1)",
      [sessionId,clientId,payload(1)]
    )
    await admin.query(
      "insert into app_private.client_session_share_grants(id,session_id,legacy_client_id,selector,secret_hash,access_version,expires_at) values($1,$2,$3,$4,$5,1,now()+interval '30 days')",
      [grantId,sessionId,clientId,selector,'a'.repeat(64)]
    )
    const intent=await createSessionSaveIntent(config,store,{clientId,sessionId,grantId,grantVersion:1},randomUUID())
    assert.equal(intent.sourceKind,'client_session')
    const proof=(await admin.query('select browser_secret_hash from app_private.save_intents where id=$1',[intent.id])).rows[0].browser_secret_hash
    // The user explicitly confirms the destination Account after sign-in.
    await assert.rejects(commitSessionSaveIntent(config,store,recipient,intent.id,proof),e=>e.code==='REPORT_RECIPIENT_MISMATCH')
    await assert.rejects(commitSessionSaveIntent(config,store,accountB,intent.id,proof,{googleEmail:'foreign@example.invalid'}),e=>e.code==='REPORT_RECIPIENT_MISMATCH')
    assert.equal((await admin.query('select count(*)::int as n from app_private.client_report_crm_links where legacy_client_id=$1',[clientId])).rows[0].n,0)
    const resource=await commitSessionSaveIntent(config,store,recipient,intent.id,proof,{googleEmail})
    assert.ok(resource.id)
    assert.equal((await commitSessionSaveIntent(config,store,recipient,intent.id,proof,{googleEmail})).id,resource.id)
    const saved=await readSavedSession(config,store,recipient,resource.id)
    assert.equal(saved.session.title,'Private session v1')
    assert.equal(saved.session.clientId,undefined)
    await assert.rejects(readSavedSession(config,store,accountB,resource.id),e=>e.code==='SESSION_UNAVAILABLE')
    const bind=(await admin.query('select account_id from app_private.client_account_bindings where legacy_client_id=$1',[clientId])).rows
    assert.deepEqual(bind,[{account_id:recipient.id}])
    assert.ok(!(await listLegacyClientIdsForAccount(config,recipient)).includes(clientId),'single report claim must not unlock unrelated study links')
    const links=(await admin.query('select account_id,owner_id,contact_id from app_private.client_report_crm_links where legacy_client_id=$1',[clientId])).rows
    assert.equal(links.length,1)
    assert.equal(links[0].account_id,recipient.id)
    assert.equal(links[0].owner_id,owner.id)
    const contact=(await admin.query('select lifecycle,email_verified,suppressed from app.crm_contacts where id=$1',[links[0].contact_id])).rows[0]
    assert.deepEqual(contact,{lifecycle:'client',email_verified:false,suppressed:false})
    assert.equal((await admin.query('select count(*)::int as n from app.crm_consent_ledger where contact_id=$1',[links[0].contact_id])).rows[0].n,0)
    assert.equal((await rawAs(accountB,'hh_app_backend',database=>database.query('select legacy_client_id from app_private.client_report_crm_links where legacy_client_id=$1',[clientId]))).rowCount,0)
    await assert.rejects(rawAs(recipient,'authenticated',database=>database.query('select * from app_private.client_report_crm_links')),e=>e.code==='42501')
    await assert.rejects(rawAs(recipient,'hh_app_backend',database=>database.query('select contact_ciphertext from app.crm_contacts')),e=>e.code==='42501')
    const second=await createSessionSaveIntent(config,store,{clientId,sessionId,grantId,grantVersion:1},randomUUID())
    const secondProof=(await admin.query('select browser_secret_hash from app_private.save_intents where id=$1',[second.id])).rows[0].browser_secret_hash
    await assert.rejects(commitSessionSaveIntent(config,store,accountB,second.id,secondProof,{googleEmail:'foreign@example.invalid'}),e=>e.code==='REPORT_RECIPIENT_MISMATCH')
    await admin.query("update app_private.client_delivery_sessions set published_payload=$2,published_revision=2,draft_revision=2 where id=$1",
      [sessionId,payload(2)])
    await assert.rejects(readSavedSession(config,store,recipient,resource.id),e=>e.code==='SESSION_CHANGED')
    const newIntent=await createSessionSaveIntent(config,store,{clientId,sessionId,grantId,grantVersion:1},randomUUID())
    const newProof=(await admin.query('select browser_secret_hash from app_private.save_intents where id=$1',[newIntent.id])).rows[0].browser_secret_hash
    assert.equal((await commitSessionSaveIntent(config,store,recipient,newIntent.id,newProof,{googleEmail})).id,resource.id)
    assert.equal((await readSavedSession(config,store,recipient,resource.id)).session.title,'Private session v2')
    assert.equal((await admin.query('select count(*)::int as n from app_private.client_report_crm_links where legacy_client_id=$1',[clientId])).rows[0].n,1)
    const oldFlag=process.env.HH_CLIENT_DELIVERY_ENABLED
    try{
      process.env.HH_CLIENT_DELIVERY_ENABLED='true'
      assert.equal((await repo.bootstrap(recipient)).savedSessions.filter(row=>row.id===resource.id).length,1)
    }finally{if(oldFlag===undefined)delete process.env.HH_CLIENT_DELIVERY_ENABLED
      else process.env.HH_CLIENT_DELIVERY_ENABLED=oldFlag}
    await removeSavedSession(config,recipient,resource.id)
    await assert.rejects(readSavedSession(config,store,recipient,resource.id),e=>e.code==='SESSION_UNAVAILABLE')

    // Exercise the actual owner draft, primary attachment, sealed publication,
    // invitation exchange, Google/CRM claim and Daybook index. The database
    // fixture is loopback-only; no real storage uploads or provider calls.
    const {createClientSession,getOwnerSession,attachSessionAsset,publishClientSession,getPublishedClientSession,saveOwnerDraft}=await import('../lib/clients/session-delivery-service.js')
    const {changeSessionGrant,exchangeSessionGuest,authorizeSessionInvitation,authorizeSessionGuest}=await import('../lib/clients/session-delivery-access.js')
    const {listSavedProgramReports}=await import('../lib/app/daybook-report-index.js')
    await admin.query('create schema if not exists storage')
    await admin.query('create table if not exists storage.buckets (id text primary key,name text not null,public boolean,file_size_limit bigint,allowed_mime_types text[])')
    const kindConstraint=(await admin.query("select pg_get_constraintdef(oid) as definition from pg_constraint where conname='client_delivery_assets_asset_kind_check'")).rows[0].definition
    if(!kindConstraint.includes('pdf'))await admin.query(await readFile(new URL('../sql/client-delivery-session-private-pdfs-20261015.sql',import.meta.url),'utf8'))
    const pdfId=randomUUID(),assetId=randomUUID(),replacementId=randomUUID()
    const pdfOptions={occurredOn:'2026-11-25',title:'Synthetic original PDF',reportFormat:'pdf',requestId:pdfId,reportLocale:'en',programPlacement:{program:'business',week:8}}
    assert.equal((await createClientSession(config,store,clientId,pdfOptions)).id,pdfId)
    assert.equal((await createClientSession(config,store,clientId,pdfOptions)).existing,true)
    const oldPdfFlag=process.env.HH_PDF_REPORT_GOOGLE_CRM_READY
    const review=async()=>{
      const ownerDraft=await getOwnerSession(config,store,clientId,pdfId)
      return {expectedRevision:ownerDraft.draftRevision,expectedReportDocumentId:null,expectedReportFingerprint:null}
    }
    try{
      process.env.HH_PDF_REPORT_GOOGLE_CRM_READY='false'
      await assert.rejects(publishClientSession(config,store,clientId,pdfId,await review()),e=>e.code==='PDF_REPORT_GOOGLE_GATE_REQUIRED')
      process.env.HH_PDF_REPORT_GOOGLE_CRM_READY='true'
      await assert.rejects(publishClientSession(config,store,clientId,pdfId,await review()),e=>e.code==='PRIMARY_PDF_REQUIRED')
      for(const id of [assetId,replacementId])await admin.query(
        "insert into app_private.client_delivery_assets(id,legacy_client_id,session_id,asset_kind,scope,object_key,mime,max_bytes,bytes,status,ready_at) values($1,$2,$3,'pdf','client',$4,'application/pdf',15000000,512,'ready',now())",
        [id,clientId,pdfId,'synthetic-pdf-'+id])
      await attachSessionAsset(config,store,clientId,pdfId,assetId)
      assert.equal((await getOwnerSession(config,store,clientId,pdfId)).draft.primaryPdfAssetId,assetId)
      await publishClientSession(config,store,clientId,pdfId,await review())
      const invite=await changeSessionGrant(config,store,clientId,pdfId,'copy')
      const viewer=await exchangeSessionGuest(config,store,invite.selector,invite.secret)
      const credential={id:viewer.id,secretHash:createHash('sha256').update('hh-session-access-v1:'+viewer.secret).digest('hex')}
      await assert.rejects(authorizeSessionGuest(config,store,invite.selector,credential),e=>e.code==='SESSION_UNAVAILABLE')
      const access=await authorizeSessionInvitation(config,store,invite.selector,credential)
      assert.equal(access.session,undefined)
      await assert.rejects(createSessionSaveIntent(config,store,{clientId,sessionId:pdfId,cabinetSelector:'a'.repeat(22)},randomUUID()),e=>e.code==='SESSION_UNAVAILABLE')
      const pdfIntent=await createSessionSaveIntent(config,store,access,randomUUID())
      const pdfProof=(await admin.query('select browser_secret_hash from app_private.save_intents where id=$1',[pdfIntent.id])).rows[0].browser_secret_hash
      await assert.rejects(commitSessionSaveIntent(config,store,accountB,pdfIntent.id,pdfProof,{googleEmail:'foreign@example.invalid'}),e=>e.code==='REPORT_RECIPIENT_MISMATCH')
      const pdfResource=await commitSessionSaveIntent(config,store,recipient,pdfIntent.id,pdfProof,{googleEmail})
      assert.equal((await readSavedSession(config,store,recipient,pdfResource.id)).session.primaryPdfAssetId,assetId)
      await assert.rejects(readSavedSession(config,store,accountB,pdfResource.id),e=>e.code==='SESSION_UNAVAILABLE')
      assert.deepEqual((await listSavedProgramReports(config,store,recipient,'business')).reports,[{id:pdfResource.id,occurredOn:'2026-11-25',week:8}])
      assert.deepEqual((await listSavedProgramReports(config,store,accountB,'business')).reports,[])
      assert.equal((await admin.query('select count(*)::int as n from app_private.client_report_crm_links where legacy_client_id=$1',[clientId])).rows[0].n,1)
      await attachSessionAsset(config,store,clientId,pdfId,replacementId)
      const replacement=await getOwnerSession(config,store,clientId,pdfId)
      await saveOwnerDraft(config,store,clientId,pdfId,{expectedRevision:replacement.draftRevision,draft:{...replacement.draft,primaryPdfAssetId:replacementId,media:replacement.draft.media.filter(m=>m.assetId!==assetId)}})
      assert.equal((await getPublishedClientSession(config,store,clientId,pdfId)).primaryPdfAssetId,assetId,'draft replacement does not mutate approved report')
      await publishClientSession(config,store,clientId,pdfId,await review())
      assert.equal((await getPublishedClientSession(config,store,clientId,pdfId)).primaryPdfAssetId,replacementId)
      await assert.rejects(readSavedSession(config,store,recipient,pdfResource.id),e=>e.code==='SESSION_CHANGED')
      const pending=await createSessionSaveIntent(config,store,access,randomUUID())
      const pendingProof=(await admin.query('select browser_secret_hash from app_private.save_intents where id=$1',[pending.id])).rows[0].browser_secret_hash
      await changeSessionGrant(config,store,clientId,pdfId,'revoke')
      await assert.rejects(commitSessionSaveIntent(config,store,recipient,pending.id,pendingProof,{googleEmail}),e=>e.code==='SESSION_UNAVAILABLE')
      process.env.HH_PDF_REPORT_GOOGLE_CRM_READY='false'
      await assert.rejects(getPublishedClientSession(config,store,clientId,pdfId),e=>e.code==='SESSION_UNAVAILABLE')
    }finally{if(oldPdfFlag===undefined)delete process.env.HH_PDF_REPORT_GOOGLE_CRM_READY;else process.env.HH_PDF_REPORT_GOOGLE_CRM_READY=oldPdfFlag}

  }finally{
    if(oldCrm===undefined)delete process.env.HH_CRM_ENABLED;else process.env.HH_CRM_ENABLED=oldCrm
    if(previous)await admin.query('update app.practitioners set trusted_auth_user_id=$2,active=$3,status=$4,public_profile=$5 where id=$1',[practitionerId,previous.trusted_auth_user_id,previous.active,previous.status,JSON.stringify(previous.public_profile)])
    await admin.end()
  }
})

test('saved session table is account-scoped and the raw recipient cannot write',async()=>{
  const rows=await rawAs(a,'authenticated',db=>db.query('select id from app.saved_sessions'))
  assert.ok(Array.isArray(rows.rows))
  await assert.rejects(rawAs(b,'authenticated',db=>db.query('insert into app.saved_sessions(account_id,source_session_id,legacy_client_id,source_revision,source_hash,occurred_on) values($1,$2,$3,1,$4,current_date)',
    [B,randomUUID(),randomUUID(),'sha256:'+'a'.repeat(64)])),e=>e.code==='42501')
})

// Six immutable EN/RU split editions: synthetic loopback DB only.
test('split and Bach v2 fixtures retain exact technical fields and all eight historical v1 definitions', async () => {
  const db = await adminClient()
  try {
    for (const definition of [...HH_SPLIT_V2_DEFINITIONS, ...BACH_V2_DEFINITIONS]) {
      for (const def of [definition, getAssessmentDefinition(definition.key, 'v1', definition.instrumentLocale)]) {
        const row = (await db.query('select * from app.assessment_versions where id=$1', [def.id])).rows[0]
        assert.ok(row)
        assert.deepEqual(row.definition, def)
        assert.deepEqual(row.questions, def.questions)
        assert.equal(row.definition_key, def.key)
        assert.equal(row.definition_version, def.version)
        assert.equal(row.instrument_locale, def.instrumentLocale)
        assert.equal(row.translation_version, def.translationVersion)
        assert.equal(row.scoring_key, def.scoringKey)
        assert.equal(row.scoring_version, def.scoringVersion)
        assert.deepEqual(row.result_schema, { version: def.resultVersion })
        assert.equal(row.timeframe, def.timeframe)
        assert.deepEqual(row.source_metadata, def.source)
        assert.equal(row.content_hash, def.contentHash)
        assert.equal(row.status, 'published')
        if (def.version === 'v2') assert.deepEqual(row.answer_schema, { type: 'integer', minimum: 0, maximum: def.key === 'hh-bach-flower-profile' ? 5 : 4 })
      }
    }
  } finally { await db.end() }
})

test('account split v2 EN/RU start-save-submit-readback preserves v1 history and owner isolation', async () => {
  const owner = actor(randomUUID(), randomUUID()), outsider = actor(randomUUID(), randomUUID())
  const db = await adminClient()
  try {
    for (const who of [owner, outsider]) {
      await db.query('insert into auth.users(id,email) values($1,$2)', [who.id, who.id+'@example.invalid'])
      await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [who.claims.session_id, who.id])
    }
  } finally { await db.end() }
  for (const who of [owner, outsider]) {
    await repo.ensureAccount(who)
    await repo.onboarding(who, { adult: true, necessary: true, marketing: false, displayName: 'Synthetic Split', uiLocale: 'en', timezone: 'UTC', goal: 'explore' })
  }
  for (const def of HH_SPLIT_V2_DEFINITIONS) {
    const old = getAssessmentDefinition(def.key, 'v1', def.instrumentLocale)
    let legacyRun = await start(owner, old)
    legacyRun = await save(legacyRun, owner, 2)
    const legacy = await repo.submitRun(owner, legacyRun.id, { expectedRevision: legacyRun.revision })
    const before = await repo.getResult(owner, legacy.id)
    assert.equal(before.dimensions.length, 1)
    assert.equal(before.dimensions[0].value, 2)
    let run = await start(owner, def)
    await assert.rejects(() => repo.getRun(outsider, run.id), /NOT_FOUND/)
    const count = def.key === 'hh-money-pressure' ? 3 : 5
    const responses = Object.fromEntries(def.questions.map((q, i) => [q.id, i < count ? 2 : 4]))
    run = await repo.saveRun(owner, run.id, { answers: responses, context: {}, progress: 6, expectedRevision: run.revision, operationId: randomUUID() })
    assert.equal(run.definitionVersion, 'v2')
    assert.deepEqual((await repo.getRun(owner, run.id)).answers, responses)
    await assert.rejects(() => repo.saveRun(outsider, run.id, { answers: responses, context: {}, progress: 6, expectedRevision: run.revision, operationId: randomUUID() }), /NOT_FOUND/)
    await assert.rejects(() => repo.submitRun(outsider, run.id, { expectedRevision: run.revision }), /NOT_FOUND/)
    const result = await repo.submitRun(owner, run.id, { expectedRevision: run.revision })
    assert.equal(result.definitionId, def.id)
    assert.equal(result.contentHash, def.contentHash)
    assert.equal(result.instrumentLocale, def.instrumentLocale)
    assert.equal(result.definitionVersion, 'v2')
    assert.deepEqual(result.dimensions.map(d => d.value), [2, 4])
    assert.equal(result.dimensions.length, 2)
    assert.deepEqual(result.dimensions.map(d => d.key), def.scoring.dimensions.map(d => d.key))
    assert.deepEqual((await repo.getResult(owner, result.id)).dimensions, result.dimensions)
    assert.deepEqual(await repo.getResult(owner, legacy.id), before)
    await assert.rejects(() => repo.getResult(outsider, result.id), /NOT_FOUND/)
    await assert.rejects(() => repo.getResult(outsider, legacy.id), /NOT_FOUND/)
  }
})

test('guest split v2 EN/RU start-save-submit-readback retains two dimensions and session isolation', async () => {
  const guestRepo = createGuestRepository(config)
  const owner = createGuestCredential(), outsider = createGuestCredential()
  for (const credential of [owner, outsider]) await guestRepo.createSession(credential, { adult: true, necessary: true, uiLocale: 'en', timezone: 'UTC' })
  for (const def of HH_SPLIT_V2_DEFINITIONS) {
    if (def.key === 'hh-money-pressure') {
      // Account-only finance reflection: keep the real guest repository gate tested.
      await assert.rejects(() => guestRepo.startRun(owner, { definitionKey: def.key, definitionVersion: def.version, instrumentLocale: def.instrumentLocale, operationId: randomUUID() }), /GUEST_TEST_UNAVAILABLE/)
      continue
    }
    let run = await guestRepo.startRun(owner, { definitionKey: def.key, definitionVersion: def.version, instrumentLocale: def.instrumentLocale, operationId: randomUUID() })
    const count = def.key === 'hh-money-pressure' ? 3 : 5
    run = await guestRepo.saveRun(owner, run.id, { answers: Object.fromEntries(def.questions.map((q, i) => [q.id, i < count ? 4 : 0])), context: {}, progress: 6, expectedRevision: run.revision, operationId: randomUUID() })
    await assert.rejects(() => guestRepo.saveRun(outsider, run.id, { answers: {}, context: {}, progress: 6, expectedRevision: run.revision, operationId: randomUUID() }), /NOT_FOUND/)
    await assert.rejects(() => guestRepo.submitRun(outsider, run.id, { expectedRevision: run.revision }), /NOT_FOUND/)
    const result = await guestRepo.submitRun(owner, run.id, { expectedRevision: run.revision })
    assert.equal(result.definitionId, def.id)
    assert.equal(result.contentHash, def.contentHash)
    assert.equal(result.instrumentLocale, def.instrumentLocale)
    assert.equal(result.definitionVersion, 'v2')
    assert.deepEqual(result.dimensions.map(d => d.value), [4, 0])
    assert.equal(result.dimensions.length, 2)
    assert.deepEqual(result.dimensions.map(d => d.key), def.scoring.dimensions.map(d => d.key))
    assert.deepEqual((await guestRepo.getResult(owner, result.id)).dimensions, result.dimensions)
    await assert.rejects(() => guestRepo.getResult(outsider, result.id), /NOT_FOUND/)
  }
})

const bachV2SyntheticAnswers = def => Object.fromEntries(def.questions.map(q =>
  [q.id, q.id === 'bach.situation.36' ? 5 : q.id === 'bach.control.03' ? 4 : 0]))
function assertBachV2SyntheticDimensions(result) {
  assert.equal(result.dimensions.length, 38)
  // Independent legacy arithmetic: situation 5 + peak bonus 2 = 7;
  // control 4 × 1.5 + peak bonus 1 + control-presence bonus 1.5 = 8.5.
  assert.equal(result.dimensions.find(d => d.key === 'bach.beech').value, 7)
  assert.equal(result.dimensions.find(d => d.key === 'bach.agrimony').value, 8.5)
  assert.ok(result.dimensions.filter(d => !['bach.beech', 'bach.agrimony'].includes(d.key)).every(d => d.value === 0))
  assert.ok(result.dimensions.every(d => d.direction === 'non-normative'))
}

test('account Bach v2 EN/RU lifecycle preserves v1 history and owner isolation', async () => {
  const owner = actor(randomUUID(), randomUUID()), outsider = actor(randomUUID(), randomUUID())
  const db = await adminClient()
  try {
    for (const who of [owner, outsider]) {
      await db.query('insert into auth.users(id,email) values($1,$2)', [who.id, who.id+'@example.invalid'])
      await db.query('insert into auth.sessions(id,user_id) values($1,$2)', [who.claims.session_id, who.id])
    }
  } finally { await db.end() }
  for (const who of [owner, outsider]) {
    await repo.ensureAccount(who)
    await repo.onboarding(who, { adult: true, necessary: true, marketing: false, displayName: 'Synthetic Bach', uiLocale: 'en', timezone: 'UTC', goal: 'explore' })
  }
  for (const def of BACH_V2_DEFINITIONS) {
    const old = getAssessmentDefinition(def.key, 'v1', def.instrumentLocale)
    let legacyRun = await start(owner, old)
    legacyRun = await save(legacyRun, owner, 0)
    const legacy = await repo.submitRun(owner, legacyRun.id, { expectedRevision: legacyRun.revision })
    const before = await repo.getResult(owner, legacy.id)
    assert.equal(before.dimensions.length, 38)
    assert.ok(before.dimensions.every(d => d.value === 0))
    let run = await start(owner, def)
    await assert.rejects(() => repo.getRun(outsider, run.id), /NOT_FOUND/)
    const responses = bachV2SyntheticAnswers(def)
    run = await repo.saveRun(owner, run.id, { answers: responses, context: {}, progress: def.questions.length, expectedRevision: run.revision, operationId: randomUUID() })
    assert.deepEqual((await repo.getRun(owner, run.id)).answers, responses)
    await assert.rejects(() => repo.saveRun(outsider, run.id, { answers: responses, context: {}, progress: def.questions.length, expectedRevision: run.revision, operationId: randomUUID() }), /NOT_FOUND/)
    await assert.rejects(() => repo.submitRun(outsider, run.id, { expectedRevision: run.revision }), /NOT_FOUND/)
    const result = await repo.submitRun(owner, run.id, { expectedRevision: run.revision })
    assert.equal(result.definitionId, def.id)
    assert.equal(result.contentHash, def.contentHash)
    assert.equal(result.instrumentLocale, def.instrumentLocale)
    assert.equal(result.definitionVersion, 'v2')
    assertBachV2SyntheticDimensions(result)
    assert.deepEqual((await repo.getResult(owner, result.id)).dimensions, result.dimensions)
    assert.deepEqual(await repo.getResult(owner, legacy.id), before)
    await assert.rejects(() => repo.getResult(outsider, result.id), /NOT_FOUND/)
    await assert.rejects(() => repo.getResult(outsider, legacy.id), /NOT_FOUND/)
  }
})

test('guest Bach v2 EN/RU lifecycle retains weighted themes and session isolation', async () => {
  const guestRepo = createGuestRepository(config)
  const owner = createGuestCredential(), outsider = createGuestCredential()
  for (const credential of [owner, outsider]) await guestRepo.createSession(credential, { adult: true, necessary: true, uiLocale: 'en', timezone: 'UTC' })
  for (const def of BACH_V2_DEFINITIONS) {
    let run = await guestRepo.startRun(owner, { definitionKey: def.key, definitionVersion: def.version, instrumentLocale: def.instrumentLocale, operationId: randomUUID() })
    run = await guestRepo.saveRun(owner, run.id, { answers: bachV2SyntheticAnswers(def), context: {}, progress: def.questions.length, expectedRevision: run.revision, operationId: randomUUID() })
    await assert.rejects(() => guestRepo.saveRun(outsider, run.id, { answers: {}, context: {}, progress: def.questions.length, expectedRevision: run.revision, operationId: randomUUID() }), /NOT_FOUND/)
    await assert.rejects(() => guestRepo.submitRun(outsider, run.id, { expectedRevision: run.revision }), /NOT_FOUND/)
    const result = await guestRepo.submitRun(owner, run.id, { expectedRevision: run.revision })
    assert.equal(result.definitionId, def.id)
    assert.equal(result.contentHash, def.contentHash)
    assert.equal(result.instrumentLocale, def.instrumentLocale)
    assert.equal(result.definitionVersion, 'v2')
    assertBachV2SyntheticDimensions(result)
    assert.deepEqual((await guestRepo.getResult(owner, result.id)).dimensions, result.dimensions)
    await assert.rejects(() => guestRepo.getResult(outsider, result.id), /NOT_FOUND/)
  }
})

// Companion account-memory security acceptance is part of this EXISTING isolated
// App R1 Postgres suite, not a new runner or unrelated media CI workflow.
// Execute only after the other fixture tests, using fresh synthetic owners.
test('Holistic Companion memory two-owner RLS, session, consent and erase', async () => {
  await import('../scripts/verify-agent-memory-rls-ci.mjs')
})


// Use the existing isolated App R1 PostgreSQL runner, no additional service or
// production data. Replay the exact released CRM schema and candidate SQL.
test('Reiki verified registration creates a single operational CRM contact; preserves existing suppression and RLS', async () => {
  const {readFile}=await import('node:fs/promises')
  const {syncReikiRegistration}=await import('../lib/academy/reiki-registration-store.js')
  const {operationHash,openSealed}=await import('../lib/app/crypto.js')
  const {PRACTITIONER_ID}=await import('../data/app-services.js')
  const db=await adminClient()
  const owner=actor(randomUUID(),randomUUID())
  const learner={...actor(randomUUID(),randomUUID()),email:'reiki-fresh@example.invalid'}
  const existing={...actor(randomUUID(),randomUUID()),email:'reiki-existing@example.invalid'}
  const outsider={...actor(randomUUID(),randomUUID()),email:'reiki-denied@example.invalid'}
  const authFor=(who,verified=true)=>({auth:{getUserIdentities:async()=>({data:{identities:[{provider:'google',identity_data:{email:who.email,email_verified:verified}}]},error:null})}})
  const run=(who,verified=true)=>syncReikiRegistration(config,who,authFor(who,verified),'es',{transact:(_config,acting,fn)=>rawAs(acting,'hh_app_backend',fn)})
  let previousOwner
  try{
    // The earlier memory RLS test creates the same NOLOGIN CRM role. Reuse
    // that verified role in this isolated database; replay every schema grant,
    // table and policy from the original historical migration unchanged.
    const priorRole=(await db.query("select rolcanlogin,rolsuper,rolbypassrls from pg_roles where rolname='hh_crm_backend'")).rows[0]
    if(priorRole)assert.deepEqual(priorRole,{rolcanlogin:false,rolsuper:false,rolbypassrls:false})
    for(const filename of [
      '20261018122353_hh_crm_owner_contacts_secure_activation_20261018.sql',
      '20261018123830_hh_crm_contact_lifecycle.sql',
      '20261018183403_hh_crm_followups_activity_sources_20261018.sql',
      '20261018184529_hh_crm_phone_first_contacts_20261018.sql',
      '20261125215204_hh_reiki_crm_registration.sql',
    ]){
      let sql=await readFile(new URL('../supabase/migrations/'+filename,import.meta.url),'utf8')
      if(priorRole&&filename==='20261018122353_hh_crm_owner_contacts_secure_activation_20261018.sql'){
        const declaration='create role hh_crm_backend nologin nobypassrls;'
        assert.equal(sql.split(declaration).length,2,'exact historical role declaration')
        sql=sql.replace(declaration,'-- verified isolated role already exists')
      }
      await db.query(sql)
    }
    for(const who of [owner,learner,existing,outsider]){
      await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.email])
      await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
      await repo.ensureAccount(who)
    }
    previousOwner=(await db.query('select trusted_auth_user_id from app.practitioners where id=$1',[PRACTITIONER_ID])).rows[0].trusted_auth_user_id
    await db.query('update app.practitioners set trusted_auth_user_id=$2 where id=$1',[PRACTITIONER_ID,owner.id])
    const formerId=randomUUID()
    const formerHash=operationHash({scope:'crm-email',owner:owner.id,email:existing.email},config)
    const formerCipher=seal({displayName:'Existing suppressed contact',email:existing.email,phone:''},{accountId:owner.id,recordId:formerId,field:'crm.contact'},config)
    await db.query("insert into app.crm_contacts(id,owner_id,contact_ciphertext,email_hash,locale,lifecycle,source,suppressed) values($1,$2,$3,$4,'en','archived','manual',true)",[formerId,owner.id,formerCipher,formerHash])
    assert.equal(await run(outsider,false),false)
    await Promise.all([run(learner),run(learner)])
    assert.equal(await run(learner),true)
    assert.equal(await run(existing),true)
    const contacts=(await db.query('select * from app.crm_contacts where owner_id=$1 order by created_at',[owner.id])).rows
    assert.equal(contacts.length,2)
    const preserved=contacts.find(c=>c.id===formerId)
    assert.equal(preserved.suppressed,true)
    assert.equal(preserved.lifecycle,'archived')
    assert.equal(preserved.contact_ciphertext,formerCipher)
    const fresh=contacts.find(c=>c.id!==formerId)
    assert.equal(fresh.locale,'es')
    assert.equal(fresh.source,'academy')
    assert.equal(fresh.email_verified,false)
    assert.equal(openSealed(fresh.contact_ciphertext,{accountId:owner.id,recordId:fresh.id,field:'crm.contact'},config).email,learner.email)
    const links=(await db.query('select account_id,contact_id,locale from app_private.crm_reiki_registrations where owner_id=$1',[owner.id])).rows
    assert.equal(links.length,2)
    assert.equal(links.find(x=>x.account_id===learner.id).contact_id,fresh.id)
    assert.equal(links.find(x=>x.account_id===existing.id).contact_id,formerId)
    assert.equal((await db.query('select count(*)::int as n from app.crm_consent_ledger where owner_id=$1',[owner.id])).rows[0].n,0)
    assert.equal((await rawAs(outsider,'hh_app_backend',c=>c.query('select contact_id from app_private.crm_reiki_registrations'))).rowCount,0)
    assert.equal((await rawAs(learner,'hh_app_backend',c=>c.query('select contact_id from app_private.crm_reiki_registrations'))).rowCount,1)
    assert.equal((await rawAs(outsider,'hh_app_backend',c=>c.query('select id from app.crm_contacts where owner_id=$1',[owner.id]))).rowCount,0)
    await assert.rejects(rawAs(outsider,'hh_app_backend',c=>c.query("insert into app.crm_contacts(id,owner_id,contact_ciphertext,email_hash,locale,lifecycle,source) values($1,$2,'invalid',$3,'en','lead','academy')",[randomUUID(),owner.id,'a'.repeat(64)])),err=>err.code==='42501')
    assert.equal((await db.query("select has_column_privilege('hh_app_backend','app.crm_contacts','contact_ciphertext','SELECT') as allowed")).rows[0].allowed,false)
    assert.equal((await db.query("select has_table_privilege('authenticated','app_private.crm_reiki_registrations','SELECT') as allowed")).rows[0].allowed,false)
    await db.query('delete from auth.sessions where id=$1',[learner.claims.session_id])
    await assert.rejects(run(learner),err=>err.code==='ACCOUNT_UNAVAILABLE'||err.code==='SIGN_IN_REQUIRED')
  }finally{
    if(previousOwner!==undefined)await db.query('update app.practitioners set trusted_auth_user_id=$2 where id=$1',[PRACTITIONER_ID,previousOwner])
    await db.end()
  }
})

// Exercise the actual app transaction and encryption, not a fake repository.
test('Self Discovery history: old baseline, equal retest, CAS, isolation and account cascade',async()=>{
 const id=randomUUID(),session=randomUUID(),who=actor(id,session),db=await adminClient()
 try{
  await db.query('insert into auth.users(id,email) values($1,$2)',[id,'discovery-'+id+'@example.invalid'])
  await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[session,id])
  await repo.ensureAccount(who)
  await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic discovery',uiLocale:'en',timezone:'America/Toronto',goal:'explore'})
  const initial=(await readDevelopmentGoals(config,who)).goals
  const vectors=emptyDevelopmentVectors()
  vectors.outer.ratings.body_health={current:0,desired:8,source:'self',recordedAt:'2026-11-01T12:00:00.000Z'}
  // Legacy pre-release baseline without a history row.
  const original={...initial,vectors}
  await rawAs(who,'hh_app_backend',d=>d.query('insert into app_private.development_goals(account_id,targets_ciphertext,revision) values($1,$2,1)',[id,seal(original,{accountId:id,recordId:id,field:'development.goals'},config)]))
  assert.equal((await readDevelopmentGoals(config,who,{includeHistory:true})).vectorHistory.length,1)
  const next=structuredClone(vectors)
  next.outer.ratings.body_health={...next.outer.ratings.body_health,current:6,recordedAt:'2026-11-08T12:00:00.000Z'}
  const saved=await saveDevelopmentGoals(config,who,{...initial,vectors:next,revision:1})
  const same=structuredClone(next);same.outer.ratings.body_health.recordedAt='2026-11-15T12:00:00.000Z'
  const race=await Promise.allSettled([1,2].map(()=>saveDevelopmentGoals(config,who,{...initial,vectors:same,revision:saved.revision})))
  assert.equal(race.filter(v=>v.status==='fulfilled').length,1)
  assert.equal(race.find(v=>v.status==='rejected').reason.code,'DEVELOPMENT_GOALS_CONFLICT')
  const archived=await readDevelopmentGoals(config,who,{includeHistory:true})
  assert.deepEqual(vectorHistoryRows(archived.vectorHistory,'outer','body_health').map(v=>v.current),[0,6,6])
  assert.equal((await readDevelopmentGoals(config,who)).vectorHistory,undefined)
  const raw=(await db.query('select payload_ciphertext from app_private.development_vector_history where account_id=$1',[id])).rows
  assert.equal(raw.length,3);assert.ok(raw.every(v=>!v.payload_ciphertext.includes('body_health')))
  assert.equal((await rawAs(b,'hh_app_backend',d=>d.query('select id from app_private.development_vector_history where account_id=$1',[id]))).rowCount,0)
  await assert.rejects(rawAs(b,'hh_app_backend',d=>d.query('insert into app_private.development_vector_history values($1,$2,99,$3,now())',[randomUUID(),id,'synthetic'])),{code:'42501'})
  await assert.rejects(rawAs(who,'hh_app_backend',d=>d.query('update app_private.development_vector_history set payload_ciphertext=$1 where account_id=$2',['synthetic',id])),{code:'42501'})
  await db.query('delete from app.accounts where id=$1',[id])
  assert.equal((await db.query('select id from app_private.development_vector_history where account_id=$1',[id])).rowCount,0)
 }finally{await db.end()}
})

test('account export includes only owner current corrections and survives forget, revoke and missing schema', async()=>{
 const owner=actor(randomUUID(),randomUUID()), outsider=actor(randomUUID(),randomUUID())
 const db=await adminClient()
 const {readFile}=await import('node:fs/promises')
 const {projectOwnerMemoryArchiveRow,ownerMemoryFingerprint}=await import('../lib/app/my-coach-memory-source.js')
 const {manageMyCoachMemorySelection}=await import('../lib/app/my-coach-memory-selection.js')
 try{
  for(const who of [owner,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
   await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic Memory Export',uiLocale:'en',timezone:'UTC',goal:'explore'})
  }
  const missing=await repo.exportData(owner)
  assert.equal(missing.format,'holistic-house-app-export-v1');assert.equal(missing.selectedMemory.exportStatus,'schema_unavailable')
  for(const file of ['20261129135000_hh_coach_profile_owner_consent.sql','20261122133522_hh_my_coach_durable_protocol_archive_v1_20261122.sql','20261120190000_hh_context_cloud_grants.sql','20261123023514_hh_daybook_coach_excerpt_consent_20261123.sql','20261129141636_pme_protocol_memory_corrections.sql'])
   await db.query(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'))
  await db.query('insert into app_private.client_ai_memory_settings(account_id,memory_enabled,sensitive_enabled) values($1,true,true)',[owner.id])
  const make=async()=>{
   const id=randomUUID(),ref=randomUUID(),quote='A synthetic quiet walk helps me.'
   const protocol={id,locale:'en',provenance:'client_reviewed_dialogue',completedAt:'2026-11-22T10:00:00.000Z',courseSessionId:'clarity_support',courseFieldReview:{version:'hh-coach-course-review-v1',courseSessionId:'clarity_support',events:[{fieldId:'resources',status:'confirmed',turnIndex:0,quote,revision:1}]},turns:[{role:'user',content:quote}]}
   const ciphertext=seal(protocol,{accountId:owner.id,recordId:id,field:'my_coach.protocol'},config)
   const item=projectOwnerMemoryArchiveRow(config,owner,{account_id:owner.id,protocol_id:id,schema_version:1,protocol_ciphertext:ciphertext}).items[0]
   await db.query('insert into app_private.my_coach_protocol_records(account_id,protocol_id,protocol_ciphertext) values($1,$2,$3)',[owner.id,id,ciphertext])
   await db.query("insert into app_private.client_ai_memory_protocol_refs(account_id,id,protocol_id,field_id,field_revision,turn_index,source_hash) values($1,$2,$3,'resources',1,0,$4)",[owner.id,ref,id,ownerMemoryFingerprint(config,owner.id,item)])
   await manageMyCoachMemorySelection(config,owner,{action:'correct',confirmed:true,operationId:randomUUID(),id:ref,expectedRevision:0,value:'Synthetic corrected answer.'})
   return {id,ref}
  }
  const first=await make()
  const oldSelectionFlag=process.env.HH_COACH_MEMORY_SELECTION_ENABLED,oldMemoryFlag=process.env.HH_CLIENT_MEMORY_ENABLED
  process.env.HH_COACH_MEMORY_SELECTION_ENABLED='false';process.env.HH_CLIENT_MEMORY_ENABLED='false'
  let current;try{current=await repo.exportData(owner)}finally{
   if(oldSelectionFlag===undefined)delete process.env.HH_COACH_MEMORY_SELECTION_ENABLED;else process.env.HH_COACH_MEMORY_SELECTION_ENABLED=oldSelectionFlag
   if(oldMemoryFlag===undefined)delete process.env.HH_CLIENT_MEMORY_ENABLED;else process.env.HH_CLIENT_MEMORY_ENABLED=oldMemoryFlag
  }
  assert.ok(current.account);assert.ok(Array.isArray(current.runs));assert.equal(current.selectedMemory.exportStatus,'ok')
  assert.deepEqual(current.selectedMemory.items.map(x=>[x.value,x.valueSource,x.revision,x.source.protocolId,x.source.fieldRevision]),[['Synthetic corrected answer.','owner_correction',1,first.id,1]])
  assert.doesNotMatch(JSON.stringify(current.selectedMemory),/ciphertext|source_hash|request_hash|operation_id|encryptionKey|synthetic quiet walk/)
  const other=await repo.exportData(outsider);assert.doesNotMatch(JSON.stringify(other.selectedMemory),/Synthetic corrected answer/)
  await manageMyCoachMemorySelection(config,owner,{action:'forget',confirmed:true,operationId:randomUUID(),id:first.ref,expectedRevision:1})
  assert.equal((await repo.exportData(owner)).selectedMemory.exportStatus,'empty')
  assert.equal((await db.query('select 1 from app_private.my_coach_protocol_records where account_id=$1 and protocol_id=$2',[owner.id,first.id])).rowCount,1)
  await make()
  await db.query('update app_private.client_ai_memory_settings set memory_enabled=false,sensitive_enabled=false where account_id=$1',[owner.id])
  const revoked=await repo.exportData(owner);assert.equal(revoked.selectedMemory.exportStatus,'empty');assert.deepEqual(revoked.selectedMemory.items,[])
  assert.equal((await db.query('select 1 from app_private.client_ai_memory_protocol_ref_versions where account_id=$1',[owner.id])).rowCount,0)
 }finally{await db.end()}
})

test('V13 course links use real owned canonical runs and immutable encrypted Daybook receipts',async()=>{
 const owner=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const db=await adminClient()
 const {createDaybookJournalRepository}=await import('../lib/app/daybook-journal.js')
 const {getV13Slot}=await import('../lib/app/personality-assessment-v13.mjs')
 const {v13ReceiptDraft,readV13Receipt,v13Progress}=await import('../lib/app/personality-v13-progress.mjs')
 const {verifiedHistoryResult}=await import('../lib/assessments/verified-history.js')
 const journal=createDaybookJournalRepository(config)
 const definition=getAssessmentDefinition('gad-7','v1','en')
 const slot=getV13Slot('v13.1-l01:gad-7'),pin=slot.pins.find(p=>p.id===definition.id)
 assert.ok(pin)
 try{
  for(const who of [owner,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
   await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic V13',uiLocale:'en',timezone:'UTC',goal:'explore'})
  }
  async function measurement(value){
   const run=await repo.startRun(owner,{definitionKey:definition.key,definitionVersion:definition.version,instrumentLocale:'en',operationId:randomUUID()})
   const draft=v13ReceiptDraft(slot,pin,run,owner.id)
   const write={...draft,operationId:randomUUID()}
   await assert.rejects(journal.save(outsider,write),{code:'V13_RUN_NOT_FOUND'})
   const saved=await journal.save(owner,write)
   assert.equal(saved.saved,true);assert.equal(saved.entry.id,run.id)
   assert.equal((await journal.save(owner,write)).replayed,true)
   const entry=(await journal.read(owner,run.id)).entry
   assert.equal(readV13Receipt(entry).definitionId,pin.id)
   await assert.rejects(journal.read(outsider,run.id),{code:'NOT_FOUND'})
   await assert.rejects(journal.save(owner,{...draft,revision:1,operationId:randomUUID(),text:'Change reserved link',tags:[]}),{code:'V13_RECEIPT_IMMUTABLE'})
   const completed=await repo.saveRun(owner,run.id,{answers:answer(definition,value),context:{},progress:definition.questions.length,expectedRevision:run.revision,operationId:randomUUID()})
   const result=await repo.submitRun(owner,run.id,{expectedRevision:completed.revision})
   const verified=await repo.getResult(owner,result.id)
   assert.equal(verified.runId,run.id)
   assert.equal(verifiedHistoryResult(verified),true)
   return {entry,result:verified,run}
  }
  const before=await measurement(2),after=await measurement(1)
  assert.notEqual(before.run.id,after.run.id)
  const history=[before.result,after.result]
  assert.equal(v13Progress([before.entry,after.entry],history,[],owner.id,verifiedHistoryResult).get(slot.slotId).measured.length,2)
  assert.equal(v13Progress([before.entry],history,[],outsider.id,verifiedHistoryResult).get(slot.slotId).measured.length,0)
  const raw=(await db.query('select payload_ciphertext from app_private.daybook_entries where account_id=$1',[owner.id])).rows
  assert.equal(raw.length,2);assert.ok(raw.every(row=>!row.payload_ciphertext.includes('gad-7')&&!row.payload_ciphertext.includes('answers')))
  const isolated=await rawAs(outsider,'hh_app_backend',d=>d.query('select id from app_private.daybook_entries where account_id=$1',[owner.id]))
  assert.equal(isolated.rowCount,0)
  await journal.remove(owner,{id:before.entry.id,revision:1,operationId:randomUUID()})
  assert.equal((await repo.getResult(owner,before.result.id)).runId,before.run.id)
  await assert.rejects(journal.save(owner,{...v13ReceiptDraft(slot,pin,before.run,owner.id),operationId:randomUUID()}),{code:'JOURNAL_ENTRY_DELETED'})
  await db.query('delete from app.accounts where id=$1',[owner.id])
  assert.equal((await db.query('select id from app_private.daybook_entries where account_id=$1',[owner.id])).rowCount,0)
  assert.equal((await db.query('select id from app.assessment_runs where account_id=$1',[owner.id])).rowCount,0)
 }finally{await db.end()}
})

test('Self Discovery V14 launches reused Russian forms only from their exact lesson slots',async()=>{
 const {V14_REUSED_RU_EDITIONS}=await import('../data/assessments/v14-reused-russian-editions.mjs')
 const {V14_COURSE_SLOTS}=await import('../lib/app/personality-v14-course.mjs')
 const {createDaybookJournalRepository}=await import('../lib/app/daybook-journal.js')
 const {v13ReceiptDraft,readV13Receipt}=await import('../lib/app/personality-v13-progress.mjs')
 const {scoreAssessment}=await import('../lib/assessments/scoring.js')
 const learner=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const db=await adminClient(),journal=createDaybookJournalRepository(config)
 try{
  for(const who of [learner,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
  }
  await repo.onboarding(learner,{adult:true,necessary:true,marketing:false,displayName:'Synthetic V14',uiLocale:'ru',timezone:'UTC',goal:'explore'})
  const snapshot=await repo.bootstrap(learner)
  for(const {key,pin,sourcePin} of Object.values(V14_REUSED_RU_EDITIONS)){
   const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===key)
   const input={definitionKey:key,definitionVersion:pin.version,instrumentLocale:'ru',operationId:randomUUID()}
   assert.ok(snapshot.localizedAssessmentIds.includes(pin.id),key)
   await assert.rejects(repo.startRun(learner,input),{code:'TEST_UNAVAILABLE'})
   await assert.rejects(repo.startRun(learner,{...input,v14CourseSlotId:'v13.1-l01:gad-7'}),{code:'V13_TEST_UNAVAILABLE'})
   await assert.rejects(repo.startRun(learner,{...input,instrumentLocale:'en',v14CourseSlotId:slot.slotId}),{code:'V13_TEST_UNAVAILABLE'})
   const scoped={...input,v14CourseSlotId:slot.slotId}
   await assert.rejects(repo.startRun(outsider,scoped),{code:'CONSENT_REQUIRED'})
   const run=await repo.startRun(learner,scoped)
   assert.equal(run.definitionId,pin.id)
   assert.equal((await repo.startRun(learner,{...scoped,operationId:randomUUID()})).id,run.id)
   const receipt=await journal.save(learner,{...v13ReceiptDraft(slot,pin,run,learner.id),operationId:randomUUID()})
   assert.equal(readV13Receipt(receipt.entry).definitionId,pin.id)
   const original=getAssessmentDefinition(key,sourcePin.version,'en')
   const answers=Object.fromEntries(original.questions.map(q=>[q.id,q.min??original.answerScale.min]))
   const saved=await repo.saveRun(learner,run.id,{answers,context:{},progress:original.questions.length,expectedRevision:run.revision,operationId:randomUUID()})
   const result=await repo.submitRun(learner,run.id,{expectedRevision:saved.revision})
   assert.equal(result.definitionId,pin.id)
   assert.deepEqual(result.dimensions,scoreAssessment(original,answers).dimensions)
   assert.equal((await rawAs(outsider,'hh_app_backend',d=>d.query('select id from app.assessment_results where id=$1',[result.id]))).rowCount,0)
  }
 }finally{await db.end()}
})

test('Business course uses real private assignment, immutable revision and linked canonical result/profile',async()=>{
 const {createDiscoveryCourseRepository}=await import('../lib/app/discovery-course-repository.js')
 const {createDiscoveryRevisionRepository}=await import('../lib/app/discovery-course-revision-store.js')
 const {discoveryCourseCatalog}=await import('../lib/app/discovery-course-registry.mjs')
 const {discoveryAssignmentId}=await import('../lib/app/discovery-course-assignment-id.js')
 const {createDaybookJournalRepository}=await import('../lib/app/daybook-journal.js')
 const owner=actor(randomUUID(),randomUUID()),learner=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const courseId='business-efficiency',catalog=discoveryCourseCatalog(courseId),release=catalog.release
 const candidate=createDiscoveryCourseRepository(config,courseId,'en',{environment:{HH_DISCOVERY_COURSE_RELEASES:release}})
 const ownerEditor=createDiscoveryRevisionRepository(config,courseId,{isOwner:a=>a.id===owner.id})
 const db=await adminClient()
 try{
  for(const who of [owner,learner,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
   await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic Course',uiLocale:'en',timezone:'UTC',goal:'explore'})
  }
  await assert.rejects(createDiscoveryCourseRepository(config,courseId,'en',{environment:{}}).read(learner),{code:'DISCOVERY_NOT_RELEASED'})
  await assert.rejects(candidate.profile(learner),{code:'DISCOVERY_ASSIGNMENT_REQUIRED'})
  await assert.rejects(ownerEditor.read(learner),{code:'ACCESS_DENIED'})
  const initial=await candidate.read(learner)
  assert.equal(initial.enrolled,false);assert.equal(initial.revision,1)
  await assert.rejects(candidate.command(learner,{action:'enroll',release,expectedRevision:1,consent:false,acceptUnavailable:true}),{code:'COURSE_CONSENT_REQUIRED'})
  const enrolled=await candidate.command(learner,{action:'enroll',release,expectedRevision:1,consent:true,acceptUnavailable:true})
  assert.equal(enrolled.enrolled,true)
  const lessons=enrolled.outline.modules.flatMap(m=>m.lessons)
  const lesson=lessons.find(l=>l.activities.some(a=>a.kind==='practice'))
  const practice=lesson.activities.find(a=>a.kind==='practice')
  await candidate.command(learner,{action:'complete-activity',release,expectedRevision:1,lessonId:lesson.id,placementId:practice.id,confirmed:true})
  const initialProfile=await candidate.profile(learner)
  assert.equal(initialProfile.coverage.measured,0);assert.equal(initialProfile.coverage.confirmedPractices,1)
  const options=enrolled.battery.modules.flatMap(m=>m.lessons).flatMap(l=>l.tests.filter(t=>t.requestedLanguageAvailable&&t.preferredEditionId&&!t.editions.some(e=>e.definitionId===t.preferredEditionId&&e.managedSafety)).map(t=>({lesson:l,test:t})))
  assert.ok(options.length,'at least one exact canonical English course test must be admitted in isolated DB')
  const {lesson:assessmentLesson,test:slot}=options.find(o=>o.test.definitionKey==='gse-10')||options[0]
  const edition=slot.editions.find(e=>e.definitionId===slot.preferredEditionId)
  const launched=await candidate.command(learner,{action:'launch',release,expectedRevision:1,lessonId:assessmentLesson.id,placementId:slot.placementId,definitionId:edition.definitionId,operationId:randomUUID(),consent:true})
  assert.equal(launched.completed,false)
  const current=await repo.getRun(learner,launched.runId)
  const definition=getAssessmentDefinition(slot.definitionKey,edition.definitionVersion,'en')
  const answers=Object.fromEntries(definition.questions.map(q=>[q.id,q.min??definition.answerScale.min]))
  const saved=await repo.saveRun(learner,launched.runId,{answers,context:{},progress:definition.questions.length,expectedRevision:current.revision,operationId:randomUUID()})
  const result=await repo.submitRun(learner,launched.runId,{expectedRevision:saved.revision})
  const measured=await candidate.profile(learner)
  assert.equal(measured.accountId,learner.id);assert.equal(measured.coverage.measured,1)
  const measuredSlot=measured.modules.flatMap(m=>m.lessons).flatMap(l=>l.activities).find(p=>p.placementId===slot.placementId)
  assert.equal(measuredSlot.result.id,result.id)
  assert.deepEqual(measuredSlot.scales.map(d=>[d.key,d.value]),result.dimensions.map(d=>[d.key,d.value]))
  assert.equal((await candidate.read(outsider)).enrolled,false)
  await assert.rejects(candidate.profile(outsider),{code:'DISCOVERY_ASSIGNMENT_REQUIRED'})
  const assignedId=discoveryAssignmentId(learner.id,courseId)
  const own=(await db.query('select payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2',[learner.id,assignedId])).rows[0]
  assert.ok(own);assert.ok(!own.payload_ciphertext.includes(courseId))
  assert.equal((await rawAs(outsider,'hh_app_backend',d=>d.query('select id from app_private.daybook_entries where id=$1',[assignedId]))).rowCount,0)
  const journal=createDaybookJournalRepository(config)
  await assert.rejects(journal.read(learner,assignedId))
  const revision=await ownerEditor.publish(owner,{release,expectedRevision:1,changes:[{id:practice.id,enabled:false}],confirm:true})
  assert.equal(revision.revision.number,2)
  await assert.rejects(ownerEditor.publish(owner,{release,expectedRevision:1,changes:[{id:practice.id,enabled:false}],confirm:true}),{code:'DISCOVERY_STALE_REVISION'})
  assert.equal((await candidate.read(learner)).revision,1)
  assert.equal((await candidate.profile(learner)).coverage.measured,1)
  await assert.rejects(candidate.command(outsider,{action:'enroll',release,expectedRevision:1,consent:true,acceptUnavailable:true}),{code:'DISCOVERY_STALE_REVISION'})
  const later=await candidate.command(outsider,{action:'enroll',release,expectedRevision:2,consent:true,acceptUnavailable:true})
  assert.equal(later.revision,2);assert.equal(later.outline.totals.activities,47)
  const permissions=(await db.query("select has_table_privilege('authenticated','app_private.discovery_course_revisions','INSERT') as direct_insert,has_table_privilege('hh_app_backend','app_private.discovery_course_revisions','UPDATE') as backend_update,has_table_privilege('hh_app_backend','app_private.discovery_course_revisions','DELETE') as backend_delete")).rows[0]
  assert.deepEqual(permissions,{direct_insert:false,backend_update:false,backend_delete:false})
 }finally{await db.end()}
})

// Actual V16 release admission and real isolated DB persistence.
test('V16 Russian release: exact registered forms, held forms, enrollment, scoring and retake',async()=>{
 const {verifyV16ActualReleaseAdmission}=await import('./helpers/v16-actual-release-admission-db.mjs')
 await verifyV16ActualReleaseAdmission(config,repo)
})
