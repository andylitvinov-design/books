import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NativeCoachInputGate} from '../lib/coaching/native-coach-input-gate.mjs'
import {parkNativeProviderTurn,observeParkedProviderTurn as observeParsed,waitForParkedProviderTurn} from '../lib/coaching/native-parked-turn.mjs'
import {readGeminiLiveServerMessage} from '../lib/coaching/gemini-live-transport.mjs'
const observeParkedProviderTurn=(fence,socket,content)=>observeParsed(fence,socket,readGeminiLiveServerMessage(JSON.stringify({serverContent:content})),Boolean(content?.modelTurn))
const partial={audio:['pcm'],output:'old speech',turnComplete:false,interrupted:false}
const staleContent={modelTurn:{parts:[{inlineData:{data:'old-pcm'}}]},outputTranscription:{text:'old speech'}}
const terminal={turnComplete:true}
const fresh={audio:['fresh'],output:'continuation',turnComplete:false,interrupted:false}
test('baseline reproduces stale parked partial poisoning first resumed cue and 8s discard',()=>{
 const gate=new NativeCoachInputGate({tailMs:0})
 gate.resetTransport(100)
 assert.equal(gate.rejectUnsolicited(partial),true)
 assert.equal(gate.unsolicited,true)
 gate.beginCoachTurn(gate.replyProgressAt+1000)
 assert.equal(gate.rejectUnsolicited(fresh),true)
 assert.equal(gate.canSend(gate.replyProgressAt+1001),false)
 assert.equal(gate.stalledReply(gate.replyProgressAt+8001),'discard')
})
test('parked partial remains outside gate, terminal restores immediately, fresh PCM accepted',async()=>{
 const gate=new NativeCoachInputGate({tailMs:0}),socket={readyState:1}
 gate.beginCoachTurn(100)
 const fence=parkNativeProviderTurn(null,socket,gate)
 gate.resetTransport(100)
 assert.equal(fence.pending,true)
 observeParkedProviderTurn(fence,socket,staleContent)
 let clock=0
 const ready=await waitForParkedProviderTurn(fence,{current:()=>true,socket:()=>socket,now:()=>clock,sleep:async ms=>{clock+=ms;observeParkedProviderTurn(fence,socket,terminal)}})
 assert.equal(clock,40);assert.equal(ready,true)
 assert.equal(gate.unsolicited,false);assert.equal(gate.coachPending,false)
 gate.beginCoachTurn(200)
 assert.equal(gate.rejectUnsolicited(fresh),false)
 assert.deepEqual(Object.keys(fence),['socket','pending','terminalObserved'])
})
test('clean park and closed/changed socket add no delay; stale socket cannot clear current fence',async()=>{
 const gate=new NativeCoachInputGate(),socket={readyState:1},other={readyState:1}
 const fence=parkNativeProviderTurn(null,socket,gate)
 const wait=()=>waitForParkedProviderTurn(fence,{current:()=>true,socket:()=>socket,now:()=>0,sleep:async()=>assert.fail('should not sleep')})
 assert.equal(await wait(),true)
 observeParkedProviderTurn(fence,socket,staleContent)
 observeParkedProviderTurn(fence,other,terminal)
 assert.equal(fence.pending,true)
 assert.equal(await waitForParkedProviderTurn(fence,{current:()=>true,socket:()=>other,sleep:async()=>assert.fail('should not sleep')}),true)
 socket.readyState=3
 assert.equal(await wait(),true)
})
test('unsettled old turn times out paused; retry preserves pending and exact socket',async()=>{
 const gate=new NativeCoachInputGate(),socket={readyState:1}
 const fence=parkNativeProviderTurn(null,socket,gate)
 observeParkedProviderTurn(fence,socket,staleContent)
 let clock=0
 assert.equal(await waitForParkedProviderTurn(fence,{current:()=>true,socket:()=>socket,now:()=>clock,sleep:async ms=>{clock+=ms}}),false)
 assert.equal(clock,1200);assert.equal(fence.pending,true)
 assert.equal(parkNativeProviderTurn(fence,socket,gate),fence)
 observeParkedProviderTurn(fence,socket,{interrupted:true})
 assert.equal(fence.pending,false)
})
test('final-caption wait had already received provider boundary; does not block the restored transport',()=>{
 const gate=new NativeCoachInputGate(),socket={readyState:1}
 gate.userSpeech=true;gate.coachPending=true;gate.pendingInputCompletion=100
 const fence=parkNativeProviderTurn(null,socket,gate)
 assert.equal(fence.pending,false)
 observeParkedProviderTurn(fence,socket,{outputTranscription:{text:'late final caption'}})
 assert.equal(fence.pending,false)
})
test('generation change during drain stops the resume, no delayed cross-generation capture',async()=>{
 const gate=new NativeCoachInputGate(),socket={readyState:1}
 const fence=parkNativeProviderTurn(null,socket,gate)
 observeParkedProviderTurn(fence,socket,staleContent)
 let current=true
 assert.equal(await waitForParkedProviderTurn(fence,{current:()=>current,socket:()=>socket,sleep:async()=>{current=false}}),false)
})
test('host orders old packet fence before live reducers and waits before microphone attachment',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const message=source.slice(source.indexOf('  socket.onmessage=e=>'),source.indexOf('  const finishSocketFailure'))
 assert.ok(message.indexOf('updateNativeResumeCheckpoint(r,packet)')<message.indexOf('if(r.parked){observeParkedProviderTurn'))
 assert.ok(message.indexOf('if(r.parked){observeParkedProviderTurn')<message.indexOf('r.inputGate.rejectUnsolicited'))
 const resume=source.slice(source.indexOf(' async function resumeParked('),source.indexOf(' function review',source.indexOf(' async function resumeParked(')))
 assert.ok(resume.indexOf('waitForParkedProviderTurn')<resume.indexOf('r.source.connect(r.node)'))
 assert.ok(resume.indexOf('r.source.connect(r.node)')<resume.indexOf('r.parked=false'))
})


