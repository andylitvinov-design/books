import test from 'node:test'
import assert from 'node:assert/strict'
import {compileCourseRevision,editCourseRevision,courseActivityCoverage,courseStepNavigation,discoveryCourseProgress} from '../lib/app/discovery-course-engine.mjs'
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
 assert.equal(c.active.filter(p=>p.method.kind==='assessment'&&p.method.pins.some(pin=>pin.locale==='ru')).length,27)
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


function businessView(locale,{enrolled=false,completed=[],drafts=[],unavailable=[],editionLocale=locale}={}){
 const outline=discoveryCourseOutline('business-efficiency',locale)
 const activities=outline.modules.flatMap(m=>m.lessons.flatMap(l=>l.activities))
 const tests=activities.filter(a=>a.kind==='assessment').map(a=>({
  placementId:a.id,preferredEditionId:a.hasLocalePin&&!unavailable.includes(a.id)?a.key:null,requestedLanguageAvailable:a.hasLocalePin&&!unavailable.includes(a.id),
  editions:[{definitionId:a.key,status:'available',locale:editionLocale}]
 }))
 const progress=activities.map(a=>({placementId:a.id,completed:completed.includes(a.id),currentRunId:drafts.includes(a.id)?'ongoing':null}))
 return discoveryCourseProgress({locale,enrolled,outline,progress,battery:{modules:[{lessons:[{tests}]}]}})
}
test('pre-enrollment counts use the admitted exact edition, including a practice-only language',()=>{
 for(const [locale,count] of [['ru',27],['en',27],['es',0]]){
  const view=businessView(locale)
  assert.equal(view.availableTests,count)
  assert.equal(view.coverage.outstanding,count+16)
  assert.equal(view.coverage.unavailable,32-count)
  assert.equal(view.coverage.covered,0)
  assert.equal(view.next,null)
 }
 const mismatched=businessView('ru',{editionLocale:'en'})
 assert.equal(mismatched.availableTests,0)
 assert.equal(mismatched.coverage.outstanding,16)
})
test('finished available work goes to review, never credits an unavailable test or loops back to it',()=>{
 const lesson=discoveryCourseOutline('business-efficiency','ru').modules[0].lessons[0]
 const [held,admitted,practice]=lesson.activities.map(a=>a.id)
 const started=businessView('ru',{enrolled:true,completed:[admitted],unavailable:[held]})
 assert.equal(started.next.lesson.id,lesson.id)
 assert.equal(started.next.action,'resume')
 const view=businessView('ru',{enrolled:true,completed:[admitted,practice],drafts:[held],unavailable:[held]})
 const row=view.lessons.get(lesson.id)
 assert.deepEqual(row.drafts,[])
 assert.equal(row.action,'review')
 assert.equal(row.coverage.covered,2)
 assert.equal(row.coverage.complete,false)
 assert.equal(row.coverage.canAdvance,true)
 assert.equal(view.next.lesson.number,2)
})
test('a draft retake takes priority over an earlier unfinished lesson while the previous result remains counted',()=>{
 const lessons=discoveryCourseOutline('business-efficiency','ru').modules[0].lessons
 const target=lessons[2],completed=target.activities.map(a=>a.id)
 const placement=target.activities.find(a=>a.kind==='assessment'&&a.hasLocalePin).id
 const prior=lessons[0].activities.find(a=>a.kind==='assessment'&&a.hasLocalePin).id
 const view=businessView('ru',{enrolled:true,completed:[prior,...completed],drafts:[placement]})
 assert.equal(view.next.lesson.id,target.id)
 assert.equal(view.next.action,'resume')
 assert.deepEqual(view.next.drafts,[placement])
 assert.equal(view.next.coverage.covered,3)
 const fresh=businessView('ru',{enrolled:true,completed:[prior,...completed]})
 assert.equal(fresh.lessons.get(target.id).action,'review')
 assert.equal(fresh.next.lesson.id,lessons[0].id)
})
test('finishing every admitted exercise offers results without marking pending translations as measured',()=>{
 const completed=discoveryCourseOutline('business-efficiency','es').modules.flatMap(m=>m.lessons.flatMap(l=>l.activities.filter(a=>a.kind!=='assessment').map(a=>a.id)))
 const view=businessView('es',{enrolled:true,completed})
 assert.equal(view.next,null)
 assert.equal(view.coverage.covered,16)
 assert.equal(view.coverage.unavailable,32)
 assert.equal(view.coverage.canAdvance,true)
 assert.equal(view.coverage.complete,false)
})

// These editions were already reviewed and registered by #6680/#6681.
test('business CBI Work/Client reuse the exact published Russian editions, not a guest fallback',async()=>{
 const {CBI_WORK_CLIENT_RU_DEFINITIONS}=await import('../data/assessments/cbi-work-client-ru-v1.mjs')
 const {buildExplorerEntries}=await import('../lib/assessments/test-explorer.js')
 const {buildV16CourseBattery}=await import('../lib/app/personality-v16-course-battery.mjs')
 const {canLaunchV16}=await import('../lib/app/personality-v16-modular.mjs')
 const course=compileDiscoveryCourse('business-efficiency')
 const ids=CBI_WORK_CLIENT_RU_DEFINITIONS.map(d=>d.id)
 const entries=buildExplorerEntries({locale:'ru',audience:'account',localizedAssessmentIds:ids})
 for(const d of CBI_WORK_CLIENT_RU_DEFINITIONS){
  const placement=course.active.find(p=>p.key===d.key)
  const pin=placement.method.pins.find(p=>p.locale==='ru')
  assert.deepEqual(pin,{id:d.id,locale:'ru',version:d.version,translationVersion:d.translationVersion,scoringVersion:d.scoringVersion,contentHash:d.contentHash,questionCount:d.questions.length})
  assert.deepEqual(placement.method.dimensions.map(x=>x.key),d.scoring.dimensions.map(x=>x.key))
  const entry=entries.find(e=>e.key===d.key)
  assert.equal(entry?.definition?.id,d.id)
  assert.equal(entry.selectable,true)
  const row={id:d.id,definition_key:d.key,definition_version:d.version,instrument_locale:'ru',translation_version:d.translationVersion,scoring_version:d.scoringVersion,content_hash:d.contentHash,status:'published',definition:d,questions:d.questions}
  const gate=(p,pin,e)=>pin.locale==='ru'&&p.method.sourceReview!=='held'&&e.managedSafety!==true&&e.selectable&&e.free===true&&e.rightsStatus==='cleared'
  const options={assignedRevision:course.number,locale:'ru',owner:'11111111-1111-4111-8111-111111111111',entriesByLocale:{ru:entries},canonicalGate:gate}
  const find=b=>b.modules.flatMap(m=>m.lessons.flatMap(l=>l.tests)).find(t=>t.definitionKey===d.key)
  assert.equal(find(buildV16CourseBattery(course,{...options,publishedRows:[row]})).preferredEditionId,d.id)
  assert.equal(find(buildV16CourseBattery(course,{...options,publishedRows:[]})).requestedLanguageAvailable,false)
  assert.equal(find(buildV16CourseBattery(course,{...options,publishedRows:[{...row,content_hash:'invalid'}]})).requestedLanguageAvailable,false)
  assert.equal(canLaunchV16(placement,pin,entry,row,()=>false),false)
 }
})
