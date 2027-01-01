import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {openAcquaintanceFreeDuplex} from '../lib/coaching/acquaintance-free-duplex.mjs'

const model = 'gemini-3.8-live'
const pcm = Buffer.alloc(2400, 32)
const audio = Buffer.alloc(6000, 15)
const secondAudio = Buffer.alloc(5000, 20)
const mimeType = 'audio/pcm;rate=24000'
const factTool = 'propose_acquaintance_facts'
const setup = {setup: {
  model: 'models/' + model,
  systemInstruction: {parts: [{text: 'Ask one short acquaintance question.'}]},
  generationConfig: {responseModalities: ['TEXT'], speechConfig: {voiceConfig: {prebuiltVoiceConfig: {voiceName: 'Charon'}}}},
  tools: [{functionDeclarations: [{name: factTool}]}, {googleSearch: {}}]
}}

function harness({onOpen, onSend, handle, signal, policy = setup, metering={},normalClose=false,terminateCloses=false} = {}) {
  const frames = []
  const socket = new EventEmitter()
  let terminated = false
  const emit = (event) => socket.emit('message', Buffer.from(JSON.stringify(event)))
  socket.terminate = () => {terminated = true;if(terminateCloses)socket.emit('close',1006)}
  if(normalClose)socket.close=code=>{terminated=true;if(normalClose==='automatic')socket.emit('close',code)}
  socket.send = data => {
    const frame = JSON.parse(data)
    frames.push(frame)
    if (frame.setup) queueMicrotask(() => emit({setupComplete: {}}))
    onSend?.(frame, emit)
  }
  const session = openAcquaintanceFreeDuplex({apiKey: 'key-used-only-in-this-test', model, setup: policy, handle, signal,...metering,
    connect(url, options) {
      assert.equal(new URL(url).search, '')
      assert.equal(new URL(url).hostname, 'generativelanguage.googleapis.com')
      assert.equal(options.headers['x-goog-api-key'], 'key-used-only-in-this-test')
      assert.equal(options.followRedirects, false)
      queueMicrotask(() => onOpen ? onOpen(socket) : socket.emit('open'))
      return socket
    }})
  return {socket, session, frames, emit, isClosed: () => terminated}
}

function spoken(buffer = audio, text = 'What matters to you?') {
  return {outputTranscription: {text}, modelTurn: {parts: [{inlineData: {mimeType, data: buffer.toString('base64')}}]}}
}

