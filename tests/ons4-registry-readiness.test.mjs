import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {ONS4_EN_V2} from '../data/assessments/professional-additions-2026.js'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getDefinitionById, getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {gaugeModel} from '../lib/assessments/dashboard-gauges.js'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
test('ONS4 catalog uses the exact new immutable English version and preserves the legacy identity',()=>{
 const {contentHash,...payload}=ONS4_EN_V2
 assert.equal('sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'),contentHash)
 assert.equal(getDefinitionById(payload.id),ONS4_EN_V2)
 assert.notEqual(getAssessmentDefinition(payload.key,'v1','en').id,payload.id)
 const visible=buildExplorerEntries({locale:'en',audience:'account'}).find(e=>e.key===payload.key)
 assert.equal(visible.definition.id,payload.id)
 const file=readFileSync(new URL('../supabase/seeds/ons4-en-v2-20261215.sql',import.meta.url),'utf8')
 const row=JSON.parse(file.split('$ons4_v2$')[1])
 assert.equal(canonicalJSON(row),canonicalJSON(ONS4_EN_V2))
 assert.doesNotMatch(file,/on conflict|UPDATE app\.assessment_versions|DELETE FROM/i)
})
test('ONS4 scores four separate items and shows the correct descriptive UK reporting categories in English and Russian',()=>{
 const d=ONS4_EN_V2
 for(let n=0;n<=10;n++){
  const a=Object.fromEntries(d.questions.map(q=>[q.id,n])),r=scoreAssessment(d,a)
  assert.equal(r.dimensions.length,4)
  for(const [i,dim] of r.dimensions.entries())for(const lang of ['en','ru']){
   assert.equal(dim.value,n)
   const reading=gaugeModel(dim,r,lang).rangeReading
   assert.deepEqual(reading.rows.map(b=>b.displayRange),i===3?['0–1','2–3','4–5','6–10']:['0–4','5–6','7–8','9–10'])
   assert.equal(reading.rows.filter(b=>b.current).length,1)
   assert.ok(reading.rows.every(b=>b.note.length>25))
   assert.match(reading.caution,lang==='ru'?/Четыре ответа не складываются/:/not added together/)
  }
 }
 assert.throws(()=>scoreAssessment(d,{[d.questions[0].id]:3}))
})
