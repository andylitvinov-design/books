import test from 'node:test'
import assert from 'node:assert/strict'
import {createDiscoveryAssignment,validateDiscoveryAssignment,completeDiscoveryActivity,linkDiscoveryRun,projectDiscoveryProgress} from '../lib/app/discovery-course-state.mjs'
import {compileDiscoveryCourse} from '../lib/app/discovery-course-registry.mjs'
import {discoveryAssignmentId,discoveryAssignmentIds,isDiscoveryAssignmentEntry,DISCOVERY_ASSIGNMENT_TAG} from '../lib/app/discovery-course-assignment-id.js'
import {discoveryInlineRunMatches} from '../lib/app/personality-v16-inline-runner.mjs'
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',runId='33333333-3333-4333-8333-333333333333',resultId='44444444-4444-4444-8444-444444444444',nextRun='55555555-5555-4555-8555-555555555555'
const id='business-efficiency'
const course=compileDiscoveryCourse(id),assessment=course.active.find(p=>p.method.kind==='assessment'&&p.method.pins.some(pin=>pin.locale==='ru')),practice=course.active.find(p=>p.method.kind!=='assessment'),pin=assessment.method.pins.find(p=>p.locale==='ru')
function result(changes={}){return {id:resultId,accountId:owner,runId,runStatus:'completed',sourceVersionId:pin.id,definitionId:pin.id,definitionKey:assessment.key,definitionVersion:pin.version,instrumentLocale:pin.locale,translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash,measurementAt:'2026-12-10T12:00:00Z',...changes}}
function get(state,rows=[],results=[],verify=()=>true){return projectDiscoveryProgress(state,rows,results,verify).find(p=>p.placementId===assessment.id)}
test('owner-scoped records, exact release and stable course identity',()=>{
 const s=createDiscoveryAssignment(owner,id,'ru')
 assert.equal(validateDiscoveryAssignment(s,owner,id),s)
 assert.throws(()=>validateDiscoveryAssignment(s,other,id),/INVALID/)
 assert.throws(()=>validateDiscoveryAssignment({...s,revision:999},owner,id),/INVALID/)
 assert.throws(()=>validateDiscoveryAssignment(s,owner,'self-discovery'),/INVALID/)
 assert.notEqual(discoveryAssignmentId(owner,id),discoveryAssignmentId(other,id))
 assert.ok(discoveryAssignmentIds(owner).includes(discoveryAssignmentId(owner,id)))
 assert.ok(isDiscoveryAssignmentEntry({tags:[DISCOVERY_ASSIGNMENT_TAG]}))
})
test('self-confirmed practice never completes an assessment',()=>{
 const s=createDiscoveryAssignment(owner,id,'ru')
 assert.throws(()=>completeDiscoveryActivity(s,assessment.id),/ACTIVITY_INVALID/)
 const next=completeDiscoveryActivity(s,practice.id)
 assert.equal(completeDiscoveryActivity(next,practice.id),next)
 assert.equal(projectDiscoveryProgress(next,[],[],()=>true).find(p=>p.placementId===practice.id).completed,true)
 assert.equal(get(next).completed,false)
 assert.throws(()=>linkDiscoveryRun(s,practice.id,runId),/LINK_INVALID/)
})
test('only canonical linked results with exact owner, edition and locale count',()=>{
 const s=createDiscoveryAssignment(owner,id,'ru')
 assert.equal(get(s,[],[result()]).completed,false)
 const next=linkDiscoveryRun(s,assessment.id,runId)
 assert.equal(get(next,[],[result()]).completed,true)
 for(const wrong of [{accountId:other},{instrumentLocale:'en'},{contentHash:'incorrect'},{runStatus:'draft'},{sourceVersionId:other},{runId:other}])
  assert.equal(get(next,[],[result(wrong)]).completed,false)
 assert.equal(get(next,[],[result()],()=>false).completed,false)
 const resumed=linkDiscoveryRun(next,assessment.id,nextRun,runId)
 const rows=[{id:nextRun,account_id:owner,assessment_version_id:pin.id,status:'in_progress'}]
 assert.equal(get(resumed,rows,[result()]).currentRunId,nextRun)
 assert.equal(get(resumed,rows,[result()]).linkedResult.id,resultId)
})
test('inline runner accepts only the exact expected localized test run',()=>{
 const expected={courseId:id,locale:'ru',runId,placementId:assessment.id,definitionKey:assessment.key,edition:{definitionId:pin.id,locale:'ru',definitionVersion:pin.version,translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash},navigation:{activePlacementId:assessment.id,steps:[{kind:'assessment',placementId:assessment.id}]}}
 const value={...result(),id:runId}
 assert.ok(discoveryInlineRunMatches(value,expected,owner))
 assert.equal(discoveryInlineRunMatches({...value,instrumentLocale:'en'},expected,owner),false)
 assert.equal(discoveryInlineRunMatches(value,expected,other),false)
 assert.equal(discoveryInlineRunMatches(value,{...expected,placementId:practice.id},owner),false)
})
