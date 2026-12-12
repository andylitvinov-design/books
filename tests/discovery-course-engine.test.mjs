import test from 'node:test'
import assert from 'node:assert/strict'
import {compileCourseRevision,editCourseRevision,courseActivityCoverage,courseStepNavigation} from '../lib/app/discovery-course-engine.mjs'
import {compileV16Course,editV16Revision,V16_CATALOG} from '../lib/app/personality-v16-modular.mjs'
import {compileDiscoveryCourse,discoveryCourseCatalog,discoveryCourseOutline,discoveryCourseReleased} from '../lib/app/discovery-course-registry.mjs'

test('legacy V16 contract retains original placement IDs, order and totals',()=>{
 const c=compileV16Course(V16_CATALOG.defaultRevision)
 assert.deepEqual(c.totals,{tests:48,questions:398})
 assert.equal(c.all.length,64)
 assert.deepEqual(c.all.map(p=>p.id),V16_CATALOG.defaultRevision.placements.map(p=>p.id))
 assert.equal(c.modules.length,4)
 assert.equal(c.modules.flatMap(m=>m.lessons).length,16)
 assert.ok(c.modules.every(m=>m.lessons.every(l=>l.tests.length===3)))
 const first=c.active[0]
 const edited=editV16Revision(V16_CATALOG.defaultRevision,c.number,[{id:first.id,enabled:false}])
 assert.equal(compileV16Course(edited).totals.tests,47)
 assert.equal(compileV16Course(V16_CATALOG.defaultRevision).totals.tests,48)
 assert.throws(()=>editV16Revision(edited,c.number,[{id:first.id,enabled:true}]),/V16_STALE_REVISION/)
})
test('business effectiveness is a distinct 4-module, 16-lesson curriculum',()=>{
 const c=compileDiscoveryCourse('business-efficiency')
 assert.equal(c.courseId,'business-efficiency')
 assert.equal(c.totals.modules,4)
 assert.equal(c.totals.lessons,16)
 assert.equal(c.totals.activities,48)
 assert.equal(c.totals.tests,32)
 assert.equal(c.active.filter(p=>p.method.kind==='assessment'&&p.method.pins.some(pin=>pin.locale==='en')).length,27)
 assert.equal(c.active.filter(p=>p.method.kind==='assessment'&&p.method.pins.some(pin=>pin.locale==='ru')).length,25)
 assert.equal(c.active.filter(p=>p.method.sourceReview==='held').length,5)
 assert.ok(c.active.filter(p=>p.method.sourceReview==='held').every(p=>p.method.pins.length===0))
 assert.ok(c.modules.every(m=>m.lessons.every(l=>l.activities.length===3)))
 assert.ok(c.active.every(p=>p.id.startsWith('be1:')))
 assert.ok(Object.isFrozen(c.active[0]))
})
test('shared engine supports variable counts and repeated methods at separate slots',()=>{
 const title={ru:'Метод',en:'Method',es:'Método'}
 const catalog={courseId:'example',revisionSchema:'example.v1',title,modules:[{id:'m',title,lessons:[{number:2,id:'l2',title},{number:5,id:'l5',title}]}],methods:[{key:'x',kind:'practice',title:'Method',labels:title,questionCount:0,instructions:title}],slots:[{id:'one',key:'x'},{id:'two',key:'x'}]}
 const revision={schema:'example.v1',number:1,placements:[{id:'one',key:'x',lesson:2,order:1,enabled:true,tier:'A'},{id:'two',key:'x',lesson:5,order:1,enabled:true,tier:'B'}]}
 const c=compileCourseRevision(revision,catalog)
 assert.equal(c.totals.activities,2);assert.equal(c.totals.tests,0);assert.equal(c.totals.lessons,2)
 const next=editCourseRevision(revision,1,[{id:'two',lesson:2,order:2}],catalog)
 assert.equal(compileCourseRevision(next,catalog).modules[0].lessons[0].activities.length,2)
 assert.throws(()=>editCourseRevision(revision,1,[{id:'two',lesson:2,order:1}],catalog),/DUPLICATE_ORDER/)
 assert.throws(()=>compileCourseRevision({...revision,placements:[revision.placements[0]]},catalog),/RETAIN_CATALOG/)
 assert.throws(()=>editCourseRevision(revision,0,[{id:'two',enabled:false}],catalog),/STALE_REVISION/)
})
test('availability is not completion; arbitrary mixed activity counts drive navigation',()=>{
 const lesson=compileDiscoveryCourse('business-efficiency').modules[0].lessons[0]
 const [a,b,c]=lesson.activities.map(p=>p.id)
 assert.deepEqual(courseActivityCoverage(lesson,[a],[a,c]),{configured:3,covered:1,outstanding:1,unavailable:1,complete:false,canAdvance:false})
 assert.equal(courseStepNavigation(lesson,'ru',{welcomed:true,completedIds:[a],availableIds:[a,c]}).steps[3].placementId,c)
 const nav=courseStepNavigation(lesson,'ru',{welcomed:true,completedIds:[a,c],availableIds:[a,c]})
 assert.equal(nav.stage,5);assert.equal(nav.coverage.complete,false);assert.equal(nav.coverage.canAdvance,true)
 assert.equal(courseStepNavigation(lesson,'en').stage,1)
 assert.equal(courseActivityCoverage(lesson,[a,b,c],[a,b,c]).complete,true)
})
test('localized outline discloses only metadata; release gate is explicit',()=>{
 const catalog=discoveryCourseCatalog('business-efficiency')
 assert.equal(discoveryCourseReleased(catalog,{}),false)
 assert.equal(discoveryCourseReleased(catalog,{HH_DISCOVERY_COURSE_RELEASES:catalog.release}),true)
 assert.equal(discoveryCourseReleased(catalog,{HH_DISCOVERY_COURSE_RELEASES:catalog.release+'-other'}),false)
 for(const locale of ['ru','en','es']){
  const outline=discoveryCourseOutline(catalog.courseId,locale)
  assert.equal(outline.title,catalog.title[locale])
  assert.equal(outline.totals.activities,48)
  const activities=outline.modules.flatMap(m=>m.lessons.flatMap(l=>l.activities))
  assert.ok(activities.every(a=>a.title&&!(Object.hasOwn(a,'pins'))))
  assert.ok(activities.filter(a=>a.kind!=='assessment').every(a=>a.instructions))
  const leadership=activities.find(a=>a.key==='ipip-via-r-leadership-4')
  assert.equal(leadership.hasLocalePin,locale!=='es')
  assert.equal(leadership.questionCount,4)
 }
 assert.throws(()=>compileDiscoveryCourse('forged'),/UNKNOWN_COURSE/)
})
