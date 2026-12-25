import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
const start=source.indexOf('  useEffect(()=>{\n    if(!isModuleMotion&&(presentationActive||sessionContext))return')
const effect=source.slice(start,source.indexOf('  const finishPresentationOpening=',start))
function fixture(name,{shouldPlay=true}={}){
 let calls=0,failed=[],openingDone=null,ready=true,cleanup=null
 const video={paused:true,pause(){this.paused=true},play(){calls++;if(name){const e=Object.assign(Error(name),{name});name=null;return Promise.reject(e)}this.paused=false;return Promise.resolve()}}
 const context={isModuleMotion:true,presentationActive:false,sessionContext:true,videoRef:{current:video},modulePlayRef:{current:null},shouldPlay,src:'/own-opening.mp4',personaId:'carmen',moduleMotion:{opening:'/own-opening.mp4'},modulePlaybackRetry:'idle:true',
  useEffect(fn){cleanup=fn()},setVideoReady(v){ready=v},setFailedLegacy(fn){failed=fn(failed)},setOpeningDone(id){openingDone=id}}
 return {video,run(){cleanup?.();runInNewContext(effect,context)},read(){return {calls,failed,openingDone,ready}}}
}
const settle=()=>new Promise(setImmediate)
for(const name of ['NotAllowedError','AbortError']){
 test(name+' does not retire an approved module clip; next phase may retry it',async()=>{
  const f=fixture(name)
  f.run();await settle()
  assert.equal(f.read().failed.length,0);assert.equal(f.read().openingDone,null)
  f.run();await settle();assert.equal(f.read().calls,2)
  assert.equal(f.video.paused,false)
  f.run();await settle();assert.equal(f.read().calls,2,'do not restart a running clip')
 })
}
test('a real unsupported media failure retires only its own source',async()=>{
 const f=fixture('NotSupportedError');f.run();await settle()
 assert.deepEqual(Array.from(f.read().failed),['/own-opening.mp4']);assert.equal(f.read().openingDone,'carmen')
})
test('no play when hidden or motion is disabled',async()=>{
 const f=fixture(null,{shouldPlay:false});f.run();await settle();assert.equal(f.read().calls,0)
})
test('effect depends on module activation and phase, while preserving native muted loop',()=>{
 assert.match(source,/const modulePlaybackRetry=isModuleMotion\?phaseState\+':'\+Boolean\(pilotActivated\):null/)
 assert.match(effect,/personaId,modulePlaybackRetry\]/)
 assert.match(source,/muted loop=\{src===moduleMotion.listening\} playsInline/)
})
