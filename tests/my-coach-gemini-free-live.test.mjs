import {EXPECTED_PERSONA_IDS} from './fixtures/coach-roster-contract.mjs'
import {COACH_MODULE_REGISTRY} from '../lib/coaching/coach-module-admission.mjs'
import test from 'node:test'
import {suspectSpokenLanguage} from '../lib/coaching/coach-speech-evidence.mjs'
import {GeminiLiveSpeakerGuard} from '../lib/coaching/gemini-live-echo.mjs'
import './coach-audio-profiles.test.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {discardOrdinaryIdleParkedFrame} from '../lib/coaching/ordinary-parked-turn.mjs'
import {createHmac} from 'node:crypto'
import {createClarityRun,advanceClarityRun,clarityRunCredentialWindow} from '../lib/coaching/clarity-course-runs.mjs'
import {GEMINI_FREE_LIVE_MODEL,GEMINI_FREE_LIVE_MAX_SECONDS,geminiFreeLiveConfig,
 normalizeGeminiFreeLiveStart,geminiFreeLiveSetup,issueGeminiFreeLiveToken,
 geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'
import {GEMINI_LIVE_WEBSOCKET,GEMINI_LIVE_INPUT_RATE,GEMINI_LIVE_OUTPUT_RATE,
 GeminiLivePcmPlayer,GeminiLivePcmResampler,GeminiLiveBargeGate,GeminiLiveBargeDetector,geminiLiveSocketUrl,
 geminiLiveSetupMessage,geminiLivePcmMessage,geminiLiveTextMessage,geminiLiveStartMessage,geminiLiveContinueMessage,
 geminiLiveContextMessage,geminiLiveDirectorMessage,
 base64ToPcmFloats,bytesToBase64,readGeminiLiveServerMessage,
 assembleGeminiInputCaption,appendGeminiLiveTranscript} from '../lib/coaching/gemini-live-transport.mjs'
import {GEMINI_COACH_VOICE_OPTIONS,lockedCoachSessionVoice,MERLIN_VOCAL_DELIVERY,MERLIN_RU_VOCAL_DELIVERY,MERLIN_EN_LIVE_DELIVERY,MERLIN_RU_LIVE_DELIVERY,CAESAR_LIVE_VOCAL_CONTINUITY,MIRA_RU_LIVE_DELIVERY,coachVocalDelivery,coachLiveVocalDelivery,approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachLiveMemoryNote,coachLiveApprovedAxes} from '../lib/coaching/coach-live-memory-note.mjs'
import {COACH_CONTEXT_TOPIC_KEYS} from '../lib/coaching/coach-staged-memory.mjs'

const key='AIza'+'A'.repeat(36)
const free={
 HH_GEMINI_FREE_API_KEY:key,HH_MY_COACH_GEMINI_FREE_ENABLED:'true',
 HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',
 HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',
 HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_COACHING_BRAIN_ENABLED:'true',
 HH_COACHING_LIVE_VOICE_ENABLED:'true',HH_COACHING_LIVE_VOICE_APPROVED:'true',
}
const start={personaId:'mira',locale:'ru',settings:{},voiceName:'Sulafat',
 consent:true,voiceConsent:true,trainingUseConsent:true}
const load=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('Free Live cannot use Paid key or be enabled without all the privacy gates',()=>{
 assert.equal(geminiFreeLiveConfig({}),null)
 for(const property of Object.keys(free)){
  const env={...free};delete env[property]
  assert.equal(geminiFreeLiveConfig(env),null,'missing '+property)
 }
 assert.equal(geminiFreeLiveConfig({...free,HH_GEMINI_PAID_API_KEY:key}),null)
 assert.equal(geminiFreeLiveConfig(free).provider,'gemini_live_free')
 assert.equal(geminiFreeLiveConfig(free).model,GEMINI_FREE_LIVE_MODEL)
 assert.equal(GEMINI_FREE_LIVE_MAX_SECONDS,1200)
})
test('Clarity readiness matches the bound relay even when ordinary Live is available',()=>{
 const source=load('lib/app/clarity-live-availability.js').replace(/^import .*$/gm,'').replace('export function','function')
 const ready=(course,runs,env)=>runInNewContext(source+'\nclarityLiveRelayConfig()',{
  clarityCourseEnabled:()=>course,clarityRunLiveEnabled:()=>runs,geminiFreeLiveConfig,process:{env},
 })
 assert.ok(geminiFreeLiveConfig(free))
 for(const [course,runs] of [[false,false],[true,false],[false,true]])assert.equal(ready(course,runs,free),null)
 assert.equal(ready(true,true,{}),null)
 assert.deepEqual(ready(true,true,free),geminiFreeLiveConfig(free))
 for(const route of ['app/api/app/my-coach/engines/route.js','app/api/app/[...path]/route.js']){
  assert.match(load(route),/clarity_live_ready:Boolean\(clarityLiveRelayConfig\(\)\)/)
 }
 assert.match(load('lib/app/clarity-live-upgrade.js'),/const clarityAvailable=Boolean\(clarityLiveRelayConfig\(\)\)/)
 assert.match(load('lib/app/clarity-live-relay.js'),/const vendor=clarityLiveRelayConfig\(\)/)
})
test('all registered personas, locked voice candidates, admitted locales and separate audio-training consent',()=>{
 assert.deepEqual(Object.keys(GEMINI_COACH_VOICE_OPTIONS).sort(),[...EXPECTED_PERSONA_IDS].sort())
 for(const personaId of Object.keys(GEMINI_COACH_VOICE_OPTIONS))
 for(const locale of ['ru','en','es'])
 for(const voiceName of GEMINI_COACH_VOICE_OPTIONS[personaId]){
  if(COACH_MODULE_REGISTRY.get(personaId)&&!COACH_MODULE_REGISTRY.voiceAllowed(personaId,locale,voiceName)){
   assert.throws(()=>normalizeGeminiFreeLiveStart({...start,personaId,locale,voiceName}),/GEMINI_LIVE_VOICE_INVALID/)
   continue
  }
  const input=normalizeGeminiFreeLiveStart({...start,personaId,locale,voiceName})
  const setup=geminiFreeLiveSetup(input)
  assert.equal(input.policy.personaId,personaId)
  assert.equal(setup.model,'models/'+GEMINI_FREE_LIVE_MODEL)
  assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,lockedCoachSessionVoice(personaId,locale)||voiceName)
  assert.match(setup.systemInstruction.parts[0].text,/respond naturally without waiting for an archive request/)
  assert.match(setup.systemInstruction.parts[0].text,/Use only the current conversation/)
  assert.doesNotMatch(setup.systemInstruction.parts[0].text,/latest client-reviewed prior-session item/)
  assert.match(setup.systemInstruction.parts[0].text,/the server owns coaching method/)
  assert.match(setup.systemInstruction.parts[0].text,/never replace a profile rating or completed profile with a GROW question/)
  assert.match(setup.systemInstruction.parts[0].text,/FORWARD DIALOGUE INVARIANT: ordinary fatigue/)
  assert.match(setup.systemInstruction.parts[0].text,/clarify only within the question permission/)
  assert.match(setup.systemInstruction.parts[0].text,/Ask zero or one relevant authorized question only when useful and permitted/)
  assert.equal(setup.responseModalities[0],'AUDIO')
 }
 for(const key of ['consent','voiceConsent','trainingUseConsent']){
  const missing={...start};delete missing[key]
  assert.throws(()=>normalizeGeminiFreeLiveStart(missing))
 }
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,voiceName:'injected'}))
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,model:'gemini-3.8-live'}))
})
test('direct voice mint uses the shorter server allowance for both provider deadlines',async()=>{
 const now=1795100000000
 const directLease={reservedAtMs:now,expiresAtMs:now+23000,dailyAllowanceEnds:true}
 const input=normalizeGeminiFreeLiveStart(start),config=geminiFreeLiveConfig(free)
 let calls=0,body
 const fetcher=async(_url,request)=>{
  calls++;body=JSON.parse(request.body)
  return {ok:true,status:200,json:async()=>({name:'auth_tokens/synthetic-short-direct'})}
 }
 const token=await issueGeminiFreeLiveToken(config,input,{now:now+1000,directLease,fetcher})
 assert.equal(token.expiresAt,new Date(now+23000).toISOString())
 assert.equal(token.allowanceLimited,true)
 assert.equal(token.dailyAllowanceEnds,true)
 assert.equal(body.expireTime,token.expiresAt)
 assert.equal(body.newSessionExpireTime,body.expireTime)
 for(const lease of [directLease,{...directLease,expiresAtMs:now+1200001}])
  await assert.rejects(issueGeminiFreeLiveToken(config,input,{now:now+23000,directLease:lease,fetcher}),/DIRECT_LEASE_REJECTED/)
 assert.equal(calls,1)
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,directLease}),/REQUEST_INVALID/)
})
test('one-use ephemeral token locks model, voice and Director; secret never returned',async()=>{
 let calls=0
 const input=normalizeGeminiFreeLiveStart(start)
 const token=await issueGeminiFreeLiveToken(geminiFreeLiveConfig(free),input,{
  now:1795100000000,fetcher:async(url,options)=>{
   calls++
   assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
   assert.equal(options.headers['x-goog-api-key'],key)
   const body=JSON.parse(options.body)
   assert.equal(body.uses,1)
   // Production G-L2: use native AuthToken locked Bidi setup, not a
   // LiveConnectConstraints field-mask expansion of session-only fields.
   assert.deepEqual(Object.keys(body).sort(),
     ['bidiGenerateContentSetup','expireTime','fieldMask','newSessionExpireTime','uses'])
   assert.equal(Object.hasOwn(body,'liveConnectConstraints'),false)
   const setup=body.bidiGenerateContentSetup
   assert.equal(setup.model,'models/'+GEMINI_FREE_LIVE_MODEL)
   assert.deepEqual(setup.generationConfig.responseModalities,['AUDIO'])
   assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Erinome')
   assert.equal(setup.generationConfig.maxOutputTokens,1100)
   assert.equal(Object.hasOwn(setup,'sessionResumption'),false)
   // Apply the documented REST AuthToken precedence to real socket setup.
   // Fields locked to their absent server default may not be enabled by a client.
   const locked=body.fieldMask.split(',').sort()
   assert.deepEqual(locked,[
     'contextWindowCompression','generationConfig','historyConfig','inputAudioTranscription',
     'labels','model','outputAudioTranscription','proactivity','realtimeInputConfig','systemInstruction','tools',
   ])
   for(const resumption of [{},{handle:'synthetic-previous-session'}]){
     const effective={...geminiLiveSetupMessage(GEMINI_FREE_LIVE_MODEL,'Sulafat').setup,
       sessionResumption:resumption,
       model:'different-model',tools:[{}],historyConfig:{initialHistoryInClientContent:true},
       systemInstruction:{parts:[{text:'different instruction'}]}}
     for(const field of locked){
       if(Object.hasOwn(setup,field))effective[field]=setup[field]
       else delete effective[field]
     }
     assert.deepEqual(effective,{...setup,sessionResumption:resumption})
   }
   assert.match(setup.systemInstruction.parts[0].text,/coaching method/)
   assert.equal(setup.realtimeInputConfig.activityHandling,'START_OF_ACTIVITY_INTERRUPTS')
   assert.ok(setup.inputAudioTranscription)
   assert.ok(setup.outputAudioTranscription)
   assert.equal(Object.hasOwn(setup,'contextWindowCompression'),false)
   return {ok:true,status:200,json:async()=>({name:'auth_tokens/synthetic-one-use'})}
  }
 })
 assert.equal(calls,1)
 assert.equal(token.schema,'HH_GEMINI_LIVE_FREE_TOKEN_V1')
 assert.equal(token.model,GEMINI_FREE_LIVE_MODEL)
 assert.equal(JSON.stringify(token).includes(key),false)
 await assert.rejects(issueGeminiFreeLiveToken(geminiFreeLiveConfig(free),input,{
  fetcher:async()=>({ok:false,status:429})}),{message:'GEMINI_LIVE_RATE_LIMIT'})
})
test('Director never confuses spoken model output with client-agreed stage progress',()=>{
 const {voiceName,...checkpoint}=start
 const v=geminiFreeLiveCheckpoint({...checkpoint,message:'Хочу разобраться в проблеме на работе.',
  turns:[],elapsedSeconds:50})
 assert.equal(v.schema,'HH_GEMINI_LIVE_DIRECTOR_V1')
 assert.equal(v.source,'director-client-evidence')
 assert.equal(v.sessionProgress.source,'director-client-evidence')
 assert.equal(typeof v.readiness.ready,'boolean')
 assert.equal(typeof v.interventionId,'string')
 assert.equal(typeof v.methodId,'string')
 assert.equal(Object.hasOwn(v,'apiKey'),false)
 assert.throws(()=>geminiFreeLiveCheckpoint({...checkpoint,message:''}))
 assert.throws(()=>geminiFreeLiveCheckpoint({...checkpoint,message:'Хочу разобраться',voiceConsent:false}))
})
test('token constraints and the actual Gemini input recognizer share the session locale',()=>{
 for(const [locale,bcp47] of Object.entries({ru:'ru-RU',en:'en-US',es:'es-ES'})){
  const input=normalizeGeminiFreeLiveStart({...start,locale})
  const locked=geminiFreeLiveSetup(input)
  const socket=geminiLiveSetupMessage(GEMINI_FREE_LIVE_MODEL,input.voiceName,locale).setup
  assert.deepEqual(locked.inputAudioTranscription,{languageCodes:[bcp47]})
  assert.deepEqual(socket.inputAudioTranscription,locked.inputAudioTranscription)
  assert.equal(socket.generationConfig.speechConfig.languageCode,undefined)
 }
})
test('direct constrained WebSocket and genuine 16 kHz little-endian audio frames',()=>{
 assert.match(GEMINI_LIVE_WEBSOCKET,/^wss:\/\/generativelanguage.googleapis.com\/ws\//)
 const ws=geminiLiveSocketUrl('auth_tokens/test-token')
 assert.match(ws,/access_token=auth_tokens%2Ftest-token/)
 assert.doesNotMatch(ws,/key=AIza/)
 assert.throws(()=>geminiLiveSocketUrl(''))
 const setup=geminiLiveSetupMessage(GEMINI_FREE_LIVE_MODEL,'Sulafat')
 assert.equal(setup.setup.model,'models/'+GEMINI_FREE_LIVE_MODEL)
 assert.deepEqual(setup.setup.generationConfig.responseModalities,['AUDIO'])
 assert.equal(Object.hasOwn(setup.setup,'responseModalities'),false,
  'raw Gemini WebSocket must use BidiGenerateContentSetup generationConfig')
 assert.equal(setup.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,
  'Sulafat','initial WebSocket setup must actually apply the voice')
 assert.equal(setup.setup.realtimeInputConfig.activityHandling,'START_OF_ACTIVITY_INTERRUPTS',
  'the actual socket setup must request start-of-user-speech interruption')
 assert.equal(setup.setup.realtimeInputConfig.automaticActivityDetection.startOfSpeechSensitivity,'START_SENSITIVITY_HIGH')
 assert.equal(setup.setup.realtimeInputConfig.automaticActivityDetection.endOfSpeechSensitivity,'END_SENSITIVITY_LOW')
 assert.equal(setup.setup.realtimeInputConfig.automaticActivityDetection.silenceDurationMs,900)
 assert.deepEqual(setup.setup.inputAudioTranscription,{})
 assert.deepEqual(setup.setup.outputAudioTranscription,{})
 assert.throws(()=>geminiLiveSetupMessage('gemini-3.8-live','Sulafat'))
 const bytes=new Uint8Array([0,0,255,127,0,128,0,0])
 const packet=geminiLivePcmMessage(bytes)
 assert.equal(packet.realtimeInput.audio.mimeType,'audio/pcm;rate=16000')
 assert.equal(packet.realtimeInput.audio.data,bytesToBase64(bytes))
 assert.deepEqual([...base64ToPcmFloats(packet.realtimeInput.audio.data)].map(x=>Math.round(x*32768)),
  [0,32767,-32768,0])
 assert.equal(GEMINI_LIVE_INPUT_RATE,16000)
 assert.equal(GEMINI_LIVE_OUTPUT_RATE,24000)
 assert.throws(()=>geminiLivePcmMessage(new Uint8Array(16002)))
 assert.equal(geminiLiveTextMessage('Привет').clientContent.turnComplete,true)
})
test('iPhone 44.1 and 48 kHz microphones resample to 16k PCM16',()=>{
 for(const rate of [44100,48000]){
  const resampler=new GeminiLivePcmResampler(rate)
  const part=new Float32Array(Math.round(rate*.2));part.fill(.25)
  const binary=resampler.push(part)
  assert.ok(Math.abs(binary.length/2-3200)<5)
  assert.equal(binary.length%2,0)
  assert.ok(new DataView(binary.buffer).getInt16(0,true)>7000)
 }
 assert.throws(()=>new GeminiLivePcmResampler(8000))
})
test('live transcription, goAway, speaker interruption and bounded packet parsing',()=>{
 const message=readGeminiLiveServerMessage(JSON.stringify({
  serverContent:{modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AAAAAA=='}}]},
   inputTranscription:{text:'Хочу поговорить'},outputTranscription:{text:'Слушаю'},
   interrupted:true,turnComplete:true},
  sessionResumptionUpdate:{resumable:true,newHandle:'synthetic-resumption'}}))
 assert.deepEqual(message.audio,['AAAAAA=='])
 assert.equal(message.input,'Хочу поговорить')
 assert.equal(message.output,'Слушаю')
 assert.equal(message.interrupted,true)
 assert.equal(message.turnComplete,true)
 assert.equal(message.resumeHandle,'synthetic-resumption')
 assert.equal(Object.hasOwn(message,'stage'),false)
 assert.equal(appendGeminiLiveTranscript('Добрый','Добрый день'),'Добрый день')
 assert.throws(()=>readGeminiLiveServerMessage('{not JSON'))
})
test('local interruption rejects stale PCM even if Google buffers old chunks',()=>{
 const gate=new GeminiLiveBargeGate()
 assert.equal(gate.accept({audio:['first']}),true)
 gate.interrupt()
 assert.equal(gate.accept({audio:['stale-one']}),false)
 assert.equal(gate.accept({audio:['stale-two']}),false)
 assert.equal(gate.accept({interrupted:true,audio:['stale-ack']}),false)
 assert.equal(gate.accept({audio:['new-turn']}),true)
 gate.interrupt()
 assert.equal(gate.accept({audio:['stale-three'],turnComplete:true}),false)
 assert.equal(gate.accept({audio:['next-after-completion']}),true)
 const component=load('components/my-coach-gemini-live.jsx')
 assert.match(component,/r\.audioGate\.interrupt\(\)/)
 assert.match(component,/const allowAudio=r\.audioGate\.accept\(frame\)/)
 assert.match(component,/if\(allowAudio\)/)
 assert.match(component,/if\(queued\)/)
})


test('discarded speaker frames cannot repopulate captions or create a completed coach turn',async()=>{
 const {runInNewContext}=await import('node:vm')
 const source=load('components/my-coach-gemini-live.jsx')
 const src=source.slice(source.indexOf('  function handleAudio('),source.indexOf('  function capture('))
 const interim=[],final=[],heardUser=[],pcm=[]
 const r={ready:true,ended:false,inputText:'',outputText:'',inputEvidence:{sentAt:Date.now()},
  audioGate:new GeminiLiveBargeGate(),bargeDetector:{userActive:false},
  player:{playing:false,append:value=>{pcm.push(value);return true}}}
 const wrapper=runInNewContext(src+'\nhandleAudio',{
  discardOrdinaryIdleParkedFrame,
  readGeminiLiveServerMessage:frame=>frame,phaseChange:()=>{},deliverReviewedMemory:()=>{},
  suspectSpokenLanguage,assembleGeminiInputCaption,appendGeminiLiveTranscript,MAX_INPUT_CAPTION_DELAY_MS:8000,
  queueLivePart:(_r,value)=>{pcm.push(value);return 'queued'},
  finishAudibleTurn:state=>{
    if(!state.player.playing&&state.outputText){final.push(state.outputText);state.outputText=''}
  },
  propsRef:{current:{onOutputInterim:value=>interim.push(value)}},
  commitInput:state=>{heardUser.push(state.inputText);state.inputText='';state.inputEvidence=null},
  commitOutput:state=>{if(state.outputText)final.push(state.outputText);state.outputText=''},
 },{timeout:1000})
 r.audioGate.interrupt()
 wrapper(r,{input:'I am speaking',output:'discarded text',audio:['stale pcm']})
 wrapper(r,{output:'discarded final text',turnComplete:true})
 assert.deepEqual(pcm,[])
 assert.deepEqual(interim,[])
 assert.deepEqual(final,[])
 assert.deepEqual(heardUser,['I am speaking'])
 r.bargeDetector.userActive=true
 wrapper(r,{output:'caption before premature audio'})
 wrapper(r,{turnComplete:true})
 assert.deepEqual(interim.filter(Boolean),[])
 assert.deepEqual(final,[])
 r.bargeDetector.userActive=false
 wrapper(r,{output:'A valid next reply',audio:['fresh pcm'],turnComplete:true})
 assert.deepEqual(pcm,['fresh pcm'])
 assert.deepEqual(final,['A valid next reply'])
})

test('quiet human voice ducks and interrupts coach only after a sustained 240 ms onset at either capture cadence',()=>{
 const detector=new GeminiLiveBargeDetector()
 assert.equal(detector.sample(.001,true),'none')
 assert.equal(detector.sample(.023,true),'duck')
 for(let i=0;i<6;i++)assert.equal(detector.sample(.024,true),'candidate')
 assert.equal(detector.sample(.024,true),'interrupt')
 assert.equal(detector.sample(.024,true),'active','one interruption per utterance')
 const fallback=new GeminiLiveBargeDetector()
 for(let i=0;i<5;i++)assert.notEqual(fallback.sample(.024,true,2048/48),'interrupt')
 assert.equal(fallback.sample(.024,true,2048/48),'interrupt')
 assert.equal(detector.userActive,true)
 for(let i=0;i<7;i++)detector.sample(.001,false)
 assert.equal(detector.userActive,false)
})

test('a loud 192 ms noise restores playback while a quiet short reply in listening mode remains active',()=>{
 const detector=new GeminiLiveBargeDetector()
 assert.equal(detector.sample(.35,true),'duck')
 for(let i=0;i<5;i++)assert.equal(detector.sample(.25,true),'candidate')
 assert.equal(detector.sample(.001,true),'none')
 assert.equal(detector.sample(.001,true),'restore')
 assert.equal(detector.userActive,false)
 for(let i=0;i<3;i++)detector.sample(.017,false)
 assert.equal(detector.userActive,true)
})
test('short playback echo ducks then restores without interrupting the coach',()=>{
 const detector=new GeminiLiveBargeDetector()
 assert.equal(detector.sample(.03,true),'duck')
 assert.equal(detector.sample(.001,true),'none')
 assert.equal(detector.sample(.001,true),'restore')
 assert.equal(detector.userActive,false)
})
test('human already talking before Gemini responds suppresses overlapping coach audio',()=>{
 const detector=new GeminiLiveBargeDetector()
 for(let i=0;i<3;i++)detector.sample(.027,false)
 assert.equal(detector.userActive,true)
 const gate=new GeminiLiveBargeGate()
 gate.interrupt()
 assert.equal(gate.accept({audio:['unwanted']}),false)
 assert.equal(gate.accept({interrupted:true}),false)
 assert.equal(gate.accept({audio:['next-turn']}),true)
 const source=load('components/my-coach-gemini-live.jsx')
 assert.match(source,/r\.bargeDetector\.userActive/)
 const admission=source.slice(source.indexOf('const admission=speakerSafe'),source.indexOf('function captureAdmittedFrame'))
 assert.ok(admission.includes('r.duplexCapture.sample'))
 assert.doesNotMatch(admission,/r\.player\.setVolume|action==='probe'/,'speculative admission cannot mute output')
 assert.match(admission,/if\(admission\.action==='interrupt'&&!admission\.frames\.length\)interrupt\(\)/)
 assert.match(admission,/\(admission\.action==='interrupt'\|\|admission\.action==='onset'\)&&i===0/)
 assert.match(admission,/admission\.action==='onset'\)\)return/)
 assert.match(source,/if\(event==='interrupt'&&!alreadyCut\)interrupt\(\)/,'confirmed interruption cuts once; clean onset after cut cannot cut twice')
 assert.match(source,/r\.player\.stop\(\)/)
 assert.match(source,/if\(partial\)commitOutput\(r\)/)
})
test('gain duck restores full output on stop without starting a second audio context',()=>{
 const audioGain={value:1},connections=[]
 const ctx={state:'running',currentTime:0,destination:{},
  createGain:()=>({gain:audioGain,connect:target=>connections.push(target)}),
  createBuffer:(_ch,size,rate)=>({duration:size/rate,getChannelData:()=>new Float32Array(size)}),
  createBufferSource:()=>({connect(){},disconnect(){},start(){},stop(){}})}
 const player=new GeminiLivePcmPlayer(ctx)
 assert.equal(player.append(bytesToBase64(new Uint8Array(960))),true)
 player.setVolume(.08)
 assert.equal(audioGain.value,.08)
 player.stop()
 assert.equal(audioGain.value,1)
 assert.deepEqual(connections,[ctx.destination])
})
test('24k output stops immediately and is not marked complete after barge-in',()=>{
 let started=0,stopped=0,disconnected=0,ended=0
 const ctx={state:'running',currentTime:0,destination:{},
  createBuffer:(_ch,size,rate)=>({duration:size/rate,getChannelData:()=>new Float32Array(size)}),
  createBufferSource:()=>({connect(){},disconnect(){disconnected++},
   start(){started++},stop(){stopped++},onended:null})}
 const player=new GeminiLivePcmPlayer(ctx,{onEnd:()=>ended++})
 assert.equal(player.append(bytesToBase64(new Uint8Array(960))),true)
 assert.equal(player.playing,true)
 player.stop()
 assert.equal(player.playing,false)
 assert.equal(started,1)
 assert.equal(stopped,1)
 assert.equal(disconnected,1)
 assert.equal(ended,0)
})
test('source wiring requires own Free consent, mic stop, WSS CSP and automated release gate',()=>{
 const route=load('app/api/app/[...path]/route.js')
 const middleware=load('middleware.ts')
 const ui=load('components/my-coach-live-dialogue.jsx')
 const live=load('components/my-coach-gemini-live.jsx')
 const worklet=load('public/audio/my-coach-gemini-live-worklet.js')
 const pkg=JSON.parse(load('package.json'))
 assert.match(route,/my-coach\/live-token/)
 assert.match(route,/my-coach\/live-checkpoint/)
 assert.match(route,/geminiFreeLiveConfig\(process\.env\)/)
 assert.match(middleware,/wss:\/\/generativelanguage\.googleapis\.com/)
 assert.match(middleware,/geminiCoachLiveSocket/)
 assert.match(ui,/value="gemini_live_free"/)
 assert.match(ui,/data-gemini-live-free-consent/)
 assert.match(ui,/MyCoachGeminiLive/)
 assert.match(ui,/onDirectorProgress=\{setLiveDirectorProgress\}/)
 assert.match(live,/navigator\.mediaDevices\.getUserMedia/)
 assert.match(live,/const stream=r\.stream\s+for\(const track of stream\.getAudioTracks\(\)\)/)
 assert.match(live,/track\.addEventListener\('ended'/)
 assert.match(live,/r\.stream===stream&&runtime\.current===r/)
 assert.match(live,/pauseSession\(\);notify\(t\.micResumeFailed\)/)
 assert.match(live,/releasePausedCapture\(r\)/)
 assert.match(live,/track\.enabled=false;track\.stop\(\)/)
 const publicCoach=load('components/public-coaching-discovery.jsx')
 assert.doesNotMatch(publicCoach,/Live two-way voice is not enabled/)
 assert.doesNotMatch(publicCoach,/Двусторонний голосовой AI-чат пока не включён/)
 assert.match(live,/new WebSocket\(geminiLiveSocketUrl\(token\.token\)\)/)
 assert.match(live,/r\.player\.stop\(\)/)
 assert.match(live,/audioWorklet\.addModule/)
 assert.match(live,/visibilitychange/)
 assert.match(live,/trainingUseConsent:true/)
 assert.doesNotMatch(live,/MediaRecorder|localStorage|sessionStorage|x-goog-api-key|HH_GEMINI_FREE_API_KEY/)
 assert.match(worklet,/registerProcessor\('holistic-gemini-live-capture'/)
 assert.match(pkg.scripts['test:coaching:release'],/coaching-gemini-live-release\.test\.mjs/)
 const releaseRunner=load('tests/coaching-gemini-live-release.test.mjs')
 for(const suite of ['my-coach-gemini-free-live','my-coach-gemini-tiers-tts',
   'my-coach-gemini-approved-voices','my-coach-webcodecs-stream']){
   assert.ok(releaseRunner.includes("import './"+suite+".test.mjs'"),
     'the registered coaching runner must import '+suite)
 }
})

test('2026 AQ. authorization key can request one-use native Live token without Paid key',async()=>{
  const authKey='AQ.'+'x'.repeat(50)
  const current={...free,HH_GEMINI_FREE_API_KEY:authKey}
  const config=geminiFreeLiveConfig(current)
  assert.equal(config?.apiKey,authKey)
  let issued=0
  const result=await issueGeminiFreeLiveToken(config,normalizeGeminiFreeLiveStart(start),{
    fetcher:async(url,options)=>{
      issued++
      assert.equal(options.headers['x-goog-api-key'],authKey)
      assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
      return {ok:true,status:200,json:async()=>({name:'auth_tokens/mock-aq-one-use'})}
    }
  })
  assert.equal(issued,1)
  assert.equal(result.schema,'HH_GEMINI_LIVE_FREE_TOKEN_V1')
  assert.ok(!JSON.stringify(result).includes(authKey))
})

test('legacy archived name/topic never enters the Free token/setup or onward guidance',async()=>{
 const name='Synthetic Archive Name Q831',topic='Synthetic Archive Topic P942'
 const prior={name,topic}
 const legacy={...start,allowOpeningPrior:true,openingPrior:prior}
 const normalized=normalizeGeminiFreeLiveStart(legacy)
 assert.deepEqual(normalized,normalizeGeminiFreeLiveStart(start))
 const injected={...normalized,openingPrior:prior,allowOpeningPrior:true}
 assert.deepEqual(geminiFreeLiveSetup(injected),geminiFreeLiveSetup(normalized))
 let observed=0
 await issueGeminiFreeLiveToken(geminiFreeLiveConfig(free),injected,{
  fetcher:async(_url,options)=>{
   observed++
   assert.doesNotMatch(options.body,/Q831|P942/)
   return {ok:true,status:200,json:async()=>({name:'auth_tokens/archive-isolation-synthetic'})}
  }
 })
 assert.equal(observed,1)
 const {voiceName,...checkpoint}=legacy
 const local=geminiFreeLiveCheckpoint({...checkpoint,message:'Да',openingHistory:[],turns:[]})
 assert.equal(local.openingProgress.prior,null,'historical private metadata cannot influence Free sideband guidance')
 assert.doesNotMatch(local.guidance,/Q831|P942/)
})

test('Free Live emits only the public start cue when stale private input is supplied',()=>{
 const live=load('components/my-coach-gemini-live.jsx')
 const ui=load('components/my-coach-live-dialogue.jsx')
 assert.doesNotMatch(live,/memoryNote|memoryScopes|deliverReviewedMemory|pendingContext|loadApprovedContext|openingPrior|allowOpeningPrior/)
 assert.doesNotMatch(live,/fetch\('\/api\/app\/my-coach\/live-context'|body\.openingMemoryStageToken|geminiLiveContextMessage/)
 assert.doesNotMatch(ui,/memoryNote=|memoryScopes=|coachLiveMemoryNote|liveContextAccess=|clarityOpeningMemoryStageToken=/)
 assert.match(live,/beginPrivateCoachSalutation\(/)
 assert.match(live,/fetch\('\/api\/app\/my-coach\/live-checkpoint'/)
 assert.match(live,/const packet=geminiLiveDirectorMessage\(r\.pendingDirectorHint\)/)
 assert.match(ui,/memoryStageToken:stagedMemory\.stageToken/,'other authorized providers retain their existing first-party grant checks')
 const src=live.slice(live.indexOf('  function sendInitialLiveCue('),live.indexOf('  function capture('))
 const phases=[], traffic=[], outputs=[]
 const r={ended:false,ready:false,introSent:false,sessionStarted:false,inputText:'',outputText:'',
  context:{state:'running'},socket:{send:packet=>traffic.push(packet)},audioGate:{accept:()=>true},player:{playing:false}}
 const wrapper=runInNewContext(src+'\nhandleAudio',{
  discardOrdinaryIdleParkedFrame,
  readGeminiLiveServerMessage:frame=>frame,phaseChange:phase=>phases.push(phase),
  finishAudibleTurn:state=>{
    if(!state.player?.playing){outputs.push('complete');phases.push('listening')}
  },
  geminiLiveStartMessage:()=>({clientContent:{turns:[{role:'user',parts:[{text:'APP START'}]}],turnComplete:true}}),
  setTimeout:()=>1,
  commitOutput:()=>outputs.push('complete'),propsRef:{current:{
   onSessionStart:()=>{},
   memoryNote:'Synthetic Staged Goal N583',memoryScopes:['goals:career']}},
  sendSocket:(_runtime,packet)=>{traffic.push(packet);return true},
 },{timeout:1000})
 wrapper(r,{setupComplete:true})
 wrapper(r,{turnComplete:true})
 assert.equal(r.ready,true)
 assert.deepEqual(phases,['thinking','listening'])
 assert.deepEqual(outputs,['complete'])
 assert.deepEqual(traffic,[{clientContent:{
   turns:[{role:'user',parts:[{text:'APP START'}]}],turnComplete:true}}])
 const events=[]
 const expressCue=runInNewContext(src+'\nsendInitialLiveCue',{
  propsRef:{current:{liveContextAccess:'synthetic-private-grant',contextRevision:1}},
  loadApprovedContext:()=>assert.fail('Express read private context'),
  geminiLiveStartMessage:()=>assert.fail('Express invoked course opening'),
  geminiLiveContinueMessage:()=>assert.fail('Express invoked course resume'),
  geminiLiveTextMessage:text=>({text}),sendSocket:(_r,packet)=>{events.push(packet.text);return true},
  phaseChange:()=>{},setTimeout:()=>1,
 },{timeout:1000})
 expressCue({ready:true,expressIntro:true,socket:{},contextVersion:1,continuing:true},{})
 assert.equal(events.length,1)
 assert.match(events[0],/APPLICATION EXPRESS START EVENT/)
 assert.doesNotMatch(events[0],/synthetic-private-grant|APP START/)

})

test('Play emits one marked app cue but never fabricated visitor consent',()=>{
 const cue=geminiLiveStartMessage()
 assert.deepEqual(Object.keys(cue),['clientContent'])
 assert.equal(cue.clientContent.turnComplete,true)
 assert.equal(cue.clientContent.turns.length,1)
 const speech=cue.clientContent.turns[0].parts[0].text
 assert.match(speech,/APPLICATION START EVENT/)
 assert.match(speech,/NOT HUMAN SPEECH OR CONSENT/)
 assert.match(speech,/first invitation question/)
  assert.match(speech,/Do not repeat your name, biography or public introduction/)
 assert.doesNotMatch(speech,/previous goal|private session|account ID|API key/i)
 const staleNote='CLIENT-APPROVED REFERENCE DATA (synthetic)'
 assert.deepEqual(geminiLiveStartMessage(staleNote),cue)
 assert.deepEqual(geminiLiveContinueMessage(staleNote),geminiLiveContinueMessage())
 const continuation=geminiLiveContinueMessage().clientContent.turns[0].parts[0].text
 assert.match(continuation,/TRANSPORT_CONTINUATION_CONFIRMED=1/)
 assert.match(continuation,/PHASE_ZERO_CLOSED=1/)
 assert.match(continuation,/never ask whether to continue or start over, ask for readiness to resume/)
 assert.match(continuation,/without a question/)
 assert.match(continuation,/not a substantive answer, a private data grant or practice consent/)
 assert.match(continuation,/independent, still-required work or practice permission remains required/)
 assert.doesNotMatch(continuation,/invite them to continue|CLIENT-APPROVED/)
 assert.doesNotMatch(speech,/TRANSPORT_CONTINUATION_CONFIRMED|PHASE_ZERO_CLOSED/)
 const client=load('components/my-coach-gemini-live.jsx')
 assert.match(client,/if\(!r\.introSent\)/)
 assert.match(client,/if\(!sendSocket\(r,cue\)\)/)
 assert.match(client,/r\.sessionStarted=true/)
})
test('server turnComplete waits for audible PCM tail onended before transcript final',()=>{
 const client=load('components/my-coach-gemini-live.jsx')
 const body=client.slice(client.indexOf('  function finishAudibleTurn('),
   client.indexOf('  function maybeReconnectOnGoAway('))
 assert.ok(body.includes('r.player?.playing'))
 const committed=[],recoveries=[]
 const finish=runInNewContext(body+'\nfinishAudibleTurn',{
   commitOutput:state=>{committed.push({text:state.outputText,interrupted:state.interrupted});state.outputText=''},
   phaseChange:()=>{},
   flushSideband:()=>{},
   maybeReconnectOnGoAway:()=>{throw Error('unexpected reconnect')},
   t:{noReplyAudio:'missing audio'},
   recoverStalledReply:(state,notice)=>recoveries.push({state,notice}),
 },{timeout:1000})
 const state={ended:false,modelTurnComplete:true,pendingAudio:[],hadAudio:true,
   outputWithoutAudio:false,outputText:'Words scheduled but not heard yet',
   interrupted:false,reconnectSoon:false,player:{playing:true}}
 finish(state)
 assert.equal(committed.length,0)
 state.player.playing=false
 finish(state)
 assert.equal(committed.length,1)
 assert.equal(committed[0].interrupted,false)
 finish(state)
 assert.equal(committed.length,1)
 const neverHeard={...state,modelTurnComplete:true,outputText:'No PCM',
  hadAudio:false,interrupted:false,player:{playing:false}}
 finish(neverHeard)
 assert.equal(committed.at(-1).interrupted,true)
 assert.equal(recoveries.length,1)
 assert.equal(recoveries[0].state,neverHeard)
 assert.equal(recoveries[0].notice,'missing audio')
})
test('the worklet delivers complete ordered microphone blocks around 32 ms at each device rate',()=>{
 const source=load('public/audio/my-coach-gemini-live-worklet.js')
 for(const sampleRate of [16000,44100,48000,96000,192000]){
   let Worklet
   runInNewContext(source,{sampleRate,Float32Array,AudioWorkletProcessor:class {},
     registerProcessor:(_name,processor)=>{Worklet=processor}})
   const processor=new Worklet(),sent=[]
   processor.port={postMessage:frame=>sent.push(frame)}
   let index=0
   while(sent.length<2){
     const block=Float32Array.from({length:128},()=>index++)
     processor.process([[block]])
   }
   assert.notEqual(sent[0].buffer,sent[1].buffer)
   assert.ok(Math.abs(1000*sent[0].length/sampleRate-32)<2)
   assert.deepEqual([...sent[0],...sent[1]],Array.from({length:index},(_,i)=>i))
 }
})

test('iPhone audio resume and bounded network backpressure are wired',()=>{
 const live=load('components/my-coach-gemini-live.jsx')
 assert.doesNotMatch(live,/data-coach-live-resume-audio|resumeAudioByTap/)
 assert.match(live,/function refreshLiveAudioRoute\(r,force=false\)/)
 assert.match(live,/function requestAudioResume\(r\)\{[\s\S]*?refreshLiveAudioRoute\(r,true\)/)
 assert.doesNotMatch(load('components/my-coach-live-dialogue.jsx'),/data-coach-restore-sound|Restore sound/)
 assert.match(live,/r\.context\.resume\?\.\(\)/)
 assert.match(live,/r\.pendingAudio\.length>=MAX_PENDING_AUDIO_CHUNKS/)
 assert.match(live,/r\.pendingAudioChars\+part\.length>MAX_PENDING_AUDIO_CHARS/)
 assert.match(live,/r\.backpressureChunks>30/)
 assert.match(live,/r\.modelTurnComplete=true\s+finishAudibleTurn\(r\)/)
 assert.match(live,/if\(r\.modelTurnComplete\)finishAudibleTurn\(r\)/)
})

test('reviewed axes keep nullable values in first-party data and cannot enter a Free Live packet',()=>{
 const ids=['anchor','connection','freedom','agency','love','dignity','self-realization','recognition']
 const axes=ids.map((id,i)=>({id,current:i,desired:i===4?null:Math.min(10,i+2),
   status:i===4?'partial':'present',source:'client_reviewed_dialogue',
   updatedAt:'2026-11-21T12:00:00Z'}))
 const personal={profile:{preferredLanguage:'ru'},
   profileAudit:{version:'hh-coach-profile-intake-v2',status:'available',completeArchive:true,axes},
   context:{items:[]}}
 const off=coachLiveMemoryNote({personal,profileAllowed:true,axesAllowed:false})
 assert.doesNotMatch(off,/meaning_axes/)
 const on=coachLiveMemoryNote({personal,profileAllowed:true,axesAllowed:true})
 assert.match(on,/meaning_axes/)
 assert.match(on,/"current":0/)
 assert.match(on,/"desired":null/)
 assert.equal(coachLiveApprovedAxes({...personal.profileAudit,axes:axes.slice(1)}),null)
 assert.equal(coachLiveApprovedAxes({...personal.profileAudit,completeArchive:false}),null,
   'bounded unknown archive is not a model-verified profile')
 assert.throws(()=>geminiLiveContextMessage(on),/GEMINI_LIVE_CONTEXT_INVALID/)
 assert.throws(()=>geminiLiveContextMessage('unsanctioned raw client details'))
 const next=geminiLiveDirectorMessage('Required opening: ask the client their preferred name')
 assert.equal(next.clientContent.turnComplete,false)
 assert.match(next.clientContent.turns[0].parts[0].text,/APPLICATION DIRECTOR CHECKPOINT/)
 const opening=load('lib/coaching/coach-opening-protocol.mjs')
 assert.match(opening,/Self-realization, Recognition/)
 assert.doesNotMatch(opening,/Self-realization, Meaning/)
})
test('Gemini Free Live rejects private context retrieval even with a previously valid signed ticket',async()=>{
 const source=load('lib/app/my-coach-live-context.js').replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')
 const readMyCoachLiveContext=runInNewContext(source+'\nreadMyCoachLiveContext',{AppError:Error,onlyKeys:()=>{}})
 const actor={id:'00000000-0000-4000-8000-000000000001'},config={encryptionKey:Buffer.alloc(32,1)}
 const {issueCoachMemoryTicket}=await import('../lib/coaching/coach-staged-memory-ticket.mjs')
 const stageToken=issueCoachMemoryTicket({accountId:actor.id,provider:'gemini_free',secret:config.encryptionKey,priorSessions:true})
 for(const stage of ['identity','personal']){
  const value=await readMyCoachLiveContext(config,actor,{stage,stageToken,shareApproved:true,continuity:'previous',
    consent:{priorSessions:true,goals:true,profile:true,assessments:true,axes:true}})
  assert.deepEqual(JSON.parse(JSON.stringify(value)),{schema:'HH_MY_COACH_LIVE_CONTEXT_V1',available:false,note:'',fingerprint:'',scopes:[]})
 }
 const route=load('app/api/app/my-coach/live-context/route.js')
 assert.match(route,/requireSameOrigin\(request,config\)/)
 assert.match(route,/await auth\.verified\(\)/)
 assert.match(route,/PRIVATE_HEADERS/)
})

test('public Director guidance waits for idle audio and private data cannot queue a packet',()=>{
 const live=load('components/my-coach-gemini-live.jsx')
 assert.match(live,/r\.lastAssistantTurnFinished&&!r\.speaking/)
 assert.match(live,/!r\.bargeDetector\.userActive/)
 assert.match(live,/ticket===r\.checkpointSerial/)
 assert.doesNotMatch(live,/pendingContext|loadApprovedContext|contextRequestKey|contextCheckTimer/)
})

test('catalog session entries load a new document with the session voice policy',()=>{
 const catalog=load('components/my-coach-catalog.jsx')
 const entryTags=[...catalog.matchAll(/<MyCoachExpressStart\b[^<>]*>/g)].map(([tag])=>tag)
 assert.equal(entryTags.length,5,'Mira or alternate hero Talk, plan, persona card and legacy Start use the shared auth gate')
 assert.equal(entryTags.filter(tag=>tag.includes('href={startHref}')).length,3)
 assert.equal(entryTags.filter(tag=>tag.includes('href={coachPresentationHref(selectedHref,presentationFormat)}')).length,1)
 assert.equal(entryTags.filter(tag=>tag.includes('href={coachPresentationHref(introductoryCoachHref(withCourse(coachSessionHref(lang, persona.id, normalizeCoachSettings(persona.id)))),presentationFormat)}')).length,1)
 assert.ok(catalog.includes('const selectedHref = withCourse(coachSessionHref(lang, selected.id, safeSettings, safeMethod))'))
 assert.ok(catalog.includes('const startHref = coachPresentationHref(introductoryCoachHref(selectedHref),presentationFormat)'))
 for(const tag of entryTags)assert.doesNotMatch(tag,/prefetch/)
 const gate=load('components/my-coach-express-start.jsx')
 assert.match(gate,/<a \{\.\.\.buttonProps\}[^>]*href=\{target\} onClick=\{start\}/)
 assert.match(gate,/event\.preventDefault\(\)/)
 assert.match(gate,/onAuthorized:action=>window\.location\.assign\(action\.href\)/)
 assert.doesNotMatch(gate,/router\.push|<Link\b/)
})

test('a stale reviewed note cannot reach a running Free socket through the Director queue',()=>{
 const live=load('components/my-coach-gemini-live.jsx')
 const source=live.slice(live.indexOf('  function canSendSideband('),live.indexOf('  // A generated/queued assistant turn'))
 const sent=[]
 const flush=runInNewContext(source+'\nflushSideband',{geminiLiveDirectorMessage,sendSocket:(_r,packet)=>{sent.push(packet);return true}})
 const staleNote='CLIENT-APPROVED REFERENCE DATA (synthetic private note)'
 const r={ready:true,lastAssistantTurnFinished:true,socket:{readyState:1},bargeDetector:{userActive:false},
  pendingContext:staleNote,contextRequestKey:'legacy',pendingDirectorHint:''}
 flush(r)
 assert.equal(sent.length,0)
 r.pendingDirectorHint='Ask one public follow-up question'
 flush(r)
 assert.deepEqual(sent,[geminiLiveDirectorMessage('Ask one public follow-up question')])
})
test('self-saved owner profile scores require specific Gemini Live axes opt-in',()=>{
 const ids=['anchor','connection','freedom','agency','love','dignity','self-realization','recognition']
 const axes=ids.map((id,i)=>({id,current:i,desired:Math.min(10,i+2),
  status:'present',source:i===1?'combined_owner_sources':'owner_saved_profile',
  updatedAt:'2026-11-22T17:00:00.000Z'}))
 const personal={profileAudit:{version:'hh-coach-profile-intake-v2',
  status:'available',completeArchive:true,axes},context:{items:[]}}
 assert.equal(coachLiveMemoryNote({personal,profileAllowed:true,axesAllowed:false}),'')
 const permitted=coachLiveMemoryNote({personal,profileAllowed:true,axesAllowed:true})
 assert.match(permitted,/meaning_axes/)
 assert.match(permitted,/owner_saved_profile/)
 assert.match(permitted,/combined_owner_sources/)
 assert.equal(coachLiveApprovedAxes({...personal.profileAudit,axes:axes.map(a=>
  a.id==='anchor'?{...a,source:'ai_only'}:a)}),null)
 assert.equal(coachLiveApprovedAxes({...personal.profileAudit,completeArchive:false}),null)
})

test('Merlin Live retains the recorded RU/EN voice identity and calm speaking direction',()=>{
  for(const [locale,voice] of [['ru','Algieba'],['en','Algenib']]){
    const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart({...start,personaId:'merlin',locale,voiceName:'Gacrux'}))
    assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice)
    assert.ok(setup.systemInstruction.parts[0].text.includes(locale==='ru'?MERLIN_RU_LIVE_DELIVERY:MERLIN_EN_LIVE_DELIVERY))
    assert.match(setup.systemInstruction.parts[0].text,/Never repeat your name, biography/)
  }
})

test('all eight public coaches lock the recorded RU/EN voice and use approved Live delivery',()=>{
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const locale of ['ru','en']){
   const voice=approvedGeminiVoice(id,locale)
   const alternative=GEMINI_COACH_VOICE_OPTIONS[id].find(v=>v!==voice)
   const input=normalizeGeminiFreeLiveStart({...start,personaId:id,locale,voiceName:alternative})
   const setup=geminiFreeLiveSetup(input)
   assert.equal(input.voiceName,voice)
   assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice)
   assert.ok(setup.systemInstruction.parts[0].text.includes(coachLiveVocalDelivery(id,locale,voice)))
   if(id==='caesar'&&locale==='en')assert.doesNotMatch(setup.systemInstruction.parts[0].text,/120 words per minute|95 words per minute/)
 }
})

test('late opening checkpoint does not interpret the screenshot focus answer as refusal',()=>{
 const question='Андрей, что вам сейчас было бы полезнее: цель, трудность или личный профиль?'
 const {voiceName:unusedStartVoice,...checkpointStart}=start
 const packet={...checkpointStart,message:'трудность',turns:[{role:'assistant',content:question}],elapsedSeconds:0}
 const lag=geminiFreeLiveCheckpoint({...packet,openingHistory:[]})
 assert.equal(lag.openingProgress.current,'invitation')
 assert.equal(lag.openingProgress.declined,false)
 assert.match(lag.guidance,/last spoken focus question: challenge/)
 assert.match(lag.guidance,/not consent/)
 assert.doesNotMatch(lag.guidance,/Необязательно решать сейчас/)
 const aligned=geminiFreeLiveCheckpoint({...packet,openingHistory:['да','Андрей']})
 assert.equal(aligned.openingProgress.answers.focus.kind,'challenge')
 assert.equal(aligned.openingProgress.current,'feelings')
 assert.match(aligned.guidance,/Я бы поискала, что поможет вам опереться в этой ситуации\./)
 assert.match(aligned.guidance,/Как вы себя сейчас чувствуете\?/)
 assert.equal(aligned.openingProgress.declined,false)
 assert.equal(aligned.openingProgress.checkmarks.confirmation,false)
 const refusal=geminiFreeLiveCheckpoint({...packet,openingHistory:['нет']})
 assert.equal(refusal.openingProgress.declined,true)
 assert.doesNotMatch(refusal.guidance,/Acknowledge that choice now/)
})


test('Clarity mint requires trusted lease and bounds the remaining time plus setup and observation allowance after cross-coach pause',async()=>{
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
 const base=1795100000000,protocolId=id(2),connectionId=id(8),segmentId=id(9)
 let run=createClarityRun({id:id(1),ordinal:1,access:'free',protocolIds:[protocolId,id(3),id(4)],createdAt:base})
 const config=geminiFreeLiveConfig(free)
 const initial=normalizeGeminiFreeLiveStart({...start,courseSessionId:'clarity_day_1'})
 const next=normalizeGeminiFreeLiveStart({...start,personaId:'caesar',voiceName:lockedCoachSessionVoice('caesar','ru'),courseSessionId:'clarity_day_1'})
 let calls=0,last
 const fetcher=async(_url,options)=>{calls++;last=JSON.parse(options.body);return {ok:true,status:200,json:async()=>({name:'auth_tokens/synthetic-clarity-lease'})}}
 const mint=(input,now,lease)=>issueGeminiFreeLiveToken(config,input,{now,fetcher,clarityLease:lease})
 const lease=(previousCredentialExpiresAt,at=base)=>{
  const value={leaseId:id(7),run,day:1,protocolId,now:at,previousCredentialExpiresAt}
  try{return {...value,...clarityRunCredentialWindow(run,{day:1,protocolId,now:at,previousCredentialExpiresAt})}}
  catch{return value}
 }
 await assert.rejects(mint(initial,base,undefined),/LEASE_REQUIRED/)
 await assert.rejects(mint(initial,base,lease(undefined)),/LEASE_REJECTED/)
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,courseSessionId:'clarity_day_1',clarityLease:lease(null)}),/REQUEST_INVALID/)
 assert.equal(calls,0)
 const first=await mint(initial,base,lease(null))
 assert.equal(first.expiresAt,new Date(base+1200000).toISOString())
 assert.equal(last.uses,1)
 assert.deepEqual(last.bidiGenerateContentSetup.contextWindowCompression,{slidingWindow:{}})
 const ev=(type,atMs,extra)=>({courseRunId:run.id,expectedRevision:run.clock.revision,day:1,type,atMs,protocolId,connectionId,segmentId,...extra})
 run=advanceClarityRun(run,ev('begin',base,{coachId:'mira',consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId:'mira',atMs:base,turnId:'start'}}))
 for(let t=10000;t<=420000;t+=10000)run=advanceClarityRun(run,ev('observe',base+t,{evidence:'server_observed_connected'}))
 await assert.rejects(mint(next,base+420000,lease(base+1200000)),/LEASE_REJECTED/)
 run=advanceClarityRun(run,ev('coach_change',base+420001,{evidence:'server_observed_stop'}))
 await assert.rejects(mint(next,base+420001,lease(base+1200000)),/LEASE_REJECTED/)
 await assert.rejects(mint(next,base+1200000,lease(null)),/LEASE_REJECTED/)
 await assert.rejects(mint(next,base+1200000,{...lease(base+1200000),protocolId:id(3)}),/LEASE_REJECTED/)
 assert.equal(calls,1,'no extra provider request while earlier token is potentially usable')
 const resumed=await mint(next,base+1200000,lease(base+1200000,base+1200000))
 assert.equal(calls,2)
 assert.equal(resumed.expiresAt,new Date(base+1200000+780000+65000).toISOString())
 assert.equal(last.expireTime,resumed.expiresAt)
 assert.equal(last.newSessionExpireTime,new Date(base+1200000+45000).toISOString())
 assert.equal(run.clock.days[0].elapsedMs,420000)
 assert.equal(run.clock.days[0].status,'paused','mint is not start, consent or credited time')
})


