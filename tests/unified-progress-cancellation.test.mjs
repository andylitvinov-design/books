import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {collectClarityProgress} from '../lib/app/personal-progress-clarity.mjs'
const source=readFileSync(new URL('../components/app/personal-progress-unified-export.jsx',import.meta.url),'utf8')
const start=source.indexOf(' async function prepare(){'),end=source.indexOf('\n function download()',start)
assert.ok(start>=0&&end>start)
const build=new Function('accountId','today','disabled','busy','active','key','sourceVersion','setState','appFetch','collectJournalExport','collectDeepProgress','collectClarityProgress','reportGoals','buildPersonalProgress','unifiedProgressPdfOptions','lang','period','fromDay',source.slice(start,end)+'\nreturn prepare')
const uid=n=>'a1111111-1111-4111-8111-'+String(n).padStart(12,'0')
const run=ordinal=>{const days=[1,2,3].map(day=>({day,protocolId:uid(ordinal*10+day),status:'time_limit',elapsedMs:1200000,remainingMs:0}));return {id:uid(ordinal),ordinal,access:ordinal===1?'free':'paid',status:'completed',totalElapsedMs:3600000,days}}
const runs=[run(2),run(1)]
const tick=()=>new Promise(r=>setImmediate(r))
function harness(){
 const active={current:null},busy={current:false},states=[],pending=[],calls=[]
 let pdfCount=0
 const appFetch=(path,body,method,options)=>{
  assert.equal(options.accountId,'synthetic-owner');assert.equal(method,'GET')
  calls.push({path,signal:options.signal})
  if(path.startsWith('daybook-journal'))return Promise.resolve({entries:[]})
  if(path.startsWith('coaching-life-plan'))return Promise.resolve({goals:[]})
  if(path==='clarity-course/runs')return Promise.resolve({runs,nextCursor:null})
  const query=new URLSearchParams(path.split('?')[1]),r=runs.find(r=>r.id===query.get('id')),d=r.days.find(d=>d.day===Number(query.get('day')))
  return new Promise((resolve,reject)=>{
   let finished=false
   const finish=(fn,v)=>{if(finished)return;finished=true;options.signal.removeEventListener('abort',abort);fn(v)}
   const abort=()=>finish(reject,Error('ABORTED'))
   options.signal.addEventListener('abort',abort,{once:true})
   pending.push({signal:options.signal,resolve:()=>finish(resolve,{courseRunId:r.id,day:d.day,protocolId:d.protocolId,result:null}),reject:e=>finish(reject,e)})
  })
 }
 const prepare=build('synthetic-owner','2026-12-26',false,busy,active,'scope',1,v=>states.push(v),appFetch,async f=>f('daybook-journal?limit=50',undefined,'GET',{}),async()=>[],collectClarityProgress,()=>[],()=>({}),()=>{pdfCount++;return {synthetic:true}},'en','all',null)
 return {active,busy,states,pending,calls,pdfCount:()=>pdfCount,prepare}
}
test('429 cancels actual sibling detail fetches through the combined export adapter, never produces a partial PDF',async()=>{
 const h=harness(),p=h.prepare();await tick();const outer=h.active.current
 try{
  assert.equal(h.pending.length,3)
  h.pending[0].reject(Object.assign(Error('rate limited'),{status:429}));await p;await tick()
  assert.equal(h.pending.length,3);assert.equal(h.pdfCount(),0)
  assert.equal(h.pending[1].signal.aborted,true);assert.equal(h.pending[2].signal.aborted,true)
  assert.equal(outer.signal.aborted,false)
  assert.equal(h.states.at(-1).phase,'error');assert.equal(h.states.at(-1).rateLimited,true)
 }finally{outer.abort();await p.catch(()=>{})}
})
test('closing export aborts all details while ordinary journal and catalogue use the outer scope',async()=>{
 const h=harness(),p=h.prepare();await tick();const outer=h.active.current
 assert.equal(h.pending.length,3)
 assert.equal(h.calls[0].signal,outer.signal)
 assert.equal(h.calls[1].signal,outer.signal)
 assert.equal(h.calls[2].signal,outer.signal)
 outer.abort();await p;await tick()
 assert.ok(h.pending.every(x=>x.signal.aborted));assert.equal(h.pdfCount(),0);assert.equal(h.states.length,1);assert.equal(h.busy.current,false)
})
test('healthy export waits for both complete batches before PDF is prepared',async()=>{
 const h=harness(),p=h.prepare();await tick()
 assert.equal(h.pending.length,3);for(const x of h.pending)x.resolve();await tick()
 assert.equal(h.pending.length,6);assert.equal(h.pdfCount(),0)
 for(const x of h.pending.slice(3))x.resolve();await p
 assert.equal(h.pdfCount(),1);assert.equal(h.states.at(-1).phase,'ready')
})
