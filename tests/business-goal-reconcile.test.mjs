import test from 'node:test'
import assert from 'node:assert/strict'
import {BUSINESS_DAYBOOK_COACH_IDS} from '../lib/coaching/business-daybook-coach-scenarios.mjs'
import {GOAL_FIRST_VERSION} from '../lib/coaching/goal-first-session.mjs'
import {THEMATIC_EXPANDED_VERSION,THEMATIC_EXPANDED_REVIEW_VERSION,thematicScenarioVersion,thematicReviewScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {coachCourseProtocolSchema} from '../lib/coaching/coach-course-protocol-schema.mjs'
test('Business eight and selected Goal keep distinct fixed review versions across locales',()=>{
 assert.equal(thematicScenarioVersion('goal_result'),GOAL_FIRST_VERSION)
 assert.equal(thematicReviewScenarioVersion('goal_result',THEMATIC_EXPANDED_REVIEW_VERSION),GOAL_FIRST_VERSION)
 for(const id of BUSINESS_DAYBOOK_COACH_IDS){
  assert.equal(thematicScenarioVersion(id),THEMATIC_EXPANDED_VERSION)
  assert.equal(thematicReviewScenarioVersion(id,THEMATIC_EXPANDED_REVIEW_VERSION),THEMATIC_EXPANDED_VERSION)
  for(const lang of ['en','ru','es'])assert.ok(coachCourseProtocolSchema(id,lang,{scenarioVersion:THEMATIC_EXPANDED_VERSION}).checkpoints.length>0)
 }
})
