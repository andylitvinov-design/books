import test from 'node:test'
import assert from 'node:assert/strict'
import {reconcileExpiredCaesarVideo} from '../lib/coaching/caesar-video-reconcile.mjs'
import {SIMLI_CAESAR_FACE} from '../lib/coaching/lukas-simli-lifecycle.mjs'

const now=2000
const access={actor:{id:'caller'},googleVerified:true}
const id='4d95dde8-5e56-413c-94a3-d1d17740e19a'
const reservation={sessionId:id,createdAtSeconds:1400,latestPossibleEndSeconds:1835,videoSeconds:100,providerReserved:105,mintAttempted:true}
const contract={validUntilSeconds:3000,customerUseApproved:true,privacyApproved:true,freeHardStopVerified:true,singleUseVerified:true,accountHistoryComplete:true,billingSecondsVerified:true,durationSecondsVerified:true,finalHistoryVerified:true,sharedStartsVerified:true,caesarCoachingAudioApproved:true,caesarModelImprovementOptOutVerified:true,caesarComposeTokenPolicy:'provider-enforced-single-use',tokenTtlSeconds:300}
const state={apiKey:'synthetic',providerCycleVerified:true,freeOnly:true,channelActiveCount:0,contract}
const history=[{id:'ecceb4a2-61b1-42c1-b52e-8f0f731f1225',sessionAggregator:'hh-caesar-'+id,face_id:SIMLI_CAESAR_FACE,startTime:1460,endTime:1480,endReason:'closed',sessionTotalTime:19.2,estimatedCost:{simliBilledSeconds:24}}]

function fixture(row=reservation,records=history){
 const calls=[]
 const options={access,state,now:()=>now,sessionDb:{
   readExpiredCaesarReservation:async options=>{calls.push(['read',options]);return row},
   settleExpiredCaesarReservation:async options=>{calls.push(['settle',options])}},
   readHistory:async options=>{calls.push(['history',options]);return records}}
 return {calls,options}
}

test('expired disconnected Caesar video settles only from matching final provider evidence',async()=>{
 const {calls,options}=fixture()
 await reconcileExpiredCaesarVideo(options)
 assert.deepEqual(calls,[['read',{access}],['history',{apiKey:'synthetic',fromSeconds:1400,toSeconds:2000}],
   ['settle',{access,sessionId:id,receipt:{sessionId:id,verified:true,ended:true,videoSeconds:20,providerSeconds:24,providerEndedAtSeconds:1480}}]])
})

test('a reserve with no mint attempt can be recovered without fetching usage',async()=>{
 const {calls,options}=fixture({...reservation,mintAttempted:false})
 await reconcileExpiredCaesarVideo(options)
 assert.deepEqual(calls,[['read',{access}],['settle',{access,sessionId:id,receipt:null}]])
})

test('missing or ambiguous provider history leaves attempted reserves in place',async()=>{
 for(const records of [[],[...history,...history], [{...history[0],face_id:'other'}]]){
   const {calls,options}=fixture(reservation,records)
   await reconcileExpiredCaesarVideo(options)
   assert.deepEqual(calls.map(([op])=>op),['read','history'])
 }
})

test('no valid provider state, no due reservation or an active channel produces no settlement',async()=>{
 for(const candidate of [null,{...state,channelActiveCount:1},{...state,contract:{...contract,singleUseVerified:false}}]){
   const {calls,options}=fixture()
   await reconcileExpiredCaesarVideo({...options,state:candidate})
   assert.deepEqual(calls,[])
 }
 const noDue=fixture(null)
 await reconcileExpiredCaesarVideo(noDue.options)
 assert.deepEqual(noDue.calls,[['read',{access}]])
})

test('reusable token evidence cannot release an ambiguous Caesar reservation',async()=>{
  const f=fixture()
  await reconcileExpiredCaesarVideo({...f.options,state:{...state,contract:{...contract,caesarComposeTokenPolicy:'reusable'}}})
  assert.deepEqual(f.calls,[])
})
