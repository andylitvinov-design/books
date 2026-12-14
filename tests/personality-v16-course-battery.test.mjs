import test from 'node:test'
import assert from 'node:assert/strict'
import {V16_CATALOG,compileV16Course,editV16Revision} from '../lib/app/personality-v16-modular.mjs'
import {buildV16CourseBattery,resolveV16BatteryTarget} from '../lib/app/personality-v16-course-battery.mjs'

const revision=V16_CATALOG.defaultRevision,course=compileV16Course(revision)
function fixtures(){
 const entriesByLocale={en:[],ru:[],es:[]},publishedRows=[]
 for(const method of V16_CATALOG.methods)for(const pin of method.pins){
  const definition={key:method.key,id:pin.id,version:pin.version,instrumentLocale:pin.locale,translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash,questions:Array.from({length:pin.questionCount},(_,i)=>({id:'fixture-'+i}))}
  entriesByLocale[pin.locale].push({key:method.key,title:method.title,definition,selectable:true,free:true,rightsStatus:'cleared',explicitOptIn:method.key==='brief-maia-2',managedSafety:method.key==='phq-9'})
  publishedRows.push({id:pin.id,definition_key:method.key,definition_version:pin.version,instrument_locale:pin.locale,translation_version:pin.translationVersion,scoring_version:pin.scoringVersion,content_hash:pin.contentHash,status:'published',definition,questions:definition.questions})
 }
 return {assignedRevision:1,owner:'fixture-account',entriesByLocale,publishedRows,canonicalGate:()=>true}
}
const testsOf=b=>b.modules.flatMap(m=>m.lessons.flatMap(l=>l.tests))
test('all 48 active methods, 398 exact questions, 16 ordered lessons, 16 disabled reserves not shown',()=>{
 for(const locale of ['ru','en','es']){
  const b=buildV16CourseBattery(course,{...fixtures(),locale})
  assert.equal(b.modules.length,4)
  assert.equal(b.totals.tests,48);assert.equal(b.totals.questions,398)
  for(const courseModule of b.modules)for(const lesson of courseModule.lessons){
   assert.equal(lesson.tests.length,3)
   const source=course.modules.flatMap(m=>m.lessons).find(l=>l.id===lesson.id)
   assert.deepEqual(lesson.tests.map(t=>t.placementId),source.tests.map(p=>p.id))
   for(const t of lesson.tests){
    const p=source.tests.find(p=>p.id===t.placementId)
    assert.equal(t.name,p.method.title);assert.equal(t.questionCount,p.method.questionCount)
    for(const e of t.editions){
     const target=resolveV16BatteryTarget(b,{assignedRevision:1,lessonId:lesson.id,placementId:t.placementId,definitionId:e.definitionId})
     assert.equal(target.contentHash,e.contentHash);assert.equal(target.instrumentLocale,e.locale)
    }
   }
  }
 }
})
test('language is explicit; EN is not relabelled or automatically selected in RU/ES',()=>{
 for(const [locale,coverage] of [['en',48],['ru',1],['es',0]]){
  const b=buildV16CourseBattery(course,{...fixtures(),locale})
  assert.equal(b.totals.requestedLanguageAvailable,coverage)
  for(const t of testsOf(b))if(t.preferredEditionId)assert.ok(t.editions.some(e=>e.definitionId===t.preferredEditionId&&e.locale===locale))
  const lesson=b.modules[0].lessons[0],t=lesson.tests[0]
  assert.throws(()=>resolveV16BatteryTarget(b,{assignedRevision:1,lessonId:lesson.id,placementId:t.placementId}),/CHOOSE_EDITION/)
 }
})
test('canonical source full-content verification rejects same-count edits, duplicate rows and missing definitions',()=>{
 const f=fixtures(),b=buildV16CourseBattery(course,f),lesson=b.modules[0].lessons[0],t=lesson.tests[0],e=t.editions[0]
 const row=f.publishedRows.find(r=>r.id===e.definitionId)
 const target={assignedRevision:1,lessonId:lesson.id,placementId:t.placementId,definitionId:e.definitionId}
 const cases=[
  {...f,publishedRows:f.publishedRows.map(r=>r.id===row.id?{...r,questions:[...r.questions.slice(0,-1),{id:'altered'}]}:r)},
  {...f,publishedRows:f.publishedRows.map(r=>r.id===row.id?{...r,definition:{...r.definition,title:'changed'}}:r)},
  {...f,publishedRows:[...f.publishedRows,row]},
  {...f,publishedRows:f.publishedRows.filter(r=>r.id!==row.id)},
  {...f,entriesByLocale:{...f.entriesByLocale,[e.locale]:f.entriesByLocale[e.locale].filter(x=>x.definition.id!==row.id)}}
 ]
 for(const options of cases)assert.throws(()=>resolveV16BatteryTarget(buildV16CourseBattery(course,options),target),/EDITION_UNAVAILABLE/)
})
test('no canonical permission bypass: owner, rights, safety/opt-in and gate are required',()=>{
 const f=fixtures()
 assert.equal(buildV16CourseBattery(course,{...f,owner:null}).totals.available,0)
 assert.equal(buildV16CourseBattery(course,{...f,canonicalGate:undefined}).totals.available,0)
 const denied=buildV16CourseBattery(course,{...f,canonicalGate:p=>!['phq-9','brief-maia-2'].includes(p.key)})
 assert.equal(denied.totals.available,46)
 assert.ok(testsOf(denied).find(t=>t.definitionKey==='phq-9').editions[0].managedSafety)
 assert.ok(testsOf(denied).find(t=>t.definitionKey==='brief-maia-2').editions[0].requiresExplicitOptIn)
 assert.ok(!testsOf(denied).find(t=>t.definitionKey==='phq-9').available)
 const restricted=buildV16CourseBattery(course,{...f,entriesByLocale:{...f.entriesByLocale,en:f.entriesByLocale.en.map(e=>e.key==='erq'?{...e,rightsStatus:'restricted'}:e)}})
 assert.ok(!testsOf(restricted).find(t=>t.definitionKey==='erq').available)
})
test('revision, lesson and placement bind exact launch; activating a reserve does not change old assignment',()=>{
 const f=fixtures(),b=buildV16CourseBattery(course,f),lesson=b.modules[0].lessons[0],t=lesson.tests[0]
 const target={assignedRevision:1,lessonId:lesson.id,placementId:t.placementId,definitionId:t.editions[0].definitionId}
 assert.throws(()=>resolveV16BatteryTarget(b,{...target,assignedRevision:2}),/REVISION_MISMATCH/)
 assert.throws(()=>resolveV16BatteryTarget(b,{...target,lessonId:'other'}),/UNKNOWN_PLACEMENT/)
 const reserve=revision.placements.find(p=>p.lesson===1&&!p.enabled)
 const next=compileV16Course(editV16Revision(revision,1,[{id:reserve.id,enabled:true}]))
 assert.equal(buildV16CourseBattery(next,{...f,assignedRevision:2}).totals.tests,49)
 assert.equal(buildV16CourseBattery(course,f).totals.tests,48)
 assert.throws(()=>buildV16CourseBattery(next,f),/REVISION_MISMATCH/)
})
