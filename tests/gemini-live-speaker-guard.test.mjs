import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GeminiLiveSpeakerGuard,GEMINI_LIVE_SPEAKER_TAIL_MS} from '../lib/coaching/gemini-live-echo.mjs'

test('speaker-safe input cannot reopen while output is queued, playing or in its acoustic tail',()=>{
 const guard=new GeminiLiveSpeakerGuard()
 assert.equal(guard.blocks(0),false)
 for(let now=100;now<=1100;now+=32)assert.equal(guard.blocks(now,true),true)
 guard.protect(1200)
 assert.equal(guard.blocks(1200+GEMINI_LIVE_SPEAKER_TAIL_MS-1),true)
 assert.equal(guard.blocks(1200+GEMINI_LIVE_SPEAKER_TAIL_MS),false)
 assert.equal(guard.blocks(2000,true),true)
 guard.protect(2100) // explicit interrupt stops output, but not its acoustic tail
 assert.equal(guard.blocks(2101),true)
 assert.equal(guard.blocks(2100+GEMINI_LIVE_SPEAKER_TAIL_MS),false)
 assert.equal(guard.blocks(NaN),true)
})

test('speaker gate precedes resampling, interruption, review and provider audio in live capture',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const capture=source.slice(source.indexOf('  function capture(r,chunk)'),source.indexOf('  async function installCapture'))
 const gate=capture.indexOf('if(speakerSafe&&(speakerBlocked||r.player.reference.recent')
 const resume=capture.indexOf('if(r.speakerCaptureHeld)')
 assert.ok(gate>=0&&resume>gate)
 assert.match(source,/allowAcousticBargeIn=false/)
 assert.match(capture,/const speakerSafe=r\.allowAcousticBargeIn!==true/)
 const blocked=capture.slice(gate,resume)
 assert.match(blocked,/pendingMic\.length=0/)
 assert.match(blocked,/new GeminiLivePcmResampler/)
 assert.match(blocked,/return/)
 assert.doesNotMatch(blocked,/sendSocket\(|speechReviewBuffer\?\.append\(/)
 assert.ok(resume<capture.indexOf('bargeDetector.sample('))
 assert.ok(resume<capture.indexOf('resampler.push('))
 assert.match(source,/if\(phase==='speaking'\)\{interrupt\(\);return\}/)
})

test('native rehearsal uses the same tail and its filtered captions for protocol and transcript',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(source,/r\.inputGate\.canSend\(performance\.now\(\)\)\|\|r\.player\.playing/)
 assert.match(source,/markMissingNativeCaption\(r\.inputGate\.observedContent\(value\.serverContent,priorCaption\.assistant\)/)
 assert.match(source,/r\.protocolCapture\?\.observe\(observed,/)
 assert.match(source,/publishCaptions\(r,observed\)/)
})


test('native rendered conversation waits for complete filtered client turns',async()=>{
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')
 const {NativeCoachInputGate}=await import('../lib/coaching/native-coach-input-gate.mjs')
 const gate=new NativeCoachInputGate(),capture=createAntiStressObservedTranscript()
 gate.noteSentFrame(.03,64)
 const question='Оцените напряжение от нуля до десяти'
 const observe=(content)=>capture.observe(gate.observedContent(content,capture.snapshot().assistant),1)
 observe({inputTranscription:{text:'Не семь',startOffset:'0s',endOffset:'1s'}})
 gate.beginCoachTurn();gate.playbackStart()
 observe({outputTranscription:{text:question}})
 assert.deepEqual(observe({inputTranscription:{text:question}}),[])
 assert.equal(capture.snapshot().user,'Не семь')
 const rows=observe({inputTranscription:{text:'а четыре',startOffset:'1s',endOffset:'2s'},turnComplete:true})
 assert.deepEqual(rows.map(r=>r.text),['Не семь а четыре',question])
 gate.finishCoachTurn()
 assert.deepEqual(observe({inputTranscription:{text:'Да'},turnComplete:true}),[])
})
