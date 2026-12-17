import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyCommandSlot,combineCommandSlot} from '../lib/command-center/dispatcher.mjs';
import {claimNextCommandTask} from '../lib/command-center/store.mjs';

function fixture(maximum,usage,enabled=true){
 const queries=[];
 const db={async query(sql){
  queries.push(sql);
  if(sql.includes('SELECT enabled,max_runs_per_day'))return {rows:[{enabled,max_runs_per_day:maximum}]};
  if(sql.includes('SELECT count(*)::int'))return {rows:usage};
  if(sql.includes('FROM app_private.cc_tasks t'))return {rows:[]};
  throw Error('Unexpected database write or query');
 }};
 return {db,queries};
}
test('missing, non-integer, negative and exhausted limits fail before considering work',async()=>{
 for(const max of [undefined,null,NaN,Infinity,'5',-1,0,0.5,145]){
  const f=fixture(max,[{n:0}]);
  assert.deepEqual(await claimNextCommandTask(f.db),max===0?{status:'budget_paused'}:{status:'budget_paused',reason:'BUDGET_UNVERIFIED'});
  assert.equal(f.queries.length,1);
 }
});
test('missing, ambiguous and malformed usage cannot be interpreted as zero',async()=>{
 for(const usage of [[],[{n:0},{n:1}],[{n:null}],[{n:-1}],[{n:NaN}],[{n:'0'}],[{n:5}]]){
  const f=fixture(5,usage);
  assert.deepEqual(await claimNextCommandTask(f.db),usage[0]?.n===5?{status:'budget_paused'}:{status:'budget_paused',reason:'BUDGET_UNVERIFIED'});
  assert.equal(f.queries.length,2);
 }
});
test('only a strict enabled setting and a verified remaining allowance reaches the existing read-only queue',async()=>{
 const valid=fixture(5,[{n:0}]);
 assert.deepEqual(await claimNextCommandTask(valid.db),{status:'no_ready_work'});
 assert.equal(valid.queries.length,3);
 for(const enabled of [false,0,'true',null]){
  const f=fixture(5,[{n:0}],enabled);
  assert.deepEqual(await claimNextCommandTask(f.db),{status:'paused'});
  assert.equal(f.queries.length,1);
 }
});

test('the cycle journal distinguishes an invalid count from reaching the limit',()=>{
 assert.deepEqual(classifyCommandSlot({status:'budget_paused',reason:'BUDGET_UNVERIFIED'}),
  {state:'no_change',error:'BUDGET_UNVERIFIED'});
 assert.deepEqual(classifyCommandSlot({status:'budget_paused'}),
  {state:'no_change',error:'DAILY_LIMIT'});
});

test('a separate skill success cannot erase the task budget warning in the existing slot',()=>{
 const skill={status:'completed_verified'};
 assert.deepEqual(combineCommandSlot({status:'budget_paused',reason:'BUDGET_UNVERIFIED'},skill),
  {state:'succeeded',error:'BUDGET_UNVERIFIED'});
 assert.deepEqual(combineCommandSlot({status:'budget_paused'},skill),
  {state:'succeeded',error:'DAILY_LIMIT'});
 assert.deepEqual(combineCommandSlot({status:'no_ready_work'},skill),{state:'succeeded',error:null});
 assert.deepEqual(combineCommandSlot({status:'budget_paused',reason:'BUDGET_UNVERIFIED'},{status:'unconfirmed'}),
  {state:'no_change',error:'BUDGET_UNVERIFIED'});
});
