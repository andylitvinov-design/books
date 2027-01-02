import test from 'node:test'
import assert from 'node:assert/strict'
import {createCaesarRelayTransport} from '../lib/coaching/caesar-video-relay-client.mjs'
const drain=async()=>{for(let i=0;i<25;i++)await Promise.resolve()}
const consent={action:'start',nonSensitiveConsent:true,privacyConsentVersion:'caesar-video-v1'}
const grant={allowed:true,transport:'relay',provider:'simli',target:'coach',sessionId:'11111111-1111-4111-8111-111111111111',maxVideoSeconds:480,iceServers:[{urls:['stun:synthetic.invalid']}]}
async function fixture(failures){
 let time=0,id=0,sockets=0,peers=0,plays=0,stops=0,disconnects=0
 const timers=new Map(),sent=[],track={kind:'video',stop(){stops++}}
 const socket={readyState:1,bufferedAmount:0,send(data){sent.push(data)},close(){this.readyState=3;this.onclose?.()}}
 const peer={iceGatheringState:'complete',localDescription:null,addTransceiver(){},async createOffer(){return {type:'offer',sdp:'synthetic'}},async setLocalDescription(x){this.localDescription=x},async setRemoteDescription(){},close(){}}
 const video={srcObject:null,muted:false,paused:true,pause(){this.paused=true},async play(){plays++;assert.equal(this.muted,true);if(plays<=failures)throw Object.assign(Error('interrupted'),{name:'AbortError'});this.paused=false}}
 const controller=new AbortController()
 const transport=createCaesarRelayTransport({motionTicket:'fixture',origin:'https://example.invalid',createSocket(){sockets++;return socket},createPeer(){peers++;return peer},createStream:()=>({getTracks:()=>[track]}),setTimer(fn,ms){timers.set(++id,{fn,at:time+ms});return id},clearTimer(key){timers.delete(key)}})
 const start=transport.requestStart(consent,controller.signal)
 socket.onopen()
 await socket.onmessage({data:JSON.stringify(grant)})
 assert.deepEqual(await start,grant)
 const connecting=transport.connect({sessionId:grant.sessionId,video,signal:controller.signal,onDisconnect:()=>disconnects++})
 await drain()
 await socket.onmessage({data:JSON.stringify({type:'answer',sdp:'synthetic'})})
 peer.ontrack({track})
 const renderer=await connecting
 await drain()
 return {renderer,video,controller,timers,sent,get plays(){return plays},get sockets(){return sockets},get peers(){return peers},get stops(){return stops},get disconnects(){return disconnects},advance(ms){time+=ms;for(const [key,value] of [...timers])if(value.at<=time){timers.delete(key);value.fn()}}}
}
test('relay recovers a transient Safari playback abort without a new reservation or peer',async()=>{
 const f=await fixture(1)
 assert.equal(f.plays,1);f.advance(249);await drain();assert.equal(f.plays,1)
 f.advance(1);await drain();assert.equal(f.plays,2);assert.equal(f.video.paused,false)
 assert.equal(f.sockets,1);assert.equal(f.peers,1);assert.equal(f.sent.length,2);assert.equal(f.disconnects,0)
 f.renderer.stop();assert.equal(f.video.srcObject,null);assert.equal(f.stops,1);assert.equal(f.timers.size,0)
})
test('relay abort cancels a pending local retry and detaches the old stream',async()=>{
 const f=await fixture(1);f.controller.abort();f.advance(1000);await drain()
 assert.equal(f.plays,1);assert.equal(f.video.srcObject,null);assert.equal(f.stops,1);assert.equal(f.timers.size,0)
})
test('relay fails closed after three transient playback attempts',async()=>{
 const f=await fixture(99)
 f.advance(250);await drain();f.advance(250);await drain();f.advance(250);await drain()
 assert.equal(f.plays,3);assert.equal(f.disconnects,1);assert.equal(f.video.srcObject,null);assert.equal(f.stops,1)
 assert.equal(f.sockets,1);assert.equal(f.peers,1);assert.equal(f.timers.size,0)
})
