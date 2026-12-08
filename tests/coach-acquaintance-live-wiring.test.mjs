import './coach-acquaintance-render.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {lockedCoachSessionVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {findAcquaintanceGreeting} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'

const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8')
test('the normal acquaintance Play selects recorded audio for this coach and locale without generating on a miss',async()=>{
 for(const [locale,coach,version] of [['ru','merlin',12],['en','mira',4],['es','harry',null]]){
  const attempts=[]
  const selected=await findAcquaintanceGreeting(coach,locale,new AbortController().signal,async(url,options)=>{
   assert.equal(options.method,'HEAD')
   const path='/api/coaching/intro/'+locale+'/'+coach
   assert.ok(url.startsWith(path+'?v=')&&url.endsWith('&archive=1'))
   attempts.push(url)
   const found=url===path+'?v='+version+'&archive=1'
   return new Response(null,{status:found?200:404,headers:found?{'Content-Type':'audio/mpeg'}:{}})
  })
  assert.equal(selected,version?'/api/coaching/intro/'+locale+'/'+coach+'?v='+version:null)
  assert.equal(attempts.length,version===12?1:2)
 }
 const controller=new AbortController()
 controller.abort()
 assert.equal(await findAcquaintanceGreeting('mira','en',controller.signal,()=>assert.fail('cancelled account lookup')),null)
 const dialogue=await read('components/my-coach-live-dialogue.jsx')
 assert.match(dialogue,/<AcquaintanceQuestionVoice\b/)
 assert.match(dialogue,/nextQuestion\?\.\(result\.encounter\)/)
})

test('a configured editorial capability cannot suppress the available recorded greeting in the archive-only text host',async()=>{
 const dialogue=await read('components/my-coach-live-dialogue.jsx')
 const selection=dialogue.slice(dialogue.indexOf('  const acquaintanceTextChoice='),dialogue.indexOf('  useEffect(()=>{\n    if(!freshGreeting'))
 assert.ok(selection.includes('const acquaintancePlayLabel='))
 assert.match(dialogue,/<AcquaintanceQuestionVoice[\s\S]*?available=\{false\} archive=\{archivedGreeting\}/)
 const entry={text:true,publicQuestionVoiceAvailable:true}
 const labels={question:'dynamic question',greeting:'recording',replayGreeting:'replay recording'}
 const archive={entry,locale:'en',personaId:'mira',path:'/api/coaching/intro/en/mira?v=8'}
 function project(overrides={}){
  return runInNewContext(selection+'\n;({freshGreeting,archivedGreeting,acquaintancePlayback,acquaintancePlayLabel})',{
   acquaintanceEntry:entry,acquaintanceText:false,acquaintanceResult:null,acquaintanceSnapshot:null,
   acquaintanceArchive:archive,conversationLang:'en',personaId:'mira',acquaintanceVoiceCopy:{en:labels,ru:labels},...overrides
  })
 }
 const current=project()
 assert.equal(current.freshGreeting,true)
 assert.equal(current.archivedGreeting,archive.path)
 assert.equal(current.acquaintancePlayback,true)
 assert.equal(current.acquaintancePlayLabel,'recording')
 assert.equal(project({acquaintanceSnapshot:{turns:[]}}).acquaintancePlayLabel,'replay recording')
 for(const overrides of [
  {acquaintanceArchive:null},{acquaintanceArchive:{...archive,entry:{...entry}}},
  {conversationLang:'ru'},{personaId:'max'},{acquaintanceResult:'ended'},
  {acquaintanceEntry:{...entry,restoreId:'old'}},{acquaintanceSnapshot:{turns:[{role:'user'}]}}
 ]){
  const result=project(overrides)
  assert.equal(result.archivedGreeting,null)
  assert.equal(result.acquaintancePlayback,false)
 }
})


