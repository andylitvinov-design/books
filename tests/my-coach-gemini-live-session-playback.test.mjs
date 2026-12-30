import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setImmediate as settleResume,setTimeout as nextTimer} from 'node:timers/promises'
import {runInNewContext} from 'node:vm'
import {ordinaryIdleParkedTurn,discardOrdinaryIdleParkedFrame} from '../lib/coaching/ordinary-parked-turn.mjs'
import {waitForParkedProviderTurn} from '../lib/coaching/native-parked-turn.mjs'
import {coachCapturedClientTurns,coachEvidenceMarks,openingCapturedAnswers} from '../lib/coaching/coach-session-stage-view.mjs'
import {suspectSpokenLanguage} from '../lib/coaching/coach-speech-evidence.mjs'
import {GeminiLiveSpeakerGuard} from '../lib/coaching/gemini-live-echo.mjs'
import {NativeDuplexCapture} from '../lib/coaching/native-duplex-capture.mjs'
import {isExplicitReflectionRequest} from '../lib/coaching/coach-dialogue-clarification.mjs'
import {advanceCoachConversationNeeds} from '../lib/coaching/coach-conversation-needs.mjs'
import {isCoachBargeEcho,isCoachPlaybackPhrase} from '../lib/personal-coaching/coach-barge-in.mjs'
import {coachOpeningProgress} from '../lib/coaching/coach-opening-protocol.mjs'
import * as duplex from '../lib/personal-coaching/coach-ios-live-duplex.mjs'
import * as privateRecall from '../lib/coaching/coach-private-recall.mjs'
import {coachCharacterObservedIds,getCoachCharacterSignature} from '../lib/coaching/coach-character-signature.mjs'
import {
  GeminiLivePcmPlayer,GeminiLiveBargeGate,GeminiLiveBargeDetector,bytesToBase64,
  GeminiLiveReplyWatchdog,geminiLiveCanResumeStalledReply,
  GeminiLivePcmResampler,geminiLiveAudioRms,geminiLivePcmMessage,base64ToPcmFloats,
  geminiLiveSetupForToken,geminiLiveSocketUrl,
  geminiLiveTextMessage,geminiLiveStartMessage,geminiLiveContinueMessage,
  readGeminiLiveServerMessage,assembleGeminiInputCaption,appendGeminiLiveTranscript,
} from '../lib/coaching/gemini-live-transport.mjs'

const component=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
const section=(start,end)=>{
  const from=component.indexOf(start),to=component.indexOf(end,from)
  assert.ok(from>=0&&to>from,'component helper boundaries: '+start)
  return component.slice(from,to)
}
// The extracted VM slices must run the actual shared invalidation helper.
const directorSidebandInvalidation=section('  function invalidateDirectorSideband(','  function canSendSideband(')
const helpers=[
  section('function audioTranscription(','\n\n'),
  section('  function silence(r){','  function teardown(r){'),
  section('  function interrupt(){','  async function checkpoint('),
  section('  function preserveUnconfirmedInput(','  function canSendSideband('),
  section('  function finishAudibleTurn(','  async function installCapture('),
  section('  function sendText(','  useImperativeHandle('),
].join('\n')
const limits=component.match(/^const MAX_.*$/gm).join('\n')
// Execute the real component callback wiring, including asynchronous player
// errors and completion; do not replace the behavior under test with a stub.
const playerFactory='function makePlayer(r,context){\n'+
  section('    r.player=new GeminiLivePcmPlayer(context,{','    runtime.current=r')+
  '\nreturn r.player\n}'
const pcm=seconds=>bytesToBase64(new Uint8Array(Math.round(seconds*24000)*2))

function audioClock(sampleRate=48000){
  const sources=[]
  let heardSamples=0
  const context={state:'running',currentTime:0,sampleRate,destination:{},failStart:false,
    resume:()=>Promise.resolve(),
    createGain:()=>{
      const changes=[{at:0,value:1,timeConstant:0}]
      function valueAt(time){
        const change=changes.findLast(entry=>entry.at<=time)
        if(!change)return 1
        if(!change.timeConstant)return change.value
        return change.value+(change.previous-change.value)*Math.exp(-(time-change.at)/change.timeConstant)
      }
      return {gain:{
        get value(){return changes.at(-1).value},
        set value(value){changes.push({at:context.currentTime,value,timeConstant:0})},
        cancelScheduledValues(){}, // the player schedules gains only at the current time
        setTargetAtTime(value,at,timeConstant){changes.push({at,value,timeConstant,previous:valueAt(at)})},
        valueAt,
      },connect(){}}
    },
    createBuffer:(_channels,size,rate)=>{
      const samples=new Float32Array(size)
      return {length:size,duration:size/rate,getChannelData:()=>samples}
    },
    createBufferSource(){
      const source={onended:null,started:false,stopped:false,finished:false,
        connect(){},disconnect(){},stop(){this.stopped=true;this.stoppedAt=context.currentTime},
        start(time){
          if(context.failStart)throw Error('synthetic playback failure')
          this.started=true;this.startTime=time;this.end=time+this.buffer.duration
        },
      }
      sources.push(source)
      return source
    },
  }
  function advanceTo(time){
    assert.ok(time>=context.currentTime)
    if(context.state!=='running')return
    while(true){
      const next=sources.filter(s=>s.started&&!s.stopped&&!s.finished&&s.end<=time+1e-9)
        .sort((a,b)=>a.end-b.end)[0]
      if(!next)break
      context.currentTime=next.end
      next.finished=true
      heardSamples+=next.buffer.length
      next.onended?.()
    }
    context.currentTime=time
  }
  return {context,sources,advanceTo,get heardSamples(){return heardSamples}}
}

// Derive the default from the actual public prop; these callbacks must exercise
// production admission unless a test explicitly chooses strict turn taking.
const acousticDefault=component.match(/allowAcousticBargeIn=(true|false),/)?.[1]==='true'
function session(sampleRate=48000,environment={}, {allowAcousticBargeIn=acousticDefault}={}){
  const clock=audioClock(sampleRate),events={final:[],interim:[],notices:[],phases:[],gestures:[],input:[],inputDetails:[],drafts:[],inputPreviews:[],interruptions:[]}
  let stops=0,socketCloses=0,micStops=0
  const track={readyState:'live',stop(){micStops++;this.readyState='ended'}}
  const sent=[],credential={token:'auth_tokens/synthetic-existing-session'}
  const socket={readyState:1,bufferedAmount:0,send:raw=>sent.push(JSON.parse(raw)),
    close(){socketCloses++;this.readyState=3}}
  const r={context:clock.context,socket,stream:{active:true,getTracks:()=>[track]},abort:new AbortController(),
    ready:true,ended:false,sessionStarted:true,introSent:true,firstAudio:false,greetingTimer:null,
    history:[],openingHistory:[],characterSeenIds:new Set(),inputText:'',outputText:'',speaking:false,interrupted:false,
    modelTurnComplete:false,hadAudio:false,outputWithoutAudio:false,lastAssistantTurnFinished:false,
    pendingAudio:[],pendingAudioChars:0,audioResuming:false,audioNoticeShown:false,playbackNoticeShown:false,
    audioGate:new GeminiLiveBargeGate(),bargeDetector:new GeminiLiveBargeDetector(),duplexCapture:new NativeDuplexCapture(),pendingMic:[],speakerGuard:new GeminiLiveSpeakerGuard(),speakerCaptureHeld:false,allowAcousticBargeIn,
    resampler:new GeminiLivePcmResampler(clock.context.sampleRate),liveToken:credential,reconnectSoon:false}
  const runtime={current:r}
  const propsRef={current:{
    onOutputInterim:text=>events.interim.push(text),
    onOutputFinal:(text,options)=>events.final.push({text,interrupted:options.interrupted}),
    onInputFinal:(text,details)=>{events.input.push(text);events.inputDetails.push(details)},
    onUnconfirmedInput:text=>events.drafts.push(text),
    onInputInterim:text=>events.inputPreviews.push(text),
    onInterrupted:text=>events.interruptions.push(text),
  }}
  const methods=runInNewContext(limits+'\n'+helpers+'\n'+playerFactory+
    '\n({handleAudio,capture,sendText,recoverStalledReply,preserveUnconfirmedInput,retainFinalizedInput,flushPendingAudio,discardAudioTurn,interrupt,makePlayer,handleAudioContextState,watch:()=>watchLiveAudioSession(runtime.current)})',{
    discardOrdinaryIdleParkedFrame,GeminiLivePcmPlayer,GeminiLiveBargeGate,GeminiLiveBargeDetector,GeminiLivePcmResampler,NativeDuplexCapture,readGeminiLiveServerMessage,assembleGeminiInputCaption,appendGeminiLiveTranscript,geminiLiveCanResumeStalledReply,isCoachBargeEcho,isCoachPlaybackPhrase,suspectSpokenLanguage,...privateRecall,
    geminiLiveAudioRms,geminiLivePcmMessage,geminiLiveTextMessage,Float32Array,Uint8Array,coachCharacterObservedIds,
    Date:class extends Date{static now(){return 100000+clock.context.currentTime*1000}},
    performance:{now:()=>clock.context.currentTime*1000},
    propsRef,runtime,clearTurnAccounting(){},isExplicitReflectionRequest,advanceCoachConversationNeeds,
    phaseChange:phase=>events.phases.push(phase),
    notify:notice=>events.notices.push(notice),
    setNotice:notice=>events.notices.push(notice),
    setAudioNeedsGesture:value=>events.gestures.push(value),
    t:{clarifySpeech:'repeat phrase',failure:'unavailable',audioRoute:'paused',audioUnavailable:'device unavailable',playbackInterrupted:'reply interrupted',reconnecting:'reconnecting',
      resumedEarlier:'resumed from previous checkpoint',noReplyAudio:'missing audio'},
    checkpoint:()=>{},flushSideband:()=>{},
    stop:()=>{stops++;r.ended=true;track.stop();socket.close();r.player?.stop()},
    setTimeout:()=>1,clearTimeout:()=>{},
    getToken:()=>assert.fail('a turn must not mint a credential'),
    connect:()=>assert.fail('a turn must not open a connection'),
    loadApprovedContext:()=>{assert.fail('playback must not request private context')},
    ...duplex,...environment,
  },{timeout:1000})
  methods.makePlayer(r,clock.context)
  function receive({audio=[],output,input,inputFinished,inputLanguage,inputStart,inputEnd,inputRejected=false,interim,turnComplete=false,interrupted=false}={}){
    methods.handleAudio(r,JSON.stringify({serverContent:{
      modelTurn:{parts:audio.map(data=>({inlineData:{mimeType:'audio/pcm;rate=24000',data}}))},
      ...(output?{outputTranscription:{text:output}}:{}),
      ...(input||typeof inputFinished==='boolean'?{inputTranscription:{text:input,finished:inputFinished,languageCode:inputLanguage,startOffset:inputStart,endOffset:inputEnd}}:{}),
      ...(interim?{interimInputTranscription:{text:interim}}:{}),inputRejected,turnComplete,interrupted,
    }}))
  }
  function assertLive(){
    assert.equal(stops,0,'output recovery must not stop the live session')
    assert.equal(socketCloses,0,'the same WebSocket remains open')
    assert.equal(micStops,0,'the existing microphone track remains live')
    assert.equal(r.ended,false)
    assert.equal(r.ready,true)
    assert.equal(socket.readyState,1)
    assert.equal(r.socket,socket)
    assert.equal(r.liveToken,credential)
    assert.ok(sent.every(packet=>packet.realtimeInput?.audio),'only mic PCM can be sent during these turns')
    assert.equal(track.readyState,'live')
    assert.ok(!events.notices.includes('unavailable'))
  }
  return {r,runtime,clock,events,receive,assertLive,sent,propsRef,...methods}
}

// Drive the same ~32 ms blocks that the capture worklet delivers. Echo
// is sampled from the buffers the real player scheduled, with a room/device
// delay and attenuation. The two synthetic voices have independent pitches.
function coachVoicePcm(seconds){
  const samples=new Int16Array(24000*seconds)
  for(let i=0;i<samples.length;i++){
    const t=i/24000,phase=2*Math.PI*(171*t+13*t*t)
    const envelope=.65+.25*Math.sin(2*Math.PI*4*t)
    samples[i]=Math.round(32767*envelope*(.22*Math.sin(phase)+.09*Math.sin(3*phase)+.04*Math.sin(5*phase)))
  }
  return bytesToBase64(new Uint8Array(samples.buffer))
}
function browserGreetingPcm(seconds){
  const samples=new Int16Array(24000*seconds)
  for(let i=0;i<samples.length;i++){
    const t=i/24000,phase=2*Math.PI*(163*t+15*t*t+.3*Math.sin(6*t))
    const envelope=.65+.25*Math.sin(22*t)
    samples[i]=Math.round(32767*envelope*(.22*Math.sin(phase)+.09*Math.sin(3*phase)+.04*Math.sin(5*phase)))
  }
  return bytesToBase64(new Uint8Array(samples.buffer))
}
const directEcho=[[.07,.48]]
const roomEcho=[...directEcho,[.079,.155],[.093,.085]]
function captureBlock(h,{echo=false,paths=echo?directEcho:[],person=()=>0}={}){
  const {context,sources}=h.clock,rate=context.sampleRate,from=context.currentTime
  const audio=new Float32Array(128*Math.max(1,Math.round(rate*.032/128)))
  for(let i=0;i<audio.length;i++){
    for(const [delay,attenuation] of paths){
      const emittedAt=from+i/rate-delay
      const source=sources.find(s=>s.started&&s.startTime<=emittedAt&&
        emittedAt<Math.min(s.end,s.stoppedAt??Infinity))
      if(!source)continue
      const samples=source.buffer.getChannelData(0)
      // A volume change or stop reaches the mic after the acoustic delay.
      const gain=h.r.player.output.gain.valueAt(emittedAt)
      audio[i]+=attenuation*gain*samples[Math.min(samples.length-1,Math.floor((emittedAt-source.startTime)*24000))]
    }
    audio[i]+=person(i/rate)
  }
  h.clock.advanceTo(from+audio.length/rate)
  h.capture(h.r,audio)
}
function humanTurn(h){
  for(let i=0;i<9;i++)captureBlock(h,{person:t=>.1*Math.sin(2*Math.PI*320*t)})
  for(let i=0;i<8;i++)captureBlock(h)
}
function transmittedFrames(h){
  return h.sent.map(packet=>base64ToPcmFloats(packet.realtimeInput.audio.data))
}
function toneAmplitude(frame,frequency){
  let sine=0,cosine=0
  for(let i=0;i<frame.length;i++){
    const phase=2*Math.PI*frequency*i/16000
    sine+=frame[i]*Math.sin(phase)
    cosine+=frame[i]*Math.cos(phase)
  }
  return 2*Math.hypot(sine,cosine)/frame.length
}

