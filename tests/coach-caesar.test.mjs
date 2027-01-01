import {EXPECTED_PUBLIC_COACH_IDS,EXPECTED_PERSONA_IDS} from './fixtures/coach-roster-contract.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {COACH_PERSONAS,PUBLIC_COACH_PERSONA_IDS,getCoachPersona,resolveCoachMethodId,coachSessionHref,resolveCoachSelection,coachStagePrompt,buildCoachBehaviorPolicy} from '../lib/coaching/persona-registry.mjs'
import {getCoachCompactProfile} from '../lib/coaching/coach-compact-profiles.mjs'
import {getCoachPresentation} from '../lib/coaching/persona-presentations.mjs'
import {COACH_OPENING_PUBLIC_IDS,COACH_OPENING_IDS,COACH_OPENING_QUESTION_BANK,coachOpeningIntro} from '../lib/coaching/coach-opening-protocol.mjs'
import {approvedGeminiVoice,allowedGeminiCoachVoice} from '../lib/coaching/gemini-voice-catalog.mjs'
import {coachIntroAudioPath} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {normalizeMyCoachProtocol,myCoachProtocolPdfOptions} from '../lib/personal-coaching/session-protocol.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

test('Caesar retains his eighth legacy position without excluding admitted modules',()=>{
 assert.deepEqual(PUBLIC_COACH_PERSONA_IDS,EXPECTED_PUBLIC_COACH_IDS)
 assert.deepEqual(COACH_OPENING_PUBLIC_IDS,PUBLIC_COACH_PERSONA_IDS)
 assert.equal(PUBLIC_COACH_PERSONA_IDS[7],'caesar')
 assert.deepEqual(COACH_PERSONAS.map(p=>p.id).sort(),[...EXPECTED_PERSONA_IDS].sort())
 assert.equal(resolveCoachMethodId('caesar'),'grow')
 assert.equal(resolveCoachMethodId('caesar','tgrow'),'tgrow')
 assert.equal(resolveCoachMethodId('caesar','woop'),null)
})

test('Caesar has independent localized profile, five compass steps and one-question policy',()=>{
 const persona=getCoachPersona('caesar')
 for(const locale of ['ru','en','es']){
  const profile=getCoachCompactProfile('caesar',locale)
  assert.equal(profile.name,persona.name[locale])
  assert.equal(profile.specialtySteps.length,5)
  assert.equal(profile.methodId,'grow')
  assert.ok(profile.character&&profile.archetype&&profile.guardrail&&profile.quote)
  assert.ok(getCoachPresentation('caesar',locale).text.includes(persona.name[locale]))
  assert.ok(coachOpeningIntro('caesar',locale).includes(persona.name[locale]))
  for(const stage of COACH_OPENING_IDS)assert.equal(COACH_OPENING_QUESTION_BANK.caesar[stage][locale].length,4)
  for(const stage of ['goal','reality','resources','options','action'])assert.equal((coachStagePrompt('caesar',stage,locale).match(/\?/g)||[]).length,1)
  const selected=resolveCoachSelection(Object.fromEntries(new URL(coachSessionHref(locale,'caesar'), 'https://example.test').searchParams))
  assert.equal(selected.personaId,'caesar')
  const policy=buildCoachBehaviorPolicy('caesar',{questionsPerTurn:99},locale)
  assert.equal(policy.settings.questionsPerTurn,1)
  assert.ok(policy.systemInstructions.includes(profile.guardrail))
 }
})

test('Caesar greeting and approved voice are independent; no unapproved Spanish voice',()=>{
 for(const locale of ['ru','en']){
  assert.equal(approvedGeminiVoice('caesar',locale),locale==='ru'?'Algenib':'Alnilam')
  assert.equal(coachIntroAudioPath('caesar',locale),'/api/coaching/intro/'+locale+'/caesar?v=5')
  assert.equal(coachGreetingObjectKey('caesar',locale,'v5'),'v5/'+locale+'/caesar.mp3')
 }
 assert.equal(approvedGeminiVoice('caesar','es'),null)
 assert.equal(allowedGeminiCoachVoice('caesar','Puck'),false)
 assert.equal(allowedGeminiCoachVoice('caesar','Achird'),false)
 assert.equal(coachGreetingObjectKey('caesar','es','v5'),null)
 assert.equal(coachGreetingObjectKey('max','ru','v5'),null)
})

test('Caesar protocol remains in the shared archive with its own method and identity',()=>{
 const protocol=normalizeMyCoachProtocol({
 id:'8afbf841-49a0-46e1-b5c1-124a116efa28',personaId:'caesar',locale:'ru',
 startedAt:'2026-11-26T13:00:00.000Z',completedAt:'2026-11-26T13:20:00.000Z',durationSeconds:1200,
 goal:'Принять решение',clientSummary:'Я могу выбрать свой следующий шаг.',clientNextStep:'Назначить встречу.',
 turns:[{role:'user',content:'Хочу прояснить свою позицию.'},{role:'assistant',content:'Что сейчас зависит от вас?',mode:'ai'}]})
 assert.equal(protocol.personaId,'caesar')
 assert.equal(protocol.methodId,'grow')
 assert.equal(protocol.clientNextStep,'Назначить встречу.')
 assert.equal(myCoachProtocolPdfOptions(protocol,{locale:'ru'}).slug,'my-coach-caesar')
})

