import {TIPI_10_RU_V1} from '../../data/assessments/tipi-10-ru-v1.mjs'
import {CATALOG_RU_IDS} from '../../data/assessments/catalog-ru-20261210.mjs'
import {SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS} from '../../data/assessments/self-discovery-ru-completion-v1.mjs'
import {NATIVE_COURSE_COMPLETION_IDS} from '../../data/assessments/native-course-completion-v1.mjs'
import {V16_RU_CANONICAL_IDS} from '../../data/assessments/v16-russian-canonical-definitions.mjs'
import {V14_REUSED_RU_IDS} from '../../data/assessments/v14-reused-russian-editions.mjs'
import {ACCOUNT_PUBLISHED_LOCALIZED_IDS,registeredAccountLocalizedIds} from './personality-v14-registration.mjs'
import {CBI_WORK_CLIENT_RU_DEFINITIONS} from '../../data/assessments/cbi-work-client-ru-v1.mjs'
import {v13ReceiptSlot} from './personality-v13-progress.mjs'
import {v13JournalEditionAllowed} from './personality-v13-journal-admission.mjs'
import { withResultInterpretation, withResultInterpretations } from './result-interpretations.js'
import {exportOwnerSelectedMemory} from './my-coach-memory-selection.js'
import 'server-only'
import {normalizeRemoteSupportBooking,normalizeTalismanEnquiry} from '../practitioners/remote-energy-support.js'
import {createPractitionerClientMessages} from '../practitioners/client-messages.js'
import { monitoringCatalogItem } from '../../data/assessments/catalog.js'
import { randomUUID } from 'node:crypto'
import {
  AppError,
  onlyKeys,
  requireUUID,
  requireDate,
  requireTimezone,
  text,
  revision,
  canonicalJSON,
} from '../assessments/contracts.js'
import {
  getAssessmentDefinition,
  getDefinitionById,
  validateAnswers,
  validateContext,
  provenance,
} from '../assessments/definitions.js'
import { TRAUMA_SCREENING_RELEASED, hasTraumaAdministration, assertTraumaSave } from '../assessments/trauma-administration.js'
import { scoreAssessment } from '../assessments/scoring.js'
import { safetySignal } from '../assessments/safety.js'
import { createProfileSnapshot, validateResult } from '../profile/history.js'
import { transaction as databaseTransaction } from './database.js'
import {deliveryEnabled} from '../clients/delivery-model.js'
import { seal, openSealed, operationHash } from './crypto.js'
import { PRACTITIONER_ID } from '../../data/app-services.js'
import { practitionerEmailAllowed } from './practitioner-access.js'
import { moodView, validateMoodInput } from './mood.js'
import { appendSavedTestIds, nextOutstandingDefinitionIndex, validateTestPlanInput } from './test-plans.js'
import { currentStoredTestChatStep } from './test-chat-selection.mjs'
const iso = (value) => (value instanceof Date ? value.toISOString() : value)
const notFound = () => {
  throw new AppError('NOT_FOUND', 404)
}
const enc = (accountId, recordId, field) => ({ accountId, recordId, field })
function runView(row, config) {
  const definition = getDefinitionById(row.assessment_version_id)
  return {
    id: row.id,
    accountId: row.account_id,
    ...provenance(definition),
    status: row.status,
    revision: row.revision,
    progress: row.progress,
    answers: row.answers,
    context:
      openSealed(row.context_ciphertext, enc(row.account_id, row.id, 'run.context'), config) || {},
    timezone: row.timezone,
    startedAt: iso(row.started_at),
    measurementAt: iso(row.measurement_at),
    submittedRevision: row.submitted_revision,
    safetySignal: safetySignal(definition, row.answers),
  }
}
function resultView(row) {
  const value = {
    id: row.id,
    runId: row.run_id,
    accountId: row.account_id,
    ...row.provenance,
    dimensions: row.dimensions,
    measurementAt: iso(row.measurement_at),
  }
  validateResult(value)
  return value
}
function requestView(row, config) {
  return {
    id: row.id,
    serviceId: row.service_offering_id,
    practitionerId: row.recipient_practitioner_id,
    status: row.status,
    revision: row.revision,
    remoteBooking: row.remote_booking || null,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    contact: openSealed(
      row.contact_ciphertext,
      enc(row.account_id, row.id, 'request.contact'),
      config,
    ),
    message: openSealed(
      row.message_ciphertext,
      enc(row.account_id, row.id, 'request.message'),
      config,
    ),
    sharedExcerpt: openSealed(
      row.shared_excerpt_ciphertext,
      enc(row.account_id, row.id, 'request.excerpt'),
      config,
    ),
  }
}
function contextView(row, config) {
  return {
    id: row.id,
    occurredAt: iso(row.occurred_at),
    timezone: row.timezone,
    revision: row.revision,
    label: openSealed(row.label_ciphertext, enc(row.account_id, row.id, 'event.label'), config),
    note: openSealed(row.note_ciphertext, enc(row.account_id, row.id, 'event.note'), config),
  }
}
function accountView(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    uiLocale: row.ui_locale,
    timezone: row.timezone,
    goal: row.goal,
    onboardingState: row.onboarding_state,
    preferencesRevision: iso(row.updated_at),
    status: row.status,
  }
}
function testPlanView(row, config) {
  // Existing plans (before migration) simply have no saved preferences.
  const selectionPreferences = row.preferences_ciphertext
    ? openSealed(row.preferences_ciphertext, enc(row.account_id, row.id, 'plan.preferences'), config)
    : {}
  return {
    id: row.id, definitionIds: row.definition_ids, completedRunIds: row.completed_run_ids || [],
    status: row.status, currentIndex: row.current_index, revision: row.revision,
    createdAt: iso(row.created_at), updatedAt: iso(row.updated_at),
    completedAt: iso(row.completed_at), expiresAt: iso(row.expires_at),
    selectionPreferences,
  }
}
async function ownedTestPlan(db, actor, id, { write = false } = {}) {
  requireUUID(id)
  const row = (await db.query(`select * from app_private.assessment_plans where id=$1 and account_id=$2 ${write ? 'for update' : ''}`, [id, actor.id])).rows[0]
  if (!row) notFound()
  return row
}
async function accountLock(db, actor, { write = false, ready = true, allowDeleting = false } = {}) {
  const row = (
    await db.query(`select * from app.accounts where id=$1 ${write ? 'for update' : 'for share'}`, [
      actor.id,
    ])
  ).rows[0]
  if (!row) throw new AppError('ACCOUNT_REQUIRED', 401)
  if (row.status !== 'active' && !(allowDeleting && row.status === 'deleting'))
    throw new AppError(
      row.status === 'deleting' ? 'DELETION_REQUESTED' : 'ACCOUNT_UNAVAILABLE',
      403,
    )
  if (ready && row.onboarding_state !== 'active') throw new AppError('CONSENT_REQUIRED', 403)
  return row
}
// Only the legacy practice owner may open the shared /admin patient database.
// Public Master Network practitioners use their own scoped /app/practice area.
// An approved practitioner row must never elevate a network member to site admin.
async function practitionerOwned(db, actor) {
  return practitionerEmailAllowed(actor)
}
async function ownedRun(db, actor, id) {
  requireUUID(id)
  const row = (
    await db.query('select * from app.assessment_runs where id=$1 and account_id=$2 for update', [
      id,
      actor.id,
    ])
  ).rows[0]
  if (!row) notFound()
  return row
}
async function definitionChecked(db, id) {
  const definition = getDefinitionById(id),
    row = (await db.query('select * from app.assessment_versions where id=$1', [id])).rows[0]
  const requiresPublished = CBI_WORK_CLIENT_RU_DEFINITIONS.some(edition=>edition.id===id) || id === TIPI_10_RU_V1.id || definition.key === 'brs' || V16_RU_CANONICAL_IDS.includes(id) || CATALOG_RU_IDS.includes(id) ||
    SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS.some(edition => edition.id === id) ||
    NATIVE_COURSE_COMPLETION_IDS.includes(id) ||
    monitoringCatalogItem(definition.key)?.publishedDefinitionId === id ||
    monitoringCatalogItem(definition.key)?.publishedDefinitionByLocale?.[definition.instrumentLocale]?.id === id ||
    (definition.key === 'cfpb-financial-wellbeing-5' && definition.instrumentLocale === 'ru')
  if (
    (hasTraumaAdministration(definition) && !TRAUMA_SCREENING_RELEASED) ||
    !row ||
    (requiresPublished && row.status !== 'published') ||
    row.content_hash !== definition.contentHash ||
    canonicalJSON(row.definition) !== canonicalJSON(definition)
  )
    throw new AppError('INSTRUMENT_UNAVAILABLE', 503)
  if ((definition.key === 'brs' || NATIVE_COURSE_COMPLETION_IDS.includes(id)) && definition.instrumentLocale !== 'en') {
    const source = getDefinitionById(definition.source.translationSourceDefinitionId)
    if (source.instrumentLocale !== 'en' || source.key !== definition.key ||
        source.version !== definition.version || source.contentHash !== definition.source.translationSourceContentHash)
      throw new AppError('INSTRUMENT_UNAVAILABLE', 503)
    await definitionChecked(db, source.id)
  }
  return definition
}
export function createAppRepository(config, { transaction = databaseTransaction, v16CourseLaunch = false } = {}) {
  return {
    async ensureAccount(actor) {
      return transaction(config, actor, async (db) => {
        let row = (await db.query('select * from app.accounts where id=$1', [actor.id])).rows[0]
        if (!row) {
          if (!config.signupsEnabled) throw new AppError('SIGNUPS_PAUSED', 403)
          row = (
            await db.query(
              'insert into app.accounts(id,display_name) values($1,$2) on conflict(id) do nothing returning *',
              [actor.id, text(actor.displayName || '', 120)],
            )
          ).rows[0]
          if (!row)
            row = (await db.query('select * from app.accounts where id=$1', [actor.id])).rows[0]
        }
        if (!row || row.status !== 'active')
          throw new AppError(
            row?.status === 'deleting' ? 'DELETION_REQUESTED' : 'ACCOUNT_UNAVAILABLE',
            403,
          )
        return accountView(row)
      })
    },
    // Focused, account-scoped order list for Messages. Never load test results,
    // private reports, other practitioners' clients or the full Cabinet bootstrap.
    async myOrderInbox(actor) {
      return transaction(config, actor, async db => {
        const account=await accountLock(db,actor,{ready:false})
        if(account.onboarding_state!=='active')
          return {orders:[],hasPractice:false,hasMore:false}
        const rows=(await db.query(`
          select r.*, s.localized_copy as order_service_copy,
                 s.duration_minutes as order_duration,
                 p.slug as order_practitioner_slug, p.status as order_practitioner_status,
                 p.public_profile as order_practitioner_profile
            from app.consultation_requests r
            left join app.service_offerings s on s.id=r.service_offering_id
            left join app.practitioners p on p.id=r.recipient_practitioner_id
           where r.account_id=$1
           order by r.created_at desc,r.id desc limit 101
        `,[actor.id])).rows
        const hasMore=rows.length>100
        const page=rows.slice(0,100)
        const ids=page.map(row=>row.id)
        const recent=ids.length?(await db.query(`
          select distinct on (request_id) request_id,author_role,created_at
            from app.practitioner_request_messages
           where request_id=any($1::uuid[]) and visibility='participants'
           order by request_id,created_at desc,id desc
        `,[ids])).rows:[]
        const lastById=new Map(recent.map(row=>[row.request_id,row]))
        const unseen=ids.length?(await db.query(`
          select m.request_id,count(*)::int as unread
            from app.practitioner_request_messages m
            left join app.practitioner_request_reads seen
              on seen.request_id=m.request_id and seen.account_id=$2
           where m.request_id=any($1::uuid[]) and m.visibility='participants'
             and m.author_role='practitioner' and m.author_account_id<>$2
             and (seen.last_seen_at is null or m.created_at>seen.last_seen_at)
           group by m.request_id
        `,[ids,actor.id])).rows:[]
        const unreadById=new Map(unseen.map(row=>[row.request_id,row]))
        const ownPractitioner=await practitionerOwned(db,actor)
        return {hasPractice:Boolean(ownPractitioner),hasMore,
          orders:page.map(row=>{
            const own=requestView(row,config)
            const latest=lastById.get(row.id)
            const profile=row.order_practitioner_profile||{}
            return {
              id:own.id,serviceId:own.serviceId,status:own.status,
              remoteBooking:own.remoteBooking,createdAt:own.createdAt,
              updatedAt:own.updatedAt,message:own.message,
              practitionerName:profile.displayName||profile.name||'Holistic House',
              practitionerSlug:row.order_practitioner_slug||'',
              voiceAvailable:row.order_practitioner_status==='approved',
              serviceCopy:row.order_service_copy||{},
              durationMinutes:row.order_duration||null,
              unread:Number(unreadById.get(row.id)?.unread||0),
              lastConversationAt:iso(latest?.created_at)||own.createdAt,
              awaitingMyReply:latest?.author_role==='practitioner',
            }
          })}
      })
    },
    // Narrow private source for Self Discovery's real catalogue coverage.
    // No reports, coaching, raw answers, requests or unrelated bootstrap data.
    async discoveryAssessmentHistory(actor) {
      return transaction(config, actor, async (db) => {
        const account = await accountLock(db, actor, { ready: false })
        if (account.onboarding_state !== 'active')
          return { locale: account.ui_locale, results: [] }
        const results = (await db.query(
          'select * from app.assessment_results where account_id=$1 order by measurement_at,id',
          [actor.id],
        )).rows.map(resultView)
        return { locale: account.ui_locale, results }
      })
    },
    async bootstrap(actor, { view = 'full' } = {}) {
      // Profile uses saved reports and scores, not the full private workspace.
      // Skip unrelated queries and N+1 interpretation reads on first entry.
      const portraitOnly = view === 'portrait'
      const practiceOnly = view === 'practice'
      return transaction(config, actor, async (db) => {
        const account = await accountLock(db, actor, { ready: false })
        const practitioner = await practitionerOwned(db, actor)
        if (account.onboarding_state !== 'active')
          return {
            account: accountView(account),
            email: actor.email,
            practitioner,
            results: [],
            localizedAssessmentIds: [],
            runs: [],
            requests: [],
            contextEvents: [],
            moodCheckins: [],
            savedReports: [],
            savedDocuments: [],
            savedSessions: [],
            consents: [],
            services: [],
            practice: null,
            activeTestPlan: null,
            latestTestPlan: null,
          }
        // Return only account-scoped core data for initial My Practice display.
        // Auth, rate limits, account lock, and the RLS transaction are unchanged.
        if (practiceOnly) {
          const practiceRow = (await db.query(
            'select id,slug,status,is_partner from app.practitioners where trusted_auth_user_id=$1',
            [actor.id],
          )).rows[0]
          return {
            account: accountView(account), email: actor.email, practitioner,
            results: [], localizedAssessmentIds: [], runs: [], snapshot: null, requests: [],
            contextEvents: [], moodCheckins: [], savedReports: [],
            savedDocuments: [], savedSessions: [], consents: [], services: [],
            practice: practiceRow ? {
              id: practiceRow.id, slug: practiceRow.slug,
              status: practiceRow.status, isPartner: practiceRow.is_partner,
            } : null,
            activeTestPlan: null, latestTestPlan: null,
          }
        }
        const results = (
          await db.query(
            'select * from app.assessment_results where account_id=$1 order by measurement_at,id',
            [actor.id],
          )
        ).rows.map(resultView)
        const runs = portraitOnly ? [] : (
          await db.query(
            "select * from app.assessment_runs where account_id=$1 and status in ('draft','in_progress') order by started_at,id",
            [actor.id],
          )
        ).rows.map((row) => runView(row, config))
        const snapshot = portraitOnly ? null : (
          await db.query(
            'select id,dimensions,created_at from app.profile_snapshots where account_id=$1 order by created_at desc,id desc limit 1',
            [actor.id],
          )
        ).rows[0]
        // Account-scoped incoming message counts are read from committed
        // participant replies. Notes and the client's own messages never count.
        // One aggregate query for all owned requests; no client contacts or
        // message bodies leave the secured database in a badge.
        const requestRows = portraitOnly ? [] : (
          await db.query(
            'select * from app.consultation_requests where account_id=$1 order by created_at desc,id',
            [actor.id],
          )
        ).rows
        const unseenRows = requestRows.length ? (
          await db.query(`
            select m.request_id,count(*)::int as unseen_count
              from app.practitioner_request_messages m
              left join app.practitioner_request_reads seen
                on seen.request_id=m.request_id and seen.account_id=$2
             where m.request_id=any($1::uuid[]) and m.visibility='participants'
               and m.author_role='practitioner' and m.author_account_id<>$2
               and (seen.last_seen_at is null or m.created_at>seen.last_seen_at)
             group by m.request_id
          `,[requestRows.map(row=>row.id),actor.id])
        ).rows : []
        const unseenByRequest=new Map(unseenRows.map(row=>[row.request_id,row]))
        const requests = requestRows.map(row=>({
          ...requestView(row,config),
          newMessageCount:Number(unseenByRequest.get(row.id)?.unseen_count||0),
        }))
        const events = portraitOnly ? [] : (
          await db.query(
            'select * from app.context_events where account_id=$1 order by occurred_at,id',
            [actor.id],
          )
        ).rows.map((row) => contextView(row, config))
        const moodCheckins = portraitOnly ? [] : (
          await db.query(
            'select * from app.mood_checkins where account_id=$1 order by occurred_at desc,id desc limit 60',
            [actor.id],
          )
        ).rows.map(moodView)
        const savedReports = (
          await db.query(
            `select s.id,s.source_assessment_id,s.source_revision,s.occurred_on,s.saved_at,s.opened_at,
                    coalesce(g.status <> 'withdrawn',false) as available
             from app.saved_reports s left join app_private.report_grants g on g.id=s.grant_id
             where s.account_id=$1 and s.removed_at is null
             order by s.occurred_on,s.saved_at,s.id`,
            [actor.id],
          )
        ).rows.map((row) => ({
          id: row.id,
          sourceAssessmentId: row.source_assessment_id,
          sourceRevision: row.source_revision,
          occurredOn:
            row.occurred_on instanceof Date
              ? row.occurred_on.toISOString().slice(0, 10)
              : String(row.occurred_on),
          savedAt: iso(row.saved_at),
          unread: !row.opened_at,
          available: row.available,
        }))
        const savedDocuments = (
          await db.query(
            `select id,source_document_id,document_kind,occurred_on,saved_at,opened_at
             from app.saved_documents
             where account_id=$1 and removed_at is null
             order by occurred_on,saved_at,id`,
            [actor.id],
          )
        ).rows.map((row) => ({
          id: row.id,
          sourceDocumentId: row.source_document_id,
          kind: row.document_kind,
          occurredOn:
            row.occurred_on instanceof Date
              ? row.occurred_on.toISOString().slice(0, 10)
              : String(row.occurred_on),
          savedAt: iso(row.saved_at),
          unread: !row.opened_at,
        }))
        const savedSessions = deliveryEnabled() ? (
          await db.query(
            "select s.id,s.source_session_id,s.source_revision,s.occurred_on,s.saved_at,s.opened_at,coalesce(p.status='published' and p.published_revision=s.source_revision,false) as available from app.saved_sessions s left join app_private.client_delivery_sessions p on p.id=s.source_session_id and p.legacy_client_id=s.legacy_client_id where s.account_id=$1 and s.removed_at is null order by s.occurred_on desc,s.saved_at desc,s.id",
            [actor.id]
          )
        ).rows.map(row=>({
          id:row.id,sourceSessionId:row.source_session_id,sourceRevision:row.source_revision,
          occurredOn:row.occurred_on instanceof Date?row.occurred_on.toISOString().slice(0,10):String(row.occurred_on),
          savedAt:iso(row.saved_at),unread:!row.opened_at,available:row.available
        })) : []
        const consents = portraitOnly ? [] : (
          await db.query(
            'select purpose,accepted,policy_version,created_at,resource_id from app.consent_events where account_id=$1 order by created_at,id',
            [actor.id],
          )
        ).rows
        const services = portraitOnly ? [] : (
          await db.query(
            `select s.id,s.practitioner_id,s.slug,s.localized_copy,s.confirmed_price,s.currency,
                    s.duration_minutes,s.area_key,s.offering_type,s.delivery_format,s.location_label,
                    s.languages,s.pricing_mode,p.slug as practitioner_slug,p.public_profile
             from app.service_offerings s
             join app.practitioners p on p.id=s.practitioner_id
             where s.active
               and s.localized_copy <> '{}'::jsonb
               and s.status in ('published','submitted','changes_requested')
               and p.active
               and p.public_profile <> '{}'::jsonb
               and p.status in ('approved','submitted','changes_requested')
             order by p.is_partner desc,s.created_at,s.id`,
          )
        ).rows.map((row) => ({
          id: row.id,
          practitionerId: row.practitioner_id,
          practitionerSlug: row.practitioner_slug,
          practitionerName:
            row.public_profile?.displayName || row.public_profile?.name || 'Practitioner',
          professionalTitle: row.public_profile?.professionalTitle || '',
          slug: row.slug,
          copy: row.localized_copy,
          confirmedPrice: row.confirmed_price == null ? null : Number(row.confirmed_price),
          currency: row.currency || '',
          durationMinutes: row.duration_minutes,
          areaKey: row.area_key,
          offeringType: row.offering_type,
          deliveryFormat: row.delivery_format,
          locationLabel: row.location_label || '',
          languages: row.languages || [],
          pricingMode: row.pricing_mode,
        }))
        const practiceRow = (
          await db.query(
            'select id,slug,status,is_partner from app.practitioners where trusted_auth_user_id=$1',
            [actor.id],
          )
        ).rows[0]
        const activeTestPlan = portraitOnly ? null : (await db.query(
          `select * from app_private.assessment_plans where account_id=$1 and status='active' order by updated_at desc,id desc limit 1`, [actor.id],
        )).rows[0]
        const latestTestPlan = portraitOnly ? null : (await db.query(
          `select * from app_private.assessment_plans where account_id=$1 and status in ('active','completed') order by updated_at desc,id desc limit 1`, [actor.id],
        )).rows[0]
        return {
          account: accountView(account),
          email: actor.email,
          practitioner,
          // Full result explanations remain available on other Cabinet routes.
          results: portraitOnly ? results : await withResultInterpretations(db, results),
          localizedAssessmentIds: portraitOnly ? [] : registeredAccountLocalizedIds((await db.query('select id,content_hash,definition,status from app.assessment_versions where id=any($1::uuid[])',[ACCOUNT_PUBLISHED_LOCALIZED_IDS])).rows),
          runs,
          snapshot: snapshot
            ? {
                id: snapshot.id,
                dimensions: snapshot.dimensions,
                createdAt: iso(snapshot.created_at),
              }
            : null,
          requests,
          contextEvents: events,
          moodCheckins,
          savedReports,
          savedDocuments,
          savedSessions,
consents,
          services,
          practice: practiceRow
            ? {
                id: practiceRow.id,
                slug: practiceRow.slug,
                status: practiceRow.status,
                isPartner: practiceRow.is_partner,
              }
            : null,
          activeTestPlan: activeTestPlan ? testPlanView(activeTestPlan, config) : null,
          latestTestPlan: latestTestPlan ? testPlanView(latestTestPlan, config) : null,
        }
      })
    },
    async createTestPlan(actor, input) {
      const plan = validateTestPlanInput(input, { audience: 'account' })
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        for (const id of plan.definitionIds) await definitionChecked(db, id)
        const replay = (await db.query(
          'select * from app_private.assessment_plans where account_id=$1 and operation_id=$2 for update',
          [actor.id, plan.operationId],
        )).rows[0]
        if (replay) {
          const priorPrefs = testPlanView(replay, config).selectionPreferences
          if (JSON.stringify(replay.definition_ids) !== JSON.stringify(plan.definitionIds) ||
              (plan.selectionPreferences !== null && canonicalJSON(priorPrefs) !== canonicalJSON(plan.selectionPreferences)))
            throw new AppError('IDEMPOTENCY_CONFLICT', 409)
          return testPlanView(replay, config)
        }
        const active = (await db.query(`select * from app_private.assessment_plans where account_id=$1 and status='active' for update`, [actor.id])).rows[0]
        if (plan.appendActive) {
          // A public / Cabinet "Start free testing" ADDs to the saved list.
          // Never cancel the old plan, drafts or completed results to accept new tests.
          // If all previous tests were completed, extend and reopen that plan.
          const target = active || (await db.query(
            `select * from app_private.assessment_plans
             where account_id=$1 and status='completed'
             order by updated_at desc,id desc limit 1 for update`, [actor.id],
          )).rows[0]
          if (target) {
            const definitionIds = appendSavedTestIds(target.definition_ids, plan.definitionIds)
            const hasNewItems = definitionIds.length > target.definition_ids.length
            const preferencesChanged = plan.selectionPreferences !== null &&
              canonicalJSON(testPlanView(target, config).selectionPreferences) !== canonicalJSON(plan.selectionPreferences)
            if (!hasNewItems && !preferencesChanged) return testPlanView(target, config)
            const encryptedPreferences = preferencesChanged
              ? seal(plan.selectionPreferences, enc(actor.id, target.id, 'plan.preferences'), config)
              : target.preferences_ciphertext
            const reopen = target.status === 'completed' && hasNewItems
            const updated = (await db.query(
              `update app_private.assessment_plans
               set definition_ids=$3::uuid[],preferences_ciphertext=$4,
                   status=case when $5::boolean then 'active' else status end,
                   completed_at=case when $5::boolean then null else completed_at end,
                   revision=revision+1,updated_at=now()
               where id=$1 and account_id=$2 returning *`,
              [target.id, actor.id, definitionIds, encryptedPreferences, reopen],
            )).rows[0]
            return testPlanView(updated, config)
          }
        }
        if (active && JSON.stringify(active.definition_ids) === JSON.stringify(plan.definitionIds)) {
          if (plan.selectionPreferences === null ||
              canonicalJSON(testPlanView(active, config).selectionPreferences) === canonicalJSON(plan.selectionPreferences))
            return testPlanView(active, config)
          // Explicit Start updated preferences for the very same active battery.
          // Do not discard runs or completed results to change only the filter intent.
          const updated = (await db.query(
            `update app_private.assessment_plans
             set preferences_ciphertext=$3,revision=revision+1,updated_at=now()
             where id=$1 and account_id=$2 returning *`,
            [active.id, actor.id, seal(plan.selectionPreferences, enc(actor.id, active.id, 'plan.preferences'), config)],
          )).rows[0]
          return testPlanView(updated, config)
        }
        if (active && !plan.replaceActive) throw new AppError('ACTIVE_PLAN_EXISTS', 409)
        if (active) await db.query("update app_private.assessment_plans set status='cancelled',revision=revision+1,updated_at=now() where id=$1", [active.id])
        const id = randomUUID()
        const encrypted = plan.selectionPreferences === null ? null
          : seal(plan.selectionPreferences, enc(actor.id, id, 'plan.preferences'), config)
        const row = (await db.query(
          `insert into app_private.assessment_plans(id,account_id,definition_ids,operation_id,preferences_ciphertext)
           values($1,$2,$3,$4,$5) returning *`,
          [id, actor.id, plan.definitionIds, plan.operationId, encrypted],
        )).rows[0]
        return testPlanView(row, config)
      })
    },
    async getTestPlan(actor, id) {
      return transaction(config, actor, async (db) => { await accountLock(db, actor); return testPlanView(await ownedTestPlan(db, actor, id), config) })
    },
    async advanceTestPlan(actor, id, input) {
      onlyKeys(input, ['completedRunId', 'expectedRevision']); requireUUID(input.completedRunId); revision(input.expectedRevision)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const plan = await ownedTestPlan(db, actor, id, { write: true })
        if (plan.status === 'completed' || (plan.completed_run_ids || []).includes(input.completedRunId)) return testPlanView(plan, config)
        if (plan.status !== 'active' || plan.revision !== input.expectedRevision) throw new AppError('REVISION_CONFLICT', 409)
        const run = (await db.query(
          `select r.* from app.assessment_runs r
           where r.id=$1 and r.account_id=$2 and r.status='completed' for update`, [input.completedRunId, actor.id],
        )).rows[0]
        if (!run || !plan.definition_ids.includes(run.assessment_version_id)) throw new AppError('PLAN_RUN_MISMATCH', 409)
        const priorRuns = (await db.query(
          `select assessment_version_id from app.assessment_runs
           where account_id=$1 and id=any($2::uuid[]) and status='completed'`,
          [actor.id, plan.completed_run_ids || []],
        )).rows
        const completedDefinitionIds = new Set(priorRuns.map((row) => row.assessment_version_id))
        // A repeat does not count twice or overwrite the earlier result.
        if (completedDefinitionIds.has(run.assessment_version_id)) return testPlanView(plan, config)
        completedDefinitionIds.add(run.assessment_version_id)
        const nextIndex = nextOutstandingDefinitionIndex(plan.definition_ids, completedDefinitionIds)
        const completed = nextIndex === plan.definition_ids.length
        const updated = (await db.query(
          `update app_private.assessment_plans set current_index=$3,status=$4,completed_run_ids=array_append(completed_run_ids,$5),revision=revision+1,updated_at=now(),completed_at=${completed ? 'now()' : 'null'} where id=$1 and account_id=$2 returning *`, [plan.id, actor.id, nextIndex, completed ? 'completed' : 'active', run.id],
        )).rows[0]
        return testPlanView(updated, config)
      })
    },
    async removeTestPlanItem(actor, id, input) {
      // An edit to the selection must never erase drafts, completed runs,
      // results or profile measurements. All writes are under account ownership.
      onlyKeys(input, ['definitionId', 'expectedRevision'])
      const definitionId = requireUUID(input.definitionId)
      revision(input.expectedRevision)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const plan = await ownedTestPlan(db, actor, id, { write: true })
        if (plan.status !== 'active' || plan.revision !== input.expectedRevision)
          throw new AppError('REVISION_CONFLICT', 409)
        if (!plan.definition_ids.includes(definitionId))
          throw new AppError('PLAN_ITEM_NOT_FOUND', 404)
        if (plan.definition_ids.length === 1) {
          // The database requires one or more items. Cancel an empty plan,
          // preserving all previous runs and assessment results for history.
          const cancelled = (await db.query(
            "update app_private.assessment_plans set status='cancelled',revision=revision+1,updated_at=now() where id=$1 and account_id=$2 and revision=$3 returning *",
            [plan.id, actor.id, plan.revision],
          )).rows[0]
          if (!cancelled) throw new AppError('REVISION_CONFLICT', 409)
          return testPlanView(cancelled, config)
        }
        const remaining = plan.definition_ids.filter((item) => item !== definitionId)
        const completedRows = (await db.query(
          "select id,assessment_version_id from app.assessment_runs where account_id=$1 and id=any($2::uuid[]) and status='completed'",
          [actor.id, plan.completed_run_ids || []],
        )).rows
        const included = new Set(remaining)
        const keptRuns = completedRows.filter((row) => included.has(row.assessment_version_id))
        // SQL rows have no ordering contract; retain the owner's recorded progress order.
        const allowedRunIds = new Set(keptRuns.map((row) => row.id))
        const completedRunIds = (plan.completed_run_ids || []).filter((runId) => allowedRunIds.has(runId))
        const completedDefinitionIds = new Set(keptRuns.map((row) => row.assessment_version_id))
        const nextIndex = nextOutstandingDefinitionIndex(remaining, completedDefinitionIds)
        const fullyCompleted = nextIndex === remaining.length
        const updated = (await db.query(
          "update app_private.assessment_plans set definition_ids=$4::uuid[],completed_run_ids=$5::uuid[],current_index=$6,status=$7,completed_at=case when $7='completed' then now() else null end,revision=revision+1,updated_at=now() where id=$1 and account_id=$2 and revision=$3 returning *",
          [plan.id, actor.id, plan.revision, remaining,
            completedRunIds, nextIndex, fullyCompleted ? 'completed' : 'active'],
        )).rows[0]
        if (!updated) throw new AppError('REVISION_CONFLICT', 409)
        return testPlanView(updated, config)
      })
    },
    async cancelTestPlan(actor, id, input) {
      onlyKeys(input, ['expectedRevision']); revision(input.expectedRevision)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const plan = await ownedTestPlan(db, actor, id, { write: true })
        if (plan.status !== 'active' || plan.revision !== input.expectedRevision) throw new AppError('REVISION_CONFLICT', 409)
        const updated = (await db.query("update app_private.assessment_plans set status='cancelled',revision=revision+1,updated_at=now() where id=$1 and account_id=$2 returning *", [plan.id, actor.id])).rows[0]
        return testPlanView(updated, config)
      })
    },
    async isPractitioner(actor) {
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { ready: false })
        return practitionerOwned(db, actor)
      })
    },
    async onboarding(actor, input) {
      onlyKeys(input, [
        'adult',
        'necessary',
        'marketing',
        'uiLocale',
        'timezone',
        'goal',
        'displayName',
      ])
      if (input.adult !== true || input.necessary !== true)
        throw new AppError('CONSENT_REQUIRED', 400)
      const marketing = input.marketing ?? false
      if (typeof marketing !== 'boolean') throw new AppError('INVALID_PREFERENCES', 400)
      if (
        !['en', 'ru', 'es'].includes(input.uiLocale) ||
        (input.goal !== undefined &&
          input.goal !== null &&
          !['explore', 'body', 'relationships', 'resource', 'business'].includes(input.goal))
      )
        throw new AppError('INVALID_PREFERENCES', 400)
      requireTimezone(input.timezone)
      const name = text(input.displayName || '', 120)
      return transaction(config, actor, async (db) => {
        const account = await accountLock(db, actor, { write: true, ready: false })
        if (account.onboarding_state === 'active') return accountView(account)
        for (const [purpose, accepted] of [
          ['adult_attestation', true],
          ['necessary_app_processing', true],
          ['marketing', marketing],
        ])
          await db.query(
            'insert into app.consent_events(account_id,purpose,policy_version,accepted) values($1,$2,$3,$4)',
            [actor.id, purpose, '2026-10-02-v1', accepted],
          )
        return accountView(
          (
            await db.query(
              "update app.accounts set display_name=$2,ui_locale=$3,timezone=$4,goal=$5,onboarding_state='active',updated_at=now() where id=$1 returning *",
              [actor.id, name, input.uiLocale, input.timezone, input.goal ?? null],
            )
          ).rows[0],
        )
      })
    },
    async preferences(actor, input) {
      onlyKeys(input, ['displayName', 'uiLocale', 'timezone', 'goal', 'marketing', 'expectedRevision'])
      const name = text(input.displayName || '', 120)
      requireTimezone(input.timezone)
      if (
        !['en', 'ru', 'es'].includes(input.uiLocale) ||
        !['explore', 'body', 'relationships', 'resource', 'business'].includes(input.goal) ||
        typeof input.marketing !== 'boolean'
      )
        throw new AppError('INVALID_PREFERENCES', 400)
      return transaction(config, actor, async (db) => {
        const account = await accountLock(db, actor, { write: true })
        // Compare the exact Postgres timestamp under the existing row lock.
        // A stale form must not silently restore a revoked marketing choice.
        if (!input.expectedRevision || input.expectedRevision !== iso(account.updated_at))
          throw new AppError('REVISION_CONFLICT', 409)
        const updated = (await db.query(
          'update app.accounts set display_name=$2,ui_locale=$3,timezone=$4,goal=$5,updated_at=clock_timestamp() where id=$1 returning updated_at',
          [actor.id, name, input.uiLocale, input.timezone, input.goal],
        )).rows[0]
        if (!updated) throw new AppError('ACCOUNT_UNAVAILABLE', 403)
        const prior = (
          await db.query(
            "select accepted from app.consent_events where account_id=$1 and purpose='marketing' order by created_at desc,id desc limit 1",
            [actor.id],
          )
        ).rows[0]
        if (prior?.accepted !== input.marketing)
          await db.query(
            "insert into app.consent_events(account_id,purpose,policy_version,accepted) values($1,'marketing','2026-10-02-v1',$2)",
            [actor.id, input.marketing],
          )
        return { saved: true, accountId: actor.id, preferencesRevision: iso(updated.updated_at) }
      })
    },
    async startRun(actor, input) {
      onlyKeys(input, ['definitionKey', 'definitionVersion', 'instrumentLocale', 'operationId', 'v14CourseSlotId', 'testChatPlan'])
      requireUUID(input.operationId)
      const testChatPlan = input.testChatPlan
      if (testChatPlan !== undefined) {
        if (!testChatPlan || typeof testChatPlan !== 'object' || Array.isArray(testChatPlan) || input.v14CourseSlotId !== undefined)
          throw new AppError('INVALID_TEST_CHAT_PLAN', 400)
        onlyKeys(testChatPlan, ['id', 'revision', 'index'])
        requireUUID(testChatPlan.id)
        revision(testChatPlan.revision)
        if (!Number.isSafeInteger(testChatPlan.index) || testChatPlan.index < 0 || testChatPlan.index >= 100)
          throw new AppError('INVALID_TEST_CHAT_PLAN', 400)
      }
      const definition = getAssessmentDefinition(
        input.definitionKey,
        input.definitionVersion,
        input.instrumentLocale,
      )
      const v14Slot = input.v14CourseSlotId === undefined ? null : v13ReceiptSlot(input.v14CourseSlotId)
      const v14Pin = V14_REUSED_RU_IDS.includes(definition.id) && v14Slot?.pins.find(pin => pin.id === definition.id)
      if (input.v14CourseSlotId !== undefined && !v14Pin)
        throw new AppError('V13_TEST_UNAVAILABLE', 403)
      // A reused edition must enter through its exact V14 slot, or through existing course admission.
      if (V16_RU_CANONICAL_IDS.includes(definition.id) && !v16CourseLaunch && !v14Pin)
        throw new AppError('TEST_UNAVAILABLE', 403)
      // Pending source-cleared additions must not reach DB writes through a direct-key API call.
      const catalog = monitoringCatalogItem(definition.key)
      if (catalog?.registrationRequired && !catalog.startable)
        throw new AppError('TEST_UNAVAILABLE', 403)
      return transaction(config, actor, async (db) => {
        const account = await accountLock(db, actor, { write: true })
        if (testChatPlan !== undefined) {
          const plan = await ownedTestPlan(db, actor, testChatPlan.id, { write: true })
          if (!currentStoredTestChatStep(plan, testChatPlan, definition.id))
            throw new AppError('TEST_CHAT_PLAN_CHANGED', 409)
        }
        if (v14Pin && !await v13JournalEditionAllowed(db, v14Slot, v14Pin))
          throw new AppError('V13_TEST_UNAVAILABLE', 403)
        await definitionChecked(db, definition.id)
        const prior = (
          await db.query(
            'select * from app.assessment_runs where account_id=$1 and assessment_version_id=$2 and operation_id=$3',
            [actor.id, definition.id, input.operationId],
          )
        ).rows[0]
        if (prior) return runView(prior, config)
        const active = (
          await db.query(
            "select * from app.assessment_runs where account_id=$1 and assessment_version_id=$2 and status in ('draft','in_progress')",
            [actor.id, definition.id],
          )
        ).rows[0]
        if (active) return runView(active, config)
        const row = (
          await db.query(
            'insert into app.assessment_runs(account_id,assessment_version_id,operation_id,timezone) values($1,$2,$3,$4) returning *',
            [actor.id, definition.id, input.operationId, account.timezone],
          )
        ).rows[0]
        return runView(row, config)
      })
    },
    async getRun(actor, id) {
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor)
        return runView(await ownedRun(db, actor, id), config)
      })
    },
    async saveRun(actor, id, input) {
      onlyKeys(input, ['answers', 'context', 'progress', 'expectedRevision', 'operationId'])
      revision(input.expectedRevision)
      requireUUID(input.operationId)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const row = await ownedRun(db, actor, id),
          hash = operationHash({ id, ...input }, config)
        if (row.last_operation_id === input.operationId) {
          if (row.last_operation_hash !== hash) throw new AppError('IDEMPOTENCY_CONFLICT', 409)
          return runView(row, config)
        }
        if (!['draft', 'in_progress'].includes(row.status)) throw new AppError('IMMUTABLE_RUN', 409)
        if (row.revision !== input.expectedRevision) throw new AppError('REVISION_CONFLICT', 409)
        const definition = await definitionChecked(db, row.assessment_version_id)
        onlyKeys(
          input.answers,
          definition.questions.map((q) => q.id),
        )
        const merged = { ...row.answers, ...input.answers }
        for (const key of Object.keys(merged)) if (merged[key] === null) delete merged[key]
        const answers = validateAnswers(definition, merged, { requireComplete: false }),
          context = validateContext(definition, input.context || {})
        assertTraumaSave(definition, row.answers, openSealed(row.context_ciphertext, enc(actor.id, id, 'run.context'), config) || {}, context, input.answers)
        if (
          !Number.isInteger(input.progress) ||
          input.progress < 0 ||
          input.progress > definition.questions.length
        )
          throw new AppError('INVALID_PROGRESS', 400)
        const encrypted = seal(context, enc(actor.id, id, 'run.context'), config)
        const updated = (
          await db.query(
            "update app.assessment_runs set answers=$3,context_ciphertext=$4,progress=$5,status='in_progress',revision=revision+1,last_operation_id=$6,last_operation_hash=$7,updated_at=now() where id=$1 and account_id=$2 and revision=$8 returning *",
            [
              id,
              actor.id,
              answers,
              encrypted,
              input.progress,
              input.operationId,
              hash,
              input.expectedRevision,
            ],
          )
        ).rows[0]
        if (!updated) throw new AppError('REVISION_CONFLICT', 409)
        return runView(updated, config)
      })
    },
    async discardRun(actor, id, input) {
      onlyKeys(input, ['expectedRevision'])
      revision(input.expectedRevision)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const row = await ownedRun(db, actor, id)
        if (row.status === 'discarded') return { discarded: true }
        if (
          !['draft', 'in_progress'].includes(row.status) ||
          row.revision !== input.expectedRevision
        )
          throw new AppError('REVISION_CONFLICT', 409)
        await db.query(
          "update app.assessment_runs set status='discarded',revision=revision+1,updated_at=now() where id=$1 and account_id=$2",
          [id, actor.id],
        )
        return { discarded: true }
      })
    },
    async submitRun(actor, id, input) {
      onlyKeys(input, ['expectedRevision'])
      revision(input.expectedRevision)
      return transaction(config, actor, async (db) => {
        // One owner lock prevents lost carry-forward snapshots across concurrent instruments.
        await accountLock(db, actor, { write: true })
        let row = await ownedRun(db, actor, id)
        if (row.status === 'completed') {
          if (row.submitted_revision !== input.expectedRevision)
            throw new AppError('REVISION_CONFLICT', 409)
          const existing = (
            await db.query(
              'select * from app.assessment_results where run_id=$1 and account_id=$2',
              [id, actor.id],
            )
          ).rows[0]
          if (!existing) throw new AppError('RESULT_UNAVAILABLE', 503)
          return withResultInterpretation(db, resultView(existing))
        }
        if (
          !['draft', 'in_progress'].includes(row.status) ||
          row.revision !== input.expectedRevision
        )
          throw new AppError('REVISION_CONFLICT', 409)
        const definition = await definitionChecked(db, row.assessment_version_id)
        validateAnswers(definition, row.answers)
        const scoringContext = validateContext(definition, openSealed(row.context_ciphertext, enc(actor.id, id, 'run.context'), config) || {}, { requireComplete: true })
        row = (
          await db.query(
            "update app.assessment_runs set status='submitted',submitted_revision=revision,revision=revision+1,submitted_at=now(),measurement_at=now(),updated_at=now() where id=$1 and account_id=$2 returning *",
            [id, actor.id],
          )
        ).rows[0]
        const scored = scoreAssessment(definition, row.answers, scoringContext),
          result = {
            id: randomUUID(),
            runId: id,
            accountId: actor.id,
            ...scored,
            measurementAt: iso(row.measurement_at),
          }
        await db.query(
          'insert into app.assessment_results(id,run_id,account_id,source_version_id,scoring_version,result_version,dimensions,measurement_at,provenance) values($1,$2,$3,$4,$5,$6,$7,$8,$9)',
          [
            result.id,
            id,
            actor.id,
            definition.id,
            definition.scoringVersion,
            definition.resultVersion,
            JSON.stringify(result.dimensions),
            result.measurementAt,
            provenance(definition),
          ],
        )
        const previous = (
          await db.query(
            'select * from app.assessment_results where account_id=$1 and id<>$2 order by measurement_at,id',
            [actor.id, result.id],
          )
        ).rows.map(resultView)
        const snapshot = createProfileSnapshot({
          id: randomUUID(),
          accountId: actor.id,
          generatedResult: result,
          carriedResults: previous,
          createdAt: new Date().toISOString(),
        })
        await db.query(
          'insert into app.profile_snapshots(id,account_id,generating_result_id,dimensions) values($1,$2,$3,$4)',
          [snapshot.id, actor.id, result.id, JSON.stringify(snapshot.dimensions)],
        )
        await db.query(
          "update app.assessment_runs set status='completed',revision=revision+1,completed_at=now(),updated_at=now() where id=$1 and account_id=$2",
          [id, actor.id],
        )
        return withResultInterpretation(db, result)
      })
    },
    async commitGuestSaveIntent(actor, input) {
      onlyKeys(input, ['intentId', 'browserProof'])
      requireUUID(input.intentId)
      if (typeof input.browserProof !== 'string' || !/^[a-f0-9]{64}$/.test(input.browserProof))
        throw new AppError('SAVE_INTENT_REQUIRED', 401)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const intent = (
          await db.query(
            `select * from app_private.save_intents
             where id=$1 and browser_secret_hash=$2 for update`,
            [input.intentId, input.browserProof],
          )
        ).rows[0]
        if (!intent) throw new AppError('SAVE_INTENT_REQUIRED', 401)
        if (intent.status === 'committed') {
          if (intent.target_account_id !== actor.id) throw new AppError('SAVE_UNAVAILABLE', 409)
          const existing = (
            await db.query(
              'select * from app.assessment_results where id=$1 and account_id=$2',
              [intent.resource_id, actor.id],
            )
          ).rows[0]
          if (!existing) throw new AppError('RESULT_UNAVAILABLE', 503)
          return withResultInterpretation(db, resultView(existing))
        }
        if (
          intent.status !== 'pending' ||
          Date.parse(intent.expires_at) <= Date.now() ||
          intent.source_kind !== 'guest_result' ||
          !intent.source_guest_session_id
        )
          throw new AppError('SAVE_INTENT_EXPIRED', 409)

        const source = (
          await db.query(
            `select gr.*, r.answers, r.context_ciphertext, r.started_at, r.submitted_at,
                    r.timezone, r.id as guest_run_id
             from app_private.guest_results gr
             join app_private.guest_runs r
               on r.id=gr.run_id and r.guest_session_id=gr.guest_session_id
             join app_private.guest_sessions s on s.id=gr.guest_session_id
             where gr.id=$1 and gr.guest_session_id=$2 and gr.expires_at>now()
               and s.revoked_at is null and s.expires_at>now()`,
            [intent.source_id, intent.source_guest_session_id],
          )
        ).rows[0]
        if (!source) throw new AppError('SOURCE_UNAVAILABLE', 409)

        const definition = await definitionChecked(db, source.source_version_id)
        const sourceContext = source.context_ciphertext
          ? openSealed(
              source.context_ciphertext,
              {
                accountId: source.guest_session_id,
                recordId: source.guest_run_id,
                field: 'guest.context',
              },
              config,
            )
          : {}
        validateContext(definition, sourceContext || {}, { requireComplete: true })
        const answers = validateAnswers(definition, source.answers)
        const rescored = scoreAssessment(definition, answers, sourceContext || {})
        if (
          canonicalJSON(source.provenance) !== canonicalJSON(provenance(definition)) ||
          canonicalJSON(source.dimensions) !== canonicalJSON(rescored.dimensions)
        )
          throw new AppError('INVALID_PROVENANCE', 409)

        const runId = randomUUID()
        const accountContext = Object.keys(sourceContext || {}).length
          ? seal(sourceContext, enc(actor.id, runId, 'run.context'), config)
          : null

        await db.query("select set_config('hh.guest_import','1',true)")
        await db.query(
          `insert into app.assessment_runs
            (id,account_id,assessment_version_id,status,revision,submitted_revision,progress,
             answers,context_ciphertext,operation_id,last_operation_id,last_operation_hash,
             timezone,started_at,measurement_at,submitted_at,updated_at)
           values($1,$2,$3,'submitted',1,0,$4,$5,$6,$7,$7,$8,$9,$10,$11,$12,now())`,
          [
            runId,
            actor.id,
            definition.id,
            definition.questions.length,
            JSON.stringify(answers),
            accountContext,
            intent.operation_id,
            intent.operation_hash,
            source.timezone,
            source.started_at,
            source.measurement_at,
            source.submitted_at || source.measurement_at,
          ],
        )

        const resultId = randomUUID()
        await db.query(
          `insert into app.assessment_results
            (id,run_id,account_id,source_version_id,scoring_version,result_version,
             dimensions,measurement_at,provenance)
           values($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            resultId,
            runId,
            actor.id,
            definition.id,
            definition.scoringVersion,
            definition.resultVersion,
            JSON.stringify(rescored.dimensions),
            source.measurement_at,
            provenance(definition),
          ],
        )

        const previous = (
          await db.query(
            `select * from app.assessment_results
             where account_id=$1 and id<>$2 order by measurement_at,id`,
            [actor.id, resultId],
          )
        ).rows.map(resultView)
        const latestPrevious = previous.at(-1)
        if (!latestPrevious || Date.parse(source.measurement_at) > Date.parse(latestPrevious.measurementAt)) {
          const result = {
            id: resultId,
            runId,
            accountId: actor.id,
            ...rescored,
            measurementAt: iso(source.measurement_at),
          }
          const snapshot = createProfileSnapshot({
            id: randomUUID(),
            accountId: actor.id,
            generatedResult: result,
            carriedResults: previous,
            createdAt: new Date().toISOString(),
          })
          await db.query(
            `insert into app.profile_snapshots
              (id,account_id,generating_result_id,dimensions)
             values($1,$2,$3,$4)`,
            [snapshot.id, actor.id, resultId, JSON.stringify(snapshot.dimensions)],
          )
        }

        await db.query(
          `update app.assessment_runs
           set status='completed',revision=2,completed_at=now(),updated_at=now()
           where id=$1 and account_id=$2`,
          [runId, actor.id],
        )
        await db.query(
          `update app_private.save_intents
           set status='committed',target_account_id=$2,resource_id=$3,committed_at=now()
           where id=$1`,
          [intent.id, actor.id, resultId],
        )
        const saved = (
          await db.query(
            'select * from app.assessment_results where id=$1 and account_id=$2',
            [resultId, actor.id],
          )
        ).rows[0]
        return withResultInterpretation(db, resultView(saved))
      })
    },

    async getResult(actor, id) {
      requireUUID(id)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor)
        const row = (
          await db.query(
            `select result.*, run.context_ciphertext
             from app.assessment_results result
             join app.assessment_runs run on run.id=result.run_id and run.account_id=result.account_id
             where result.id=$1 and result.account_id=$2`,
            [id, actor.id],
          )
        ).rows[0]
        if (!row) notFound()
        const result = resultView(row)
        if (result.definitionKey === 'hh-current-state' && result.definitionVersion === 'v2') {
          const context = openSealed(row.context_ciphertext, enc(actor.id, result.runId, 'run.context'), config)
          if (context && Object.keys(context).length) result.context = context
        }
        return withResultInterpretation(db, result)
      })
    },
    async createRequest(actor, input) {
      onlyKeys(input, [
        'serviceId',
        'operationId',
        'contact',
        'message',
        'shareResultId',
        'shareConfirmed',
        'remoteBooking',
        'talismanRequest',
      ])
      requireUUID(input.serviceId)
      requireUUID(input.operationId)
      const contact = text(input.contact || '', 500)
      if (!contact) throw new AppError('CONTACT_REQUIRED', 400)
      const message = text(input.message || '', 2000)
      if (input.shareResultId) {
        requireUUID(input.shareResultId)
        if (input.shareConfirmed !== true) throw new AppError('SHARING_CONFIRMATION_REQUIRED', 400)
      }
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const hash = operationHash({ ...input, contact, message }, config)
        const prior = (
          await db.query(
            'select * from app.consultation_requests where account_id=$1 and operation_id=$2',
            [actor.id, input.operationId],
          )
        ).rows[0]
        if (prior) {
          if (prior.operation_hash !== hash) throw new AppError('IDEMPOTENCY_CONFLICT', 409)
          return requestView(prior, config)
        }
        const service = (
          await db.query(
            `select s.* from app.service_offerings s
             join app.practitioners p on p.id=s.practitioner_id
             where s.id=$1
               and s.active
               and s.localized_copy <> '{}'::jsonb
               and s.status in ('published','submitted','changes_requested')
               and p.active
               and p.public_profile <> '{}'::jsonb
               and p.status in ('approved','submitted','changes_requested')`,
            [input.serviceId],
          )
        ).rows[0]
        if (!service) throw new AppError('SERVICE_UNAVAILABLE', 503)
        let remoteBooking = null
        let talismanEnquiry = null
        if (input.remoteBooking != null && input.talismanRequest != null)
          throw new AppError('INVALID_REQUEST_KIND', 400)
        if (input.talismanRequest != null) {
          if (input.shareResultId) throw new AppError('SHARING_NOT_ALLOWED', 400)
          try { talismanEnquiry = normalizeTalismanEnquiry(input.talismanRequest, service) }
          catch { throw new AppError('INVALID_TALISMAN_ENQUIRY', 400) }
        }
        if (input.remoteBooking != null) {
          try { remoteBooking = normalizeRemoteSupportBooking(input.remoteBooking, service) }
          catch (error) {
            const code = ['PRICE_CHANGED','PRICE_NOT_PUBLISHED'].includes(error?.message)
              ? error.message : 'INVALID_REMOTE_BOOKING'
            throw new AppError(code, code === 'INVALID_REMOTE_BOOKING' ? 400 : 409)
          }
          if (input.shareResultId) throw new AppError('SHARING_NOT_ALLOWED', 400)
        } else if (service.slug === 'remote-energy-support' && !talismanEnquiry) {
          throw new AppError('REMOTE_BOOKING_REQUIRED', 400)
        }
        let excerpt = null
        if (input.shareResultId) {
          const row = (
            await db.query('select * from app.assessment_results where id=$1 and account_id=$2', [
              input.shareResultId,
              actor.id,
            ])
          ).rows[0]
          if (!row) notFound()
          const result = resultView(row)
          excerpt = {
            resultId: result.id,
            definitionKey: result.definitionKey,
            instrumentLocale: result.instrumentLocale,
            measurementAt: result.measurementAt,
            dimensions: result.dimensions.map(({ key, value, min, max, unit }) => ({
              key,
              value,
              min,
              max,
              unit,
            })),
          }
        }
        const id = randomUUID(),
          row = (
            await db.query(
              remoteBooking
                ? 'insert into app.consultation_requests(id,account_id,service_offering_id,recipient_practitioner_id,contact_ciphertext,message_ciphertext,shared_excerpt_ciphertext,operation_id,operation_hash,remote_booking) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *'
                : 'insert into app.consultation_requests(id,account_id,service_offering_id,recipient_practitioner_id,contact_ciphertext,message_ciphertext,shared_excerpt_ciphertext,operation_id,operation_hash) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *',
              [
                id,
                actor.id,
                service.id,
                service.practitioner_id,
                seal(contact, enc(actor.id, id, 'request.contact'), config),
                seal(talismanEnquiry
                  ? '[TALISMAN ENQUIRY · NOT ORDERED OR PAID]\nTheme: ' + talismanEnquiry.goal +
                    (talismanEnquiry.catalogId ? '\nCatalog: ' + talismanEnquiry.catalogId : '') + '\n' + message
                  : message, enc(actor.id, id, 'request.message'), config),
                seal(excerpt, enc(actor.id, id, 'request.excerpt'), config),
                input.operationId,
                hash,
                ...(remoteBooking ? [remoteBooking] : []),
              ],
            )
          ).rows[0]
        if (excerpt)
          await db.query(
            "insert into app.consent_events(account_id,purpose,policy_version,accepted,resource_id) values($1,'practitioner_sharing','2026-10-02-v1',true,$2)",
            [actor.id, id],
          )
        if (remoteBooking || talismanEnquiry) {
          // Commit the inbox arrival in the SAME transaction as its request.
          // Reuse encrypted participant messages and their authorization; a
          // crash before after() cannot lose the master's unread arrival.
          await createPractitionerClientMessages(config, {
            transaction: (_config, _actor, operation) => operation(db),
          }).send(actor, {
            requestId: id, operationId: id, visibility: 'participants',
            text: talismanEnquiry
              ? 'You received a new Holistic House service enquiry. Open My Practice to respond.'
              : 'You received a new Holistic House booking request. Open My Practice to respond.',
          })
        }
        // Replays above stay silent: web push has no durable message claim and
        // the email provider's idempotency retention is time-limited.
        return { ...requestView(row, config),
          ...(remoteBooking ? { bookingNotice: true, bookingMessageId: id } : {}),
          ...(talismanEnquiry ? { enquiryNotice: true, enquiryMessageId: id } : {}),
        }
      })
    },
    async updateRequest(actor, id, input) {
      requireUUID(id)
      onlyKeys(input, ['action', 'expectedRevision'])
      revision(input.expectedRevision)
      if (!['cancel','unshare','accept_time','decline_time'].includes(input.action))
        throw new AppError('INVALID_ACTION',400)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        const row = (
          await db.query(
            'select * from app.consultation_requests where id=$1 and account_id=$2 for update',
            [id, actor.id],
          )
        ).rows[0]
        if (!row) notFound()
        if (row.revision !== input.expectedRevision) throw new AppError('REVISION_CONFLICT', 409)
        if (['accept_time','decline_time'].includes(input.action)) {
          if(!row.remote_booking||row.status!=='reschedule_proposed'||!row.remote_booking.proposed)
            throw new AppError('INVALID_ACTION',409)
          const booking={...row.remote_booking},alt=booking.proposed
          delete booking.proposed
          if(input.action==='accept_time'){
            if(Date.parse(alt.startsAt)<Date.now()+5*60*1000)
              throw new AppError('SLOT_PASSED',409)
            booking.history=[...(booking.history||[]).slice(-3),{
              startsAt:booking.startsAt,date:booking.date,time:booking.time,
              event:'time_changed_by_client'
            }]
            booking.startsAt=alt.startsAt;booking.date=alt.date;booking.time=alt.time
            booking.clientAcceptedProposalAt=new Date().toISOString()
            delete booking.confirmedAt
          }
          // Client agreement restores REQUESTED; the master must re-confirm
          // with practitioner-wide conflict check. Avoid client RLS peeking into others.
          const updated=(await db.query(
            "update app.consultation_requests set status='requested',remote_booking=$3,"+
            "revision=revision+1,updated_at=now() where id=$1 and account_id=$2 returning *",
            [id,actor.id,booking],
          )).rows[0]
          return {...requestView(updated,config),bookingNotice:true}
        }
        if (input.action === 'cancel' && !['requested','contacted',
            ...(row.remote_booking?['confirmed','reschedule_proposed']:[])].includes(row.status))
          throw new AppError('REQUEST_CLOSED',409)
        const updated = (
          await db.query(
            'update app.consultation_requests set status=$3,shared_excerpt_ciphertext=$4,revision=revision+1,updated_at=now() where id=$1 and account_id=$2 returning *',
            [
              id,
              actor.id,
              input.action === 'cancel' ? 'cancelled' : row.status,
              input.action === 'unshare' ? null : row.shared_excerpt_ciphertext,
            ],
          )
        ).rows[0]
        if (input.action === 'unshare')
          await db.query(
            "insert into app.consent_events(account_id,purpose,policy_version,accepted,resource_id) values($1,'practitioner_sharing','2026-10-02-v1',false,$2)",
            [actor.id, id],
          )
        return requestView(updated, config)
      })
    },
    async moodCheckin(actor, input) {
      const value = validateMoodInput(input)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        let row = (
          await db.query(
            'select * from app.mood_checkins where account_id=$1 and operation_id=$2 for update',
            [actor.id, value.operationId],
          )
        ).rows[0]
        if (row) {
          if (
            row.mood !== value.mood ||
            row.timezone !== value.timezone ||
            row.source_surface !== value.sourceSurface
          )
            throw new AppError('IDEMPOTENCY_CONFLICT', 409)
          if (value.category && row.category !== value.category)
            row = (
              await db.query(
                'update app.mood_checkins set category=$3 where id=$1 and account_id=$2 returning *',
                [row.id, actor.id, value.category],
              )
            ).rows[0]
          return moodView(row)
        }
        row = (
          await db.query(
            'insert into app.mood_checkins(account_id,mood,category,timezone,source_surface,operation_id) values($1,$2,$3,$4,$5,$6) returning *',
            [actor.id, value.mood, value.category, value.timezone, value.sourceSurface, value.operationId],
          )
        ).rows[0]
        return moodView(row)
      })
    },
    async contextEvent(actor, id, input) {
      onlyKeys(input, ['action', 'label', 'note', 'occurredAt', 'timezone', 'expectedRevision'])
      if (id) requireUUID(id)
      const action = input.action || 'save'
      if (!['save', 'delete'].includes(action)) throw new AppError('INVALID_ACTION', 400)
      const label = action === 'save' ? text(input.label || '', 200) : ''
      if (action === 'save' && !label) throw new AppError('LABEL_REQUIRED', 400)
      const note = action === 'save' ? text(input.note || '', 1000) : '',
        occurredAt = action === 'save' ? requireDate(input.occurredAt) : null
      if (action === 'save') requireTimezone(input.timezone)
      return transaction(config, actor, async (db) => {
        await accountLock(db, actor, { write: true })
        let prior
        if (id) {
          revision(input.expectedRevision)
          prior = (
            await db.query(
              'select * from app.context_events where id=$1 and account_id=$2 for update',
              [id, actor.id],
            )
          ).rows[0]
          if (!prior) notFound()
          if (prior.revision !== input.expectedRevision)
            throw new AppError('REVISION_CONFLICT', 409)
        }
        if (action === 'delete') {
          if (!id) notFound()
          await db.query('delete from app.context_events where id=$1 and account_id=$2', [
            id,
            actor.id,
          ])
          return { deleted: true }
        }
        const eventId = id || randomUUID(),
          labelEncrypted = seal(label, enc(actor.id, eventId, 'event.label'), config),
          noteEncrypted = seal(note, enc(actor.id, eventId, 'event.note'), config)
        const row = prior
          ? (
              await db.query(
                'update app.context_events set label_ciphertext=$3,note_ciphertext=$4,occurred_at=$5,timezone=$6,revision=revision+1,updated_at=now() where id=$1 and account_id=$2 returning *',
                [eventId, actor.id, labelEncrypted, noteEncrypted, occurredAt, input.timezone],
              )
            ).rows[0]
          : (
              await db.query(
                'insert into app.context_events(id,account_id,label_ciphertext,note_ciphertext,occurred_at,timezone) values($1,$2,$3,$4,$5,$6) returning *',
                [eventId, actor.id, labelEncrypted, noteEncrypted, occurredAt, input.timezone],
              )
            ).rows[0]
        return contextView(row, config)
      })
    },
    async exportData(actor) {
      return transaction(config, actor, async (db) => {
        const account = await accountLock(db, actor, { write: true, ready: false })
        const runs = (
          await db.query(
            'select * from app.assessment_runs where account_id=$1 order by started_at,id',
            [actor.id],
          )
        ).rows.map((row) => runView(row, config))
        const results = (
          await db.query(
            'select * from app.assessment_results where account_id=$1 order by measurement_at,id',
            [actor.id],
          )
        ).rows.map(resultView)
        const snapshots = (
          await db.query(
            'select id,generating_result_id,dimensions,created_at from app.profile_snapshots where account_id=$1 order by created_at,id',
            [actor.id],
          )
        ).rows
        const testPlans = (
          await db.query(
            'select * from app_private.assessment_plans where account_id=$1 order by created_at,id',
            [actor.id],
          )
        ).rows.map((row) => testPlanView(row, config))
        const contextEvents = (
          await db.query(
            'select * from app.context_events where account_id=$1 order by occurred_at,id',
            [actor.id],
          )
        ).rows.map((row) => contextView(row, config))
        const moodCheckins = (
          await db.query(
            'select * from app.mood_checkins where account_id=$1 order by occurred_at,id',
            [actor.id],
          )
        ).rows.map(moodView)
        const requests = (
          await db.query(
            'select * from app.consultation_requests where account_id=$1 order by created_at,id',
            [actor.id],
          )
        ).rows.map((row) => requestView(row, config))
        const savedReports = (
          await db.query(
            `select s.id,s.source_assessment_id,s.source_revision,s.occurred_on,s.saved_at,s.opened_at,
                    coalesce(g.status <> 'withdrawn',false) as available
             from app.saved_reports s left join app_private.report_grants g on g.id=s.grant_id
             where s.account_id=$1 and s.removed_at is null
             order by s.occurred_on,s.saved_at,s.id`,
            [actor.id],
          )
        ).rows.map((row) => ({
          id: row.id,
          sourceAssessmentId: row.source_assessment_id,
          sourceRevision: row.source_revision,
          occurredOn:
            row.occurred_on instanceof Date
              ? row.occurred_on.toISOString().slice(0, 10)
              : String(row.occurred_on),
          savedAt: iso(row.saved_at),
          unread: !row.opened_at,
          available: row.available,
        }))
        const savedDocuments = (
          await db.query(
            `select id,source_document_id,document_kind,occurred_on,saved_at,opened_at
             from app.saved_documents
             where account_id=$1 and removed_at is null
             order by occurred_on,saved_at,id`,
            [actor.id],
          )
        ).rows.map((row) => ({
          id: row.id,
          sourceDocumentId: row.source_document_id,
          kind: row.document_kind,
          occurredOn:
            row.occurred_on instanceof Date
              ? row.occurred_on.toISOString().slice(0, 10)
              : String(row.occurred_on),
          savedAt: iso(row.saved_at),
          unread: !row.opened_at,
        }))
        const savedSessions = deliveryEnabled()?(
          await db.query(
            'select id,source_session_id,source_revision,occurred_on,saved_at,opened_at from app.saved_sessions where account_id=$1 and removed_at is null order by occurred_on desc,saved_at desc',
            [actor.id]
          )
        ).rows.map(r=>({id:r.id,sourceSessionId:r.source_session_id,sourceRevision:r.source_revision,
          occurredOn:r.occurred_on instanceof Date?r.occurred_on.toISOString().slice(0,10):String(r.occurred_on),
          savedAt:iso(r.saved_at),unread:!r.opened_at})): []
        const consents = (
          await db.query(
            'select purpose,policy_version,accepted,resource_id,created_at from app.consent_events where account_id=$1 order by created_at,id',
            [actor.id],
          )
        ).rows
        const { rows: [allowanceSchema] } = await db.query(
          "select pg_catalog.to_regprocedure('app_private.export_coaching_free_allowance()') is not null as available",
        )
        const freeCoachingAllowance = allowanceSchema?.available
          ? (await db.query('select app_private.export_coaching_free_allowance() as allowance')).rows[0].allowance
          : { timezone: null, reservations: [] }
        const coachVideoSchema=(await db.query("select to_regclass('app_private.coach_video_orders') is not null and to_regclass('app_private.coach_video_credit_purchases') is not null as available")).rows[0]?.available
        const coachVideos=coachVideoSchema?{
          orders:(await db.query('select id,coach_id,format,topic,locale,credits,status,created_at,updated_at from app_private.coach_video_orders where account_id=$1 order by created_at',[actor.id])).rows,
          purchases:(await db.query('select id,pack,credits,cad_minor,status,created_at,updated_at from app_private.coach_video_credit_purchases where account_id=$1 order by created_at',[actor.id])).rows,
        }:{orders:[],purchases:[]}
        return {
          coachVideos,
          format: 'holistic-house-app-export-v1',
          exportedAt: new Date().toISOString(),
          account: accountView(account),
          runs,
          results,
          snapshots,
          testPlans,
          contextEvents,
          moodCheckins,
          requests,
          savedReports,
          savedDocuments,
          savedSessions,
          freeCoachingAllowance,
          selectedMemory:await exportOwnerSelectedMemory(db,config,actor),
          consents,
        }
      })
    },
    async requestDeletion(actor, input) {
      onlyKeys(input, ['confirmation'])
      if (input.confirmation !== 'DELETE') throw new AppError('CONFIRMATION_REQUIRED', 400)
      if (
        !Number.isFinite(Date.parse(actor.signedInAt)) ||
        Date.parse(actor.signedInAt) > Date.now() ||
        Date.now() - Date.parse(actor.signedInAt) > 10 * 60 * 1000
      )
        throw new AppError('RECENT_SIGN_IN_REQUIRED', 401)
      return transaction(config, actor, async (db) => {
        const account = await accountLock(db, actor, {
          write: true,
          ready: false,
          allowDeleting: true,
        })
        let job = (
          await db.query('select id,status from app_private.deletion_jobs where account_id=$1', [
            actor.id,
          ])
        ).rows[0]
        if (!job)
          job = (
            await db.query(
              'insert into app_private.deletion_jobs(account_id) values($1) returning id,status',
              [actor.id],
            )
          ).rows[0]
        if (account.status === 'active')
          await db.query(
            "update app.accounts set status='deleting',onboarding_state='deletion_requested',updated_at=now() where id=$1",
            [actor.id],
          )
        return { requestId: job.id, status: 'requested', accessDisabled: true, deleted: false }
      })
    },
    async inbox() {
      return transaction(
        config,
        null,
        async (db) => {
          const recipient = (
            await db.query('select id from app.practitioners where id=$1 and active', [
              PRACTITIONER_ID,
            ])
          ).rows[0]
          if (!recipient) throw new AppError('SERVICE_UNAVAILABLE', 503)
          return (
            await db.query(
              'select * from app.consultation_requests where recipient_practitioner_id=$1 order by created_at desc,id',
              [PRACTITIONER_ID],
            )
          ).rows.map((row) => requestView(row, config))
        },
        { inbox: true, practitionerId: PRACTITIONER_ID },
      )
    },
    async inboxUpdate(id, input) {
      requireUUID(id)
      onlyKeys(input, ['status', 'expectedRevision'])
      revision(input.expectedRevision)
      if (!['contacted', 'closed'].includes(input.status)) throw new AppError('INVALID_STATUS', 400)
      return transaction(
        config,
        null,
        async (db) => {
          const row = (
            await db.query(
              'select * from app.consultation_requests where id=$1 and recipient_practitioner_id=$2 for update',
              [id, PRACTITIONER_ID],
            )
          ).rows[0]
          if (!row) notFound()
          if (
            row.revision !== input.expectedRevision ||
            !['requested', 'contacted'].includes(row.status)
          )
            throw new AppError('REVISION_CONFLICT', 409)
          const updated = (
            await db.query(
              'update app.consultation_requests set status=$3,revision=revision+1,updated_at=now() where id=$1 and recipient_practitioner_id=$2 returning *',
              [id, PRACTITIONER_ID, input.status],
            )
          ).rows[0]
          return requestView(updated, config)
        },
        { inbox: true, practitionerId: PRACTITIONER_ID },
      )
    },
  }
}
