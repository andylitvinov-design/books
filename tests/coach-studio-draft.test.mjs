import assert from 'node:assert/strict'
import test from 'node:test'
import {validCoachModuleSkillScores} from '../lib/coaching/coach-modules/skill-scores-contract.mjs'
import {COACH_SKILL_KEYS} from '../lib/coaching/coach-skill-catalog.mjs'
import {
  COACH_CHARACTER_V4_FIELDS, COACH_MODULE_COMPACT_LISTS, COACH_MODULE_LOCALES,
  COACH_MODULE_PASSPORT_FIELDS, COACH_MODULE_PERSONA_FIELDS, COACH_MODULE_PROMPT_STAGES,
} from '../lib/coaching/coach-modules/passport-contract.mjs'
import {inspectCoachStudioDraft, readCoachStudioDraft} from '../lib/coaching/coach-studio-draft.mjs'

function makeForm() {
  const form = new FormData()
  form.set('id', '2d3ced66-5bf9-4ca0-8d10-3b24f7a8c34f')
  form.set('revision', '0')
  form.set('slug', 'fictional-studio-test')
  return form
}

test('permits an empty draft without assigning editorial scores or provider approval', () => {
  const form = makeForm()
  form.set('voiceRelease', 'approved')
  form.set('systemInstruction', 'Untrusted')
  const {draft, revision} = readCoachStudioDraft(form)
  assert.equal(revision, 0)
  assert.deepEqual(Object.keys(draft), ['publicContent', 'skillScores'])
  assert.deepEqual(draft.skillScores, {})
  const checks = inspectCoachStudioDraft(draft)
  assert.equal(checks.passportComplete, false)
  assert.equal(checks.scoresComplete, false)
  assert.equal(checks.missingSkills.length, 49)
})

test('the localized form round-trips the full canonical passport and 49 axes', () => {
  const form = makeForm()
  for (const locale of COACH_MODULE_LOCALES) {
    for (const [group, keys] of Object.entries({
      persona: COACH_MODULE_PERSONA_FIELDS, passport: COACH_MODULE_PASSPORT_FIELDS,
      characterV4: COACH_CHARACTER_V4_FIELDS, compact: ['character', 'quote', ...COACH_MODULE_COMPACT_LISTS],
    })) {
      for (const key of keys) form.set(group + '.' + key + '.' + locale, key + ' ' + locale)
    }
    for (const stage of COACH_MODULE_PROMPT_STAGES) form.set('prompts.' + locale + '.' + stage, stage + ' ' + locale)
  }
  form.set('method.GROW', 'on')
  form.set('method.Other', 'on')
  COACH_SKILL_KEYS.forEach((key, index) => form.set('skill.' + key, String(index % 10 + 1)))

  const {draft} = readCoachStudioDraft(form)
  assert.deepEqual(draft.publicContent.persona.methods, ['GROW'])
  assert.deepEqual(draft.publicContent.characterV4[0], ['philosophy en', 'philosophy ru', 'philosophy es'])
  assert.equal(draft.publicContent.persona.prompts.en.options, 'options en')
  assert.equal(draft.publicContent.passport.mission.ru, 'mission ru')
  assert.deepEqual(inspectCoachStudioDraft(draft), {passportComplete: true, scoresComplete: true, missingSkills: []})

  const {empathy, ...scores} = draft.skillScores
  assert.equal(validCoachModuleSkillScores({...scores, unknown: empathy}), false)
})

test('rejects invalid identifiers, revisions, scores and uploaded text fields', () => {
  for (const [field, value, expected] of [
    ['slug', 'constructor', 'INVALID_IDENTITY'],
    ['revision', '1.0', 'INVALID_IDENTITY'],
    ['revision', '2147483647', 'INVALID_IDENTITY'],
    ['skill.empathy', '0', 'INVALID_SCORE'],
    ['skill.empathy', '11', 'INVALID_SCORE'],
    ['persona.name.ru', 'x'.repeat(2001), 'INVALID_FIELD'],
    ['persona.name.en', new Blob(['invalid file']), 'INVALID_FIELD'],
  ]) {
    const form = makeForm()
    form.set(field, value)
    assert.throws(() => readCoachStudioDraft(form), {message: expected})
  }
})
