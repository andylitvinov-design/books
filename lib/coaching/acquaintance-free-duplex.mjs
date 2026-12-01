import WebSocket from 'ws'
import {ACQUAINTANCE_LIVE_FACT_TOOL, COACH_ACQUAINTANCE_TARGET_SECONDS} from './coach-acquaintance.mjs'
import {GEMINI_LIVE_PRIVATE_WEBSOCKET, supportsPrivateGeminiLiveModel} from './gemini-live-provider.mjs'
import {
  appendGeminiLiveTranscript, geminiLiveDirectorMessage, geminiLivePcmMessage, readGeminiLiveServerMessage
} from './gemini-live-transport.mjs'

const unavailable = 'GEMINI_LIVE_UNAVAILABLE'
const quota = 'GEMINI_LIVE_QUOTA_EXHAUSTED'
const closed = 'GEMINI_LIVE_CLOSED'
const outputMime = 'audio/pcm;rate=24000'
const connectSocket = (url, options) => new WebSocket(url, options)

function fixtureBytes(pcm) {
  if (!(pcm instanceof Uint8Array) || pcm.byteLength < 2 || pcm.byteLength % 2 || pcm.byteLength > 640000)
    throw Error('GEMINI_LIVE_PCM_INVALID')
  return pcm
}

function outputBuffer(encoded) {
  const bytes = Buffer.from(encoded, 'base64')
  if (!bytes.length || bytes.length % 2 || bytes.toString('base64') !== encoded) throw Error(unavailable)
  return bytes
}

function collectAudio(turn, chunks) {
  for (const chunk of chunks) {
    const bytes = outputBuffer(chunk)
    turn.byteLength += bytes.length
    if (turn.byteLength > 1440000 || turn.chunks.length >= 4096) throw Error(unavailable)
    for (let i = 0; i < bytes.length && turn.audibleSamples < 120; i += 2) {
      if (Math.abs(bytes.readInt16LE(i)) >= 16) turn.audibleSamples++
    }
    if (turn.audibleSamples >= 120 && turn.latencyMs === null)
      turn.latencyMs = Math.max(0, Math.round(performance.now() - turn.lastInputAt))
    turn.chunks.push(bytes)
    turn.onAudio?.({mimeType: outputMime, data: chunk})
  }
}

function toolProposals(call, allowed) {
  const item = call.functionCalls?.[0]
  if (!allowed || call.functionCalls?.length !== 1 || item?.name !== ACQUAINTANCE_LIVE_FACT_TOOL ||
      typeof item.id !== 'string' || !item.id.length || item.id.length > 256) throw Error(unavailable)
  const facts = item.args?.facts
  if (!Array.isArray(facts) || facts.length > 4 || JSON.stringify(facts).length > 6400) throw Error(unavailable)
  return {facts, receipt: {toolResponse: {functionResponses: [
    {id: item.id, name: ACQUAINTANCE_LIVE_FACT_TOOL, response: {received: true, clientConfirmed: false}}
  ]}}}
}