test('the public default uses Native admission and does not upload a speculative overlap',()=>{
  assert.equal(acousticDefault,true,'test the actual component default')
  const h=session(),watch=[]
  h.r.replyWatch={touch:ms=>watch.push(ms),clear(){}}
  assert.ok(h.r.duplexCapture instanceof NativeDuplexCapture)
  h.receive({audio:[coachVoicePcm(2)],output:'Tell me what matters.'})
  for(let i=0;i<12;i++)captureBlock(h,{echo:true})
  const before=h.sent.length,deadlines=watch.length
  let blocks=0
  for(;blocks<8;){
    captureBlock(h,{echo:true,person:t=>.27*Math.sin(2*Math.PI*375*t)});blocks++
    if(h.events.interruptions.length)break
    assert.equal(h.sent.length,before,'candidate PCM remains browser-local')
    assert.equal(h.r.player.requestedVolume,1,'unconfirmed overlap never changes coach gain')
    assert.equal(h.r.inputEvidence,undefined,'a probe cannot authorize provider captions')
    assert.equal(watch.length,deadlines,'a probe cannot create a reply deadline')
  }
  assert.ok(blocks>=4&&blocks<=8,'confidence-based confirmation stays bounded')
  assert.deepEqual(h.events.interruptions,['Tell me what matters.'])
  assert.equal(h.sent.length-before,blocks,'confirmed onset is released once, in capture order')
  assert.equal(h.r.inputEvidence.playbackText,'Tell me what matters.')
  assert.equal(h.r.inputEvidence.playbackOverlap,true)
  assert.equal(h.r.humanTurnPending,true)
  assert.equal(watch.at(-1),5000,'the existing post-barge watchdog starts after send')
  assert.equal(h.r.player.requestedVolume,1)
  h.assertLive()
})

test('an unconfirmed overlap leaves output uninterrupted without evidence or provider audio',()=>{
  const h=session()
  h.receive({audio:[coachVoicePcm(2)],output:'No rush.',turnComplete:true})
  for(let i=0;i<12;i++)captureBlock(h,{echo:true})
  const before=h.sent.length
  captureBlock(h,{echo:true,person:t=>.27*Math.sin(2*Math.PI*375*t)})
  assert.equal(h.r.duplexCapture.probing,true)
  assert.equal(h.r.player.requestedVolume,1)
  for(let i=0;i<8;i++){captureBlock(h,{echo:true});assert.equal(h.r.player.requestedVolume,1)}
  assert.equal(h.r.player.requestedVolume,1)
  assert.equal(h.r.duplexCapture.probing,false)
  assert.equal(h.r.duplexCapture.held.length,0)
  assert.equal(h.sent.length,before)
  assert.equal(h.r.inputEvidence,undefined)
  assert.deepEqual(h.events.interruptions,[])
  h.assertLive()
})

test('failed microphone sends cannot authorize ASR or a reply deadline after a confirmed cut',()=>{
  const h=session(),watch=[]
  h.r.replyWatch={touch:ms=>watch.push(ms),clear(){}}
  h.receive({audio:[pcm(2)],output:'Old reply'})
  const deadlines=watch.length,send=h.r.socket.send
  let failedSends=0
  h.r.socket.send=()=>{failedSends++;throw Error('synthetic microphone send failure')}
  // Check the failed confirmed onset itself, not a later fresh speculative probe.
  for(let i=0;i<8&&!failedSends;i++)captureBlock(h,{person:t=>.2*Math.sin(2*Math.PI*375*t)})
  assert.equal(failedSends,1,'a confirmed cut attempted exactly one microphone send')
  assert.equal(h.sent.length,0)
  assert.equal(h.r.inputEvidence,undefined)
  assert.equal(h.r.humanTurnPending,undefined)
  assert.equal(h.r.duplexCapture.admitted,false)
  assert.equal(h.r.duplexCapture.held.length,0)
  assert.equal(h.r.bargeDetector.userActive,false)
  assert.equal(watch.length,deadlines)
  h.receive({input:'Caption without sent speech.'})
  assert.equal(h.r.inputText,'')
  h.r.socket.send=send
  humanTurn(h)
  assert.ok(h.r.inputEvidence,'fresh successfully sent speech can recover on the same connection')
  assert.ok(h.sent.length>0)
  h.assertLive()
})

test('a prematurely completed caption cannot reuse the same active microphone onset',()=>{
  const h=session()
  for(let i=0;i<9;i++)captureBlock(h,{person:t=>.2*Math.sin(2*Math.PI*375*t)})
  h.receive({input:'One answer.',turnComplete:true})
  assert.deepEqual(h.events.input,['One answer.'])
  assert.equal(h.r.bargeDetector.userActive,true)
  captureBlock(h,{person:t=>.2*Math.sin(2*Math.PI*375*t)})
  h.receive({input:'One answer.',turnComplete:true})
  assert.deepEqual(h.events.input,['One answer.'],'an onset authorizes one committed client turn')
  h.assertLive()
})

test('new reply resets an admitted onset once without resetting a probe on later streamed parts',()=>{
  const h=session()
  h.r.duplexCapture.admitted=true
  h.receive({audio:[pcm(2)],output:'New reply'})
  assert.equal(h.r.duplexCapture.admitted,false)
  captureBlock(h,{person:t=>.2*Math.sin(2*Math.PI*375*t)})
  assert.equal(h.r.duplexCapture.probing,true)
  const held=h.r.duplexCapture.held[0]
  h.receive({audio:[pcm(.3)]})
  assert.equal(h.r.duplexCapture.probing,true,'another chunk is not a new reply')
  assert.equal(h.r.duplexCapture.held[0],held,'first independently voiced block remains available')
  for(let i=0;i<7;i++)captureBlock(h,{person:t=>.2*Math.sin(2*Math.PI*375*t)})
  assert.deepEqual(h.events.interruptions,['New reply'])
  h.assertLive()
})

test('output mute changes discard a speculative onset and restore volume for unmute',()=>{
  const h=session()
  h.receive({audio:[pcm(2)],output:'Current reply'})
  captureBlock(h,{person:t=>.2*Math.sin(2*Math.PI*375*t)})
  assert.equal(h.r.duplexCapture.probing,true)
  const effect=section('  useEffect(()=>{\n    const r=runtime.current\n    r?.duplexCapture?.reset()', '  useEffect(()=>{\n    const onHidden=')
  const apply=outputMuted=>runInNewContext(effect,{runtime:h.runtime,outputMuted,useEffect:fn=>fn()})
  apply(true)
  assert.equal(h.r.duplexCapture.held.length,0)
  assert.equal(h.r.duplexCapture.probing,false)
  assert.equal(h.r.player.userMuted,true)
  assert.equal(h.r.player.requestedVolume,1)
  assert.equal(h.r.player.output.gain.value,0)
  apply(false)
  assert.equal(h.r.player.output.gain.value,1)
  assert.equal(h.sent.length,0)
  assert.equal(h.r.inputEvidence,undefined)
  h.assertLive()
})

test('speaker loopback and an isolated sound leave the full greeting audible and out of Gemini input',()=>{
  const h=session()
  h.receive({audio:[coachVoicePcm(2)],output:'Full greeting',turnComplete:true})
  for(let i=0;i<42;i++)captureBlock(h,{echo:true})
  captureBlock(h,{echo:true,person:t=>t<.006 ? .5*Math.sin(2*Math.PI*1243*t) : 0})
  for(let i=0;i<10;i++)captureBlock(h)
  assert.deepEqual(h.events.interruptions,[])
  assert.equal(h.events.phases.at(-1),'speaking')
  assert.equal(h.r.player.output.gain.value,1,'the full volume returns after incidental noise')
  // The last samples still reach the microphone after the player drains.
  for(let i=0;i<20;i++)captureBlock(h,{echo:true})
  assert.ok(transmittedFrames(h).every(frame=>geminiLiveAudioRms(frame)<.005),
    'false microphone activity, including the audible tail, must not reach the provider VAD')
  h.clock.advanceTo(3)
  assert.equal(h.clock.heardSamples,48000)
  assert.deepEqual(h.events.final,[{text:'Full greeting',interrupted:false}])
  assert.equal(h.events.phases.at(-1),'listening')
  h.assertLive()
})


test('coach-only greeting and echo cannot fill Client statements or Session invitation',()=>{
  for(const caption of [{},{interim:'No rush.'},{input:'No rush.'}]){
    const checkpoints=[]
    const h=session(48000,{checkpoint:(_r,text)=>checkpoints.push(text)})
    h.receive({audio:[coachVoicePcm(1)],output:'No rush.'})
    for(let i=0;i<24;i++)captureBlock(h,{paths:roomEcho})
    h.receive({...caption,turnComplete:true})
    h.clock.advanceTo(2)
    h.receive({input:'No rush.',turnComplete:true})
    assert.deepEqual(h.events.final,[{text:'No rush.',interrupted:false}])
    assert.deepEqual(h.events.input,[])
    assert.deepEqual(h.events.drafts,[])
    assert.deepEqual(checkpoints,[])
    assert.deepEqual(h.r.openingHistory,[])
    assert.deepEqual(coachCapturedClientTurns(h.r.history),[])
    const captured=openingCapturedAnswers(h.r.history,turns=>coachOpeningProgress({turns,locale:'en'}))
    assert.deepEqual(coachEvidenceMarks({quote:captured.invitation,status:'pending'}),{recorded:false,verified:false})
  }
})

test('actual mic speech authorizes only one committed caption, even if the client repeats the coach verbatim',()=>{
  const checkpoints=[]
  const h=session(48000,{checkpoint:(_r,text)=>checkpoints.push(text)})
  h.receive({audio:[coachVoicePcm(.5)],output:'No rush.',turnComplete:true})
  h.clock.advanceTo(1.5)
  humanTurn(h)
  h.receive({interim:'I am rushing'})
  h.receive({input:'Still an unfinished guess.',inputFinished:false})
  h.receive({output:'I understand.',audio:[pcm(.5)],turnComplete:true})
  assert.deepEqual(h.events.input,[],'an interim caption is never client evidence')
  h.receive({input:'No rush.'}) // finalized after the provider boundary, before playback drains
  h.receive({input:'No rush.',turnComplete:true})
  h.clock.advanceTo(3)
  assert.deepEqual(h.events.input,['No rush.'])
  assert.deepEqual(h.r.openingHistory,['No rush.'])
  assert.deepEqual(checkpoints,['No rush.'])
  assert.deepEqual(h.r.history.map(turn=>turn.role),['assistant','user','assistant'])
  const captured=openingCapturedAnswers(h.r.history,turns=>coachOpeningProgress({turns,locale:'en'}))
  assert.equal(captured.invitation,undefined)
  assert.deepEqual(coachEvidenceMarks({quote:captured.invitation,status:'pending'}),{recorded:false,verified:false})
})

test('textless provider final marker retains its own microphone segment, once',()=>{
  for(const locale of ['ru','en','es']){
    const text={ru:'Небольшой следующий шаг.',en:'A small next step.',es:'Un pequeño siguiente paso.'}[locale]
    const h=session();h.r.locale=locale;humanTurn(h)
    h.receive({input:text,inputFinished:false,inputStart:'1s',inputEnd:'2s'})
    h.receive({inputFinished:true})
    assert.equal(h.r.inputText,text)
    assert.equal(h.r.interimInput,'')
    assert.equal(h.r.inputExplicitFinal,true)
    h.receive({turnComplete:true})
    h.receive({inputFinished:true,turnComplete:true})
    assert.deepEqual(h.events.input,[text])
    assert.deepEqual(h.events.drafts,[])
    assert.equal(h.events.inputDetails[0].boundaryOnly,undefined)
  }
})

test('textless final marker cannot promote a separate interim, rejected or microphone-free input',()=>{
  for(const kind of ['separate','separate-after-provider','rejected','unvoiced']){
    const h=session()
    if(kind!=='unvoiced')humanTurn(h)
    if(kind!=='separate')h.receive({input:'A provisional fragment.',inputFinished:false})
    if(kind.startsWith('separate'))h.receive({interim:'A separate low-latency hypothesis.'})
    if(kind==='rejected')h.receive({inputRejected:true})
    h.receive({inputFinished:true})
    h.retainFinalizedInput(h.r)
    h.receive({turnComplete:true})
    assert.deepEqual(h.events.input,[],kind)
    assert.deepEqual(h.r.openingHistory,[],kind)
  }
})

test('transport boundaries archive actual final client words without a model reply, consent handling or duplicates',()=>{
  for(const boundary of ['stop','pause','park','reconnect'])for(const marker of ['text','textless']){
    const checkpoints=[],h=session(48000,{checkpoint:(_r,text)=>checkpoints.push(text)})
    humanTurn(h)
    h.receive({input:'My completed microphone answer.',inputFinished:marker==='text'})
    if(marker==='textless')h.receive({inputFinished:true})
    const r=h.r
    r.modelTurnComplete=true
    const socket=r.socket
    const source=boundary==='stop'?section('  function stop(){','  // A background pause'):
      boundary==='pause'?section('  function pauseSession(','  function releasePausedCapture('):
      boundary==='park'?section('  function parkPausedSocket(','  function failPausedResume('):
      section('  function connect(','  function scheduleReconnect(')
    const result=runInNewContext(directorSidebandInvalidation+'\n'+source+'\n'+(boundary==='stop'?'stop':boundary==='pause'?'pauseSession':boundary==='park'?'parkPausedSocket':'connect'),{
      ordinaryIdleParkedTurn,runtime:h.runtime,generation:{current:0},starting:{current:false},propsRef:h.propsRef,
      retainFinalizedInput:h.retainFinalizedInput,commitOutput(){assert.fail('no coach reply exists')},
      teardown:state=>{state.ended=true},clearTurnAccounting(){},setAudioNeedsGesture(){},phaseChange(){},notify(){},
      clearTimeout(){},releasePausedCapture(){},GeminiLiveBargeDetector,sendSocket:()=>true,
      t:{resumeUnavailable:'unavailable'},interrupt(){assert.fail('no audio to interrupt')},
      Date,WebSocket:class{constructor(){return socket}},geminiLiveSocketUrl:()=>'/synthetic',
      LIVE_START_TIMEOUT_MS:10000,setTimeout:()=>1,scheduleReconnect(){},finishAudibleTurn(){},
    })
    if(boundary==='stop'||boundary==='pause')result()
    else if(boundary==='park')result(r)
    else{
      r.reconnects=0;r.resumeHandle='existing';r.stream.active=true
      result(r,{token:'synthetic',expiresAt:'2099-01-01T00:00:00Z'})
      socket.onclose({code:1011})
    }
    h.retainFinalizedInput(r)
    assert.deepEqual(h.events.input,['My completed microphone answer.'],boundary+' / '+marker)
    assert.equal(h.events.inputDetails[0].boundaryOnly,true)
    assert.equal(h.events.inputDetails[0].reviewAvailable,false)
    assert.deepEqual(h.events.drafts,[])
    assert.deepEqual(checkpoints,[],'closing a transport must not request a Director turn')
    assert.equal(r.inputEvidence,null)
  }
})

