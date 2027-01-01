import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pilotPublicStatus,simliPresetForRole,simliTokenBody,sequencerStartBody,LIVE_AVATAR_PRODUCT} from '../lib/coaching/live-avatar-pilot.mjs'
import {startOwnerAvatarPilot,endOwnerSequencerPilot,checkSequencerPrepared} from '../lib/coaching/live-avatar-pilot-server.mjs'
import {connectSimliAvatar,connectSequencerAvatar,avatarSamplePcm16} from '../lib/coaching/live-avatar-renderers.mjs'
const request=(provider,target='coach')=>({provider,action:'start',...(provider==='simli'?{target}:{}),syntheticOnly:true,freeOnly:true})
const env={HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'fake',HH_SEQUENCER_FREE_ACCOUNT_VERIFIED:'true',SEQUENCER_API_KEY:'fake',SEQUENCER_WORKSPACE_ID:'workspace',SEQUENCER_CHARACTER_ID:'character',HH_COACH_AVATAR_RECEIPT_SECRET:'x'.repeat(32)}
test('disabled by default; no paid product or secrets in status',async()=>{
  assert.equal(pilotPublicStatus({}).simli.allowed,false);assert.equal(pilotPublicStatus({}).sequencer.allowed,false)
  assert.equal(LIVE_AVATAR_PRODUCT.enabled,false);assert.equal(LIVE_AVATAR_PRODUCT.priceEurCents,300);assert.equal(LIVE_AVATAR_PRODUCT.weeklySessions,2)
  assert.equal(JSON.stringify(pilotPublicStatus(env)).includes('fake'),false)
  for(const provider of ['simli','sequencer'])await assert.rejects(startOwnerAvatarPilot(request(provider),{env:{},fetcher:()=>assert.fail('network forbidden')}),/FREE_PILOT_DISABLED/)
  await assert.rejects(startOwnerAvatarPilot({...request('sequencer'),syntheticOnly:false},{env,fetcher:()=>assert.fail('network forbidden')}),/INVALID_PILOT_REQUEST/)
})
test('provider payloads use hard duration and no history',()=>{
  assert.equal(simliTokenBody('test').maxSessionLength,60)
  const body=sequencerStartBody('test');assert.equal(body.maxSessionSeconds,60);assert.equal(body.sessionMode,'audio_stream');assert.equal(body.saveHistory,false);assert.equal(body.channels.text,false)
})
test('token response is reduced and signed Sequencer receipt can end only its session',async()=>{
  const calls=[]
  const fetcher=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>url.includes('simli')?{session_token:'token',secret:'do not return'}:options.method==='GET'?{liveCharacter:{id:'character',status:'active',runtimeStatus:'ready'}}:url.endsWith('/end')?{}:{sessionId:'session',livekitUrl:'wss://test.livekit.cloud',livekitClientToken:'short-lived',secret:'private'}}}
  assert.deepEqual(await startOwnerAvatarPilot(request('simli'),{env,fetcher}),{provider:'simli',target:'coach',sessionToken:'token'})
  const response=await startOwnerAvatarPilot(request('sequencer'),{env,fetcher})
  assert.equal(response.secret,undefined)
  await assert.rejects(endOwnerSequencerPilot(response.receipt+'tampered',{env,fetcher}),/INVALID_RECEIPT/)
  await endOwnerSequencerPilot(response.receipt,{env:{...env,HH_COACH_AVATAR_PILOT:'off'},fetcher})
  assert.match(calls.at(-1).url,/\/session\/end$/)
})
test('Simli adapter clears buffer and ends once',async()=>{
  const calls=[]
  class Client{async start(){calls.push('start')} sendAudioData(){calls.push('pcm')} ClearBuffer(){calls.push('interrupt')} async stop(){calls.push('stop')}}
  const adapter=await connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video:{},audio:{}})
  adapter.sendPcm16(new Uint8Array(2));adapter.interrupt();await adapter.stop();await adapter.stop()
  assert.deepEqual(calls,['start','pcm','interrupt','stop'])
})
class InlineVideo extends EventTarget{
  #muted=false
  get muted(){return this.#muted}
  set muted(value){this.#muted=value}
  paused=true
  readyState=0
  playCalls=0
  async play(){
    this.playCalls++
    assert.equal(this.muted,true)
    this.paused=false
    this.dispatchEvent(new Event('playing'))
  }
}

test('Simli starts muted inline playback before the SDK waits for its first frame',async()=>{
  const video=new InlineVideo(),audio=new InlineVideo()
  const controller=new AbortController()
  let releaseFirstFrame,rejectFirstFrame
  const firstFrame=new Promise((resolve,reject)=>{releaseFirstFrame=resolve;rejectFirstFrame=reject})
  class Client{
    start(){
      video.addEventListener('playing',releaseFirstFrame,{once:true})
      return firstFrame
    }
    async stop(){rejectFirstFrame(Error('SDK stopped'))}
  }
  const connecting=connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true,signal:controller.signal})
  try{
    video.readyState=1
    video.dispatchEvent(new Event('loadedmetadata'))
    await Promise.resolve()
    assert.equal(video.playCalls,1)
    const renderer=await connecting
    video.paused=true
    video.dispatchEvent(new Event('canplay'))
    assert.equal(video.playCalls,1,'the startup listener is removed after the first frame')
    assert.equal(audio.playCalls,0)
    await renderer.stop()
  }finally{
    controller.abort()
    await connecting.catch(()=>{})
  }
})

