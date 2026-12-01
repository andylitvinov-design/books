import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {EventEmitter} from 'node:events'
import * as transport from '../lib/coaching/gemini-live-transport.mjs'
import {GEMINI_LIVE_PRIVATE_WEBSOCKET,supportsPrivateGeminiLiveModel} from '../lib/coaching/gemini-live-provider.mjs'
import {mayRenderPublicGeminiAudio} from '../lib/coaching/gemini-public-audio-regions.mjs'
import {validGeminiCoachApiKey} from '../lib/coaching/gemini-coach-text.mjs'
import {antiStressMiniScenario} from '../lib/coaching/anti-stress-course.mjs'
import {antiStressMiniVoice} from '../lib/coaching/anti-stress-mini.mjs'
import {applyAntiStressMiniSessionEvent,readAntiStressMiniSession,startAntiStressMiniSession} from '../lib/coaching/anti-stress-mini-session.mjs'
import {isMyCoachProtocolId} from '../lib/personal-coaching/protocol-archive.mjs'

const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
function actual(path,names,deps){
 const body=source(path).replace(/^import .*$/gm,'').replace(/^export /gm,'')
 return Function(...Object.keys(deps),body+'\nreturn {'+names.join(',')+'}')( ...Object.values(deps))
}
const key='AIza'+'synthetic'.repeat(5)
const env={HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED:'true',HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:'true',
 HH_COACH_ACQUAINTANCE_ENABLED:'false',HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'false',
 HH_GEMINI_FREE_API_KEY:key,HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID:'synthetic-qa-0123',
 HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER:'12345678901'}
