import test from 'node:test';
import assert from 'node:assert/strict';
import {combineCommandSlot} from '../lib/command-center/dispatcher.mjs';
const verifiedSkill={status:'completed_verified'};
test('a successful read-only cron skill cannot hide a failed or unconfirmed task audit',()=>{
 for(const [status,error] of [['failed','WORKER_FAILED'],['invalid_source','INVALID_SOURCE'],['unconfirmed','RUN_UNCONFIRMED'],['stale_unconfirmed','RUN_UNCONFIRMED']]){
  assert.deepEqual(combineCommandSlot({status},verifiedSkill),{state:'failed',error});
 }
});
test('normal independent skill success stays truthful with no ready audit and retains budget warning',()=>{
 assert.deepEqual(combineCommandSlot({status:'no_ready_work'},verifiedSkill),{state:'succeeded',error:null});
 assert.deepEqual(combineCommandSlot({status:'completed_verified'},verifiedSkill),{state:'succeeded',error:null});
 assert.deepEqual(combineCommandSlot({status:'budget_paused',reason:'BUDGET_UNVERIFIED'},verifiedSkill),{state:'succeeded',error:'BUDGET_UNVERIFIED'});
 assert.deepEqual(combineCommandSlot({status:'failed'},{status:'no_due'}),{state:'failed',error:'WORKER_FAILED'});
});