test('transport boundary retains no provisional, echoed, rejected or already-published answer as final',()=>{
  for(const kind of ['unfinished','implicit','interim','rejected','echo','published','unvoiced']){
    const h=session()
    if(kind!=='unvoiced')humanTurn(h)
    if(kind==='interim')h.receive({interim:'A provisional fragment.'})
    else h.receive({input:'An actual phrase.',inputFinished:kind==='unfinished'?false:kind==='implicit'?undefined:true})
    if(kind==='rejected')h.r.inputEvidence.captionRejected=true
    if(kind==='echo'){h.r.inputEvidence.playbackOverlap=true;h.r.inputEvidence.playbackText='An actual phrase.'}
    if(kind==='published')h.r.inputEvidence.replyPublished=true
    h.retainFinalizedInput(h.r)
    h.retainFinalizedInput(h.r)
    assert.deepEqual(h.events.input,[],kind)
    assert.ok(h.events.drafts.length<=1,'provisional text is offered at most once')
  }
})

test('a suspect caption cannot reach the Director or invitation, and the next genuine mic turn remains available',()=>{
  for(const [locale,foreign,providerLanguage,valid] of [
    ['ru','Eu não estou pronto.',undefined,'Да, я готов.'],
     ['ru','No.',undefined,'Нет.'],
     ['ru','Now.',undefined,'Ну, да.'],
     ['en','Да.',undefined,'Yes, I am ready.'],
     ['es','Yes.',undefined,'Sí, estoy listo.'],
    ['en','Aún no estoy listo.','es-ES','Yes, I am ready.'],
    ['es','Eu não estou pronto.','pt-BR','Sí, quiero empezar.'],
  ]){
    const checkpoints=[]
    const h=session(48000,{checkpoint:(_r,text)=>checkpoints.push(text)})
    h.r.locale=locale
    humanTurn(h)
    h.receive({input:foreign,inputLanguage:providerLanguage,inputFinished:true,turnComplete:true})
    h.receive({input:foreign,inputLanguage:providerLanguage,turnComplete:true})
    assert.deepEqual(h.events.input,[])
    assert.deepEqual(checkpoints,[])
    assert.deepEqual(h.events.drafts,[])
    assert.deepEqual(h.events.notices.slice(-1),['repeat phrase'])
    assert.deepEqual(h.r.openingHistory,[])
    humanTurn(h)
    h.receive({input:valid,inputFinished:true,turnComplete:true})
    assert.deepEqual(checkpoints,[valid])
    assert.deepEqual(h.r.openingHistory,[valid])
  }
})

test('reordered and repeated timed captions keep their microphone turn and preserve repeated words',()=>{
  const h=session()
  h.r.locale='ru'
  humanTurn(h)
  for(const [input,start,end] of [['очень',1,2],['Я',0,1],['очень',2,3],['очень',1,2],['устал.',3,4]]){
    h.receive({input,inputStart:start+'s',inputEnd:end+'s',inputFinished:true})
  }
  h.receive({turnComplete:true})
  assert.deepEqual(h.events.input,['Я очень очень устал.'])
  humanTurn(h)
  h.receive({input:'Устаревший ответ.',inputStart:'1s',inputEnd:'2s'})
  h.receive({input:'Моя цель — Project Atlas.',inputStart:'6s',inputEnd:'8s',inputLanguage:'en-US',turnComplete:true})
  assert.deepEqual(h.events.input,['Я очень очень устал.','Моя цель — Project Atlas.'])
})

test('speech classified as a barge-in during playback needs review only if it matches the coach',()=>{
  for(const text of ['No rush.',"Yes, I'm ready"]){
    const h=session()
    h.receive({output:"How are you today? No rush.",audio:[pcm(2)]})
    humanTurn(h)
    assert.deepEqual(h.events.interruptions,['How are you today? No rush.'])
    h.receive({interrupted:true,input:text})
    h.receive({output:'The next reply',audio:[pcm(.4)],turnComplete:true})
    assert.deepEqual(h.events.drafts,text==='No rush.'?[text]:[])
    assert.deepEqual(h.events.input,text==='No rush.'?[]:[text])
    assert.deepEqual(h.r.openingHistory,h.events.input)
  }
})

test('barge-in while a coach caption is missing stays outside the client protocol',()=>{
 const checkpoints=[]
 const h=session(48000,{checkpoint:(_r,text)=>checkpoints.push(text)})
 h.receive({audio:[coachVoicePcm(2)]})
 humanTurn(h)
 h.receive({interrupted:true,input:'No rush.'})
 h.receive({output:'Can I help?',audio:[pcm(.4)],turnComplete:true})
 assert.deepEqual(h.events.input,[])
 assert.deepEqual(h.events.drafts,['No rush.'])
 assert.deepEqual(checkpoints,[])
 assert.deepEqual(coachCapturedClientTurns(h.r.history),[])
})

test('a final arriving after a published coach reply remains an editable draft in its original session',()=>{
  const h=session()
  humanTurn(h)
  h.receive({output:'A new question?',audio:[pcm(.5)],turnComplete:true})
  h.clock.advanceTo(2)
  h.receive({input:'Answer to the previous question'})
  h.receive({input:'Answer to the previous question'})
  assert.deepEqual(h.events.input,[])
  assert.deepEqual(h.events.drafts,['Answer to the previous question'])
  assert.deepEqual(h.r.openingHistory,[])
})

test('superseded, expired, paused and previous-connection input cannot use old microphone evidence',()=>{
  for(const reason of ['typed','expired','pause','reconnect','backpressure']){
    const h=session()
    if(reason==='backpressure')h.r.socket.bufferedAmount=300000
    humanTurn(h)
    if(reason==='typed')assert.equal(h.sendText("Yes, I'm ready"),true)
    if(reason==='expired'){
      h.receive({interim:'A partial answer'})
      h.clock.advanceTo(15)
      captureBlock(h)
      assert.equal(h.r.interimInput,'','an expired preview cannot block a planned socket rollover')
      assert.deepEqual(h.events.drafts,['A partial answer'])
    }
    if(reason==='pause')h.r.paused=true
    if(reason==='reconnect')h.preserveUnconfirmedInput(h.r)
    h.receive({input:'No rush.',turnComplete:true})
    assert.deepEqual(h.events.input,reason==='typed'?["Yes, I'm ready"]:[],reason)
  }
})

test('a 192 ms sneeze-like noise does not cancel the greeting or reach the provider',()=>{
  const h=session()
  h.receive({audio:[coachVoicePcm(2)],output:'Full greeting',turnComplete:true})
  for(let i=0;i<12;i++)captureBlock(h,{echo:true})
  for(let i=0;i<6;i++)captureBlock(h,{echo:true,person:t=>.28*Math.sin(2*Math.PI*(750+i*50)*t)})
  for(let i=0;i<8;i++)captureBlock(h,{echo:true})
  assert.deepEqual(h.events.interruptions,[])
  assert.equal(h.r.player.output.gain.value,1)
  assert.ok(transmittedFrames(h).every(frame=>geminiLiveAudioRms(frame)<.005))
  h.clock.advanceTo(3)
  assert.equal(h.clock.heardSamples,48000)
  assert.deepEqual(h.events.final,[{text:'Full greeting',interrupted:false}])
  h.assertLive()
})

test('real overlapping speech retains its first mic block and the next answer uses the original Gemini connection',()=>{
  const h=session()
  h.receive({audio:[coachVoicePcm(2)],output:'Reply in progress'})
  for(let i=0;i<18;i++)captureBlock(h,{echo:true})
  assert.deepEqual(h.events.interruptions,[])
  const startOfSpeech=h.sent.length
  // Give the first block a different pitch, so forwarding only confirmed
  // later blocks cannot pass as having captured the onset of the utterance.
  for(let i=0;i<8;i++){
    const frequency=i===0?656.25:375
    captureBlock(h,{echo:true,person:t=>.27*Math.sin(2*Math.PI*frequency*t)})
  }
  assert.deepEqual(h.events.interruptions,['Reply in progress'])
  assert.equal(h.r.player.playing,false)
  const transmitted=transmittedFrames(h).slice(startOfSpeech)
  assert.ok(transmitted.some(frame=>toneAmplitude(frame,656.25)>.15),
    'the first syllable survives local confirmation')
  h.receive({interrupted:true,input:'I meant next week.'})
  h.receive({turnComplete:true})
  for(let i=0;i<18;i++)captureBlock(h)
  h.receive({audio:[pcm(.5)],output:'Understood, next week.',turnComplete:true})
  h.clock.advanceTo(3)
  assert.deepEqual(h.events.input,['I meant next week.'])
  assert.deepEqual(h.events.final,[
    {text:'Reply in progress',interrupted:true},
    {text:'Understood, next week.',interrupted:false},
  ])
  h.assertLive()
})

test('a quiet caller interrupts stronger echo while contaminated onset stays out of provider audio',()=>{
  const h=session()
  h.receive({audio:[coachVoicePcm(2)],output:'Reply on speakerphone'})
  for(let i=0;i<18;i++)captureBlock(h,{echo:true})
  assert.deepEqual(h.events.interruptions,[])
  assert.ok(transmittedFrames(h).every(frame=>geminiLiveAudioRms(frame)<.005))
  const beforeSpeech=h.sent.length
  // The first quiet syllable is dominated by loudspeaker echo. It may start
  // a local candidate, but sending that raw mixture would violate echo admission.
  // After the confirmed cut, allow the measured acoustic tail to decay.
  // The cut must still happen promptly; only clean human PCM may reach Gemini.
  for(let i=0;i<24;i++){
    const frequency=i===0?1125:375
    captureBlock(h,{echo:true,person:t=>.025*Math.sin(2*Math.PI*frequency*t)})
    if(i===11)assert.equal(h.events.interruptions.length,1,'quiet caller must cut within 384 ms')
  }
  assert.deepEqual(h.events.interruptions,['Reply on speakerphone'])
  assert.equal(h.r.player.playing,false)
  const accepted=transmittedFrames(h).slice(beforeSpeech)
  assert.ok(accepted.length>0)
  assert.ok(accepted.every(frame=>toneAmplitude(frame,1125)<.012),'dominant echo was not uploaded with the quiet first syllable')
  assert.ok(accepted.some(frame=>toneAmplitude(frame,375)>.012),'the sustained caller reaches the same socket after confirmed cut and echo tail')
  h.assertLive()
})

test('multiple loudspeaker reflections do not interrupt the coach or hide the quieter caller',()=>{
  const h=session()
  h.receive({audio:[coachVoicePcm(2)],output:'Whole greeting',turnComplete:true})
  for(let i=0;i<75;i++)captureBlock(h,{paths:roomEcho})
  assert.deepEqual(h.events.interruptions,[],'the direct path and its two reflections are all coach audio')
  assert.equal(h.clock.heardSamples,48000)
  assert.deepEqual(h.events.final,[{text:'Whole greeting',interrupted:false}])
  assert.ok(transmittedFrames(h).every(frame=>geminiLiveAudioRms(frame)<.005))

  h.receive({audio:[coachVoicePcm(2)],output:'Second reply'})
  for(let i=0;i<18;i++)captureBlock(h,{paths:roomEcho})
  const beforeSpeech=h.sent.length
  for(let i=0;i<24;i++){
    const frequency=i===0?1125:625
    captureBlock(h,{paths:roomEcho,person:t=>.025*Math.sin(2*Math.PI*frequency*t)})
    if(i===11)assert.equal(h.events.interruptions.length,1,'quiet caller over reflections must cut within 384 ms')
  }
  assert.deepEqual(h.events.interruptions,['Second reply'])
  assert.equal(h.r.player.playing,false)
  const accepted=transmittedFrames(h).slice(beforeSpeech)
  assert.ok(accepted.length>0)
  assert.ok(accepted.every(frame=>toneAmplitude(frame,1125)<.012),'room-dominated onset stays local')
  assert.ok(accepted.some(frame=>toneAmplitude(frame,625)>.012),'the quieter caller is admitted after the reflections decay')
  h.assertLive()
})

for(const sampleRate of [48000,96000])test('full browser greeting survives room reflections at '+sampleRate+' Hz',()=>{
  const h=session(sampleRate)
  for(let i=0;i<3;i++)captureBlock(h)
  h.receive({audio:[browserGreetingPcm(1.5)],output:'Full browser greeting',turnComplete:true})
  for(let i=0;i<61;i++)captureBlock(h,{paths:roomEcho})
  assert.deepEqual(h.events.interruptions,[])
  assert.deepEqual(h.events.final,[{text:'Full browser greeting',interrupted:false}])
  assert.equal(h.clock.heardSamples,36000)
  assert.ok(transmittedFrames(h).every(frame=>geminiLiveAudioRms(frame)<.005))
  h.assertLive()
})

test('a ten-second provider burst completes only after the audible FIFO tail, without closing voice',()=>{
  const h=session()
  for(let i=0;i<20;i++){
    h.clock.advanceTo(i*.1)
    h.receive({audio:[pcm(.5)],...(i===0?{output:'A complete spoken reply'}:{})})
  }
  h.receive({turnComplete:true})
  assert.ok(h.r.player.pending.length>0)
  assert.equal(h.r.player.playing,true)
  assert.deepEqual(h.events.final,[],'server completion is not audible completion')
  h.assertLive()
  h.clock.advanceTo(12)
  assert.equal(h.clock.heardSamples,10*24000)
  assert.deepEqual(h.events.final,[{text:'A complete spoken reply',interrupted:false}])
  assert.equal(h.events.phases.at(-1),'listening')
  assert.equal(h.r.player.playing,false)
  h.assertLive()
})

test('Safari resumes existing scheduled speech and a held tail without dropping words or ending voice',()=>{
  const h=session()
  h.receive({audio:[pcm(2)],output:'The full Safari reply'})
  h.clock.context.state='suspended'
  h.receive({audio:[pcm(.5),pcm(.5)],turnComplete:true})
  assert.equal(h.r.pendingAudio.length,2)
  assert.deepEqual(h.events.final,[])
  assert.ok(h.events.gestures.includes(true))
  h.clock.context.state='running'
  assert.equal(h.flushPendingAudio(h.r),true)
  assert.equal(h.r.pendingAudio.length,0)
  assert.equal(h.r.pendingAudioChars,0)
  assert.deepEqual(h.events.final,[])
  h.clock.advanceTo(5)
  assert.equal(h.clock.heardSamples,3*24000)
  assert.deepEqual(h.events.final,[{text:'The full Safari reply',interrupted:false}])
  assert.equal(h.events.gestures.at(-1),false)
  h.assertLive()
})

