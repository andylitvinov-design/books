import test from 'node:test'
import './coach-audio-profiles.test.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHmac} from 'node:crypto'
import {createClarityRun,advanceClarityRun,clarityRunCredentialWindow} from '../lib/coaching/clarity-course-runs.mjs'
import {GEMINI_FREE_LIVE_MODEL,GEMINI_FREE_LIVE_MAX_SECONDS,geminiFreeLiveConfig,
 normalizeGeminiFreeLiveStart,geminiFreeLiveSetup,issueGeminiFreeLiveToken,
 geminiFreeLiveCheckpoint} from '../lib/coaching/gemini-live-free.mjs'
import {GEMINI_LIVE_WEBSOCKET,GEMINI_LIVE_INPUT_RATE,GEMINI_LIVE_OUTPUT_RATE,
 GeminiLivePcmPlayer,GeminiLivePcmResampler,GeminiLiveBargeGate,GeminiLiveBargeDetector,geminiLiveSocketUrl,
 geminiLiveSetupMessage,geminiLivePcmMessage,geminiLiveTextMessage,geminiLiveStartMessage,
 geminiLiveContextMessage,geminiLiveDirectorMessage,
 base64ToPcmFloats,bytesToBase64,readGeminiLiveServerMessage,
 appendGeminiLiveTranscript} from '../lib/coaching/gemini-live-transport.mjs'
