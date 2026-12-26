import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {nativeLiveReplyGrace} from '../lib/coaching/native-live-reply-grace.mjs'
import {parkNativeProviderTurn,observeParkedProviderTurn,waitForParkedProviderTurn} from '../lib/coaching/native-parked-turn.mjs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {createNativeTurnTiming} from '../lib/coaching/native-turn-timing.mjs'
import {createNativePhaseZeroSpeechGate} from '../lib/coaching/native-phase-zero-speech.mjs'
import {resumeChoiceText,chooseResume,resumeContinueQuestion,createResumeAcknowledgement,reuseNativeNavigationAcknowledgement,directResumeAcknowledgementText} from '../lib/coaching/native-resume-voice-choice.mjs'
import {nativeSemanticNavigationEnabled,nativeExplicitNavigationFallback,completeNativeNavigation,NATIVE_SEMANTIC_NAVIGATION} from '../lib/coaching/native-semantic-navigation.mjs'
import {NativeBargeFence} from '../lib/coaching/native-duplex-capture.mjs'
import {updateNativeResumeCheckpoint} from '../lib/coaching/native-practice-resume.mjs'
import {createAntiStressObservedTranscript,finalizedObservedInputBoundary,markMissingNativeCaption} from '../lib/coaching/anti-stress-observed-transcript.mjs'
import {filterGeminiSessionInput,readGeminiLiveServerMessage,geminiLiveDirectorMessage} from '../lib/coaching/gemini-live-transport.mjs'
import {nativeBackgroundAccent} from '../lib/coaching/coach-background-director.mjs'
import {createNativeVoiceSafetyGuard} from '../lib/coaching/native-voice-safety.mjs'
import {createNativeRehearsalCapture,nativeRuntimeScenarioSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {createNativeCompletionGate,nativeCompletionCheckpoint} from '../lib/coaching/native-completion-consent.mjs'
import {isDeepRestSpec} from '../lib/coaching/express-deep-rest.mjs'
import {createNativeReviewedAutosave,nativeAutoSaveVerifiedProtocol,nativeProtocolReviewState,nativeReviewedPresentation} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeDraftPresentation,recheckNativeDraftHistory} from '../lib/coaching/native-draft-journal.mjs'
import {normalizeNativeDraft,renderNativeDraft} from '../lib/coaching/native-draft-contract.mjs'
import {appendObservedCaption} from '../lib/coaching/gemini-caption-assembly.mjs'

const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const personas=['mira','max','harry','genie','alex','sofia','merlin','caesar']
const id='11111111-1111-4111-8111-111111111111'
const plain=value=>JSON.parse(JSON.stringify(value))
function named(name){
 let start=source.indexOf('function '+name+'(')
 assert.ok(start>=0,name)
 if(source.slice(start-6,start)==='async ')start-=6
 let end=source.indexOf('{',start),depth=1,quote=null,escape=false,lineComment=false,blockComment=false
 for(end++;end<source.length;end++){
  const c=source[end],next=source[end+1]
  if(lineComment){if(c==='\n')lineComment=false;continue}
  if(blockComment){if(c==='*'&&next==='/'){blockComment=false;end++}continue}
  if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote=null;continue}
  if(c==='/'&&next==='/'){lineComment=true;end++;continue}
  if(c==='/'&&next==='*'){blockComment=true;end++;continue}
  if(c==='"'||c==="'"||c==='`'){quote=c;continue}
  if(c==='{')depth++;if(c==='}'&&!--depth)return source.slice(start,end+1)
 }
 throw Error('Missing function end: '+name)
}

