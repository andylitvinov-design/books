import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {V14_LOCALIZED_RU_DEFINITIONS as defs} from '../data/assessments/v14-localized-ru-v1.js'
import {V14_LOCALIZED_RU_PINS as pins} from '../data/assessments/v14-localized-pins.mjs'
import {getDefinitionById,getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {V14_COURSE_SLOTS as slots} from '../lib/app/personality-v14-course.mjs'
import {v14RussianEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
test('24 separate RU editions preserve the source order, anchors, exact scoring, provenance and safety',()=>{
 assert.equal(defs.length,24)
 assert.equal(new Set(defs.map(d=>d.id)).size,24)
 const entries=v14RussianEntries(buildExplorerEntries({locale:'en',audience:'account'}),buildExplorerEntries({locale:'ru',audience:'account'}),defs.map(d=>d.id))
 for(const d of defs){
  const {contentHash,...payload}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  const original=getDefinitionById(d.source.translationSourceDefinitionId)
  assert.equal(original.contentHash,d.source.translationSourceContentHash)
  assert.equal(getAssessmentDefinition(d.key,'v1','ru'),d)
  assert.deepEqual(d.questions.map(q=>({...q,text:''})),original.questions.map(q=>({...q,text:''})))
  assert.deepEqual(d.scoring,original.scoring);assert.deepEqual(d.factors,original.factors)
  assert.equal(d.responseAnchors.length,original.responseAnchors.length)
  for(const v of [d.answerScale.min,d.answerScale.max]){
   const answers=Object.fromEntries(d.questions.map(q=>[q.id,q.min??v]))
   const result=scoreAssessment(d,answers)
   assert.deepEqual(result.dimensions,scoreAssessment(original,answers).dimensions)
   for(const dimension of result.dimensions){
    const model=interpretationBandModel(result,dimension,'ru')
    assert.equal(model.verified,true,d.key)
    assert.equal(model.basis,'descriptive',d.key)
    assert.deepEqual(model.bands,[])
    assert.ok(model.limitations.some(n=>n.includes('валидация')))
    assert.equal(interpretationBandModel({...result,contentHash:'invalid'},dimension,'ru').verified,false)
   }
  }
  const slot=slots.find(s=>s.definitionKey===d.key)
  assert.ok(slot.pins.some(p=>p.id===d.id))
  const entry=entries.find(e=>e.key===d.key)
  assert.equal(entry.definition.id,d.id)
  assert.equal(entry.guestEligible,false)
  assert.ok(v13LibraryHref(slot,pins[d.key],'ru',entries)?.startsWith('/ru/app/tests?'),d.key)
 }
 const phq=defs.find(d=>d.key==='phq-9')
 assert.deepEqual(phq.questions[8].safety,getDefinitionById(phq.source.translationSourceDefinitionId).questions[8].safety)
 const sql=readFileSync(new URL('../supabase/seeds/v14-localized-ru-20261208.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(sql.split('$hh_v14_ru$')[1].trim()),defs)
})
