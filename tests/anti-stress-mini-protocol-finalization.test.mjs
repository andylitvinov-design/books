import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {nativeCompletionCheckpoint} from '../lib/coaching/native-completion-consent.mjs'
import {createAntiStressObservedTranscript,finalizedObservedInputBoundary} from '../lib/coaching/anti-stress-observed-transcript.mjs'
import {createNativeRehearsalCapture,nativeRuntimeScenarioSpec} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {parkNativeProviderTurn} from '../lib/coaching/native-parked-turn.mjs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {createNativeJournalSaver} from '../lib/coaching/native-journal-outbox.mjs'
import {createNativeReviewedAutosave,nativeAutoSaveVerifiedProtocol,nativeProtocolReviewState,nativeReviewedPresentation,readNativeCheckpoint} from '../lib/coaching/native-rehearsal-reviewed-save.mjs'
import {nativeDraftPresentation} from '../lib/coaching/native-draft-journal.mjs'
const id='11111111-1111-4111-8111-111111111111',accountId='normal-stop-fixture'
const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')

test('an explicit textless final also finalizes the provider stream with omitted finished metadata',()=>{
 const t=createAntiStressObservedTranscript()
 t.observe({inputTranscription:{text:'Yes'},outputTranscription:{text:'An unplayed next question?'}},1)
 t.observe({inputTranscription:{finished:true}},2)
 assert.deepEqual(t.observe(finalizedObservedInputBoundary(),3),[{role:'client',text:'Yes',atMs:3}])
 assert.deepEqual(t.observe(finalizedObservedInputBoundary(),4),[])
})
test('textless final survives normal Hang Up in all eight coaches RU/EN without binding an unplayed question',()=>{
 for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const cap=createNativeRehearsalCapture(id,spec),gate=new NativeCoachInputGate()
  cap.observe({outputTranscription:{text:spec.fields[0].question},turnComplete:true},1)
  gate.noteSentFrame(.05,50)
  cap.observe(gate.observedContent({inputTranscription:{text:locale==='ru'?'Да':'Yes'},outputTranscription:{text:spec.fields[1].question}}),2)
  cap.observe(gate.observedContent({inputTranscription:{finished:true}}),3)
  assert.equal(cap.snapshot().rows.length,0)
  const final=cap.observe(finalizedObservedInputBoundary(),4)
  assert.equal(final?.rows[0]?.fieldId,'start_permission',personaId+' '+locale)
  assert.equal(final.rows[0].value,spec.fields[0].options[0].value)
  assert.equal(cap.observe(finalizedObservedInputBoundary(),5),null)
  cap.observe({inputTranscription:{text:spec.fields[1].options[0].value},turnComplete:true},6)
  assert.equal(cap.snapshot().rows.length,1)
 }
})
test('textless final cannot promote separate interim, absent input, rejected or interrupted input',()=>{
 for(const packets of [
  [{inputTranscription:{finished:true}}],
  [{inputTranscription:{text:'Yes'}}],
  [{interimInputTranscription:{text:'Yes'}},{inputTranscription:{finished:true}}],
  [{inputTranscription:{text:'Yes'}},{interimInputTranscription:{text:'No'}},{inputTranscription:{finished:true}}],
  [{inputTranscription:{text:'Yes'}},{inputRejected:true},{inputTranscription:{finished:true}}],
  [{inputTranscription:{text:'Yes'}},{interrupted:true},{inputTranscription:{finished:true}}],
 ]){
  const t=createAntiStressObservedTranscript()
  packets.forEach((p,i)=>t.observe(p,i))
  assert.deepEqual(t.observe(finalizedObservedInputBoundary(),100),[],JSON.stringify(packets))
 }
})
test('textless final preserves microphone, completed-question and consent gates',()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'alex',compactExpress:true})
 for(const answer of ['No',"I'm not ready","I don't agree",'Yes?', '"Yes"']){
  const cap=createNativeRehearsalCapture(id,spec)
  cap.observe({outputTranscription:{text:spec.fields[0].question},turnComplete:true},1)
  cap.observe({inputTranscription:{text:answer}},2);cap.observe({inputTranscription:{finished:true}},3)
  cap.observe(finalizedObservedInputBoundary(),4)
  assert.notEqual(cap.snapshot().rows.find(row=>row.fieldId==='start_permission')?.value,'Yes',answer)
 }
 for(const asked of [true,false]){
  const cap=createNativeRehearsalCapture(id,spec),gate=new NativeCoachInputGate()
  cap.observe({outputTranscription:{text:spec.fields[0].question},...(asked?{turnComplete:true}:{})},1)
  if(!asked)gate.noteSentFrame(.05,50)
  cap.observe(gate.observedContent({inputTranscription:{text:'Yes'}}),2)
  cap.observe(gate.observedContent({inputTranscription:{finished:true}}),3)
  assert.equal(cap.observe(finalizedObservedInputBoundary(),4),null)
  assert.equal(cap.snapshot().rows.length,0)
 }
})

