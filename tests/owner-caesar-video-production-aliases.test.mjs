import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const route=readFileSync(new URL('../app/api/app/my-coach/owner-caesar-video/route.js',import.meta.url),'utf8')
const configSource=readFileSync(new URL('../lib/app/config.js',import.meta.url),'utf8')
const originStart=configSource.indexOf('export function requestOrigin(')
const originEnd=configSource.indexOf('\n}',configSource.indexOf('export function requireSameOrigin('))+2
assert.ok(originStart>=0&&originEnd>originStart)
const source=configSource.slice(originStart,originEnd).replace(/^export /gm,'')
const requireSameOrigin=new Function('AppError',source+'\nreturn requireSameOrigin')(class AppError extends Error{})
const legacy='https://holistichouse.vercel.app'
const pro='https://holistichouse.pro'
const preview='https://preview.vercel.app'
const routeStart=route.indexOf('export async function POST(')
assert.ok(routeStart>=0)
function api({owner=true,practitioner=true,origins=[legacy,pro,preview]}={}){
 const calls=[],actor={id:'synthetic-owner'},config={origins,encryptionKey:Buffer.alloc(32)}
 const deps={
  NextResponse:{json:(data,{status})=>({data,status})},
  getAppConfig:()=>config,
  requireSameOrigin,
  createRequestAuth:()=>{calls.push('auth');return {apply:r=>r}},
  verifiedCoachingQuotaOwner:()=>owner,
  requireLukasGoogleActor:async()=>actor,
  createAppRepository:()=>({isPractitioner:async()=>practitioner}),
  PRIVATE_HEADERS:{},
  readBody:async()=>{calls.push('body');return {action:'status'}},
  handleOwnerCaesarVideo:async(body,options)=>{
   calls.push('admission')
   assert.deepEqual(body,{action:'status'})
   assert.equal(typeof options.verifyWindow,'function')
   assert.equal(typeof options.reserve,'function')
   assert.equal(typeof options.mint,'function')
   assert.equal(typeof options.readChannel,'function')
   return await options.verifyOwner()?{status:200,data:{coach:true}}:{status:403,data:{error:'ACCESS_DENIED'}}
  },
  transaction:()=>{throw Error('unexpected database operation')},
  consumeRateBatch:()=>{throw Error('unexpected quota operation')},
  verifiedCaesarVideoSeconds:()=>{throw Error('unexpected grant operation')},
  readSimliChannel:()=>{throw Error('unexpected provider operation')},
  startOwnerNativeCaesarDialogue:()=>{throw Error('unexpected provider mint')}
 }
 const post=new Function(...Object.keys(deps),route.slice(routeStart).replace(/^export /,'')+'\nreturn POST')(...Object.values(deps))
 return {calls,post}
}
function request(url,origin,site='same-origin',host){
 const headers=new Headers()
 if(origin!==null)headers.set('Origin',origin)
 if(host!==undefined)headers.set('Host',host)
 headers.set('Sec-Fetch-Site',site)
 return new Request(url+'/api/app/my-coach/owner-caesar-video',{method:'POST',headers})
}
for(const origin of [legacy,pro])test('existing owner admission is reached on exact production alias '+origin,async()=>{
 const {calls,post}=api()
 assert.deepEqual(await post(request(origin,origin)),{status:200,data:{coach:true}})
 assert.deepEqual(calls,['body','auth','admission'])
 for(const [owner,practitioner] of [[false,true],[true,false]]) {
  const denied=api({owner,practitioner})
  assert.equal((await denied.post(request(origin,origin))).status,403)
  assert.deepEqual(denied.calls,['body','auth','admission'])
 }
})
for(const [name,url,origin,site,host,origins] of [
 ['preview',preview,preview],
 ['cross alias',pro,legacy],
 ['unknown origin','https://evil.example','https://evil.example'],
 ['missing origin',pro,null],
 ['cross site',pro,pro,'cross-site'],
 ['forged host',pro,pro,'same-origin','evil.example'],
 ['malformed host',pro,pro,'same-origin','holistichouse.pro,evil.example'],
 ['unconfigured production alias',pro,pro,undefined,undefined,[legacy]]
])test('reject '+name+' before body, owner or provider operations',async()=>{
 const {calls,post}=api({origins})
 const r=await post(request(url,origin,site,host))
 assert.ok(r.status===403||r.status===503)
 assert.deepEqual(calls,[])
})

import {motionEncoder,motionFrame} from '../lib/coaching/caesar-mouth-shapes.mjs'

test('the actual coach adapter sends only fixed timing frames, clears on interruption and drops stale output',()=>{
 const host=readFileSync(new URL('../components/simli-dialogue-pilot.jsx',import.meta.url),'utf8')
 const begin=host.indexOf('        const shape=motionEncoder(')
 const end=host.indexOf('        if(!current.relay.attach(relayRenderer)',begin)
 assert.ok(begin>host.indexOf("if(target==='coach'){")&&end>begin)
 const make=new Function('motionEncoder','motionFrame','renderer','current','run','stamp',host.slice(begin,end)+';return relayRenderer')
 const packets=[],events=[],current={stopped:false},run={current}
 const sink=make(motionEncoder,motionFrame,{sendPcm16:p=>packets.push(p),interrupt:()=>events.push('clear')},current,run,s=>events.push(s))
 const send=(hz,level)=>{
  const waveform=Int16Array.from({length:1280},(_,i)=>Math.round(level*Math.sin(2*Math.PI*i*hz/16000)))
  const raw=new Uint8Array(waveform.buffer)
  for(let i=0;i<raw.length;i+=640)sink.sendPcm16(raw.subarray(i,i+640))
  if(level>0&&packets.length)assert.notDeepEqual(packets.at(-1),raw)
 }
 sink.sendPcm16(new Uint8Array(1500).fill(121))
 sink.interrupt()
 for(const [hz,level] of [[0,0],[340,5500],[820,7500],[2000,5300],[860,9500]])send(hz,level)
 assert.deepEqual(packets,['M0','M1','M2','M3','M2'].map(motionFrame))
 assert.deepEqual(events,['clear',...Array(5).fill('simliSent')])
 run.current=null;send(870,6200)
 run.current=current;current.stopped=true;send(860,5500)
 assert.equal(packets.length,5)
 assert.throws(()=>motionFrame('M4'))
 assert.throws(()=>sink.sendPcm16(new Uint8Array(3)))
})
