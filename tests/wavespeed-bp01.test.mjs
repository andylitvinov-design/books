import test from 'node:test'
import assert from 'node:assert/strict'
import {BP01,quoteBP01,bp01Readiness,readBP01Balance,readBP01Prediction,submitBP01} from '../lib/coaching/wavespeed-bp01.mjs'
const env={VERCEL_ENV:'production',WAVESPEED_API_KEY:'mock-only',PRESCRIPTIONS_KV_REST_API_URL:'mock',PRESCRIPTIONS_KV_REST_API_TOKEN:'mock',PRESCRIPTIONS_DATA_ENCRYPTION_KEY:'mock'}
const success=data=>new Response(JSON.stringify({code:200,data}))
test('fixed exact Animate v1 price; reject over-duration and preview',()=>{
 assert.equal(BP01.model,'wavespeed-ai/wan-2.2/animate')
 assert.equal(quoteBP01(12),96);assert.throws(()=>quoteBP01(12.001));assert.throws(()=>quoteBP01(5))
 assert.equal(bp01Readiness(env),true);assert.equal(bp01Readiness({...env,VERCEL_ENV:'preview'}),false)
})
test('read-only authenticated balance and status; no POST',async()=>{
 const fetchImpl=async(url,options)=>{
  assert.equal(options.method,'GET');assert.equal(options.redirect,'error')
  assert.equal(options.headers.Authorization,'Bearer mock-only')
  return url.endsWith('/balance')?success({balance:5}):success({id:'pred_12345678',status:'completed',outputs:['https://example.com/a.mp4','http://example.com/a.mp4']})
 }
 assert.equal(await readBP01Balance({env,fetchImpl}),5)
 assert.deepEqual(await readBP01Prediction('pred_12345678',{env,fetchImpl}),{id:'pred_12345678',status:'completed',outputs:['https://example.com/a.mp4']})
 await assert.rejects(readBP01Balance({env:{},fetchImpl}),/BP01_KEY_MISSING/)
})
test('approval, budget, and exact image hash fail closed before upload or paid POST',async()=>{
 let calls=0,claims=0
 const store={async consumeAccessAttempt(){claims++;return true}}
 const args={referenceBytes:new Uint8Array(2048),duration:12,approvedCents:96,rightsApproved:true,imageApproved:true,motionApproved:true}
 const fetchImpl=async(url,o)=>{calls++;assert.equal(o.method??'GET','GET');return url.endsWith('/balance')?success({balance:3}):new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'image/png'}})}
 await assert.rejects(submitBP01({...args,rightsApproved:false},{env,fetchImpl,store}),/BP01_APPROVAL/)
 assert.equal(calls,0)
 await assert.rejects(submitBP01(args,{env,fetchImpl,store}),/BP01_IMAGE_HASH/)
 assert.equal(calls,2);assert.equal(claims,0)
 await assert.rejects(submitBP01(args,{env,store,fetchImpl:async()=>success({balance:.95})}),/BP01_INSUFFICIENT_BALANCE/)
 assert.equal(claims,0)
})
