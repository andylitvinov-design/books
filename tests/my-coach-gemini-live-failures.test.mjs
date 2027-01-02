import './clarity-greeting-preflight.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {clarityCourseDay} from '../lib/coaching/clarity-course.mjs'
import {greetingSwipeDirection,greetingCoachNeighbor} from '../lib/coaching/coach-greeting-swipe.mjs'
import {PUBLIC_COACH_RAIL_IDS} from '../lib/coaching/persona-registry.mjs'
import {
  geminiFreeLiveConfig,geminiFreeLiveUnavailableReason,
  normalizeGeminiFreeLiveStart,issueGeminiFreeLiveToken
} from '../lib/coaching/gemini-live-free.mjs'

const load=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

// One production handoff, with separate proof for direct and Smart Start taps.
function assertScopedVoiceDisclosures(source){
 const begin=source.indexOf(' function chooseSession(')
 const end=source.indexOf(' function choosePrimarySession(',begin)
 assert.ok(begin>=0&&end>begin)
 const choose=source.slice(begin,end)
 assert.match(choose,/if\(courseRunId&&!entry.boundStart\)return[\s\S]*?const standardVoiceTap=moduleTap&&options\?\.startVoice===true&&\(\s*id===disclosedModuleId&&standardVoiceNoticeVisible\(document\.getElementById\(modularScenario\?\(options\?\.fromStandardDialog===true\?'hh-topic-direct-module-voice':'hh-direct-module-voice'\):'hh-profile-live-voice-notice'\)\)\|\|/)
 assert.match(choose,/exactSmartStartVoiceGesture\(\{event:options.smartStartStandardEvent,document,sessionId:id,\s*expectedSessionId:hasVoicePracticeEntry\(id\)\?standardVoicePracticeEntry\(id,lang,personaId\)\?\.target:null,\s*disclosure:smartStartStandardNotice\(smartStartChoices\.find\(choice=>choice\.sessionId===id\)\),[\s\S]*?nativeOwner&&!nativeOwnerPending&&accountSaving&&accountId&&resumeLookupReady&&!resumeBusy&&!resumeError\)\}\)\)\s*if\(options\?\.smartStartStandardEvent&&!standardVoiceTap\)return false\s+chosen.current=true\s+topicDialog.current\?\.close\(\)/)
}
const key='AIza'+'A'.repeat(36)
const enabled={
  HH_GEMINI_FREE_API_KEY:key,HH_MY_COACH_GEMINI_FREE_ENABLED:'true',
  HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',
  HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',
  HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_COACHING_BRAIN_ENABLED:'true',
  HH_COACHING_LIVE_VOICE_ENABLED:'true',HH_COACHING_LIVE_VOICE_APPROVED:'true'
}
const start=normalizeGeminiFreeLiveStart({
  personaId:'mira',locale:'en',settings:{},voiceName:'Sulafat',
  consent:true,voiceConsent:true,trainingUseConsent:true,
})
test('metadata readiness distinguishes an omitted Director flag without changing provider or paid gates',()=>{
  assert.equal(geminiFreeLiveUnavailableReason(enabled),null)
  assert.equal(geminiFreeLiveConfig(enabled)?.model,'gemini-3.1-flash-live-preview')
  const cases=[
    ['HH_COACHING_BRAIN_ENABLED','director_not_enabled'],
    ['HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED','live_not_enabled'],
    ['HH_COACHING_LIVE_VOICE_APPROVED','live_voice_not_approved'],
  ]
  for(const [name,reason] of cases){
    const env={...enabled};delete env[name]
    assert.equal(geminiFreeLiveUnavailableReason(env),reason)
    assert.equal(geminiFreeLiveConfig(env),null)
  }
  const noFree={...enabled,HH_MY_COACH_GEMINI_FREE_ENABLED:'false'}
  assert.equal(geminiFreeLiveUnavailableReason(noFree),'free_model_unverified')
  assert.equal(geminiFreeLiveConfig({...enabled,HH_GEMINI_PAID_API_KEY:key}),null)
})
test('provider token errors return precise safe categories, never upstream body or token',async()=>{
  const config=geminiFreeLiveConfig(enabled)
  for(const [status,code] of [
    [400,'GEMINI_LIVE_PROVIDER_BAD_REQUEST'],
    [422,'GEMINI_LIVE_PROVIDER_BAD_REQUEST'],
    [401,'GEMINI_LIVE_AUTH_FAILURE'],
    [403,'GEMINI_LIVE_AUTH_FAILURE'],
    [404,'GEMINI_LIVE_PROVIDER_MODEL_UNAVAILABLE'],
    [429,'GEMINI_LIVE_RATE_LIMIT'],
    [500,'GEMINI_LIVE_PROVIDER_UNAVAILABLE'],
    [503,'GEMINI_LIVE_PROVIDER_UNAVAILABLE'],
  ]){
    const secretSentinel='SENSITIVE_DO_NOT_SHOW'
    await assert.rejects(issueGeminiFreeLiveToken(config,start,{
      now:Date.parse('2026-11-23T01:00:00Z'),
      pause:async()=>{},
      fetcher:async(_url,options)=>{
        assert.equal(options.method,'POST')
        const payload=JSON.parse(options.body)
        assert.ok(payload.bidiGenerateContentSetup)
        assert.equal(Object.hasOwn(payload,'liveConnectConstraints'),false)
        assert.ok(payload.fieldMask.split(',').includes('systemInstruction'))
        return {ok:false,status,async json(){throw Error(secretSentinel)}}
      },
    }),error=>error.message===code&&
       !error.message.includes(secretSentinel))
  }
})
test('G-L6 retries one server-owned Free token after transient 5xx without new model calls',async()=>{
  const config=geminiFreeLiveConfig(enabled)
  const bodies=[],headers=[],delays=[]
  const token=await issueGeminiFreeLiveToken(config,start,{
    now:Date.parse('2026-11-23T15:40:00Z'),
    pause:async ms=>{delays.push(ms)},
    fetcher:async(url,options)=>{
      assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/auth_tokens')
      headers.push(options.headers['x-goog-api-key'])
      const body=JSON.parse(options.body)
      assert.equal(body.uses,1)
      assert.equal(body.bidiGenerateContentSetup.model,'models/gemini-3.1-flash-live-preview')
      assert.match(body.bidiGenerateContentSetup.systemInstruction.parts[0].text,/coaching method/)
      assert.equal(body.fieldMask.split(',').includes('sessionResumption'),false)
      bodies.push(options.body)
      return bodies.length===1?{ok:false,status:503}:
        {ok:true,status:200,json:async()=>({name:'auth_tokens/recovered-one-use'})}
    },
  })
  assert.equal(token.token,'auth_tokens/recovered-one-use')
  assert.equal(bodies.length,2)
  assert.equal(bodies[0],bodies[1])
  assert.deepEqual(headers,[key,key])
  assert.equal(delays.length,1)
  assert.ok(delays[0]>=800&&delays[0]<1100)
  assert.ok(!JSON.stringify(token).includes(key))

  for(const status of [500,502,503,504]){
    let attempts=0,pauses=0
    await assert.rejects(issueGeminiFreeLiveToken(config,start,{
      pause:async()=>{pauses++},
      fetcher:async()=>{attempts++;return {ok:false,status}},
    }),{message:'GEMINI_LIVE_PROVIDER_UNAVAILABLE'})
    assert.equal(attempts,2,'bounded attempt count for '+status)
    assert.equal(pauses,1,'one wait for '+status)
  }
  for(const status of [400,401,403,404,422,429]){
    let attempts=0,pauses=0
    await assert.rejects(issueGeminiFreeLiveToken(config,start,{
      pause:async()=>{pauses++},
      fetcher:async()=>{attempts++;return {ok:false,status}},
    }))
    assert.equal(attempts,1,'non-retryable '+status)
    assert.equal(pauses,0)
  }
  const controller=new AbortController()
  let attempted=0
  await assert.rejects(issueGeminiFreeLiveToken(config,start,{
    signal:controller.signal,pause:async()=>{assert.fail('aborted session must not pause')},
    fetcher:async()=>{attempted++;controller.abort();return {ok:false,status:503}},
  }),{message:'GEMINI_LIVE_PROVIDER_UNAVAILABLE'})
  assert.equal(attempted,1)
  let transportAttempts=0
  await assert.rejects(issueGeminiFreeLiveToken(config,start,{
    pause:async()=>{assert.fail('transport error is not retried')},
    fetcher:async()=>{transportAttempts++;throw Error('private transport failure')},
  }),{message:'GEMINI_LIVE_TOKEN_UNAVAILABLE'})
  assert.equal(transportAttempts,1)
})

