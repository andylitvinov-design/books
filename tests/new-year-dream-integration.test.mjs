import test from 'node:test'
import assert from 'node:assert/strict'
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME} from '../lib/coaching/new-year-dream-session.mjs'
import {newYearDreamCard,newYearDreamHref} from '../lib/coaching/new-year-dream-entry.mjs'
import {goalCoachHref} from '../lib/coaching/goal-entry-link.mjs'
import {goalTopicById} from '../lib/coaching/coach-program-topics.mjs'
import {coachCourseSessionBrief,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
import {resolveSessionContract} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {coachTimeboxState} from '../lib/coaching/session-timebox.mjs'
import {normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
test('New Year shares registered entry, versioned stages, localized protocol and advisory clock',()=>{
 for(const locale of ['ru','en','es']){
  const topic=goalTopicById(NEW_YEAR_DREAM_ID)
  assert.equal(newYearDreamCard(locale).title,topic.title[locale])
  assert.equal(newYearDreamHref(locale,'mira'),'/'+locale+'/my-coach/programs/'+NEW_YEAR_DREAM_ID+'?coach=mira')
  const query=new URL(goalCoachHref('/'+locale+'/coaching/sessions?coach=mira',NEW_YEAR_DREAM_ID),'https://local.invalid').searchParams
  assert.equal(query.get('coach'),'mira');assert.equal(query.get('goalCourse'),NEW_YEAR_DREAM_ID)
  const contract=resolveSessionContract({entryKind:'course',courseSessionId:NEW_YEAR_DREAM_ID,locale})
  assert.equal(contract.kind,'course-ready');assert.equal(contract.scenarioVersion,NEW_YEAR_DREAM_RELEASE)
  assert.equal(contract.stages.length,8);assert.equal(contract.schema.checkpoints.length,17)
  assert.ok(contract.schema.checkpoints.every(f=>f.question&&f.label))
  assert.equal(coachCourseSessionBrief(NEW_YEAR_DREAM_ID,locale,NEW_YEAR_DREAM_RELEASE).plannedSeconds,720)
  assert.match(coachCourseLiveInstruction(NEW_YEAR_DREAM_ID,locale,NEW_YEAR_DREAM_RELEASE),/explicit practice permission/)
 }
 assert.equal(resolveSessionContract({entryKind:'course',courseSessionId:NEW_YEAR_DREAM_ID,resume:true,scenarioVersion:null}).kind,'course-unavailable')
 assert.equal(coachTimeboxState(600,NEW_YEAR_DREAM_ID).targetSeconds,NEW_YEAR_DREAM_TIME.target)
 assert.equal(coachTimeboxState(600).targetSeconds,1200)
 assert.throws(()=>normalizeGeminiFreeLiveStart({courseSessionId:NEW_YEAR_DREAM_ID}),/GEMINI_LIVE_REQUEST_INVALID/)
})
