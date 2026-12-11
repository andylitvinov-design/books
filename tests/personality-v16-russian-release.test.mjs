import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {V16_CATALOG,editV16Revision,matchesV16Measurement} from '../lib/app/personality-v16-modular.mjs'
import {V16_RU_EDITIONS,V16_RU_EDITION_RELEASE,compileV16RussianCourse,buildV16RussianRegistryEntries} from '../lib/app/personality-v16-russian-release.mjs'
import {buildV16CourseBattery,resolveV16BatteryTarget} from '../lib/app/personality-v16-course-battery.mjs'
import {v16EnrollmentReadiness,v16ApprovedIds} from '../lib/app/personality-v16-course-state.mjs'
import {V16_RUSSIAN_REVIEW_DEFINITIONS} from '../data/assessments/v16-russian-review-definitions.mjs'
import {approvedV16RussianSeedDefinitions,makeV16RussianRegistrationSql} from '../scripts/compile-v16-ru-registration-seed.mjs'
const assignment={accountId:'a',locale:'ru',catalogRelease:V16_RU_EDITION_RELEASE,revision:V16_CATALOG.defaultRevision}
const course=compileV16RussianCourse(assignment)
const ids=V16_RU_EDITIONS.map(e=>e.pin.id)
const defs=new Map(V16_RU_EDITIONS.map(e=>[e.pin.id,{id:e.pin.id,key:e.key,version:e.pin.version,instrumentLocale:'ru',translationVersion:e.pin.translationVersion,scoringVersion:e.pin.scoringVersion,contentHash:e.pin.contentHash,questions:Array.from({length:e.pin.questionCount},(_,i)=>({id:'fixture-'+i}))}]))
const lookup=id=>defs.get(id)
const entries=V16_RU_EDITIONS.map(e=>({key:e.key,title:e.title,selectable:true,free:true,rightsStatus:'cleared',managedSafety:e.key==='phq-9'}))
const rows=V16_RU_EDITIONS.map(e=>({id:e.pin.id,definition_key:e.key,definition_version:e.pin.version,instrument_locale:'ru',translation_version:e.pin.translationVersion,scoring_version:e.pin.scoringVersion,content_hash:e.pin.contentHash,status:'published',definition:lookup(e.pin.id),questions:lookup(e.pin.id).questions}))
test('Russian assignment is immutable and contains all 48 named Russian editions, never EN fallback',()=>{
 assert.equal(course.active.length,48);assert.equal(course.totals.questions,398)
 assert.ok(course.active.every(p=>p.method.pins.length===1&&p.method.pins[0].locale==='ru'))
 assert.ok(course.all.filter(p=>!p.enabled).every(p=>p.method.pins.length===0))
 assert.throws(()=>compileV16RussianCourse({...assignment,catalogRelease:'other'}),/ASSIGNMENT_REQUIRED/)
 const changed=editV16Revision(assignment.revision,1,[{id:course.active[0].id,enabled:false}])
 assert.equal(compileV16RussianCourse({...assignment,revision:changed}).active.length,47)
 assert.equal(course.active.length,48)
})
test('exact canonical registry and explicit server approval required; five source holds cannot be waived',()=>{
 assert.deepEqual(buildV16RussianRegistryEntries(entries,lookup,[]),[])
 assert.deepEqual(buildV16RussianRegistryEntries(entries,()=>null,ids),[])
 const ru=buildV16RussianRegistryEntries(entries,lookup,ids)
 assert.equal(ru.length,43)
 assert.ok(ru.every(e=>!e.guestEligible&&!e.starterEligible))
 assert.ok(ru.find(e=>e.key==='phq-9').managedSafety)
 for(const e of V16_RU_EDITIONS.filter(e=>e.stage==='source-review-hold'))assert.ok(!ru.some(x=>x.key===e.key))
 assert.ok(!buildV16RussianRegistryEntries(entries.map(e=>e.key==='erq'?{...e,selectable:false}:e),lookup,ids).some(e=>e.key==='erq'))
})
test('real Russian launch binds exact course and edition release, row content, and owner gate',()=>{
 const ru=buildV16RussianRegistryEntries(entries,lookup,ids)
 const args={assignedRevision:1,locale:'ru',owner:'a',entriesByLocale:{ru,en:entries},publishedRows:rows,canonicalGate:()=>true}
 const b=buildV16CourseBattery(course,args)
 assert.equal(b.totals.available,43);assert.equal(b.instrumentLocale,'ru')
 const l=b.modules[0].lessons[0],t=l.tests[0],e=t.editions[0]
 const selection={assignedRevision:1,catalogRelease:V16_RU_EDITION_RELEASE,lessonId:l.id,placementId:t.placementId,definitionId:e.definitionId}
 const target=resolveV16BatteryTarget(b,selection)
 assert.equal(target.instrumentLocale,'ru');assert.equal(target.catalogRelease,V16_RU_EDITION_RELEASE)
 assert.throws(()=>resolveV16BatteryTarget(b,{...selection,catalogRelease:undefined}),/EDITION_RELEASE_MISMATCH/)
 assert.throws(()=>resolveV16BatteryTarget(b,{...selection,definitionId:V16_RU_EDITIONS[0].sourcePin.id}),/EDITION_UNAVAILABLE/)
 const modified=rows.map(r=>r.id===e.definitionId?{...r,questions:r.questions.map((q,i)=>i?q:{...q,text:'changed'})}:r)
 assert.throws(()=>resolveV16BatteryTarget(buildV16CourseBattery(course,{...args,publishedRows:modified}),selection),/EDITION_UNAVAILABLE/)
 assert.equal(buildV16CourseBattery(course,{...args,canonicalGate:()=>false}).totals.available,0)
 const p=course.active[0],pin=p.method.pins[0],row={id:'r',accountId:'a',definitionKey:p.key,definitionId:pin.id,definitionVersion:pin.version,instrumentLocale:'ru',translationVersion:pin.translationVersion,scoringVersion:pin.scoringVersion,contentHash:pin.contentHash}
 assert.ok(matchesV16Measurement(p,row,'a',()=>true))
 assert.ok(!matchesV16Measurement(p,{...row,instrumentLocale:'en'},'a',()=>true))
})
test('staged registration SQL contains 21 eligible Russian candidates only; never seeds a held edition',()=>{
 const allowed=V16_RU_EDITIONS.filter(e=>e.stage==='review-candidate').map(e=>e.pin.id)
 const definitions=approvedV16RussianSeedDefinitions(allowed,id=>V16_RUSSIAN_REVIEW_DEFINITIONS.find(d=>d.id===id))
 assert.equal(definitions.length,21)
 const sql=readFileSync(new URL('../docs/assessments/v16-ru-registration-candidate-20261209.sql',import.meta.url),'utf8')
 assert.equal(sql,makeV16RussianRegistrationSql(definitions))
 assert.throws(()=>approvedV16RussianSeedDefinitions([V16_RU_EDITIONS.find(e=>e.key==='mhc-sf').pin.id],()=>null),/SEED_NOT_ELIGIBLE/)
 assert.throws(()=>approvedV16RussianSeedDefinitions(allowed,()=>null),/CANONICAL_MISMATCH/)
})

