import test from 'node:test'
import assert from 'node:assert/strict'
import {verifiedBusinessOrder,businessLessonBinding,businessRepeatFingerprint} from '../lib/commerce/business-course-binding.mjs'
const actor={id:'d0f1543a-ea15-4410-b948-684013521e31'}
const order={id:'c5132e2e-734a-40c8-a066-82753b39b744',cart_hash:'a'.repeat(64),items:[{id:'coach-business',amountMinor:1000}],currency:'EUR',total_minor:1000,status:'paid',verified_receipt_digest:'b'.repeat(64)}
test('account-scoped verified purchase yields distinct stable lesson and repeat bindings',async()=>{
 let args;const db={query:async(sql,params)=>{args=params;return {rows:[order]}}}
 assert.equal(await verifiedBusinessOrder(db,actor,order.id),order)
 assert.deepEqual(args,[order.id,actor.id])
 const first=businessLessonBinding(order,actor.id,1)
 assert.deepEqual(first,businessLessonBinding(order,actor.id,1))
 assert.notEqual(first.protocolId,businessLessonBinding(order,actor.id,2).protocolId)
 assert.notEqual(first.protocolId,businessLessonBinding(order,'someone-else',1).protocolId)
 assert.notEqual(businessRepeatFingerprint(order,actor.id),businessRepeatFingerprint({...order,id:'another-order'},actor.id))
 for(const bad of [{...order,status:'refunded'},{...order,verified_receipt_digest:null},{...order,total_minor:999}])await assert.rejects(()=>verifiedBusinessOrder({query:async()=>({rows:[bad]})},actor,order.id))
 await assert.rejects(()=>verifiedBusinessOrder({query:async()=>({rows:[]})},actor,order.id))
})
