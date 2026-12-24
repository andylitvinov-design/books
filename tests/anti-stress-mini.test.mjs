import './deep-psychosomatics-runtime-candidates.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {antiStressMiniProtocolRows, antiStressMiniResult, antiStressMiniScenario, antiStressResult, antiStressScenario} from '../lib/coaching/anti-stress-course.mjs'
import {antiStressMiniProgress} from '../lib/coaching/anti-stress-progress.mjs'
import {antiStressMiniDirective, antiStressMiniVoice} from '../lib/coaching/anti-stress-mini.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'

const miniId = 'anti_stress_mini'
const groundId = 'anti_stress_ground'

test('Mini reuses all 18 My Ground evidence blocks in a distinct localized 180-second scenario', () => {
  for (const locale of ['en', 'ru', 'es']) {
    const ground = antiStressScenario(groundId, locale)
    const mini = antiStressMiniScenario(locale)
    assert.equal(mini.sessionId, miniId)
    assert.equal(antiStressScenario(miniId, locale), null)
    assert.equal(mini.programType, 'therapy')
    assert.equal(mini.durationSeconds, 180)
    assert.equal(mini.minuteDots, 3)
    assert.notEqual(mini.version, ground.version)
    assert.deepEqual(mini.stages.map(({id}) => id), ['contact', 'state', 'need', 'resource', 'ground', 'integration'])
    assert.equal(mini.stages[0].from, 0)
    assert.equal(mini.stages.at(-1).to, 180)
    for (let i = 1; i < mini.stages.length; i++) assert.equal(mini.stages[i].from, mini.stages[i - 1].to)
    assert.equal(mini.fields.length, 18)
    assert.deepEqual(new Set(mini.fields.map(({id}) => id)), new Set(ground.fields.map(({id}) => id)))
    assert.ok(mini.fields.every(field => field.question && field.label && mini.stages.some(({id}) => id === field.stage)))
  }
})

test('Mini progress is pinned to the session and original server start through reconnect and expiry', () => {
  const initial = antiStressMiniProgress({sessionId: miniId})
  assert.equal(initial.activeStage, 'contact')
  assert.equal(initial.groups[0].tone, 'gray')
  assert.equal(initial.remainingMs, 180000)
  const snapshot = {sessionId: miniId, startedAt: 10000}
  const first = antiStressMiniProgress({...snapshot, now: 80000})
  assert.equal(first.activeStage, 'resource')
  assert.equal(first.groups[0].tone, 'green')
  assert.equal(first.remainingMs, 110000)
  assert.equal(first.groups.flatMap(({children}) => children).length, 18)
  assert.equal(first.groups.slice(1).some(({tone}) => tone === 'green'), false)
  const reconnected = antiStressMiniProgress({...snapshot, now: 160000})
  assert.equal(reconnected.activeStage, 'integration')
  assert.equal(reconnected.remainingMs, 30000)
  const expired = antiStressMiniProgress({...snapshot, now: 191000})
  assert.equal(expired.activeStage, null)
  assert.equal(expired.remainingMs, 0)
  assert.equal(antiStressMiniProgress({...snapshot, sessionId: groundId, now: 80000}), null)
})

test('Mini results use only its own reviewed evidence and require explicit practice permission', () => {
  const mini = antiStressMiniScenario()
  const ground = antiStressScenario(groundId)
  const row = (fieldId, value, scenarioVersion = mini.version) => ({
    fieldId, value, scenarioVersion, status: 'confirmed', reviewed: true, evidenceId: fieldId
  })
  const rows = [row('stress_before', 6), row('stress_after', 2, ground.version), row('practice_status', 'attempted')]
  assert.equal(antiStressMiniProtocolRows(rows).find(({fieldId}) => fieldId === 'practice_status').status, 'needs_confirmation')
  assert.deepEqual(antiStressMiniResult(rows).stress, {before: 6, after: null, change: null, scale: [0, 10], selfReported: true})
  assert.equal(antiStressMiniResult([...rows, row('practice_consent', 'accepted')]).practiceStatus, 'attempted')
  assert.equal(antiStressResult(groundId, rows).stress.before, null)
})

test('Mini Director honors consent, safety and time before guiding one grounding cue', () => {
  const selection = {sessionId: miniId, startedAt: 0, now: 110000}
  const context = {safetyState: 'clear', sessionConsent: 'accepted', connected: true}
  assert.equal(antiStressMiniDirective(selection, context).action, 'invite-practice-consent')
  assert.equal(antiStressMiniDirective(selection, {...context, practiceConsent: 'accepted'}).action, 'guide-one-cue-and-wait')
  assert.equal(antiStressMiniDirective(selection, {...context, practiceConsent: 'declined'}).action, 'respect-skip')
  assert.equal(antiStressMiniDirective(selection, {...context, practiceConsent: 'accepted', distressIncreased: true}).action, 'stop-practice-and-offer-support')
  assert.equal(antiStressMiniDirective(selection, {...context, safetyState: 'crisis'}).action, 'existing-safety-path')
  assert.equal(antiStressMiniDirective({...selection, now: 179001}, context).action, 'gentle-integration')
  assert.equal(antiStressMiniDirective({...selection, now: 180000}, context).action, 'gentle-close')
})

test('Mini selects locked EN and RU voices and explicit ES candidates for synthetic trials', () => {
  for (const locale of ['en', 'ru', 'es']) {
    const directions = new Set()
    let expected = 0
    for (const personaId of PUBLIC_COACH_PERSONA_IDS) {
      const voice = antiStressMiniVoice(personaId, locale, {synthetic: true})
      const registered = COACH_MODULE_REGISTRY.get(personaId)
      if (locale === 'es' && registered && !COACH_MODULE_REGISTRY.voiceAllowed(personaId, locale)) {
        assert.equal(voice, null, 'No synthetic bypass for a held module locale: '+personaId)
        assert.equal(antiStressMiniVoice(personaId, locale), null)
        continue
      }
      assert.ok(voice?.voiceName)
      if (locale === 'es' && !registered) assert.equal(antiStressMiniVoice(personaId, locale), null)
      else assert.equal(voice.voiceName, lockedCoachSessionVoice(personaId, locale))
      assert.match(voice.instruction, /Therapy mode/)
      directions.add(voice.instruction)
      expected++
    }
    assert.equal(directions.size, expected)
  }
  assert.equal(antiStressMiniVoice('not-a-persona', 'en'), null)
})
