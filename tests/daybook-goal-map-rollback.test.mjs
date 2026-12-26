import test from 'node:test'
import assert from 'node:assert/strict'
import {GOAL_MAP_WRITES_ENABLED,admitGoalMapWrite} from '../lib/app/daybook-goal-map.mjs'
import {goalSnapshot,readGoalSnapshot} from '../lib/app/daybook-goal-snapshot.mjs'
import {readGoalSnapshot as previousReader} from './fixtures/daybook-goal-map-rollback/daybook-goal-snapshot.mjs'
import {personalGoalWrite} from '../lib/app/daybook-personal-goal-contract.mjs'
import {readFileSync} from 'node:fs'
const id='550e8400-e29b-41d4-a716-446655440000',op='550e8400-e29b-41d4-a716-446655440001',now='2026-12-24T18:00:00.000Z'
const raw={id,operationId:op,revision:0,areaKey:'meaning_purpose',title:'Synthetic goal',why:'',obstacles:'',desiredOutcome:'',axes:[],status:'active',confirmed:true,targetDate:null,milestones:[],firstStep:'',fallbackStep:''}
const map={version:1,entries:{resource:{text:'Synthetic resource',kind:'client-confirmed',source:'client',recordedAt:now}}}
const meta={revision:1,requestFingerprint:'a'.repeat(64),confirmedAt:now}
test('old reader accepts old goal but refuses new field; recovery build reads exact future snapshot',()=>{
 const old=goalSnapshot(raw,meta),future=goalSnapshot({...raw,goalMap:map},meta)
 assert.equal(previousReader(old,{id,revision:1}).title,raw.title)
 assert.throws(()=>previousReader(future,{id,revision:1}),{code:'UNKNOWN_FIELD'})
 assert.deepEqual(readGoalSnapshot(future,{id,revision:1}).goalMap,map)
})
test('initial release cannot write a map; recovery edits preserve exact map and reject changed/replaced content',()=>{
 assert.equal(GOAL_MAP_WRITES_ENABLED,false)
 const explicit=personalGoalWrite({...raw,goalMap:map})
 assert.throws(()=>admitGoalMapWrite(explicit,null),{code:'GOAL_MAP_ROLLOUT_PENDING'})
 const prior=readGoalSnapshot(goalSnapshot(explicit,meta),{id,revision:1})
 const old=personalGoalWrite({...raw,revision:1,title:'New title'})
 assert.deepEqual(admitGoalMapWrite(old,prior).goalMap,map)
 const echo=personalGoalWrite({...old,goalMap:map});assert.deepEqual(admitGoalMapWrite(echo,prior).goalMap,map)
 assert.throws(()=>admitGoalMapWrite({...echo,goalMap:{version:1,entries:{}}},prior),{code:'GOAL_MAP_ROLLOUT_PENDING'})
 assert.deepEqual(admitGoalMapWrite(explicit,null,{enabled:true}).goalMap,map)
 const recovered=goalSnapshot(admitGoalMapWrite(old,prior),{...meta,revision:2})
 assert.deepEqual(readGoalSnapshot(recovered,{id,revision:2}).goalMap,map)
 const repository=readFileSync(new URL('../lib/app/daybook-personal-goals.js',import.meta.url),'utf8')
 assert.match(repository,/const nextInput=admitGoalMapWrite\(preserveGoalVectorSelection\(input,previous\),previous\)/)
 assert.ok(repository.indexOf('const nextInput=admitGoalMapWrite')<repository.indexOf("insert into app_private.coaching_life_plans"))
 const editor=readFileSync(new URL('../components/app/daybook-goal-editor.jsx',import.meta.url),'utf8')
 assert.match(editor,/GOAL_MAP_WRITES_ENABLED\|\|draft.goalMap/);assert.match(editor,/disabled=\{locked\|\|!GOAL_MAP_WRITES_ENABLED\}/)
})
