import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import {prepareCoachStudioPhoto} from '../lib/coaching/coach-studio-photo.mjs'

const create = {width: 640, height: 480, channels: 3, background: {r: 90, g: 140, b: 170}}
const focus = {x: .75, y: .25}

test('produces two metadata-free optimized crops from an oriented portrait', async () => {
  const bytes = await sharp({create}).withMetadata({orientation: 6}).jpeg().toBuffer()
  const crops = await prepareCoachStudioPhoto(new File([bytes], 'fixture.jpg', {type: 'image/jpeg'}), focus)
  for (const [variant, width, height, budget] of [['card', 224, 224, 70_000], ['portrait', 600, 800, 150_000]]) {
    const image = await sharp(crops[variant]).metadata()
    assert.equal(image.format, 'webp')
    assert.equal(image.width, width)
    assert.equal(image.height, height)
    assert.equal(image.exif, undefined)
    assert.equal(image.icc, undefined)
    assert.ok(crops[variant].length <= budget)
  }
})

test('rejects fake declarations, malformed photos, oversized uploads and invalid focus', async () => {
  const jpeg = await sharp({create}).jpeg().toBuffer()
  await assert.rejects(prepareCoachStudioPhoto(new File([jpeg], 'fixture.png', {type: 'image/png'}), focus), /INVALID_PHOTO/)
  await assert.rejects(prepareCoachStudioPhoto(new File([Buffer.alloc(200)], 'fake.webp', {type: 'image/webp'}), focus), /INVALID_PHOTO/)
  await assert.rejects(prepareCoachStudioPhoto(new File([Buffer.alloc(900000)], 'big.jpg', {type: 'image/jpeg'}), focus), /INVALID_PHOTO/)
  await assert.rejects(prepareCoachStudioPhoto(new File([jpeg], 'fixture.jpg', {type: 'image/jpeg'}), {x: 2, y: 0}), /INVALID_PHOTO/)
})