test('late output-only caption after observed terminal cannot recreate a pending native turn',async()=>{
 const gate=new NativeCoachInputGate(),socket={readyState:1}
 gate.beginCoachTurn(10)
 const fence=parkNativeProviderTurn(null,socket,gate)
 observeParkedProviderTurn(fence,socket,staleContent)
 observeParkedProviderTurn(fence,socket,terminal)
 observeParkedProviderTurn(fence,socket,{outputTranscription:{text:'late final transcript',finished:true}})
 assert.equal(fence.pending,false)
 assert.equal(await waitForParkedProviderTurn(fence,{current:()=>true,socket:()=>socket,sleep:async()=>assert.fail('terminal caption must not delay resume')}),true)
 // Actual media after the completed boundary must still drain.
 observeParkedProviderTurn(fence,socket,staleContent)
 assert.equal(fence.pending,true)
 observeParkedProviderTurn(fence,socket,{outputTranscription:{text:'next caption'}})
 assert.equal(fence.pending,true)
 observeParkedProviderTurn(fence,socket,terminal)
 assert.equal(fence.pending,false)
})

test('empty or non-audio model-turn metadata after terminal cannot block returning to the microphone',async()=>{
 const socket={readyState:1},gate=new NativeCoachInputGate()
 const fence=parkNativeProviderTurn(null,socket,gate)
 observeParkedProviderTurn(fence,socket,{turnComplete:true})
 for(const modelTurn of [{},{parts:[]},{parts:[{text:'fixture'}]},{parts:[{inlineData:{data:'',mimeType:'audio/pcm'}}]},{parts:[{inlineData:{data:'fixture',mimeType:'image/png'}}]}]){
  observeParkedProviderTurn(fence,socket,{modelTurn})
  assert.equal(fence.pending,false)
 }
 assert.equal(await waitForParkedProviderTurn(fence,{current:()=>true,socket:()=>socket,sleep:async()=>assert.fail('non-audio metadata must not delay resume')}),true)
 observeParkedProviderTurn(fence,socket,{modelTurn:{parts:[{inlineData:{data:'fixture',mimeType:'audio/pcm;rate=24000'}}]}})
 assert.equal(fence.pending,true)
 observeParkedProviderTurn(fence,socket,{turnComplete:true})
 assert.equal(fence.pending,false)
})
