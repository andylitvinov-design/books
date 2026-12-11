import test from 'node:test'
import assert from 'node:assert/strict'
import {geminiFreeLiveSetup,normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {thematicScenarioVersion} from '../lib/coaching/session-blueprint.mjs'
import {coachCourseSessionBrief,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs'
import {sessionBlueprint} from '../lib/coaching/session-blueprint.mjs'
import {ACTIVE_CLARITY_DIALOGUE_RELEASE,resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
import {GOAL_FIRST_VERSION} from '../lib/coaching/goal-first-session.mjs'
test('the G1 brief gives its planned time to the live coach before any evidence is collected',()=>{
 for(const locale of ['en','ru','es']){
  const brief=coachCourseSessionBrief('goal_result',locale,GOAL_FIRST_VERSION)
  assert.equal(brief.scenarioVersion,GOAL_FIRST_VERSION)
  assert.equal(brief.plannedSeconds,1200)
  assert.ok(coachCourseLiveInstruction('goal_result',locale,GOAL_FIRST_VERSION).includes(JSON.stringify(brief)))
 }
})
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
 for(const locale of ['en','ru','es']){
  const courseSessionId='goal_result',courseScenarioVersion=thematicScenarioVersion(courseSessionId)
  const input=normalizeGeminiFreeLiveStart({personaId:'mira',locale,voiceName:'Sulafat',courseSessionId,
   courseScenarioVersion,consent:true,voiceConsent:true,trainingUseConsent:true})
  const instruction=geminiFreeLiveSetup(input).systemInstruction.parts[0].text
  assert.ok(instruction.includes(coachCourseLiveInstruction(courseSessionId,locale,courseScenarioVersion)))
 }
})

test('Clarity brief and stage layout select the edition of the run across locales',()=>{
 for(const day of ['clarity_day_1','clarity_day_2','clarity_day_3']){
  for(const locale of ['en','ru','es']){
   for(const pin of ['clarity-20261128-contact','clarity-20261128-topic',ACTIVE_CLARITY_DIALOGUE_RELEASE,null]){
    const brief=coachCourseSessionBrief(day,locale,null,pin)
    assert.equal(brief.dialogueRelease,pin)
    assert.equal(brief.scenarioVersion,sessionBlueprint(day,locale,{dialogueRelease:pin}).version)
    assert.equal(brief.scenarioVersion,resolveClarityDialogueRelease(day,pin??'clarity-20261128-topic').scenarioVersion)
    assert.ok(coachCourseLiveInstruction(day,locale,null,pin).includes(JSON.stringify(brief)))
   }
  }
  assert.throws(()=>coachCourseSessionBrief(day,'en',null,'arbitrary'))
  assert.equal(sessionBlueprint(day,'en',{dialogueRelease:'arbitrary'}),null)
 }
 assert.throws(()=>coachCourseSessionBrief('goal_result','en',null,ACTIVE_CLARITY_DIALOGUE_RELEASE))
})
