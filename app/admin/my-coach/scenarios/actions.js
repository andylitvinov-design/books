'use server'

import {randomUUID} from 'node:crypto'
import {canonicalJSON} from '@/lib/assessments/contracts.js'
import {prepareStudioCourseImport} from '@/lib/coaching/studio-course-import.mjs'
import {requireAdminActor} from '@/lib/prescriptions/admin'
import {transaction} from '@/lib/app/database'
import {getAppConfig} from '@/lib/app/config'
import {STANDARD_SCENARIO_RUNTIME_ROWS as rows} from '@/lib/coaching/scenario-modules/runtime-index.mjs'
import {COACH_STUDIO_ID} from '@/lib/coaching/coach-studio-draft.mjs'
import {compileStandardProgram} from '@/lib/coaching/standard-scenario-contract.mjs'
import {inspectStudioScenarioRelease} from '@/lib/coaching/studio-scenario-release-readiness.mjs'
import {checkStudioSource,checkStudioCourseDraft} from '@/lib/app/studio-validated-source.mjs'
import {studioSource} from '@/lib/coaching/studio-standard-draft.mjs'
import {STUDIO_COURSE_KIND,normalizeStudioCourse,assertStudioCourseScenarios,prepareStudioCourseProgram} from '@/lib/coaching/studio-course-draft.mjs'
import {readStudioScenarioAdminHistoryInTransaction} from '@/lib/app/studio-dynamic-scenario-release-core.mjs'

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

// A lost response can leave an exact save committed. A retry may recover
// only its own immediately-next revision and identical stored payload; never
// overwrite a newer edit or reinterpret a course row as a scenario.
async function exactStudioSaveReceipt(db,owner,id,revision,source,course){
  const condition=course?"source->>'kind'=$5":"(source->>'kind') is distinct from $5"
  const result=await db.query("select revision from app_private.my_coach_scenario_sources where owner_id=$1 and id=$2 and source=$3::jsonb and revision=$4 and "+condition,
    [owner,id,JSON.stringify(source),revision+1,STUDIO_COURSE_KIND])
  return result.rows[0]??null
}

export async function saveSource(id,revision,source) {
  return access(async (db,owner) => {
    if (typeof id!=='string'|| !COACH_STUDIO_ID.test(id) || !Number.isSafeInteger(revision) || revision<0 || revision>=2147483647)
      return {error:'Неверная версия.'}
    try { checkStudioSource(source,rows) } catch { return {error:'Проверьте поля и номер версии.'} }
    const result = revision===0
      ? await db.query(`insert into app_private.my_coach_scenario_sources(owner_id,id,source)
          values ($1,$2,$3::jsonb) on conflict do nothing returning revision`,[owner,id,JSON.stringify(source)])
      : await db.query(`update app_private.my_coach_scenario_sources set source=$3::jsonb,
          revision=revision+1,updated_at=now() where owner_id=$1 and id=$2 and revision=$4 and (source->>'kind') is distinct from $5 returning revision`,
          [owner,id,JSON.stringify(source),revision,STUDIO_COURSE_KIND])
    return result.rows[0] ?? await exactStudioSaveReceipt(db,owner,id,revision,source,false) ?? {error:'Версия изменилась. Скачайте свою копию перед обновлением.'}
  })
}

