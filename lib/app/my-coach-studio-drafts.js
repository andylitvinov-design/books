import 'server-only'
import {studioAuditionChoice} from '../coaching/coach-studio-audition.mjs'
import {studioAuditionInstructions} from '../coaching/coach-studio-audition-setup.mjs'
import {checkStudioSource} from '../coaching/studio-standard-draft.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS} from '../coaching/scenario-modules/runtime-index.mjs'
import {AppError} from '../assessments/contracts.js'
import {exactStudioVersion,studioReleaseReplayStatus,studioProjectionMatches} from './my-coach-studio-release-proof.mjs'
import {readStudioVoiceChoices} from '../coaching/coach-studio-voices.mjs'
import {randomUUID} from 'node:crypto'
import {PRIVATE_MEDIA_BUCKET} from '../clients/delivery-model.js'
import {checkPrivateMediaStorage, createPrivateStorageClient} from '../clients/session-delivery-storage.js'
import {prepareCoachStudioPhoto} from '../coaching/coach-studio-photo.mjs'
import {COACH_MODULE_LOCALES} from '../coaching/coach-modules/passport-contract.mjs'
import {coachStudioCardsApproved} from './my-coach-studio-public.js'
import {getAppConfig} from './config.js'
import {consumeRate, transaction} from './database.js'
import {requireAdminActor} from '../prescriptions/admin.js'
import {getCoachPersona} from '../coaching/persona-registry-public.mjs'
import {COACH_MODULE_CONTENT_REGISTRY} from '../coaching/coach-module-admission.mjs'
import {COACH_STUDIO_ID, inspectCoachStudioDraft, readCoachStudioDraft} from '../coaching/coach-studio-draft.mjs'

const fields = 'id, slug, revision, content, media, reviewed_revision, active_version, updated_at'

export function studioEditorView(row) {
  const {media, ...draft} = row
  const auditions = Object.fromEntries(COACH_MODULE_LOCALES.map(locale => [locale, studioAuditionChoice(row, locale)]))
  return {...draft, auditions, media: media ? {version: media.version, alt: media.alt, origin: media.origin, focus: media.focus} : null}
}

async function studioTransaction(actor, operation) {
  return transaction(getAppConfig(), actor, async db => {
    await db.query("select set_config('hh.my_coach_studio_access','verified_admin',true)")
    return operation(db)
  })
}

export async function openCoachStudio(id) {
  const actor = await requireAdminActor()
  if (!actor) return {status: 'forbidden'}
  if (id !== undefined && !COACH_STUDIO_ID.test(id)) return {status: 'not_found'}
  try {
    return await studioTransaction(actor, async db => {
      if (id) {
        const result = await db.query(`select ${fields} from app_private.my_coach_studio_drafts where id=$1`, [id])
        if (!result.rows[0]) return {status: 'not_found'}
        const releases = await db.query(`select action, old_version, new_version, created_at
          from app_private.my_coach_studio_releases where draft_id=$1 order by created_at desc, operation_id limit 40`, [id])
        return {status: 'ok', draft: result.rows[0], releases: releases.rows}
      }
      const result = await db.query(`select id, slug, revision, updated_at, active_version, reviewed_revision,
        content->'publicContent'->'persona'->'name' as name
        from app_private.my_coach_studio_drafts order by updated_at desc, id limit 100`)
      return {status: 'ok', drafts: result.rows}
    })
  } catch {
    return {status: 'unavailable'}
  }
}

