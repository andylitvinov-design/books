import { withResultInterpretation, withResultInterpretations } from './result-interpretations.js'
import 'server-only'
import {
  AppError,
  canonicalJSON,
  onlyKeys,
  requireTimezone,
  requireUUID,
  revision,
} from '../assessments/contracts.js'
import {
  getAssessmentDefinition,
  getDefinitionById,
  provenance,
  validateAnswers,
  validateContext,
} from '../assessments/definitions.js'
import { TRAUMA_SCREENING_RELEASED, hasTraumaAdministration, assertTraumaSave } from '../assessments/trauma-administration.js'
import { scoreAssessment } from '../assessments/scoring.js'
import { transaction } from './database.js'
import { openSealed, operationHash, seal } from './crypto.js'
import { guestTtlSeconds } from './guest-session.js'
import { moodView, validateMoodInput } from './mood.js'
import { validateTestPlanInput } from './test-plans.js'
import { monitoringCatalogItem } from '../../data/assessments/catalog.js'

const iso = (value) => (value instanceof Date ? value.toISOString() : value)
const contextKey = (sessionId, runId) => ({ accountId: sessionId, recordId: runId, field: 'guest.context' })

function guestRunView(row, config) {
  const definition = getDefinitionById(row.assessment_version_id)
  return {
    id: row.id,
    ...provenance(definition),
    status: row.status,
    revision: row.revision,
    progress: row.progress,
    answers: row.answers,
    context: openSealed(row.context_ciphertext, contextKey(row.guest_session_id, row.id), config) || {},
    timezone: row.timezone,
    startedAt: iso(row.started_at),
    measurementAt: iso(row.measurement_at),
    submittedRevision: row.submitted_revision,
  }
}

function guestResultView(row) {
  return {
    id: row.id,
    runId: row.run_id,
    ...row.provenance,
    dimensions: row.dimensions,
    measurementAt: iso(row.measurement_at),
    expiresAt: iso(row.expires_at),
  }
}

function testPlanView(row) {
  return {
    id: row.id,
    definitionIds: row.definition_ids,
    completedRunIds: row.completed_run_ids || [],
    status: row.status,
    currentIndex: row.current_index,
    revision: row.revision,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    completedAt: iso(row.completed_at),
    expiresAt: iso(row.expires_at),
  }
}

async function ownedTestPlan(db, credential, id, { write = false } = {}) {
  requireUUID(id)
  const row = (await db.query(
    `select * from app_private.assessment_plans where id=$1 and guest_session_id=$2 ${write ? 'for update' : ''}`,
    [id, credential.id],
  )).rows[0]
  if (!row || (row.expires_at && Date.parse(row.expires_at) <= Date.now())) throw new AppError('NOT_FOUND', 404)
  return row
}

async function definitionChecked(db, id) {
  const definition = getDefinitionById(id)
  const row = (await db.query('select * from app.assessment_versions where id=$1', [id])).rows[0]
  if (
    (hasTraumaAdministration(definition) && !TRAUMA_SCREENING_RELEASED) ||
    !row ||
    row.content_hash !== definition.contentHash ||
    canonicalJSON(row.definition) !== canonicalJSON(definition)
  )
    throw new AppError('INSTRUMENT_UNAVAILABLE', 503)
  return definition
}

async function sessionRow(db, credential, { write = false } = {}) {
  if (!credential?.id || !credential?.secretHash) throw new AppError('GUEST_SESSION_REQUIRED', 401)
  const row = (
    await db.query(
      `select * from app_private.guest_sessions
       where id=$1 and secret_hash=$2
       ${write ? 'for update' : 'for share'}`,
      [credential.id, credential.secretHash],
    )
  ).rows[0]
  if (!row || row.revoked_at || Date.parse(row.expires_at) <= Date.now())
    throw new AppError('GUEST_SESSION_REQUIRED', 401)
  return row
}

async function ownedRun(db, credential, id) {
  requireUUID(id)
  const row = (
    await db.query(
      'select * from app_private.guest_runs where id=$1 and guest_session_id=$2 for update',
      [id, credential.id],
    )
  ).rows[0]
  if (!row) throw new AppError('NOT_FOUND', 404)
  return row
}

