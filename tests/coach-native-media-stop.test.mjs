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
 const r={nativeAcquaintance:{mode:'standard'},clarityRelay:{closed,finish(){calls.push('relay.finish');return true},pause(){calls.push('relay.pause');return true}},stream:{getTracks:()=>{step('tracks');return [track]},getAudioTracks:()=>[track]},abort:{abort:()=>calls.push('abort')},context:{close:()=>{calls.push('context.close');return Promise.resolve()}},ready:true,outputText:'partial'}
 const runtime={current:r},standardClosing={current:null},starting={current:true}
 const step=name=>{calls.push(name);if(fault===name)throw Error(name)}
 const context={turnDiagnosticRef:{current:{removeAttribute:()=>step('diagnostic')}},runtime,standardClosing,starting,
  preserveUnconfirmedInput:()=>step('preserve'),commitOutput:()=>step('commit'),
  teardown:()=>{step('teardown');r.ended=true;for(const current of r.stream.getTracks()){current.enabled=false;current.stop()}},
  setAudioNeedsGesture:()=>step('gesture'),phaseChange:()=>step('phase'),notify:()=>step('notice'),t:{connection:'unconfirmed'}}
 const accounting=source.slice(source.indexOf('  function clearTurnAccounting('),source.indexOf('  const notify='))
 const stop=runInNewContext(accounting+extract('releasePausedCapture','parkPausedSocket')+extract('finishCourseMedia','stopCourseRelay')+extract('stopAcquaintanceMedia','finishStandardSession')+'\nstopAcquaintanceMedia',context)
 return {stop:()=>stop(r,finish?'idle':'paused',finish),r,track,calls,runtime,standardClosing,closed,resolve}
}
for(const fault of ['preserve','commit','teardown','gesture','phase','diagnostic','tracks']){
 test('standard End still releases capture and sends one terminal stop if '+fault+' throws',async()=>{
  const f=fixture(fault)
  assert.equal(f.stop(),true)
  assert.equal(f.track.readyState,'ended');assert.equal(f.track.enabled,false)
  assert.ok(f.calls.includes('diagnostic'))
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
