import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {runAntiStressMiniSyntheticDuplex, runAntiStressMiniSyntheticLive, runAntiStressMiniSyntheticSession} from '../lib/coaching/anti-stress-mini-free-live.mjs'
import {geminiFreeLiveConfig, normalizeGeminiFreeLiveStart} from '../lib/coaching/gemini-live-free.mjs'
import {consumeVerifiedAcquaintanceFreeProject} from '../lib/coaching/gemini-unbilled-project.mjs'

const key = 'AIza' + 'fixture'.repeat(5)
const env = {
  HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED: 'true',
  HH_GEMINI_FREE_API_KEY: key,
  HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID: 'synthetic-qa-0123',
  HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER: '12345678901',
}
const project = 'projects/12345678901'
const billingName = 'projects/synthetic-qa-0123/billingInfo'
const selection = {country: 'CA', locale: 'es', personaId: 'mira', stageId: 'ground'}

test('native duplex sends only the bundled synthetic PCM and verifies final input and coach audio', async () => {
  const {options} = harness()
  const frames = []
  options.connectGemini = () => {
    const socket = new EventEmitter()
    const receive = frame => queueMicrotask(() => socket.emit('message', JSON.stringify(frame)))
    socket.terminate = () => queueMicrotask(()=>socket.emit('close',1006))
    socket.close = code => queueMicrotask(()=>socket.emit('close',code))
    socket.send = raw => {
      const frame = JSON.parse(raw)
      frames.push(frame)
      if (frame.setup) receive({setupComplete:{}})
      if (frame.realtimeInput?.activityEnd) {
        const question = frames.find(row=>row.clientContent).clientContent.turns[0].parts.at(-1).text
          .split('Exact test coach line: ')[1].split('. Only the actual human')[0]
        receive({serverContent:{inputTranscription:{text:'Wrong interim',finished:false}}})
        receive({serverContent:{turnComplete:true,outputTranscription:{text:JSON.parse(question)},modelTurn:{parts:[{
          inlineData:{mimeType:'audio/pcm;rate=24000',data:Buffer.alloc(6000,51).toString('base64')},
        }]}}})
        receive({serverContent:{inputTranscription:{text:'Sí, probemos con la silla.'}}})
      }
    }
    queueMicrotask(()=>socket.emit('open'))
    return socket
  }
  const controls = {country:'CA',locale:'es',personaId:'mira'}
  const result = await runAntiStressMiniSyntheticDuplex(controls,options)
  assert.equal(result.mode,'synthetic_duplex')
  assert.equal(result.transcriptionVerified,true)
  assert.ok(result.audioBytes>0)
  const wire=frames.filter(frame=>frame.realtimeInput).map(frame=>frame.realtimeInput)
  assert.deepEqual(wire[0],{activityStart:{}})
  assert.deepEqual(wire.at(-1),{activityEnd:{}})
  assert.ok(wire.slice(1,-1).every(frame=>frame.audio?.mimeType==='audio/pcm;rate=16000'))
  assert.equal(Object.hasOwn(result,'inputText'),false)
  await assert.rejects(()=>runAntiStressMiniSyntheticDuplex({...controls,audio:'arbitrary-audio'},options),/MINI_FREE_TRIAL_UNAVAILABLE/)
})

test('Mini cannot mint a standard browser Free Live session even with all client consent flags', () => {
  assert.throws(() => normalizeGeminiFreeLiveStart({personaId: 'mira', locale: 'en', voiceName: 'Erinome',
    courseSessionId: 'anti_stress_mini', consent: true, voiceConsent: true, trainingUseConsent: true}),
  /GEMINI_LIVE_REQUEST_INVALID/)
})

