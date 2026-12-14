import test from 'node:test'
import assert from 'node:assert/strict'
import {acquaintanceFreePilotAvailabilityHandler} from '../lib/app/acquaintance-free-pilot-route.mjs'
const build=({account='actor',staff=true,enabled=true,region='CA',header='actor'}={})=>{
 const handler=acquaintanceFreePilotAvailabilityHandler({
  getConfig:()=>({}),auth:()=>({verified:async()=>({id:account}),apply:r=>r}),
  owner:()=>staff,enabled:()=>enabled,country:()=>region,
  readiness:()=>({available:true,model:'gemini-3.1-flash-live-preview',reason:'configured_pending_server_proof'}),
  json:(body,init)=>({body,...init})
 })
 return handler({headers:{get:()=>header}})
}
test('only authorized enabled regional training is discoverable',async()=>{
 assert.deepEqual((await build()).body,{available:true,model:'gemini-3.1-flash-live-preview',reason:'configured_pending_server_proof'})
 for(const options of [{staff:false},{enabled:false},{region:'DE'}]){
  assert.deepEqual((await build(options)).body,{available:false,model:null,reason:'training_unavailable'})
 }
 const denied=await build({header:'other'})
 assert.equal(denied.status,409)
 assert.equal(denied.body.error,'ACCOUNT_CHANGED')
 assert.match((await build()).headers['Cache-Control'],/private, no-store/)
})

test('structural configuration is required even after owner rollout and region checks pass',async()=>{
 const config={},actor={id:'actor'},request={headers:{get:()=>actor.id}},calls=[]
 const create=readiness=>acquaintanceFreePilotAvailabilityHandler({
  getConfig:()=>config,auth:()=>({verified:async()=>actor,apply:r=>r}),
  owner:()=>true,enabled:()=>true,country:()=> 'CA',readiness,json:(body,init)=>({body,...init}),
 })
 const missing=await create(undefined)(request)
 assert.deepEqual(missing.body,{available:false,model:null,reason:'training_unavailable'})
 const blocked=await create((actualRequest,actualConfig,actualActor)=>{
  calls.push('readiness');assert.equal(actualRequest,request);assert.equal(actualConfig,config);assert.equal(actualActor,actor)
  return {available:false,model:null,reason:'project_reader_unavailable'}
 })(request)
 assert.deepEqual(calls,['readiness'])
 assert.deepEqual(blocked.body,{available:false,model:null,reason:'project_reader_unavailable'})
 assert.match(blocked.headers['Cache-Control'],/private, no-store/)
})
test('identity is rechecked after async authentication before evaluating training readiness',async()=>{
 const calls=[]
 let resolveActor
 const handler=acquaintanceFreePilotAvailabilityHandler({
  getConfig:()=>({}),auth:()=>({verified:()=>new Promise(resolve=>{resolveActor=resolve}),apply:r=>r}),
  owner:()=>{calls.push('owner');return true},enabled:()=>true,country:()=> 'CA',
  readiness:()=>{calls.push('readiness');return {available:true,model:'gemini-3.1-flash-live-preview',reason:'configured_pending_server_proof'}},
  json:(body,init)=>({body,...init}),
 })
 const response=handler({headers:{get:()=> 'previous-owner'}})
 resolveActor({id:'current-owner'})
 const denied=await response
 assert.equal(denied.status,409)
 assert.equal(denied.body.error,'ACCOUNT_CHANGED')
 assert.deepEqual(calls,[])
})
