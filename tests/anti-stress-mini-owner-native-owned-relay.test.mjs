import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {readFileSync} from 'node:fs'
import {attachOwnedNativeRelay,nativeOwnedRelayInput} from '../lib/coaching/owner-native-owned-relay.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {attachAntiStressNative} from '../lib/coaching/anti-stress-free-native.mjs'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'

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

test('only the release-aware relay can carry the guided Express session',async()=>{
 const client=new Socket(),provider=new Socket(),now=100000,owner='fixture-owner'
 const entry={type:'hh_anti_stress_native_enter',accountId:owner,personaId:'caesar',locale:'ru',courseSessionId:'anti_stress_mini',adult:true,nonpersonalOnly:true,voiceConsent:true,scenarioReleaseId:FRESH_EXPRESS_SCENARIO_RELEASE}
 const common={owner,program:'anti-stress',now:()=>now,schedule:()=>1,cancel:()=>{}}
 let calls=0
 const unexpected=()=>{calls++}
 const legacy=attachAntiStressNative(client,{...common,deadlineAt:now+192000,uuid:()=>owner,verifyProject:unexpected,reserve:unexpected,settle:unexpected,attempt:unexpected,delivered:unexpected,openProvider:unexpected})
 client.receive(entry)
 await legacy.settled()
 assert.equal(calls,0)
 assert.deepEqual(client.sent,[{type:'hh_anti_stress_native_error'}])
 const owned=new Socket()
 const relay=attachOwnedNativeRelay(owned,{...common,deadlineAt:now+580000,
  admit:async()=>({locale:entry.locale,personaId:entry.personaId,
   token:{token:'fixture-server-token',model:'gemini-3.1-flash-live-preview',voiceName:lockedCoachSessionVoice(entry.personaId,entry.locale),courseSessionId:entry.courseSessionId,scenarioReleaseId:entry.scenarioReleaseId,sessionSeconds:480,transportSeconds:570,expiresAtMs:now+570000,connectUntilMs:now+30000},
   finalizeServerClose:async()=>true,finalizeUnusedServerToken:async()=>true}),
  openProvider:()=>provider})
 owned.receive(entry)
 await relay.settled()
 assert.equal(owned.sent[0].session.scenarioReleaseId,FRESH_EXPRESS_SCENARIO_RELEASE)
 assert.equal(owned.sent[0].session.sessionSeconds,480)
 owned.receive(begin)
 provider.emit('open')
 assert.deepEqual(provider.sent[0].setup.contextWindowCompression,{slidingWindow:{}})
 provider.receive({setupComplete:{}})
 owned.receive(cue)
 assert.deepEqual(provider.sent.at(-1),cue)
 owned.receive(stop)
 provider.emit('close',1000)
 await flush()
 assert.equal(owned.sent.at(-1).released,true)
})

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
  provider.receive({sessionResumptionUpdate:{newHandle:'private-fixture',resumable:true}})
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
 assert.match(server,/const audition=stagedAudition\|\|studioAudition/)
 assert.match(server,/navigationMode:!serverOwned&&!audition&&process\.env\.HH_OWNER_NATIVE_SEMANTIC_NAVIGATION_ENABLED==='true'/)
 assert.match(panel,/\[NATIVE_NAVIGATION_HEADER\]:NATIVE_SEMANTIC_NAVIGATION/)
 assert.match(panel,/r\.ownedRelay\?\{type:'hh_native_relay_begin'\}:geminiOwnerPracticeSetup\([^\n]+r\.token\.navigationMode\?\?null,r\.token\.transcriptionVocabularyProfile\?\?null,r\.token\.scenarioReleaseId\)/)
})

