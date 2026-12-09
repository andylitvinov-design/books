import test from 'node:test'
import assert from 'node:assert/strict'
import {createCaesarVideoService} from '../lib/coaching/caesar-video-service.mjs'
const actor={id:'11111111-1111-4111-8111-111111111111'}
const id='22222222-2222-4222-8222-222222222222'
const body={action:'start',nonSensitiveConsent:true,privacyConsentVersion:'caesar-video-v1'}
const contract={validUntilSeconds:9000,customerUseApproved:true,privacyApproved:true,freeHardStopVerified:true,singleUseVerified:true,accountHistoryComplete:true,billingSecondsVerified:true,durationSecondsVerified:true,finalHistoryVerified:true,sharedStartsVerified:true,tokenTtlSeconds:300,caesarCoachingAudioApproved:true,caesarModelImprovementOptOutVerified:true,caesarComposeTokenPolicy:'provider-enforced-single-use'}
const state={contract,providerRemaining:2800,cycleEndSeconds:5000,monthEndSeconds:5000,freeOnly:true,providerCycleVerified:true,channelActiveCount:0,providerCycle:'cycle',overheadSeconds:5,apiKey:'synthetic'}
function fixture({google=true,ledger=true,active=true,provider=state,reader=true,failMint=false,failReserve=false,busyMint=false,busyReserve=false,expiredReservation=null}={}){
  const calls=[]
  const sessionDb={reserve:async options=>{calls.push(['reserve',options.sessionId]);if(failReserve)throw Error('ambiguous db');if(busyReserve)return {allowed:false,code:'BUSY'};return {allowed:true,sessionId:id,videoSeconds:300,providerReserved:305}},beginMint:async()=>{calls.push('begin');return true},markUncertain:async()=>{calls.push('hold')},readOwnReservation:async()=>null,reconcile:async()=>{throw Error('unexpected')}}
  if(expiredReservation)Object.assign(sessionDb,{
    readExpiredCaesarReservation:async()=>expiredReservation,
    settleExpiredCaesarReservation:async opts=>calls.push(['settled',opts.sessionId,opts.receipt])
  })
  const handle=createCaesarVideoService({auth:{verified:async()=>actor,client:{auth:{getUser:async()=>({data:{user:{id:actor.id,identities:google?[{provider:'google',user_id:actor.id}]:[]}}})}}},config:{},transaction:async(_config,a,fn)=>{assert.equal(a.id,actor.id);return fn({query:async(sql,args)=>{if(sql.includes('app.accounts')){calls.push('account');assert.deepEqual(args,[actor.id]);return {rows:[{status:active?'active':'inactive',onboarding_state:'active'}]}}calls.push('ledger');return {rows:[{ledger:ledger?'app_private.lukas_video_reservations':null,ready:ledger}]}}})},consumeRate:async(_config,bucket)=>{calls.push(bucket.op)},sessionDb,readProviderState:reader?async()=>{calls.push('provider');return provider}:undefined,mint:async args=>{calls.push(['mint',args.target]);if(failMint)throw Error('lost');if(busyMint)throw Error('BUSY');return {provider:'simli',target:'coach',sessionToken:'synthetic-token',maxVideoSeconds:300,latestPossibleEndSeconds:1635}},now:()=>1000,newId:()=>id})
  return {handle,calls}
}
test('invalid browser fields rejected before any auth, database or provider operation',async()=>{const f=fixture();assert.equal((await f.handle({...body,actorId:actor.id})).status,400);assert.deepEqual(f.calls,[])})
test('missing trusted reader denies without touching provider or database',async()=>{const f=fixture({reader:false});assert.deepEqual(await f.handle(body),{status:503,body:{allowed:false,code:'UNAVAILABLE',allocation:'none'}});assert.deepEqual(f.calls,[])})
test('unverified Google identity and inactive account cannot contact provider',async()=>{const guest=fixture({google:false});assert.equal((await guest.handle(body)).status,401);assert.deepEqual(guest.calls,[]);const inactive=fixture({active:false});assert.equal((await inactive.handle(body)).status,403);assert.deepEqual(inactive.calls,['account'])})
test('missing private ledger fails closed before any provider read or mint',async()=>{const f=fixture({ledger:false});assert.deepEqual(await f.handle(body),{status:503,body:{allowed:false,code:'UNAVAILABLE',allocation:'none'}});assert.ok(f.calls.includes('ledger'));assert.ok(!f.calls.includes('provider'))})
test('verified server contract and shared reservation mint exactly one Caesar grant',async()=>{const f=fixture();const res=await f.handle(body);assert.equal(res.status,200);assert.equal(res.body.target,'coach');assert.equal(res.body.maxVideoSeconds,300);assert.deepEqual(f.calls.slice(-4),[['reserve',id],'begin',['mint','coach'],'hold'])})
test('uncertain mint or database reservation never returns no-allocation receipt',async()=>{for(const options of [{failMint:true},{failReserve:true}]){const f=fixture(options);const r=await f.handle(body);assert.equal(r.status,503);assert.equal(r.body.code,'UNAVAILABLE');assert.ok(!Object.hasOwn(r.body,'allocation'))}})
test('provider approval missing cannot reserve',async()=>{const f=fixture({provider:{...state,contract:{...contract,caesarCoachingAudioApproved:false}}});assert.equal((await f.handle(body)).body.allocation,'none');assert.ok(!f.calls.some(x=>Array.isArray(x)&&x[0]==='reserve'))})
test('busy before allocation is a clean refusal, but busy after mint attempt stays uncertain',async()=>{const before=fixture({busyReserve:true});assert.deepEqual(await before.handle(body),{status:409,body:{allowed:false,code:'BUSY',allocation:'none'}});const after=fixture({busyMint:true});assert.deepEqual(await after.handle(body),{status:503,body:{allowed:false,code:'UNAVAILABLE'}})})

test('the next approved start settles an expired unused hold before reserving',async()=>{
  const expiredId='47c879a4-fa7d-44ff-93dc-47e0eaa5a203'
  const f=fixture({expiredReservation:{sessionId:expiredId,latestPossibleEndSeconds:999,mintAttempted:false}})
  assert.equal((await f.handle(body)).status,200)
  assert.deepEqual(f.calls.slice(-5),[['settled',expiredId,null],['reserve',id],'begin',['mint','coach'],'hold'])
})

test('status needs a verified active account and both ledgers, and never reserves a video',async()=>{
  for(const options of [{google:false},{active:false},{ledger:false},{reader:false}]){
    const f=fixture(options)
    assert.equal((await f.handle({action:'status'})).body.allowed,false)
    assert.equal(f.calls.includes('provider'),false)
  }
  const f=fixture({provider:{approvedForConsent:true}})
  assert.deepEqual((await f.handle({action:'status'})).body,{allowed:true,approvedForConsent:true})
  assert.deepEqual(f.calls,['account','ledger','provider'])
  assert.equal((await f.handle({action:'status',sessionId:id})).status,400)
})

test('contradictory reusable-token evidence and missing opt-out deny the route before allocation',async()=>{
  for(const evidence of [{caesarComposeTokenPolicy:'reusable'},{caesarModelImprovementOptOutVerified:false}]){
    const f=fixture({provider:{...state,contract:{...contract,...evidence}}})
    assert.deepEqual(await f.handle(body),{status:503,body:{allowed:false,code:'UNAVAILABLE',allocation:'none'}})
    assert.ok(!f.calls.some(x=>Array.isArray(x)&&['reserve','mint'].includes(x[0])))
  }
})