// Execute the production socket handler, journal capture, captions and lifecycle.
// The transport/audio/journal endpoints alone are synthetic; input gating and
// protocol/safety reducers are their real production implementations.
function host({personaId='mira',locale='en',expectCompletion=false}={}){
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
 const events=[],played=[],failures=[],microtasks=[],sent=[],completions=[],timers=new Map();let now=1000,nextTimer=0
 const writer=()=>({append(rows,options={}){events.push({rows:plain(rows),options:plain(options)});return true},
  state:()=>({recheck:{rows:[]}}),settleLocal:async()=>[],flush:async()=>true,close:()=>{}})
 const r={accountId:'synthetic-raw-owner',personaId,locale,program:'anti-stress',courseSessionId:'anti_stress_mini',ready:true,started:true,entryReady:true,entrySaved:true,tokenRequestStarted:true,closed:false,parked:false,expiresAtMs:Date.now()+60000,
  turnTiming:createNativeTurnTiming(),inputGate:new NativeCoachInputGate(),bargeFence:new NativeBargeFence(),captionCapture:createAntiStressObservedTranscript(),safetyGuard:createNativeVoiceSafetyGuard(locale),protocolCapture:createNativeRehearsalCapture(id,spec),captureSpec:spec,
  completionGate:{confirmed:()=>false,awaitingConfirmation:()=>false,filterClosingReply:reply=>reply,observe:()=>{},reset:()=>{},discardInterruptedReply:()=>{}},attemptClock:{elapsed:()=>1,remaining:()=>200,pause:()=>1,exhausted:()=>false},draftRecorder:writer(),
  reviewedSave:{status:()=>({saved:[]}),setCursor:()=>true,setElapsed:()=>true,flush:async()=>true},abort:new AbortController(),
  player:{playing:false,append(data){played.push(data);return true},stop:()=>{},setVolume:()=>{}},socket:{readyState:1,bufferedAmount:0,send:packet=>sent.push(JSON.parse(packet)),close:()=>{}},
  view:{active:{current:null},waveRef:{current:null},setters:{}},presentation:{turns:[],drafts:{user:'',assistant:''}}}
 r.view.active.current=r
 const declarations=['publish','clearReplyGrace','reviewedPresentation','saveNeutralProtocol','captureNativeDraftInput','publishCaptions','preserveFinalNativeInput','navigationChoiceNotice','clearSemanticNavigation','releaseCapture','clearPracticeHold','park','reconnect','stop','clean','pendingDraftWriterCurrent','wakePendingDraftWriter','notifyPendingDraftWriter','retirePendingDraftWriter','finishDraftWriter','flushPendingDraftWriter','stopForNativeDraftLimit','resumeParked'].map(named)
 declarations.push(named('retireStalledReply'),named('chooseRecoveryManually'))
 const pause=source.slice(source.indexOf('const elapsedVoice='),source.indexOf('export function nativeVoiceStartNotice'))
 const handler=source.slice(source.indexOf('  const settleInputCompletion=()=>{'),source.indexOf('  // WebSocket error is opaque in Safari.'))
 assert.ok(handler.includes('socket.onmessage=e=>{'))
 const notificationStart=source.indexOf('     notify:status=>{',source.indexOf('const writer=createNativeDraftRecorder'))
 const notification=source.slice(notificationStart+'     notify:status=>{'.length,source.indexOf('\n     }})',notificationStart))
 assert.ok(notification.includes('stopForNativeDraftLimit(r,status)'))
 const tick=source.slice(source.indexOf('   const tick=()=>{'),source.indexOf('   tick();r.interval=setInterval(tick,1000)'))
 assert.ok(tick.includes('nextCorrection'))
 const context={r,parkNativeProviderTurn,observeParkedProviderTurn,waitForParkedProviderTurn,nativeLiveReplyGrace,createNativePhaseZeroSpeechGate,resumeChoiceText,chooseResume,resumeContinueQuestion,createResumeAcknowledgement,reuseNativeNavigationAcknowledgement,
  nativeSemanticNavigationEnabled,nativeExplicitNavigationFallback,completeNativeNavigation,accountId:r.accountId,Date,Promise,ArrayBuffer,TextDecoder,createAntiStressObservedTranscript,finalizedObservedInputBoundary,markMissingNativeCaption,filterGeminiSessionInput,readGeminiLiveServerMessage,updateNativeResumeCheckpoint,geminiLiveDirectorMessage,nativeBackgroundAccent,nativeAutoSaveVerifiedProtocol,nativeProtocolReviewState,nativeReviewedPresentation,nativeDraftPresentation,nativeCompletionCheckpoint,isDeepRestSpec,appendObservedCaption,token:{sessionSeconds:180},document:{visibilityState:'visible'},
  viewRef:{current:r.view},boundView:r.view,setDraftSaveStatus:status=>Object.assign(r.presentation,{draftSaveStatus:status}),setSampleProtocol:snapshot=>Object.assign(r.presentation,{sampleProtocol:snapshot}),
  performance:{now:()=>now},queueMicrotask:fn=>microtasks.push(fn),setTimeout:(fn,delay)=>{const token=++nextTimer;timers.set(token,{fn,delay});return token},clearTimeout:token=>timers.delete(token),clearInterval:()=>{},navigator:{},restoreCoachIos27LiveDuplex:()=>{},
  nativeGoAwayReady:()=>false,nativeMiniFarewell:()=>false,canResumeNativePractice:()=>true,t:{},safeError:(_t,code)=>code,
  interruptTransport:()=>failures.push('unexpected transport failure'),finishMiniFarewell:()=>expectCompletion?completions.push('completed'):failures.push('unexpected completion')}
 vm.runInNewContext(['let nativeWindow=r;const pendingDraftWriters=new Set();const socket=r.socket;const current=()=>nativeWindow===r&&!r.closed&&r.socket===socket;const writer=r.draftRecorder;const draftRecorderRef={current:writer};',pause,...declarations,handler,tick,'globalThis.notify=status=>{'+notification+'};',
  'globalThis.api={captureNativeDraftInput,publishCaptions,preserveFinalNativeInput,park,reconnect,stop,stopForNativeDraftLimit,resumeParked,tick,chooseRecoveryManually}'].join('\n'),context)
 const emit=content=>r.socket.onmessage({data:JSON.stringify({serverContent:content})})
 const voiced=()=>r.inputGate.noteSentFrame(.02,64,now)
 const ask=(text=spec.fields[0].question)=>{r.inputGate.beginCoachTurn();emit({outputTranscription:{text},turnComplete:true})}
 const expire=()=>{const timer=timers.get(r.inputCompletionTimer);assert.ok(timer);now+=timer.delay+1;timer.fn()}
 return {r,spec,events,played,failures,microtasks,sent,completions,notify:context.notify,emit,voiced,ask,expire,writer,
  advance:ms=>{now+=ms;context.api.tick()},manual:action=>{context.choice={};context.active={current:r};context.api.chooseRecoveryManually({nativeEvent:{isTrusted:true}},action)},...context.api}
}
const clients=f=>f.events.flatMap(event=>event.rows.filter(row=>row.role==='client').map(row=>({text:row.text,...event.options})))
const coaches=f=>f.events.flatMap(event=>event.rows.filter(row=>row.role==='coach').map(row=>row.text))
const completedClients=f=>clients(f).filter(row=>!row.inputFinal&&!row.inputIncomplete&&!row.inputRejected&&!row.coachInterrupted)
function rawProjection(f){
 const meta=normalizeNativeDraft({schema:'HH_NATIVE_DRAFT_V1',sessionId:id,program:f.spec.program,courseSessionId:f.spec.courseSessionId,
  coachId:f.spec.coachId??f.spec.resumeCoachId,locale:f.spec.locale,version:f.spec.version,releaseId:f.spec.releaseId??null,chunkIndex:0,
  events:f.events.map((event,index)=>({sequence:index+1,atMs:event.rows[0]?.atMs??Date.now(),
   ...(event.rows.find(row=>row.role==='client')?{client:event.rows.find(row=>row.role==='client').text}:{}),
   ...(event.rows.find(row=>row.role==='coach')?{coach:event.rows.find(row=>row.role==='coach').text}:{}),...event.options}))})
 const entry={id:'22222222-2222-4222-8222-222222222222',revision:1,kind:'note',goalId:null,locale:f.spec.locale,timezone:'UTC',localDay:'2026-12-09',tags:['native-draft-v1',id],nativeDraft:meta,text:renderNativeDraft(meta)}
 return recheckNativeDraftHistory(id,f.spec,[entry])
}
const backgroundPackets=f=>f.sent.filter(packet=>packet.clientContent?.turnComplete===false)
function correctionHost(options={}){
 const f=host(options)
 const fields=['start_permission',...(f.spec.coachId==='caesar'?['coach_reflection']:[]),'opening_preference']
 for(const id of fields){
  const field=f.spec.fields.find(row=>row.id===id)
  f.ask(field.question);f.voiced();f.emit({inputTranscription:{text:field.options[0].answers[0],finished:true},turnComplete:true})
 }
 const field=f.spec.fields.find(row=>row.id==='neutral_anchor')
 f.ask(field.question);f.voiced();f.emit({inputTranscription:{text:f.spec.locale==='ru'?'нет':'no',finished:true},turnComplete:true})
 assert.equal(f.r.protocolCapture.canPractice(),false)
 assert.equal(f.r.protocolCapture.snapshot().rows.some(row=>row.fieldId===field.id),false)
 return f
}
function deferCorrection(f){
 f.r.socket.bufferedAmount=200001;f.tick();f.r.socket.bufferedAmount=0
 assert.ok(f.r.pendingBackgroundAccent)
 assert.equal(backgroundPackets(f).length,0)
}
function informationalHost(options={}){
 const f=host(options)
 for(const id of ['start_permission',...(f.spec.coachId==='caesar'?['coach_reflection']:[])]){
  const field=f.spec.fields.find(row=>row.id===id)
  f.ask(field.question);f.voiced();f.emit({inputTranscription:{text:field.options[0].answers[0],finished:true},turnComplete:true})
 }
 const field=f.spec.fields.find(row=>row.id==='opening_preference')
 f.ask(field.question)
 return {...f,field}
}

test('real native completion preserves the early final and one exact completed client copy for all eight RU/EN hosts',()=>{
 for(const personaId of personas)for(const locale of ['ru','en'])for(const split of [false,true]){
  const f=informationalHost({personaId,locale}),text=f.field.options[0].answers[0],before=clients(f).length,completedBefore=completedClients(f).length
  f.voiced();f.emit({inputTranscription:{text,finished:true},...(!split?{turnComplete:true}:{})})
  if(split){
   assert.deepEqual(clients(f).slice(before),[{text,inputFinal:true}])
   const provisional=rawProjection(f).attempts.filter(row=>row.fieldId===f.field.id)
   assert.equal(provisional.length,1)
   assert.equal(provisional[0].settled,false)
   f.emit({turnComplete:true})
  }
  assert.deepEqual(clients(f).slice(before),[{text,inputFinal:true},{text}],personaId+' '+locale+' '+split)
  assert.equal(completedClients(f).length,completedBefore+1)
  const projected=rawProjection(f),attempts=projected.attempts.filter(row=>row.fieldId===f.field.id)
  assert.equal(attempts.length,1,'the completion copy does not create another answer attempt')
  assert.equal(attempts[0].text,text)
  assert.equal(attempts[0].state,'candidate')
  assert.equal(attempts[0].settled,true)
  assert.equal(projected.fieldEvidence[f.field.id].sequence,attempts[0].sequence)
  f.preserveFinalNativeInput(f.r)
  assert.deepEqual(clients(f).slice(before),[{text,inputFinal:true},{text}],'a lifecycle drain cannot add another completion')
  assert.deepEqual(f.failures,[])
 }
})