const selection={country:'CA',locale:'es',personaId:'mira',stageId:'ground'}
const flush=async()=>{for(let i=0;i<40;i++)await Promise.resolve()}
function clock(){
 let stamp=1000000,serial=0
 const timers=new Map()
 return {now:()=>stamp,add:ms=>{stamp+=ms},setTimeout:(fn,delay)=>{const id=++serial;timers.set(id,{fn,at:stamp+delay});return id},
  clearTimeout:id=>timers.delete(id),tick(ms){stamp+=ms;for(const[id,row]of[...timers].sort((a,b)=>a[1].at-b[1].at)){
   if(row.at<=stamp&&timers.delete(id))row.fn()
  }},timers}
}
function proofHarness(time,overrides={}){
 const calls=[]
 const google=actual('lib/coaching/google-unbilled-project.mjs',['confirmsUnbilledGoogleKey','validGoogleProjectIdentity'],{URL})
 const proof=actual('lib/coaching/gemini-unbilled-project.mjs',
  ['authorizedAntiStressMiniFreeProject','authorizedAcquaintanceFreeProject','configuredAcquaintanceFreeProject','isVerifiedAcquaintanceFreeProject','consumeVerifiedAcquaintanceFreeProject'],
  {...google,GEMINI_FREE_LIVE_MODEL:'gemini-3.1-flash-live-preview',validGeminiCoachApiKey,supportsPrivateGeminiLiveModel,
   mayRenderPublicGeminiAudio,AbortSignal,Date:{now:time.now},process:{env:{}}})
 const fetcher=async(url,options)=>{
  calls.push(String(url))
  assert.equal(options.redirect,'error');assert.equal(options.cache,'no-store')
  assert.equal(options.headers.Authorization,'Bearer synthetic-read-token')
  const address=String(url)
  if(address.includes('apikeys.googleapis.com'))return Response.json({
   parent:'projects/12345678901/locations/global',name:'projects/12345678901/locations/global/keys/synthetic-key'})
  if(address.includes('cloudresourcemanager.googleapis.com'))return Response.json({
   name:'projects/12345678901',projectId:'synthetic-qa-0123',state:'ACTIVE'})
  return Response.json({name:'projects/synthetic-qa-0123/billingInfo',projectId:'synthetic-qa-0123',
   billingEnabled:overrides.billingEnabled??false,billingAccountName:''})
 }
 return {...proof,...google,calls,fetcher,getAccessToken:async()=> 'synthetic-read-token'}
}
function harness(options={}){
 const time=clock(),proof=proofHarness(time,options),frames=[],sockets=[],closes=[],settlements=[],reservations=[],attempts=[]
 let serial=0,balance=options.balance??2700,held=null,terminated=0
 const uuid=()=> '00000000-0000-4000-8000-'+String(++serial).padStart(12,'0')
 const actor={id:uuid(),claims:{}}
 actor.claims.sub=actor.id
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 const shared=actual('lib/app/coaching-free-day-quota.js',['sharedFreeCoachingAllowanceEnabled'],{process:{env:{}}})
 const adapter=actual('lib/app/acquaintance-free-allowance.js',['createAcquaintanceFreeAllowance'],{
  randomUUID:uuid,AppError,isMyCoachProtocolId,consumeVerifiedAcquaintanceFreeProject:proof.consumeVerifiedAcquaintanceFreeProject,
  sharedFreeCoachingAllowanceEnabled:shared.sharedFreeCoachingAllowanceEnabled,Date:{now:time.now},process:{env:{}},
  transaction:async(_config,owner,fn)=>{
   assert.equal(owner,actor)
   const before={balance,held}
   try{return await fn({})}catch(error){balance=before.balance;held=before.held;throw error}
  },
  reserveTrustedFreeCoachingTime:async(_db,operationId,protocolId,maxSeconds,settings)=>{
   assert.equal(settings.startDelaySeconds,12);assert.equal(settings.withSnapshot,true)
   if(options.busy||held)throw new AppError('COACHING_FREE_DAILY_BUSY',409)
   if(!balance)throw new AppError('COACHING_FREE_DAILY_LIMIT',409)
   const reservedSeconds=Math.min(balance,maxSeconds),started=time.now()
   balance-=reservedSeconds;held={operationId,protocolId}
   const result={expiresAtMs:started+(reservedSeconds+12)*1000,reservedSeconds,remainingSeconds:balance,
    startDelaySeconds:12,resetAt:'2026-12-02T05:00:00.000Z',timezone:'America/Toronto'}
   reservations.push({operationId,protocolId,maxSeconds,result})
   if(options.advanceAfterReserve)time.add(options.advanceAfterReserve)
   return result
  },
  settleTrustedFreeCoachingTime:async(_db,operationId,protocolId,elapsedMs,{observedEndMs})=>{
   assert.equal(operationId,held.operationId);assert.equal(protocolId,held.protocolId)
   const last=reservations.at(-1)
   assert.ok(observedEndMs<=last.result.expiresAtMs)
   balance+=last.result.reservedSeconds-Math.ceil(elapsedMs/1000)
   settlements.push({operationId,protocolId,elapsedMs,observedEndMs});held=null
   return 'settled'
  }
 }).createAcquaintanceFreeAllowance({},actor,{env})
 const upstream=actual('lib/coaching/gemini-live-upstream.mjs',['openGeminiLiveUpstream'],{
  GEMINI_LIVE_PRIVATE_WEBSOCKET,WebSocket:class{constructor(){throw Error('REAL_NETWORK_FORBIDDEN')}}})
 const renderer=actual('lib/coaching/acquaintance-gemini-live.mjs',['renderAuthoredGeminiLiveLine'],{
  ...transport,...upstream,Buffer,setTimeout:time.setTimeout,clearTimeout:time.clearTimeout,
  suspectSpokenLanguage:()=>false,Date:{now:time.now}
 })
 const connectGemini=(_url,settings)=>{
  assert.equal(settings.headers['x-goog-api-key'],key)
  if(options.constructorFailure)throw Error('synthetic constructor failure')
  const socket=new EventEmitter(),local=[]
  sockets.push(socket)
  let line='',pcm=false
  const receive=frame=>Promise.resolve().then(()=>socket.emit('message',JSON.stringify(frame)))
  const reply=()=>{
   time.add(options.activeMs??750)
   receive({serverContent:{outputTranscription:{text:line},turnComplete:true,
    modelTurn:{parts:[{inlineData:{mimeType:'audio/pcm;rate=24000',data:Buffer.alloc(4800,13).toString('base64')}}]}}})
   if(pcm)receive({serverContent:{inputTranscription:{text:'Sí, probemos con la silla.',finished:true}}})
   receive({sessionResumptionUpdate:{resumable:true,newHandle:'synthetic-handle-'+sockets.length}})
  }
  socket.close=(code)=>{
   closes.push(code)
   if(options.dropClose)return
   Promise.resolve().then(()=>socket.emit('close',options.closeCode??code))
  }
  socket.terminate=()=>{
   terminated++
   if(!options.dropClose)Promise.resolve().then(()=>socket.emit('close',1006))
  }
  socket.send=raw=>{
   const frame=JSON.parse(raw);frames.push(frame);local.push(frame)
   if(frame.setup){
    time.add(options.setupMs??0)
    if(options.setupFailure)Promise.resolve().then(()=>socket.emit('error',Error('setup failed')))
    else if(!options.hangSetup)receive({setupComplete:{}})
    return
   }
   if(frame.realtimeInput?.audio){
    if(options.firstSendFailure)throw Error('first PCM failed')
    pcm=true;return
   }
   if(frame.clientContent){
    const text=frame.clientContent.turns[0].parts.at(-1).text
    const prefix=text.includes('Exact test coach line: ')?'Exact test coach line: ':'Exact server-issued line to speak: '
    line=JSON.parse(text.split(prefix)[1].split('. Only the actual human')[0])
    if(prefix==='Exact test coach line: ')return
    if(options.firstSendFailure)throw Error('first continuation failed')
   }
   if(frame.clientContent||frame.realtimeInput?.activityEnd){
    if(options.activeFailure){Promise.resolve().then(()=>socket.emit('error',Error('active failed')));return}
    if(!options.hangActive)reply()
   }
  }
  Promise.resolve().then(()=>socket.emit('open'))
  return socket
 }
 const mini=actual('lib/coaching/anti-stress-mini-free-live.mjs',
  ['runAntiStressMiniSyntheticLive','runAntiStressMiniSyntheticSession'],{
  ...proof,authorizedAntiStressMiniFreeProject:proof.authorizedAntiStressMiniFreeProject,
  ...renderer,Buffer,AbortSignal,Date:{now:time.now},process:{env:{}},randomUUID:uuid,
  validGeminiCoachApiKey,mayRenderPublicGeminiAudio,antiStressMiniScenario,antiStressMiniVoice,
  applyAntiStressMiniSessionEvent,readAntiStressMiniSession,startAntiStressMiniSession,
  sleep:async ms=>time.add(ms),gunzipSync:()=>Buffer.alloc(16000,30),
  voiceFixtures:{fixtures:{es:{phrase:'Sí, probemos con la silla.',pcmGzip:['c3ludGhldGlj']}}}
 })
 const transportOptions={env,getAccessToken:proof.getAccessToken,fetcher:proof.fetcher,connectGemini,now:time.now,
  reserveAttempt:async()=>attempts.push(time.now()),reserveConnection:adapter.reserveConnection,
  settleConnection:async(binding,receipt)=>{closes.push(receipt);return adapter.settleConnection(binding,receipt)}}
 return {time,proof,frames,sockets,closes,settlements,reservations,attempts,adapter,renderer,mini,actor,transportOptions,connectGemini,
  balance:()=>balance,held:()=>held,terminated:()=>terminated,
  run:override=>mini.runAntiStressMiniSyntheticLive(selection,{...transportOptions,...override})}
}

