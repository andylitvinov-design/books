import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
const extract=(start,end)=>source.slice(source.indexOf('  function '+start+'('),source.indexOf('  function '+end+'('))
function fixture(fault,finish=true){
 let resolve
 const closed=new Promise(r=>{resolve=r}),calls=[]
 const track={readyState:'live',enabled:true,stop(){calls.push('track.stop');this.readyState='ended'}}
 const r={nativeAcquaintance:{mode:'standard'},clarityRelay:{closed,finish(){calls.push('relay.finish');return true},pause(){calls.push('relay.pause');return true}},stream:{getTracks:()=>[track]},abort:{abort:()=>calls.push('abort')},context:{close:()=>{calls.push('context.close');return Promise.resolve()}},ready:true,outputText:'partial'}
 const runtime={current:r},standardClosing={current:null},starting={current:true}
 const step=name=>{calls.push(name);if(fault===name)throw Error(name)}
 const context={runtime,standardClosing,starting,
  preserveUnconfirmedInput:()=>step('preserve'),commitOutput:()=>step('commit'),
  teardown:()=>{step('teardown');r.ended=true;track.enabled=false;track.stop()},
  releasePausedCapture:()=>{step('release');track.enabled=false;track.stop()},
  setAudioNeedsGesture:()=>step('gesture'),phaseChange:()=>step('phase'),notify:()=>step('notice'),t:{connection:'unconfirmed'}}
 const stop=runInNewContext(extract('finishCourseMedia','stopCourseRelay')+extract('stopAcquaintanceMedia','finishStandardSession')+'\nstopAcquaintanceMedia',context)
 return {stop:()=>stop(r,finish?'idle':'paused',finish),r,track,calls,runtime,standardClosing,closed,resolve}
}
for(const fault of ['preserve','commit','teardown','gesture','phase']){
 test('standard End still releases capture and sends one terminal stop if '+fault+' throws',async()=>{
  const f=fixture(fault)
  assert.equal(f.stop(),true)
  assert.equal(f.track.readyState,'ended');assert.equal(f.track.enabled,false)
  assert.equal(f.runtime.current,null);assert.equal(f.r.ready,false)
  assert.equal(f.calls.filter(x=>x==='relay.finish').length,1)
  assert.equal(f.standardClosing.current,f.closed)
  f.resolve({terminalVerified:true,status:'closed'})
  assert.equal((await f.closed).terminalVerified,true)
 })
}
test('pause still sends one terminal request and never manufactures a verified receipt',async()=>{
 const f=fixture('preserve',false)
 assert.equal(f.stop(),true)
 assert.equal(f.track.readyState,'ended')
 assert.equal(f.calls.filter(x=>x==='relay.pause').length,1)
 assert.equal(f.calls.filter(x=>x==='relay.finish').length,0)
 f.resolve({terminalVerified:false,reason:'connection'})
 assert.equal((await f.closed).terminalVerified,false)
})