test('actual raw ACK callback promotes once only in the current eligible attempt and stays inert after stop, recovery, replacement or opt-out',async()=>{
 for(const boundary of ['active','closed','recovery','replaced_writer','opt_out']){
  const f=informationalHost(),text=f.field.options[0].answers[0],writes=[]
  f.voiced();f.emit({inputTranscription:{text,finished:true},turnComplete:true})
  const recheck=rawProjection(f)
  assert.equal(recheck.attempts.find(row=>row.fieldId===f.field.id)?.settled,true)
  let raw={state:'pending',fullyRetained:true,eventCount:recheck.events,recheck}
  f.r.draftRecorder.state=()=>raw
  const controller=createNativeReviewedAutosave({sessionId:id,accountId:f.r.accountId,spec:f.spec,timezone:'UTC',localDay:'2026-12-09',
   save:async draft=>{writes.push(plain(draft));return {id,revision:draft.revision+1}},schedule:()=>0,cancel:()=>{}})
  assert.equal(controller.setEntryCheck(f.r.protocolCapture.snapshot(),{action:'new',source:'automatic'}),true)
  assert.equal(await controller.flush(),true)
  f.r.reviewedSave=controller
  f.r.autoSaveProtocol=true;f.r.autoSaveApplied=new Map()
  if(boundary==='closed')f.stop(f.r)
  if(boundary==='recovery')f.r.pendingRecovery={remaining:20}
  if(boundary==='replaced_writer')f.r.draftRecorder=f.writer()
  if(boundary==='opt_out')f.r.autoSaveProtocol=false
  assert.equal(controller.status().reviewed.length,0,'pending raw is never enough for promotion')
  raw={...raw,state:'saved'}
  f.notify(raw)
  assert.equal(controller.status().reviewed.length,0,'ACK callback defers work off the audible input path')
  while(f.microtasks.length)f.microtasks.shift()()
  assert.equal(controller.status().reviewed.length,boundary==='active'?1:0,boundary)
  if(boundary==='active'){
   assert.deepEqual(controller.status().reviewed.map(row=>row.fieldId),[f.field.id],'start permission is never promoted automatically')
   assert.equal(controller.status().reviewed[0].value,f.field.options[0].value)
   assert.equal(await controller.flush(),true)
   const written=writes.length
   f.notify(raw)
   while(f.microtasks.length)f.microtasks.shift()()
   assert.equal(await controller.flush(),true)
   assert.equal(controller.status().automatic.length,1,'the same ACK cannot approve the answer twice')
   assert.equal(writes.length,written,'an identical acknowledgement does not create another canonical write')
  }
  if(boundary==='closed'){
   assert.equal(f.r.closed,true)
   assert.equal(f.r.autoSaveProtocol,false)
   assert.equal(f.r.presentation.draftSaveStatus.state,'saved','the late raw ACK still reaches the owner-facing status')
  }
  assert.equal(backgroundPackets(f).length,0,'recheck never sends private answers to Gemini')
  assert.deepEqual(f.failures,[],boundary)
  await controller.flush();controller.close()
 }
})

test('native stop, pause, reconnect, interruption, rejection and overflow cannot settle a provisional informational answer',()=>{
 for(const action of ['stop','park','reconnect','interrupted','upstream_rejected','semantic_rejected','overflow']){
  const f=informationalHost(),before=clients(f).length
  const text=action==='semantic_rejected'?'Um':action==='overflow'?'x'.repeat(8320):f.field.options[0].answers[0]
  f.voiced();f.emit({inputTranscription:{text,finished:true},...(['semantic_rejected','overflow'].includes(action)?{turnComplete:true}:{})})
  if(['stop','park','reconnect'].includes(action))f[action](f.r)
  else if(action==='interrupted')f.emit({interrupted:true})
  else if(action==='upstream_rejected')f.emit({inputRejected:true,turnComplete:true})
  const raw=clients(f).slice(before)
  if(action==='overflow'){
   assert.equal(raw.map(row=>row.text).join(''),text)
   assert.ok(raw.every(row=>row.inputIncomplete===true&&!row.inputFinal))
  }else assert.deepEqual(raw,[{text,inputFinal:true}],action)
  assert.equal(raw.some(row=>!row.inputFinal&&!row.inputIncomplete),false,action+' has no completed client record')
  const attempts=rawProjection(f).attempts.filter(row=>row.fieldId===f.field.id)
  assert.ok(attempts.length>0,action+' retains the original source attempt')
  assert.ok(attempts.every(row=>row.settled===false),action+' cannot authorize automatic promotion')
  assert.equal(f.r.protocolCapture.canPractice(),false)
  assert.deepEqual(f.failures,[],action)
 }
})

test('all eight RU/EN native idle hosts deliver one public declined-choice accent without a new turn or practice consent',()=>{
 for(const personaId of personas)for(const locale of ['ru','en']){
  const f=correctionHost({personaId,locale})
  f.tick();f.tick()
  assert.equal(backgroundPackets(f).length,1,personaId+' '+locale)
  const wire=JSON.stringify(backgroundPackets(f)[0])
  assert.match(wire,/different explicit neutral choice once/)
  assert.match(wire,/never infer permission or begin practice/)
  assert.equal(f.r.inputGate.coachPending,false)
  assert.equal(f.r.pendingBackgroundAccent,null)
  assert.equal(f.r.protocolCapture.nextCorrection(),null)
  assert.equal(f.r.protocolCapture.canPractice(),false)
  assert.deepEqual(f.failures,[])
 }
})

test('native one-shot background correction survives backpressure, partial noise, a send failure and a competing closure cue',()=>{
 for(const mode of ['backpressure','partial_noise','send_failure','closure_cue']){
  const f=correctionHost(),send=f.r.socket.send
  if(mode==='backpressure')f.r.socket.bufferedAmount=200001
  if(mode==='partial_noise')f.r.inputGate.noteSentFrame(.02,16,1000)
  if(mode==='send_failure')f.r.socket.send=()=>{throw Error('synthetic transient send failure')}
  if(mode==='closure_cue')f.r.completionRepairPending=true
  f.tick()
  assert.equal(backgroundPackets(f).length,0,mode)
  assert.ok(f.r.pendingBackgroundAccent,mode)
  assert.equal(f.r.protocolCapture.nextCorrection(),null,'the authored one-shot reducer was already consumed')
  f.r.socket.bufferedAmount=0;f.r.socket.send=send
  if(mode==='partial_noise'){
   // A brief gap may be a consonant within a short word. Do not deliver an
   // application cue while the bounded candidate is still eligible for speech.
   for(const elapsed of [16,32]){
    f.r.inputGate.noteSentFrame(0,16,1000+elapsed);f.tick()
    assert.equal(backgroundPackets(f).length,0,'partial-noise grace must defer the accent')
    assert.equal(f.r.inputGate.voicedMs,16)
    assert.equal(f.r.inputGate.userSpeech,false)
   }
   f.r.inputGate.noteSentFrame(0,16,1048)
   assert.equal(f.r.inputGate.voicedMs,0,'continued quiet retires the candidate')
   assert.equal(f.r.inputGate.userSpeech,false,'quiet must never create human evidence')
  }else f.r.inputGate.noteSentFrame(0,16)
  if(mode==='closure_cue'){
   assert.equal(f.sent.length,1)
   assert.match(f.sent[0].realtimeInput.text,/APPLICATION CLOSURE CHECK/)
   f.emit({turnComplete:true})
  }
  f.tick();f.tick()
  assert.equal(backgroundPackets(f).length,1,mode)
  assert.equal(f.r.pendingBackgroundAccent,null)
  assert.equal(f.r.inputGate.coachPending,false)
  assert.equal(f.r.protocolCapture.canPractice(),false)
  assert.deepEqual(f.failures,[])
 }
})

test('a pending background accent yields to a fragmented real short microphone reply',()=>{
 const f=correctionHost()
 f.r.inputGate.noteSentFrame(.02,24,1000);f.tick()
 assert.equal(backgroundPackets(f).length,0)
 f.r.inputGate.noteSentFrame(0,16,1016);f.tick()
 assert.equal(backgroundPackets(f).length,0)
 assert.equal(f.r.inputGate.userSpeech,false)
 f.r.inputGate.noteSentFrame(.02,24,1040);f.tick()
 assert.equal(f.r.inputGate.userSpeech,true)
 assert.equal(backgroundPackets(f).length,0)
 assert.equal(f.r.pendingBackgroundAccent,null)
 assert.equal(f.r.protocolCapture.canPractice(),false)
 assert.deepEqual(f.failures,[])
})

