import test from 'node:test'
import assert from 'node:assert/strict'
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from '../lib/app/personality-assessment-v13.mjs'
import {journeyCards,journeyCurrent} from '../lib/app/personality-v13-course-path.mjs'
import {V13_EXTERNAL,hasExternalForm,externalDraft,readExternal,externalValues,externalRecorded,nextExternalPractice,displayedExternalValues} from '../lib/app/v13-external-results.mjs'
import {NATIVE_COURSE_COMPLETION_PINS} from '../data/assessments/native-course-completion-v1.mjs'
const slots=modules.flatMap(m=>m.lessons.flatMap(l=>l.tests)),id='11111111-1111-4111-8111-111111111111',date='2026-12-08T00:00:00.000Z'
test('all 31 planned slots and all 16 lessons have a canonical or explicitly external path',()=>{
 assert.equal(slots.length,31)
 assert.ok(slots.every(s=>s.pins.length>0||hasExternalForm(s)))
 const p=new Map(),cards=journeyCards(modules,p,true,s=>s.pins.length>0,false,null,s=>hasExternalForm(s)?{recorded:false}:null)
 assert.equal(cards.flatMap(c=>c.lessons).filter(l=>l.available&&l.actionable).length,16)
 assert.equal(journeyCurrent(cards).number,1)
 assert.ok(cards.flatMap(c=>c.lessons).every(l=>!l.done&&!l.practiceDone))
})
test('external records are range-checked, scoped, separate from verified completion',()=>{
 for(const [key,form] of Object.entries(V13_EXTERNAL)){
  const raw=Object.fromEntries(form.fields.map(f=>[f.key,String(f.min)])),target=form.targets?'partner':null
  for(const locale of ['en','ru','es']){
   const d=externalDraft(key,raw,target,locale,id,date,'UTC')
   assert.equal(readExternal(d),null)
   const r=readExternal({...d,revision:1});assert.equal(r.key,key)
   assert.equal(displayedExternalValues(r).length,form.fields.length)
   assert.equal(readExternal({...d,revision:1,tags:['sd-v13-run-link-v1']}),null)
   assert.equal(externalValues(key,{...raw,[form.fields[0].key]:String(form.fields[0].max+1)},target),null)
  }
 }
 assert.equal(externalValues('ecr-rs',{avoidance:'6',anxiety:'3'},null),null)
 const cards=journeyCards(modules,new Map(),true,()=>false,false,null,s=>hasExternalForm(s)?{recorded:true}:null)
 assert.equal(cards[1].lessons[1].practiceDone,true)
 assert.equal(cards[1].lessons[1].done,false)
 assert.equal(nextExternalPractice(modules[1].lessons[1],[],[]).definitionKey,'ecr-rs')
})

