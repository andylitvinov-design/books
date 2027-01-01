import {V16_RU_CANONICAL_IDS} from '../../data/assessments/v16-russian-canonical-definitions.mjs'
import { MONITORING_CATALOG } from '../../data/assessments/catalog.js'
import { getAssessmentDefinition } from '../assessments/definitions.js'
import { fail, onlyKeys, requireUUID } from '../assessments/contracts.js'
import { normalizeTestPreferences } from './test-selection-intent.js'

const catalogByKey = new Map(MONITORING_CATALOG.map((item) => [item.key, item]))

// A single Start action remains a manageable set of <=12 questionnaires, but
// the persistent account selection can grow as the person returns over time.
export const MAX_SAVED_ACCOUNT_TESTS = 100

export function appendSavedTestIds(existingIds, requestedIds) {
  const merged = [...new Set([...(existingIds || []), ...requestedIds])]
  if (merged.length > MAX_SAVED_ACCOUNT_TESTS) fail('TEST_PLAN_CAPACITY', 409)
  return merged
}

function planItem(value) {
  onlyKeys(value, ['definitionKey', 'definitionVersion', 'instrumentLocale'])
  if (typeof value.definitionKey !== 'string' || typeof value.definitionVersion !== 'string' || typeof value.instrumentLocale !== 'string')
    fail('INVALID_PLAN_ITEM')
  const catalog = catalogByKey.get(value.definitionKey)
  if (!catalog || !catalog.startable || catalog.rightsStatus !== 'cleared') fail('UNKNOWN_INSTRUMENT')
  let definition
  try {
    definition = getAssessmentDefinition(value.definitionKey, value.definitionVersion, value.instrumentLocale)
  } catch {
    fail('UNKNOWN_INSTRUMENT')
  }
  if (definition.key !== catalog.key || definition.version !== catalog.version) fail('UNKNOWN_INSTRUMENT')
  return { catalog, definition }
}

export function validateTestPlanInput(input, { audience } = {}) {
  onlyKeys(input, ['items', 'operationId', 'replaceActive', 'appendActive', 'selectionPreferences'])
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 12) fail('INVALID_PLAN_ITEMS')
  const operationId = requireUUID(input.operationId)
  if (input.replaceActive !== undefined && typeof input.replaceActive !== 'boolean') fail('INVALID_REPLACE_ACTIVE')
  if (input.appendActive !== undefined && typeof input.appendActive !== 'boolean') fail('INVALID_APPEND_ACTIVE')
  if (input.appendActive && (input.replaceActive || audience !== 'account')) fail('INVALID_PLAN_MODE')
  if (audience === 'guest' && input.selectionPreferences !== undefined) fail('INVALID_PLAN_PREFERENCES')
  const preferences = input.selectionPreferences === undefined ? null : normalizeTestPreferences(input.selectionPreferences)
  if (input.selectionPreferences !== undefined && preferences === null) fail('INVALID_PLAN_PREFERENCES')
  const resolved = input.items.map(planItem)
  // V16 editions are admitted by the dedicated authenticated course repository.
  if (resolved.some(({definition})=>V16_RU_CANONICAL_IDS.includes(definition.id))) fail('TEST_UNAVAILABLE',403)
  const ids = resolved.map(({ definition }) => definition.id)
  if (new Set(ids).size !== ids.length) fail('DUPLICATE_DEFINITION')
  if (audience === 'guest' && resolved.some(({ catalog,definition }) => catalog.guestEligible === false || definition.source?.translationStatus === 'hh-forward-translation-unvalidated')) fail('GUEST_TEST_UNAVAILABLE', 403)
  if (!['guest', 'account'].includes(audience)) fail('INVALID_AUDIENCE')
  return Object.freeze({
    operationId,
    replaceActive: input.replaceActive === true,
    appendActive: input.appendActive === true,
    selectionPreferences: preferences,
    definitionIds: Object.freeze(ids),
    definitions: Object.freeze(resolved.map(({ definition }) => definition)),
  })
}


// A signed-in test battery is a choice of instruments, not a required testing order.
// The next index points to the first instrument not yet completed in this battery.
export function nextOutstandingDefinitionIndex(definitionIds, completedDefinitionIds) {
  const completed = new Set(completedDefinitionIds)
  const next = definitionIds.findIndex((id) => !completed.has(id))
  return next === -1 ? definitionIds.length : next
}
