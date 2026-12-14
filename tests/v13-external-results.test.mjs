import test from 'node:test'
import assert from 'node:assert/strict'
import {PERSONALITY_ASSESSMENT_V13_MODULES as modules} from '../lib/app/personality-assessment-v13.mjs'
import {journeyCards,journeyCurrent} from '../lib/app/personality-v13-course-path.mjs'
import {V13_EXTERNAL,hasExternalForm,externalDraft,readExternal,externalValues,nextExternalPractice,displayedExternalValues} from '../lib/app/v13-external-results.mjs'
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

import {V14_COURSE_MODULES,V14_COURSE_SLOTS,V14_COURSE_X,v14ReuseHistory} from '../lib/app/personality-v14-course.mjs'
import {PERSONALITY_STAR_AXES} from '../lib/app/personality-star.mjs'
import {v13LessonForSlot,v14Lesson,nextV13Practice} from '../lib/app/personality-v13-lesson-flow.mjs'
import {v13OwnedHistory} from '../lib/app/personality-v13-journey.mjs'
test('V14.1 §16.1–16.9 exact A/B plan, all 48 rays, no legacy loss or repeated X',()=>{
 const lessons=V14_COURSE_MODULES.flatMap(m=>m.lessons)
 assert.equal(lessons.length,16)
 assert.equal(V14_COURSE_SLOTS.length,56)
 assert.equal(lessons.flatMap(l=>l.basicTests).length,25)
 assert.equal(lessons.flatMap(l=>l.optionalTests).length,31)
 assert.equal(new Set(V14_COURSE_SLOTS.map(s=>s.definitionKey)).size,56)
 assert.equal(new Set(V14_COURSE_SLOTS.map(s=>s.slotId)).size,56)
 assert.ok(slots.every(s=>V14_COURSE_SLOTS.some(v=>v.slotId===s.slotId&&v.definitionKey===s.definitionKey&&s.pins.every(p=>v.pins.some(x=>JSON.stringify(x)===JSON.stringify(p))))))
 assert.deepEqual(lessons[0].basicTests.map(s=>s.definitionKey),['ipip-via-r-zest-4'])
 assert.deepEqual(lessons[0].optionalTests.map(s=>s.definitionKey),['phq-9','gad-7','who-5'])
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
 assert.equal(V14_COURSE_SLOTS.filter(s=>!s.pins.length).length,18)
 assert.ok(V14_COURSE_SLOTS.every(s=>s.pins.length||hasExternalForm(s)))
 const cards=journeyCards(V14_COURSE_MODULES,new Map(),true,s=>s.pins.length>0,false,null,s=>hasExternalForm(s)?{recorded:false}:null)
 assert.equal(cards.flatMap(c=>c.lessons).filter(l=>l.actionable).length,16)
 for(const [key,n] of [['iri-28',4],['icq-15',5],['sccs-12',1],['bpnsfs-24',6],['vq-10',2],['bscs-13',1],['psy-flex-6',1]]){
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
