import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('every AI coach hero and card uses the same intentional guest-only Google gate',()=>{
 const catalog=read('components/my-coach-catalog.jsx'),gate=read('components/my-coach-express-start.jsx'),greeting=read('components/my-coach-greeting-gate.jsx')
 assert.match(catalog,/<MyCoachExpressStart locale=\{lang\} href=\{startHref\} embedded/)
 assert.match(catalog,/<MyCoachExpressStart locale=\{lang\} className=\{heroStyles.talkButton\}/)
 assert.match(catalog,/<MyCoachExpressStart locale=\{lang\} className=\{styles.cardButton\}/)
 assert.match(gate,/continuation:'my-coach-action',kind:'coach-link'/)
 assert.match(gate,/<ReikiJoinDialog mode="coach"/)
 assert.match(greeting,/if\(!accountSaving\)\{topicDialog.current\?\.close\(\);void gate.begin\(\{id,locale:lang\}\);return\}/)
 const start=greeting.indexOf('onAuthorized:async action=>{')
 const callback=greeting.slice(start,greeting.indexOf('\n }})',start))
 const acquaintanceStart=callback.indexOf("   if(action.id===COACH_ACQUAINTANCE_ID)")
 const topicStart=callback.indexOf('   if(businessRunId||courseRunId||goalTopic')
 assert.ok(start>0&&acquaintanceStart>0&&topicStart>acquaintanceStart)
 const express=callback.slice(0,acquaintanceStart),acquaintance=callback.slice(acquaintanceStart,topicStart),authorization=callback.slice(topicStart)
 assert.match(express,/if\(action.id===expressActionId\)/)
 assert.match(express,/if\(!publicExpressCoach\|\|chosen.current\|\|switching.current\)return/)
 assert.match(express,/await onExpressStart\(\{personaId,locale:selectedLang,mode:'express_intro'\}\)/)
 assert.doesNotMatch(express,/onStart\?\.|chooseSession\(|setReadyTopic\(|setGreetingStarted\(true\)/)
 assert.match(acquaintance,/await appFetch\('bootstrap\?view=portrait'\)/)
 assert.match(acquaintance,/setAcquaintanceRequest\(\{owner:account.id,personaId\}\)/)
 assert.doesNotMatch(acquaintance,/onExpressStart|express-token|onStart\?\.|chooseSession\(|setReadyTopic\(/)
 assert.doesNotMatch(express,/setAcquaintanceRequest|my-coach\/acquaintance/)
 assert.doesNotMatch(authorization,/onExpressStart|express-token/)
 assert.match(read('app/[locale]/coaching/sessions/page.jsx'),/expressAvailable=\{Boolean\(approvedExpressProvider\)\}/)
 assert.match(authorization,/setReadyTopic\(action.id\)/)
 assert.doesNotMatch(authorization,/setPhase\(|onStart\?\.|chooseSession\(/)
 // OAuth restores the intended topic, not fabricated playback.
 // Explicit Basic Coaching OAuth return keeps the selected coach and direct
 // programme entry; existing account, course and fresh voice-consent gates remain.
 const choose=greeting.slice(greeting.indexOf(' function chooseSession('),greeting.indexOf(' function showTopics('))
 assert.match(choose,/if\(entryPending\|\|\(!greetingStarted&&!directCoaching&&!moduleTap&&!lifeTap&&!portraitLifeTap\)\|\|chosen.current\|\|switching.current\|\|gate.busy\)return/)
 assert.match(choose,/if\(courseRunId&&!accountSaving\)return/)
 assert.match(choose,/if\(clarityDay&&id!==clarityCourseId\(clarityDay\)\)return/)
 assert.match(choose,/const entry=selectedEntry\|\|[\s\S]*?resolvePrimaryCoachEntry\([\s\S]*?if\(entry.kind==='resume'&&onResumeSession\)[\s\S]*?if\(courseRunId&&!entry.boundStart\)return[\s\S]*?onStart\?\.\(\{kind,courseSessionId:id/)
 assert.match(greeting,/function playGreeting\(\)\{\s*if\(switching.current\|\|chosen.current\)return\s+if\(!greetingFrame&&!expanded\)captureGreetingFrame\(\)\s+clearTimeout\(shortGreetingReveal.current\)/)
 assert.match(authorization,/if\(businessRunId\|\|courseRunId\|\|goalTopic\|\|clarityDay\|\|sessionProgram!=='clarity'\)return/)
 assert.match(authorization,/if\(action.id==='clarity'\|\|clarityCourseDay\(action.id\)\)/)
 assert.match(authorization,/coachSessionHref\(action.locale\|\|lang,personaId\)/)
 assert.match(authorization,/params.set\('greetingProgram','clarity'\);params.set\('start','life-coaching'\)/)
 assert.match(authorization,/router.replace\(path\+'\?'\+params.toString\(\)\)/)
 assert.doesNotMatch(authorization,/router.replace\(clarityCoachHref/)
 assert.match(greeting,/const businessLesson=businessRunId\?businessDaybookCoachSession\(initialBusinessCourseId\):null/)
 assert.match(greeting,/launchIntent=coachGreetingIntent\(\{program:sessionProgram,goalTopic,businessLesson,clarityDay,courseRunId,restoredTopic:quickLanding\?null:restoredTopic,accountSaving,lookup:courseLookup\}\)/)
 assert.match(greeting,/data-coach-greeting-start disabled=\{primaryDisabled\} aria-describedby=\{modularScenario&&disclosedModuleId\?'hh-topic-direct-module-voice':undefined\} onClick=\{event=>\{if\(modularScenario\)\{if\(!event\.nativeEvent\.isTrusted\)return;[^\n]+choosePrimarySession\(true,true\);return\}choosePrimarySession\(nativeClarityEntry&&event\.nativeEvent\.isTrusted\)\}\}/)
 assert.match(greeting,/onEnd:\(\)=>\{if\(audioRun.current===generation\).*audio\?\.ended.*setPhase\('complete'\)/)
 assert.equal((greeting.match(/setPhase\('complete'\)/g)||[]).length,1)
 assert.match(greeting,/url.searchParams.set\('greetingProgram',id\)/)
 assert.match(greeting,/window.history.replaceState\(window.history.state,'',url.pathname\+url.search\+url.hash\)/)
 assert.doesNotMatch(gate,/signInAnonymously|SUPABASE_SERVICE_ROLE_KEY|localStorage/)
})
test('generic Talk, card controls and My Plan preserve the public presentation format and exact bound course destination', () => {
 const catalog=read('components/my-coach-catalog.jsx'), gate=read('components/my-coach-express-start.jsx')
 assert.ok(catalog.includes('const startHref = coachPresentationHref(introductoryCoachHref(selectedHref),presentationFormat)'))
 assert.match(catalog, /className=\{heroStyles.talkButton\} href=\{startHref\}/)
 assert.match(catalog, /className=\{styles.primary\} href=\{startHref\}/)
 assert.match(catalog, /className=\{styles.cardButton\}\s+href=\{coachPresentationHref\(introductoryCoachHref\(withCourse\(coachSessionHref\(lang, persona.id,/)
 assert.match(catalog, /href=\{coachPresentationHref\(selectedHref,presentationFormat\)\}><Leaf[^\n]+hw.plan/)
 assert.ok(gate.includes("href||introductoryCoachHref(coachSessionHref(lang,'mira'))"))
})

test('direct Express entry skips only presentation and preserves account, course and voice consent gates',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const predicate=greeting.match(/const directCoaching=(Boolean\([^\n]+\))/)?.[1]
 assert.ok(predicate,'read the actual bound-entry predicate')
 const direct=Function('scope','with(scope){return '+predicate+'}')
 const route={modularScenario:null,clarityDay:1,courseRunId:'run-1',goalTopic:null,businessRunId:null,initialBusinessCourseId:null,query:new URLSearchParams('entry=express-coaching')}
 assert.equal(direct(route),true)
 for(const blocked of [{clarityDay:null},{courseRunId:null},{goalTopic:{id:'topic'}},{businessRunId:'business-1'},{initialBusinessCourseId:'business_day_1'},{query:new URLSearchParams()}]){
  assert.equal(direct({...route,...blocked}),false)
 }
 const start=greeting.indexOf(' function chooseSession(')
 const source=greeting.slice(start,greeting.indexOf(' function choosePrimarySession(',start))
 assert.ok(source.startsWith(' function chooseSession('))
 const choose=Function('scope','id','options','entry','with(scope){'+source+';chooseSession(id,options,entry)}')
 for(const lang of ['ru','en','es']){
  function attempt(overrides={},options={},entry={kind:'new',boundStart:true},id='clarity_day_1'){
   const calls=[]
   const scope={...route,lang,entryPending:false,greetingStarted:false,directCoaching:true,chosen:{current:false},switching:{current:false},gate:{busy:false,begin:()=>calls.push('authorize')},
    businessDaybookCoachSession:()=>null,accountSaving:true,clarityCourseId:day=>'clarity_day_'+day,clarityCourseDay:value=>value==='clarity_day_1'?1:0,
    INTRODUCTORY_COACH_SESSION_ID:'introductory',nativeOwnerPending:false,nativeClarityEntry:false,courseLookup:{status:'ready'},card:{progress:{session:1,complete:false}},
    setPrimaryNotice:()=>{},gateError:'unavailable',topicDialog:{current:null},audioRun:{current:0},detachAudio:{current:()=>{}},player:{current:null},
    accountId:'owner-1',personaId:'mira',readyForLive:true,selectedTopic:'clarity_day_1',onStart:payload=>calls.push(payload),...overrides}
   choose(scope,id,options,entry)
   return calls
  }
  for(const blocked of [{entryPending:true},{directCoaching:false},{chosen:{current:true}},{switching:{current:true}},{gate:{busy:true}},{accountSaving:false},{courseLookup:{status:'loading'}},{card:{progress:{session:1,complete:true}}}]){
   assert.deepEqual(attempt(blocked),[])
  }
  assert.deepEqual(attempt({}, {}, {kind:'new',boundStart:false}),[])
  assert.deepEqual(attempt({}, {}, {kind:'new',boundStart:true},'clarity_day_2'),[])
  const moduleId='module_fixture_program_first_v2'
  const moduleScope={clarityDay:null,courseRunId:null,selectedTopic:moduleId,directCoaching:false,standardScenarioTopic:id=>id===moduleId?{id}:null}
  const select=(extra={},options={autoEnterModule:true})=>attempt({...moduleScope,...extra},options,{kind:'new'},moduleId)
  assert.deepEqual(select({},{}),[])
  assert.deepEqual(select({standardScenarioTopic:()=>null}),[])
  assert.deepEqual(select({entryPending:true}),[])
  assert.deepEqual(select({accountSaving:false}),['authorize'])
  assert.deepEqual(select({courseRunId:'other'}),[])
  const opened=[]
  const withOtherDraft={savedSessions:[{courseSessionId:'introductory'}],resumeControl:true,
   setResumePickerOpen:value=>opened.push(value),setAudioActive:()=>{},setPhase:()=>{},onStart:()=> 'pending'}
  select(withOtherDraft)
  assert.deepEqual(opened,[],'pending confirmation owns input even if another lesson was saved')
  attempt({...moduleScope,...withOtherDraft},{autoEnterModule:true},{kind:'choose'},moduleId)
  assert.deepEqual(opened,[true],'an explicit draft chooser remains available')
  const moduleStart=select()[0]
  assert.equal(moduleStart.courseSessionId,moduleId)
  assert.equal(moduleStart.autoEnterModule,true)
  assert.equal(moduleStart.startVoice,false)
  assert.equal(moduleStart.liveConsent,false)
  // The portrait exception requires the actual fresh prepared Life entry,
  // not a URL, another format, or an unauthenticated consent flag.
  const lifeEntry={kind:'new'}
  const lifeScope={clarityDay:null,courseRunId:null,directCoaching:false,quickLanding:true,primaryDisabled:false,quickEntry:{id:'life-coaching'},mainEntry:lifeEntry}
  const life=(extra={},options={portraitLife:true,startVoice:true},entry=lifeEntry)=>attempt({...lifeScope,...extra},options,entry)
  const live=life()[0]
  assert.equal(live.courseSessionId,'clarity_day_1')
  assert.equal(live.startVoice,true)
  assert.equal(live.liveConsent,true)
  for(const blocked of [{accountSaving:false},{readyForLive:false},{primaryDisabled:true},{quickLanding:false},{quickEntry:{id:'express-relax'}},{selectedTopic:'clarity_day_2'},{mainEntry:{kind:'resume'}},{entryPending:true},{gate:{busy:true}},{chosen:{current:true}},{switching:{current:true}}])assert.deepEqual(life(blocked),[])
  assert.deepEqual(life({}, {portraitLife:true,startVoice:false}),[])
  assert.deepEqual(life({}, {portraitLife:true,startVoice:true},{kind:'new'}),[])
  const quiet=attempt()[0]
  assert.equal(quiet.accountId,'owner-1');assert.equal(quiet.courseRunId,'run-1')
  assert.equal(quiet.startVoice,false);assert.equal(quiet.liveConsent,false)
  assert.equal(attempt({}, {startVoice:true})[0].liveConsent,true)
  assert.equal(attempt({readyForLive:false}, {startVoice:true})[0].liveConsent,false)
  assert.equal(attempt({selectedTopic:'clarity_day_2'}, {startVoice:true})[0].liveConsent,false)
 }
})

test('a saved-session dialog cannot keep the recovery panel inert',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx'),live=read('components/my-coach-live-dialogue.jsx')
 assert.match(live,/<MyCoachGreetingGate [^>]*entryRecoveryVisible=\{entryRecoveryVisible\}/)
 const condition=greeting.match(/\{(resumePickerOpen[^{}]+)&&<dialog ref=\{resumePanel\}/)?.[1]
 assert.ok(condition)
 const mounted=Function('resumePickerOpen','entryRecoveryVisible','resumeControl','return '+condition)
 assert.equal(mounted(true,false,true),true)
 assert.equal(mounted(true,true,true),false)
 assert.equal(mounted(true,false,false),false)
 assert.ok(greeting.includes('if(entryRecoveryVisible){setResumePickerOpen(false);return}'))
})

test('coach auth reuses verified status and Google PKCE, and returns to the exact first-party source',()=>{
 const hook=read('components/use-google-page-action.js'),api=read('app/api/app/[...path]/route.js')
 assert.match(hook,/check='auth\/status'/)
 assert.match(hook,/failure\?\.status!==401\|\|resumed/)
 assert.match(hook,/provider:'google',returnPath/)
 assert.match(api,/joined === 'auth\/status' && method === 'GET'[\s\S]*?await auth\.verified\(\)/)
 assert.match(api,/safePageAuthReturnPath\(returnPath,continueTo,locale\)/)
 assert.match(api,/const destination = pageReturn \? origin\+pageReturn/)
 assert.match(api,/const account=await createAppRepository\(config\)\.ensureAccount\(actor\)/)
})

test('cancel and failure retain legacy guest routes and remove the new page resume marker',()=>{
 const api=read('app/api/app/[...path]/route.js')
 assert.match(api,/const failedPracticeDestination = continueTo === 'practice-preview'/)
 assert.equal((api.match(/if\(pageReturn\) url\.searchParams\.delete\('hh_resume'\)/g)||[]).length,2)
 assert.equal((api.match(/new URL\(failedPracticeDestination\)/g)||[]).length,2)
})