export async function listSources() {
  return access(async (db,owner) => ({drafts:(await db.query(
    "select id,revision,source from app_private.my_coach_scenario_sources where owner_id=$1 and (source->>'kind') is distinct from $2 order by updated_at desc",
    [owner,STUDIO_COURSE_KIND])).rows}))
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
      where scenario.id=$1 and scenario.owner_id=$3 and (scenario.source->>'kind') is distinct from $4`, [id, coachId, owner, STUDIO_COURSE_KIND])).rows[0]
    return inspectStudioScenarioRelease({
      saved:row, revision, locale, coachRevision, sourceRows:rows, sourceId:id,
      readDynamic:process.env.HH_STUDIO_DYNAMIC_SCENARIO_ENABLED==='true'
        ? ()=>readStudioScenarioAdminHistoryInTransaction(db,{id:owner},{sourceId:id,revision}) : undefined,
      coach:row && {...row, revision:row.coach_revision},
      readProtocol:async sessionId => (await db.query(`select head.version, template.payload
        from app_private.protocol_template_heads head
        left join app_private.protocol_templates template using (session_id, release_id, version)
        where head.session_id=$1 and head.release_id=''`, [sessionId])).rows[0],
    })
  })
}


export async function listStudioCourses(){
  return access(async (db,owner)=>{
    const {rows:courses}=await db.query(
      "select id,revision,source from app_private.my_coach_scenario_sources where owner_id=$1 and source->>'kind'=$2 order by updated_at desc",
      [owner,STUDIO_COURSE_KIND])
    return {courses}
  })
}

export async function saveStudioCourse(id,revision,draft){
  if(typeof id!=='string'||!COACH_STUDIO_ID.test(id)||!Number.isSafeInteger(revision)||revision<0||revision>=2147483647)
    return {error:'Неверная ревизия курса.'}
  let source
  try{
    source=normalizeStudioCourse(draft)
    checkStudioCourseDraft(source)
  }catch{return {error:'Укажите название и код курса и проверьте список сценариев.'}}
  return access(async(db,owner)=>{
    const draftIds=source.scenarios.filter(item=>item.kind==='draft').map(item=>item.id)
    const selected=draftIds.length?(await db.query(
      "select id,revision,source from app_private.my_coach_scenario_sources where owner_id=$1 and id=any($2::uuid[]) and (source->>'kind') is distinct from $3 for share",
      [owner,draftIds,STUDIO_COURSE_KIND])).rows:[]
    try{assertStudioCourseScenarios(source,rows,selected)}catch{
      // Recover a previously committed exact draft even if a pinned scenario
      // has since changed. A new write still requires every current pin.
      return await exactStudioSaveReceipt(db,owner,id,revision,source,true) ?? {error:'Один из сценариев изменился. Откройте актуальную ревизию и выберите её заново.'}
    }
    // A legacy pinned lesson can be owner-scoped and current, yet fail the
    // shared schema. Reject new writes before creating an unusable course.
    // An exact lost-response receipt proves only an already committed write.
    try{checkStudioCourseDraft(source,selected)}catch{
      return await exactStudioSaveReceipt(db,owner,id,revision,source,true) ?? {error:'Проверьте поля выбранных сценариев и сохраните исправленные версии.'}
    }
    const values=[owner,id,JSON.stringify(source)]
    const result=revision===0
      ? await db.query("insert into app_private.my_coach_scenario_sources(owner_id,id,source) values ($1,$2,$3::jsonb) on conflict do nothing returning revision",values)
      : await db.query("update app_private.my_coach_scenario_sources set source=$3::jsonb,revision=revision+1,updated_at=now() where owner_id=$1 and id=$2 and revision=$4 and source->>'kind'=$5 returning revision",[...values,revision,STUDIO_COURSE_KIND])
    return result.rows[0]??await exactStudioSaveReceipt(db,owner,id,revision,source,true)??{error:'Версия курса изменилась. Ваша копия не перезаписана.'}
  })
}

export async function importStudioCourse(raw){return importCourseDraft(raw)}

async function importCourseDraft(raw,pricing){
  return access(async(db,owner)=>{
    let batch
    try{
      batch=prepareStudioCourseImport(raw,rows,randomUUID,{pricing})
      checkStudioCourseDraft(batch.course.source,batch.drafts)
    }catch{return {error:'Нужен корректный непубличный JSON курса. Проверьте версию, тексты RU/EN/ES и код курса.'}}
    const {course,drafts}=batch
    // Serialize matching imports for this owner. Refuse overlap rather than overwrite a draft.
    await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[owner+':studio-course:'+course.source.slug])
    const slugs=[course,...drafts].map(row=>row.source.slug)
    const existing=await db.query(
      "select 1 from app_private.my_coach_scenario_sources where owner_id=$1 and source->>'slug'=any($2::text[]) limit 1",
      [owner,slugs])
    if(existing.rows.length)return {error:'Курс или один из его сценариев уже сохранён. Импорт не перезаписал данные.'}
    const payload=[...drafts,course].map(row=>({id:row.id,source:row.source}))
    const result=await db.query("insert into app_private.my_coach_scenario_sources(owner_id,id,source) select $1,b.id,b.source from jsonb_to_recordset($2::jsonb) as b(id uuid,source jsonb) returning id,revision,source",
      [owner,JSON.stringify(payload)])
    const received=new Map(result.rows.map(row=>[row.id,row]))
    if(result.rows.length!==payload.length||received.size!==payload.length||payload.some(item=>{
      const row=received.get(item.id)
      return !row||row.revision!==1||canonicalJSON(row.source)!==canonicalJSON(item.source)
    }))
      throw Error('COURSE_IMPORT_INCOMPLETE')
    return {course,options:drafts.map(row=>({kind:'draft',id:row.id,revision:row.revision,title:row.source.title.ru}))}
  })
}

export async function checkStudioCourseProgram(id,revision){
  if(typeof id!=='string'||!COACH_STUDIO_ID.test(id)||!Number.isSafeInteger(revision)||revision<1||revision>=2147483647)
    return {error:'Для проверки сохраните черновик курса.'}
  return access(async(db,owner)=>{
    const saved=(await db.query("select revision,source from app_private.my_coach_scenario_sources where owner_id=$1 and id=$2 and source->>'kind'=$3",
      [owner,id,STUDIO_COURSE_KIND])).rows[0]
    if(saved?.revision!==revision)return {error:'Откройте актуальную ревизию курса.'}
    let course
    try{course=normalizeStudioCourse(saved.source)}catch{return {error:'Не удалось прочитать черновик.'}}
    const ids=course.scenarios.filter(row=>row.kind==='draft').map(row=>row.id)
    const scenarios=ids.length?(await db.query("select id,revision,source from app_private.my_coach_scenario_sources where owner_id=$1 and id=any($2::uuid[]) and (source->>'kind') is distinct from $3",
      [owner,ids,STUDIO_COURSE_KIND])).rows:[]
    try{
      checkStudioCourseDraft(course,scenarios)
      return prepareStudioCourseProgram(course,rows,scenarios,studioSource,compileStandardProgram)
    }
    catch(error){
      const status={COURSE_EMPTY:'Добавьте хотя бы один сценарий.',COURSE_PROGRAM_SLUG:'Для выпуска код курса должен быть не длиннее 20 символов.',
        COURSE_SCENARIO_CHANGED:'Один из сценариев изменился. Обновите его редакцию в курсе.',COURSE_PROGRAM_EXISTS:'Этот код курса уже используется в опубликованной программе.'}
      return {error:status[error.message]??'Проверьте названия, описания и поля курса и сценариев на RU, EN и ES.'}
    }
  })
}

