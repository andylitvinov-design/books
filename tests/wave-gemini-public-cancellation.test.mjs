import test from 'node:test'
import assert from 'node:assert/strict'
import {waveGeminiPublicReply} from '../lib/holistic-support/wave-gemini-public.mjs'
const env={HH_WAVE_GEMINI_PUBLIC_ENABLED:'true',HH_WAVE_GEMINI_FREE_BILLING_DISABLED_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_GEMINI_FREE_API_KEY:'AIza'+'X'.repeat(35)}
const response=()=>({ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({reply:'Coaching is a structured conversation that helps clarify goals and consider actions.'})}]}}]})})
const input={message:'What is coaching?',locale:'en',eligible:true,env,reserve:async()=>{},fetcher:async()=>response()}
test('already-cancelled public Wave turn stops before spending quota or invoking the provider',async()=>{
 const c=new AbortController();c.abort();let reserved=0,calls=0
 const result=await waveGeminiPublicReply({...input,signal:c.signal,reserve:async()=>{reserved++},fetcher:async()=>{calls++;return response()}})
 assert.equal(result,null);assert.equal(reserved,0);assert.equal(calls,0)
})
test('timeout during quota reservation never reaches the public provider',async()=>{
 const c=new AbortController();let calls=0
 const result=await waveGeminiPublicReply({...input,signal:c.signal,reserve:async()=>{c.abort()},fetcher:async()=>{calls++;return response()}})
 assert.equal(result,null);assert.equal(calls,0)
})
test('late provider result after cancellation is not surfaced as a verified answer',async()=>{
 const c=new AbortController()
 const result=await waveGeminiPublicReply({...input,signal:c.signal,fetcher:async()=>{c.abort();return response()}})
 assert.equal(result,null)
})
test('ordinary verified public reply remains exactly one reservation and call',async()=>{
 const c=new AbortController();let reserved=0,calls=0
 const result=await waveGeminiPublicReply({...input,signal:c.signal,reserve:async()=>{reserved++},fetcher:async()=>{calls++;return response()}})
 assert.equal(result?.modelUsed,true);assert.equal(reserved,1);assert.equal(calls,1)
})