export async function loadStudioAudition(actor, {draftId, revision, locale, scenario}) {
  const admin = await requireAdminActor()
  if (admin?.id !== actor.id) throw new AppError('NATIVE_TOKEN_OWNER_REQUIRED', 403)
  let row
  try {
    row = await studioTransaction(admin, async db => {
      const result = scenario
        ? await db.query(`select coach.*, source.revision as scenario_revision, source.source as scenario_source
            from app_private.my_coach_studio_drafts coach left join app_private.my_coach_scenario_sources source
              on source.owner_id=coach.owner_id and source.id=$3
            where coach.id=$1 and coach.owner_id=$2`, [draftId, admin.id, scenario.id])
        : await db.query(`select ${fields} from app_private.my_coach_studio_drafts
            where id=$1 and owner_id=$2`, [draftId, admin.id])
      return result.rows[0]
    })
  } catch {
    throw new AppError('NATIVE_TOKEN_STUDIO_UNAVAILABLE', 503)
  }
  if (!row) throw new AppError('NATIVE_TOKEN_STUDIO_UNAVAILABLE', 404)
  if (row.revision !== revision) throw new AppError('NATIVE_TOKEN_STUDIO_REVISION_CHANGED', 409)
  const {choice, reason} = studioAuditionChoice(row, locale)
  if (!choice) throw new AppError('NATIVE_TOKEN_STUDIO_' + reason.toUpperCase(), 409)
  let template
  if (scenario) {
    if (!row.scenario_source) throw new AppError('NATIVE_TOKEN_STUDIO_SCENARIO_UNAVAILABLE', 404)
    if (row.scenario_revision !== scenario.revision) throw new AppError('NATIVE_TOKEN_STUDIO_SCENARIO_REVISION_CHANGED', 409)
    try {
      const compiled = checkStudioSource(row.scenario_source, STANDARD_SCENARIO_RUNTIME_ROWS)
      if (compiled.interactions?.length) throw Error('STUDIO_SCENARIO_INTERACTIVE')
      const {standardScenarioCandidateTemplate} = await import('../coaching/protocol-template-seed.mjs')
      template = standardScenarioCandidateTemplate(compiled)
      choice.scenario = {
        id: scenario.id, revision: scenario.revision, sessionId: template.sessionId,
        templateVersion: template.templateVersion, title: compiled.title[locale],
      }
    } catch (error) {
      const code = error.message === 'STUDIO_SCENARIO_INTERACTIVE'
        ? 'NATIVE_TOKEN_STUDIO_SCENARIO_INTERACTIVE' : 'NATIVE_TOKEN_STUDIO_SCENARIO_INVALID'
      throw new AppError(code, 409)
    }
  }
  return {
    personaId: choice.personaId, locale, courseSessionId: 'acquaintance_public',
    studioAudition: {choice, instructions: studioAuditionInstructions(row.content, choice, template)},
  }
}

export async function saveCoachStudioDraft(form) {
  const actor = await requireAdminActor()
  if (!actor) return {status: 'forbidden'}
  let input
  try {
    input = readCoachStudioDraft(form)
    const candidates = readStudioVoiceChoices(form)
    if (Object.keys(candidates).length) input.draft.voiceCandidates = candidates
  } catch (error) {
    return {status: 'invalid', reason: error.message}
  }

  const {id, revision, slug, draft} = input
  if (getCoachPersona(slug) || COACH_MODULE_CONTENT_REGISTRY.ids.includes(slug)) return {status: 'slug_used'}
  const content = JSON.stringify(draft)
  if (Buffer.byteLength(content) > 240000) return {status: 'invalid', reason: 'TOO_LARGE'}

  try {
    return await studioTransaction(actor, async db => {
      const saved = revision === 0
        ? await db.query(`insert into app_private.my_coach_studio_drafts (id, owner_id, slug, content)
          values ($1,$2,$3,$4::jsonb) on conflict (id) do nothing returning ${fields}`, [id, actor.id, slug, content])
        : await db.query(`update app_private.my_coach_studio_drafts
          set revision=revision+1, content=$4::jsonb, updated_at=now()
          where id=$1 and slug=$2 and revision=$3 returning ${fields}`, [id, slug, revision, content])
      if (saved.rows[0]) return {status: 'saved', draft: saved.rows[0]}

      // A lost response or duplicate click may replay the same write. A changed
      // revision with different content remains a conflict, even for the owner.
      const current = (await db.query(`select ${fields}, content=$2::jsonb as identical
        from app_private.my_coach_studio_drafts where id=$1`, [id, content])).rows[0]
      if (!current) return {status: 'not_found'}
      const {identical, ...latest} = current
      if (identical && current.revision === revision + 1 && current.slug === slug) {
        return {status: 'saved', draft: latest}
      }
      return {status: 'conflict', draft: latest}
    })
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'my_coach_studio_drafts_slug_key') return {status: 'slug_used'}
    return {status: 'unavailable'}
  }
}