test('sends real PCM with known activity boundaries, streams audio and awaits late final input and the Google checkpoint', async () => {
  const {session, frames, emit, isClosed} = harness()
  const live = await session
  const chunks = []
  const reply = live.speak({pcm, directive: 'Ask what matters next', requireHandle: true, onAudio: a => chunks.push(a)})
  assert.deepEqual(frames[0].setup.generationConfig.responseModalities, ['AUDIO'])
  assert.equal(frames[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'Charon')
  assert.deepEqual(frames[0].setup.tools, [{functionDeclarations: [{name: factTool}]}])
  assert.deepEqual(frames[0].setup.sessionResumption, {})
  assert.deepEqual(frames[0].setup.inputAudioTranscription, {})
  assert.deepEqual(frames[0].setup.outputAudioTranscription, {})
  assert.deepEqual(frames[0].setup.realtimeInputConfig.automaticActivityDetection, {disabled: true})
  assert.equal(frames[1].clientContent.turnComplete, false)
  assert.deepEqual(frames[2], {realtimeInput: {activityStart: {}}})
  assert.equal(frames[3].realtimeInput.audio.data, pcm.toString('base64'))
  assert.equal(frames[3].realtimeInput.audio.mimeType, 'audio/pcm;rate=16000')
  assert.deepEqual(frames[4], {realtimeInput: {activityEnd: {}}})
  emit({serverContent: {inputTranscription: {text: 'An interim value', finished: false}}})
  emit({toolCall: {functionCalls: [{name: factTool, id: '1', args: {facts: [{field: 'preferred_name', normalizedValue: 'A'}]}}]}})
  assert.deepEqual(frames.at(-1).toolResponse.functionResponses[0].response, {received: true, clientConfirmed: false})
  emit({serverContent: {...spoken(), turnComplete: true}})
  assert.equal(chunks.length, 1)
  emit({serverContent: {inputTranscription: {text: 'Learning languages.', finished: true}}})
  emit({sessionResumptionUpdate: {resumable: true, newHandle: 'from-google'}})
  const result = await reply
  assert.equal(result.inputTranscript, 'Learning languages.')
  assert.equal(result.outputTranscript, 'What matters to you?')
  assert.deepEqual(result.audio, chunks[0])
  assert.equal(result.audio.data, audio.toString('base64'))
  assert.equal(result.proposals[0].normalizedValue, 'A')
  assert.equal(result.handle, 'from-google')
  assert.equal(result.interrupted, false)
  assert.ok(result.latencyMs >= 0)
  live.close()
  live.close()
  assert.equal(isClosed(), true)
  await assert.rejects(live.speak({pcm}), /GEMINI_LIVE_CLOSED/)
})

test('turnComplete with audio waits for a late output caption and its final fragment', async () => {
  const {session, emit} = harness()
  const live = await session
  try {
    const reply = live.speak({pcm})
    emit({serverContent: {modelTurn: spoken().modelTurn,
      inputTranscription: {text: 'Learning languages.', finished: true}, turnComplete: true}})
    await assert.rejects(live.speak({pcm}), /GEMINI_LIVE_TURN_BUSY/)
    emit({serverContent: {outputTranscription: {text: 'What matters', finished: false}}})
    await assert.rejects(live.speak({pcm}), /GEMINI_LIVE_TURN_BUSY/)
    emit({serverContent: {outputTranscription: {text: 'to you?', finished: true}}})
    const result = await reply
    assert.equal(result.outputTranscript, 'What matters to you?')
    assert.equal(result.audio.data, audio.toString('base64'))
  } finally { live.close() }
})

test('only an acknowledged live interruption can retire the first reply; stale audio is discarded', async () => {
  const {session, frames, emit} = harness()
  const live = await session
  const playback = []
  const interruptPcm = Buffer.alloc(3100, 11)
  const reply = live.speak({pcm, interrupt: interruptPcm, onAudio: a => playback.push(a.data),
    onInterrupted: () => playback.push('stop')})
  emit({serverContent: {inputTranscription: {text: 'The first phrase.', finished: true}, ...spoken()}})
  assert.equal(frames.filter(f => f.realtimeInput?.activityStart).length, 2)
  assert.equal(frames.filter(f => f.realtimeInput?.audio).at(-1).realtimeInput.audio.data, interruptPcm.toString('base64'))
  emit({serverContent: spoken(audio, 'stale')})
  emit({serverContent: {interrupted: true}})
  emit({serverContent: {inputTranscription: {text: 'The second phrase.', finished: true}, turnComplete: true}})
  emit({serverContent: {...spoken(secondAudio, 'Tell me more.'), turnComplete: true}})
  const result = await reply
  assert.deepEqual(playback, [audio.toString('base64'), 'stop', secondAudio.toString('base64')])
  assert.equal(result.interrupted, true)
  assert.equal(result.inputTranscript, 'The second phrase.')
  assert.equal(result.outputTranscript, 'Tell me more.')
  assert.equal(result.audio.data, secondAudio.toString('base64'))
  live.close()
})

test('a provider that naturally finishes before interruption cannot produce a positive interruption receipt', async () => {
  const {session, emit, isClosed} = harness()
  const live = await session
  const reply = live.speak({pcm, interrupt: pcm})
  emit({serverContent: {...spoken(), inputTranscription: {text: 'First utterance.'}}})
  emit({serverContent: {turnComplete: true}})
  await assert.rejects(reply, /GEMINI_LIVE_UNAVAILABLE/)
  assert.equal(isClosed(), true)
})

test('the standard Director VAD configuration lets the provider detect speech onset and flushes the end of the fixed recording', async () => {
  const automaticActivityDetection = {startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH', silenceDurationMs: 900}
  const policy = {...setup.setup, realtimeInputConfig: {automaticActivityDetection}}
  const {session, frames, emit} = harness({policy})
  const live = await session
  const reply = live.speak({pcm})
  assert.deepEqual(frames[0].setup.realtimeInputConfig.automaticActivityDetection, automaticActivityDetection)
  assert.ok(frames[1].realtimeInput.audio)
  assert.deepEqual(frames[2].realtimeInput, {audioStreamEnd: true})
  assert.equal(frames.length, 3)
  emit({serverContent: {...spoken(), inputTranscription: {text: 'Audible input'}, turnComplete: true}})
  assert.equal((await reply).audio.data, audio.toString('base64'))
  live.close()
})

test('reopening passes the provider-issued handle, and subsequent revocation clears it', async () => {
  const {session, frames, emit} = harness({handle: 'provider-checkpoint'})
  const live = await session
  assert.deepEqual(frames[0].setup.sessionResumption, {handle: 'provider-checkpoint'})
  emit({sessionResumptionUpdate: {resumable: true, newHandle: 'new-checkpoint'}})
  assert.equal(live.handle, 'new-checkpoint')
  emit({sessionResumptionUpdate: {resumable: false}})
  assert.equal(live.handle, null)
  live.close()
})

test('cancellation during a long input retires its pending chunks and rejects other in-flight writers', async () => {
  const {session, frames, isClosed} = harness()
  const live = await session
  const abort = new AbortController()
  const reply = live.speak({pcm: Buffer.alloc(9600, 23), signal: abort.signal})
  await assert.rejects(live.speak({pcm}), /GEMINI_LIVE_TURN_BUSY/)
  abort.abort()
  await assert.rejects(reply, /GEMINI_LIVE_CLOSED/)
  await new Promise(resolve => setTimeout(resolve, 130))
  assert.equal(frames.filter(frame => frame.realtimeInput?.audio).length, 1)
  assert.equal(isClosed(), true)
})

test('rejections use sanitized codes for quota, goAway, microphone-independent silence, protocol and network failures', async () => {
  for (const [packet, code] of [
    [{error: {code: 429, message: 'key-used-only-in-this-test'}}, 'GEMINI_LIVE_QUOTA_EXHAUSTED'],
    [{goAway: {timeLeft: '5s'}}, 'GEMINI_LIVE_RECONNECT_REQUIRED'],
    [{serverContent: {...spoken(Buffer.alloc(6000)), inputTranscription: {text: 'ok'}, turnComplete: true}}, 'GEMINI_LIVE_UNAVAILABLE'],
    [{serverContent: {inputTranscription: {text: 'ok'}, outputTranscription: {text: 'text only'}, turnComplete: true}}, 'GEMINI_LIVE_UNAVAILABLE'],
    [{toolCall: {functionCalls: [{name: 'googleSearch'}]}}, 'GEMINI_LIVE_UNAVAILABLE']
  ]) {
    const {session, emit, isClosed} = harness()
    const live = await session
    const reply = live.speak({pcm})
    emit(packet)
    await assert.rejects(reply, e => e.message === code)
    assert.equal(isClosed(), true)
  }
  const failed = harness({onOpen(socket) {socket.emit('error', Error('key-used-only-in-this-test'))}})
  await assert.rejects(failed.session, e => e.message === 'GEMINI_LIVE_UNAVAILABLE')
})

test('a rejected HTTP upgrade / in-session quota closes without dialing another model', async () => {
  const http = harness({onOpen(socket) {socket.emit('unexpected-response', {}, {statusCode: 429, destroy() {}})}})
  await assert.rejects(http.session, /GEMINI_LIVE_QUOTA_EXHAUSTED/)
  assert.equal(http.frames.length, 0)
  const {session, socket} = harness()
  const live = await session
  const reply = live.speak({pcm})
  socket.emit('close', 1008, Buffer.from('RESOURCE_EXHAUSTED secret details'))
  await assert.rejects(reply, e => e.message === 'GEMINI_LIVE_QUOTA_EXHAUSTED')
})

test('metered Free speech begins after setup and settles only after the real normal close, excluding close-handshake wait',async()=>{
 let now=1000
 const receipts=[],active=[]
 const f=harness({normalClose:true,metering:{now:()=>now,deadlineAt:133000,activeSeconds:120,
  onActive:event=>active.push(event),onClosed:receipt=>{receipts.push(receipt);return true}}})
 const live=await f.session
 now=6000
 const reply=live.speak({pcm})
 f.emit({serverContent:{...spoken(),inputTranscription:{text:'A synthetic answer'},turnComplete:true}})
 await reply
 assert.deepEqual(active,[{startedAt:6000,deadlineAt:126000}])
 now=11000
 const finished=live.finish()
 await Promise.resolve()
 assert.deepEqual(receipts,[],'a browser/server stop request is not a provider close receipt')
 now=12000
 f.socket.emit('close',1000)
 assert.equal(await finished,true)
 assert.deepEqual(receipts,[{elapsedMs:5000,observedEndMs:11000}])
 assert.equal(await live.finish(),true)
 f.socket.emit('close',1000)
 assert.equal(receipts.length,1)
})

test('a failed setup with an observed socket close or rejected HTTP upgrade has zero active usage',async()=>{
 for(const kind of ['socket','http']){
  let now=1000
  const receipts=[]
  const f=harness({terminateCloses:true,metering:{now:()=>now,deadlineAt:193000,activeSeconds:180,
   onClosed:receipt=>{receipts.push(receipt);return true}},onOpen(socket){
    now=5000
    if(kind==='socket')socket.emit('error',Error('synthetic failure'))
    else socket.emit('unexpected-response',{}, {statusCode:403,destroy(){}})
   }})
  await assert.rejects(f.session,/GEMINI_LIVE_UNAVAILABLE/)
  await Promise.resolve()
  assert.deepEqual(receipts,[{elapsedMs:0,observedEndMs:5000}])
  assert.equal(f.frames.some(frame=>frame.realtimeInput?.audio),false)
 }
})

test('a short daily remainder terminates at its active cap even when a timer callback is delayed',async()=>{
 let now=1000
 const receipts=[],active=[]
 const f=harness({normalClose:'automatic',metering:{now:()=>now,deadlineAt:15000,activeSeconds:2,
  onActive:event=>active.push(event),onClosed:receipt=>{receipts.push(receipt);return true}}})
 const live=await f.session
 const reply=live.speak({pcm})
 assert.deepEqual(active,[{startedAt:1000,deadlineAt:3000}])
 const forwarded=f.frames.length
 now=4000
 f.emit({serverContent:{...spoken(),inputTranscription:{text:'Late'},turnComplete:true}})
 await assert.rejects(reply,/COACHING_FREE_DAILY_LIMIT/)
 assert.equal(await live.closed(),true)
 assert.equal(f.frames.length,forwarded)
 assert.deepEqual(receipts,[{elapsedMs:2000,observedEndMs:3000}])
})

test('abnormal active close never invents a refundable duration or an overlapping connection grant',async()=>{
 let now=1000
 const receipts=[]
 const f=harness({metering:{now:()=>now,deadlineAt:193000,activeSeconds:180,
  onClosed:receipt=>{receipts.push(receipt);return receipt!==null}}})
 const live=await f.session,reply=live.speak({pcm})
 now=5000
 f.socket.emit('close',1006)
 await assert.rejects(reply,/GEMINI_LIVE_RECONNECT_REQUIRED/)
 assert.equal(await live.closed(),false)
 assert.deepEqual(receipts,[null])
})

test('cancellation without an observed upstream close resolves conservatively instead of refunding or waiting indefinitely',async()=>{
 const receipts=[],cancel=new AbortController()
 const f=harness({signal:cancel.signal,metering:{onClosed:receipt=>{receipts.push(receipt);return receipt!==null}}})
 const live=await f.session,reply=live.speak({pcm})
 cancel.abort()
 await assert.rejects(reply,/GEMINI_LIVE_CLOSED/)
 assert.equal(await live.closed(),false)
 assert.deepEqual(receipts,[null])
})

test('failed guidance, activityStart and first PCM sends remain setup until a successful audio send',async()=>{
 for(const failure of ['guidance','activity','pcm']){
  let now=1000
  const receipts=[],active=[]
  const f=harness({terminateCloses:true,metering:{now:()=>now,deadlineAt:193000,activeSeconds:180,
   onActive:event=>active.push(event),onClosed:receipt=>{receipts.push(receipt);return receipt!==null}},
   onSend:frame=>{
    if(failure==='guidance'&&frame.clientContent||failure==='activity'&&frame.realtimeInput?.activityStart||
      failure==='pcm'&&frame.realtimeInput?.audio)throw Error('synthetic send rejection')
   }})
  const live=await f.session
  now=6000
  await assert.rejects(live.speak({pcm,directive:'Synthetic guidance'}),/GEMINI_LIVE_UNAVAILABLE/)
  assert.equal(await live.closed(),true)
  assert.deepEqual(active,[],failure+' never started active time')
  assert.deepEqual(receipts,[{elapsedMs:0,observedEndMs:6000}],failure)
 }
})

test('an active notification failure after the successful first PCM closes the socket without inventing a setup refund',async()=>{
 const receipts=[]
 const f=harness({terminateCloses:true,metering:{onActive:()=>{throw Error('observer failed')},
  onClosed:receipt=>{receipts.push(receipt);return receipt!==null}}})
 const live=await f.session
 await assert.rejects(live.speak({pcm}),/GEMINI_LIVE_UNAVAILABLE/)
 assert.equal(await live.closed(),false)
 assert.deepEqual(receipts,[null])
})

test('an aborted request before socket creation proves zero audio and never constructs an upstream',async()=>{
 const receipts=[]
 await assert.rejects(()=>openAcquaintanceFreeDuplex({apiKey:'local-fixture',model,setup,
  signal:AbortSignal.abort(),now:()=>1000,deadlineAt:193000,
  connect:()=>assert.fail('aborted admission constructed socket'),
  onClosed:receipt=>{receipts.push(receipt);return true}}),/GEMINI_LIVE_UNAVAILABLE/)
 assert.deepEqual(receipts,[{elapsedMs:0,observedEndMs:1000}])
})


test('expired Google admission at the actual socket boundary proves zero and never dials',async()=>{
 const receipts=[]
 await assert.rejects(()=>openAcquaintanceFreeDuplex({apiKey:'local-fixture',model,setup,
  now:()=>1000,deadlineAt:193000,admissionExpiresAtMs:999,
  connect:()=>assert.fail('expired Google proof constructed socket'),
  onClosed:receipt=>{receipts.push(receipt);return true}}),/GEMINI_LIVE_UNAVAILABLE/)
 assert.deepEqual(receipts,[{elapsedMs:0,observedEndMs:1000}])
})

import {readAntiStressNativeEntry,antiStressNativeSetup,attachAntiStressNative,CLARITY_NATIVE_TOPICS} from '../lib/coaching/anti-stress-free-native.mjs'
const nativeOwner='fixture-owner'
const nativeEntry={type:'hh_anti_stress_native_enter',accountId:nativeOwner,personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini',adult:true,nonpersonalOnly:true,voiceConsent:true}
test('native owner selection rejects private context and locks nonclinical AUDIO setup',()=>{
 const selected=readAntiStressNativeEntry(JSON.stringify(nativeEntry),nativeOwner)
 assert.deepEqual(selected,{personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini'})
 for(const invalid of [{...nativeEntry,history:[]},{...nativeEntry,adult:false},{...nativeEntry,nonpersonalOnly:false},{...nativeEntry,accountId:'other'},{...nativeEntry,courseSessionId:'clarity_day_1'},{...nativeEntry,locale:'es'}])
  assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(invalid),nativeOwner))
 const setup=antiStressNativeSetup(selected)
 assert.equal(setup.model,'models/gemini-3.1-flash-live-preview')
 assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
 for(const key of ['inputAudioTranscription','outputAudioTranscription','sessionResumption','tools'])assert.equal(Object.hasOwn(setup,key),false)
})
test('native owner rehearsal forwards PCM only after project proof, allowance and provider acknowledgement',async()=>{
 const socket=new EventEmitter(),client=new EventEmitter(),upstream=[],packets=[],receipts=[]
 let time=100000,verified=false,reserved=false,admitted=false
 client.readyState=1;client.send=s=>packets.push(JSON.parse(s));client.close=()=>{client.readyState=3}
 socket.close=code=>socket.emit('close',code)
 const controller=attachAntiStressNative(client,{owner:nativeOwner,deadlineAt:time+192000,now:()=>time,uuid:()=>nativeOwner,
  verifyProject:async()=>{verified=true;return {model:'gemini-3.1-flash-live-preview',apiKey:'fixture'}},
  reserve:async()=>{assert.equal(verified,true);reserved=true;return {startedAtMs:time,admissionExpiresAtMs:time+30000,expiresAtMs:time+192000,reservedSeconds:180}},
  settle:async(_b,receipt)=>{receipts.push(receipt);return true},attempt:async()=>{},delivered:async()=>{admitted=true},
  openProvider:()=>{assert.equal(reserved,true);return {socket,send:p=>upstream.push(p),close:()=>socket.emit('close',1006)}}
 })
 client.emit('message',JSON.stringify(nativeEntry));await controller.settled()
 socket.emit('open');socket.emit('message',JSON.stringify({setupComplete:{}}));await controller.settled()
 assert.equal(admitted,true);assert.equal(packets[0].type,'hh_anti_stress_native_ready')
 const input={realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:pcm.toString('base64')}}}
 client.emit('message',JSON.stringify(input));assert.deepEqual(upstream.at(-1),input)
 socket.emit('message',JSON.stringify({serverContent:{...spoken(audio),inputTranscription:{text:'must not serialize'}}}))
 assert.deepEqual(packets.at(-1),{type:'hh_anti_stress_native_audio',data:audio.toString('base64')})
 socket.emit('message',JSON.stringify({serverContent:{interrupted:true}}))
 assert.equal(packets.at(-1).type,'hh_anti_stress_native_interrupted')
 time+=500;client.emit('message',JSON.stringify({type:'hh_anti_stress_native_stop'}))
 await Promise.resolve();await Promise.resolve()
 assert.deepEqual(receipts,[{elapsedMs:500,observedEndMs:100500}]);assert.equal(packets.at(-1).verified,true)
})

test('Clarity uses the shared native transport only for its three fictional topics and coaching VAD',()=>{
 assert.deepEqual(CLARITY_NATIVE_TOPICS,['clarity_day_1','clarity_day_2','clarity_day_3'])
 for(const courseSessionId of CLARITY_NATIVE_TOPICS){
  const input={...nativeEntry,courseSessionId}
  assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(input),nativeOwner))
  const selected=readAntiStressNativeEntry(JSON.stringify(input),nativeOwner,'clarity')
  assert.equal(selected.courseSessionId,courseSessionId)
  const wire=antiStressNativeSetup(selected,'clarity')
  assert.equal(wire.model,'models/gemini-3.1-flash-live-preview')
  assert.deepEqual(wire.generationConfig.responseModalities,['AUDIO'])
  assert.equal(wire.realtimeInputConfig.automaticActivityDetection.silenceDurationMs,900)
  assert.match(wire.systemInstruction.parts[0].text,/fictional/)
  for(const key of ['inputAudioTranscription','outputAudioTranscription','sessionResumption','tools'])assert.equal(Object.hasOwn(wire,key),false)
 }
 for(const bad of [{...nativeEntry},{...nativeEntry,courseSessionId:'introductory'},{...nativeEntry,courseSessionId:'clarity_day_1',profile:{}}]){
  assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(bad),nativeOwner,'clarity'))
 }
 assert.throws(()=>antiStressNativeSetup({personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini'},'clarity'))
})
test('native rehearsal project flags independently select Clarity and Anti-Stress',async()=>{
 const {configuredCoachNativeFreeProject}=await import('../lib/coaching/gemini-unbilled-project.mjs')
 const env={HH_GEMINI_FREE_API_KEY:'AIza'+'a'.repeat(35),HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true'}
 assert.equal(configuredCoachNativeFreeProject(env,'CA','clarity'),null)
 assert.equal(configuredCoachNativeFreeProject({...env,HH_MY_COACH_ANTI_STRESS_PUBLIC_LIVE_ENABLED:'true'},'CA','clarity'),null)
 const enabled={...env,HH_MY_COACH_CLARITY_PUBLIC_LIVE_ENABLED:'true'}
 assert.equal(configuredCoachNativeFreeProject(enabled,'CA','clarity')?.model,'gemini-3.1-flash-live-preview')
 assert.equal(configuredCoachNativeFreeProject(enabled,'CA','anti-stress'),null)
 assert.equal(configuredCoachNativeFreeProject(enabled,'FR','clarity'),null)
 assert.equal(configuredCoachNativeFreeProject({...enabled,HH_GEMINI_PAID_API_KEY:env.HH_GEMINI_FREE_API_KEY},'CA','clarity'),null)
 assert.equal(configuredCoachNativeFreeProject(enabled,'CA','invalid'),null)
 assert.equal(configuredCoachNativeFreeProject(enabled,'CA','acquaintance'),null)
 const acquaintance={...env,HH_MY_COACH_ACQUAINTANCE_NATIVE_LIVE_ENABLED:'true'}
 assert.equal(configuredCoachNativeFreeProject(acquaintance,'CA','acquaintance')?.model,'gemini-3.1-flash-live-preview')
 assert.equal(configuredCoachNativeFreeProject(acquaintance,'CA','clarity'),null)
 assert.equal(configuredCoachNativeFreeProject(acquaintance,'FR','acquaintance'),null)
})


test('native acquaintance is a separate nonpersonal audio practice, not a private encounter',()=>{
 const entry={...nativeEntry,courseSessionId:'acquaintance_public'}
 const selection=readAntiStressNativeEntry(JSON.stringify(entry),nativeOwner,'acquaintance')
 assert.equal(selection.courseSessionId,'acquaintance_public')
 const setup=antiStressNativeSetup(selection,'acquaintance')
 assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
 assert.match(setup.systemInstruction.parts[0].text,/nonpersonal/)
 for(const key of ['inputAudioTranscription','outputAudioTranscription','sessionResumption','tools'])assert.equal(Object.hasOwn(setup,key),false)
 for(const wrong of [{...entry,courseSessionId:'acquaintance'},{...entry,courseSessionId:'clarity_day_1'},{...entry,nonpersonalOnly:false},{...entry,profile:{}}])assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(wrong),nativeOwner,'acquaintance'))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(entry),nativeOwner,'clarity'))
 assert.throws(()=>readAntiStressNativeEntry(JSON.stringify(entry),nativeOwner,'anti-stress'))
})

