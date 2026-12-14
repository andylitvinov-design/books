import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AppError} from '../lib/assessments/contracts.js'
import {blankState} from '../lib/app/professional-discovery.mjs'
import {storageEnabled,parseStorageCommand,storageView} from '../lib/app/professional-discovery-storage-contract.mjs'
import {createWorkHistoryHandler} from '../lib/app/professional-discovery-storage-handler.mjs'
const owner='12345678-1234-4123-8123-123456789abc',other='12345678-1234-4123-8123-123456789def'
const today='2026-12-10'
test('explicit feature gate and strict owner-only storage commands',()=>{
 assert.equal(storageEnabled({}),false);assert.equal(storageEnabled({HH_BUSINESS_EFFECTIVENESS_STORAGE_APPROVED:'true'}),true)
 assert.deepEqual(parseStorageCommand({action:'save',expectedRevision:0,state:blankState()},today),{action:'save',revision:0,state:blankState()})
 assert.deepEqual(parseStorageCommand({action:'delete',expectedRevision:7},today),{action:'delete',revision:7,state:null})
 for(const input of [{action:'save',expectedRevision:0,state:blankState(),accountId:other},{action:'delete',expectedRevision:0,state:blankState()},{action:'save',expectedRevision:-1,state:blankState()},{action:'save',expectedRevision:0,state:{...blankState(),employee:'x'}},{action:'save',expectedRevision:2147483647,state:blankState()}])assert.throws(()=>parseStorageCommand(input,today),AppError)
 assert.deepEqual(storageView(owner,null,()=>{throw Error('unexpected decrypt')},today),{ownerId:owner,revision:0,state:blankState()})
 assert.deepEqual(storageView(owner,{revision:2,payload_ciphertext:null},()=>{throw Error('unexpected decrypt')},today),{ownerId:owner,revision:2,state:blankState()})
 assert.throws(()=>storageView(owner,{revision:1,payload_ciphertext:'bad'},()=>({version:2,waves:[],employee:'x'}),today),AppError)
})
test('HTTP authorization, exact account, no query parameters, feature hold, private headers',async()=>{
 let called=0,observed=[]
 const deps={getConfig:()=>({}),origin:()=>{},sameOrigin:req=>{if(req.headers.get('origin')!=='https://example.test')throw new AppError('ORIGIN_DENIED',403)},auth:()=>({verified:async()=>({id:owner}),apply:r=>r}),rate:async()=>{},repository:()=>({read:async actor=>{called++;observed.push(actor.id);return {ownerId:actor.id,revision:0,state:blankState()}},command:async(actor,input)=>{called++;observed.push(actor.id);const parsed=parseStorageCommand(input,today);return {ownerId:actor.id,revision:parsed.revision+1,state:parsed.state||blankState()}}}),enabled:()=>true}
 const handler=createWorkHistoryHandler(deps)
 const req=(method='GET',id=owner,body,origin='https://example.test',query='')=>new Request('https://example.test/api/app/business-effectiveness-private'+query,{method,headers:{'x-hh-account-id':id,'content-type':'application/json',origin},...(body?{body:JSON.stringify(body)}:{})})
 assert.equal((await createWorkHistoryHandler({...deps,enabled:()=>false})(req())).status,503)
 assert.equal((await handler(req('GET',other))).status,409)
 assert.equal((await handler(req('GET',owner,undefined,undefined,'?accountId='+other))).status,400)
 assert.equal((await handler(req('POST',owner,{action:'delete',expectedRevision:0},'https://evil.test'))).status,403)
 assert.equal(called,0)
 const read=await handler(req());assert.equal(read.status,200);assert.match(read.headers.get('cache-control'),/no-store/);assert.equal((await read.json()).ownerId,owner)
 const save=await handler(req('POST',owner,{action:'save',expectedRevision:0,state:blankState()}));assert.equal(save.status,200);assert.equal((await save.json()).revision,1)
 const invalid=await handler(req('POST',owner,{action:'save',expectedRevision:0,state:blankState(),accountId:other}));assert.equal(invalid.status,400)
 assert.ok(observed.every(x=>x===owner))
})
test('candidate SQL and server query contract are owner-scoped, forced RLS, no HR grant',()=>{
 const sql=readFileSync(new URL('../docs/assessments/business-effectiveness-storage-schema-candidate.sql',import.meta.url),'utf8')
 assert.match(sql,/force row level security/i);assert.match(sql,/account_id=\(select auth\.uid\(\)\)/g);assert.match(sql,/revoke all.+from public,anon,authenticated/i);assert.match(sql,/on delete cascade/i)
 assert.doesNotMatch(sql,/grant[^;]+to (?:authenticated|anon|public|hh_app_inbox)/i)
 const repo=readFileSync(new URL('../lib/app/professional-discovery-storage.js',import.meta.url),'utf8')
 assert.match(repo,/account_id=\$1 and revision=\$3/);assert.match(repo,/seal\(command\.state,context\(actor\),config\)/);assert.match(repo,/transaction/);assert.match(repo,/actor\.id/)
})
