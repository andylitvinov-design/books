import test from 'node:test'
import assert from 'node:assert/strict'
import {createPaidCoachCreditAccess,renderPaidCoachRun} from '../lib/coaching/scenario-modules/paid-course-credit-access-core.mjs'
const actor={id:'a'},scope={accountId:'a',attemptId:'attempt',programId:'dreams-coaching',variant:'standard',releaseId:'v1',locale:'ru',coachId:'mira'}
const terms={revision:'hh-coach-credit-intro-20261213-v1',settlementCurrency:'CAD',creditsPerDollar:10,paidSessionCredits:10,recommendedMonthlyCredits:100,recommendedMonthlyDollars:10}
const state={scope,stage:'access',intent:'start',runId:null,checkpointId:null},templates=[{sessionId:'dreams_01'}]
const run='123e4567-e89b-42d3-a456-426614174000',protocol='123e4567-e89b-42d3-a456-426614174001'
const admission={available:true,...scope,intent:'start',runId:null,checkpointId:null,sessionId:'dreams_01',tariffRevision:terms.revision}
const quoted={...state,acceptedSessionQuote:{...admission,id:'offer',accepted:true,currency:'CAD',requiredCredits:10,requiredMinor:100,expiresAt:2000}}
const authorized={...admission,status:'authorized',authorizationId:'existing',admittedRunId:run,admittedProtocolId:protocol,launchHref:'/ru/coaching/sessions?paidRun='+run+'&protocol='+protocol+'&paidCourse=dreams-coaching&variant=standard&release=v1&coach=mira'}
test('actual wallet service is consulted only after exact reviewed runtime admission',async()=>{
 let reads=0,auth=0
 const entry={...admission,currency:'CAD',reviewed:true,unit:'session',amountMinor:100,readAdmission:async()=>admission,readWallet:async()=>{reads++;return {enabled:true,currency:'CAD',balanceMinor:50,providers:['paypal_personal']}},authorize:async()=>{auth++;return null},renderRun:async()=>null}
 const fn=createPaidCoachCreditAccess({catalog:[entry],uuid:()=> 'q',policy:terms,now:()=>1000})
 assert.equal((await createPaidCoachCreditAccess({catalog:[entry]})({},actor,quoted,{templates})).reason,'CREDIT_SETTLEMENT_UNAPPROVED')
 assert.equal((await fn({},actor,state,{templates})).reason,'CREDIT_SESSION_QUOTE_REQUIRED');assert.equal(reads,0)
 const q=await fn({},actor,quoted,{templates})
 assert.equal(q.status,'insufficient');assert.equal(q.walletQuote.topupMinor,1000);assert.equal(q.requiredCredits,10);assert.equal(q.balanceCredits,5);assert.equal(q.walletQuote.topupCredits,100);assert.equal(reads,1);assert.equal(auth,0)
 assert.equal((await createPaidCoachCreditAccess()({},actor,state,{templates})).status,'unavailable')
 assert.equal((await fn({},actor,{...state,scope:{...scope,variant:'other'}},{templates})).status,'unavailable')
 assert.equal(reads,1)
 const enough=createPaidCoachCreditAccess({catalog:[{...entry,readWallet:async()=>({enabled:true,currency:'CAD',balanceMinor:2000,providers:[]})}],policy:terms,now:()=>1000})
 assert.equal((await enough({},actor,quoted,{templates})).status,'unavailable');assert.equal(auth,1)
 const existing=createPaidCoachCreditAccess({catalog:[{...entry,readAdmission:async()=>authorized}],policy:terms})
 assert.equal((await existing({},actor,state,{templates})).status,'authorized');assert.equal(reads,1)
 const stale=createPaidCoachCreditAccess({catalog:[{...entry,readAdmission:async()=>({...authorized,accountId:'b'})}],policy:terms})
 assert.equal((await stale({},actor,state,{templates})).status,'unavailable');assert.equal(reads,1)
 const brochure=createPaidCoachCreditAccess({catalog:[{...entry,readAdmission:async()=>({...authorized,launchHref:'/ru/coaching/session/personal-30'})}],policy:terms})
 assert.equal((await brochure({},actor,state,{templates})).status,'unavailable');assert.equal(reads,1)
 for(const patch of [{requiredCredits:100},{requiredMinor:10},{sessionId:'other'},{expiresAt:999},{tariffRevision:'old'},{coachId:'max'}])assert.equal((await fn({},actor,{...quoted,acceptedSessionQuote:{...quoted.acceptedSessionQuote,...patch}},{templates})).reason,'CREDIT_SESSION_QUOTE_REQUIRED')
 assert.equal(reads,1)
 const query=Object.fromEntries(new URL(authorized.launchHref,'https://holistichouse.vercel.app').searchParams)
 assert.equal(await renderPaidCoachRun([],'ru',query),null)
})
