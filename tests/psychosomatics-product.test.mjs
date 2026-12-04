import test from 'node:test'
import assert from 'node:assert/strict'
import {PSYCHOSOMATICS_SESSIONS,psychosomaticsPreview} from '../lib/coaching/psychosomatics-product.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {canonicalCoachCourseId,coachCourseEntryHref} from '../lib/coaching/course-catalog.mjs'
import {getCoachCourseLaunch,coachCourseLaunchHref} from '../lib/coach-course-launch.mjs'
import {coachCourseOffer} from '../lib/commerce/course-cart.mjs'
test('seven distinct 15 minute editorial sessions and three locale previews without enrollment',()=>{
 assert.equal(PSYCHOSOMATICS_SESSIONS.length,7)
 assert.equal(new Set(PSYCHOSOMATICS_SESSIONS.map(s=>s.id)).size,7)
 assert.equal(new Set(PSYCHOSOMATICS_SESSIONS.map(s=>s.coachId)).size,7)
 assert.ok(PSYCHOSOMATICS_SESSIONS.every(s=>s.durationSeconds===900&&PUBLIC_COACH_PERSONA_IDS.includes(s.coachId)&&s.fields.length>3))
 assert.equal(canonicalCoachCourseId('psychosomatics'),null)
 for(const lang of ['en','ru','es']){
  const p=psychosomaticsPreview(lang)
  assert.equal(p.count,7);assert.equal(p.durationMinutes,15);assert.equal(p.available,false);assert.equal(p.previewOnly,true)
  assert.ok(p.rows.every(s=>s.title&&s.description&&s.question&&s.result))
  assert.ok(p.note&&p.report&&p.planned)
  assert.equal(coachCourseOffer(p.id,lang),null)
  assert.equal(coachCourseEntryHref(lang,p.id),null)
  assert.equal(coachCourseLaunchHref(lang,p.id),'/'+lang+'/my-coach/programs/psychosomatics')
  assert.deepEqual(getCoachCourseLaunch(lang,p.id).course,p)
 }
})
