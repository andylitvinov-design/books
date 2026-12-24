import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { V13_ADDITIONAL_DEFINITIONS as definitions, V13_ADDITIONAL_CATALOG as catalog } from '../data/assessments/personality-v13-source-additions.js'
import {V14_LOCALIZED_PINS} from '../data/assessments/v14-localized-pins.mjs'
import { canonicalJSON } from '../lib/assessments/contracts.js'
import { getDefinitionById, getAssessmentDefinition } from '../lib/assessments/definitions.js'
import { scoreAssessment } from '../lib/assessments/scoring.js'
import { PERSONALITY_ASSESSMENT_V13_SLOTS as slots } from '../lib/app/personality-assessment-v13.mjs'
import { compareV13Measurements } from '../lib/app/personality-assessment-v13-registry.mjs'
test('original forms match immutable seed and course slot',()=>{
 const sql=readFileSync(new URL('../supabase/seeds/personality-v13-source-additions-20261205.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(sql.split('$forms$')[1]),definitions)
 assert.equal(definitions.reduce((n,d)=>n+d.questions.length,0),56)
 for(const d of definitions){
  const {contentHash,...content}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(content)).digest('hex'))
  assert.deepEqual(getDefinitionById(d.id),d)
  assert.deepEqual(getAssessmentDefinition(d.key,'v1','en'),d)
  const pin=V14_LOCALIZED_PINS.ru[d.key]
  if(pin){
   const translated=getAssessmentDefinition(d.key,'v1','ru')
   assert.notEqual(translated.id,d.id)
   assert.equal(translated.instrumentLocale,'ru')
   assert.equal(translated.id,pin.id)
   assert.equal(translated.contentHash,pin.contentHash)
   assert.equal(translated.questions.length,d.questions.length)
   assert.equal(translated.source.translationSourceDefinitionId,d.id)
   assert.equal(translated.source.translationSourceContentHash,d.contentHash)
  }else assert.throws(()=>getAssessmentDefinition(d.key,'v1','ru'),/UNKNOWN_INSTRUMENT/)
  const slot=slots.find(s=>s.definitionKey===d.key)
  assert.equal(slot.pins[0].contentHash,contentHash)
  assert.equal(slot.pins[0].questionCount,d.questions.length)
  const entry=catalog.find(c=>c.key===d.key)
  assert.equal(entry.guestEligible,false)
  assert.equal(entry.starterEligible,false)
  assert.equal(entry.explicitOptIn,true)
  assert.equal(entry.registrationRequired,true)
  const ids=d.scoring.dimensions.flatMap(s=>s.items)
  assert.equal(d.scoring.dimensions.length,8)
  assert.equal(ids.length,d.questions.length)
  assert.deepEqual([...new Set(ids)].sort(),d.questions.map(q=>q.id).sort())
 }
})
test('independent octants and reverse-scoring, no composite',()=>{
 for(const d of definitions){
  const ipc=d.key==='ipip-ipc-32'
  const low=Object.fromEntries(d.questions.map(q=>[q.id,d.answerScale.min]))
  const high=Object.fromEntries(d.questions.map(q=>[q.id,d.answerScale.max]))
  const a=scoreAssessment(d,low),b=scoreAssessment(d,high)
  assert.equal(a.dimensions.length,8)
  for(let i=0;i<8;i++){
   const spec=d.scoring.dimensions[i],reverse=spec.reverseItems.length>0
   assert.equal(a.dimensions[i].value,ipc?1:reverse?15:0)
   assert.equal(b.dimensions[i].value,ipc?5:reverse?0:15)
   assert.equal(a.dimensions[i].direction,'non-normative')
  }
  assert.equal(d.scoring.dimensions.flatMap(s=>s.reverseItems).length,ipc?0:6)
  assert.throws(()=>scoreAssessment(d,{}),/REQUIRED_ANSWER/)
  assert.throws(()=>scoreAssessment(d,{...low,[d.questions[0].id]:6}),/INVALID_ANSWER/)
  const accountId=randomUUID(),slot=slots.find(s=>s.definitionKey===d.key)
  const prior={...a,id:randomUUID(),accountId,measurementAt:'2026-11-01T12:00:00Z'}
  const current={...b,id:randomUUID(),accountId,measurementAt:'2026-12-01T12:00:00Z'}
  const delta=compareV13Measurements(slot.slotId,current,prior)
  assert.equal(delta.length,8)
  for(let i=0;i<8;i++)assert.equal(delta[i].delta,b.dimensions[i].value-a.dimensions[i].value)
  assert.throws(()=>compareV13Measurements(slot.slotId,{...current,accountId:randomUUID()},prior),/OWNER_MISMATCH/)
 }
})

// Preserve actual account-only boundaries after adding source-pinned course methods.
test('new sources remain excluded from public starter and guest administration',()=>{
 for(const row of catalog){assert.equal(row.guestEligible,false);assert.equal(row.starterEligible,false);assert.equal(row.explicitOptIn,true)}
})
