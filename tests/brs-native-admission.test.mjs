import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {BRS_NATIVE_CANDIDATES,BRS_NATIVE_DEFINITIONS,BRS_NATIVE_PINS,BRS_NATIVE_CATALOG} from '../data/assessments/brs-native-v1.mjs'
import {V14_COURSE_SLOTS} from '../lib/app/personality-v14-course.mjs'
import {PERSONALITY_STAR_AXES} from '../lib/app/personality-star.mjs'
import {getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {hasExternalForm} from '../lib/app/v13-external-results.mjs'

test('BRS candidates preserve six exact item identities, provenance and exhaustive keyed scoring geometry',()=>{
 assert.equal(BRS_NATIVE_CANDIDATES.length,3)
 for(const d of BRS_NATIVE_CANDIDATES){
  const {contentHash,...body}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(body)).digest('hex'))
  assert.equal(d.questions.length,6)
  assert.equal(d.responseAnchors.length,5)
  assert.ok(d.questions.every(q=>q.required===true))
  const spec=d.scoring.dimensions[0]
  assert.deepEqual(spec.reverseItems,['brs2','brs4','brs6'])
  assert.equal(spec.method,'mean')
  assert.deepEqual([spec.min,spec.max],[1,5])
  for(let index=0;index<5**6;index++){
   let code=index
   const values=Array.from({length:6},()=>{const v=1+code%5;code=Math.floor(code/5);return v})
   const expected=(values[0]+6-values[1]+values[2]+6-values[3]+values[4]+6-values[5])/6
   const actual=spec.items.reduce((sum,id,i)=>sum+(spec.reverseItems.includes(id)?6-values[i]:values[i]),0)/6
   assert.equal(actual,expected)
   assert.ok(actual>=1&&actual<=5)
   if(BRS_NATIVE_DEFINITIONS.includes(d)){
    const answers=Object.fromEntries(d.questions.map((q,i)=>[q.id,values[i]]))
    assert.equal(scoreAssessment(d,answers).dimensions[0].value,Math.round(expected*100)/100)
   }
  }
 }
})
test('BRS remains external while unapproved and uses existing native registry only after exact admission',()=>{
 const slot=V14_COURSE_SLOTS.find(s=>s.definitionKey==='brs')
 const ray=PERSONALITY_STAR_AXES.find(a=>a.key==='brs')
 assert.equal(slot.lesson,2)
 assert.equal(slot.tier,'A')
 if(!BRS_NATIVE_PINS.en){
  assert.equal(BRS_NATIVE_DEFINITIONS.length,0)
  assert.equal(BRS_NATIVE_CATALOG.length,0)
  assert.equal(slot.pins.length,0)
  assert.equal(slot.registryStatus,'source-review')
  assert.equal(ray.status,'review')
  assert.equal(hasExternalForm(slot),true)
  assert.throws(()=>getAssessmentDefinition('brs','v1','en'))
 }else{
  assert.equal(slot.registryStatus,'registered-reference')
  assert.equal(ray.dimension,'resources.brs.resilience')
  assert.equal(hasExternalForm(slot),false)
  for(const d of BRS_NATIVE_DEFINITIONS){
   assert.equal(getAssessmentDefinition('brs','v1',d.instrumentLocale),d)
   assert.ok(slot.pins.some(p=>p.id===d.id&&p.contentHash===d.contentHash))
   assert.ok(ray.pins.some(p=>p.id===d.id&&p.contentHash===d.contentHash))
  }
 }
})
