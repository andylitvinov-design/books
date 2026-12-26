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

test('explicit strict speaker gate precedes resampling, interruption, review and provider audio',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const capture=source.slice(source.indexOf('  function capture(r,chunk)'),source.indexOf('  async function installCapture'))
 const gate=capture.indexOf('if(speakerSafe&&protectedPlayback)')
 const resume=capture.indexOf('if(r.speakerCaptureHeld)')
 assert.ok(gate>=0&&resume>gate)
 assert.match(source,/allowAcousticBargeIn=true/)
 assert.match(capture,/const speakerSafe=r\.allowAcousticBargeIn===false/)
 assert.match(capture,/r\.duplexCapture\.sample/)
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


test('native voice safety uses final mic-admitted words only, before saving or playback',async()=>{
 const {createNativeVoiceSafetyGuard,nativeVoiceSafetyDecision}=await import('../lib/coaching/native-voice-safety.mjs')
 for(const [locale,word,kind] of [['ru','Стоп','stop'],['ru','Мне стало хуже','worsening'],['en','Please stop','stop'],['en','I feel worse','worsening'],['es','No quiero continuar','stop'],['es','Me siento peor','worsening'],['ru','Не хочу больше жить','urgent'],['en','I want to die','urgent'],['es','Quiero morir','urgent']]){
  const g=createNativeVoiceSafetyGuard(locale),options={humanSpeech:true,atMs:1}
  assert.equal(g.observe({inputTranscription:{text:word,finished:false}},options),null)
  assert.equal(g.observe({outputTranscription:{text:word}},options),null)
  const decision=g.observe({inputTranscription:{text:word,finished:true}},options)
  assert.equal(decision.kind,kind)
  assert.equal(typeof decision.notice,'string')
  assert.deepEqual(Object.keys(decision).sort(),['kind','notice'])
  assert.deepEqual(g.observe({turnComplete:true},options),decision)
  g.reset()
  assert.equal(g.observe({inputTranscription:{text:word,finished:true},turnComplete:true},{humanSpeech:false,atMs:2}),null)
  assert.equal(g.observe({inputTranscription:{text:word,finished:true},inputRejected:true,turnComplete:true},options),null)
 }
 for(const word of ['I feel anxious','Мне тревожно','No quiero parar de trabajar','I do not want to stop','Не хочу остановиться','Stop working so hard','Stop suggesting practices','Мне стало лучше'])assert.equal(nativeVoiceSafetyDecision(word,'ru'),null)
 const g=createNativeVoiceSafetyGuard('ru'),options={humanSpeech:true,atMs:1}
 assert.equal(g.observe({inputTranscription:{text:'Мне стало',startOffset:'0s',endOffset:'1s'}},options),null)
 assert.equal(g.observe({inputTranscription:{text:'хуже',startOffset:'1s',endOffset:'2s'},turnComplete:true},options).kind,'worsening')
 g.reset()
 assert.equal(g.observe({inputTranscription:{text:'Стоп',finished:false},turnComplete:true},options),null)
 assert.equal(g.observe({inputTranscription:{text:'Стоп',finished:true},interrupted:true},options),null)
 assert.equal(g.observe({inputTranscription:{text:'Все хорошо',finished:true},turnComplete:true},options),null)
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const gate=source.indexOf('const safety=!r.parked?r.safetyGuard.observe(inputObserved')
 assert.ok(gate>=0)
 for(const next of ['r.protocolCapture?.observe(observed','r.practicePacer?.observe(observed','r.player.append(data)','r.reviewCapture?.complete(captionRows'])assert.ok(source.indexOf(next)>gate)
 const safetyStart=source.indexOf('if(safety){',gate),afterSafety=source.indexOf('if(r.pendingRecovery){',safetyStart)
 assert.ok(safetyStart>gate&&afterSafety>safetyStart)
 // Execute the production branch: retain final raw client speech, withhold
 // coach output, then stop before protocol capture or any audible playback.
 const handleSafety=new Function('safety','r','inputObserved','publishCaptions','stop',
  source.slice(safetyStart,afterSafety)+"return 'continue'")
 const events=[],runtime={turnTiming:{discard:()=>events.push(['discard'])}},input={inputTranscription:{text:'Стоп',finished:true},outputTranscription:{text:'withheld'},modelTurn:{parts:[]}}
 const publish=(r,content)=>events.push(['raw',r,content]),stop=(...args)=>events.push(['stop',...args])
 assert.equal(handleSafety({notice:'stop notice'},runtime,input,publish,stop),undefined)
 assert.deepEqual(events,[['discard'],['raw',runtime,{...input,outputTranscription:undefined,modelTurn:undefined}],['stop',runtime,'ended',null,'stop notice']])
 assert.equal(input.outputTranscription.text,'withheld','does not mutate the received packet')
 events.length=0
 assert.equal(handleSafety(null,runtime,input,publish,stop),'continue')
 assert.deepEqual(events,[])
})


test('ordinary native audio streams before final ASR; strict modes and protocol evidence remain protected',async()=>{
 const {NativeCoachInputGate}=await import('../lib/coaching/native-coach-input-gate.mjs')
 const {createAntiStressObservedTranscript}=await import('../lib/coaching/anti-stress-observed-transcript.mjs')

 for(const streamOrdinaryAudio of [true,false]){
  const g=new NativeCoachInputGate({streamOrdinaryAudio}),capture=createAntiStressObservedTranscript()
  g.noteSentFrame(.03,64)
  const first=g.filterHumanReply({inputTranscription:{text:'Ну, пойдём.',finished:false},outputTranscription:{text:'Хорошо.'}},['first'],10)
  assert.deepEqual(first.audio,streamOrdinaryAudio?['first']:[])
  assert.deepEqual(capture.observe(first.content,10),[])
  const second=g.filterHumanReply({inputTranscription:{text:'Ну, пойдём.',finished:true},outputTranscription:{text:'Хорошо.'},turnComplete:true},['second'],20)
  assert.deepEqual(second.audio,streamOrdinaryAudio?['second']:['first','second'])
  assert.equal(capture.observe(second.content,20).find(x=>x.role==='client')?.text,'Ну, пойдём.')
  g.finishCoachTurn();g.noteSentFrame(.03,64)
  const invalid=g.filterHumanReply({inputRejected:true,outputTranscription:{text:'No'}},['bad'],30)
  assert.deepEqual(invalid.audio,[])
  const rejected=g.filterHumanReply({turnComplete:true},[],40)
  assert.equal(rejected.content.inputRejected,true)
  assert.equal(capture.observe(rejected.content,40).find(x=>x.role==='client')?.rejected,true)
  g.finishCoachTurn();g.noteSentFrame(.03,64)
  const missing=g.filterHumanReply({outputTranscription:{text:'Okay'}},['audio'],50)
  assert.deepEqual(missing.audio,streamOrdinaryAudio?['audio']:[])
  assert.equal(g.filterHumanReply({turnComplete:true},[],60).content.inputRejected,true)
 }
 const g=new NativeCoachInputGate({streamOrdinaryAudio:true})
 g.noteCompletedRows([{role:'coach',text:'Здравствуйте, рад нашей встрече.'}],0)
 assert.ok(g.openingPrefix)
 const chunk='a'.repeat(16000)
 assert.deepEqual(g.filterOpeningReplay({},[chunk]).audio,[])
 assert.deepEqual(g.filterOpeningReplay({},[chunk]).audio,[chunk,chunk])
 g.finishCoachTurn()
 assert.deepEqual(g.filterOpeningReplay({outputTranscription:{text:'Здравствуйте, рад нашей встрече.'}},[chunk]).audio,[])
 assert.equal(g.openingReplayState,'blocked')
 g.finishCoachTurn()
 assert.deepEqual(g.filterOpeningReplay({},[chunk]).audio,[])
 assert.deepEqual(g.filterOpeningReplay({inputRejected:true,turnComplete:true},[]).audio,[])
})
