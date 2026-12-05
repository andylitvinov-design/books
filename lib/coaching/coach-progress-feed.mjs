import {ANTI_STRESS_MINI_SESSION_ID, ANTI_STRESS_MINI_SECONDS, ANTI_STRESS_MINI_VERSION, antiStressMiniResult, antiStressMiniScenario} from './anti-stress-course.mjs'
import {antiStressExactObservedReview} from './anti-stress-observed-review.mjs'
import {antiStressMiniProgress, antiStressProgressProjection} from './anti-stress-progress.mjs'

const isMini = selection => selection?.sessionId === ANTI_STRESS_MINI_SESSION_ID
const validId = value => typeof value === 'string' && /^[A-Za-z0-9:_-]{1,128}$/.test(value)

// `data` must originate in an owner-scoped session reader. Only exact
// server-observed question, answer, echo and confirmation yield a result.
function reviewedMiniSession({selection, data, locale = 'en', now}, savedFields) {
  if (!isMini(selection) || !data || !validId(selection.runId) || !validId(selection.protocolId) || selection.runId === selection.protocolId) return null
  const binding = {courseRunId: selection.runId, protocolId: selection.protocolId, sessionId: selection.sessionId, scenarioVersion: ANTI_STRESS_MINI_VERSION}
  const template = data.template
  if (data.binding?.templateVersion !== undefined) {
    if (!template || template.templateVersion !== data.binding.templateVersion) return null
    binding.templateVersion = data.binding.templateVersion
  } else if (template !== undefined && template?.templateVersion !== ANTI_STRESS_MINI_VERSION) return null
  const scenario = antiStressMiniScenario(locale, template)
  if (!scenario) return null
  const matches = row => row && Object.entries(binding).every(([key, value]) => row[key] === value)
  const {startedAt, endedAt, turns} = data
  if (!matches(data.binding) || !Number.isSafeInteger(startedAt) || startedAt < 0 || !Number.isSafeInteger(now) ||
      now < startedAt || !Array.isArray(turns)) return null
  const deadline = startedAt + ANTI_STRESS_MINI_SECONDS * 1000
  if (!Number.isSafeInteger(deadline) || (endedAt !== null && (!Number.isSafeInteger(endedAt) || endedAt < startedAt || endedAt > Math.min(now, deadline)))) return null
  const stop = Math.min(now, endedAt ?? deadline)
  if (savedFields !== undefined) {
    if (!Array.isArray(savedFields) || savedFields.length > scenario.fields.length ||
        new Set(savedFields.map(row => row?.fieldId)).size !== savedFields.length ||
        savedFields.some(row => !matches(row) || row.templateVersion !== binding.templateVersion || row.reviewed !== true ||
          !Array.isArray(row.sourceTurnIds) || row.sourceTurnIds.length !== 4 || new Set(row.sourceTurnIds).size !== 4 ||
          !row.sourceTurnIds.every(validId) || row.sourceTurnIds[3] !== row.evidenceId ||
          !validId(row.evidenceId) || !scenario.fields.some(field => field.id === row.fieldId) ||
          !['confirmed', 'skipped'].includes(row.status))) return null
    return {binding, ledger: savedFields, startedAt, endedAt, stop}
  }
  const seen = new Set()
  for (const [index, turn] of turns.entries()) {
    if (!matches(turn) || !validId(turn.turnId) || seen.has(turn.turnId) || !validId(turn.segmentId) || !validId(turn.connectionId) || !validId(turn.coachId) ||
        !Number.isSafeInteger(turn.atMs) || turn.atMs < startedAt || turn.atMs > stop ||
        (index > 0 && turn.atMs < turns[index - 1].atMs) || typeof turn.text !== 'string' || turn.text.length > 8000) return null
    seen.add(turn.turnId)
  }
  const windows = new Map(scenario.stages.map(stage => [stage.id, stage]))
  const fieldStage = new Map(scenario.fields.map(field => [field.id, windows.get(field.stage)]))
  const ledger = new Map()
  for (let index = 3; index < turns.length; index++) {
    const window = turns.slice(index - 3, index + 1)
    if (window.some(turn => turn.interrupted === true)) continue
    const row = antiStressExactObservedReview({sessionId: binding.sessionId, locale, template, turns: window})
    if (!row) continue
    const stage = fieldStage.get(row.fieldId)
    const questionOffset = window[0].atMs - startedAt
    if (questionOffset < stage.from * 1000 || questionOffset >= stage.to * 1000) continue
    ledger.set(row.fieldId, {...binding, fieldId: row.fieldId, status: row.status, value: row.value,
      reviewed: true, evidenceId: row.confirmationTurnId,
      sourceTurnIds: window.map(turn => turn.turnId)})
  }
  return {binding, ledger: [...ledger.values()], startedAt, endedAt, stop}
}

// Called by the trusted writer. A new confirmation is derived once from its
// four finalized turns. Older encrypted records use their exact observed
// confirmations once when the writer first adopts the saved review fields.
export function miniFieldsFromObservedTurns(inputs) {
  const snapshot = reviewedMiniSession(inputs)
  if (!snapshot) throw Error('MINI_SESSION_CONFLICT')
  return snapshot.ledger
}

// Pick the scenario by sessionId, then return the shared progress view.
export function coachProgressFeed({selection, data = null, locale = 'en', now, elapsedMs = 0} = {}, savedFields) {
  if (!isMini(selection)) return antiStressProgressProjection({selection, data, locale, elapsedMs})
  if (data === null) return {...antiStressMiniProgress({sessionId: selection.sessionId, locale}), available: false}
  const bound = reviewedMiniSession({selection, data, locale, now}, savedFields)
  if (!bound) return null
  const view = antiStressMiniProgress({sessionId: selection.sessionId, locale, ledger: bound.ledger, startedAt: bound.startedAt, now: bound.stop, template: data.template})
  return {...view, available: true, ...(bound.endedAt !== null ? {activeStage: null, remainingMs: 0} : {})}
}

export function antiStressMiniDaybookResult(input = {}, savedFields) {
  const bound = reviewedMiniSession(input, savedFields)
  if (!bound || bound.endedAt === null || !bound.ledger.some(row => row.status === 'confirmed')) return null
  const result = antiStressMiniResult(bound.ledger, input.locale, input.data.template)
  delete result.meditation
  return {binding: bound.binding, endedAt: bound.endedAt, result}
}
