import test from 'node:test'
import assert from 'node:assert/strict'
import {planCommanderReadyTasks as f2} from '../lib/agent-director/commander-ready-plan.mjs'
import {planCommanderDependencies as preview} from '../lib/command-center/dependency-plan.mjs'
const id=n=>'bfffffff-0aaa-4bbb-8ccc-'+String(n).padStart(12,'0')
const ownerId=id(999)
const rows=[
 {id:id(1),kind:'pr',created:'2026-12-22T12:00:00.123455Z'},
 {id:id(2),kind:'issue',created:'2026-12-22T07:00:00.123456-05:00'},
 {id:id(3),kind:'audit',created:'2026-12-20T00:00:00Z',audit:true},
 {id:id(4),kind:'release',created:'2026-12-24T00:00:00Z',depends:id(3)},
]
function f2Input(input=rows){
 return input.map(r=>({id:r.id,ownerId,state:r.audit?'DONE_NON_RELEASE':'READY',priority:50,impact:0,createdAt:r.created,dependencies:r.depends?[{taskId:r.depends,requires:'live'}]:[],resources:[],budgetAllowed:true}))
}
function previewInput(input=rows){
 return {snapshotComplete:true,observedAt:'2026-12-25T00:00:00Z',activeResources:[],
 tasks:input.map(r=>({id:r.id,state:r.audit?'completed_verified':'ready',priority:50,created_at:r.created,resources:[],costUnits:0,verifiedEvidence:r.audit===true,liveEvidence:false})),
 edges:input.filter(r=>r.depends).map(r=>({task_id:r.id,blocked_by_task_id:r.depends,requires:'live'}))}
}
const options={ownerId,snapshotComplete:true,verifiedEvidence:r=>r.id===id(3)&&r.state==='DONE_NON_RELEASE'}
test('both planning views rank the newer free Issue above older PR, but audit evidence cannot unlock LIVE',()=>{
 const a=f2(f2Input(),{...options,limit:2}),b=preview(previewInput())
 assert.deepEqual(a.selected,[id(2),id(1)])
 assert.deepEqual(b.ready.map(r=>r.id),a.selected)
 assert.equal(a.decisions.find(r=>r.taskId===id(4)).status,'DEPENDENCY_BLOCKED')
 assert.equal(b.blocked.find(r=>r.id===id(4)).reason,'FAILED_DEPENDENCY')
})
test('both reject impossible dates and explicitly incomplete snapshots; F2 rejects untyped edges',()=>{
 const impossible=[{...rows[0],created:'2026-02-30T00:00:00Z'}]
 assert.throws(()=>f2(f2Input(impossible),options),/INVALID_TASK/)
 assert.equal(preview(previewInput(impossible)).reason,'INVALID_TASK')
 assert.throws(()=>f2(f2Input(),{...options,snapshotComplete:false}),/INVALID_SCOPE/)
 assert.equal(preview({...previewInput(),snapshotComplete:false}).reason,'INCOMPLETE_SNAPSHOT')
 const legacy=f2Input();legacy[3].dependencies=[id(3)]
 assert.throws(()=>f2(legacy,options),/INVALID_TASK/)
})
test('a verified functional LIVE receipt unlocks a typed successor, independent work stays eligible',()=>{
 const a=f2Input();a[2].state='LIVE_VERIFIED'
 const plan=f2(a,{...options,verifiedEvidence:r=>r.id===id(3)&&r.state==='LIVE_VERIFIED',limit:3})
 assert.deepEqual(plan.selected,[id(4),id(2),id(1)])
})


test('both planners reject case aliases of an identical UUID instead of scheduling duplicate tasks',()=>{
 const duplicate=[rows[0],{...rows[0],id:rows[0].id.toUpperCase()}]
 assert.throws(()=>f2(f2Input(duplicate),options),/INVALID_TASK/)
 assert.equal(preview(previewInput(duplicate)).reason,'INVALID_TASK')
})
test('both planners resolve mixed-case dependency UUIDs to the same canonical task and evidence',()=>{
 const mixed=[{...rows[2],id:rows[2].id.toUpperCase()},{...rows[3],depends:rows[2].id}]
 const tasks=f2Input(mixed)
 tasks[0].ownerId=ownerId.toUpperCase()
 const plan=f2(tasks,{...options,ownerId:ownerId.toUpperCase(),verifiedEvidence:r=>r.id===id(3)&&r.ownerId===ownerId})
 assert.equal(plan.decisions.find(r=>r.taskId===id(4)).status,'DEPENDENCY_BLOCKED')
 assert.equal(preview(previewInput(mixed)).blocked.find(r=>r.id===id(4)).reason,'FAILED_DEPENDENCY')
})
test('case aliases cannot conceal repeated prerequisite edges or a self-cycle',()=>{
 const a=f2Input([rows[0],rows[1]])
 a[1].dependencies=[{taskId:a[0].id,requires:'verified'},{taskId:a[0].id.toUpperCase(),requires:'live'}]
 assert.throws(()=>f2(a,options),/INVALID_TASK/)
 a[1].dependencies=[{taskId:a[1].id.toUpperCase(),requires:'verified'}]
 assert.throws(()=>f2(a,options),/CYCLE/)
})

test('ready planner rejects sparse task resources rather than treating unknown locks as free',()=>{
 const rows1=f2Input([rows[0]])
 rows1[0].resources=Array(1)
 assert.throws(()=>f2(rows1,options),/INVALID_TASK/)
})
test('read-only preview rejects sparse task resources rather than treating unknown locks as free',()=>{
 const view=previewInput([rows[0]]);view.tasks[0].resources=Array(1)
 assert.equal(preview(view).reason,'INVALID_TASK')
})
test('both planners reject sparse active locks',()=>{
 assert.equal(preview({...previewInput([rows[0]]),activeResources:Array(1)}).reason,'INVALID_RESOURCE')
 assert.throws(()=>f2(f2Input([rows[0]]),{...options,activeResourceKeys:Array(1)}),/INVALID_SCOPE/)
})

test('ready planner rejects sparse prerequisite arrays with a stable validation failure',()=>{
 const graph=f2Input([rows[0],rows[1]])
 graph[1].dependencies=Array(1)
 assert.throws(()=>f2(graph,options),/INVALID_TASK/)
})