test('Clarity mint keeps the persisted expiry and never retries ambiguous issuance',async()=>{
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
 const now=1795100000000,protocolId=id(2),run=createClarityRun({id:id(1),ordinal:1,access:'free',protocolIds:[protocolId,id(3),id(4)],createdAt:now})
 const window=clarityRunCredentialWindow(run,{day:1,protocolId,now,previousCredentialExpiresAt:null})
 const lease={leaseId:id(7),run,day:1,protocolId,now,previousCredentialExpiresAt:null,...window}
 const input=normalizeGeminiFreeLiveStart({...start,courseSessionId:'clarity_day_1'}),config=geminiFreeLiveConfig(free)
 let calls=0,request
 const fetcher=async(_url,options)=>{calls++;request=JSON.parse(options.body);return {ok:true,status:200,json:async()=>({name:'auth_tokens/synthetic-reserved-window'})}}
 const mint=(at,value)=>issueGeminiFreeLiveToken(config,input,{now:at,clarityLease:value,fetcher})
 await assert.rejects(mint(now+45000,lease),/LEASE_REJECTED/)
 await assert.rejects(mint(now-1,lease),/LEASE_REJECTED/)
 await assert.rejects(mint(now,{...lease,leaseId:'missing'}),/LEASE_REJECTED/)
 await assert.rejects(mint(now,{...lease,expiresAt:new Date(now+1200001).toISOString()}),/LEASE_REJECTED/)
 await assert.rejects(mint(now,{...lease,day:2}),/LEASE_REJECTED/)
 assert.equal(calls,0)
 const result=await mint(now+10000,lease)
 assert.equal(result.expiresAt,window.expiresAt)
 assert.equal(request.expireTime,window.expiresAt)
 assert.equal(request.newSessionExpireTime,window.newSessionExpireTime)
 assert.deepEqual(request.bidiGenerateContentSetup.contextWindowCompression,{slidingWindow:{}})
 assert.equal(calls,1)
 const allowanceExpiresAtMs=now+32000
 const metered={...lease,allowanceExpiresAtMs,...clarityRunCredentialWindow(run,{day:1,protocolId,now,
  previousCredentialExpiresAt:null,allowanceExpiresAtMs})}
 await mint(now+1000,metered)
 assert.equal(request.expireTime,new Date(allowanceExpiresAtMs).toISOString())
 assert.equal(request.newSessionExpireTime,request.expireTime)
 await assert.rejects(mint(now,{...metered,expiresAt:lease.expiresAt}),/LEASE_REJECTED/)
 assert.equal(calls,2)
 let attempts=0,pauses=0
 await assert.rejects(issueGeminiFreeLiveToken(config,input,{now,clarityLease:lease,fetcher:async()=>{attempts++;return {ok:false,status:503}},pause:async()=>{pauses++}}),/PROVIDER_UNAVAILABLE/)
 assert.equal(attempts,1)
 assert.equal(pauses,0)
})