test('Mini has its own switch and actual one-use Google proof without the acquaintance prerequisite',async()=>{
 const h=harness(),p=h.proof
 const verified=await p.authorizedAntiStressMiniFreeProject({env,country:'CA',getAccessToken:p.getAccessToken,fetcher:p.fetcher})
 assert.equal(verified.provider,'gemini_live_free');assert.equal(Object.isFrozen(verified),true)
 assert.equal(p.calls.length,3);assert.equal(p.isVerifiedAcquaintanceFreeProject(verified),true)
 assert.equal(p.isVerifiedAcquaintanceFreeProject({...verified}),false)
 assert.equal(p.consumeVerifiedAcquaintanceFreeProject(verified).expiresAtMs,h.time.now()+30000)
 assert.equal(p.consumeVerifiedAcquaintanceFreeProject(verified),false)
 assert.equal(p.configuredAcquaintanceFreeProject(env,'CA'),null)
 await assert.rejects(p.authorizedAcquaintanceFreeProject({env,country:'CA'}),/ACQUAINTANCE_FREE_UNAVAILABLE/)
})

test('Mini proof retains region, paid-key, billing, freshness and own-flag vetoes',async()=>{
 const h=harness(),p=h.proof,base={env,country:'CA',getAccessToken:p.getAccessToken,fetcher:p.fetcher}
 for(const override of [{env:{...env,HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED:'false'}},
  {env:{...env,HH_GEMINI_PAID_API_KEY:key}},{country:'GB'}]){
  await assert.rejects(p.authorizedAntiStressMiniFreeProject({...base,...override}),/MINI_FREE_TRIAL_UNAVAILABLE/)
 }
 assert.equal(p.calls.length,0)
 const billed=harness({billingEnabled:true})
 await assert.rejects(billed.run(),/MINI_FREE_PROJECT_UNVERIFIED/)
 assert.equal(billed.reservations.length,0);assert.equal(billed.sockets.length,0)
 const verified=await p.authorizedAntiStressMiniFreeProject(base)
 h.time.add(30001)
 assert.equal(p.isVerifiedAcquaintanceFreeProject(verified),false)
 assert.equal(p.consumeVerifiedAcquaintanceFreeProject(verified),false)
})

