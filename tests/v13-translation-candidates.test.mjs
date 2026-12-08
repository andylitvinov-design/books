import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {compileV13Candidates} from '../scripts/compile-v13-translation-candidates.mjs'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {PERSONALITY_ASSESSMENT_V13_SLOTS as slots} from '../lib/app/personality-assessment-v13.mjs'
test('translation review package is exact, complete for selected sources, and never mutates published forms',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../docs/assessments/v13-translation-candidates-20261208.json',import.meta.url),'utf8'))
 const forms=compileV13Candidates()
 assert.equal(forms.length,20)
 assert.equal(new Set(forms.map(f=>f.candidateHash)).size,forms.length)
 assert.equal(new Set([...manifest.candidates,...manifest.officialSourceQueue].map(f=>f.key)).size,20)
 for(const f of forms){
  const original=getDefinitionById(f.sourceDefinitionId)
  assert.equal(original.instrumentLocale,'en')
  assert.equal(f.questions.length,original.questions.length)
  assert.deepEqual(f.questions.map(q=>({...q,text:''})),original.questions.map(q=>({...q,text:''})))
  assert.deepEqual(f.scoring,original.scoring)
  assert.deepEqual(f.factors,original.factors)
  assert.deepEqual(f.answerScale,original.answerScale)
  assert.equal(f.responseAnchors.length,original.responseAnchors.length)
  for(const v of [original.answerScale.min,original.answerScale.max]){
   const answers=Object.fromEntries(original.questions.map(q=>[q.id,q.min??v]))
   const translated={...original,questions:f.questions,responseAnchors:f.responseAnchors}
   assert.throws(()=>scoreAssessment(translated,answers),/INVALID_PROVENANCE/) // review-only drafts are intentionally not registered
  }
  assert.ok(!slots.find(s=>s.definitionKey===f.key).pins.some(p=>p.contentHash===f.candidateHash))
 }
})
