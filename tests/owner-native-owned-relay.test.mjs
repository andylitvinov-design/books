import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFileSync} from 'node:fs'
import {attachOwnedNativeRelay,nativeOwnedRelayInput} from '../lib/coaching/owner-native-owned-relay.mjs'

class Socket extends EventEmitter{
 constructor(){super();this.readyState=1;this.bufferedAmount=0;this.sent=[];this.closes=0}
 send(raw){this.sent.push(JSON.parse(raw))}
 close(){this.closes++}
 terminate(){this.emit('close',1006)}
 receive(value){this.emit('message',JSON.stringify(value))}
}
const pcm={realtimeInput:{audio:{data:Buffer.alloc(320).toString('base64'),mimeType:'audio/pcm;rate=16000'}}}
const cue={realtimeInput:{text:'[APPLICATION PRACTICE PACING — NOT HUMAN SPEECH OR CONSENT] Continue the current cue.'}}
const stop={type:'hh_native_relay_stop'}
const begin={type:'hh_native_relay_begin'}
const flush=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve()}

test('owned relay allows existing PCM and application cues, not arbitrary setup or plain text',()=>{
 for(const v of [pcm,cue,{realtimeInput:{audioStreamEnd:true}},{clientContent:{turns:[{role:'user',parts:[{text:'[APPLICATION START EVENT — NOT HUMAN SPEECH OR CONSENT] cue'}]}],turnComplete:true}}])assert.equal(nativeOwnedRelayInput(v),true)
 for(const v of [{setup:{model:'other'}},{realtimeInput:{text:'plain text'}},{toolResponse:{}},{realtimeInput:{audioStreamEnd:false}},null])assert.equal(nativeOwnedRelayInput(v),false)
})
test('owned relay never returns provider credential and releases exact grant only after observed normal upstream close',async()=>{
 for(const mode of ['explicit','disconnect','disconnect-abnormal','upstream-error','abnormal','timeout','unused','unsolicited-close','invalid-input','failed-settlement']){
  let now=100000,next=0,unused=0,opened=0
  const timers=new Map(),client=new Socket(),provider=new Socket(),closeCalls=[]
  const controller=attachOwnedNativeRelay(client,{program:'anti-stress',deadlineAt:500000,now:()=>now,
   schedule:f=>{timers.set(++next,f);return next},cancel:i=>timers.delete(i),
   admit:async()=>({locale:'ru',personaId:'sofia',token:{token:'fixture-server-token',model:'gemini-3.1-flash-live-preview',voiceName:'Kore',courseSessionId:'anti_stress_mini',sessionSeconds:300,expiresAtMs:400000,connectUntilMs:130000},
    finalizeServerClose:async(a,b)=>{closeCalls.push([a,b]);return mode!=='failed-settlement'},
    finalizeUnusedServerToken:async()=>{unused++;return true}}),
   openProvider:credential=>{assert.equal(credential,'fixture-server-token');opened++;return provider}})
  client.receive({type:'entry'});await controller.settled()
  assert.equal(client.sent[0].type,'hh_native_relay_admitted')
  assert.equal(Object.hasOwn(client.sent[0].session,'token'),false)
  assert.equal(opened,0)
  if(mode==='unused'){
   client.receive(stop);await flush()
   assert.equal(unused,1);assert.equal(closeCalls.length,0);assert.equal(client.sent.at(-1).released,true);continue
  }
  client.receive(begin);provider.emit('open')
  assert.equal(provider.sent[0].setup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Kore')
  provider.receive({setupComplete:{}})
  assert.deepEqual(client.sent.at(-1),{setupComplete:{}})
  provider.receive({serverContent:{inputTranscription:{text:'sample'},outputTranscription:{text:'reply'}}})
  assert.equal(client.sent.at(-1).serverContent.inputTranscription.text,'sample')
  client.receive(pcm);assert.deepEqual(provider.sent.at(-1),pcm)
  client.receive(cue);assert.deepEqual(provider.sent.at(-1),cue)
  now+=500
  if(mode==='disconnect'||mode==='disconnect-abnormal'){client.readyState=3;client.emit('close')}
  else if(mode==='upstream-error')provider.emit('error')
  else if(mode==='unsolicited-close')provider.emit('close',1000)
  else if(mode==='invalid-input')client.receive({setup:{}})
  else client.receive(stop)
  if(mode!=='unsolicited-close'){
   assert.equal(closeCalls.length,0)
   client.receive(stop)
   if(mode==='timeout')for(const fn of [...timers.values()])fn()
   else provider.emit('close',['abnormal','disconnect-abnormal'].includes(mode)?1006:1000)
  }
  await flush()
  const verifiedClose=!['abnormal','disconnect-abnormal','timeout'].includes(mode)
  assert.deepEqual(closeCalls,verifiedClose?[[100000,100500]]:[],mode)
  if(mode==='disconnect'||mode==='disconnect-abnormal')assert.equal(client.sent.some(v=>v.type==='hh_native_relay_end'),false)
  else assert.equal(client.sent.at(-1).released,verifiedClose&&mode!=='failed-settlement',mode)
  provider.emit('close',1000);await flush()
  assert.equal(closeCalls.length,verifiedClose?1:0)
 }
})


test('invalid server grant metadata retires only the exact unused token without opening upstream',async()=>{
 for(const patch of [{sessionSeconds:601},{sessionSeconds:0},{sessionSeconds:NaN},{expiresAtMs:500001},{connectUntilMs:100000},{connectUntilMs:400000},{token:''},{turnDirector:{}},{navigationMode:'HH_NATIVE_SEMANTIC_NAVIGATION_V1'}]){
  const client=new Socket();let retired=0,opened=0,settled=0
  const controller=attachOwnedNativeRelay(client,{program:'anti-stress',deadlineAt:500000,now:()=>100000,schedule:()=>1,cancel:()=>{},
   admit:async()=>({locale:'ru',personaId:'sofia',token:{token:'fixture-server-token',model:'gemini-3.1-flash-live-preview',voiceName:'Kore',courseSessionId:'anti_stress_mini',sessionSeconds:300,expiresAtMs:400000,connectUntilMs:130000,...patch},finalizeUnusedServerToken:async()=>{retired++;return true},finalizeServerClose:async()=>{settled++;return true}}),openProvider:()=>{opened++;throw Error('unexpected upstream')}})
  client.receive({type:'entry'});await controller.settled();await flush()
  assert.equal(retired,1);assert.equal(opened,0);assert.equal(settled,0)
  assert.equal(client.sent.some(packet=>packet.type==='hh_native_relay_admitted'),false)
  assert.deepEqual(client.sent.at(-1),{type:'hh_native_relay_end',released:true})
 }
})


test('relay admission excludes semantic navigation tools while direct token route keeps negotiation',()=>{
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 assert.match(server,/navigationMode:!serverOwned&&!stagedAudition&&process\.env\.HH_OWNER_NATIVE_SEMANTIC_NAVIGATION_ENABLED==='true'/)
 assert.match(panel,/\[NATIVE_NAVIGATION_HEADER\]:NATIVE_SEMANTIC_NAVIGATION/)
 assert.match(panel,/r\.ownedRelay\?\{type:'hh_native_relay_begin'\}:geminiOwnerPracticeSetup\([^\n]+r\.token\.navigationMode\?\?null,r\.token\.transcriptionVocabularyProfile\?\?null\)/)
})