test('authored continuation is active Free content; setup is excluded and actual normal close is required',async()=>{
 const h=harness({setupMs:5000})
 const result=await h.run()
 assert.equal(result.provider,'gemini_live_free');assert.ok(result.audio.data.length)
 assert.equal(h.reservations.length,1);assert.equal(h.reservations[0].maxSeconds,18)
 assert.equal(h.settlements.length,1);assert.equal(h.settlements[0].elapsedMs,1000)
 const receipt=h.closes.find(value=>value&&typeof value==='object')
 assert.equal(receipt.elapsedMs,750)
 assert.equal(h.closes[0],1000);assert.equal(h.balance(),2699);assert.equal(h.held(),null)
 assert.equal(h.terminated(),0);assert.equal(h.time.timers.size,0)
 assert.equal(h.adapter.snapshot().busy,false)
 assert.doesNotMatch(JSON.stringify(h.frames),new RegExp(h.actor.id))
})

test('the full six-stage Mini retains its 180s clock, same protocol, fixed PCM and fractional carry',async()=>{
 const h=harness({activeMs:250}),released=[]
 const {stageId,...sessionSelection}=selection
 const result=await h.mini.runAntiStressMiniSyntheticSession(sessionSelection,{...h.transportOptions,
  wait:async ms=>h.time.add(ms),onStage:stage=>released.push(stage.stageId)})
 assert.deepEqual(released,['contact','state','need','resource','ground','integration'])
 assert.equal(result.deadlineAt-result.startedAt,180000);assert.equal(result.endedAt,result.deadlineAt)
 assert.equal(h.reservations.length,6);assert.equal(h.settlements.length,6)
 assert.equal(new Set(h.reservations.map(row=>row.protocolId)).size,1)
 assert.ok(h.reservations.every(row=>row.maxSeconds<=18))
 assert.equal(h.balance(),2698)
 assert.deepEqual(h.closes.filter(value=>value&&typeof value==='object').map(row=>row.elapsedMs),Array(6).fill(250))
 assert.equal(h.frames.filter(frame=>frame.setup).length,6)
 assert.ok(h.frames.some(frame=>frame.realtimeInput?.audio))
 assert.equal(h.proof.calls.length,18)
 assert.equal(h.time.timers.size,0)
})

test('busy and exhausted shared accounts cannot construct a provider socket',async()=>{
 for(const options of [{busy:true},{balance:0}]){
  const h=harness(options)
  await assert.rejects(h.run(),/COACHING_FREE_DAILY_(BUSY|LIMIT)/)
  assert.equal(h.sockets.length,0);assert.equal(h.settlements.length,0)
  assert.equal(h.reservations.length,0)
 }
 const h=harness()
 await assert.rejects(h.run({reserveConnection:undefined}),/MINI_FREE_TRIAL_UNAVAILABLE/)
 assert.equal(h.proof.calls.length,0);assert.equal(h.sockets.length,0)
})

test('setup and failed first sends settle zero only after an observed socket close',async()=>{
 for(const options of [{setupFailure:true},{firstSendFailure:true},{constructorFailure:true}]){
  const h=harness(options)
  await assert.rejects(h.run(),/GEMINI_LIVE_UNAVAILABLE/)
  assert.equal(h.settlements.length,1);assert.equal(h.settlements[0].elapsedMs,0)
  assert.equal(h.balance(),2700);assert.equal(h.held(),null)
  assert.equal(h.time.timers.size,0)
 }
})

