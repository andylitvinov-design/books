import test from 'node:test'
import assert from 'node:assert/strict'
import {caesarVoiceTicket,readCaesarVoiceWindow} from '../lib/coaching/caesar-voice-window.mjs'
import {motionEncoder,motionFrame,createCaesarMotionSource} from '../lib/coaching/caesar-motion.mjs'

const now=1800000000000,key=Buffer.alloc(32,21)
const account='00000000-1111-4222-8333-444444444444'
const operationId='00000000-1111-4222-8333-444444444445'
const protocolId='00000000-1111-4222-8333-444444444446'
const base={key,account,selection:{personaId:'caesar'},binding:{operationId,protocolId,reservedSeconds:1290,expiresAtMs:now+1290000},
 remainingMs:1200000,enabled:true,now}

test('server tickets follow the admitted voice lease and exclude setup, other actors and other personas',async()=>{
 for(const override of [{enabled:false},{enabled:undefined},{key:null},{selection:{personaId:'mira'}},{remainingMs:1291000},{remainingMs:0},{account:'invalid'}])
  assert.equal(caesarVoiceTicket({...base,...override}),null)
 let reads=0
 for(const seconds of [180,300,480,600,1200]){
  const ticket=caesarVoiceTicket({...base,remainingMs:seconds*1000})
  const deadline=now+seconds*1000
  const db={query:async (sql,params)=>{
   reads++
   assert.match(sql,/verified_seconds is null/)
   assert.match(sql,/coaching_free_allowance_leases/)
   assert.deepEqual(params,[account,operationId,protocolId,deadline])
   return {rows:[{remaining:seconds-2}]}
  }}
  assert.deepEqual(await readCaesarVoiceWindow(db,key,account,ticket,now+2000),{seconds:seconds-2,operation:operationId,deadline})
  assert.equal(await readCaesarVoiceWindow({query:async()=>({rows:[]})},key,account,ticket,now),null)
  for(const bad of [ticket+'.x',ticket.replace(operationId,protocolId),ticket.replace(protocolId,account),ticket.replace(String(deadline),String(deadline+1000)),null,''])
   assert.equal(await readCaesarVoiceWindow(db,key,account,bad,now),null)
  assert.equal(await readCaesarVoiceWindow(db,key,protocolId,ticket,now),null)
  assert.equal(await readCaesarVoiceWindow(db,key,account,ticket,deadline),null)
  assert.equal(await readCaesarVoiceWindow(db,Buffer.alloc(32),account,ticket,now),null)
 }
 assert.equal(reads,5)
})

test('timing mode emits only four fixed mouth signals and drops partial frames on interruption',()=>{
 const events=[],e=motionEncoder(code=>events.push(code))
 const samples=v=>new Uint8Array(new Int16Array(1280).fill(v).buffer)
 e.push(samples(1000).slice(0,180));e.reset()
 for(const v of [0,1100,-1100,24000,-24000]){
  const data=samples(v)
  for(let i=0;i<data.length;i+=640)e.push(data.subarray(i,i+640))
 }
 assert.deepEqual(events,['M0','M1','M1','M1','M1'])
 for(const hz of [340,800,2100]){
  const pcm=Int16Array.from({length:1280},(_,i)=>Math.round(6000*Math.sin(2*Math.PI*i*hz/16000)))
  e.push(new Uint8Array(pcm.buffer))
 }
 assert.deepEqual(events.slice(-3),['M1','M2','M3'])
 assert.equal(motionFrame('M0').some(Boolean),false)
 assert.notDeepEqual(motionFrame('M1'),motionFrame('M2'))
 assert.throws(()=>motionFrame('DATA'))
 for(const code of events)assert.equal(motionFrame(code).length,2560)
 assert.throws(()=>e.push(new Uint8Array(7)))
})

test('the motion subscriber is bound to one current voice run and releases the layer on teardown',()=>{
 let active=true,stopped=0
 const source=createCaesarMotionSource('test',()=>active)
 const layer={stop:()=>{stopped++}}
 assert.equal(typeof source.bind(layer),'function')
 assert.equal(source.bind(layer),null)
 active=false
 source.close()
 assert.equal(stopped,1)
 assert.equal(source.bind(layer),null)
})
