import test from 'node:test'
import assert from 'node:assert/strict'
import {captureReady,captureRequestAllowed,mintCaesarCapture,capturePcm16,captureMime,captureTracks,CAESAR_CAPTURE_CONFIG,CAESAR_CAPTURE_AUDIO} from '../lib/coaching/caesar-webrtc-capture.mjs'
const env={VERCEL_ENV:'production',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'test-only'},body={job:'greeting-ru',freeOnly:true,editorialOnly:true}
test('production free-only and fixed RU job',()=>{assert.ok(captureReady(env));assert.equal(captureReady({...env,HH_SIMLI_FREE_ACCOUNT_VERIFIED:'false'}),false);assert.equal(captureReady({...env,VERCEL_ENV:'preview'}),false);assert.ok(captureRequestAllowed(body));assert.equal(captureRequestAllowed({...body,job:'greeting-en'}),false);assert.equal(captureRequestAllowed({...body,faceId:'other'}),false)})
test('reserve before exactly one native token POST',async()=>{let events=[];const result=await mintCaesarCapture(body,{env,reserve:async()=>events.push('reserve'),fetcher:async(u,options)=>{events.push('post');assert.equal(u,'https://api.simli.ai/compose/token');assert.deepEqual(JSON.parse(options.body),CAESAR_CAPTURE_CONFIG);assert.equal(CAESAR_CAPTURE_CONFIG.streaming_width,768);assert.equal(CAESAR_CAPTURE_CONFIG.streaming_height,1366);assert.equal(options.redirect,'error');return {ok:true,json:async()=>({session_token:'fake'})}}});assert.deepEqual(events,['reserve','post']);assert.equal(result.sessionToken,'fake')})
test('no provider request on blocked quota or approval',async()=>{let posts=0;const fetcher=async()=>{posts++};await assert.rejects(mintCaesarCapture(body,{env:{},reserve:async()=>{},fetcher}));await assert.rejects(mintCaesarCapture(body,{env,reserve:async()=>{throw Error('quota')},fetcher}));assert.equal(posts,0)})
test('provider failure not retried',async()=>{let calls=0;await assert.rejects(mintCaesarCapture(body,{env,reserve:async()=>{},fetcher:async()=>{calls++;throw Error('network')}}));assert.equal(calls,1)})
test('full speech resampled without 15-second cutoff',()=>{const src=new Float32Array(24000*22);src.fill(0.5);const pcm=capturePcm16({sampleRate:24000,length:src.length,numberOfChannels:1,getChannelData:()=>src});assert.equal(pcm.length,22*32000);assert.equal(new DataView(pcm.buffer).getInt16(0,true),16384);assert.throws(()=>capturePcm16({sampleRate:16000,length:16000*31,numberOfChannels:1}))})
test('prefer MP4 and reject missing or wrong-resolution received tracks',()=>{assert.equal(captureMime({isTypeSupported:t=>t==='video/mp4'}),'video/mp4');assert.equal(captureMime(null),null);const track={readyState:'live',muted:false},v={videoWidth:768,videoHeight:1366,srcObject:{getVideoTracks:()=>[track]}},a={srcObject:{getAudioTracks:()=>[track]}};assert.deepEqual(captureTracks(v,a),[track,track]);assert.equal(captureTracks({...v,videoWidth:512},a),null);assert.equal(captureTracks({...v,videoWidth:1080,videoHeight:1920},a),null);assert.equal(captureTracks({...v,videoHeight:768},a),null);assert.equal(captureTracks(v,{}),null)})

test('editor capture uses only archived Caesar RU v5 recording, never synthesis',()=>{const u=new URL(CAESAR_CAPTURE_AUDIO,'https://holistichouse.vercel.app');assert.equal(u.pathname,'/api/coaching/intro/ru/caesar');assert.equal(u.searchParams.get('v'),'5');assert.equal(u.searchParams.get('archive'),'1')})

import {inspectOwnerSimliSetup} from '../lib/coaching/simli-owner-setup.mjs'
test('owner setup uses existing key for read-only channel diagnostics, never exposes it',async()=>{
 const configured={...env};let calls=0
 const result=await inspectOwnerSimliSetup({env:configured,readChannel:async({apiKey})=>{calls++;assert.equal(apiKey,configured.SIMLI_API_KEY);return {activeCount:0}}})
 assert.equal(calls,1);assert.equal(result.channel,'idle');assert.equal(result.activeCount,0)
 assert.equal(result.keyConfigured,true);assert.equal(result.captureConfigured,true);assert.equal(result.dialogueConfigured,false)
 assert.ok(!JSON.stringify(result).includes(configured.SIMLI_API_KEY))
})
test('diagnostics do not call provider without configured free pilot, or treat busy or malformed state as ready',async()=>{
 const off=await inspectOwnerSimliSetup({env:{},readChannel:()=>assert.fail('no provider request')})
 assert.equal(off.channel,'not-checked');assert.equal(off.keyConfigured,false)
 const busy=await inspectOwnerSimliSetup({env,readChannel:async()=>({activeCount:1})})
 assert.equal(busy.channel,'busy')
 for(const readChannel of [async()=>({activeCount:-1}),async()=>{throw Error('provider down')}])
  assert.equal((await inspectOwnerSimliSetup({env,readChannel})).channel,'unavailable')
})
