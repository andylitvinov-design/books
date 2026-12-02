import {antiStressMiniScenario} from './anti-stress-course.mjs'
import {antiStressMiniProgress} from './anti-stress-progress.mjs'
import {allowedGeminiCoachVoice, coachVocalDelivery, lockedCoachSessionVoice} from './gemini-voice-catalog.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './persona-registry.mjs'

const spanishAuditionVoices = Object.freeze({
  mira: 'Gacrux', max: 'Laomedeia', sofia: 'Despina', alex: 'Iapetus',
  merlin: 'Rasalgethi', harry: 'Puck', genie: 'Algieba', caesar: 'Algenib'
})

export function antiStressMiniVoice(personaId, locale, {synthetic = false} = {}) {
  if (!PUBLIC_COACH_PERSONA_IDS.includes(personaId) || !['en', 'ru', 'es'].includes(locale)) return null
  const approved = lockedCoachSessionVoice(personaId, locale)
  const audition = synthetic === true && locale === 'es' ? spanishAuditionVoices[personaId] : null
  const voiceName = approved ?? (allowedGeminiCoachVoice(personaId, audition) ? audition : null)
  return voiceName ? {voiceName, instruction: coachVocalDelivery(personaId, locale, voiceName, 'therapy')} : null
}

// Selection and context come from server-owned consent, the exact encounter
// and the existing safety classifier. Provider output cannot authorize a cue.
export function antiStressMiniDirective(selection, context = {}) {
  const progress = antiStressMiniProgress(selection)
  if (!progress) return null
  const {activeStage: stage, elapsedMs, remainingMs, scenarioVersion, groups} = progress
  const directive = {stage, scenarioVersion, programType: 'therapy', allowSilence: true, maxQuestions: 0}
  const {safetyState, connected, sessionConsent, practiceConsent, practiceStatus, clientRequest, distressIncreased} = context
  if (safetyState === 'urgent' || safetyState === 'crisis') return {...directive, action: 'existing-safety-path'}
  if (clientRequest === 'stop' || sessionConsent === 'declined') return {...directive, action: 'stop-with-support'}
  if (remainingMs === 0) return {...directive, action: 'gentle-close'}
  if (!connected || clientRequest === 'pause') return {...directive, action: 'hold'}
  if (safetyState !== 'clear') return {...directive, action: 'assess-safety', maxQuestions: 1}
  if (distressIncreased) return {...directive, action: 'stop-practice-and-offer-support'}
  if (sessionConsent !== 'accepted') return {...directive, action: 'invite-explicit-start', maxQuestions: 1}
  if (selection.startedAt == null || clientRequest === 'slow') return {...directive, action: 'reflect-and-wait'}
  const questions = groups.find(group => group.id === stage)?.children.filter(row =>
    row.status === 'not_explored' || row.status === 'needs_confirmation') ?? []
  const reflection = (action = 'listen-and-reflect') => ({
    ...directive, action, maxQuestions: questions.length ? 1 : 0, questions: questions.map(row => row.question)
  })
  if (stage === 'integration') return reflection('gentle-integration')
  if (stage !== 'ground') return reflection()
  if (clientRequest === 'skip' || practiceConsent === 'declined' || ['stopped', 'declined', 'not_attempted'].includes(practiceStatus)) {
    return {...directive, action: 'respect-skip'}
  }
  if (['attempted', 'adapted'].includes(practiceStatus)) return reflection()
  const scenario = antiStressMiniScenario(selection.locale, selection.template)
  const groundRemainingMs = scenario.stages.find(window => window.id === stage).to * 1000 - elapsedMs
  if (groundRemainingMs <= 10000) return {...directive, action: 'reflect-and-wait'}
  if (practiceConsent !== 'accepted') return {...directive, action: 'invite-practice-consent', maxQuestions: 1}
  return {...directive, action: 'guide-one-cue-and-wait', instruction: scenario.practice,
    maxPracticeSeconds: Math.min(30, Math.floor(groundRemainingMs / 1000))}
}
