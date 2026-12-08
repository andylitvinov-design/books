import test from 'node:test'
import assert from 'node:assert/strict'
import {APPROVED_COURSE_SALES,courseOffer,coachCourseOffer,restoreCourseCart,quoteCourseCart,courseCartPath,courseCheckoutEnabled} from '../lib/commerce/course-cart.mjs'

const item=(id,amountMinor,extra={})=>({id,title:{en:id,ru:id,es:id},currency:'EUR',amountMinor,available:true,...extra})
const fixture=[item('one',1990),item('two',500),item('preview',1990,{available:false}),item('free',0)]
test('planned, free and unavailable courses do not become payable',()=>{
 assert.equal(APPROVED_COURSE_SALES.length,0)
 for(const id of ['clarity','business','love','health'])assert.equal(coachCourseOffer(id),null)
 assert.equal(courseOffer('one'),null)
 assert.deepEqual(restoreCourseCart('["coach-business"]'),[])
 assert.throws(()=>quoteCourseCart(['coach-business']))
})
test('course cart accepts only known payable SKUs and deduplicates storage',()=>{
 assert.deepEqual(restoreCourseCart('["one","preview","one","two","free","x"]',fixture),['one','two'])
 assert.deepEqual(restoreCourseCart('{"one":1990}',fixture),[])
 assert.equal(quoteCourseCart(['two','one'],'ru',fixture).totalMinor,2490)
 assert.throws(()=>quoteCourseCart(['one','one'],'en',fixture))
 assert.throws(()=>quoteCourseCart(['one','preview'],'en',fixture))
 assert.throws(()=>quoteCourseCart([{id:'one',amountMinor:1}],'en',fixture))
 assert.throws(()=>quoteCourseCart(['free'],'en',fixture))
 assert.equal(courseCartPath('ru',['one','two']),'/ru/cart?courses=one%2Ctwo')
})
test('activation requires each separate approval and respects PayPal kill switch',()=>{
 const approved={HH_COURSE_CHECKOUT_ENABLED:'true',HH_COURSE_CHECKOUT_SCHEMA_APPROVED:'true',HH_COURSE_CHECKOUT_FULFILLMENT_APPROVED:'true',HH_COURSE_PAYPAL_APPROVED:'true',HH_COURSE_PAYPAL_REVIEW_APPROVED:'true'}
 assert.equal(courseCheckoutEnabled({}),false)
 for(const key of Object.keys(approved))assert.equal(courseCheckoutEnabled({...approved,[key]:'false'},fixture,['one','two']),false)
 assert.equal(courseCheckoutEnabled(approved),false) // no approved production offers
 assert.equal(courseCheckoutEnabled(approved,fixture),false)
 assert.equal(courseCheckoutEnabled(approved,fixture,['one']),false)
 assert.equal(courseCheckoutEnabled(approved,fixture,['one','two']),true)
 assert.equal(courseCheckoutEnabled({...approved,HH_PAYPAL_PERSONAL_DISABLED:'true'},fixture,['one','two']),false)
})

