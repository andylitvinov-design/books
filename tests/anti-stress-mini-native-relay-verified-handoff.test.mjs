import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {attachAntiStressNative} from '../lib/coaching/anti-stress-free-native.mjs'

test('native relay distinguishes explicit hangup from interrupted transport',async()=>{
 for(const mode of ['explicit-clean','explicit-abnormal','disconnect','provider-close','timeout','explicit-before-audio']){
  const socket=new EventEmitter(),client=new EventEmitter(),receipts=[],packets=[],timers=new Map()
  let time=100000,nextTimer=0,closeRequests=0
  client.readyState=1
  client.send=s=>packets.push(JSON.parse(s))
  client.close=()=>{client.readyState=3}
  socket.close=()=>{closeRequests++}
  const owner='fixture-owner'
  const controller=attachAntiStressNative(client,{owner,deadlineAt:time+192000,now:()=>time,uuid:()=>owner,
   schedule:fn=>{timers.set(++nextTimer,fn);return nextTimer},cancel:id=>timers.delete(id),
   verifyProject:async()=>({model:'gemini-3.1-flash-live-preview',apiKey:'fixture'}),
   reserve:async()=>({startedAtMs:time,admissionExpiresAtMs:time+30000,expiresAtMs:time+192000,reservedSeconds:180}),
   settle:async(_binding,receipt)=>{receipts.push(receipt);return receipt!==null},
   attempt:async()=>{},delivered:async()=>{},
   openProvider:()=>({socket,send:()=>{},close:()=>socket.emit('close',1006)})
  })
  client.emit('message',JSON.stringify({type:'hh_anti_stress_native_enter',accountId:owner,personaId:'mira',locale:'en',courseSessionId:'anti_stress_mini',adult:true,nonpersonalOnly:true,voiceConsent:true}))
  await controller.settled()
  socket.emit('open')
  socket.emit('message',JSON.stringify({setupComplete:{}}))
  await controller.settled()
  if(mode!=='explicit-before-audio')client.emit('message',JSON.stringify({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:Buffer.alloc(320).toString('base64')}}}))
  time+=500
  if(mode==='disconnect')client.emit('close')
  else if(mode==='provider-close')socket.emit('close',1000)
  else client.emit('message',JSON.stringify({type:'hh_anti_stress_native_stop'}))
  if(mode!=='provider-close'){
   assert.equal(closeRequests,1,mode)
   assert.equal(receipts.length,0,mode)
   client.emit('message',JSON.stringify({type:'hh_anti_stress_native_stop'}))
   if(mode==='timeout'){for(const fn of [...timers.values()])fn()}
   else socket.emit('close',mode==='explicit-abnormal'?1006:1000)
  }
  await Promise.resolve()
  await Promise.resolve()
  const intentional=mode==='explicit-clean'||mode==='explicit-before-audio'
  assert.deepEqual(receipts,[intentional?{elapsedMs:mode==='explicit-before-audio'?0:500,observedEndMs:100500}:null],mode)
  assert.equal(packets.at(-1).verified,intentional,mode)
  socket.emit('close',1000)
  assert.equal(receipts.length,1,mode)
 }
})
