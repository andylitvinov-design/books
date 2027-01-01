import test from 'node:test'
import assert from 'node:assert/strict'
import {readGreetingCourseHistory} from '../lib/coaching/greeting-course-runs.mjs'
const ownerA='00000000-0000-4000-8000-000000000001',ownerB='00000000-0000-4000-8000-000000000002'
const cursor='00000000-0000-4000-8000-000000000010'
const card=(key)=>({kind:'business-coaching',key,state:'active'})
const mock=(owner,calls,{more=false}={})=>async(path,body,method,options)=>{
 calls.push(path);assert.equal(options.accountId,owner)
 if(path==='clarity-course/runs')return{runs:[],hasMore:false,nextCursor:null}
 if(path==='my-page?view=enrollments')return {accountId:owner,courses:[card('synthetic-'+owner)],businessNextCursor:more?cursor:null}
 if(path==='my-page?view=enrollments&beforeBusiness='+cursor)return {accountId:owner,courses:[card('next-'+owner)],businessNextCursor:null}
 throw Error('unexpected path')
}
test('owner B cannot inherit completed pagination state from owner A when no cursor remains',async()=>{
 const prior=await readGreetingCourseHistory(mock(ownerA,[]),ownerA)
 const calls=[]
 await assert.rejects(readGreetingCourseHistory(mock(ownerB,calls),ownerB,undefined,prior),e=>e.message==='ACCOUNT_CHANGED'&&e.status===409)
 assert.equal(calls.length,0)
})
test('owner B cannot append own page to retained owner A ongoing history',async()=>{
 const prior=await readGreetingCourseHistory(mock(ownerA,[],{more:true}),ownerA)
 const calls=[]
 await assert.rejects(readGreetingCourseHistory(mock(ownerB,calls),ownerB,undefined,prior),e=>e.status===409)
 assert.equal(calls.length,0)
})
test('same owner retains valid paged data and does not mix with independent fresh account',async()=>{
 const calls=[],read=mock(ownerA,calls,{more:true})
 const first=await readGreetingCourseHistory(read,ownerA)
 assert.equal(first.accountId,ownerA)
 const next=await readGreetingCourseHistory(read,ownerA,undefined,first)
 assert.equal(next.accountId,ownerA);assert.deepEqual(next.owned.map(c=>c.key),['synthetic-'+ownerA,'next-'+ownerA]);assert.equal(calls.length,3)
 const second=await readGreetingCourseHistory(mock(ownerB,[]),ownerB)
 assert.deepEqual(second.owned.map(c=>c.key),['synthetic-'+ownerB])
})
test('unbound legacy page and absent owner rejected with no requests',async()=>{
 const calls=[]
 const fetch=mock(ownerA,calls)
 await assert.rejects(readGreetingCourseHistory(fetch,ownerA,undefined,{owned:[card('private')]}),e=>e.status===409)
 await assert.rejects(readGreetingCourseHistory(fetch,null),e=>e.status===409)
 assert.equal(calls.length,0)
})
test('aborted current account request cannot return late history even if fetch ignores abort',async()=>{
 const c=new AbortController(),calls=[],base=mock(ownerA,calls)
 const retrieve=readGreetingCourseHistory(async(...args)=>{await new Promise(r=>setTimeout(r,5));return base(...args)},ownerA,c.signal)
 c.abort()
 await assert.rejects(retrieve,{name:'AbortError'})
 const already=new AbortController();already.abort();const rejected=[]
 await assert.rejects(readGreetingCourseHistory(mock(ownerA,rejected),ownerA,already.signal),{name:'AbortError'})
 assert.equal(rejected.length,0)
})
test('older abort signal shape remains supported without throwIfAborted',async()=>{
 const calls=[]
 const loaded=await readGreetingCourseHistory(mock(ownerA,calls),ownerA,{aborted:false})
 assert.equal(loaded.accountId,ownerA);assert.equal(calls.length,2)
 const denied=[]
 await assert.rejects(readGreetingCourseHistory(mock(ownerA,denied),ownerA,{aborted:true}),{name:'AbortError'})
 assert.equal(denied.length,0)
})
