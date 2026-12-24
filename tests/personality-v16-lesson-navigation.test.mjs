import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {V16_CATALOG,compileV16Course,editV16Revision} from '../lib/app/personality-v16-modular.mjs'
import {v16MethodTitle,V16_RUSSIAN_LABELS} from '../lib/app/personality-v16-russian-labels.mjs'
import {v16LessonNavigation,v16NavigationTarget} from '../lib/app/personality-v16-lesson-navigation.mjs'
const revision=V16_CATALOG.defaultRevision,course=compileV16Course(revision),lesson=course.modules[0].lessons[0],ids=lesson.tests.map(p=>p.id)
const args={assignedRevision:1,welcomed:true,owner:'a',availablePlacementIds:ids}
const nav=(options={})=>v16LessonNavigation(course,1,'ru',{...args,...options})
test('16 lessons, three canonical named tests, all three locales, same rail on introduction and runner',()=>{
 for(const courseModule of course.modules)for(const lesson of courseModule.lessons)for(const locale of ['ru','en','es']){
  const available=lesson.tests.map(p=>p.id)
  const opts={assignedRevision:1,welcomed:true,owner:'a',availablePlacementIds:available}
  const n=v16LessonNavigation(course,lesson.number,locale,opts)
  assert.equal(n.labels.length,5)
  assert.deepEqual(n.labels.slice(1,-1),lesson.tests.map(p=>v16MethodTitle(p.method,locale)))
  assert.equal(n.stage,2)
  assert.deepEqual(n.completed,[1])
  assert.deepEqual(n.selectableStages,[1,2,3,4])
  for(const [i,p] of lesson.tests.entries()){
   const intro=v16LessonNavigation(course,lesson.number,locale,{...opts,activePlacementId:p.id})
   const runner=v16LessonNavigation(course,lesson.number,locale,{...opts,activePlacementId:p.id,navigationLocked:true})
   assert.deepEqual(runner.labels,intro.labels)
   assert.equal(runner.stage,i+2)
   assert.deepEqual(runner.selectableStages,[])
   assert.deepEqual(v16NavigationTarget(intro,i+2),{kind:'test',placementId:p.id,revision:1})
  }
 }
 assert.equal(v16LessonNavigation(course,1,'ru',{assignedRevision:1}).stage,1)
})
test('disable, add, reorder and move alter only the new revision; existing lesson retains original steps',()=>{
 const reserve=revision.placements.find(p=>p.lesson===1&&!p.enabled)
 const disabled=editV16Revision(revision,1,[{id:ids[0],enabled:false}])
 const enabled=editV16Revision(revision,1,[{id:reserve.id,enabled:true}])
 const reordered=editV16Revision(revision,1,[{id:ids[0],order:99}])
 const moved=editV16Revision(revision,1,[{id:ids[0],lesson:16,order:99}])
 const get=r=>v16LessonNavigation(compileV16Course(r),1,'ru',{assignedRevision:r.number})
 assert.equal(get(disabled).labels.length,4)
 assert.equal(get(enabled).labels.length,6)
 assert.equal(get(reordered).steps.at(-2).placementId,ids[0])
 assert.equal(get(moved).labels.length,4)
 assert.equal(get(revision).labels.length,5)
 assert.throws(()=>v16LessonNavigation(compileV16Course(disabled),1,'ru',{assignedRevision:1}),/REVISION_MISMATCH/)
 assert.throws(()=>v16LessonNavigation(compileV16Course(disabled),1,'ru',{assignedRevision:2,activePlacementId:ids[0]}),/UNKNOWN_PLACEMENT/)
})
test('only exact verified account results mark a test complete; skipped, unavailable and other owners never do',()=>{
 const p=lesson.tests[0],pin=p.method.pins[0]
 const row={id:'r',accountId:'a',definitionKey:p.key,definitionId:pin.id,definitionVersion:pin.version,instrumentLocale:pin.locale,translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash}
 assert.equal(nav({results:[row],verify:()=>true}).stage,3)
 assert.deepEqual(nav({results:[row],verify:()=>true}).completed,[1,2])
 assert.deepEqual(nav({owner:'b',results:[row],verify:()=>true}).completed,[1])
 assert.deepEqual(nav({results:[{...row,contentHash:'wrong'}],verify:()=>true}).completed,[1])
 assert.deepEqual(nav({results:[row],verify:()=>false}).completed,[1])
 assert.deepEqual(nav({owner:null}).selectableStages,[])
 const unavailable=nav({availablePlacementIds:[]})
 assert.equal(unavailable.stage,5)
 assert.equal(unavailable.coverage.complete,false)
 assert.equal(v16NavigationTarget(unavailable,2),null)
})
test('optional B can be selected but never blocks results; no premature result or click through a locked runner',()=>{
 assert.equal(nav({showResults:true}).stage,2)
 assert.equal(v16NavigationTarget(nav(),5),null)
 const locked=nav({navigationLocked:true})
 assert.equal(v16NavigationTarget(locked,2),null)
 const reserve=revision.placements.find(p=>p.lesson===1&&!p.enabled)
 const next=compileV16Course(editV16Revision(revision,1,[{id:reserve.id,enabled:true}]))
 const n=v16LessonNavigation(next,1,'ru',{assignedRevision:2,welcomed:true,owner:'a',availablePlacementIds:[reserve.id]})
 assert.equal(n.stage,6)
 assert.equal(n.coverage.complete,false)
 assert.deepEqual(v16NavigationTarget(n,5),{kind:'test',placementId:reserve.id,revision:2})
})
test('same existing golden frame and guarded revision-bound callbacks, no duplicate shell',()=>{
 const ui=readFileSync(new URL('../components/app/personality-v16-lesson-frame.jsx',import.meta.url),'utf8')
 for(const s of ['DiscoveryGoldenFrame','stageLabels={navigation.labels}','completed={navigation.completed}','v16NavigationTarget(navigation,stage)','selectableStages={runner?[]:navigation.selectableStages}'])assert.ok(ui.includes(s),s)
})

test('all default tests have Russian names, EN/ES unchanged',()=>{assert.equal(Object.keys(V16_RUSSIAN_LABELS).length,48);for(const p of course.active){assert.match(v16MethodTitle(p.method,'ru'),/[А-Яа-яЁё]/);assert.equal(v16MethodTitle(p.method,'en'),p.method.title);assert.equal(v16MethodTitle(p.method,'es'),p.method.title)}})
