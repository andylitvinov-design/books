import {ANTI_STRESS_MINI_SESSION_ID, ANTI_STRESS_MINI_VERSION} from '../coaching/anti-stress-course.mjs'
import {localJournalDay} from './daybook-journal-contract.mjs'
import {requireUUID} from '../assessments/contracts.js'

const labels = {
  en: ['Anti-Stress Mini', 'Tension before', 'Tension after', 'Chosen support', 'My observation', 'My reminder'],
  ru: ['Антистресс Мини', 'Напряжение до', 'Напряжение после', 'Моя опора', 'Мои наблюдения', 'Моя подсказка'],
  es: ['Antiestrés Mini', 'Tensión inicial', 'Tensión final', 'Apoyo elegido', 'Lo que noté', 'Mi recordatorio'],
}

// The owner explicitly saves a journal note from the closed session view.
// Allowlist fields so dialogue, resources awaiting review and meditation stay out.
export function antiStressMiniJournalDraft(receipt, locale, timezone) {
  const terms = Object.hasOwn(labels, locale) ? labels[locale] : null
  const {binding, result, endedAt} = receipt ?? {}
  if (!terms || binding?.sessionId !== ANTI_STRESS_MINI_SESSION_ID || binding.scenarioVersion !== ANTI_STRESS_MINI_VERSION ||
      result?.sessionId !== binding.sessionId || result.version !== binding.scenarioVersion || result.programType !== 'therapy' ||
      !Number.isSafeInteger(endedAt) || endedAt < 0) return null
  const rating = value => Number.isInteger(value) && value >= 0 && value <= 10 ? `${value}/10` : ''
  const stress = result.stress?.selfReported === true ? result.stress : {}
  const fields = [rating(stress.before), rating(stress.after), result.chosenResource, result.observation, result.carryover]
  const details = fields.flatMap((value, index) => typeof value === 'string' && value.trim() ? [terms[index + 1] + '\n' + value.trim().slice(0, 2000)] : [])
  if (!details.length) return null
  try {
    return {id: requireUUID(binding.protocolId), revision: 0, text: [terms[0], ...details].join('\n\n'),
      tags: [ANTI_STRESS_MINI_VERSION], kind: 'note', locale, timezone,
      localDay: localJournalDay(new Date(endedAt).toISOString(), timezone), goalId: null}
  } catch {
    return null
  }
}
