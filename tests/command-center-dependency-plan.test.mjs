import test from 'node:test';
import assert from 'node:assert/strict';
import {planCommanderDependencies as plan} from '../lib/command-center/dependency-plan.mjs';
const id=n=>'bfffffff-0aaa-4bbb-8ccc-'+String(n).padStart(12,'0');
const row=(n,x={})=>({id:id(n),state:'ready',priority:50,created_at:'2026-12-17T00:00:00Z',resources:[],costUnits:0,...x});
const edge=(n,p,requires)=>({task_id:id(n),blocked_by_task_id:id(p),requires});
const snapshot=(tasks,edges=[],extra={})=>({snapshotComplete:true,observedAt:'2026-12-17T12:00:00Z',tasks,edges,activeResources:[],...extra});
const ids=r=>r.ready.map(x=>x.id);
test('diamond counts unique descendants and orders by priority, dependency impact, newest, cost, ID',()=>{
 const tasks=[row(5),row(4),row(2),row(3),row(1),row(6,{priority:51})];
 const edges=[edge(2,1),edge(3,1),edge(4,2),edge(4,3)];
 const r=plan(snapshot(tasks,edges));
 assert.deepEqual(r.ready,[{id:id(6),impact:0},{id:id(1),impact:3},{id:id(5),impact:0}]);
 assert.deepEqual(plan(snapshot([...tasks].reverse(),[...edges].reverse())),r);
});
test('rejects cycles even in disconnected components and refuses missing references',()=>{
 assert.equal(plan(snapshot([row(1),row(2),row(3)],[edge(2,3),edge(3,2)])).reason,'DEPENDENCY_CYCLE');
 assert.equal(plan(snapshot([row(1)],[edge(1,2)])).reason,'MISSING_DEPENDENCY');
 assert.equal(plan(snapshot([row(1)],[edge(1,1)])).reason,'DEPENDENCY_CYCLE');
});
test('canceled prerequisite blocks just its descendants; completed evidence is not rewritten',()=>{
 const r=plan(snapshot([row(1,{state:'canceled'}),row(2),row(3),row(4),row(5,{state:'completed_verified',verifiedEvidence:true})],
   [edge(2,1),edge(3,2),edge(5,1)]));
 assert.deepEqual(ids(r),[id(4)]);
 assert.deepEqual(r.blocked.map(x=>[x.id,x.reason]),[[id(2),'FAILED_DEPENDENCY'],[id(3),'FAILED_DEPENDENCY']]);
});
test('accepted output, GitHub merge, and reported LIVE do not satisfy a genuine live prerequisite',()=>{
 const tasks=[row(1,{state:'completed_verified',verifiedEvidence:true,liveEvidence:true}),row(2),row(3)];
 const edges=[edge(2,1,'live'),edge(3,1)];
 assert.deepEqual(ids(plan(snapshot(tasks,edges))),[id(3)]);
 tasks[0].state='completed_live'; tasks[0].liveEvidence=false;
 assert.deepEqual(ids(plan(snapshot(tasks,edges))),[id(3)]);
 tasks[0].liveEvidence=true;
 assert.deepEqual(ids(plan(snapshot(tasks,edges))),[id(2),id(3)]);
});
test('unknown nonzero budget, running resource, and retry before due are not eligible',()=>{
 const tasks=[row(1,{resources:['repo:books/pr/6806']}),row(2,{costUnits:1}),row(3,{state:'retry_wait',next_attempt_at:'2026-12-17T13:00:00Z'}),row(4)];
 const r=plan(snapshot(tasks,[],{activeResources:['repo:books/pr/6806']}));
 assert.deepEqual(ids(r),[id(4)]);
 assert.deepEqual(r.blocked.map(x=>x.reason),['RESOURCE_HELD','BUDGET_NOT_AVAILABLE','RETRY_NOT_DUE']);
});
test('a truncated snapshot, a duplicate edge and unknown task state fail closed',()=>{
 assert.equal(plan(snapshot([],[],{snapshotComplete:false})).reason,'INCOMPLETE_SNAPSHOT');
 assert.equal(plan(snapshot([row(1),row(2)],[edge(2,1),edge(2,1)])).reason,'INVALID_EDGE');
 assert.equal(plan(snapshot([row(1,{state:'prompt says approved'})])).reason,'INVALID_TASK');
});
test('invalid or timezone-less clock inputs cannot make a delayed retry eligible',()=>{
 assert.equal(plan(snapshot([row(1)],[],{observedAt:'2026-12-17T12:00:00'})).reason,'INVALID_OBSERVATION_TIME');
 assert.equal(plan(snapshot([row(1,{state:'retry_wait',next_attempt_at:'2026-02-30T00:00:00Z'})])).reason,'INVALID_TASK');
 assert.equal(plan(snapshot([row(1,{state:'retry_wait',next_attempt_at:'2026-12-17T11:00:00'})])).reason,'INVALID_TASK');
 const offset='2026-12-17T07:00:00.123456-05:00';
 const r=plan(snapshot([row(1,{state:'retry_wait',next_attempt_at:offset})],[],{observedAt:'2026-12-17T12:00:00.124Z'}));
 assert.deepEqual(ids(r),[id(1)]);
});
test('PostgreSQL microseconds preserve the retry boundary and newest-first queue ordering',()=>{
 const task=row(1,{state:'retry_wait',next_attempt_at:'2026-12-17T12:00:00.123456Z'});
 for(const [fraction,due] of [['123455',false],['123456',true],['123457',true]]){
  const result=plan(snapshot([task],[],{observedAt:'2026-12-17T12:00:00.'+fraction+'Z'}));
  assert.equal(result.ready.length===1,due);
 }
 const ordered=plan(snapshot([row(1,{created_at:'2026-12-17T11:00:00.123456Z'}),row(2,{created_at:'2026-12-17T06:00:00.123455-05:00'})]));
 assert.deepEqual(ids(ordered),[id(1),id(2)]);
});

