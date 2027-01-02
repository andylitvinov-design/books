import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const src=readFileSync(new URL('../components/coach-presentation-layers.jsx',import.meta.url),'utf8')
const a=src.indexOf('  useEffect(()=>{\n    const videos='),b=src.indexOf('  function valid(',a)
assert.ok(a>=0&&b>a)
const effect=src.slice(a,b)
function target(){
 const listeners=new Map()
 return {listeners,addEventListener(k,v){listeners.set(k,v)},removeEventListener(k,v){if(listeners.get(k)===v)listeners.delete(k)},fire(k){listeners.get(k)?.()}}
}
function fixture({publicHero=false,opening=null,enabled=true}={}){
 const document={...target(),visibilityState:'visible'},window=target()
 let plays=0,pauses=0,cleanup,failures=0
 const video={...target(),paused:true,readyState:4,seeking:false,ended:false,currentTime:2.35,play(){plays++;this.paused=false;return Promise.resolve()},pause(){pauses++;this.paused=true}}
 const context={document,window,presenceRef:{current:video},returnRef:{current:null},openingRef:{current:null},active:{src:'/own.mp4'},currentSource:'/own.mp4',role:'presence',failed:{},fail(){failures++},playbackEpoch:{current:0},activeRoleRef:{current:null},progressRef:{current:null},visibleRef:{current:'presence'},returnStarted:{current:false},enabled,renderLayers:true,watchdog:false,publicGreeting:false,publicHero,opening,returnClip:null,onOpeningDone(){},onReturnDone(){},coachVideoSourceMatches:()=>true,presenceRetryGeneration:0,metadataMatches:()=>true,COACH_VIDEO_STARTUP_MS:5000,useEffect(fn){cleanup=fn()}}
 runInNewContext(effect,context)
 return {video,document,window,read:()=>({plays,pauses,failures}),close:()=>cleanup?.()}
}
test('Carmen, Cleopatra and Dion reserve-loop uses its own frame across visibility changes',()=>{
 for(const id of ['carmen','cleopatra','dion']){
  const f=fixture();assert.equal(f.read().plays,1,id)
  f.document.visibilityState='hidden';f.document.fire('visibilitychange')
  assert.equal(f.video.paused,true,id)
  f.window.fire('pointerdown');f.video.fire('canplay');assert.equal(f.read().plays,1)
  f.document.visibilityState='visible';f.document.fire('visibilitychange')
  assert.equal(f.read().plays,2);assert.equal(f.video.currentTime,2.35)
  f.window.fire('pageshow');assert.equal(f.read().plays,2,'no restart while playing')
  f.video.paused=true;f.window.fire('pageshow');assert.equal(f.read().plays,3)
  f.close();assert.equal(f.document.listeners.size,0);assert.equal(f.window.listeners.size,0)
  f.document.fire('visibilitychange');assert.equal(f.read().plays,3)
 }
})
test('public hero and established multi-layer greetings retain existing playback behavior',()=>{
 for(const props of [{publicHero:true},{opening:{src:'/opening.mp4'}}]){
  const f=fixture(props)
  assert.equal(f.document.listeners.size,0);assert.equal(f.window.listeners.has('pageshow'),false)
  assert.equal(f.read().plays,1);f.close()
 }
})
test('a disabled portrait never registers recovery or starts video',()=>{
 const f=fixture({enabled:false});assert.equal(f.read().plays,0);assert.equal(f.window.listeners.size,0);assert.equal(f.document.listeners.size,0);f.close()
})
