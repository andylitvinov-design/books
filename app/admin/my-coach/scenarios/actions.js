'use server'

import {requireAdminActor} from '@/lib/prescriptions/admin'
import {transaction} from '@/lib/app/database'
import {getAppConfig} from '@/lib/app/config'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '@/lib/coaching/scenario-modules/runtime-index.mjs'
import {COACH_STUDIO_ID} from '@/lib/coaching/coach-studio-draft.mjs'
import {inspectStudioScenarioRelease} from '@/lib/coaching/studio-scenario-release-readiness.mjs'
import {checkStudioSource} from '@/lib/coaching/studio-standard-draft.mjs'

async function access(callback) {
  const actor = await requireAdminActor()
  if (!actor) return {error:'Требуется вход администратора.'}
  try {
    return await transaction(getAppConfig(),actor,async db => {
      await db.query("select set_config('hh.my_coach_studio_access','verified_admin',true)")
      return callback(db,actor.id)
    })
  } catch {
    return {error:'Нет подтверждения от базы. Проверьте сохранённую версию в новой вкладке.'}
  }
}

export async function saveSource(id,revision,source) {
  return access(async (db,owner) => {
    if (typeof id!=='string'|| !/^[a-f0-9-]{36}$/.test(id) || !Number.isSafeInteger(revision) || revision<0)
      return {error:'Неверная версия.'}
    try { checkStudioSource(source,rows) } catch { return {error:'Проверьте поля и номер версии.'} }
    const result = revision===0
      ? await db.query(`insert into app_private.my_coach_scenario_sources(owner_id,id,source)
          values ($1,$2,$3::jsonb) on conflict do nothing returning revision`,[owner,id,JSON.stringify(source)])
      : await db.query(`update app_private.my_coach_scenario_sources set source=$3::jsonb,
          revision=revision+1,updated_at=now() where owner_id=$1 and id=$2 and revision=$4 returning revision`,
          [owner,id,JSON.stringify(source),revision])
    return result.rows[0] ?? {error:'Версия изменилась. Скачайте свою копию перед обновлением.'}
  })
}

export async function listSources() {
  return access(async (db,owner) => ({drafts:(await db.query(
    'select id,revision,source from app_private.my_coach_scenario_sources where owner_id=$1 order by updated_at desc',
    [owner])).rows}))
}

export async function checkScenarioRelease(selection) {
  const {id, revision, coachId, coachRevision, locale} = selection ?? {}
  if (![id, coachId].every(value => typeof value === 'string' && COACH_STUDIO_ID.test(value)) ||
    ![revision, coachRevision].every(value => Number.isSafeInteger(value) && value > 0 && value < 2147483647) ||
    !['ru','en','es'].includes(locale)) return {status:'invalid_request'}
  return access(async (db, owner) => {
    const row = (await db.query(`select scenario.source, scenario.revision,
      coach.slug, coach.revision as coach_revision, coach.content, coach.media, coach.active_version
      from app_private.my_coach_scenario_sources scenario
      join app_private.my_coach_studio_drafts coach on coach.owner_id=scenario.owner_id and coach.id=$2
      where scenario.id=$1 and scenario.owner_id=$3`, [id, coachId, owner])).rows[0]
    return inspectStudioScenarioRelease({
      saved:row, revision, locale, coachRevision, sourceRows:rows,
      coach:row && {...row, revision:row.coach_revision},
      readProtocol:async sessionId => (await db.query(`select head.version, template.payload
        from app_private.protocol_template_heads head
        left join app_private.protocol_templates template using (session_id, release_id, version)
        where head.session_id=$1 and head.release_id=''`, [sessionId])).rows[0],
    })
  })
}
