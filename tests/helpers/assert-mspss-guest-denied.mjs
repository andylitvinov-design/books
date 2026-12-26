import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createGuestRepository } from '../../lib/app/guest-repository.js'

// No credential, database, or client data: the real access gate must reject
// both direct start requests before any attempted database call.
for (const instrumentLocale of ['en','ru']) {
  await assert.rejects(
    createGuestRepository({}).startRun(null,{
      definitionKey:'mspss',definitionVersion:'v1',instrumentLocale,operationId:randomUUID(),
    }),
    /GUEST_TEST_UNAVAILABLE/,
  )
}
