import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ordinaryIdleParkedTurn,discardOrdinaryIdleParkedFrame} from '../lib/coaching/ordinary-parked-turn.mjs'
import {waitForParkedProviderTurn} from '../lib/coaching/native-parked-turn.mjs'
const idle=()=>({ready:true,introSent:true,socket:{readyState:1},lastAssistantTurnFinished:true,pausedPhase:'listening',paused:true})
test('only a clean already-completed idle conversation is fenced; real pending and retained replies remain',()=>{
 const r=idle();assert.deepEqual(ordinaryIdleParkedTurn(r),{socket:r.socket,pending:false,terminalObserved:true})
 for(const patch of [{ready:false},{introSent:false},{lastAssistantTurnFinished:false},{pausedPhase:'thinking'},{humanTurnPending:true},{speaking:true},{player:{playing:true}},{pendingAudio:['fixture']},{awaitingBargeReply:true},{postBarge:true},{modelTurnComplete:true},{inputEvidence:{}},{inputText:'fixture'},{interimInput:'fixture'},{bargeDetector:{userActive:true}},{socket:{readyState:2}}])assert.equal(ordinaryIdleParkedTurn({...r,...patch}),null)
})
test('idle parked packets retain only a boolean, not the old audio or transcript',async()=>{
 const r=idle();r.idleParkedTurn=ordinaryIdleParkedTurn(r)
 assert.equal(discardOrdinaryIdleParkedFrame(r,{output:'synthetic stale caption',audio:['fixture']}),true)
 assert.equal(r.idleParkedTurn.pending,true)
 assert.deepEqual(Object.keys(r.idleParkedTurn).sort(),['pending','socket','terminalObserved'])
 let now=0,steps=0
 assert.equal(await waitForParkedProviderTurn(r.idleParkedTurn,{current:()=>true,socket:()=>r.socket,now:()=>now,sleep:async n=>{steps++;now+=n;if(steps===2)discardOrdinaryIdleParkedFrame(r,{turnComplete:true})}}),true)
 assert.equal(now,80)
 assert.equal(r.idleParkedTurn.pending,false)
 assert.equal(await waitForParkedProviderTurn(r.idleParkedTurn,{current:()=>true,socket:()=>r.socket,now:()=>now,sleep:async()=>{throw Error('must not wait on clean resume')}}),true)
 r.paused=false
 assert.equal(discardOrdinaryIdleParkedFrame(r,{audio:['fresh']}),false)
 r.paused=true;r.socket={readyState:1}
 assert.equal(discardOrdinaryIdleParkedFrame(r,{output:'new socket'}),false)
})
test('idle parked missing boundary stays bounded, never overlaps or keeps a response',async()=>{
 const r=idle();r.idleParkedTurn=ordinaryIdleParkedTurn(r)
 discardOrdinaryIdleParkedFrame(r,{audio:['fixture']})
 let now=0
 assert.equal(await waitForParkedProviderTurn(r.idleParkedTurn,{current:()=>true,socket:()=>r.socket,now:()=>now,sleep:async n=>{now+=n}}),false)
 assert.equal(now,1200)
})
test('actual direct audio callback fences old output before reducers but still processes goAway and resumption metadata',()=>{
 const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const handler=source.slice(source.indexOf('  function handleAudio(r,packet){'),source.indexOf('  function capture(r,chunk){'))
 const r=idle();r.idleParkedTurn=ordinaryIdleParkedTurn(r)
 Object.defineProperty(r,'inputEvidence',{get(){throw Error('stale input reached reducer')}})
 const process=new Function('readGeminiLiveServerMessage','discardOrdinaryIdleParkedFrame',handler+';return handleAudio')(x=>x,discardOrdinaryIdleParkedFrame)
 process(r,{resumable:true,resumeHandle:'fixture',goAway:true,output:'stale',audio:['fixture']})
 assert.equal(r.resumeHandle,'fixture');assert.equal(r.reconnectSoon,true);assert.equal(r.idleParkedTurn.pending,true)
 process(r,{resumable:null,turnComplete:true});assert.equal(r.idleParkedTurn.pending,false)
 assert.match(source,/r\.idleParkedTurn=ordinaryIdleParkedTurn\(r\)/)
 assert.match(source,/if\(!await waitForParkedProviderTurn\(r\.idleParkedTurn,\{current,socket:\(\)=>r\.socket\}\)\)throw Error\('PAUSED_IDLE_TURN_PENDING'\)/)
 assert.ok(source.indexOf('r.idleParkedTurn=null')<source.indexOf('r.parkedWelcomePending=r.introSent===true'))
 assert.match(source,/error\?\.message==='PAUSED_IDLE_TURN_PENDING'\?t\.resumeRetry:t\.micResumeFailed/)
})


test('late caption from already completed ordinary turn cannot re-arm the parked drain',async()=>{
 const r=idle();r.idleParkedTurn=ordinaryIdleParkedTurn(r)
 discardOrdinaryIdleParkedFrame(r,{output:'caption from pre-pause completed turn'})
 assert.equal(r.idleParkedTurn.pending,false)
 discardOrdinaryIdleParkedFrame(r,{audio:['fixture']})
 discardOrdinaryIdleParkedFrame(r,{turnComplete:true})
 discardOrdinaryIdleParkedFrame(r,{output:'late final caption'})
 assert.equal(r.idleParkedTurn.pending,false)
 assert.equal(await waitForParkedProviderTurn(r.idleParkedTurn,{current:()=>true,socket:()=>r.socket,sleep:async()=>assert.fail('terminal caption must not delay resume')}),true)
 discardOrdinaryIdleParkedFrame(r,{audio:['new media']})
 assert.equal(r.idleParkedTurn.pending,true)
 discardOrdinaryIdleParkedFrame(r,{interrupted:true})
 assert.equal(r.idleParkedTurn.pending,false)
})

test('empty PCM placeholder after terminal cannot re-arm ordinary parked playback',async()=>{
 const r=idle();r.idleParkedTurn=ordinaryIdleParkedTurn(r)
 discardOrdinaryIdleParkedFrame(r,{audio:['']})
 assert.equal(r.idleParkedTurn.pending,false)
 assert.equal(await waitForParkedProviderTurn(r.idleParkedTurn,{current:()=>true,socket:()=>r.socket,sleep:async()=>assert.fail('empty media must not delay resume')}),true)
 discardOrdinaryIdleParkedFrame(r,{audio:['','actual PCM']})
 assert.equal(r.idleParkedTurn.pending,true)
})
