import assert from 'node:assert/strict'
import test from 'node:test'
import {projectCoachStudioCard} from '../lib/coaching/coach-studio-public-card.mjs'

test('the Studio projection contains localized card copy and versioned first-party photos only', () => {
  const text = {ru: 'Астра', en: 'Aster', es: 'Astra'}
  const version = '4af3bbf2-5319-4b80-a8e8-8d2dae2e36fb'
  const row = {slug: 'aster', name: text, role: text, description: text, approach: text,
    suitable: text, opening: text, quote: text, alt: text, media_version: version,
    owner_id: 'owner-private', media: 'object-key-private', variants: 'variant-key-private',
    passport: 'instructions-private', providerToken: 'provider-token-private'}
  const ru = projectCoachStudioCard(row, 'ru')
  assert.equal(ru.name, 'Астра')
  assert.equal(ru.portrait, '/api/public/my-coach/studio/aster/' + version + '/portrait')
  assert.equal(ru.directoryPortrait, '/api/public/my-coach/studio/aster/' + version + '/card')
  assert.equal(projectCoachStudioCard(row, 'en').name, 'Aster')
  assert.equal(projectCoachStudioCard(row, 'es').name, 'Astra')
  assert.equal(projectCoachStudioCard(row, 'fr'), null)
  assert.doesNotMatch(JSON.stringify(ru), /-private|voiceName|providerToken|sessionUrl/)
})