// Internal, server-owned transport. The caller selects bundled PCM and an authored
// Director setup after checking regional eligibility, project billing and quota.
// No endpoint, model fallback, credential lookup or client-controlled input here.
export async function openAcquaintanceFreeDuplex({apiKey, model, setup, handle, signal, connect = connectSocket}) {
  const policy = setup?.setup ?? setup
  if (signal?.aborted || typeof apiKey !== 'string' || !apiKey || !supportsPrivateGeminiLiveModel(model) ||
      !policy?.generationConfig || (policy.model && policy.model !== 'models/' + model) ||
      (handle != null && (typeof handle !== 'string' || !handle.length || handle.length > 8192)))
    throw Error(unavailable)
  const declarations = (policy.tools || []).flatMap(tool => tool.functionDeclarations || [])
    .filter(tool => tool.name === ACQUAINTANCE_LIVE_FACT_TOOL)
  const detection = policy.realtimeInputConfig?.automaticActivityDetection ?? {disabled: true}
  const wireSetup = {
    model: 'models/' + model,
    generationConfig: {responseModalities: ['AUDIO'], speechConfig: policy.generationConfig.speechConfig},
    systemInstruction: policy.systemInstruction,
    ...(declarations.length ? {tools: [{functionDeclarations: declarations}]} : {}),
    inputAudioTranscription: {}, outputAudioTranscription: {},
    realtimeInputConfig: {automaticActivityDetection: detection, activityHandling: 'START_OF_ACTIVITY_INTERRUPTS'},
    sessionResumption: handle ? {handle} : {}
  }

  // Keys go exclusively to Google's TLS endpoint in a header. Errors are
  // mapped to bounded codes and never expose upstream URL, payload or reason.
  let socket
  try {
    socket = connect(GEMINI_LIVE_PRIVATE_WEBSOCKET, {
      headers: {'x-goog-api-key': apiKey}, handshakeTimeout: 10000,
      maxPayload: 600000, perMessageDeflate: false, followRedirects: false
    })
  } catch { throw Error(unavailable) }

  let ready = false, terminated = false, turn = null, checkpoint = null, stopCode = closed
  let acceptSetup, rejectSetup
  const handshake = new Promise((resolve, reject) => { acceptSetup = resolve; rejectSetup = reject })
  const onAbort = () => stop(closed)
  const setupTimer = setTimeout(() => stop(unavailable), 12000)
  const lifetime = setTimeout(() => stop(closed), COACH_ACQUAINTANCE_TARGET_SECONDS * 1000)

  function retireTurn() {
    const active = turn
    if (!active) return
    turn = null
    clearTimeout(active.timer)
    clearTimeout(active.chunkTimer)
    active.signal?.removeEventListener('abort', onAbort)
    return active
  }

  function stop(code) {
    if (terminated) return
    terminated = true
    stopCode = code
    clearTimeout(setupTimer)
    clearTimeout(lifetime)
    signal?.removeEventListener('abort', onAbort)
    rejectSetup(Error(code))
    retireTurn()?.reject(Error(code))
    try { socket.terminate() } catch {}
  }

  function send(packet) {
    if (terminated || (socket.bufferedAmount ?? 0) > 256000) throw Error(unavailable)
    socket.send(JSON.stringify(packet))
  }

  // Pace the fixed recording at 100 ms per chunk. On the Director's native
  // VAD route, audioStreamEnd flushes the final recorded samples. Custom VAD
  // requires explicit activity boundaries instead. Only Google acknowledges barge-in.
  function startSpeech(pcm) {
    const active = turn
    if (detection.disabled) send({realtimeInput: {activityStart: {}}})
    let offset = 0
    function sendChunk() {
      if (turn !== active) return
      try {
        const part = pcm.subarray(offset, offset + 3200)
        send(geminiLivePcmMessage(part))
        offset += part.length
        if (offset < pcm.length) active.chunkTimer = setTimeout(sendChunk, 100)
        else {
          active.lastInputAt = performance.now()
          send({realtimeInput: detection.disabled ? {activityEnd: {}} : {audioStreamEnd: true}})
        }
      } catch { stop(unavailable) }
    }
    sendChunk()
  }

  function armBarge() {
    if (!turn.interrupt || turn.interruption !== 'none' || !turn.input || turn.latencyMs === null) return
    // If the response has already ended, no barge-in can be verified.
    if (turn.complete) throw Error(unavailable)
    turn.interruption = 'awaiting_ack'
    turn.input = ''
    turn.output = ''
    turn.outputPending = false
    turn.chunks = []
    turn.byteLength = 0
    turn.audibleSamples = 0
    turn.latencyMs = null
    turn.proposals = []
    startSpeech(turn.interrupt)
  }

  function finishTurn() {
    if (!turn.complete) return
    if (turn.latencyMs === null || turn.byteLength < 4800) throw Error(unavailable)
    // Keep the same bounded turn open for late caption frames on either side.
    if (!turn.input || !turn.output || turn.outputPending) return
    if (turn.requireHandle && (!checkpoint || checkpoint === turn.previousHandle)) return
    const done = retireTurn()
    done.resolve({audio: {data: Buffer.concat(done.chunks).toString('base64'), mimeType: outputMime},
      inputTranscript: done.input, outputTranscript: done.output, handle: checkpoint,
      interrupted: done.interruption === 'verified', latencyMs: done.latencyMs, proposals: done.proposals})
  }

  function onFrame(raw) {
    if (terminated) return
    try {
      if (Buffer.isBuffer(raw) && raw.length > 600000) throw Error(unavailable)
      const text = Buffer.isBuffer(raw) ? raw.toString('utf8') : raw
      const event = readGeminiLiveServerMessage(text)
      const packet = JSON.parse(text)
      if (packet.error) {
        stop(packet.error.code === 429 || packet.error.status === 'RESOURCE_EXHAUSTED' ? quota : unavailable)
        return
      }
      if (event.resumable !== null) checkpoint = event.resumeHandle
      if (event.goAway) { stop('GEMINI_LIVE_RECONNECT_REQUIRED'); return }
      if (event.setupComplete && !ready) {
        ready = true
        clearTimeout(setupTimer)
        acceptSetup()
      }
      if (!turn) return
      if (packet.toolCall) {
        const {facts, receipt} = toolProposals(packet.toolCall, declarations.length > 0)
        if (++turn.toolCount > 8) throw Error(unavailable)
        if (!['awaiting_ack', 'draining'].includes(turn.interruption)) turn.proposals = facts
        send(receipt)
      }
      turn.input = appendGeminiLiveTranscript(turn.input, event.input)
      if (turn.input.length > 2400) throw Error(unavailable)
      // Interrupted generation terminates with interrupted -> turnComplete.
      // Its queued audio and final transcript must never leak into the reply.
      if (event.interrupted) {
        if (turn.interruption !== 'awaiting_ack') throw Error(unavailable)
        turn.interruption = 'draining'
        turn.onInterrupted?.()
      }
      if (turn.interruption === 'awaiting_ack' || turn.interruption === 'draining') {
        if (event.turnComplete) {
          if (turn.interruption !== 'draining') throw Error(unavailable)
          turn.interruption = 'verified'
        }
        return
      }
      collectAudio(turn, event.audio)
      turn.output = appendGeminiLiveTranscript(turn.output, event.output)
      if (packet.serverContent?.outputTranscription)
        turn.outputPending = packet.serverContent.outputTranscription.finished === false
      if (turn.output.length > 4800) throw Error(unavailable)
      if (event.turnComplete && packet.serverContent?.interactionStatus !== 'IN_PROGRESS') turn.complete = true
      armBarge()
      finishTurn()
    } catch { stop(unavailable) }
  }

  socket.on('open', () => { try { send({setup: wireSetup}) } catch { stop(unavailable) } })
  socket.on('message', onFrame)
  socket.on('error', () => stop(unavailable))
  socket.on('close', (code, reason) => {
    const details = String(reason ?? '').slice(0, 512)
    if (/\bRESOURCE_EXHAUSTED\b|\b429\b/i.test(details)) stop(quota)
    else stop(ready ? 'GEMINI_LIVE_RECONNECT_REQUIRED' : unavailable)
  })
  socket.on('unexpected-response', (_request, response) => {
    stop(response.statusCode === 429 ? quota : unavailable)
    response.destroy()
  })
  signal?.addEventListener('abort', onAbort, {once: true})
  if (signal?.aborted) onAbort()
  await handshake

  return {
    get handle() { return checkpoint },
    close: () => stop(closed),
    async speak({pcm, signal: turnSignal, directive, interrupt, requireHandle = false, onAudio, onInterrupted}) {
      if (terminated || turnSignal?.aborted) throw Error(stopCode)
      if (turn) throw Error('GEMINI_LIVE_TURN_BUSY')
      fixtureBytes(pcm)
      if (interrupt != null) fixtureBytes(interrupt)
      const guidance = directive ? geminiLiveDirectorMessage(directive) : null
      return new Promise((resolve, reject) => {
        turn = {resolve, reject, signal: turnSignal, requireHandle, previousHandle: checkpoint, interrupt, onAudio, onInterrupted,
          interruption: 'none', chunks: [], input: '', output: '', outputPending: false, proposals: [], toolCount: 0,
          byteLength: 0, audibleSamples: 0, lastInputAt: performance.now(), latencyMs: null, complete: false,
          timer: setTimeout(() => stop('GEMINI_LIVE_TURN_TIMEOUT'), 45000)}
        turnSignal?.addEventListener('abort', onAbort, {once: true})
        try {
          if (guidance) send(guidance)
          startSpeech(pcm)
        } catch { stop(unavailable) }
      })
    }
  }
}