test('visual identity is honest and existing owner video pilot is Caesar-only',()=>{
 const live=read('components/my-coach-gemini-live.jsx')
 assert.match(live,/personaId\s*===\s*['"]caesar['"]/)
 assert.ok(live.includes('NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT'))
 const dialogue=read('components/my-coach-live-dialogue.jsx')
 assert.match(dialogue,/<MyCoachGeminiLive\b[^>]*\bcontextRevision=\{contextRevision\}/u)
 assert.match(live,/forwardRef\(function MyCoachGeminiLive\(\{[\s\S]*?\bcontextRevision\s*=\s*0\b[\s\S]*?\},ref\)/u)
 assert.match(live,/revision=\{personaId\+'\|'\+lang\+'\|'\+voiceName\+'\|'\+contextRevision\}/u)
 assert.ok(read('public/images/holistic-house/my-coach-motion/caesar-emblem.svg').includes('<svg'))
 assert.ok(read('components/my-coach-motion-media.jsx').includes('caesar-emblem.svg'))
})

// Execute the bounded static-video checks in the existing coaching release suite.
import './coach-caesar-static-video.test.mjs'
import './caesar-webrtc-capture.test.mjs'
import './caesar-capture-ui.test.mjs'
import './caesar-capture-archive.test.mjs'
// Adapter cancellation/retry regressions run in the existing required Core.
import './my-coach-live-avatar-pilot.test.mjs'

import './coach-caesar-greeting-video.test.mjs'
import './caesar-capture-start.test.mjs'
import './caesar-video-http.test.mjs'
import './caesar-video-service.test.mjs'
import './caesar-simli-provider-state.test.mjs'
import './caesar-simli-session.test.mjs'
import './caesar-video-reconcile.test.mjs'
import './caesar-video-session-client.test.mjs'
import './lukas-simli-lifecycle.test.mjs'
import './lukas-video-quota-store.test.mjs'
import './lukas-video-session-db.test.mjs'
import './caesar-video-dialogue-binding.test.mjs'

import {syntheticNativeCaesarAllowed,syntheticNativeCaesarPreconnectAllowed,ownerSimliPhaseAllowsVideo,ownerSimliPhaseAllowsConnection,createSimliSpeechRelay} from '../lib/coaching/simli-speech-relay.mjs'
test('native Caesar stays mounted across thinking and preserves shutdown boundaries',()=>{
 for(const phase of ['listening','thinking','speaking','thinking','listening'])assert.equal(ownerSimliPhaseAllowsVideo(phase),true)
 for(const phase of ['idle','paused','connecting','reconnecting','ended','error',null])assert.equal(ownerSimliPhaseAllowsVideo(phase),false)
 const native=read('components/anti-stress-native-rehearsal.jsx'),pilot=read('components/simli-dialogue-pilot.jsx')
 assert.match(native,/visible:portraitVisible&&!outputMuted&&ownerSimliPhaseAllowsConnection\(phase\)/)
 assert.match(pilot,/automatic&&available&&!blocked&&ownerSimliPhaseAllowsConnection\(phase\)/)
 assert.match(native,/data-caesar-video-status="voice-only"/)
 assert.match(pilot,/data-caesar-video-status=\{videoStatus\}/)
 assert.match(pilot,/element\.play\(\)/)
 assert.match(pilot,/await current\.videoEvidence\.ready/)
})
test('closed native Caesar test is confined to a fresh exact synthetic owner run',()=>{
 const now=1000,scope={enabled:true,mini:true,visible:true,accountId:'owner-A',personaId:'caesar',locale:'ru',program:'anti-stress',courseSessionId:'anti_stress_mini'}
 const run={accountId:'owner-A',personaId:'caesar',locale:'ru',program:'anti-stress',courseSessionId:'anti_stress_mini',started:true,entryReady:true,ready:true,pauseGeneration:0,reconnects:0,entryData:{action:'new',source:'automatic',checkpoint:null},token:{caesarVideoGrant:'x'.repeat(43),schema:'HH_OWNER_NATIVE_DIRECT_V1',courseSessionId:'anti_stress_mini',voiceName:'Algenib',expiresAtMs:2000}}
 assert.equal(syntheticNativeCaesarAllowed(scope,run,now),true)
 assert.equal(ownerSimliPhaseAllowsConnection('connecting'),true)
 for(const phase of ['idle','paused','reconnecting','ended','error'])assert.equal(ownerSimliPhaseAllowsConnection(phase),false)
 const connecting={...run,started:false,entryReady:false,ready:false}
 assert.equal(syntheticNativeCaesarPreconnectAllowed(scope,connecting,now),true)
 assert.equal(syntheticNativeCaesarAllowed(scope,connecting,now),false)
 for(const change of [{pendingRecovery:{}},{resumeCursor:{}},{reviewCapture:{}},{turnDirector:{}},{entryData:{action:'continue',source:'manual',checkpoint:{}}},{token:null}])assert.equal(syntheticNativeCaesarPreconnectAllowed(scope,{...connecting,...change},now),false)
 assert.equal(syntheticNativeCaesarAllowed({...scope,locale:'en'},{...run,locale:'en',token:{...run.token,voiceName:'Alnilam'}},now),true)
 for(const change of [{enabled:false},{mini:false},{visible:false},{accountId:'foreign'},{personaId:'mira'},{locale:'es'},{program:'clarity'},{courseSessionId:'other'}])assert.equal(syntheticNativeCaesarAllowed({...scope,...change},run,now),false)
 for(const change of [{accountId:'foreign'},{ready:false},{entryReady:false},{started:false},{closed:true},{parked:true},{earlyCompleted:true},{outputMuted:true},{pauseGeneration:1},{reconnects:1},{resumeCursor:{}},{pendingRecovery:{}},{resolvingRecovery:true},{turnDirector:{}},{livePracticeGate:{}},{reviewCapture:{}},{entryData:{action:'continue',source:'manual',checkpoint:{}}},{token:{...run.token,voiceName:'Puck'}},{token:{...run.token,expiresAtMs:1000}},{token:{...run.token,turnDirector:'other'}},{token:null}])assert.equal(syntheticNativeCaesarAllowed(scope,{...run,...change},now),false)
 const native=read('components/anti-stress-native-rehearsal.jsx')
 const pilot=read('components/simli-dialogue-pilot.jsx')
 assert.match(native,/onScheduledPcm:\(samples,startAt,context\)=>/)
 assert.match(native,/view\.ownerSimliAllowed\(r\)/)
 assert.match(native,/document\.visibilityState==='visible'/)
 assert.match(native,/onPlaybackClear:\(\)=>\{r\.turnTiming\.discard\(\);r\.view\?\.ownerSimliPilot\.current\?\.clear\(\)\}/)
 assert.match(native,/ownerSimliEligible&&ownerSimliPortrait&&<SimliDialoguePilot/)
 assert.match(pilot,/createPortal\(videoElement,portraitTarget\)/)
 assert.match(pilot,/current\.tokenRequested&&!current\.renderer\)current\.cleanupUnconfirmed=true/)
})

import {remainingCaesarVideoMs,ownerSimliDialogueReady,ownerSimliStartBudget,OWNER_SIMLI_REUSE_HOLD_SECONDS,OWNER_NATIVE_CAESAR_VIDEO_SECONDS,ownerNativeCaesarSimliTokenBody,simliTokenBody,SIMLI_ROLE_PRESETS} from '../lib/coaching/live-avatar-pilot.mjs'
test('Caesar-only owner permission never enables Ali; all owner paths share the reusable-token hold',()=>{
 const configured={NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-caesar-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'synthetic'}
 assert.equal(ownerSimliDialogueReady(configured,'coach'),true)
 for(const role of ['chatbot','unknown',null])assert.equal(ownerSimliDialogueReady(configured,role),false)
 for(const key of ['NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT','HH_SIMLI_DIALOGUE_PRIVACY_APPROVED','HH_SIMLI_FREE_ACCOUNT_VERIFIED','SIMLI_API_KEY'])assert.equal(ownerSimliDialogueReady({...configured,[key]:''},'coach'),false)
 assert.equal(ownerSimliDialogueReady({...configured,HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-non-sensitive-only'},'chatbot'),true)
 assert.equal(OWNER_SIMLI_REUSE_HOLD_SECONDS,840)
 for(const mode of [true,false]){
  const budgets=ownerSimliStartBudget(mode)
  assert.equal(budgets.length,3)
  assert.deepEqual(budgets[0],{bucket:{op:'owner-simli-reusable-token-hold'},limit:1,seconds:840})
  assert.deepEqual(budgets[1],{bucket:{op:'owner-simli-start-day'},limit:2,seconds:86400})
  assert.equal(budgets[2].bucket.op,mode?'owner-caesar-static-video-day':'owner-simli-start-minute')
 }
 for(const path of ['app/api/admin/coach-live-avatar/route.js','app/api/admin/caesar-webrtc-capture/route.js','app/api/admin/caesar-static-video/route.js']){
  const s=read(path)
  assert.match(s,/consumeRateBatch\([^\n]*ownerSimliStartBudget\(/)
  assert.match(s,/await readSimliChannel\(/)
 }
 const route=read('app/api/admin/coach-live-avatar/route.js')
 assert.match(route,/ownerSimliDialogueReady\(process.env,'chatbot'\)/)
 assert.match(route,/ownerSimliDialogueReady\(process.env,body.target\)/)
 assert.match(read('lib/coaching/live-avatar-pilot-server.mjs'),/ownerSimliDialogueReady\(env,body.target\)/)
})

import {ownerCaesarVideoIntent,validOwnerCaesarWindow,handleOwnerCaesarVideo} from '../lib/coaching/caesar-owner-video-admission.mjs'
test('native Caesar uses verified My Coach owner admission, without opening an admin or customer route',async()=>{
 const env={VERCEL_ENV:'production',NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-caesar-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'synthetic'}
 const start={action:'start-dialogue',provider:'simli',target:'coach',freeOnly:true,nonSensitiveTest:true,privacyConsent:true}
 const window={possible_expires_at_ms:'181000',now_ms:'1000'}
 const calls=[]
 const deps={env,verifyWindow:validOwnerCaesarWindow,verifyOwner:async()=>{calls.push('auth');return true},readWindow:async()=>{calls.push('window');return window},reserve:async entries=>{calls.push('reserve');assert.deepEqual(entries,ownerSimliStartBudget())},readChannel:async()=>{calls.push('channel');return {activeCount:0}},mint:async()=>{calls.push('mint');return {provider:'simli',target:'coach',sessionToken:'test-token'}}}
 assert.equal(ownerCaesarVideoIntent(start),'start');assert.equal(ownerCaesarVideoIntent({action:'status'}),'status')
 for(const body of [{...start,target:'chatbot'},{...start,privacyConsent:false},{...start,accountId:'owner'},{...start,history:[]},{action:'status',key:'x'}])assert.equal(ownerCaesarVideoIntent(body),null)
 for(const row of [null,{...window,possible_expires_at_ms:null},{...window,now_ms:'invalid'},{...window,possible_expires_at_ms:'1000'},{...window,possible_expires_at_ms:'301001'}])assert.equal(validOwnerCaesarWindow(row),false)
 assert.equal(validOwnerCaesarWindow(window),true)
 assert.deepEqual(await handleOwnerCaesarVideo({action:'status'},deps),{status:200,data:{coach:true}})
 assert.deepEqual(calls.splice(0),['auth','window'])
 assert.equal((await handleOwnerCaesarVideo(start,{...deps,env:{...env,VERCEL_ENV:'preview'}})).status,403);assert.deepEqual(calls.splice(0),[])
 assert.equal((await handleOwnerCaesarVideo(start,{...deps,env:{...env,HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-non-sensitive-only'}})).status,403);assert.deepEqual(calls.splice(0),[])
 assert.equal((await handleOwnerCaesarVideo(start,{...deps,verifyOwner:async()=>false})).status,403);assert.deepEqual(calls.splice(0),[])
 assert.equal((await handleOwnerCaesarVideo(start,{...deps,readWindow:async()=>null})).status,409);assert.deepEqual(calls.splice(0),['auth'])
 assert.equal((await handleOwnerCaesarVideo(start,{...deps,readChannel:async()=>({activeCount:1})})).status,503);assert.deepEqual(calls.splice(0),['auth','window','reserve'])
 assert.equal((await handleOwnerCaesarVideo(start,{...deps,mint:async()=>({provider:'simli',target:'chatbot',sessionToken:'bad'})})).status,503);assert.deepEqual(calls.splice(0),['auth','window','reserve','channel','window'])
 assert.deepEqual(await handleOwnerCaesarVideo(start,deps),{status:200,data:{provider:'simli',target:'coach',sessionToken:'test-token'}})
 assert.deepEqual(calls.splice(0),['auth','window','reserve','channel','window','mint'])
 const route=read('app/api/app/my-coach/owner-caesar-video/route.js'),pilot=read('components/simli-dialogue-pilot.jsx')
 assert.match(route,/requireSameOrigin\(request,config\)/)
 assert.match(route,/requireLukasGoogleActor\(auth\)/)
 assert.match(route,/verifiedCoachingQuotaOwner\(actor\)&&await createAppRepository\(config\).isPractitioner\(actor\)/)
 assert.match(route,/where account_id=\$1'\,\[actor.id\]/)
 assert.match(route,/consumeRateBatch\(config,entries\)/)
 assert.match(pilot,/portraitTarget\?nativeOwnerEndpoint:adminEndpoint/)
 assert.match(pilot,/post\(endpoint,\{action:'status'\},controller.signal\)/)
})

import {startOwnerNativeCaesarDialogue} from '../lib/coaching/live-avatar-pilot-server.mjs'
test('native owner Caesar covers full Mini without changing generic pilots or minting for other roles',async()=>{
 const env={VERCEL_ENV:'production',NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-caesar-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'synthetic'}
 const body={action:'start-dialogue',provider:'simli',target:'coach',freeOnly:true,nonSensitiveTest:true,privacyConsent:true}
 assert.equal(OWNER_NATIVE_CAESAR_VIDEO_SECONDS,480)
 for(const seconds of [180,300,480]){
  assert.equal(remainingCaesarVideoMs(seconds,6500.3),seconds*1000-6501)
  assert.equal(remainingCaesarVideoMs(seconds,seconds*1000+1),0)
 }
 for(const seconds of [null,undefined,60,900,'480'])assert.equal(remainingCaesarVideoMs(seconds,0),0)
 assert.equal(remainingCaesarVideoMs(480,-1),0)
 assert.equal(remainingCaesarVideoMs(480,NaN),0)
 assert.deepEqual(ownerNativeCaesarSimliTokenBody(),{faceId:SIMLI_ROLE_PRESETS.coach.faceId,maxSessionLength:180,maxIdleTime:180,streaming_width:768,streaming_height:1366})
 assert.equal(simliTokenBody(SIMLI_ROLE_PRESETS.chatbot.faceId).maxSessionLength,60)
 let calls=0
 const fetcher=async(url,options)=>{calls++;assert.equal(url,'https://api.simli.ai/compose/token');assert.deepEqual(JSON.parse(options.body),ownerNativeCaesarSimliTokenBody());return {ok:true,json:async()=>({session_token:'test-token'})}}
 assert.deepEqual(await startOwnerNativeCaesarDialogue(body,{env,fetcher}),{provider:'simli',target:'coach',sessionToken:'test-token'})
 for(const rejected of [{...body,target:'chatbot'},{...body,freeOnly:false},{...body,seconds:600}])await assert.rejects(startOwnerNativeCaesarDialogue(rejected,{env,fetcher}))
 await assert.rejects(startOwnerNativeCaesarDialogue(body,{env:{...env,VERCEL_ENV:'preview'},fetcher}))
 assert.equal(calls,1)
 assert.match(read('app/api/app/my-coach/owner-caesar-video/route.js'),/mint:\(body,signal\)=>startOwnerNativeCaesarDialogue\(body,\{signal,videoSeconds\}\)/)
 assert.match(read('components/simli-dialogue-pilot.jsx'),/automatic\?OWNER_NATIVE_CAESAR_VIDEO_SECONDS\*1000:55000/)
})
test('Simli mirror accepts a normal burst of 20ms Gemini packets',()=>{
 let id=0,failures=0;const timers=new Map(),sent=[]
 const renderer={sendPcm16:bytes=>sent.push(bytes),interrupt(){}}
 const relay=createSimliSpeechRelay(renderer,{scheduleTimer:fn=>{timers.set(++id,fn);return id},cancelTimer:id=>timers.delete(id),onFailure:()=>failures++})
 const ctx={state:'running',currentTime:0};const samples=new Float32Array(480)
 for(let i=0;i<120;i++)relay.schedule(samples,.035+i*.02,ctx)
 assert.equal(failures,0);assert.ok(timers.size>32)
 relay.clear();assert.equal(timers.size,0);assert.equal(sent.length,0)
})

import {ownerCaesarDialogueCsp} from '../lib/coaching/owner-caesar-video-csp.mjs'
test('native Caesar owner Simli CSP matches the exact deployed scope without opening other documents',()=>{
 const env={VERCEL_ENV:'production',HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-caesar-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true'}
 for(const path of ['/en/coaching/sessions','/ru/coaching/sessions','/ru/coaching/sessions/'])assert.equal(ownerCaesarDialogueCsp(path,env),true)
 for(const path of ['/es/coaching/sessions','/en/my-coach','/ru/app/messages','/en/coaching/sessions/other','/admin/coach-live-avatar','/api/app/my-coach/owner-caesar-video','/ru/app/daybook','/en','/'])assert.equal(ownerCaesarDialogueCsp(path,env),false)
 for(const key of Object.keys(env))assert.equal(ownerCaesarDialogueCsp('/en/coaching/sessions',{...env,[key]:''}),false,key)
 assert.equal(ownerCaesarDialogueCsp('/en/coaching/sessions',{...env,VERCEL_ENV:'preview'}),false)
 assert.equal(ownerCaesarDialogueCsp('/en/coaching/sessions',{...env,HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-non-sensitive-only'}),false)
 const middleware=read('middleware.ts')
 assert.match(middleware,/const ownerCaesarDialoguePage = ownerCaesarDialogueCsp\(pathname, process\.env\)/)
 assert.match(middleware,/const ownerSimliDialogueOrigin = \(ownerSimliDialoguePage\|\|ownerCaesarDialoguePage\|\|ownerLukasVideoCheckPage\) \? ' wss:\/\/api\.simli\.ai https:\/\/api\.simli\.ai wss:\/\/\*\.livekit\.cloud https:\/\/\*\.livekit\.cloud' : ''/)
 assert.match(middleware,/media-src[^\n]*\|\|ownerCaesarDialoguePage\|\|ownerLukasVideoCheckPage\) \? ' blob:'/)
 assert.match(middleware,/"connect-src 'self'"[^\n]*\+ ownerSimliDialogueOrigin/)
 assert.match(middleware,/process\.env\.HH_SIMLI_OWNER_DIALOGUE_PILOT==='owner-non-sensitive-only'/)
})

import {connectSimliAvatar} from '../lib/coaching/live-avatar-renderers.mjs'
import {watchLukasVideo} from '../lib/coaching/lukas-video-evidence.mjs'

test('Simli mirror prevents LiveKit attach and reattach from unmuting either element',async()=>{
 class Media{
  #muted=false
  get muted(){return this.#muted}
  set muted(value){this.#muted=Boolean(value)}
 }
 const video=new Media(),audio=new Media(),ordinary=new Media()
 class Sdk{
  constructor(token,v,a){this.video=v;this.audio=a;assert.equal(v.muted,true);assert.equal(a.muted,true)}
  on(){}
  async start(){this.video.muted=false;this.audio.muted=false}
  async stop(){this.audio.muted=false}
 }
 const renderer=await connectSimliAvatar({sdk:{SimliClient:Sdk,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true})
 assert.equal(video.muted,true);assert.equal(audio.muted,true)
 audio.muted=false;video.muted=false
 assert.equal(audio.muted,true);assert.equal(video.muted,true);assert.equal(ordinary.muted,false)
 // The override is scoped to these elements; release only after SDK stop.
 await renderer.stop()
 for(const media of [audio,video]){
  assert.equal(media.muted,true)
  assert.equal(Object.hasOwn(media,'muted'),false)
  media.muted=false
  assert.equal(media.muted,false)
 }
 const audibleVideo=new Media(),audibleAudio=new Media()
 class AudibleSdk{on(){} async start(){audibleAudio.muted=false} async stop(){}}
 const audible=await connectSimliAvatar({sdk:{SimliClient:AudibleSdk,LogLevel:{ERROR:1}},sessionToken:'synthetic',video:audibleVideo,audio:audibleAudio})
 assert.equal(audibleAudio.muted,false);await audible.stop()
})

test('failed Simli shutdown retains the mute lock on old media',async()=>{
 class Media{#muted=false;get muted(){return this.#muted}set muted(value){this.#muted=value}}
 const video=new Media(),audio=new Media()
 class Sdk{on(){} async start(){} async stop(){throw Error('uncertain')}}
 const renderer=await connectSimliAvatar({sdk:{SimliClient:Sdk,LogLevel:{ERROR:1}},sessionToken:'synthetic',video,audio,silentOutput:true})
 await assert.rejects(renderer.stop())
 audio.muted=false;video.muted=false
 assert.equal(audio.muted,true);assert.equal(video.muted,true)
})

test('native Caesar drops overdue PCM without replay, preserves connection and rechecks scope',()=>{
 let id=0,interrupts=0,allowed=true;const timers=new Map(),sent=[],failures=[]
 const ctx={state:'running',currentTime:0},samples=new Float32Array(480)
 const relay=createSimliSpeechRelay({sendPcm16:bytes=>sent.push(bytes),interrupt:()=>interrupts++},{
  recoverLatePackets:true,scheduleTimer:fn=>{timers.set(++id,fn);return id},cancelTimer:key=>timers.delete(key),onFailure:reason=>failures.push(reason)})
 const flush=()=>{for(const [key,fn] of [...timers]){timers.delete(key);fn()}}
 relay.schedule(samples,.05,ctx,()=>allowed);relay.schedule(samples,.07,ctx,()=>allowed)
 ctx.currentTime=.5;flush()
 assert.equal(sent.length,0);assert.equal(interrupts,1);assert.deepEqual(failures,[])
 relay.schedule(samples,.54,ctx,()=>allowed);ctx.currentTime=.54;flush()
 assert.equal(sent.length,1);assert.deepEqual(failures,[])
 relay.schedule(samples,.58,ctx,()=>allowed);allowed=false;ctx.currentTime=1;flush()
 assert.deepEqual(failures,['SIMLI_PCM_SCOPE_LOST']);assert.equal(sent.length,1)
 relay.schedule(samples,1.04,ctx,()=>true);assert.equal(timers.size,0)
})

test('Caesar retains bounded future PCM across startup and never replays already spoken samples',()=>{
 const ctx={state:'running',currentTime:1},timers=new Map(),sent=[],failures=[]
 let id=0
 const relay=createSimliSpeechRelay(null,{recoverLatePackets:true,
  scheduleTimer:(fn,ms)=>{timers.set(++id,{fn,ms});return id},cancelTimer:key=>timers.delete(key),onFailure:reason=>failures.push(reason)})
 const old=new Float32Array(480).fill(.2),partial=new Float32Array(4800).fill(.4),future=new Float32Array(480).fill(.6)
 relay.schedule(old,1.05,ctx,()=>true)
 relay.schedule(partial,1.9,ctx,()=>true)
 relay.schedule(future,3,ctx,()=>true)
 future.fill(0)
 assert.equal(timers.size,0,'no transmission before the renderer exists')
 ctx.currentTime=2
 assert.equal(relay.attach({sendPcm16:bytes=>sent.push(bytes.slice()),interrupt(){}}),true)
 assert.equal(timers.size,2)
 for(const [key,item] of [...timers]){
  timers.delete(key);ctx.currentTime=2+item.ms/1000;item.fn()
 }
 assert.equal(sent.length,2)
 assert.equal(sent[0].length,3200,'only the future 100ms tail of the partial packet survives')
 assert.equal(sent[1].length,640)
 assert.ok(new DataView(sent[1].buffer).getInt16(0,true)>0,'queued samples have immutable ownership')
 assert.deepEqual(failures,[])
 relay.close()
})

test('queued Caesar startup PCM is discarded on interruption, stop or a lost owning scope',()=>{
 for(const action of ['clear','close','scope','suspend']){
  const ctx={state:'running',currentTime:0},sent=[],failures=[],timers=new Map()
  let allowed=true,id=0
  const relay=createSimliSpeechRelay(null,{recoverLatePackets:true,
   scheduleTimer:fn=>{timers.set(++id,fn);return id},cancelTimer:key=>timers.delete(key),onFailure:reason=>failures.push(reason)})
  relay.schedule(new Float32Array(480),1,ctx,()=>allowed)
  if(action==='clear'||action==='close')relay[action]()
  if(action==='scope')allowed=false
  if(action==='suspend')ctx.state='suspended'
  relay.attach({sendPcm16:bytes=>sent.push(bytes),interrupt(){}})
  for(const fn of timers.values())fn()
  assert.equal(sent.length,0)
  assert.equal(timers.size,0)
  assert.deepEqual(failures,action==='scope'?['SIMLI_PCM_SCOPE_LOST']:action==='suspend'?['SIMLI_PCM_CLOCK']:[])
  relay.close()
 }
})

test('startup queue stays bounded even if a provider never connects',()=>{
 const ctx={state:'running',currentTime:0},failures=[]
 const relay=createSimliSpeechRelay(null,{recoverLatePackets:true,onFailure:reason=>failures.push(reason)})
 for(let i=0;i<256;i++)relay.schedule(new Float32Array(480),1,ctx,()=>true)
 assert.deepEqual(failures,['SIMLI_PCM_QUEUE'])
 assert.equal(relay.attach({sendPcm16(){assert.fail('overflow queue sent PCM')},interrupt(){}}),false)
})

test('real Caesar pilot creates its future relay before awaiting SDK or admission and attaches once',()=>{
 const pilot=read('components/simli-dialogue-pilot.jsx')
 const start=pilot.slice(pilot.indexOf('  async function start('),pilot.indexOf('  const videoStatus='))
 assert.ok(start.indexOf('current.relay=createSimliSpeechRelay(null,')<start.indexOf("await import('simli-client')"))
 assert.equal((start.match(/current\.relay\.attach\(relayRenderer\)/g)||[]).length,1)
 assert.ok(start.includes('current.relay.attach(relayRenderer)||current.stopped'))
 assert.ok(pilot.includes('current.relay?.close()'))
})

test('native frame recovery requires fresh frames and expires without another provider connection',async()=>{
 let t=0,callback,failed=0;const changes=[]
 const track={readyState:'live',muted:false}
 const video={srcObject:{getVideoTracks:()=>[track]},videoWidth:768,videoHeight:1366,readyState:2,paused:false,ended:false,
  requestVideoFrameCallback(fn){callback=fn;return 1},cancelVideoFrameCallback(){callback=null}}
 const watch=watchLukasVideo(video,{now:()=>t,recoveryMs:4000,onRecovery:state=>changes.push(state),onFailure:()=>failed++})
 const frame=ms=>{t+=ms;callback?.()}
 try{
  frame(50);frame(50);await watch.ready;assert.equal(watch.isLive(),true)
  track.muted=true;frame(100)
  assert.equal(watch.isLive(),false);assert.deepEqual(changes,[true]);assert.equal(failed,0)
  track.muted=false;frame(100);assert.equal(watch.isLive(),false)
  frame(100);assert.equal(watch.isLive(),false)
  frame(100);assert.equal(watch.isLive(),true);assert.deepEqual(changes,[true,false])
  track.muted=true;frame(100);frame(4000)
  assert.equal(watch.isLive(),false);assert.equal(failed,1);assert.deepEqual(changes,[true,false,true])
 }finally{watch.stop()}
})

test('Caesar uses mute lock and bounded same-stream recovery, not a new token',()=>{
 const pilot=read('components/simli-dialogue-pilot.jsx')
 assert.ok(pilot.includes("silentOutput:target==='coach'"))
 assert.ok(pilot.includes('recoverLatePackets:automatic'))
 assert.ok(pilot.includes('recoveryMs:automatic?4000:0'))
 assert.ok(pilot.includes("state==='recovering'?'recovering'"))
 assert.ok(pilot.includes('data-caesar-video-failure='))
 assert.equal((pilot.match(/action:'start-dialogue'/g)||[]).length,1)
})

test('Caesar DOM diagnostics retain bounded startup timeout codes and redact provider payloads',()=>{
 const expression=read('components/simli-dialogue-pilot.jsx').match(/data-caesar-video-failure=\{([^}]+)\}/)?.[1]
 assert.ok(expression)
 const failureAttribute=new Function('failure',`return (${expression})`)
 for(const code of ['SIMLI_SDK_TIMEOUT','SIMLI_ADMISSION_TIMEOUT','SIMLI_FIRST_FRAME_TIMEOUT','SIMLI_TRANSPORT_CLOSED','AVATAR_UNAVAILABLE']){
  assert.equal(failureAttribute(code),code)
 }
 for(const value of [undefined,null,'','private provider payload','SIMLI_UNKNOWN_TIMEOUT'])assert.equal(failureAttribute(value),undefined)
})

test('fresh native Caesar bypasses only the redundant status preflight, not the one-shot server admission',()=>{
 const pilot=read('components/simli-dialogue-pilot.jsx')
 const direct=pilot.slice(pilot.indexOf('  const directOwnerStart='),pilot.indexOf('  const [available,'))
 assert.match(direct,/automatic&&personaId==='caesar'&&\['ru','en'\]\.includes\(locale\)&&typeof onAutoAttempt==='function'/)
 const effect=pilot.slice(pilot.indexOf('    // Automatic native Caesar already has'),pilot.indexOf('    const hide='))
 assert.match(effect,/if\(directOwnerStart\)\{\s*setAvailable\(true\);setChecked\(false\)\s*\}else\{/)
 assert.equal((effect.match(/action:'status'/g)||[]).length,1)
 assert.equal(effect.includes("action:'start-dialogue'"),false)
 const start=pilot.slice(pilot.indexOf('  async function start('),pilot.indexOf('  const videoStatus='))
 assert.ok(start.indexOf("onAutoAttempt?.()!==true")>=0)
 assert.ok(start.indexOf("onAutoAttempt?.()!==true")<start.indexOf("current.tokenRequested=true"))
 assert.ok(start.indexOf("const sdk=await import('simli-client')")<start.indexOf("action:'start-dialogue'"))
 assert.equal((start.match(/action:'start-dialogue'/g)||[]).length,1)
 assert.ok(start.includes('current.cleanupUnconfirmed=true'))
 assert.ok(start.includes("silentOutput:target==='coach'"))
 for(const stage of ['sdk','token','transport','frame']){
  assert.ok(start.includes("stamp('"+stage+"')"))
  assert.ok(pilot.includes('data-caesar-'+stage+'-ms={startupTiming?.'+stage+'}'))
 }
 assert.ok(start.indexOf("await current.videoEvidence.ready")<start.indexOf("stamp('frame')"))
})

import {createNativeCaesarMediaReceipt} from '../lib/coaching/native-caesar-media-receipt.mjs'

test('Caesar media receipt records only bounded first timings and stops after local end',()=>{
 let time=1000;const shots=[]
 const r=createNativeCaesarMediaReceipt({now:()=>time,onChange:s=>shots.push(s)})
 assert.deepEqual(shots[0],{status:'connecting'})
 time=1010;r.mark('sdk')
 time=1200;r.mark('token')
 time=1400;r.mark('transport')
 time=1500;r.mark('frame')
 r.mark('token');r.mark('sessionToken');r.mark('transcript')
 assert.equal(shots.at(-1).token,200);assert.equal(shots.at(-1).frame,500)
 assert.equal(shots.at(-1).status,'live')
 assert.equal(Object.hasOwn(shots.at(-1),'sessionToken'),false)
 assert.equal(Object.hasOwn(shots.at(-1),'transcript'),false)
 time=1600;r.scheduled(.2,{currentTime:.1,state:'running'})
 r.mark('simliSpeaking');assert.equal(Object.hasOwn(shots.at(-1),'simliSpeaking'),false)
 time=1680;r.mark('simliSent')
 time=1950;r.mark('simliSpeaking')
 assert.equal(shots.at(-1).geminiScheduled,700)
 assert.equal(shots.at(-1).simliSent,680)
 assert.equal(shots.at(-1).simliSpeaking,950)
 r.finish('ended');const last=shots.at(-1),count=shots.length
 assert.equal(last.status,'stopped');assert.equal(Object.isFrozen(last),true)
 r.mark('frame');r.finish('failed','secret');assert.equal(shots.length,count)
})

test('media receipt does not correlate a later speech event after interruption and redacts errors',()=>{
 let time=0;const shots=[]
 const r=createNativeCaesarMediaReceipt({now:()=>time,onChange:s=>shots.push(s)})
 r.scheduled(1,{currentTime:0,state:'suspended'})
 assert.equal(Object.hasOwn(shots.at(-1),'geminiScheduled'),false)
 r.scheduled(.1,{currentTime:0,state:'running'})
 time=100;r.mark('simliSent');r.clear()
 time=200;r.mark('simliSpeaking');assert.equal(Object.hasOwn(shots.at(-1),'simliSpeaking'),false)
 r.finish('failed','private provider payload')
 assert.deepEqual(shots.at(-1),{geminiScheduled:100,simliSent:100,status:'failed',reason:'AVATAR_UNAVAILABLE'})
 const t=createNativeCaesarMediaReceipt({now:()=>time,onChange:s=>shots.push(s)})
 t.mark('sdk',Infinity);t.mark('token',99999999)
 assert.deepEqual(shots.at(-1),{status:'connecting'})
 t.finish('failed','VIDEO_FRAME_UNAVAILABLE')
 assert.equal(shots.at(-1).reason,'VIDEO_FRAME_UNAVAILABLE')
})

test('native Caesar keeps owner receipt after portrait shutdown without uploading private information',()=>{
 const pilot=read('components/simli-dialogue-pilot.jsx'),host=read('components/anti-stress-native-rehearsal.jsx')
 assert.ok(pilot.includes('current.receipt?.finish(status,reason)'))
 assert.ok(pilot.includes("onSpeaking:()=>current.receipt?.mark('simliSpeaking')"))
 assert.ok(pilot.includes("renderer.sendPcm16(bytes);stamp('simliSent')"))
 assert.ok(pilot.includes('current.receipt?.scheduled(start,ctx)'))
 assert.ok(pilot.includes('run.current?.receipt?.clear()'))
 assert.ok(host.includes('const ownerSimliReceiptRun=ownerSimliEligible?active.current:null'))
 assert.ok(host.includes('r.view!==viewRef.current||!r.ownerSimliAttempted||active.current&&active.current!==r'))
 assert.ok(host.includes('setOwnerSimliReceipt(null);nativeWindow=r;attachView'))
 assert.ok(host.includes('data-caesar-media-receipt'))
 assert.ok(host.includes('Simli speech signal is not a measurement of lip movement.'))
})

import {readSimliChannel} from '../lib/coaching/lukas-simli-readiness.mjs'

test('cancelled owner Caesar admission never starts a later operation or releases a reserved hold',async()=>{
 const env={VERCEL_ENV:'production',NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-caesar-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'synthetic'}
 const body={action:'start-dialogue',provider:'simli',target:'coach',freeOnly:true,nonSensitiveTest:true,privacyConsent:true}
 const window={possible_expires_at_ms:'181000',now_ms:'1000'},order=['auth','window1','reserve','channel','window2','mint']
 for(const cancelledAfter of ['before',...order,null]){
  const controller=new AbortController(),calls=[]
  const step=(name,value)=>{
   calls.push(name)
   if(name===cancelledAfter)controller.abort()
   return value
  }
  let windows=0
  if(cancelledAfter==='before')controller.abort()
  const result=await handleOwnerCaesarVideo(body,{
   env,signal:controller.signal,
   verifyWindow:validOwnerCaesarWindow,verifyOwner:async()=>step('auth',true),
   readWindow:async()=>step('window'+(++windows),window),
   reserve:async entries=>{assert.deepEqual(entries,ownerSimliStartBudget());step('reserve')},
   readChannel:async signal=>{assert.equal(signal,controller.signal);return step('channel',{activeCount:0})},
   mint:async (request,signal)=>{assert.equal(signal,controller.signal);assert.deepEqual(request,body);return step('mint',{provider:'simli',target:'coach',sessionToken:'synthetic'})}
  })
  const expected=cancelledAfter==='before'?[]:cancelledAfter===null?order:order.slice(0,order.indexOf(cancelledAfter)+1)
  assert.deepEqual(calls,expected)
  assert.deepEqual(result,cancelledAfter===null?{status:200,data:{provider:'simli',target:'coach',sessionToken:'synthetic'}}:{status:503,data:{error:'AVATAR_UNAVAILABLE'}})
 }
})

test('owner Caesar provider mint and channel read respect cancellation before fetch and after late responses',async()=>{
 const env={VERCEL_ENV:'production',NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-caesar-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'synthetic'}
 const body={action:'start-dialogue',provider:'simli',target:'coach',freeOnly:true,nonSensitiveTest:true,privacyConsent:true}
 for(const kind of ['channel','mint']){
  const invoke=(signal,fetcher)=>kind==='channel'?readSimliChannel({apiKey:'synthetic',signal,fetcher}):startOwnerNativeCaesarDialogue(body,{env,signal,fetcher})
  const payload=kind==='channel'?{currentUsage:0}:{session_token:'synthetic'}
  for(const cancelledAfter of ['before','fetch','json',null]){
   const controller=new AbortController()
   let calls=0,decoded=0
   if(cancelledAfter==='before')controller.abort()
   const pending=invoke(controller.signal,async(url,options)=>{
    calls++
    assert.equal(options.method,kind==='channel'?'GET':'POST')
    assert.equal(options.signal.aborted,false)
    if(cancelledAfter==='fetch'){
     controller.abort();assert.equal(options.signal.aborted,true)
    }
    return {ok:true,json:async()=>{
     decoded++
     if(cancelledAfter==='json'){controller.abort();assert.equal(options.signal.aborted,true)}
     return payload
    }}
   })
   if(cancelledAfter===null){
    const result=await pending
    assert.deepEqual(result,kind==='channel'?{activeCount:0,busy:false}:{provider:'simli',target:'coach',sessionToken:'synthetic'})
   }else await assert.rejects(pending)
   assert.equal(calls,cancelledAfter==='before'?0:1)
   assert.equal(decoded,cancelledAfter==='before'||cancelledAfter==='fetch'?0:1)
  }
 }
 const route=read('app/api/app/my-coach/owner-caesar-video/route.js')
 assert.match(route,/signal:request\.signal/)
 assert.match(route,/readChannel:signal=>readSimliChannel\(\{apiKey:process\.env\.SIMLI_API_KEY,signal\}\)/)
 assert.match(route,/mint:\(body,signal\)=>startOwnerNativeCaesarDialogue\(body,\{signal,videoSeconds\}\)/)
})

import {GUIDED_IMMERSION_RELEASE} from '../lib/coaching/express-relax-guided-immersion.mjs'
import {geminiOwnerPracticeWindow,geminiOwnerTransportWindow} from '../lib/coaching/gemini-live-transport.mjs'
import {issueCaesarVideoGrant,verifyCaesarVideoGrant,verifiedCaesarVideoSeconds} from '../lib/coaching/caesar-owner-video-grant.mjs'
test('fresh Caesar Mini and shared Express voice windows bind exact account, release, duration and both DB reads',async()=>{
 const env={VERCEL_ENV:'production',NEXT_PUBLIC_HH_SIMLI_OWNER_DIALOGUE_PILOT:'true',HH_SIMLI_OWNER_DIALOGUE_PILOT:'owner-caesar-non-sensitive-only',HH_SIMLI_DIALOGUE_PRIVACY_APPROVED:'true',HH_COACH_AVATAR_PILOT:'owner-free-only',HH_SIMLI_FREE_ACCOUNT_VERIFIED:'true',SIMLI_API_KEY:'synthetic'}
 const body={action:'start-dialogue',provider:'simli',target:'coach',freeOnly:true,nonSensitiveTest:true,privacyConsent:true}
 for(const [locale,voiceName] of [['ru','Algenib'],['en','Alnilam']])for(const seconds of [180,300,geminiOwnerPracticeWindow('anti-stress','anti_stress_mini','caesar',GUIDED_IMMERSION_RELEASE)]){
  const key=Buffer.alloc(32,1),owner='synthetic',courseSessionId='anti_stress_mini',program='anti-stress'
  const scenarioReleaseId=seconds===180?'legacy':GUIDED_IMMERSION_RELEASE
  const selection={personaId:'caesar',courseSessionId,locale,scenarioReleaseId}
  const token={schema:'HH_OWNER_NATIVE_DIRECT_V1',courseSessionId,voiceName,scenarioReleaseId,sessionSeconds:seconds,transportSeconds:seconds+90}
  const grant={expiresAtMs:1000000+(seconds+90)*1000,reservedSeconds:seconds+90}
  const input={key,owner,program,selection,token,grant}
  if(seconds>300){
   assert.equal(grant.reservedSeconds,geminiOwnerTransportWindow(program,courseSessionId,'caesar',scenarioReleaseId))
   assert.equal(issueCaesarVideoGrant({...input,selection:{...selection,scenarioReleaseId:'other'},token:{...token,scenarioReleaseId:'other'}}),null)
  }
  const proof=issueCaesarVideoGrant(input)
  assert.match(proof,/^[\w-]{43}$/)
  for(const delta of [{program:'clarity'},{selection:{...selection,personaId:'mira'}},{token:{...token,voiceName:'Puck'}},{token:{...token,turnDirector:'yes'}},{token:{...token,scenarioReleaseId:'other'}},{grant:{...grant,reservedSeconds:600}}])assert.equal(issueCaesarVideoGrant({...input,...delta}),null)
  const row={possible_expires_at_ms:String(grant.expiresAtMs),now_ms:'1001000'}
  const verifyWindow=w=>verifyCaesarVideoGrant(key,owner,w,proof)
  assert.equal(verifyWindow(row),true)
  const duration=verifiedCaesarVideoSeconds(key,owner,row,proof)
  assert.equal(duration,seconds)
  assert.equal(ownerNativeCaesarSimliTokenBody(duration).maxSessionLength,seconds)
  assert.equal(ownerNativeCaesarSimliTokenBody(duration).maxIdleTime,seconds)
  assert.throws(()=>ownerNativeCaesarSimliTokenBody(verifiedCaesarVideoSeconds(key,'other',row,proof)))
  assert.equal(verifyWindow({...row,now_ms:1060000}),false)
  assert.equal(verifyCaesarVideoGrant(key,'other',row,proof),false)
  const calls=[]
  const deps={env,verifyOwner:async()=>true,verifyWindow,readWindow:async()=>row,reserve:async()=>calls.push('reserve'),readChannel:async()=>({activeCount:0}),mint:async()=>{calls.push('mint');return {provider:'simli',target:'coach',sessionToken:'synthetic'}}}
  assert.equal((await handleOwnerCaesarVideo(body,{...deps,verifyWindow:undefined})).status,409)
  assert.deepEqual(calls,[])
  let reads=0
  assert.equal((await handleOwnerCaesarVideo(body,{...deps,readWindow:async()=>++reads===1?row:{...row,possible_expires_at_ms:grant.expiresAtMs-1}})).status,503)
  assert.deepEqual(calls.splice(0),['reserve'])
  assert.equal((await handleOwnerCaesarVideo(body,deps)).status,200)
  assert.deepEqual(calls,['reserve','mint'])
  const scope={enabled:true,mini:true,visible:true,accountId:owner,program,...selection}
  const run={...scope,ownedRelay:true,pauseGeneration:0,reconnects:0,entryData:{action:'new',source:'automatic'},token:{...token,schema:'HH_OWNER_NATIVE_RELAY_V1',caesarVideoGrant:proof,expiresAtMs:grant.expiresAtMs}}
  assert.equal(syntheticNativeCaesarPreconnectAllowed(scope,run,1001000),true)
  for(const delta of [{ownedRelay:false},{token:{...run.token,token:'unexpected'}},{token:{...run.token,caesarVideoGrant:null}},{reconnects:1},{reviewCapture:{}}])assert.equal(syntheticNativeCaesarPreconnectAllowed(scope,{...run,...delta},1001000),false)
 }
})
import './caesar-video-relay.test.mjs'
import './caesar-voice-window.test.mjs'
import './caesar-video-relay-client.test.mjs'