test('verified intermediate task breaks the dependency impact path, but an alternate unresolved path still counts',()=>{
 const tasks=[row(1),row(2),row(3,{state:'completed_live',verifiedEvidence:true,liveEvidence:true}),row(4),row(5)];
 const edges=[edge(3,1),edge(4,3),edge(5,2)];
 const result=plan(snapshot(tasks,edges));
 assert.deepEqual(result.ready,[{id:id(2),impact:1},{id:id(1),impact:0},{id:id(4),impact:0}]);
 const alternate=plan(snapshot(tasks,[...edges,edge(4,1)]));
 assert.deepEqual(alternate.ready,[{id:id(1),impact:1},{id:id(2),impact:1}]);
});

test('verified audit with impossible LIVE edge blocks descendants, but preserves unrelated verified edges and incomplete evidence',()=>{
 const tasks=[row(1,{state:'completed_verified',verifiedEvidence:true}),row(2),row(3),row(4),
  row(5,{state:'completed_verified',verifiedEvidence:false}),row(6),row(7)];
 const r=plan(snapshot(tasks,[edge(2,1,'live'),edge(3,2),edge(4,1,'verified'),edge(6,5,'live')]));
 assert.deepEqual(ids(r),[id(4),id(7)]);
 assert.deepEqual(r.blocked.map(x=>[x.id,x.reason,x.dependencies]),[
   [id(2),'FAILED_DEPENDENCY',[id(1)]],[id(3),'FAILED_DEPENDENCY',[id(2)]],
   [id(6),'WAITING_DEPENDENCY_EVIDENCE',[id(5)]]]);
});

test('running and awaiting-evidence tasks retain resource conflicts even when lock list is empty',()=>{
 for(const state of ['running','awaiting_evidence']){
  const resource='repo:books/pr/6806';
  const r=plan(snapshot([row(1,{state,resources:[resource]}),row(2,{resources:[resource]}),row(3,{resources:['repo:books/pr/100']})]));
  assert.deepEqual(ids(r),[id(3)],state);
  assert.equal(r.blocked.find(x=>x.id===id(2)).reason,'RESOURCE_HELD',state);
 }
});
test('completed work does not hold a lock and explicit resource locks still do',()=>{
 const resource='repo:books/pr/6806';const tasks=[row(1,{state:'completed_verified',verifiedEvidence:true,resources:[resource]}),row(2,{resources:[resource]})];
 assert.deepEqual(ids(plan(snapshot(tasks))),[id(2)]);
 assert.equal(plan(snapshot(tasks,[],{activeResources:[resource]})).blocked.find(x=>x.id===id(2)).reason,'RESOURCE_HELD');
});
