import test from 'node:test'
import assert from 'node:assert/strict'
import {startParkedMeditationDrain} from '../lib/coaching/coach-parked-meditation-drain.mjs'
import {selectCoachIosMeditationPlayback} from '../lib/personal-coaching/coach-ios-live-duplex.mjs'
function fixture(overrides={}){
 let at=100000,stop=0,suspend=0,restore=0,selected=0
 const events=new Map(),results=[],timers=new Map()
 const context={state:'running',addEventListener:(n,f)=>events.set(n,f),removeEventListener:n=>events.delete(n),suspend(){suspend++;this.state='suspended';return Promise.resolve()}}
 const player={playing:true,bufferedSamples:48000,stop(){stop++;this.playing=false}}
 const args={context,player,expiresAtMs:170000,selectPlayback:()=>{selected++;return true},restoreRoute:()=>restore++,onResult:v=>results.push(v),now:()=>at,schedule:(f,ms)=>{timers.set(1,{f,ms});return 1},cancel:id=>timers.delete(id),...overrides}
 return {args,context,player,events,results,timers,advance:n=>at+=n,counts:()=>({stop,suspend,restore,selected})}
}
test('drain never generates PCM or resumes a hidden context and retires only on exhaustion',()=>{
 const f=fixture(),d=startParkedMeditationDrain(f.args)
 assert.ok(d?.isActive())
 assert.equal(f.counts().stop,0)
 f.player.playing=false
 assert.equal(d.finish(true),true)
 assert.deepEqual(f.results,[true]);assert.equal(d.finish(true),false)
 assert.deepEqual(f.counts(),{stop:1,suspend:1,restore:1,selected:1})
 assert.equal(f.events.size,0);assert.equal(f.timers.size,0)
})
test('hardware interruption or manual resume keeps the cue for replay',()=>{
 const f=fixture(),d=startParkedMeditationDrain(f.args)
 f.context.state='interrupted';f.events.get('statechange')()
 assert.deepEqual(f.results,[false]);assert.equal(d.isActive(),false)
 const g=fixture(),e=startParkedMeditationDrain(g.args);e.finish(false)
 assert.deepEqual(g.results,[false])
})
test('unsupported route, invalid duration, expiry and unexhausted queue cannot claim delivery',()=>{
 for(const patch of [{selectPlayback:()=>false},{expiresAtMs:103999}]){
  const f=fixture(patch);assert.equal(startParkedMeditationDrain(f.args),null)
  assert.deepEqual(f.results,[])
 }
 const f=fixture(),d=startParkedMeditationDrain(f.args);d.finish(true)
 assert.deepEqual(f.results,[false])
 const g=fixture(),e=startParkedMeditationDrain(g.args);g.advance(70001);g.player.playing=false;e.finish(true)
 assert.deepEqual(g.results,[false])
 const h=fixture(),j=startParkedMeditationDrain(h.args);h.timers.get(1).f()
 assert.deepEqual(h.results,[false]);assert.equal(j.isActive(),false)
})
test('iPhone Chrome/Safari playback route is capability-gated and does not alter unrelated browsers',()=>{
 const audioSession={type:'play-and-record'}
 for(const suffix of ['Version/27.2 Safari/605.1.15','CriOS/144.0']){
  audioSession.type='play-and-record'
  assert.equal(selectCoachIosMeditationPlayback({userAgent:'iPhone AppleWebKit/605.1.15 '+suffix,audioSession}),true)
  assert.equal(audioSession.type,'playback')
 }
 audioSession.type='auto'
 assert.equal(selectCoachIosMeditationPlayback({userAgent:'Android AppleWebKit/537.36 Chrome/144.0',audioSession}),false)
 assert.equal(audioSession.type,'auto')
 assert.equal(selectCoachIosMeditationPlayback({userAgent:'iPhone AppleWebKit/605.1.15'}),false)
})
