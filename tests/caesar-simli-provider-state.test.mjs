import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createCaesarSimliProviderState} from '../lib/coaching/caesar-simli-provider-state.mjs'

const now=1796040000
const apiKey='synthetic-simli-key'
const access={actor:{id:'actor'},googleVerified:true}
const approval={provider_cycle:'synthetic-cycle',cycle_start_seconds:now-3600,cycle_end_seconds:now+3600,month_end_seconds:now+3600,free_seconds:3000,overhead_seconds:5,
 contract:{customerUseApproved:true,privacyApproved:true,freeHardStopVerified:true,singleUseVerified:true,accountHistoryComplete:true,billingSecondsVerified:true,durationSecondsVerified:true,finalHistoryVerified:true,sharedStartsVerified:true,caesarCoachingAudioApproved:true,caesarModelImprovementOptOutVerified:true,caesarComposeTokenPolicy:'provider-enforced-single-use',tokenTtlSeconds:300,validUntilSeconds:now+3600}}
const historyRow={id:'fa6c66a8-e93e-4eec-9821-a17c84c0f312',startTime:now-120,endTime:now-50,endReason:'closed',sessionTotalTime:69.3,estimatedCost:{simliBilledSeconds:80.1}}

function fixture({row=approval,brokerReview=null,activeCount=0,history=[historyRow]}={}){
  const events=[]
  const read=createCaesarSimliProviderState({config:{},brokerReview,apiKey,now:()=>now,
    transaction:async (_,actor,callback)=>{
      assert.equal(actor,access.actor)
      return callback({query:async (_,values)=>{
        assert.deepEqual(values,[createHash('sha256').update(apiKey).digest('hex')])
        events.push('db')
        return {rows:row?[row]:[]}
      }})
    },
    readChannel:async options=>{assert.deepEqual(options,{apiKey});events.push('channel');return {activeCount}},
    readHistory:async options=>{
      assert.deepEqual(options,{apiKey,fromSeconds:now-3600,toSeconds:now})
      events.push('history')
      return history
    }})
  return {read,events}
}

test('a server-approved cycle uses bounded account history and rounds the charge up',async()=>{
  const {read,events}=fixture()
  const state=await read(access,'start')
  assert.equal(state.providerRemaining,2919)
  assert.equal(state.providerCycle,'synthetic-cycle')
  assert.equal(state.observedAtSeconds,now)
  assert.equal(state.freeOnly,true)
  assert.deepEqual(events,['db','channel','history'])
})

test('provider telemetry requires verified Google access and a current verified contract',async()=>{
  for(const row of [null,{...approval,cycle_start_seconds:now-33*86400},{...approval,free_seconds:3001},{...approval,contract:{...approval.contract,caesarCoachingAudioApproved:false}}]){
    const {read,events}=fixture({row})
    assert.equal(await read({},'start'),null)
    assert.equal(await read(access,'start'),null)
    assert.deepEqual(events,['db'])
  }
})

test('busy, malformed, duplicate and incomplete history cannot approve a start',async()=>{
  const busy=fixture({activeCount:1})
  assert.equal((await busy.read(access,'start')).channelActiveCount,1)
  assert.deepEqual(busy.events,['db','channel'])
  for(const history of [[historyRow,historyRow],[{...historyRow,endTime:null}],[{...historyRow,estimatedCost:{simliBilledSeconds:'80'}}],[{...historyRow,startTime:now-3601}]]){
    assert.equal(await fixture({history}).read(access,'start'),null)
  }
})

test('settlement uses approved account credentials across a cycle boundary without reading current usage',async()=>{
  const {read,events}=fixture({row:{...approval,cycle_end_seconds:now-1}})
  assert.deepEqual(await read(access,'end'),{apiKey,contract:approval.contract})
  assert.deepEqual(events,['db'])
})

test('eligibility reveals only a first-party attestation, without contacting Simli',async()=>{
  const f=fixture()
  assert.deepEqual(await f.read(access,'status'),{approvedForConsent:true})
  assert.deepEqual(f.events,['db'])
  for(const row of [null,{...approval,cycle_end_seconds:now-1},{...approval,contract:{...approval.contract,privacyApproved:false}}]){
    const blocked=fixture({row})
    assert.equal(await blocked.read(access,'status'),null)
    assert.deepEqual(blocked.events,['db'])
  }
})

test('known reusable tokens, incomplete billing and unverified opt-out deny status and start without telemetry',async()=>{
  for(const evidence of [
    {caesarComposeTokenPolicy:'reusable'},
    {caesarComposeTokenPolicy:undefined},
    {caesarModelImprovementOptOutVerified:false},
    {caesarModelImprovementOptOutVerified:undefined},
    {billingSecondsVerified:false},
    {accountHistoryComplete:false}
  ]){
    const f=fixture({row:{...approval,contract:{...approval.contract,...evidence}}})
    for(const action of ['status','start','end'])assert.equal(await f.read(access,action),null)
    assert.deepEqual(f.events,['db','db','db'])
  }
})

import {verifiedSimliRoleContract,verifiedSimliContract} from '../lib/coaching/lukas-simli-lifecycle.mjs'
test('isolated broker requires an independent matching server review and cannot authorize any client credential',async()=>{
 const brokerReview='a'.repeat(40)
 const contract={...approval.contract,singleUseVerified:false,caesarComposeTokenPolicy:'server-held-isolated-v1',
  caesarMotionOnlyVerified:true,caesarBrokerIsolationVerified:true,caesarBrokerForcedEndVerified:true,
  caesarBrokerConcurrencyVerified:true,caesarBrokerReplayVerified:true,caesarBrokerReviewSha:brokerReview}
 const row={...approval,contract}
 assert.equal(verifiedSimliRoleContract(contract,now,'coach'),false)
 for(const key of [null,'','b'.repeat(40)]){
  assert.equal(await fixture({row,brokerReview:key}).read(access,'start'),null)
 }
 for(const field of Object.keys(contract)){
  const invalid={...contract};delete invalid[field]
  assert.equal(await fixture({row:{...row,contract:invalid},brokerReview}).read(access,'start'),null,field)
 }
 const f=fixture({row,brokerReview})
 const state=await f.read(access,'start')
 assert.equal(state.contract.singleUseVerified,false)
 assert.equal(verifiedSimliRoleContract(state.contract,now,'coach'),true)
 assert.equal(verifiedSimliRoleContract({...state.contract},now,'coach'),false)
 assert.equal(verifiedSimliRoleContract(state.contract,now,'chatbot'),false)
 assert.equal(verifiedSimliContract(state.contract,now),false)
 assert.equal(verifiedSimliRoleContract(state.contract,state.contract.validUntilSeconds,'coach'),false)
})
