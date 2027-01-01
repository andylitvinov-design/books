import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { carmenFeedReel } from '../lib/coaching/carmen-feed-reel.mjs'

const portrait = { coachId: 'carmen', portraitFeed: true, practiceMode: false, feedEmpty: false }

test('Carmen’s reel matches the language of the public coach feed', () => {
  for (const [locale, title, file] of [
    ['ru', 'На высоте', 'ru-ba3c10c9-v1.mp4'],
    ['en', 'Measure Up', 'en-0e417a60-v1.mp4'],
  ]) {
    const reel = carmenFeedReel({ ...portrait, locale })
    assert.deepEqual(reel, {
      locale,
      title,
      src: '/images/holistic-house/my-coach-motion/carmen-na-vysote-' + file,
    })
  }
})

test('the Carmen reel has no language, coach, practice, or non-feed fallback', () => {
  for (const locale of ['es', 'en-US', 'constructor', '', undefined]) {
    assert.equal(carmenFeedReel({ ...portrait, locale }), null)
  }
  for (const change of [
    { coachId: 'mira' },
    { portraitFeed: false },
    { practiceMode: true },
    { feedEmpty: true },
  ]) {
    assert.equal(carmenFeedReel({ ...portrait, locale: 'ru', ...change }), null)
  }
})

test('both paths resolve to the approved fast-start videos', () => {
  for (const [locale, sha256] of [
    ['ru', 'ba3c10c9a284c973c21a3c182fe4b5dc649c7a7db625cb672e9ce9d4a6f54c7f'],
    ['en', '0e417a60b1115bdc9b70e600e91ad1a17e1dca78df60f173416051883e69b028'],
  ]) {
    const { src } = carmenFeedReel({ ...portrait, locale })
    const video = readFileSync(new URL('../public' + src, import.meta.url))
    assert.equal(createHash('sha256').update(video).digest('hex'), sha256)
    const metadataOffset = video.indexOf('moov', 4)
    assert.ok(metadataOffset > 0 && video.indexOf('mdat', metadataOffset) > metadataOffset)
  }
})

test('the existing bounded public video cache matches both reel paths', () => {
  const config = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8')
  const publicRoutes = config.match(/const coachPublicVideoSources = \[([\s\S]*?)\] as const;/)
  assert.ok(publicRoutes)
  const { pathToRegexp } = createRequire(import.meta.url)('next/dist/compiled/path-to-regexp')
  const matchers = [...publicRoutes[1].matchAll(/"([^"]+)"/g)].map(([, path]) => pathToRegexp(path))
  for (const locale of ['ru','en']) {
    const { src } = carmenFeedReel({ ...portrait, locale })
    assert.ok(matchers.some(matcher => matcher.test(src)), src)
  }
})
