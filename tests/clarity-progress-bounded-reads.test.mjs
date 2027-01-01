import test from 'node:test'
import assert from 'node:assert/strict'
import {collectClarityProgress} from '../lib/app/personal-progress-clarity.mjs'
const uid=(n)=>'a1111111-1111-4111-8111-'+String(n).padStart(12,'0')
const run=(ordinal, statuses=['time_limit','time_limit','time_limit'])=>{
 const days=statuses.map((status,i)=>({day:i+1,protocolId:uid(ordinal*10+i+1),status,elapsedMs:status==='not_started'?0:1200000,remainingMs:status==='not_started'?1200000:0}))
 return {id:uid(ordinal),ordinal,access:ordinal===1?'free':'paid',status:'in_progress',totalElapsedMs:days.reduce((s,d)=>s+d.elapsedMs,0),days}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const record=(r,d)=>({courseRunId:r.id,day:d.day,protocolId:d.protocolId,
 transcript:{id:d.protocolId,courseRunId:r.id,reviewed:true,turns:[]},
 sessionProtocol:{id:d.protocolId,day:d.day,reviewed:true,rows:[]},
 result:{id:d.protocolId,day:d.day,courseSessionId:'clarity_day_'+d.day,savedAt:'2026-12-04T12:00:00Z',rows:[]}})
function harness(runs){
 let active=0,max=0;const started=[],pending=[]
 const fetcher=(path,body,method,options)=>{
  assert.equal(method,'GET');assert.equal(options.accountId,'owner')
  if(!path.includes('id='))return Promise.resolve({runs,nextCursor:null})
  const q=new URLSearchParams(path.split('?')[1]),r=runs.find(r=>r.id===q.get('id')),d=r.days.find(x=>x.day===Number(q.get('day')))
  assert.equal(q.get('locale'),'ru');started.push(d.protocolId);active++;max=Math.max(max,active)
  return new Promise((resolve,reject)=>{
   let done=false;const finish=(fn,value)=>{if(done)return;done=true;active--;options.signal.removeEventListener('abort',abort);fn(value)}
   const abort=()=>finish(reject,Error('ABORTED'))
   options.signal.addEventListener('abort',abort,{once:true})
   pending.push({resolve:()=>finish(resolve,record(r,d)),reject:e=>finish(reject,e),signal:options.signal})
  })
 }
 return {fetcher,started,pending,max:()=>max,active:()=>active}
}
test('parallel detail reads are bounded to three, preserve exact order, and skip unstarted days',async()=>{
 const h=harness([run(2),run(1,['time_limit','not_started','time_limit'])]),c=new AbortController()
 const output=collectClarityProgress(h.fetcher,'owner','ru',c.signal)
 await tick()
 try{
  assert.equal(h.started.length,3);assert.equal(h.max(),3)
  h.pending[2].resolve();h.pending[0].resolve();await tick()
  assert.equal(h.started.length,3)
  h.pending[1].resolve();await tick();assert.equal(h.started.length,5)
  h.pending[4].resolve();h.pending[3].resolve()
  const rows=await output
  assert.deepEqual(rows.map(r=>r.id),[uid(11),uid(13),uid(21),uid(22),uid(23)])
  assert.equal(h.max(),3);assert.equal(h.active(),0)
 }finally{c.abort();await output.catch(()=>{})}
})
test('any owner-scope failure cancels siblings, starts no later batch and returns no partial result',async()=>{
 const h=harness([run(2),run(1)]),c=new AbortController()
 const output=collectClarityProgress(h.fetcher,'owner','ru',c.signal)
 const rejected=assert.rejects(output,/ACCOUNT_CHANGED/)
 await tick()
 try{
  assert.equal(h.started.length,3)
  h.pending[0].reject(Error('ACCOUNT_CHANGED'));await rejected;await tick()
  assert.equal(h.started.length,3);assert.equal(h.active(),0);assert.equal(h.pending[1].signal.aborted,true)
 }finally{c.abort();await output.catch(()=>{});await rejected.catch(()=>{})}
})
test('parent cancellation releases all in-flight reads without starting further reads',async()=>{
 const h=harness([run(2),run(1)]),c=new AbortController()
 const output=collectClarityProgress(h.fetcher,'owner','ru',c.signal),rejected=assert.rejects(output,/ABORTED/)
 await tick();c.abort();await rejected;await tick()
 assert.equal(h.started.length,3);assert.equal(h.active(),0)
})
test('duplicate protocol in two runs is rejected before detail requests',async()=>{
 const a=run(2),b=run(1);b.days[0].protocolId=a.days[0].protocolId
 const h=harness([a,b]),c=new AbortController()
 const output=collectClarityProgress(h.fetcher,'owner','ru',c.signal),rejected=assert.rejects(output,/CLARITY_PROGRESS_DUPLICATE/)
 await tick();try{assert.equal(h.started.length,0);await rejected}finally{c.abort();await output.catch(()=>{});await rejected.catch(()=>{})}
})
