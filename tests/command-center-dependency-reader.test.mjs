import test from 'node:test';
import assert from 'node:assert/strict';
import {readCommanderDependencyPreview as read} from '../lib/command-center/dependency-plan-reader.mjs';

const id=n=>'bfffffff-0aaa-4bbb-8ccc-'+String(n).padStart(12,'0');
const row=(n,x={})=>({id:id(n),state:'ready',priority:50,created_at:'2026-12-17T00:00:00Z',...x});
const fixture=(tasks,edges=[],complete=true)=>({observed_at:'2026-12-17T13:00:00Z',tasks,edges,complete});
const source='https://github.com/andylitvinov-design/books/pull/6806';
function db(v) {
 let count=0;
 return {async query(sql){
  assert.equal(++count,1,'bounded one-statement snapshot');
  assert.doesNotMatch(sql,/\b(?:delete|insert|update|alter|description|observed\s+jsonb)\b/i);
  assert.match(sql,/r\.generation=t\.generation/);
  assert.match(sql,/r\.id=t\.current_run_id/);
  return {rows:[v]};
 }};
}
test('preview maps only graph metadata and never authorizes execution',async()=>{
 const r=await read(db(fixture([row(1,{source_ref:source,description:'SECRET_NOT_RETURNED'})])));
 assert.equal(r.executionAllowed,false);
 assert.deepEqual(r.ready,[{id:id(1),impact:0}]);
 assert.doesNotMatch(JSON.stringify(r),/SECRET_NOT_RETURNED|github\.com/);
});
test('partial view is unknown, not an empty successful plan',async()=>{
 assert.deepEqual(await read(db(fixture([],[],false))),{status:'unknown',reason:'INCOMPLETE_SNAPSHOT',executionAllowed:false,ready:[],blocked:[],taskLabels:[]});
});
test('requires source-bound evidence and does not select the same resource as a running task',async()=>{
 const tasks=[row(1,{state:'completed_verified',verified_evidence:false}),row(2),row(3,{state:'running',source_ref:source}),row(4,{source_ref:source})];
 const e=[{task_id:id(2),blocked_by_task_id:id(1)}];
 const r=await read(db(fixture(tasks,e)));
 assert.deepEqual(r.ready,[]);
 assert.equal(r.blocked.find(x=>x.id===id(2)).reason,'WAITING_DEPENDENCY_EVIDENCE');
 assert.equal(r.blocked.find(x=>x.id===id(4)).reason,'RESOURCE_HELD');
 tasks[0].verified_evidence=true;
 assert.deepEqual((await read(db(fixture(tasks,e)))).ready,[{id:id(2),impact:0}]);
});
test('Telegram capture and an unbound legacy run never count as task execution',async()=>{
 const intake=row(1,{kind:'product_spec',state:'needs_spec',auto_allowed:false,
   telegramReceipt:'queued',legacyRun:{status:'succeeded',live:true}});
 const child=row(2,{kind:'repo_pr_audit'});
 const r=await read(db(fixture([intake,child],[{task_id:id(2),blocked_by_task_id:id(1)}])));
 assert.equal(r.executionAllowed,false);
 assert.deepEqual(r.ready,[]);
 assert.deepEqual(r.blocked.map(x=>x.reason),['STATE_NOT_READY','WAITING_DEPENDENCY_EVIDENCE']);
});
test('bound GitHub read proof may unblock audit-only work but never a release prerequisite',async()=>{
 const tasks=[row(1,{kind:'repo_pr_audit',state:'completed_verified',verified_evidence:true,liveEvidence:true}),
  row(2,{kind:'repo_issue_audit'}),row(3,{kind:'release_verify'})];
 const edges=[{task_id:id(2),blocked_by_task_id:id(1)},{task_id:id(3),blocked_by_task_id:id(1)}];
 const r=await read(db(fixture(tasks,edges)));
 assert.deepEqual(r.ready,[{id:id(2),impact:0}]);
 assert.deepEqual(r.blocked,[{id:id(3),reason:'WAITING_DEPENDENCY_EVIDENCE',dependencies:[id(1)],dependencyRequirements:{[id(1)]:'live'}}]);
});

test('owner preview returns display names for every bounded node from the same metadata snapshot',async()=>{
 const tasks=Array.from({length:125},(_,i)=>row(i+1,{title:'Task '+(i+1),description:'PRIVATE_DESCRIPTION'}));
 const result=await read(db(fixture(tasks)));
 assert.equal(result.taskLabels.length,125);
 assert.deepEqual(result.taskLabels[124],{id:id(125),title:'Task 125'});
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE_DESCRIPTION/);
 assert.equal(result.executionAllowed,false);
 const invalid=await read(db(fixture([row(1,{title:'Do not show',state:'invalid'})])));
 assert.deepEqual(invalid.taskLabels,[]);
});
