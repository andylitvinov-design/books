import test from 'node:test'
import assert from 'node:assert/strict'
import {createPaidCourseEntry,resolvePaidCourseHistory,paidCoursePresentationDelivered,paidCourseHumanChoice,resolvePaidCourseAccess,recheckPaidCourseAccess,paidCourseTextChoice} from '../lib/coaching/scenario-modules/paid-course-entry.mjs'
import {validPaidWalletQuote,paidCourseWalletQuote,paidWalletAmount,paidWalletPaymentUrl,paidCourseRuntimeHref,paidWalletOrderView,paidWalletOrderTerminal} from '../lib/coaching/scenario-modules/paid-course-entry-funding.mjs'
import {readPaidCourseEntryView} from '../lib/coaching/scenario-modules/paid-course-entry-client.mjs'
const scope={accountId:'a',programId:'dreams-coaching',variant:'standard',releaseId:'v1',coachId:'mira',locale:'ru',attemptId:'attempt'}
const q={id:'q',currency:'CAD',tariffRevision:'hh-coach-credit-intro-20261213-v1',requiredCredits:10,balanceCredits:5,topupCredits:100,requiredMinor:100,balanceMinor:50,topupMinor:1000,providers:['paypal_personal','square_api']}
test('payment quotes use exact existing CAD wallet units; reject unsupported and mismatched quotes',()=>{
 assert.equal(validPaidWalletQuote(q),true)
 for(const patch of [{currency:'EUR'},{balanceMinor:-1},{topupMinor:999},{providers:[]},{providers:['stripe']},{requiredMinor:100001}])assert.equal(validPaidWalletQuote({...q,...patch}),false)
 assert.deepEqual(paidCourseWalletQuote({walletQuote:q},{id:'q',requiredCredits:10,balanceCredits:5}),q)
 assert.equal(paidCourseWalletQuote({walletQuote:q},{id:'other',requiredCredits:10,balanceCredits:5}),null)
 assert.equal(paidWalletAmount(500),'5.00')
 assert.equal(paidWalletPaymentUrl('paypal_personal','https://paypal.me/psitrends/5.00CAD',500),'https://paypal.me/psitrends/5.00CAD')
 assert.equal(paidWalletPaymentUrl('paypal_personal','https://paypal.me/psitrends/6.00CAD',500),null)
 assert.equal(paidWalletPaymentUrl('square_api','https://evil.example/u/abcde',500),null)
 assert.equal(paidWalletPaymentUrl('square_api','https://square.link/u/abcde',500),'https://square.link/u/abcde')
})
test('recheck preserves confirmed intent and never grants access from a payment redirect',()=>{
 const s=paidCourseHumanChoice(paidCoursePresentationDelivered(resolvePaidCourseHistory(createPaidCourseEntry(scope),{scope,status:'new'})),'accept')
 const base={scope,intent:s.intent,runId:s.runId,checkpointId:s.checkpointId}
 const payment=resolvePaidCourseAccess(s,{...base,status:'insufficient',purchaseAvailable:true,quoteId:'q',requiredCredits:1000,balanceCredits:500})
 assert.equal(payment.stage,'payment')
 const again=recheckPaidCourseAccess(payment)
 assert.equal(again.stage,'access');assert.equal(again.scope,s.scope)
 assert.equal(again.intent,'start')
 const blocked=resolvePaidCourseAccess(again,{...base,status:'unavailable'})
 assert.equal(recheckPaidCourseAccess(blocked).stage,'access')
 assert.equal(recheckPaidCourseAccess(createPaidCourseEntry(scope)).stage,'history')
 assert.equal(paidCourseTextChoice('Новая сессия','ru','history-choice','active'),'restart')
 assert.equal(paidCourseRuntimeHref('https://evil.example/ru/coaching/session/a','ru'),false)
 assert.equal(paidCourseRuntimeHref('/ru/coaching/session/a','ru'),false)
 const run='123e4567-e89b-42d3-a456-426614174000',p='123e4567-e89b-42d3-a456-426614174001'
 const href='/ru/coaching/sessions?paidRun='+run+'&protocol='+p+'&paidCourse=dreams-coaching&variant=standard&release=v1&coach=mira'
 assert.equal(paidCourseRuntimeHref(href,'ru',{runId:run,protocolId:p}),true)
 assert.equal(paidCourseRuntimeHref(href+'&coach=max','ru'),false)
 assert.equal(paidCourseRuntimeHref(href,'en'),false)
 const order={id:run,provider:'paypal_personal',amountMinor:500,currency:'CAD',status:'reported'}
 assert.equal(paidWalletOrderView(order,{provider:'paypal_personal',amountMinor:500}).status,'reported')
 assert.equal(paidWalletOrderView(order,{provider:'paypal_personal',amountMinor:600}),null)
 assert.equal(paidWalletOrderTerminal('reported'),false)
 assert.equal(paidWalletOrderTerminal('credited'),true)
})
test('client refuses unverified payment form and unrelated launch',()=>{
 const v={accountId:'a',attemptId:'123e4567-e89b-42d3-a456-426614174000',stage:'payment',history:'new',proof:'opaque'}
 assert.throws(()=>readPaidCourseEntryView(v,'a'))
 assert.equal(readPaidCourseEntryView({...v,walletQuote:q},'a').walletQuote.id,'q')
 assert.throws(()=>readPaidCourseEntryView({...v,walletQuote:q},'b'))
 assert.throws(()=>readPaidCourseEntryView({...v,stage:'ready',proof:null,launchHref:'/ru/cart'},'a'))
})