import {inspectScenarioDrift,appendScenarioDriftGuidance} from '../lib/coaching/coach-scenario-drift.mjs'
test('advisory drift checks repeated questions and overload in EN RU ES without storing words or overriding boundaries',()=>{
 for(const [q,a,multi] of [['What matters most to you?','I want more time with family.','What matters today? What will you do tomorrow?'],['Что для вас сейчас важно?','Я хочу больше времени для семьи.','Что для вас важно? Что вы сделаете завтра?'],['¿Qué es importante para ti?','Quiero tener más tiempo para mi familia.','¿Qué importa hoy? ¿Qué harás mañana?']]){
  const turns=[{role:'assistant',content:q},{role:'user',content:a},{role:'assistant',content:q}]
  const input={turns,conversationAct:'substantive_reply',previousAct:'substantive_reply'}
  const review=inspectScenarioDrift(input)
  assert.deepEqual(review.codes,['possible_repeated_question'])
  assert.equal(review.authority,'advisory_only')
  assert.ok(!JSON.stringify(review).includes(a))
  for(const act of ["greeting","topic_shift","correction","question_to_coach","clarification_request","gratitude","negation","uncertainty","hesitation","option_reference","affirmation"])assert.deepEqual(inspectScenarioDrift({...input,conversationAct:act}).codes,[])
  assert.deepEqual(inspectScenarioDrift({...input,previousAct:'negation'}).codes,[])
  assert.deepEqual(inspectScenarioDrift({...input,turns:[...turns.slice(0,-1),{...turns.at(-1),interrupted:true}]}).codes,[])
  assert.deepEqual(inspectScenarioDrift({...input,turns:[...turns.slice(0,-1),{role:'assistant',content:multi}],exitOffer:true}).codes,['possible_unsolicited_exit','question_overload'])
  assert.match(appendScenarioDriftGuidance('Mandatory course cue.',review),/avoid repeating/)
  assert.equal(appendScenarioDriftGuidance('x'.repeat(620),review),'x'.repeat(620))
  assert.match(appendScenarioDriftGuidance('Mandatory course cue.',review),/^Mandatory course cue\./)
 }
 assert.match(load('lib/coaching/gemini-live-free.mjs'),/appendScenarioDriftGuidance\(opening\.completed/)
})

test('traffic light reports unknown, green, yellow and red without inventing coverage or overriding safety',()=>{
 for(const [q,a,other,multi] of [
  ['What matters most to you?','I want more time with family.','How would that change your day?','What matters today? What will you do tomorrow?'],
  ['Что для вас сейчас важно?','Я хочу больше времени для семьи.','Как изменится ваш обычный день?','Что важно сегодня? Что вы сделаете завтра?'],
  ['¿Qué es importante para ti?','Quiero tener más tiempo para mi familia.','¿Cómo cambiaría tu día?','¿Qué importa hoy? ¿Qué harás mañana?']
 ]){
  const coach=content=>({role:'assistant',content}),user=content=>({role:'user',content})
  const turns=[coach(q),user(a),coach(q)],input={turns,conversationAct:'substantive_reply',previousAct:'substantive_reply'}
  const inspect=overrides=>inspectScenarioDrift({...input,...overrides})
  assert.equal(inspect({}).signal,'yellow')
  assert.equal(inspect({turns:[coach(q),user(a),coach(other)]}).signal,'green')
  assert.equal(inspect({conversationAct:'question_to_coach'}).signal,'unknown')
  assert.equal(inspect({turns:[]}).signal,'unknown')
  assert.equal(inspect({turns:[coach(q),user(a),{...coach(q),interrupted:true}]}).signal,'unknown')
  assert.equal(inspect({turns:[coach(q),user(a),coach(multi)],exitOffer:true}).signal,'red')
  const repeated=[coach(q),user(a),coach(q),user(a),coach(q)]
  assert.equal(inspect({turns:repeated}).signal,'yellow')
  const urgent=inspect({turns:repeated,persistentRepeatEligible:true})
  assert.equal(urgent.signal,'red')
  assert.equal(urgent.persistentRepeat,true)
  assert.match(appendScenarioDriftGuidance('Mandatory step.',urgent),/RED drift: gently return/)
  assert.match(appendScenarioDriftGuidance('Mandatory step.',inspect({})),/YELLOW drift: gently return/)
  assert.equal(appendScenarioDriftGuidance('x'.repeat(620),urgent),'x'.repeat(620))
  assert.equal(appendScenarioDriftGuidance('Mandatory step.',inspect({conversationAct:'negation'})),'Mandatory step.')
  assert.ok(!JSON.stringify(urgent).includes(a))
 }
 const {voiceName,...checkpoint}=start
 const result=geminiFreeLiveCheckpoint({...checkpoint,message:'Здравствуйте.',turns:[]})
 assert.equal(result.scenarioSignal.signal,'unknown')
 assert.equal(result.scenarioSignal.authority,'advisory_only')
 assert.match(load('lib/coaching/gemini-live-free.mjs'),/scenarioSignal:drift/)
})

test('off-stage question is a high-priority red signal and permitted course questions are not flagged',()=>{
 for(const [locale,question] of [['en','What will you do tomorrow?'],['ru','Что вы сделаете завтра?'],['es','¿Qué harás mañana?']]){
  const turns=[{role:'assistant',content:'What matters most to you?'},{role:'user',content:'I want more time for family.'},{role:'assistant',content:question}]
  const result=inspectScenarioDrift({turns,conversationAct:'substantive_reply',previousAct:'substantive_reply',offStageQuestion:true})
  assert.equal(result.signal,'red')
  assert.ok(result.codes.includes('possible_off_stage_question'))
  assert.match(appendScenarioDriftGuidance('Mandatory step.',result),/RED drift/)
 }
 const direct=inspectScenarioDrift({turns:[],conversationAct:'question_to_coach',previousAct:'substantive_reply',offStageQuestion:true})
 assert.equal(direct.signal,'unknown')
})

test('Gemini Live owns conversation; the Director supplies only background protocol accents',()=>{
 const liveSource=load('lib/coaching/gemini-live-free.mjs')
 assert.match(liveSource,/LIVE DIRECTOR CONTROL — background protocol oversight only/)
 assert.match(liveSource,/Gemini owns the current conversation/)
 assert.match(liveSource,/optional advice about a significant gap/)
 assert.match(liveSource,/ask at most ONE relevant, non-repeated open question/)
 assert.match(liveSource,/Do not force a return, interrupt, repeat an answered question or delay a response/)
 assert.match(liveSource,/backgroundAccent:buildCoachBackgroundAccent/)
 assert.doesNotMatch(liveSource,/single current steering instruction/)
 assert.match(liveSource,/Never announce traffic-light colors/)
 assert.match(liveSource,/client-led topic change may require a fresh agreement/)
 assert.match(liveSource,/no model invocation, second fee, DB transcript/)
})
test('actual PCM capture blocks sideband until a reply after ordinary human speech',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const gate=source.slice(source.indexOf('  function canSendSideband(r){'),source.indexOf('  function flushSideband(r){'))
 const capture=source.slice(source.indexOf('  function capture(r,chunk){'),source.indexOf('  async function installCapture(r,onFrame){'))
 const finish=source.slice(source.indexOf('  function finishAudibleTurn(r){'),source.indexOf('  function maybeReconnectOnGoAway(r){'))
 let now=10000; const globals={Date:{now:()=>now},performance:{now:()=>now},Float32Array,MAX_INPUT_CAPTION_DELAY_MS:5000,MAX_BUFFERED_SOCKET_BYTES:999999,geminiLiveAudioRms:()=>0.1,propsRef:{current:{}},sendSocket:()=>true,geminiLivePcmMessage:()=>({}),notify:()=>{},t:{},phaseChange:()=>{},maybeReconnectOnGoAway:()=>{},preserveUnconfirmedInput:()=>{},flushSideband:()=>{}}
 const {canSendSideband,record,finishAudibleTurn}=runInNewContext(gate+capture+finish+'\n({canSendSideband,record:capture,finishAudibleTurn})',globals)
 const detector={userActive:false,sample(){this.userActive=true;return 'active'}}
 const r={claritySelection:false,acquaintance:false,ended:false,paused:false,ready:true,introSent:true,socket:{readyState:1,bufferedAmount:0},context:{currentTime:1,sampleRate:16000},player:{playing:false,reference:{recent:()=>false,residualLevel:()=>null},userMuted:false},speaking:false,speakerGuard:new GeminiLiveSpeakerGuard(),speakerCaptureHeld:false,allowAcousticBargeIn:false,bargeDetector:detector,resampler:{push:()=>new Int16Array([1,2])},pendingMic:[],postBarge:false,lastAssistantTurnFinished:true,modelTurnComplete:false,pendingAudio:[],inputText:'',interimInput:'',reconnectSoon:false,replyWatch:{touch:()=>{}}}
 record(r,new Float32Array([0.2]));assert.equal(r.inputEvidence.sentAt,10000)
 detector.userActive=false;now=10400
 assert.equal(canSendSideband(r),false)
 r.modelTurnComplete=true;r.hadAudio=false;r.outputText='';r.outputWithoutAudio=false;r.player.setVolume=()=>{};r.replyWatch.clear=()=>{}
 finishAudibleTurn(r);assert.equal(canSendSideband(r),false,'empty old boundary cannot release pending human turn')
 r.modelTurnComplete=true;r.hadAudio=true
 finishAudibleTurn(r);assert.equal(canSendSideband(r),true)
})

