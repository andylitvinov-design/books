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
 assert.deepEqual([listening.width,listening.height],[1080,1080])
 const mp4=asset(listening.src),poster=asset(listening.poster)
 const sha=b=>createHash('sha256').update(b).digest('hex')
 assert.equal(sha(mp4),'628566bff36f057258862293973458617b8afec25c1b52621461ea4c1573804c')
 assert.equal(sha(poster),'d7eced62f03df04b83d58f06353fe109fc7363d9f71b922b891daa1ebddf0146')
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
test('phase-specific media remains behind camera locks, uses wrap notification and CSS-only framing',()=>{
 const host=read('components/my-coach-motion-media.jsx'),player=read('components/coach-presentation-layers.jsx'),css=read('components/my-coach-motion-media.module.css')
 assert.match(host,/wantsListening=carmenSession&&carmenFrameSizing&&state==='listening'/)
 assert.match(host,/if\(!carmenSession\|\|!videoReady\)setCarmenListening\(wantsListening\)/)
 assert.match(host,/onPresenceLoop=\{carmenSession\?finishPresenceCycle:undefined\}/)
 assert.match(host,/if\(!cameraGroup&&sessionPortrait\?\.id==='carmen-listening'\)return sessionPortrait/)
 assert.match(host,/key=\{personaId\+':reserve:'\+sessionReserve.id\}/)
 assert.match(player,/visibleRef.current==='presence'&&!video.seeking&&!video.paused/)
 assert.match(player,/coachPresenceLoopWrapped\(previous.time,video.currentTime,video.duration\)/)
 assert.match(css,/data-coach-motion-clip='carmen-listening'[^\n]+\{container-type:size\}/)
 assert.match(css,/min\(100cqw,75cqh\)/)
 assert.match(read('components/my-coach-greeting-gate.module.css'),/max\(100cqw,75cqh\)/)
})
