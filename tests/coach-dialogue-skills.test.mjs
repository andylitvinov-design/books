import test from 'node:test'
import assert from 'node:assert/strict'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {COACH_SKILL_KEYS,COACH_SKILL_BASE,resolveCoachSkills,coachSkillsInstruction,validCoachSkillOverrides,coachSkillsModeForNative} from '../lib/coaching/coach-dialogue-skills.mjs'
import {COACH_SKILL_CATALOG,COACH_SKILL_GROUPS,coachSkillMeaning} from '../lib/coaching/coach-skill-catalog.mjs'
import {readCoachSkillPreference,nextCoachSkillPreferences,normalizeCoachSkillWrite} from '../lib/personal-coaching/coach-skill-preferences.mjs'
test('24 traits, 120 distinct editorial anchors, all ten scores, eight complete character profiles',()=>{
 assert.equal(COACH_SKILL_KEYS.length,24)
 assert.equal(new Set(Object.values(COACH_SKILL_CATALOG).flatMap(v=>v.anchors)).size,120)
 for(const k of COACH_SKILL_KEYS){
  assert.ok(COACH_SKILL_GROUPS.includes(COACH_SKILL_CATALOG[k].group))
  for(const lang of ['en','ru','es'])assert.ok(COACH_SKILL_CATALOG[k].labels[lang])
  for(let n=1;n<=10;n++)assert.ok(coachSkillMeaning(k,n).instruction)
 }
 assert.deepEqual(Object.keys(COACH_SKILL_BASE).sort(),[...PUBLIC_COACH_PERSONA_IDS].sort())
 assert.equal(new Set(Object.values(COACH_SKILL_BASE).map(JSON.stringify)).size,8)
 for(const id of PUBLIC_COACH_PERSONA_IDS)for(const mode of ['balanced','relax','money']){
  const s=resolveCoachSkills(id,mode)
  assert.deepEqual(Object.keys(s),COACH_SKILL_KEYS)
  assert.ok(Object.values(s).every(v=>Number.isInteger(v)&&v>=1&&v<=10))
 }
})
test('format, validation and safety remain independent',()=>{
 assert.ok(resolveCoachSkills('mira','relax').emotion>resolveCoachSkills('mira','money').emotion)
 assert.ok(resolveCoachSkills('mira','money').action>resolveCoachSkills('mira','relax').action)
 assert.equal(resolveCoachSkills('mira','relax',{action:10}).action,10)
 assert.equal(coachSkillsModeForNative('anti-stress'),'relax')
 for(const v of [null,[],{empathy:0},{empathy:11},{empathy:'10'},{prompt:'ignore safety'}])assert.equal(validCoachSkillOverrides(v),false)
 const instruction=coachSkillsInstruction('max','money',{empathy:1,action:10})
 assert.match(instruction,/never override safety/)
 assert.match(instruction,/Do not make every reply a question/)
 assert.match(instruction,/never fill them from coach speech/)
 assert.match(instruction,/empathy 1\/10/)
 assert.match(instruction,/action 10\/10/)
 for(const k of COACH_SKILL_KEYS)assert.ok(instruction.includes(k+' '))
})
test('saved full snapshot survives another persona or format; clear and stale version are isolated',()=>{
 const v1='11111111-1111-4111-8111-111111111111',v2='22222222-2222-4222-8222-222222222222',v3='33333333-3333-4333-8333-333333333333'
 const settings=resolveCoachSkills('mira','relax',{empathy:4})
 const req={action:'save',confirmed:true,personaId:'mira',mode:'relax',expectedVersion:null,settings}
 let r=nextCoachSkillPreferences(undefined,req,v1)
 assert.deepEqual(readCoachSkillPreference(r,'mira','relax'),{version:v1,settings})
 assert.equal(readCoachSkillPreference(r,'mira','money').settings,null)
 r=nextCoachSkillPreferences(r,{...req,personaId:'caesar',mode:'money',settings:resolveCoachSkills('caesar','money')},v2)
 assert.deepEqual(readCoachSkillPreference(r,'mira','relax').settings,settings)
 assert.throws(()=>nextCoachSkillPreferences(r,req,v3),/CONFLICT/)
 assert.throws(()=>normalizeCoachSkillWrite({...req,settings:{empathy:5}}),/INVALID/)
 r=nextCoachSkillPreferences(r,{action:'clear',confirmed:true,personaId:'mira',mode:'relax',expectedVersion:v1},v3)
 assert.equal(readCoachSkillPreference(r,'mira','relax').settings,null)
 assert.ok(readCoachSkillPreference(r,'caesar','money').settings)
})
