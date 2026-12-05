import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {psychosomaticsDraftTemplates} from '../lib/coaching/psychosomatics-draft-templates.mjs'
import {PSYCHOSOMATICS_SESSIONS,psychosomaticsPreview} from '../lib/coaching/psychosomatics-product.mjs'
import {validateProtocolTemplate} from '../lib/coaching/protocol-template-contract.mjs'
test('seven authoring templates have exact editorial identities, durations, localized fields and consent gates',()=>{
 const ts=psychosomaticsDraftTemplates()
 assert.equal(ts.length,7)
 assert.deepEqual(ts.map(t=>t.sessionId),PSYCHOSOMATICS_SESSIONS.map(s=>s.id))
 assert.deepEqual(ts.map(t=>t.coachId),PSYCHOSOMATICS_SESSIONS.map(s=>s.coachId))
 for(const t of ts){
  assert.equal(validateProtocolTemplate(t),t)
  assert.equal(t.durationSeconds,900);assert.equal(t.minuteDots,15)
  assert.deepEqual(t.stages.map(s=>s.from),[0,120,300,420,660,780])
  assert.equal(t.stages.at(-1).to,900)
  const f=new Map(t.fields.map(x=>[x.id,x]))
  assert.equal(f.get('session_consent').kind,'consent')
  assert.equal(f.get('practice_consent').requiresConsent,'session_consent')
  assert.equal(f.get('stress_before').kind,'rating')
  assert.equal(f.get('stress_after').requiresConsent,'practice_consent')
  assert.equal(f.get('summary_review').kind,'review')
  assert.ok(t.fields.every(x=>x.id==='session_consent'||x.requiresConsent))
  assert.ok(t.practice.en&&t.practice.ru&&t.practice.es)
 }
 assert.equal(ts.at(-1).fields.find(x=>x.id==='prior_review_consent').kind,'consent')
 assert.notEqual(ts[0],psychosomaticsDraftTemplates()[0])
})
test('drafts do not register in the seed or enable enrollment',()=>{
 const seed=readFileSync(new URL('../lib/coaching/protocol-template-seed.mjs',import.meta.url),'utf8')
 assert.doesNotMatch(seed,/psychosomaticsDraftTemplates|psychosomatics-draft-templates/)
 for(const locale of ['en','ru','es']){
  const p=psychosomaticsPreview(locale)
  assert.equal(p.available,false);assert.equal(p.previewOnly,true)
 }
})
