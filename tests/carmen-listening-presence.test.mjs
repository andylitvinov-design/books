import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {coachSessionPortrait,coachGreetingLoop,coachPresenceLoopWrapped} from '../lib/coaching/coach-greeting-loops.mjs'
import {coachPresentationMetadataMatches} from '../lib/coaching/coach-reaction-v4-registry.mjs'
const root=new URL('../',import.meta.url)
const read=p=>readFileSync(new URL(p,root),'utf8')
const asset=p=>readFileSync(new URL('public'+p,root))
test('Carmen has an immutable own, native silent listening clip; greeting and other phases unchanged',()=>{
 const listening=coachSessionPortrait('carmen','session','listening')
 assert.equal(listening.id,'carmen-listening')
 assert.equal(listening.duration,243/24)
 assert.deepEqual([listening.width,listening.height],[630,840])
 const mp4=asset(listening.src),poster=asset(listening.poster)
 const sha=b=>createHash('sha256').update(b).digest('hex')
 assert.equal(sha(mp4),'1ec6ffe273bfdbce9d29e75bccad7329ca3e6de89f92d4e4eb8083bebec9b1ca')
 assert.equal(sha(poster),'41a80b8533a970227a079603f649901e4a9cb905e1dcc77cee4b49864e90b482')
 const moov=mp4.indexOf('moov'),mdat=mp4.indexOf('mdat'),header=mp4.subarray(moov,mdat)
 assert.ok(moov>0&&moov<mdat&&header.includes('avc1')&&header.includes('vide')&&!header.includes('soun'))
 const movie=header.indexOf('mvhd'),track=header.indexOf('tkhd')
 assert.ok(movie>0&&header[movie+4]===0&&track>0&&header[track+4]===0)
 assert.ok(coachPresentationMetadataMatches(listening,{duration:header.readUInt32BE(movie+20)/header.readUInt32BE(movie+16),videoWidth:header.readUInt32BE(track+80)/65536,videoHeight:header.readUInt32BE(track+84)/65536}))
 for(const phase of ['idle','speaking','greeting','thinking'])assert.equal(coachSessionPortrait('carmen','session',phase),coachGreetingLoop('carmen','greeting'))
 for(const context of ['card','hero','greeting','avatar'])assert.equal(coachSessionPortrait('carmen',context,'listening'),null)
 for(const id of ['dion','cleopatra'])assert.equal(coachSessionPortrait(id,'session','listening'),coachGreetingLoop(id,'greeting'))
 assert.equal(coachSessionPortrait('diana','session','listening'),null)
})
test('only an actual wrap at the shared anchor is eligible for a phase handoff',()=>{
 assert.equal(coachPresenceLoopWrapped(5.10,.12,124/24),true)
 assert.equal(coachPresenceLoopWrapped(10.02,.19,243/24),true)
 for(const [previous,current,duration] of [[2.3,.1,5.17],[5.1,1.2,5.17],[5.1,5.15,5.17],[5.2,-.1,5.17],[NaN,.1,5.17]])assert.equal(coachPresenceLoopWrapped(previous,current,duration),false)
})
test('Carmen uses a stable two-layer stage only for an admitted unlocked reserve',()=>{
 const host=read('components/my-coach-motion-media.jsx'),stage=read('components/carmen-session-presence.jsx'),css=read('components/my-coach-motion-media.module.css')
 assert.ok(host.includes('reserveActive&&carmenSession&&!cameraGroup&&sessionReserve===sessionPortrait'))
 assert.ok(host.includes("key={personaId+':presence-pair'}"))
 assert.ok(host.includes("enabled={shouldPlay&&inViewport}"))
 assert.ok(stage.includes('requestVideoFrameCallback'))
 assert.ok(stage.includes('coachPresentationMetadataMatches'))
 assert.ok(stage.includes('pause(outgoing)'))
 assert.ok(stage.includes('muted loop playsInline'))
 assert.ok(css.includes("data-carmen-outgoing='true'"))
 assert.ok(!css.includes("data-coach-motion-clip='carmen-listening'"))
})
