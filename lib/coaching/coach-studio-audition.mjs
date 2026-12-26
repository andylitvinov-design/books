import {COACH_STUDIO_ID, COACH_STUDIO_SLUG, inspectCoachStudioDraft} from './coach-studio-draft.mjs'
import {studioVoices} from './coach-studio-voices.mjs'

export const studioAuditionLocales = ['ru', 'en']

// The same projection is used in the editor and again on the server after
// loading the saved row. Object keys, rights records and prompt text stay private.
export function studioAuditionChoice(draft, locale) {
  if (!studioAuditionLocales.includes(locale)) return {reason: 'language_unsupported'}
  if (!draft?.revision) return {reason: 'save_required'}
  const content = draft.content
  const voice = studioVoices[locale].find(option => option.name === content?.voiceCandidates?.[locale])
  if (!voice) return {reason: 'voice_required'}
  if (!draft.media?.version) return {reason: 'photo_required'}
  const checks = inspectCoachStudioDraft(content)
  if (!checks.passportComplete || !checks.scoresComplete) return {reason: 'passport_required'}
  if (!COACH_STUDIO_SLUG.test(draft.slug) || content.publicContent.persona.id !== draft.slug) {
    return {reason: 'passport_required'}
  }
  return {choice: {
    personaId: draft.slug,
    locale,
    voiceName: voice.name,
    name: content.publicContent.persona.name[locale],
    revision: draft.revision,
    photoVersion: draft.media.version,
  }}
}

export function studioAuditionSelection({draftId, revision, locale, scenario}) {
  if (typeof draftId !== 'string' || !COACH_STUDIO_ID.test(draftId) ||
    !Number.isSafeInteger(revision) || revision < 1 || revision >= 2147483647 ||
    !studioAuditionLocales.includes(locale)) {
    throw Error('STUDIO_AUDITION_INVALID')
  }
  if (scenario !== undefined && (!scenario || Object.keys(scenario).length !== 2 || typeof scenario.id !== 'string' ||
    !COACH_STUDIO_ID.test(scenario.id) || !Number.isSafeInteger(scenario.revision) ||
    scenario.revision < 1 || scenario.revision >= 2147483647)) {
    throw Error('STUDIO_AUDITION_INVALID')
  }
  return {draftId, revision, locale, ...(scenario ? {scenario} : {})}
}

export function readStudioAuditionEntry(body, accountId) {
  const {type, draftId, revision, locale, adult, nonpersonalOnly, voiceConsent, scenario} = body || {}
  if (!accountId || Object.keys(body || {}).length !== (scenario === undefined ? 7 : 8) ||
    type !== 'hh_studio_coach_audition_enter' || adult !== true || nonpersonalOnly !== true || voiceConsent !== true) {
    throw Error('STUDIO_AUDITION_INVALID')
  }
  return studioAuditionSelection({draftId, revision, locale, scenario})
}
