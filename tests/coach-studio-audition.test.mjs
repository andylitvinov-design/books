import assert from 'node:assert/strict'
import test from 'node:test'
import {readStudioAuditionEntry, studioAuditionChoice} from '../lib/coaching/coach-studio-audition.mjs'
import {studioAuditionInstructions} from '../lib/coaching/coach-studio-audition-setup.mjs'
import {studioVoices} from '../lib/coaching/coach-studio-voices.mjs'
import {readCoachStudioDraft} from '../lib/coaching/coach-studio-draft.mjs'
import {issueOwnerNativeDirectToken} from '../lib/coaching/owner-native-direct-token.mjs'
import {COACH_SKILL_KEYS} from '../lib/coaching/coach-skill-catalog.mjs'
import {
  COACH_CHARACTER_V4_FIELDS, COACH_MODULE_COMPACT_LISTS, COACH_MODULE_LOCALES,
  COACH_MODULE_PASSPORT_FIELDS, COACH_MODULE_PERSONA_FIELDS, COACH_MODULE_PROMPT_STAGES,
} from '../lib/coaching/coach-modules/passport-contract.mjs'

const draftId = '2d3ced66-5bf9-4ca0-8d10-3b24f7a8c34f'
const slug = 'fictional-studio-test'
const entry = {type: 'hh_studio_coach_audition_enter', draftId, revision: 3,
  locale: 'en', adult: true, nonpersonalOnly: true, voiceConsent: true}

test('Studio admits only the saved revision and rejects client supplied settings and consent omissions', () => {
  assert.deepEqual(readStudioAuditionEntry(entry, 'owner'), {draftId, revision: 3, locale: 'en'})
  for (const invalid of [
    {...entry, voiceName: 'other'}, {...entry, personaId: 'mira'}, {...entry, locale: 'es'},
    {...entry, revision: '3'}, {...entry, adult: false}, {...entry, nonpersonalOnly: false},
    {...entry, voiceConsent: false}, {...entry, draftId: 'another-coach'},
  ]) assert.throws(() => readStudioAuditionEntry(invalid, 'owner'), /STUDIO_AUDITION_INVALID/)
  assert.throws(() => readStudioAuditionEntry(entry, null), /STUDIO_AUDITION_INVALID/)
})

function fictionalDraft() {
  const form = new FormData()
  form.set('id', draftId)
  form.set('revision', '3')
  form.set('slug', slug)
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
  COACH_SKILL_KEYS.forEach(key => form.set('skill.' + key, '5'))
  const {draft: content, revision} = readCoachStudioDraft(form)
  content.voiceCandidates = {ru: studioVoices.ru.at(-1).name, en: studioVoices.en[0].name}
  return {slug, revision, content, media: {version: 'private-photo-version', variants: {portrait: {objectKey: 'private-image'}}}}
}

test('a saved Studio audition locks the selected voice and language without disclosing the photo or passport', async () => {
  const draft = fictionalDraft()
  assert.equal(studioAuditionChoice({...draft, media: null}, 'en').reason, 'photo_required')
  assert.equal(studioAuditionChoice({...draft, revision: 0}, 'en').reason, 'save_required')
  assert.equal(studioAuditionChoice(draft, 'es').reason, 'language_unsupported')
  assert.equal(studioAuditionChoice({...draft, content: {...draft.content, voiceCandidates: {}}}, 'ru').reason, 'voice_required')
  for (const [locale, languageCode, language] of [['en', 'en-US', 'English'], ['ru', 'ru-RU', 'Russian']]) {
    const {choice} = studioAuditionChoice(draft, locale)
    const instructions = studioAuditionInstructions(draft.content, choice)
    const selection = {personaId: slug, locale, courseSessionId: 'acquaintance_public', studioAudition: {choice, instructions}}
    const now = Date.now()
    const token = await issueOwnerNativeDirectToken({
      apiKey: 'AIza' + 'f'.repeat(36), model: 'gemini-3.1-flash-live-preview',
    }, selection, 'acquaintance', now + 180000, {now, fetcher: async (_url, options) => {
      const body = JSON.parse(options.body)
      const setup = body.bidiGenerateContentSetup
      assert.equal(body.uses, 1)
      assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, choice.voiceName)
      assert.deepEqual(setup.inputAudioTranscription, {languageCodes: [languageCode]})
      assert.deepEqual(setup.tools, [])
      assert.match(setup.systemInstruction.parts[0].text, new RegExp('SESSION LANGUAGE LOCK: ' + language))
      assert.match(setup.systemInstruction.parts[0].text, new RegExp('mission ' + locale))
      assert.doesNotMatch(options.body, /private-image|private-photo-version/)
      return {ok: true, json: async () => ({name: 'auth_tokens/fixture-studio-token'})}
    }})
    assert.deepEqual(token.audition, choice)
    assert.equal(token.audition.revision, 3)
    assert.equal(token.audition.photoVersion, draft.media.version)
    assert.equal(token.voiceName, draft.content.voiceCandidates[locale])
    assert.doesNotMatch(JSON.stringify(token), /mission|private-image/)
  }
})
