import test from 'node:test'
import assert from 'node:assert/strict'
import {primeCoachCapture} from '../lib/coaching/coach-capture-worklet.mjs'
const windowBefore=globalThis.window
globalThis.window={AudioWorkletNode:class{}}
test.after(()=>{globalThis.window=windowBefore})
const context=(addModule,fallback=false)=>({audioWorklet:{addModule},...(fallback?{createScriptProcessor(){}}:{})})
const bounded=async promise=>{
 let timer
 try{return await Promise.race([promise,new Promise(resolve=>{timer=setTimeout(()=>resolve('still waiting'),60)})])}
 finally{clearTimeout(timer)}
}
test('worklet-only device gets bounded failure instead of an indefinite microphone start',async()=>{
 let finish
 const ctx=context(()=>new Promise(resolve=>finish=resolve))
 const pending=primeCoachCapture(ctx,{timeoutMs:8,workletOnlyTimeoutMs:12})
 assert.equal(await bounded(pending),false)
 finish();await Promise.resolve()
 assert.equal(await pending,false,'late module cannot authorize the retired start')
})
test('existing legacy capture fallback stays bounded on a stalled module',async()=>{
 const ctx=context(()=>new Promise(()=>{}),true)
 assert.equal(await bounded(primeCoachCapture(ctx,{timeoutMs:8})),false)
})
test('fast worklet-only load succeeds; rejection and unsupported capture fail cleanly',async()=>{
 let calls=0
 assert.equal(await primeCoachCapture(context(async path=>{calls++;assert.equal(path,'/audio/my-coach-gemini-live-worklet.js')}),{workletOnlyTimeoutMs:50}),true)
 assert.equal(calls,1)
 assert.equal(await primeCoachCapture(context(async()=>{throw Error('rejected')}),{workletOnlyTimeoutMs:50}),false)
 assert.equal(await primeCoachCapture({}),false)
})
test('late rejection is consumed and an explicit new worklet attempt can succeed',async()=>{
 let reject
 const old=primeCoachCapture(context(()=>new Promise((_,r)=>{reject=r})),{workletOnlyTimeoutMs:8})
 assert.equal(await bounded(old),false)
 reject(Error('late worklet failure'))
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(await primeCoachCapture(context(async()=>{}),{workletOnlyTimeoutMs:50}),true)
})