test('a delivered closure question clears the stale repair, prevents competing application cues and preserves a declined answer',()=>{
 const f=correctionHost(),gate=createNativeCompletionGate('en')
 f.r.completionGate=gate
 f.r.completionRepairPending=true
 // This host has synthetic audio endpoints. Represent a PCM frame already
 // delivered in this same turn; the actual socket caption handler owns consent.
 f.r.completionTurnAudio=true
 f.ask('Are you ready to finish the practice?')
 assert.equal(gate.awaitingConfirmation(),true)
 assert.equal(f.r.completionRepairPending,false)
 assert.equal(f.r.inputGate.canSend(1000),true)
 assert.equal(f.r.inputGate.userSpeech,false)
 assert.equal(f.r.inputGate.isReflecting(),false)
 const sentBefore=f.sent.length
 f.tick();f.tick()
 assert.equal(f.sent.length,sentBefore,'no reminder or correction may compete with the closure question')
 const rawBefore=clients(f).length
 f.voiced();f.emit({inputTranscription:{text:'No',finished:true},turnComplete:true})
 assert.deepEqual(clients(f).slice(rawBefore),[{text:'No',inputFinal:true},{text:'No'}])
 assert.equal(gate.confirmed(),false)
 assert.equal(gate.awaitingConfirmation(),false)
 assert.deepEqual(f.failures,[])
})

test('native delayed accents expire on new speech, delivery boundaries, a fresh question, review and lifecycle changes',()=>{
 for(const boundary of ['new_input','questions','listening','reflection','reasked','stop','park','reconnect','interrupted','attempt','phase_zero','confirmed_target','review','controlled']){
  const f=correctionHost();deferCorrection(f)
  const anchor=f.spec.fields.find(field=>field.id==='neutral_anchor')
  if(boundary==='new_input'){
   f.voiced();f.emit({inputTranscription:{text:'I want to say something different',finished:false}})
   assert.equal(f.r.pendingBackgroundAccent,null)
   f.r.inputGate.finishCoachTurn()
  }else if(['questions','listening','reflection'].includes(boundary)){
   const text={questions:'No more questions',listening:'Just listen to me',reflection:'Let me think'}[boundary]
   f.voiced();f.r.inputGate.noteCompletedRows([{role:'client',text}],1000);f.r.inputGate.finishCoachTurn()
   assert.equal(f.r.inputGate.mayRepairQuestion(),false,boundary)
  }else if(boundary==='reasked')f.ask(anchor.question)
  else if(['stop','park','reconnect'].includes(boundary))f[boundary](f.r)
  else if(boundary==='interrupted')f.emit({interrupted:true})
  else if(boundary==='attempt')f.r.protocolCapture=createNativeRehearsalCapture('22222222-2222-4222-8222-222222222222',f.spec)
  else if(boundary==='phase_zero'){f.r.pendingRecovery={remaining:20};f.r.entryReady=false}
  else if(boundary==='confirmed_target'){
   // Revalidate the live target independently of the transport callback.
   f.r.protocolCapture.observe({outputTranscription:{text:anchor.question},turnComplete:true},1)
   f.r.protocolCapture.observe({inputTranscription:{text:anchor.options[0].answers[0]},turnComplete:true},2)
   assert.ok(f.r.protocolCapture.snapshot().rows.some(row=>row.fieldId===anchor.id))
  }else if(boundary==='review'){
   const spec=nativeRuntimeScenarioSpec('clarity','clarity_day_1','en',{personaId:'mira'})
   f.r.protocolCapture=createNativeRehearsalCapture(id,spec)
   f.r.protocolCapture.observe({inputTranscription:{text:'go back to field 2'},turnComplete:true},1)
  }else if(boundary==='controlled')f.r.turnDirector={nextContinuation:()=>null,allowPacing:()=>false}
  f.tick()
  assert.equal(f.r.pendingBackgroundAccent,null,boundary)
  assert.equal(backgroundPackets(f).length,0,boundary)
  if(boundary==='review'){
   assert.equal(f.sent.length,1,'the existing explicit-review application turn remains available')
   assert.match(f.sent[0].realtimeInput.text,/explicitly request/)
  }
  assert.deepEqual(f.failures,[],boundary)
 }
})

test('all eight RU/EN native hosts save single-frame final filler before semantic rejection and keep withheld output out of raw history',()=>{
 for(const personaId of personas)for(const locale of ['ru','en']){
  const f=host({personaId,locale}),text=locale==='ru'?'Эм':'Um'
  f.ask();f.voiced()
  f.emit({inputTranscription:{text,finished:true},outputTranscription:{text:f.spec.fields[1].question},turnComplete:true})
  assert.deepEqual(clients(f),[{text,inputFinal:true}],personaId+' '+locale)
  assert.equal(f.events.at(-1).options.inputRejected,true)
  assert.deepEqual(coaches(f),[f.spec.fields[0].question])
  assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
  assert.deepEqual(f.failures,[])
 }
})

test('unmapped final speech survives without a matched protocol field or delayed coach completion',()=>{
 const f=host(),text='A teal teapot with seven moons'
 f.ask();f.voiced();f.emit({inputTranscription:{text,finished:true},turnComplete:true})
 assert.deepEqual(clients(f),[{text,inputFinal:true},{text}])
 assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
 assert.deepEqual(f.failures,[])
})

test('both Director early-return branches preserve real final input before stopping',()=>{
 for(const output of [true,false]){
  const f=host();f.ask();f.voiced()
  f.r.turnDirector={mayOutput:()=>!output,awaitingHuman:()=>true,reset:()=>{}}
  f.emit({inputTranscription:{text:'Yes',finished:true},...(output?{outputTranscription:{text:'Withheld answer'}}:{}),turnComplete:true})
  assert.deepEqual(clients(f),[{text:'Yes',inputFinal:true}])
  assert.equal(f.r.presentation.phase,'error')
  assert.equal(f.r.presentation.notice,'director')
  assert.deepEqual(coaches(f),[f.spec.fields[0].question])
  assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
  assert.deepEqual(f.failures,[])
 }
})

test('safety stop preserves the actual final microphone words without playing or recording the blocked coach reply',()=>{
 const f=host();f.ask();f.voiced()
 f.emit({inputTranscription:{text:'Stop',finished:true},outputTranscription:{text:'Blocked reply'},turnComplete:true})
 assert.deepEqual(clients(f),[{text:'Stop',inputFinal:true}])
 assert.deepEqual(coaches(f),[f.spec.fields[0].question])
 assert.equal(f.r.closed,true)
 assert.match(f.r.presentation.notice,/conversation has stopped/)
 assert.deepEqual(f.played,[])
 assert.deepEqual(f.failures,[])
})

test('textless final, later model boundary and repeated drain preserve one final and one completed client record',()=>{
 const f=host();f.ask();f.voiced()
 f.emit({inputTranscription:{text:'Yes',finished:false}})
 assert.deepEqual(clients(f),[])
 f.emit({inputTranscription:{finished:true}})
 assert.deepEqual(clients(f),[{text:'Yes',inputFinal:true}])
 f.emit({turnComplete:true})
 f.preserveFinalNativeInput(f.r);f.preserveFinalNativeInput(f.r)
 assert.deepEqual(clients(f),[{text:'Yes',inputFinal:true},{text:'Yes'}])
 assert.equal(f.r.protocolCapture.snapshot().rows[0]?.value,'Yes')
 assert.deepEqual(f.failures,[])
})

test('opening replay suppression affects delivered coach speech only, keeping literal final microphone input',()=>{
 const f=host(),opening='Hello, I am Mira, your AI coach.'
 f.ask(opening);f.voiced()
 f.emit({inputTranscription:{text:'I prefer something else',finished:true},outputTranscription:{text:opening},turnComplete:true})
 assert.deepEqual(clients(f),[{text:'I prefer something else',inputFinal:true},{text:'I prefer something else'}])
 assert.deepEqual(coaches(f),[opening])
 assert.deepEqual(f.failures,[])
})

