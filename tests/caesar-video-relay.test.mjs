import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFileSync} from 'node:fs'
import {attachCaesarSimliRelay,caesarIceServers} from '../lib/coaching/caesar-simli-relay.mjs'
const intent={motionConsent:'timing-v1',motionTicket:'local-only',action:'start',nonSensitiveConsent:true,privacyConsentVersion:'caesar-video-v1'}
const grant={allowed:true,provider:'simli',target:'coach',sessionId:'12345678-0000-4000-8000-123456789abc',sessionToken:'synthetic-compose-secret',maxVideoSeconds:480}
const flush=()=>new Promise(ok=>setImmediate(ok))
class Socket extends EventEmitter{
 readyState=1
 bufferedAmount=0
 messages=[]
 send(data){this.messages.push(data)}
 close(){this.readyState=3;this.emit('close')}
 json(data){this.emit('message',Buffer.from(JSON.stringify(data)),false)}
}
const offer={type:'offer',sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=recvonly\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\na=recvonly\r\n'}
const answer={type:'answer',sdp:offer.sdp.replaceAll('recvonly','sendonly')}
function fixture({admit=async()=>grant}={}){
 const client=new Socket(),provider=new Socket(),events=[]
 let clock=0,deadline
 const bridge=attachCaesarSimliRelay(client,{
  verifyVoice:async ticket=>ticket==='local-only'?{operation:'test',deadline:1750000}:null,
  deadline:1780000,now:()=>clock,setTimer:(fn,ms)=>{deadline={fn,at:clock+ms};return 1},clearTimer:()=>{deadline=null},
  readIce:async()=>[{urls:['stun:synthetic.invalid']}],
  handle:async x=>{events.push(x.action);return {body:x.action==='start'?await admit():{allowed:true,state:'uncertain'}}},
  openProvider:token=>{assert.equal(token,grant.sessionToken);events.push('open');return provider}
 })
 return {client,provider,events,bridge,async start(){client.json(intent);await flush();provider.emit('open')},
  advance(seconds){clock+=seconds*1000;if(deadline&&clock>=deadline.at)deadline.fn()}}
}
test('one socket holds a single Compose connection beyond minute five, only an SDP answer returns',async()=>{
 const f=fixture();await f.start()
 assert.equal(JSON.parse(f.client.messages[0]).maxVideoSeconds,480)
 f.client.json(offer)
 f.provider.json({destination:'private',session_id:grant.sessionToken})
 f.provider.json({...answer,internal:grant.sessionToken})
 assert.deepEqual(JSON.parse(f.client.messages[1]),answer)
 assert.equal(f.client.messages.join('').includes(grant.sessionToken),false)
 for(const dt of [60,240,179]){
  f.advance(dt);assert.equal(f.client.readyState,1)
  f.client.emit('message',Buffer.from('M1'),false)
 }
 f.advance(1);await f.bridge.completed
 assert.deepEqual(f.events,['start','open','end'])
 assert.equal(f.provider.messages.filter(value=>value instanceof Uint8Array).length,3)
 assert.equal(f.provider.messages.at(-1),'DONE')
 assert.equal(f.client.readyState,3)
})
test('no provider on missing consent, injected duration, invalid role or late admission',async()=>{
 for(const data of [{...intent,motionConsent:undefined},{...intent,motionConsent:'other'},{...intent,nonSensitiveConsent:false},{...intent,duration:500},{...intent,target:'coach'}]){
  const f=fixture();f.client.json(data);await f.bridge.completed
  assert.deepEqual(f.events,[])
 }
 let resolve
 const f=fixture({admit:()=>new Promise(ok=>{resolve=ok})})
 f.client.json(intent);await flush();f.client.close();resolve(grant);await f.bridge.completed
 assert.deepEqual(f.events,['start','end'])
})
test('replay, pre-answer PCM, extra tracks, send-capable offers and upstream failures stop exactly once',async()=>{
 for(const change of [f=>f.client.json(intent),f=>f.client.emit('message',Buffer.alloc(640),true),
  f=>f.client.json({...offer,sdp:offer.sdp+'m=application 9 SCTP\r\n'}),
  f=>f.client.json({...offer,sdp:offer.sdp.replace('recvonly','sendrecv')}),
  f=>f.provider.emit('error',new Error(grant.sessionToken)),f=>f.provider.close(),
  f=>{f.client.json(offer);f.provider.json(answer);f.client.emit('message',Buffer.alloc(640),true)}]){
  const f=fixture();await f.start();change(f);await f.bridge.completed;f.bridge.stop()
  assert.deepEqual(f.events,['start','open','end'])
  assert.equal(f.client.messages.join('').includes(grant.sessionToken),false)
  assert.equal(f.provider.messages.some(value=>value instanceof Uint8Array),false)
 }
})
test('ICE response only exposes peer parameters, never the API key or unrelated fields',async()=>{
 const data={urls:'turn:example.org:3478?transport=udp',username:'temporary',credential:'sample'}
 const fetcher=async(url,options)=>{
  assert.equal(url,'https://api.simli.ai/compose/ice')
  assert.equal(options.headers['x-simli-api-key'],'server-only')
  return {ok:true,json:async()=>[{...data,other:'server-only'}]}
 }
 assert.deepEqual(await caesarIceServers('server-only',fetcher),[{...data,urls:[data.urls]}])
 for(const entry of [{urls:'https://fake.invalid'}, {...data,credential:'server-only'},{}]){
  await assert.rejects(caesarIceServers('server-only',async()=>({ok:true,json:async()=>[entry]})))
 }
})
test('customer HTTP surface cannot return an allocated provider token, both scenario portraits have a video slot',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const route=read('app/api/app/my-coach/caesar-video/route.js')
 assert.match(route,/readCaesarVoiceWindow/);assert.doesNotMatch(route,/coaching_direct_live_windows/)
 assert.match(route,/requireSameOrigin[\s\S]*requireLukasGoogleActor\(auth\)[\s\S]*experimental_upgradeWebSocket\(client/)
 assert.match(route,/!\['status','end'\]\.includes\(body\?\.action\)/)
 const layer=read('components/caesar-video-layer.jsx')
 assert.doesNotMatch(layer,/simli-client|connectSimliAvatar|getUserMedia/)
 assert.match(layer,/createCaesarRelayTransport\(\{motionTicket\}\)/)
 const host=read('components/my-coach-live-dialogue.jsx')
 assert.match(host,/selectedCourseId===TAROT_SESSION_ID/)
 assert.equal(host.split('{caesarPortraitLayer}').length,3)
 assert.match(read('components/my-coach-smart-start.jsx'),/<CaesarMotionPortrait source=\{motion\}/)
 assert.match(read('components/my-coach-smart-guide.jsx'),/onCaesarMotion=\{onCaesarMotion\}/)
 assert.match(read('components/my-coach-gemini-live.jsx'),/onScheduledPcm:[\s\S]{0,180}r\.motion\?\.playback/)
 assert.match(host,/standardModuleVoiceAdmitted&&!caesarBound&&caesarMotion/)
 const native=read('components/anti-stress-native-rehearsal.jsx')
 assert.match(native,/usableSmartStartPlayback/)
 assert.match(native,/caesarRun\.courseSessionId===topic/)
})

test('no ticket, expired ticket, or malformed gesture can open or continue a session',async()=>{
 for(const motionTicket of [undefined,'','forged']){
  const f=fixture()
  f.client.json({...intent,motionTicket})
  await f.bridge.completed
  assert.deepEqual(f.events,[])
 }
 for(const value of ['M4','AA','m1','Hi there']){
  const f=fixture();await f.start()
  f.client.json(offer);f.provider.json(answer)
  f.client.emit('message',Buffer.from(value),false)
  await f.bridge.completed
  assert.equal(f.provider.messages.some(value=>value instanceof Uint8Array),false)
 }
})
test('server rechecks the same live voice operation and stops the stream if it closes',async()=>{
 const client=new Socket(),provider=new Socket(),timers=new Map(),events=[]
 let n=0,active=true
 const bridge=attachCaesarSimliRelay(client,{
  deadline:770000,now:()=>1000,setTimer:(fn,ms)=>{timers.set(++n,{fn,ms});return n},clearTimer:id=>timers.delete(id),
  verifyVoice:async()=>active?{operation:'one',deadline:481000}:null,
  readIce:async()=>[{urls:['stun:synthetic.invalid']}],
  handle:async x=>{events.push(x.action);return {body:grant}},openProvider:()=>provider
 })
 client.json(intent);await flush();provider.emit('open');client.json(offer);provider.json(answer)
 assert.equal(client.readyState,1)
 active=false
 await Array.from(timers.values()).find(t=>t.ms===15000).fn()
 await bridge.completed
 assert.equal(client.readyState,3)
 assert.equal(provider.readyState,3)
 assert.deepEqual(events,['start','end'])
})
