import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-motion-media.jsx',import.meta.url),'utf8')
const start=source.indexOf('  useEffect(()=>{\n    if(!isModuleMotion&&(presentationActive||sessionContext))return')
const effect=source.slice(start,source.indexOf('  const finishPresentationOpening=',start))
const settle=()=>new Promise(setImmediate)
function fixture(){
 let calls=0,failed=[],done=null,ready=true,cleanup=null,requests=[]
 function video(){return {paused:true,pause(){this.paused=true},play(){calls++;this.paused=false;return new Promise((resolve,reject)=>requests.push({resolve,reject,video:this}))}}}
 const context={isModuleMotion:true,presentationActive:false,sessionContext:true,videoRef:{current:video()},modulePlayRef:{current:null},shouldPlay:true,src:'/opening.mp4',personaId:'carmen',moduleMotion:{opening:'/opening.mp4'},modulePlaybackRetry:'idle:true',
 useEffect(fn){cleanup=fn()},setVideoReady(v){ready=v},setFailedLegacy(fn){failed=fn(failed)},setOpeningDone(id){done=id}}
 return {context,run(phase,props={}){cleanup?.();Object.assign(context,{modulePlaybackRetry:phase,...props});runInNewContext(effect,context)},newVideo:video,reject(i,name='AbortError'){requests[i].video.paused=true;requests[i].reject(Object.assign(Error(name),{name}))},resolve(i){requests[i].resolve()},read(){return {calls,failed:Array.from(failed),done,ready}}}
}
test('pending play across phase change retries exactly once after late AbortError',async()=>{
 const f=fixture();f.run('listening');f.run('speaking');assert.equal(f.read().calls,1)
 f.reject(0);await settle();assert.equal(f.read().calls,2);assert.equal(f.read().ready,false);assert.deepEqual(f.read().failed,[])
 f.reject(1);await settle();assert.equal(f.read().calls,2);assert.equal(f.read().done,null)
})
test('unchanged phase transient failure waits for a real new phase',async()=>{
 const f=fixture();f.run('listening');f.reject(0);await settle();assert.equal(f.read().calls,1)
 f.run('speaking');assert.equal(f.read().calls,2)
})
test('pending successful play does not restart on phase change',async()=>{
 const f=fixture();f.run('idle');f.run('speaking');f.resolve(0);await settle();f.run('listening');assert.equal(f.read().calls,1)
})
test('hide or source replacement does not allow a late attempt on old node',async()=>{
 const a=fixture();a.run('idle');a.run('speaking',{shouldPlay:false});a.reject(0);await settle();assert.equal(a.read().calls,1)
 const b=fixture();b.run('idle');b.context.videoRef.current=b.newVideo();b.run('speaking',{src:'/listening.mp4'});b.reject(0);await settle();assert.equal(b.read().calls,2);assert.deepEqual(b.read().failed,[])
})
test('real decode failure after phase change remains scoped to current source',async()=>{
 const f=fixture();f.run('idle');f.run('speaking');f.reject(0,'NotSupportedError');await settle();assert.deepEqual(f.read().failed,['/opening.mp4']);assert.equal(f.read().done,'carmen');assert.equal(f.read().calls,1)
})