import {publicMethodologySeed,buildPublicMethodologyContext,PUBLIC_METHODOLOGY_TOOL} from '../lib/coaching/hh-public-methodology.mjs'
test('opt-in native relay serves a scoped public method, then continues AUDIO without exposing a tool frame to the browser',async()=>{
 const socket=new EventEmitter(),client=new EventEmitter(),upstream=[],packets=[]
 let time=100000
 client.readyState=1;client.send=s=>packets.push(JSON.parse(s));client.close=()=>{client.readyState=3}
 socket.close=code=>socket.emit('close',code)
 const controller=attachAntiStressNative(client,{owner:nativeOwner,deadlineAt:time+192000,now:()=>time,uuid:()=>nativeOwner,
  verifyProject:async()=>({model:'gemini-3.1-flash-live-preview',apiKey:'fixture'}),
  loadPublicMethodology:async(selection,program)=>buildPublicMethodologyContext(publicMethodologySeed(),{...selection,program}),
  reserve:async()=>({startedAtMs:time,admissionExpiresAtMs:time+30000,expiresAtMs:time+192000,reservedSeconds:180}),
  settle:async()=>true,attempt:async()=>{},delivered:async()=>{},
  openProvider:()=>({socket,send:p=>upstream.push(p),close:()=>socket.emit('close',1006)})
 })
 try{
  client.emit('message',JSON.stringify(nativeEntry));await controller.settled()
  socket.emit('open');socket.emit('message',JSON.stringify({setupComplete:{}}));await controller.settled()
  assert.equal(upstream[0].setup.tools[0].functionDeclarations[0].name,PUBLIC_METHODOLOGY_TOOL)
  assert.deepEqual(upstream[0].setup.generationConfig.responseModalities,['AUDIO'])
  const call={id:'method-1',name:PUBLIC_METHODOLOGY_TOOL,args:{methodId:'orienting'}}
  socket.emit('message',JSON.stringify({toolCall:{functionCalls:[call]}}))
  assert.equal(upstream.at(-1).toolResponse.functionResponses[0].response.method.id,'orienting')
  socket.emit('message',JSON.stringify({toolCall:{functionCalls:[{...call,id:'method-2',args:{methodId:'values'}}]}}))
  assert.deepEqual(upstream.at(-1).toolResponse.functionResponses[0].response,{available:false})
  assert.equal(packets.length,1)
  const input={realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:pcm.toString('base64')}}}
  client.emit('message',JSON.stringify(input));assert.deepEqual(upstream.at(-1),input)
  socket.emit('message',JSON.stringify({serverContent:spoken(audio)}))
  assert.deepEqual(packets.at(-1),{type:'hh_anti_stress_native_audio',data:audio.toString('base64')})
 }finally{controller.close()}
})

