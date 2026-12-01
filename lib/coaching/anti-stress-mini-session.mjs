import {ANTI_STRESS_MINI_SECONDS, ANTI_STRESS_MINI_SESSION_ID, ANTI_STRESS_MINI_VERSION} from './anti-stress-course.mjs'
import {antiStressMiniDaybookResult, coachProgressFeed} from './coach-progress-feed.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'

const uuid = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
const token = value => typeof value === 'string' && /^[A-Za-z0-9:_-]{1,128}$/.test(value)
const timestamp = value => Number.isSafeInteger(value) && value >= 0
const conflict = () => { throw Error('MINI_SESSION_CONFLICT') }
const matches = (record, value) => record?.ownerId === value?.ownerId &&
  record?.binding?.courseRunId === value?.runId && record?.binding?.protocolId === value?.protocolId

// Internal account-scoped record transition. Only an authenticated service
// may bind the owner, time, consent and finalized transport events.
export function startAntiStressMiniSession({ownerId, runId, protocolId, locale, personaId, atMs, consent} = {}) {
  const deadlineAt = atMs + ANTI_STRESS_MINI_SECONDS * 1000
  if (![ownerId, runId, protocolId].every(uuid) || runId === protocolId || !timestamp(atMs) || !timestamp(deadlineAt) ||
      !['en', 'ru', 'es'].includes(locale) || !PUBLIC_COACH_PERSONA_IDS.includes(personaId) ||
      !['explicit_client_session_consent', 'synthetic_trial_only'].includes(consent)) conflict()
  return {ownerId, locale, personaId, synthetic: consent === 'synthetic_trial_only', binding: {courseRunId: runId, protocolId, sessionId: ANTI_STRESS_MINI_SESSION_ID,
    scenarioVersion: ANTI_STRESS_MINI_VERSION}, startedAt: atMs, deadlineAt, lastAt: atMs, endedAt: null, revision: 0,
    connectionId: null, usedConnections: [], turns: []}
}

export function applyAntiStressMiniSessionEvent(record, event) {
  if (!record || !event || !matches(record, event) || record.endedAt !== null || event.expectedRevision !== record.revision ||
      !timestamp(event.atMs) || event.atMs < record.lastAt) conflict()
  const {action, atMs, connectionId} = event
  const next = {...record, revision: record.revision + 1, lastAt: atMs}
  if (action === 'close' || action === 'expire') {
    if (action === 'expire' && atMs < record.deadlineAt) conflict()
    return {...next, endedAt: Math.min(atMs, record.deadlineAt), connectionId: null}
  }
  if (atMs >= record.deadlineAt || !token(connectionId)) conflict()
  if (action === 'connect') {
    if (record.connectionId !== null || record.usedConnections.includes(connectionId)) conflict()
    return {...next, connectionId, usedConnections: [...record.usedConnections, connectionId]}
  }
  if (connectionId !== record.connectionId) conflict()
  if (action === 'disconnect') return {...next, connectionId: null}
  if (action !== 'turn' || record.synthetic || record.turns.length >= 128 || event.proof !== 'server_observed_final_turn' || !['coach', 'client'].includes(event.role) ||
      !token(event.turnId) || record.turns.some(turn => turn.turnId === event.turnId) ||
      typeof event.text !== 'string' || !event.text.trim() || event.text.length > 8000) conflict()
  return {...next, turns: [...record.turns, {...record.binding, kind: 'turn', proof: event.proof, turnId: event.turnId,
    atMs, segmentId: connectionId, connectionId, coachId: record.personaId, role: event.role, text: event.text,
    interrupted: event.interrupted === true}]}
}

// Strip transport/provenance internals before returning the owner-facing view.
export function readAntiStressMiniSession(record, identity, now, template) {
  if (!record || !identity || !matches(record, identity) || !timestamp(now) || now < record.lastAt) return null
  const selection = {runId: identity.runId, protocolId: identity.protocolId, sessionId: record.binding.sessionId}
  const {binding, startedAt, deadlineAt, endedAt, turns, locale} = record
  const data = {binding, template, startedAt, endedAt: endedAt ?? (now >= deadlineAt ? deadlineAt : null), turns}
  const inputs = {selection, locale, now, data}
  const progress = coachProgressFeed(inputs)
  if (!progress) return null
  return {selection, locale, ...(binding.templateVersion ? {templateVersion: binding.templateVersion} : {}), revision: record.revision, deadlineAt, connected: data.endedAt === null && record.connectionId !== null,
    progress, daybook: record.synthetic ? null : antiStressMiniDaybookResult(inputs)}
}
