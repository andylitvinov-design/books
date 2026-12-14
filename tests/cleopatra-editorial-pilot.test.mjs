import test from 'node:test'
import assert from 'node:assert/strict'
import {CLEOPATRA_PILOT as p} from '../lib/coaching/pilots/cleopatra.mjs'
import {COACH_V4_GROUPS} from '../lib/coaching/coach-personality-v4.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import {coachModuleMotionMedia} from '../lib/coaching/coach-module-media.mjs'
test('Cleopatra editorial pilot uses all 49 V4 keys and the owner-selected archetypes',()=>{
 const keys=Object.values(COACH_V4_GROUPS).flat()
 assert.equal(keys.length,49)
 assert.deepEqual(Object.keys(p.skillScores).sort(),keys.slice().sort())
 assert.ok(Object.values(p.skillScores).every(v=>Number.isInteger(v)&&v>=1&&v<=10))
 assert.deepEqual(p.archetype.weights,{ruler:40,magician:35,lover:15,sage:10})
 assert.equal(Object.keys(p.passport).length,10)
 for(const field of Object.values(p.passport))for(const l of ['en','ru','es'])assert.ok(field[l]?.trim())
})
test('unverified Cleopatra assets cannot grant motion admission; explicit owner voice release is independent',()=>{
 assert.equal(p.public,false)
 assert.equal(p.voiceEnabled,false)
 assert.equal(p.integration.publicActivation,false)
 assert.equal(p.integration.providerCalls,false)
 assert.equal(p.integration.paidActivation,false)
 assert.ok(PUBLIC_COACH_PERSONA_IDS.includes(p.id))
 assert.equal(COACH_MODULE_REGISTRY.get(p.id).motionAdmitted,false)
 assert.equal(coachModuleMotionMedia(p.id),null)
 assert.deepEqual(p.presentation.approvedVoiceIds,{ru:'Callirrhoe',en:'Callirrhoe',es:null})
 assert.equal(p.presentation.recordingsVerified,false)
 for(const kind of ['greeting','listening'])assert.equal(p.presentation.mediaCandidates[kind].accepted,false)
 for(const key of ['sourceAnchorVerified','silentStreamsVerified','loopVerified','firstPartyPathsVerified'])assert.equal(p.presentation.mediaCandidates[key],false)
})
