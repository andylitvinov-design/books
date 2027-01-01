import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { PERSONALITY_ASSESSMENT_V13_MODULES as modules, PERSONALITY_ASSESSMENT_V13_SLOTS as slots } from '../lib/app/personality-assessment-v13.mjs'
import { resolveV13Reference, v13QuestionInventory, compareV13Measurements } from '../lib/app/personality-assessment-v13-registry.mjs'
import { getDefinitionById } from '../lib/assessments/definitions.js'
import { scoreAssessment } from '../lib/assessments/scoring.js'

function dbRow(slot,pin) {
  const d=getDefinitionById(pin.id)
  return {id:pin.id,status:'published',definition_key:slot.definitionKey,
    instrument_locale:pin.locale,definition_version:pin.version,
    translation_version:pin.translationVersion,scoring_version:pin.scoringVersion,
    content_hash:pin.contentHash,questions:d.questions,definition:d}
}
test('V13.1 preserves 4 modules, 16 lessons and 31 distinct slots',()=>{
  assert.equal(modules.length,4)
  assert.ok(modules.every(m=>m.lessons.length===4))
  assert.equal(slots.length,31)
  assert.equal(new Set(slots.map(s=>s.slotId)).size,31)
  // Preserve the original registry and the subsequently pinned GSE/BRS editions separately.
  const originalKeys=['phq-9','gad-7','k6','cbi-personal','erq','ipip-attending-to-emotions-10','brief-maia-2','cdc-hrqol-4','mspss','ipip-empathic-concern-10','ipip-responsive-distress-10','ipip-ipc-32','rses-10','scs-sf','mini-ipip-20','ipip-locus-of-control-internality-10','ipip-aspect-industriousness-10','ipip-optimism-10','cfpb-financial-wellbeing-5']
  const original=slots.filter(s=>originalKeys.includes(s.definitionKey))
  assert.deepEqual(original.map(s=>s.definitionKey),originalKeys)
  assert.equal(original.filter(s=>s.pins.length).length,19)
  assert.equal(original.flatMap(s=>s.pins).length,20)
  assert.equal(original.flatMap(s=>s.pins).reduce((n,p)=>n+p.questionCount,0),226)
  assert.deepEqual(slots.filter(s=>s.definitionKey==='gse-10').flatMap(s=>s.pins.map(p=>[s.slotId,p.id,p.locale,p.questionCount])),[
    ['v13.1-l13:gse','6b3e1ac6-397d-48a9-bfcd-29afec6f0410','en',10],
  ])
  assert.ok(slots.every(s=>s.admission==='review-required'))
})
test('all pinned source forms have exact registered questions and valid response ranges',()=>{
  assert.equal(v13QuestionInventory().length,31)
  for(const s of slots) for(const p of s.pins) {
    const resolved=resolveV13Reference(s.slotId,p.locale,dbRow(s,p))
    const d=resolved.definition
    assert.equal(resolved.admitted,false)
    assert.equal(d.questions.length,p.questionCount)
    assert.equal(new Set(d.questions.map(q=>q.id)).size,p.questionCount)
    const answers=Object.fromEntries(d.questions.map(q=>[q.id,q.min??d.answerScale.min]))
    const scored=scoreAssessment(d,answers)
    assert.equal(scored.definitionId,p.id)
    assert.ok(scored.dimensions.length>0)
    assert.ok(scored.dimensions.every(x=>Number.isFinite(x.value)&&x.value>=x.min&&x.value<=x.max))
  }
})
test('missing instruments, locale fallback, altered rows and altered questions fail closed',()=>{
  const s=slots.find(s=>s.definitionKey==='phq-9'),p=s.pins[0],r=dbRow(s,p)
  assert.throws(()=>resolveV13Reference(s.slotId,'es',r),/INSTRUMENT_LOCALE_NOT_REGISTERED/)
  const unavailable=slots.find(slot=>!slot.pins.length)
  assert.ok(unavailable)
  assert.throws(()=>resolveV13Reference(unavailable.slotId,'en',r),/INSTRUMENT_LOCALE_NOT_REGISTERED/)
  assert.throws(()=>resolveV13Reference(s.slotId,p.locale,{...r,status:'retired'}),/COURSE_REGISTRY_VERSION_MISMATCH/)
  assert.throws(()=>resolveV13Reference(s.slotId,p.locale,{...r,content_hash:'changed'}),/COURSE_REGISTRY_VERSION_MISMATCH/)
  assert.throws(()=>resolveV13Reference(s.slotId,p.locale,{...r,questions:r.questions.slice(1)}),/COURSE_QUESTION_BANK_MISMATCH/)
})
test('history compares separate same-owner compatible measurements, never replaces prior',()=>{
  const s=slots.find(s=>s.definitionKey==='gad-7'),d=getDefinitionById(s.pins.find(p=>p.locale==='en').id)
  const accountId=randomUUID()
  function make(value,date,owner=accountId,definition=d) {
    const answers=Object.fromEntries(definition.questions.map(q=>[q.id,value]))
    return {...scoreAssessment(definition,answers),id:randomUUID(),accountId:owner,measurementAt:date}
  }
  const before=make(2,'2026-11-01T12:00:00.000Z'),after=make(1,'2026-12-01T12:00:00.000Z')
  const delta=compareV13Measurements(s.slotId,after,before)
  assert.equal(delta[0].delta,-7)
  assert.equal(delta[0].prior,14)
  assert.throws(()=>compareV13Measurements(s.slotId,before,after),/COURSE_INVALID_MEASUREMENT_ORDER/)
  assert.throws(()=>compareV13Measurements(s.slotId,{...after,accountId:randomUUID()},before),/OWNER_MISMATCH/)
  const russian=getDefinitionById(s.pins.find(p=>p.locale==='ru').id)
  assert.throws(()=>compareV13Measurements(s.slotId,make(1,'2026-12-01T12:00:00.000Z',accountId,russian),before),/INCOMPATIBLE_RESULTS/)
})