function named(name){
 const start=source.indexOf('function '+name+'(')
 assert.ok(start>=0,name)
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
 throw Error('Could not extract '+name)
}
// Production stop, cleanup, captions, presentation, autosave and pause functions.
// Only browser/audio resources and the remote journal transport are fixtures.
function host(r){
 const pause=source.slice(source.indexOf('const elapsedVoice='),source.indexOf('export function nativeVoiceStartNotice'))
 const code=['let nativeWindow=r;const pendingDraftWriters=new Set();',pause,...['publish','clearReplyGrace','reviewedPresentation','saveNeutralProtocol','pendingDraftWriterCurrent','wakePendingDraftWriter','notifyPendingDraftWriter','retirePendingDraftWriter','finishDraftWriter','flushPendingDraftWriter','clean','stop','captureNativeDraftInput','publishCaptions'].map(named),'globalThis.invoke=(...args)=>stop(r,...args)'].join('\n')
 const context={r,Date,Promise,performance,clearTimeout,clearInterval,navigator:{},restoreCoachIos27LiveDuplex:()=>{},t:{},safeError:(_t,key)=>key,createAntiStressObservedTranscript,finalizedObservedInputBoundary,nativeAutoSaveVerifiedProtocol,nativeProtocolReviewState,nativeReviewedPresentation,nativeDraftPresentation,nativeCompletionCheckpoint}
 vm.runInNewContext(code,context)
 return context.invoke
}
function transport(spec){
 const expectedScope=JSON.stringify([accountId,spec.program,spec.courseSessionId,spec.coachId,spec.locale,spec.version,spec.releaseId??null])
 const records=new Map(),remote=new Map(),staged=[],writes=[];let sequence=0
 const outbox={
  async stage(scope,draft){
   assert.equal(scope,expectedScope)
   const recordKey=JSON.stringify([scope,draft.id,draft.revision]),prior=records.get(recordKey)
   if(prior){assert.deepEqual(prior.draft,draft);return prior}
   const op={recordKey,operationId:'22222222-2222-4222-8222-'+String(++sequence).padStart(12,'0'),draft:structuredClone(draft)}
   staged.push(op);records.set(recordKey,op);return op
  },
  async list(scope){assert.equal(scope,expectedScope);return [...records.values()]},
  async remove(scope,op){assert.equal(scope,expectedScope);assert.equal(records.get(op.recordKey)?.operationId,op.operationId);records.delete(op.recordKey)},
 }
 const fetcher=async(path,body,method,options)=>{
  assert.equal(options.accountId,accountId)
  if(method==='GET')return {entry:remote.get(new URLSearchParams(path.split('?')[1]).get('id'))}
  const previous=remote.get(body.id);assert.equal(body.revision,previous?.revision??0)
  writes.push(body)
  const entry={...body,revision:body.revision+1};delete entry.operationId;remote.set(body.id,entry)
  return {saved:true,entry}
 }
 return {saver:createNativeJournalSaver(fetcher,accountId,spec,{outbox}),records,remote,staged,writes}
}
test('actual normal Hang Up retains final canonical answer and cursor through durable outbox, with explicit auto/manual save choice',async()=>{
 for(const autoSaveProtocol of [true,false]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'alex',compactExpress:true})
  const cap=createNativeRehearsalCapture(id,spec),wire=transport(spec)
  const controller=createNativeReviewedAutosave({sessionId:id,accountId,spec,timezone:'UTC',localDay:'2026-12-08',stage:wire.saver.stage,save:wire.saver.save})
  assert.equal(controller.setEntryCheck(cap.snapshot(),{action:'new',source:'automatic'}),true)
  assert.equal(await controller.flush(),true)
  const gate=new NativeCoachInputGate(),captions=createAntiStressObservedTranscript()
  cap.observe({outputTranscription:{text:spec.fields[0].question},turnComplete:true},1)
  gate.noteSentFrame(.05,50)
  const input=gate.observedContent({inputTranscription:{text:"Yes, I'm ready",finished:true},outputTranscription:{text:spec.fields[1].question}})
  cap.observe(input,2);captions.observe(input,2)
  const r={entryReady:true,protocolCapture:cap,captureSpec:spec,inputGate:gate,captionCapture:captions,reviewedSave:controller,autoSaveProtocol,entryData:{},abort:new AbortController(),presentation:{turns:[]},attemptClock:{elapsed:()=>12,pause:()=>12,remaining:()=>88},view:{active:{current:null},waveRef:{current:null},setters:{}}}
  r.view.active.current=r
  const stop=host(r)
  stop()
  assert.equal(r.closed,true)
  assert.equal(r.presentation.phase,'ended')
  assert.equal(r.presentation.sampleProtocol.rows[0].fieldId,'start_permission')
  assert.equal(r.presentation.sampleProtocol.rows[0].value,'Yes')
  assert.equal(r.presentation.turns.length,1)
  assert.equal(r.presentation.turns[0].role,'user')
  assert.equal(r.presentation.turns[0].text,"Yes, I'm ready")
  assert.equal(await controller.flush(),true)
  const checkpoint=readNativeCheckpoint(wire.remote.get(id),spec)
  assert.ok(checkpoint)
  assert.equal(checkpoint.cursor,'opening_preference','stop updates cursor after final client capture')
  assert.equal(checkpoint.elapsed,12)
  assert.equal(checkpoint.rows.length,0,'consent remains separate; no raw ACK in this transport fixture')
  assert.equal(wire.records.size,0,'only acknowledged outbox operations are retired')
  assert.deepEqual(wire.writes.map(row=>row.revision),wire.writes.map((_row,i)=>i),'revisions are ordered with no duplicate write')
  assert.equal(new Set(wire.staged.map(op=>op.operationId)).size,wire.staged.length)
  {
   assert.equal(nativeProtocolReviewState(r.presentation.sampleProtocol,controller.status()).pending,1)
   assert.equal(r.presentation.protocolOpen,true)
   const row=r.presentation.sampleProtocol.rows[0]
   assert.equal(controller.approve(r.presentation.sampleProtocol,row.fieldId,row.value,row.status),true)
   assert.equal(await controller.flush(),true)
   const manual=readNativeCheckpoint(wire.remote.get(id),spec)
   assert.equal(manual.cursor,'opening_preference')
   assert.equal(manual.rows[0].value,'Yes')
   assert.equal(wire.records.size,0)
  }
  const revision=controller.status().revision,writes=wire.writes.length
  stop();await controller.flush()
  assert.equal(controller.status().revision,revision)
  assert.equal(wire.writes.length,writes,'a repeated local stop cannot duplicate canonical input')
  assert.equal(controller.status().saved.length,1)
 }
})