test('ERQ commercial-scope hold is fail-closed and the other 43 exact Russian forms can be offered with explicit unavailable-test consent',()=>{
 const erq=V16_RU_EDITIONS.find(e=>e.key==='erq')
 assert.equal(erq.stage,'source-review-hold')
 assert.throws(()=>v16ApprovedIds(erq.pin.id),/APPROVAL_CONFIG_INVALID/)
 assert.throws(()=>approvedV16RussianSeedDefinitions([erq.pin.id],lookup),/SEED_NOT_ELIGIBLE/)
 const ru=buildV16RussianRegistryEntries(entries,lookup,ids)
 assert.ok(!ru.some(e=>e.key==='erq'))
 const args={assignedRevision:1,locale:'ru',owner:'a',entriesByLocale:{ru},publishedRows:rows,canonicalGate:()=>true}
 const battery=buildV16CourseBattery(course,args)
 assert.deepEqual(v16EnrollmentReadiness(battery),{configured:48,required:43,available:43,held:5,unknown:0,ready:true})
 const lesson=battery.modules.flatMap(m=>m.lessons).find(l=>l.tests.some(t=>t.definitionKey==='erq'))
 const placement=lesson.tests.find(t=>t.definitionKey==='erq')
 assert.equal(placement.available,false)
 assert.equal(placement.preferredEditionId,null)
 assert.throws(()=>resolveV16BatteryTarget(battery,{assignedRevision:1,catalogRelease:V16_RU_EDITION_RELEASE,lessonId:lesson.id,placementId:placement.placementId,definitionId:erq.pin.id}),/EDITION_UNAVAILABLE/)
 const missing=buildV16CourseBattery(course,{...args,publishedRows:rows.filter(r=>r.id!==V16_RU_EDITIONS[0].pin.id)})
 assert.equal(v16EnrollmentReadiness(missing).ready,false)
})