import {GEMINI_COACH_VOICE_OPTIONS,lockedCoachSessionVoice,MERLIN_VOCAL_DELIVERY,coachVocalDelivery,approvedGeminiVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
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
test('all twelve personas, locked voice candidates, RU/EN/ES and separate audio-training consent',()=>{
 assert.equal(Object.keys(GEMINI_COACH_VOICE_OPTIONS).length,12)
 for(const personaId of Object.keys(GEMINI_COACH_VOICE_OPTIONS))
 for(const locale of ['ru','en','es'])
 for(const voiceName of GEMINI_COACH_VOICE_OPTIONS[personaId]){
  const input=normalizeGeminiFreeLiveStart({...start,personaId,locale,voiceName})
  const setup=geminiFreeLiveSetup(input)
  assert.equal(input.policy.personaId,personaId)
  assert.equal(setup.model,'models/'+GEMINI_FREE_LIVE_MODEL)
  assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,lockedCoachSessionVoice(personaId,locale)||voiceName)
  assert.match(setup.systemInstruction.parts[0].text,/respond naturally without waiting for an archive request/)
  assert.match(setup.systemInstruction.parts[0].text,/Only describe the latest client-reviewed prior-session item if it is present in an approved reference packet/)
  assert.match(setup.systemInstruction.parts[0].text,/never as a new spoken turn/)
  assert.match(setup.systemInstruction.parts[0].text,/the server owns coaching method/)
  assert.match(setup.systemInstruction.parts[0].text,/never replace a profile rating or completed profile with a GROW question/)
  assert.match(setup.systemInstruction.parts[0].text,/FORWARD DIALOGUE INVARIANT: ordinary fatigue/)
  assert.match(setup.systemInstruction.parts[0].text,/After unclear speech ask for a brief clarification, not an exit choice/)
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
  readGeminiLiveServerMessage:frame=>frame,phaseChange:()=>{},deliverReviewedMemory:()=>{},
  appendGeminiLiveTranscript,MAX_INPUT_CAPTION_DELAY_MS:8000,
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
 assert.match(source,/r\.player\.setVolume\(\.4\)/)
 assert.match(source,/else if\(event==='interrupt'\)interrupt\(\)/)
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
 assert.equal(local.openingProgress.prior.name,name,'same-origin Director preserves opted-in continuity')
 assert.equal(local.openingProgress.prior.topic,topic)
 assert.doesNotMatch(local.guidance,/Q831|P942/)
})

test('Free Live uses only provider-granted context, never raw client memory props',()=>{
 const live=load('components/my-coach-gemini-live.jsx')
 const ui=load('components/my-coach-live-dialogue.jsx')
 const token=live.split('async function getToken(r){')[1].split('async function begin(')[0]
 assert.doesNotMatch(token,/openingPrior|allowOpeningPrior/)
 assert.doesNotMatch(live,/memoryNote|memoryScopes|deliverReviewedMemory/)
 assert.match(live,/fetch\('\/api\/app\/my-coach\/live-context'/)
 assert.match(live,/r\.contextVersion!==revisionAtRequest/)
 assert.match(live,/r\.pendingContext=result\.note/)
 assert.doesNotMatch(ui,/memoryNote=|memoryScopes=|coachLiveMemoryNote/)
 assert.match(ui,/liveContextAccess=\{liveContextAccess\}/)
 assert.match(live,/fetch\('\/api\/app\/my-coach\/live-checkpoint'/)
 assert.match(live,/openingPrior:p\.openingPrior/)
 assert.match(ui,/memoryStageToken:stagedMemory\.stageToken/,
  'non-Live engines retain the existing staged server memory contract')
 const socketCalls=[...live.matchAll(/sendSocket\(r,([^\n]+)/g)].map(match=>match[1].trim())
 assert.match(live,/const cue=r\.continuing\?geminiLiveContinueMessage\(note\):geminiLiveStartMessage\(note\)/)
 assert.ok(socketCalls.some(value=>value.startsWith('geminiLivePcmMessage(pcm)')))
 assert.ok(socketCalls.some(value=>value.startsWith('geminiLiveTextMessage(body)')))
 assert.match(live,/const packet=geminiLiveContextMessage\(r\.pendingContext\)/)
 assert.match(live,/const packet=geminiLiveDirectorMessage\(r\.pendingDirectorHint\)/)
 assert.ok(socketCalls.some(value=>value.startsWith('packet))')))
 assert.ok(!socketCalls.some(value=>/memoryNote/.test(value)))
 const src=live.slice(live.indexOf('  async function sendInitialLiveCue('),live.indexOf('  function capture('))
 const phases=[], traffic=[], outputs=[]
 const r={ended:false,ready:false,introSent:false,sessionStarted:false,inputText:'',outputText:'',
  context:{state:'running'},socket:{send:packet=>traffic.push(packet)},audioGate:{accept:()=>true},player:{playing:false}}
 const wrapper=runInNewContext(src+'\nhandleAudio',{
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
 assert.match(geminiLiveStartMessage('CLIENT-APPROVED REFERENCE DATA (synthetic)').clientContent.turns[0].parts[1].text,/reviewed context sent by the application before this event/)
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

test('meaning axes are withheld from Gemini until separate opt-in, with null never zero',()=>{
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
 const packet=geminiLiveContextMessage(on)
 assert.equal(packet.clientContent.turnComplete,false)
 assert.throws(()=>geminiLiveContextMessage('unsanctioned raw client details'))
 const next=geminiLiveDirectorMessage('Required opening: ask the client their preferred name')
 assert.equal(next.clientContent.turnComplete,false)
 assert.match(next.clientContent.turns[0].parts[0].text,/APPLICATION DIRECTOR CHECKPOINT/)
 const opening=load('lib/coaching/coach-opening-protocol.mjs')
 assert.match(opening,/Self-realization, Recognition/)
 assert.doesNotMatch(opening,/Self-realization, Meaning/)
})
test('signed owner-scoped Live memory service rejects fake data, wrong account and missing consent',async()=>{
 const src=load('lib/app/my-coach-live-context.js')
  .replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')
 class Err extends Error{constructor(code,status){super(code);this.status=status}}
 const onlyKeys=(obj,keys)=>{
  if(Object.keys(obj).some(key=>!keys.includes(key)))throw new Err('INVALID_FIELDS',400)
 }
 let entryRevision=1,entryEnabled=true
 const service=runInNewContext(src+'\nreadMyCoachLiveContext',{
  AppError:Err,onlyKeys,createHmac,COACH_CONTEXT_TOPIC_KEYS,
  readCoachEntrySources:async(_config,_actor,provider,_env,{topicKey,contextSessionToken})=>{
   assert.equal(provider,'gemini_free');assert.equal(topicKey,'personal_growth');assert.equal(contextSessionToken,'session-fixture')
   return [{kind:'test_results',sourceKind:'selected_assessment',text:'Approved scale'},
    {kind:'journal_excerpt',sourceKind:'selected_daybook_excerpt',text:'Approved excerpt'}]
  },
  clientMemoryEnabled:()=>true,readClientMemoryConsentForAccount:async()=>({revision:entryRevision,memory_enabled:entryEnabled}),
  verifyCoachMemoryTicket:(token,args)=>args.accountId==='client-A'&&
   args.provider==='gemini_free'&&(args.requireEntry?token==='entry-ticket'&&args.consentRevision===1:
      token==='prior-ticket'||(!args.requirePrior&&token==='basic-ticket')),
  geminiFreeLiveConfig:()=>({provider:'gemini_live_free'}),
  coachLiveMemoryNote,coachLiveMemoryScopes:()=>[],
 },{timeout:1000})
 const axes=['anchor','connection','freedom','agency','love','dignity','self-realization','recognition']
  .map((id,i)=>({id,current:i,desired:i+2,status:'present',
   source:'client_reviewed_dialogue',updatedAt:'2026-11-21T12:00:00Z'}))
 const reads=[]
 const readStaged=async(_cfg,_actor,body)=>{
  reads.push(body)
  return body.stage==='identity'
   ?{prior:{hasPreviousSession:true,preferredName:'Anna',
     previous:[{topic:'Career goal',clientConclusions:'Reviewed last goal',
       provenance:'client_reviewed_dialogue',date:'2026-11-21'}]}}
   :{profile:{preferredLanguage:'ru'},profileAudit:{
      version:'hh-coach-profile-intake-v2',status:'available',completeArchive:true,axes},
      context:{items:[{kind:'goals',sourceKind:'saved_life_plan',text:'Reviewed chosen action'}]}}
 }
 const actor={id:'client-A'},config={encryptionKey:'fixture-key'}
 const consent={priorSessions:true,goals:true,profile:true,assessments:false,axes:false}
 const body={stage:'personal',stageToken:'prior-ticket',shareApproved:true,
  consent,continuity:'previous',topicKey:'career_business'}
 const first=await service(config,actor,body,{}, {readStaged})
 assert.equal(first.available,true)
 assert.match(first.fingerprint,/^[a-f0-9]{64}$/)
 assert.doesNotMatch(JSON.stringify(first),/fixture-key/)
 assert.match(first.note,/Reviewed chosen action/)
 assert.match(first.note,/Reviewed last goal/)
 assert.doesNotMatch(first.note,/meaning_axes/)
 assert.equal(reads.length,2)
 const second=await service(config,actor,{...body,consent:{...consent,axes:true}},{},{readStaged})
 assert.match(second.note,/meaning_axes/)
 assert.match(second.fingerprint,/^[a-f0-9]{64}$/)
 assert.notEqual(second.fingerprint,first.fingerprint)
 const same=await service(config,actor,body,{},{readStaged})
 assert.equal(same.fingerprint,first.fingerprint)
 await assert.rejects(service(config,actor,{...body,shareApproved:false},{},{readStaged}),/CONSENT_REQUIRED/)
 await assert.rejects(service(config,{id:'client-B'},body,{},{readStaged}),/MY_COACH_MEMORY_STAGE_REQUIRED/)
 await assert.rejects(service(config,actor,{...body,stageToken:'basic-ticket'},{},{readStaged}),/MY_COACH_MEMORY_STAGE_REQUIRED/)
 await assert.rejects(service(config,actor,{...body,axesRaw:axes},{},{readStaged}),/INVALID_FIELDS/)
 const entry={stage:'identity',stageToken:'entry-ticket',shareApproved:true,entry:true,continuity:'previous',
  consent:{priorSessions:true,goals:false,profile:false,assessments:false,axes:false}}
 assert.match((await service(config,actor,entry,{},{readStaged})).note,/Reviewed last goal/)
 const materialEntry={...entry,topicKey:'personal_growth',contextSessionToken:'session-fixture'}
 const stored=await service(config,actor,materialEntry,{},{readStaged})
 const firstPacket=geminiLiveStartMessage(stored.note)
 assert.match(firstPacket.clientContent.turns[0].parts[0].text,/Approved scale/)
 assert.match(firstPacket.clientContent.turns[0].parts[0].text,/Approved excerpt/)
 assert.match(firstPacket.clientContent.turns[0].parts[0].text,/Reviewed last goal/)
 const readCount=reads.length
 entryEnabled=false
 await assert.rejects(service(config,actor,entry,{},{readStaged}),/MEMORY_CONSENT_REQUIRED/)
 entryEnabled=true;entryRevision++
 await assert.rejects(service(config,actor,entry,{},{readStaged}),/MY_COACH_MEMORY_STAGE_REQUIRED/)
 assert.equal(reads.length,readCount,'disabled or changed permissions did not reopen the archive')

 await assert.rejects(service(config,actor,{...body,consent:{...consent,axes:true,profile:false}},{},{readStaged}),/MY_COACH_LIVE_CONTEXT_INVALID/)
 const route=load('app/api/app/my-coach/live-context/route.js')
 assert.match(route,/requireSameOrigin\(request,config\)/)
 assert.match(route,/await auth\.verified\(\)/)
 assert.match(route,/PRIVATE_HEADERS/)
 assert.doesNotMatch(route,/console\.log|\.send\(/)
})
test('Director guidance and consented references never interrupt human speech; revocation closes Live',()=>{
 const live=load('components/my-coach-gemini-live.jsx')
 const ui=load('components/my-coach-live-dialogue.jsx')
 const consent=load('components/my-coach-staged-memory-controls.jsx')
 assert.match(live,/r\.lastAssistantTurnFinished&&!r\.speaking/)
 assert.match(live,/!r\.bargeDetector\.userActive/)
 assert.match(live,/ticket===r\.checkpointSerial/)
 assert.match(live,/r\.contextVersion!==revisionAtRequest/)
 assert.match(live,/notify\(t\.contextRevoked\);stop\(\)/)
 assert.match(live,/r\.contextSentKey!==liveContextAccess/)
 assert.match(ui,/shareApproved:true,consent:liveContextConsent/)
 assert.match(consent,/data-coach-prior-provider-sharing/)
 assert.match(consent,/data-coach-axes-provider-sharing/)
 assert.match(consent,/setSharePersonal\(false\);setShareAxes\(false\)/)
})

test('catalog session entries load a new document with the session voice policy',()=>{
 const catalog=load('components/my-coach-catalog.jsx')
 const entryTags=[...catalog.matchAll(/<MyCoachExpressStart\b[^<>]*href=\{(?:startHref|withCourse\(coachSessionHref\(lang, persona\.id, normalizeCoachSettings\(persona\.id\)\)\))\}[^<>]*>/g)]
 assert.equal(entryTags.length,5,'Mira or alternate hero Talk, plan, persona card and legacy Start use the shared auth gate')
 assert.ok(catalog.includes('const startHref = withCourse(coachSessionHref(lang, selected.id, safeSettings, safeMethod))'))
 for(const [tag] of entryTags)assert.doesNotMatch(tag,/prefetch/)
 const gate=load('components/my-coach-express-start.jsx')
 assert.match(gate,/<a \{\.\.\.buttonProps\}[^>]*href=\{target\} onClick=\{start\}/)
 assert.match(gate,/event\.preventDefault\(\)/)
 assert.match(gate,/onAuthorized:action=>window\.location\.assign\(action\.href\)/)
 assert.doesNotMatch(gate,/router\.push|<Link\b/)
})

test('in-call Live context grants are checked without a second Gemini inference',async()=>{
 const live=load('components/my-coach-gemini-live.jsx')
 const helper=live.slice(live.indexOf('  function scheduleContextFreshnessCheck(r){'),
   live.indexOf('  async function loadApprovedContext('))
 assert.match(live,/LIVE_CONTEXT_CHECK_MS=5\*60\*1000/)
 assert.match(live,/LIVE_CONTEXT_PACKET_MAX_AGE_MS=60\*1000/)
 assert.match(live,/r\.pendingContextReadAt/)
 assert.match(live,/r\.contextSentFingerprint=r\.pendingContextFingerprint/)
 const key=JSON.stringify({stage:'personal',shareApproved:true})
 const fingerprint='a'.repeat(64),calls=[],timers=[],events=[]
 const access={current:{liveContextAccess:key,contextRevision:3}}
 let currentFingerprint=fingerprint
 const handlers=runInNewContext(helper+
   '\n({scheduleContextFreshnessCheck,recheckApprovedContext})',{
   propsRef:access,notify:value=>events.push(value),
   t:{contextRevoked:'access revoked'},stop:()=>events.push('stopped'),
   fetch:async(url,opts)=>{
     calls.push({url,method:opts.method,body:opts.body})
     return {ok:true,json:async()=>({schema:'HH_MY_COACH_LIVE_CONTEXT_V1',
       available:true,fingerprint:currentFingerprint})}
   },
   setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},
   LIVE_CONTEXT_CHECK_MS:5*60*1000,
 },{timeout:1000})
 const r={ended:false,contextSentKey:key,contextSentFingerprint:fingerprint,
   contextVersion:3,contextCheckTimer:null,contextCheckInFlight:false,abort:{signal:{}}}
 handlers.scheduleContextFreshnessCheck(r)
 assert.equal(timers.length,1)
 assert.equal(timers[0].ms,5*60*1000)
 assert.equal(calls.length,0)
 await handlers.recheckApprovedContext(r)
 assert.equal(calls.length,1)
 assert.equal(calls[0].url,'/api/app/my-coach/live-context')
 assert.equal(calls[0].method,'POST')
 assert.equal(calls[0].body,key)
 assert.deepEqual(events,[],'unchanged authorization never stops live speech')
 currentFingerprint='b'.repeat(64)
 await handlers.recheckApprovedContext(r)
 assert.deepEqual(events,['access revoked','stopped'])
 assert.equal(calls.length,2)
 events.length=0;access.current.contextRevision=4
 await handlers.recheckApprovedContext(r)
 assert.deepEqual(events,['access revoked','stopped'])
 assert.equal(calls.length,2,'new scope revision short-circuits database retrieval')
 assert.ok(calls.every(c=>c.url==='/api/app/my-coach/live-context'),
   'freshness checks use only the existing first-party read route')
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
  for(const [locale,voice] of [['ru','Sadaltager'],['en','Algenib']]){
    const setup=geminiFreeLiveSetup(normalizeGeminiFreeLiveStart({...start,personaId:'merlin',locale,voiceName:'Gacrux'}))
    assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice)
    assert.ok(setup.systemInstruction.parts[0].text.includes(MERLIN_VOCAL_DELIVERY))
    assert.match(setup.systemInstruction.parts[0].text,/Never repeat your name, biography/)
  }
})

test('all eight public coaches lock the recorded RU/EN voice and share TTS delivery',()=>{
 for(const id of ['mira','max','sofia','alex','merlin','harry','genie','caesar'])for(const locale of ['ru','en']){
   const voice=approvedGeminiVoice(id,locale)
   const alternative=GEMINI_COACH_VOICE_OPTIONS[id].find(v=>v!==voice)
   const input=normalizeGeminiFreeLiveStart({...start,personaId:id,locale,voiceName:alternative})
   const setup=geminiFreeLiveSetup(input)
   assert.equal(input.voiceName,voice)
   assert.equal(setup.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,voice)
   assert.ok(setup.systemInstruction.parts[0].text.includes(coachVocalDelivery(id,locale,voice)))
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

test('Gemini Live has one compact Director-led coaching hierarchy and practical one-question method discipline',()=>{
 const liveSource=load('lib/coaching/gemini-live-free.mjs')
 assert.match(liveSource,/LIVE DIRECTOR CONTROL — one coach, one next move/)
 assert.match(liveSource,/latest valid APPLICATION DIRECTOR CHECKPOINT is the single current steering instruction/)
 assert.match(liveSource,/ask at most ONE relevant, non-repeated open question/)
 assert.match(liveSource,/YELLOW, reconnect gently/)
 assert.match(liveSource,/RED, make the repair the priority/)
 assert.match(liveSource,/UNKNOWN means do not assume the previous turn was checked/)
 assert.match(liveSource,/Never announce traffic-light colors/)
 assert.match(liveSource,/client-led topic change may require a fresh agreement/)
 assert.match(liveSource,/no model invocation, second fee, DB transcript/)
})
test('actual PCM capture blocks sideband until a reply after ordinary human speech',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const gate=source.slice(source.indexOf('  function canSendSideband(r){'),source.indexOf('  function flushSideband(r){'))
 const capture=source.slice(source.indexOf('  function capture(r,chunk){'),source.indexOf('  async function installCapture(r,onFrame){'))
 const finish=source.slice(source.indexOf('  function finishAudibleTurn(r){'),source.indexOf('  function maybeReconnectOnGoAway(r){'))
 let now=10000; const globals={Date:{now:()=>now},Float32Array,MAX_INPUT_CAPTION_DELAY_MS:5000,MAX_BUFFERED_SOCKET_BYTES:999999,geminiLiveAudioRms:()=>0.1,propsRef:{current:{}},sendSocket:()=>true,geminiLivePcmMessage:()=>({}),notify:()=>{},t:{},phaseChange:()=>{},maybeReconnectOnGoAway:()=>{},preserveUnconfirmedInput:()=>{},flushSideband:()=>{}}
 const {canSendSideband,record,finishAudibleTurn}=runInNewContext(gate+capture+finish+'\n({canSendSideband,record:capture,finishAudibleTurn})',globals)
 const detector={userActive:false,sample(){this.userActive=true;return 'active'}}
 const r={claritySelection:false,acquaintance:false,ended:false,paused:false,ready:true,introSent:true,socket:{readyState:1,bufferedAmount:0},context:{currentTime:1,sampleRate:16000},player:{playing:false,reference:{recent:()=>false,residualLevel:()=>null},userMuted:false},speaking:false,bargeDetector:detector,resampler:{push:()=>new Int16Array([1,2])},pendingMic:[],postBarge:false,lastAssistantTurnFinished:true,modelTurnComplete:false,pendingAudio:[],inputText:'',interimInput:'',reconnectSoon:false,replyWatch:{touch:()=>{}}}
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
 const send=runInNewContext(typed+'\nsendText',{runtime:{current:r},propsRef:{current:{}},coachExplicitRecall:()=>false,interrupt:()=>{},sendSocket:()=>succeeds,geminiLiveTextMessage:()=>({}),checkpoint:async()=>{},phaseChange:()=>{}})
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