test('actual error shutdown retains explicit final input before transport cleanup without claiming completion',async()=>{
 const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','ru',{relaxPreferences:true,personaId:'merlin',compactExpress:true})
 const cap=createNativeRehearsalCapture(id,spec),wire=transport(spec)
 const controller=createNativeReviewedAutosave({sessionId:id,accountId,spec,timezone:'UTC',localDay:'2026-12-09',stage:wire.saver.stage,save:wire.saver.save})
 controller.setEntryCheck(cap.snapshot(),{action:'new',source:'automatic'});await controller.flush()
 const gate=new NativeCoachInputGate(),captions=createAntiStressObservedTranscript()
 cap.observe({outputTranscription:{text:spec.fields[0].question},turnComplete:true},1)
 gate.noteSentFrame(.05,50)
 const input=gate.observedContent({inputTranscription:{text:'Да',finished:true}})
 cap.observe(input,2);captions.observe(input,2)
 const r={entryReady:true,protocolCapture:cap,captureSpec:spec,inputGate:gate,captionCapture:captions,reviewedSave:controller,autoSaveProtocol:true,abort:new AbortController(),presentation:{turns:[]},attemptClock:{elapsed:()=>12,pause:()=>12,remaining:()=>88},view:{active:{current:null},waveRef:{current:null},setters:{}}}
 r.view.active.current=r
 host(r)('error','socket','Connection interrupted',true)
 assert.equal(r.presentation.phase,'error')
 assert.equal(r.presentation.sampleProtocol.rows[0]?.value,spec.fields[0].options[0].value)
 assert.equal(r.presentation.turns[0]?.text,'Да')
 assert.equal(await controller.flush(),true)
 assert.notEqual(readNativeCheckpoint(wire.remote.get(id),spec).cursor,'complete')
 controller.close()
})

