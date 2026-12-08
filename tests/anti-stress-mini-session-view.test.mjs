import test from 'node:test'
import assert from 'node:assert/strict'
import {antiStressMiniScenario, antiStressScenario} from '../lib/coaching/anti-stress-course.mjs'
import {antiStressReviewEcho} from '../lib/coaching/anti-stress-observed-review.mjs'
import {coachProgressFeed, antiStressMiniDaybookResult} from '../lib/coaching/coach-progress-feed.mjs'

const sessionId = 'anti_stress_mini'
const locale = 'ru'
const scenario = antiStressMiniScenario(locale)
const binding = {courseRunId: 'run-mini', protocolId: 'protocol-mini', sessionId, scenarioVersion: scenario.version}
const selection = {runId: binding.courseRunId, protocolId: binding.protocolId, sessionId}
const start = 1000
const context = {locale, selection, now: start + 166000}

function evidence(fieldId, answer, offset, segmentId = 'segment-one') {
  const field = scenario.fields.find(field => field.id === fieldId)
  return [field.question, answer, antiStressReviewEcho(answer, locale), 'Верно'].map((text, i) => ({
    ...binding, kind: 'turn', proof: 'server_observed_final_turn', coachId: 'mira', segmentId,
    connectionId: segmentId + '-connection', turnId: fieldId + '-' + i, atMs: start + offset + i * 250,
    role: i % 2 === 0 ? 'coach' : 'client', text,
  }))
}
const confirmed = evidence('stress_before', '6', 23000)
const second = evidence('stress_after', '3', 132000, 'segment-two')
const data = {binding, startedAt: start, endedAt: null, turns: [...confirmed, ...second]}

test('shared feed selects by sessionId and carries prior confirmed evidence across a new connection', () => {
  const feed = coachProgressFeed({...context, data})
  assert.equal(feed.sessionId, sessionId)
  assert.equal(feed.activeStage, 'integration')
  assert.equal(feed.remainingMs, 14000)
  const rows = feed.groups.flatMap(group => group.children)
  assert.equal(rows.length, 18)
  assert.equal(rows.find(row => row.fieldId === 'stress_before').value, 6)
  assert.equal(rows.find(row => row.fieldId === 'stress_after').value, 3)
  const ground = coachProgressFeed({selection: {runId: 'course', protocolId: 'day', sessionId: 'anti_stress_ground'}, locale})
  assert.equal(ground.scenarioVersion, antiStressScenario('anti_stress_ground', locale).version)
  assert.equal(ground.minuteDots, 15)
  assert.equal(coachProgressFeed({...context, selection: {...selection, sessionId: 'unknown'}, data}), null)
})

test('Daybook projects the closed exact session using the same reviewed rows and stable protocol identity', () => {
  assert.equal(antiStressMiniDaybookResult({...context, data}), null)
  const closed = {...data, endedAt: context.now}
  const result = antiStressMiniDaybookResult({...context, data: closed})
  assert.equal(result.binding.protocolId, selection.protocolId)
  assert.equal(result.result.stress.before, 6)
  assert.equal(result.result.stress.after, 3)
  assert.equal(result.result.stress.change, -3)
  assert.equal(result.result.partial, true)
  assert.equal(result.result.meditation, undefined)
  assert.equal(antiStressMiniDaybookResult({...context, selection: {...selection, runId: 'other-mini'}, data: closed}), null)
  assert.equal(coachProgressFeed({...context, data: {...data, binding: {...binding, scenarioVersion: 'hh-anti-stress-v2-s1'}}}), null)
})

test('untrusted, interrupted and cross-connection confirmations never become Daybook evidence', () => {
  const cases = [
    [...confirmed.slice(0, 3), {...confirmed[3], connectionId: 'new-connection'}],
    [{...confirmed[0], interrupted: true}, ...confirmed.slice(1)],
    [...confirmed.slice(0, 3), {...confirmed[3], proof: 'client_claim'}],
  ]
  for (const turns of cases) {
    assert.equal(antiStressMiniDaybookResult({...context, data: {...data, turns, endedAt: context.now}}), null)
  }
  assert.equal(coachProgressFeed({...context, data: {...data, turns: [confirmed[0], ...confirmed]}}), null)
})

test('a question before its own stage or a turn beyond the trusted close cannot change the result', () => {
  const outsideStage = evidence('stress_before', '7', 10000)
  assert.equal(antiStressMiniDaybookResult({...context, data: {...data, turns: outsideStage, endedAt: context.now}}), null)
  assert.equal(antiStressMiniDaybookResult({...context, data: {...data, endedAt: start + 126000}}), null)
  const complete = coachProgressFeed({...context, data: {...data, endedAt: context.now}})
  assert.equal(complete.activeStage, null)
  assert.equal(complete.remainingMs, 0)
  assert.equal(complete.elapsedMs, 166000)
})
