import assert from 'node:assert/strict'
import test from 'node:test'
import { authoredProtocolTemplates } from '../lib/coaching/protocol-template-seed.mjs'
import { editProtocolCopy } from '../lib/coaching/protocol-template-contract.mjs'
import { claritySessionTemplate } from '../lib/coaching/clarity-protocol-template.mjs'
import { clarityVersionedStageView, courseStagePosition } from '../lib/coaching/coach-session-stage-view.mjs'
import { clarityReleaseGateFields } from '../lib/coaching/clarity-scenario-releases-content.mjs'
import { normalizeMyCoachProtocol, myCoachProtocolPdfOptions } from '../lib/personal-coaching/session-protocol.mjs'
import { checkpointConfirmation, checkpointLiveAnswerMismatch } from '../lib/coaching/coach-course-question-binding.mjs'
import { coachCourseProtocolRows, deriveClarityRelayReview, resolveSessionContract } from '../lib/coaching/coach-course-protocol-schema.mjs'
import { clarityCourseResult } from '../lib/coaching/clarity-course-results.mjs'
import { claritySessionProtocol } from '../lib/coaching/clarity-course-protocol.mjs'

const inventory = authoredProtocolTemplates().map(row => row.template).filter(template => /^clarity_day_[123]$/.test(template.sessionId))
const visitId = '00000000-0000-4000-8000-000000000061'
const protocolId = '00000000-0000-4000-8000-000000000062'
const turn = (role, content) => ({ role, content, coachId: 'mira', visitId, ...(role === 'assistant' ? { authorPersonaId: 'mira' } : {}) })
const quote = { en: 'I noticed more energy at work.', ru: 'Я заметила больше сил на работе.', es: 'Noté más energía en el trabajo.' }
const yes = { en: 'yes', ru: 'да', es: 'sí' }

for (const source of inventory) {
  const { sessionId, releaseId, schemaVersion } = source
  test(sessionId + ' projects edited questions and reviewed answers for ' + releaseId, () => {
    const field = clarityReleaseGateFields(sessionId, releaseId).find(f => f.kind === 'text' && !f.requiresConsent)
    const registered = source.fields.find(f => f.id === field.id)
    const day = Number(sessionId.slice(-1))
    for (const locale of ['en', 'ru', 'es']) {
      const question = '🔹 ' + registered.question[locale]
      const stageLabel = '◆ ' + source.stages.find(s => s.id === registered.stageId).label[locale]
      const template = { ...editProtocolCopy(source, [
        { collection: 'fields', id: field.id, property: 'question', locale, text: question },
        { collection: 'stages', id: registered.stageId, property: 'label', locale, text: stageLabel },
      ]), templateVersion: 'studio-fixture' }
      assert.equal(claritySessionTemplate(sessionId, template, releaseId, schemaVersion), template)
      assert.equal(claritySessionTemplate(sessionId, undefined, releaseId, schemaVersion), null)
      assert.equal(claritySessionTemplate(sessionId, template, 'unknown-edition'), null)
      assert.equal(claritySessionTemplate('clarity_day_4', template, releaseId), null)
      const contract = resolveSessionContract({ entryKind: 'course', courseSessionId: sessionId,
        locale, scenarioVersion: schemaVersion, dialogueRelease: releaseId, template })
      assert.equal(contract.kind, 'course-ready')
      assert.equal(contract.schema.checkpoints.find(f => f.id === field.id).question, question)
      const turns = [turn('assistant', question), turn('user', quote[locale]),
        turn('assistant', checkpointConfirmation(question, quote[locale], locale)), turn('user', yes[locale]), turn('assistant', 'Next')]
      const review = deriveClarityRelayReview(sessionId, turns, -1, releaseId, template)
      assert.equal(review.events.length, 1)
      assert.equal(review.events[0].fieldId, field.id)
      assert.equal(deriveClarityRelayReview(sessionId, turns, -1, releaseId, source).events.length, 0)
      const missingAck = turns.map((row, i) => i === 3 ? { ...row, unanswered: true } : row)
      assert.equal(deriveClarityRelayReview(sessionId, missingAck, -1, releaseId, template).events.length, 0)
      const rows = coachCourseProtocolRows(sessionId, turns, review, locale, contract)
      const rail = clarityVersionedStageView(sessionId, null, courseStagePosition(rows), locale, false, releaseId, template)
      assert.equal(rail.position.rows.length, template.stages.length)
      const group = rail.position.rows.find(stage => stage.id === registered.stageId)
      assert.equal(group.label, stageLabel)
      assert.equal(group.coreChildren.find(row => row.id === field.id).quote, quote[locale])
      const time = '2026-01-01T10:00:00.000Z'
      const record = normalizeMyCoachProtocol({ id: protocolId, personaId: 'mira', locale, turnLayout: 'chronological',
        courseSessionId: sessionId, dialogueRelease: releaseId, courseScenarioVersion: schemaVersion,
        startedAt: time, completedAt: time, courseFieldReview: review, turns }, template)
      assert.equal(record.templateVersion, template.templateVersion)
      assert.throws(() => normalizeMyCoachProtocol({ ...record, templateVersion: 'other-edition' }, template))
      const report = clarityCourseResult({ ...record, savedAt: time, template }, locale)
      assert.equal(report.rows.find(row => row.id === field.id).quote, quote[locale])
      const draft = { ...record, provenance: 'client_autosaved_unreviewed_draft' }
      const snapshot = claritySessionProtocol(draft, day, locale, { draftReview: review, scenarioVersion: schemaVersion, template })
      assert.equal(snapshot.rows.find(row => row.id === field.id).quote, quote[locale])
      const pdf = myCoachProtocolPdfOptions(record, { locale, documentKind: 'protocol', template })
      assert.ok(pdf.protocolOverview.includes(question))
      assert.ok(pdf.protocolOverview.includes(quote[locale]))
    }
  })
}

test('Studio edits preserve the single current self-rating and the binding to the exact question', () => {
  const source = inventory.find(t => t.sessionId === 'clarity_day_1')
  const field = source.fields.find(f => f.id.startsWith('outer_'))
  const text = 'What is your current score for this area?'
  const template = editProtocolCopy(source, [{ collection: 'fields', id: field.id, property: 'question', locale: 'en', text }])
  assert.equal(checkpointLiveAnswerMismatch(field.id, '7', text, template), false)
  assert.equal(checkpointLiveAnswerMismatch(field.id, '7/10', text, template), true)
})
