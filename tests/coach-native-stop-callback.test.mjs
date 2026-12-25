import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const body=readFileSync(new URL('../lib/coaching/smart-start-browser-relay.mjs',import.meta.url),'utf8').replace(/^import .*\n/gm,'').replace('export function','function')
function fixture({mode='standard',open=true,callback=()=>{throw Error('renderer')}}={}){
 let seq=0;const timers=new Map(),sent=[],notices=[],closed=[],sockets=[]
 class Socket{constructor(){sockets.push(this);this.readyState=0;this.bufferedAmount=0}send(body){sent.push(JSON.parse(body))}close(){this.readyState=3}}
 const connect=runInNewContext(body+'\nconnectSmartStartRelay',{URL,standardVoiceRelayReason:r=>r,isGeminiLivePcmMessage:()=>true,setTimeout:(fn,ms)=>{const id=++seq;timers.set(id,{fn,ms});return id},clearTimeout:id=>timers.delete(id)})
 const relay=connect({entry:{type:'entry'},mode,location:{href:'https://unit.invalid/'},Socket,onReady:()=>{},onProvider:()=>{},onChoice:()=>{},onClosing:r=>{notices.push(r);callback(r)},onClosed:r=>closed.push(r)})
 const sock=sockets[0]
 const receive=packet=>sock.onmessage({data:JSON.stringify(packet)})
 if(open){sock.readyState=1;sock.onopen();receive({type:'hh_anti_stress_native_ready',remainingMs:1000})}
 return {relay,sock,timers,sent,notices,closed,receive}
}
test('local close callback failure cannot cancel the standard voice stop and terminal wait',async()=>{
 const f=fixture()
 assert.equal(f.relay.finish(),true)
 assert.equal(f.relay.snapshot().canSendAudio,false)
 assert.equal(f.relay.sendAudio({}),false)
 assert.equal(f.sent.at(-1).type,'hh_anti_stress_native_stop')
 assert.equal([...f.timers.values()][0].ms,8000)
 assert.equal(f.relay.finish(),false)
 f.receive({type:'hh_anti_stress_native_end',verified:true})
 const receipt=await f.relay.closed;assert.equal(receipt.terminalVerified,true);assert.equal(receipt.reason,'connection')
 assert.equal(f.closed.length,1)
})
test('time limit releases even if renderer fails, including selector mode',async()=>{
 const f=fixture({mode:'smart-start'})
 const timer=[...f.timers.values()][0];assert.equal(timer.ms,2000);timer.fn()
 assert.equal(f.sent.at(-1).type,'hh_anti_stress_native_stop')
 f.receive({type:'hh_anti_stress_native_end',verified:true,reason:'time_limit'})
 assert.equal((await f.relay.closed).terminalVerified,true)
})
test('pre-entry stop never opens transport or claims an actual completed session',async()=>{
 const f=fixture({open:false});assert.equal(f.relay.pause(),true)
 const closed=await f.relay.closed;assert.equal(closed.status,'not_started');assert.equal(f.sent.length,0)
 f.sock.onopen();assert.equal(f.sent.length,0);assert.equal(f.closed.length,1)
})
test('no terminal acknowledgement remains unverified; renderer error does not fake release',async()=>{
 const f=fixture();f.relay.pause();const timer=[...f.timers.values()][0];timer.fn()
 const closed=await f.relay.closed;assert.equal(closed.terminalVerified,false);assert.equal(closed.reason,'connection')
})
