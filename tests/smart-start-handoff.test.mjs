import {resolveSmartStartReview} from '../lib/coaching/smart-start-local-review.mjs'
import {standardVoicePracticeEntry} from '../lib/coaching/meditation-live-entry.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {randomUUID} from 'node:crypto'
import {smartStartCatalog} from '../lib/coaching/smart-start-guide.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/persona-registry-public.mjs'
import {canAutoEnterStandardScenario,standardSessionVoiceFirst,standardScenarioTopic} from '../lib/coaching/standard-scenario-public.mjs'
import {coachCourseEntryHref} from '../lib/coaching/course-catalog.mjs'
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from '../lib/coaching/clarity-scenario-releases/active.mjs'
import {BASIC_GOAL_MEASURED_RELEASE} from '../lib/coaching/basic-coaching-measurements.mjs'
import {clarityCourseId} from '../lib/coaching/clarity-course.mjs'
import {ANTI_STRESS_MINI_SESSION_ID} from '../lib/coaching/anti-stress-course.mjs'
import {createNativeAttemptClock} from '../lib/coaching/native-attempt-clock.mjs'
import {geminiOwnerPracticeWindow} from '../lib/coaching/gemini-live-transport.mjs'
import {FRESH_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {createCoachActiveClock} from '../lib/coaching/coach-active-clock.mjs'
import {isMyCoachProtocolId} from '../lib/personal-coaching/protocol-archive.mjs'

const read=name=>readFileSync(new URL('../components/'+name+'.jsx',import.meta.url),'utf8')
const gate=read('my-coach-greeting-gate'),live=read('my-coach-live-dialogue'),native=read('anti-stress-native-rehearsal')
function part(source,start,stop){
 const from=source.indexOf(start),to=source.indexOf(stop,from+start.length)
 assert.ok(from>=0&&to>from,start)
 return source.slice(from,to)
}
function visit(lang='ru',personaId='mira',extra={}){
 const calls=[],accountId='owner',smartStartKey=personaId+':'+lang+':'+accountId,smartStartScope={key:smartStartKey}
 const scope={nativeOwnerPending:false,primaryDisabled:true,clarityLiveReady:false,allowNewLife:true,mainEntry:{kind:"new"},lang,personaId,accountId,smartStartKey,smartStartScope,smartStartVisit:{current:smartStartScope},
   smartStartChoices:smartStartCatalog(lang,personaId,null,{nativeOwner:lang!=='es'}).choices,smartStartAllowed:true,accountSaving:true,quickLanding:true,
   resumeLookupReady:true,resumeBusy:false,resumeError:false,entryPending:false,entryRecoveryVisible:false,gate:{busy:false},
   chosen:{current:false},switching:{current:false},relaxBusy:false,nativeOwner:lang!=='es',nativeClarityEntry:true,
   selectedTopic:clarityCourseId(1),card:{runId:null},standardVoicePracticeEntry,standardScenarioTopic,coachCourseEntryHref,clarityCourseId,
   ACTIVE_CLARITY_DIALOGUE_RELEASE,BASIC_GOAL_MEASURED_RELEASE,ANTI_STRESS_MINI_SESSION_ID,
   setSmartStartScope:()=>{},router:{push:href=>calls.push({href})},
   onStart:intent=>{calls.push({...intent});return 'pending'},
   setNativeRequest:request=>calls.push({...request}),nativeStartRef:{current:{start:trusted=>calls.push({trusted})}},
   audioRun:{current:0},detachAudio:{current:()=>{}},player:{current:null},topicDialog:{current:null},
   setAudioActive(){},setPhase(){},setPrimaryNotice(){},setSheetOpen(){},flushSync:fn=>fn(),...extra}
 const launch=runInNewContext(part(gate,' function dismissSmartStart(',' // Keep discovery URLs')+
   part(gate,' function openNativeVoice(',' function chooseSession(')+'\nnavigateSmartStart',scope)
 return {launch:(id,sessionId,voice)=>launch(id,sessionId,true,voice),calls,choices:scope.smartStartChoices}
}

test('each eligible native handoff gets its own full budget and a separate explicit voice action',()=>{
 const matches=runInNewContext(native.match(/^const matchesWindow=.*$/m)[0]+'\nmatchesWindow')
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const lang of ['ru','en']){
   const {choices}=visit(lang,personaId)
   for(const id of ['express-relax','life-coaching']){
     const row=choices.find(choice=>choice.id===id)
     if(!row?.href)continue
     const silent=visit(lang,personaId),spoken=visit(lang,personaId)
     assert.equal(silent.launch(id,null),true)
     assert.equal(silent.calls.length,1)
     assert.equal(spoken.launch(id,null,true),true)
     assert.equal(spoken.launch(id,null,true),false)
     const [request,activation]=spoken.calls
     assert.equal(request.personaId,personaId)
     assert.equal(request.topic,id==='express-relax'?ANTI_STRESS_MINI_SESSION_ID:clarityCourseId(1))
     assert.deepEqual(activation,{trusted:true})
     assert.notEqual(silent.calls[0].handoff,request.handoff)
     const parked={...silent.calls[0],courseSessionId:request.topic,parked:true}
     const args=['owner',personaId,lang,request.program,request.topic]
     assert.equal(matches(parked,...args,request.handoff),false)
     assert.equal(matches(parked,...args,parked.handoff),true)
     assert.equal(matches(parked,...args),true,'ordinary explicit recovery remains possible')
     const budget=geminiOwnerPracticeWindow(request.program,request.topic,personaId,id==='express-relax'?FRESH_EXPRESS_SCENARIO_RELEASE:undefined)
     if(id==='express-relax')assert.equal(budget,480)
     const navigator=createNativeAttemptClock(180),course=createNativeAttemptClock(budget)
     navigator.start(0);navigator.pause(96000);course.start(96000)
     assert.equal(navigator.elapsed(96000),96)
     assert.equal(course.remaining(96000),budget)
     assert.equal(course.elapsed(97000),1)
   }
 }
 assert.match(native,/matchesWindow\(nativeWindow,accountId,personaId,locale,program,initialTopic,handoff\)/)
 assert.match(native,/matchesWindow\(nativeWindow,accountId,personaId,locale,program,selectedTopic,handoff\)/)
 assert.match(native,/if\(action==='restart'\)\{sessionId=crypto.randomUUID\(\)/)
 assert.match(native,/r\.attemptClock=createNativeAttemptClock\(geminiOwnerPracticeWindow\(program,selectedTopic,r\.personaId,captureSpec\.releaseId\),r\.reviewedSave\?\.status\(\)\.elapsed\?\?0\)/)
})

test('held, stale and unconfirmed voice routes cannot open a microphone or start a course',()=>{
 for(const lang of ['ru','en','es']){
   const {launch,choices,calls}=visit(lang)
   for(const row of choices.filter(row=>row.credits!==0||!row.href))assert.equal(launch(row.id,row.sessionId),false)
   for(const args of [['smart-start',null],['express-relax','other'],['life-coaching',null,'true'],['express-coaching',null,true]])assert.equal(launch(...args),false)
   assert.deepEqual(calls,[])
   for(const overrides of [{entryRecoveryVisible:true},{entryPending:true},{smartStartAllowed:false},{smartStartVisit:{current:null}},{smartStartKey:'other'}]){
     const blocked=visit(lang,'mira',overrides)
     assert.equal(blocked.launch('express-relax',null,true),false)
     assert.deepEqual(blocked.calls,[])
   }
   for(const overrides of [{card:{runId:'existing'},allowNewLife:false},{selectedTopic:clarityCourseId(2)},{nativeOwner:false},{mainEntry:{kind:'resume'}},{mainEntry:{kind:'choose'}}]){
     const guarded=visit(lang,'mira',overrides)
     assert.equal(guarded.launch('life-coaching',null,true),false)
     assert.equal(guarded.launch('life-coaching',null),false)
     assert.deepEqual(guarded.calls,[])
   }
   for(const id of ['express-coaching','personality-assessment']){
     const entry=visit(lang)
     const row=entry.choices.find(row=>row.id===id)
     assert.equal(entry.launch(id,null),true)
     assert.deepEqual(entry.calls,[{href:id==='express-coaching'?row.href:coachCourseEntryHref(lang,'self-discovery','mira')}])
   }
 }
})

test('only eligible new Life sessions are offered, never silent prior-run recovery',()=>{
 for(const locale of ['ru','en','es'])for(const nativeOwner of [false,true])for(const allowNewLife of [false,true]){
  const {choices}=smartStartCatalog(locale,'mira',null,{nativeOwner,allowNewLife})
  const row=choices.find(row=>row.id==='life-coaching')
  assert.equal(Boolean(row.href),nativeOwner&&locale!=='es'&&allowNewLife)
  if(!row.href){assert.equal(row.credits,null);assert.ok(row.status)}
 }
 const gate=visit('en','mira',{quickLanding:false})
 assert.ok(gate.launch('module_tarot_session_v1','module_tarot_session_v1'))
 assert.deepEqual(gate.calls,[{href:standardVoicePracticeEntry('module_tarot_session_v1','en','mira').href}])
})

test('new thematic session uses fresh S00 and independent clocks even when an older matching draft exists',async()=>{
 for(const lang of ['ru','en','es']){
   const {choices,launch,calls}=visit(lang)
   const row=choices.find(row=>row.href&&standardScenarioTopic(row.sessionId))
   assert.ok(row)
   const id=row.sessionId
   assert.equal(launch(row.id,id,true),false)
   assert.equal(launch(row.id,id),true)
   assert.equal(calls.length,1)
   const voiceRoute=standardVoicePracticeEntry(id,lang,'mira')
   if(voiceRoute?.href){
     assert.deepEqual(calls,[{href:voiceRoute.href}], 'registered voice goes to explicit admission, never to text onStart')
     continue
   }
   const intent=calls[0]
   assert.equal(intent.smartStartNew,true)
   assert.equal(intent.liveConsent,false)
   const old={id:randomUUID(),courseSessionId:id,elapsedSeconds:470},owner=intent.accountId,events=[]
   const context={protocolOwnerRef:{current:owner},personaId:intent.personaId,clarityCourseId,clarityDay:null,initialBusinessCourseId:null,
     businessRunId:null,courseRunId:null,goalTopic:null,clarityCourseDay:()=>false,crypto:{randomUUID},standardScenarioTopic,
     canAutoEnterStandardScenario,standardSessionVoiceFirst,conversationLang:lang,freshRecoveryAttempt:{current:null},resumeInFlight:{current:false},draftRecovery:null,
     resumeList:{owner,items:[old]},canResumeWithSelectedCoach:()=>true,restorePrivateDraft:()=>assert.fail('unexpected restore'),
     COACH_ACQUAINTANCE_ID:'acquaintance',resolveEntry:()=>({scenarioVersion:'v1'}),draftMountedRef:{current:true},
     setTrainingPreview(){},setFreshRecovery:value=>{context.freshRecovery=value},
     directRecovery:{current:{prepare:async scope=>{events.push(['prepare',scope.protocolId]);return {kind:'topic',hasPreviousProtocol:true}},
       confirm:async scope=>events.push(['confirm',scope.protocolId]),template:()=>({sessionId:id})}},
     enterCoachingFromGreeting:(input,options)=>{
       assert.equal(input,intent)
       assert.equal(options.confirmedFresh,true)
       events.push(['enter',options.recoveryProtocolId])
       return true
     }}
   runInNewContext(part(live,'  function offerFreshSession(','  function enterCoachingFromGreeting('),context)
   context.offerFreshSession(id,{intent})
   await new Promise(resolve=>setImmediate(resolve))
   assert.equal(context.freshRecovery.status,'ready')
   const fresh=context.freshRecovery.scope.protocolId
   assert.notEqual(fresh,old.id)
   assert.deepEqual(events,[['prepare',fresh]])
   await context.confirmFreshSession()
   assert.deepEqual(events,[['prepare',fresh],['confirm',fresh],['enter',fresh]])
   assert.equal(old.elapsedSeconds,470)
   const activeClockRef={current:createCoachActiveClock()},contactClockRef={current:createCoachActiveClock()}
   activeClockRef.current.restore(66);contactClockRef.current.restore(96)
   const reset=part(live,'    if(intent.smartStartNew===true){','    greetingEntered.current=true')
   const run=changes=>runInNewContext('(function(){'+reset+'return true})()',{
     intent,id,confirmedFresh:true,recoveryProtocolId:fresh,isMyCoachProtocolId,standardScenarioTopic,courseTemplate:{sessionId:id},
     activeCourseRunId:null,businessRunId:null,boundCourseId:null,protocolStartedRef:{current:null},sessionClockStarted:false,turnsRef:{current:[]},
     activeClockRef,contactClockRef,setActiveSessionSeconds(){},setContactElapsedSeconds(){},...changes})
   for(const change of [{confirmedFresh:false},{courseTemplate:null},{activeCourseRunId:'active'},{sessionClockStarted:true}]){
     assert.equal(run(change),false)
     assert.equal(activeClockRef.current.sample(0),66)
   }
   assert.equal(run({}),true)
   assert.equal(activeClockRef.current.sample(0),0)
   assert.equal(contactClockRef.current.sample(0),0)
 }
})


test('Smart Start enters the ordinary audio-session screen directly; manual choice is explicit fallback',()=>{
 const start=read('my-coach-smart-start'),guide=read('my-coach-smart-guide')
 assert.match(gate,/if\(smartStartActive&&!selectedNative\)return <div/)
 assert.match(gate,/if\(quickEntry\?\.id==='smart-start'\)\{openSmartStart\(trusted\);return\}/)
 assert.match(start,/useState\(\(\)=>voiceAvailable\?'voice':null\)/)
 assert.match(start,/data-coach-smart-start-session/)
 assert.match(start,/<MyCoachMotionMedia[^>]*context="session"/)
 assert.doesNotMatch(start,/<dialog|showModal|data-coach-smart-start-dialog/)
 assert.match(start,/guide\?<MyCoachSmartGuide/)
 assert.match(start,/!manualOpen&&!chosen\?/)
 assert.match(start,/data-smart-start-manual/)
 assert.match(guide,/<MyCoachGeminiLive/)
 assert.match(guide,/enabled=\{consent\}/)
 assert.match(guide,/async prepareCapture\(signal\)/)
 assert.match(guide,/result\.available===true&&result\.model==='gemini-3\.1-flash-live-preview'&&result\.voiceWindow\?\.busy===false/)
 assert.match(gate,/if\(smartStartVoiceAllowed&&standardVoiceNoticeVisible\(document.getElementById\('hh-profile-smart-start-voice'\)\)\)\{/);assert.match(gate,/smartStartRef.current\?\.start\(true\)/)
 assert.match(start,/useImperativeHandle\(ref,\(\)=>\(\{start:trusted=>guideVoice\.current\?\.start\(trusted\)===true\}\)/)
 assert.match(guide,/useImperativeHandle\(ref,\(\)=>\(\{start\}\)\)/)
 const player=read('my-coach-gemini-live')
 assert.doesNotMatch(guide,/type="checkbox"/)
 assert.match(guide,/onStartGesture:start/)
 assert.match(guide,/playNoticeId=\{speaking\?null:notice\}/)
 assert.match(guide,/canStart=\{!closing\}/)
 assert.match(guide,/aria-describedby=\{notice\} data-smart-send/)
 assert.match(player,/if\(!event\.nativeEvent\.isTrusted\)return\s*if\(phase==='idle'\)\{nativeAcquaintance\.onStartGesture\?\.\(true\);return\}/)
 assert.match(guide,/if\(!consent\)flushSync\(\(\)=>setConsent\(true\)\)\s*return speech\.current\.startSession\(\)===true/)
 assert.match(guide,/data-smart-start-clock/)
 assert.match(guide,/if\(!receipt\.terminalVerified\)/)
 assert.match(guide,/selected\.scope===reviewScopeRef\.current\?resolveSmartStartReview\(optionsRef\.current,selected\.choice\):null[\s\S]*onPick\(currentChoice\)/)
})


test('Smart Start starts on the original disclosed Chat gesture, never before admission',async()=>{
 const {captureAfterCoachVoiceAdmission}=await import('../lib/coaching/native-voice-window.mjs')
 let captures=0,prepares=0
 const c=new AbortController(),scope={signal:c.signal,isCurrent:()=>true,prepare:async()=>{prepares++;return true},capture:()=>++captures}
 assert.equal(await captureAfterCoachVoiceAdmission(scope),1)
 assert.equal(prepares,1);assert.equal(captures,1)
 await assert.rejects(captureAfterCoachVoiceAdmission({...scope,prepare:async()=>false}),/COACH_VOICE_NOT_ADMITTED/)
 await assert.rejects(captureAfterCoachVoiceAdmission({...scope,isCurrent:()=>false}),/COACH_VOICE_NOT_ADMITTED/)
 let current=true
 await assert.rejects(captureAfterCoachVoiceAdmission({...scope,isCurrent:()=>current,prepare:async()=>{current=false;return true}}),/COACH_VOICE_NOT_ADMITTED/)
 await assert.rejects(captureAfterCoachVoiceAdmission({...scope,prepare:async()=>{c.abort();return true}}),/COACH_VOICE_NOT_ADMITTED/)
 assert.equal(captures,1)
 const entry=part(gate,' function openSmartStart(',' function dismissSmartStart(')
 for(const [allowed,visible] of [[false,false],[true,false],[false,true],[true,true]]){
  const actions=[],visit={current:null},notice={}
  const open=runInNewContext(entry+'\nopenSmartStart',{
   smartStartAllowed:true,entryPending:false,entryRecoveryVisible:false,gate:{busy:false},chosen:{current:false},switching:{current:false},
   nativeOwnerPending:false,accessError:false,shortGreetingReveal:{current:null},clearTimeout:()=>{},audioRun:{current:0},detachAudio:{current:()=>{}},player:{current:null},
   smartStartKey:'scope',smartStartVisit:visit,setAudioActive:()=>{},setPhase:()=>{},
   smartStartVoiceAllowed:allowed,document:{getElementById:id=>id==='hh-profile-smart-start-voice'?notice:null},
   standardVoiceNoticeVisible:element=>element===notice&&visible,
   flushSync:fn=>{actions.push('flush');fn()},
   smartStartRef:{current:{start:trusted=>actions.push(['voice',trusted])}},
   setSmartStartScope:s=>actions.push(['open',s.key])
  })
  open(false);assert.deepEqual(actions,[])
  open(true);assert.deepEqual(actions,allowed&&visible?['flush',['open','scope'],['voice',true]]:[['open','scope']])
 }
})

test('Smart Start and registered courses share the native entry, portrait, picker and a single voice dock',()=>{
 const start=read('my-coach-smart-start'),guide=read('my-coach-smart-guide'),frame=read('coach-call-portrait')
 assert.match(frame,/data-coach-native-entry-panel[\s\S]*data-native-immersive-call/)
 for(const host of [live,start]){
  assert.match(host,/<CoachCallPanel\b[^]*<CoachCallPortrait\b[^]*<NativeSessionTypePicker\b[^]*<\/CoachCallPortrait>[^]*<\/CoachCallPanel>/)
  assert.doesNotMatch(host,/className=\{\w+\.nativePracticePortrait\}/)
 }
 assert.equal(guide.match(/<MyCoachGeminiLive\b/g)?.length,1)
 assert.match(guide,/renderSession\(\{microphone,timer,overlay/)
 assert.match(start,/microphone=\{microphone\|\|/)
 assert.doesNotMatch(start,/personaId\s*===\s*['"]cleopatra/)
})

test('only current free offers can be selected in the shared picker, including new coaches and scenario lessons',()=>{
 const start=read('my-coach-smart-start')
 const build=runInNewContext('(options)=>{'+part(start,' const entries=options.filter',' function pick(row)')+';return entries}')
 assert.ok(PUBLIC_COACH_PERSONA_IDS.includes('cleopatra'))
 for(const personaId of PUBLIC_COACH_PERSONA_IDS)for(const locale of ['ru','en','es'])for(const nativeOwner of [true,false]){
  const {choices}=smartStartCatalog(locale,personaId,null,{nativeOwner})
  const entries=build([...choices,{id:'paid',credits:1,href:'/paid'},{id:'blocked',credits:0,href:null}])
  assert.equal(entries.length,choices.filter(row=>row.href&&row.credits===0).length)
  assert.equal(new Set(entries.map(item=>item.id)).size,entries.length)
  for(const {id,choice,href} of entries){
   assert.ok(choices.includes(choice))
   assert.equal(id,choice.sessionId||choice.id)
   assert.equal(href,choice.href)
   assert.equal(choice.credits,0)
  }
 }
})

test('selecting a live suggestion waits for verified closure and cannot finish the same stream twice',()=>{
 const guide=read('my-coach-smart-guide')
 for(const verified of [false,true]){
  const calls=[],choice={id:'example',href:'/example',credits:0},noop=()=>{}
  const scope={voice:true,directVoice:()=>false,closing:false,closure:{current:null},review:{current:null},deadlineAt:1000,optionsRef:{current:[choice]},reviewScopeRef:{current:'fixture-scope'},resolveSmartStartReview,
   speech:{current:{hasLiveSession:()=>true,finishAcquaintance:()=>{calls.push('finish');return true}}},
   alive:{current:true},admission:{current:true},setClosing:noop,setSpeaking:noop,setConsent:noop,
   setDeadlineAt:noop,onVoicePhase:noop,setProblem:noop,setSuggestion:noop,clearPreview:noop,liveChoiceKey:{current:null},phaseRef:{current:'listening'},w:{},onPick:row=>calls.push(row)}
  const review=runInNewContext(part(guide,' function reviewChoice(choice,event)',' const describes=')+'\nreviewChoice',scope)
  const close=runInNewContext('('+part(guide,'  onClose:receipt=>','\n }\n // A recommendation').split('onClose:')[1]+')',scope)
  review(choice,{nativeEvent:{isTrusted:true}});review({id:'other'},{nativeEvent:{isTrusted:true}})
  assert.deepEqual(calls,['finish'])
  close({terminalVerified:verified})
  assert.deepEqual(calls,verified?['finish',choice]:['finish'])
  assert.equal(scope.review.current,null)
 }
})


test('late standard voice confirmation cannot silently fail or start a different course',()=>{
 const src=part(live,'    startFreshVoiceRef.current=(id,liveConsent,output)=>{','      if(liveConsent&&liveVoiceReady')
 for(const [extra,audio,expected,presses,alerts] of [
   [{},true,true,1,[false]],[{},false,false,1,[true]],
   [{document:{visibilityState:'hidden'}},true,false,0,[true]],
   [{speechRef:{current:null}},true,false,0,[true]],
   [{standardVoiceOffer:false},true,false,0,[true]],
   [{selectedCourseId:'module_new_year_dream_live_v1'},true,false,0,[]],
 ]){
   const actualAlerts=[],calls=[],id='module_tarot_session_v1'
   const context={startFreshVoiceRef:{},setStandardHandoffFailed:v=>actualAlerts.push(v),
     greetingAccepted:true,selectedCourseId:id,restoredDraft:false,privateTextOnly:false,courseGateRequired:false,
     courseUnavailable:false,gateConflict:false,nameCorrectionRef:{current:false},busy:false,paused:false,
     coachProfileOpen:false,replaying:false,document:{visibilityState:'visible'},standardModule:true,
     standardModuleVoiceAdmitted:true,standardVoiceOffer:true,liveVoiceReady:true,protocolOwnerRef:{current:'owner'},
     personaId:'mira',conversationLang:'ru',protocolIdRef:{current:'exact-protocol'},
     speechRef:{current:{startStandardSession:(_output,scope)=>{calls.push({...scope});return audio}}},...extra}
   runInNewContext(src+'}',context)
   assert.equal(context.startFreshVoiceRef.current(id,true,{}),expected)
   assert.equal(calls.length,presses)
   assert.deepEqual(actualAlerts,alerts)
   if(presses)assert.deepEqual(calls[0],{owner:'owner',personaId:'mira',locale:'ru',courseSessionId:id,protocolId:'exact-protocol'})
 }
 assert.match(live,/standardHandoffFailed&&standardModuleVoiceAdmitted&&voiceState.phase==='idle'[\s\S]*?data-coach-standard-retry/)
})
