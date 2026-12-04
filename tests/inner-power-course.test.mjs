import test from 'node:test'
import assert from 'node:assert/strict'
import {INNER_POWER_SESSIONS,INNER_POWER_PHASES,innerPowerPreview,innerPowerPractice,innerPowerRecord,innerPowerAtlas,innerPowerIndex,readInnerPowerIndex} from '../lib/coaching/inner-power.mjs'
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