import {coachIntelligenceSeed} from '../lib/coaching/hh-coach-intelligence-seed.mjs'
import {rehearsalScope,buildContext as buildIntelligenceContext} from '../lib/coaching/hh-coach-intelligence.mjs'
test('native voice relay returns attributed knowledge and keeps streaming audio',async()=>{
 const socket=new EventEmitter(),client=new EventEmitter(),upstream=[],packets=[]
 let time=100000
 client.readyState=1;client.send=s=>packets.push(JSON.parse(s));client.close=()=>{client.readyState=3}
 socket.close=code=>socket.emit('close',code)
 const controller=attachAntiStressNative(client,{owner:nativeOwner,deadlineAt:time+192000,now:()=>time,uuid:()=>nativeOwner,
  verifyProject:async()=>({model:'gemini-3.1-flash-live-preview',apiKey:'fixture'}),
  loadPublicIntelligence:async(selection,program)=>buildIntelligenceContext(coachIntelligenceSeed(),rehearsalScope(selection,program)),
  reserve:async()=>({startedAtMs:time,admissionExpiresAtMs:time+30000,expiresAtMs:time+192000,reservedSeconds:180}),
  settle:async()=>true,attempt:async()=>{},delivered:async()=>{},
  openProvider:()=>({socket,send:p=>upstream.push(p),close:()=>socket.emit('close',1006)})
 })
 try{
  client.emit('message',JSON.stringify({...nativeEntry,personaId:'caesar',locale:'ru'}));await controller.settled()
  socket.emit('open');socket.emit('message',JSON.stringify({setupComplete:{}}));await controller.settled()
  assert.ok(upstream[0].setup.tools[0].functionDeclarations.some(d=>d.name==='find_quote'))
  const call={id:'quote-1',name:'find_quote',args:{topics:['acceptance','control'],tradition:'stoicism'}}
  socket.emit('message',JSON.stringify({toolCall:{functionCalls:[call]}}))
  const quote=upstream.at(-1).toolResponse.functionResponses[0].response.item
  assert.equal(quote.author,'Epictetus');assert.equal(quote.attribution,'free_translation')
  assert.equal(quote.text,'Одни вещи находятся в нашей власти, другие — нет.')
  socket.emit('message',JSON.stringify({serverContent:{turnComplete:true}}))
  socket.emit('message',JSON.stringify({toolCall:{functionCalls:[{...call,id:'quote-2'}]}}))
  const nextQuote=upstream.at(-1).toolResponse.functionResponses[0].response
  assert.ok(!nextQuote.available||nextQuote.item.id!==quote.id)
  const input={realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:pcm.toString('base64')}}}
  client.emit('message',JSON.stringify(input));assert.deepEqual(upstream.at(-1),input)
  socket.emit('message',JSON.stringify({serverContent:spoken(audio)}))
  assert.deepEqual(packets.at(-1),{type:'hh_anti_stress_native_audio',data:audio.toString('base64')})
 }finally{controller.close()}
})