test('public authenticated token endpoint preserves fixed error codes and keeps keys out of logs',()=>{
  const route=load('app/api/app/[...path]/route.js')
  const service=load('lib/coaching/gemini-live-free.mjs')
  assert.match(route,/console\.warn\('HH_MY_COACH_LIVE_TOKEN_FAILURE',safeCode\)/)
  assert.match(route,/MY_COACH_GEMINI_LIVE_SETUP_REJECTED/)
  assert.match(route,/MY_COACH_GEMINI_LIVE_AUTH_FAILURE/)
  assert.match(route,/MY_COACH_GEMINI_LIVE_MODEL_UNAVAILABLE/)
  assert.match(route,/MY_COACH_GEMINI_LIVE_RATE_LIMIT/)
  for(const capabilities of [route,load('app/api/app/my-coach/engines/route.js')]){
    assert.match(capabilities,/gemini_live_free:false/)
    assert.match(capabilities,/gemini_live_reason:'eligible_training_entry_required'/)
  }
  const entry=route.slice(route.indexOf("if (joined === 'my-coach/live-token')"),route.indexOf('const liveBody=',route.indexOf("if (joined === 'my-coach/live-token')")))
  assert.match(entry,/const eligibleTrainingEntry=false/)
  assert.match(entry,/if\(!eligibleTrainingEntry\)throw new AppError\('MY_COACH_GEMINI_LIVE_ELIGIBLE_ENTRY_REQUIRED',503\)/)
  assert.doesNotMatch(entry,/consumeRate|readBody|issueGeminiFreeLiveToken\(/)
  assert.doesNotMatch(route,/console\.(?:log|warn)\([^)]*(?:apiKey|providerResponse|response\.text)/)
  assert.doesNotMatch(service,/console\.(?:log|warn)/)
})
test('iPhone and desktop clients show actionable RU EN ES errors rather than generic unavailable',async()=>{
  const src=load('components/my-coach-gemini-live.jsx')
  const marker=src.indexOf('  const errorNotice=error=>')
  assert.ok(marker>0)
  const stop=src.indexOf('\n  const phaseChange=',marker)
  assert.ok(stop>marker)
  const body=src.slice(marker,stop)
  const t={
    rateLimit:'free quota',login:'login',expressUsed:'express used',
    providerAccess:'Google access denied (G-L1)',
    providerSetup:'Google setup rejected (G-L2)',
    providerModel:'model unavailable (G-L3)',
    providerUnavailable:'Google temporarily unavailable (G-L6)',
    setupInvalid:'setup mismatch (G-L7)',failure:'generic fallback',
  }
  const resolve=runInNewContext(body+'\nerrorNotice',{t},{timeout:1000})
  assert.equal(resolve(new Error('GEMINI_LIVE_PROVIDER_ACCESS')),t.providerAccess)
  assert.equal(resolve(new Error('GEMINI_LIVE_PROVIDER_SETUP')),t.providerSetup)
  assert.equal(resolve(new Error('GEMINI_LIVE_PROVIDER_MODEL')),t.providerModel)
  assert.equal(resolve(new Error('GEMINI_LIVE_PROVIDER_OUTAGE')),t.providerUnavailable)
  assert.equal(resolve(new Error('GEMINI_LIVE_SETUP_INVALID')),t.setupInvalid)
  assert.equal(resolve(new Error('GEMINI_LIVE_LIMIT')),t.rateLimit)
  assert.equal(resolve(new Error('GEMINI_LIVE_LOGIN')),t.login)
  assert.equal(resolve(new Error('GEMINI_LIVE_EXPRESS_USED')),t.expressUsed)
  assert.equal(resolve(new Error('private raw network failure')),t.failure)
  for(const suffix of ['G-L1','G-L2','G-L3','G-L4','G-L5','G-L6','G-L7'])
    assert.match(src,new RegExp(suffix))
  assert.match(src,/socket\.onclose=event=>/)
  assert.match(src,/event\?\.code===1008/)
  assert.match(src,/event\?\.code===1011/)
  assert.match(src,/if\(!sendSocket\(r,setup\)\)throw Error/)
  assert.doesNotMatch(src,/console\.(?:log|error)\([^)]*(?:token|socket\.url)/)
})
test('user-visible token failure stays in the existing voice request and a 429 remains bounded',async()=>{
  const src=load('components/my-coach-gemini-live.jsx')
  const fn=src.slice(src.indexOf('  async function getToken(r){'),
    src.indexOf('  async function begin(r,microphone){'))
  assert.ok(fn.startsWith('  async function getToken(r){'))
  const sample={personaId:'mira',locale:'en',settings:{},
    voiceName:'Sulafat',abort:{signal:{}}}
  for(const [response,expected] of [
    [{status:429,ok:false},'GEMINI_LIVE_LIMIT'],
    [{status:401,ok:false},'GEMINI_LIVE_LOGIN'],
    [{status:409,ok:false,json:async()=>({error:'COACHING_FREE_DAILY_LIMIT'})},'GEMINI_LIVE_DAILY_ALLOWANCE'],
    [{status:503,ok:false,json:async()=>({error:'MY_COACH_GEMINI_LIVE_AUTH_FAILURE'})},
      'GEMINI_LIVE_PROVIDER_ACCESS'],
    [{status:503,ok:false,json:async()=>({error:'MY_COACH_GEMINI_LIVE_SETUP_REJECTED'})},
      'GEMINI_LIVE_PROVIDER_SETUP'],
    [{status:503,ok:false,json:async()=>({error:'MY_COACH_GEMINI_LIVE_MODEL_UNAVAILABLE'})},
      'GEMINI_LIVE_PROVIDER_MODEL'],
    [{status:503,ok:false,json:async()=>({error:'MY_COACH_GEMINI_LIVE_PROVIDER_UNAVAILABLE'})},
      'GEMINI_LIVE_PROVIDER_OUTAGE'],
  ]){
    const token=runInNewContext(fn+'\ngetToken',{
      clarityCourseDay,
      fetch:async(url,options)=>{
        assert.equal(url,'/api/app/my-coach/live-token')
        assert.equal(options.method,'POST')
        assert.equal(options.credentials,'same-origin')
        return response
      },
    },{timeout:1000})
    await assert.rejects(token(sample),x=>x.message===expected)
  }
})

test('a stalled credential request releases Play and a later tap can connect',async()=>{
  const source=load('components/my-coach-gemini-live.jsx')
  const body=source.slice(source.indexOf('  async function begin(r,microphone)'),source.indexOf('  function startSession()'))
  let deadline,localSessionMs,attempts=0,connections=0
  const notices=[],runtime={current:null},starting={current:false}
  const begin=runInNewContext(body+'\nbegin',{
    navigator:{},runtime,starting,GEMINI_DIRECT_SESSION_MAX_MS:1200000,
    activateCoachIos27LiveDuplex(){},watchMicrophone(){},installCapture:async()=>{},
    setTimeout(callback,ms){if(ms===30000)deadline=callback;else localSessionMs=ms;return ms},clearTimeout(){},
    getToken(r){
      if(++attempts>1)return Promise.resolve({expiresAt:new Date(Date.now()+23000).toISOString(),allowanceLimited:true})
      return new Promise((_,reject)=>r.abort.signal.addEventListener('abort',()=>reject(Error('GEMINI_LIVE_TOKEN_NETWORK')),{once:true}))
    },
    notify:value=>notices.push(value),errorNotice:error=>error.message,
    stop(){runtime.current.ended=true;runtime.current=null;starting.current=false},
    connect(){connections++},clarityCourseDay:()=>null,
  })
  function tap(){
    starting.current=true
    runtime.current={abort:new AbortController()}
    return begin(runtime.current,Promise.resolve({}))
  }
  const pending=tap()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(typeof deadline,'function')
  deadline()
  await pending
  assert.deepEqual(notices,['GEMINI_LIVE_TOKEN_NETWORK'])
  assert.equal(starting.current,false)
  assert.equal(connections,0)
  await tap()
  assert.equal(connections,1)
  assert.equal(attempts,2)
  assert.ok(localSessionMs>0&&localSessionMs<=23000)
})

test('a stalled method registration releases its shared promise for an explicit retry',async()=>{
  const source=load('components/my-coach-live-dialogue.jsx')
  const body=source.slice(source.indexOf('  async function ensureCoachMethodSession()'),source.indexOf('  async function rateCoachAnswer('))
  let expire,requests=0
  const methodSession={accountId:'account',methodId:'grow',methodSessionId:'session'}
  const register=runInNewContext(body+'\nensureCoachMethodSession',{
    AbortController,methodSession,methodHandshake:{current:null},directRecoveryOrigin:{current:null},personaId:'merlin',
    protocolOwnerRef:{current:'account'},applyEmotionResponse:(result,options)=>{assert.equal(result.started,true);assert.equal(options.sessionId,methodSession.methodSessionId)},
    selectedCourseId:'introductory',conversationalScenarioVersion:null,
    directRecovery:{current:{headers:async()=>({'X-HH-Coach-Recovery':'confirmed'})}},
    setTimeout(callback){expire=callback;return 1},clearTimeout(){},
    fetch(_url,{signal}){
      if(++requests>1)return Promise.resolve({ok:true,json:async()=>({...methodSession,started:true})})
      return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error('timeout')),{once:true}))
    },
  })
  const first=register(),duplicate=register()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(requests,1)
  expire()
  assert.deepEqual(await Promise.all([first,duplicate]),[false,false])
  assert.equal(await register(),true)
  assert.equal(requests,2)
})

