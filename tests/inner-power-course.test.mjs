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
