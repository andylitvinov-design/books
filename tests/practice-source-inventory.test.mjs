import test from 'node:test'
import assert from 'node:assert/strict'
import {practiceSourceInventory,resolvePracticeSource} from '../lib/coaching/practice-source-inventory.mjs'
import {EXPRESS_RELAX_LESSONS,EXPRESS_RELAX_VERSION} from '../lib/coaching/express-relax.mjs'
import {GOAL_V2_WEEKS,MY_GOAL_V2_VERSION} from '../lib/coaching/my-goal-v2.mjs'
import {clarityPracticeTag,CLARITY_PRACTICE_COUNT} from '../lib/app/clarity-practice.mjs'
import {ANTI_STRESS_SESSION_IDS} from '../lib/coaching/coach-program-mode.mjs'
import {MY_GROUND_TEMPLATE_VERSION} from '../lib/coaching/anti-stress-course.mjs'
import {PSYCHOSOMATICS_SESSIONS} from '../lib/coaching/psychosomatics-product.mjs'
import {lessonEditorialPassports} from '../lib/inner-growth/course-editorial-passports.js'

test('review inventory references actual authored sources and every version, without granting runtime admission',()=>{
 const rows=practiceSourceInventory()
 const group=id=>rows.filter(r=>r.group===id)
 assert.equal(new Set(rows.map(r=>r.key)).size,rows.length)
 assert.equal(group('express-relax').length,7)
 assert.deepEqual(group('express-relax').map(r=>r.resourceId),EXPRESS_RELAX_LESSONS.map(l=>l.id))
 assert.ok(group('express-relax').every(r=>r.version===EXPRESS_RELAX_VERSION))
 assert.equal(group('my-goal').length,24)
 assert.deepEqual(group('my-goal').map(r=>r.resourceId),GOAL_V2_WEEKS.flatMap(w=>w.steps.map(s=>w.id+':'+s.id)))
 assert.ok(group('my-goal').every(r=>r.version===MY_GOAL_V2_VERSION))
 assert.deepEqual(group('express-coaching').map(r=>r.resourceId),Array.from({length:CLARITY_PRACTICE_COUNT},(_,i)=>clarityPracticeTag(i+1)))
 assert.deepEqual([...new Set(group('deep-anti-stress').map(r=>r.resourceId))],ANTI_STRESS_SESSION_IDS)
 assert.ok(group('deep-anti-stress').some(r=>r.resourceId==='anti_stress_ground'&&r.version===MY_GROUND_TEMPLATE_VERSION))
 assert.deepEqual(group('psychosomatics').map(r=>r.resourceId),PSYCHOSOMATICS_SESSIONS.map(s=>s.id))
 assert.ok(group('psychosomatics').every(r=>r.reviewStatus==='draft-not-admitted'))
 assert.equal(group('opora').length,lessonEditorialPassports('en').length)
 assert.equal(group('opora').length,84)
 assert.ok(group('opora').every(r=>r.locales.join(',')==='en,ru'&&r.reviewStatus==='editorial-safety-rights-review-required'))
 for(const row of rows){
  assert.equal(row.automaticSelectionEligible,false)
  assert.equal(row.grantsAccess,false)
  assert.equal(row.clinicalClearance,false)
  assert.equal(row.practiceDurationSeconds,null)
  for(const locale of row.locales){
   const p=resolvePracticeSource({group:row.group,resourceId:row.resourceId,version:row.version,locale})
   assert.equal(p.sourceId,row.sourceIds[locale])
   assert.equal(p.title,row.title[locale])
   assert.equal(p.automaticSelectionEligible,false)
  }
  assert.equal(resolvePracticeSource({group:row.group,resourceId:row.resourceId,version:'unverified',locale:'en'}),null)
 }
 const opora=group('opora')[0]
 assert.equal(resolvePracticeSource({group:'opora',resourceId:opora.resourceId,version:opora.version,locale:'es'}),null)
})
