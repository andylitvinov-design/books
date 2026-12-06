import {ANTI_STRESS_MINI_SECONDS, ANTI_STRESS_MINI_SESSION_ID, ANTI_STRESS_MINI_VERSION, antiStressMiniScenario} from './anti-stress-course.mjs'
import {antiStressMiniDaybookResult, coachProgressFeed, miniFieldsFromObservedTurns} from './coach-progress-feed.mjs'
import {antiStressObservedBatch,antiStressLiveFieldAnswer,antiStressLiveReviewDecision} from './anti-stress-observed-review.mjs'
import {courseBatchDecisions} from './course-batch-review.mjs'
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
    connectionId: null, usedConnections: [], turns: [], reviewedFields: []}
}

export function applyAntiStressMiniSessionEvent(record, event, template) {
  if (!record || !event || !matches(record, event) || record.endedAt !== null || event.expectedRevision !== record.revision ||
      !timestamp(event.atMs) || event.atMs < record.lastAt) conflict()
  const {action, atMs, connectionId} = event
  const reviewedFields = record.reviewedFields === undefined
    ? miniFieldsFromObservedTurns(miniSessionInputs(record, record.lastAt, template))
    : record.reviewedFields
  const next = {...record, revision: record.revision + 1, lastAt: atMs, reviewedFields}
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
      !token(event.turnId) || record.turns.some(turn => turn.turnId === event.turnId) || record.ownerReviews?.some(review => review.eventId === event.turnId) ||
      typeof event.text !== 'string' || !event.text.trim() || event.text.length > 8000) conflict()
  next.turns = [...record.turns, {...record.binding, kind: 'turn', proof: event.proof, turnId: event.turnId,
    atMs, segmentId: connectionId, connectionId, coachId: record.personaId, role: event.role, text: event.text,
    interrupted: event.interrupted === true}]
  // Only a final, uninterrupted, private provider echo of exact client clauses
  // can offer multiple fields for review. The browser never supplies evidence.
  if (!next.pendingReview && event.role === 'coach' && next.turns.length >= 3 && template && record.binding.templateVersion === template.templateVersion) {
    const turns = next.turns.slice(-3)
    const binding = record.binding
    const batch = turns.every(turn => !turn.interrupted && turn.templateVersion === binding.templateVersion) &&
      antiStressObservedBatch({...binding, locale: record.locale, template, turns})
    if (batch) {
      const scenario = antiStressMiniScenario(record.locale, template)
      const offset = (turns[0].atMs - record.startedAt) / 1000
      const stage = scenario.stages.find(stage => stage.from <= offset && offset < stage.to)
      if (stage && scenario.fields.some(field => field.stage === stage.id && field.question === turns[0].text) &&
          batch.fields.every(fact => scenario.fields.some(field => field.id === fact.fieldId && field.stage === stage.id && field.kind === 'text' &&
            antiStressLiveFieldAnswer(field, fact.value, record.locale).status === 'valid') &&
            !reviewedFields.some(field => field.fieldId === fact.fieldId))) {
        next.pendingReview = {batchId: batch.echoTurnId, fields: batch.fields.map(({fieldId,value}) => ({fieldId,value})),
          sourceTurnIds: turns.map(turn => turn.turnId)}
      }
    }
  }
  if (event.role === 'client' && next.turns.length >= 4) {
    const inputs = miniSessionInputs(next, atMs, template)
    inputs.data.turns = next.turns.slice(-4)
    const batch = next.pendingReview
    const observed = batch && inputs.data.turns.every((turn,i) => !turn.interrupted && turn.templateVersion === record.binding.templateVersion &&
      (i === 3 || turn.turnId === batch.sourceTurnIds[i])) &&
      antiStressObservedBatch({...record.binding, locale:record.locale, template, turns:inputs.data.turns, decision:true})
    const [single] = miniFieldsFromObservedTurns(inputs)
    const scenario = antiStressMiniScenario(record.locale, template)
    const liveField = id => scenario?.fields.find(field => field.id === id)
    const acknowledged = antiStressLiveReviewDecision(event.text)
    const singleValid = single && acknowledged.status === 'confirmed' &&
      ['valid','skip'].includes(antiStressLiveFieldAnswer(liveField(single.fieldId),inputs.data.turns[1].text,record.locale).status)
    const batchValid = observed && (acknowledged.status === 'confirmed'||acknowledged.status === 'skipped') &&
      observed.fields.every(field => field.status === 'skipped' ||
        antiStressLiveFieldAnswer(liveField(field.fieldId),field.value,record.locale).status === 'valid')
    const reviewed = batchValid ? observed.fields.map(field => ({...record.binding,...field,reviewed:true,
      evidenceId:event.turnId,sourceTurnIds:inputs.data.turns.map(turn=>turn.turnId)})) : singleValid ? [single] : []
    if (reviewed.length) {
      const affected = new Set(reviewed.map(field => field.fieldId))
      next.reviewedFields = [...reviewedFields.filter(field => !affected.has(field.fieldId)), ...reviewed]
      if (batch) {
        const fields = batch.fields.filter(field => !affected.has(field.fieldId))
        next.pendingReview = fields.length ? {...batch, fields} : null
      }
    }
  }
  return next
}

