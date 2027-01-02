import {registeredCoachAccount} from '../lib/app/coach-practice-access.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {withExpressAnalysisLoadDeadline as run} from '../lib/coaching/express-analysis-load-deadline.mjs'
import {STANDARD_SCENARIO_TOPICS,standardScenarioTopic,canAutoEnterStandardScenario,standardSessionVoiceFirst} from '../lib/coaching/standard-scenario-public.mjs'

const gate=readFileSync(new URL('../components/my-coach-greeting-gate.jsx',import.meta.url),'utf8')
const host=readFileSync(new URL('../components/my-coach-live-dialogue.jsx',import.meta.url),'utf8')
test('all registered scenarios use the same launch intent without granting voice permission',()=>{
  assert.ok(STANDARD_SCENARIO_TOPICS.length)
  for(const {id} of STANDARD_SCENARIO_TOPICS){
    assert.equal(standardScenarioTopic(id).id,id)
    const intent={kind:'course',courseSessionId:id,autoEnterModule:true,startVoice:true,liveConsent:false}
    assert.equal(canAutoEnterStandardScenario(id,intent,{kind:'none',hasPreviousProtocol:false}),true)
    for(const kind of ['disabled','none']){
      assert.equal(canAutoEnterStandardScenario(id,intent,{kind,hasPreviousProtocol:false}),true)
      for(const hasPreviousProtocol of [true,undefined,null])assert.equal(canAutoEnterStandardScenario(id,intent,{kind,hasPreviousProtocol}),false)
    }
    for(const change of [{autoEnterModule:false},{startVoice:false},{smartStartNew:true},{courseSessionId:'wrong'}])
      assert.equal(canAutoEnterStandardScenario(id,{...intent,...change},{kind:'disabled',hasPreviousProtocol:false}),false)
    for(const kind of ['unavailable','topic','correction_pending','unfinished','next_step','summary'])assert.equal(canAutoEnterStandardScenario(id,intent,{kind,hasPreviousProtocol:false}),false)
    assert.equal(canAutoEnterStandardScenario(id,intent,{kind:'none',hasPreviousProtocol:true}),false)
  }
  assert.match(gate,/chooseSession\(selectedTopic,\{autoEnterModule:true,startVoice:true,fromStandardDialog\},mainEntry\)/)
  assert.match(gate,/chooseSession\(session\.id,\{autoEnterModule:true,startVoice:true\}\)/)
  assert.match(gate,/liveConsent:options\?\.startVoice===true&&readyForLive&&id===selectedTopic/)
})
test('standard module host uses the native call portrait and the existing protocol, including restored drafts',()=>{
  const native=readFileSync(new URL('../components/anti-stress-native-rehearsal.jsx',import.meta.url),'utf8')
  for(const source of [native,host]){
    assert.match(source,/import CoachCallPortrait(?:,\{DionCallVideoSelector\})? from '\.\/coach-call-portrait'/)
    assert.equal(source.match(/<CoachCallPortrait /g)?.length,1)
    assert.match(source,/<NativeSessionTypePicker /)
  }
  assert.match(host,/microphone=\{preparingModule\?[^\n]+:voiceControl\}/)
  assert.match(host,/!callModule&&<div className=\{[^\n]+data-coach-inline-voice/)
  assert.equal(host.match(/<MyCoachGeminiLive /g)?.length,1)
  assert.match(host,/const standardModule=standardScenarioTopic\(selectedCourseId\)/)
  assert.match(host,/setViewExpanded\(!standardScenarioTopic\(id\)\)/)
  assert.match(host,/if\(writtenChatEntry\|\|standardScenarioTopic\(recovered\.courseSessionId\)\)setViewExpanded\(false\)/)
  assert.match(host,/greetingAccepted&&standardModule&&selectedCourseProtocol&&!courseUnavailable&&!gateConflict/)
  assert.match(host,/data-coach-standard-open-protocol/)
  assert.match(host,/querySelector\('\[data-coach-progress-accordion\]'\)/)
  assert.doesNotMatch(host,/data-coach-standard-text-fallback|data-coach-standard-explicit-text|confirmFreshSession\('standard-text'/)
  assert.match(host,/data-coach-standard-live-retry/)
  assert.match(host,/standardModuleVoiceUnavailable=Boolean\(standardModule\)&&!liveVoiceReady/)
})

test('published standard module has registered account relay admission and a trusted voice control',()=>{
  const status=readFileSync(new URL('../app/api/app/my-coach/engines/route.js',import.meta.url),'utf8')
  const relay=readFileSync(new URL('../app/api/app/my-coach/live-relay/route.js',import.meta.url),'utf8')
  assert.match(status,/standard_module_live:standardModuleLiveReason===null/)
  assert.match(status,/standard_module_live_reason:standardModuleLiveReason/)
  assert.match(host,/const standardEntryVoiceUnavailable=standardVoiceDenial/)
  assert.match(status,/gemini_live_free:false/)
  assert.match(relay,/standard-native/)
  assert.match(host,/standardModuleLive=\{standardModuleVoiceAdmitted/)
  assert.match(host,/directRecovery\.current\.authorizedHeaders\(scope\)/)
  assert.match(host,/const privateSalutation=standardModule\?'':/)
  assert.match(host,/localRecoveryTurns=\{restoredDraft\?\[\]:standardModule\?\[\]/)
})

test('admitted and actually started standard voice keeps the deterministic transcript review; prior structured gates retain authority',()=>{
  assert.match(host,/standardLiveTranscriptReview=Boolean\(standardModuleVoiceAdmitted&&geminiLiveConsent&&sessionClockStarted&&!courseGate\)/)
  assert.match(host,/const courseGateRequired=!standardLiveTranscriptReview/)
  assert.match(host,/return !standardLiveTranscriptReview&&!clarityPinnedVersion/)
  assert.match(host,/boundTranscriptReview\(\{/)
  const server=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
  assert.match(server,/coachConversationReviewMatches\(protocol,template,old.traversal\)/)
})


test('restored practice retains the same owner recovery and does not turn a private draft into a Free grant',()=>{
 const server=readFileSync(new URL('../lib/app/standard-module-live.js',import.meta.url),'utf8')
 const drafts=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 assert.match(server,/await standardModuleResumeDecision\(db,actor,draft,template/)
 assert.match(server,/readStandardModuleEntry\(frame,\{actor,key:config.encryptionKey,decision\}\)/)
 assert.match(drafts,/export async function standardModuleResumeEligible/)
 assert.match(drafts,/!registeredCoachAccount\(actor\)/)
 assert.match(drafts,/usage\.leases>0/)
 assert.match(drafts,/return directDraftDecision\(db,draft,actor,scope\)/)
 assert.match(host,/result\.standardVoiceResume===true&&standardScenarioTopic/)
 assert.match(host,/setRestoredStandardVoice\(standardVoice\)/)
 assert.match(host,/setRestoredPrivateVoice\(ordinaryVoice\)/)
 assert.match(host,/privateResumeVoice=restoredDraft&&\(restoredPrivateVoice\|\|restoredStandardVoice\)/)
 assert.match(host,/restoredDraft\?await directRecovery\.current\.headers\(scope\):await directRecovery\.current\.authorizedHeaders\(scope\)/)
 assert.match(host,/draftId:scope\.draftId,recoveryMode:scope\.mode/)
 assert.match(host,/localRecoveryTurns=\{restoredDraft\?\[\]:standardModule\?\[\]/)
})

test('silent output is single-use, bounded and cannot cross a session, account or background transition',async()=>{
 const {runInNewContext}=await import('node:vm')
 const source=readFileSync(new URL('../lib/coaching/standard-voice-gesture.mjs',import.meta.url),'utf8')
 const scope={owner:'owner-a',personaId:'caesar',locale:'en',courseSessionId:'module_tarot_session_v1',protocolId:'one'}
 for(const change of [null,'hide','timeout',...Object.keys(scope)]){
   const events=new Map(),closes=[]
   const target={addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)}
   class MockAudio {
     resume(){return Promise.resolve()}
     createBuffer(){return {}}
     createBufferSource(){return {connect(){},start(){}}}
     close(){closes.push(this)}
   }
   const env={window:{...target,AudioContext:MockAudio},document:{...target,visibilityState:'visible'},
     navigator:{mediaDevices:{getUserMedia:()=>assert.fail('recovery must not request the microphone')}},
     setTimeout:fn=>events.set('timeout',fn),clearTimeout:()=>events.delete('timeout')}
   const prime=runInNewContext(source.replaceAll('export function','function')+'\nprimeStandardVoiceOutput',env)
   assert.equal(prime({...scope,locale:'es'}),null)
   const handle=prime(scope)
   if(change==='hide')events.get('visibilitychange')()
   if(change==='timeout')events.get('timeout')()
   const output=handle.take(change&&change in scope?{...scope,[change]:'different'}:scope)
   assert.equal(output instanceof MockAudio,change===null)
   assert.equal(handle.take(scope),null)
   handle.cancel()
   assert.equal(closes.length,change?1:0)
   assert.equal(events.size,0)
 }
})

test('a disclosed standard tap survives only its own fresh confirmation, never a retry or a memory choice',async()=>{
 const {runInNewContext}=await import('node:vm')
 const functions=host.slice(host.indexOf('  function offerFreshSession('),host.indexOf('  function enterCoachingFromGreeting('))
 const id='module_tarot_session_v1',owner='owner',personaId='caesar'
 for(const kind of ['none','disabled','unavailable','topic']){
  for(const trusted of [true,false]){
   const events=[]
   const intent={accountId:owner,personaId,courseSessionId:id,kind:'course',courseRunId:null,startVoice:true,
     autoEnterModule:true,standardVoiceTap:trusted,liveConsent:false}
   const ctx={standardScenarioTopic,canAutoEnterStandardScenario,standardSessionVoiceFirst,conversationLang:"en",personaId,protocolOwnerRef:{current:owner},
     crypto:{randomUUID:()=> 'test-protocol'},COACH_ACQUAINTANCE_ID:'acquaintance',entryKindFor:()=> 'course',
     initialBusinessCourseId:null,clarityCourseDay:()=>false,clarityCourseId:()=>null,businessRunId:null,courseRunId:null,
     greetingIdentity:{status:'ready'},entryMemoryGrant:null,protocolOwnerReady:true,channelEntry:null,
     greetingEntered:{current:false},goalTopic:null,clarityDay:null,freshRecoveryAttempt:{current:null},
     resumeList:{owner,items:[]},draftRecovery:null,draftMountedRef:{current:true},resumeInFlight:{current:false},
     standardVoiceOffer:true,resolveEntry:()=>({scenarioVersion:'v1'}),setTrainingPreview(){},
     setFreshRecovery:value=>{ctx.freshRecovery=value},
     prepareStandardOutput:()=>{events.push('prime');return {isAvailable:()=>true,cancel:()=>events.push('release')}},
     directRecovery:{current:{prepare:async()=>({kind,hasPreviousProtocol:kind==='topic'}),
       confirm:async()=>events.push('confirm'),template:()=>({sessionId:id})}},
     setGreetingIdentity(){},setAllowOpeningPrior(){},setEntryMemoryGrant(){},setStagedMemory(){},setContextPaused(){},
     enterCoachingFromGreeting:(input,options)=>{
       assert.equal(options.recoveryProtocolId,'test-protocol')
       assert.equal(options.confirmedFresh,true)
       assert.equal(options.courseTemplate.sessionId,id)
       events.push(options.output?'voice':'quiet')
       return true
     }}
   runInNewContext(functions,ctx)
   ctx.acceptGreetingIntent(intent)
   await new Promise(resolve=>setImmediate(resolve))
   if((kind==='none'||kind==='disabled')&&trusted){
    assert.deepEqual(events,['prime','confirm','voice','release'])
    continue
   }
   assert.deepEqual(events,trusted?['prime','release']:[])
   assert.equal(ctx.freshRecovery.status,'ready')
   events.length=0
   await ctx.confirmFreshSession('standard-voice',!trusted)
   assert.deepEqual(events,trusted?[]:['prime','confirm','voice','release'])
  }
 }
})

test('Chat discloses mic and training before the button and cannot use a hidden notice as consent',async()=>{
 const {standardVoiceNoticeVisible}=await import('../lib/coaching/standard-voice-gesture.mjs')
 assert.match(gate,/disclosedModuleId&&<p className=\{styles.moduleConsent\} id="hh-profile-live-voice-notice">[\s\S]*?«Чат»[\s\S]*?микрофон[\s\S]*?Gemini Free[\s\S]*?Tap Chat[\s\S]*?microphone[\s\S]*?training[\s\S]*?data-coach-profile-bottom[\s\S]*?data-coach-profile-chat/)
 const rect={left:8,right:312,width:304,top:405,bottom:499,height:94}
 const doc={visibilityState:'visible',documentElement:{clientHeight:568,clientWidth:320},elementFromPoint:()=>notice}
 const notice={ownerDocument:doc,getBoundingClientRect:()=>rect,contains:el=>el===notice}
 assert.equal(standardVoiceNoticeVisible(notice),true)
 assert.equal(standardVoiceNoticeVisible(null),false)
 for(const change of [{top:-1},{bottom:569},{right:321},{height:0}]){
   assert.equal(standardVoiceNoticeVisible({...notice,getBoundingClientRect:()=>({...rect,...change})}),false)
 }
 doc.elementFromPoint=(x,y)=>y<450?notice:null
 assert.equal(standardVoiceNoticeVisible(notice),false)
 doc.visibilityState='hidden'
 assert.equal(standardVoiceNoticeVisible(notice),false)
})

test('a slow draft lookup keeps the module Chat gesture on the current portrait',()=>{
 const source=gate.split('const moduleLookupPending=')[1].split('\n const quickTitle=')[0]
 const pending=new Function('standardScenarioTopic','quickVoiceModule','accountSaving','accountId','goalTopic','clarityDay','courseRunId','businessRunId','initialBusinessCourseId','resumeBusy','resumeLookupReady','resumeError','return '+source)
 assert.match(gate,/data-coach-profile-chat[^>]*disabled=\{!quickHref\|\|moduleLookupPending\|\|entryPending/)
 for(const session of STANDARD_SCENARIO_TOPICS){
  const waiting=(busy,ready,error=false,owner='a',bound=null)=>pending(standardScenarioTopic,session,Boolean(owner),owner,null,null,bound,null,null,busy,ready,error)
  assert.equal(waiting(false,false),true)
  assert.equal(waiting(true,true),true)
  assert.equal(waiting(false,true),false)
  assert.equal(waiting(false,false,true),false)
  assert.equal(waiting(false,false,false,null),false)
  assert.equal(waiting(false,false,false,'a','bound'),false)
 }
 assert.equal(pending(standardScenarioTopic,null,true,'a',null,null,null,null,null,true,false,false),false)
})

test('every public portrait uses the same in-place live tap and keeps guest access, voice and retry separate',async()=>{
 const select=gate.slice(gate.indexOf(' const portraitRecovery='),gate.indexOf(' const retryPortraitVoice='))+gate.slice(gate.indexOf(' function selectModule('),gate.indexOf(' function startQuickFormat('))
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/public-persona-ids.mjs')
 const {standardCoachPortraitHref,resolveCoachPresentationFormat}=await import('../lib/coaching/coach-profile-navigation.mjs')
 const {coachCourseMenuEntries}=await import('../lib/coaching/my-coach-course-menu.mjs')
 const {getVisibleCoachPrograms}=await import('../lib/coach-program-comparison.mjs')
 const {pageAuthReturnPath}=await import('../lib/app/page-auth-continuation.mjs')
 for(const lang of ['ru','en'])for(const personaId of PUBLIC_COACH_PERSONA_IDS){
  const menu=coachCourseMenuEntries(lang,personaId,getVisibleCoachPrograms(lang).programs)
  for(const {id} of STANDARD_SCENARIO_TOPICS){
   const path=standardCoachPortraitHref(lang,personaId,id,{pace:'slow',next:'private',draft:'secret'})
   const format=id==='module_new_year_dream_live_v1'?'new-year-dream-session':id
   assert.equal(path,'/'+lang+'/coaching/sessions?coach='+personaId+'&pace=slow&coachFormat='+format)
   assert.equal(pageAuthReturnPath(path+'&hh_resume=my-coach-action','my-coach-action',lang),path)
   const selected=resolveCoachPresentationFormat(menu,format)
   assert.equal(selected.session?.id||selected.entry?.id,format)
  }
 }
 for(const {id} of STANDARD_SCENARIO_TOPICS){
  const effects=[]
  const scope={standardScenarioTopic,portraitModule:{id},quickVoiceModule:{id},nativeOwnerPending:false,accessError:false,accountSaving:true,accountId:'fixture',entryPending:false,entryRecoveryVisible:false,
   gate:{busy:false,begin:action=>effects.push(['login',action.id])},
   resumeLookupReady:true,resumeBusy:false,resumeError:false,goalTopic:null,clarityDay:null,courseRunId:null,businessRunId:null,initialBusinessCourseId:null,
   disclosedModuleId:id,nativePracticeAccess:true,lang:'ru',document:{getElementById:()=>({scrollIntoView:()=>effects.push('reveal')})},
   standardVoiceNoticeVisible:()=>true,setPrimaryNotice:()=>{},onReloadSessions:()=>effects.push('reload'),
   onRetryStandardVoice:()=>effects.push('retry'),onRetryGreetingIdentity:()=>effects.push('identify'),
   chooseSession:(topic,options)=>effects.push(['voice',topic,options.autoEnterModule,options.startVoice])}
  const tap=(options,trusted=true)=>{
   effects.length=0
   runInNewContext(select+'\nselectModule', {...scope,...options})({id},trusted)
   return effects
  }
  assert.deepEqual(tap({},false),[])
  assert.deepEqual(tap({accountSaving:false,accountId:null}),[['login',id]])
  assert.deepEqual(tap({resumeError:true}),[['voice',id,true,true]])
  assert.deepEqual(tap({resumeError:true,disclosedModuleId:null}),['reload'])
  assert.deepEqual(tap({disclosedModuleId:null}),['retry'])
  assert.deepEqual(tap({disclosedModuleId:null,nativePracticeAccess:false}),['identify'])
  assert.deepEqual(tap({standardVoiceNoticeVisible:()=>false}),['reveal'])
  for(const patch of [{resumeBusy:true},{entryPending:true},{entryRecoveryVisible:true},{goalTopic:{id}},{courseRunId:'run'}])assert.deepEqual(tap(patch),[])
  assert.deepEqual(tap({}),[['voice',id,true,true]])
 }
 assert.doesNotMatch(select,/router\.|location\.|getUserMedia/)
 assert.doesNotMatch(gate,/data-new-year-guided-entry|view=archive/)
 assert.match(gate,/moduleTap&&options\?\.startVoice===true\)\{\s*void onResumeSession\(entry.item,null,true\)/)
})

test('New Year voice on the portrait uses the exact standard module and keeps other authored practices separate',async()=>{
 const {runInNewContext}=await import('node:vm')
 const {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID}=await import('../lib/coaching/new-year-dream-session.mjs')
 const {newYearDreamVoiceHref}=await import('../lib/coaching/new-year-dream-entry.mjs')
 const projection=gate.slice(gate.indexOf(' const newYearVoiceHref='),gate.indexOf(' // These destinations check'))
 const start=gate.slice(gate.indexOf(' function startQuickFormat('),gate.indexOf(' const quickCourseChooser='))
 for(const [id,lang,nativeOwner,standardVoiceNotice,action] of [[NEW_YEAR_DREAM_ID,'ru',true,'voice notice','live'],[NEW_YEAR_DREAM_ID,'en',true,'voice notice','live'],[NEW_YEAR_DREAM_ID,'es',true,'voice notice','practice'],[NEW_YEAR_DREAM_ID,'en',false,'','live'],[NEW_YEAR_DREAM_ID,'ru',true,'','live'],['egyptian-practices','ru',true,'voice notice','practice']]){
  const calls=[]
  const run=runInNewContext(projection+start+'\nstartQuickFormat',{
   NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_LIVE_ID,newYearDreamVoiceHref,standardScenarioTopic,lang,personaId:'mira',nativeOwner,standardVoiceNotice,
   quickEntry:{id,execution:'local-authored-guidance'},quickSession:null,quickHref:'/fallback',
   entryPending:false,gate:{busy:false},chosen:{current:false},switching:{current:false},
   router:{push:href=>calls.push(['practice',href])},selectModule:(row,trusted)=>calls.push(['live',row.id,trusted])
  })
  run(false);assert.deepEqual(calls,[])
  run(true)
  assert.deepEqual(calls,[action==='live'?['live',NEW_YEAR_DREAM_LIVE_ID,true]:['practice','/fallback']])
 }
})

const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
test('a stalled intake times out even when its loader ignores abort',async()=>{
 let child
 await assert.rejects(run(signal=>{child=signal;return new Promise(()=>{})},{timeoutMs:8}),{code:'ANALYSIS_PREFLIGHT_TIMEOUT'})
 assert.equal(child.aborted,true)
})
test('leaving the intake cancels a late operation without starting voice',async()=>{
 const owner=new AbortController()
 let child
 const result=run(signal=>{child=signal;return new Promise(()=>{})},{signal:owner.signal})
 await Promise.resolve()
 owner.abort(Error('left'))
 await assert.rejects(result,/left/)
 assert.equal(child.aborted,true)
})
test('successful scoped lookup returns draft and exact capability',async()=>{
 const data={previous:{id:'synthetic'},ready:true}
 assert.equal(await run(async signal=>{assert.equal(signal.aborted,false);return data},{timeoutMs:1000}),data)
})
test('available provider alone is not advertised without the registry',async()=>{
 const script=source('lib/app/native-coach-admission.js')
 const body=script.replace(/^import.*$/gm,'').replace(/^export /gm,'')+';return standardModuleLiveUnavailableReason(request,config,actor)'
 const run=new Function('request','config','actor','process','registeredCoachAccount','sharedFreeCoachingAllowanceEnabled','nativeFreeProjectUnavailableReason','acquaintanceCountry',body)
 const member={id:'fixture',claims:{sub:'fixture',session_id:'session',role:'authenticated'},isAnonymous:false}
 const check=(env,actor,allowance=true,projectReason=null)=>run(null,null,actor,{env},registeredCoachAccount,()=>allowance,()=>projectReason,()=> 'CA')
 const env={HH_PROTOCOL_REGISTRY_ENABLED:'true'}
 assert.equal(check({},member),'protocol_registry_unavailable')
 for(const denied of [null,{}, {...member,isAnonymous:true},{...member,id:'different'},
   {...member,claims:{sub:member.id,role:'authenticated'}},{...member,claims:{...member.claims,role:'anon'}}])
   assert.equal(check(env,denied),'login')
 assert.equal(check(env,member,false),'allowance_unavailable')
 assert.equal(check(env,member,true,'audio_processing_unapproved'),'audio_processing_unapproved')
 assert.equal(check(env,member),null)
})
test('all standard scenarios share the explicit no-voice preflight before protocol allocation',()=>{
 for(const {id} of STANDARD_SCENARIO_TOPICS)assert.ok(standardScenarioTopic(id))
 for(const id of ['module_tarot_session_v1','module_new_year_dream_live_v1'])assert.ok(standardScenarioTopic(id))
 const host=source('components/my-coach-live-dialogue.jsx')
 assert.match(host,/if\(intent\.startVoice===true&&standardScenarioTopic\(id\)&&!standardVoiceOffer\)[\s\S]*?standardVoiceUnavailable:true[\s\S]*?crypto\.randomUUID\(\)/)
 assert.match(host,/freshRecovery\.standardVoiceUnavailable\?standardEntryVoiceUnavailable/)
 const panel=source('components/express-analysis-voice-panel.jsx')
 assert.match(panel,/withExpressAnalysisLoadDeadline\(async signal/)
 assert.match(panel,/await recoverAnalysisJournalOutbox[\s\S]*?return findAnalysisIntake/)
 assert.match(panel,/loadError\?null:!owner/)
})
const handler=host.match(/  function retryFreshRecovery\(recovery\)\{[\s\S]*?\n  }/)[0]
const scope=(standardVoiceOffer=false)=>{
  const observed=[]
  const originalOptions=Object.freeze({intent:{accountId:'a',startVoice:true}})
  const recovery={owner:'a',id:'tarot',options:originalOptions,standardVoiceUnavailable:true}
  const context={protocolOwnerRef:{current:'a'},freshRecoveryAttempt:{current:null},standardVoiceOffer,
    offerFreshSession:(...args)=>observed.push(['offer',...args]),setEngineAttempt:fn=>observed.push(['refresh',fn(3)])}
  return {observed,recovery,context,retry:runInNewContext(handler+';retryFreshRecovery',context)}
}
test('unavailable refreshes discovery, without opening a session',()=>{
 const x=scope();x.retry(x.recovery);assert.deepEqual(x.observed,[['refresh',4]])
 assert.match(host,/\[protocolOwnerReady,greetingIdentityAttempt,engineAttempt\]/)
})
test('ready discovery remains inert until the user clicks and keeps exact options',()=>{
 const x=scope(true);assert.deepEqual(x.observed,[]);x.retry(x.recovery)
 assert.deepEqual(x.observed,[['offer','tarot',x.recovery.options]])
 assert.match(host,/onClick=\{\(\)=>retryFreshRecovery\(freshRecovery\)\}/)
})
test('signed-out or switched owner and in-flight recovery do nothing',()=>{
 const x=scope();x.context.protocolOwnerRef.current='b';x.retry(x.recovery)
 x.context.protocolOwnerRef.current=null;x.retry(x.recovery)
 x.context.protocolOwnerRef.current='a';x.context.freshRecoveryAttempt.current={};x.retry(x.recovery)
 assert.deepEqual(x.observed,[])
})
test('ordinary recovery retry keeps its original path',()=>{
 const x=scope();x.retry({...x.recovery,standardVoiceUnavailable:false})
 assert.deepEqual(x.observed,[['offer','tarot',x.recovery.options]])
})

test('direct and topic-dialog launch require the exact visible voice notice and never start text',()=>{
 const start=gate.indexOf(' function choosePrimarySession(')
 const end=gate.indexOf('\n  function showTopics',start)
 assert.ok(start>=0&&end>start)
 const run=new Function('f',`
  const calls=[],greetingStarted=true,directCoaching=true,chosen={current:false},switching={current:false},
    primaryDisabled=false,nativeClarityEntry=false,clarityPreparationFailed=false,launchIntent={kind:'session'},
    modularScenario={id:f.id},selectedTopic=f.id,mainEntry={kind:f.resume?'resume':'new'},lang=f.lang,
    nativeOwnerPending=f.pending,checkingLabel='Checking',disclosedModuleId=f.offered?f.id:null,
    standardVoiceUnavailable='Not admitted',quickUnavailable='Unavailable',
    document={getElementById:id=>{calls.push(['notice',id]);return f.visible}},standardVoiceNoticeVisible=v=>v,
    setPrimaryNotice=t=>{if(t)calls.push(['status',t])},chooseSession=(...args)=>calls.push(['start',...args]);
  ${gate.slice(start,end)}
  choosePrimarySession(f.trusted,f.dialog);return calls
 `)
 const ids=STANDARD_SCENARIO_TOPICS.map(t=>t.id)
 assert.ok(ids.includes('module_tarot_session_v1')&&ids.includes('module_new_year_dream_live_v1'))
 for(const id of ids)for(const lang of ['ru','en'])for(const dialog of [false,true]){
   const common={id,lang,dialog,trusted:true,offered:true,visible:true}
   for(const [args,allowed] of [[{},true],[{trusted:false},false],[{visible:false},false],
      [{offered:false},false],[{pending:true},false],[{resume:true,offered:false},true]]){
    const seen=run({...common,...args})
    const voice=seen.find(e=>e[0]==='start')
    assert.equal(Boolean(voice),allowed)
    if(voice)assert.deepEqual(voice.slice(1,3),[id,{autoEnterModule:true,startVoice:true,fromStandardDialog:dialog}])
    if(seen.some(e=>e[0]==='notice'))
      assert.ok(seen.some(e=>e[1]===(dialog?'hh-topic-direct-module-voice':'hh-direct-module-voice')))
   }
 }
 assert.match(gate,/data-coach-greeting-start[^\n]+choosePrimarySession\(true,true\)/)
 assert.match(gate,/hh-direct-module-status/)
})

test('standard relay honors the S00 durable owner protocol binding, not the mutable published head',async()=>{
 const {randomUUID,randomBytes}=await import('node:crypto')
 const {AppError}=await import('../lib/assessments/contracts.js')
 const {authoredStandardScenarioTemplates}=await import('../lib/coaching/protocol-template-seed.mjs')
 const {thematicScenarioVersion}=await import('../lib/coaching/session-blueprint.mjs')
 const {prepareDirectCoachRecovery,confirmDirectCoachRecovery}=await import('../lib/coaching/coach-session-recovery.mjs')
 const {readStandardModuleEntry,standardModuleEntryScope}=await import('../lib/coaching/standard-module-live.mjs')
 const {resolveProtocolTemplate}=await import('../lib/app/protocol-template-registry.js')
 const {isBoundariesSession,requireBoundariesAccess}=await import('../lib/commerce/personal-boundaries-access.mjs')
 const id='module_tarot_session_v1',courseScenarioVersion=thematicScenarioVersion(id)
 const template=authoredStandardScenarioTemplates().find(x=>x.template.sessionId===id).template
 const newer={...template,templateVersion:'studio-test-next-edition'}
 const actor={id:randomUUID(),isAnonymous:false,claims:{role:'authenticated',session_id:randomUUID()}}
 actor.claims.sub=actor.id
 const config={encryptionKey:randomBytes(32)},protocolId=randomUUID()
 const scope={personaId:'mira',courseSessionId:id,courseScenarioVersion,protocolId,sessionId:randomUUID()}
 const auth={actor,key:config.encryptionKey,templateVersion:template.templateVersion}
 const challenge=prepareDirectCoachRecovery(scope,auth).challenge
 const recoveryProof=confirmDirectCoachRecovery(scope,challenge,{...auth,confirmed:true})
 const frame={type:'hh_standard_module_enter',accountId:actor.id,...scope,recoveryProof,locale:'ru',templateVersion:template.templateVersion,adult:true,voiceConsent:true,nonpersonalOnly:true,trainingUseConsent:true}
 const binder=readFileSync(new URL('../lib/app/course-protocol-run-template.js',import.meta.url),'utf8')
 const bindSource=binder.slice(binder.indexOf('const conflict='),binder.indexOf('export function historicalThematicSchemaVersion')).replace('export async function','async function')
 const bindCourseProtocolTemplate=new Function('AppError','isBoundariesSession','requireBoundariesAccess','resolveProtocolTemplate',bindSource+'\nreturn bindCourseProtocolTemplate')(AppError,isBoundariesSession,requireBoundariesAccess,resolveProtocolTemplate)
 let stored={course_run_id:protocolId,session_id:id,release_id:'',template_version:template.templateVersion},queries=[],transactions=0
 const db={query:async(sql,params)=>{
  queries.push(sql)
  if(sql.startsWith('set local')||sql.includes('pg_advisory_xact_lock'))return{rows:[]}
  if(sql.includes('from app_private.protocol_template_run_bindings')){
   assert.deepEqual(params,[actor.id,protocolId]);return {rows:stored?[stored]:[]}
  }
  if(sql.includes('from app_private.protocol_templates')){
   assert.equal(params[0],id);assert.equal(params[1],'')
   return {rows:[{payload:params[2]===template.templateVersion?template:newer}]}
  }
  assert.fail('unexpected entry SQL: '+sql)
 }}
 const transaction=async(_config,who,work)=>{assert.equal(who,actor);transactions++;return work(db)}
 const deps={isBoundariesSession,requireBoundariesAccess,readStandardModuleEntry,standardModuleEntryScope,resolveProtocolTemplate,bindCourseProtocolTemplate,
  lockCoachDraft:async()=>null,lockedCoachDraftValue:()=>null,readDirectThematicDecisionIds:async()=>[],standardModuleResumeDecision:async()=>assert.fail('not a saved draft'),transaction}
 const source=readFileSync(new URL('../lib/app/standard-module-live.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'').replace('export async function','async function')
 const prepare=new Function(...Object.keys(deps),source+'\nreturn prepareStandardModuleEntry')(...Object.values(deps))
 const entry=row=>prepare(JSON.stringify(row),config,actor)
 // The registry head is newer, but the exact immutable version was already
 // approved and pinned during S00. The normal relay must not reselect it.
 const selected=await entry(frame);assert.equal(selected.template.templateVersion,template.templateVersion)
 assert.ok(queries.some(sql=>sql.includes('protocol_template_run_bindings')))
 assert.ok(!queries.some(sql=>sql.includes('join app_private.protocol_template_heads')))
 await assert.rejects(entry({...frame,templateVersion:newer.templateVersion}),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
 stored=null
 await assert.rejects(entry(frame),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
 stored={course_run_id:protocolId,session_id:'another-session',release_id:'',template_version:template.templateVersion}
 await assert.rejects(entry(frame),{code:'PROTOCOL_TEMPLATE_BINDING_CONFLICT'})
 const before=transactions
 await assert.rejects(entry({...frame,recoveryProof:'not-signed'}))
 assert.equal(transactions,before,'invalid bearer cannot reach the database')
 assert.ok(!queries.some(sql=>/^(insert|update|delete)\b/i.test(sql)),'voice admission never creates or rewrites the pin')
})

// Drive the actual standardModuleLive descriptor, including an asynchronous
// S00 header read and late relay termination, without opening media or network.
test('standard relay receipts belong to one exact current owner, protocol, selection and attempt',async()=>{
 const marker='standardModuleLive={standardModuleVoiceAdmitted?'
 const from=host.indexOf(marker)+marker.length,to=host.indexOf(':null}',from)
 assert.ok(from>=marker.length&&to>from)
 const descriptor=host.slice(from,to)
 const build=new Function('bindings',`const {protocolOwnerRef,protocolIdRef,directRecoveryOrigin,standardRelayScopeRef,standardRelayAttemptRef,draftMountedRef,autoSaveQueueRef,personaId,conversationLang,selectedCourseId,sessionContract,restoredDraft,directRecovery,standardVoiceNotice,moduleVoiceNotice,setPlaybackNotice}=bindings;return (${descriptor})`)
 const setup=()=>{
   const calls=[],owner='owner-a',protocol='protocol-a',origin={protocolId:protocol},scope={personaId:'mira',locale:'ru',courseSessionId:'module_tarot_session_v1'}
   const bindings={protocolOwnerRef:{current:owner},protocolIdRef:{current:protocol},directRecoveryOrigin:{current:origin},standardRelayScopeRef:{current:scope},standardRelayAttemptRef:{current:null},draftMountedRef:{current:true},
     autoSaveQueueRef:{current:{flush:()=>calls.push('flush')}},personaId:scope.personaId,conversationLang:scope.locale,selectedCourseId:scope.courseSessionId,sessionContract:{scenarioVersion:'scenario',template:{templateVersion:'v1'}},restoredDraft:false,
     directRecovery:{current:{authorizedHeaders:async()=>({'X-HH-Coach-Session-ID':'session','X-HH-Coach-Recovery':'proof'})}},standardVoiceNotice:reason=>reason||'',moduleVoiceNotice:'unavailable',setPlaybackNotice:notice=>calls.push(notice)}
   return {bindings,calls,make:()=>build(bindings)}
 }
 const close={terminalVerified:false,reason:'connection'}
 for(const mutation of [
   s=>{s.protocolOwnerRef.current='owner-b'},
   s=>{s.protocolIdRef.current='protocol-b'},
   s=>{s.directRecoveryOrigin.current={protocolId:'protocol-a'}},
   s=>{s.draftMountedRef.current=false},
   s=>{s.standardRelayScopeRef.current=null},
   s=>{s.standardRelayScopeRef.current={...s.standardRelayScopeRef.current,personaId:'harry'}},
   s=>{s.standardRelayScopeRef.current={...s.standardRelayScopeRef.current,locale:'en'}},
   s=>{s.standardRelayScopeRef.current={...s.standardRelayScopeRef.current,courseSessionId:'module_new_year_dream_live_v1'}},
 ]){
   const {bindings,calls,make}=setup(),live=make()
   const entry=await live.prepare(new AbortController().signal);mutation(bindings)
   bindings.autoSaveQueueRef.current={flush:()=>calls.push('wrong-draft')}
   live.onClose(close,entry);assert.deepEqual(calls,[])
 }
 {const {calls,make}=setup(),live=make();const entry=await live.prepare(new AbortController().signal);live.onClose(close,entry);live.onClose(close,entry);assert.deepEqual(calls,['connection','flush'])}
 {const {calls,make}=setup(),old=make(),next=make();const oldEntry=await old.prepare(new AbortController().signal),nextEntry=await next.prepare(new AbortController().signal);old.onClose(close,oldEntry);assert.deepEqual(calls,[]);next.onClose({terminalVerified:true},nextEntry);assert.deepEqual(calls,['flush'])}
 {const {bindings,calls,make}=setup(),old=make(),next=make();let release;bindings.directRecovery.current.authorizedHeaders=()=>new Promise(resolve=>{release=resolve})
   const pending=old.prepare(new AbortController().signal);const headers={'X-HH-Coach-Session-ID':'session','X-HH-Coach-Recovery':'proof'};bindings.directRecovery.current.authorizedHeaders=async()=>headers;const nextEntry=await next.prepare(new AbortController().signal);release(headers)
   await assert.rejects(pending,/COACH_RECOVERY_REQUIRED/);old.onClose(close,{});assert.deepEqual(calls,[]);next.onClose({terminalVerified:true},nextEntry);assert.deepEqual(calls,['flush'])
 }
 {const {calls,make}=setup(),live=make();const old=await live.prepare(new AbortController().signal),next=await live.prepare(new AbortController().signal)
   live.onClose(close,old);assert.deepEqual(calls,[]);live.onClose({terminalVerified:true},next);assert.deepEqual(calls,['flush'])
 }
 {const {bindings,calls,make}=setup(),stale=make();bindings.protocolOwnerRef.current='owner-b';bindings.protocolIdRef.current='protocol-b';let reads=0
   bindings.directRecovery.current.authorizedHeaders=async()=>{reads++;return {}}
   await assert.rejects(stale.prepare(new AbortController().signal),/COACH_RECOVERY_REQUIRED/);assert.equal(reads,0);assert.deepEqual(calls,[])
 }
 const child=readFileSync(new URL('../components/my-coach-gemini-live.jsx',import.meta.url),'utf8')
 const start=child.indexOf('async function connectAcquaintanceRelay(r){')
 const end=child.indexOf('    r.clarityRelay=connectClarityBrowserRelay',start)
 assert.ok(start>=0&&end>start)
 // Execute the actual child relay setup through its real terminal callback.
 // Only local mocks: no provider, microphone or credentials.
 const {calls,make}=setup(),live=make(),r={nativeAcquaintance:live,abort:new AbortController()}
 let callbacks
 const connect=new Function('runtime','connectSmartStartRelay','finishCourseMedia','notify','t','document',child.slice(start,end)+'}\nreturn connectAcquaintanceRelay')(
   {current:r},options=>{callbacks=options;return {}},value=>{value.ended=true},()=>{},{connection:'connection'},{visibilityState:'visible'})
 await connect(r)
 assert.ok(callbacks?.entry)
 callbacks.onClosed({terminalVerified:true});assert.deepEqual(calls,['flush'])
 callbacks.onClosed({terminalVerified:true});assert.deepEqual(calls,['flush'])
})
