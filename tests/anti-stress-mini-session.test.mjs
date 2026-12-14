import test from 'node:test'
// Shared native checkpoint recovery runs in the existing voice/session gate.
import './native-express-progress.test.mjs'
import './native-express-shared-recovery.test.mjs'
import assert from 'node:assert/strict'
import {startAntiStressMiniSession, applyAntiStressMiniSessionEvent, readAntiStressMiniSession} from '../lib/coaching/anti-stress-mini-session.mjs'
import {antiStressMiniScenario} from '../lib/coaching/anti-stress-course.mjs'
import {antiStressReviewEcho} from '../lib/coaching/anti-stress-observed-review.mjs'

const ids = {ownerId: 'ceb138d6-2500-4ab4-bfa4-7f79d077cec9', runId: '38b228b9-1163-4842-aead-92e1776c2726', protocolId: '3ce09279-e040-4cdc-9a9f-8c268737406b'}
const initial = () => startAntiStressMiniSession({...ids, locale: 'en', personaId: 'mira', atMs: 1000, consent: 'explicit_client_session_consent'})
const event = (state, action, patch) => applyAntiStressMiniSessionEvent(state, {...ids, expectedRevision: state.revision, action, ...patch})

test('reconnect preserves the deadline and invalidates the prior connection', () => {
  const first = event(initial(), 'connect', {connectionId: 'first', atMs: 1000})
  const paused = event(first, 'disconnect', {connectionId: 'first', atMs: 50000})
  const second = event(paused, 'connect', {connectionId: 'second', atMs: 71000})
  assert.equal(readAntiStressMiniSession(second, ids, 141000).progress.remainingMs, 40000)
  assert.throws(() => event(second, 'disconnect', {connectionId: 'first', atMs: 141000}), /MINI_SESSION_CONFLICT/)
  const closed = event(second, 'expire', {atMs: 181001})
  assert.equal(closed.endedAt, 181000)
  assert.throws(() => event(closed, 'connect', {connectionId: 'third', atMs: 181001}), /MINI_SESSION_CONFLICT/)
})

test('closed session yields reviewed Daybook result only for its exact owner and protocol', () => {
  let record = event(initial(), 'connect', {connectionId: 'first', atMs: 1000})
  const field = antiStressMiniScenario('en').fields.find(value => value.id === 'stress_before')
  for (const [index, text] of [field.question, '6', antiStressReviewEcho('6'), 'Yes'].entries()) {
    record = event(record, 'turn', {connectionId: 'first', atMs: 25000 + index * 300,
      turnId: 'review-' + index, proof: 'server_observed_final_turn', role: index % 2 === 0 ? 'coach' : 'client', text})
  }
  assert.deepEqual(record.reviewedFields[0].sourceTurnIds, ['review-0','review-1','review-2','review-3'])
  assert.equal(record.reviewedFields[0].value, 6)
  assert.equal(readAntiStressMiniSession(record, ids, 27000).daybook, null)
  const closed = event(record, 'close', {atMs: 28000})
  assert.equal(readAntiStressMiniSession(closed, ids, 28100).daybook.result.stress.before, 6)
  const withoutTranscript = {...closed, turns: []}
  assert.deepEqual(readAntiStressMiniSession(withoutTranscript, ids, 28100), readAntiStressMiniSession(closed, ids, 28100))
  const [reviewed] = closed.reviewedFields
  assert.equal(readAntiStressMiniSession({...closed, reviewedFields: [{...reviewed, protocolId: ids.runId}]}, ids, 28100), null)
  // A record from before the snapshot writer retains its exact historical confirmation.
  const legacy = {...record}
  delete legacy.reviewedFields
  const adopted = event(legacy, 'close', {atMs: 28000})
  assert.deepEqual(adopted.reviewedFields, closed.reviewedFields)
  assert.deepEqual(readAntiStressMiniSession({...adopted, turns: []}, ids, 28100), readAntiStressMiniSession(closed, ids, 28100))
  assert.equal(readAntiStressMiniSession(closed, ids, 28100).progress.activeStage, null)
  assert.equal(readAntiStressMiniSession(closed, {...ids, ownerId: 'different-account'}, 28100), null)
  assert.equal(readAntiStressMiniSession(closed, {...ids, protocolId: ids.runId}, 28100), null)
})

test('the reducer requires explicit consent, current revision, and trusted final turn proof', () => {
  assert.throws(() => startAntiStressMiniSession({...ids, atMs: 1000, locale: 'en', personaId: 'mira'}), /MINI_SESSION_CONFLICT/)
  const record = event(initial(), 'connect', {atMs: 1000, connectionId: 'first'})
  assert.throws(() => event(record, 'disconnect', {connectionId: 'first', atMs: 1100, expectedRevision: 0}), /MINI_SESSION_CONFLICT/)
  assert.throws(() => event(record, 'turn', {connectionId: 'first', atMs: 1100, proof: 'browser_claim', text: 'yes', role: 'client'}), /MINI_SESSION_CONFLICT/)
})

test('the synthetic probe cannot record client evidence or produce a Daybook receipt', () => {
  const trial = startAntiStressMiniSession({...ids, locale: 'en', personaId: 'mira', atMs: 1000, consent: 'synthetic_trial_only'})
  const connected = event(trial, 'connect', {atMs: 1000, connectionId: 'fixture'})
  assert.throws(() => event(connected, 'turn', {connectionId: 'fixture', atMs: 22000, turnId: 'trial',
    role: 'client', text: 'synthetic text', proof: 'server_observed_final_turn'}), /MINI_SESSION_CONFLICT/)
  const view = readAntiStressMiniSession(connected, ids, 181005)
  assert.equal(view.connected, false)
  assert.equal(view.progress.remainingMs, 0)
  assert.equal(view.daybook, null)
})

test('trusted private voice normalizes explicit spoken numerals, not qualitative guesses',()=>{
 let record=event(initial(),'connect',{connectionId:'first',atMs:1000})
 const field=antiStressMiniScenario('en').fields.find(f=>f.id==='stress_before')
 for(const [index,text] of [field.question,'seven out of ten',antiStressReviewEcho('seven out of ten'),'Yes'].entries())record=event(record,'turn',{connectionId:'first',atMs:25000+index*300,turnId:'spoken-'+index,proof:'server_observed_final_turn',role:index%2===0?'coach':'client',text})
 assert.equal(record.reviewedFields[0].value,7)
})
