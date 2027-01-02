import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {inspectSmartStartSessionBrief} from '../lib/coaching/session-brief-shadow.mjs'
import {smartStartLiveDirector,smartStartEntry} from '../lib/coaching/smart-start-live.mjs'
import {prepareDirectCoachRecovery,confirmDirectCoachRecovery} from '../lib/coaching/coach-session-recovery.mjs'
import {attachAntiStressNative} from '../lib/coaching/anti-stress-free-native.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
const model='gemini-3.1-flash-live-preview'
const selection=(personaId='mira',locale='en')=>({personaId,locale,courseSessionId:'smart-start',scenarioReleaseId:'hh-smart-start-v1',omitLife:false})
const binding={startedAtMs:1000,expiresAtMs:181000,admissionExpiresAtMs:13000,reservedSeconds:180}
const deadlineAt=190000
const args=(s=selection())=>({enabled:true,selection:s,setup:smartStartLiveDirector(s,model).setup,binding,deadlineAt,now:2000})
test('flag disabled even with invalid data; no read or computation',()=>{
 assert.equal(inspectSmartStartSessionBrief({enabled:false,get selection(){throw Error('must not read')}}),null)
 assert.equal(inspectSmartStartSessionBrief({enabled:'true'}),null)
})
test('22 eligible Smart Start setups use seven mapped layers with 9 exact existing sections, no client data',()=>{
 let count=0
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['en','ru']){
   if(!lockedCoachSessionVoice(personaId,locale))continue
   const a=args(selection(personaId,locale)),before=JSON.stringify(a),m=inspectSmartStartSessionBrief(a)
   assert.equal(JSON.stringify(a),before);assert.deepEqual(m,inspectSmartStartSessionBrief(a));assert.equal(Object.keys(m.layers).length,7)
   assert.equal(m.metrics.sectionCount,9);assert.equal(new Set(Object.values(m.layers).flatMap(l=>l.sections)).size,9)
   assert.equal(m.layers.clientContext.omitted,true);assert.equal(m.layers.courseBrief.active,false)
   assert.equal(m.layers.runtimeState.remainingMs,179000);assert.equal(m.voice,lockedCoachSessionVoice(personaId,locale));count++
 }
 assert.equal(count,22)
})
test('strict pin, language, voice, provider and resume boundary',()=>{
 for(const f of [a=>a.selection.scenarioReleaseId='wrong',a=>a.selection.locale='es',a=>a.setup.model='models/paid',a=>a.setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName='Invalid',a=>a.setup.sessionResumption={},a=>a.setup.outputAudioTranscription={}]){const a=args();f(a);assert.throws(()=>inspectSmartStartSessionBrief(a),/SESSION_BRIEF_SHADOW_INVALID/)}
})
test('server reservation bounded by the earliest actual limit, no new time',()=>{
 const a=args();assert.equal(inspectSmartStartSessionBrief({...a,deadlineAt:5000}).layers.runtimeState.remainingMs,3000)
 assert.equal(inspectSmartStartSessionBrief({...a,now:12000}).layers.runtimeState.remainingMs,169000)
 assert.throws(()=>inspectSmartStartSessionBrief({...a,now:13000}),/INVALID/)
 assert.throws(()=>inspectSmartStartSessionBrief({...a,binding:{...binding,reservedSeconds:181}}),/INVALID/)
 assert.throws(()=>inspectSmartStartSessionBrief({...a,deadlineAt:a.now}),/INVALID/)
})
test('metadata never copies raw text or identifiers or tool arguments',()=>{
 const a=args();a.selection.accountId='synthetic-account-private';a.selection.recoveryProof='synthetic-token';a.setup.systemInstruction.parts[0].text+='\nsynthetic-test-content'
 const m=JSON.stringify(inspectSmartStartSessionBrief(a));for(const x of ['synthetic-account-private','synthetic-token','synthetic-test-content','systemInstruction','functionDeclarations','startedAtMs','expiresAtMs'])assert.ok(!m.includes(x),x)
})
const actor={id:'synthetic-owner',claims:{session_id:'synthetic-auth-session'}}
const key=Buffer.alloc(32,42)
function entry(){
 const scope={personaId:'mira',sessionId:'00000000-0000-4000-8000-000000000001',courseSessionId:'smart-start',courseScenarioVersion:'hh-smart-start-v1',mode:'start'}
 const challenge=prepareDirectCoachRecovery(scope,{key,actor}).challenge
 const recoveryProof=confirmDirectCoachRecovery(scope,challenge,{key,actor,confirmed:true})
 return {type:'hh_smart_start_enter',accountId:actor.id,sessionId:scope.sessionId,recoveryProof,personaId:scope.personaId,locale:'en',courseSessionId:scope.courseSessionId,scenarioReleaseId:scope.courseScenarioVersion,adult:true,voiceConsent:true,nonpersonalOnly:true,trainingUseConsent:true}
}
test('existing authentic entry fence: wrong owner, scope, consent or injected data rejected',()=>{
 const e=entry();assert.equal(smartStartEntry(JSON.stringify(e),{actor,key}).scenarioReleaseId,'hh-smart-start-v1')
 for(const change of [{accountId:'other-owner'},{scenarioReleaseId:'wrong'},{voiceConsent:false},{trainingUseConsent:false},{nonpersonalOnly:false},{privateHistory:'not allowed'},{sessionId:'00000000-0000-4000-8000-000000000002'}])assert.throws(()=>smartStartEntry(JSON.stringify({...e,...change}),{actor,key}))
 assert.throws(()=>smartStartEntry(JSON.stringify(e),{actor:{...actor,claims:{session_id:'different'}},key}))
})
async function fakeRelay(enabled,{badLease=false,badEntry=false}={}){
 const client=new EventEmitter();client.readyState=1;client.bufferedAmount=0;client.send=()=>{};client.close=()=>{}
 const socket=new EventEmitter();socket.readyState=1;socket.terminate=()=>{};socket.close=()=>{}
 const frames=[];let opened=0,settled=0
 attachAntiStressNative(client,{owner:'synthetic-owner',program:'acquaintance',readSmartStart:frame=>smartStartEntry(frame,{actor,key}),sessionBriefShadow:enabled,
   verifyProject:async()=>({model,apiKey:'fixture-only'}),reserve:async()=>({...binding,startedAtMs:badLease?3000:1000}),
   settle:async()=>{settled++;return true},attempt:async()=>{},delivered:async()=>{},openProvider:()=>{opened++;queueMicrotask(()=>socket.emit('open'));return {socket,send:packet=>frames.push(packet)}},
   uuid:()=> 'fixture-id',deadlineAt:200000,now:()=>2000,schedule:()=>0,cancel:()=>{}})
 client.emit('message',JSON.stringify({...entry(),...(badEntry?{trainingUseConsent:false}:{})}))
 for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r))
 return {frames,opened,settled}
}
test('actual relay sends exactly the existing provider setup with flag off or on (fake provider only)',async()=>{
 const off=await fakeRelay(false),on=await fakeRelay(true);assert.equal(off.opened,1);assert.equal(on.opened,1);assert.equal(off.frames.length,1);assert.deepEqual(on.frames,off.frames)
})
test('enabled shadow rejects contradictory server reservation before fake provider opens',async()=>{
 const r=await fakeRelay(true,{badLease:true});assert.equal(r.opened,0)
})

test('feature flag cannot authorize an unconsented entry',async()=>{for(const enabled of [true,false]){const r=await fakeRelay(enabled,{badEntry:true});assert.equal(r.opened,0)}})
