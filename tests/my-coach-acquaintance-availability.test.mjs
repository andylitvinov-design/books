import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const source=readFileSync(new URL('../lib/app/my-coach-acquaintance.js',import.meta.url),'utf8')
function body(start,end){
 const a=source.indexOf(start),b=source.indexOf(end,a)
 assert.ok(a>=0&&b>a,'extract the whole actual production function')
 return source.slice(a,b).replace(/^export /gm,'')
}
const actual=body('function provider(env,','const encounterScope=')+
 body('function publicQuestionVoiceConfigured(',['export','async function readMyCoachAcquaintance('].join(' '))
const guidedPolicy={version:'public-authored-questions'},privatePolicy={version:'private-dialogue'}
function fixture({privateConfigured=false,freeConfigured=false,project=true,identity=true,voice=true}={}){
 const calls={credentials:0,privateConfig:0}
 const getAccessToken=()=>{calls.credentials++;throw Error('metadata must not request credentials')}
 const availability=Function('privateAcquaintanceGeminiConfig','geminiFreeLiveConfig','configuredAcquaintanceFreeProject',
  'validGoogleProjectIdentity','lockedCoachSessionVoice','mayRenderPublicGeminiAudio','guidedPolicy','acquaintancePolicy',
  'accountInference','textTransport',actual+'return myCoachAcquaintanceAvailability')(
   ()=>{calls.privateConfig++;return privateConfigured?{provider:'gemini_live'}:null},
   ()=>freeConfigured?{provider:'gemini_live_free'}:null,
   (env,country)=>project&&country==='CA',()=>identity,
   (persona,locale)=>voice&&persona==='mira'&&['en','ru','es'].includes(locale)?'Kore':null,
   country=>country==='CA',guidedPolicy,privatePolicy,
   consent=>consent?.memory_enabled===true&&consent.sensitive_enabled===true&&consent.third_party_inference_enabled===true,
   'first_party_text')
 return {read:(encounter=null,{env={},country='CA',consent=null,token=getAccessToken}={})=>
  availability(env,encounter,country,consent,token),calls}
}
const text=(locale='en',extra={})=>({transport:'first_party_text',policyVersion:guidedPolicy.version,personaId:'mira',locale,...extra})
function noLiveVoice(result){
 assert.equal(result.privateVoiceAvailable,false)
 assert.equal(result.speechAvailable,false)
 assert.equal(result.voiceMode,'unavailable')
 assert.equal(result.unavailableReason,'gemini_voice_unavailable')
}

test('configured private Gemini never advertises admitted My Coach microphone or speech',()=>{
 const f=fixture({privateConfigured:true})
 for(const encounter of [null,text(),{...text(),transport:'gemini_live_duplex',policyVersion:privatePolicy.version}]){
  for(const consent of [null,{memory_enabled:true,sensitive_enabled:true,third_party_inference_enabled:true,revision:7}]){
   const result=f.read(encounter,{consent})
   assert.equal(result.available,true)
   assert.equal(result.publicQuestionVoiceAvailable,false)
   noLiveVoice(result)
  }
 }
 assert.equal(f.calls.credentials,0)
 assert.ok(f.calls.privateConfig>0,'exercise the real private-config selection branch')
})

test('first-party text remains available without any voice provider',()=>{
 const f=fixture()
 for(const encounter of [null,text()]){
  const result=f.read(encounter)
  assert.equal(result.available,true)
  assert.equal(result.policy.version,guidedPolicy.version)
  noLiveVoice(result)
 }
 assert.equal(f.calls.credentials,0)
})

test('approved public authored questions remain separate from private native conversation',()=>{
 const f=fixture({privateConfigured:true,freeConfigured:true})
 for(const locale of ['en','ru','es']){
  const result=f.read(text(locale))
  assert.equal(result.available,true)
  assert.equal(result.publicQuestionVoiceAvailable,true)
  assert.equal(result.voiceMode,'public_prompts')
  assert.equal(result.speechAvailable,true)
  assert.equal(result.privateVoiceAvailable,false)
  assert.equal(result.unavailableReason,undefined)
 }
 for(const encounter of [
  text('en',{transport:'gemini_live_duplex'}),
  text('en',{policyVersion:privatePolicy.version}),
  text('en',{transport:'gemini_live_duplex',policyVersion:privatePolicy.version})
 ]){
  const result=f.read(encounter)
  assert.equal(result.publicQuestionVoiceAvailable,false)
  noLiveVoice(result)
 }
 assert.equal(f.calls.credentials,0)
})

test('public question metadata preserves region, identity, project, credentials and locked voice gates',()=>{
 for(const config of [{freeConfigured:false},{project:false},{identity:false},{voice:false}]){
  const f=fixture({privateConfigured:true,freeConfigured:true,...config})
  const result=f.read(text())
  assert.equal(result.publicQuestionVoiceAvailable,false)
  noLiveVoice(result)
  assert.equal(f.calls.credentials,0)
 }
 const f=fixture({privateConfigured:true,freeConfigured:true})
 for(const result of [f.read(text(),{country:'DE'}),f.read(text(),{token:null}),f.read(text('fr')),f.read(text('en',{personaId:'unknown'}))]){
  assert.equal(result.publicQuestionVoiceAvailable,false)
  noLiveVoice(result)
 }
 assert.equal(f.calls.credentials,0)
})

test('disabled acquaintance cannot advertise voice even when both configurations remain present',()=>{
 const f=fixture({privateConfigured:true,freeConfigured:true})
 for(const encounter of [null,text()]){
  const result=f.read(encounter,{env:{HH_COACH_ACQUAINTANCE_ENABLED:'false'}})
  assert.equal(result.available,false)
  assert.equal(result.policy,null)
  assert.equal(result.publicQuestionVoiceAvailable,false)
  noLiveVoice(result)
 }
 assert.equal(f.calls.credentials,0)
})

test('saved private policy metadata remains contextual without reopening its transport',()=>{
 const f=fixture({privateConfigured:true,freeConfigured:true})
 const encounter={...text(),policyVersion:privatePolicy.version,transport:'gemini_live_duplex'}
 const result=f.read(encounter)
 assert.equal(result.available,true,'existing text and review availability is preserved')
 assert.equal(result.policy.version,privatePolicy.version,'do not silently relabel an existing consent policy')
 assert.equal(result.publicQuestionVoiceAvailable,false)
 noLiveVoice(result)
 assert.equal(f.calls.credentials,0)
})