test('stop, park, reconnect and interruption retain unfinished microphone text solely as incomplete raw history',()=>{
 for(const action of ['stop','park','reconnect','interrupted'])for(const separate of [false,true]){
  const f=host();f.ask();f.voiced()
  f.emit(separate?{interimInputTranscription:{text:'Yes'}}:{inputTranscription:{text:'Yes',finished:false}})
  if(action==='interrupted')f.emit({interrupted:true});else f[action](f.r)
  assert.deepEqual(clients(f),[{text:'Yes',inputIncomplete:true}],action+' '+separate)
  assert.equal(f.r.protocolCapture.snapshot().rows.length,0,action+' never promotes consent')
  f.preserveFinalNativeInput(f.r)
  assert.equal(clients(f).length,1)
  assert.deepEqual(f.failures,[])
 }
})

test('a late interruption cannot remove a held boundary, queued speech or a real final caption',()=>{
 for(const together of [true,false]){
  const f=host(),{r}=f
  let stops=0
  r.player.stop=()=>stops++
  r.inputGate.streamOrdinaryAudio=true
  f.ask();f.voiced()
  f.emit({inputTranscription:{text:'Yes',finished:false},modelTurn:{parts:[{inlineData:{data:'reply'}}]},outputTranscription:{text:'Thank you.'},turnComplete:true})
  r.inputGate.playbackStart()
  assert.equal(r.inputGate.awaitingInputCompletion(),true)
  const final={inputTranscription:{text:'Yes',finished:true}}
  f.emit({interrupted:true,...(together?final:{})})
  assert.equal(stops,0)
  if(!together){
   assert.equal(r.inputGate.awaitingInputCompletion(),true)
   assert.deepEqual(clients(f),[])
   f.emit(final)
  }
  assert.equal(r.inputGate.awaitingInputCompletion(),false)
  assert.deepEqual(completedClients(f),[{text:'Yes'}])
  assert.deepEqual(f.played,['reply'])
  assert.deepEqual(f.failures,[])
 }
})

test('local completion timeout retains unfinished text before its independent rejection marker',()=>{
 const f=host();f.ask();f.voiced()
 f.emit({inputTranscription:{text:'Yes',finished:false},turnComplete:true})
 assert.deepEqual(clients(f),[])
 f.expire()
 assert.deepEqual(plain(f.r.presentation.turns.at(-1)),{role:'user',text:'Yes',pending:true})
 assert.deepEqual(clients(f),[{text:'Yes',inputIncomplete:true}])
 assert.equal(f.events.at(-1).options.inputRejected,true)
 assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
 assert.deepEqual(f.failures,[])
})

test('late semantic rejection preserves its first literal copy and remains a separate invalidation event',()=>{
 const f=host();f.ask();f.voiced()
 f.emit({inputTranscription:{text:'Um',finished:true}})
 assert.deepEqual(clients(f),[{text:'Um',inputFinal:true}])
 f.emit({turnComplete:true})
 assert.deepEqual(clients(f),[{text:'Um',inputFinal:true}])
 assert.equal(f.events.at(-1).options.inputRejected,true)
 assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
 assert.deepEqual(f.failures,[])
})

test('microphone, echo, language and upstream rejection safeguards still exclude rejected literal input',()=>{
 for(const kind of ['microphone','echo','language','rejected']){
  const f=host();f.ask()
  if(kind!=='microphone')f.voiced()
  let text='Yes'
  if(kind==='echo'){
   text='Take a slow breath and then relax'
   f.r.captionCapture.observe({outputTranscription:{text}},Date.now())
   f.r.inputGate.beginCoachTurn();f.r.inputGate.playbackStart()
  }
  if(kind==='language')text='Я хочу поговорить об этом'
  f.emit({inputTranscription:{text,finished:true},...(kind==='rejected'?{inputRejected:true}:{}),turnComplete:true})
  f.preserveFinalNativeInput(f.r)
  assert.deepEqual(clients(f),[],kind)
  assert.equal(f.r.protocolCapture.snapshot().rows.length,0,kind)
  assert.deepEqual(f.failures,[],kind)
 }
})

test('upstream and language rejection retain the previous safe unfinished caption without recording the rejected replacement',()=>{
 for(const kind of ['upstream','language'])for(const separate of [false,true]){
  const f=host(),text='A real unfinished sentence'
  f.ask();f.voiced()
  f.emit(separate?{interimInputTranscription:{text}}:{inputTranscription:{text,finished:false}})
  assert.deepEqual(clients(f),[])
  f.emit(kind==='upstream'
   ?{inputTranscription:{text:'Rejected provider replacement',finished:true},inputRejected:true,turnComplete:true}
   :{inputTranscription:{text:'Это отклонённая замена',languageCode:'ru',finished:true},turnComplete:true})
  assert.deepEqual(clients(f),[{text,inputIncomplete:true}],kind+' '+separate)
  assert.equal(f.events.at(-1).options.inputRejected,true)
  assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
  f.preserveFinalNativeInput(f.r)
  assert.equal(clients(f).length,1,'a later lifecycle boundary cannot duplicate the retained fragment')
  assert.deepEqual(f.failures,[])
 }
})

test('Phase 0 and replaced attempt writers cannot transfer preliminary words to a bound draft',()=>{
 const f=host();f.voiced()
 f.r.pendingRecovery={remaining:20};f.r.entryReady=false
 f.captureNativeDraftInput(f.r,{inputTranscription:{text:'Continue the saved session',finished:false}})
 f.captureNativeDraftInput(f.r,null,true)
 assert.deepEqual(clients(f),[])
 f.r.pendingRecovery=null;f.r.entryReady=true
 f.captureNativeDraftInput(f.r,{inputTranscription:{text:'Old scope fragment',finished:false}})
 f.r.draftRecorder=f.writer()
 f.captureNativeDraftInput(f.r,{inputTranscription:{text:'New attempt answer',finished:true},turnComplete:true})
 assert.deepEqual(clients(f),[{text:'New attempt answer',inputFinal:true}])
 assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
})

test('a whole 8320-character final is retained exactly as bounded incomplete raw fragments',()=>{
 const f=host(),text=('Literal speech with spaces. '.repeat(400)).slice(0,8319)+'z'
 assert.equal(text.length,8320)
 f.ask();f.voiced();f.emit({inputTranscription:{text,finished:true},turnComplete:true})
 const raw=clients(f)
 assert.equal(raw.map(row=>row.text).join(''),text)
 assert.ok(raw.length>=2&&raw.every(row=>row.inputIncomplete===true&&row.text.length<=7500&&!row.inputFinal))
 assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
 assert.deepEqual(f.failures,[])
})

test('cumulative overflow preserves the previous safe buffer and records only the unrecorded literal suffix',()=>{
 for(const priorFinal of [false,true]){
  const f=host(),first='a'.repeat(4200),last='b'.repeat(4119),text=first+' '+last
  f.ask();f.voiced();f.emit({inputTranscription:{text:first,finished:priorFinal}})
  f.emit({inputTranscription:{text:last,finished:true},turnComplete:true})
  const raw=clients(f)
  assert.equal(raw.map(row=>row.text).join(''),text,priorFinal+' exact source, without a duplicated previously final prefix')
  assert.ok(raw.every(row=>row.text.length<=7500))
  assert.ok(raw.filter(row=>row.inputIncomplete).length>0)
  assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
  assert.deepEqual(f.failures,[])
 }
})

test('overflow and subsequent cumulative packets never manufacture a final short answer or admit rejected replacement text',()=>{
 const f=host(),text='c'.repeat(8320)
 f.ask();f.voiced();f.emit({inputTranscription:{text,finished:false}})
 f.emit({inputTranscription:{text:text+' Yes',finished:true}})
 f.emit({inputTranscription:{text:'Rejected '+text,finished:true},inputRejected:true,turnComplete:true})
 assert.equal(clients(f).map(row=>row.text).join(''),text+' Yes')
 assert.ok(clients(f).every(row=>row.inputIncomplete===true&&!row.inputFinal))
 assert.equal(f.r.protocolCapture.snapshot().rows.length,0)
 assert.deepEqual(f.failures,[])
})

