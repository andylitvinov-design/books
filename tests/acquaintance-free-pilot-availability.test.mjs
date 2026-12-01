import test from 'node:test'
import assert from 'node:assert/strict'
import {acquaintanceFreePilotAvailabilityHandler} from '../lib/app/acquaintance-free-pilot-route.mjs'
const build=({account='actor',staff=true,enabled=true,region='CA',header='actor'}={})=>{
 const handler=acquaintanceFreePilotAvailabilityHandler({
  getConfig:()=>({}),auth:()=>({verified:async()=>({id:account}),apply:r=>r}),
  owner:()=>staff,enabled:()=>enabled,country:()=>region,json:(body,init)=>({body,...init})
 })
 return handler({headers:{get:()=>header}})
}
test('only authorized enabled regional training is discoverable',async()=>{
 assert.deepEqual((await build()).body,{available:true})
 for(const options of [{staff:false},{enabled:false},{region:'DE'}]){
  assert.deepEqual((await build(options)).body,{available:false})
 }
 const denied=await build({header:'other'})
 assert.equal(denied.status,409)
 assert.equal(denied.body.error,'ACCOUNT_CHANGED')
 assert.match((await build()).headers['Cache-Control'],/private, no-store/)
})