test('a late server interruption cannot discard complete speech still queued for Safari',()=>{
  const h=session()
  h.clock.context.state='suspended'
  h.receive({output:'Check this.',audio:[pcm(.5)],turnComplete:true})
  assert.equal(h.r.player.playing,false)
  assert.equal(h.r.pendingAudio.length,1)
  h.receive({interrupted:true})
  h.clock.context.state='running'
  assert.equal(h.flushPendingAudio(h.r),true)
  h.clock.advanceTo(1)
  assert.equal(h.clock.heardSamples,12000)
  assert.deepEqual(h.events.final,[{text:'Check this.',interrupted:false}])
  h.assertLive()
})

test('Safari can hold a normal reply with more than twenty-four small network packets',()=>{
  const h=session()
  h.clock.context.state='suspended'
  h.receive({audio:Array.from({length:40},()=>pcm(.1)),output:'Held complete reply',turnComplete:true})
  assert.equal(h.r.pendingAudio.length,40)
  assert.deepEqual(h.events.final,[])
  h.clock.context.state='running'
  assert.equal(h.flushPendingAudio(h.r),true)
  h.clock.advanceTo(5)
  assert.equal(h.clock.heardSamples,4*24000)
  assert.deepEqual(h.events.final,[{text:'Held complete reply',interrupted:false}])
  h.assertLive()
})

for(const failure of ['false','throw']){
  test('a '+failure+' append during Safari flush marks the reply incomplete and permits the next turn',()=>{
    const h=session()
    h.clock.context.state='suspended'
    h.receive({audio:[pcm(.5),pcm(.5)],output:'Not completely heard',turnComplete:true})
    const append=h.r.player.append.bind(h.r.player)
    let calls=0
    h.r.player.append=part=>{
      if(++calls!==2)return append(part)
      if(failure==='throw')throw Error('synthetic output failure')
      return false
    }
    h.clock.context.state='running'
    assert.equal(h.flushPendingAudio(h.r),false)
    assert.equal(calls,2)
    assert.deepEqual(h.events.final,[{text:'Not completely heard',interrupted:true}])
    assert.equal(h.r.player.playing,false)
    assert.equal(h.r.pendingAudio.length,0)
    h.assertLive()
    h.r.player.append=append
    h.receive({audio:[pcm(.5)],output:'Next reply',turnComplete:true})
    h.clock.advanceTo(1)
    assert.deepEqual(h.events.final.at(-1),{text:'Next reply',interrupted:false})
    h.assertLive()
  })
}

test('an asynchronous playback failure after provider completion releases the next reply without reconnecting',()=>{
  const h=session()
  h.receive({audio:[pcm(5)],output:'The unfinished reply',turnComplete:true})
  assert.equal(h.r.modelTurnComplete,true)
  assert.ok(h.r.player.pending.length>0)
  h.clock.context.failStart=true
  h.clock.advanceTo(1)
  assert.deepEqual(h.events.final,[{text:'The unfinished reply',interrupted:true}])
  assert.equal(h.r.player.playing,false)
  assert.equal(h.r.audioGate.blocked,false,'the old provider turn boundary was already received')
  h.assertLive()
  h.clock.context.failStart=false
  h.receive({audio:[pcm(.5)],output:'Recovered reply',turnComplete:true})
  assert.equal(h.r.player.playing,true)
  h.clock.advanceTo(2)
  assert.deepEqual(h.events.final.at(-1),{text:'Recovered reply',interrupted:false})
  h.assertLive()
})

test('a failure within an audio plus turnComplete frame stops its remaining parts and preserves the next reply',()=>{
  const h=session(),append=h.r.player.append.bind(h.r.player)
  let calls=0
  h.r.player.append=part=>++calls===2?false:append(part)
  h.receive({audio:[pcm(.5),pcm(.5),pcm(.5)],output:'Partly scheduled reply',turnComplete:true})
  assert.equal(calls,2,'do not append subsequent parts of a discarded reply')
  assert.equal(h.r.speaking,false)
  assert.equal(h.r.player.playing,false)
  assert.equal(h.r.audioGate.blocked,false)
  assert.deepEqual(h.events.final,[{text:'Partly scheduled reply',interrupted:true}])
  assert.equal(h.events.phases.at(-1),'listening')
  h.assertLive()
  h.r.player.append=append
  h.receive({audio:[pcm(.5)],output:'Fresh reply',turnComplete:true})
  h.clock.advanceTo(1)
  assert.deepEqual(h.events.final.at(-1),{text:'Fresh reply',interrupted:false})
  h.assertLive()
})

test('a failed flush of an already complete held turn cannot requeue new PCM into a running context',()=>{
  const h=session(),append=h.r.player.append.bind(h.r.player)
  h.clock.context.state='suspended'
  h.receive({audio:[pcm(.5)],output:'Held reply',turnComplete:true})
  h.clock.context.state='running'
  h.r.player.append=()=>false
  h.receive({audio:[pcm(.5)],turnComplete:true})
  assert.equal(h.r.pendingAudio.length,0,'failed output must not be held again after completion resets flags')
  assert.equal(h.r.player.playing,false)
  assert.equal(h.r.speaking,false)
  assert.equal(h.events.phases.at(-1),'listening')
  assert.deepEqual(h.events.final,[{text:'Held reply',interrupted:true}])
  h.assertLive()
  h.r.player.append=append
})

test('barge-in after provider completion clears the audible tail and accepts the next reply without another acknowledgement',()=>{
  const h=session()
  h.receive({audio:[pcm(5)],output:'A reply the user interrupts',turnComplete:true})
  assert.ok(h.r.player.pending.length>0)
  h.interrupt()
  assert.equal(h.r.player.playing,false)
  assert.equal(h.r.pendingAudio.length,0)
  assert.deepEqual(h.events.final,[{text:'A reply the user interrupts',interrupted:true}])
  h.receive({audio:[pcm(.5)],output:'Answer to the interruption',turnComplete:true})
  assert.equal(h.r.player.playing,true,'the completed old network turn cannot gate the next reply')
  h.clock.advanceTo(1)
  assert.deepEqual(h.events.final.at(-1),{text:'Answer to the interruption',interrupted:false})
  h.assertLive()
})

test('provider interrupted acknowledges a locally discarded reply and enables fresh audio',()=>{
  const h=session(),append=h.r.player.append.bind(h.r.player)
  h.r.player.append=()=>false
  h.receive({audio:[pcm(.5)],output:'A discarded reply'})
  assert.equal(h.r.outputWithoutAudio,true)
  h.receive({interrupted:true})
  assert.equal(h.r.outputWithoutAudio,false,'acknowledged interruption ends the discard state')
  h.r.player.append=append
  h.receive({audio:[pcm(.5)],output:'Reply after acknowledgement',turnComplete:true})
  assert.equal(h.r.player.playing,true)
  h.clock.advanceTo(1)
  assert.deepEqual(h.events.final.at(-1),{text:'Reply after acknowledgement',interrupted:false})
  h.assertLive()
})


test('planned rollover waits for a fresh resumable checkpoint after Google marks the turn nonresumable',()=>{
  const h=session()
  h.r.lastAssistantTurnFinished=true
  const update=value=>h.handleAudio(h.r,JSON.stringify({sessionResumptionUpdate:value}))
  update({resumable:true,newHandle:'first-checkpoint'})
  h.receive({input:'part of a sentence'})
  assert.equal(h.r.checkpointCurrent,true,'unrelated frames preserve the checkpoint')
  h.r.inputText=''
  update({resumable:false})
  h.handleAudio(h.r,JSON.stringify({goAway:{timeLeft:'30s'}}))
  assert.equal(h.r.socket.readyState,1)
  assert.equal(h.r.resumeHandle,'first-checkpoint','a forced drop can still recover the prior checkpoint')
  update({resumable:true,newHandle:'x'.repeat(8193)})
  assert.equal(h.r.checkpointCurrent,false,'a truncated handle would identify the wrong session')
  assert.equal(h.r.socket.readyState,1)
  update({resumable:true,newHandle:'current-checkpoint'})
  assert.equal(h.r.resumeHandle,'current-checkpoint')
  assert.equal(h.r.socket.readyState,3,'proactive rollover starts only after the fresh checkpoint')
})

test('after an abrupt drop outside a checkpoint, a resumed connection surfaces the possible speech gap',()=>{
  const h=session()
  h.r.checkpointCurrent=false
  h.handleAudio(h.r,JSON.stringify({setupComplete:{}}))
  assert.equal(h.events.notices.at(-1),'resumed from previous checkpoint')
  assert.equal(h.events.phases.at(-1),'listening')
  h.assertLive()
})

test('a stale context grant cannot delay, duplicate or add private data to the first cue',()=>{
  const h=session(48000,{geminiLiveStartMessage,geminiLiveContinueMessage,
    loadApprovedContext:()=>assert.fail('Free Live cannot read private context')})
  h.r.introSent=false
  h.propsRef.current.liveContextAccess='signed-synthetic-grant'
  h.r.pendingContext='CLIENT-APPROVED REFERENCE DATA (synthetic)'
  h.handleAudio(h.r,JSON.stringify({setupComplete:{}}))
  h.handleAudio(h.r,JSON.stringify({setupComplete:{}}))
  assert.deepEqual(h.sent,[geminiLiveStartMessage()])
})

test('a new Free transport resumes with a public cue even when legacy props contain private context',()=>{
  const h=session(48000,{geminiLiveStartMessage,geminiLiveContinueMessage,
    loadApprovedContext:()=>assert.fail('Free Live cannot read private context')})
  h.r.introSent=false
  h.r.continuing=true
  h.propsRef.current.liveContextAccess='signed-synthetic-grant'
  h.handleAudio(h.r,JSON.stringify({setupComplete:{}}))
  assert.deepEqual(h.sent,[geminiLiveContinueMessage()])
  const instruction=h.sent[0].clientContent.turns[0].parts[0].text
  assert.match(instruction,/PHASE_ZERO_CLOSED=1/)
  assert.match(instruction,/without a question/)
  // A duplicate provider setup event must not regenerate the continuation.
  h.handleAudio(h.r,JSON.stringify({setupComplete:{}}))
  assert.deepEqual(h.sent,[geminiLiveContinueMessage()])
})