// Owner input can review only the pending batch in this sealed record. A
// replay returns the original revision without advancing the encrypted writer.
export function applyMiniOwnerReview(record, identity, action, now) {
  if (!record || record.synthetic || !matches(record, identity) || !record.binding.templateVersion ||
      !timestamp(now) || now < record.lastAt || !uuid(action.eventId) || !token(action.batchId) ||
      !Number.isSafeInteger(action.expectedRevision) || action.expectedRevision < 1) conflict()
  if (!Array.isArray(action.decisions) || action.decisions.length < 1 || action.decisions.length > 3 ||
      action.decisions.some(choice => !choice || !['confirm','correct','skip'].includes(choice.decision) ||
        Object.keys(choice).sort().join(',') !== (choice.decision === 'correct' ? 'decision,fieldId,value' : 'decision,fieldId'))) conflict()
  const decisions = action.decisions.map(({fieldId,decision,value}) => ({fieldId,decision,...(decision === 'correct' ? {value} : {})}))
  const operation = {eventId:action.eventId, batchId:action.batchId, expectedRevision:action.expectedRevision, decisions}
  const previous = (record.ownerReviews ?? []).find(row => row.eventId === action.eventId)
  if (previous) {
    if (JSON.stringify(previous) !== JSON.stringify(operation)) conflict()
    return record
  }
  const batch = record.pendingReview
  if (record.endedAt !== null || now >= record.deadlineAt || record.revision !== action.expectedRevision ||
      !batch || batch.batchId !== action.batchId || record.turns.some(turn => turn.turnId === action.eventId)) conflict()
  const facts = batch.fields.map(field => ({fieldId:field.fieldId, quote:field.value}))
  const choices = courseBatchDecisions(facts, action.decisions)
  const fields = choices.map((choice, index) => ({...record.binding, fieldId:choice.fieldId,
    status:choice.decision === 'skip' ? 'skipped' : 'confirmed', reviewed:true,
    value:choice.decision === 'skip' ? null : choice.value ?? facts[index].quote,
    reviewDecision:choice.decision, evidenceId:action.eventId, sourceTurnIds:[...batch.sourceTurnIds, action.eventId]}))
  return {...record, revision:record.revision + 1, lastAt:now, pendingReview:null,
    ownerReviews:[...(record.ownerReviews ?? []), operation], reviewedFields:[...record.reviewedFields, ...fields]}
}

function miniSessionInputs(record, now, template) {
  const {binding, startedAt, deadlineAt, endedAt, turns, locale} = record
  const selection = {runId: binding.courseRunId, protocolId: binding.protocolId, sessionId: binding.sessionId}
  return {selection, locale, now, data: {binding, template, startedAt, endedAt: endedAt ?? (now >= deadlineAt ? deadlineAt : null), turns}}
}

// Strip transport/provenance internals before returning the owner-facing view.
export function readAntiStressMiniSession(record, identity, now, template) {
  if (!record || !identity || !matches(record, identity) || !timestamp(now) || now < record.lastAt) return null
  const inputs = miniSessionInputs(record, now, template)
  const {selection, locale, data} = inputs
  const {binding, deadlineAt} = record
  const progress = coachProgressFeed(inputs, record.reviewedFields)
  if (!progress) return null
  const pendingReview = data.endedAt === null ? record.pendingReview : null
  if (pendingReview) {
    const pending = new Map(pendingReview.fields.map(field => [field.fieldId, field.value]))
    for (const group of progress.groups) {
      for (const row of group.children) if (pending.has(row.fieldId)) {
        row.status = 'needs_confirmation'
        row.value = pending.get(row.fieldId)
      }
      group.pending = group.children.filter(row => row.status === 'needs_confirmation').length
      if (group.pending) group.tone = 'yellow'
    }
  }
  return {selection, locale, ...(pendingReview ? {pendingReview:{batchId:pendingReview.batchId,fields:pendingReview.fields}} : {}), ...(binding.templateVersion ? {templateVersion: binding.templateVersion} : {}), revision: record.revision, deadlineAt, connected: data.endedAt === null && record.connectionId !== null,
    progress, daybook: record.synthetic ? null : antiStressMiniDaybookResult(inputs, record.reviewedFields)}
}