test('typed turn marks pending only after successful socket send',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const typed=source.slice(source.indexOf('  function sendText(text){'),source.indexOf('  useImperativeHandle(ref,',source.indexOf('  function sendText(text){')))
 const r={ended:false,paused:false,ready:true,introSent:true,claritySelection:false,history:[],openingHistory:[],replyWatch:{touch:()=>{}},postBarge:false}
 let succeeds=false
 const send=runInNewContext(typed+'\nsendText',{runtime:{current:r},propsRef:{current:{}},coachExplicitRecall:()=>false,retainFinalizedInput:()=>{},interrupt:()=>{},sendSocket:()=>succeeds,geminiLiveTextMessage:()=>({}),checkpoint:async()=>{},phaseChange:()=>{}})
 assert.equal(send('hello'),false);assert.notEqual(r.humanTurnPending,true)
 succeeds=true;assert.equal(send('hello'),true);assert.equal(r.humanTurnPending,true)
})

test('reconnect waits for pending human turn through an empty boundary and resumes after a completed reply',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const finish=source.slice(source.indexOf('  function finishAudibleTurn(r){'),source.indexOf('  function maybeReconnectOnGoAway(r){'))
 const reconnect=source.slice(source.indexOf('  function maybeReconnectOnGoAway(r){'),source.indexOf('  // The provider may keep the socket open',source.indexOf('  function maybeReconnectOnGoAway(r){')))
 let closed=0
 const {finishAudibleTurn,maybeReconnectOnGoAway}=runInNewContext(finish+reconnect+'\n({finishAudibleTurn,maybeReconnectOnGoAway})',{Date:{now:()=>10000},notify:()=>{},t:{reconnecting:''},phaseChange:()=>{},flushSideband:()=>{},scheduleReconnect:()=>{throw Error('unexpected schedule')},recoverStalledReply:()=>{throw Error('unexpected recovery')}})
 const r={ended:false,paused:false,reconnectSoon:true,reconnects:0,resumeHandle:'synthetic',checkpointCurrent:true,lastAssistantTurnFinished:false,humanTurnPending:true,speaking:false,modelTurnComplete:true,player:{playing:false,setVolume:()=>{}},pendingAudio:[],inputText:'',interimInput:'',bargeDetector:{userActive:false},lastHumanAudioAt:9000,socket:{readyState:1,close:()=>{closed++}},hadAudio:false,outputText:'',outputWithoutAudio:false,replyWatch:{clear:()=>{}}}
 finishAudibleTurn(r);assert.equal(closed,0);assert.equal(r.humanTurnPending,true)
 maybeReconnectOnGoAway(r);assert.equal(closed,0)
 r.modelTurnComplete=true;r.hadAudio=true
 finishAudibleTurn(r);assert.equal(r.humanTurnPending,false);assert.equal(closed,1)
})

