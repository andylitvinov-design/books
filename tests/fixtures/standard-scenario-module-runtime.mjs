import assert from 'node:assert/strict'
import {standardScenarioInteraction} from '../../lib/coaching/standard-scenario-public.mjs'
import {goalTopicById,COACH_PROGRAM_SESSIONS,COACH_PROGRAM_GROUPS} from '../../lib/coaching/coach-program-topics.mjs'
import {goalCoachHref} from '../../lib/coaching/goal-entry-link.mjs'
import {coachCourseSessionBrief,normalizeCoachCourseSessionId,coachCourseLiveInstruction} from '../../lib/coaching/coach-course-journey.mjs'
import {coachCourseProtocolSchema,resolveSessionContract,coachCourseProtocolRows} from '../../lib/coaching/coach-course-protocol-schema.mjs'
import {sessionBlueprint,THEMATIC_EXPANDED_VERSION} from '../../lib/coaching/session-blueprint.mjs'
import {authoredProtocolTemplates} from '../../lib/coaching/protocol-template-seed.mjs'
const old='module_fixture_topic_v1',id='module_fixture_topic_v2',draft='module_fixture_topic_v3'
assert.equal(goalTopicById(id).id,id)
assert.equal(standardScenarioInteraction(old,'tarot-selection-v1'),null)
assert.equal(standardScenarioInteraction(draft,'tarot-selection-v1'),null)
assert.deepEqual(standardScenarioInteraction(id,'tarot-selection-v1'),{kind:'tarot-selection-v1',fieldId:id+'_field_1'})
assert.equal(goalTopicById(old).id,old)
assert.equal(goalTopicById(draft),null)
assert.equal(COACH_PROGRAM_GROUPS.find(g=>g.id==='standard-modules').sessions.length,1)
assert.ok(COACH_PROGRAM_SESSIONS.some(s=>s.id===old))
assert.equal(normalizeCoachCourseSessionId(id),id)
assert.equal(goalCoachHref('/ru/coaching/sessions?coach=mira',id),'/ru/coaching/sessions?coach=mira&goalCourse='+id)
assert.equal(goalCoachHref('/ru/coaching/sessions?coach=mira',draft),'/ru/coaching/sessions?coach=mira')
for(const locale of ['ru','en','es']){
 const contract=resolveSessionContract({entryKind:'course',courseSessionId:id,locale})
 assert.equal(contract.kind,'course-ready')
 assert.equal(contract.scenarioVersion,THEMATIC_EXPANDED_VERSION)
 assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:id,locale,scenarioVersion:null}).scenarioVersion,THEMATIC_EXPANDED_VERSION)
 assert.equal(coachCourseSessionBrief(id,locale).scenarioVersion,THEMATIC_EXPANDED_VERSION)
 assert.equal(coachCourseSessionBrief(id,locale,null).scenarioVersion,null)
 assert.equal(contract.schema.checkpoints.length,5)
 assert.equal(contract.stages.length,6)
 assert.equal(sessionBlueprint(id,locale).durationSeconds,1200)
 assert.equal(coachCourseSessionBrief(id,locale,THEMATIC_EXPANDED_VERSION).plannedSeconds,1200)
 const schema=coachCourseProtocolSchema(id,locale,{scenarioVersion:THEMATIC_EXPANDED_VERSION})
 assert.equal(schema.checkpoints.length,5)
 assert.equal(coachCourseProtocolRows(id,[],null,locale).every(row=>row.status==='not_explored'),true)
 assert.ok(coachCourseLiveInstruction(id,locale,THEMATIC_EXPANDED_VERSION).includes(schema.checkpoints[0].question))
 assert.ok(coachCourseLiveInstruction(id,locale).includes(schema.checkpoints[0].question))
 assert.ok(!coachCourseLiveInstruction(id,locale,null).includes(schema.checkpoints[0].question))
}
assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:id,resume:true,scenarioVersion:null}).kind,'course-unavailable')
assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:id,resume:true,scenarioVersion:'wrong'}).kind,'course-unavailable')
assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:draft}).kind,'course-unavailable')
const templates=authoredProtocolTemplates().filter(({template})=>[old,id,draft].includes(template.sessionId))
assert.equal(templates.length,2)
assert.ok(templates.every(({current,template})=>current&&template.fields.length===5&&template.durationSeconds===1200&&template.schemaVersion===THEMATIC_EXPANDED_VERSION))
// Exercise the actual authored template projection, not only a bare schema.
for(const {template} of templates)for(const locale of ['ru','en','es']){
 const courseSessionId=template.sessionId
 const fresh=resolveSessionContract({entryKind:'course',courseSessionId,locale,scenarioVersion:null,template})
 assert.equal(fresh.kind,'course-ready')
 assert.equal(fresh.scenarioVersion,THEMATIC_EXPANDED_VERSION)
 const resumed=resolveSessionContract({entryKind:'course',courseSessionId,locale,resume:true,scenarioVersion:fresh.scenarioVersion,template})
 assert.equal(resumed.kind,'course-ready')
 assert.deepEqual(resumed.schema.checkpoints,fresh.schema.checkpoints)
 for(const scenarioVersion of [undefined,null,'wrong'])assert.equal(resolveSessionContract({entryKind:'course',courseSessionId,locale,resume:true,scenarioVersion,template}).kind,'course-unavailable')
 assert.ok(coachCourseLiveInstruction(courseSessionId,locale,undefined,undefined,template).includes(fresh.schema.checkpoints[0].question))
}
console.log('STANDARD_SCENARIO_RUNTIME_OK')
