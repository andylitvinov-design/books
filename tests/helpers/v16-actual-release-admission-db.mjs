// Real canonical registry, encrypted assignment and RLS on isolated loopback PostgreSQL only.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {actor,adminClient,rawAs,assertIsolated} from './app-db-setup.mjs'
import {createV16CourseRepository} from '../../lib/app/personality-v16-course-repository.js'
import {v16AssignmentId} from '../../lib/app/personality-v16-assignment-id.js'
import {V16_RU_EDITIONS,V16_RU_EDITION_RELEASE} from '../../lib/app/personality-v16-russian-release.mjs'
import {getDefinitionById} from '../../lib/assessments/definitions.js'
import {createDaybookJournalRepository} from '../../lib/app/daybook-journal.js'
import {scoreAssessment} from '../../lib/assessments/scoring.js'
import {v16ResumeSelection} from '../../lib/app/personality-v16-resume.mjs'
const testsOf=view=>view.battery.modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
export async function verifyV16ActualReleaseAdmission(config,repo){
 assertIsolated()
 const learner=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const candidates=V16_RU_EDITIONS.filter(e=>e.stage==='review-candidate')
 const held=V16_RU_EDITIONS.filter(e=>e.stage==='source-review-hold')
 const ready=V16_RU_EDITIONS.filter(e=>e.stage!=='source-review-hold')
 assert.equal(candidates.length,21);assert.equal(ready.length,43);assert.equal(held.length,5)
 const environment={HH_SELF_DISCOVERY_V16_RU_RELEASED:'true',HH_SELF_DISCOVERY_V16_RU_APPROVED_DEFINITIONS:candidates.map(e=>e.pin.id).join(',')}
 const course=createV16CourseRepository(config,{environment})
 const db=await adminClient()
 try{
  for(const who of [learner,outsider]){
   await db.query('insert into auth.users(id,email) values($1,$2)',[who.id,who.id+'@example.invalid'])
   await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[who.claims.session_id,who.id])
   await repo.ensureAccount(who)
   await repo.onboarding(who,{adult:true,necessary:true,marketing:false,displayName:'Synthetic V16',uiLocale:'ru',timezone:'UTC',goal:'explore'})
  }
  await assert.rejects(createV16CourseRepository(config,{environment:{}}).read(learner),{code:'V16_NOT_RELEASED'})
  await assert.rejects(createV16CourseRepository(config,{environment:{...environment,HH_SELF_DISCOVERY_V16_RU_APPROVED_DEFINITIONS:held[0].pin.id}}).read(learner),{code:'V16_NOT_RELEASED'})
  const view=await course.read(learner)
  assert.equal(view.enrolled,false)
  assert.equal(view.assignment.catalogRelease,V16_RU_EDITION_RELEASE)
  assert.deepEqual(view.enrollmentReadiness,{configured:48,required:43,available:43,held:5,unknown:0,ready:true})
  assert.equal(view.battery.totals.questions,398)
  assert.equal(view.battery.modules.length,4)
  const lessons=view.battery.modules.flatMap(m=>m.lessons),tests=testsOf(view)
  assert.equal(lessons.length,16);assert.equal(tests.length,48)
  for(const edition of ready){
   const placement=tests.find(t=>t.definitionKey===edition.key)
   assert.ok(placement?.requestedLanguageAvailable,edition.key)
   assert.equal(placement.preferredEditionId,edition.pin.id,edition.key)
   assert.ok(placement.editions.every(e=>e.locale==='ru'),edition.key)
   const row=(await db.query('select definition,questions,content_hash,status from app.assessment_versions where id=$1',[edition.pin.id])).rows[0]
   const definition=getDefinitionById(edition.pin.id)
   assert.equal(row.status,'published',edition.key)
   assert.equal(row.content_hash,edition.pin.contentHash,edition.key)
   assert.deepEqual(row.definition,definition,edition.key)
   assert.deepEqual(row.questions,definition.questions,edition.key)
  }
  for(const edition of held){
   const placement=tests.find(t=>t.definitionKey===edition.key)
   assert.equal(placement.available,false,edition.key)
   assert.equal(placement.preferredEditionId,null,edition.key)
  }
  const phq=tests.find(t=>t.definitionKey==='phq-9')
  assert.ok(phq.editions.some(e=>e.status==='available'&&e.managedSafety===true&&e.requiresExplicitOptIn===true))
  const expectedRevision=view.assignment.revision.number
  const consent={action:'enroll',expectedRevision,consent:true,acceptUnavailable:true}
  await assert.rejects(course.command(learner,{...consent,consent:false}),{code:'COURSE_CONSENT_REQUIRED'})
  await assert.rejects(course.command(learner,{...consent,acceptUnavailable:false}),{code:'V16_NOT_RELEASED'})
  const enrolled=await course.command(learner,consent)
  assert.equal(enrolled.enrolled,true);assert.equal(enrolled.progress.length,48)
  assert.ok(enrolled.progress.every(p=>p.currentRunId===null&&p.linkedResult===null))
  const source=candidates.find(e=>e.key==='ipip-via-r-capacity-for-love-4')
  assert.ok(source)
  const slot=testsOf(enrolled).find(t=>t.definitionKey===source.key)
  const lesson=lessons.find(l=>l.tests.some(t=>t.placementId===slot.placementId))
  const definition=getDefinitionById(source.pin.id)
  const command={action:'launch',assignedRevision:expectedRevision,catalogRelease:V16_RU_EDITION_RELEASE,lessonId:lesson.id,placementId:slot.placementId,definitionId:source.pin.id,operationId:randomUUID(),consent:true}
  await assert.rejects(repo.startRun(learner,{definitionKey:definition.key,definitionVersion:definition.version,instrumentLocale:'ru',operationId:randomUUID()}),{code:'TEST_UNAVAILABLE'})
  await assert.rejects(course.command(outsider,command),{code:'V16_ASSIGNMENT_REQUIRED'})
  const denied=tests.find(t=>t.definitionKey===held[0].key)
  const deniedLesson=lessons.find(l=>l.tests.some(t=>t.placementId===denied.placementId))
  await assert.rejects(course.command(learner,{...command,lessonId:deniedLesson.id,placementId:denied.placementId,definitionId:held[0].pin.id}),{code:'V16_TEST_UNAVAILABLE'})
  const run=await course.command(learner,command)
  assert.equal(run.definitionId,definition.id);assert.equal(run.completed,false)
  assert.equal((await course.command(learner,command)).runId,run.runId)
  const interrupted=await course.read(learner)
  assert.equal(interrupted.progress.find(p=>p.placementId===slot.placementId).currentRunId,run.runId)
  assert.deepEqual(v16ResumeSelection(interrupted),{lesson:lesson.number,placementId:slot.placementId})
  const original=await repo.getRun(learner,run.runId)
  assert.equal(original.instrumentLocale,'ru');assert.equal(original.contentHash,source.pin.contentHash)
  await assert.rejects(repo.getRun(outsider,run.runId),{code:'NOT_FOUND'})
  const answers=Object.fromEntries(definition.questions.map((q,i)=>[q.id,i%2?(q.max??definition.answerScale.max):(q.min??definition.answerScale.min)]))
  const saved=await repo.saveRun(learner,run.runId,{answers,context:{},progress:definition.questions.length,expectedRevision:original.revision,operationId:randomUUID()})
  const result=await repo.submitRun(learner,run.runId,{expectedRevision:saved.revision})
  assert.deepEqual(result.dimensions,scoreAssessment(definition,answers).dimensions)
  const completed=(await course.read(learner)).progress.find(p=>p.placementId===slot.placementId)
  assert.equal(completed.currentRunId,null);assert.equal(completed.linkedResult.id,result.id)
  assert.equal(completed.linkedResult.instrumentLocale,'ru')
  const retake=await course.command(learner,{...command,operationId:randomUUID()})
  assert.notEqual(retake.runId,run.runId)
  const retakeView=await course.read(learner)
  const during=retakeView.progress.find(p=>p.placementId===slot.placementId)
  assert.equal(during.currentRunId,retake.runId);assert.equal(during.linkedResult.id,result.id)
  assert.deepEqual(v16ResumeSelection(retakeView),{lesson:lesson.number,placementId:slot.placementId})
  await course.command(learner,command)
  assert.equal((await course.read(learner)).progress.find(p=>p.placementId===slot.placementId).currentRunId,retake.runId)
  assert.equal((await course.read(outsider)).enrolled,false)
  const assignmentId=v16AssignmentId(learner.id)
  const stored=(await db.query('select payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2',[learner.id,assignmentId])).rows[0]
  assert.ok(stored);assert.ok(!stored.payload_ciphertext.includes(source.key));assert.ok(!stored.payload_ciphertext.includes('answers'))
  assert.equal((await rawAs(outsider,'hh_app_backend',d=>d.query('select id from app_private.daybook_entries where id=$1',[assignmentId]))).rowCount,0)
  await assert.rejects(createDaybookJournalRepository(config).read(learner,assignmentId))
 }finally{
  try{await db.query('delete from app.accounts where id=any($1::uuid[])',[[learner.id,outsider.id]]);await db.query('delete from auth.sessions where user_id=any($1::uuid[])',[[learner.id,outsider.id]]);await db.query('delete from auth.users where id=any($1::uuid[])',[[learner.id,outsider.id]])}finally{await db.end()}
 }
}