test('capacity notification stops only in its microtask, drains pending safe text and never claims completion or a save ACK',()=>{
 for(const locale of ['ru','en'])for(const captureLimitReached of [true,false]){
  const f=host({locale});f.ask();f.voiced()
  f.emit({inputTranscription:{text:locale==='ru'?'Незавершённая фраза':'An unfinished sentence',finished:false}})
  f.notify({captureLimitReached,unrecordedCount:captureLimitReached?0:1,state:'pending',fullyRetained:true,recheck:{rows:[]}})
  assert.equal(f.r.closed,false,'do not re-enter stop from recorder.append')
  assert.equal(f.microtasks.length,1)
  f.microtasks.shift()()
  assert.equal(f.r.closed,true)
  assert.equal(f.r.presentation.phase,'error')
  assert.equal(clients(f).length,1)
  assert.equal(clients(f)[0].inputIncomplete,true)
  assert.doesNotMatch(f.r.presentation.notice,/черновик сохранён|draft is saved/iu)
  assert.match(f.r.presentation.notice,locale==='ru'?/сессия не завершена/u:/session is unfinished/u)
  assert.deepEqual(f.failures,[])
 }
})

test('restored capacity blocks a parked microphone reacquisition and is checked before new voice admission',async()=>{
 const f=host();f.r.parked=true
 f.r.draftRecorder.state=()=>({captureLimitReached:true,unrecordedCount:0,state:'saved',recheck:{rows:[]}})
 await f.resumeParked(f.r,true)
 assert.equal(f.r.closed,true)
 assert.equal(f.r.presentation.phase,'error')
 assert.deepEqual(f.failures,[])
 const start=source.slice(source.indexOf(' async function start('))
 assert.ok(start.indexOf('nativeDraftCaptureLimitReached(rawHistory)')<start.indexOf("step='mic'"))
 assert.match(start,/spec:nativeRecoverySpec\(recovery,previewSpec\)/)
 assert.ok(start.includes("if(!current()||stopForNativeDraftLimit(r))return\n    step='mic'"))
 const resolve=start.slice(start.indexOf('r.resolveRecovery=async'),start.indexOf('r.prepareReentry=async'))
 assert.match(resolve,/await bindSession\(latest,action,r\.recoverySource,decisionRead\.history\);if\(!sameConnection\(\)\|\|stopForNativeDraftLimit\(r\)\)return/)
 const choice=start.slice(start.indexOf("if(recovery.kind==='resume'&&!decision){"),start.indexOf("    step='mic'"))
 assert.ok(choice.indexOf('publish(r,{recoveryChoice:{')<choice.indexOf('if(nativeDraftCaptureLimitReached(rawHistory))'),'a full old attempt still offers its explicit Restart action')
 assert.match(choice,/else\{publish\(r,\{recoveryChoice:null\}\);await bindSession\(recovery,decision\?\.action,undefined,entryRead\.history\)\}/)
})

test('native socket never plays a duplicate readiness question after accepted consent and retries farewell only once',()=>{
 for(const locale of ['ru','en']){
  const f=host({locale,expectCompletion:true}),gate=createNativeCompletionGate(locale,{coaching:true})
  f.r.completionGate=gate
  const question=locale==='ru'?'Готовы ли вы завершить сессию?':'Are you ready to finish the session?'
  const answer=locale==='ru'?'Готов. Так готов.':'Yes'
  const farewell=locale==='ru'?'Спасибо за разговор. До встречи!':'Thank you for the conversation. Take care!'
  const pcm={parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AAAA'}}]}
  f.r.completionTurnAudio=true;f.ask(question)
  assert.equal(gate.awaitingConfirmation(),true)
  f.voiced()
  f.emit({inputTranscription:{text:answer,finished:true},outputTranscription:{text:farewell+' '+question},modelTurn:pcm})
  assert.deepEqual(f.played,[])
  f.emit({turnComplete:true})
  assert.deepEqual(f.played,[])
  assert.equal(gate.confirmed(),true)
  assert.equal(f.r.completionFarewellPending,true)
  assert.equal(f.sent.filter(p=>p.realtimeInput?.text?.includes('APPLICATION FINAL FAREWELL')).length,1)
  f.tick();f.tick()
  assert.equal(f.sent.filter(p=>p.realtimeInput?.text?.includes('APPLICATION FINAL FAREWELL')).length,1)
  f.emit({outputTranscription:{text:farewell},modelTurn:pcm,turnComplete:true})
  assert.deepEqual(f.played,['AAAA'])
  assert.deepEqual(f.completions,['completed'])
  assert.deepEqual(f.failures,[])
  assert.equal(coaches(f).filter(text=>text.includes(question)).length,1)
  assert.deepEqual(completedClients(f).slice(-1),[{text:answer}])
 }
})

test('real socket plays the verified Phase 0 generation once before turnComplete and commits only on the real boundary',async()=>{
 for(const locale of ['ru','en'])for(const personaId of personas)for(const action of ['continue','restart'])for(const semantic of [true,false]){
  const f=host({personaId,locale}),r=f.r,decisions=[]
  r.entryReady=false;r.entrySaved=false;r.pendingRecovery={remaining:45};r.pauseGeneration=0
  r.token={navigationMode:semantic?NATIVE_SEMANTIC_NAVIGATION:null}
  r.resolveRecovery=(...args)=>{decisions.push(args)}
  const invitation=resumeChoiceText(locale,personaId,true,false,null)
  const audio=data=>({modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data}}]}})
  r.inputGate.beginCoachTurn()
  f.emit({...audio('invite'),outputTranscription:{text:invitation}})
  assert.deepEqual(f.played,[])
  f.emit({generationComplete:true})
  assert.deepEqual(f.played,['invite'])
  assert.equal(r.inputGate.coachPending,true)
  f.emit({turnComplete:true})
  assert.equal(r.resumeContinueOffered,true)
  assert.equal(r.inputGate.coachPending,false)
  f.voiced()
  const text=locale==='ru'?(action==='continue'?'Продолжить сессию':'Начать заново'):(action==='continue'?'Continue':'Start over')
  f.emit({inputTranscription:{text,finished:true}})
  f.emit({...audio('ack'),outputTranscription:{text:directResumeAcknowledgementText(locale,action)}})
  f.emit({generationComplete:true})
  f.emit({generationComplete:true})
  assert.deepEqual(f.played,['invite','ack'])
  assert.equal(decisions.length,0)
  r.player.playing=true
  f.emit({turnComplete:true})
  assert.equal(decisions.length,1)
  const [accepted,source,ack]=decisions[0]
  assert.equal(accepted,action);assert.equal(source,'voice');assert.ok(ack)
  let done=false;void ack.promise.then(()=>{done=true});await Promise.resolve()
  assert.equal(done,false)
  ack.playbackEnd();assert.equal(await ack.promise,true)
  assert.deepEqual(f.played,['invite','ack'])
  assert.equal(r.presentation.turns.filter(row=>row.role==='assistant').length,2)
  assert.deepEqual(f.events,[]);assert.deepEqual(f.failures,[])
 }
})

test('ordinary native response schedules sound ahead of protocol processing, after safety',()=>{
 const f=host({locale:'ru'}),order=[]
 f.r.player.append=()=>{order.push('play');return true}
 const observe=f.r.protocolCapture.observe
 f.r.protocolCapture={...f.r.protocolCapture,observe(...args){order.push('protocol');return observe(...args)}}
 f.r.inputGate.beginCoachTurn()
 f.emit({modelTurn:{parts:[{inlineData:{data:'pcm'}}]}})
 assert.deepEqual(order,['play','protocol'])
 assert.deepEqual(f.failures,[])
})

test('native socket dispatches natural short choices without a tool or duplicate acknowledgement',async()=>{
 for(const [locale,text,action] of [['ru','Продолжаем','continue'],['ru','Начинаем сначала','restart'],['ru','Начинаем заново','restart'],['en','Let’s resume','continue'],['en','Begin again','restart']]){
  for(const semantic of [false,true]){
   const f=host({locale}),r=f.r,decisions=[]
   r.entryReady=false;r.entrySaved=false;r.pendingRecovery={remaining:45};r.pauseGeneration=0
   r.token={navigationMode:semantic?NATIVE_SEMANTIC_NAVIGATION:null}
   r.resolveRecovery=(...args)=>decisions.push(args)
   f.voiced()
   f.emit({inputTranscription:{text,finished:true}})
   f.emit({modelTurn:{parts:[{inlineData:{data:'ack'}}]},outputTranscription:{text:directResumeAcknowledgementText(locale,action)},generationComplete:true})
   assert.deepEqual(f.played,['ack'])
   assert.equal(decisions.length,0)
   f.emit({turnComplete:true})
   assert.equal(decisions.length,1)
   assert.equal(decisions[0][0],action)
   assert.equal(await decisions[0][2].promise,true)
   assert.deepEqual(f.sent,[])
   assert.deepEqual(f.events,[])
   assert.deepEqual(f.failures,[])
  }
 }
})