test('Simli abort removes startup playback listeners even while SDK startup is pending',async()=>{
  const controller=new AbortController(),video=new InlineVideo(),audio=new InlineVideo()
  let rejectStart,stops=0
  class Client{
    start(){return new Promise((_,reject)=>{rejectStart=reject})}
    async stop(){stops++;rejectStart(Error('SDK stopped'))}
  }
  const connecting=connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true,signal:controller.signal})
  controller.abort()
  video.readyState=2
  video.dispatchEvent(new Event('loadedmetadata'))
  video.dispatchEvent(new Event('canplay'))
  await assert.rejects(connecting,/AVATAR_CANCELLED/)
  assert.equal(video.playCalls,0)
  assert.equal(stops,1)
})

function simliCleanupClock(){
  let time=0,id=0
  const tasks=new Map()
  return {
    tasks,
    scheduleTimer(fn,ms){tasks.set(++id,{fn,due:time+ms});return id},
    cancelTimer(key){tasks.delete(key)},
    advance(ms){
      const end=time+ms
      for(;;){
        const next=[...tasks].sort((a,b)=>a[1].due-b[1].due)[0]
        if(!next||next[1].due>end)break
        tasks.delete(next[0]);time=next[1].due;next[1].fn()
      }
      time=end
    }
  }
}
const drainSimliTasks=async()=>{for(let i=0;i<20;i++)await Promise.resolve()}

test('Simli cancellation settles even when SDK stop leaves start pending, and stale media stays muted',async()=>{
  const clock=simliCleanupClock(),controller=new AbortController(),video=new InlineVideo(),audio=new InlineVideo()
  let stops=0,outcome='pending'
  class Client{start(){return new Promise(()=>{})}stop(){stops++;return Promise.resolve()}}
  const connecting=connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true,signal:controller.signal,...clock})
  void connecting.then(()=>{outcome='connected'},error=>{outcome=error.message})
  controller.abort()
  assert.equal(stops,1,'stop sets the SDK cancellation flag synchronously')
  await drainSimliTasks();clock.advance(0);await drainSimliTasks()
  assert.equal(outcome,'AVATAR_CANCELLED')
  assert.equal(clock.tasks.size,0)
  for(const element of [video,audio]){
    element.srcObject={late:true};element.muted=false
    element.dispatchEvent(new Event('loadedmetadata'))
    assert.equal(element.srcObject,null)
    assert.equal(element.muted,true)
    assert.equal(Object.hasOwn(element,'muted'),true,'pending SDK startup cannot release the mute lock')
  }
})

test('Simli startup_error cannot enter the SDK retry loop before synchronous stop',async()=>{
  const clock=simliCleanupClock(),events=new Map()
  let rejectConnection,retries=0,stops=0,disconnections=0,outcome='pending',shouldStop=false
  class Client{
    on(event,fn){events.set(event,fn)}
    async start(){
      try{await new Promise((_,reject)=>{rejectConnection=reject})}
      catch(error){
        if(shouldStop)throw error
        await Promise.resolve()
        retries++
        throw Error('unexpected retry')
      }
    }
    async stop(){shouldStop=true;stops++;await Promise.resolve()}
  }
  const connecting=connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video:{},audio:{},onDisconnect:()=>disconnections++,...clock})
  void connecting.then(()=>{outcome='connected'},error=>{outcome=error.message})
  rejectConnection(Error('startup failed'))
  events.get('startup_error')()
  assert.equal(shouldStop,true)
  events.get('error')();events.get('stop')()
  await drainSimliTasks();clock.advance(0);await drainSimliTasks()
  assert.equal(retries,0)
  assert.equal(stops,1)
  assert.equal(disconnections,1)
  assert.equal(outcome,'SIMLI_TRANSPORT_CLOSED')
  assert.equal(clock.tasks.size,0)
})