test('eligible synthetic training cannot block the independent private text introduction',async()=>{
 const dialogue=await read('components/my-coach-live-dialogue.jsx')
 const trainingStart=dialogue.indexOf("{freshRecovery.status==='training'&&freshRecovery.native")
 const trainingEnd=dialogue.indexOf("{freshRecovery.status==='ready'&&freshRecovery.native",trainingStart)
 assert.ok(trainingStart>=0&&trainingEnd>trainingStart)
 const training=dialogue.slice(trainingStart,trainingEnd)
 assert.match(training,/data-coach-acquaintance-training-text/)
 const action=training.match(/data-coach-acquaintance-training-text\s+onClick=\{(\(\)=>offerFreshSession\(freshRecovery\.id,\{\.\.\.freshRecovery\.options,textOnly:true\}\))\}/)
 assert.ok(action,'explicit text choice on the actual training panel')
 const owner='synthetic-owner',calls=[],freshRecovery={id:'acquaintance',options:{intent:{accountId:owner}}}
 const choose=runInNewContext(action[1],{freshRecovery,offerFreshSession:(id,options)=>calls.push({id,options})})
 choose()
 assert.equal(calls.length,1)
 assert.equal(calls[0].id,'acquaintance')
 assert.equal(calls[0].options.intent,freshRecovery.options.intent)
 assert.equal(calls[0].options.textOnly,true)
 const start=dialogue.indexOf('    const request=native?')
 const end=dialogue.indexOf('    request.then(',start)
 assert.ok(start>=0&&end>start)
 const nativeRequest=new Function('native','options','owner','prepareTrainingPilot','prepareAcquaintanceRecovery','canResume','directRecovery','scope',dialogue.slice(start,end)+'\nreturn request')
 const result=await nativeRequest(true,calls[0].options,owner,
  ()=>assert.fail('text must not read or be blocked by Free Live readiness'),
  async(account,text)=>{assert.equal(account,owner);assert.equal(text,true);return {modes:['start'],proof:'synthetic-text-proof'}},
  ()=>assert.fail('a fresh choice does not require continuation'),null,null)
 assert.equal(result.proof,'synthetic-text-proof')
 assert.deepEqual(result.modes,['start'])
 const pilot=await read('components/app/my-coach-acquaintance-free-pilot.jsx')
 const cleanup=pilot.slice(pilot.indexOf('  useEffect(() => () => {'),pilot.indexOf('  async function start()'))
 assert.match(cleanup,/active.current = null/)
 assert.match(cleanup,/attempt\?\.controller\.abort\(\)/)
 assert.match(cleanup,/attempt\?\.player\?\.stop\(\)/)
})

