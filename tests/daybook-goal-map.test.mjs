import test from 'node:test'
import assert from 'node:assert/strict'
import {GOAL_MAP_FIELDS,GOAL_MAP_LABELS,normalizeGoalMap,preserveGoalMap} from '../lib/app/daybook-goal-map.mjs'
import {personalGoalWrite} from '../lib/app/daybook-personal-goal-contract.mjs'
import {goalSnapshot,readGoalSnapshot} from '../lib/app/daybook-goal-snapshot.mjs'
const id='00000000-0000-4000-8000-000000000101',op='00000000-0000-4000-8000-000000000201'
const stamp='2026-12-24T18:00:00.000Z',base={id,operationId:op,revision:0,areaKey:'personal_growth',title:'A real goal',why:'My reason',obstacles:'Existing obstacles',desiredOutcome:'A real result',axes:['agency'],status:'active',confirmed:true,targetDate:null,milestones:[],firstStep:'Small action',fallbackStep:'Pause'}
const row=(kind='client-confirmed')=>({text:'My own reflection',kind,source:'client',recordedAt:stamp})
const map={version:1,entries:Object.fromEntries(GOAL_MAP_FIELDS.map((f,i)=>[f,row(i%2?'working-hypothesis':'client-confirmed')]))}
test('six optional fields and three locale labels; original goal snapshot preserves exact evidence',()=>{
 assert.equal(GOAL_MAP_FIELDS.length,6)
 for(const f of GOAL_MAP_FIELDS)assert.deepEqual(Object.keys(GOAL_MAP_LABELS[f]),['en','ru','es'])
 const input=personalGoalWrite({...base,goalMap:map})
 assert.deepEqual(input.goalMap,map)
 const snap=goalSnapshot(input,{revision:1,requestFingerprint:'a'.repeat(64),confirmedAt:stamp})
 const read=readGoalSnapshot(snap,{id,revision:1})
 assert.deepEqual(read.goalMap,map);assert.equal(read.why,base.why);assert.equal(read.obstacles,base.obstacles)
})
test('old client absence preserves map; explicit edit or clear is separate; legacy goal never invented',()=>{
 const legacy=personalGoalWrite(base);assert.ok(!Object.hasOwn(legacy,'goalMap'))
 const old=personalGoalWrite({...base,revision:1});const preserved=preserveGoalMap(old,{goalMap:map})
 assert.deepEqual(preserved.goalMap,map);assert.ok(!Object.hasOwn(old,'goalMap'))
 const clear=personalGoalWrite({...base,revision:1,goalMap:{version:1,entries:{}}})
 assert.deepEqual(preserveGoalMap(clear,{goalMap:map}).goalMap,{version:1,entries:{}})
 const oldSnapshot=goalSnapshot(legacy,{revision:1,requestFingerprint:'b'.repeat(64),confirmedAt:stamp})
 assert.ok(!Object.hasOwn(readGoalSnapshot(oldSnapshot,{id,revision:1}),'goalMap'))
})
test('reject fake source, diagnosis/score, unbounded fields, null, wrong version and invalid date',()=>{
 for(const bad of [null,{...map,version:2},{...map,entries:{diagnosis:row()}},{...map,entries:{conflict:{...row(),source:'AI'}}},{...map,entries:{conflict:{...row(),kind:'fact'}}},{...map,entries:{conflict:{...row(),score:10}}},{...map,entries:{conflict:{...row(),text:'x'.repeat(2001)}}},{...map,entries:{conflict:{...row(),recordedAt:'not-date'}}},{...map,entries:{conflict:{...row(),text:' '}}},{...map,accountId:id}]){
  assert.throws(()=>normalizeGoalMap(bad));assert.throws(()=>personalGoalWrite({...base,goalMap:bad}))
 }
})
