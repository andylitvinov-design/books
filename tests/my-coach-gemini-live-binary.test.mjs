import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as transport from '../lib/coaching/gemini-live-transport.mjs'
import {buildCoachAcquaintanceLiveSetup} from '../lib/coaching/coach-session-director.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry.mjs'
import {coachGeminiVoiceOptions,lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'

const {readGeminiLiveServerMessage,bytesToBase64,geminiLiveSetupMessage}=transport

const binary = msg => new TextEncoder().encode(JSON.stringify(msg)).buffer

test('the native acquaintance scenario shares ordinary duplex audio framing and persona voice selection', () => {
  for (const personaId of PUBLIC_COACH_PERSONA_IDS) {
    for (const [locale,language] of Object.entries({en:'English',ru:'Russian',es:'Spanish'})) {
      const model='gemini-3.1-flash-live-preview'
      const coachModule=COACH_MODULE_REGISTRY.get(personaId)
      if(coachModule&&coachModule.voices[locale]===null){
        assert.equal(lockedCoachSessionVoice(personaId,locale),null)
        // A preview or another language's voice must never unlock this locale.
        for(const voice of [undefined,...coachGeminiVoiceOptions(personaId)])
          assert.throws(()=>buildCoachAcquaintanceLiveSetup({model,personaId,locale,voice}),/GEMINI_LIVE_SETUP_INVALID/)
        continue
      }
      const voiceName=coachModule?coachModule.voices[locale]:lockedCoachSessionVoice(personaId,locale)||coachGeminiVoiceOptions(personaId)[0]
      if(coachModule)assert.equal(lockedCoachSessionVoice(personaId,locale),voiceName)
      const {setup}=buildCoachAcquaintanceLiveSetup({model,personaId,locale})
      const {systemInstruction,tools,...audio}=setup
      assert.deepEqual(audio,geminiLiveSetupMessage(model,voiceName,locale).setup)
      assert.equal(tools[0].functionDeclarations[0].name,'propose_acquaintance_facts')
      assert.ok(systemInstruction.parts[0].text.includes('Speak '+language))
      assert.match(systemInstruction.parts[0].text,/ACQUAINTANCE ONLY/)
      assert.match(systemInstruction.parts[0].text,/stop ordinary dialogue by 180 seconds/)
      assert.match(systemInstruction.parts[0].text,/ask whether the new name is correct/)
      assert.doesNotMatch(systemInstruction.parts[0].text,/LIVE FREE GEMINI|MANDATORY OPENING FIRST/)
    }
  }
  assert.throws(()=>buildCoachAcquaintanceLiveSetup({model:'unreviewed',personaId:'mira',locale:'en'}))
  assert.throws(()=>buildCoachAcquaintanceLiveSetup({model:'gemini-3.1-flash-live-preview',personaId:'foreign',locale:'en'}))
})

test('Gemini Live receives setup, PCM and interruptions as ordered binary JSON frames', () => {
  const pcm = bytesToBase64(Uint8Array.of(0x10, 0x00, 0x20, 0x00))
  const messages = [
    {setupComplete: {}},
    {serverContent: {
      outputTranscription: {text: 'Привет!'},
      modelTurn: {parts: [{inlineData: {mimeType: 'audio/pcm;rate=24000', data: pcm}}]},
    }},
    {serverContent: {interrupted: true}},
    {serverContent: {turnComplete: true}},
  ]
  const frames = messages.map(msg => readGeminiLiveServerMessage(binary(msg)))
  assert.deepEqual(frames, messages.map(msg => readGeminiLiveServerMessage(JSON.stringify(msg))))
  assert.equal(frames[0].setupComplete, true)
  assert.deepEqual(frames[1].audio, [pcm])
  assert.equal(frames[1].output, 'Привет!')
  assert.equal(frames[2].interrupted, true)
  assert.equal(frames[3].turnComplete, true)
})

test('Gemini Live rejects malformed UTF-8 and oversized binary frames', () => {
  assert.throws(() => readGeminiLiveServerMessage(Uint8Array.of(0xff).buffer), /GEMINI_LIVE_FRAME_INVALID/)
  assert.throws(() => readGeminiLiveServerMessage(new ArrayBuffer(600001)), /GEMINI_LIVE_FRAME_INVALID/)
})

test('Gemini Live configures binary WebSocket delivery and forwards messages to the decoder', () => {
  const source = readFileSync(new URL('../components/my-coach-gemini-live.jsx', import.meta.url), 'utf8')
  assert.match(source, /new WebSocket\([^\n]+\)[\s\S]{0,300}socket\.binaryType='arraybuffer'/)
  assert.match(source, /socket\.onmessage=event=>\{\s*if\(r\.ended\|\|r\.socket!==socket\)return\s*handleAudio\(r,event\.data\)/)
})
