import assert from 'node:assert/strict'
import test from 'node:test'
import {readCoachEntryCapabilities as read,COACH_ENTRY_CAPABILITY_BUDGET_MS as budget} from '../lib/coaching/coach-entry-capability-budget.mjs'

function clock(){
 let fire,cleared=false,count=0
 return {options:{setTimer:(fn,ms)=>{assert.equal(ms,5000);fire=fn;return ++count},clearTimer:()=>{cleared=true}},
  tick:()=>fire(),count:()=>count,cleared:()=>cleared}
}

test('can recover from a fast read failure without giving retry a new budget',async()=>{
 const fake=clock()
 const signals=[]
 assert.equal(budget,5000)
 assert.deepEqual(await read(async s=>{signals.push(s);return {kind:signals.length===1?'unavailable':'ok'}},fake.options),{kind:'ok'})
 assert.equal(signals.length,2);assert.equal(signals[0],signals[1]);assert.equal(fake.count(),1);assert.equal(fake.cleared(),true)
});
test('a hung read releases the UI at the one deadline and is never retried',async()=>{
 const fake=clock();let calls=0,control,end
 const p=read(s=>{calls++;control=s;return new Promise(resolve=>{end=resolve})},fake.options)
 fake.tick()
 assert.deepEqual(await p,{kind:'unavailable'})
 end({kind:'ok'})
 assert.equal(control.aborted,true);assert.equal(calls,1)
});
test('a hung retry shares the same original deadline',async()=>{
 const fake=clock();let calls=0
 const p=read(async()=>++calls===1?{kind:'unavailable'}:new Promise(()=>{}),fake.options)
 await Promise.resolve()
 assert.equal(calls,2);fake.tick()
 assert.deepEqual(await p,{kind:'unavailable'});assert.equal(fake.count(),1)
});
test('login denial is returned immediately and never retried',async()=>{
 const fake=clock();let calls=0
 assert.deepEqual(await read(()=>{calls++;return {kind:'login'}},fake.options),{kind:'login'})
 assert.equal(calls,1)
});
test('closing the session or switching accounts cancels the stale read',async()=>{
 const fake=clock(),controller=new AbortController();let subject
 const p=read(s=>{subject=s;return new Promise(()=>{})},{...fake.options,signal:controller.signal})
 controller.abort()
 assert.deepEqual(await p,{kind:'unavailable'});assert.equal(subject.aborted,true)
});