import {V14_COURSE_MODULES,V14_COURSE_SLOTS,V14_EXTERNAL_SOURCE_SLOTS,V14_COURSE_X,v14ReuseHistory} from '../lib/app/personality-v14-course.mjs'
import {PERSONALITY_STAR_AXES} from '../lib/app/personality-star.mjs'
import {v13LessonForSlot,v14Lesson,nextV13Practice} from '../lib/app/personality-v13-lesson-flow.mjs'
import {v13OwnedHistory,v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {buildAssessmentResultReport} from '../lib/assessments/result-report.js'
import {gaugeModel} from '../lib/assessments/dashboard-gauges.js'
test('V14.1 §16.1–16.9 exact A/B plan, all 48 rays, no legacy loss or repeated X',()=>{
 const lessons=V14_COURSE_MODULES.flatMap(m=>m.lessons)
 assert.equal(lessons.length,16)
 assert.equal(V14_COURSE_SLOTS.length,56)
 assert.equal(lessons.flatMap(l=>l.basicTests).length,25)
 assert.equal(lessons.flatMap(l=>l.optionalTests).length,31)
 assert.equal(new Set(V14_COURSE_SLOTS.map(s=>s.definitionKey)).size,56)
 assert.equal(new Set(V14_COURSE_SLOTS.map(s=>s.slotId)).size,56)
 assert.ok(slots.filter(s=>s.definitionKey!=='who-5').every(s=>V14_COURSE_SLOTS.some(v=>v.slotId===s.slotId&&v.definitionKey===s.definitionKey&&s.pins.every(p=>v.pins.some(x=>JSON.stringify(x)===JSON.stringify(p))))))
 assert.deepEqual(lessons[0].basicTests.map(s=>s.definitionKey),['ipip-via-r-zest-4'])
 assert.deepEqual(lessons[0].optionalTests.map(s=>s.definitionKey),['phq-9','gad-7','hh-current-state'])
 assert.equal(v13LessonForSlot('v13.1-l04:cdc-hrqol-4'),16)
 assert.equal(v14Lesson(16).lesson.tests.some(s=>s.definitionKey==='cdc-hrqol-4'),true)
 assert.equal(V14_COURSE_X.axisIds.length,7)
 assert.ok(PERSONALITY_STAR_AXES.every(a=>V14_COURSE_X.axisIds.includes(a.id)||V14_COURSE_SLOTS.some(s=>s.axisIds.includes(a.id))))
 for(const a of PERSONALITY_STAR_AXES.filter(a=>a.status==='registered'))assert.ok(V14_COURSE_SLOTS.some(s=>s.definitionKey===a.key&&a.pins.every(p=>s.pins.some(x=>x.id===p.id&&x.contentHash===p.contentHash))),a.key)
 const map=new Map(V14_COURSE_SLOTS.map(s=>[s.slotId,{measured:[],started:[]}]))
 const slot=lessons[0].basicTests[0],p=slot.pins[0]
 const r={id:'known',accountId:'owner',definitionKey:slot.definitionKey,definitionId:p.id,definitionVersion:p.version,instrumentLocale:p.locale,translationVersion:p.translationVersion,scoringVersion:p.scoringVersion,contentHash:p.contentHash}
 const entry={key:slot.definitionKey,selectable:true,free:true,rightsStatus:'cleared',definition:{key:slot.definitionKey,id:p.id,version:p.version,instrumentLocale:p.locale,translationVersion:p.translationVersion,scoringVersion:p.scoringVersion,contentHash:p.contentHash,questions:Array(p.questionCount).fill({})}}
 assert.equal(nextV13Practice(lessons[0],map,true,'en',{en:[entry]}).slot.slotId,slot.slotId)
 v14ReuseHistory(map,[r,{...r,accountId:'other'},{...r,contentHash:'wrong'}],'owner',v13OwnedHistory,()=>true)
 assert.deepEqual(map.get(slot.slotId).measured,[])
 assert.deepEqual(map.get(slot.slotId).history,[r])
 assert.equal(nextV13Practice(lessons[0],map,true,'en',{en:[entry]}),null)
 const c=journeyCards(V14_COURSE_MODULES,map,true,()=>true,false,null,()=>null)
 assert.equal(c[0].lessons[0].done,false)
 assert.equal(c[0].lessons[0].actionable,false)
})

test('V14 current plan: every basic and optional slot has an exact native pin or source-linked private import',()=>{
 assert.equal(V14_COURSE_SLOTS.length,56)
 assert.ok(V14_COURSE_SLOTS.find(s=>s.definitionKey==='brs').pins.length)
 assert.equal(hasExternalForm(V14_COURSE_SLOTS.find(s=>s.definitionKey==='brs')),false)
 for(const [key,pins] of Object.entries(NATIVE_COURSE_COMPLETION_PINS)){
  const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===key)
  assert.equal(slot.registryStatus,'registered-reference')
  assert.deepEqual(slot.pins,Object.values(pins))
  assert.equal(hasExternalForm(slot),false)
  const legacy=V14_EXTERNAL_SOURCE_SLOTS.find(s=>s.definitionKey===key)
  assert.ok(hasExternalForm(legacy),key+' keeps its pre-native external identity')
  const form=V13_EXTERNAL[key],raw=Object.fromEntries(form.fields.map(f=>[f.key,String(f.max)]))
  const entry={...externalDraft(key,raw,null,'es',id,date,'UTC'),revision:1}
  const record=readExternal(entry)
  assert.ok(record,key+' historical external record remains readable')
  assert.equal(displayedExternalValues(record).length,form.fields.length)
  assert.equal(externalRecorded([entry],slot),false,key+' external history cannot complete its native slot')
 }
 assert.ok(V14_COURSE_SLOTS.every(s=>s.pins.length||hasExternalForm(s)))
 const cards=journeyCards(V14_COURSE_MODULES,new Map(),true,s=>s.pins.length>0,false,null,s=>hasExternalForm(s)?{recorded:false}:null)
 assert.equal(cards.flatMap(c=>c.lessons).filter(l=>l.actionable).length,16)
 for(const [key,n] of [['iri-28',4],['icq-15',5],['sccs-12',1],['bpnsfs-24',6]]){
  const form=V13_EXTERNAL[key],slot=V14_COURSE_SLOTS.find(s=>s.definitionKey===key)
  assert.ok(hasExternalForm(slot));assert.equal(form.fields.length,n)
  const raw=Object.fromEntries(form.fields.map(f=>[f.key,String(f.max)]))
  const record=readExternal({...externalDraft(key,raw,null,'es',id,date,'UTC'),revision:1})
  assert.ok(record)
  assert.equal(displayedExternalValues(record).length,n)
 }
})