export async function saveCoachStudioPhoto(form) {
  const actor = await requireAdminActor()
  if (!actor) return {status: 'forbidden'}

  const id = form.get('id')
  const rawRevision = form.get('revision')
  const revision = Number(rawRevision)
  const origin = form.get('origin')
  const alt = Object.fromEntries(COACH_MODULE_LOCALES.map(locale => [locale, form.get('alt.' + locale)]))
  const focusValues = [form.get('focusX'), form.get('focusY')]
  if (typeof id !== 'string' || !COACH_STUDIO_ID.test(id) || typeof rawRevision !== 'string' ||
    !/^\d+$/.test(rawRevision) || !Number.isSafeInteger(revision) || revision < 1 || revision >= 2147483647 ||
    !['fictional', 'licensed'].includes(origin) || form.get('rights') !== 'on' ||
    !Object.values(alt).every(value => typeof value === 'string' && value.trim() && value.length <= 240 && !value.includes('\0')) ||
    !focusValues.every(value => typeof value === 'string' && /^(?:100|[0-9]{1,2})$/.test(value))) {
    return {status: 'invalid_photo_fields'}
  }

  try {
    const current = await studioTransaction(actor, async db =>
      (await db.query('select revision from app_private.my_coach_studio_drafts where id=$1', [id])).rows[0])
    if (!current) return {status: 'not_found'}
    if (current.revision !== revision) return {status: 'conflict', revision: current.revision}

    const config = getAppConfig()
    try {
      await consumeRate(config, {op: 'coach-studio-photo-upload', actor: actor.id}, 10, 3600)
    } catch (error) {
      if (error?.code === 'RATE_LIMITED') return {status: 'photo_rate'}
      throw error
    }

    const focus = {x: Number(focusValues[0]) / 100, y: Number(focusValues[1]) / 100}
    let crops
    try {
      crops = await prepareCoachStudioPhoto(form.get('photo'), focus)
    } catch {
      return {status: 'invalid_photo'}
    }
    await checkPrivateMediaStorage(config)
    const storage = createPrivateStorageClient(config).storage.from(PRIVATE_MEDIA_BUCKET)
    const version = randomUUID()
    const variants = Object.fromEntries(Object.entries(crops).map(([name, bytes]) =>
      [name, {objectKey: 'my-coach-studio/' + actor.id + '/' + id + '/' + version + '/' + name + '.webp', bytes: bytes.length}]))
    const paths = Object.values(variants).map(asset => asset.objectKey)
    const writes = await Promise.allSettled(Object.entries(crops).map(([name, bytes]) =>
      storage.upload(variants[name].objectKey, bytes, {contentType: 'image/webp', upsert: false})))
    if (writes.some(write => write.status === 'rejected' || write.value.error)) {
      await storage.remove(paths).catch(() => {})
      return {status: 'unavailable'}
    }

    const media = {version, origin, alt, focus, variants,
      rightsConfirmedBy: actor.id, rightsConfirmedAt: new Date().toISOString()}
    const result = await studioTransaction(actor, async db => {
      const saved = (await db.query(`update app_private.my_coach_studio_drafts
        set revision=revision+1, media=$3::jsonb, updated_at=now() where id=$1 and revision=$2 returning ${fields}`,
      [id, revision, JSON.stringify(media)])).rows[0]
      if (saved) return {status: 'photo_saved', draft: studioEditorView(saved)}
      const latest = (await db.query('select revision from app_private.my_coach_studio_drafts where id=$1', [id])).rows[0]
      return latest ? {status: 'conflict', revision: latest.revision} : {status: 'not_found'}
    })
    if (result.status !== 'photo_saved') await storage.remove(paths).catch(() => {})
    return result
  } catch {
    // A failed response after COMMIT is ambiguous. Never delete an object that
    // the database may have adopted as the current revision's portrait.
    return {status: 'unavailable'}
  }
}

const rowForRelease = async (db, id) => (await db.query(`select ${fields}
  from app_private.my_coach_studio_drafts where id=$1 for update`, [id])).rows[0]

function releaseChecks(row) {
  const checks = inspectCoachStudioDraft(row.content)
  return {...checks, photoReady: Boolean(row.media?.version && row.media?.rightsConfirmedBy && row.media?.rightsConfirmedAt && row.media?.variants)}
}

function canRelease(checks) {
  return checks.passportComplete && checks.scoresComplete && checks.photoReady
}

function formRevision(form, name) {
  const raw = form.get(name)
  if (typeof raw !== 'string' || !/^(?:0|[1-9]\d{0,9})$/.test(raw)) return null
  const value = Number(raw)
  return value < 2147483647 ? value : null
}

