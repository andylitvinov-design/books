import test from 'node:test'
import assert from 'node:assert/strict'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import {COACH_RUNTIME_PACKAGES} from '../lib/coaching/coach-modules/runtime-index.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
test('Dion is a complete held editorial module with no invented acceptance',()=>{
 const p=getCoachModulePackage('dion'),r=COACH_RUNTIME_PACKAGES.dion
 assert.equal(p.id,'dion');assert.equal(p.kind,'new')
 assert.equal(r.skillScores,p.skillScores);assert.equal(Object.keys(p.skillScores).length,49)
 assert.equal(p.motion,null);assert.equal(p.preview.mediaStaged,false)
 assert.ok(Object.values(p.admission.gates).every(v=>v===false))
 assert.equal(COACH_MODULE_REGISTRY.isAdmitted('dion'),false)
 assert.ok(!PUBLIC_COACH_PERSONA_IDS.includes('dion'))
 for(const locale of ['ru','en','es'])assert.equal(COACH_MODULE_REGISTRY.voiceAllowed('dion',locale),false)
 assert.equal(p.admission.voices.es,null)
 assert.equal(p.presentation('es'),null)
 assert.ok(p.voiceProfiles.every(v=>v.admission==='editorial-only'&&v.acousticStatus==='provisional-not-measured'))
 const qs=Object.values(r.openingContent.questions).flatMap(row=>Object.values(row).flat())
 assert.equal(qs.length,72);assert.equal(new Set(qs).size,72)
 assert.ok(qs.every(q=>q.endsWith('?')&&q.length<=230))
 assert.equal(r.dialogueContent.characterSignature.length,10);assert.equal(r.dialogueContent.practice.length,3)
})
