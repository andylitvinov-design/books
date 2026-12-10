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
 // Normal OAuth return retains the greeting; the explicit bound direct entry
 // skips presentation only, retaining account, course and fresh voice-consent gates.
 const choose=greeting.slice(greeting.indexOf(' function chooseSession('),greeting.indexOf(' function showTopics('))
 assert.match(choose,/if\(entryPending\|\|\(!greetingStarted&&!directCoaching\)\|\|chosen.current\|\|switching.current\|\|gate.busy\)return/)
 assert.match(choose,/if\(courseRunId&&!accountSaving\)return/)
 assert.match(choose,/if\(clarityDay&&id!==clarityCourseId\(clarityDay\)\)return/)
 assert.match(choose,/const entry=selectedEntry\|\|[\s\S]*?resolvePrimaryCoachEntry\([\s\S]*?if\(entry.kind==='resume'&&onResumeSession\)[\s\S]*?if\(courseRunId&&!entry.boundStart\)return[\s\S]*?onStart\?\.\(\{kind,courseSessionId:id/)
 assert.match(greeting,/function playGreeting\(\)\{\s*if\(switching.current\|\|chosen.current\)return\s+if\(!greetingFrame&&!expanded\)captureGreetingFrame\(\)\s+clearTimeout\(shortGreetingReveal.current\)/)
 assert.match(authorization,/if\(businessRunId\|\|courseRunId\|\|goalTopic\|\|clarityDay\|\|sessionProgram!=='clarity'\)return/)
 assert.match(authorization,/clarityCourseDay\(action.id\)\)router.replace\(clarityCoachHref/)
 assert.match(greeting,/const businessLesson=businessRunId\?businessDaybookCoachSession\(initialBusinessCourseId\):null/)
 assert.match(greeting,/launchIntent=coachGreetingIntent\(\{program:sessionProgram,goalTopic,businessLesson,clarityDay,courseRunId,restoredTopic:quickLanding\?null:restoredTopic,accountSaving,lookup:courseLookup\}\)/)
 assert.match(greeting,/data-coach-greeting-start disabled=\{primaryDisabled\} onClick=\{event=>choosePrimarySession\(nativeClarityEntry&&event\.nativeEvent\.isTrusted\)\}/)
 assert.match(greeting,/onEnd:\(\)=>\{if\(audioRun.current===generation\).*audio\?\.ended.*setPhase\('complete'\)/)
 assert.equal((greeting.match(/setPhase\('complete'\)/g)||[]).length,1)
 assert.match(greeting,/url.searchParams.set\('greetingProgram',id\)/)
 assert.match(greeting,/window.history.replaceState\(window.history.state,'',url.pathname\+url.search\+url.hash\)/)
 assert.doesNotMatch(gate,/signInAnonymously|SUPABASE_SERVICE_ROLE_KEY|localStorage/)
})
test('generic Talk and card controls pin the ordinary session, and My Plan keeps its course destination', () => {
 const catalog=read('components/my-coach-catalog.jsx'), gate=read('components/my-coach-express-start.jsx')
 assert.ok(catalog.includes('const startHref = introductoryCoachHref(selectedHref)'))
 assert.match(catalog, /className=\{heroStyles.talkButton\} href=\{startHref\}/)
 assert.match(catalog, /className=\{styles.primary\} href=\{startHref\}/)
 assert.match(catalog, /className=\{styles.cardButton\}\s+href=\{introductoryCoachHref\(withCourse\(coachSessionHref\(lang, persona.id,/)
 assert.match(catalog, /href=\{selectedHref\}><Leaf[^\n]+hw.plan/)
 assert.ok(gate.includes("href||introductoryCoachHref(coachSessionHref(lang,'mira'))"))
})

test('direct Express entry skips only presentation and preserves account, course and voice consent gates',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const predicate=greeting.match(/const directCoaching=(Boolean\([^\n]+\))/)?.[1]
 assert.ok(predicate,'read the actual bound-entry predicate')
 const direct=Function('scope','with(scope){return '+predicate+'}')
 const route={clarityDay:1,courseRunId:'run-1',goalTopic:null,businessRunId:null,initialBusinessCourseId:null,query:new URLSearchParams('entry=express-coaching')}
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
  const quiet=attempt()[0]
  assert.equal(quiet.accountId,'owner-1');assert.equal(quiet.courseRunId,'run-1')
  assert.equal(quiet.startVoice,false);assert.equal(quiet.liveConsent,false)
  assert.equal(attempt({}, {startVoice:true})[0].liveConsent,true)
  assert.equal(attempt({readyForLive:false}, {startVoice:true})[0].liveConsent,false)
  assert.equal(attempt({selectedTopic:'clarity_day_2'}, {startVoice:true})[0].liveConsent,false)
 }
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


test('owner quick choices retain the native wheel and the separate 15-question G1 scenario',async()=>{
 const {QUICK_LIFE_NATIVE_SESSION,QUICK_GOAL_SESSION,QUICK_COACHING_LABELS,quickGoalCoachingHref,isQuickGoalCoachingQuery}=await import('../lib/coaching/coach-quick-goal-entry.mjs')
 const {goalFirstStages,GOAL_FIRST_VERSION}=await import('../lib/coaching/goal-first-session.mjs')
 const {sessionBlueprint,thematicScenarioVersion}=await import('../lib/coaching/session-blueprint.mjs')
 const greeting=read('components/my-coach-greeting-gate.jsx')
 assert.equal(QUICK_LIFE_NATIVE_SESSION,'clarity_day_1')
 assert.equal(QUICK_GOAL_SESSION,'goal_result')
 assert.equal(thematicScenarioVersion(QUICK_GOAL_SESSION),GOAL_FIRST_VERSION)
 for(const locale of ['en','ru','es']){
  const stages=goalFirstStages(locale),blueprint=sessionBlueprint(QUICK_GOAL_SESSION,locale,{expanded:true})
  assert.equal(blueprint.version,GOAL_FIRST_VERSION)
  assert.equal(blueprint.durationSeconds,1200)
  assert.equal(stages.length,6)
  assert.equal(blueprint.checkpoints.length,15)
  assert.deepEqual(blueprint.checkpoints,stages.flatMap(stage=>stage.fields))
  assert.notEqual(QUICK_COACHING_LABELS[locale].goal,QUICK_COACHING_LABELS[locale].life)
  const query=new URL(quickGoalCoachingHref(locale,'merlin'),'https://holistichouse.vercel.app').searchParams
  assert.equal(isQuickGoalCoachingQuery(query),true)
  const predicate=greeting.match(/const directCoaching=(Boolean\([^\n]+\))/)?.[1]
  assert.ok(predicate)
  const direct=Function('scope','with(scope){return '+predicate+'}')
  const scope={clarityDay:null,courseRunId:null,goalTopic:{id:QUICK_GOAL_SESSION},businessRunId:null,initialBusinessCourseId:null,query,isQuickGoalCoachingQuery}
  assert.equal(direct(scope),true)
  assert.equal(direct({...scope,goalTopic:{id:'goal_v2_1'}}),false)
  assert.equal(direct({...scope,query:new URLSearchParams(query.toString()+'&clarityDay=1')}),false)
 }
 assert.match(greeting,/dreamsIntroHref\(lang,personaId\)/)
 assert.match(greeting,/data-coach-quick-diagnostics href=\{expressAnalysisHref\(lang,personaId\)\}/)
 assert.doesNotMatch(greeting,/data-coach-quick-life/)
 assert.match(greeting,/id:directGoalCoaching\?goalTopic.id:launchIntent.action/)
})
