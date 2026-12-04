import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'

test('opening and playback cannot feed back into Gemini, including the acoustic tail',()=>{
 const gate=new NativeCoachInputGate()
 const fake={inputTranscription:{text:'Привет'},interimInputTranscription:{text:'При'},outputTranscription:{text:'Привет'},turnComplete:true}
 gate.beginCoachTurn()
 assert.equal(gate.canSend(0),false)
 gate.playbackStart()
 gate.finishCoachTurn() // provider turn ends before queued audible PCM
 assert.equal(gate.canSend(100),false)
 assert.deepEqual(gate.observedContent(fake),{outputTranscription:{text:'Привет'},turnComplete:true})
 gate.playbackEnd(200)
 assert.equal(gate.canSend(849),false)
 assert.equal(gate.canSend(850),true)
 assert.equal(gate.observedContent(fake).inputTranscription,undefined)
})

test('only real mic frames sent while listening permit a user transcript, never a greeting cue',()=>{
 const gate=new NativeCoachInputGate()
 const words={inputTranscription:{text:'Да'},outputTranscription:{text:'Продолжим'}}
 gate.noteSentFrame(.001,32)
 assert.equal(gate.observedContent(words).inputTranscription,undefined)
 gate.noteSentFrame(.02,32)
 assert.equal(gate.observedContent(words).inputTranscription,undefined)
 gate.noteSentFrame(.02,32)
 assert.equal(gate.observedContent(words),words)
 gate.beginCoachTurn()
 gate.playbackStart()
 assert.equal(gate.canSend(10),false)
 assert.equal(gate.observedContent(words),words)
 gate.finishCoachTurn()
 assert.equal(gate.observedContent(words).inputTranscription,undefined)
 gate.playbackEnd(100)
 gate.reset(200)
 assert.equal(gate.canSend(849),false)
 assert.equal(gate.canSend(850),true)
})

test('native stage and minute ruler stay visible under the portrait before the transcript',()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const css=readFileSync(new URL('../components/my-coach-greeting-gate.module.css',import.meta.url),'utf8')
 assert.match(panel,/styles\.nativeSessionProgress[^\n]*data-native-session-progress/)
 assert.ok(panel.indexOf('data-native-session-progress')<panel.indexOf('data-coach-live-transcript'))
 assert.match(panel,/data-coach-minute-ruler/)
 assert.match(panel,/r\.inputGate\.canSend\(performance\.now\(\)\)/)
 assert.match(panel,/r\.protocolCapture\?\.observe\(observed,/)
 assert.match(panel,/r\.practicePacer\?\.observe\(observed,/)
 assert.match(css,/\.nativeRehearsal\[data-native-immersive-call\]>\.nativeSessionProgress\[data-native-session-progress\]\{display:block/)
 assert.match(css,/#123d333d,#0b372d59/)
})


test('late speaker captions cannot enter protocol or visible transcript on a previously voiced turn',()=>{
 const gate=new NativeCoachInputGate()
 gate.noteSentFrame(.03,32);gate.noteSentFrame(.03,32)
 gate.beginCoachTurn();gate.playbackStart()
 const phrase='Оцените ваше напряжение от нуля до десяти'
 const content={inputTranscription:{text:phrase},interimInputTranscription:{text:'Оцените ваше напряжение от нуля'},outputTranscription:{text:phrase}}
 const safe=gate.observedContent(content,phrase)
 assert.equal(safe.inputTranscription,undefined)
 assert.equal(safe.interimInputTranscription,undefined)
 assert.equal(safe.outputTranscription.text,phrase)
 assert.equal(gate.observedContent({inputTranscription:{text:'Семь'}},phrase).inputTranscription.text,'Семь')
 gate.finishCoachTurn();gate.playbackEnd(100)
 gate.noteSentFrame(.03,32);gate.noteSentFrame(.03,32);gate.beginCoachTurn()
 assert.equal(gate.observedContent({inputTranscription:{text:phrase}},phrase).inputTranscription.text,phrase) // new reply not yet audible
})


test('ASR rejection marker requires actual microphone evidence even with speaker protection',()=>{
 const gate=new NativeCoachInputGate()
 const rejected={inputRejected:true,outputTranscription:{text:'Coach reply'}}
 assert.deepEqual(gate.observedContent(rejected),{outputTranscription:rejected.outputTranscription})
 gate.noteSentFrame(.02,64)
 assert.equal(gate.observedContent(rejected).inputRejected,true)
 gate.finishCoachTurn()
 assert.equal(gate.observedContent(rejected).inputRejected,undefined)
})
