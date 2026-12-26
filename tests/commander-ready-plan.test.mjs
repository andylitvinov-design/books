import test from 'node:test'
import assert from 'node:assert/strict'
import {planCommanderReadyTasks} from '../lib/agent-director/commander-ready-plan.mjs'
const uid=n=>'11111111-1111-4111-8111-'+String(n).padStart(12,'0')
const ownerId=uid(999),options={ownerId,snapshotComplete:true,verifiedEvidence:()=>false}
const evidence=(...ids)=>({ownerId,snapshotComplete:true,verifiedEvidence:t=>ids.includes(t.id)&&Object.keys(t).length===3})
const edge=(taskId,requires='verified')=>({taskId,requires})
const task=(n,extra={})=>({id:uid(n),ownerId,priority:50,impact:50,createdAt:'2026-12-24T00:00:00Z',state:'READY',dependencies:[],resources:[],budgetAllowed:true,...extra})
const status=(plan,n)=>plan.decisions.find(x=>x.taskId===uid(n)).status
test('diamond waits for both independently verified prerequisites',()=>{
 const a=task(1,{state:'LIVE_VERIFIED',receipt:'trusted'}),b=task(2,{dependencies:[edge(a.id)]}),c=task(3,{dependencies:[edge(a.id)]}),d=task(4,{dependencies:[edge(b.id),edge(c.id)]})
 let p=planCommanderReadyTasks([d,c,a,b],{...evidence(a.id),limit:3})
 assert.deepEqual(p.selected,[b.id,c.id]);assert.equal(status(p,4),'DEPENDENCY_WAIT')
 p=planCommanderReadyTasks([a,{...b,state:'DONE_NON_RELEASE',receipt:'trusted'},{...c,state:'LIVE_VERIFIED',receipt:'trusted'},d],evidence(a.id,b.id,c.id))
 assert.deepEqual(p.selected,[d.id])
})
test('unverified terminal evidence and canceled ancestor block descendants, independent task proceeds',()=>{
 const a=task(1,{state:'LIVE_VERIFIED'}),b=task(2,{dependencies:[edge(a.id)]}),c=task(3,{dependencies:[edge(b.id)]}),d=task(4),e=task(5,{state:'CANCELLED'}),f=task(6,{dependencies:[edge(e.id)]})
 const p=planCommanderReadyTasks([a,b,c,d,e,f],options)
 assert.deepEqual(p.selected,[d.id]);assert.equal(status(p,1),'EVIDENCE_UNVERIFIED');assert.equal(status(p,2),'DEPENDENCY_BLOCKED');assert.equal(status(p,3),'DEPENDENCY_BLOCKED');assert.equal(status(p,6),'DEPENDENCY_BLOCKED')
})
test('reject missing dependency, cycles, duplicate task and cross-owner scope before selecting',()=>{
 const a=task(1),b=task(2,{dependencies:[edge(a.id)]})
 for(const [rows,re] of [[[b],/MISSING_DEPENDENCY/],[[{...a,dependencies:[edge(b.id)]},b],/CYCLE/],[[a,a],/INVALID_TASK/],[[a,{...b,ownerId:uid(998)}],/INVALID_TASK/],[[{...a,dependencies:[edge(a.id),edge(a.id)]}],/INVALID_TASK/]])
  assert.throws(()=>planCommanderReadyTasks(rows,options),re)
})
test('active resource blocks same source, not a different task',()=>{
 const p=planCommanderReadyTasks([task(1,{priority:99,resources:['voice']}),task(2,{state:'VERIFYING',resources:['voice']}),task(3,{resources:['studio']}),task(4,{resources:['external']})],{...options,activeResourceKeys:['external']})
 assert.deepEqual(p.selected,[uid(3)]);assert.equal(status(p,1),'RESOURCE_BUSY');assert.equal(status(p,4),'RESOURCE_BUSY')
})
test('unknown budget and unplanned work cannot be ranked for execution',()=>{
 const p=planCommanderReadyTasks([task(1,{budgetAllowed:undefined,priority:100}),task(2,{budgetAllowed:false}),task(3,{state:'REGISTERED'}),task(4)],options)
 assert.deepEqual(p.selected,[uid(4)]);assert.equal(status(p,1),'BUDGET_UNVERIFIED');assert.equal(status(p,3),'NOT_READY')
})
test('deterministic priority, dependency impact, newest free task then id and no batch resource collision',()=>{
 const rows=[task(1,{priority:80,impact:60,createdAt:'2026-12-25T00:00:00Z',resources:['A']}),
 task(2,{priority:80,impact:60,createdAt:'2026-12-25T00:00:00Z',resources:['A']}),
 task(3,{priority:80,impact:65,resources:['B']}),task(4,{priority:90,impact:1,resources:['C']}),
 task(5,{priority:80,impact:60,createdAt:'2026-12-20T00:00:00Z',resources:['D']})]
 const p=planCommanderReadyTasks(rows,{...options,limit:3})
 assert.deepEqual(p.selected,[uid(4),uid(3),uid(1)]);assert.equal(status(p,2),'RESOURCE_BUSY');assert.equal(status(p,5),'QUEUED')
 assert.deepEqual(planCommanderReadyTasks([...rows].reverse(),{...options,limit:3}),p)
})
test('requires trusted evidence callback and fails closed on callback error or promise',()=>{
 const a=task(1,{state:'LIVE_VERIFIED'}),b=task(2,{dependencies:[edge(a.id)]})
 for(const verifiedEvidence of [()=>{throw Error('unavailable')},async()=>true,async()=>{throw Error('unavailable')},()=>1]){
  const p=planCommanderReadyTasks([a,b],{ownerId,snapshotComplete:true,verifiedEvidence})
  assert.deepEqual(p.selected,[]);assert.equal(status(p,1),'EVIDENCE_UNVERIFIED')
 }
 assert.throws(()=>planCommanderReadyTasks([a,b],{ownerId}),/INVALID_SCOPE/)
})
test('bounded inputs and malformed scope fail closed; no mutations or action authority',()=>{
 const row=task(1,{resources:['safe/path']})
 Object.freeze(row.resources);Object.freeze(row.dependencies);Object.freeze(row)
 const result=planCommanderReadyTasks([row],options)
 assert.deepEqual(result.selected,[row.id]);assert.equal(result.schema,'HH_COMMANDER_READY_PLAN_V2')
 assert.equal(row.state,'READY')
 for(const bad of [{...options,limit:100},{...options,activeResourceKeys:['newline\n']},{...options,ownerId:'x'}])
  assert.throws(()=>planCommanderReadyTasks([row],bad),/INVALID_SCOPE/)
 assert.throws(()=>planCommanderReadyTasks(Array.from({length:513},(_,i)=>task(i)),options),/INVALID_SCOPE/)
})

test('a verified non-release terminal cannot satisfy a LIVE edge; block descendants, not other work',()=>{
 const a=task(1,{state:'DONE_NON_RELEASE'}),b=task(2,{dependencies:[edge(a.id,'live')]}),c=task(3,{dependencies:[edge(b.id)]}),d=task(4,{dependencies:[edge(a.id,'verified')]}),e=task(5)
 const plan=planCommanderReadyTasks([c,b,a,e,d],{...evidence(a.id),limit:3})
 assert.deepEqual(plan.selected,[d.id,e.id]);assert.equal(status(plan,2),'DEPENDENCY_BLOCKED');assert.equal(status(plan,3),'DEPENDENCY_BLOCKED');assert.equal(status(plan,4),'SELECTED')
 const waiting=planCommanderReadyTasks([{...a,state:'MERGED'},b,c,d,e],{...evidence(a.id),limit:3})
 assert.equal(status(waiting,2),'DEPENDENCY_WAIT');assert.equal(status(waiting,3),'DEPENDENCY_WAIT')
})
