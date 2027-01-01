import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../components/app/personal-action-plan.jsx',import.meta.url),'utf8')
const from=source.indexOf('  async function load(){'),to=source.indexOf('\n  void load()',from)
assert.ok(from>=0&&to>from)
const build=new Function('run','accountId','locale','c','scope','appFetch','lost','setState','projectClarityActionPlan',source.slice(from,to)+'\nreturn load')
const run={id:'synthetic-run',days:[1,2,3].map(day=>({day,protocolId:'synthetic-'+day}))}
const tick=()=>new Promise(r=>setImmediate(r))
function harness(){
 const c=new AbortController(),calls=[],deferred=new Map(),states=[]
 let lost=0
 const load=build(run,'owner-a','en',c,'owner-a:synthetic-run:en',
  (url,body,method,options)=>{
   const d=Number(new URLSearchParams(url.split('?')[1]).get('day'))
   calls.push({d,url,body,method,options})
   return new Promise((resolve,reject)=>deferred.set(d,{resolve,reject}))
  },{current:()=>{lost++}},s=>states.push(s),(_,snapshots)=>snapshots)
 return {load,c,calls,states,lost:()=>lost,resolve:(d,value={day:d})=>deferred.get(d)?.resolve(value),reject:(d,error)=>deferred.get(d)?.reject(error)}
}
test('all three scoped session reads start together instead of forming a request waterfall',async()=>{
 const h=harness(),p=h.load();assert.equal(h.calls.length,3)
 assert.deepEqual(h.calls.map(x=>x.d),[1,2,3]);assert.equal(h.states.length,0)
 for(const x of h.calls){assert.equal(x.options.accountId,'owner-a');assert.equal(x.options.signal,h.c.signal);assert.equal(x.method,'GET');assert.equal(x.body,undefined)}
 h.resolve(3);h.resolve(1);await tick();assert.equal(h.states.length,0)
 h.resolve(2);await p
 assert.deepEqual(h.states[0].plan,[{day:1},{day:2},{day:3}])
})
test('one owner-scope failure aborts sibling reads and commits no plan',async()=>{
 const h=harness(),p=h.load()
 const e=Object.assign(Error('ACCOUNT_CHANGED'),{code:'ACCOUNT_CHANGED'})
 h.reject(1,e);await tick()
 assert.equal(h.c.signal.aborted,true);assert.equal(h.lost(),1)
 h.reject(2,e);h.resolve(3);await p
 assert.equal(h.states.length,0);assert.equal(h.lost(),1)
})
test('one unavailable or mismatched day preserves verified siblings in exact order',async()=>{
 const h=harness(),p=h.load()
 assert.equal(h.calls.length,3)
 h.resolve(3);h.reject(2,Error('unavailable'));h.resolve(1,{day:3});await p
 assert.deepEqual(h.states[0].plan,[{day:1,error:true},{day:2,error:true},{day:3}])
})
test('close or scope cleanup aborts all outstanding work without stale state',async()=>{
 const h=harness(),p=h.load()
 h.c.abort();h.resolve(1);h.resolve(2);h.resolve(3);await p
 assert.equal(h.states.length,0);assert.equal(h.lost(),0)
})