test('native acquaintance admission is dispatched by the standard session API before ordinary method authorization',async()=>{
 const route=await read('app/api/app/[...path]/route.js')
 const start=route.slice(route.indexOf("if(joined==='my-coach/session')"),route.indexOf("if (joined === 'my-coach/stream')"))
 assert.match(start,/body\?\.entryKind==='acquaintance'/)
 assert.match(start,/request\.headers\.get\('x-hh-account-id'\)!==actor\.id/)
 assert.match(start,/startMyCoachAcquaintanceSession\(config,actor,/)
 assert.match(start,/operationId:methodSessionId/)
 assert.match(start,/targetSeconds:COACH_ACQUAINTANCE_TARGET_SECONDS/)
 assert.ok(start.indexOf('startMyCoachAcquaintanceSession')<start.indexOf('startCoachMethodSession'))
})

test('portrait exposes separate acquaintance and course actions after Play and preserves both canonical IDs',async()=>{
 const source=await read('components/my-coach-greeting-gate.jsx')
 const slot=source.slice(source.indexOf('data-coach-greeting-cta-slot'),source.indexOf('data-coach-greeting-course={program}'))
 assert.match(slot,/data-greeting-actions-visible=\{greetingStarted\?'true':'false'\} aria-hidden=\{!greetingStarted\} inert=\{!greetingStarted\}/)
 // Read actual opening button tags: JSX arrow functions also contain ">".
 // Attribute order and unrelated duration/identity attributes are immaterial.
 const buttons=slot.match(/<button\b(?:\{(?:[^{}]|\{[^{}]*\})*\}|"[^"]*"|'[^']*'|[^{}"'<>])*>/g)||[]
 const primary=buttons.filter(tag=>/\sdata-coach-greeting-live-start(?:\s|>)/.test(tag))
 assert.equal(primary.length,1)
 assert.match(primary[0],/\bdisabled=\{primaryDisabled\}/)
 assert.match(primary[0],/\bonClick=\{event=>choosePrimarySession\(event\.nativeEvent\.isTrusted\)\}/)
 assert.equal(slot.split('data-coach-greeting-live-start').length-1,1)
 assert.equal(slot.split('data-coach-greeting-acquaintance').length-1,1)
 assert.match(slot,/data-greeting-actions-visible=\{greetingStarted\?'true':'false'\} aria-hidden=\{!greetingStarted\} inert=\{!greetingStarted\}[\s\S]*?data-coach-greeting-acquaintance/)
 const acquaintance=buttons.filter(tag=>/\sdata-coach-greeting-acquaintance(?:\s|>)/.test(tag))
 assert.equal(acquaintance.length,1)
 assert.match(acquaintance[0],/\bonClick=\{event=>openAcquaintance\(event\.nativeEvent\.isTrusted\)\}/)
 assert.doesNotMatch(slot,/ACQUAINTANCE_LIVE_NOTICE|hh-greeting-acquaintance-consent/)
 assert.match(source,/onMeet=\{event=>\{setSheetOpen\(false\);openAcquaintance\(Boolean\(nativeOwner&&event\?\.nativeEvent\?\.isTrusted\)\)\}\}/)
 assert.match(source,/if\(!goalTopic&&!clarityDay&&!courseRunId&&!businessRunId\)\{launchAcquaintance\(startVoice\)/)
 assert.match(source,/const sessionProgram=program==='acquaintance'\?'clarity':program/)
 assert.match(source,/coachGreetingIntent\(\{program:sessionProgram,/)
 assert.match(source,/chooseSession\(selectedTopic,\{startVoice\},mainEntry\)/)
 assert.match(source,/void gate.begin\(\{id:COACH_ACQUAINTANCE_ID,locale:lang\}\)/)
 assert.match(source,/acquaintanceRequest.owner===accountId\)\{if\(!openNativeVoice\('acquaintance','acquaintance_public'\)\)enterOrNavigateAcquaintance\(\)\}/)
 assert.match(source,/if\(!accountSaving\|\|!accountId\|\|nativeOwnerPending\)return\s+setAcquaintanceRequest\(null\)/)
 assert.match(source,/kind:'acquaintance',courseSessionId:COACH_ACQUAINTANCE_ID,accountId,personaId,courseRunId:null/)
 assert.doesNotMatch(source,/getUserMedia|startSession\(|NEXT_PUBLIC_HH_COACH_ACQUAINTANCE_ENABLED/)
 const live=await read('components/my-coach-live-dialogue.jsx')
 assert.match(live,/aria-describedby="hh-coach-voice-play-notice"/)
 assert.match(live,/id="hh-coach-voice-play-notice"[\s\S]*?ACQUAINTANCE_LIVE_NOTICE\[lang\]/)
})
test('legacy acquaintance APIs cannot offer authored audio or a free-token substitute',async()=>{
 const route=await read('app/api/app/[...path]/route.js')
 const relay=await read('lib/app/my-coach-acquaintance-live.js')
 const begin=route.indexOf("if (joined === 'my-coach/live-token')")
 const end=route.indexOf("if (joined === 'my-coach/live-checkpoint')",begin)
 assert.ok(begin>=0&&end>begin)
 const start=route.slice(begin,end)
 assert.match(start,/liveBody\?\.purpose==='acquaintance'[\s\S]*?MY_COACH_ACQUAINTANCE_RELAY_REQUIRED/)
 assert.doesNotMatch(route,/openMyCoachAcquaintanceVoice|authoredAcquaintanceOpening/)
 const editorial=route.slice(route.indexOf("if(body?.action==='speak-question')"),route.indexOf("if(body?.action==='text-turn')"))
 assert.match(editorial,/speakMyCoachAcquaintanceQuestion\(config,actor,body/)
 assert.match(editorial,/country:acquaintanceCountry\(request\)/)
 assert.match(editorial,/signal:request.signal,getAccessToken:googleFreeProjectReaderForRequest\(request\)/)
 assert.match(editorial,/reserveModelCall:\(\)=>acquaintanceModelLimits\(config,actor\)/)
 assert.match(route,/\['start','turn','voice_open'\]\.includes\(body\?\.action\).*MY_COACH_ACQUAINTANCE_RELAY_REQUIRED/)
 assert.match(relay,/my-coach-acquaintance-gemini-live-global-day/)
 assert.match(relay,/my-coach-acquaintance-gemini-live-actor-day/)
 assert.match(route,/updateClientMemoryConsent/)
 assert.match(route,/body\?\.action==='text-turn'[\s\S]*?turnMyCoachAcquaintance\(config,actor,body,\{text:true\}\)/)
})

test('the same session screen mounts one common Live transport and keeps course accounting separate',async()=>{
 const dialogue=await read('components/my-coach-live-dialogue.jsx')
 const shared=await read('components/my-coach-gemini-live.jsx')
 const upgrade=await read('lib/app/clarity-live-upgrade.js')
 const select=dialogue.slice(dialogue.indexOf('function acceptGreetingIntent('),dialogue.indexOf('function enterCoachingFromGreeting('))
 assert.ok(select.includes("const expected=id===COACH_ACQUAINTANCE_ID?'acquaintance':entryKindFor(id,privateProfile)"))
 assert.ok(select.includes("kind!==expected")&&select.includes("(kind==='acquaintance'&&courseRunId))return false"))
 assert.ok(select.includes('const entered=offerFreshSession(id,{intent,privateProfile})'))
 assert.ok(dialogue.includes('nativeRecovery:{...prepared.preview,mode:recoveryMode}'))
 assert.ok(dialogue.includes("const restoreId=nativeRecovery.mode==='continue'&&nativeRecovery.remainingSeconds>0?nativeRecovery.encounterId:null"))
 assert.ok(dialogue.includes('template:restoreId?nativeRecovery.continueTemplate:nativeRecovery.startTemplate'))
 assert.doesNotMatch(select,/startSession\?\./)
 assert.match(dialogue,/if\(acquaintanceEntry\)\{speechRef.current\?\.startSession\?\.\(\);return\}/)
 assert.match(dialogue,/<MyCoachSessionStateCard[^\n]+acquaintanceProgress[\s\S]*?scenarioFields:/)
 assert.match(dialogue,/autoSaveRef.current=false[\s\S]*?setAcquaintanceEntry\(\{accountId,operationId/)
 assert.match(dialogue,/courseSessionId=\{acquaintanceEntry\?null:selectedCourseId\}/)
 assert.match(dialogue,/nativeAcquaintance=\{acquaintanceEntry\?/i)
 assert.match(dialogue,/data-coach-acquaintance-timer/)
 assert.match(dialogue,/MyCoachMotionMedia personaId=\{personaId\} phase=\{motionPhase\} context="session"/)
 assert.match(shared,/if\(r.nativeAcquaintance\)\{[\s\S]*?await connectAcquaintanceRelay\(r\);return/)
 assert.match(shared,/connectClarityBrowserRelay\(\{selection:\{\.\.\.entry,mode:r\.nativeAcquaintance\.mode==='mini'\?'mini':'acquaintance'\}/)
 assert.match(dialogue,/liveVoiceSelected&&liveVoiceReady\?<MyCoachGeminiLive/)
 assert.doesNotMatch(dialogue,/<MyCoachSpeechLoop\b/)
 assert.doesNotMatch(shared,/public_prompts|requestAcquaintanceReply|AcquaintanceUtterance/)
 assert.match(upgrade,/openAcquaintance:[\s\S]*?openMyCoachAcquaintanceRelay\(config,actor/)
})
test('the shared acquaintance and Mini relay retains issued owner bindings and waits for accepted active ACK',async()=>{
 const shared=await read('components/my-coach-gemini-live.jsx')
 const start=shared.indexOf('  async function connectAcquaintanceRelay(')
 const end=shared.indexOf('  async function begin(',start)
 assert.ok(start>=0&&end>start)
 for(const mode of ['acquaintance','mini']){
  const issued={protocolId:'synthetic-protocol',encounterId:mode==='acquaintance'?'synthetic-encounter':undefined,
   accountId:'synthetic-owner',personaId:'mira',locale:'ru',templateVersion:'synthetic-pinned-version',recoveryProof:'synthetic-proof'}
  const calls=[],runtime={current:null},propsRef={current:{onSessionStart:()=>calls.push('start')}}
  let options,accept=true
  const r={abort:new AbortController(),ended:false,paused:false,ready:false,
   nativeAcquaintance:{mode,prepare:async signal=>{assert.equal(signal,r.abort.signal);return issued},
    onClock:()=>accept,onClose:()=>calls.push('closed'),unavailable:'unavailable'},replyWatch:{touch:()=>calls.push('watch')}}
  runtime.current=r;propsRef.current.nativeAcquaintance=r.nativeAcquaintance
  const connect=new Function('runtime','connectClarityBrowserRelay','propsRef','phaseChange','finishCourseMedia','notify','coachingAllowanceNoticeText','lang','handleAudio',
   shared.slice(start,end)+'\nreturn connectAcquaintanceRelay')(
    runtime,value=>{options=value;return {}},propsRef,phase=>calls.push(phase),()=>calls.push('media-stop'),
    ()=>calls.push('notice'),()=>'', 'ru',()=>calls.push('audio'))
  await connect(r)
  assert.deepEqual(options.selection,{...issued,mode})
  assert.equal(options.explicitPlay,true)
  assert.deepEqual(calls,[],'preparation and socket construction are not a completed start')
  options.onProvider({audio:'synthetic-only'});assert.deepEqual(calls,[])
  assert.equal(options.onClock({status:'paused'}),true);assert.equal(r.ready,false)
  accept=false
  assert.equal(options.onClock({status:'active'}),false);assert.equal(r.ready,false)
  assert.deepEqual(calls,[],'rejected owner/clock ACK must not open microphone transport')
  accept=true
  assert.equal(options.onClock({status:'active'}),true)
  assert.equal(r.speechEncounterId,issued.encounterId||issued.protocolId)
  assert.deepEqual(calls,['start','thinking','watch'])
  options.onProvider({audio:'synthetic-only'});assert.equal(calls.at(-1),'audio')
  r.paused=true;const count=calls.length
  options.onProvider({audio:'synthetic-only'});assert.equal(calls.length,count)
  runtime.current=null
  assert.equal(options.onClock({status:'active'}),false)
 }
})
test('shared profile is available by default after the owner saves confirmed fields; reads remain account scoped',async()=>{
 const service=await read('lib/app/my-coach-acquaintance.js')
 const store=await read('lib/app/personal-coaching.js')
 const memory=await read('lib/app/my-coach-model-memory.js')
 assert.match(service,/input\.shareApproved!==true/)
 assert.match(service,/approvedFields\.map\(field/)
 assert.match(service,/applyReviewedAcquaintance\(/)
 assert.match(store,/seal\(packAcquaintanceRecord\(result\.record\),acquaintanceContext\(actor\),config\)/)
 assert.match(store,/acquaintanceContext=actor=>\(\{accountId:actor\.id,recordId:actor\.id,field:'my_coach\.acquaintance'/)
 assert.match(memory,/readMyCoachAcquaintanceCoachProjection/)
 assert.match(memory,/provider==='groq'/)
})

test('foundation profile survives course-history deletion and has its own explicit delete path',async()=>{
 const store=await read('lib/app/personal-coaching.js')
 const service=await read('lib/app/my-coach-acquaintance.js')
 assert.match(store,/preserved\.myCoachAcquaintanceCiphertext/)
 assert.match(store,/withMyCoachAcquaintance/)
 assert.match(service,/deleteMyCoachAcquaintance/)
 assert.match(service,/allowDelete:true/)
})

test('the server runs a separate six-stage encounter protocol and validates every answer against its issued question',async()=>{
 const service=await read('lib/app/my-coach-acquaintance.js')
 const domain=await read('lib/coaching/coach-acquaintance.mjs')
 assert.match(service,/createAcquaintanceSessionProtocol\(/)
 assert.match(service,/issueAcquaintanceProtocolQuestion\(/)
 assert.match(service,/checkAcquaintanceProtocolAnswer\(/)
 assert.match(service,/markAcquaintanceProtocolReview\(/)
 assert.match(service,/answerCheck/)
 assert.match(service,/currentQuestion\.questionId/)
 assert.match(service,/coachProtocolEvidenceVeto\(quote\)/)
 assert.match(service,/protocol:protocol\?/)
 assert.match(service,/const sessions=\(s\.sessions\|\|\[\]\)\.filter\(archiveVisible\)/)
 assert.match(domain,/ACQUAINTANCE_SESSION_PROTOCOL_VERSION/)
 assert.match(domain,/questionId!==current\.questionId/)
 assert.match(domain,/answer\.includes\(quote\)/)
 assert.match(domain,/status:'confirmed_by_client'/)
 assert.match(domain,/status:'not_shared_by_client'/)
})
test('private review and archived protocols are available on My Page and after the call',async()=>{
 const review=await read('components/app/my-page-acquaintance-review.jsx')
 const profile=await read('components/app/my-page-acquaintance-profile.jsx')
 const dialogue=await read('components/my-coach-live-dialogue.jsx')
 const ribbon=await read('components/my-coach-acquaintance-protocol.jsx')
 assert.match(review,/encounter\.phase!=='ended'/)
 assert.match(review,/action:'review',encounterId,revision:data.encounter.revision/)
 assert.match(review,/approvedFields,shareApproved:approvedFields.length>0/)
 assert.match(dialogue,/acquaintanceResult[^\n]*\n\s*<MyPageAcquaintanceReview/)
 assert.match(profile,/<MyPageAcquaintanceReview/)
 assert.match(profile,/protocol=\{session.protocol\}/)
 assert.match(ribbon,/data-acquaintance-session-protocol/)
 assert.match(ribbon,/confirmed_by_client/)
})
test('the eight introduction personas retain their selected locked Russian and English voices',()=>{
 for(const persona of ['mira','max','sofia','alex','merlin','harry','genie','caesar']){
  for(const locale of ['en','ru'])assert.ok(lockedCoachSessionVoice(persona,locale),persona+' '+locale)
  assert.equal(lockedCoachSessionVoice(persona,'es'),null)
 }
})

test('acquaintance profile permission is default-on for all My Coach personas',async()=>{
 const service=await read('lib/app/my-coach-acquaintance.js')
 const memory=await read('lib/app/my-coach-model-memory.js')
 const dialogue=await read('components/my-coach-live-dialogue.jsx')
 const domain=await read('lib/coaching/coach-acquaintance.mjs')
 assert.match(service,/export async function readMyCoachAcquaintanceCoachProjection/)
 assert.match(service,/visibleProfile\(stateOf\(raw\)\.profile,consent\)/)
 assert.match(service,/projectAcquaintanceProfile\(profile,\{shareApproved:true/)
 assert.match(memory,/readMyCoachAcquaintanceCoachProjection\(config,actor,\{provider\}\)/)
 assert.match(dialogue,/reuseProfile:true,policyVersion:ACQUAINTANCE_PRIVATE_POLICY_VERSION/)
 assert.doesNotMatch(dialogue,/checked=\{reuseProfile\}/)

 assert.match(domain,/owner confirmed acquaintance profile is available to their other AI coaches by default/)
})

test('My Page renders the shared topic coverage and continues through the introduction S00 route',async()=>{
 const profile=await read('components/app/my-page-acquaintance-profile.jsx')
 const page=await read('app/[locale]/coaching/sessions/page.jsx')
 const discovery=await read('components/public-coaching-discovery.jsx')
 const runtime=await read('components/my-coach-live-dialogue.jsx')
 assert.match(profile,/data-acquaintance-topic-coverage/)
 assert.match(profile,/data\?\.topicCoverage/)
 assert.match(profile,/href=\{data\.continuation\.href\}/)
 assert.match(page,/query\?\.acquaintance==='continue'/)
 assert.match(discovery,/continueAcquaintance=\{personaSelection\?\.continueAcquaintance\}/)
 assert.match(runtime,/offerFreshSession\(COACH_ACQUAINTANCE_ID,\{requireContinue:true\}\)/)
 assert.match(runtime,/freshRecovery\.native\?ACQUAINTANCE_COPY\.title\[conversationLang\]:coachCourseFocusLabel/)
 assert.match(runtime,/requireContinue&&!canResume\(preview\)/)
 assert.match(runtime,/modes\.includes\('continue'\)&&\s*Number\.isInteger\(preview\.remainingSeconds\)&&preview\.remainingSeconds>0/)
})

test('private native acquaintance never touches the Gemini Free Live meter, even with an obsolete caller option',async()=>{
 const source=await read('lib/app/my-coach-acquaintance.js')
 const relay=await read('lib/app/my-coach-acquaintance-live.js')
 assert.doesNotMatch(relay,/sharedFreeCoachingAllowanceEnabled|reserveTrustedFreeCoachingTime|settleTrustedFreeCoachingTime/)
 const start=source.indexOf('export async function reserveMyCoachAcquaintanceConnection')
 const end=source.indexOf('function applyNativeAcquaintanceEvidence',start)
 assert.ok(start>=0&&end>start)
 const body=source.slice(start,end).replaceAll('export async function','async function')
 assert.doesNotMatch(body,/reserveTrustedFreeCoachingTime|settleTrustedFreeCoachingTime/)
 const owner={id:'owner'},now=1000000,config={}
 const e={startedAt:now-1000},state={e}
 let writes=0
 const factory=new Function('requireUUID','withMyCoachAcquaintance','nativeEncounter','Date','acquaintanceClock','invalid','ACQUAINTANCE_RELAY_CONSENT_MS',body+'\nreturn {reserveMyCoachAcquaintanceConnection,releaseMyCoachAcquaintanceConnection}')
 const api=factory(id=>assert.ok(id),async(c,a,work,options)=>{
  assert.equal(c,config);assert.equal(a,owner);assert.equal(options.write,true)
  const result=await work(state,{consent:{},db:{query:()=>assert.fail('private relay touched the Free ledger')}})
  assert.equal(result.record,state);writes++;return result.value
 },(raw,consent,binding,actor,options)=>{assert.equal(actor,owner);assert.equal(options.checkConnection,false);return {s:raw,e:raw.e}},
 {now:()=>now},()=>({mayTransport:true}),status=>Object.assign(Error('invalid'),{status}),500)
 const first={connectionId:'first'},second={connectionId:'second'}
 const lease=await api.reserveMyCoachAcquaintanceConnection(config,owner,first,{sharedAllowance:true})
 assert.deepEqual(lease,{notBefore:now,providerDeadlineAt:e.startedAt+180000,dailyAllowanceDeadlineAtMs:null})
 const next=await api.reserveMyCoachAcquaintanceConnection(config,owner,second,{sharedAllowance:true})
 assert.equal(next.notBefore,now+500)
 assert.equal(next.providerDeadlineAt,lease.providerDeadlineAt)
 await api.releaseMyCoachAcquaintanceConnection(config,owner,first,{sharedAllowance:true,receipt:{elapsedMs:1000}})
 assert.equal(e.connectionId,'second')
 await api.releaseMyCoachAcquaintanceConnection(config,owner,second,{sharedAllowance:true,receipt:{elapsedMs:1000}})
 assert.equal(e.connectionId,undefined)
 assert.equal(writes,4)
 e.closed=true
 await assert.rejects(()=>api.reserveMyCoachAcquaintanceConnection(config,owner,first),{status:409})
 assert.equal(writes,4)
})

test('fresh admitted acquaintance starts the shared voice runner in the final trusted click only',async()=>{
 const source=await read('components/my-coach-live-dialogue.jsx')
 const start=source.indexOf('  function nativeRecoveryReady(')
 const end=source.indexOf('  function enterCoachingFromGreeting(',start)
 assert.ok(start>=0&&end>start)
 assert.match(source,/onClick=\{event=>void confirmFreshSession\(id,event\.nativeEvent\?\.isTrusted===true\)\}/)
 const invoke=new Function('freshRecovery','protocolOwnerRef','freshRecoveryAttempt','enterCoachingFromGreeting','setFreshRecovery','flushSync','speechRef','protocolOwnerReady','greetingIdentity','entryMemoryGrant','draftMountedRef',source.slice(start,end)+'\nreturn confirmFreshSession')
 const cases=[
  {mode:'start',voice:true},{mode:'restart',voice:true},
  {mode:'continue',remainingSeconds:0,voice:true},
  {mode:'continue',remainingSeconds:90,voice:false},
  {mode:'start',text:true,voice:false},{mode:'start',text:undefined,voice:false},
  {mode:'start',trusted:false,voice:false},{mode:'start',trusted:1,voice:false},
  {mode:'invalid',voice:false,skip:true},{mode:'start',owner:'other',voice:false,skip:true},
  {mode:'start',pending:true,voice:false,skip:true},{mode:'start',status:'training',voice:false,skip:true},
  {mode:'start',admitted:false,voice:false},{mode:'start',missingRunner:true,voice:true},
 ]
 for(const c of cases){
  const calls=[]
  const preview={proof:'server-bound-proof',modes:['start','restart','continue'],remainingSeconds:c.remainingSeconds??0,text:Object.hasOwn(c,'text')?c.text:false}
  const intent={kind:'acquaintance',accountId:'owner',personaId:'mira'}
  const prepared={native:true,status:c.status??'ready',owner:c.owner??'owner',preview,intent}
  let entered=false,committed=false,currentRecovery=prepared
  const run=invoke(prepared,{current:'owner'},{current:c.pending?{}:null},
   (actual,options)=>{
    assert.equal(actual,intent)
    assert.deepEqual(options,{nativeRecovery:{...preview,mode:c.mode}})
    calls.push('enter')
    if(c.admitted===false||entered)return false
    entered=true
    return true
   },value=>{
    const next=typeof value==='function'?value(currentRecovery):value
    if(next===currentRecovery)return
    currentRecovery=next
    if(next===null)calls.push('clear')
    else{assert.equal(next.status,'error');assert.equal(next.preview,preview);calls.push('retry')}
   },
   apply=>{calls.push('flush');apply();committed=true},
   {current:c.missingRunner?null:{startSession:()=>{assert.equal(committed,true);calls.push('voice')}}},true,{status:'ready'},null,{current:true})
  const trusted=Object.hasOwn(c,'trusted')?c.trusted:true
  const result=run(c.mode,trusted)
  // Assert before awaiting: no asynchronous gap can consume iOS activation.
  const expected=c.skip?[]:[...(c.voice||c.admitted===false?['flush']:[]),'enter',...(c.admitted===false?['retry']:['clear']),...(c.voice&&!c.missingRunner?['voice']:[])]
  assert.deepEqual(calls,expected,JSON.stringify(c))
  await result
  if(c.voice&&!c.missingRunner){
   await run(c.mode,trusted)
   assert.equal(calls.filter(call=>call==='voice').length,1)
  }
 }
})