test('pause and reconnect drain only explicitly final microphone input before resetting the boundary',()=>{
 for(const action of ['park','reconnect'])for(const final of [true,false]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini','en',{relaxPreferences:true,personaId:'alex',compactExpress:true})
  const cap=createNativeRehearsalCapture(id,spec),gate=new NativeCoachInputGate(),captions=createAntiStressObservedTranscript()
  cap.observe({outputTranscription:{text:spec.fields[0].question},turnComplete:true},1)
  gate.noteSentFrame(.05,50)
  const input=gate.observedContent({inputTranscription:{text:'Yes',finished:final}})
  cap.observe(input,2);captions.observe(input,2)
  const saved=[],r={entryReady:true,tokenRequestStarted:true,started:true,ready:true,protocolCapture:cap,captureSpec:spec,inputGate:gate,captionCapture:captions,reviewedSave:{status:()=>({saved:[]}),setCursor:(snapshot)=>saved.push(snapshot),setElapsed:()=>{},flush:async()=>true},autoSaveProtocol:false,abort:new AbortController(),presentation:{turns:[]},attemptClock:{elapsed:()=>12,pause:()=>12,remaining:()=>88},view:{active:{current:null},waveRef:{current:null},setters:{}},socket:{readyState:1,send:()=>{},close:()=>{}}}
  r.view.active.current=r
  const pause=source.slice(source.indexOf('const elapsedVoice='),source.indexOf('export function nativeVoiceStartNotice'))
  const code=['let nativeWindow=r;',pause,...['publish','clearReplyGrace','reviewedPresentation','saveNeutralProtocol','captureNativeDraftInput','publishCaptions','preserveFinalNativeInput','clearSemanticNavigation','releaseCapture','clearPracticeHold',action].map(named),action+'(r)'].join('\n')
  vm.runInNewContext(code,{r,parkNativeProviderTurn,Date,Promise,performance,clearTimeout,clearInterval,setTimeout:()=>0,navigator:{},restoreCoachIos27LiveDuplex:()=>{},canResumeNativePractice:()=>true,nativeDraftPresentation,nativeReviewedPresentation,createAntiStressObservedTranscript,finalizedObservedInputBoundary,nativeAutoSaveVerifiedProtocol})
  assert.equal(cap.snapshot().rows.length,final?1:0,action+' '+final)
  assert.equal(saved.length,final?1:0,action+' '+final)
  assert.equal(r.presentation.turns.length,final?1:0)
 }
})


test('native Mini captures every current executable checkpoint without a synchronous Director',()=>{
 for(const personaId of ['mira','max','harry','genie','alex','sofia','merlin','caesar'])for(const locale of ['ru','en']){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId,compactExpress:true})
  const cap=createNativeRehearsalCapture(id,spec)
  const fields=spec.fields.filter(f=>personaId==='caesar'||f.id!=='coach_reflection')
  let at=1
  const reaction=locale==='ru'?'Рад снова встретиться. ':'Good to meet again. '
  for(const field of fields){
   const question=field.id==='start_permission'?(reaction+field.question).replace(/\?$/u,''):field.question
   cap.observe({outputTranscription:{text:question},turnComplete:true},at++)
   const answer=field.id==='start_permission'&&locale==='ru'?'Да, я согласен':field.options[0].value
   const changed=cap.observe({inputTranscription:{text:answer,finished:true},turnComplete:true},at++)
   assert.equal(changed?.rows.find(row=>row.fieldId===field.id)?.value,field.options[0].value,personaId+' '+locale+' '+field.id)
  }
  assert.equal(cap.snapshot().rows.length,fields.length,personaId+' '+locale)
 }
})

import './native-raw-input-capture.test.mjs'
