import {parseEditorialCoachArchivePath} from '../lib/coaching/editorial-coach-archive.mjs'
import {getCoachModulePackage} from '../lib/coaching/coach-modules/public-index.mjs'
import {coachModuleGreetingIdentity,isModuleGreetingVersion} from '../lib/coaching/coach-modules/recorded-greeting.mjs'
import {SPECIALIST_COPY,specialistAudioPath} from '../lib/coaching/express-analysis-specialist.mjs'
import {coachSpokenText} from '../lib/coaching/coach-spoken-text.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {myCoachFishVoice,myCoachFishProsody,normalizeMyCoachFishRequest} from '../lib/coaching/my-coach-fish-voice.mjs'
import {normalizeGoogleChirpInput} from '../lib/coaching/my-coach-google-chirp.mjs'
import {normalizeGeminiCoachTtsInput} from '../lib/coaching/gemini-coach-tts.mjs'
import {approvedGeminiVoice,lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {normalizeFishTtsInput} from '../lib/personal-coaching/fish-tts-contract.mjs'
import {prepareDirectCoachRecovery,confirmDirectCoachRecovery,directCoachRecoveryScope,requireDirectCoachRecovery,
 issuePersonalCoachRecovery,requirePersonalCoachRecovery} from '../lib/coaching/coach-session-recovery.mjs'
import {createCoachDirectRecoveryClient} from '../lib/coaching/coach-direct-recovery-client.mjs'

const key='synthetic-tts-recovery-key-not-a-production-secret'
const actor={id:'10000000-0000-4000-8000-000000000001',claims:{session_id:'synthetic-login-1'}}
const scope={personaId:'sofia',courseSessionId:'goal_result',courseScenarioVersion:'synthetic-goal-v1',
 sessionId:'20000000-0000-4000-8000-000000000002',protocolId:'30000000-0000-4000-8000-000000000003'}
const context={key,actor}
function proofFor(selection=scope,{decision=null,now=Date.now()}={}){
 const proofContext={...context,decision,now}
 const prepared=prepareDirectCoachRecovery(selection,proofContext)
 return confirmDirectCoachRecovery(selection,prepared.challenge,{...proofContext,confirmed:true})
}
function headersFor(selection=scope,proof=proofFor(selection)){
 return new Headers({'x-hh-account-id':actor.id,'x-hh-coach-session-id':selection.sessionId,
  'x-hh-coach-recovery':proof,'x-hh-coach-protocol-id':selection.protocolId,
  ...(selection.draftId?{'x-hh-coach-draft-id':selection.draftId,'x-hh-coach-recovery-mode':selection.mode}:{})})
}
const speechInput=(provider='fish_free')=>({provider,personaId:scope.personaId,locale:'en',text:'Synthetic current-session reply.',
 courseSessionId:scope.courseSessionId,courseScenarioVersion:scope.courseScenarioVersion,
 voiceConsent:true,cloudVoiceConsent:true,
 ...(['fish_free','gemini_tts_free'].includes(provider)?{trainingUseConsent:true}:{}),
 ...(provider.startsWith('gemini_tts_')?{voiceName:lockedCoachSessionVoice(scope.personaId,'en')}:{}),
})
const request=(input,headers=headersFor())=>({input,headers,signal:new AbortController().signal})

function harness(provider='fish_free',{currentActor=actor,decision='synthetic-current-decision',revoked=false}={}){
 const source=readFileSync(new URL('../app/api/app/my-coach/voice/synthesize/route.js',import.meta.url),'utf8')
 const route=source.slice(source.indexOf('const myCoachDynamicSpeechEnabled='))
 const calls=[]
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 class NextResponse{constructor(body,options){this.body=body;this.status=options.status}static json(body,options){return {body,status:options?.status??200}}}
 const context={AppError,NextResponse,process:{env:{}},AbortSignal,getAppConfig:()=>({encryptionKey:key}),requireSameOrigin:()=>{},createRequestAuth:()=>({verified:async()=>currentActor,apply:x=>x}),consumeRate:async(_config,value)=>calls.push({rate:value.op}),readBody:async request=>{calls.push({bodyRead:true});return request.input},safeError:e=>({code:e.code,status:e.status}),PRIVATE_HEADERS:{},GOOGLE_PROVIDER:'google_chirp3_hd',GOOGLE_TTS_GLOBAL_DAILY_LIMIT:1,googleChirpConfig:()=>provider==='google_chirp3_hd'?{}:null,myCoachFishConfig:()=>({key:'test',model:'synthetic'}),myCoachFishVoice,myCoachFishProsody,normalizeMyCoachFishRequest,normalizeGoogleChirpInput,normalizeGeminiCoachTtsInput,
  geminiCoachTtsConfig:(_env,wanted)=>wanted===provider?{provider}:null,
  synthesizeGeminiCoachTts:async({input})=>{calls.push({synthesis:provider,text:input.text});return Buffer.from('synthetic-wav')},
  synthesizeGoogleChirp:async({input})=>{calls.push({synthesis:provider,text:input.text});return Buffer.from('synthetic-mp3')},
  directCoachRecoveryScope,requireDirectCoachRecovery,
  readDirectCoachDraftDecision:async()=>{calls.push({decisionRead:true});if(revoked)throw Error('CONSENT_WITHDRAWN');return decision},
  fetch:async(_url,options)=>{calls.push({payload:JSON.parse(options.body)});return {ok:true,body:'synthetic',headers:{get:()=> 'audio/mpeg'}}}}
 const code=route.replaceAll('export async function ','async function ')
 // Evaluate the module body once: GET and POST share the same lexical bindings.
 const handlers=vm.runInNewContext(`${code}; ({post:POST,get:GET})`,context)
 return {...handlers,calls}
}
test('retired My Coach synthesis cannot reopen Fish from consent or a stale configured voice',async()=>{
 const {post,get,calls}=harness()
 const base=speechInput()
 for(const input of [base,{...base,trainingUseConsent:false},{...base,preview:true}]){
  const response=await post(request(input))
  assert.equal(response.status,503)
  assert.equal(response.body.error,'MY_COACH_TTS_DISABLED')
 }
 const metadata=await get(request(base))
 assert.equal(metadata.body.available,false)
 assert.equal(metadata.body.provider,null)
 assert.equal(metadata.body.geminiTtsFreeAvailable,false)
 assert.equal(metadata.body.geminiTtsPaidAvailable,false)
 assert.equal(calls.length,0,'no body, quota or provider work')
})

test('a stale Google configuration cannot reopen Fish or switch a My Coach request',async()=>{
 const {post,calls}=harness('google_chirp3_hd')
 const response=await post(request({provider:'fish_free'}))
 assert.equal(response.status,503)
 assert.equal(calls.length,0)
})
for(const provider of ['fish_free','google_chirp3_hd','gemini_tts_free','gemini_tts_paid']){
 test(provider+' cannot reopen My Coach dynamic speech with a valid S00 or changed scope',async()=>{
  const denied=[
   new Headers({'x-hh-account-id':actor.id}),
   headersFor(scope,'not-a-proof'),
   headersFor(scope,proofFor(scope,{now:Date.now()-2*60*60_000})),
   headersFor({...scope,protocolId:'40000000-0000-4000-8000-000000000004'},proofFor()),
   headersFor({...scope,sessionId:'50000000-0000-4000-8000-000000000005'},proofFor()),
   new Headers({...Object.fromEntries(headersFor()),'x-hh-account-id':'other-owner'}),
  ]
  for(const headers of denied){
   const {post,calls}=harness(provider)
   assert.equal((await post(request(speechInput(provider),headers))).status,503)
   assert.equal(calls.length,0)
  }
  for(const change of [{personaId:'mira'},{courseSessionId:'goal_plan'},{courseScenarioVersion:'other-version'}]){
   const {post,calls}=harness(provider)
   assert.equal((await post(request({...speechInput(provider),...change}))).status,503)
   assert.equal(calls.length,0)
  }
  const login=harness(provider,{currentActor:{...actor,claims:{session_id:'replacement-login'}}})
  assert.equal((await login.post(request(speechInput(provider)))).status,503)
  assert.equal(login.calls.length,0)
  const valid=harness(provider)
  assert.equal((await valid.post(request(speechInput(provider)))).status,503)
  assert.equal(valid.calls.length,0)
 })
}
test('private saved decisions stay unread when the retired My Coach speech route is unavailable',async()=>{
 const resumed={...scope,draftId:scope.protocolId,mode:'continue'}
 const headers=headersFor(resumed,proofFor(resumed,{decision:'synthetic-current-decision'}))
 for(const options of [{decision:'replaced-decision'},{revoked:true},{}]){
  const {post,calls}=harness('fish_free',options)
  const response=await post(request(speechInput(),headers))
  assert.equal(response.status,503)
  assert.equal(calls.filter(x=>x.decisionRead).length,0)
  assert.equal(calls.filter(x=>x.rate||x.payload||x.synthesis).length,0)
 }
})
test('My Coach cannot generate a dynamic Gemini preview from stale voice preferences',async()=>{
 for(const provider of ['gemini_tts_free','gemini_tts_paid']){
  const {post,calls}=harness(provider)
  const input=speechInput(provider)
  delete input.text
  delete input.courseSessionId
  delete input.courseScenarioVersion
  assert.equal((await post(request({...input,preview:true},new Headers()))).status,503)
  assert.equal(calls.filter(x=>x.synthesis).length,0)
  assert.equal(calls.some(x=>x.decisionRead),false)
  const count=calls.length
  assert.equal((await post(request({...input,preview:true,text:'Unapproved input'},new Headers()))).status,503)
  assert.equal(calls.length,count)
 }
})
function personalHarness({currentActor=actor,current={id:scope.protocolId,status:'active',schemeKey:'synthetic-method',recoveryEpoch:'epoch-1'}}={}){
 const source=readFileSync(new URL('../app/api/app/coaching/voice/synthesize/route.js',import.meta.url),'utf8')
 const calls=[]
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 class NextResponse{constructor(body,options){this.body=body;this.status=options.status}static json(body,options){return {body,status:options?.status??200}}}
 const sandbox={AppError,NextResponse,PRIVATE_HEADERS:{},process:{env:{}},getAppConfig:()=>({encryptionKey:key}),requireSameOrigin:()=>{},
  createRequestAuth:()=>({verified:async()=>currentActor,apply:x=>x}),coachingVoiceEnabled:()=>true,
  readBody:async request=>request.input,normalizeFishTtsInput,fishTtsConfig:()=>({key:'test',referenceId:'synthetic-voice',model:'synthetic'}),
  readPersonalCoaching:async()=>({course:{current}}),requirePersonalCoachRecovery,
  consumeRate:async()=>calls.push('rate'),fetch:async()=>{calls.push('provider');return {ok:true,body:'synthetic'}},safeError:e=>({code:e.code||'UNEXPECTED_TEST_ERROR',status:e.status||500})}
 return {post:vm.runInNewContext(source.slice(source.indexOf('export async function POST(')).replace('export async function ','async function ')+';POST',sandbox),calls,current}
}
test('Personal Coaching speech binds the current owner login, session and traversal before egress',async()=>{
 const input={sessionId:scope.protocolId,locale:'en',text:'Synthetic reply.',voiceConsent:true,cloudVoiceConsent:true}
 const original=personalHarness()
 const proof=issuePersonalCoachRecovery(original.current,context)
 const headers=new Headers({'x-hh-account-id':actor.id,'x-hh-coach-recovery':proof})
 assert.equal((await original.post(request(input,headers))).status,200)
 assert.equal(original.calls.filter(x=>x==='provider').length,1)
 for(const value of ['', 'not-a-proof',issuePersonalCoachRecovery(original.current,{...context,now:Date.now()-2*60*60_000})]){
  const {post,calls}=personalHarness()
  assert.equal((await post(request(input,new Headers({'x-hh-account-id':actor.id,'x-hh-coach-recovery':value})))).status,409)
  assert.equal(calls.length,0)
 }
 for(const changed of [
  {currentActor:{...actor,claims:{session_id:'new-login'}}},
  {current:{...original.current,recoveryEpoch:'epoch-2'}},
  {current:{...original.current,schemeKey:'different-method'}},
  {current:{...original.current,status:'paused'}},
 ]){
  const {post,calls}=personalHarness(changed)
  assert.equal((await post(request(input,headers))).status,409)
  assert.equal(calls.length,0)
 }
 const other=personalHarness()
 assert.equal((await other.post(request({...input,sessionId:scope.sessionId},headers))).status,404)
 assert.equal(other.calls.length,0)
})
test('speech header readback cannot create or reconfirm a choice and rejects a replaced account or scope',async()=>{
 const oldFetch=globalThis.fetch
 let owner=actor.id,calls=0
 globalThis.fetch=async(_url,options)=>{
  calls++
  const body=JSON.parse(options.body)
  return {ok:true,json:async()=>body.action==='prepare-recovery'?{challenge:'synthetic-challenge',mode:'start'}:
   {sessionId:body.sessionId,recoveryProof:'synthetic-proof'}}
 }
 try{
  const client=createCoachDirectRecoveryClient(()=>owner)
  const selection={personaId:scope.personaId,courseSessionId:scope.courseSessionId,courseScenarioVersion:scope.courseScenarioVersion,protocolId:scope.protocolId}
  await assert.rejects(client.authorizedHeaders(selection),/COACH_RECOVERY_REQUIRED/)
  assert.equal(calls,0)
  await client.prepare(selection)
  await assert.rejects(client.authorizedHeaders(selection),/COACH_RECOVERY_REQUIRED/)
  assert.equal(calls,1)
  await client.confirm(selection)
  assert.equal((await client.authorizedHeaders(selection))['X-HH-Coach-Recovery'],'synthetic-proof')
  assert.equal(calls,2)
  await assert.rejects(client.authorizedHeaders({...selection,courseSessionId:'goal_plan'}),/COACH_RECOVERY_REQUIRED/)
  owner='other-owner'
  await assert.rejects(client.authorizedHeaders(selection),/COACH_RECOVERY_REQUIRED/)
  assert.equal(calls,2)
 }finally{globalThis.fetch=oldFetch}
})
test('public intro uses fixed authored text and applies Sofia prosody',async()=>{
 const source=readFileSync(new URL('../app/api/coaching/intro/[locale]/[coach]/route.js',import.meta.url),'utf8')
 const route=source.slice(source.indexOf('const CACHE_HEADERS=')).replace('export async function GET(', 'async function GET(')
 const calls=[]
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 class NextResponse{constructor(body,options){this.body=body;this.status=options.status}static json(body,options){return {body,status:options.status}}}
 const context={parseEditorialCoachArchivePath,getCoachModulePackage,coachModuleGreetingIdentity,isModuleGreetingVersion,URL,AbortSignal,AppError,NextResponse,safeError:e=>({code:e.code,status:e.status}),getCoachPresentation:()=>({text:'fixed editorial introduction'}),coachOpeningIntro:()=> 'fixed opening protocol',getAppConfig:()=>({}),googleChirpConfig:()=>null,myCoachFishVoice,myCoachFishProsody,myCoachFishConfig:()=>({key:'test',model:'synthetic'}),consumeRate:async()=>{},fetch:async(_url,options)=>{calls.push(JSON.parse(options.body));return {ok:true,body:'synthetic',headers:{get:()=> 'audio/mpeg'}}}}
 const get=vm.runInNewContext(`${route}; GET`,context)
 const request=url=>({url,headers:{get:()=> 'same-origin'},signal:new AbortController().signal})
 assert.equal((await get(request('https://example.test/api/coaching/intro/en/sofia'))).status,200)
 assert.equal(calls[0].text,'fixed editorial introduction')
 assert.equal(calls[0].prosody.speed,0.9)
 assert.equal(calls[0].reference_id,myCoachFishVoice('sofia','en'))
 assert.equal((await get(request('https://example.test/api/coaching/intro/en/sofia?text=private'))).status,400)
 assert.equal(calls.length,1)
})
test('a recorded public intro remains an archive-only read without S00 or provider work',async()=>{
 const source=readFileSync(new URL('../app/api/coaching/intro/[locale]/[coach]/route.js',import.meta.url),'utf8')
 const route=source.slice(source.indexOf('const LEGACY_EN_GREETING_VOICES=')).replace('export async function GET(', 'async function GET(')
 let reads=0
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 class NextResponse{constructor(body,options){this.body=body;this.status=options.status}static json(body,options){return {body,status:options.status}}}
 const context={parseEditorialCoachArchivePath,getCoachModulePackage,coachModuleGreetingIdentity,isModuleGreetingVersion,SPECIALIST_COPY,specialistAudioPath,URL,AppError,NextResponse,getCoachPresentation:()=>({text:'fixed editorial introduction'}),getAppConfig:()=>({}),
  safeError:e=>({code:e.code,status:e.status}),fetch:()=>{throw Error('NO_PROVIDER_EXPECTED')},
  readSavedCoachGreeting:async()=>{reads++;return {status:200,body:'existing-mp3',headers:new Headers()}}}
 const get=vm.runInNewContext(route+';GET',context)
 const response=await get({url:'https://example.test/api/coaching/intro/en/sofia?v=2&archive=1',headers:new Headers()})
 assert.equal(response.status,200)
 assert.equal(response.body,'existing-mp3')
 assert.equal(reads,1)
 for(const path of ['en/sofia?v=18&archive=1','en/sofia?archive=1&v=9999','en/missing-coach?v=17&archive=1','ru/caesar?v=17&archive=1','es/sofia?v=17&archive=1']){
  const rejected=await get({url:'https://example.test/api/coaching/intro/'+path,headers:new Headers()})
  assert.equal(rejected.status,400,path)
 }
 assert.equal(reads,1,'unknown module/version cannot reach archive storage or a provider')
 const specialist=await get({url:'https://example.test/api/coaching/intro/en/sofia?v=17&archive=1',headers:new Headers()})
 assert.equal(specialist.status,200)
 assert.equal(specialist.body,'existing-mp3')
 assert.equal(reads,2,'registered specialist archive reuses immutable audio without provider access')
})

test('specialist recording keeps fixed editorial text and current locked voice without a fallback',async()=>{
 const source=readFileSync(new URL('../app/api/coaching/intro/[locale]/[coach]/route.js',import.meta.url),'utf8')
 const route=source.slice(source.indexOf('const LEGACY_EN_GREETING_VOICES=')).replace('export async function GET(', 'async function GET(')
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 class NextResponse{constructor(body,options){this.body=body;this.status=options.status}static json(body,options){return {body,status:options.status}}}
 const syntheses=[],writes=[],rates=[]
 let enabled=true,eligible=true,cached=false
 const context={parseEditorialCoachArchivePath,getCoachModulePackage,coachModuleGreetingIdentity,isModuleGreetingVersion,SPECIALIST_COPY,specialistAudioPath,
  URL,AbortSignal,AppError,NextResponse,approvedGeminiVoice,coachSpokenText,normalizeGeminiCoachTtsInput,
  process:{env:{VERCEL:'1'}},geolocation:()=>({country:'CA'}),mayRenderPublicGeminiAudio:()=>eligible,
  getCoachPresentation:()=>({text:'never used for specialist receipt'}),getAppConfig:()=>({}),safeError:e=>({code:e.code,status:e.status}),
  fetch:()=>{throw Error('NO_NETWORK_EXPECTED')},googleChirpConfig:()=>{throw Error('NO_FALLBACK_EXPECTED')},myCoachFishConfig:()=>{throw Error('NO_FALLBACK_EXPECTED')},
  readSavedCoachGreeting:async()=>cached?{status:200,body:'saved-specialist-mp3',headers:new Headers()}:null,
  geminiCoachTtsConfig:(_env,provider)=>{assert.equal(provider,'gemini_tts_free');return enabled?{provider}:null},
  consumeRate:async(_config,bucket,limit,seconds)=>rates.push({op:bucket.op,limit,seconds}),
  synthesizeGeminiCoachTts:async({input})=>{syntheses.push(input);return Buffer.from('synthetic-wav')},
  encodeCoachGreetingMp3:async()=>Buffer.from('synthetic-mp3'),isMp3Bytes:()=>true,
  saveCoachGreetingOnce:async(_config,personaId,locale,_audio,_fetch,version)=>{writes.push({personaId,locale,version});return {created:true}}}
 const get=vm.runInNewContext(route+';GET',context)
 const request=path=>({url:'https://example.test/api/coaching/intro/'+path,headers:new Headers(),signal:new AbortController().signal})
 for(const locale of ['ru','en'])for(const personaId of ['mira','max','sofia','alex','merlin','harry','genie']){
  assert.equal((await get(request(locale+'/'+personaId+'?v=17'))).status,200)
  assert.equal(syntheses.at(-1).text,coachSpokenText(SPECIALIST_COPY[locale].intro).text)
  assert.equal(syntheses.at(-1).voiceName,lockedCoachSessionVoice(personaId,locale))
  assert.deepEqual(writes.at(-1),{personaId,locale,version:'v17'})
 }
 assert.equal(syntheses.length,14)
 assert.equal(rates.length,28)
 assert.ok(rates.every((rate,i)=>rate.op===(i%2?'my-coach-gemini_tts_free-global-day':'my-coach-gemini-public-intro-minute')&&rate.limit===(i%2?24:3)&&rate.seconds===(i%2?86400:60)))
 enabled=false
 assert.equal((await get(request('ru/merlin?v=17'))).status,503)
 eligible=false
 assert.equal((await get(request('en/mira?v=17'))).status,503)
 cached=true
 assert.equal((await get(request('en/mira?v=17&archive=1'))).body,'saved-specialist-mp3')
 assert.equal((await get(request('en/mira?v=17&text=private'))).status,400)
 assert.equal(syntheses.length,14)
 assert.equal(writes.length,14)
 assert.equal(rates.length,28)
})