test('completed silent or rejected navigation acknowledgement fails closed without waiting for the timeout',async()=>{
 for(const content of [{},{outputTranscription:{text:'Начнём заново?'},modelTurn:{parts:[{inlineData:{data:'invalid'}}]}}]){
  const f=host({locale:'ru'}),r=f.r
  r.entryReady=false;r.pendingRecovery={remaining:45};r.resolvingRecovery=true;r.recoveryAction='restart'
  const timers=new Set()
  r.recoveryAck=createResumeAcknowledgement({schedule:fn=>{timers.add(fn);return fn},cancel:fn=>timers.delete(fn)})
  r.inputGate.beginCoachTurn()
  f.emit(content)
  assert.equal(timers.size,1)
  f.emit({turnComplete:true})
  assert.equal(timers.size,0)
  assert.equal(await r.recoveryAck.promise,false)
  assert.equal(r.entryReady,false)
  assert.deepEqual(f.played,[])
  assert.deepEqual(f.failures,[])
 }
})

test('PCM-only frames never re-render identical drafts or lose later captions',()=>{
 const f=host(),renders=[]
 f.r.view.setters.drafts=drafts=>renders.push(plain(drafts))
 f.r.inputGate.beginCoachTurn()
 for(let i=0;i<40;i++)f.emit({modelTurn:{parts:[{inlineData:{data:'pcm'}}]}})
 assert.equal(f.played.length,40)
 assert.equal(renders.length,0)
 f.emit({outputTranscription:{text:'Hello.'}})
 f.emit({modelTurn:{parts:[{inlineData:{data:'pcm'}}]}})
 f.emit({turnComplete:true})
 assert.deepEqual(renders,[{user:'',assistant:'Hello.'},{user:'',assistant:''}])
 assert.deepEqual(coaches(f),['Hello.'])
 assert.deepEqual(f.failures,[])
})

test('owner-authorized startup reads the journal concurrently with preferences, joining both before recovery or microphone',async()=>{
 const start=source.slice(source.indexOf(' async function start('))
 const from=start.indexOf('const continuity=nativeContinuitySupported(captureSpec)')
 const to=start.indexOf('if(continueInterrupted){',from)
 assert.ok(start.indexOf('const verified=await readiness')<start.indexOf('const skillsRead=skillPreference.readForStart'))
 assert.ok(start.indexOf('const skillsRead=skillPreference.readForStart')<from&&from<to&&to<start.indexOf('await navigator.mediaDevices.getUserMedia'))
 for(const outcome of ['valid','invalid','retired']){
  const events=[],r={abort:new AbortController()}
  let resolveSkills,live=true
  const skillsRead=new Promise(resolve=>{resolveSkills=resolve})
  const context={r,skillsRead,accountId:'synthetic',captureSpec:{},preferredSpec:{},olderSpecs:[],previousSpec:null,legacyExpressSpec:null,
   current:()=>live,nativeContinuitySupported:()=>true,flushNativeReviewedScope:async()=>true,nativeSharedRecoverySpecs:()=>[],
   appFetch:()=>{},createNativeEntryRead:()=>({}),findNativeSessionCheckpoint:async()=>{events.push('checkpoint');return {kind:'new'}},
   personaId:'mira',skillMode:'coach',resolveCoachSkills:()=>{events.push('settings');return {}},stop:()=>events.push('stopped'),ru:false}
  const run=vm.runInNewContext('(async()=>{let step;'+start.slice(from,to)+'return recovery.kind}})()',context)
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(events,['checkpoint'])
  if(outcome==='retired')live=false
  resolveSkills(outcome==='invalid'?null:{values:{}})
  assert.equal(await run,outcome==='valid'?'new':undefined)
  assert.deepEqual(events,outcome==='valid'?['checkpoint','settings']:outcome==='invalid'?['checkpoint','stopped']:['checkpoint'])
 }
})

test('native silence deadline follows the last sent voice, not captions, and resumes the same attempt once',()=>{
 for(const locale of ['ru','en'])for(const personaId of personas){
  const f=host({locale,personaId}),{r}=f
  f.ask()
  const cursor=r.protocolCapture.checkpointCursor()
  f.voiced()
  f.advance(7100)
  f.voiced()
  f.emit({inputTranscription:{text:locale==='ru'?'да':'yes',finished:false}})
  f.advance(7999)
  assert.equal(r.ready,true)
  f.emit({interimInputTranscription:{text:'...'}})
  f.advance(1)
  assert.equal(r.replyStallRecovered,true)
  assert.equal(r.checkpointCurrent,false)
  assert.equal(r.presentation.phase,'reconnecting')
  assert.equal(r.protocolCapture.checkpointCursor(),cursor)
  assert.equal(r.protocolCapture.canPractice(),false)
  assert.deepEqual(completedClients(f),[])
  assert.equal(r.socket,null)
  assert.deepEqual(f.sent,[])
  assert.deepEqual(f.failures,[])
 }
})

test('native relay releases a missing cut boundary at five seconds and rejects stale speech',()=>{
 const f=host(),{r}=f
 r.ownedRelay=true
 f.ask()
 r.inputGate.beginCoachTurn(1000)
 r.bargeFence.interrupt(r.inputGate.beginHumanInterruption(1000))
 f.voiced()
 f.emit({inputTranscription:{text:'A different topic',finished:true}})
 f.advance(4999)
 assert.equal(r.bargeFence.waiting,true)
 f.advance(1)
 assert.equal(r.bargeFence.waiting,false)
 assert.equal(r.inputGate.canSend(6000),true)
 assert.equal(r.inputGate.userSpeech,false)
 assert.equal(r.ready,true)
 assert.equal(r.presentation.phase,'listening')
 assert.deepEqual(completedClients(f),[])
 const audio=data=>({modelTurn:{parts:[{inlineData:{data}}]}})
 f.emit({...audio('late'),outputTranscription:{text:'stale answer'}})
 assert.deepEqual(f.played,[])
 assert.equal(r.inputGate.canSend(6000),true)
 f.voiced()
 f.emit({inputTranscription:{text:'I would like a pause',finished:true},...audio('new'),outputTranscription:{text:'Take your time.'},turnComplete:true})
 assert.deepEqual(f.played,['new'])
 assert.equal(r.presentation.notice,'')
 assert.deepEqual(completedClients(f),[{text:'I would like a pause'}])
 assert.deepEqual(f.failures,[])
})

test('native playback, intentional silence, user reflection and a completed question do not reconnect',()=>{
 const f=host(),{r}=f
 f.ask()
 f.advance(60000)
 assert.equal(r.ready,true)
 r.inputGate.beginCoachTurn(61000)
 r.inputGate.playbackStart()
 f.advance(30000)
 assert.equal(r.ready,true)
 r.inputGate.playbackEnd(91000)
 f.advance(7900)
 f.emit({turnComplete:true})
 f.voiced()
 f.emit({inputTranscription:{text:'Let me think',finished:true}})
 f.advance(8000)
 assert.equal(r.inputGate.isReflecting(),true)
 f.advance(60000)
 assert.equal(r.ready,true)
 assert.deepEqual(f.sent,[])
 assert.deepEqual(f.failures,[])
})

test('a late upstream interruption cannot cut local PCM after the completed question',()=>{
 const f=host(),{r}=f
 let stops=0
 r.player.stop=()=>stops++
 r.inputGate.playbackStart()
 f.ask()
 const before=r.inputGate.pendingQuestion
 f.emit({interrupted:true})
 assert.equal(stops,0)
 assert.equal(r.inputGate.playing,true)
 assert.equal(r.inputGate.pendingQuestion,before)
 assert.deepEqual(f.failures,[])
})

