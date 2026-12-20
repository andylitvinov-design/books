'use server'

import {requireAdminActor} from '@/lib/prescriptions/admin'
import {transaction} from '@/lib/app/database'
import {getAppConfig} from '@/lib/app/config'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '@/lib/coaching/scenario-modules/runtime-index.mjs'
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
