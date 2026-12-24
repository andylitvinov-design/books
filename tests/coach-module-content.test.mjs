import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_MODULE_REGISTRY as registry} from '../lib/coaching/coach-module-admission.mjs'
import {COACH_MODULE_PUBLIC_CONTENT as publicContent} from '../lib/coaching/coach-module-public-content.mjs'
import {COACH_MODULE_CORE_CONTENT as core} from '../lib/coaching/coach-module-core-content.mjs'
import {COACH_MODULE_DIALOGUE_CONTENT as dialogue} from '../lib/coaching/coach-module-dialogue-content.mjs'
import {COACH_MODULE_OPENING_CONTENT as opening} from '../lib/coaching/coach-module-opening-content.mjs'
import {CARMEN_PERSONA,CARMEN_PASSPORT,CARMEN_CHARACTER_V4,CARMEN_COMPACT_COPY} from '../lib/coaching/carmen-catalog-profile.mjs'
import {CLEOPATRA_PILOT} from '../lib/coaching/pilots/cleopatra.mjs'
import {CARMEN_OPENING_QUESTIONS} from '../lib/coaching/carmen-opening-questions.mjs'
const locales=['en','ru','es']
function localized(row){assert.ok(locales.every(l=>typeof row[l]==='string'&&row[l].trim()))}
test('every registered persona, including held modules, has complete immutable editorial projections',()=>{
 for(const id of registry.ids){
  const p=publicContent.get(id),c=core.get(id),d=dialogue.get(id),o=opening.get(id)
  assert.equal(p.persona.id,id);localized(p.persona.name);localized(p.persona.role)
  assert.equal(Object.keys(p.passport).length,7);Object.values(p.passport).forEach(localized)
  assert.equal(p.characterV4.length,4);assert.ok(p.characterV4.every(v=>v.length===3&&v.every(x=>typeof x==='string'&&x.trim())))
  assert.ok(c.core.values.length&&c.biography.events.length&&c.memory.length&&c.matrix.length===12)
  assert.ok(c.memory.flatMap(r=>r.entries).every(e=>c.biography.events.some(x=>x[0]===e.anchor)&&Object.hasOwn(c.memoryIndex,e.id)))
  assert.equal(d.characterSignature.length,10);assert.equal(Object.keys(d.signatureSpeech).length,10);assert.equal(d.practice.length,3)
  assert.ok(d.characterSignature.every(row=>row.id.startsWith(id+':character:')));d.characterSignature.forEach(localized)
  for(const rows of Object.values(d.signatureSpeech)){assert.ok(rows.length);rows.forEach(localized)}
  assert.equal(Object.keys(o.questions).length,6);const qs=Object.values(o.questions).flatMap(s=>Object.values(s).flat());assert.equal(qs.length,72);assert.equal(new Set(qs).size,72);assert.ok(qs.every(x=>x.endsWith('?')&&x.length<=230))
  assert.equal(Object.hasOwn(publicContent.project('persona'),id),registry.isAdmitted(id));assert.equal(Object.hasOwn(core.project('core'),id),registry.isAdmitted(id));assert.equal(Object.hasOwn(dialogue.project('dialogue'),id),registry.isAdmitted(id));assert.equal(Object.hasOwn(opening.project('questions'),id),registry.isAdmitted(id))
 }
})
test('Carmen exact editorial contracts and Cleopatra approved pilot selections are retained',()=>{
 const p=publicContent.get('carmen');assert.deepEqual(p,{persona:CARMEN_PERSONA,passport:CARMEN_PASSPORT,characterV4:CARMEN_CHARACTER_V4,compact:CARMEN_COMPACT_COPY});assert.deepEqual(opening.get('carmen').questions,CARMEN_OPENING_QUESTIONS)
 const cp=publicContent.get('cleopatra');assert.deepEqual(cp.persona.name,CLEOPATRA_PILOT.name);assert.deepEqual(cp.persona.methods,CLEOPATRA_PILOT.methods)
 for(const k of ['archetype','style','workStyle','mission','emotionalTone','signatureQuestion'])assert.deepEqual(cp.passport[k],CLEOPATRA_PILOT.passport[k]);assert.equal(registry.get('cleopatra').voices.ru,'Callirrhoe');assert.equal(registry.get('cleopatra').voices.en,'Callirrhoe');assert.equal(registry.get('cleopatra').voices.es,null)
})