test('external score projection applies polarity per construct without changing stored values or neutral profiles',()=>{
 for(const [key,field,expected] of [
 ['brs','resilience','higher-reported-resource'],['ders-16','total','lower-reported-difficulty'],
 ['saps','standards','non-normative'],['saps','discrepancy','lower-reported-difficulty'],
 ['mlq','presence','higher-reported-resource'],['mlq','search','non-normative'],
 ['pvq-21','power','non-normative'],['bpnsfs-24','autonomy_satisfaction','higher-reported-resource'],
 ['bpnsfs-24','autonomy_frustration','lower-reported-difficulty']
 ]){
 const form=V13_EXTERNAL[key],values=Object.fromEntries(form.fields.map(f=>[f.key,f.min])),record={key,values}
 const before=JSON.stringify(record),d=displayedExternalValues(record).find(f=>f.key===field),spec=form.fields.find(f=>f.key===field)
 assert.equal(d.direction,expected);assert.equal(d.value,spec.min/spec.divisor);assert.equal(d.max,spec.max/spec.divisor)
 assert.equal(JSON.stringify(record),before)
 }
})

test('lesson one launches the independent original five-question HH check-in inline, never as WHO-5',()=>{
 const lesson=v14Lesson(1).lesson
 const slot=lesson.optionalTests.find(s=>s.definitionKey==='hh-current-state')
 assert.equal(slot.slotId,'v13.1-l01:hh-current-state')
 assert.equal(hasExternalForm(slot),false)
 assert.equal(lesson.tests.some(s=>s.definitionKey==='who-5'),false)
 for(const pin of slot.pins){
  const entries=buildExplorerEntries({locale:pin.locale,audience:'account'})
  assert.match(v13LibraryHref(slot,pin,pin.locale,entries),/test=hh-current-state/)
  assert.equal(v13LibraryHref(slot,pin,pin.locale,[]),null)
  const d=getDefinitionById(pin.id)
  assert.equal(d.questions.length,5)
  assert.equal(d.source.status,'non-diagnostic-not-validated-clinical-scale')
  const result=scoreAssessment(d,Object.fromEntries(d.questions.map(q=>[q.id,5])))
  assert.equal(result.definitionKey,'hh-current-state')
  assert.equal(result.dimensions.length,5)
  assert.equal(buildAssessmentResultReport(result,pin.locale).sections.length,5)
  for(const dimension of result.dimensions)assert.ok(gaugeModel(dimension,result,pin.locale).rangeReading.rows.every(r=>r.displayRange&&r.note))
 }
})