test('verified Business purchases bind eight private sessions independently across repeats',async()=>{
 const {verifiedBusinessOrder,businessLessonBinding,businessRepeatFingerprint}=await import('../lib/commerce/business-course-binding.mjs')
 const {isMyCoachProtocolId}=await import('../lib/personal-coaching/protocol-archive.mjs')
 const owner={id:'aa123456-1234-4123-8123-123456789012'},other={id:'bb123456-1234-4123-8123-123456789012'}
 const order={id:'cc123456-1234-4123-8123-123456789012',cart_hash:'b'.repeat(64),verified_receipt_digest:'a'.repeat(64),status:'paid',currency:'EUR',total_minor:2010,items:[{id:'coach-business',amountMinor:1990},{id:'another-course',amountMinor:20}]}
 const db=record=>({query:async(_sql,[id,accountId])=>({rows:id===order.id&&accountId===owner.id?[record]:[]})})
 assert.deepEqual(await verifiedBusinessOrder(db(order),owner,order.id),order)
 for(const update of [{status:'refunded'},{status:'awaiting_payment'},{verified_receipt_digest:null},{cart_hash:'invalid'},{total_minor:1990},{items:[{id:'other-course',amountMinor:2010}]}])await assert.rejects(verifiedBusinessOrder(db({...order,...update}),owner,order.id),{code:'BUSINESS_COURSE_PURCHASE_UNAVAILABLE'})
 await assert.rejects(verifiedBusinessOrder(db(order),other,order.id),{code:'BUSINESS_COURSE_PURCHASE_UNAVAILABLE'})
 const sessions=Array.from({length:8},(_,i)=>businessLessonBinding(order,owner.id,i+1))
 assert.equal(new Set(sessions.map(s=>s.protocolId)).size,8)
 for(const [i,binding] of sessions.entries()){
  assert.equal(binding.courseSessionId,'business_daybook_'+(i+1));assert.equal(binding.runId,order.id);assert.ok(isMyCoachProtocolId(binding.protocolId))
  assert.deepEqual(businessLessonBinding({...order},owner.id,i+1),binding)
  assert.notEqual(businessLessonBinding({...order,id:'dd123456-1234-4123-8123-123456789012'},owner.id,i+1).protocolId,binding.protocolId)
 }
 assert.throws(()=>businessLessonBinding(order,owner.id,9),{code:'BUSINESS_COURSE_LESSON_INVALID'})
 assert.match(businessRepeatFingerprint(order,owner.id),/^[0-9a-f]{64}$/)
 assert.equal(businessRepeatFingerprint(order,owner.id),businessRepeatFingerprint({...order},owner.id))
 assert.notEqual(businessRepeatFingerprint(order,owner.id),businessRepeatFingerprint({...order,id:'ee123456-1234-4123-8123-123456789012'},owner.id))
})

test('Business writes verify the stored paid run for the selected protocol; historical topics use their original path', async () => {
 const {assertBusinessProtocolBinding,businessLessonBinding}=await import('../lib/commerce/business-course-binding.mjs')
 const actor={id:'aa123456-1234-4123-8123-123456789012'}
 const order={id:'cc123456-1234-4123-8123-123456789012',cart_hash:'d'.repeat(64),items:[{id:'coach-business',amountMinor:1990}],currency:'EUR',total_minor:1990,status:'paid',verified_receipt_digest:'e'.repeat(64)}
 const binding=businessLessonBinding(order,actor.id,1),protocol={id:binding.protocolId,courseSessionId:binding.courseSessionId,courseScenarioVersion:binding.courseScenarioVersion}
 const db={query:async(sql,args)=>{assert.ok(sql.includes('account_id=$1'));assert.equal(args[0],actor.id);return {rows:[order]}}}
 const saved=process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED
 try{
  delete process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED
  await assertBusinessProtocolBinding(null,actor,{courseSessionId:'business_strategy'})
  await assert.rejects(assertBusinessProtocolBinding(db,actor,protocol),{code:'BUSINESS_COURSE_PURCHASE_UNAVAILABLE'})
  process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED='true'
  await assertBusinessProtocolBinding(db,actor,protocol)
  for(const change of [{id:'dd123456-1234-4123-8123-123456789012'},{courseSessionId:'business_daybook_2'},{courseScenarioVersion:'other'}])await assert.rejects(assertBusinessProtocolBinding(db,actor,{...protocol,...change}),{code:'BUSINESS_COURSE_PURCHASE_UNAVAILABLE'})
  await assert.rejects(assertBusinessProtocolBinding({query:async()=>({rows:[]})},actor,protocol),{code:'BUSINESS_COURSE_PURCHASE_UNAVAILABLE'})
 }finally{if(saved===undefined)delete process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED;else process.env.HH_COURSE_CHECKOUT_SCHEMA_APPROVED=saved}
})