test('a completed earlier input segment cannot finalize a turn while a newer segment is explicitly pending',async()=>{
  const {session,emit}=harness()
  const live=await session
  try {
    const reply=live.speak({pcm});
    let settled=false;
    reply.then(()=>{settled=true},()=>{settled=true});
    emit({serverContent:{inputTranscription:{text:'Learning',finished:true}}});
    emit({serverContent:{inputTranscription:{text:'languages',finished:false},...spoken(),turnComplete:true}});
    await Promise.resolve();
    assert.equal(settled,false,'unfinished newer input must not be reported as complete');
    emit({serverContent:{inputTranscription:{text:'languages.',finished:true}}});
    assert.equal((await reply).inputTranscript,'Learning languages.');
  } finally { live.close() }
});

test('explicit unfinished input remains pending through unmarked frames until provider finalization',async()=>{
  const {session,emit}=harness()
  const live=await session
  try {
    const reply=live.speak({pcm});
    let settled=false;
    reply.then(()=>{settled=true},()=>{settled=true});
    emit({serverContent:{inputTranscription:{text:'Learning',finished:true}}});
    emit({serverContent:{inputTranscription:{text:'languages',finished:false},...spoken(),turnComplete:true}});
    emit({serverContent:{inputTranscription:{text:'wrong hypothesis'}}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(settled,false);
    emit({serverContent:{inputTranscription:{text:'languages.',finished:true}}});
    assert.equal((await reply).inputTranscript,'Learning languages.');
  } finally { live.close() }
});