test('Harry hangup settles the exact immediate lease once, with no delayed-grant argument',async()=>{
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const quota=readFileSync(new URL('../lib/app/coaching-free-day-quota.js',import.meta.url),'utf8')
 const settle=new Function('isMyCoachProtocolId','unavailable',
  quota.slice(quota.indexOf('export async function settleTrustedFreeCoachingTime'),quota.indexOf('export async function hasTrustedFreeCoachingWindow')).replace('export ','')+';return settleTrustedFreeCoachingTime'
 )(()=>true,()=>Error('unverified'))
 const source=server.slice(server.indexOf('async function retireRejected('),server.indexOf('export async function prepareOwnerNativeDirectToken'))
 const grant={expiresAtMs:370000,reservedSeconds:270,operationId:'operation',protocolId:'protocol'}
 const actor={id:'owner'}
 for(const mode of ['verified','replayed','expired','foreign','replaced','not-yet-ended','update-failed']){
  const calls=[]
  const db={async query(sql,params){
   if(sql.startsWith('select possible_expires')){
    assert.deepEqual(params,[actor.id])
    return {rows:mode==='foreign'?[]:[{possible_expires_at_ms:mode==='replaced'?380000:370000}]}
   }
   if(sql.includes('settle_coaching_free_allowance')){
    assert.deepEqual(params,['operation','protocol',28])
    calls.push('settle')
    return {rows:[{result:mode==='replayed'||mode==='expired'?mode:'settled'}]}
   }
   assert.match(sql,/^update app_private\.coaching_direct_live_windows/)
   assert.deepEqual(params,['owner',142000,370000])
   calls.push('update')
   return {rows:mode==='update-failed'?[]:[{possible_expires_at_ms:142000}]}
  }}
  const retire=new Function('transaction','lockCourseOwner','clock','settleTrustedFreeCoachingTime','unavailable',source+';return retireServerOwned')(
   (_config,owner,fn)=>{assert.equal(owner,actor);return fn(db)},()=>calls.push('lock'),()=>142000,settle,()=>Error('rollback'))
  const done=retire({},actor,grant,114000,mode==='not-yet-ended'?142001:142000)
  if(mode==='update-failed')await assert.rejects(done,/rollback/)
  else assert.equal(await done,mode==='verified',mode)
  assert.deepEqual(calls,['verified','update-failed'].includes(mode)?['lock','settle','update']:['expired','replayed'].includes(mode)?['lock','settle']:['lock'],mode)
 }
})

test('red hangup keeps ended status and waits for the owned receipt before leaving',async()=>{
 const panel=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
 const status=panel.match(/<p className=\{styles.nativeCallStatus\} role="status">\{(.+)\}<\/p>/)[1]
 const dock=new Function('notice','phase','t','waitSeconds','ongoing','switchOpen','nextVoiceLabel','return '+status)
 for(const wait of [228,0]){
  assert.equal(dock('','ended',{ended:'Conversation ended'},wait,false,false,'Next voice call'),'Conversation ended')
  assert.equal(dock('Save failed','ended',{ended:'Conversation ended'},wait,false,false,'Next voice call'),'Save failed')
 }
 assert.match(panel,/phase!=='ended'&&<time className=\{styles.nativePortraitStatus\}/)
 assert.doesNotMatch(panel,/The voice window is still reserved/)
 const {closeOwnedNativeRelay}=await import('../lib/coaching/owner-native-relay-client.mjs')
 const finish=new Function('closeOwnedNativeRelay',panel.slice(panel.indexOf('let nativeRelayClosing='),panel.indexOf('const pendingDraftWriters='))+';return finishOwnedSocket')(closeOwnedNativeRelay)
 const sent=[],socket=Object.assign(new EventTarget(),{readyState:1,send:s=>sent.push(JSON.parse(s)),close:()=>{socket.readyState=3}})
 const r={accountId:'owner'},task=finish(r,socket)
 assert.equal(finish(r,socket),task)
 assert.deepEqual(sent,[{type:'hh_native_relay_stop'}])
 const navigate=new Function('currentView','viewRef','active','window','href','action','setSessionSwitchRetry','deferredSessionSwitchRef','return (async()=>{'+panel.slice(panel.indexOf('   if(currentView?.relayClosing)'),panel.indexOf('  }catch{if(viewRef.current===currentView)setEndError'))+'})()')
 const events=[],deferredSessionSwitchRef={current:{href:'/en/coaching/sessions'}}
 const leaving=navigate(r,{current:r},{current:null},{location:{assign:path=>events.push(path)}},'/en/my-coach','switch',()=>assert.fail('unrelated retry reset'),deferredSessionSwitchRef)
 await Promise.resolve()
 assert.deepEqual(events,[])
 socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({type:'hh_native_relay_end',released:true})}))
 assert.equal(await task,true)
 await leaving
 assert.deepEqual(events,['/en/my-coach'])
 const sessionEvents=[]
 const win={location:{assign:path=>sessionEvents.push(path)}}
 await navigate(r,{current:r},{current:null},win,'/en/coaching/sessions','session-type',value=>sessionEvents.push(value),deferredSessionSwitchRef)
 assert.equal(deferredSessionSwitchRef.current,null)
 assert.deepEqual(sessionEvents,[null,'/en/coaching/sessions'])
 await navigate(r,{current:r},{current:{}},win,'/en/coaching/sessions','session-type',()=>assert.fail('stale navigation'),deferredSessionSwitchRef)
 assert.deepEqual(sessionEvents,[null,'/en/coaching/sessions'])
})


