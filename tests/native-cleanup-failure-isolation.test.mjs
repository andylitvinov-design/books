import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
const start=source.indexOf(' function clean(r){'), end=source.indexOf(' function stop(r,',start)
assert.ok(start>=0&&end>start)
function fixture(overrides={},owned=false){
 const calls=[]
 const clean=new Function('finishDraftWriter','finishOwnedSocket','restoreCoachIos27LiveDuplex','navigator',
 source.slice(start,end)+'\nreturn clean')(
 ()=>calls.push('draft'),()=>calls.push('relay'),()=>calls.push('duplex'),{})
 const r={ownedRelay:owned,socket:{close:()=>calls.push('socket')},abort:{abort:()=>calls.push('abort')},
  stream:{getTracks:()=>[{stop:()=>calls.push('mic')}]},context:{close:()=>{calls.push('context');return Promise.resolve()}},
  player:{stop:()=>calls.push('player')},practiceMusic:{dispose:()=>calls.push('optional-music')},
  unbindAudioRecovery:()=>calls.push('unbind'),...overrides}
 return {r,calls,clean}
}
test('an optional media cleanup failure cannot strand socket, microphone or context',()=>{
 const {r,calls,clean}=fixture({practiceMusic:{dispose(){throw Error('synthetic disposed')}}})
 assert.equal(clean(r),true)
 assert.equal(r.closed,true)
 for(const name of ['abort','socket','mic','context','duplex'])assert.ok(calls.includes(name),name)
})
test('a stale optional recovery listener cannot skip remaining teardown',()=>{
 const {r,calls,clean}=fixture({unbindAudioRecovery(){throw Error('synthetic unbind')}},true)
 assert.equal(clean(r),true)
 assert.equal(r.unbindAudioRecovery,null)
 for(const name of ['relay','mic','context','duplex'])assert.ok(calls.includes(name),name)
})
test('even a failed track enumeration still closes direct transport and context',()=>{
 const {r,calls,clean}=fixture({stream:{getTracks(){throw Error('synthetic stream')}}})
 assert.equal(clean(r),true)
 for(const name of ['socket','context','duplex'])assert.ok(calls.includes(name),name)
})
