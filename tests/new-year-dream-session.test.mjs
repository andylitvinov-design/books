import test from 'node:test'
import assert from 'node:assert/strict'
import {newYearDreamScenario,newYearDreamInstruction,NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME} from '../lib/coaching/new-year-dream-session.mjs'
test('New Year Dream is a separate immutable localized 12-minute release',()=>{
 for(const lang of ['ru','en','es']){
  const s=newYearDreamScenario(lang)
  assert.equal(s.id,NEW_YEAR_DREAM_ID);assert.equal(s.release,NEW_YEAR_DREAM_RELEASE)
  assert.equal(s.stages[0].start,0);assert.equal(s.stages.at(-1).end,720)
  assert.ok(s.stages.every((r,i)=>r.end>r.start&&(i===0||r.start===s.stages[i-1].end)))
  assert.equal(new Set(s.fields.map(f=>f.id)).size,s.fields.length)
  assert.ok(s.fields.every(f=>s.stages.some(r=>r.id===f.stage)))
  assert.equal(s.fields.find(f=>f.id==='practice_consent').type,'consent')
  assert.ok(Object.isFrozen(s.stages[0]))
  assert.match(newYearDreamInstruction(lang),/authorized private provider/)
  assert.match(newYearDreamInstruction(lang),/Never import other Express answers/)
 }
 assert.deepEqual(NEW_YEAR_DREAM_TIME,{minimum:600,target:720,closureBy:780,maximum:900})
 assert.equal(newYearDreamScenario('xx'),null)
})
