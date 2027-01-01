import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validClarityRunSummary} from '../lib/coaching/clarity-resume-scope.mjs'

const source=readFileSync(new URL('../components/app/clarity-run-catalog.jsx',import.meta.url),'utf8')
const start=source.indexOf(' async function more(){'),end=source.indexOf('\n const run=selected',start)
assert.ok(start>=0&&end>start)
const build=new Function('busy','page','controller','pageRef','setBusy','setFailed','appFetch','accountId','onSessionLost','setPage','validClarityRunSummary',source.slice(start,end)+'\nreturn more')
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const run=n=>({id:id(n),ordinal:n,access:n===1?'free':'paid',status:'ready',totalElapsedMs:0,days:[1,2,3].map(d=>({day:d,protocolId:id(n*10+d),elapsedMs:0,remainingMs:1200000,status:'not_started'}))})
const page={runs:[run(42),run(41)],hasMore:true,nextCursor:41}
const next={runs:[run(40),run(39)],hasMore:true,nextCursor:39}
function harness(fetcher){
 const controller={current:null},pageRef={current:page},calls=[]
 let current=page,failed=false,busy=false
 const more=build(false,page,controller,pageRef,v=>{busy=v},v=>{failed=v},async(...args)=>{calls.push(args);return fetcher(...args)},id(99),()=>{},v=>{current=typeof v==='function'?v(current):v},validClarityRunSummary)
 return {more,calls,controller,pageRef,current:()=>current,failed:()=>failed,busy:()=>busy}
}
test('two rapid retained taps fetch a cursor once and cannot append duplicate runs',async()=>{
 let resolve
 const reply=new Promise(r=>resolve=r),h=harness(()=>reply)
 const one=h.more(),two=h.more();resolve(next);await Promise.all([one,two])
 assert.equal(h.calls.length,1)
 assert.deepEqual(h.current().runs.map(r=>r.ordinal),[42,41,40,39])
 assert.equal(h.busy(),false)
})
test('retained prior-page action cannot request the consumed cursor after completion',async()=>{
 const h=harness(async()=>next)
 await h.more();await h.more()
 assert.equal(h.calls.length,1)
 assert.deepEqual(h.current().runs.map(r=>r.ordinal),[42,41,40,39])
})
test('invalid pages fail closed without corrupting a previously visible catalog',async()=>{
 for(const data of [
  {...next,runs:[run(40),run(40)],nextCursor:40},
  {...next,nextCursor:41},
  {...next,runs:[run(39),run(40)],nextCursor:40},
  {...next,runs:[],nextCursor:39},
  {...next,hasMore:false,nextCursor:39},
  {...next,runs:[{...run(40),days:[]},run(39)]}
 ]){
  const h=harness(async()=>data);await h.more()
  assert.equal(h.failed(),true);assert.equal(h.current(),page);assert.equal(h.busy(),false)
 }
})
test('a failed page is retryable, and an aborted page never updates visible results',async()=>{
 let attempts=0
 const h=harness(async()=>{if(++attempts===1)throw Error('offline');return next})
 await h.more();assert.ok(h.failed());await h.more();assert.equal(h.failed(),false);assert.equal(h.calls.length,2)
 assert.equal(h.current().runs.length,4)
 let resolve
 const pending=new Promise(r=>resolve=r),a=harness(()=>pending)
 const p=a.more();a.controller.current.abort();resolve(next);await p
 assert.equal(a.current(),page)
})
