import {ANTI_STRESS_MINI_SESSION_ID, ANTI_STRESS_MINI_SECONDS, ANTI_STRESS_MINI_VERSION, antiStressMiniResult, antiStressMiniScenario} from './anti-stress-course.mjs'
import {antiStressExactObservedReview} from './anti-stress-observed-review.mjs'
import {antiStressMiniProgress, antiStressProgressProjection} from './anti-stress-progress.mjs'

const isMini = selection => selection?.sessionId === ANTI_STRESS_MINI_SESSION_ID
const validId = value => typeof value === 'string' && /^[A-Za-z0-9:_-]{1,128}$/.test(value)

// `data` must originate in an owner-scoped session reader. Only exact
// server-observed question, answer, echo and confirmation yield a result.
function reviewedMiniSession({selection, data, locale = 'en', now}) {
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
    ledger.set(row.fieldId, {fieldId: row.fieldId, status: row.status, value: row.value,
      scenarioVersion: binding.scenarioVersion, reviewed: true, evidenceId: row.confirmationTurnId})
  }
  return {binding, ledger: [...ledger.values()], startedAt, endedAt, stop}
}

// Pick the scenario by sessionId, then return the shared progress view.
export function coachProgressFeed({selection, data = null, locale = 'en', now, elapsedMs = 0} = {}) {
  if (!isMini(selection)) return antiStressProgressProjection({selection, data, locale, elapsedMs})
  if (data === null) return {...antiStressMiniProgress({sessionId: selection.sessionId, locale}), available: false}
  const bound = reviewedMiniSession({selection, data, locale, now})
  if (!bound) return null
  const view = antiStressMiniProgress({sessionId: selection.sessionId, locale, ledger: bound.ledger, startedAt: bound.startedAt, now: bound.stop, template: data.template})
  return {...view, available: true, ...(bound.endedAt !== null ? {activeStage: null, remainingMs: 0} : {})}
}

export function antiStressMiniDaybookResult(input = {}) {
  const bound = reviewedMiniSession(input)
  if (!bound || bound.endedAt === null || !bound.ledger.some(row => row.status === 'confirmed')) return null
  const result = antiStressMiniResult(bound.ledger, input.locale, input.data.template)
  delete result.meditation
  return {binding: bound.binding, endedAt: bound.endedAt, result}
}
