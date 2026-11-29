import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {coachCourseSessionBrief,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
test('registered course brief is localized and carries no client data',()=>{
 for(const locale of ['en','ru','es']){
  const brief=coachCourseSessionBrief('goal_result',locale)
  assert.equal(brief.sessionId,'goal_result')
  assert.equal(brief.programId,'goal')
  assert.equal(brief.sessionNumber,1)
  assert.equal(brief.sessionCount,8)
  assert.equal(brief.scenarioFirst,true)
  assert.ok(brief.title)
  assert.ok(coachCourseLiveInstruction('goal_result',locale).includes(JSON.stringify(brief)))
 }
 assert.notEqual(coachCourseSessionBrief('goal_result','ru').title,coachCourseSessionBrief('goal_result','en').title)
 assert.throws(()=>coachCourseSessionBrief('unregistered'))
})
test('Gemini live setup uses the shared course instruction',()=>{
 const source=readFileSync(new URL('../lib/coaching/gemini-live-free.mjs',import.meta.url),'utf8')
 assert.ok(source.includes('coachCourseLiveInstruction(courseSessionId,locale,courseScenarioVersion)'))
 assert.ok(source.includes('systemInstruction:{parts:[{text:liveInstruction(input)}]}'))
})
