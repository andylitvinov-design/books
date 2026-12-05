import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveClarityDialogueRelease,ACTIVE_CLARITY_DIALOGUE_RELEASE} from '../lib/coaching/clarity-scenario-releases.mjs'
import {clarityReleaseScenario,clarityReleaseGuidance,clarityReleaseTimeGuidance,clarityReleaseGateFields,clarityReleaseClosing} from '../lib/coaching/clarity-scenario-releases-content.mjs'
import {coachSessionOpeningLine} from '../lib/coaching/coach-opening-protocol.mjs'
import {claritySemanticResult} from '../lib/coaching/clarity-session-fields.mjs'
const release='clarity-20261204-goal',session='clarity_day_1'
test('new goal release is immutable, separately staged and cannot silently replace active sessions',()=>{
 assert.notEqual(ACTIVE_CLARITY_DIALOGUE_RELEASE,release)
 assert.equal(resolveClarityDialogueRelease(session,release).scenarioVersion,'hh-clarity-day-one-v7-goal')
 assert.equal(resolveClarityDialogueRelease(session,'clarity-20261130-timing').scenarioVersion,'hh-clarity-day-one-v6')
 for(const locale of ['en','ru','es']){
  const s=clarityReleaseScenario(session,release,locale)
  assert.equal(s.fields.filter(f=>f.id.startsWith('outer_')).length,8)
  const required=['priority','vision','goal','options','chosen_path','people','resources','obstacle','next','timing','reviewed_summary']
  assert.ok(required.every(id=>s.fields.some(f=>f.id===id&&f.question)))
  assert.equal(new Set(s.fields.map(f=>f.id)).size,s.fields.length)
  assert.ok(s.fields.every(f=>s.stages.some(g=>g.id===f.progressStage)))
  assert.match(clarityReleaseGuidance(session,release,locale),/Dreams Coaching/)
  assert.match(clarityReleaseGuidance(session,release,locale),/ONE question and wait/)
  const gates=clarityReleaseGateFields(session,release)
  assert.ok(gates.filter(f=>f.id.startsWith('outer_')).every(f=>f.requiresConsent==='balance_consent'))
  assert.ok(gates.find(f=>f.id==='reviewed_summary').reviewOf.includes('goal'))
 }
})
test('goal edition keeps all eight practical phases inside 20 active minutes',()=>{
 for(const [t,pattern] of [[0,/purpose/],[90,/wheel/],[360,/priority/],[480,/future/],[660,/pathways/],[840,/people/],[990,/first concrete action/],[1110,/summarize/],[1170,/Dreams Coaching/]]){
  assert.match(clarityReleaseTimeGuidance(session,release,t),pattern)
 }
 assert.equal(clarityReleaseClosing(session,release,1109),false)
 assert.equal(clarityReleaseClosing(session,release,1110),true)
 assert.match(clarityReleaseTimeGuidance(session,release,1200),/time limit reached/)
 assert.match(clarityReleaseTimeGuidance(session,'clarity-20261130-timing',179),/0–3 min situation/)
})
test('goal purpose is spoken only for the new pinned release; no invented goal result',()=>{
 const scope={courseSessionId:session,dialogueRelease:release,openingPolicy:'contact-first'}
 for(const persona of ['mira','max','sofia','alex','merlin','harry','genie','caesar']){
  assert.match(coachSessionOpeningLine(persona,'ru','',scope),/^Сегодня мы проясним вашу цель/)
 }
 assert.doesNotMatch(coachSessionOpeningLine('mira','ru','',{...scope,dialogueRelease:'clarity-20261130-timing'}),/проясним вашу цель/)
 const rows=['balance_consent','goal','next','reviewed_summary'].map(id=>({id,scenarioVersion:'hh-clarity-day-one-v7-goal',status:'not_explored',quote:''}))
 const r=claritySemanticResult(1,rows,'ru')
 assert.equal(r.methodOutcome.outcome,'partial')
 assert.equal(r.nodes.find(x=>x.id==='goal').value,null)
 assert.equal(r.nodes.find(x=>x.id==='next').value,null)
})
