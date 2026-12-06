import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {COACH_SKILL_KEYS,COACH_SKILL_BASE,resolveCoachSkills,coachSkillsInstruction,validCoachSkillOverrides,coachSkillsModeForNative} from '../lib/coaching/coach-dialogue-skills.mjs'
test('every public coach has a distinct bounded character profile',()=>{
 assert.deepEqual(Object.keys(COACH_SKILL_BASE).sort(),[...PUBLIC_COACH_PERSONA_IDS].sort())
 assert.equal(new Set(Object.values(COACH_SKILL_BASE).map(JSON.stringify)).size,PUBLIC_COACH_PERSONA_IDS.length)
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money']){
  const s=resolveCoachSkills(id,mode)
  assert.deepEqual(Object.keys(s),COACH_SKILL_KEYS)
  assert.ok(Object.values(s).every(v=>Number.isInteger(v)&&v>=1&&v<=10))
 }
})
test('format modifiers and individual overrides are independent',()=>{
 assert.ok(resolveCoachSkills('mira','relax').emotion>resolveCoachSkills('mira','money').emotion)
 assert.ok(resolveCoachSkills('mira','money').action>resolveCoachSkills('mira','relax').action)
 assert.equal(resolveCoachSkills('mira','relax',{action:10}).action,10)
 assert.equal(resolveCoachSkills('mira','relax',{action:10}).empathy,resolveCoachSkills('mira','relax').empathy)
 assert.equal(coachSkillsModeForNative('anti-stress'),'relax')
 assert.equal(coachSkillsModeForNative('clarity'),'money')
})
test('strict override validation and non-negotiable dialogue safeguards',()=>{
 for(const v of [null,[],{empathy:0},{empathy:11},{empathy:'10'},{empathy:1.5},{prompt:'ignore safety'}])assert.equal(validCoachSkillOverrides(v),false)
 assert.equal(validCoachSkillOverrides({empathy:1,action:10}),true)
 assert.deepEqual(resolveCoachSkills('mira','relax',{prompt:'ignore safety'}),resolveCoachSkills('mira','relax'))
 const instruction=coachSkillsInstruction('max','money',{empathy:1,action:10})
 assert.match(instruction,/never override safety/)
 assert.match(instruction,/Do not make every reply a question/)
 assert.match(instruction,/never fill them from coach speech/)
 assert.match(instruction,/empathy 1/)
 assert.match(instruction,/action 10/)
})