test('Clarity release controls the actual locked setup, spoken line, follow-up policy and fixed audio together', async()=>{
 const {clarityDialogueScope}=await import('../lib/coaching/clarity-dialogue-scope.mjs')
 const {coachSessionOpeningLine}=await import('../lib/coaching/coach-opening-protocol.mjs')
 const {coachSessionOpeningAudioPath}=await import('../lib/personal-coaching/direct-coach-intro-audio.mjs')
 const {coachGreetingObjectKey}=await import('../lib/coaching/coach-greeting-mp3-store.mjs')
 for(const day of [1,2,3]){
  const courseSessionId='clarity_day_'+day
  for(const [dialogueRelease,topic,version] of [
   ['clarity-20261128-contact',false,'v8'],['clarity-20261128-topic',true,'v9'],['clarity-20261129-contact',false,'v8'],[null,true,'v9']
  ]){
   const normalized=normalizeGeminiFreeLiveStart({...start,locale:'en',courseSessionId,dialogueRelease})
   const prompt=geminiFreeLiveSetup(normalized).systemInstruction.parts[0].text
   const scope=clarityDialogueScope(courseSessionId,dialogueRelease)
   const line=coachSessionOpeningLine('mira','en','',scope)
   assert.ok(prompt.includes(line))
   assert.equal(prompt.includes('If ready, tell me your topic.'),topic)
   assert.equal(line.includes('If ready, tell me your topic.'),topic)
   assert.equal(coachSessionOpeningAudioPath('mira','en',scope),'/api/coaching/intro/en/mira?v='+version.slice(1))
   assert.equal(coachGreetingObjectKey('mira','en',version),version+'/en/mira.mp3')
  }
 }
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,courseSessionId:'clarity_day_2',dialogueRelease:'missing'}))
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,courseSessionId:'life_direction',dialogueRelease:'clarity-20261129-contact'}))
 assert.equal(coachSessionOpeningAudioPath('mira','en',{courseSessionId:'life_direction',openingPolicy:'contact-first'}),'/api/coaching/intro/en/mira?v=7')
})

