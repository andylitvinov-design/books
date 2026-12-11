import test from 'node:test'
import assert from 'node:assert/strict'
import {discoveryCourseCatalog,discoveryCourseOutline,compileDiscoveryCourse} from '../lib/app/discovery-course-registry.mjs'
import {prepareDiscoveryPublishedRevision,discoveryRevisionEditorView} from '../lib/app/discovery-course-revision-editor.mjs'
import {createDiscoveryAssignment,validateDiscoveryAssignment,discoveryAssignedRevision,completeDiscoveryActivity,projectDiscoveryProgress} from '../lib/app/discovery-course-state.mjs'
import {isDiscoveryAssignmentEntry,DISCOVERY_ASSIGNMENT_TAG,DISCOVERY_ASSIGNMENT_MARKER} from '../lib/app/discovery-course-assignment-marker.mjs'
const id='business-efficiency',catalog=discoveryCourseCatalog(id),r1=catalog.defaultRevision
const owner='11111111-1111-4111-8111-111111111111'
const practice=compileDiscoveryCourse(id).active.find(p=>p.method.kind==='practice')
test('published revision is append-only and old assignments keep their exact lesson composition',()=>{
 const before=createDiscoveryAssignment(owner,id,'ru',r1)
 const r2=prepareDiscoveryPublishedRevision(id,r1,1,[{id:practice.id,enabled:false}])
 assert.equal(r2.number,2)
 assert.equal(discoveryCourseOutline(id,'ru',r2).totals.activities,47)
 assert.equal(discoveryCourseOutline(id,'ru',discoveryAssignedRevision(before)).totals.activities,48)
 assert.equal(discoveryAssignedRevision(createDiscoveryAssignment(owner,id,'ru',r2)).number,2)
 assert.equal(projectDiscoveryProgress(completeDiscoveryActivity(before,practice.id),[],[],()=>true).find(p=>p.placementId===practice.id).completed,true)
 assert.throws(()=>completeDiscoveryActivity(createDiscoveryAssignment(owner,id,'ru',r2),practice.id),/ACTIVITY_INVALID/)
 assert.throws(()=>prepareDiscoveryPublishedRevision(id,r2,1,[{id:practice.id,enabled:true}]),/STALE_REVISION/)
})
test('legacy v1 assignments resolve the original immutable default and reject spoofed revisions',()=>{
 const v1={schema:'hh.discovery.assignment.v1',accountId:owner,courseId:id,locale:'ru',release:catalog.release,revision:1,links:{},done:[]}
 assert.equal(discoveryAssignedRevision(validateDiscoveryAssignment(v1,owner,id)),r1)
 assert.throws(()=>validateDiscoveryAssignment({...v1,revision:2},owner,id),/ASSIGNMENT_INVALID/)
 const v2=createDiscoveryAssignment(owner,id,'en')
 assert.throws(()=>validateDiscoveryAssignment({...v2,revision:2},owner,id),/ASSIGNMENT_INVALID/)
 assert.throws(()=>validateDiscoveryAssignment({...v2,accountId:'22222222-2222-4222-8222-222222222222'},owner,id),/ASSIGNMENT_INVALID/)
})
test('owner cannot activate a previously disabled rights-held assessment or empty required curriculum',()=>{
 const held=compileDiscoveryCourse(id).active.find(p=>p.method.sourceReview==='held')
 const r2=prepareDiscoveryPublishedRevision(id,r1,1,[{id:held.id,enabled:false}])
 assert.throws(()=>prepareDiscoveryPublishedRevision(id,r2,2,[{id:held.id,enabled:true}]),/METHOD_HELD/)
 assert.throws(()=>prepareDiscoveryPublishedRevision(id,r1,1,r1.placements.filter(p=>p.enabled&&p.tier==='A').map(p=>({id:p.id,enabled:false}))),/EMPTY_COURSE/)
})
test('editor metadata has no question answers and journal marker works without node crypto',()=>{
 const view=discoveryRevisionEditorView(id,r1)
 assert.equal(view.lessons.length,16);assert.equal(view.methods.length,48)
 assert.ok(view.methods.every(m=>!Object.hasOwn(m,'pins')&&!Object.hasOwn(m,'questions')))
 assert.ok(isDiscoveryAssignmentEntry({tags:[DISCOVERY_ASSIGNMENT_TAG]}))
 assert.ok(isDiscoveryAssignmentEntry({text:DISCOVERY_ASSIGNMENT_MARKER+'\n{}'}))
 assert.equal(isDiscoveryAssignmentEntry({text:'ordinary journal'}),false)
})

test('assignment copies mutable database revision rather than sharing a live reference',()=>{
 const source=JSON.parse(JSON.stringify(r1)),assigned=createDiscoveryAssignment(owner,id,'ru',source)
 const first=source.placements[0];first.enabled=!first.enabled
 assert.equal(discoveryAssignedRevision(assigned).placements[0].enabled,r1.placements[0].enabled)
 assert.ok(Object.isFrozen(assigned.curriculum)&&Object.isFrozen(assigned.curriculum.placements[0]))
})