test('browser loss during mint retains the runtime until late unused grant cleanup',async()=>{
 const client=new Socket();let resolveAdmission,resolveUnused,retired=0,finished=false,opened=0
 const statuses=[]
 const controller=attachOwnedNativeRelay(client,{program:'acquaintance',deadlineAt:500000,now:()=>100000,schedule:()=>1,cancel:()=>{},onSettlement:s=>statuses.push(s),
  admit:()=>new Promise(resolve=>{resolveAdmission=resolve}),openProvider:()=>{opened++;throw Error('unexpected')}})
 client.receive({type:'entry'});client.readyState=3;client.emit('close')
 const completed=controller.completed().then(()=>{finished=true})
 await flush();assert.equal(finished,false)
 resolveAdmission({finalizeUnusedServerToken:()=>{retired++;return new Promise(resolve=>{resolveUnused=resolve})}})
 await flush();assert.equal(retired,1);assert.equal(finished,false);assert.equal(opened,0)
 resolveUnused(true);await completed;assert.equal(finished,true)
 assert.deepEqual(statuses,['no-grant','late-unused-released'])
})

test('server lifetime includes provider closure and transaction; never release a close before open',async()=>{
 for(const actuallyOpened of [true,false]){
  const client=new Socket(),provider=new Socket();let resolveSettlement,finished=false,closed=0,unused=0
  const controller=attachOwnedNativeRelay(client,{program:'acquaintance',deadlineAt:500000,now:()=>100000,schedule:()=>1,cancel:()=>{},
   admit:async()=>({locale:'en',personaId:'harry',token:{token:'fixture-server-token',model:'gemini-3.1-flash-live-preview',voiceName:'Puck',courseSessionId:'acquaintance_public',sessionSeconds:180,expiresAtMs:370000,connectUntilMs:130000},
    finalizeServerClose:()=>{closed++;return new Promise(resolve=>{resolveSettlement=resolve})},finalizeUnusedServerToken:async()=>{unused++;return true}}),openProvider:()=>provider})
  client.receive({type:'entry'});await controller.settled();client.receive(begin)
  if(actuallyOpened)provider.emit('open')
  const completed=controller.completed().then(()=>{finished=true})
  client.receive(stop);await flush();assert.equal(finished,false)
  provider.emit('close',1000);await flush()
  if(actuallyOpened){assert.equal(closed,1);assert.equal(finished,false);resolveSettlement(true)}else{assert.equal(closed,0)}
  await completed;assert.equal(unused,0);assert.equal(client.sent.at(-1).released,actuallyOpened)
 }
})

test('short relay uses approved ASR negotiation and holds runtime through settlement',()=>{
 const route=readFileSync(new URL('../app/api/app/my-coach/native-live-relay/route.js',import.meta.url),'utf8')
 const server=readFileSync(new URL('../lib/app/owner-native-direct-token.js',import.meta.url),'utf8')
 const relay=readFileSync(new URL('../lib/coaching/owner-native-owned-relay.mjs',import.meta.url),'utf8')
 assert.ok(route.includes('waitUntil(controller.completed())'))
 assert.ok(route.includes('headers.set(NATIVE_ASR_VOCABULARY_HEADER,NATIVE_ASR_VOCABULARY_V1)'))
 assert.ok(server.includes('transcriptionVocabularyProfile:audition?null:selectNativeAsrVocabulary'))
 assert.ok(relay.includes('grant.personaId,null,t.transcriptionVocabularyProfile??null'))
})