test('abnormal active close keeps the reserve and cannot advance to another stage',async()=>{
 const h=harness({closeCode:1006}),{stageId,...sessionSelection}=selection
 await assert.rejects(h.mini.runAntiStressMiniSyntheticSession(sessionSelection,{...h.transportOptions,
  wait:async ms=>h.time.add(ms),onStage:()=>assert.fail('ambiguous stage released')}),/GEMINI_LIVE_UNAVAILABLE/)
 assert.equal(h.sockets.length,1);assert.equal(h.settlements.length,0)
 assert.ok(h.held());assert.equal(h.balance(),2682)
 assert.equal(h.closes.at(-1),null)
})

test('unknown close is bounded, keeps the reserve, and late close cannot mint a refund',async()=>{
 const h=harness({dropClose:true})
 const pending=assert.rejects(h.run(),/GEMINI_LIVE_UNAVAILABLE/)
 await flush()
 assert.equal(h.closes[0],1000);assert.equal(h.settlements.length,0)
 h.time.tick(2000);await pending
 assert.equal(h.closes.at(-1),null);assert.ok(h.held());assert.equal(h.balance(),2682)
 h.sockets[0].emit('close',1000);await flush()
 assert.equal(h.settlements.length,0);assert.equal(h.time.timers.size,0)
})

test('active error is not a known-zero or refundable close',async()=>{
 const h=harness({activeFailure:true})
 await assert.rejects(h.run(),/GEMINI_LIVE_UNAVAILABLE/)
 assert.equal(h.settlements.length,0);assert.ok(h.held());assert.equal(h.closes.at(-1),null)
})

test('a reduced daily grant caps every received frame even when its timer is late',async()=>{
 const h=harness({balance:1,activeMs:2000})
 await assert.rejects(h.run(),/GEMINI_LIVE_UNAVAILABLE/)
 assert.equal(h.settlements.length,1);assert.equal(h.settlements[0].elapsedMs,1000)
 assert.equal(h.closes.find(value=>value&&typeof value==='object').elapsedMs,1000)
 assert.equal(h.balance(),0);assert.equal(h.held(),null)
 assert.equal(h.time.timers.size,0)
})

test('a stale proof while waiting for the account lock rolls back before socket construction',async()=>{
 const h=harness({advanceAfterReserve:30001})
 await assert.rejects(h.run(),/COACHING_FREE_DAY_UNAVAILABLE/)
 assert.equal(h.sockets.length,0);assert.equal(h.balance(),2700);assert.equal(h.held(),null)
 assert.equal(h.settlements.length,0)
})

test('static authored playback keeps its default close and never creates a daily reservation',async()=>{
 const h=harness()
 const result=await h.renderer.renderAuthoredGeminiLiveLine({provider:'gemini_live_free',apiKey:key,model:'gemini-3.1-flash-live-preview'},
  {locale:'es',voice:{voiceName:'Gacrux',instruction:'fixed public voice'},opening:{text:'Texto editorial fijo.',continuing:true},
   authorizeTransport(){},connectGemini:h.connectGemini})
 assert.ok(result.audio.data.length);assert.equal(h.reservations.length,0)
 assert.equal(h.settlements.length,0);assert.equal(h.terminated(),1)
 assert.equal(h.balance(),2700)
})

