import test from 'node:test'
import assert from 'node:assert/strict'
import {courseReceiptReference,coursePurchaseView,courseReviewPlan,courseReviewEnabled} from '../lib/commerce/course-payment-lifecycle.mjs'
const order={id:'b1738a0d-0742-42ab-91b0-52c7280131ed',status:'awaiting_payment',currency:'EUR',total_minor:1990,revision:0}
const input={orderId:order.id,action:'verify',expectedRevision:0,amountMinor:1990,currency:'EUR',reference:'AB12cd3456',source:'paypal_statement',confirmed:true}
test('buyer claim is not payment confirmation',()=>{
 assert.equal(coursePurchaseView({...order,receipt_submitted:true}).status,'receipt_submitted')
 assert.equal(coursePurchaseView({...order,status:'paid',receipt_submitted:true}).status,'paid')
 assert.equal(courseReceiptReference(' ab12cd3456 '),'AB12CD3456')
 assert.throws(()=>courseReceiptReference('a b c'))
})
test('review requires independent statement, exact amount, currency, revision and order',()=>{
 assert.deepEqual(courseReviewPlan(order,input),{status:'paid',reference:'AB12CD3456'})
 for(const change of [{confirmed:false},{source:'customer_screenshot'},{amountMinor:1900},{currency:'USD'},{expectedRevision:1},{orderId:'unknown'},{paid:true}])assert.throws(()=>courseReviewPlan(order,{...input,...change}))
 assert.throws(()=>courseReviewPlan({...order,status:'paid'},input))
})
test('refund only from paid and separate review approval',()=>{
 assert.throws(()=>courseReviewPlan(order,{...input,action:'refund'}))
 assert.equal(courseReviewPlan({...order,status:'paid'},{...input,action:'refund'}).status,'refunded')
 assert.equal(courseReviewEnabled({HH_COURSE_CHECKOUT_SCHEMA_APPROVED:'true'}),false)
 assert.equal(courseReviewEnabled({HH_COURSE_CHECKOUT_SCHEMA_APPROVED:'true',HH_COURSE_PAYPAL_REVIEW_APPROVED:'true'}),true)
})


test('manual review rejects an EUR order containing the USD-only boundaries SKU',()=>{
 const invalid={...order,items:[{id:'personal-boundaries-v1',amountMinor:1990}]}
 assert.throws(()=>courseReviewPlan(invalid,input),/REVIEW_MISMATCH/)
 assert.throws(()=>courseReviewPlan({...invalid,status:'paid'},{...input,action:'refund'}),/REVIEW_MISMATCH/)
 const mixed={...order,items:[{id:'coach-business',amountMinor:1000},{id:'personal-boundaries-v1',amountMinor:990}]}
 assert.throws(()=>courseReviewPlan(mixed,input),/REVIEW_MISMATCH/)
 assert.equal(courseReviewPlan({...order,items:[{id:'coach-business',amountMinor:1990}]},input).status,'paid')
})


test('only the exact USD 20 boundaries order and matching independent review pass',()=>{
 const usd={...order,currency:'USD',total_minor:2000,items:[{id:'personal-boundaries-v1',amountMinor:2000}]}
 const proof={...input,currency:'USD',amountMinor:2000}
 assert.equal(courseReviewPlan(usd,proof).status,'paid')
 assert.equal(courseReviewPlan({...usd,status:'paid'},{...proof,action:'refund'}).status,'refunded')
 for (const items of [[],[{id:'personal-boundaries-v1',amountMinor:1999}],[{id:'other',amountMinor:2000}],[{...usd.items[0],extra:true}],[...usd.items,...usd.items]])
  assert.throws(()=>courseReviewPlan({...usd,items},proof),/REVIEW_MISMATCH/)
 assert.throws(()=>courseReviewPlan(usd,{...proof,currency:'EUR'}),/REVIEW_MISMATCH/)
})
