import test from 'node:test'
import assert from 'node:assert/strict'
import * as protocols from '../lib/coaching/coach-course-protocol-schema.mjs'
import {CLARITY_DIALOGUE_RELEASE_IDS,resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
import {clarityReleaseScenario} from '../lib/coaching/clarity-scenario-releases-content.mjs'
import {COACH_PROGRAM_SESSIONS} from '../lib/coaching/coach-program-topics.mjs'
import {COACH_COURSE_SESSIONS} from '../lib/coaching/coach-course-journey.mjs'
import {sessionBlueprint,thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {acquaintanceScenario} from '../lib/coaching/coach-acquaintance.mjs'

const course = (courseSessionId, options) =>
  protocols.resolveSessionContract({entryKind:'course',courseSessionId,...options})

test('Clarity fresh entry resolves the authored schema and stage order in each locale', () => {
  for (const day of [1,2,3]) {
    const id = 'clarity_day_'+day
    const release = resolveClarityDialogueRelease(id)
    for (const locale of ['en','ru','es']) {
      const scenario = clarityReleaseScenario(id, release.id, locale)
      const contract = course(id,{locale})
      assert.equal(contract.kind,'course-ready',id)
      assert.equal(contract.scenarioVersion,scenario.version)
      assert.equal(contract.dialogueRelease,release.id)
      assert.equal(contract.schema.source,scenario.version)
      assert.deepEqual(contract.schema.checkpoints.map(row=>[row.id,row.progressStage]),
        scenario.fields.filter(row=>row.stage!=='contact').map(row=>[row.id,row.progressStage]))
      assert.deepEqual(contract.stages.map(row=>row.id),scenario.stages.map(row=>row.id))
    }
  }
})

test('Clarity resume preserves a historical release and rejects incompatible tuples', () => {
  const id = 'clarity_day_1'
  const active = resolveClarityDialogueRelease(id)
  for (const dialogueRelease of CLARITY_DIALOGUE_RELEASE_IDS) {
    const release = resolveClarityDialogueRelease(id,dialogueRelease)
    if (!release) continue
    const pinned = {resume:true,scenarioVersion:release.scenarioVersion,dialogueRelease}
    assert.equal(course(id,pinned).dialogueRelease,dialogueRelease)
    assert.equal(course(id,pinned).schema.source,release.scenarioVersion)
    assert.equal(course(id,{...pinned,scenarioVersion:'stale'}).kind,'course-unavailable')
  }
  assert.equal(course(id,{resume:true}).kind,'course-unavailable')
  assert.equal(course(id,{resume:true,scenarioVersion:null,dialogueRelease:active.id}).kind,'course-unavailable')
  assert.equal(course(id,{resume:true,scenarioVersion:active.scenarioVersion,dialogueRelease:'wrong'}).kind,'course-unavailable')
})

test('Goal topics and Journey sessions keep the authored fields and stages in each locale', () => {
  const launchable=[...COACH_PROGRAM_SESSIONS.filter(topic=>topic.programId==='goal'),...COACH_COURSE_SESSIONS]
  assert.equal(launchable.length,16)
  for (const {id} of launchable) {
    for (const locale of ['en','ru','es']) {
      const scenarioVersion = thematicScenarioVersion(id)
      const expected = sessionBlueprint(id,locale,{expanded:!!scenarioVersion})
      const contract = course(id,{locale})
      assert.equal(contract.kind,'course-ready',id)
      assert.equal(contract.scenarioVersion,scenarioVersion)
      assert.deepEqual(contract.stages.map(row=>row.id),expected.stages.map(row=>row.id))
      assert.deepEqual(new Map(contract.schema.checkpoints.map(row=>[row.id,row.progressStage])),
        new Map(expected.stages.flatMap(stage=>stage.fields.map(field=>[field,stage.id]))))
    }
  }
})

test('invalid structured entries stay unavailable and explicit non-course entries retain their kind', () => {
  assert.equal(course(undefined).kind,'course-unavailable')
  assert.equal(course('missing').kind,'course-unavailable')
  assert.equal(course('goal_result',{dialogueRelease:resolveClarityDialogueRelease('clarity_day_1').id}).kind,'course-unavailable')
  for (const entryKind of ['free-method','profile','acquaintance']) {
    assert.equal(protocols.resolveSessionContract({entryKind}).kind,entryKind)
  }
})

test('acquaintance resolves its localized scenario and timebox without a course accounting ID', () => {
  for (const locale of ['en','ru','es']) {
    const scenario=acquaintanceScenario(locale)
    const contract=protocols.resolveSessionContract({entryKind:'acquaintance',courseSessionId:scenario.id,locale})
    assert.deepEqual(contract,{
      kind:'acquaintance',courseSessionId:null,scenarioId:scenario.id,
      scenarioVersion:scenario.version,targetSeconds:180,closeSeconds:145,
      title:scenario.title,stages:scenario.stages,
    })
  }
  const foreign=protocols.resolveSessionContract({entryKind:'acquaintance',courseSessionId:'clarity_day_1'})
  assert.equal(foreign.kind,'acquaintance-unavailable')
  assert.equal(course('acquaintance').kind,'course-unavailable')
})

test('Clarity Results and Daybook keep the pinned schema with empty or foreign review', async () => {
  const {clarityCourseResult}=await import('../lib/coaching/clarity-course-results.mjs')
  const {claritySessionProtocol}=await import('../lib/coaching/clarity-course-protocol.mjs')
  const id='clarity_day_1'
  const contract=course(id)
  const empty={
    id:'synthetic-report',courseSessionId:id,courseScenarioVersion:contract.scenarioVersion,
    dialogueRelease:contract.dialogueRelease,provenance:'client_reviewed_dialogue',
    personaId:'mira',turns:[],savedAt:'2026-11-29T00:00:00.000Z'
  }
  for (const courseFieldReview of [null,{courseSessionId:'clarity_day_2',version:'foreign',events:[]}]) {
    const protocol={...empty,courseFieldReview}
    for (const projection of [clarityCourseResult(protocol),claritySessionProtocol(protocol,1)]) {
      assert.equal(projection.courseSessionId,id)
      assert.equal(projection.scenarioVersion,contract.scenarioVersion)
      assert.equal(projection.dialogueRelease,contract.dialogueRelease)
      assert.deepEqual(projection.rows.map(row=>row.id),contract.schema.checkpoints.map(row=>row.id))
      assert.ok(projection.rows.every(row=>row.status==='not_explored'))
    }
  }
})

test('profile-like opening evidence cannot start a profile branch on a structured entry', async () => {
  const {coachOpeningTurn}=await import('../lib/coaching/coach-opening-entry.mjs')
  const input={locale:'en',openingHistory:['Yes','Maya','New','I want to explore my personal profile','I feel calm','Yes'],message:'5'}
  const profile=coachOpeningTurn({...input,courseSessionId:'introductory'})
  assert.match(profile?.stage??'',/^profile/)
  for(const id of ['clarity_day_1','goal_result','life_direction']){
    assert.equal(coachOpeningTurn({...input,courseSessionId:id}),null)
  }
})

test('Director only recognizes an authored question within a compatible session contract', () => {
  for (const locale of ['en','ru','es']) {
    const id = 'goal_result'
    const contract = course(id,{locale})
    const {question} = contract.schema.checkpoints.find(row=>!row.requiresConsent&&!row.requiresSeparateReview&&row.kind!=='review')
    assert.equal(protocols.coachCourseIndependentQuestion(id,locale,question,contract.scenarioVersion),true)
    const foreignRelease = resolveClarityDialogueRelease('clarity_day_1').id
    assert.equal(protocols.coachCourseIndependentQuestion(id,locale,question,contract.scenarioVersion,foreignRelease),false)
  }
})
