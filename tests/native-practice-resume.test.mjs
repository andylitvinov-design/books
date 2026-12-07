import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {canResumeNativePractice} from '../lib/coaching/native-practice-resume.mjs'
const fixture={canResume:true,started:true,token:{token:'fixture'},resumeHandle:'fixture-handle',expiresAtMs:20000,reconnects:0}
test('bounded recovery requires original valid handle and lease',()=>{
 assert.equal(canResumeNativePractice(fixture,1000),true)
 for(const changes of [{canResume:false},{started:false},{token:null},{resumeHandle:null},{resumeHandle:'x'.repeat(8193)},{reconnects:4}])assert.equal(canResumeNativePractice({...fixture,...changes},1000),false)
 assert.equal(canResumeNativePractice(fixture,15001),false)
})
test('native reconnect preserves parked window and defers media until trusted resume',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(source,/if\(r\.parked\)return \/\/ reconnect only after a new trusted owner resume gesture/)
 assert.match(source,/if\(nativeWindow!==r\|\|r\.closed\|\|r\.earlyCompleted\|\|r\.parked\|\|!r\.view\)return/)
 assert.match(source,/r\.socketAttempted=true/)
 assert.match(source,/safeCode!==1008/)
 assert.match(source,/finishSocketFailure\(e\.code\)/)
 assert.match(source,/if\(r\.earlyCompleted\|\|r\.entryReady\|\|!r\.ready\|\|r\.parked/)
 assert.match(source,/if\(!r\.entrySaved\)\{void persistEntry\(r\);return\}/)
 assert.match(source,/if\(r\.started\)return/)
 assert.match(source,/continueConnection\(r\)/)
 assert.doesNotMatch(source,/localStorage|sessionStorage/)
})
test('occupied window precedes mint, administrator has no product quota, definitive rejection retires unused lease',()=>{
 const source=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const prepare=source.slice(source.indexOf('export async function prepareOwnerNativeDirectToken'))
 assert.ok(prepare.indexOf('await reserve(')>=0&&prepare.indexOf('await reserve(')<prepare.indexOf('await issueOwnerNativeDirectToken('))
 assert.doesNotMatch(prepare,/consumeRate|geminiLiveTokenQuota/)
 assert.match(prepare,/if\(error\?\.definitive===true&&definitiveCodes\.has\(error\.message\)\)\{\s*await retireRejected\(config,actor,grant\)\.catch\(\(\)=>\{\}\)/)
})

// Exercise the actual browser callbacks without credentials or network. Keep the
// existing source guards above; the changed code path must reject policy close.
test('socket error retains provider close evidence and never resumes a policy denial',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const section=source.slice(source.indexOf('const finishSocketFailure='),source.indexOf('  clearTimeout(r.setupTimer);r.setupTimer=setTimeout'))
 assert.ok(section.length>0)
 const install=new Function('r','opened','setupSent','current','socket','console','stop','interruptTransport','finishProviderWindow','reconnect','safeError','t','setTimeout','clearTimeout',section)
 for(const [opened,setupSent,ready,code,started,expected] of [[false,false,false,1006,false,'socket'],[true,true,false,1006,false,'setup'],[true,true,false,1008,true,'provider'],[true,true,true,1008,true,'provider'],[true,true,true,1011,false,'provider'],[true,true,true,1006,true,'resume'],[false,false,false,0,false,'socket']]){
  let current=true,timer=null,reconnects=0,stopped=null,interruptions=0;const warnings=[],socket={}
  const r={ready,started,canResume:true,resumeHandle:'fixture-handle',expiresAtMs:Date.now()+60000}
  install(r,opened,setupSent,()=>current,socket,{warn:(...args)=>warnings.push(args)},(_r,_phase,kind,notice)=>{stopped={kind,notice};current=false},(_r,kind)=>{interruptions++;stopped={kind};current=false},()=>{throw Error('unexpected expiry')},()=>{reconnects++;current=false},(_t,kind)=>kind,{},fn=>{timer=fn;return 1},()=>{timer=null})
  socket.onerror()
  assert.equal(stopped,null);assert.equal(reconnects,0);assert.equal(warnings.length,0);assert.equal(typeof timer,'function')
  const fallback=timer
  if(code)socket.onclose({code,reason:'sensitive provider detail'})
  else timer()
  assert.equal(reconnects,expected==='resume'?1:0)
  if(expected!=='resume')assert.equal(stopped.kind,expected)
  assert.equal(interruptions,started&&expected!=='resume'?1:0)
  assert.deepEqual(warnings,[['HH_NATIVE_FREE_SOCKET_CLOSE',ready?'LIVE':setupSent?'SETUP_SENT':opened?'OPEN':'CONNECT',code]])
  assert.doesNotMatch(JSON.stringify({warnings,stopped}),/sensitive provider detail|fixture-handle/)
  fallback();assert.equal(warnings.length,1)
 }
})

test('completed Mini cannot reconnect or greet, while valid open windows retain their existing entry path',()=>{
 const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 // Execute the actual entry gates, including the reconnect transport cleanup.
 const gate=(name,params)=>{
  const lines=source.split('\n')
  const start=lines.findIndex(line=>line.trim().startsWith('function '+name+'('))
  assert.ok(start>=0)
  const prefix=lines.slice(start+1,start+(name==='reconnect'?3:2))
  if(name==='reconnect')assert.equal(prefix[0].trim(),'r.duplex?.reset();r.bargeFence?.reset();r.player?.setVolume?.(1)')
  const line=prefix.at(-1)
  assert.ok(line?.trim().startsWith('if(')&&line.trim().endsWith('return'))
  return new Function(...params,prefix.join('\n')+'\nreturn true')
 }
 const connect=gate('connect',['r','nativeWindow'])
 const greet=gate('greet',['r'])
 const reconnect=gate('reconnect',['r'])
 const valid={closed:false,earlyCompleted:false,parked:false,view:{},ready:true,entryReady:false,socket:{readyState:1}}
 assert.equal(connect(valid,valid),true)
 assert.equal(greet(valid),true)
 assert.equal(reconnect(valid),true)
 for(const patch of [{closed:true},{parked:true},{view:null},{earlyCompleted:true}]){
  const r={...valid,...patch}
  assert.equal(connect(r,r),undefined)
 }
 assert.equal(connect(valid,{}),undefined)
 for(const patch of [{earlyCompleted:true},{parked:true},{entryReady:true},{ready:false},{socket:null}]){
  assert.equal(greet({...valid,...patch}),undefined)
 }
 const cleanup=[]
 assert.equal(reconnect({...valid,earlyCompleted:true,duplex:{reset:()=>cleanup.push('duplex')},bargeFence:{reset:()=>cleanup.push('fence')},player:{setVolume:value=>cleanup.push(value)}}),undefined)
 assert.deepEqual(cleanup,['duplex','fence',1])
})