test('Live Free token quota separates failed provider attempts from delivered sessions',async()=>{
  const {geminiLiveTokenQuota}=await import('../lib/coaching/gemini-live-quota.mjs')
  const actor='123e4567-e89b-42d3-a456-426614174000'
  const plan=geminiLiveTokenQuota(actor)
  assert.deepEqual(plan.attempts.map(x=>[x.limit,x.seconds]),[
    [4,3600],[8,86400],[40,86400]])
  assert.deepEqual(plan.successful.map(x=>[x.limit,x.seconds]),[
    [2,3600],[4,86400],[20,86400]])
  assert.deepEqual(plan.successful.map(x=>x.bucket.op),[
    'my-coach-live-free-actor-hour','my-coach-live-free-actor-day',
    'my-coach-live-free-global-day'])
  assert.equal(plan.attempts[0].bucket.actor,actor)
  assert.equal(plan.attempts[2].bucket.actor,undefined)
  assert.equal(new Set(plan.attempts.map(x=>x.bucket.op)).size,3)
  assert.ok(!plan.attempts.some(x=>
    plan.successful.some(y=>y.bucket.op===x.bucket.op)))
  assert.throws(()=>geminiLiveTokenQuota('not-a-uuid'))
  const route=load('app/api/app/[...path]/route.js')
  const start=route.indexOf("if (joined === 'my-coach/live-token')")
  const end=route.indexOf("if (joined === 'my-coach/live-checkpoint')",start)
  assert.ok(start>0&&end>start)
  const handler=route.slice(start,end)
  const attempted=handler.indexOf('await consumeRateBatch(config,liveQuota.attempts)')
  const mint=handler.indexOf('issueGeminiFreeLiveToken(vendor,start')
  const delivered=handler.indexOf('await consumeRateBatch(config,liveQuota.successful)')
  assert.ok(attempted>0&&mint>attempted&&delivered>mint)
  assert.ok(delivered>handler.indexOf("throw new AppError(safeCode,status)"))
  assert.doesNotMatch(handler,/await consumeRate\(config,\{op:'my-coach-live-free-actor/)
  const database=load('lib/app/database.js')
  assert.match(database,/export async function consumeRateBatch\(config, entries\)/)
  assert.match(database,/if\(!ok\)throw new AppError\('RATE_LIMITED',429\)/)
  assert.match(database,/return transaction\(config,null,async db=>/)
  assert.match(database,/for\(const row of entries\)/)
  assert.match(database,/operationHash\(row.bucket,config\)/)
  assert.match(database,/hh_app_inbox|inbox:true/)
})

test('only server-verified owner gets a bounded trial budget for all coach personas',async()=>{
  const {geminiLiveTokenQuota}=await import('../lib/coaching/gemini-live-quota.mjs')
  const actor='123e4567-e89b-42d3-a456-426614174000'
  const owner=geminiLiveTokenQuota(actor,{ownerTrial:true})
  const regular=geminiLiveTokenQuota(actor)
  assert.deepEqual(owner.attempts.map(x=>x.limit),[24,24,40])
  assert.deepEqual(owner.successful.map(x=>x.limit),[12,12,20])
  assert.deepEqual(regular.attempts.map(x=>x.limit),[4,8,40])
  assert.deepEqual(regular.successful.map(x=>x.limit),[2,4,20])
  assert.equal(owner.successful[2].bucket.op,regular.successful[2].bucket.op)
  assert.equal(owner.attempts[2].bucket.op,regular.attempts[2].bucket.op)
  assert.notEqual(owner.successful[0].bucket.op,regular.successful[0].bucket.op)
  assert.equal(owner.attempts[0].bucket.actor,actor)
  const route=load('app/api/app/[...path]/route.js')
  const section=route.slice(route.indexOf("if (joined === 'my-coach/live-token')"),
    route.indexOf("if (joined === 'my-coach/live-checkpoint')"))
  assert.match(section,/ownerTrial:practitionerEmailAllowed\(actor\)/)
  assert.match(route,/const actor=await auth\.verified\(\)/)
  assert.doesNotMatch(section,/ownerTrial:\s*(?:true|body\.|request\.)/)
  assert.match(section,/await consumeRateBatch\(config,liveQuota\.attempts\)/)
  assert.match(section,/await consumeRateBatch\(config,liveQuota\.successful\)/)
})

test('free first-party video greeting gates Live Play, not charge on preview',()=>{
  const gate=load('components/my-coach-greeting-gate.jsx')
  const dialogue=load('components/my-coach-live-dialogue.jsx')
  const gateCss=load('components/my-coach-greeting-gate.module.css')
  assert.match(gate,/coachIntroAudioPath\(personaId,lang\)/)
  assert.match(gate,/startDirectCoachIntroAudio\(url,/)
  assert.match(gate,/MyCoachMotionMedia personaId=\{personaId\}/)
  assert.match(gate,/MyCoachInlineProfile personaId=\{personaId\}/)
  assert.match(gate,/data-coach-greeting-start/)
  assert.match(gate,/data-coach-greeting-replay/)
  assert.match(gate,/function playGreeting\(\)\{\s*if\(switching.current\|\|chosen.current\)return\s+if\(!greetingFrame&&!expanded\)captureGreetingFrame\(\)\s+clearTimeout\(shortGreetingReveal.current\)/)
   assert.match(gate,/seconds>=GREETING_ACTION_DELAY_SECONDS\)setGreetingStarted\(true\)/)
   assert.match(gate,/if\(entryPending\|\|\(!greetingStarted&&!directCoaching&&!moduleTap&&!lifeTap&&!portraitLifeTap\)\|\|chosen.current\|\|switching.current\|\|gate.busy\)return/)
 assertScopedVoiceDisclosures(gate)
  assert.match(gate,/setPhase\('complete'\)/)
  assert.match(gate,/data-coach-greeting-thematic/)
  assert.match(gate,/data-coach-greeting-start disabled=\{primaryDisabled\} aria-describedby=\{modularScenario&&disclosedModuleId\?'hh-topic-direct-module-voice':undefined\} onClick=\{event=>\{if\(modularScenario\)\{if\(!event\.nativeEvent\.isTrusted\)return;[^\n]+choosePrimarySession\(true,true\);return\}choosePrimarySession\(nativeClarityEntry&&event\.nativeEvent\.isTrusted\)\}\}/)
  assert.match(gate,/Boolean\(courseRunId&&!accountSaving\)/)
  assert.match(gate,/if\(clarityDay&&id!==clarityCourseId\(clarityDay\)\)return/)
  assert.match(gate,/if\(!accountSaving\)\{topicDialog.current\?\.close\(\);void gate.begin\(\{id,locale:lang\}\);return\}/)
  assert.match(gate,/setReadyTopic\(action.id\)/)
  const auth=gate.slice(gate.indexOf('const gate=useGooglePageAction'),gate.indexOf('useEffect(()=>()=>'))
  assert.doesNotMatch(auth,/setPhase\('complete'\)/)
  assert.match(gate,/data-coach-topic-dialog/)
  assert.match(dialogue,/markCoachGreetingConnected\(personaId\)/)
  const marker=load('lib/coaching/coach-greeting-visit.mjs')
  assert.match(marker,/PUBLIC_COACH_PERSONA_IDS\.includes\(personaId\)/)
  assert.doesNotMatch(dialogue,/sessionStorage|localStorage|sendBeacon/)
  assert.doesNotMatch(marker,/setItem\([^)]*(?:transcript|providerToken|sessionText)/)
  assert.doesNotMatch(gate,/my-coach\/live-token|issueGeminiFreeLiveToken|speechRef|getUserMedia|XP.*deduct/)
  assert.match(dialogue,/data-coach-greeting-stage=\{greetingAccepted\?'session':'introduction'\}/)
  assert.match(dialogue,/!greetingAccepted&&!expressOpen&&!channelEntry&&!\(businessRunId&&resumeList\?\.owner===protocolOwnerRef\.current&&resumeList\?\.businessCompleted\)&&<MyCoachGreetingGate/)
  assert.match(dialogue,/speechRef\.current\?\.startSession\?\.\(\)/)
  assert.match(dialogue,/greetingAccepted\?styles\.sessionScroll:styles\.sessionScrollAwaitingGreeting/)
  assert.match(gateCss,/min-height:calc\(100dvh - 65px\)/)
  assert.match(gateCss,/overflow-y:auto/)
})

test('intro hides all original dialogue siblings; voice failures expose safe stages',()=>{
 const css=load('components/my-coach-live-dialogue.module.css')
 const source=load('components/my-coach-gemini-live.jsx')
 assert.match(css,/data-coach-greeting-stage="introduction"\]\s*>\s*:not\(\.sessionTopbar\):not\(\[data-my-coach-greeting-gate\]\)/)
 assert.match(css,/display:none!important/)
 for(const [code,reason] of [['G-L8','microphoneRejected'],['G-L9','captureFailure'],['G-L10','tokenNetwork']]){
   assert.match(source,new RegExp(code.replace('-','\\-')))
   assert.match(source,new RegExp('GEMINI_LIVE_'))
   assert.ok(source.includes(reason))
 }
 assert.match(source,/stage='microphone'/)
 assert.match(source,/stage='capture'/)
 assert.match(source,/stage='token'/)
 assert.match(source,/catch\{throw Error\('GEMINI_LIVE_TOKEN_NETWORK'\)\}/)
 assert.match(source,/onSessionStart/)
})

test('iPhone Safari 27 restores real-time mic+speaker audio after muted greeting',async()=>{
 const mod=await import('../lib/personal-coaching/coach-ios-live-duplex.mjs')
 const {prepareCoachIos27LiveDuplex,activateCoachIos27LiveDuplex,
   restoreCoachIos27LiveDuplex}=mod
 const steps=[]
 const session={_type:'ambient',get type(){return this._type},
   set type(next){steps.push(next);this._type=next}}
 const ios={userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 Version/27.2 Mobile/15E148 Safari/604.1',
   audioSession:session}
 assert.equal(prepareCoachIos27LiveDuplex(ios),true)
 assert.equal(session.type,'auto')
 assert.equal(activateCoachIos27LiveDuplex(ios),true)
 assert.equal(session.type,'play-and-record')
 assert.equal(restoreCoachIos27LiveDuplex(ios),true)
 assert.equal(session.type,'auto')
 assert.deepEqual(steps,['auto','play-and-record','playback','auto'])
 assert.equal(prepareCoachIos27LiveDuplex({userAgent:'Android AppleWebKit/123',audioSession:session}),false)
 assert.equal(activateCoachIos27LiveDuplex({userAgent:'Android AppleWebKit/123',audioSession:session}),false)
 assert.equal(restoreCoachIos27LiveDuplex({userAgent:'Android AppleWebKit/123',audioSession:session}),false)
 assert.deepEqual(steps,['auto','play-and-record','playback','auto'])
 assert.equal(activateCoachIos27LiveDuplex({userAgent:ios.userAgent}),false)
 const denied={...ios,audioSession:{get type(){return 'ambient'},set type(value){throw Error('device unsupported')}}}
 assert.equal(prepareCoachIos27LiveDuplex(denied),false)
 assert.equal(activateCoachIos27LiveDuplex(denied),false)
 assert.equal(restoreCoachIos27LiveDuplex(denied),false)
 const live=load('components/my-coach-gemini-live.jsx')
 // Functions are declared in reverse source order: begin() precedes
 // startSession(). Assert ordering within each function independently.
 const start=live.slice(live.indexOf('function startSession()'),
   live.indexOf('function sendText('))
 const begin=live.slice(live.indexOf('async function begin(r,microphone)'),
   live.indexOf('function startSession()'))
 const b=start.indexOf('prepareCoachIos27LiveDuplex(navigator)')
 const mic=start.indexOf('capture=()=>navigator.mediaDevices.getUserMedia')
 const activate=begin.indexOf('activateCoachIos27LiveDuplex(navigator)')
 const token=begin.indexOf('const token=await getToken(r)')
 assert.ok(b>=0&&mic>b&&activate>=0&&token>activate)
 assert.match(live,/restoreCoachIos27LiveDuplex\(navigator\)/)
 assert.match(live,/getUserMedia\(\{/)
 assert.match(live,/new GeminiLivePcmPlayer\(context/)
})


test('duplex refresh makes a distinct guarded route transition on iOS WebKit',async()=>{
 const {refreshCoachLiveDuplex,restoreCoachIos27LiveDuplex}=await import('../lib/personal-coaching/coach-ios-live-duplex.mjs')
 const nextTask=()=>new Promise(resolve=>setTimeout(resolve,0))
 const writes=[]
 let category='ambient',active=true
 const session={get type(){return category},set type(value){category=value;writes.push(value)}}
 // The standalone UA has no Safari Version token and a frozen OS version.
 const standalone={userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',audioSession:session}
 const current=()=>active

 assert.equal(refreshCoachLiveDuplex(standalone,current,false),true)
 assert.deepEqual(writes,['play-and-record'],'wrong category is corrected immediately')
 assert.equal(refreshCoachLiveDuplex(standalone,current,false),true)
 assert.deepEqual(writes,['play-and-record'],'ordinary replies leave an already duplex route alone')
 await nextTask()
 assert.deepEqual(writes,['play-and-record'],'no extra transition on ordinary correction')
 writes.length=0
 assert.equal(refreshCoachLiveDuplex(standalone,current),true)
 assert.equal(refreshCoachLiveDuplex(standalone,current),true)
 assert.deepEqual(writes,['auto'],'overlapping requests share the pending task')
 await nextTask()
 assert.deepEqual(writes,['auto','play-and-record'])

 writes.length=0
 refreshCoachLiveDuplex(standalone,current)
 active=false
 await nextTask()
 assert.deepEqual(writes,['auto'],'background, paused or obsolete runner lost its route claim')
 assert.equal(refreshCoachLiveDuplex(standalone,current),false)
 assert.deepEqual(writes,['auto'])
 active=true

 const ipad={userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15',platform:'MacIntel',maxTouchPoints:5,audioSession:session}
 category='play-and-record'
 writes.length=0
 refreshCoachLiveDuplex(ipad,current)
 session.type='ambient'
 await nextTask()
 assert.deepEqual(writes,['auto','ambient'],'a later category choice wins')
 category='play-and-record'
 writes.length=0
 refreshCoachLiveDuplex(ipad,current)
 restoreCoachIos27LiveDuplex(ipad)
 await nextTask()
 assert.deepEqual(writes,['auto','playback','auto'],'teardown cancels recovery')

 writes.length=0
 for(const device of [
   {...ipad,maxTouchPoints:0},
   {...standalone,userAgent:'Mozilla/5.0 (Linux; Android) AppleWebKit/537.36 Chrome/144.0'},
   {...standalone,userAgent:standalone.userAgent+' CriOS/144.0',audioSession:undefined},
   {...standalone,userAgent:standalone.userAgent+' FxiOS/145.0'},
   {...standalone,userAgent:'iPhone Gecko/145 Firefox/145'},
   {...standalone,audioSession:undefined},
   {...standalone,get audioSession(){throw Error('unavailable')}},
 ])assert.equal(refreshCoachLiveDuplex(device,current),false)
 assert.deepEqual(writes,[])
 const chrome={...standalone,userAgent:standalone.userAgent+' CriOS/144.0'}
 category='auto'
 assert.equal(refreshCoachLiveDuplex(chrome,current,false),true)
 assert.deepEqual(writes,['play-and-record'],'supported Chrome iOS is not excluded from route recovery')
 writes.length=0
 assert.equal(restoreCoachIos27LiveDuplex(chrome),true)
 assert.deepEqual(writes,['playback','auto'],'released Chrome iOS microphone retires the duplex category')
 writes.length=0
 assert.equal(refreshCoachLiveDuplex(chrome,current),true)
 assert.deepEqual(writes,['play-and-record'],'trusted Chrome iOS resume restores the live category')
})

test('greeting swipe follows public rail in both directions, ignores vertical, short and invalid gestures',()=>{
 const ids=PUBLIC_COACH_RAIL_IDS
 assert.equal(ids[0],'merlin')
 assert.equal(greetingSwipeDirection(-90,12),1)
 assert.equal(greetingSwipeDirection(90,-12),-1)
 for(const [dx,dy] of [[20,0],[0,100],[60,65],[90,80],[NaN,0]])assert.equal(greetingSwipeDirection(dx,dy),0)
 for(let i=0;i<ids.length;i++){
   assert.equal(greetingCoachNeighbor(ids,ids[i],1),ids[(i+1)%ids.length])
   assert.equal(greetingCoachNeighbor(ids,ids[i],-1),ids[(i+ids.length-1)%ids.length])
 }
 assert.equal(greetingCoachNeighbor(ids,'hidden',1),null)
 assert.equal(greetingCoachNeighbor(ids,'merlin',0),null)
})
test('greeting navigation cancels old audio before switching and never starts Live',()=>{
 const gate=load('components/my-coach-greeting-gate.jsx')
 const navigation=gate.slice(gate.indexOf('function switchCoach('),gate.indexOf('function beginSwipe('))
 assert.ok(navigation.includes('portraitFeed?categoryRoster(nextCategory,nextMode):PUBLIC_COACH_RAIL_IDS'))
 assert.ok(navigation.includes('greetingCoachNeighbor(roster,personaId,direction)'))
 assert.ok(navigation.includes('clarityCoachHref(coachSessionHref(lang,nextId),clarityDay,courseRunId)'))
 assert.ok(navigation.indexOf('audioRun.current++')<navigation.indexOf('player.current?.cancel?.()'))
 assert.ok(navigation.indexOf('player.current?.cancel?.()')<navigation.indexOf('router.push('))
 assert.doesNotMatch(navigation,/onStart\?\.|startSession\(|playGreeting\(|fetch\(/)
 assert.ok(gate.includes('onTouchCancel')&&gate.includes('onTouchEnd')&&gate.includes('onClickCapture'))
 assert.ok(load('components/my-coach-greeting-gate.module.css').includes('touch-action:pan-y pinch-zoom'))
 const discovery=load('components/public-coaching-discovery.jsx')
 assert.ok(discovery.includes("MyCoachLiveDialogue key={selectedPersona.id+':'+(personaSelection?.methodId||'standard')+':'+(personaSelection?.clarityDay||goalCourseId||businessCourseId||(personaSelection?.continueAcquaintance?'introductions':'general'))+':'+(personaSelection?.courseRunId||businessRunId||'unbound')+':'+(personaSelection?.channelEntry?.kind||'standard')+':'+(personaSelection?.channelEntry?.draftId||'new')}"))
 assert.ok(discovery.includes('clarityDay={personaSelection?.clarityDay}'))
})

test('approved cinematic greeting retains course and controls before, during and after greeting',()=>{
 const gate=load('components/my-coach-greeting-gate.jsx'),css=load('components/my-coach-greeting-gate.module.css')
 const slot=gate.slice(gate.indexOf('data-coach-greeting-cta-slot'),gate.indexOf('data-coach-greeting-course={program}'))
 assert.match(slot,/data-greeting-actions-visible=\{greetingStarted\?'true':'false'\} aria-hidden=\{!greetingStarted\} inert=\{!greetingStarted\}/)
 assert.match(slot,/launchIntent.kind==='completed'\?\(launchIntent.runId\?<Link/)
 assert.match(slot,/<ClarityStartLink locale=\{lang\} coachId=\{personaId\}/)
 // Read actual opening button tags: JSX arrow functions also contain ">".
 // Attribute order and unrelated duration/identity attributes are immaterial.
 const buttons=slot.match(/<button\b(?:\{(?:[^{}]|\{[^{}]*\})*\}|"[^"]*"|'[^']*'|[^{}"'<>])*>/g)||[]
 const primary=buttons.filter(tag=>/\sdata-coach-greeting-live-start(?:\s|>)/.test(tag))
 assert.equal(primary.length,1)
 assert.match(primary[0],/\bdisabled=\{primaryDisabled\}/)
 assert.match(primary[0],/\bonClick=\{event=>choosePrimarySession\(event\.nativeEvent\.isTrusted\)\}/)
 assert.match(gate,/if\(entry.kind==='resume'&&onResumeSession\)/)
 assert.match(gate,/chooseSession\(selectedTopic,\{startVoice\},mainEntry\)/)
 assert.match(gate,/function playGreeting\(\)\{\s*if\(switching.current\|\|chosen.current\)return\s+if\(!greetingFrame&&!expanded\)captureGreetingFrame\(\)\s+clearTimeout\(shortGreetingReveal.current\)/)
 assert.match(gate,/setGreetingStarted\(false\);setPhase\('preview'\)/)
 assert.match(gate,/const started=onStart\?\.\(\{kind,courseSessionId:id,accountId,personaId,courseRunId,startVoice:options\?\.startVoice===true,\s*liveConsent:options\?\.startVoice===true&&readyForLive&&id===selectedTopic,\.\.\.\(moduleTap\?\{autoEnterModule:true,standardVoiceTap\}:\{\}\)\}\)/)
 assert.match(gate,/if\(started===false\|\|started==='pending'\)\{\s*chosen.current=false/)
 assert.match(slot,/href=\{'\/'\+lang\+'\/app\/daybook\?program=clarity&courseRunId='/)
 assert.match(gate,/onEnd:\(\)=>\{if\(audioRun.current===generation\).*setPhase\('complete'\)/)
 assert.match(gate,/function fail\(\).*setPhase\('preview'\)/)
 assert.match(gate,/if\(!audio\?\.ended\|\|!Number.isFinite\(audio.duration\)/)
 assert.match(gate,/phase==='preview'\|\|phase==='paused'/)
 assert.match(gate,/data-coach-greeting-course-previous/)
 assert.match(gate,/data-coach-greeting-course-next/)
 assert.match(gate,/next.searchParams.set\('greetingProgram',program\)/)
 assert.match(gate,/if\(entryPending\|\|\(!greetingStarted&&!directCoaching&&!moduleTap&&!lifeTap&&!portraitLifeTap\)\|\|chosen.current\|\|switching.current\|\|gate.busy\)return/)
 assertScopedVoiceDisclosures(gate)
 for(const marker of ['data-coach-greeting-tiles','data-coach-greeting-player','data-coach-greeting-courses'])assert.ok(gate.indexOf(marker)>gate.indexOf('data-coach-greeting-course={program}'))
 // Public presentations move Replay above the name row; bound/private views retain their original replay tile.
 assert.match(gate,/data-coach-profile-replay data-coach-greeting-replay disabled=\{!playerReady\} aria-label=\{ui.replay\} onClick=\{playGreeting\}/)
 assert.match(gate,/\{!profilePresentation&&<button[^>]*data-coach-greeting-replay onClick=\{playGreeting\}/)
 assert.ok(gate.indexOf('data-coach-profile-replay')<gate.indexOf('data-coach-profile-identity-row'))
 assert.match(css,/\.cinemaMedia,\.cinemaShade\{position:absolute;inset:0/)
 assert.match(css,/\.ctaArea\{min-height:68px\}/)
 assert.doesNotMatch(gate,/03:24|09:50|68%/)
})


test('Clarity credential expiry pauses without claiming trusted time-limit completion',()=>{
 const live=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const ui=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 assert.match(live,/if\(r\.paused\|\|clarityCourseDay\(r\.courseSessionId\)\)/)
 assert.doesNotMatch(live,/onTimeLimit/)
 // A local credential expiry cannot claim completion. Only an exact owner-bound
 // server clock readback or validated relay clock receipt can complete the course.
 const restored=ui.slice(ui.indexOf('  async function restorePrivateDraft('),ui.indexOf('  function ',ui.indexOf('  async function restorePrivateDraft(')+1))
 assert.match(restored,/if\(identity\?\.account\?\.id!==owner\)throw Error\('ACCOUNT_CHANGED'\)/)
 assert.match(restored,/const restored=result\?\.draft/)
 assert.match(restored,/result\.continuity\?\.mode!==selection/)
 assert.match(restored,/!coachDraftReceiptMatches\(item,restored,personaId,approvedHandoff,result\.continuity\)/)
 assert.match(restored,/const restoredTime=result\.clarityTime/)
 assert.match(restored,/const timeKnown=isClarity&&Number\.isInteger\(restoredTime\?\.elapsedSeconds\)[^\n]*remainingSeconds===CLARITY_COURSE_SECONDS-restoredTime\.elapsedSeconds/)
 assert.match(restored,/const timedEnd=timeKnown&&restoredTime\.status==='time_limit'&&restoredTime\.elapsedSeconds===CLARITY_COURSE_SECONDS&&restoredTime\.remainingSeconds===0/)
 assert.match(restored,/if\(timedEnd\)\{\s*clarityTimeLimit\.current=true/)
 const relay=ui.slice(ui.indexOf('  function acceptClarityRelayClock('),ui.indexOf('  function queuePrivateDraft('))
 assert.match(relay,/projectClarityPanelClock\(\{previous:relayClockRef\.current,selection,owner,ack\}\)/)
 assert.match(relay,/if\(next\.status==='time_limit'\)\{\s*clarityTimeLimit\.current=true/)
 assert.equal((ui.match(/clarityTimeLimit\.current\s*=\s*true/g)||[]).length,2)
 assert.doesNotMatch(ui.replace(restored,'').replace(relay,''),/clarityTimeLimit\.current\s*=\s*true/)
 assert.ok(ui.includes("sessionClockStarted&&openingProgress.completed&&!openingProgress.declined"))
})


test('disabled Clarity entry cannot consume quota and retired grants stay off with the relay enabled',async()=>{
 const route=load('app/api/app/[...path]/route.js')
 const access=load('lib/app/clarity-course-access.js')
 const handler=route.slice(route.indexOf("if (joined === 'my-coach/live-token')"),route.indexOf("if (joined === 'my-coach/live-checkpoint')"))
 const veto=handler.indexOf("if(clarityCourseDay(start.courseSessionId)&&!clarityCourseEnabled())throw new AppError('CLARITY_COURSE_UNAVAILABLE',503)")
 const attempts=handler.indexOf('await consumeRateBatch(config,liveQuota.attempts)')
 const reserve=handler.indexOf('await clarityReserve(')
 const mint=handler.indexOf('issueGeminiFreeLiveToken(vendor,start')
 assert.ok(veto>handler.indexOf('normalizeGeminiFreeLiveStart(')&&attempts>veto&&reserve>attempts&&mint>reserve)
 assert.match(access,/const CLARITY_TRUSTED_TRANSPORT_ADAPTER_READY=false/)
 let writes=0
 const candidate=access.replace(/^import .*$/gm,'').replace(/\bexport /g,'')
   .replace('CLARITY_TRUSTED_TRANSPORT_ADAPTER_READY=false','CLARITY_TRUSTED_TRANSPORT_ADAPTER_READY=true')
 const {clarityCourseEnabled,clarityReserve}=runInNewContext(candidate+'\n;({clarityCourseEnabled,clarityReserve})',{
   process:{env:{HH_CLARITY_FREE_COURSE_ENABLED:'true',HH_CLARITY_CUMULATIVE_CLOCK_ENABLED:'true'}},
   AppError:Error,clarityCourseDay:()=>1,randomUUID:()=>crypto.randomUUID(),transaction:()=>{writes++},
 })
 assert.equal(clarityCourseEnabled(),true)
 await assert.rejects(()=>clarityReserve({}, {}, 'clarity_day_1'),/CLARITY_COURSE_UNAVAILABLE/)
 assert.equal(writes,0)
})

test('continued method registration waits for the same S00 authorization used by dialogue',async()=>{
  const source=load('components/my-coach-live-dialogue.jsx')
  const implementation=source.slice(source.indexOf('  async function ensureCoachMethodSession()'),source.indexOf('  async function rateCoachAnswer('))
  const methodSession={accountId:'account',methodId:'tgrow',methodSessionId:'method'}
  let suppliedScope,request
  const register=runInNewContext(implementation+'\nensureCoachMethodSession',{
    AbortController,methodSession,methodHandshake:{current:null},personaId:'max',setTimeout,clearTimeout,
    protocolOwnerRef:{current:'account'},applyEmotionResponse:(result,options)=>{assert.equal(result.started,true);assert.equal(options.sessionId,methodSession.methodSessionId)},
    selectedCourseId:'introductory',conversationalScenarioVersion:'scenario',
    directRecoveryOrigin:{current:{draftId:'draft',mode:'continue'}},
    directRecovery:{current:{async headers(scope){suppliedScope=scope;return {'X-HH-Coach-Recovery':'proof'}}}},
    async fetch(_url,options){request=options;return {ok:true,json:async()=>({...methodSession,started:true})}},
  })
  assert.equal(await register(),true)
  assert.equal(suppliedScope.draftId,'draft')
  assert.equal(suppliedScope.mode,'continue')
  assert.equal(suppliedScope.courseSessionId,'introductory')
  assert.equal(JSON.parse(request.body).courseScenarioVersion,'scenario')
  assert.equal(request.headers['X-HH-Coach-Recovery'],'proof')
})

test('Free Live capability discovery waits for owner and recovers a transient failure without switching an active session',async()=>{
 const {readCoachEntryCapabilities}=await import('../lib/coaching/coach-entry-capability-budget.mjs')
 const source=load('components/my-coach-live-dialogue.jsx')
 const block=source.slice(source.indexOf('  // Read capabilities only after account bootstrap.'),source.indexOf('  useEffect(()=>{if(transcriptRef.current)'))
 assert.match(block,/\},\[protocolOwnerReady,greetingIdentityAttempt,engineAttempt\]\)/)
 async function run({ready=true,results=[],manual=false,started=false,turns=[],ownerChanged=false}={}){
  let calls=0,selected=[],capabilities=[],auth=[],notices=[],nativeOwner=[]
  let owner={current:'owner'}
  let resolveDone
  const done=new Promise(resolve=>{resolveDone=resolve})
  const effect=block.replace('void check()','void check().finally(resolveDone)')
  const invoke=new Function('useEffect','protocolOwnerReady','greetingIdentityAttempt','engineAttempt','protocolOwnerRef','engineManuallySelectedRef','protocolStartedRef','turnsRef','readGeminiEngineStatus','readCoachEntryCapabilities','setGeminiCapabilities','setNativeOwnerStatus','setAuthRequired','setCoachEngine','setPlaybackNotice','clarityDay','lang','AbortController','resolveDone',effect)
  let cleanup
  invoke(fn=>{cleanup=fn();if(!cleanup)resolveDone()},ready,0,0,owner,{current:manual},{current:started?'started':null},{current:turns},async()=>{
   calls++
   if(ownerChanged)owner.current='other'
   return results.shift()||{kind:'unavailable'}
  },readCoachEntryCapabilities,x=>capabilities.push(x),x=>nativeOwner.push(x),x=>auth.push(x),x=>selected.push(x),x=>notices.push(x),null,'en',AbortController,resolveDone)
  await done;cleanup?.()
  return {calls,selected,capabilities,auth,notices,nativeOwner}
 }
 const live={kind:'ok',capabilities:{gemini_live_free:true,native_practice_access:true,native_free_owner:true}}
 assert.equal((await run({ready:false})).calls,0)
 const recovered=await run({results:[{kind:'unavailable'},live]})
 assert.equal(recovered.calls,2);assert.deepEqual(recovered.selected,['gemini_live_free']);assert.deepEqual(recovered.auth,[false])
 assert.deepEqual(recovered.nativeOwner,[{accountId:'owner',allowed:true,quotaOwner:true}])
 assert.deepEqual((await run({ownerChanged:true,results:[live]})).nativeOwner,[])
 for(const options of [{manual:true},{started:true},{turns:[{}]},{ownerChanged:true}]){
  const result=await run({...options,results:[live]});assert.deepEqual(result.selected,[])
 }
 const unavailable=await run();assert.equal(unavailable.calls,2);assert.deepEqual(unavailable.selected,['groq_stream']);assert.match(unavailable.notices[0],/Gemini Live/)
 assert.deepEqual(unavailable.nativeOwner,[{accountId:'owner',allowed:null,failure:'unavailable'}])
 const login=await run({results:[{kind:'login'}]});assert.deepEqual(login.auth,[true]);assert.deepEqual(login.selected,[])
 assert.equal(login.calls,1)
 assert.deepEqual(login.nativeOwner,[{accountId:'owner',allowed:null,failure:'login'}])
 const ordinary=await run({results:[{kind:'ok',capabilities:{native_practice_access:true,native_free_owner:false}}]})
 assert.deepEqual(ordinary.nativeOwner,[{accountId:'owner',allowed:true,quotaOwner:false}])
 const anonymous=await run({results:[{kind:'ok',capabilities:{native_practice_access:false,native_free_owner:false}}]})
 assert.deepEqual(anonymous.nativeOwner,[{accountId:'owner',allowed:false,quotaOwner:false}])
 assert.deepEqual((await run({ownerChanged:true,results:[{kind:'login'}]})).nativeOwner,[])
})

test('daily allowance explicitly refers to Gemini Live Free in every supported locale',async()=>{
 const {coachingAllowancePresentation,COACHING_FREE_DAILY_SECONDS}=await import('../lib/coaching/coaching-allowance-presentation.mjs')
 assert.equal(COACHING_FREE_DAILY_SECONDS,2700)
 const snapshot={available:true,accountId:'owner',remainingSeconds:0,busy:false,resetAt:'2026-12-02T05:00:00Z',timezone:'America/Toronto'}
 for(const locale of ['en','ru','es']){
  const empty=coachingAllowancePresentation(snapshot,'owner',locale)
  assert.match(empty.label,/Gemini Live Free/)
  assert.match(empty.notice,/Gemini Live Free/)
  assert.equal(empty.level,'empty')
  assert.equal(coachingAllowancePresentation({...snapshot,remainingSeconds:2700},'owner',locale).remaining,'45:00')
  assert.match(coachingAllowancePresentation({...snapshot,busy:true},'owner',locale).notice,/Gemini Live Free/)
  assert.equal(coachingAllowancePresentation(snapshot,'other',locale),null)
 }
})
test('a dedicated Free key cannot be reused as the private Live credential even with all approvals',async()=>{
 const {geminiCoachLiveConfig}=await import('../lib/coaching/gemini-live-provider.mjs')
 const privateKey='AIza'+'B'.repeat(36),freeKey='AIza'+'A'.repeat(36)
 const approved={HH_MY_COACH_GEMINI_LIVE_ENABLED:'true',HH_MY_COACH_GEMINI_PAID_PRIVACY_APPROVED:'true',
  HH_MY_COACH_GEMINI_SPEND_APPROVED:'true',HH_MY_COACH_GEMINI_DIRECTOR_BRIDGE_VERIFIED:'true',
  HH_GEMINI_API_KEY:privateKey,HH_GEMINI_FREE_API_KEY:freeKey}
 assert.equal(geminiCoachLiveConfig({...approved,HH_GEMINI_API_KEY:freeKey}),null)
 assert.equal(geminiCoachLiveConfig({...approved,HH_MY_COACH_GEMINI_SPEND_APPROVED:'false'}),null)
 assert.equal(geminiCoachLiveConfig(approved)?.apiKey,privateKey)
})


test('My Coach never mounts the legacy mixed-provider voice fallback',()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(source,/<MyCoachSpeechLoop\b/)
 assert.match(source,/liveVoiceSelected&&liveVoiceReady\?<MyCoachGeminiLive/)
 assert.match(source,/data-coach-free-live-unavailable role="status"/)
 assert.match(source,/const activeSpeechReviewConsent=false/)
 assert.match(source,/available=\{false\} archive=\{archivedGreeting\}/)
 assert.match(source,/onSubmit=\{send\}/,'working text interaction remains independent')
})

test('native Chat offers verified Free training or explicit text before any private voice preparation',async()=>{
 const source=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
 const begin=source.indexOf('  function offerFreshSession('),end=source.indexOf('  async function confirmFreshSession(',begin)
 assert.ok(begin>=0&&end>begin)
 async function run({training=false,text=false,continuing=false,storageDenied=false}={}){
  const owner='owner',calls=[],updates=[]
  const context={clarityCourseId:()=>null,clarityDay:null,initialBusinessCourseId:null,goalTopic:null,
   protocolOwnerRef:{current:owner},personaId:'mira',courseRunId:null,businessRunId:null,
   COACH_ACQUAINTANCE_ID:'acquaintance',clarityCourseDay:()=>false,entryKindFor:()=> 'acquaintance',
   freshRecoveryAttempt:{current:null},resumeInFlight:{current:false},draftRecovery:null,
   resumeList:{owner,items:[]},canResumeWithSelectedCoach:()=>false,draftMountedRef:{current:true},
   setTrainingPreview:()=>{},setFreshRecovery:value=>updates.push(value),
   prepareTrainingPilot:async()=>{calls.push('verified-pilot');return training},
   prepareAcquaintanceRecovery:async(actualOwner,textOnly)=>{
    assert.equal(actualOwner,owner);assert.equal(textOnly,true)
    calls.push('text-prepare')
    if(storageDenied)throw Object.assign(Error('DENIED'),{code:'MY_COACH_ACQUAINTANCE_CONSENT_REQUIRED'})
    return {text:true,modes:['start','continue'],remainingSeconds:90}
   }}
  const open=Function(...Object.keys(context),source.slice(begin,end)+'\nreturn offerFreshSession')(...Object.values(context))
  assert.equal(open('acquaintance',{textOnly:text,requireContinue:continuing}),false)
  await new Promise(resolve=>setImmediate(resolve))
  return {calls,updates}
 }
 const consent=await run({text:true,storageDenied:true})
 assert.deepEqual(consent.calls,['text-prepare'])
 assert.equal(consent.updates.at(-1).textConsentRequired,true)
 assert.equal(consent.updates.at(-1).voiceError,null)
 const denied=await run()
 assert.deepEqual(denied.calls,['verified-pilot'])
 assert.equal(denied.updates.at(-1).status,'error')
 assert.equal(denied.updates.at(-1).voiceError,'MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE')
 const permitted=await run({training:true})
 assert.deepEqual(permitted.calls,['verified-pilot'])
 assert.equal(permitted.updates.at(-1).status,'training')
 for(const continuing of [false,true]){
  const text=await run({text:true,continuing})
  assert.deepEqual(text.calls,['text-prepare'])
  assert.equal(text.updates.at(-1).status,'ready')
 }
 const prior=await run({training:true,continuing:true})
 assert.deepEqual(prior.calls,[])
 assert.equal(prior.updates.at(-1).voiceError,'MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE')
})

test('the private native relay fails before storage or provider work under the Free-only voice policy',async()=>{
 const source=readFileSync(new URL('../lib/app/my-coach-acquaintance-live.js',import.meta.url),'utf8')
 const code=source.replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'')
 class ErrorType extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 const api=Function('AppError',code+'\nreturn {nativeAcquaintanceAvailable,openMyCoachAcquaintanceRelay};')(ErrorType)
 for(const country of ['US','CA','DE',null])assert.equal(api.nativeAcquaintanceAvailable(country),false)
 let sockets=0
 await assert.rejects(()=>api.openMyCoachAcquaintanceRelay({}, {id:'owner'},{
  country:'US',client:{},frame:{},canOpen:()=>true,segmentDeadlineMs:Date.now()+180000,
  createProviderSocket:()=>{sockets++;throw Error('private provider must remain unavailable')}
 }),{code:'MY_COACH_ACQUAINTANCE_VOICE_UNAVAILABLE',status:503})
 assert.equal(sockets,0)
})

test('My Coach dynamic speech is unavailable before body, quota or any provider even with stale vendor settings',async()=>{
 const source=load('app/api/app/my-coach/voice/synthesize/route.js')
 const code=source.replace(/^import [\s\S]*? from ['"][^'"]+['"]\n/gm,'').replace(/^export /gm,'')
 let authenticated=true,sameOrigin=true,reads=0,rates=0,providers=0
 class AppError extends Error{constructor(code,status){super(code);this.code=code;this.status=status}}
 const unavailable=()=>{providers++;throw Error('NO_SECONDARY_SPEECH_PROVIDER')}
 const deps={NextResponse:{json:(body,options={})=>({body,status:options.status??200,headers:options.headers})},
  getAppConfig:()=>({}),requireSameOrigin:()=>{if(!sameOrigin)throw new AppError('ORIGIN_NOT_ALLOWED',403)},
  createRequestAuth:()=>({verified:async()=>{if(!authenticated)throw new AppError('SIGN_IN_REQUIRED',401);return{id:'synthetic-owner'}},apply:value=>value}),
  consumeRate:()=>{rates++;throw Error('NO_TTS_QUOTA')},readBody:()=>{reads++;throw Error('NO_TTS_BODY')},
  safeError:error=>({code:error.code??'INTERNAL',status:error.status??500}),PRIVATE_HEADERS:{'cache-control':'private, no-store'},AppError,
  GOOGLE_PROVIDER:'google_chirp3_hd',googleChirpConfig:unavailable,myCoachFishConfig:unavailable,
  geminiCoachTtsConfig:unavailable,synthesizeGeminiCoachTts:unavailable,synthesizeGoogleChirp:unavailable,fetch:unavailable}
 const api=Function(...Object.keys(deps),code+'\nreturn {GET,POST};')(...Object.values(deps))
 const request={headers:{get:()=>null},signal:null}
 const metadata=await api.GET(request)
 assert.equal(metadata.status,200)
 assert.deepEqual(metadata.body,{available:false,provider:null,model:null,requiresSeparateConsent:true,
  geminiTtsFreeAvailable:false,geminiTtsPaidAvailable:false})
 for(const provider of ['google_chirp3_hd','fish_free','gemini_tts_free','gemini_tts_paid']){
  const response=await api.POST({...request,body:{provider,preview:true,voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true}})
  assert.equal(response.status,503,provider)
  assert.equal(response.body.error,'MY_COACH_TTS_DISABLED',provider)
 }
 authenticated=false
 assert.equal((await api.GET(request)).status,401)
 assert.equal((await api.POST(request)).status,401)
 authenticated=true;sameOrigin=false
 assert.equal((await api.POST(request)).status,403)
 assert.deepEqual({reads,rates,providers},{reads:0,rates:0,providers:0})
})

test('entry requires explicit practice and quota flags on the same account and distinguishes login from outage',async()=>{
 const source=load('components/my-coach-live-dialogue.jsx')
 const probe=source.slice(source.indexOf('async function readGeminiEngineStatus('),source.indexOf('const assistantText='))
 const signal=new AbortController().signal
 for(const [status,access,role,kind] of [
  [200,true,true,'ok'],[200,true,false,'ok'],[200,false,false,'ok'],
  [200,undefined,true,'unavailable'],[200,'true',false,'unavailable'],[200,true,null,'unavailable'],[200,true,'false','unavailable'],
  [401,null,null,'login'],[409,null,null,'login'],[503,null,null,'unavailable'],
 ]){
  const read=runInNewContext(probe+'\nreadGeminiEngineStatus',{fetch:async(url,options)=>{
   assert.equal(url,'/api/app/my-coach/engines')
   assert.equal(options.headers['X-HH-Account-ID'],'account')
   assert.equal(options.signal,signal)
   assert.equal(options.cache,'no-store')
   return {status,ok:status===200,json:async()=>({schema:'HH_MY_COACH_ENGINES_V1',native_practice_access:access,native_free_owner:role})}
  }})
  const result=await read(signal,'account')
  assert.equal(result.kind,kind)
  if(kind==='ok'){
   assert.equal(result.capabilities.native_free_owner,role)
   assert.equal(result.capabilities.native_practice_access,access)
  }
 }
})

test('retry only rechecks metadata after an outage, but clears the old account before re-authentication',()=>{
 const source=load('components/my-coach-live-dialogue.jsx')
 const body=source.slice(source.indexOf('  function retryEntryAccess('),source.indexOf('  const [privateRecall,'))
 for(const writtenChatEntry of [true,false])for(const failure of ['unavailable','login']){
  const calls=[],owner={current:'account'},turnsRef={current:[]}
  const controller=new AbortController(),attempt={owner:'account',protocol:'protocol',controller}
  const geminiAvailabilityInFlightRef={current:attempt}
  const retry=runInNewContext(body+'\nretryEntryAccess',{
   greetingAccepted:false,protocolStartedRef:{current:null},turnsRef,entryAccess:{failure},protocolOwnerRef:owner,geminiAvailabilityInFlightRef,
   writtenChatEntry,setDraft:draft=>calls.push(['draft',draft]),
   setProtocolOwnerReady:ready=>calls.push(ready),setGeminiCapabilities:c=>calls.push(Object.keys(c).length),
   setNativeOwnerStatus:s=>calls.push(s),setEngineAttempt:fn=>calls.push('probe'+fn(0)),
   setGreetingIdentity:v=>calls.push(v.status),setGreetingIdentityAttempt:fn=>calls.push('identity'+fn(0)),
  })
  turnsRef.current.push({});retry();assert.deepEqual(calls,[])
  assert.equal(controller.signal.aborted,false)
  assert.equal(geminiAvailabilityInFlightRef.current,attempt)
  turnsRef.current=[];retry()
  assert.equal(controller.signal.aborted,failure==='login')
  assert.equal(geminiAvailabilityInFlightRef.current,failure==='login'?null:attempt)
  assert.equal(owner.current,failure==='login'?null:'account')
  assert.deepEqual(calls,failure==='login'?[...(writtenChatEntry?[['draft','']]:[]),false,null,0,'loading','identity1']:[null,'probe1'])
 }
})

test('a verified member with voice access can still deliberately choose text and preserve recovery',()=>{
 const host=load('components/my-coach-live-dialogue.jsx'),gate=load('components/my-coach-greeting-gate.jsx')
 const handler=host.slice(host.indexOf('  function acceptGreetingIntent('),host.indexOf('  function enterCoachingFromGreeting('))
 const intent={kind:'acquaintance',courseSessionId:'acquaintance',accountId:'owner',personaId:'mira',courseRunId:null,startVoice:false,textOnly:true}
 for(const [quotaOwner,accountId,startVoice,expected,channelEntry=null] of [
  [false,'owner',false,1],[false,'other',false,0],[false,'owner',true,0],[null,'owner',false,0],[true,'owner',false,0],
  [false,'owner',false,0,{kind:'written-chat'}],[false,'owner',false,0,{kind:'resume-call'}],
 ]){
  const calls=[]
  const accept=runInNewContext(handler+'\nacceptGreetingIntent',{
   protocolOwnerRef:{current:'owner'},draftMountedRef:{current:true},greetingEntered:{current:false},resumeInFlight:{current:false},
   protocolOwnerReady:true,personaId:'mira',courseRunId:null,COACH_ACQUAINTANCE_ID:'acquaintance',clarityCourseId:()=>null,
   clarityDay:null,initialBusinessCourseId:null,goalTopic:null,channelEntry,entryAccess:{accountId,allowed:true,quotaOwner},
   offerFreshSession:(id,options)=>calls.push({id,options}),
  })
  accept({...intent,startVoice})
  assert.equal(calls.length,expected)
  if(expected){assert.equal(calls[0].id,'acquaintance');assert.equal(calls[0].options.textOnly,true)}
 }
 assert.match(gate,/const writeOnly=accountSaving&&accountId&&nativeFreeOwner===false[\s\S]*?data-coach-profile-write[^\n]+launchAcquaintance\(false,true\)/)
 assert.match(gate,/quickLanding&&smartStartSelected&&writeOnly&&<button[^\n]*data-coach-profile-write/)
 // Legacy text chat is a deliberate independent action; it never displaces Smart Start.
 assert.match(gate,/data-coach-profile-chat data-coach-selected-format=\{quickEntry\?\.id\} data-coach-smart-start=\{smartStartSelected\?'true':undefined\}/)
 assert.match(gate,/data-coach-profile-chat data-coach-selected-format[^>]*onClick=\{event=>startQuickFormat\(event\.nativeEvent\.isTrusted\)\}/)
 assert.match(gate,/data-coach-greeting-acquaintance[^\n]+openAcquaintance\(event.nativeEvent.isTrusted\)/)
 assert.match(gate,/data-coach-access-retry onClick=\{onRetryAccess\}/)
 assert.match(gate,/nativeOwnerPending&&!accessError&&<p role="status">/)
})

test('initial and manual voice checks time out even on a stalled body and do not admit late success',async()=>{
 const windowSource=load('lib/coaching/native-voice-window.mjs').replace(/^export /gm,'')
 const panel=load('components/anti-stress-native-rehearsal.jsx')
 const assignments=[...panel.matchAll(/readinessRef\.current=(readNativeVoiceAfterRelayClose\(\(\)=>readNativeVoiceReadiness\(path,(check|abort)\.signal\),nativeRelayClosing\?\.accountId===accountId\?nativeRelayClosing\.task:null,\2\.signal\))/g)]
 const closeRead=runInNewContext(windowSource+'\nreadNativeVoiceAfterRelayClose')
 assert.equal(assignments.length,2)
 assert.deepEqual(assignments.map(match=>match[2]).sort(),['abort','check'])
 // Both readiness paths must wait only for the same account's bounded close,
 // forwarding the original abort signal. Preserve the real timeout tests below.
 for(const [,expression,signalName] of assignments){
  for(const closingAccount of ['owner','other',null]){
   const signal={aborted:false}
   let release
   const task=new Promise(resolve=>{release=resolve})
   const seen=[]
   const checking=runInNewContext(expression,{
    nativeRelayClosing:closingAccount?{accountId:closingAccount,task}:null,
    accountId:'owner',path:'/voice',[signalName]:{signal},
    readNativeVoiceAfterRelayClose:closeRead,
    readNativeVoiceReadiness:(path,forwarded)=>{seen.push([path,forwarded===signal]);return {available:true}}
   })
   await Promise.resolve()
   await Promise.resolve()
   assert.deepEqual(seen,closingAccount==='owner'?[]:[['/voice',true]])
   signal.aborted=true
   release(false)
   assert.equal((await checking).available,true)
   assert.deepEqual(seen,[['/voice',true]])
  }
 }
 for(const mode of ['timeout','stalled body','retired','success','invalid']){
  const view=new AbortController()
  let fire,finish,signal,cleared=false
  const pending=new Promise(resolve=>{finish=resolve})
  const read=runInNewContext(windowSource+'\nreadNativeVoiceReadiness',{
   AbortController,fetch:async(_,options)=>{
    signal=options.signal
    if(mode==='timeout')return pending
    return {ok:true,json:async()=>mode==='invalid'?{}:mode==='success'?{available:true}:pending}
   },
   setTimeout:(fn,ms)=>{assert.equal(ms,8000);fire=fn;return 7},clearTimeout:id=>{assert.equal(id,7);cleared=true},
  })
  const checking=read('/voice',view.signal)
  await new Promise(resolve=>setImmediate(resolve))
  if(mode==='timeout'||mode==='stalled body')fire()
  if(mode==='retired')view.abort()
  const value=await checking
  assert.equal(value.available,mode==='success')
  if(!value.available)assert.equal(value.reason,'connection_check_failed')
  assert.equal(view.signal.aborted,mode==='retired')
  assert.equal(signal.aborted,['retired','timeout','stalled body'].includes(mode))
  assert.equal(cleared,true)
  finish({available:true})
 }
})

test('standard microphone timeout, pause and late permission never take over a retry',async()=>{
  const source=load('components/my-coach-gemini-live.jsx')
  const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))
  const runtime={current:null},starting={current:false},timers=new Set(),events=[]
  const accounting=new Set(),key='data-coach-turn-accounting'
  const turnDiagnosticRef={current:{removeAttribute:name=>accounting.delete(name)}}
  const {begin,finishCourseMedia}=runInNewContext(
    section('  function clearTurnAccounting()', '  const notify=text=>')+
    section('  async function begin(r,microphone)','  function startSession()')+
    section('  function finishCourseMedia(r,nextPhase)','  function stopCourseRelay(')+
    '({begin,finishCourseMedia})',{
      runtime,starting,turnDiagnosticRef,navigator:{},t:{micResumeFailed:'retry'},
      setTimeout(fn,ms){if(ms===30000)timers.add(fn);return fn},clearTimeout(fn){timers.delete(fn)},
      notify:message=>events.push(message),stop(){finishCourseMedia(runtime.current,'idle')},
      preserveUnconfirmedInput(){},teardown(r){r.ended=true;timers.delete(r.micPermissionTimer)},
      phaseChange(){},setAudioNeedsGesture(){},activateCoachIos27LiveDuplex(){},
      watchMicrophone(){},installCapture:async()=>{},connectAcquaintanceRelay:async()=>events.push('relay')
    })
  function tap(microphone){
    accounting.add(key)
    starting.current=true
    runtime.current={nativeAcquaintance:{mode:'standard'}}
    return begin(runtime.current,microphone)
  }
  function stream(readyState){
    const track={readyState,enabled:true,stop:()=>events.push('released')}
    return {getTracks:()=>[track],getAudioTracks:()=>[track]}
  }
  const first=Promise.withResolvers(),second=Promise.withResolvers()
  const expired=tap(first.promise)
  const [timeout]=timers
  timeout()
  assert.equal(starting.current,false)
  assert.equal(accounting.has(key),false)
  const paused=tap(second.promise)
  finishCourseMedia(runtime.current,'paused')
  assert.equal(starting.current,false)
  assert.equal(accounting.has(key),false)
  await tap(Promise.resolve(stream('ended')))
  assert.deepEqual(events,['retry','retry'])
  await tap(Promise.resolve(stream('live')))
  const current=runtime.current
  timeout()
  first.resolve(stream('live'));second.resolve(stream('live'))
  await Promise.all([expired,paused])
  assert.equal(runtime.current,current)
  assert.equal(accounting.has(key),true,'late permissions must not clear the current attempt')
  assert.equal(timers.size,0)
  assert.deepEqual(events,['retry','retry','relay','released','released'])
})

import {refreshCoachLiveDuplex,restoreCoachIos27LiveDuplex} from '../lib/personal-coaching/coach-ios-live-duplex.mjs'
const duplexEpochTick=()=>new Promise(resolve=>setTimeout(resolve,0))
function duplexEpochFixture(){
 let category='play-and-record'
 const writes=[]
 const session={get type(){return category},set type(v){category=v;writes.push(v)}}
 const nav={userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',audioSession:session}
 return {session,nav,writes}
}
test('a resumed epoch cannot inherit a stale queued route restoration',async()=>{
 const {session,nav,writes}=duplexEpochFixture();let epoch=1
 const current=e=>()=>epoch===e
 assert.equal(refreshCoachLiveDuplex(nav,current(1),true),true)
 assert.equal(session.type,'auto')
 epoch=2
 assert.equal(refreshCoachLiveDuplex(nav,current(2),false),true)
 await duplexEpochTick()
 assert.equal(session.type,'play-and-record')
 assert.deepEqual(writes,['auto','play-and-record'])
})
test('a current overlapping refresh still coalesces into one transition',async()=>{
 const {session,nav,writes}=duplexEpochFixture();const current=()=>true
 refreshCoachLiveDuplex(nav,current,true);refreshCoachLiveDuplex(nav,current,true)
 await duplexEpochTick()
 assert.equal(session.type,'play-and-record')
 assert.deepEqual(writes,['auto','play-and-record'])
})
test('no current owner never reopens a stopped microphone route',async()=>{
 const {session,nav,writes}=duplexEpochFixture();let active=true
 refreshCoachLiveDuplex(nav,()=>active,true);active=false
 assert.equal(refreshCoachLiveDuplex(nav,()=>false,false),false)
 restoreCoachIos27LiveDuplex(nav)
 await duplexEpochTick()
 assert.equal(session.type,'auto')
 assert.deepEqual(writes,['auto','playback','auto'])
})
test('a new current epoch receives its own guarded task, then can stop',async()=>{
 const {session,nav,writes}=duplexEpochFixture();let epoch=1
 refreshCoachLiveDuplex(nav,()=>epoch===1,true)
 epoch=2
 session.type='play-and-record'
 refreshCoachLiveDuplex(nav,()=>epoch===2,true)
 epoch=3
 await duplexEpochTick()
 assert.equal(session.type,'auto')
 assert.deepEqual(writes,['auto','play-and-record','auto'])
})
