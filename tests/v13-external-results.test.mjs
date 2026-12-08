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
