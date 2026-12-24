import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm';import {createHash,randomUUID} from 'node:crypto'
import {AppError,onlyKeys,requireUUID} from '../lib/assessments/contracts.js'
import {seal,openSealed,operationHash} from '../lib/app/crypto.js'
import {goalSnapshot,readGoalSnapshot} from '../lib/app/daybook-goal-snapshot.mjs'
const owner={id:'10000000-0000-4000-8000-000000000001'},other={id:'10000000-0000-4000-8000-000000000002'}
const id='10000000-0000-4000-8000-000000000011',change='10000000-0000-4000-8000-000000000012',now='2026-12-24T18:00:00Z'
const config={encryptionKey:Buffer.alloc(32,53),encryptionKeyId:'synthetic'}
const map={version:1,entries:{conflict:{text:'SYNTHETIC private conflict',kind:'working-hypothesis',source:'client',recordedAt:now},resource:{text:'SYNTHETIC confirmed resource',kind:'client-confirmed',source:'client',recordedAt:now}}}
const draft={id,operationId:change,revision:0,areaKey:'meaning_purpose',title:'synthetic',why:'',obstacles:'',desiredOutcome:'',axes:[],status:'active',confirmed:true,targetDate:null,milestones:[],firstStep:'',fallbackStep:'',goalMap:map}
const snapshot=goalSnapshot(draft,{revision:1,requestFingerprint:operationHash(draft,config),confirmedAt:now})
const context={accountId:owner.id,recordId:change,field:'coaching.life_plan_change'}
test('map is part of exact AES-GCM owner-bound snapshot, never plaintext, wrong owner fails',()=>{
 const cipher=seal(snapshot,context,config);assert.ok(!cipher.includes('SYNTHETIC'))
 const read=readGoalSnapshot(openSealed(cipher,context,config),{id,revision:1})
 assert.equal(read.goalMap.entries.conflict.kind,'working-hypothesis')
 assert.equal(read.goalMap.entries.resource.kind,'client-confirmed')
 assert.throws(()=>openSealed(cipher,{...context,accountId:other.id},config),{code:'PRIVATE_DATA_UNAVAILABLE'})
})
test('actual owner export preserves encrypted-map history and never returns it for a different owner',async()=>{
 const source=readFileSync(new URL('../lib/app/coaching-life-plan.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')
 const cipher=seal(snapshot,context,config),record={id:change,account_id:owner.id,snapshot_ciphertext:cipher}
 const db={query:async(sql,args)=>{
  if(sql.includes('from app.accounts'))return {rows:[{id:args[0]}]}
  if(sql.includes('from app_private.coaching_life_plan_changes'))return {rows:args[0]===owner.id?[record]:[]}
  if(/from app_private\.coaching_/.test(sql))return {rows:[]}
  throw Error('unexpected SQL')
 }}
 const transaction=async(_c,_a,fn)=>fn(db);
 const exportFn=runInNewContext('(deps)=>{const {createHash,randomUUID,AppError,onlyKeys,requireUUID,transaction,seal,openSealed,operationHash}=deps;'+source+';return exportCoachingLifePlan}')({createHash,randomUUID,AppError,onlyKeys,requireUUID,transaction,seal,openSealed,operationHash})
 const mine=await exportFn(config,owner),theirs=await exportFn(config,other)
 assert.equal(mine.changes[0].snapshot.goal.goalMap.entries.resource.text,'SYNTHETIC confirmed resource')
 assert.equal(theirs.changes.length,0);assert.doesNotMatch(JSON.stringify(mine),/ciphertext/)
})
test('ordinary plan listing does not read encrypted goal map; existing erase path owns all snapshots',()=>{
 const source=readFileSync(new URL('../lib/app/coaching-life-plan.js',import.meta.url),'utf8')
 const listing=source.slice(source.indexOf('export async function readCoachingLifePlan'),source.indexOf('export async function revokeCoachingPlanContext'))
 assert.doesNotMatch(listing,/snapshot_ciphertext|goalMap|coaching_life_plan_changes/)
 const repo=readFileSync(new URL('../lib/app/daybook-personal-goals.js',import.meta.url),'utf8')
 assert.match(repo,/seal\(snapshot,auditContext\(actor,input.operationId\),config\)/)
 assert.match(repo,/erase_own_coaching_goal\(\$1,\$2,\$3\)/)
})