test('the actual Mini endpoint requires the shared flag and allowance adapter before rate or provider work',async()=>{
 const factories=[],rates=[],runs=[]
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 const {createAntiStressMiniProbeHandler}=actual('lib/app/anti-stress-mini-probe.mjs',['createAntiStressMiniProbeHandler'],{
  AppError,PRIVATE_HEADERS:{'Cache-Control':'private, no-store'},readBody:async()=>({locale:'es',personaId:'mira'}),
  safeError:error=>({code:error.code??'INTERNAL',status:error.status??500}),
  PUBLIC_COACH_PERSONA_IDS:['mira'],mayRenderPublicGeminiAudio,Response,process:{env:{}}
 })
 const id='00000000-0000-4000-8000-000000000001'
 const services={getConfig:()=>({}),sameOrigin(){},auth:()=>({verified:async()=>({id}),apply:value=>value}),
  owner:()=>true,country:()=>'CA',token:()=>async()=> 'synthetic-token',enabled:()=>true,
  reserve:async()=>rates.push(true),run:async()=>runs.push(true)}
 const request={method:'POST',headers:{get:()=>id}}
 assert.equal((await createAntiStressMiniProbeHandler(services)(request)).status,503)
 assert.equal((await createAntiStressMiniProbeHandler({...services,allowance:()=>{factories.push(true);return {}}})(request)).status,503)
 assert.equal((await createAntiStressMiniProbeHandler({...services,enabled:()=>false,allowance:()=>{factories.push(true);return {}}})(request)).status,503)
 assert.equal(factories.length,1);assert.equal(rates.length,0);assert.equal(runs.length,0)
 const disabled=actual('app/api/app/my-coach/anti-stress-mini/probe/route.js',['POST'],{
  process:{env:{HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED:'true'}},
  NextResponse:{json(){}},getAppConfig(){},requireSameOrigin(){},createRequestAuth(){},consumeRate(){},consumeRateBatch(){},
  acquaintanceCountry(){},practitionerEmailAllowed(){},createAntiStressMiniProbeHandler:value=>value,
  createMiniGoogleReadToken(){},runAntiStressMiniSyntheticSession(){},geminiLiveTokenQuota(){},
  createAcquaintanceFreeAllowance:services.allowance,sharedFreeCoachingAllowanceEnabled:()=>false
 }).POST
 assert.equal(disabled.enabled({}),false)
 const enabledEnv={HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED:'true',HH_COACH_SHARED_FREE_ALLOWANCE_ENABLED:'true'}
 const factory=()=> 'actual-adapter-marker'
 const enabled=actual('app/api/app/my-coach/anti-stress-mini/probe/route.js',['POST'],{
  process:{env:enabledEnv},NextResponse:{json(){}},getAppConfig(){},requireSameOrigin(){},createRequestAuth(){},
  consumeRate(){},consumeRateBatch(){},acquaintanceCountry(){},practitionerEmailAllowed(){},
  createAntiStressMiniProbeHandler:value=>value,createMiniGoogleReadToken(){},runAntiStressMiniSyntheticSession(){},geminiLiveTokenQuota(){},
  createAcquaintanceFreeAllowance:factory,sharedFreeCoachingAllowanceEnabled:()=>true
 }).POST
 assert.equal(enabled.enabled({}),true);assert.equal(enabled.allowance,factory)
 enabledEnv.HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED='false'
 assert.equal(enabled.enabled({}),false)
})

test('failed first fixture PCM and VAD alone are zero after actual close',async()=>{
 const h=harness({firstSendFailure:true}),{stageId,...sessionSelection}=selection
 await assert.rejects(h.mini.runAntiStressMiniSyntheticSession(sessionSelection,{...h.transportOptions,
  wait:async ms=>h.time.add(ms)}),/GEMINI_LIVE_UNAVAILABLE/)
 assert.ok(h.frames.some(frame=>frame.realtimeInput?.activityStart))
 assert.equal(h.sockets.length,1);assert.equal(h.settlements.length,1)
 assert.equal(h.settlements[0].elapsedMs,0);assert.equal(h.balance(),2700);assert.equal(h.held(),null)
})

test('a setup hang closes after its bounded setup window and cannot create an active receipt',async()=>{
 const h=harness({hangSetup:true})
 const pending=assert.rejects(h.run(),/GEMINI_LIVE_UNAVAILABLE/)
 await flush()
 assert.equal(h.sockets.length,1);assert.equal(h.settlements.length,0)
 h.time.tick(12000);await pending
 assert.equal(h.settlements.length,1);assert.equal(h.settlements[0].elapsedMs,0)
 assert.equal(h.balance(),2700);assert.equal(h.time.timers.size,0)
})

test('the shared verifier preserves independent acquaintance and public editorial configuration',async()=>{
 const h=harness(),p=h.proof
 const acqEnv={...env,HH_COACH_ACQUAINTANCE_ENABLED:'true',HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED:'true',
  HH_MY_COACH_ANTI_STRESS_MINI_SYNTHETIC_ENABLED:'false'}
 const config=await p.authorizedAcquaintanceFreeProject({env:acqEnv,country:'CA',
  getAccessToken:p.getAccessToken,fetcher:p.fetcher})
 assert.equal(config.apiKey,key);assert.equal(config.model,'gemini-3.1-flash-live-preview')
 assert.equal(Object.hasOwn(config,'provider'),false)
 assert.equal(p.isVerifiedAcquaintanceFreeProject(config),true)
 assert.equal(p.calls.length,3)
 assert.equal(p.configuredAcquaintanceFreeProject({...acqEnv,HH_GEMINI_API_KEY:key},'CA'),null)
})
