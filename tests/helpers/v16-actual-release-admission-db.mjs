// Real canonical registry, encrypted assignment and RLS on isolated loopback PostgreSQL only.
import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {actor,adminClient,rawAs,assertIsolated} from './app-db-setup.mjs'
import {createV16CourseRepository} from '../../lib/app/personality-v16-course-repository.js'
import {v16AssignmentId} from '../../lib/app/personality-v16-assignment-id.js'
import {V16_RU_EDITIONS,V16_RU_EDITION_RELEASE,exactV16RussianDefinition,buildV16RussianRegistryEntries} from '../../lib/app/personality-v16-russian-release.mjs'
import {getDefinitionById} from '../../lib/assessments/definitions.js'
import {canonicalJSON} from '../../lib/assessments/contracts.js'
import {buildExplorerEntries} from '../../lib/assessments/test-explorer.js'
import {createDaybookJournalRepository} from '../../lib/app/daybook-journal.js'
import {scoreAssessment} from '../../lib/assessments/scoring.js'
import {v16ResumeSelection} from '../../lib/app/personality-v16-resume.mjs'
// The existing registered Russian GAD-7 predates the V14/V16 candidate seeds.
 // Restore exact registered editions only in the disposable DB, never a production write.
async function seedRegisteredV16Fixture(db){
 assertIsolated()
 const editions=V16_RU_EDITIONS.filter(e=>e.stage==='registered')
 assert.deepEqual(editions.map(e=>e.key),['gad-7'])
 for(const edition of editions){
  const d=getDefinitionById(edition.pin.id)
  assert.ok(exactV16RussianDefinition(edition,d),edition.key)
  const {contentHash,...payload}=d
  assert.equal('sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'),contentHash)
  const existing=(await db.query('select id from app.assessment_versions where id=$1 or (definition_key=$2 and definition_version=$3 and instrument_locale=$4)',[d.id,d.key,d.version,d.instrumentLocale])).rows
  assert.ok(existing.length===0||existing.length===1&&existing[0].id===d.id,'Conflicting registered fixture '+edition.key)
  if(!existing.length)await db.query('insert into app.assessment_versions(id,definition_key,definition_version,instrument_locale,translation_version,definition,questions,answer_schema,scoring_key,scoring_version,result_schema,timeframe,source_metadata,content_hash,status) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)',[d.id,d.key,d.version,d.instrumentLocale,d.translationVersion,d,JSON.stringify(d.questions),{type:'integer',minimum:d.answerScale.min,maximum:d.answerScale.max},d.scoringKey,d.scoringVersion,{version:d.resultVersion},d.timeframe,d.source,d.contentHash,'published'])
  const row=(await db.query('select definition,questions,content_hash,status from app.assessment_versions where id=$1',[d.id])).rows[0]
  assert.equal(row?.status,'published',edition.key)
  assert.equal(row.content_hash,contentHash,edition.key)
  assert.deepEqual(row.definition,d,edition.key)
  assert.deepEqual(row.questions,d.questions,edition.key)
 }
}
const testsOf=view=>view.battery.modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
export async function verifyV16ActualReleaseAdmission(config,repo){
 assertIsolated()
 const learner=actor(randomUUID(),randomUUID()),outsider=actor(randomUUID(),randomUUID())
 const candidates=V16_RU_EDITIONS.filter(e=>e.stage==='review-candidate')
 const held=V16_RU_EDITIONS.filter(e=>e.stage==='source-review-hold')
 const ready=V16_RU_EDITIONS.filter(e=>e.stage!=='source-review-hold')
 assert.equal(candidates.length,21);assert.equal(ready.length,43);assert.equal(held.length,5)
 const entries=buildExplorerEntries({locale:'en',audience:'account'})
 const registered=buildV16RussianRegistryEntries(entries,getDefinitionById,ready.map(e=>e.pin.id))
 assert.deepEqual(registered.map(e=>e.key).sort(),ready.map(e=>e.key).sort(),'Exact reviewed account-catalog admission')
 for(const key of ['brcs','phq-15']){
  const entry=entries.find(e=>e.key===key)
  assert.equal(entry?.free,true,key)
  assert.equal(entry?.guestEligible,false,key)
  assert.equal(entry?.starterEligible,false,key)
 }
 const environment={HH_SELF_DISCOVERY_V16_RU_RELEASED:'true',HH_SELF_DISCOVERY_V16_RU_APPROVED_DEFINITIONS:candidates.map(e=>e.pin.id).join(',')}
 const course=createV16CourseRepository(config,{environment})
 const db=await adminClient()
 try{
  await seedRegisteredV16Fixture(db)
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
  assert.deepEqual(view.enrollmentReadiness,{configured:48,required:43,available:43,held:5,unknown:0,ready:true},JSON.stringify(testsOf(view).filter(t=>!t.available).map(t=>({key:t.definitionKey,editions:t.editions.map(e=>({id:e.definitionId,status:e.status}))}))))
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
  const journal=createDaybookJournalRepository(config)
  // Both owner and other accounts must use the course repository, not the generic Daybook.
  await assert.rejects(journal.read(learner,assignmentId),{code:'NOT_FOUND'})
  await assert.rejects(journal.read(outsider,assignmentId),{code:'NOT_FOUND'})
  await assert.rejects(journal.list(learner,{before:assignmentId}),{code:'JOURNAL_CURSOR_UNAVAILABLE'})
  await assert.rejects(journal.analysisVoiceClock(learner,{id:assignmentId,personaId:'mira',locale:'ru',leaseId:randomUUID()},'claim'),{code:'DISCOVERY_ASSIGNMENT_READ_ONLY'})
  const ordinaryId=randomUUID(),ordinary={id:ordinaryId,operationId:randomUUID(),revision:0,text:'Synthetic ordinary note',tags:[],kind:'note',locale:'ru',timezone:'UTC',localDay:new Date().toISOString().slice(0,10),goalId:null}
  assert.equal((await journal.save(learner,ordinary)).entry.id,ordinaryId)
  assert.equal((await journal.read(learner,ordinaryId)).entry.text,ordinary.text)
  const visible=await journal.list(learner,{limit:50})
  assert.ok(visible.entries.some(e=>e.id===ordinaryId))
  assert.ok(!visible.entries.some(e=>e.id===assignmentId))
  assert.notEqual(visible.nextCursor,assignmentId)
  assert.ok(!(await journal.list(learner,{before:ordinaryId})).entries.some(e=>e.id===assignmentId))
  await assert.rejects(journal.save(learner,{...ordinary,id:assignmentId,operationId:randomUUID(),revision:1}),{code:'V16_ASSIGNMENT_READ_ONLY'})
  await assert.rejects(journal.remove(learner,{id:assignmentId,revision:1,operationId:randomUUID()}),{code:'V16_ASSIGNMENT_READ_ONLY'})
  assert.equal((await course.read(learner)).progress.find(p=>p.placementId===slot.placementId).currentRunId,retake.runId)
  assert.equal((await db.query('select payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2',[learner.id,assignmentId])).rows[0].payload_ciphertext,stored.payload_ciphertext)
 }finally{
  try{await db.query('delete from app.accounts where id=any($1::uuid[])',[[learner.id,outsider.id]]);await db.query('delete from auth.sessions where user_id=any($1::uuid[])',[[learner.id,outsider.id]]);await db.query('delete from auth.users where id=any($1::uuid[])',[[learner.id,outsider.id]])}finally{await db.end()}
 }
}
