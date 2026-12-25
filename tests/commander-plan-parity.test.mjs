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
 assert.equal(a.decisions.find(r=>r.taskId===id(4)).status,'DEPENDENCY_WAIT')
 assert.equal(b.blocked.find(r=>r.id===id(4)).reason,'WAITING_DEPENDENCY_EVIDENCE')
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