export async function reviewCoachStudioDraft(form) {
  const actor = await requireAdminActor()
  if (!actor) return {status: 'forbidden'}
  const id = form.get('id')
  const revision = formRevision(form, 'revision')
  if (typeof id !== 'string' || !COACH_STUDIO_ID.test(id) || !revision) return {status: 'not_found'}
  try {
    return await studioTransaction(actor, async db => {
      const row = await rowForRelease(db, id)
      if (!row) return {status: 'not_found'}
      if (row.revision !== revision) return {status: 'conflict', revision: row.revision}
      const checks = releaseChecks(row)
      if (!canRelease(checks)) return {status: 'review_incomplete', checks}
      const approved = (await db.query(`update app_private.my_coach_studio_drafts
        set reviewed_revision=$2 where id=$1 returning ${fields}`, [id, revision])).rows[0]
      return {status: 'reviewed', draft: studioEditorView(approved)}
    })
  } catch {
    return {status: 'unavailable'}
  }
}

export async function releaseCoachStudioCard(form) {
  const actor = await requireAdminActor()
  if (!actor) return {status: 'forbidden'}
  const id = form.get('id')
  const operationId = form.get('operationId')
  const action = form.get('intent')
  const expected = formRevision(form, 'activeVersion')
  const target = action === 'publish' ? formRevision(form, 'revision') : formRevision(form, 'targetVersion')
  if (typeof id !== 'string' || !COACH_STUDIO_ID.test(id) || typeof operationId !== 'string' ||
    !COACH_STUDIO_ID.test(operationId) || !['publish', 'rollback', 'unpublish'].includes(action) ||
    expected === null || (action !== 'unpublish' && (!target || form.get('cardOnly') !== 'on'))) {
    return {status: 'invalid_release'}
  }
  if (action !== 'unpublish' && !coachStudioCardsApproved()) return {status: 'cards_held'}
  const version = action === 'unpublish' ? null : target
  try {
    return await studioTransaction(actor, async db => {
      const row = await rowForRelease(db, id)
      if (!row) return {status: 'not_found'}
      const replay = (await db.query(`select action, old_version, new_version from app_private.my_coach_studio_releases
        where operation_id=$1 and draft_id=$2`, [operationId, id])).rows[0]
      const checkReplay = studioReleaseReplayStatus(replay, action, expected, version, row.active_version)
      if (checkReplay && checkReplay !== 'released') return {status: checkReplay, revision: row.revision}
      if (version !== null && (getCoachPersona(row.slug) || COACH_MODULE_CONTENT_REGISTRY.ids.includes(row.slug))) return {status: 'slug_used'}
      const readVersion = async () => version === null ? null : (await db.query(`select revision, content, media from app_private.my_coach_studio_versions
        where draft_id=$1 and revision=$2`, [id, version])).rows[0]
      const verifyProjection = async snapshot => {
        const projected = (await db.query(`select slug, revision, name, role, description, approach, suitable, opening, quote, alt, media_version, variants
          from app_private.my_coach_studio_public_cards where slug=$1`, [row.slug])).rows[0]
        if (!studioProjectionMatches(row.slug, version, snapshot, projected)) throw Error('PUBLIC_PROJECTION_UNAVAILABLE')
      }
      if (checkReplay === 'released') {
        await verifyProjection(await readVersion())
        return {status: 'released', draft: studioEditorView(row)}
      }
      if ((row.active_version ?? 0) !== expected) return {status: 'conflict', revision: row.revision}
      if (row.active_version === version) {
        await verifyProjection(await readVersion())
        return {status: 'released', draft: studioEditorView(row)}
      }
      if (action === 'publish') {
        if (row.revision !== target || row.reviewed_revision !== target || !canRelease(releaseChecks(row)))
          return {status: 'review_required'}
        await db.query(`insert into app_private.my_coach_studio_versions (draft_id, revision, content, media)
          select id, revision, content, media from app_private.my_coach_studio_drafts where id=$1
          on conflict (draft_id, revision) do nothing`, [id])
      }
      const snapshot = await readVersion()
      if (action === 'publish' && !exactStudioVersion(snapshot, version, row)) throw Error('STUDIO_VERSION_MISMATCH')
      if (action === 'rollback' && (!snapshot || snapshot.revision !== version || !canRelease(releaseChecks(snapshot)))) return {status: 'review_required'}
      const updated = (await db.query(`update app_private.my_coach_studio_drafts
        set active_version=$2 where id=$1 returning ${fields}`, [id, version])).rows[0]
      const {rows: [entry]} = await db.query(`insert into app_private.my_coach_studio_releases
        (operation_id, draft_id, actor_id, action, old_version, new_version) values ($1,$2,$3,$4,$5,$6)
        returning action, old_version, new_version, created_at`,
      [operationId, id, actor.id, action, row.active_version, version])
      await verifyProjection(snapshot)
      return {status: 'released', draft: studioEditorView(updated), entry}
    })
  } catch {
    return {status: 'unavailable'}
  }
}
