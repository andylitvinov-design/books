import test from 'node:test'
import assert from 'node:assert/strict'
import {createCaesarVideoHttp,CAESAR_VIDEO_ENDPOINT} from '../lib/coaching/caesar-video-http.mjs'
const start={action:'start',nonSensitiveConsent:true,privacyConsentVersion:'caesar-video-v1'}
const end={action:'end',sessionId:'22222222-2222-4222-8222-222222222222'}
function fixture(data,ok=true){const calls=[];return {calls,api:createCaesarVideoHttp(async(url,init)=>{calls.push({url,init});return {ok,json:async()=>data}})}}
test('explicit versioned consent sends only intent to same-origin private endpoint',async()=>{const f=fixture({allowed:true,provider:'simli',target:'coach'});await f.api.requestStart(start);assert.equal(f.calls.length,1);const {url,init}=f.calls[0];assert.equal(url,CAESAR_VIDEO_ENDPOINT);assert.equal(init.credentials,'same-origin');assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');assert.equal(init.keepalive,false);assert.deepEqual(JSON.parse(init.body),start)})
test('no transcript, arbitrary role, token, duration, or missing consent leaves browser',()=>{const f=fixture({});for(const body of [{...start,transcript:'private'},{...start,target:'chatbot'},{...start,duration:300},{...start,nonSensitiveConsent:false},{...start,privacyConsentVersion:'other'}])assert.throws(()=>f.api.requestStart(body));assert.equal(f.calls.length,0)})
test('end only sends opaque session ID; uses keepalive; no client receipt or timer',async()=>{const f=fixture({allowed:true,state:'uncertain'});assert.throws(()=>f.api.requestEnd({...end,seconds:0}));assert.throws(()=>f.api.requestEnd({...end,sessionId:'invalid'}));assert.equal((await f.api.requestEnd(end)).state,'uncertain');assert.equal(f.calls[0].init.keepalive,true);assert.deepEqual(JSON.parse(f.calls[0].init.body),end)})
test('explicit denial returns known safe code; unknown errors stay uncertain',async()=>{const no=fixture({allowed:false,code:'BUSY',allocation:'none'},false);assert.deepEqual(await no.api.requestStart(start),{allowed:false,code:'BUSY'});for(const data of [{error:'gateway'},{allowed:false,code:'other'},{allowed:false,code:'UNAVAILABLE'},{allowed:true}]){const f=fixture(data,false);await assert.rejects(f.api.requestStart(start),/UNCERTAIN/)}})
test('unavailable requires explicit proof of no allocation before retry',async()=>{const f=fixture({allowed:false,code:'UNAVAILABLE',allocation:'none'},false);assert.deepEqual(await f.api.requestStart(start),{allowed:false,code:'UNAVAILABLE'})})

test('every start denial needs explicit no-allocation proof; end never claims settlement on missing lease',async()=>{for(const code of ['BUSY','AUTH_REQUIRED','CONSENT_REQUIRED','PERSONAL_QUOTA_EXHAUSTED','GLOBAL_QUOTA_EXHAUSTED','INVALID_REQUEST','ACCESS_DENIED']){await assert.rejects(fixture({allowed:false,code},false).api.requestStart(start),/UNCERTAIN/);assert.deepEqual(await fixture({allowed:false,code,allocation:'none'},false).api.requestStart(start),{allowed:false,code})}await assert.rejects(fixture({allowed:false,code:'NOT_FOUND',allocation:'none'},false).api.requestStart(start),/UNCERTAIN/);assert.deepEqual(await fixture({allowed:false,code:'NOT_FOUND'},false).api.requestEnd(end),{allowed:false,code:'NOT_FOUND'})})

test('readiness sends only the fixed status operation without allocating a token',async()=>{
  const f=fixture({allowed:true,approvedForConsent:true})
  assert.deepEqual(await f.api.requestStatus(),{allowed:true,approvedForConsent:true})
  assert.equal(f.calls.length,1)
  assert.deepEqual(JSON.parse(f.calls[0].init.body),{action:'status'})
})

test('HTTP failures including abort and body parse never grant permission to retry a mint',async()=>{
 for(const fail of [
  async()=>{throw new Error('AbortError')},
  async()=>({ok:true,json:async()=>{throw new Error('truncated body')}}),
 ]){
  const calls=[]
  const api=createCaesarVideoHttp(async(url,init)=>{calls.push(init);assert.ok(init.signal instanceof AbortSignal);return fail()})
  await assert.rejects(api.requestStart(start),/CAESAR_VIDEO_RESPONSE_UNCERTAIN/)
  assert.equal(calls.length,1)
 }
})
test('all three actions have independent request signals and no automatic retries',async()=>{
 const f=fixture({allowed:true,approvedForConsent:true})
 await f.api.requestStatus();await f.api.requestStart(start);await f.api.requestEnd(end)
 assert.equal(f.calls.length,3)
 for(const {init} of f.calls)assert.ok(init.signal instanceof AbortSignal)
 assert.equal(new Set(f.calls.map(({init})=>init.signal)).size,3)
})
