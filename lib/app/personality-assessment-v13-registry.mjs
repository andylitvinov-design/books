// Reference-only adapter. Do not expose this module's question bank through a public API.
import { getDefinitionById, provenance, validateAnswers } from '../assessments/definitions.js'
import { canonicalJSON } from '../assessments/contracts.js'
import { compareResults } from '../profile/history.js'
import { getV13Slot, PERSONALITY_ASSESSMENT_V13_SLOTS } from './personality-assessment-v13.mjs'

function need(condition, code) { if (!condition) throw new Error(code) }

// A version is pinned by all identity and content fields, not just a display name.
// The caller must obtain dbRow on the server from app.assessment_versions.
export function resolveV13Reference(slotId, instrumentLocale, dbRow) {
  const slot = getV13Slot(slotId)
  need(slot, 'UNKNOWN_COURSE_SLOT')
  const pin = slot.pins.find(p => p.locale === instrumentLocale)
  need(pin, 'INSTRUMENT_LOCALE_NOT_REGISTERED')
  need(dbRow && dbRow.status === 'published' &&
    dbRow.id === pin.id && dbRow.definition_key === slot.definitionKey &&
    dbRow.definition_version === pin.version && dbRow.instrument_locale === pin.locale &&
    dbRow.translation_version === pin.translationVersion &&
    dbRow.scoring_version === pin.scoringVersion && dbRow.content_hash === pin.contentHash,
  'COURSE_REGISTRY_VERSION_MISMATCH')
  const definition = getDefinitionById(pin.id)
  need(definition.key === slot.definitionKey && definition.version === pin.version &&
    definition.instrumentLocale === pin.locale && definition.translationVersion === pin.translationVersion &&
    definition.scoringVersion === pin.scoringVersion && definition.contentHash === pin.contentHash &&
    definition.questions.length === pin.questionCount &&
    new Set(definition.questions.map(q=>q.id)).size === pin.questionCount,
  'COURSE_SOURCE_VERSION_MISMATCH')
  need(Array.isArray(dbRow.questions) && canonicalJSON(dbRow.questions) === canonicalJSON(definition.questions) &&
    dbRow.definition && canonicalJSON(dbRow.definition) === canonicalJSON(definition),
  'COURSE_QUESTION_BANK_MISMATCH')
  return { slotId, definition, provenance: provenance(definition), admitted: false }
}

// All slots are preview-only until a separate reviewed release explicitly admits a version.
// There is deliberately no silent fallback from ES/RU to EN, BRS to BRCS, or imported scores to a native instrument.
export function v13QuestionInventory() {
  return PERSONALITY_ASSESSMENT_V13_SLOTS.map(slot=>({
    slotId:slot.slotId, definitionKey:slot.definitionKey, status:slot.registryStatus,
    expectedQuestionCount:slot.expectedQuestionCount, admitted:false,
    registered:slot.pins.map(pin=>{
      const d=getDefinitionById(pin.id)
      need(d.key===slot.definitionKey && d.contentHash===pin.contentHash &&
        d.instrumentLocale===pin.locale && d.version===pin.version &&
        d.translationVersion===pin.translationVersion && d.scoringVersion===pin.scoringVersion &&
        d.questions.length===pin.questionCount, 'COURSE_SOURCE_VERSION_MISMATCH')
      return {locale:pin.locale, definitionId:pin.id, questionCount:pin.questionCount}
    })
  }))
}

// Use canonical result history, never a new scoring algorithm or a normalized health/trait total.
// CFPB inputs must originate from the verified saved runs, not from user-supplied comparison parameters.
export function compareV13Measurements(slotId,current,prior,{currentAnswers,priorAnswers}={}) {
  const slot=getV13Slot(slotId)
  need(slot && slot.pins.some(p=>p.id===current?.definitionId) &&
    slot.pins.some(p=>p.id===prior?.definitionId),'COURSE_MEASUREMENT_NOT_REGISTERED')
  need(current.id!==prior.id && Date.parse(current.measurementAt)>Date.parse(prior.measurementAt),'COURSE_INVALID_MEASUREMENT_ORDER')
  const delta=compareResults(current,prior)
  if(slot.definitionKey==='cfpb-financial-wellbeing-5') {
    const definition=getDefinitionById(current.definitionId)
    const a=validateAnswers(definition,currentAnswers)
    const b=validateAnswers(definition,priorAnswers)
    need(a['cfpb5.06']===b['cfpb5.06'] && a['cfpb5.07']===b['cfpb5.07'],'COURSE_CONTEXT_MISMATCH')
  }
  return delta
}
