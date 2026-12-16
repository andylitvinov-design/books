import {V16_RU_CANONICAL_IDS} from '../data/assessments/v16-russian-canonical-definitions.mjs'
import {V16_RU_EDITIONS} from '../lib/app/personality-v16-russian-release.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {V16_CATALOG,compileV16Course} from '../lib/app/personality-v16-modular.mjs'
import {compileV16TranslationCandidates} from '../scripts/compile-v16-translation-candidates.mjs'
import {V16_RUSSIAN_REVIEW_DEFINITIONS} from '../data/assessments/v16-russian-review-definitions.mjs'
import {V16_RUSSIAN_LABELS} from '../lib/app/personality-v16-russian-labels.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
const inventory=JSON.parse(readFileSync(new URL('../docs/assessments/v16-ru-edition-inventory-20261209.json',import.meta.url),'utf8'))
test('all default 48 RU edition references, 398 items, no duplicate legacy editions',()=>{
 const active=compileV16Course(V16_CATALOG.defaultRevision).active
 assert.deepEqual(inventory.methods.map(m=>m.key),active.map(p=>p.key))
 assert.equal(inventory.methods.reduce((s,m)=>s+m.pin.questionCount,0),398)
 assert.equal(new Set(inventory.methods.map(m=>m.pin.id)).size,48)
 assert.deepEqual(['published','v14-pr-6441','v16-review'].map(s=>inventory.methods.filter(m=>m.source===s).length),[1,21,26])
 for(const m of inventory.methods){assert.equal(m.pin.locale,'ru');assert.equal(m.title,V16_RUSSIAN_LABELS[m.key]);assert.equal(m.publicationHold,m.source!=='published')}
})
test('Russian sources preserve all scoring rules; only canonical editions can be scored',()=>{
 const compiled=compileV16TranslationCandidates('ru')
 assert.equal(compiled.length,26)
 assert.deepEqual(V16_RUSSIAN_REVIEW_DEFINITIONS,compiled.map(c=>c.definition))
 for(const d of V16_RUSSIAN_REVIEW_DEFINITIONS){
  const {contentHash,...payload}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  const original=getDefinitionById(d.source.translationSourceDefinitionId)
  const edition=V16_RU_EDITIONS.find(e=>e.pin.id===d.id)
  assert.equal(edition.key,d.key)
  assert.equal(d.source.translationSourceContentHash,original.contentHash)
  for(const key of ['scoringKey','scoringVersion','scoring','answerScale','factors','timeframe'])assert.deepEqual(d[key],original[key],d.key)
  const shape=q=>Object.fromEntries(Object.entries(q).filter(([key])=>!['text','responseAnchors'].includes(key)))
  assert.deepEqual(d.questions.map(shape),original.questions.map(shape),d.key)
  for(const pattern of [0,1,2]){
   const answers=Object.fromEntries(d.questions.map((q,i)=>{const lo=q.min??d.answerScale.min,hi=q.max??d.answerScale.max;return [q.id,pattern===0?lo:pattern===1?hi:lo+(i%(hi-lo+1))]}))
   if(d.key==='cdc-hrqol-4'&&answers['hrqol4.02']===0&&answers['hrqol4.03']===0)answers['hrqol4.04']=0
   const expected=scoreAssessment(original,answers).dimensions
   if(edition.stage==='source-review-hold'){
    assert.equal(V16_RU_CANONICAL_IDS.includes(d.id),false)
    assert.throws(()=>scoreAssessment(d,answers),/UNKNOWN_INSTRUMENT/,d.key)
   }else{
    assert.equal(edition.stage,'review-candidate')
    assert.deepEqual(scoreAssessment(d,answers).dimensions,expected,d.key)
   }
  }
 }
})
test('Held drafts are not canonical; reviewed versions are exact',()=>{
 const mhc=V16_RUSSIAN_REVIEW_DEFINITIONS.find(d=>d.key==='mhc-sf')
 assert.equal(mhc.source.translationReleaseReview.publicationHold,true)
 assert.match(mhc.questions[5].text,/всех людей/)
 assert.equal(mhc.questions.length,14)
 assert.equal(mhc.responseAnchors.length,6)
 assert.equal(V16_RU_CANONICAL_IDS.length,21)
 for(const d of V16_RUSSIAN_REVIEW_DEFINITIONS){if(V16_RU_CANONICAL_IDS.includes(d.id))assert.equal(getDefinitionById(d.id),d);else assert.throws(()=>getDefinitionById(d.id),/UNKNOWN_INSTRUMENT/)}
})
