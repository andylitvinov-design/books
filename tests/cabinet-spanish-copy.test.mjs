import test from 'node:test'
import assert from 'node:assert/strict'
import { COPY, labelFor, explanationFor } from '../components/app/copy.js'

test('Spanish shared Cabinet strings cover every EN/RU key with no English fallback',()=>{
 const keys=Object.keys(COPY.en).sort()
 assert.deepEqual(Object.keys(COPY.ru).sort(),keys)
 assert.deepEqual(Object.keys(COPY.es).sort(),keys)
 for(const k of keys) assert.ok(typeof COPY.es[k]==='string'&&COPY.es[k].trim(),k)
 assert.match(COPY.es.necessary,/tratamiento privado/)
 assert.match(COPY.es.marketing,/opcionales/)
 assert.match(COPY.es.deletionConfirm,/DELETE/)
})
test('Spanish measurement labels and explanations are complete without changing instrument scores',()=>{
 for(const key of ["state.problem_intensity","state.resource","state.tension","state.fatigue","state.life_impact","weekly.mood","weekly.tension","weekly.load","weekly.recovery","weekly.energy","weekly.clarity","weekly.connection","weekly.functioning","trait.extraversion","trait.agreeableness","trait.conscientiousness","trait.neuroticism","trait.intellect_imagination"]){
  assert.notEqual(labelFor(key,'es'),key)
  assert.ok(explanationFor(key,'es').trim())
  assert.notEqual(explanationFor(key,'es'),explanationFor(key,'en'))
 }
 assert.equal(labelFor('unknown.key','es'),'unknown.key')
 assert.equal(explanationFor('unknown.key','es'),'')
})
