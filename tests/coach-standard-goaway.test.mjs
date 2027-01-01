import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const source=readFileSync(new URL('../lib/coaching/anti-stress-free-native.mjs',import.meta.url),'utf8')
const code=source.slice(source.indexOf('export function attachAntiStressNative(')).replace('export function','function')
const attach=runInNewContext(code+'\nattachAntiStressNative',{
 STANDARD_SCENARIO_TOPICS:[{}],STANDARD_MODULE_SEGMENT_SECONDS:600,ANTI_STRESS_NATIVE_MODEL:'fixture-model',AbortController,
 readGeminiLiveServerMessage:raw=>JSON.parse(raw),geminiLiveStartMessage:()=>({start:true}),geminiLiveContinueMessage:()=>({continue:true}),
 standardModuleLiveSetup:()=>({setup:true}),intelligenceDeclarations:()=>[],exact:(v,keys)=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)),
 fail:()=>{throw Error('invalid')},
})
async function run(mode){
 const output=[],receipts=[],sent=[],client=new EventEmitter(),socket=new EventEmitter();let time=1000000
 client.readyState=1;client.bufferedAmount=0;client.send=v=>output.push(JSON.parse(v));client.close=()=>{client.readyState=3;client.emit('close')}
 socket.close=code=>socket.emit('close',code)
 const relay=attach(client,{owner:'fixture',program:'standard',readStandard:async()=>({protocolId:'test-protocol',continuing:mode==='continue'}),
 verifyProject:async()=>({model:'fixture-model',apiKey:'synthetic'}),attempt:async()=>{},delivered:async()=>{},
 reserve:async r=>({startedAtMs:time,expiresAtMs:time+612000,admissionExpiresAtMs:time+30000,reservedSeconds:r.maxSeconds}),
 settle:async(_,receipt)=>{receipts.push(receipt);return Boolean(receipt)},openProvider:()=>({socket,send:v=>sent.push(v),close:()=>{}}),
 uuid:()=>{throw Error('must not replace protocol')},deadlineAt:time+612000,now:()=>time,schedule:()=>1,cancel:()=>{}})
 client.emit('message','{}');await relay.settled();socket.emit('open');socket.emit('message',JSON.stringify({setupComplete:true}));await relay.settled()
 if(mode==='goAway')socket.emit('message',JSON.stringify({goAway:{timeLeft:'1s'}}))
 else if(mode==='drop')socket.emit('close',1006)
 else client.emit('message',JSON.stringify({type:'hh_anti_stress_native_stop'}))
 await new Promise(setImmediate);return {output,receipts,sent}
}
test('provider goAway reports interruption immediately, retains lease and never reports completion',async()=>{
 const {output,receipts}=await run('goAway');assert.equal(receipts.length,1);assert.equal(receipts[0],null)
 assert.equal(output.at(-2)?.type,'hh_anti_stress_native_error');assert.equal(output.at(-2)?.reason,'provider_disconnected')
 assert.equal(output.at(-1)?.verified,false)
})
test('normal deliberate End and unexpected loss remain distinct',async()=>{
 const normal=await run('end'),forced=await run('drop');assert.equal(normal.output.at(-1).verified,true);assert.equal(normal.receipts.length,1);assert.equal(normal.receipts[0].elapsedMs,0)
 assert.equal(forced.output.at(-2).reason,'provider_disconnected');assert.equal(forced.output.at(-1).verified,false);assert.equal(forced.receipts[0],null)
})
test('verified logical Continue uses continuation cue, not fresh start',async()=>{
 const x=await run('continue');assert.equal(x.sent.at(-1)?.continue,true);assert.equal(x.sent.filter(v=>v.start).length,0)
})