function harness({parent = project + '/locations/global', keyId = 'test-key', billingEnabled = false, billingAccountName = '', onConnect, handles = true,
  fixtureTranscript = 'Sí, probemos con la silla.'} = {}) {
  const calls = []
  let connection = 0
  const connectGemini = (url, options) => {
    const sequence = ++connection
    calls.push('websocket')
    assert.match(url, /^wss:\/\/generativelanguage\.googleapis\.com\//)
    assert.equal(options.headers['x-goog-api-key'], key)
    const socket = new EventEmitter()
    let words
    const receive = frame => queueMicrotask(() => socket.emit('message', JSON.stringify(frame)))
    socket.terminate = () => queueMicrotask(()=>socket.emit('close',1006))
    socket.close = code => queueMicrotask(()=>socket.emit('close',code))
    socket.send = body => {
      const frame = JSON.parse(body)
      onConnect?.(frame)
      if (frame.setup) queueMicrotask(() => socket.emit('message', JSON.stringify({setupComplete: {}})))
      if (frame.clientContent) {
        const instruction = frame.clientContent.turns[0].parts.at(-1).text
        if (instruction.includes('Exact test coach line: ')) {
          words = JSON.parse(instruction.split('Exact test coach line: ')[1].split('. Only the actual human')[0])
          return
        }
        words = JSON.parse(instruction.split('Exact server-issued line to speak: ')[1])
      }
      if (frame.clientContent || frame.realtimeInput?.activityEnd) {
        const pcm = Buffer.alloc(4800, 13).toString('base64')
        queueMicrotask(() => socket.emit('message', JSON.stringify({serverContent: {
          outputTranscription: {text: words}, turnComplete: true,
          modelTurn: {parts: [{inlineData: {mimeType: 'audio/pcm;rate=24000', data: pcm}}]},
        }})))
        if (frame.realtimeInput?.activityEnd) receive({serverContent:{inputTranscription:{text:fixtureTranscript,finished:true}}})
        if (handles) queueMicrotask(() => socket.emit('message', JSON.stringify({sessionResumptionUpdate: {
          resumable: true, newHandle: 'synthetic-handle-' + sequence,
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
      return Response.json({parent, name: parent + '/keys/' + keyId})
    }
    if (request.host === 'cloudresourcemanager.googleapis.com') {
      assert.equal(request.pathname, '/v3/' + project)
      return Response.json({name: project, projectId: 'synthetic-qa-0123', state: 'ACTIVE'})
    }
    assert.equal(request.pathname, '/v1/' + billingName)
    return Response.json({name: billingName, projectId: 'synthetic-qa-0123', billingEnabled, billingAccountName})
  }
  const options = {env, fetcher, connectGemini, getAccessToken: async () => 'synthetic-credentials',
    reserveAttempt:async()=>{},
    reserveConnection:async({project,protocolId,maxSeconds})=>{
      assert.match(protocolId,/^[0-9a-f-]{36}$/)
      const proof=consumeVerifiedAcquaintanceFreeProject(project)
      assert.ok(proof);assert.ok(maxSeconds>0&&maxSeconds<=18)
      return {expiresAtMs:Date.now()+(maxSeconds+12)*1000,admissionExpiresAtMs:proof.expiresAtMs,reservedSeconds:maxSeconds}
    },
    settleConnection:async(_binding,receipt)=>receipt!==null
  }
  const trial = (override = {}) => runAntiStressMiniSyntheticLive(selection, {...options, ...override})
  return {trial, calls, options}
}

test('only the verified unbilled key and locked Free Live model can render an authored Spanish Mini line', async () => {
  assert.equal(geminiFreeLiveConfig(env), null)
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

test('a malformed Google key resource stops Mini before project reads or Gemini', async () => {
  for (const keyId of ['', 'extra/path', '.', 'bad%2fkey', 'has space']) {
    const {trial, calls} = harness({keyId})
    await assert.rejects(trial(), {message:'MINI_FREE_PROJECT_UNVERIFIED'})
    assert.deepEqual(calls, ['apikeys.googleapis.com'])
  }
})

test('extra inputs, disabled synthetic trials, paid-key reuse and restricted regions make no external requests', async () => {
  const {trial, calls} = harness()
  await assert.rejects(trial({env: {...env, HH_GEMINI_API_KEY: key}}), /MINI_FREE_TRIAL_UNAVAILABLE/)
  await assert.rejects(trial({env: {...env, HH_GEMINI_PAID_API_KEY: key}}), /MINI_FREE_TRIAL_UNAVAILABLE/)
  await assert.rejects(trial({env: {...env, HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED: 'false'}}), /MINI_FREE_TRIAL_UNAVAILABLE/)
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
    socket.terminate = () => queueMicrotask(()=>socket.emit('close',1006))
    socket.close = code => queueMicrotask(()=>socket.emit('close',code))
    queueMicrotask(() => socket.emit('error', Error('provider rejected fixture')))
    return socket
  }}), /GEMINI_LIVE_UNAVAILABLE/)
  assert.equal(calls.filter(call => call === 'websocket').length, 1)
})

test('all six synthetic stages retain the first deadline and resume the preceding provider session', async () => {
  const frames = []
  const {options, calls} = harness({onConnect: frame => frames.push(frame)})
  let now = 4000
  const {country, locale, personaId} = selection
  const session = {country, locale, personaId}
  const result = await runAntiStressMiniSyntheticSession(session, {...options, now: () => now, wait: async ms => { now += ms }})
  assert.deepEqual(result.stages.map(stage => stage.stageId), ['contact', 'state', 'need', 'resource', 'ground', 'integration'])
  assert.deepEqual(result.stages.map(stage => stage.remainingMs), [180000, 160000, 135000, 110000, 75000, 30000])
  assert.equal(result.stages.at(-1).scheduledGroundQuietMs, 44900)
  assert.equal(result.startedAt, 4000)
  assert.equal(result.deadlineAt, 184000)
  assert.equal(result.endedAt, result.deadlineAt)
  const setups = frames.filter(frame => frame.setup).map(frame => frame.setup)
  assert.deepEqual(setups.map(setup => setup.sessionResumption), [{}, ...[1,2,3,4,5].map(i => ({handle: 'synthetic-handle-' + i}))])
  const inputAudio = frames.flatMap(frame => frame.realtimeInput?.audio ? [frame.realtimeInput.audio] : [])
  assert.ok(inputAudio.length > 0)
  assert.ok(inputAudio.every(audio => audio.mimeType === 'audio/pcm;rate=16000'))
  assert.equal(result.stages[0].inputPcmBytes, inputAudio.reduce((size, audio) => size + Buffer.from(audio.data, 'base64').length, 0))
  assert.deepEqual(result.stages.filter(stage => stage.inputTranscriptionVerified).map(stage => stage.stageId), ['contact'])
  assert.equal(calls.filter(call => call === 'cloudbilling.googleapis.com').length, 6)
})

test('a wrong final fixture transcript stops the full session before the next stage', async () => {
  const {options, calls} = harness({fixtureTranscript:'Unrelated words.'})
  let now = 4000
  const {country, locale, personaId} = selection
  await assert.rejects(runAntiStressMiniSyntheticSession({country, locale, personaId}, {
    ...options, now: () => now, wait: async ms => {now += ms},
    onStage: () => assert.fail('unverified audio released')
  }), /GEMINI_LIVE_UNAVAILABLE/)
  assert.equal(calls.filter(call => call === 'websocket').length, 1)
})

test('a late grounding cue cannot certify a demo with insufficient quiet time', async () => {
  const {options} = harness()
  const {country, locale, personaId} = selection
  let now = 0
  const released = []
  await assert.rejects(runAntiStressMiniSyntheticSession({country, locale, personaId}, {
    ...options, now: () => now, wait: async ms => {
      now += ms
      if (now === 105000) now = 146000
    },
    onStage: ({stageId}) => released.push(stageId)
  }), /MINI_FREE_TRIAL_EXPIRED/)
  assert.deepEqual(released, ['contact', 'state', 'need', 'resource', 'ground'])
})

test('a delayed reconnect after the first deadline cannot open another socket', async () => {
  const {options, calls} = harness()
  let now = 4000
  const {country, locale, personaId} = selection
  const session = {country, locale, personaId}
  await assert.rejects(runAntiStressMiniSyntheticSession(session, {...options, now: () => now,
    wait: async () => { now += 180001 }}), /MINI_FREE_TRIAL_EXPIRED/)
  assert.equal(calls.filter(call => call === 'websocket').length, 1)
})
