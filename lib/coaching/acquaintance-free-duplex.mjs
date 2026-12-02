import {GEMINI_LIVE_MAX_FRAME_BYTES, openGeminiLiveUpstream} from './gemini-live-upstream.mjs'
import {ACQUAINTANCE_LIVE_FACT_TOOL, COACH_ACQUAINTANCE_TARGET_SECONDS} from './coach-acquaintance.mjs'
import {supportsPrivateGeminiLiveModel} from './gemini-live-provider.mjs'
import {publicLiveCommandText} from './coach-public-live-catalog.mjs'
import {
  appendGeminiLiveTranscript, geminiLiveDirectorMessage, geminiLivePcmMessage, readGeminiLiveServerMessage
} from './gemini-live-transport.mjs'

const unavailable = 'GEMINI_LIVE_UNAVAILABLE'
const quota = 'GEMINI_LIVE_QUOTA_EXHAUSTED'
const closed = 'GEMINI_LIVE_CLOSED'
const outputMime = 'audio/pcm;rate=24000'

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
export async function openAcquaintanceFreeDuplex({apiKey, model, setup, handle, signal, connect,
  deadlineAt:requestedDeadline,admissionExpiresAtMs,activeSeconds=COACH_ACQUAINTANCE_TARGET_SECONDS,onActive,onClosed,now=Date.now}) {
  const policy = setup?.setup ?? setup
  const deadlineAt=requestedDeadline??now()+COACH_ACQUAINTANCE_TARGET_SECONDS*1000
  const noSocket=async()=>{
    const end=now()
    if(Number.isSafeInteger(deadlineAt)&&Number.isSafeInteger(end))
      await onClosed?.({elapsedMs:0,observedEndMs:Math.min(end,deadlineAt)})
  }
  if(!Number.isSafeInteger(deadlineAt)||deadlineAt<=now()||
    (admissionExpiresAtMs!==undefined&&(!Number.isSafeInteger(admissionExpiresAtMs)||now()>admissionExpiresAtMs))||
    !Number.isInteger(activeSeconds)||activeSeconds<1||activeSeconds>COACH_ACQUAINTANCE_TARGET_SECONDS){
    await noSocket();throw Error(unavailable)
  }
  if (signal?.aborted || typeof apiKey !== 'string' || !apiKey || !supportsPrivateGeminiLiveModel(model) ||
      !policy?.generationConfig || (policy.model && policy.model !== 'models/' + model) ||
      (handle != null && (typeof handle !== 'string' || !handle.length || handle.length > 8192))){
    await noSocket();throw Error(unavailable)
  }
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

  let upstream
  try{upstream=openGeminiLiveUpstream({apiKey,signal,connect,handshakeTimeout:10000,maxBufferedBytes:256000})}
  catch(error){
    // The constructor failed before returning a socket, so no PCM was sent.
    await noSocket()
    throw error
  }
  const {socket,send,close}=upstream

  let ready = false, terminated = false, turn = null, checkpoint = null, stopCode = closed
  let activeStartedAt=null,activeDeadlineAt=deadlineAt,stoppedAt=null,forced=false,notified=false
  let finishTimer,closeTimer,resolveClosed
  const closingDone=new Promise(resolve=>{resolveClosed=resolve})
  let acceptSetup, rejectSetup
  const handshake = new Promise((resolve, reject) => { acceptSetup = resolve; rejectSetup = reject })
  const onAbort = () => now()>=activeDeadlineAt?finish('COACHING_FREE_DAILY_LIMIT'):stop(closed)
  const setupTimer = setTimeout(() => stop(unavailable), 12000)
  let lifetime = setTimeout(() => finish('COACHING_FREE_DAILY_LIMIT'),Math.max(0,deadlineAt-now()))

  function retireTurn() {
    const active = turn
    if (!active) return
    turn = null
    clearTimeout(active.timer)
    clearTimeout(active.chunkTimer)
    active.signal?.removeEventListener('abort', onAbort)
    return active
  }

  function retire(code) {
    if(terminated)return false
    terminated=true
    stopCode=code
    // The server-owned deadline is an absolute cap even if a timer fires late.
    // Every frame/chunk checks it before forwarding.
    stoppedAt=Math.min(now(),activeDeadlineAt)
    clearTimeout(setupTimer)
    clearTimeout(lifetime)
    signal?.removeEventListener('abort',onAbort)
    rejectSetup(Error(code))
    retireTurn()?.reject(Error(code))
    return true
  }
  function notifyClosed(code,observed=true){
    if(notified)return
    notified=true
    clearTimeout(finishTimer)
    clearTimeout(closeTimer)
    const end=stoppedAt??now()
    // Setup never sends fixture PCM. An actual socket close proves zero active
    // time in that phase even if the handshake failed. Active speech needs a
    // normal upstream close after the server stopped forwarding, within lease.
    const receipt=observed&&Number.isSafeInteger(end)&&end<=deadlineAt&&
      (activeStartedAt===null||(code===1000&&!forced&&end>=activeStartedAt))?
      {elapsedMs:activeStartedAt===null?0:end-activeStartedAt,observedEndMs:end}:null
    Promise.resolve().then(()=>onClosed?.(receipt)).then(
      result=>resolveClosed(typeof onClosed==='function'?result===true:receipt!==null),
      ()=>resolveClosed(false))
  }
  function awaitClose(){
    if(notified)return
    if(typeof onClosed!=='function'){resolveClosed(false);return}
    if(!closeTimer)closeTimer=setTimeout(()=>notifyClosed(null,false),2000)
  }
  function stop(code) {
    if(!retire(code))return
    forced=true
    close()
    awaitClose()
  }
  function finish(code=closed){
    if(!retire(code))return closingDone
    awaitClose()
    try{
      if(typeof socket.close!=='function')throw Error(unavailable)
      socket.close(1000,'synthetic pilot segment ended')
      if(!notified)finishTimer=setTimeout(()=>{forced=true;close()},1000)
    }catch{forced=true;close()}
    return closingDone
  }
  function requireActiveTime(){
    if(terminated)throw Error(stopCode)
    if(now()>=activeDeadlineAt){finish('COACHING_FREE_DAILY_LIMIT');throw Error('COACHING_FREE_DAILY_LIMIT')}
  }

  function activateAudio(at){
    if(activeStartedAt!==null)return
    activeStartedAt=at
    activeDeadlineAt=Math.min(deadlineAt,at+activeSeconds*1000)
    clearTimeout(lifetime)
    lifetime=setTimeout(()=>finish('COACHING_FREE_DAILY_LIMIT'),Math.max(0,activeDeadlineAt-now()))
    onActive?.({startedAt:activeStartedAt,deadlineAt:activeDeadlineAt})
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
        requireActiveTime()
        const part = pcm.subarray(offset, offset + 3200)
        const sentAt=now()
        send(geminiLivePcmMessage(part))
        // The first successful PCM send starts active audio. Guidance/VAD
        // setup and a failed first send have not begun an interaction.
        activateAudio(sentAt)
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
    if ((!turn.publicCommand && !turn.input) || !turn.output || turn.outputPending) return
    if (turn.requireHandle && (!checkpoint || checkpoint === turn.previousHandle)) return
    const done = retireTurn()
    done.resolve({audio: {data: Buffer.concat(done.chunks).toString('base64'), mimeType: outputMime},
      inputTranscript: done.input, outputTranscript: done.output, handle: checkpoint,
      interrupted: done.interruption === 'verified', latencyMs: done.latencyMs, proposals: done.proposals})
  }

  function onFrame(raw) {
    if (terminated) return
    try {
      requireActiveTime()
      if (Buffer.isBuffer(raw) && raw.length > GEMINI_LIVE_MAX_FRAME_BYTES) throw Error(unavailable)
      const text = Buffer.isBuffer(raw) ? raw.toString('utf8') : raw
      const event = readGeminiLiveServerMessage(text)
      const packet = JSON.parse(text)
      if (packet.error) {
        stop(packet.error.code === 429 || packet.error.status === 'RESOURCE_EXHAUSTED' ? quota : unavailable)
        return
      }
      if (event.resumable !== null) checkpoint = event.resumeHandle
      if (event.goAway) { finish('GEMINI_LIVE_RECONNECT_REQUIRED'); return }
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
      if(!turn.publicCommand)turn.input = appendGeminiLiveTranscript(turn.input, event.input)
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
      if(turn.publicCommand&&turn.audibleSamples>=120)activateAudio(now())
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
    const details=String(reason??'').slice(0,512)
    retire(/\bRESOURCE_EXHAUSTED\b|\b429\b/i.test(details)?quota:ready?'GEMINI_LIVE_RECONNECT_REQUIRED':unavailable)
    notifyClosed(code)
  })
  socket.on('unexpected-response', (_request, response) => {
    retire(response.statusCode===429?quota:unavailable)
    // A rejected HTTP upgrade never established an active audio connection.
    notifyClosed(null)
    close()
    response.destroy()
  })
  signal?.addEventListener('abort', onAbort, {once: true})
  if (signal?.aborted) onAbort()
  await handshake

  return {
    get handle() { return checkpoint },
    close: () => {stop(closed);return closingDone},
    finish: () => finish(),
    closed: () => closingDone,
    async speak({pcm, signal: turnSignal, directive, interrupt, requireHandle = false, onAudio, onInterrupted, publicCommand}) {
      if (terminated || turnSignal?.aborted) throw Error(stopCode)
      if (turn) throw Error('GEMINI_LIVE_TURN_BUSY')
      const commandText=publicCommand===undefined?null:publicLiveCommandText(publicCommand)
      if(publicCommand!==undefined&&(!commandText||pcm!==undefined||directive!==undefined||interrupt!==undefined||requireHandle||declarations.length))
        throw Error('GEMINI_LIVE_PUBLIC_COMMAND_INVALID')
      if(!commandText)fixtureBytes(pcm)
      if (interrupt != null) fixtureBytes(interrupt)
      const guidance = directive ? geminiLiveDirectorMessage(directive) : null
      requireActiveTime()
      return new Promise((resolve, reject) => {
        turn = {resolve, reject, signal: turnSignal, requireHandle, previousHandle: checkpoint, interrupt, onAudio, onInterrupted, publicCommand:Boolean(commandText),
          interruption: 'none', chunks: [], input: '', output: '', outputPending: false, proposals: [], toolCount: 0,
          byteLength: 0, audibleSamples: 0, lastInputAt: performance.now(), latencyMs: null, complete: false,
          timer: setTimeout(() => stop('GEMINI_LIVE_TURN_TIMEOUT'), 45000)}
        turnSignal?.addEventListener('abort', onAbort, {once: true})
        try {
          if (guidance) send(guidance)
          if(commandText)send({realtimeInput:{text:commandText}})
          else startSpeech(pcm)
        } catch { stop(unavailable) }
      })
    }
  }
}