test('late Simli startup cleans the same instance again without releasing an earlier mute guard',async()=>{
  const clock=simliCleanupClock(),controller=new AbortController(),video=new InlineVideo(),audio=new InlineVideo()
  let resolveStart,resolveFirstStop,stops=0,starts=0
  class Client{
    start(){starts++;return new Promise(resolve=>{resolveStart=resolve})}
    stop(){stops++;return stops===1?new Promise(resolve=>{resolveFirstStop=resolve}):Promise.resolve()}
  }
  const connecting=connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true,signal:controller.signal,...clock})
  void connecting.catch(()=>{})
  controller.abort()
  video.srcObject={late:true};audio.srcObject={late:true}
  resolveStart();await drainSimliTasks()
  resolveFirstStop();await drainSimliTasks();clock.advance(0);await drainSimliTasks()
  assert.equal(stops,2)
  assert.equal(Object.hasOwn(audio,'muted'),true,'first stop cannot unlock media while late cleanup is pending')
  clock.advance(0);await drainSimliTasks()
  await assert.rejects(connecting,/AVATAR_CANCELLED/)
  assert.equal(starts,1)
  assert.equal(video.srcObject,null);assert.equal(audio.srcObject,null)
  assert.equal(video.muted,true);assert.equal(audio.muted,true)
  assert.equal(Object.hasOwn(audio,'muted'),false)
  assert.equal(clock.tasks.size,0)
})

