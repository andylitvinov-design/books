import test from 'node:test'
import assert from 'node:assert/strict'
import {INNER_POWER_SESSIONS,INNER_POWER_PHASES,innerPowerPreview,innerPowerPractice,innerPowerRecord,innerPowerAtlas,innerPowerIndex,readInnerPowerIndex,innerPowerCheckpoint,readInnerPowerCheckpoint,innerPowerAttempts,nextInnerPowerPractice} from '../lib/coaching/inner-power.mjs'
import {getCoachCourseLaunch,coachCourseLaunchHref} from '../lib/coach-course-launch.mjs'
import {getVisibleCoachPrograms} from '../lib/coach-program-comparison.mjs'
test('eight distinct resource motifs and localized preview do not grant AI access',()=>{
 assert.equal(new Set(INNER_POWER_SESSIONS.map(s=>s.id)).size,8)
 assert.equal(INNER_POWER_PHASES.reduce((n,p)=>n+p[1],0),20)
 for(const lang of ['en','ru','es']){
  const p=innerPowerPreview(lang)
  assert.equal(p.price,null);assert.ok(p.priceLabel);assert.equal(p.count,8);assert.equal(p.available,false);assert.equal(p.previewOnly,true)
  assert.ok(p.rows.every(r=>r.title&&r.description&&r.question&&r.result))
  assert.ok(INNER_POWER_SESSIONS.every((_,i)=>innerPowerPractice(lang,i).questions.length===3))
  assert.deepEqual(getCoachCourseLaunch(lang,p.id).course,p)
  assert.equal(coachCourseLaunchHref(lang,p.id),'/'+lang+'/my-coach/programs/inner-power')
  assert.ok(getVisibleCoachPrograms(lang).programs.some(p=>p.id==='inner-power'))
 }
})
test('private workbook distinguishes missing scores, stopped attempts and completed practices',()=>{
 const v=innerPowerRecord({sessionId:'meadow',status:'stopped',before:0,after:null,image:'',quality:'',action:''})
 assert.equal(v.before,0);assert.equal(v.after,null)
 assert.equal(innerPowerRecord({...v,after:11}),null)
 const e={id:'a',kind:'note',tags:['inner-power-v1'],text:JSON.stringify(v)}
 assert.equal(innerPowerAtlas([e])[0].status,'stopped')
 assert.equal(innerPowerAtlas([{...e,tags:['other']}])[0],null)
 assert.equal(innerPowerIndex([0,0,0,0,0,0,0,0]),0)
 assert.equal(innerPowerIndex([10,10,10,10,10,10,10,10]),100)
 assert.equal(innerPowerIndex([null,0,0,0,0,0,0,0]),null)
 assert.equal(readInnerPowerIndex({...e,tags:['inner-power-v1','inner-power-index-before'],text:JSON.stringify({v:1,phase:'before',values:Array(8).fill(5)})},'before').length,8)
})

test('private checkpoints preserve step, locale and revision without claiming completion',()=>{
 const value={v:2,sessionId:'tree',locale:'ru',status:'in_progress',step:3,before:0,after:null,image:'Дерево',quality:'',action:''}
 const e={id:'a',revision:3,kind:'note',locale:'ru',tags:['inner-power-v1','inner-power-tree'],text:JSON.stringify(value),updatedAt:'2026-12-04T12:00:00Z'}
 assert.deepEqual(innerPowerCheckpoint(value),value)
 assert.equal(readInnerPowerCheckpoint({...e,locale:'en'}),null)
 assert.equal(readInnerPowerCheckpoint({...e,tags:['inner-power-v1','inner-power-home']}),null)
 assert.equal(innerPowerCheckpoint({...value,status:'completed'}),null)
 assert.equal(innerPowerCheckpoint({...value,step:2,after:4}),null)
 assert.equal(innerPowerAtlas([e])[2],null)
 const attempts=innerPowerAttempts([e],'ru')
 assert.equal(attempts[2].revision,3)
 assert.equal(attempts[2].step,3)
 assert.equal(nextInnerPowerPractice(attempts),2)
 assert.equal(innerPowerAttempts([e],'en')[2],null)
 const stopped={...e,text:JSON.stringify({...value,status:'stopped',step:6}),updatedAt:'2026-12-04T12:01:00Z'}
 assert.equal(innerPowerAttempts([e,stopped],'ru')[2].status,'stopped')
 assert.equal(nextInnerPowerPractice(innerPowerAttempts([stopped],'ru')),0)
})

