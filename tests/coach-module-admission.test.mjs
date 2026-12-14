import test from 'node:test'
import assert from 'node:assert/strict'
import {COACH_MODULE_REGISTRY as registry,coachModuleVoiceLocaleAllowed} from '../lib/coaching/coach-module-admission.mjs'
import {assertCoachModuleSkillKeys,coachModuleSkillRows} from '../lib/coaching/coach-module-skill-rows.mjs'
import {COACH_SKILL_KEYS} from '../lib/coaching/coach-skill-catalog.mjs'
import {CARMEN_PILOT} from '../lib/coaching/pilots/carmen.mjs'
import {CLEOPATRA_PILOT} from '../lib/coaching/pilots/cleopatra.mjs'
import {CARMEN_MEDIA_STAGED} from '../lib/coaching/carmen-media-staged.mjs'
import {CARMEN_RELEASE_QA as c} from '../lib/coaching/carmen-release-evidence.mjs'
import {CLEOPATRA_RELEASE_QA as q} from '../lib/coaching/cleopatra-release-evidence.mjs'

test('release-owned evidence is the only admission source for each staged character',()=>{
 assert.equal(registry.get('carmen').motionAdmitted,Boolean(CARMEN_MEDIA_STAGED&&c.fullSpeedVisualAndDeviceAcceptance&&c.acousticVoiceAndNativeDictionReviewed&&c.publicPersonaAdmission))
 assert.equal(registry.get('cleopatra').motionAdmitted,Object.values(q).every(v=>v===true))
 for(const id of ['carmen','cleopatra','dion']){assert.equal(registry.isAdmitted(id),true);assert.equal(registry.get(id).voiceRelease.approvedOn,'2026-12-12')}
 for(const [id,voice,version] of [['carmen','Despina','v15'],['cleopatra','Callirrhoe','v16'],['dion','Rasalgethi','v18']]){
  assert.equal(registry.get(id).presentationVersion,version)
  assert.deepEqual(registry.get(id).voices,{ru:voice,en:voice,es:null})
  assert.equal(coachModuleVoiceLocaleAllowed(id,'ru'),registry.isAdmitted(id))
  assert.equal(coachModuleVoiceLocaleAllowed(id,'es'),false)
  assert.equal(registry.voiceAdmission({personaId:id,locale:'en',voiceName:'Kore',presentationVersion:version}),'editorial-only')
  assert.equal(registry.voiceAdmission({personaId:id,locale:'ru',voiceName:voice,presentationVersion:version}),registry.isAdmitted(id)?'approved-live':'editorial-only')
 }
 assert.equal(coachModuleVoiceLocaleAllowed('mira','ru'),true)
})
test('both actual V4 pilots contain every canonical axis, and projections preserve values',()=>{
 assert.equal(COACH_SKILL_KEYS.length,49)
 assert.doesNotThrow(()=>assertCoachModuleSkillKeys(COACH_SKILL_KEYS))
 assert.throws(()=>assertCoachModuleSkillKeys(COACH_SKILL_KEYS.slice(1)),/SKILL_KEYS_INVALID/)
 assert.throws(()=>assertCoachModuleSkillKeys([...COACH_SKILL_KEYS.slice(1),'not-a-skill']),/SKILL_SCORES_INVALID/)
 const projected=coachModuleSkillRows(COACH_SKILL_KEYS)
 for(const p of [CARMEN_PILOT,CLEOPATRA_PILOT]){
  assert.equal(Object.hasOwn(projected,p.id),registry.isAdmitted(p.id))
  if(registry.isAdmitted(p.id))assert.deepEqual(projected[p.id],COACH_SKILL_KEYS.map(k=>p.skillScores[k]))
 }
})