export function createGuestRepository(config) {
  return {
    async createSession(credential, input) {
      onlyKeys(input, ['adult', 'necessary', 'uiLocale', 'timezone'])
      if (input.adult !== true || input.necessary !== true)
        throw new AppError('CONSENT_REQUIRED', 400)
      if (!['en', 'ru'].includes(input.uiLocale)) throw new AppError('INVALID_PREFERENCES', 400)
      requireTimezone(input.timezone)
      const expiresAt = new Date(Date.now() + guestTtlSeconds * 1000).toISOString()
      return transaction(
        config,
        null,
        async (db) => {
          await db.query(
            `insert into app_private.guest_sessions
              (id,secret_hash,policy_version,adult,necessary,ui_locale,timezone,expires_at)
             values($1,$2,$3,true,true,$4,$5,$6)`,
            [
              credential.id,
              credential.secretHash,
              '2026-10-02-r1-v1',
              input.uiLocale,
              input.timezone,
              expiresAt,
            ],
          )
          return { id: credential.id, expiresAt }
        },
        { server: true },
      )
    },

    async bootstrap(credential) {
      return transaction(
        config,
        null,
        async (db) => {
          const session = await sessionRow(db, credential)
          const runs = (
            await db.query(
              `select * from app_private.guest_runs
               where guest_session_id=$1 and status in('draft','in_progress')
               order by started_at,id`,
              [session.id],
            )
          ).rows.map((row) => guestRunView(row, config))
          const results = (
            await db.query(
              `select * from app_private.guest_results
               where guest_session_id=$1 and expires_at>now()
               order by measurement_at,id`,
              [session.id],
            )
          ).rows.map(guestResultView)
          const moodCheckins = (
            await db.query(
              `select * from app_private.guest_mood_checkins
               where guest_session_id=$1 and expires_at>now()
               order by occurred_at desc,id desc
               limit 30`,
              [session.id],
            )
          ).rows.map(moodView)
          const activeTestPlan = (await db.query(
            `select * from app_private.assessment_plans
             where guest_session_id=$1 and status='active' and expires_at>now()
             order by updated_at desc,id desc limit 1`, [session.id],
          )).rows[0]
          return { expiresAt: iso(session.expires_at), runs, results: await withResultInterpretations(db, results), moodCheckins, activeTestPlan: activeTestPlan ? testPlanView(activeTestPlan) : null }
        },
        { server: true },
      )
    },

    async createTestPlan(credential, input) {
      const plan = validateTestPlanInput(input, { audience: 'guest' })
      return transaction(config, null, async (db) => {
        const session = await sessionRow(db, credential, { write: true })
        for (const id of plan.definitionIds) await definitionChecked(db, id)
        const replay = (await db.query(
          'select * from app_private.assessment_plans where guest_session_id=$1 and operation_id=$2 for update',
          [session.id, plan.operationId],
        )).rows[0]
        if (replay) {
          if (JSON.stringify(replay.definition_ids) !== JSON.stringify(plan.definitionIds)) throw new AppError('IDEMPOTENCY_CONFLICT', 409)
          return testPlanView(replay)
        }
        const active = (await db.query(
          `select * from app_private.assessment_plans where guest_session_id=$1 and status='active' for update`, [session.id],
        )).rows[0]
        if (active && JSON.stringify(active.definition_ids) === JSON.stringify(plan.definitionIds)) return testPlanView(active)
        if (active && !plan.replaceActive) throw new AppError('ACTIVE_PLAN_EXISTS', 409)
        if (active) await db.query("update app_private.assessment_plans set status='cancelled',revision=revision+1,updated_at=now() where id=$1", [active.id])
        const row = (await db.query(
          `insert into app_private.assessment_plans(guest_session_id,definition_ids,operation_id,expires_at)
           values($1,$2,$3,$4) returning *`, [session.id, plan.definitionIds, plan.operationId, session.expires_at],
        )).rows[0]
        return testPlanView(row)
      }, { server: true })
    },

    async getTestPlan(credential, id) {
      return transaction(config, null, async (db) => testPlanView(await ownedTestPlan(db, credential, id)), { server: true })
    },

    async advanceTestPlan(credential, id, input) {
      onlyKeys(input, ['completedRunId', 'expectedRevision']); requireUUID(input.completedRunId); revision(input.expectedRevision)
      return transaction(config, null, async (db) => {
        await sessionRow(db, credential, { write: true })
        const plan = await ownedTestPlan(db, credential, id, { write: true })
        if (plan.status === 'completed') return testPlanView(plan)
        if (plan.status !== 'active' || plan.revision !== input.expectedRevision) throw new AppError('REVISION_CONFLICT', 409)
        const run = (await db.query(
          `select r.* from app_private.guest_runs r
           where r.id=$1 and r.guest_session_id=$2 and r.status='completed' for update`, [input.completedRunId, credential.id],
        )).rows[0]
        if (!run || run.assessment_version_id !== plan.definition_ids[plan.current_index]) throw new AppError('PLAN_RUN_MISMATCH', 409)
        const nextIndex = plan.current_index + 1, completed = nextIndex === plan.definition_ids.length
        const updated = (await db.query(
          `update app_private.assessment_plans set current_index=$3,status=$4,completed_run_ids=array_append(completed_run_ids,$5),revision=revision+1,updated_at=now(),completed_at=${completed ? 'now()' : 'null'}
           where id=$1 and guest_session_id=$2 returning *`, [plan.id, credential.id, nextIndex, completed ? 'completed' : 'active', run.id],
        )).rows[0]
        return testPlanView(updated)
      }, { server: true })
    },

    async cancelTestPlan(credential, id, input) {
      onlyKeys(input, ['expectedRevision']); revision(input.expectedRevision)
      return transaction(config, null, async (db) => {
        await sessionRow(db, credential, { write: true })
        const plan = await ownedTestPlan(db, credential, id, { write: true })
        if (plan.status !== 'active' || plan.revision !== input.expectedRevision) throw new AppError('REVISION_CONFLICT', 409)
        const updated = (await db.query(
          "update app_private.assessment_plans set status='cancelled',revision=revision+1,updated_at=now() where id=$1 and guest_session_id=$2 returning *", [plan.id, credential.id],
        )).rows[0]
        return testPlanView(updated)
      }, { server: true })
    },

    async moodCheckin(credential, input) {
      const value = validateMoodInput(input)
      return transaction(
        config,
        null,
        async (db) => {
          const session = await sessionRow(db, credential, { write: true })
          let row = (
            await db.query(
              'select * from app_private.guest_mood_checkins where guest_session_id=$1 and operation_id=$2 for update',
              [session.id, value.operationId],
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
                  'update app_private.guest_mood_checkins set category=$3 where id=$1 and guest_session_id=$2 returning *',
                  [row.id, session.id, value.category],
                )
              ).rows[0]
            return moodView(row)
          }
          row = (
            await db.query(
              'insert into app_private.guest_mood_checkins(guest_session_id,mood,category,timezone,source_surface,operation_id,expires_at) values($1,$2,$3,$4,$5,$6,$7) returning *',
              [session.id, value.mood, value.category, value.timezone, value.sourceSurface, value.operationId, session.expires_at],
            )
          ).rows[0]
          return moodView(row)
        },
        { server: true },
      )
    },
    async startRun(credential, input) {
      onlyKeys(input, ['definitionKey', 'definitionVersion', 'instrumentLocale', 'operationId'])
      requireUUID(input.operationId)
      const definition = getAssessmentDefinition(
        input.definitionKey,
        input.definitionVersion,
        input.instrumentLocale,
      )
      // Protect the direct guest-run API, not just the visible explorer and test-plan builder.
      const catalog = monitoringCatalogItem(definition.key)
      if (!catalog?.startable || catalog.rightsStatus !== 'cleared' || catalog.guestEligible === false || definition.source?.translationStatus === 'hh-forward-translation-unvalidated')
        throw new AppError('GUEST_TEST_UNAVAILABLE', 403)
      return transaction(
        config,
        null,
        async (db) => {
          const session = await sessionRow(db, credential, { write: true })
          await definitionChecked(db, definition.id)
          const prior = (
            await db.query(
              `select * from app_private.guest_runs
               where guest_session_id=$1 and assessment_version_id=$2 and operation_id=$3`,
              [session.id, definition.id, input.operationId],
            )
          ).rows[0]
          if (prior) return guestRunView(prior, config)
          const active = (
            await db.query(
              `select * from app_private.guest_runs
               where guest_session_id=$1 and assessment_version_id=$2
                 and status in('draft','in_progress')`,
              [session.id, definition.id],
            )
          ).rows[0]
          if (active) return guestRunView(active, config)
          const row = (
            await db.query(
              `insert into app_private.guest_runs
                (guest_session_id,assessment_version_id,operation_id,timezone)
               values($1,$2,$3,$4) returning *`,
              [session.id, definition.id, input.operationId, session.timezone],
            )
          ).rows[0]
          return guestRunView(row, config)
        },
        { server: true },
      )
    },

    async getRun(credential, id) {
      return transaction(
        config,
        null,
        async (db) => {
          await sessionRow(db, credential)
          return guestRunView(await ownedRun(db, credential, id), config)
        },
        { server: true },
      )
    },

    async saveRun(credential, id, input) {
      onlyKeys(input, ['answers', 'context', 'progress', 'expectedRevision', 'operationId'])
      revision(input.expectedRevision)
      requireUUID(input.operationId)
      return transaction(
        config,
        null,
        async (db) => {
          await sessionRow(db, credential, { write: true })
          const row = await ownedRun(db, credential, id)
          const hash = operationHash({ id, ...input }, config)
          if (row.last_operation_id === input.operationId) {
            if (row.last_operation_hash !== hash) throw new AppError('IDEMPOTENCY_CONFLICT', 409)
            return guestRunView(row, config)
          }
          if (!['draft', 'in_progress'].includes(row.status)) throw new AppError('IMMUTABLE_RUN', 409)
          if (row.revision !== input.expectedRevision) throw new AppError('REVISION_CONFLICT', 409)
          const definition = await definitionChecked(db, row.assessment_version_id)
          onlyKeys(input.answers, definition.questions.map((question) => question.id))
          const merged = { ...row.answers, ...input.answers }
          for (const key of Object.keys(merged)) if (merged[key] === null) delete merged[key]
          const answers = validateAnswers(definition, merged, { requireComplete: false })
          const context = validateContext(definition, input.context || {})
          assertTraumaSave(definition, row.answers, openSealed(row.context_ciphertext, contextKey(credential.id, row.id), config) || {}, context, input.answers)
          if (
            !Number.isInteger(input.progress) ||
            input.progress < 0 ||
            input.progress > definition.questions.length
          )
            throw new AppError('INVALID_PROGRESS', 400)
          const encrypted = Object.keys(context).length
            ? seal(context, contextKey(credential.id, row.id), config)
            : null
          const saved = (
            await db.query(
              `update app_private.guest_runs
               set status='in_progress',answers=$3,context_ciphertext=$4,progress=$5,
                   last_operation_id=$6,last_operation_hash=$7,revision=revision+1,updated_at=now()
               where id=$1 and guest_session_id=$2 returning *`,
              [
                row.id,
                credential.id,
                JSON.stringify(answers),
                encrypted,
                input.progress,
                input.operationId,
                hash,
              ],
            )
          ).rows[0]
          return guestRunView(saved, config)
        },
        { server: true },
      )
    },

    async submitRun(credential, id, input) {
      onlyKeys(input, ['expectedRevision'])
      revision(input.expectedRevision)
      return transaction(
        config,
        null,
        async (db) => {
          const session = await sessionRow(db, credential, { write: true })
          let row = await ownedRun(db, credential, id)
          if (row.status === 'completed') {
            if (row.submitted_revision !== input.expectedRevision)
              throw new AppError('REVISION_CONFLICT', 409)
            const existing = (
              await db.query(
                'select * from app_private.guest_results where run_id=$1 and guest_session_id=$2',
                [row.id, credential.id],
              )
            ).rows[0]
            if (!existing) throw new AppError('RESULT_UNAVAILABLE', 503)
            return withResultInterpretation(db, guestResultView(existing))
          }
          if (
            !['draft', 'in_progress'].includes(row.status) ||
            row.revision !== input.expectedRevision
          )
            throw new AppError('REVISION_CONFLICT', 409)
          const definition = await definitionChecked(db, row.assessment_version_id)
          validateAnswers(definition, row.answers)
          const scoringContext = validateContext(definition, openSealed(row.context_ciphertext, contextKey(credential.id, row.id), config) || {}, { requireComplete: true })
          row = (
            await db.query(
              `update app_private.guest_runs
               set status='submitted',submitted_revision=revision,revision=revision+1,
                   submitted_at=now(),measurement_at=now(),updated_at=now()
               where id=$1 and guest_session_id=$2 returning *`,
              [row.id, credential.id],
            )
          ).rows[0]
          const scored = scoreAssessment(definition, row.answers, scoringContext)
          const result = (
            await db.query(
              `insert into app_private.guest_results
                (run_id,guest_session_id,source_version_id,scoring_version,result_version,
                 dimensions,measurement_at,provenance,expires_at)
               values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
              [
                row.id,
                credential.id,
                definition.id,
                definition.scoringVersion,
                definition.resultVersion,
                JSON.stringify(scored.dimensions),
                row.measurement_at,
                provenance(definition),
                session.expires_at,
              ],
            )
          ).rows[0]
          await db.query(
            `update app_private.guest_runs
             set status='completed',revision=revision+1,completed_at=now(),updated_at=now()
             where id=$1 and guest_session_id=$2`,
            [row.id, credential.id],
          )
          return withResultInterpretation(db, guestResultView(result))
        },
        { server: true },
      )
    },

    async discardRun(credential, id, input) {
      onlyKeys(input, ['expectedRevision'])
      revision(input.expectedRevision)
      return transaction(
        config,
        null,
        async (db) => {
          await sessionRow(db, credential, { write: true })
          const row = await ownedRun(db, credential, id)
          if (!['draft', 'in_progress'].includes(row.status) || row.revision !== input.expectedRevision)
            throw new AppError('REVISION_CONFLICT', 409)
          await db.query(
            `update app_private.guest_runs
             set status='discarded',revision=revision+1,updated_at=now()
             where id=$1 and guest_session_id=$2`,
            [row.id, credential.id],
          )
          return { discarded: true }
        },
        { server: true },
      )
    },

    async getResult(credential, id) {
      requireUUID(id)
      return transaction(
        config,
        null,
        async (db) => {
          await sessionRow(db, credential)
          const row = (
            await db.query(
              `select * from app_private.guest_results
               where id=$1 and guest_session_id=$2 and expires_at>now()`,
              [id, credential.id],
            )
          ).rows[0]
          if (!row) throw new AppError('NOT_FOUND', 404)
          return withResultInterpretation(db, guestResultView(row))
        },
        { server: true },
      )
    },

    async deleteResult(credential, id) {
      requireUUID(id)
      return transaction(
        config,
        null,
        async (db) => {
          await sessionRow(db, credential, { write: true })
          const row = (
            await db.query(
              'select run_id from app_private.guest_results where id=$1 and guest_session_id=$2',
              [id, credential.id],
            )
          ).rows[0]
          if (!row) throw new AppError('NOT_FOUND', 404)
          await db.query(
            `update app_private.save_intents set status='cancelled'
             where source_kind='guest_result' and source_id=$1 and status='pending'`,
            [id],
          )
          await db.query(
            'delete from app_private.guest_runs where id=$1 and guest_session_id=$2',
            [row.run_id, credential.id],
          )
          return { deleted: true }
        },
        { server: true },
      )
    },
  }
}