test('a silent Phase 0 invitation or lost navigation boundary still allows a trusted manual selection once',()=>{
 for(const spoken of [false,true]){
  const f=host(),{r}=f,actions=[]
  r.entryReady=false;r.pendingRecovery={remaining:60};r.phaseZeroStallRecovered=true
  r.resolveRecovery=(action,source)=>{actions.push([action,source]);r.resolvingRecovery=true}
  if(spoken){
   f.voiced();r.inputGate.notePhaseZeroProgress(1000)
   f.emit({inputTranscription:{text:'I might',finished:false}})
  }
  r.inputGate.beginCoachTurn(1000)
  f.advance(7999);f.manual('continue')
  assert.deepEqual(actions,[])
  f.advance(1)
  assert.deepEqual(actions,[])
  f.manual('restart')
  assert.deepEqual(actions,[['restart','manual']])
  assert.deepEqual(f.sent,[])
  assert.deepEqual(f.failures,[])
 }
})

test('stalled Caesar reply retains the visible client bubble before a resumed answer, never replays or validates it',()=>{
 for(const locale of ['en','ru'])for(const finished of [true,false,undefined]){
  const f=host({personaId:'caesar',locale}),{r}=f
  const text=locale==='ru'?'Всё хорошо.':"I'm good."
  f.ask();f.voiced()
  f.emit({inputTranscription:{text,finished}})
  assert.equal(r.presentation.drafts.user,text)
  const cursor=r.protocolCapture.checkpointCursor()
  f.advance(8000)
  assert.equal(r.presentation.phase,'reconnecting')
  assert.equal(r.presentation.drafts.user,'')
  assert.equal(r.protocolCapture.checkpointCursor(),cursor)
  assert.deepEqual(completedClients(f),[])
  assert.deepEqual(f.sent,[])
  f.publishCaptions(r,{outputTranscription:{text:'I understand.'},turnComplete:true})
  assert.deepEqual(plain(r.presentation.turns.map(t=>t.role)),['assistant','user','assistant'])
  assert.equal(r.presentation.turns[1].text,text)
  assert.equal(Boolean(r.presentation.turns[1].pending),finished!==true)
  assert.deepEqual(f.failures,[])
 }
})

test('transport reset keeps only the displayed microphone text once, including an unfinished hypothesis',()=>{
 for(const finished of [true,false]){
  const f=host({personaId:'caesar'}),{r}=f
  f.ask();f.voiced();f.emit({inputTranscription:{text:'I feel fine',finished}})
  f.reconnect(r)
  f.preserveFinalNativeInput(r)
  const user=r.presentation.turns.filter(t=>t.role==='user')
  assert.equal(user.length,1)
  assert.equal(user[0].text,'I feel fine')
  assert.equal(Boolean(user[0].pending),!finished)
  assert.deepEqual(f.sent,[])
  assert.deepEqual(f.failures,[])
 }
 const f=host()
 f.ask()
 f.emit({inputTranscription:{text:'No microphone evidence',finished:true}})
 f.reconnect(f.r)
 assert.equal(f.r.presentation.turns.some(t=>t.role==='user'),false)
})

test('rejected replacement text and recovery choices never become retained chat fragments',()=>{
 for(const phaseZero of [false,true]){
  const f=host(),{r}=f
  f.ask();f.voiced()
  if(phaseZero){r.entryReady=false;r.pendingRecovery={remaining:60}}
  f.publishCaptions(r,{inputTranscription:{text:'Maybe',finished:false}})
  f.publishCaptions(r,phaseZero?{interrupted:true}:{inputRejected:true,turnComplete:true,inputTranscription:{text:'replacement',finished:true}})
  assert.equal(r.presentation.turns.some(t=>t.role==='user'),false)
 }
})

test('Express Relax returning to an older checkpoint retains a short partial reply without replaying the last coach question',()=>{
 const f=host({locale:'ru'}),{r}=f;
 r.checkpointCurrent=false;r.pauseGeneration=7;r.pendingParkedContinuation=7;
 f.ask();f.voiced();
 f.emit({interimInputTranscription:{text:'ну давай'}});
 r.attunedRelax=true;
 f.reconnect(r);
 assert.deepEqual(clients(f),[{text:'ну давай',inputIncomplete:true}]);
 assert.equal(r.protocolCapture.snapshot().rows.length,0);
 assert.equal(r.pendingParkedContinuation,null);
 assert.equal(r.inputGate.stalledAwaitInput,true);
 assert.equal(r.presentation.phase,'reconnecting');
 assert.equal(f.sent.length,0);
 assert.deepEqual(f.failures,[]);
});

test('Express Relax clean checkpoint reconnect keeps its existing one-shot continuation',()=>{
 const f=host(),{r}=f;
 r.attunedRelax=true;r.checkpointCurrent=true;r.pauseGeneration=7;
 f.reconnect(r);
 assert.equal(r.pendingParkedContinuation,7);
 assert.equal(r.inputGate.stalledAwaitInput,false);
 assert.deepEqual(f.failures,[]);
});

test('native socket keeps an already audible Express answer while the independently delayed final caption settles',()=>{
 const f=informationalHost(),text=f.field.options[0].answers[0],before=completedClients(f).length
 f.r.attunedRelax=true
 // This host uses the historical capture for verifying raw journal writes;
 // supply the current module's ordinary-dialogue predicate at this boundary.
 f.r.protocolCapture.liveDialogue=()=>true
 f.voiced()
 f.emit({interimInputTranscription:{text,finished:false},turnComplete:true})
 f.r.player.playing=true
 f.r.inputGate.playbackStart()
 f.expire()
 assert.equal(f.r.inputGate.awaitingInputCompletion(),true)
 assert.equal(completedClients(f).length,before)
 f.emit({inputTranscription:{text,finished:true}})
 assert.equal(f.r.inputGate.awaitingInputCompletion(),false)
 assert.deepEqual(completedClients(f).slice(before),[{text}])
 assert.equal(f.r.inputCompletionTimer,null)
 assert.deepEqual(f.failures,[])
})

test('an open ordinary Express call keeps its recognized turn during a short reply stall',()=>{
 const f=host({personaId:'harry',locale:'ru'}),{r}=f
 r.attunedRelax=true
 r.protocolCapture.liveDialogue=()=>true
 f.ask();f.voiced();f.emit({inputTranscription:{text:'Мне хочется немного отдохнуть.',finished:true}})
 const socket=r.socket
 f.advance(8000)
 assert.equal(r.socket,socket)
 assert.equal(r.ready,true)
 assert.equal(r.presentation.notice,'Коуч готовит ответ…')
 f.advance(2999)
 assert.equal(r.socket,socket)
 f.advance(1)
 assert.equal(r.presentation.phase,'reconnecting')
 assert.ok(f.events.some(event=>event.rows.some(row=>event.options.inputFinal===true&&row.role==='client'&&row.text==='Мне хочется немного отдохнуть.')))
})

test('parked provider tails never enter real input, audio or journal reducers',()=>{
 const f=host()
 f.ask();f.voiced();f.emit({inputTranscription:{text:'unfinished',finished:false}})
 f.park(f.r)
 const counts=[f.events.length,f.played.length,f.r.protocolCapture.snapshot().rows.length]
 const pending=f.r.parkedProviderTurn
 assert.equal(pending?.socket,f.r.socket)
 f.emit({inputTranscription:{text:'discarded stale input',finished:true},modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AAE='}}]},outputTranscription:{text:'discarded stale output'}})
 assert.equal(pending.pending,true)
 assert.deepEqual([f.events.length,f.played.length,f.r.protocolCapture.snapshot().rows.length],counts)
 assert.equal(f.r.inputGate.coachPending,false,'parked provider tail does not arm the new input gate')
 f.emit({turnComplete:true})
 assert.equal(pending.pending,false)
 assert.deepEqual([f.events.length,f.played.length,f.r.protocolCapture.snapshot().rows.length],counts)
})
