import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {runAntiStressMiniSyntheticLive} from '../lib/coaching/anti-stress-mini-free-live.mjs'

const key = 'AIza' + 'fixture'.repeat(5)
const env = {
  HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED: 'true',
  HH_MY_COACH_GEMINI_FREE_ENABLED: 'true',
  HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED: 'true',
  HH_MY_COACH_GEMINI_FREE_DATA_APPROVED: 'true',
  HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED: 'true',
  HH_COACHING_BRAIN_ENABLED: 'true',
  HH_COACHING_LIVE_VOICE_ENABLED: 'true',
  HH_COACHING_LIVE_VOICE_APPROVED: 'true',
  HH_GEMINI_FREE_API_KEY: key,
  HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID: 'synthetic-qa-0123',
  HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER: '12345678901',
}
const project = 'projects/12345678901'
const billingName = 'projects/synthetic-qa-0123/billingInfo'
const selection = {country: 'CA', locale: 'es', personaId: 'mira', stageId: 'ground'}

function harness({parent = project + '/locations/global', billingEnabled = false, billingAccountName = '', onConnect} = {}) {
  const calls = []
  const connectGemini = (url, options) => {
    calls.push('websocket')
    assert.match(url, /^wss:\/\/generativelanguage\.googleapis\.com\//)
    assert.equal(options.headers['x-goog-api-key'], key)
    const socket = new EventEmitter()
    socket.terminate = () => {}
    socket.send = body => {
      const frame = JSON.parse(body)
      onConnect?.(frame)
      if (frame.setup) queueMicrotask(() => socket.emit('message', JSON.stringify({setupComplete: {}})))
      if (frame.clientContent) {
        const words = JSON.parse(frame.clientContent.turns[0].parts.at(-1).text.split('Exact server-issued line to speak: ')[1])
        const pcm = Buffer.alloc(4800, 13).toString('base64')
        queueMicrotask(() => socket.emit('message', JSON.stringify({serverContent: {
          outputTranscription: {text: words}, turnComplete: true,
          modelTurn: {parts: [{inlineData: {mimeType: 'audio/pcm;rate=24000', data: pcm}}]},
        }})))
      }
    }
    queueMicrotask(() => socket.emit('open'))
    return socket
  }
  const fetcher = async (url, options) => {
    const request = new URL(url)
    calls.push(request.host)
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.Authorization, 'Bearer synthetic-credentials')
    if (request.host === 'apikeys.googleapis.com') {
      assert.equal(request.searchParams.get('keyString'), key)
      return Response.json({parent, name: parent + '/keys/test-key'})
    }
    if (request.host === 'cloudresourcemanager.googleapis.com') {
      assert.equal(request.pathname, '/v3/' + project)
      return Response.json({name: project, projectId: 'synthetic-qa-0123', state: 'ACTIVE'})
    }
    assert.equal(request.pathname, '/v1/' + billingName)
    return Response.json({name: billingName, projectId: 'synthetic-qa-0123', billingEnabled, billingAccountName})
  }
  const trial = (override = {}) => runAntiStressMiniSyntheticLive(selection, {
    env, fetcher, connectGemini, getAccessToken: async () => 'synthetic-credentials', ...override,
  })
  return {trial, calls}
}

test('only the verified unbilled key and locked Free Live model can render an authored Spanish Mini line', async () => {
  const frames = []
  const {trial, calls} = harness({onConnect: frame => frames.push(frame)})
  const result = await trial()
  assert.deepEqual(calls, ['apikeys.googleapis.com', 'cloudresourcemanager.googleapis.com', 'cloudbilling.googleapis.com', 'websocket'])
  assert.equal(result.provider, 'gemini_live_free')
  assert.equal(result.stageId, 'ground')
  assert.ok(result.audio.data.length)
  assert.equal(frames[0].setup.model, 'models/gemini-3.1-flash-live-preview')
  assert.equal(frames[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Gacrux')
  assert.equal(frames[0].setup.inputAudioTranscription, undefined)
  assert.ok(frames.every(frame => !frame.realtimeInput))
})

test('billing enabled, a linked account or a different key project prevent any Gemini connection', async () => {
  for (const input of [{billingEnabled: true}, {billingAccountName: 'billingAccounts/test'}, {parent: 'projects/111/locations/global'}]) {
    const {trial, calls} = harness(input)
    await assert.rejects(trial(), /MINI_FREE_PROJECT_UNVERIFIED/)
    assert.equal(calls.includes('websocket'), false)
  }
})

test('extra inputs, missing approvals, paid-key reuse and restricted region are rejected before external requests', async () => {
  const {trial, calls} = harness()
  await assert.rejects(trial({env: {...env, HH_GEMINI_API_KEY: key}}), /MINI_FREE_TRIAL_UNAVAILABLE/)
  await assert.rejects(trial({env: {}}), /MINI_FREE_TRIAL_UNAVAILABLE/)
  for (const input of [{...selection, country: 'GB'}, {...selection, text: 'Any caller-supplied text'}]) {
    await assert.rejects(runAntiStressMiniSyntheticLive(input, {env}), /MINI_FREE_TRIAL_UNAVAILABLE/)
  }
  assert.deepEqual(calls, [])
})

test('a failed provider handshake makes one connection and never retries or chooses a different model', async () => {
  const {trial, calls} = harness()
  await assert.rejects(trial({connectGemini: (_url, {headers}) => {
    calls.push('websocket')
    assert.equal(headers['x-goog-api-key'], key)
    const socket = new EventEmitter()
    socket.terminate = () => {}
    queueMicrotask(() => socket.emit('error', Error('provider rejected fixture')))
    return socket
  }}), /GEMINI_LIVE_UNAVAILABLE/)
  assert.equal(calls.filter(call => call === 'websocket').length, 1)
})
