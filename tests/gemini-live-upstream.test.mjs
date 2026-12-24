import assert from 'node:assert/strict'
import test from 'node:test'
import {GEMINI_LIVE_MAX_FRAME_BYTES, openGeminiLiveUpstream} from '../lib/coaching/gemini-live-upstream.mjs'

const apiKey = 'fixture-only'
const unavailable = {message:'GEMINI_LIVE_UNAVAILABLE'}

test('both upstream policies pin the server-only endpoint, header, frame limit and handshake settings', () => {
  for (const handshakeTimeout of [6000, 10000]) {
    let connects = 0
    openGeminiLiveUpstream({apiKey, handshakeTimeout, connect(url, options) {
      connects++
      assert.equal(url, 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent')
      assert.deepEqual(options, {
        headers:{'x-goog-api-key':apiKey}, handshakeTimeout, maxPayload:600000,
        perMessageDeflate:false, followRedirects:false
      })
      return {terminate() {}}
    }}).close()
    assert.equal(connects, 1)
  }
  assert.equal(GEMINI_LIVE_MAX_FRAME_BYTES, 600000)
})

test('send rejects backpressure and aborted/retired turns; closing twice terminates once', () => {
  let terminations = 0
  const frames = []
  const signal = new AbortController()
  const socket = {bufferedAmount:10, send(frame) { frames.push(frame) }, terminate() { terminations++ }}
  const upstream = openGeminiLiveUpstream({apiKey, signal:signal.signal, maxBufferedBytes:10, connect:() => socket})
  upstream.send({clientContent:{turnComplete:true}})
  assert.deepEqual(frames, ['{"clientContent":{"turnComplete":true}}'])
  socket.bufferedAmount++
  assert.throws(() => upstream.send({}), unavailable)
  socket.bufferedAmount = 0
  signal.abort()
  assert.throws(() => upstream.send({}), unavailable)
  upstream.close()
  upstream.close()
  assert.equal(terminations, 1)
  assert.equal(frames.length, 1)
  const another = openGeminiLiveUpstream({apiKey, connect:() => socket})
  another.close()
  assert.throws(() => another.send({}), unavailable)
})

test('missing credentials or pre-abort prevent construction; upstream errors expose only a bounded code', () => {
  let connections = 0
  const connect = () => { connections++; throw Error('sensitive provider detail') }
  assert.throws(() => openGeminiLiveUpstream({apiKey:'', connect}), unavailable)
  assert.throws(() => openGeminiLiveUpstream({apiKey, signal:AbortSignal.abort(), connect}), unavailable)
  assert.equal(connections, 0)
  assert.throws(() => openGeminiLiveUpstream({apiKey, connect}), unavailable)
  assert.equal(connections, 1)
  const upstream = openGeminiLiveUpstream({apiKey, connect:() => ({
    send() { throw Error('sensitive provider detail') }, terminate() { throw Error('sensitive provider detail') }
  })})
  assert.throws(() => upstream.send({}), unavailable)
  assert.doesNotThrow(() => upstream.close())
})
