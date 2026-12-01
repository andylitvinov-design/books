import test from 'node:test'
import assert from 'node:assert/strict'
import {createJournalSaver} from '../lib/app/daybook-journal-save.mjs'
import {antiStressMiniJournalDraft} from '../lib/app/anti-stress-mini-daybook.mjs'
import {createJournalHandler} from '../lib/app/daybook-journal-handler.mjs'

const protocolId = '38b228b9-1163-4842-aead-92e1776c2726'
const sessionId = 'anti_stress_mini'
const version = 'hh-anti-stress-mini-v1'
const closed = {binding: {sessionId, protocolId, scenarioVersion: version}, endedAt: Date.parse('2026-11-30T02:00:00Z'),
  result: {sessionId, version, programType: 'therapy', stress: {before: 0, after: null, selfReported: true},
    chosenResource: 'Silla', observation: null, carryover: 'Antes de la pausa',
    transcript: ['Must never be copied'], meditation: {body: 'Must never be copied either'}}}

test('a Mini result becomes a localized private note with only selected result fields', () => {
  const draft = antiStressMiniJournalDraft(closed, 'es', 'America/Toronto')
  assert.equal(draft.id, protocolId)
  assert.equal(draft.localDay, '2026-11-29')
  assert.match(draft.text, /Tensión inicial\s+0\/10/)
  assert.match(draft.text, /Apoyo elegido\s+Silla/)
  assert.doesNotMatch(draft.text, /Tensión final|Must never/)
  assert.equal(draft.kind, 'note')
  assert.equal(antiStressMiniJournalDraft({...closed, endedAt: null}, 'en', 'UTC'), null)
  assert.equal(antiStressMiniJournalDraft({...closed, binding: {...closed.binding, sessionId: 'anti_stress_ground'}}, 'en', 'UTC'), null)
})

test('the existing journal saver performs owner-scoped POST and readback with one idempotent operation', async () => {
  const calls = []
  const draft = antiStressMiniJournalDraft(closed, 'es', 'America/Toronto')
  const accountId = '3ce09279-e040-4cdc-9a9f-8c268737406b'
  let stored = null
  const saver = createJournalSaver(async (path, body, method, callOptions) => {
    assert.equal(callOptions.accountId, accountId)
    calls.push({path, method, operationId: body?.operationId})
    if (method === 'POST') {
      stored = {...body, revision: 1}
      return {saved: true, entry: stored}
    }
    if (calls.length === 2) return {entry: {...stored, text: 'Wrong note'}}
    return {entry: stored}
  }, accountId, () => protocolId)
  await assert.rejects(saver.save(draft), error => error.code === 'JOURNAL_READBACK_CONFLICT')
  const storedNote = await saver.save(draft)
  assert.equal(storedNote.text, draft.text)
  assert.deepEqual(calls.filter(call => call.method === 'POST').map(call => call.operationId), [protocolId, protocolId])
  assert.deepEqual(calls.filter(call => call.method === 'GET').map(call => call.path), ['daybook-journal?id=' + protocolId, 'daybook-journal?id=' + protocolId])
})

test('the existing authenticated Daybook handler exposes the saved note only to its owner', async () => {
  const draft = antiStressMiniJournalDraft(closed, 'es', 'America/Toronto')
  const ownerId = '3ce09279-e040-4cdc-9a9f-8c268737406b'
  const otherId = '4ce09279-e040-4cdc-9a9f-8c268737406a'
  let stored
  const handle = createJournalHandler({getConfig: () => ({}), origin() {}, sameOrigin() {}, rate() {},
    auth: () => ({verified: async () => ({id: ownerId}), apply: response => response}),
    repository: () => ({
      async save(actor, body) {
        assert.equal(actor.id, ownerId)
        stored = {...body, revision: 1}
        return {entry: stored, saved: true}
      },
      async read(actor, id) {
        assert.equal(actor.id, ownerId)
        assert.equal(stored.id, id)
        return {entry: stored}
      }
    })
  })
  const fetcher = async (path, body, method, {accountId}) => {
    const response = await handle(new Request('https://site.test/api/app/' + path, {method,
      headers: {'x-hh-account-id': accountId, 'content-type': 'application/json'},
      ...(body ? {body: JSON.stringify(body)} : {})}))
    assert.equal(response.status, 200)
    return response.json()
  }
  const result = await createJournalSaver(fetcher, ownerId, () => protocolId).save(draft)
  assert.equal(result.text, draft.text)
  const foreign = await handle(new Request('https://site.test/api/app/daybook-journal?id=' + protocolId,
    {headers: {'x-hh-account-id': otherId}}))
  assert.equal(foreign.status, 409)
})