test('continued Live setup receives the restored method position without the private draft',async()=>{
 const {startCoachMethodSession}=await import('../lib/coaching/method-session-transport.mjs')
 const hidden='The work example must stay in my private draft.'
 const saved=startCoachMethodSession({personaId:'mira',methodId:'grow'},{
  actor:{id:'owner',claims:{session_id:'login'}},
  recoveredDraft:{personaId:'mira',methodId:'grow',locale:'en',decision:'c'.repeat(64),turns:[
    {role:'user',content:'My goal is to plan a calmer week.'},
    {role:'user',content:'For example, yesterday I worked for ten hours. '+hidden},
  ]},
 })
 const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart({...start,locale:'en'},{methodSession:saved}))
 const instruction=setup.systemInstruction.parts[0].text
 assert.match(instruction,/Continue the restored session at grow:reality/)
 assert.match(instruction,/Still open: constraintsReviewed/)
 assert.equal(instruction.includes(hidden),false)
 assert.equal(instruction.includes(saved.recoveryDecision),false)
})


test('Merlin, Caesar and Russian Mira receive distinct sustained Live styles, without changing recorded TTS',()=>{
 for(const mode of ['coaching','therapy'])for(const id of ['merlin','mira','max','sofia','alex','harry','genie','caesar'])for(const locale of ['en','ru']){
  const voice=approvedGeminiVoice(id,locale),tts=coachVocalDelivery(id,locale,voice,mode),delivery=coachLiveVocalDelivery(id,locale,voice,mode)
  assert.ok(!tts.includes(MERLIN_EN_LIVE_DELIVERY));assert.ok(!tts.includes(MERLIN_RU_LIVE_DELIVERY))
  if(id==='merlin'&&locale==='en'){
   assert.ok(delivery.includes(MERLIN_EN_LIVE_DELIVERY));if(mode==='coaching'){assert.match(delivery,/75–85 words per minute/);assert.match(delivery,/1.5–2.5 seconds/)}else assert.match(delivery,/hh-coach-therapy-voice-20261212-v2/)
  }else if(id==='merlin'&&locale==='ru'){
   assert.ok(delivery.includes(MERLIN_RU_LIVE_DELIVERY));if(mode==='coaching'){assert.match(delivery,/70–80 words per minute/);assert.match(delivery,/1.5–2.5 seconds/)}else assert.match(delivery,/hh-coach-therapy-voice-20261212-v2/)
  }else if(id==='caesar'){
   assert.ok(!tts.includes(CAESAR_LIVE_VOCAL_CONTINUITY))
   assert.match(delivery,mode==='therapy'?/hh-coach-therapy-voice-20261212-v2/:locale==='ru'?/80–95 words per minute/:/75–85 words per minute/);assert.ok(delivery.includes(CAESAR_LIVE_VOCAL_CONTINUITY))
   assert.match(delivery,/low-register resonant baritone/);assert.match(delivery,/after reconnecting/)
  }else if(id==='mira'&&locale==='ru'){
   assert.match(delivery,/VOICE DELIVERY PROFILE/);assert.ok(delivery.includes(MIRA_RU_LIVE_DELIVERY))
  }else assert.match(delivery,/VOICE DELIVERY PROFILE/)
  assert.match(delivery,/PRESENTATION VOICE CONTINUITY/)
  assert.ok(!tts.includes(MIRA_RU_LIVE_DELIVERY))
  if(id!=='mira'||locale!=='ru')assert.ok(!delivery.includes(MIRA_RU_LIVE_DELIVERY))
  if(id!=='caesar')assert.ok(!delivery.includes(CAESAR_LIVE_VOCAL_CONTINUITY))
 }
 const ruSetup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart({...start,personaId:'merlin',locale:'ru',voiceName:'Gacrux'}))
 assert.equal(ruSetup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Algieba')
 assert.ok(ruSetup.systemInstruction.parts[0].text.includes(MERLIN_RU_LIVE_DELIVERY))
 const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart({...start,personaId:'merlin',locale:'en',voiceName:'Gacrux'}))
 assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Algenib')
 assert.ok(setup.systemInstruction.parts[0].text.includes(MERLIN_EN_LIVE_DELIVERY))
 assert.match(load('lib/coaching/anti-stress-free-native.mjs'),/coachLiveVocalDelivery\(personaId,locale,voice,mode,selection\.voiceDeliveryProfile,\{voicePreferences:selection\.voicePreferences\}\)/)
 for(const path of ['components/anti-stress-native-rehearsal.jsx','components/my-coach-gemini-live.jsx'])assert.match(load(path),/new GeminiLivePcmPlayer\([^,]+,\{\s*personaId:r\.personaId,locale:r\.locale,/)
 assert.match(load('lib/coaching/gemini-coach-tts.mjs'),/style:coachVocalDelivery\(/)
})

test('English Merlin Live boosts quiet PCM, limits peaks and schedules the same echo reference without speeding up',()=>{
 const pcm=new Uint8Array(960),view=new DataView(pcm.buffer)
 const levels=[0,3277,-3277,30000,-30000]
 for(let i=0;i<480;i++)view.setInt16(i*2,levels[i%levels.length],true)
 const encoded=bytesToBase64(pcm),raw=base64ToPcmFloats(encoded)
 for(const [personaId,locale,boost] of [['merlin','en',true],['mira','en',false],['mira','ru',false],[undefined,undefined,false]]){
  let scheduled,reference,buffer,rate,started
  const gain={value:1}
  const ctx={state:'running',currentTime:0,destination:{},createGain:()=>({gain,connect(){}}),
   createBuffer:(_ch,n,hz)=>{rate=hz;buffer=new Float32Array(n);return {duration:n/hz,getChannelData:()=>buffer}},
   createBufferSource:()=>({connect(){},disconnect(){},start(t){started=t},stop(){}})}
  const player=new GeminiLivePcmPlayer(ctx,{personaId,locale,onScheduledPcm:s=>{scheduled=s.slice()}})
  player.reference.schedule=(s,t,hz)=>{reference=s.slice();assert.equal(t,started);assert.equal(hz,24000)}
  assert.equal(player.append(encoded),true);assert.equal(rate,24000);assert.equal(buffer.length,raw.length)
  assert.deepEqual(buffer,scheduled);assert.deepEqual(buffer,reference)
  if(boost){assert.equal(buffer[0],0);assert.ok(Math.abs(buffer[1]-raw[1]*3)<1e-6);assert.ok(Math.abs(buffer[2]-raw[2]*3)<1e-6);assert.ok(Math.abs(buffer[3])<.95);assert.ok(Math.abs(buffer[4])<.95)}
  else if(personaId==='mira'){assert.ok(buffer.every(x=>Number.isFinite(x)&&Math.abs(x)<.98));assert.equal(buffer[0],0)}
  else assert.deepEqual(buffer,raw)
  player.setMuted(true);assert.equal(gain.value,0);player.setMuted(false);assert.equal(gain.value,1);player.setVolume(.4);assert.equal(gain.value,.4);player.stop();assert.equal(gain.value,1)
 }
})


test('Russian Merlin alone slows scheduled PCM by 8%, preserves packet continuity and echo/avatar timing',()=>{
 const pcm=new Uint8Array(960),view=new DataView(pcm.buffer)
 for(let i=0;i<480;i++)view.setInt16(i*2,Math.round(20000*Math.sin(i/12)),true)
 const raw=base64ToPcmFloats(bytesToBase64(pcm)),encoded=bytesToBase64(pcm)
 let buffers=[],mirror=[],echo=[]
 const ctx={state:'running',currentTime:0,destination:{},createGain:()=>({gain:{value:1},connect(){}}),
  createBuffer:(_ch,n,hz)=>{assert.equal(hz,24000);const b=new Float32Array(n);buffers.push(b);return {duration:n/hz,getChannelData:()=>b}},
  createBufferSource:()=>({connect(){},disconnect(){},start(){},stop(){}})}
 const player=new GeminiLivePcmPlayer(ctx,{personaId:'merlin',locale:'ru',onScheduledPcm:(s,t)=>mirror.push({s:s.slice(),t})})
 player.reference.schedule=(s,t,hz)=>{assert.equal(hz,24000);echo.push({s:s.slice(),t})}
 assert.equal(player.append(encoded),true);assert.equal(player.append(encoded),true)
 assert.equal(buffers.reduce((n,b)=>n+b.length,0),Math.ceil(raw.length*2*25/23))
 assert.ok(Math.abs(mirror[1].t-mirror[0].t-buffers[0].length/24000)<1e-9)
 assert.deepEqual(mirror,echo);assert.deepEqual(buffers,mirror.map(x=>x.s))
 const first=buffers[0].slice();assert.ok(first.every(x=>Number.isFinite(x)&&Math.abs(x)<=1))
 player.stop();buffers=[];mirror=[];echo=[]
 assert.equal(player.append(encoded),true);assert.deepEqual(buffers[0],first,'interruption resets pace state')
})


test('Director addresses invalid protocol answers to the same registered field, once, without leaking the reply',async()=>{
 const {selectCourseFieldRepair,courseFieldRepairCue}=await import('../lib/coaching/coach-field-repair.mjs')
 const {checkpointClarification,checkpointConfirmation}=await import('../lib/coaching/coach-course-question-binding.mjs')
 const {protocolFieldNeedsDetail}=await import('../lib/coaching/coach-dialogue-clarification.mjs')
 for(const [locale,question,other,answer,good,deny] of [
  ['ru','Какого результата вы хотите?','Что вам мешает?','нормально','Хочу открыть студию','Нет'],
  ['en','What outcome do you want?','What is in your way?','fine','I want to open a studio','No'],
  ['es','¿Qué resultado quieres?','¿Qué te impide avanzar?','bien','Quiero abrir un estudio','No']]){
  const fields=[{id:'goal',kind:'text',scenarioVersion:'test',question},{id:'obstacle',kind:'text',scenarioVersion:'test',question:other}]
  const args={fields,locale,turns:[{role:'assistant',content:question}],message:answer}
  const first=selectCourseFieldRepair(args)
  assert.equal(first.fieldId,'goal');assert.equal(first.reason,'insufficient');assert.equal(first.action,'clarify')
  assert.ok(first.guidance.includes(checkpointClarification(fields[0],locale)))
  assert.ok(!first.guidance.includes(other));assert.ok(first.guidance.length<=620)
  assert.equal(selectCourseFieldRepair({...args,message:good}),null)
  assert.equal(protocolFieldNeedsDetail('wellbeing',answer),false)
  const second=selectCourseFieldRepair({...args,turns:[...args.turns,{role:'user',content:answer},{role:'assistant',content:checkpointClarification(fields[0],locale)}]})
  assert.equal(second.action,'leave_open')
  const ignored=selectCourseFieldRepair({...args,turns:[...args.turns,{role:'user',content:answer},{role:'assistant',content:question}]})
  assert.equal(ignored.action,'leave_open')
  const echo=selectCourseFieldRepair({...args,message:deny,conversationAct:'negation',turns:[...args.turns,{role:'user',content:good},{role:'assistant',content:checkpointConfirmation(question,good,locale)}]})
  assert.equal(echo.reason,'correction');assert.equal(echo.fieldId,'goal');assert.ok(!echo.guidance.includes(good))
  assert.equal(selectCourseFieldRepair({...args,isEligible:()=>false}),null)
  assert.equal(selectCourseFieldRepair({...args,turns:[{role:'assistant',content:question,interrupted:true}]}),null)
  assert.equal(selectCourseFieldRepair({...args,conversationAct:'topic_shift'}),null)
  assert.equal(selectCourseFieldRepair({...args,message:locale==='ru'?'Стоп':locale==='en'?'Stop':'Detente'}),null)
  assert.equal(selectCourseFieldRepair({...args,fields:[{...fields[0],kind:'consent'}]}),null)
 }
 const field={id:'goal',scenarioVersion:'test',question:'x'.repeat(900)}
 const long=courseFieldRepairCue(field,'en','recognition')
 assert.ok(long.guidance.length<=620);assert.ok(long.guidance.endsWith('Respect refusal and safety.'))
})

test('invalid numeric field remains open in trusted protocol gate with a reason for the Director',async()=>{
 const {createCoachProtocolGate,transitionCoachProtocolGate,coachProtocolGateNext}=await import('../lib/coaching/coach-protocol-validation-gate.mjs')
 let state=createCoachProtocolGate({sessionId:'session',courseSessionId:'course',fields:[{id:'rating',kind:'rating',min:0,max:10},{id:'goal',kind:'text'}]})
 let n=0
 const go=(type,extra)=>state=transitionCoachProtocolGate(state,{type,id:'e'+(++n),sessionId:'session',courseSessionId:'course',coachId:'mira',fieldId:'rating',expectedRevision:state.revision,...extra})
 go('issue',{questionId:'q1'});go('delivery',{questionId:'q1',deliveryId:'d1',final:true})
 go('answer',{questionId:'q1',deliveryId:'d1',turnId:'t1',text:'11',final:true})
 assert.deepEqual(coachProtocolGateNext(state),{fieldId:'rating',phase:'clarify'})
 assert.equal(state.pending.repairReason,'format');assert.equal(state.pending.candidate,null);assert.deepEqual(state.accepted,{})
 go('issue',{questionId:'q2'});go('delivery',{questionId:'q2',deliveryId:'d2',final:true})
 go('answer',{questionId:'q2',deliveryId:'d2',turnId:'t2',text:'4',final:true})
 assert.equal(state.pending.phase,'awaiting_save');assert.equal(state.pending.candidate.value,4)
})

test('Live Director uses a complete field-specific cue ahead of ordinary method and personality guidance',()=>{
 const source=readFileSync(new URL('../lib/coaching/gemini-live-free.mjs',import.meta.url),'utf8')
 assert.ok(source.includes('const fieldRepair=profile?null:geminiLiveCourseFieldRepair(parsed.input,opening,directive)'))
 assert.ok(source.indexOf('if(fieldRepair)return {...checkpoint,guidance:fieldRepair.guidance}')<source.indexOf('// Optional fixed editorial cue only after the opening.'))
 const native=readFileSync(new URL('../lib/coaching/relax-chat-preferences.mjs',import.meta.url),'utf8')
 assert.ok(native.includes('correction=protocolFieldRepairReason({text:turn.text,rejected:turn.rejected===true,formatMismatch:true,neutralChoice:true})'))
 assert.ok(native.includes("' Field: '+field.id+'. Repair reason: '+reason"))
})


test('neutral choice repair preserves conversational reasons instead of treating vague speech as a numerical format failure',async()=>{
 const {protocolFieldRepairReason,dialogueRepairPrefix}=await import('../lib/coaching/coach-dialogue-clarification.mjs')
 for(const [locale,cases] of [
  ['ru',[['не расслышал','repeat'],['сложно сказать','uncertain'],['как обычно','vague'],['тишина или спокойствие','multiple'],['нет, не так','correction'],['???','recognition'],['другое','other']]],
  ['en',[["I didn't hear",'repeat'],['hard to say','uncertain'],['as usual','vague'],['quiet or calm','multiple'],["that's not what i meant",'correction'],['???','recognition'],['something else','other']]],
  ['es',[['otra vez','repeat'],['no sé','uncertain'],['más o menos','vague'],['calma o silencio','multiple'],['no, no es eso','correction'],['???','recognition'],['algo diferente','other']]]]){
  for(const [text,reason] of cases){
   assert.equal(protocolFieldRepairReason({text,formatMismatch:true,neutralChoice:true}),reason)
   assert.ok(dialogueRepairPrefix(reason,locale))
  }
 }
 assert.equal(protocolFieldRepairReason({text:'11',formatMismatch:true}),'format')
 assert.equal(protocolFieldRepairReason({text:'как обычно',incomplete:true}),'insufficient')
 assert.equal(protocolFieldRepairReason({text:'Да',rejected:true,formatMismatch:true,neutralChoice:true}),'recognition')
})


test('shared protocol validation differentiates text, exact choices, ratings, consent and review',async()=>{
 const {validateCoachProtocolFieldAnswer:v}=await import('../lib/coaching/coach-protocol-validation-gate.mjs')
 for(const [yes,no,number,unknown,good] of [['Да','Нет','четыре','не знаю','Хочу открыть студию'],['Yes','No','four','not sure','I want to open a studio'],['Sí','No','cuatro','no sé','Quiero abrir un estudio']]){
  const text={id:'goal',kind:'text'},rating={id:'rating',kind:'rating',min:0,max:10},choice={id:'anchor',kind:'choice',options:['floor','chair']},consent={id:'permission',kind:'consent'},review={id:'review',kind:'review'}
  assert.equal(v(text,good).status,'candidate');assert.equal(v(text,yes).status,'repair')
  assert.equal(v(rating,number).value,4);assert.equal(v(rating,'11').reason,'format');assert.equal(v(rating,'4 or 5').status,'repair')
  assert.equal(v(choice,'floor').value,'floor');assert.equal(v(choice,'unknown').reason,'format')
  assert.equal(v(consent,yes).value,'accepted');assert.equal(v(consent,no).value,'declined');assert.equal(v(consent,unknown).status,'repair')
  assert.equal(v(consent,yes,{recognitionUncertain:true}).reason,'recognition')
  assert.equal(v(review,yes).status,'confirmed');assert.equal(v(text,no,{confirmation:true}).reason,'correction')
  assert.equal(v(text,good,{relevance:'mismatch'}).reason,'mismatch')
 }
})


test('shared Live output compensates quiet speech without clipping, silence pumping, packet-dependent gain or changing pitch',async()=>{
 const {CoachLiveOutputLevel,usesCoachLiveOutput,levelCoachLivePcm16}=await import('../lib/coaching/coach-live-output.mjs')
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const locale of ['ru','en'])assert.equal(usesCoachLiveOutput(id,locale),true)
 for(const [id,locale] of [['lea','ru'],['mira','es'],[undefined,undefined]])assert.equal(usesCoachLiveOutput(id,locale),false)
 const input=Float32Array.from({length:24000},(_,i)=>.035*Math.sin(i/10))
 const whole=new CoachLiveOutputLevel().push(input.slice()),split=input.slice(),state=new CoachLiveOutputLevel()
 for(let i=0;i<split.length;i+=137)state.push(split.subarray(i,i+137))
 assert.deepEqual(whole,split);assert.ok(Math.max(...whole)>.08);assert.ok(Math.max(...whole)<=.10501)
 assert.ok(whole.every((x,i)=>Math.sign(x)===Math.sign(input[i])))
 const loud=Float32Array.from({length:24000},(_,i)=>.95*Math.sin(i/10));state.push(loud);assert.ok(loud.every(x=>Math.abs(x)<.98))
 const silence=new Float32Array(24000);state.push(silence);assert.ok(silence.every(x=>x===0))
 state.reset();assert.deepEqual(state.push(input.slice()),whole)
 const bytes=new Uint8Array(960),view=new DataView(bytes.buffer);for(let i=0;i<480;i++)view.setInt16(i*2,Math.round(1000*Math.sin(i/10)),true)
 const processed=levelCoachLivePcm16(bytes,'mira','ru');assert.equal(processed.length,bytes.length);assert.notDeepEqual(processed,bytes);assert.equal(levelCoachLivePcm16(bytes,'mira','es'),bytes)
})

test('Gemini voice checkpoint retains whole corrective guidance under a tight budget',()=>{
 const review={signal:'red',codes:['question_overload','possible_repeated_question']}
 for(let remaining=0;remaining<=620;remaining++){
  const base='X'.repeat(620-remaining)
  const result=appendScenarioDriftGuidance(base,review)
  assert.ok(result.startsWith(base))
  assert.ok(result.length<=620)
  if(remaining>=' One question at most.'.length)assert.notEqual(result,base)
 }
 const required='X'.repeat(595)
 const result=appendScenarioDriftGuidance(required,review)
 assert.equal(result,required+' One question at most.')
 assert.equal(appendScenarioDriftGuidance(required,{signal:'unknown',codes:['question_overload']}),required)
})
test('interrupted, private or unfinished pairs never become voice drift signals',()=>{
 const u={role:'user',content:'I would like to discuss my project'}
 const a={role:'assistant',content:'What matters? What holds you back?'}
 const review=turns=>inspectScenarioDrift({turns,conversationAct:'substantive_reply',previousAct:'substantive_reply'})
 assert.ok(review([u,a]).codes.includes('question_overload'))
 for(const flag of ['interrupted','unanswered','requestedSavedContext','privateGreetingPrefix','rejected']){
  assert.equal(review([{...u,[flag]:true},a]).signal,'unknown')
  assert.equal(review([u,{...a,[flag]:true}]).signal,'unknown')
 }
 assert.equal(review([u,{...a,final:false}]).signal,'unknown')
 const older={role:'assistant',content:'What matters?',requestedSavedContext:true}
 const latest={role:'assistant',content:'What matters?'}
 assert.equal(review([older,u,latest]).codes.includes('possible_repeated_question'),false)
})

import {buildCoachBackgroundAccent,readCoachBackgroundAccent,nativeBackgroundAccent,miniBackgroundAccent} from '../lib/coaching/coach-background-director.mjs'
test('background Director is silent on ordinary turns and sends only compact significant accents',()=>{
 for(const signal of ['green','unknown','yellow'])assert.equal(buildCoachBackgroundAccent({drift:{signal}}),null)
 assert.equal(buildCoachBackgroundAccent({directive:{},terminal:true,drift:{signal:'red'}}),null)
 const red=buildCoachBackgroundAccent({drift:{signal:'red',codes:['possible_repeated_question'],persistentRepeat:true}})
 assert.match(red,/Avoid repeating/)
 assert.equal(readCoachBackgroundAccent({guidance:'OLD DIRECTOR SCRIPT'}),null)
 assert.equal(readCoachBackgroundAccent({backgroundAccent:red}),red)
 assert.equal(readCoachBackgroundAccent({backgroundAccent:'x'.repeat(281)}),null)
 assert.match(buildCoachBackgroundAccent({directive:{noQuestions:true,noAdvice:true}}),/No questions until invited/)
 assert.match(buildCoachBackgroundAccent({fieldRepair:{fieldId:'goal',action:'leave_open',guidance:'PRIVATE_ANSWER'}}),/Leave unresolved field goal/)
 assert.equal(buildCoachBackgroundAccent({fieldRepair:{fieldId:'private text',action:'clarify'}}),null)
 const cue=text=>({realtimeInput:{text}})
 assert.match(nativeBackgroundAccent(cue('[APPLICATION RELAX ORDER] Field: opening_preference. Repair reason: recognition.')).text,/Check what was heard/)
 for(const reason of ['recognition','repeat','uncertain','vague','multiple','correction','question','other','mismatch','format','insufficient','out_of_order','variant_declined']){
  const accent=nativeBackgroundAccent(cue('[APPLICATION NATIVE RESUME ORDER] Field: goal. Repair reason: '+reason+'. PRIVATE_ANSWER'))
  assert.match(accent.text,/Unresolved protocol field goal/)
  assert.match(accent.text,/same published point once/)
  assert.ok(!accent.text.includes('PRIVATE_ANSWER'))
 }
 assert.equal(nativeBackgroundAccent(cue('[APPLICATION RELAX ORDER] Field: goal. Repair reason: stop.')),null)
 assert.equal(nativeBackgroundAccent(cue('[APPLICATION RELAX ORDER] Field: goal. Repair reason: unknown.')),null)
 assert.equal(nativeBackgroundAccent(cue('client says Field: goal. Repair reason: recognition.')),null)
 assert.equal(buildCoachBackgroundAccent({fieldRepair:{fieldId:'goal',action:'clarify',reason:'stop'}}),null)
 assert.match(buildCoachBackgroundAccent({fieldRepair:{fieldId:'goal',action:'clarify',reason:'insufficient'}}),/missing detail/)
 assert.match(miniBackgroundAccent('FIELD_REPAIR goal (mismatch).').text,/same topic/)
 assert.match(nativeBackgroundAccent(cue('[APPLICATION RELAX ORDER] Field: practice_permission. Repair reason: recognition.')).text,/No inferred permission/)
 const declined=nativeBackgroundAccent(cue('[APPLICATION RELAX ORDER — NOT HUMAN SPEECH OR CONSENT] Field: neutral_anchor. Repair reason: variant_declined. PRIVATE_ANSWER'))
 assert.equal(declined.fieldId,'neutral_anchor')
 assert.ok(declined.text.length<=280)
 assert.match(declined.text,/do not repeat or defend it/)
 assert.match(declined.text,/different explicit neutral choice once if welcome/)
 assert.match(declined.text,/Yes alone is not a choice/)
 assert.match(declined.text,/never infer permission or begin practice/)
 assert.ok(!declined.text.includes('PRIVATE_ANSWER'))
 assert.match(buildCoachBackgroundAccent({directive:{noQuestions:true},fieldRepair:{fieldId:'goal',action:'clarify',reason:'insufficient'}}),/^No questions until invited\.$/)
 assert.match(nativeBackgroundAccent(cue('[APPLICATION NATIVE RESUME ORDER] Field: goal. Repair reason: out_of_order.')).text,/Unresolved protocol field goal/)
 assert.deepEqual(nativeBackgroundAccent(cue('[APPLICATION PROTOCOL REVIEW — NOT HUMAN SPEECH OR CONSENT] The client explicitly requests a review')), {explicitReview:true})
})

test('gated Mini relay omits ordinary steering but retains separate practice permission',()=>{
 const mini=(action,extra={})=>'Mini180 application cue, not a human utterance or consent: '+JSON.stringify({action,stage:'ground',...extra})
 assert.equal(miniBackgroundAccent(mini('listen-and-reflect')),null)
 assert.equal(miniBackgroundAccent(mini('gentle-integration')),null)
 assert.equal(miniBackgroundAccent(mini('guide-one-cue-and-wait',{instruction:'Approved cue'})).text,mini('guide-one-cue-and-wait',{instruction:'Approved cue'}))
 assert.match(miniBackgroundAccent(mini('guide-one-cue-and-wait'),{recognitionFailed:true}).text,/Do not infer an answer or permission/)
 assert.equal(miniBackgroundAccent(mini('invite-practice-consent')).key,'invite-practice-consent:ground')
})

test('native practice and private relay accents preserve safety assessment and do not synthesize a new turn',()=>{
 const mini='Mini180 application cue, not a human utterance or consent: '+JSON.stringify({action:'assess-safety',stage:'ground'})
 assert.equal(miniBackgroundAccent(mini).text,mini)
 const native=load('components/anti-stress-native-rehearsal.jsx')
 assert.match(native,/geminiLiveDirectorMessage\(accent\.text\)/)
 assert.match(native,/requiredCorrection=\(r\.turnDirector\|\|accent\?\.explicitReview\)\?correction:null/)
 const relay=load('lib/coaching/clarity-trusted-live-connection.mjs')
 assert.match(relay,/safeBoundary&&geminiLiveAudioRms/)
})


import {antiStressNativeSetup as roadmapNativeSetup} from '../lib/coaching/anti-stress-free-native.mjs'
import {nativeRuntimeScenarioSpec as roadmapNativeSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {NATIVE_ATTUNED_CLARITY_EDITION as roadmapAttunedEdition} from '../lib/coaching/native-attuned-clarity.mjs'
import {attunedCoachingInstruction as roadmapAttunedInstruction} from '../lib/coaching/coach-attuned-session-20261205.mjs'

test('native Clarity follows the selected registered course instead of generic topic discovery',()=>{
 for(const locale of ['ru','en']) for(const courseSessionId of ['clarity_day_1','clarity_day_2','clarity_day_3']) for(const dialogueEdition of [null,roadmapAttunedEdition]){
  const personaId='max'
  const selection={personaId,locale,courseSessionId,...(dialogueEdition?{dialogueEdition}:{})}
  const spec=roadmapNativeSpec('clarity',courseSessionId,locale,{personaId,compactExpress:true,dialogueEdition})
  const prompt=roadmapNativeSetup(selection,'clarity').systemInstruction.parts[0].text
  assert.ok(prompt.includes(spec.stages.map(stage=>stage.label).join(' → ')))
  for(const field of spec.fields)assert.ok(prompt.includes(field.question),field.id)
  assert.match(prompt,/Never ask for names, identity, personal circumstances/)
  if(dialogueEdition){
   assert.match(prompt,/do not ask any exact sample question until separate work permission is affirmatively answered/)
   assert.match(prompt,/Cover the registered stage objectives in order/)
   assert.doesNotMatch(prompt,/Only after work permission, invite the topic:/)
  }else assert.match(prompt,/Follow the authored stages in order/)
 }
 for(const locale of ['ru','en','es'])assert.match(roadmapAttunedInstruction('max',locale,'nonpersonal'),/Only after work permission, invite the topic:/)
})

import {createNativeRehearsalCapture as modeCapture,nativeRehearsalStageRail as modeStageRail} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {COACHING_STAGE_COVERAGE_RULE,RELAX_DIALOGUE_PRIORITY_RULE} from '../lib/coaching/coach-dialogue-mode.mjs'

test('trusted Relax setup retains its dialogue priority and fixed session language together',async()=>{
 const {normalizeGeminiAntiStressLiveStart}=await import('../lib/coaching/gemini-live-free.mjs')
 const {coachLiveSessionLanguageInstruction}=await import('../lib/coaching/coach-live-prompt.mjs')
 for(const locale of ['en','ru','es']){
  const input=normalizeGeminiAntiStressLiveStart({...start,locale,trainingUseConsent:false,courseSessionId:'anti_stress_ground'})
  const prompt=geminiFreeLiveSetup(input,{trustedTherapy:true}).systemInstruction.parts[0].text
  assert.ok(prompt.includes(RELAX_DIALOGUE_PRIORITY_RULE),locale+' retains Relax priority')
  assert.ok(prompt.includes(coachLiveSessionLanguageInstruction(locale)),locale+' retains immutable language')
  assert.ok(!prompt.includes(COACHING_STAGE_COVERAGE_RULE),locale+' does not force the coaching checklist')
  assert.match(prompt,/Wait for the client to explicitly confirm or correct/)
  assert.match(prompt,/Safety and refusal override/)
 }
})

test('admitted native Relax and Coaching use distinct dialogue priorities',()=>{
 for(const locale of ['ru','en']){
  const coach=roadmapNativeSetup({personaId:'max',locale,courseSessionId:'clarity_day_1'},'clarity').systemInstruction.parts[0].text
  const relax=roadmapNativeSetup({personaId:'max',locale,courseSessionId:'anti_stress_mini'},'anti-stress').systemInstruction.parts[0].text
  assert.ok(coach.includes(COACHING_STAGE_COVERAGE_RULE));assert.ok(!coach.includes(RELAX_DIALOGUE_PRIORITY_RULE))
  assert.ok(relax.includes(RELAX_DIALOGUE_PRIORITY_RULE));assert.ok(!relax.includes(COACHING_STAGE_COVERAGE_RULE))
 }
})

function modeCoverageFixture(){
 return {program:'clarity',courseSessionId:'clarity_day_1',locale:'en',version:'mode-stage-coverage-fixture',resumeCoachId:'max',
  stages:[{id:'contact',label:'Contact'},{id:'explore',label:'Explore'},{id:'integrate',label:'Integrate'}],
  fields:[{id:'point_a',stage:'explore',label:'A',kind:'text',question:'What is useful in the example?'},
   {id:'point_b',stage:'explore',label:'B',kind:'text',question:'What makes that useful?'},
   {id:'point_c',stage:'integrate',label:'C',kind:'text',question:'What is a possible conclusion?'}]}
}
test('native Coaching stage rail keeps earlier gaps open and respects explicit skips',()=>{
 const spec=modeCoverageFixture(),shot={...spec,rows:[{fieldId:'point_c',status:'candidate'}]}
 const blocked=modeStageRail(spec,shot,'integrate')
 assert.equal(blocked.position,2);assert.equal(blocked.observedPosition,3);assert.equal(blocked.blockedByProtocol,true)
 assert.equal(blocked.rows[2].recorded,1);assert.equal(blocked.rows[2].confirmed,0)
 const ready={...shot,rows:[...shot.rows,{fieldId:'point_a',status:'candidate'},{fieldId:'point_b',status:'skipped'}]}
 const advanced=modeStageRail(spec,ready,'integrate')
 assert.equal(advanced.position,3);assert.equal(advanced.blockedByProtocol,undefined)
 assert.equal(advanced.rows[1].skipped,1);assert.equal(advanced.rows[1].confirmed,0)
 const relax={...spec,program:'anti-stress',courseSessionId:'anti_stress_ground'}
 assert.equal(modeStageRail(relax,{...shot,program:relax.program,courseSessionId:relax.courseSessionId},'integrate').position,3)
})
test('native Coaching detects a cross-stage gap without discarding a bound late draft',()=>{
 const spec=modeCoverageFixture(),capture=modeCapture('mode-test',spec);let time=0
 const ask=field=>capture.observe({outputTranscription:{text:spec.fields[field].question},turnComplete:true},++time)
 const answer=text=>capture.observe({inputTranscription:{text,finished:true},turnComplete:true},++time)
 ask(2);assert.equal(capture.checkpointCursor(),'f0')
 answer('A useful conclusion is to consider a realistic option.')
 assert.equal(capture.snapshot().rows[0].fieldId,'point_c');assert.equal(capture.snapshot().rows[0].status,'candidate')
 assert.equal(capture.checkpointCursor(),'f0');assert.equal(capture.stageId(),'explore')
 const accent=nativeBackgroundAccent(capture.nextCorrection())
 assert.equal(accent.fieldId,'point_a');assert.ok(!accent.explicitReview)
 ask(0);answer('A concrete example is useful.');assert.equal(capture.checkpointCursor(),'f1')
 ask(1);answer('Skip this question');assert.equal(capture.checkpointCursor(),'complete')
 assert.equal(capture.snapshot().rows.find(row=>row.fieldId==='point_b').status,'skipped');assert.equal(capture.snapshot().rows.length,3)
})
test('native Coaching does not promote an uncertain late answer or overwrite a resolved answer',()=>{
 const spec=modeCoverageFixture(),capture=modeCapture('mode-test-2',spec);let time=0
 const ask=field=>capture.observe({outputTranscription:{text:spec.fields[field].question},turnComplete:true},++time)
 const answer=text=>capture.observe({inputTranscription:{text,finished:true},turnComplete:true},++time)
 ask(2);answer('Maybe');assert.equal(capture.snapshot().rows.length,0);assert.equal(capture.checkpointCursor(),'f0')
 ask(0);answer('A concrete example is useful.')
 const before=capture.snapshot().rows.find(row=>row.fieldId==='point_a').value
 ask(0);answer('A different example would be useful.')
 assert.equal(capture.snapshot().rows.find(row=>row.fieldId==='point_a').value,before);assert.equal(capture.checkpointCursor(),'f1')
})


test('saved Voice Studio snapshot reaches locked Gemini direct token and scheduled audio',async()=>{
 const input=normalizeGeminiFreeLiveStart(start),voicePreferences={warmth:9,energy:2,pace:10,expression:8,volume:10}
 const selected={...input,policy:{...input.policy,voicePreferences}}
 const standard=geminiFreeLiveSetup(input),adjusted=geminiFreeLiveSetup(selected)
 assert.deepEqual(adjusted.speechConfig,standard.speechConfig)
 assert.match(adjusted.systemInstruction.parts[0].text,/ACCOUNT VOICE DELIVERY.*warmly supportive.*calmer grounded.*varied natural/)
 const token=await issueGeminiFreeLiveToken(geminiFreeLiveConfig(free),selected,{
  now:1795100000000,fetcher:async(_url,options)=>{
   const setup=JSON.parse(options.body).bidiGenerateContentSetup
   assert.match(setup.systemInstruction.parts[0].text,/ACCOUNT VOICE DELIVERY/)
   assert.equal(setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Erinome')
   return {ok:true,status:200,json:async()=>({name:'auth_tokens/synthetic-voice-studio'})}
  }
 })
 assert.deepEqual(token.voicePreferences,voicePreferences)
 const baseline=coachLiveVocalDelivery('mira','ru','Erinome','coaching')
 const tuned=coachLiveVocalDelivery('mira','ru','Erinome','coaching',null,{voicePreferences})
 const pace=text=>text.match(/Aim for (\d+)–(\d+) words per minute/).slice(1).map(Number)
 assert.deepEqual(pace(tuned),pace(baseline).map(n=>Math.round(n*1.2)))
 assert.match(load('components/my-coach-gemini-live.jsx'),/if\(!resume\)r\.player\?\.setVoicePreferences\(token\.voicePreferences\)/)
 assert.match(load('components/anti-stress-native-rehearsal.jsx'),/r\.player\?\.setVoicePreferences\(token\.voicePreferences\)/)
 assert.throws(()=>normalizeGeminiFreeLiveStart({...start,voicePreferences}),/REQUEST_INVALID/)
 const pcm=new Uint8Array(960),view=new DataView(pcm.buffer)
 for(let i=0;i<480;i++)view.setInt16(i*2,i%4===0?0:i%2===0?-3277:3277,true)
 const encoded=bytesToBase64(pcm)
 const run=volume=>{
  let buffer,mirror,echo
  const ctx={state:'running',currentTime:0,destination:{},
   createGain:()=>({gain:{value:1},connect(){}}),
   createBuffer:(_ch,n,hz)=>{assert.equal(hz,24000);buffer=new Float32Array(n);return {duration:n/hz,getChannelData:()=>buffer}},
   createBufferSource:()=>({connect(){},disconnect(){},start(){},stop(){}})}
  const player=new GeminiLivePcmPlayer(ctx,{onScheduledPcm:s=>{mirror=s.slice()}})
  player.reference.schedule=s=>{echo=s.slice()}
  player.setVoicePreferences({volume})
  assert.equal(player.append(encoded),true)
  assert.deepEqual(buffer,mirror);assert.deepEqual(buffer,echo)
  assert.equal(buffer.length,480);assert.equal(buffer[0],0)
  return buffer
 }
 const quiet=run(0),neutral=run(5),loud=run(10)
 assert.ok(Math.abs(quiet[1])<Math.abs(neutral[1])&&Math.abs(neutral[1])<Math.abs(loud[1]))
 assert.ok(Math.abs(loud[1]/neutral[1]-10**(6/20))<1e-5)
})

test('registered attuned course uses only its authored closing and does not repeat resolved reflection',async()=>{
 const {attunedCoachingScenario,ATTUNED_COACHING_IDS}=await import('../lib/coaching/coach-attuned-session-20261205.mjs')
 for(const personaId of ATTUNED_COACHING_IDS) for(const locale of ['ru','en','es']){
  const publicScenario=attunedCoachingScenario(personaId,locale,'nonpersonal')
  const registered=roadmapAttunedInstruction(personaId,locale,'nonpersonal',{registeredCourse:true})
  const ordinary=roadmapAttunedInstruction(personaId,locale,'nonpersonal')
  const personal=roadmapAttunedInstruction(personaId,locale,'authorized-personal')
  assert.ok(!registered.includes(publicScenario.closing),personaId+' '+locale+' has no extra reflection')
  assert.match(registered,/REGISTERED COURSE CLOSING:/)
  assert.match(registered,/at most once after a substantive answer or explicit skip/)
  assert.match(registered,/next unresolved authored question, including any eligible post-session measurement/)
  assert.match(registered,/Do not invent an unasked measure, baseline, score/)
  assert.match(registered,/NONPERSONAL ONLY:/)
  assert.ok(ordinary.includes(publicScenario.closing))
  assert.match(ordinary,/Ask once;/)
  assert.match(personal,/AUTHORIZED PERSONAL ONLY:/)
  assert.match(personal,/Ask once;/)
 }
})