import {innerPowerPrivateDraftTemplates,INNER_POWER_PERSONA_STYLE} from '../lib/coaching/inner-power-private-draft-templates.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
test('private authored protocols cover all active personas, with consent and review gates',()=>{
 assert.deepEqual(Object.keys(INNER_POWER_PERSONA_STYLE).sort(),[...PUBLIC_COACH_PERSONA_IDS].sort())
 const versions=[]
 for(const coach of PUBLIC_COACH_PERSONA_IDS){
  const templates=innerPowerPrivateDraftTemplates(coach)
  assert.equal(templates.length,8)
  for(const p of templates){
   versions.push(p.templateVersion)
   assert.equal(p.coachId,coach)
   assert.equal(p.durationSeconds,1200)
   assert.equal(p.stages.length,8)
   assert.equal(p.stages.at(-1).to,1200)
   assert.equal(p.fields.find(f=>f.id==='image_observation').requiresConsent,'practice_consent')
   assert.equal(p.fields.find(f=>f.id==='resource_after').requiresConsent,'practice_consent')
   assert.equal(p.fields.at(-1).kind,'review')
   assert.ok(p.safety.stop.includes('immediately'))
   assert.ok(p.safety.privacy.includes('free model'))
  }
 }
 assert.equal(new Set(versions).size,64)
 assert.throws(()=>innerPowerPrivateDraftTemplates('unknown'))
})

import {INNER_POWER_COURSE_VERSION,innerPowerCourseBinding,innerPowerBoundSession,innerPowerSessionScenario} from '../lib/coaching/inner-power-session-scenarios.mjs'
import {innerPowerBoundDraftTemplate} from '../lib/coaching/inner-power-private-draft-templates.mjs'
test('one chosen coach and language for the entire eight-session draft enrollment',()=>{
 const input={courseId:'inner-power',version:INNER_POWER_COURSE_VERSION,runId:'11111111-1111-4111-8111-111111111111',coachId:'mira',locale:'ru'}
 const binding=innerPowerCourseBinding(input)
 assert.ok(Object.isFrozen(binding))
 for(const session of INNER_POWER_SESSIONS){
  const scoped=innerPowerBoundSession(binding,session.id,'mira','ru')
  assert.equal(scoped.coachId,'mira');assert.equal(scoped.locale,'ru')
  assert.equal(innerPowerBoundDraftTemplate(binding,session.id,'mira','ru').coachId,'mira')
  assert.equal(innerPowerBoundDraftTemplate(binding,session.id,'max','ru'),null)
  assert.equal(innerPowerBoundDraftTemplate(binding,session.id,'mira','en'),null)
 }
 assert.equal(innerPowerCourseBinding({...input,coachId:'invalid'}),null)
 assert.equal(innerPowerBoundSession(binding,'unknown','mira','ru'),null)
})
test('each motif has a distinct localized objective, continuity, neutral development, fallback, transfer and report result',()=>{
 for(const lang of ['en','ru','es']){
  const scenarios=INNER_POWER_SESSIONS.map(s=>innerPowerSessionScenario(s.id,lang))
  assert.equal(new Set(scenarios.map(s=>s.continuity)).size,8)
  assert.equal(new Set(scenarios.map(s=>s.fallback)).size,8)
  for(const s of scenarios){
   assert.equal(s.dialogue.length,3);assert.equal(new Set(s.dialogue).size,3)
   assert.equal(s.phases.reduce((n,p)=>n+p.minutes,0),20)
   assert.ok(s.objective&&s.offer&&s.resource&&s.transfer&&s.result&&s.rules)
  }
 }
})