test('a hung Simli stop has a bounded local result and retains the old mute lock',async()=>{
  const clock=simliCleanupClock(),video=new InlineVideo(),audio=new InlineVideo()
  let stops=0,outcome='pending'
  class Client{async start(){}stop(){stops++;return new Promise(()=>{})}sendAudioData(){assert.fail('stopped instance sent audio')}}
  const renderer=await connectSimliAvatar({sdk:{SimliClient:Client,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true,...clock})
  const stopping=renderer.stop()
  void stopping.catch(error=>{outcome=error.message})
  assert.equal(renderer.stop(),stopping)
  clock.advance(1999);await drainSimliTasks();assert.equal(outcome,'pending')
  clock.advance(1);await drainSimliTasks();assert.equal(outcome,'SIMLI_STOP_TIMEOUT')
  audio.muted=false;video.muted=false
  assert.equal(audio.muted,true);assert.equal(video.muted,true)
  assert.throws(()=>renderer.sendPcm16(new Uint8Array(2)),/SIMLI_PCM_INVALID/)
  assert.equal(stops,1);assert.equal(clock.tasks.size,0)
})

test('real pilot bounds its stopping UI even if an SDK import never settles',async()=>{
  const source=readFileSync(new URL('../components/simli-dialogue-pilot.jsx',import.meta.url),'utf8')
  const stopSource=source.slice(source.indexOf('  function stop('),source.indexOf('  useImperativeHandle('))
  const clock=simliCleanupClock(),states=[],controller=new AbortController()
  let finishStart
  const current={controller,startSettled:new Promise(resolve=>{finishStart=resolve})},run={current}
  const stop=new Function('run','audio','video','report','setTimeout','clearTimeout','clearInterval',stopSource+';return stop')(
    run,{current:null},{current:null},state=>states.push(state),clock.scheduleTimer,clock.cancelTimer,()=>{})
  stop(current,'failed','SIMLI_SDK_TIMEOUT')
  assert.equal(controller.signal.aborted,true)
  assert.deepEqual(states,['stopping'])
  clock.advance(2500)
  assert.deepEqual(states,['stopping','unconfirmed'])
  assert.equal(run.current,current,'a timeout must not unlock another provider attempt')
  finishStart();await drainSimliTasks()
  assert.equal(states.at(-1),'failed')
  assert.equal(run.current,null,'known completed cleanup can finish the original stop')
  assert.equal(clock.tasks.size,0)
})

test('restoring the portrait after its one allowed connection shows the video has ended',async()=>{
  const source=readFileSync(new URL('../components/simli-dialogue-pilot.jsx',import.meta.url),'utf8')
  const start=source.slice(source.indexOf('async function start(fromSession=false)'),source.indexOf('    let settleStart'))
  const states=[]
  const build=new Function('available','automatic','onAutoAttempt','report','run','document','video','audio','blocked','consent','target',
    `${start}\nthrow Error('A second provider start was attempted')\n}\nreturn start`)
  const attempt=build(true,true,()=>false,state=>states.push(state),{}, {hidden:false},{current:{}},{current:{}},false,false,'coach')
  await attempt(true)
  assert.deepEqual(states,['ended'])
})
test('Sequencer publishes only synthetic destination, never microphone',async()=>{
  const calls=[],track={stop(){calls.push('track-stop')}}
  class Room{constructor(){this.localParticipant={publishTrack:async(t,opts)=>{assert.equal(t,track);assert.equal(opts.dtx,false);calls.push('publish')}}} on(){} async connect(){calls.push('connect')} async startAudio(){} async disconnect(){calls.push('disconnect')}}
  const context={createMediaStreamDestination:()=>({stream:{getAudioTracks:()=>[track]}})}
  const adapter=await connectSequencerAvatar({sdk:{Room,RoomEvent:{},Track:{Kind:{},Source:{Microphone:'mic-label'}}},session:{livekitUrl:'wss://example',livekitClientToken:'synthetic'},context,video:{},audio:{}})
  await adapter.stop();await adapter.stop();assert.deepEqual(calls,['connect','publish','track-stop','disconnect'])
})

test('Simli PCM sample is mono, bounded, signed little endian at 16kHz',()=>{
  const buffer={sampleRate:24000,numberOfChannels:2,length:6,getChannelData:()=>new Float32Array([1,1,1,-1,-1,-1])}
  const result=avatarSamplePcm16(buffer)
  assert.equal(result.length,8)
  const data=new DataView(result.buffer);assert.equal(data.getInt16(0,true),32767);assert.equal(data.getInt16(6,true),-32768)
  assert.throws(()=>avatarSamplePcm16(buffer,16),/AVATAR_SAMPLE_INVALID/)
})
test('Simli does not construct a session after cancellation',async()=>{
  const controller=new AbortController();controller.abort()
  await assert.rejects(connectSimliAvatar({sdk:{SimliClient:class{constructor(){assert.fail('no connection')}},LogLevel:{ERROR:1}},signal:controller.signal}),/AVATAR_CANCELLED/)
})
test('Sequencer rejects an unapproved WebSocket origin and ends its allocated session',async()=>{
  const calls=[]
  const fetcher=async(url,options)=>{calls.push(url);return {ok:true,json:async()=>options.method==='GET'?{liveCharacter:{id:'character',status:'active',runtimeStatus:'ready'}}:url.endsWith('/end')?{}:{sessionId:'session',livekitUrl:'wss://example.org',livekitClientToken:'short-lived'}}}
  await assert.rejects(startOwnerAvatarPilot(request('sequencer'),{env,fetcher}),/AVATAR_PROVIDER_RESPONSE/)
  assert.match(calls.at(-1),/\/session\/end$/)
})

test('Simli roles are pinned to the exact official Lukas and Caesar IDs; no arbitrary override or implicit role',async()=>{
  const expected={chatbot:'a36d66df-a23d-4569-996b-d0e990019857',coach:'efcb440b-6a24-4e79-a46a-764c1d4b751d'}
  assert.deepEqual(pilotPublicStatus(env).simli.avatars,{chatbot:'Lukas',coach:'Caesar'})
  const calls=[]
  const fetcher=async(url,options)=>{calls.push(JSON.parse(options.body));return {ok:true,json:async()=>({session_token:'mock-token'})}}
  for(const [target,faceId] of Object.entries(expected)){
    assert.equal(simliPresetForRole(target).faceId,faceId)
    const response=await startOwnerAvatarPilot(request('simli',target),{env:{...env,SIMLI_TEMPLATE_FACE_ID:'untrusted-legacy-id'},fetcher})
    assert.equal(response.target,target);assert.equal(calls.at(-1).faceId,faceId)
  }
  for(const invalid of [{...request('simli'),target:undefined},{...request('simli'),target:'other'},{...request('simli'),target:'__proto__'},{...request('simli'),target:'constructor'},{...request('simli'),faceId:'arbitrary'}]){
    await assert.rejects(startOwnerAvatarPilot(invalid,{env,fetcher:()=>assert.fail('network forbidden')}),/INVALID_PILOT_REQUEST/)
  }
  assert.equal(calls.length,2)
})

test('Sequencer readiness is read-only and refuses an unprepared or mismatched character without allocating',async()=>{
  const calls=[]
  for(const liveCharacter of [{id:'character',status:'active',runtimeStatus:'preparing'},{id:'other',status:'active',runtimeStatus:'ready'},null]){
    const fetcher=async(url,options)=>{calls.push({url,method:options.method});return {ok:true,json:async()=>({liveCharacter})}}
    await assert.rejects(startOwnerAvatarPilot(request('sequencer'),{env,fetcher}),/AVATAR_NOT_PREPARED/)
  }
  assert.equal(calls.length,3)
  assert.ok(calls.every(c=>c.method==='GET'&&c.url.endsWith('/live-characters/character')))
})
test('Sequencer readiness denies failed GET and accepts only active ready matching avatar',async()=>{
  const config={workspace:'workspace',character:'character',key:'fake'}
  await assert.rejects(checkSequencerPrepared(config,async()=>({ok:false})),/AVATAR_READINESS_UNAVAILABLE/)
  assert.equal(await checkSequencerPrepared(config,async()=>({ok:true,json:async()=>({liveCharacter:{id:'character',status:'active',runtimeStatus:'ready'}})})),true)
})

test('dialogue trial requires independent owner, free and privacy gates and a pinned role',async()=>{
  const {ownerSimliDialogueReady,ownerSimliDialogueRequestAllowed}=await import('../lib/coaching/live-avatar-pilot.mjs')
  const {startOwnerSimliDialogue}=await import('../lib/coaching/live-avatar-pilot-server.mjs')
  const full={...env,NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true'}
  const body={action:'start-dialogue',provider:'simli',target:'chatbot',freeOnly:true,nonSensitiveTest:true,privacyConsent:true}
  assert.equal(ownerSimliDialogueReady(full),true)
  assert.equal(ownerSimliDialogueReady(env),false)
  for(const key of ['HH_SIMLI_DIALOGUE_PRIVACY_APPROVED','HH_SIMLI_FREE_ACCOUNT_VERIFIED','NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT','HH_SIMLI_OWNER_DIALOGUE_PILOT']){
    await assert.rejects(startOwnerSimliDialogue(body,{env:{...full,[key]:''},fetcher:()=>assert.fail('network forbidden')}),/FREE_PILOT_DISABLED/)
  }
  for(const bad of [{...body,privacyConsent:false},{...body,target:'__proto__'},{...body,faceId:'x'},{...body,history:[]}])assert.equal(ownerSimliDialogueRequestAllowed(bad),false)
  const response=await startOwnerSimliDialogue(body,{env:full,fetcher:async(_url,opts)=>{
    assert.equal(JSON.parse(opts.body).faceId,'a36d66df-a23d-4569-996b-d0e990019857')
    return {ok:true,json:async()=>({session_token:'mock'})}
  }})
  assert.deepEqual(response,{provider:'simli',target:'chatbot',sessionToken:'mock'})
})
test('video mirror converts scheduled assistant PCM and drops pending packets on interruption',async()=>{
  const {createSimliSpeechRelay}=await import('../lib/coaching/simli-speech-relay.mjs')
  const queue=new Map(),packets=[]
  let seq=0,cleared=0,failed=0
  const relay=createSimliSpeechRelay({sendPcm16:bytes=>packets.push(bytes),interrupt:()=>cleared++},{
    scheduleTimer:(fn,delay)=>{const id=++seq;queue.set(id,{fn,delay});return id},
    cancelTimer:id=>queue.delete(id),onFailure:()=>failed++})
  const ctx={currentTime:1,state:'running'}
  relay.schedule(new Float32Array(2400).fill(.25),1.035,ctx)
  assert.equal(queue.size,1)
  const [id,task]=[...queue.entries()][0];assert.ok(task.delay>30&&task.delay<40);queue.delete(id);task.fn()
  assert.equal(packets[0].length,3200)
  relay.schedule(new Float32Array(12000),1.2,ctx)
  assert.ok(queue.size>1);relay.clear();assert.equal(queue.size,0);assert.equal(cleared,1)
  relay.schedule(new Float32Array(2400),5,ctx);assert.equal(failed,1)
  relay.schedule(new Float32Array(2400),1.1,ctx);assert.equal(queue.size,0)
})

test('Caesar synthetic video is blocked for every private opening source',async()=>{
  const {blocksSyntheticCoachAvatar}=await import('../lib/coaching/simli-speech-relay.mjs')
  const session={enabled:true,personaId:'caesar',courseSessionId:'life_direction'}
  assert.equal(blocksSyntheticCoachAvatar(session),false)
  for(const change of [
    {enabled:false},{personaId:'mira'},{courseSessionId:'clarity_day_1'},
    {liveContextAccess:'approved-ordinary-scope'},{clarityOpeningMemoryStageToken:'approved-clarity-scope'},
    {allowOpeningPrior:true,openingPrior:{topic:'reviewed synthetic topic'}},
  ])assert.equal(blocksSyntheticCoachAvatar({...session,...change}),true)
  for(const playback of [
    {pilotHasRecovery:true},{openingPrior:{topic:'reviewed synthetic topic'}},
    {contextSentKey:'already-sent-reference'},{claritySelection:{day:1}},
  ])assert.equal(blocksSyntheticCoachAvatar(session,playback),true)
})
test('Simli relay closes and sends no audio when the owning session changes to private after queuing',async()=>{
  const {createSimliSpeechRelay}=await import('../lib/coaching/simli-speech-relay.mjs')
  const pending=[],packets=[]
  let canSend=true,stops=0
  const relay=createSimliSpeechRelay({sendPcm16:packet=>packets.push(packet),interrupt(){}},{
    scheduleTimer:fn=>{pending.push(fn);return pending.length},
    cancelTimer(){},onFailure:()=>stops++,
  })
  const context={state:'running',currentTime:10}
  const sessionStillPermitsMirror=()=>canSend
  relay.schedule(new Float32Array(4800).fill(0.25),10,context,sessionStillPermitsMirror)
  assert.ok(pending.length)
  canSend=false
  pending.forEach(fn=>fn())
  assert.equal(packets.length,0)
  assert.equal(stops,1)
  canSend=true
  const scheduled=pending.length
  relay.schedule(new Float32Array(4800),10,context,sessionStillPermitsMirror)
  assert.equal(pending.length,scheduled)
})
test('Simli relay ignores a stale callback after clear even if timer cancellation loses a race',async()=>{
  const {createSimliSpeechRelay}=await import('../lib/coaching/simli-speech-relay.mjs')
  const callbacks=[],packets=[]
  const relay=createSimliSpeechRelay({sendPcm16:p=>packets.push(p),interrupt(){}},{
    scheduleTimer:fn=>{callbacks.push(fn);return callbacks.length},cancelTimer:()=>{}})
  const ctx={currentTime:1,state:'running'}
  relay.schedule(new Float32Array(2400),1.05,ctx)
  relay.clear();callbacks[0]()
  assert.equal(packets.length,0)
  relay.schedule(new Float32Array(2400),1.05,ctx)
  callbacks[1]();assert.equal(packets.length,1)
  relay.close()
})
test('Simli relay stops on late delivery or inability to clear provider buffer',async()=>{
  const {createSimliSpeechRelay}=await import('../lib/coaching/simli-speech-relay.mjs')
  for(const reason of ['late','interrupt']){
    let fire,failed=0,sent=0
    const ctx={currentTime:1,state:'running'}
    const relay=createSimliSpeechRelay({sendPcm16:()=>sent++,interrupt(){if(reason==='interrupt')throw Error('failed')}},{
      scheduleTimer:fn=>{fire=fn;return 1},cancelTimer:()=>{},onFailure:()=>failed++})
    relay.schedule(new Float32Array(2400),1.05,ctx)
    if(reason==='late'){ctx.currentTime=1.5;fire()}else{relay.clear();fire()}
    assert.equal(failed,1);assert.equal(sent,0)
    relay.schedule(new Float32Array(2400),1.55,ctx)
    assert.equal(failed,1)
  }
})

test('synthetic lab rejects arbitrary user payload and provider or face overrides',async()=>{
  const {pilotRequestAllowed}=await import('../lib/coaching/live-avatar-pilot.mjs')
  for(const provider of ['simli','sequencer']){
    const valid={action:'start',provider,syntheticOnly:true,freeOnly:true,...(provider==='simli'?{target:'coach'}:{})}
    assert.equal(pilotRequestAllowed(valid),true)
    for(const extra of [{history:[]},{text:'private'},{faceId:'arbitrary'},{sessionMode:'agent'},{maxSessionSeconds:1200}]){
      assert.equal(pilotRequestAllowed({...valid,...extra}),false)
    }
  }
})
import {createNativeCaesarMediaReceipt} from '../lib/coaching/native-caesar-media-receipt.mjs'

test('a formerly live owner portrait must fall back while fresh frames are absent',()=>{
 let now=0;const events=[]
 const receipt=createNativeCaesarMediaReceipt({now:()=>now,onChange:e=>events.push(e)})
 const status=()=>events.at(-1).status
 assert.equal(status(),'connecting')
 receipt.setRecovering(false);assert.equal(status(),'connecting')
 now=120;receipt.mark('frame');assert.equal(status(),'live')
 now=1000;receipt.setRecovering(true);assert.equal(status(),'recovering')
 now=1010;receipt.mark('simliSent');assert.equal(status(),'recovering')
 now=1020;receipt.mark('simliSpeaking');assert.equal(status(),'recovering')
 now=2000;receipt.setRecovering(false);assert.equal(status(),'live')
 assert.equal(events.at(-1).frame,120,'retain original first-frame timing')
 receipt.finish('failed','VIDEO_FRAME_UNAVAILABLE');receipt.setRecovering(false);assert.equal(status(),'failed')
})
test('recovery is not another provider session, and the paused video exposes the ordinary portrait',()=>{
 const src=readFileSync(new URL('../components/simli-dialogue-pilot.jsx',import.meta.url),'utf8')
 assert.match(src,/onRecovery:recovering=>\{[\s\S]*?current\.receipt\?\.setRecovering\(recovering\)/)
 assert.match(src,/opacity:state==='playing'\?1:state==='connecting'\|\|state==='recovering'\?0\.02:0/)
 assert.match(src,/if\(recovering&&element\.paused\)void Promise\.resolve\(\)\.then\(\(\)=>element\.play\(\)\)/)
})

test('decoded-frame watcher transitions live → recovering → live only after fresh frame progress, then bounded failure',async()=>{
 const {watchLukasVideo}=await import('../lib/coaching/lukas-video-evidence.mjs')
 let now=0,frameCallback,frameId=0
 const track={readyState:'live',muted:false}
 const video={srcObject:{getVideoTracks:()=>[track]},videoWidth:630,videoHeight:840,readyState:4,paused:false,ended:false,
  requestVideoFrameCallback(cb){frameCallback=cb;return ++frameId},cancelVideoFrameCallback(){frameCallback=null}}
 const events=[];const receipt=createNativeCaesarMediaReceipt({now:()=>now,onChange:e=>events.push(e)})
 const watcher=watchLukasVideo(video,{now:()=>now,recoveryMs:4000,onRecovery:r=>receipt.setRecovering(r),onFailure:()=>receipt.finish('failed','VIDEO_FRAME_UNAVAILABLE')})
 const frame=()=>{const cb=frameCallback;assert.ok(cb);cb()}
 try{
  now=10;frame();now=20;frame();await watcher.ready;receipt.mark('frame')
  assert.equal(events.at(-1).status,'live');assert.equal(watcher.isLive(),true)
  now=30;track.muted=true;frame()
  assert.equal(events.at(-1).status,'recovering');assert.equal(watcher.isLive(),false)
  track.muted=false;now=40;frame();assert.equal(events.at(-1).status,'recovering')
  now=50;frame();assert.equal(events.at(-1).status,'recovering')
  now=60;frame();assert.equal(events.at(-1).status,'live');assert.equal(watcher.isLive(),true)
  track.muted=true;now=70;frame();assert.equal(events.at(-1).status,'recovering')
  now=4070;frame();assert.equal(events.at(-1).status,'failed');assert.equal(watcher.isLive(),false)
 }finally{watcher.stop()}
})
