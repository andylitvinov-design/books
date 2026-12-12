import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileStandardScenario,projectStandardScenarios} from '../lib/coaching/standard-scenario-contract.mjs'
import {standardScenarioTopic,STANDARD_SCENARIO_GROUP} from '../lib/coaching/standard-scenario-public.mjs'
import {coachCourseSessionBrief,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
import {resolveSessionContract,coachCourseProtocolRows} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {sessionBlueprint,THEMATIC_EXPANDED_VERSION} from '../lib/coaching/session-blueprint.mjs'
import {TAROT_SESSION_ID,TAROT_SELECTION_FIELD_ID} from '../lib/coaching/coach-tarot-session-id.mjs'
const source=JSON.parse(readFileSync(new URL('../lib/coaching/scenario-modules/tarot_session-v1.json',import.meta.url),'utf8'))
const template=JSON.parse(readFileSync(new URL('../docs/coaching/tarot-session-v1.template.json',import.meta.url),'utf8'))
test('Tarot is an exact published standard module using the existing 20-minute protocol',()=>{
 const compiled=compileStandardScenario(source)
 assert.equal(compiled.id,TAROT_SESSION_ID)
 assert.equal(compiled.stages.length,6)
 assert.equal(compiled.stages.at(-1).end,20)
 assert.equal(projectStandardScenarios([compiled]).runtime[0].id,TAROT_SESSION_ID)
 assert.ok(STANDARD_SCENARIO_GROUP.sessions.some(s=>s.id===TAROT_SESSION_ID))
 assert.equal(standardScenarioTopic(TAROT_SESSION_ID).title.ru,'Таро-сессия')
 assert.deepEqual(authoredProtocolTemplates().find(({template:t})=>t.sessionId===TAROT_SESSION_ID&&t.releaseId==='')?.template,template)
 for(const locale of ['ru','en','es']){
  const contract=resolveSessionContract({entryKind:'course',courseSessionId:TAROT_SESSION_ID,locale,template})
  assert.equal(contract.kind,'course-ready')
  assert.equal(contract.scenarioVersion,THEMATIC_EXPANDED_VERSION)
  assert.equal(sessionBlueprint(TAROT_SESSION_ID,locale).durationSeconds,1200)
  assert.equal(coachCourseSessionBrief(TAROT_SESSION_ID,locale).plannedSeconds,1200)
  assert.equal(contract.schema.checkpoints.length,10)
  const field=contract.schema.checkpoints.find(f=>f.id===TAROT_SELECTION_FIELD_ID)
  assert.ok(field)
  assert.ok(coachCourseLiveInstruction(TAROT_SESSION_ID,locale,undefined,undefined,template).includes(field.question))
  assert.ok(coachCourseProtocolRows(TAROT_SESSION_ID,[],null,locale,{template}).every(row=>row.status==='not_explored'))
  assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:TAROT_SESSION_ID,locale,resume:true,scenarioVersion:null,template}).kind,'course-unavailable')
 }
})