test('socket rollover drains a completed reply and resumes the original credential and handle',()=>{
  const timers=new Map(),sockets=[],sent=[],final=[],drafts=[],voiceSnapshots=[]
  let timerId=0,stops=0
  class MockSocket{
    constructor(url){this.url=url;this.readyState=1;sockets.push(this)}
    close(code){this.readyState=3;this.onclose?.({code})}
  }
  const token={token:'auth_tokens/synthetic-resume',model:'gemini-3.1-flash-live-preview',voiceName:'Orus',
    audioProfile:{version:'hh-coach-audio-identity-v1',personaId:'alex',locale:'en',courseSessionId:'life_direction',voiceName:'Orus',mode:'coaching',silenceDurationMs:900},
    expiresAt:new Date(Date.now()+20*60000).toISOString(),voicePreferences:{volume:8}}
  const r={voiceName:'Orus',personaId:'alex',locale:'en',courseSessionId:'life_direction',ready:true,ended:false,reconnects:0,resumeHandle:'prior-handle',
    lastAssistantTurnFinished:false,modelTurnComplete:true,hadAudio:true,outputText:'Full reply',
    player:{playing:true,setVolume(){},setVoicePreferences(prefs){voiceSnapshots.push(prefs)}},stream:{active:true},
    pendingAudio:[],inputText:'incomplete fragment',bargeDetector:{userActive:false},
    audioGate:new GeminiLiveBargeGate(),duplexCapture:new NativeDuplexCapture()}
  r.duplexCapture.admitted=true
  const code=section('function audioTranscription(','\n\n')+'\n'+
    section('  function preserveUnconfirmedInput(','  function commitInput(')+
    section('  function finishAudibleTurn(','  // A local playback fault')+
    section('  function connect(','  async function getToken(')
  const methods=runInNewContext(directorSidebandInvalidation+'\n'+code+'\n({connect,finishAudibleTurn,maybeReconnectOnGoAway})',{
    WebSocket:MockSocket,geminiLiveSetupForToken,geminiLiveSocketUrl,
    GeminiLiveBargeGate,GeminiLiveBargeDetector,LIVE_START_TIMEOUT_MS:10000,
    notify(){},phaseChange(){},stop(){stops++},flushSideband(){},
    propsRef:{current:{onInputInterim(){},onUnconfirmedInput:text=>drafts.push(text)}},
    t:{reconnecting:'reconnect',connection:'failure',providerAccess:'denied'},
    commitOutput(state){final.push(state.outputText);state.outputText=''},
    interrupt(){assert.fail('complete PCM must not be interrupted by reconnect')},
    sendSocket(_state,packet){sent.push(packet);return true},
    setTimeout(fn,delay){const id=++timerId;timers.set(id,{fn,delay});return id},
    clearTimeout(id){timers.delete(id)},Date,
  })
  methods.connect(r,token)
  assert.deepEqual(voiceSnapshots,[token.voicePreferences],'initial transport applies authenticated voice snapshot')
  r.ready=true
  sockets[0].close(1011)
  assert.equal(r.resumeAfterDrain,true)
  assert.equal(r.reconnects,0)
  assert.equal(r.inputText,'')
  assert.deepEqual(drafts,['incomplete fragment'])
  assert.deepEqual(final,[])
  r.player.playing=false
  methods.finishAudibleTurn(r)
  assert.deepEqual(final,['Full reply'])
  assert.equal(r.reconnects,1)
  assert.equal(r.duplexCapture.admitted,false,'a resumed socket cannot inherit microphone admission')
  const timer=timers.get(r.reconnectTimer)
  assert.ok(timer)
  timer.fn()
  assert.equal(sockets.length,2)
  sockets[1].onopen()
  assert.equal(sockets[1].url,sockets[0].url)
  assert.deepEqual(voiceSnapshots,[token.voicePreferences],'resumption does not reapply or reset voice settings')
  assert.equal(sent.at(-1).setup.sessionResumption.handle,'prior-handle')
  assert.equal(sent.at(-1).setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Orus')
  assert.equal(sent.at(-1).setup.realtimeInputConfig.automaticActivityDetection.silenceDurationMs,900)
  assert.equal(r.audioGate.blocked,false)
  assert.equal(stops,0)
  r.resumeHandle=null
  methods.connect(r,token,{resume:true})
  assert.equal(sockets.length,2,'a failed resumption cannot silently open a fresh session')
  assert.equal(stops,1)
})


test('cold microphone startup connects only after the worklet or fallback can consume frames',async()=>{
  for(const outcome of ['loaded','unavailable','ended-while-loading','ended-then-rejected']){
    const events=[]
    let release,reject
    const loading=new Promise((resolve,fail)=>{release=resolve;reject=fail})
    const node=id=>({id,connect:target=>events.push(id+' → '+target.id)})
    class WorkletNode{constructor(){events.push('worklet node');Object.assign(this,node('worklet'),{port:{}})}}
    const context={
      sampleRate:48000,destination:{id:'destination'},
      audioWorklet:{addModule:()=>{events.push('load');return loading}},
      createMediaStreamSource:()=>{events.push('attach track');return node('mic')},
      createScriptProcessor:()=>{events.push('fallback node');return node('fallback')},
      createGain:()=>Object.assign(node('sink'),{gain:{value:1}}),
    }
    const r={context,stream:{},ended:false,duplexCapture:new NativeDuplexCapture()}
    r.duplexCapture.sample({samples:new Float32Array([.2]),level:.2,frameMs:32,blocked:true,audible:true})
    const install=runInNewContext('('+section('  async function installCapture(','  function retryDirectHandshake(')+')',
      {window:{AudioWorkletNode:WorkletNode},capture(){}})
    const ready=install(r)
    assert.equal(r.duplexCapture.held.length,0,'replacement capture cannot inherit held PCM')
    assert.equal(r.duplexCapture.probing,false)
    assert.deepEqual(events,['load'],'the mic never backs up during the worklet fetch')
    r.ended=outcome.startsWith('ended')
    if(outcome==='unavailable'||outcome==='ended-then-rejected')reject(Error('worklet load failed'))
    else release()
    await ready
    if(r.ended){
      assert.deepEqual(events,['load'],'no capture resources can outlive a stopped session')
      continue
    }
    const kind=outcome==='loaded'?'worklet':'fallback'
    assert.deepEqual(events,['load',kind+' node','sink → destination',kind+' → sink','attach track','mic → '+kind])
    assert.equal(r.sink.gain.value,0)
    assert.equal(r.source.id,'mic')
    assert.equal(r.processor.id,kind)
  }
})

test('browser timer receivers do not interrupt incoming PCM or completion of successive replies',()=>{
  // Native Window timers reject a watchdog instance as their receiver.
  let scheduled=0,cleared=0
  function setTimer(){
    assert.equal(this,undefined,'call the browser timer as a global function')
    return ++scheduled
  }
  function clearTimer(id){
    assert.equal(this,undefined,'clear the browser timer as a global function')
    assert.equal(id,scheduled)
    cleared++
  }
  const BrowserWatchdog=runInNewContext('('+GeminiLiveReplyWatchdog.toString()+')',{
    setTimeout:setTimer,clearTimeout:clearTimer,
  })
  const h=session()
  h.r.replyWatch=new BrowserWatchdog({canFire:()=>true,onStall:()=>assert.fail('unexpected stall')})
  for(const text of ['First answer','Second answer']){
    h.receive({audio:[coachVoicePcm(.5)],output:text,turnComplete:true})
    h.clock.advanceTo(h.clock.context.currentTime+1)
    assert.deepEqual(h.events.final.at(-1),{text,interrupted:false})
  }
  assert.equal(h.clock.heardSamples,24000)
  assert.equal(scheduled,2)
  assert.equal(cleared,2)
  h.assertLive()
})

test('the reply watchdog is idle until a response is expected and defers during active speech or playback',()=>{
  let time=0,id=0,stalls=0,blocked=false
  const timers=new Map()
  const watch=new GeminiLiveReplyWatchdog({
    now:()=>time,schedule:(fn,ms)=>{const key=++id;timers.set(key,{fn,at:time+ms});return key},
    cancel:key=>timers.delete(key),canFire:()=>!blocked,onStall:()=>stalls++,
  })
  function advance(to){
    while(true){
      const next=[...timers].filter(([,v])=>v.at<=to).sort((a,b)=>a[1].at-b[1].at)[0]
      if(!next)break
      time=next[1].at;timers.delete(next[0]);next[1].fn()
    }
    time=to
  }
  advance(20000);assert.equal(stalls,0)
  watch.touch();advance(30000);watch.touch();advance(38000);assert.equal(stalls,0)
  blocked=true;advance(50000);assert.equal(stalls,0)
  blocked=false;advance(51000);assert.equal(stalls,1)
  advance(90000);assert.equal(stalls,1,'no automatic retry loop')
  watch.touch();watch.clear();advance(120000);assert.equal(stalls,1)
})
test('a stalled reply can attempt only one recovery of a valid existing Gemini session',()=>{
  const now=Date.parse('2026-11-25T01:44:00Z')
  const r={ready:true,ended:false,socket:{readyState:1},reconnects:0,
    resumeHandle:'synthetic-checkpoint',liveToken:{expiresAt:'2026-11-25T02:00:00Z'}}
  assert.equal(geminiLiveCanResumeStalledReply(r,now),true)
  for(const patch of [{resumeHandle:null},{stallRecoveryUsed:true},{reconnects:3},
    {ended:true},{socket:{readyState:3}},{liveToken:{expiresAt:'2026-11-25T01:00:00Z'}}]){
    assert.equal(geminiLiveCanResumeStalledReply({...r,...patch},now),false)
  }
  const notices=[],phases=[],closes=[]
  r.socket.close=(...args)=>closes.push(args)
  const recover=runInNewContext(section('  function recoverStalledReply(','  // A local playback fault')+'\nrecoverStalledReply',{
    runtime:{current:r},geminiLiveCanResumeStalledReply:state=>geminiLiveCanResumeStalledReply(state,now),
    notify:notice=>notices.push(notice),phaseChange:phase=>phases.push(phase),
    t:{reconnecting:'resume',replyStalled:'delayed'},
    getToken:()=>assert.fail('no new credential'),connect:()=>assert.fail('no fresh session'),
  })
  recover(r)
  assert.deepEqual(closes,[[1000,'session-resume']])
  assert.equal(r.checkpointCurrent,false,'recovery must disclose the possible speech gap')
  assert.equal(r.stallRecoveryUsed,true)
  recover(r)
  assert.equal(closes.length,1)
  assert.equal(notices.at(-1),'delayed')
  assert.equal(phases.at(-1),'listening')
  assert.equal(r.liveToken.expiresAt,'2026-11-25T02:00:00Z')
})
test('watchdog follows real reply boundaries without minting another credential',()=>{
  const h=session(),events=[]
  h.r.replyWatch={touch:()=>events.push('touch'),clear:()=>events.push('clear')}
  humanTurn(h)
  h.receive({input:'Test user input'})
  assert.equal(events.at(-1),'touch')
  h.receive({audio:[pcm(.5)],output:'Reply',turnComplete:true})
  assert.equal(events.at(-1),'touch')
  h.clock.advanceTo(2)
  assert.equal(events.at(-1),'clear')
  h.assertLive()
  assert.match(component,/r\.replyWatch\?\.clear\(\)\s+try\{r\.abort/)
  assert.match(component,/r\.ready=false\s+r\.replyWatch\?\.clear\(\)/)
  assert.match(component,/!r\.bargeDetector\.userActive&&Date\.now\(\)-\(r\.lastHumanAudioAt\|\|0\)>900/)
})

test('capture graph never attaches after a pause invalidates an in-flight worklet load',async()=>{
  let finish
  const events=[]
  const r={ended:false,stream:{},captureEpoch:0,context:{
    audioWorklet:{addModule:()=>new Promise(resolve=>{finish=resolve})},
    createMediaStreamSource(){assert.fail('obsolete microphone graph attached')},
  }}
  const install=runInNewContext('('+section('  async function installCapture(','  function retryDirectHandshake(')+')',
    {window:{AudioWorkletNode:class{constructor(){events.push('created')}}},capture(){assert.fail('obsolete PCM delivered')}})
  const loading=install(r)
  r.captureEpoch++
  finish()
  assert.equal(await loading,false)
  assert.deepEqual(events,[])
})
test('background capture and playback are gated while the same session is paused',()=>{
  const h=session()
  h.r.paused=true
  h.clock.context.state='suspended'
  h.capture(h.r,new Float32Array(1536).fill(.2))
  assert.equal(h.sent.length,0)
  h.receive({audio:[pcm(.5)],output:'A held reply',turnComplete:true})
  assert.equal(h.r.pendingAudio.length,1)
  assert.equal(h.events.final.length,0)
  assert.equal(h.events.gestures.length,0)
  assert.equal(h.r.liveToken.token,'auth_tokens/synthetic-existing-session')
  h.r.paused=false
  h.clock.context.state='running'
  assert.equal(h.flushPendingAudio(h.r),true)
  h.clock.advanceTo(1)
  assert.deepEqual(h.events.final,[{text:'A held reply',interrupted:false}])
  h.assertLive()
})
test('visibility pause parks microphone and preserves same socket, token and history; pagehide closes only transport',()=>{
  const track={enabled:true,readyState:'live',stop(){this.readyState='ended'}}
  const sent=[],closed=[],phases=[],notices=[]
  const token={token:'auth_tokens/existing',expiresAt:'2099-01-01T00:00:00Z'}
  const socket={close:(...args)=>closed.push(args)}
  const history=[{role:'user',content:'My name is Jane'}]
  const r={ready:true,ended:false,introSent:true,liveToken:token,resumeHandle:'checkpoint',
    reconnects:0,history,socket,stream:{getAudioTracks:()=>[track],getTracks:()=>[track]},
    context:{suspend:()=>Promise.resolve()},player:{setVolume(){}},pendingMic:[1],
    replyWatch:{clear(){}},modelTurnComplete:true,duplexCapture:new NativeDuplexCapture()}
  r.duplexCapture.sample({samples:new Float32Array([.2]),level:.2,frameMs:32,blocked:true,audible:true})
  const methods=runInNewContext(directorSidebandInvalidation+'\n'+section('  function pauseSession(','  function interrupt(){')+
    '\n({pauseSession,parkPausedSocket})',{
    ordinaryIdleParkedTurn,runtime:{current:r},propsRef:{current:{}},GeminiLiveBargeDetector,Date,
    phaseChange:value=>phases.push(value),notify:value=>notices.push(value),
    t:{resumeUnavailable:'unavailable'},sendSocket:(_r,p)=>sent.push(p),
    preserveUnconfirmedInput(){},retainFinalizedInput(){},setAudioNeedsGesture(){},clearTimeout(){},
    interrupt(){assert.fail('complete reply must not be discarded')}
  })
  assert.equal(methods.pauseSession(),true)
  assert.equal(r.duplexCapture.held.length,0,'pause releases buffered speculative microphone frames')
  assert.equal(r.duplexCapture.probing,false)
  assert.equal(r.paused,true)
  assert.equal(track.enabled,false)
  assert.equal(track.readyState,'ended','every pause releases the possibly zombie iOS track')
  assert.equal(r.socket,socket)
  assert.equal(r.liveToken,token)
  assert.equal(r.history,history)
  assert.equal(sent.length,1)
  assert.equal(sent[0].realtimeInput.audioStreamEnd,true)
  const stableEpoch=r.pauseEpoch
  methods.pauseSession()
  assert.equal(r.pauseEpoch,stableEpoch,'duplicate lifecycle event does not invalidate a stable pause')
  assert.equal(sent.length,1)
  assert.equal(closed.length,0)
  methods.pauseSession({disconnect:true})
  assert.equal(track.readyState,'ended')
  assert.equal(r.socket,null)
  assert.equal(r.resumePending,true)
  assert.equal(r.resumeUnavailable,false)
  assert.equal(r.liveToken,token)
  assert.equal(r.resumeHandle,'checkpoint')
  assert.equal(r.history,history)
  assert.equal(closed.length,1)
  assert.equal(phases.at(-1),'paused')
})
function pausedMicrophoneHarness({muted=false,frames=true,pending=false}={}){
  const makeTrack=()=>({enabled:false,readyState:'live',muted:false,stop(){this.readyState='ended'}})
  const makeStream=track=>({getAudioTracks:()=>[track],getTracks:()=>[track]})
  const oldTrack=makeTrack(),track=makeTrack()
  track.muted=muted
  const oldStream=makeStream(oldTrack),stream=makeStream(track)
  const socket={readyState:1},history=[{role:'user',content:'My name is Jane'}]
  const token={token:'auth_tokens/existing',expiresAt:'2099-01-01T00:00:00Z'}
  const r={paused:true,pauseEpoch:1,ready:true,stream:oldStream,
    context:{state:'running',resume:()=>Promise.resolve(),suspend:()=>Promise.resolve(),sampleRate:48000},
    player:{setVolume(){}},socket,liveToken:token,history,pausedPhase:'listening'}
  const phases=[],notices=[],timers=new Map()
  let calls=0,installations=0,releaseMic,emitFrame
  const document={visibilityState:'visible'}
  const methods=runInNewContext(directorSidebandInvalidation+'\n'+section('  function pauseSession(','  function interrupt(){')+
    '\n({resumePausedSession,pauseSession})',{
    ordinaryIdleParkedTurn,waitForParkedProviderTurn,runtime:{current:r},propsRef:{current:{enabled:true,canStart:true}},document,
    navigator:{mediaDevices:{getUserMedia(){
      calls++
      return pending?new Promise(resolve=>{releaseMic=()=>resolve(stream)}):Promise.resolve(stream)
    }}},prepareCoachIos27LiveDuplex(){},activateCoachIos27LiveDuplex(){},
    GeminiLivePcmResampler,GeminiLiveBargeDetector,Date,
    phaseChange:value=>phases.push(value),notify:value=>notices.push(value),
    t:{resumeUnavailable:'unavailable',micRecovering:'restoring mic',micResumeFailed:'mic failed'},
    watchMicrophone(){},installCapture:async(_r,onFrame)=>{
      installations++;emitFrame=()=>onFrame(new Float32Array([.1]))
      return true
    },setTimeout(fn,ms){const id={};timers.set(id,{fn,ms});return id},
    clearTimeout:id=>timers.delete(id),setAudioNeedsGesture(){},
    flushPendingAudio(){},flushSideband(){},preserveUnconfirmedInput(){},retainFinalizedInput(){},
    scheduleReconnect(){assert.fail('healthy socket must not reconnect')},
    getToken(){assert.fail('resume must never mint a token')},
    handleAudio(){assert.fail('greeting must not replay')},
  })
  return {r,oldTrack,track,stream,socket,token,history,phases,notices,document,
    methods,frames,get calls(){return calls},get installations(){return installations},
    releaseMic:()=>releaseMic?.(),frame:()=>emitFrame?.(),expire:()=>{
      for(const [id,timer] of [...timers]){timers.delete(id);timer.fn()}
    }}
}
test('Play replaces a formally live but silent iOS mic and waits for real frames on the same socket',async()=>{
  const h=pausedMicrophoneHarness()
  const result=h.methods.resumePausedSession(h.r)
  await settleResume()
  assert.equal(h.calls,1)
  assert.equal(h.oldTrack.readyState,'ended')
  assert.equal(h.installations,1)
  assert.equal(h.r.paused,true,'no Listening before capture delivers a frame')
  assert.equal(h.track.enabled,true)
  assert.ok(!h.phases.includes('listening'))
  h.frame()
  assert.equal(await result,true)
  assert.equal(h.r.paused,false)
  assert.equal(h.r.stream,h.stream)
  assert.equal(h.r.socket,h.socket)
  assert.equal(h.r.liveToken,h.token)
  assert.equal(h.r.history,h.history)
  assert.equal(h.phases.at(-1),'listening')
})
test('muted or stalled replacement capture remains paused, releases hardware and offers retry',async()=>{
  for(const muted of [false,true]){
    const h=pausedMicrophoneHarness({muted})
    const result=h.methods.resumePausedSession(h.r)
    await settleResume()
    if(muted)h.frame()
    h.expire()
    assert.equal(await result,false)
    assert.equal(h.r.paused,true)
    assert.equal(h.track.readyState,'ended')
    assert.ok(!h.phases.includes('listening'))
    assert.equal(h.notices.at(-1),'mic failed')
    assert.equal(h.r.history,h.history)
    assert.equal(h.r.socket,h.socket)
    assert.equal(h.r.resumeInFlight,false)
  }
})
test('a second hide invalidates a pending microphone permission and stops its late stream',async()=>{
  const h=pausedMicrophoneHarness({pending:true})
  const result=h.methods.resumePausedSession(h.r)
  h.document.visibilityState='hidden'
  h.methods.pauseSession()
  h.releaseMic()
  assert.equal(await result,false)
  assert.equal(h.track.readyState,'ended')
  assert.equal(h.installations,0)
  assert.equal(h.r.paused,true)
  assert.equal(h.r.resumeInFlight,false)
  assert.ok(!h.phases.includes('listening'))
  assert.equal(h.r.socket,h.socket)
  assert.equal(h.r.history,h.history)
})
test('a stalled permission prompt times out and its late stream is stopped',async()=>{
  const h=pausedMicrophoneHarness({pending:true})
  const result=h.methods.resumePausedSession(h.r)
  h.expire()
  assert.equal(await result,false)
  assert.equal(h.r.resumeInFlight,false)
  h.releaseMic()
  await settleResume()
  assert.equal(h.track.readyState,'ended')
  assert.equal(h.installations,0)
  assert.equal(h.r.paused,true)
  assert.equal(h.notices.at(-1),'mic failed')
  assert.equal(h.r.history,h.history)
})
test('page lifecycle routes visibility and pagehide to pause, retaining explicit stop on unmount',()=>{
  const lifecycle=section('  useEffect(()=>{\n    const onHidden=', '  const nativeSelected=')
  assert.match(lifecycle,/visibilityState==='hidden'\)pauseSession\(\)/)
  assert.match(lifecycle,/onPageHide=event=>pauseSession\(\{disconnect:event\?\.persisted!==true\}\)/)
  assert.match(lifecycle,/removeEventListener\('pagehide',onPageHide\)[\s\S]*stop\(\)/)
  assert.match(component,/if\(runtime\.current\?\.paused\)\{[\s\S]*?void resumePausedSession\(runtime\.current\)/)
})

test('a delayed close event cannot turn a dead socket into a listening microphone',async()=>{
  const socket={readyState:3}
  const r={paused:true,ended:false,ready:true,socket,reconnects:0,modelTurnComplete:true}
  const notices=[]
  const resume=runInNewContext(section('  function parkPausedSocket(','  function interrupt(){')+'\nresumePausedSession',{
    propsRef:{current:{enabled:true,canStart:true}},document:{visibilityState:'visible'},Date,
    preserveUnconfirmedInput(){},retainFinalizedInput(){},notify:text=>notices.push(text),t:{resumeUnavailable:'unavailable'},
    navigator:{mediaDevices:{getUserMedia(){assert.fail('must not reopen a mic on a dead socket without a checkpoint')}}}
  })
  assert.equal(await resume(r),false)
  assert.equal(r.socket,null)
  assert.equal(r.ready,false)
  assert.equal(r.paused,true)
  assert.equal(notices.at(-1),'unavailable')
})

test('temporary resume timeout preserves the original checkpoint for explicit retry',()=>{
  const notices=[],closed=[]
  const token={expiresAt:'2099-01-01T00:00:00Z'}
  const r={ended:false,paused:true,socket:{close:(...args)=>closed.push(args)},
    resumeHandle:'same-checkpoint',liveToken:token,reconnects:1,modelTurnComplete:true}
  const fail=runInNewContext(section('  function parkPausedSocket(','  async function resumePausedSession(')+
    '\nfailPausedResume',{Date,pauseSession(){},preserveUnconfirmedInput(){},retainFinalizedInput(){},
      notify:value=>notices.push(value),t:{resumeUnavailable:'unavailable',resumeRetry:'retry'}})
  fail(r)
  assert.equal(r.resumeUnavailable,false)
  assert.equal(r.resumePending,true)
  assert.equal(r.resumeHandle,'same-checkpoint')
  assert.equal(r.liveToken,token)
  assert.equal(r.reconnects,1)
  assert.equal(r.socket,null)
  assert.equal(notices.at(-1),'retry')
  assert.equal(closed.length,1)
  fail(r,{denied:true})
  assert.equal(r.resumeUnavailable,true)
  assert.equal(notices.at(-1),'unavailable')
})

test('offline Play does not reopen capture or spend a reconnect',async()=>{
  const r={paused:true,ended:false,resumePending:true,resumeHandle:'checkpoint',reconnects:1,
    liveToken:{expiresAt:'2099-01-01T00:00:00Z'}}
  const notices=[]
  const resume=runInNewContext(section('  async function resumePausedSession(','  function interrupt(){')+
    '\nresumePausedSession',{
      propsRef:{current:{enabled:true,canStart:true}},document:{visibilityState:'visible'},
      navigator:{onLine:false,mediaDevices:{getUserMedia(){assert.fail('offline capture')}}},
      notify:value=>notices.push(value),t:{resumeRetry:'retry'},Date
    })
  assert.equal(await resume(r),false)
  assert.equal(r.paused,true)
  assert.equal(r.reconnects,1)
  assert.equal(r.resumeUnavailable,undefined)
  assert.equal(notices.at(-1),'retry')
})

test('expired parked credential remains paused and enables explicit text fallback',async()=>{
  const notices=[]
  const r={paused:true,ended:false,resumePending:true,resumeHandle:'checkpoint',reconnects:0,
    liveToken:{expiresAt:'2000-01-01T00:00:00Z'}}
  const resume=runInNewContext(section('  async function resumePausedSession(','  function interrupt(){')+
    '\nresumePausedSession',{
    propsRef:{current:{enabled:true,canStart:true}},document:{visibilityState:'visible'},Date,
    notify:text=>notices.push(text),t:{resumeUnavailable:'unavailable'}
  })
  assert.equal(await resume(r),false)
  assert.equal(r.resumeUnavailable,true)
  assert.equal(r.paused,true)
  assert.equal(notices.at(-1),'unavailable')
})


test('text-only completed live reply is not silently treated as spoken',()=>{
  const h=session()
  h.receive({output:'This reply has no PCM',turnComplete:true})
  assert.equal(h.events.final.at(-1).interrupted,true)
  assert.equal(h.events.notices.at(-1),'missing audio')
  h.assertLive()
  h.receive({audio:[pcm(.5)],output:'Next reply',turnComplete:true})
  h.clock.advanceTo(h.clock.context.currentTime+1)
  assert.equal(h.events.final.at(-1).interrupted,false)
  h.assertLive()
})
test('standard MIME whitespace does not discard 24 kHz PCM',()=>{
  const data=pcm(.1)
  const read=mimeType=>readGeminiLiveServerMessage(JSON.stringify({serverContent:{modelTurn:{parts:[{inlineData:{mimeType,data}}]}}})).audio
  assert.deepEqual(read('audio/pcm; rate=24000'),[data])
  assert.deepEqual(read('audio/pcm; rate = 24000'),[data])
  assert.deepEqual(read('audio/pcm; rate=16000'),[])
  assert.deepEqual(read('audio/mp3'),[])
})


test('running audio primes the duplex route once and corrects later category drift without another button',async()=>{
  const writes=[]
  let category='play-and-record'
  const audioSession={
    get type(){return category},
    set type(value){category=value;writes.push(value)},
  }
  const h=session(48000,{
    navigator:{userAgent:'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15',audioSession},
    document:{visibilityState:'visible'},
  })
  const reply=()=>{
    h.receive({audio:[coachVoicePcm(.25)],output:'Audible reply',turnComplete:true})
    h.clock.advanceTo(h.clock.context.currentTime+.5)
  }
  reply()
  // Safari coalesces writes in one task. Explicitly let the scheduled category change run.
  await nextTimer(0)
  assert.deepEqual(writes,['auto','play-and-record'])
  reply()
  assert.deepEqual(writes,['auto','play-and-record'])
  category='ambient'
  reply()
  assert.deepEqual(writes,['auto','play-and-record','play-and-record'])
  assert.equal(h.clock.heardSamples,18000)
  h.assertLive()
  assert.doesNotMatch(component,/data-coach-live-resume-audio|resumeAudioByTap/)
})

test('suspended PCM is resumed automatically on the existing live session',async()=>{
  const h=session()
  h.clock.context.state='suspended'
  h.clock.context.resume=()=>{h.clock.context.state='running';return Promise.resolve()}
  h.receive({audio:[pcm(.5)],output:'Automatic audio',turnComplete:true})
  await settleResume()
  h.clock.advanceTo(2)
  assert.equal(h.clock.heardSamples,12000)
  assert.equal(h.events.final.at(-1).interrupted,false)
  h.assertLive()
})

function hardwareSession(environment={}){
  const audioSession=Object.assign(new EventTarget(),{state:'active',type:'play-and-record'})
  const document={visibilityState:'visible'}
  const h=session(48000,{navigator:{audioSession},document,...environment})
  h.watch()
  function hardwareState(state){
    audioSession.state=state
    audioSession.dispatchEvent(new Event('statechange'))
  }
  return {...h,hardwareState,document}
}

test('hardware reactivation alone plays the entire held reply after a failed resume',async()=>{
  const h=hardwareSession(),context=h.clock.context
  context.state='interrupted'
  let attempts=0
  context.resume=()=>{
    attempts++
    if(attempts===1)return Promise.reject(Error('hardware is busy'))
    context.state='running'
    return Promise.resolve()
  }
  h.receive({audio:[coachVoicePcm(.5)],output:'Held voice',turnComplete:true})
  await settleResume()
  assert.equal(attempts,1)
  assert.equal(h.r.pendingAudio.length,1)
  h.hardwareState('interrupted')
  h.hardwareState('active')
  await settleResume()
  assert.equal(attempts,2)
  h.clock.advanceTo(1)
  assert.equal(h.clock.heardSamples,12000)
  assert.ok(h.clock.sources[0].buffer.getChannelData(0).some(sample=>sample>.1))
  assert.deepEqual(h.events.final,[{text:'Held voice',interrupted:false}])
  h.assertLive()
})

test('hardware reactivation supersedes a pending resume once and ignores its late rejection',async()=>{
  const h=hardwareSession(),context=h.clock.context
  context.state='interrupted'
  const attempts=[]
  context.resume=()=>new Promise((resolve,reject)=>attempts.push({resolve,reject}))
  h.receive({audio:[coachVoicePcm(.5)],output:'Only once',turnComplete:true})
  assert.equal(attempts.length,1)
  h.hardwareState('interrupted')
  h.hardwareState('active')
  h.hardwareState('active')
  assert.equal(attempts.length,2)
  context.state='running'
  attempts[1].resolve()
  await settleResume()
  const noticesBefore=h.events.notices.slice()
  attempts[0].reject(Error('obsolete hardware interruption'))
  await settleResume()
  assert.deepEqual(h.events.notices,noticesBefore)
  assert.equal(h.events.gestures.at(-1),false)
  h.clock.advanceTo(1)
  assert.equal(h.clock.heardSamples,12000)
  assert.deepEqual(h.events.final,[{text:'Only once',interrupted:false}])
  h.assertLive()
})

test('active hardware cannot resume a hidden, paused, replaced or aborted live session',()=>{
  for(const state of ['hidden','paused','replaced','aborted']){
    const h=hardwareSession()
    h.clock.context.state='interrupted'
    let attempts=0
    h.clock.context.resume=()=>{attempts++;return Promise.resolve()}
    h.hardwareState('interrupted')
    if(state==='hidden')h.document.visibilityState='hidden'
    if(state==='paused')h.r.paused=true
    if(state==='replaced')h.runtime.current=null
    if(state==='aborted')h.r.abort.abort()
    h.hardwareState('active')
    assert.equal(attempts,0,state)
  }
})

test('a completed reply drains after the old socket closes and before resumption',async()=>{
  const reconnects=[]
  const h=hardwareSession({scheduleReconnect:r=>reconnects.push(r)})
  const context=h.clock.context
  context.state='interrupted'
  context.resume=()=>Promise.reject(Error('hardware is busy'))
  h.receive({audio:[coachVoicePcm(.5)],output:'Tail before reconnect',turnComplete:true})
  await settleResume()
  // These are the states set by the actual close handler in the socket rollover test.
  h.r.ready=false
  h.r.socket.readyState=3
  h.r.resumeAfterDrain=true
  h.hardwareState('interrupted')
  context.resume=()=>{context.state='running';return Promise.resolve()}
  h.hardwareState('active')
  await settleResume()
  assert.equal(reconnects.length,0)
  h.clock.advanceTo(1)
  assert.equal(h.clock.heardSamples,12000)
  assert.deepEqual(h.events.final,[{text:'Tail before reconnect',interrupted:false}])
  assert.equal(reconnects.length,1)
  assert.equal(reconnects[0],h.r)
})


test('post-barge reply deadline preempts an existing 18-second timer and follows real speech',()=>{
  let now=0,serial=0,stalls=0
  const timers=new Map()
  const watch=new GeminiLiveReplyWatchdog({
    now:()=>now,schedule:(fn,ms)=>{const id=++serial;timers.set(id,{fn,at:now+ms});return id},
    cancel:id=>timers.delete(id),canFire:()=>true,onStall:()=>stalls++,
  })
  function advance(to){
    while(true){
      const next=[...timers].filter(([,v])=>v.at<=to).sort((a,b)=>a[1].at-b[1].at)[0]
      if(!next)break
      now=next[1].at;timers.delete(next[0]);next[1].fn()
    }
    now=to
  }
  watch.touch();advance(1000);watch.touch(5000)
  advance(3000);watch.touch(5000)
  advance(7999);assert.equal(stalls,0)
  advance(8000);assert.equal(stalls,1,'five seconds from last real speech, not 18 seconds from the old reply')
  advance(60000);assert.equal(stalls,1,'never loop a provider recovery')
  watch.touch(5000);watch.clear();advance(70000);assert.equal(stalls,1)
})

test('old post-barge PCM and empty turn boundaries cannot commit the human turn or return to idle',()=>{
  const h=session(),watch=[]
  h.r.replyWatch={touch:ms=>watch.push(ms??18000),clear:()=>watch.push('clear')}
  h.receive({audio:[pcm(2)],output:'Old reply'})
  humanTurn(h)
  h.receive({input:'I meant next week.'})
  assert.equal(watch.at(-1),5000)
  const before=watch.length
  h.receive({audio:[pcm(.5)],output:'Old tail',turnComplete:true})
  h.receive({turnComplete:true})
  assert.equal(watch.length,before,'old audio/boundaries cannot postpone recovery')
  assert.equal(h.r.lastAssistantTurnFinished,false)
  assert.equal(h.r.awaitingBargeReply,true)
  assert.equal(h.r.inputText,'I meant next week.')
  assert.deepEqual(h.events.input,[])
  assert.equal(h.r.player.playing,false)
  h.receive({audio:[pcm(.5)],output:'Understood, next week.',turnComplete:true})
  assert.equal(h.r.awaitingBargeReply,false)
  assert.equal(h.r.postBarge,false)
  h.clock.advanceTo(3)
  assert.deepEqual(h.events.input,['I meant next week.'])
  assert.deepEqual(h.events.final,[
    {text:'Old reply',interrupted:true},
    {text:'Understood, next week.',interrupted:false},
  ])
  assert.equal(watch.at(-1),'clear')
  h.assertLive()
})

test('provider acknowledgement without PCM retains the short deadline; delayed ASR cannot extend it',()=>{
  const h=session(),watch=[]
  h.r.replyWatch={touch:ms=>watch.push(ms??18000),clear:()=>watch.push('clear')}
  h.receive({audio:[pcm(2)],output:'Old reply'})
  humanTurn(h)
  h.receive({interrupted:true,input:'No,'})
  assert.equal(watch.at(-1),5000)
  const before=watch.length
  h.receive({input:'next week'})
  h.receive({turnComplete:true})
  assert.equal(watch.length,before)
  assert.equal(h.r.awaitingBargeReply,true)
  assert.equal(h.r.inputText,'No, next week')
  assert.equal(h.r.lastAssistantTurnFinished,false)
  assert.deepEqual(h.events.input,[])
  h.assertLive()
})

test('only completed live character text enters the bounded signature observation set',()=>{
  const h=session()
  const line=getCoachCharacterSignature('genie')[0]
  h.receive({audio:[pcm(.5)],output:line.en,turnComplete:true})
  assert.equal(h.r.characterSeenIds.size,0,'do not count the still-playing response')
  h.clock.advanceTo(2)
  assert.ok(h.r.characterSeenIds.has(line.id))
  const next=getCoachCharacterSignature('genie')[1]
  h.receive({audio:[pcm(.5)],output:next.en})
  h.receive({interrupted:true})
  assert.equal(h.r.characterSeenIds.has(next.id),false)
})

// Archive loading, including a never-resolving or failed fetch, is not a voice
// transport state. Exercise actual input, output and capture callbacks.
test('private archive read never blocks microphone, playback or next voice turn',async()=>{
 for(const outcome of ['pending','success','failure']){
  const h=session(),oldToken=h.r.liveToken,oldSocket=h.r.socket
  let deliver,fail
  const lookup=new Promise((resolve,reject)=>{deliver=resolve;fail=reject})
  h.propsRef.current.onInputFinal=text=>{
    h.events.input.push(text)
    if(text==='Remember our previous session')void lookup.catch(()=>{})
    return false
  }
  humanTurn(h)
  h.receive({input:'Remember our previous session'})
  h.receive({output:'We can continue talking.',audio:[pcm(.4)],turnComplete:true})
  assert.equal(h.r.history.at(-1).content,'Remember our previous session')
  h.clock.advanceTo(1)
  assert.equal(h.events.final.at(-1).text,'We can continue talking.')
  assert.ok(h.clock.heardSamples>0,'coach audio plays while archive is pending')
  humanTurn(h)
  assert.ok(h.sent.length>0,'microphone PCM is delivered while archive is pending')
  // End the synthetic human audio onset before the next provider reply.
  for(let i=0;i<40;i++)h.capture(h.r,new Float32Array(1536))
  if(outcome==='success')deliver('Private owner recap')
  if(outcome==='failure')fail(Error('archive unavailable'))
  await settleResume()
  h.receive({input:'Here is my next question'})
  h.receive({output:'Let us explore that.',audio:[pcm(.4)],turnComplete:true})
  h.clock.advanceTo(3)
  assert.equal(h.events.final.at(-1).text,'Let us explore that.')
  assert.deepEqual(h.events.input,['Remember our previous session','Here is my next question'])
  assert.equal(h.r.liveToken,oldToken)
  assert.equal(h.r.socket,oldSocket)
  assert.equal(h.events.phases.at(-1),'listening')
  h.assertLive()
 }
})

test('the first verified course clock ACK waits for the right speaker without forwarding UI state',async()=>{
  const {courseRelayRecoveryFields}=await import('../lib/coaching/clarity-relay-recovery-client.mjs')
  const {createClarityRelayClient}=await import('../lib/coaching/clarity-relay-client.mjs')
  const {createAntiStressRelayClient}=await import('../lib/coaching/anti-stress-relay-client.mjs')
  const connect=section('  async function connectCourseRelay(r){','  function stopAcquaintanceMedia(')
  const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
  for(const [therapy,waiting,phase] of [[false,true,'listening'],[false,false,'thinking'],[true,false,'thinking']]){
    const courseSessionId=therapy?'anti_stress_ground':'clarity_day_1'
    const selection={accountId:id(1),runId:id(2),protocolId:id(3),day:1,sessionId:courseSessionId,expectedTemplateVersion:'edition-7'}
    const run={therapyMode:therapy,claritySelection:selection,courseSessionId,personaId:'mira',locale:'en',dialogueRelease:'fixed',abort:new AbortController()}
    const phases=[],acknowledged=[]
    let starts=0,prepares=0
    const fetchRecovery=async (_path,request)=>{
      prepares++
      assert.equal(JSON.parse(request.body).expectedTemplateVersion,'edition-7')
      return {ok:true,json:async()=>({protocolId:id(3),recoveryProof:'bound-proof',awaitClientTurn:waiting})}
    }
    const start=runInNewContext(connect+'\nconnectCourseRelay',{
      runtime:{current:run},phaseChange:value=>phases.push(value),
      propsRef:{current:{onSessionStart:()=>starts++,
        [therapy?'onTherapyRelayClock':'onClarityRelayClock'](ack){acknowledged.push(ack.status);return true}}},
      courseRelayRecoveryFields:options=>courseRelayRecoveryFields(options,fetchRecovery),
      [therapy?'connectAntiStressBrowserRelay':'connectClarityBrowserRelay']:({selection,onClock})=>{
        const transport=therapy?createAntiStressRelayClient(selection):createClarityRelayClient(selection)
        const entry=JSON.parse(transport.entry),prefix=therapy?'hh_anti_stress_':'hh_clarity_'
        assert.deepEqual(Object.keys(entry.body).sort(),['personaId','locale','courseSessionId','consent','voiceConsent','trainingUseConsent',
          ...(therapy?[]:['dialogueRelease','recoveryProof','expectedTemplateVersion'])].sort())
        assert.equal(entry.body.trainingUseConsent,!therapy)
        assert.equal(therapy?entry.expectedTemplateVersion:entry.body.expectedTemplateVersion,'edition-7')
        if(!therapy)assert.equal(entry.body.recoveryProof,'bound-proof')
        const receive=(type,fields)=>transport.receive(JSON.stringify({type:prefix+type,...fields}))
        receive('selection',{runId:id(2),day:1,protocolId:id(3),...(therapy?{sessionId:courseSessionId}:{})})
        receive('ready',{decision:'continue'})
        transport.consent({foreground:true,explicitPlay:true})
        for(const elapsedMs of [5000,6000]){
          const ack=receive('clock',{day:1,elapsedMs,status:'active',visitId:id(4),coachId:'mira'})
          assert.equal(onClock(ack),true)
        }
        return transport
      },
    })
    await start(run)
    assert.equal(prepares,therapy?0:1)
    assert.deepEqual(acknowledged,['active','active'])
    assert.equal(starts,1)
    assert.deepEqual(phases,[phase])
    assert.equal(run.ready,true)
  }
})


test('explicit speaker-safe opt-out drops all loud microphone frames until playback and tail end',()=>{
 const h=session(48000,{}, {allowAcousticBargeIn:false})
 h.receive({audio:[coachVoicePcm(1)],output:'Rate your tension from zero to ten.',turnComplete:true})
 for(let i=0;i<29;i++)captureBlock(h,{paths:[[.07,.9],[.11,.5]],person:t=>.1*Math.sin(2*Math.PI*375*t)})
 assert.equal(h.sent.length,0)
 assert.deepEqual(h.events.interruptions,[])
 h.receive({input:'Rate your tension from zero to ten.'})
 h.clock.advanceTo(1.3)
 captureBlock(h,{person:t=>.15*Math.sin(2*Math.PI*320*t)})
 assert.equal(h.sent.length,0,'650 ms tail blocks even loud leakage')
 h.clock.advanceTo(1.8)
 humanTurn(h)
 h.receive({input:'Seven.',turnComplete:true})
 assert.deepEqual(h.events.input,['Seven.'])
 assert.ok(h.sent.length>0)
 h.assertLive()
})

test('speaker-safe mode retains explicit interrupt and then accepts a real answer',()=>{
 const h=session(48000,{}, {allowAcousticBargeIn:false})
 h.receive({audio:[coachVoicePcm(2)],output:'Coach question',turnComplete:true})
 h.clock.advanceTo(.3);h.interrupt()
 captureBlock(h,{person:t=>.2*Math.sin(2*Math.PI*320*t)})
 assert.equal(h.sent.length,0)
 h.clock.advanceTo(1.1);humanTurn(h)
 assert.ok(h.sent.length>0,'real speech after the acoustic tail reaches provider')
 assert.ok(h.r.inputEvidence,'actual successfully sent microphone evidence')
 // The interrupted model can still emit an empty old boundary. Keep the
 // recognized answer pending until the actual new provider reply arrives.
 h.receive({input:'My answer.',turnComplete:true})
 assert.deepEqual(h.events.input,[],'old empty boundary is not a reply')
 assert.equal(h.r.inputText,'My answer.')
 h.receive({audio:[coachVoicePcm(.5)],output:'Thank you.',turnComplete:true})
 h.clock.advanceTo(h.clock.context.currentTime+1)
 assert.deepEqual(h.events.input,['My answer.'])
 assert.deepEqual(h.events.interruptions,['Coach question'])
 h.assertLive()
})

test('all common Live sessions retain final speech fragments until the provider boundary',()=>{
 for(const [locale,a,b,expected] of [['ru','Не семь,','а четыре','Не семь, а четыре'],['en','Not seven,','but four','Not seven, but four'],['es','No siete,','sino cuatro','No siete, sino cuatro']]){
  const h=session();h.r.locale=locale
  humanTurn(h)
  h.receive({input:a,inputStart:'1s',inputEnd:'2s'})
  h.receive({output:'Acknowledge',audio:[pcm(.5)]})
  assert.deepEqual(h.events.input,[],'first coach output must not close the client caption')
  h.receive({input:b,inputStart:'2s',inputEnd:'3s',turnComplete:true})
  assert.deepEqual(h.events.input,[expected])
  assert.equal(h.r.openingHistory.at(-1),expected)
 }
})
test('unfinished or contradictory common Live captions are never confirmed protocol answers',()=>{
 const h=session();h.r.locale='ru';humanTurn(h)
 h.receive({input:'Да',inputStart:'1s',inputEnd:'2s'})
 h.receive({interim:'но не сейчас',output:'Wait',audio:[pcm(.5)],turnComplete:true})
 assert.deepEqual(h.events.input,[])
 h.receive({turnComplete:true})
 assert.deepEqual(h.events.input,[])
 assert.ok(h.events.drafts.at(-1).includes('но не сейчас'))
 assert.ok(h.events.notices.includes('repeat phrase'))
 const overlap=session();overlap.r.locale='ru';humanTurn(overlap)
 overlap.receive({input:'Семь',inputStart:'1s',inputEnd:'3s'})
 overlap.receive({input:'Четыре',inputStart:'2s',inputEnd:'4s',turnComplete:true})
 assert.deepEqual(overlap.events.input,[])
 assert.ok(overlap.events.notices.includes('repeat phrase'))
})

test('a late provider interruption after turnComplete cannot silence locally scheduled audio',()=>{
 const h=session()
 h.receive({audio:[coachVoicePcm(2)],output:'A complete question?',turnComplete:true})
 h.clock.advanceTo(.18)
 h.receive({interrupted:true})
 h.clock.advanceTo(3)
 assert.deepEqual(h.events.interruptions,[])
 assert.equal(h.clock.heardSamples,48000)
 assert.deepEqual(h.events.final,[{text:'A complete question?',interrupted:false}])
 h.assertLive()
})

test('missing barge acknowledgement cannot strand a relay or mix the next caption with the previous turn',()=>{
 for(const kind of ['expressIntro','nativeAcquaintance','claritySelection','direct']){
  const h=session(),{r}=h
  if(kind!=='direct'){
   r[kind]=true
   r.clarityRelay={snapshot:()=>({canSendAudio:true}),sendAudio:()=>true}
  }
  h.receive({output:'Here is a longer answer',audio:[coachVoicePcm(2)]})
  humanTurn(h)
  h.receive({interim:'Please, wait'})
  assert.equal(r.audioGate.blocked,true)
  h.recoverStalledReply(r,'retry')
  assert.deepEqual(h.events.drafts,['Please, wait'])
  assert.equal(r.awaitingBargeReply,false)
  assert.equal(r.inputEvidence,null)
  h.receive({audio:[pcm(.4)],output:'lost tail'})
  assert.equal(r.player.playing,false)
  h.clock.advanceTo(6)
  humanTurn(h)
  h.receive({audio:[pcm(.1)]})
  assert.equal(r.player.playing,true,'first syllable is scheduled before ASR')
  h.receive({input:'I meant tomorrow.',inputFinished:true})
  h.receive({output:'Tomorrow works.',audio:[pcm(.4)],turnComplete:true})
  h.clock.advanceTo(8)
  assert.deepEqual(h.events.input,['I meant tomorrow.'])
  assert.deepEqual(h.events.final.at(-1),{text:'Tomorrow works.',interrupted:false})
  h.assertLive()
 }
})

test('Express server opening has the same bounded watchdog without sending a browser greeting',async()=>{
 const r={analysisSelection:{sessionId:'synthetic'},replyWatch:{touch:()=>events.push('watch')}},events=[]
 const connect=runInNewContext(section('  async function connectExpressRelay(','  async function connectAcquaintanceRelay(')+'\nconnectExpressRelay',{
  runtime:{current:r},propsRef:{current:{}},phaseChange:p=>events.push(p),setTimeout:()=>1,
  connectClarityBrowserRelay:opts=>{opts.onClock({status:'active',deadlineAt:Date.now()+120000});return {}},
 })
 await connect(r)
 assert.deepEqual(events,['thinking','watch'])
 assert.match(component,/new GeminiLiveReplyWatchdog\(\{\s+timeoutMs:8000/)
})

test('Smart Start bounds a silent first reply after relay readiness and leaves the real course clock alone',async()=>{
 for(const mode of ['silent','spoken','hidden']){
  const h=session(),{r}=h,starts=[],phases=[]
  let hooks,now=0,wake,finished=0
  r.nativeAcquaintance={mode:'smart-start',prepare:async()=>({})}
  r.abort=new AbortController()
  r.ready=false
  r.replyWatch=new GeminiLiveReplyWatchdog({
   timeoutMs:8000,now:()=>now,schedule:fn=>{wake=fn;return 1},cancel:()=>{wake=null},
   canFire:()=>r.ready&&!r.player.playing,onStall:()=>h.recoverStalledReply(r,'delayed'),
  })
  const connect=runInNewContext(section('  async function connectAcquaintanceRelay(','  async function begin(')+'\nconnectAcquaintanceRelay',{
   runtime:{current:r},document:{visibilityState:mode==='hidden'?'hidden':'visible'},
   propsRef:{current:{onSessionStart:deadline=>starts.push(deadline)}},Date:{now:()=>now},
   phaseChange:p=>phases.push(p),connectSmartStartRelay:opts=>{hooks=opts;return {finish:()=>finished++}},
  })
  await connect(r)
  assert.equal(r.replyWatch.deadline,null)
  hooks.onReady(180000)
  if(mode==='hidden'){
   assert.equal(finished,1);assert.equal(r.replyWatch.deadline,null);assert.deepEqual(starts,[])
   continue
  }
  assert.deepEqual(phases,['thinking'])
  assert.equal(r.replyWatch.deadline,8000)
  if(mode==='spoken'){
   h.receive({audio:[pcm(.4)],turnComplete:true});h.clock.advanceTo(1)
   assert.equal(wake,null)
   assert.deepEqual(h.events.notices,[])
  }else{
   now=8000;wake()
   assert.deepEqual(h.events.notices,['delayed'])
   assert.equal(h.events.phases.at(-1),'listening')
  }
  assert.equal(r.replyWatch.deadline,null)
  assert.deepEqual(starts,[180000])
  assert.equal(finished,0)
  assert.equal(r.ready,true)
 }
})

test('an intentional quiet reply does not arm a delayed reconnect in RU, EN or ES',()=>{
 for(const [locale,text] of [['ru','Дайте мне подумать'],['en','Let me think'],['es','Solo escúchame']]){
  const h=session()
  h.r.locale=locale
  let armed=false
  h.r.replyWatch={touch:()=>{armed=true},clear:()=>{armed=false}}
  humanTurn(h)
  assert.equal(armed,true)
  h.receive({input:text,inputFinished:true,turnComplete:true})
  assert.equal(armed,false,text)
  assert.equal(h.r.humanTurnPending,false)
  assert.deepEqual(h.events.input,[text])
  h.assertLive()
 }
})

test('a verified request for reflection without a provider boundary neither reconnects nor shows an error',()=>{
 for(const relay of [false,true]){
  const h=session(),{r}=h
  if(relay){r.expressIntro=true;r.clarityRelay={snapshot:()=>({canSendAudio:true}),sendAudio:()=>true}}
  r.resumeHandle='valid'
  r.reconnects=0;r.liveToken.expiresAt='2030-12-31T23:00:00Z'
  humanTurn(h)
  h.receive({input:'Let me think',inputFinished:true})
  h.recoverStalledReply(r,'delayed')
  assert.equal(r.humanTurnPending,false)
  assert.deepEqual(h.events.input,['Let me think'])
  assert.equal(h.events.inputDetails[0].boundaryOnly,true)
  assert.equal(h.events.phases.at(-1),'listening')
  assert.deepEqual(h.events.notices,[])
  h.assertLive()
 }
})

test('a deliberate parked continuation reopens the same stalled socket for one welcome',()=>{
 const h=session(),{r}=h
 r.stalledAwaitInput=true;r.parkedWelcomePending=true;r.audioGate.interrupt()
 const welcome=runInNewContext(section('  function sendParkedWelcome(','  function interrupt(){')+'\nsendParkedWelcome',{
   geminiLiveContinueMessage,GeminiLiveBargeGate,phaseChange:()=>{},sendSocket:()=>true
 })
 assert.equal(welcome(r),true)
 assert.equal(welcome(r),false)
 h.receive({audio:[pcm(.3)],output:'Welcome back.',turnComplete:true})
 h.clock.advanceTo(1)
 assert.equal(h.clock.heardSamples,7200)
 assert.deepEqual(h.events.final,[{text:'Welcome back.',interrupted:false}])
 h.assertLive()
})

test('slow Director evidence never inserts a stale optional cue into new speech or a paused call',async()=>{
 const source=section('  async function checkpoint(','  function preserveUnconfirmedInput(')
 for(const later of ['same-turn','new-mic-turn','pause-resume','paused','reconnected','not-ready']){
  let respond
  const events=[]
  const r={history:[],openingHistory:[],characterSeenIds:new Set(),checkpointSerial:0,liveTurnEpoch:1,pauseEpoch:0,
   socket:{readyState:1},speechEpoch:1,ready:true,pendingDirectorHint:'',abort:new AbortController()}
  const checkpoint=runInNewContext(source+'\ncheckpoint',{
   audioTranscription:v=>v,coachCharacterObservedIds:()=>[],TextEncoder,
   propsRef:{current:{onDirectorProgress:()=>events.push('verified-ui')}},
   clarityCourseDay:()=>false,fetch:()=>new Promise(resolve=>{respond=resolve}),
   readCoachBackgroundAccent:()=> 'short advisory cue',flushSideband:()=>events.push('optional-cue'),
  })
  const pending=checkpoint(r,'Synthetic answer')
  if(later==='new-mic-turn')r.liveTurnEpoch++
  if(later==='pause-resume')r.pauseEpoch++
  if(later==='paused')r.paused=true
  if(later==='reconnected'){r.socket={readyState:1};r.speechEpoch++}
  if(later==='not-ready')r.ready=false
  respond({ok:true,json:async()=>({schema:'HH_GEMINI_LIVE_DIRECTOR_V1',source:'director-client-evidence',sessionProgress:{source:'director-client-evidence'}})})
  await pending
  assert.deepEqual(events,later==='same-turn'?['verified-ui','optional-cue']:['verified-ui'],later)
  assert.equal(r.pendingDirectorHint,later==='same-turn'?'short advisory cue':'',later)
 }
})

test('an isolated transmitted noise frame cannot postpone a stalled reply; real speech still protects it',()=>{
 for(const event of ['candidate','active']){
  const harness=session(16000)
  const {r}=harness;r.allowAcousticBargeIn=false
  r.bargeDetector={userActive:event==='active',sample:()=>event}
  r.resampler={push:()=>new Uint8Array([1,2])}
  r.lastAdmittedVoiceAt=0
  harness.capture(r,new Float32Array([.025,.025]))
  assert.equal(r.lastHumanAudioAt,100000)
  assert.equal(r.lastAdmittedVoiceAt,event==='active'?100000:0)
 }
 const watchdog=section('    r.replyWatch=new GeminiLiveReplyWatchdog({','    const canMirrorAudio=')
 assert.match(watchdog,/!r\.bargeDetector\.userActive&&Date\.now\(\)-\(r\.lastAdmittedVoiceAt\|\|0\)>900/)
 assert.doesNotMatch(watchdog,/lastHumanAudioAt/)
})

test('idle parked socket ignores actual parsed stale provider audio and captions; next human reply is audible normally',()=>{
 const h=session(),r=h.r
 h.receive({audio:[pcm(.25)],output:'Completed original greeting',turnComplete:true})
 h.clock.advanceTo(2)
 assert.equal(r.lastAssistantTurnFinished,true)
 r.paused=true;r.pausedPhase='listening';r.idleParkedTurn=ordinaryIdleParkedTurn(r)
 assert.ok(r.idleParkedTurn)
 const prior=h.events.final.length,heard=h.clock.heardSamples
 h.receive({audio:[pcm(.8)],output:'Stale unsolicited answer'})
 assert.equal(r.idleParkedTurn.pending,true)
 assert.equal(r.pendingAudio.length,0)
 assert.equal(r.outputText,'')
 assert.equal(h.events.final.length,prior)
 h.receive({turnComplete:true})
 assert.equal(r.idleParkedTurn.pending,false)
 r.paused=false;r.idleParkedTurn=null
 humanTurn(h)
 h.receive({input:'Fresh synthetic reply',inputFinished:true})
 h.receive({audio:[pcm(.35)],output:'Fresh coach answer',turnComplete:true})
 h.clock.advanceTo(5)
 assert.ok(h.clock.heardSamples>heard)
 assert.equal(h.events.final.at(-1).text,'Fresh coach answer')
 assert.equal(h.events.final.some(x=>x.text==='Stale unsolicited answer'),false)
 h.assertLive()
})

for(const loss of ['muted','suspended','ended'])test('resume stays paused after '+loss+' during parked turn settlement',async()=>{
  const h=pausedMicrophoneHarness()
  h.r.idleParkedTurn={socket:h.socket,pending:true}
  const result=h.methods.resumePausedSession(h.r)
  await settleResume()
  h.frame()
  await settleResume()
  assert.equal(h.r.paused,true)
  if(loss==='muted')h.track.muted=true
  if(loss==='ended')h.track.stop()
  if(loss==='suspended')h.r.context.state='suspended'
  h.r.idleParkedTurn.pending=false
  assert.equal(await result,false)
  assert.equal(h.r.paused,true)
  assert.equal(h.track.readyState,'ended')
  assert.ok(!h.phases.includes('listening'))
  assert.equal(h.notices.at(-1),'mic failed')
})

test('a fresh direct connection cannot inherit queued mic blocks or interpolation history',async()=>{
  for(const worklet of [true,false]){
    const h=session(),{r}=h
    const node=()=>({connect(){},disconnect(){}})
    const context=r.context
    context.createMediaStreamSource=node
    context.createScriptProcessor=node
    if(worklet)context.audioWorklet={addModule:async()=>{}}
    class WorkletNode{constructor(){Object.assign(this,node(),{port:{}})}}
    const install=runInNewContext('('+section('  async function installCapture(','  function retryDirectHandshake(')+')',
      {window:{AudioWorkletNode:WorkletNode},capture:h.capture,Float32Array,GeminiLivePcmResampler})
    await install(r)
    const handler=()=>{
      const callback=worklet?r.processor.port.onmessage:r.processor.onaudioprocess
      return samples=>callback({data:samples,inputBuffer:{getChannelData:()=>samples}})
    }
    const old=handler(),privateBlock=new Float32Array(1536).fill(.25)
    old(privateBlock)
    assert.equal(h.sent.length,1)
    r.ready=false;r.speechEpoch=2
    h.handleAudio(r,JSON.stringify({setupComplete:{}}))
    old(privateBlock)
    handler()(new Float32Array(1536))
    assert.equal(h.sent.length,2,'late callback from the retired processor')
    assert.ok(transmittedFrames(h)[1].every(sample=>sample===0),'resampler tail crossed sockets')
    h.assertLive()
  }
})

test('continuous PCM publishes speaking once without losing the next speaking transition',()=>{
  const phases=[],runtime={current:{}}
  const change=runInNewContext(section('  const phaseChange=value=>','  function silence(r)')+'\nphaseChange',{
    runtime,coachScreenNeedsWake:()=>true,setPhase(){},propsRef:{current:{onVoiceStateChange:e=>phases.push(e.phase)}},
  })
  const h=session(48000,{phaseChange:change})
  for(let i=0;i<50;i++)h.receive({audio:[pcm(.02)],turnComplete:i===49})
  h.clock.advanceTo(1.5)
  assert.equal(h.clock.heardSamples,24000)
  assert.equal(phases.filter(phase=>phase==='speaking').length,1)
  h.receive({audio:[pcm(.02)],turnComplete:true})
  assert.deepEqual(phases,['speaking','listening','speaking'])
})

test('direct turn timing uses successful PCM, explicit ASR, playback drain and actual mic reopen',async()=>{
  const {createNativeTurnTiming}=await import('../lib/coaching/native-turn-timing.mjs')
  const h=session(),timing=h.r.turnTiming=createNativeTurnTiming()
  humanTurn(h)
  h.clock.advanceTo(.6)
  h.receive({input:'Synthetic answer',inputFinished:true})
  h.clock.advanceTo(.8)
  h.receive({audio:[coachVoicePcm(.2)],turnComplete:true})
  assert.deepEqual(timing.snapshot(),[])
  h.clock.advanceTo(2)
  captureBlock(h)
  const [row]=timing.snapshot()
  assert.equal(row?.voiceToFinalAsrMs,312)
  assert.equal(row.voiceToProviderAudioMs,512)
  assert.equal(row.providerAudioToGateMs,0)
  assert.equal(row.voiceToPlaybackMs,512)
  assert.equal(row.playbackToMicMs,997)
  h.assertLive()
})

test('muted, cancelled, failed and typed replies cannot become acoustic timing receipts',async()=>{
  const {createNativeTurnTiming}=await import('../lib/coaching/native-turn-timing.mjs')
  for(const reason of ['mute','interrupt','error','text']){
    const h=session(),timing=h.r.turnTiming=createNativeTurnTiming()
    if(reason==='mute')h.r.player.setMuted(true)
    humanTurn(h)
    if(reason==='error')h.clock.context.failStart=true
    if(reason==='text')assert.ok(h.sendText('Synthetic question'))
    h.receive({audio:[coachVoicePcm(.2)],turnComplete:true})
    if(reason==='interrupt')h.interrupt()
    h.clock.advanceTo(2)
    h.r.player.setMuted(false)
    captureBlock(h)
    assert.deepEqual(timing.snapshot(),[],reason)
  }
})
