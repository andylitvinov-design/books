import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
function fixture({muted=false}={}){
 const handlers={},timers=new Map(),calls=[],track={readyState:'live',enabled:true,muted,addEventListener:(event,fn)=>{handlers[event]=fn}}
 const stream={getAudioTracks:()=>[track]},r={stream,abort:new AbortController()},runtime={current:r}
 let seq=0
 const watch=source.slice(source.indexOf('  function watchMicrophone('),source.indexOf('  function finishCourseMedia('))
 const invoke=runInNewContext(watch+'\nwatchMicrophone',{runtime,pauseSession:()=>{calls.push('pause');r.paused=true},notify:x=>calls.push(x),t:{micResumeFailed:'mic'},propsRef:{current:{onMicLevel:x=>calls.push(['level',x])}},setTimeout:(fn,ms)=>{assert.equal(ms,750);timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id)})
 invoke(r)
 return {r,track,stream,handlers,timers,calls,runtime,fire:()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn()}}}
}
test('sustained OS mute recovers via explicit Play, not a silent listening state',()=>{
 const f=fixture();f.track.muted=true;f.handlers.mute();assert.equal(f.timers.size,1);f.fire();assert.deepEqual(f.calls,[['level',0],'pause','mic'])
})
test('brief mute is cancelled immediately on unmute; no transport restart',()=>{
 const f=fixture();f.track.muted=true;f.handlers.mute();f.track.muted=false;f.handlers.unmute();assert.equal(f.timers.size,0);f.fire();assert.deepEqual(f.calls,[['level',0]])
})
test('stale stream and terminated session cannot pause the replacement',()=>{
 const f=fixture();f.track.muted=true;f.handlers.mute();f.r.stream={};f.fire();assert.deepEqual(f.calls,[['level',0]])
 const g=fixture({muted:true});g.r.abort.abort();g.fire();assert.deepEqual(g.calls,[['level',0]])
})
test('already-muted grant never remains silent; ended hardware still pauses',()=>{
 const f=fixture({muted:true});assert.equal(f.timers.size,1);f.fire();assert.ok(f.calls.includes('pause'))
 const g=fixture();g.handlers.ended();assert.deepEqual(g.calls,['pause','mic'])
})
test('muted hardware frames cannot reach the provider capture pipeline',()=>{
 const slice=source.slice(source.indexOf('  function capture(r,chunk)'),source.indexOf('    const audio=chunk instanceof',source.indexOf('  function capture(r,chunk)')))
 const calls=[],capture=runInNewContext(slice+'\n calls.push("pipeline")}\ncapture',{calls,propsRef:{current:{onMicLevel:n=>calls.push(n)}}})
 const r={ready:true,introSent:true,socket:{readyState:1},stream:{getAudioTracks:()=>[{readyState:'live',enabled:true,muted:true}]}}
 capture(r,new Float32Array(32));assert.deepEqual(calls,[0]);r.stream.getAudioTracks=()=>[{readyState:'live',enabled:true,muted:false}]
 capture(r,new Float32Array(32));assert.deepEqual(calls,[0,'pipeline'])
})
