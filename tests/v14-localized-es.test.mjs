import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {V14_LOCALIZED_ES_DEFINITIONS as defs} from '../data/assessments/v14-localized-es-v1.js'
import {V14_LOCALIZED_ES_PINS as pins,V14_LOCALIZED_IDS} from '../data/assessments/v14-localized-pins.mjs'
import {getDefinitionById,getAssessmentDefinition} from '../lib/assessments/definitions.js'
import {scoreAssessment} from '../lib/assessments/scoring.js'
import {interpretationBandModel} from '../lib/assessments/interpretation-registry.js'
import {registeredV14LocalizedIds} from '../lib/app/personality-v14-registration.mjs'
import {V14_COURSE_SLOTS as slots} from '../lib/app/personality-v14-course.mjs'
import {v14LocalizedEntries} from '../lib/app/personality-v14-localized-entry.mjs'
import {v13LibraryHref} from '../lib/app/personality-v13-journey.mjs'
import {buildExplorerEntries} from '../lib/assessments/test-explorer.js'
test('23 Spanish versions preserve numeric keys, exact source and server registration gate',()=>{
 assert.equal(defs.length,23)
 assert.equal(new Set(V14_LOCALIZED_IDS).size,V14_LOCALIZED_IDS.length)
 assert.ok(defs.every(d=>V14_LOCALIZED_IDS.includes(d.id)))
 assert.ok(V14_LOCALIZED_IDS.every(id=>['ru','es'].includes(getDefinitionById(id).instrumentLocale)))
 const en=buildExplorerEntries({locale:'en',audience:'account'}),es=buildExplorerEntries({locale:'es',audience:'account'})
 const exact=defs.map(d=>({id:d.id,definition:d,content_hash:d.contentHash,status:'published'}))
 const ids=registeredV14LocalizedIds(exact)
 assert.equal(ids.length,23)
 assert.deepEqual(registeredV14LocalizedIds([{...exact[0],status:'retired'},{...exact[1],content_hash:'wrong'},{...exact[2],definition:{...exact[2].definition,title:'wrong'}}]),[])
 const entries=v14LocalizedEntries(en,es,'es',ids),missing=v14LocalizedEntries(en,es,'es',[])
 for(const d of defs){
  const {contentHash,...payload}=d
  assert.equal(contentHash,'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex'))
  const original=getDefinitionById(d.source.translationSourceDefinitionId)
  assert.equal(original.contentHash,d.source.translationSourceContentHash)
  assert.equal(getAssessmentDefinition(d.key,'v1','es'),d)
  assert.deepEqual(d.questions.map(q=>({...q,text:''})),original.questions.map(q=>({...q,text:''})))
  assert.deepEqual(d.scoring,original.scoring);assert.deepEqual(d.factors,original.factors)
  for(const v of [d.answerScale.min,d.answerScale.max]){
   const answers=Object.fromEntries(d.questions.map(q=>[q.id,q.min??v]))
   const result=scoreAssessment(d,answers)
   assert.deepEqual(result.dimensions,scoreAssessment(original,answers).dimensions)
   for(const dimension of result.dimensions){
    const model=interpretationBandModel(result,dimension,'en')
    assert.equal(model.verified,true,d.key)
    assert.equal(model.basis,'descriptive',d.key)
    assert.deepEqual(model.bands,[])
    assert.ok(model.limitations.some(n=>n.includes('psychometric validation')))
    assert.equal(interpretationBandModel({...result,contentHash:'invalid'},dimension,'en').verified,false)
   }
  }
  const slot=slots.find(s=>s.definitionKey===d.key)
  assert.ok(slot.pins.some(p=>p.id===d.id))
  assert.equal(entries.find(e=>e.key===d.key).definition.id,d.id)
  assert.equal(entries.find(e=>e.key===d.key).guestEligible,false)
  assert.equal(v13LibraryHref(slot,pins[d.key],'es',missing),null)
  assert.ok(v13LibraryHref(slot,pins[d.key],'es',entries),d.key)
 }
 const sql=readFileSync(new URL('../supabase/seeds/v14-localized-es-20261208.sql',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(sql.split('$hh_v14_es$')[1].trim()),defs)
})
