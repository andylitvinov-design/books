import {FRESH_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
import {ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_VERSION,ANTI_STRESS_MINI_SECONDS,ANTI_STRESS_SESSION_SECONDS} from '../lib/coaching/anti-stress-course.mjs'
import {CLARITY_COURSE_SECONDS} from '../lib/coaching/clarity-course.mjs'
import {nativeMiniScenarioSupported} from '../lib/coaching/express-relax-protocol-identity.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getCoachCourseLaunch,coachCourseLaunchHref,normalizeLaunchCoach,courseLaunchNeighbor,courseLaunchPresentation} from '../lib/coach-course-launch.mjs'
import {coachGreetingIntent,projectCourseSession,resolveSavedCoachSession,validBoundClarityStart,projectClarityCard,resolvePrimaryCoachEntry,projectPrimarySessionProgress} from '../lib/coach-course-session-progress.mjs'
import {courseCoachChoice,verifyCourseCoachChoice} from '../lib/app/coach-course-choice.mjs'
import {isUnifiedMobileDockAppPath,unifiedMobileDockActive} from '../lib/unified-mobile-dock.mjs'
import {greetingSwipeDirection,greetingFeedSwipeDirection,greetingFeedWheelDirection,greetingCoachNeighbor,greetingPortraitNeighbor} from '../lib/coaching/coach-greeting-swipe.mjs'
import {coachPresentationHref,coachPresentationFormat,coachProfileHref,coachPresentationFormatForSource,resolveCoachPresentationFormat} from '../lib/coaching/coach-profile-navigation.mjs'
import {STANDARD_SCENARIO_GROUP,STANDARD_PROGRAM_GROUPS} from '../lib/coaching/standard-scenario-public.mjs'
import {safePageAuthReturnPath,pageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
import {PUBLIC_COACH_RAIL_IDS} from '../lib/coaching/persona-registry-public.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
test('legacy program links remain available and business resolves to the eight-session goal course',()=>{
 for(const lang of ['en','ru','es'])for(const [program,count] of [['clarity',3],['business',8],['love',8],['health',8]]){
  const data=getCoachCourseLaunch(lang,program)
  assert.equal(data.course.count,count);assert.equal(data.course.rows.length,count)
  assert.equal(data.course.available,program==='clarity')
  assert.ok(data.copy.meet&&data.copy.details&&data.intro)
  assert.deepEqual(JSON.parse(JSON.stringify(data)),data)
  const path=coachCourseLaunchHref(lang,program)
  assert.equal(path,'/'+lang+'/my-coach/programs/'+(program==='business'?'goal':program))
  assert.equal(isUnifiedMobileDockAppPath(path),true);assert.equal(unifiedMobileDockActive(path),'coach')
  assert.equal(coachCourseLaunchHref(lang,program,'genie'),path+'?coach=genie')
 }
 assert.equal(getCoachCourseLaunch('en','unknown'),null)
 assert.equal(coachCourseLaunchHref('en','https://outside.example'),null)
 assert.equal(normalizeLaunchCoach(['genie']), 'mira')
 assert.equal(normalizeLaunchCoach('genie'),'genie')
})
test('selection is short-lived, account-scoped if known, and cannot grant access or reset progress',()=>{
 const owner='12345678-1234-4234-8234-123456789012',other='12345678-1234-4234-8234-123456789013',now=10000
 const v=courseCoachChoice('clarity','merlin',owner,now)
 assert.equal(verifyCourseCoachChoice(v,'clarity',owner,now+1),'merlin')
 assert.equal(verifyCourseCoachChoice(v,'clarity',other,now+1),null)
 assert.equal(verifyCourseCoachChoice(v,'clarity',owner,now+900000),null)
 assert.equal(verifyCourseCoachChoice(v,'goal',owner,now+1),null)
 assert.equal(courseCoachChoice('business','mira',owner,now),null)
 assert.equal(courseCoachChoice('clarity','invalid',owner,now),null)
 assert.equal(verifyCourseCoachChoice(courseCoachChoice('clarity','genie',null,now),'clarity',owner,now+1),'genie')
 assert.equal(verifyCourseCoachChoice({...v,expires:Infinity},'clarity',owner,now+1),null)
})
test('course entry, selector, details below rail and private Daybook handoff are wired',()=>{
 const landing=read('components/my-coach-catalog.jsx')
 const comparison=read('components/my-coach-program-comparison.jsx')
 const page=read('app/[locale]/my-coach/programs/[program]/page.jsx')
 const view=read('components/my-coach-course-launch.jsx')
 const start=read('components/app/clarity-program.jsx')
 const dashboard=read('components/app/coaching-course-dashboard.jsx')
 // The approved full mobile reference puts two real course links below the
 // portrait and above the coach rail; the top row only selects a direction.
 assert.match(landing,/data-my-coach-landing-mode=\{mode\} aria-pressed=\{courseDirection === mode\}/)
 assert.match(landing,/landingCourseGroups\[courseDirection\]\.map/)
 assert.match(landing,/data-my-coach-course-link=\{id\}/)
 assert.match(landing,/featuredOptions\.find\(course=>course\.id===id\)/)
 assert.match(landing,/const href=catalogCourseHref\(p,selected\.id\)/)
 assert.match(landing,/if\(!href\)return <span[^>]*data-my-coach-course-unavailable=\{id\} aria-disabled="true"/)
 assert.match(landing,/data-my-coach-course-link=\{id\} href=\{href\}/)
 const hero=landing.indexOf('data-my-coach-hero='), links=landing.indexOf('data-my-coach-course-link'), rail=landing.indexOf('data-my-coach-rail role=')
 assert.ok(hero>=0&&hero<links&&links<rail,'Course cards remain below the portrait and before the coach rail')
 assert.doesNotMatch(landing,/data-my-coach-free-course/)
 assert.match(comparison,/coachCourseLaunchHref\(lang,p\.id,coach\)/)
 assert.match(page,/normalizeLaunchCoach\(query\?\.coach\)/)
 assert.match(view,/data-my-coach-hero=\{selected\.id\}/)
 assert.match(view,/data-course-coach-choice=\{id\}/)
 assert.match(view,/course\.available&&course\.id==='clarity'/)
 assert.match(view,/coachCourseEntryHref\(lang,course.id,selected.id\)/)
 assert.match(view,/<CoachSessionDocumentLink href=\{startHref\} data-course-greeting-start/)
 assert.match(view,/data-course-greeting-start data-course-selected-coach=\{selected\.id\}/)
 assert.doesNotMatch(view,/<ClarityStartLink/)
 const greeting=read('components/my-coach-greeting-gate.jsx')
 assert.match(greeting,/query\?\.get\('greetingProgram'\)/)
 assert.match(greeting,/<ClarityStartLink locale=\{lang\} coachId=\{personaId\}/)
 const shared=read('components/course-landing.jsx')
 assert.match(view,/beforeProgram=showCoach\?/)
 assert.match(view,/id="course-coach-rail"/)
 assert.match(view,/beforeProgram=\{beforeProgram\}/)
 assert.ok(shared.indexOf('{beforeProgram}')<shared.indexOf('data-course-session-details'))
 assert.match(start,/stageCoachCourseChoice\(program,coachId,boot\.account\.id\)/)
 assert.match(start,/continuation:programContinuation\(program\)/)
 assert.match(dashboard,/consumeCoachCourseChoice\(program,accountId\)/)
 assert.match(dashboard,/sessionAvailable=program==='goal'/)
 assert.doesNotMatch(view,/startSession\(|live-token|paymentUrl|checkout/)
})

test('session indicator follows only the trusted cumulative logical clock and never the selected coach',()=>{
 const row=(day,elapsedMs,status)=>({day,elapsedMs,remainingMs:1200000-elapsedMs,status})
 const clock=(currentDay,days)=>({currentDay,complete:currentDay===null,days})
 const blank=day=>row(day,0,'not_started')
 assert.deepEqual(projectCourseSession(null),{session:1,percent:0,complete:false})
 assert.equal(projectCourseSession(undefined),null)
 assert.deepEqual(projectCourseSession(clock(1,[row(1,816000,'paused'),blank(2),blank(3)])),{session:1,percent:68,complete:false})
 assert.deepEqual(projectCourseSession(clock(2,[row(1,1200000,'time_limit'),row(2,360000,'active'),blank(3)])),{session:2,percent:30,complete:false})
 assert.deepEqual(projectCourseSession(clock(null,[1,2,3].map(d=>row(d,1200000,'time_limit')))),{session:3,percent:100,complete:true})
 assert.equal(projectCourseSession(clock(1,[row(1,1199999,'active'),blank(2),blank(3)])).percent,99)
 assert.equal(projectCourseSession(clock(1,[blank(1),row(2,360000,'active'),blank(3)])),null)
 assert.equal(projectCourseSession(clock(2,[blank(1),blank(2),blank(3)])),null)
 assert.equal(projectCourseSession(clock(1,[blank(1),blank(2),{...blank(3),remainingMs:1}])),null)
})
test('compact course hero and accessible full coach directory do not start or reset sessions',()=>{
 const view=read('components/my-coach-course-launch.jsx'),directory=read('components/my-coach-course-directory.jsx')
 const css=read('components/my-coach-course-launch.module.css'),route=read('app/api/coaching/intro/[locale]/[coach]/route.js')
 assert.ok(view.indexOf('data-course-all-coaches')<view.indexOf('data-my-coach-hero'))
 assert.match(view,/<SessionProgressRing progress=\{progress\} lang=\{lang\}/)
 assert.match(view,/appFetch\('clarity-course\/clock',undefined,'GET',\{accountId:boot.account.id/)
 assert.doesNotMatch(view,/data-course-rail-expanded|setInterval|localStorage/)
 assert.match(css,/\.sessionRing\{position:absolute;[^}]*top:12px;right:12px;width:64px/)
 assert.match(directory,/d\.showModal\(\)/)
 assert.match(directory,/PUBLIC_COACH_RAIL_IDS\.map\(getCoachPersona\)/)
 assert.match(directory,/p\.related\.includes\(topic\)/)
 assert.match(directory,/onChoose\(p\.id\)/)
 assert.match(directory,/new Audio\(path\+'&archive=1'\)/)
 assert.ok(route.indexOf('if(archiveOnly)throw new AppError')<route.indexOf('const voiceName='))
 assert.doesNotMatch(directory,/getUserMedia|startSession\(|sessionStorage|localStorage/)
})

test('archive-only query accepts bounded module versions; identity is independently required by the route',()=>{
 const route=read('app/api/coaching/intro/[locale]/[coach]/route.js')
 const match=route.match(/if\s*\(\s*archiveOnly\s*\)\s*\{\s*if\s*\(\s*!\s*\/(.+?)\/\s*\.test\s*\(\s*url\.search\s*\)/)
 assert.ok(match,'The archive-only branch validates the complete raw query')
 const re=new RegExp(match[1])
 for(const v of [2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,99,100,9999]){
  for(const query of ['?v='+v+'&archive=1','?archive=1&v='+v])assert.equal(re.test(query),true,query)
 }
 for(const bad of ['v=4&archive=1','?v=1&archive=1','?archive=1&v=10000','?archive=1&v=01','?v=4&archive=2',
  '?v=4&archive=1&archive=1','?archive=1&v=4&v=4','?v=4&archive=1&text=hello','?v=4',
  '?%61rchive=1&v=4','?archive=%31&v=4','?archive=1&v=%34','?v=15&archive=1&text=hello','?v=15&archive=1&archive=1','?v=16&archive=1&text=hello','?archive=1&v=16&v=16','?v=16&archive=1&archive=1'])assert.equal(re.test(bad),false,bad)
})

test('My Daybook is a plain localized peer navigation link to the protected free course, not a start action',()=>{
 const view=read('components/my-coach-course-launch.jsx'),css=read('components/my-coach-course-launch.module.css')
 const labels={en:'My Daybook',ru:'Мой дневник',es:'Mi diario'}
 for(const [lang,label] of Object.entries(labels))assert.equal(getCoachCourseLaunch(lang,'clarity').copy.daybook,label)
 const nav=view.split('data-course-nav>')[1].split('</div>')[0]
 assert.match(nav,/course\.available&&course\.id==='clarity'&&<Link href=\{programDaybookPath\(lang,course\.id\)\}/)
 assert.match(nav,/className=\{styles\.back\} data-course-daybook prefetch=\{false\}>\{copy\.daybook\}<ArrowRight size=\{19\}/)
 assert.equal((nav.match(/className=\{styles\.back\}/g)||[]).length,2)
 assert.doesNotMatch(nav,/ClarityStartLink|onClick|<button/)
 assert.match(view,/navigation=\{navigation\}/)
 const shared=read('components/course-landing.jsx')
 assert.ok(shared.indexOf('{navigation?')<shared.indexOf('<h1>{title}</h1>'))
 assert.match(css,/\.courseNav\{display:flex;align-items:center;justify-content:space-between;/)
})

test('greeting course metadata is real and course selection wraps without changing coach',()=>{
 for(const lang of ['en','ru','es']){
  const p=courseLaunchPresentation(lang,getCoachCourseLaunch(lang,'clarity').course)
  assert.equal(p.bonus,({en:'18 Daybook practices',ru:'Практик в дневнике: 18',es:'18 prácticas en el diario'})[lang])
  assert.match(p.duration,/3.*20/)
  assert.equal(courseLaunchPresentation(lang,getCoachCourseLaunch(lang,'business').course).bonus,null)
 }
 assert.equal(courseLaunchPresentation('ru',getCoachCourseLaunch('ru','clarity').course).title,'Basic Coaching')
 assert.equal(courseLaunchNeighbor('clarity',-1),'acquaintance')
 assert.equal(courseLaunchNeighbor('clarity',1),'goal')
 assert.equal(courseLaunchNeighbor('self-discovery',1),'express-relax')
 assert.equal(courseLaunchNeighbor('express-relax',1),'acquaintance')
})

test('old personal review ribbon is excluded from program launch and greeting routes in all locales',()=>{
 const source=read('components/sitewide-review-ribbon.tsx')
 const policy=source.split('const isDistractionSensitivePage = (pathname: string) =>')[1].split('export function SitewideAntistressBanner')[0]
 const rules=[...policy.matchAll(/(\/\^.*?\/)\.test\(pathname\)/g)].map(m=>new RegExp(m[1].slice(1,-1)))
 for(const lang of ['en','ru','es']){
  for(const suffix of ['my-coach/programs','my-coach/programs/clarity','my-coach/programs/business','my-coach/programs/love','my-coach/programs/health','coaching/sessions']){
   assert.ok(rules.some(rule=>rule.test('/'+lang+'/'+suffix)),lang+'/'+suffix)
  }
 }
})

test('exact course-run CTA restores only its verified matching saved session',()=>{
 const item={id:'saved',courseSessionId:'day1',courseRunId:'runA',personaId:'genie'}
 const input={accountSaving:true,ready:true,topic:'day1',personaId:'mira',courseRunId:'runA',items:[item,{...item,id:'other',courseRunId:'runB'}]}
 assert.equal(resolveSavedCoachSession(input).kind,'choose')
 assert.deepEqual(resolveSavedCoachSession({...input,canResume:()=>true}),{kind:'resume',item})
 assert.equal(resolveSavedCoachSession({...input,courseRunId:'missing'}).kind,'choose')
 assert.equal(resolveSavedCoachSession({...input,accountSaving:false}).kind,'lookup')
 assert.equal(resolveSavedCoachSession({...input,cursor:{next:'x'}}).kind,'choose')
 assert.equal(resolveSavedCoachSession({...input,error:true}).kind,'lookup')
 assert.equal(resolveSavedCoachSession({...input,courseRunId:null,items:[]}).kind,'new')
 assert.equal(resolveSavedCoachSession({...input,courseRunId:null,canResume:()=>true}).kind,'choose')
 const gate=read('components/my-coach-greeting-gate.jsx')
 assert.doesNotMatch(gate,/window\.confirm/)
 assert.match(gate,/onResumeSession\(entry.item\)/)
 assert.ok(gate.indexOf('if(courseRunId&&!entry.boundStart)return',gate.indexOf('function chooseSession'))<gate.indexOf('onStart?.({kind,courseSessionId:id'))
})
test('saved session entry never restarts on unknown, partial or ambiguous history',()=>{
 const item={id:'saved',courseSessionId:'intro',personaId:'genie',durationSeconds:420}
 const input={accountSaving:true,ready:true,topic:'intro',personaId:'genie',items:[item]}
 assert.deepEqual(resolveSavedCoachSession(input),{kind:'resume',item})
 assert.equal(resolveSavedCoachSession({...input,personaId:'mira'}).kind,'choose')
 assert.equal(resolveSavedCoachSession({...input,cursor:{next:'x'}}).kind,'choose')
 assert.equal(resolveSavedCoachSession({...input,items:[item,{...item,id:'other'}]}).kind,'choose')
 for(const patch of [{ready:false},{busy:true},{error:true}])assert.equal(resolveSavedCoachSession({...input,...patch}).kind,'lookup')
 assert.equal(resolveSavedCoachSession({...input,items:[]}).kind,'new')
 assert.equal(resolveSavedCoachSession({...input,accountSaving:false,ready:false}).kind,'new')
 const gate=read('components/my-coach-greeting-gate.jsx')
 assert.doesNotMatch(gate,/window\.confirm/)
 assert.match(gate,/onResumeSession\(entry.item\)/)
 assert.ok(gate.indexOf("if(entry.kind!=='new')")<gate.indexOf('onStart?.({kind,courseSessionId:id'))
})


test('only exact owner-verified untouched bound day can start without a saved draft',()=>{
 const run='00000000-0000-4000-8000-000000000091',protocolId='00000000-0000-4000-8000-000000000092'
 const boundStart={courseRunId:run,day:2,protocolId}
 const input={accountSaving:true,ready:true,topic:'clarity_day_2',courseRunId:run,personaId:'mira',items:[],boundStart}
 assert.equal(validBoundClarityStart(boundStart,run,input.topic),true)
 assert.deepEqual(resolveSavedCoachSession(input),{kind:'new',boundStart})
 for(const patch of [{boundStart:null},{boundStart:{...boundStart,day:3}},{boundStart:{...boundStart,protocolId:run}},{courseRunId:protocolId},{topic:'clarity_day_1'},{items:[{courseSessionId:'clarity_day_3',courseRunId:run}]}]){
  assert.equal(resolveSavedCoachSession({...input,...patch}).kind,'choose')
 }
 for(const patch of [{ready:false},{busy:true},{error:true},{accountSaving:false}]){
  assert.equal(resolveSavedCoachSession({...input,...patch}).kind,'lookup')
 }
 assert.equal(resolveSavedCoachSession({...input,cursor:{next:'x'}}).kind,'choose')
 const item={id:protocolId,courseSessionId:input.topic,courseRunId:run,personaId:'mira'}
 assert.deepEqual(resolveSavedCoachSession({...input,items:[item]}),{kind:'resume',item})
 const panel=read('components/my-coach-live-dialogue.jsx'),gate=read('components/my-coach-greeting-gate.jsx')
 assert.match(panel,/validBoundClarityStart\(result.boundStart,courseRunId,clarityCourseId\(clarityDay\)\)/)
 assert.match(panel,/validBoundClarityStart\(resumeList.boundStart,courseRunId,id\)/)
 assert.match(gate,/if\(courseRunId&&!entry.boundStart\)return/)
 const catalog=read('components/app/clarity-run-catalog.jsx')
 assert.match(catalog,/day.status==='not_started'&&day.elapsedMs===0&&run.currentDay===day.day&&<Link[^>]*data-clarity-start-bound-day/)
})

test('the introductory start never turns an unrelated draft into the selected course',()=>{
 const topic='introductory',item={id:'old',courseSessionId:topic,personaId:'caesar',privateHandoff:true}
 const input={accountSaving:true,ready:true,topic,personaId:'merlin',items:[item],canResume:()=>true}
 for(const drafts of [[item],[{...item,personaId:'merlin'}],[{...item,courseRunId:'previous-run'}]]){
  assert.deepEqual(resolvePrimaryCoachEntry({...input,items:drafts,freshIntroduction:true}),{kind:'new'})
 }
 assert.equal(resolvePrimaryCoachEntry(input).kind,'choose')
 assert.deepEqual(resolveSavedCoachSession(input),{kind:'resume',item}) // Explicit archive handoff remains possible.
 const mine={...item,activeCoachId:'merlin'}
 assert.deepEqual(resolvePrimaryCoachEntry({...input,items:[mine]}),{kind:'resume',item:mine})
 assert.equal(resolvePrimaryCoachEntry({...input,items:[mine,{...mine,id:'older'}]}).kind,'choose')
 assert.equal(resolvePrimaryCoachEntry({...input,items:[mine],cursor:{before:'page'}}).kind,'choose')
 assert.equal(resolvePrimaryCoachEntry({...input,ready:false}).kind,'lookup')
 const gate=read('components/my-coach-greeting-gate.jsx')
 const action=gate.split('function choosePrimarySession(startVoice=false,fromStandardDialog=false){')[1].split('function showTopics')[0]
 assert.match(action,/chooseSession\(selectedTopic,\{startVoice\},mainEntry\)/)
 assert.match(gate,/if\(entry.kind==='resume'&&onResumeSession\)\{void onResumeSession\(entry.item\);return\}/)
 assert.match(gate,/data-coach-greeting-start disabled=\{primaryDisabled\} aria-describedby=\{modularScenario&&disclosedModuleId\?'hh-topic-direct-module-voice':undefined\} onClick=\{event=>\{if\(modularScenario\)\{if\(!event\.nativeEvent\.isTrusted\)return;[^\n]+choosePrimarySession\(true,true\);return\}choosePrimarySession\(nativeClarityEntry&&event\.nativeEvent\.isTrusted\)\}\}/)
 assert.match(gate,/freshIntroduction:id===INTRODUCTORY_COACH_SESSION_ID/)
 assert.match(gate,/options\?\.privateProfile\?\{kind:'new'\}/)
 assert.match(gate,/Start introductory session/)
 assert.match(gate,/displayProgress&&<CourseProgress progress=\{displayProgress\}/)
 assert.match(gate,/clarity-course\/runs/)
 assert.doesNotMatch(gate,/appFetch\('clarity-course\/clock'/)
})
test('card reads actual minutes from exact independent enrollment',()=>{
 const id='00000000-0000-4000-8000-000000000091'
 const days=[1,2,3].map((day,i)=>({day,protocolId:'00000000-0000-4000-8000-00000000009'+(i+2),elapsedMs:day===1?420000:0,remainingMs:day===1?780000:1200000,status:day===1?'paused':'not_started'}))
 const run={id,ordinal:1,access:'free',status:'in_progress',totalElapsedMs:420000,currentDay:1,days}
 const card=projectClarityCard({runs:[run],hasMore:false})
 assert.deepEqual(card,{runId:id,protocolId:days[0].protocolId,progress:{session:1,percent:35,complete:false}})
 assert.deepEqual(projectClarityCard({run},id),card)
 assert.equal(projectClarityCard({run},days[0].protocolId),null)
 assert.equal(projectClarityCard({runs:[],hasMore:true}),null)
 assert.equal(projectClarityCard({runs:[],hasMore:false}).progress.percent,0)
 const draft={id:days[0].protocolId,courseSessionId:'clarity_day_1',courseRunId:id,personaId:'alex'}
 const input={accountSaving:true,ready:true,topic:'clarity_day_1',personaId:'alex',items:[draft]}
 assert.deepEqual(resolvePrimaryCoachEntry(input,card),{kind:'resume',item:draft})
 assert.deepEqual(resolvePrimaryCoachEntry({...input,items:[{...draft,courseRunId:'different'}]},card),{kind:'route',day:1,runId:id})
})

test('unbound sessions show their own elapsed seconds and messages without assuming a time target',()=>{
 const item={courseSessionId:'intro',durationSeconds:420}
 assert.deepEqual(projectPrimarySessionProgress(null,{kind:'resume',item},'intro'),{elapsedSeconds:420,turnCount:null})
 for(const seconds of [0,4,11,420,1201,null]){
  assert.deepEqual(projectPrimarySessionProgress(null,{kind:'resume',item:{...item,durationSeconds:seconds,turnCount:3}},'intro'),
   {turnCount:3,elapsedSeconds:seconds})
 }
 const unrelatedCard={runId:'different',protocolId:'another-protocol',progress:{session:1,percent:0,complete:false}}
 assert.deepEqual(projectPrimarySessionProgress(unrelatedCard,{kind:'resume',item},'intro'),{elapsedSeconds:420,turnCount:null})
 const old={courseSessionId:'clarity_day_1',courseRunId:'old',id:'old-day',clarityTime:{elapsedSeconds:600,remainingSeconds:600}}
 assert.equal(projectPrimarySessionProgress(unrelatedCard,{kind:'resume',item:old},'clarity_day_1').percent,50)
 assert.deepEqual(projectPrimarySessionProgress(null,{kind:'resume',item:{...old,courseRunId:null}},'clarity_day_1'),{elapsedSeconds:600,turnCount:null})
 for(const entry of [{kind:'resume',item:{...item,durationSeconds:null}},{kind:'new'},{kind:'lookup'}]){
  assert.equal(projectPrimarySessionProgress(null,entry,'intro'),null)
 }
 assert.equal(projectPrimarySessionProgress(null,{kind:'resume',item},'another'),null)
 assert.equal(projectPrimarySessionProgress(null,{kind:'resume',item:{courseSessionId:'clarity_day_2',durationSeconds:600}},'clarity_day_2'),null)
})
test('a missing course card cannot resume a bound draft by topic or substitute the current day for a selected day',()=>{
 const draft={id:'day-two',courseSessionId:'clarity_day_2',courseRunId:'run-a',personaId:'merlin'}
 const card={runId:'run-a',protocolId:draft.id,progress:{session:2,complete:false}}
 const input={accountSaving:true,ready:true,topic:draft.courseSessionId,personaId:'merlin',items:[draft]}
 assert.deepEqual(resolvePrimaryCoachEntry(input,null),{kind:'choose'})
 const empty=projectClarityCard({runs:[],hasMore:false})
 const legacy={id:'legacy',courseSessionId:'clarity_day_1',personaId:'merlin'}
 assert.deepEqual(resolvePrimaryCoachEntry({...input,topic:legacy.courseSessionId,items:[legacy]},empty),{kind:'new'})
 assert.equal(resolvePrimaryCoachEntry({...input,topic:'clarity_day_1'},card).kind,'new')
 const gate=read('components/my-coach-greeting-gate.jsx')
 assert.match(gate,/const deadline=window.setTimeout\(\(\)=>\{[^}]*request.abort\(\)/)
 assert.match(gate,/finally\{window.clearTimeout\(deadline\)\}/)
})

test('default Clarity resolves only from its authenticated run card and keeps explicit session kinds separate',()=>{
 const noRuns=projectClarityCard({runs:[],hasMore:false})
 const base={program:'clarity',accountSaving:true,lookup:{status:'ready',card:noRuns}}
 const expected=(topic,entryKind='course')=>({kind:'session',topic,entryKind})
 assert.deepEqual(coachGreetingIntent(base),expected('clarity_day_1'))
 assert.deepEqual(coachGreetingIntent({...base,restoredTopic:'clarity_day_3'}),expected('clarity_day_1'))
 const card={runId:'current-run',progress:{session:2,complete:false}}
 const active={...base,lookup:{status:'ready',card}}
 assert.deepEqual(coachGreetingIntent({...active,restoredTopic:'clarity_day_1'}),expected('clarity_day_2'))
 assert.deepEqual(coachGreetingIntent({...active,restoredTopic:'goal_result'}),expected('clarity_day_2'))
 assert.deepEqual(coachGreetingIntent({...base,clarityDay:2}),expected('clarity_day_2'))
 assert.deepEqual(coachGreetingIntent({...active,clarityDay:3,courseRunId:'other-run'}),{kind:'lookup',status:'error'})
 for(const status of ['loading','error','unavailable']){
  assert.deepEqual(coachGreetingIntent({...base,lookup:{status,card:null}}),{kind:'lookup',status})
 }
 assert.deepEqual(coachGreetingIntent({...active,lookup:{status:'ready',card:{...card,progress:{session:3,complete:true}}}}),{kind:'completed',runId:'current-run'})
 assert.deepEqual(coachGreetingIntent({...base,accountSaving:false}),{kind:'authorize',action:'clarity'})
 assert.deepEqual(coachGreetingIntent({...base,program:'goal',goalTopic:{id:'goal_result'}}),expected('goal_result'))
 assert.deepEqual(coachGreetingIntent({...base,restoredTopic:'introductory'}),expected('introductory','free-method'))
 assert.equal(coachGreetingIntent({...base,program:'acquaintance'}).entryKind,'acquaintance')
 assert.deepEqual(coachGreetingIntent({...base,program:'anti-stress'}),{kind:'program'})
})




// #6027 executes the actual Mini handler with isolated host/DOM boundaries.
// No browser permission, provider, private storage or synthetic relay is invoked.
function greetingRelaxFixture(overrides={}){
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const start=greeting.indexOf(' function showMiniUnavailable(){')
 const end=greeting.indexOf(' function openAcquaintance(',start)
 assert.ok(start>0&&end>start)
 const actual=greeting.slice(start,end)
 const events=[],calls=[]
 const preview={open:false,scrollIntoView:()=>events.push('scroll'),
  querySelector:selector=>selector==='summary'?{focus:()=>events.push('focus')}:null}
 const scope={
  greetingStarted:true,expressIntent:null,entryPending:false,gate:{busy:false},chosen:{current:false},switching:{current:false},
  nativeOwner:false,nativeOwnerPending:false,nativeMiniScenarioSupported,FRESH_EXPRESS_SCENARIO_RELEASE,openNativeVoice:()=>false,
  accountId:'owner-a',personaId:'samir',lang:'ru',relaxRequest:{current:null},miniPreview:{current:preview},
  actions:{miniUnavailable:'Mini voice is unavailable'},setRelaxBusy:value=>events.push(['busy',value]),
  setPrimaryNotice:value=>events.push(['notice',value]),audioRun:{current:0},
  detachAudio:{current:()=>events.push('detach')},player:{current:{cancel:()=>events.push('cancel')}},
  setAudioActive:value=>events.push(['audio',value]),setPhase:value=>events.push(['phase',value]),
  ANTI_STRESS_MINI_SESSION_ID,ANTI_STRESS_MINI_VERSION,ANTI_STRESS_MINI_SECONDS,
  onRelaxStart:intent=>{calls.push(intent);return 'unavailable'},...overrides,
 }
 const open=Function(...Object.keys(scope),actual+'\nreturn openRelax')(...Object.values(scope))
 return {open,scope,preview,events,calls}
}
test('portrait Talk starts the selected Express Relax coach without Play or a landing redirect',async()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const start=greeting.indexOf(' function startQuickFormat(')
 const end=greeting.indexOf(' const quickCourseChooser=',start)
 assert.ok(start>0&&end>start)
 const actual=greeting.slice(start,end)
 for(const lang of ['ru','en','es'])for(const personaId of ['mira','max','harry','alex','sofia','merlin','genie','caesar']){
  const requests=[]
  const fixture=greetingRelaxFixture({lang,personaId,greetingStarted:false,nativeOwner:true,
   openNativeVoice:(...args)=>{requests.push(args);return true}})
  const scope={quickEntry:{id:'express-relax'},quickSession:null,
   quickHref:'/'+lang+'/coaching/sessions?coach='+personaId+'&expressRelax='+personaId,
   entryPending:false,gate:{busy:false},chosen:{current:false},switching:{current:false},
   openRelax:fixture.open,selectModule:()=>assert.fail('wrong scenario'),router:{push:()=>assert.fail('Talk must not navigate to a landing')}}
  const run=(overrides={},trusted=true)=>{
   const state={...scope,...overrides}
   return Function(...Object.keys(state),actual+'\nreturn startQuickFormat')(...Object.values(state))(trusted)
  }
  run()
  if(nativeMiniScenarioSupported(personaId,lang,FRESH_EXPRESS_SCENARIO_RELEASE))assert.deepEqual(requests,[['anti-stress',ANTI_STRESS_MINI_SESSION_ID,true]])
  else{
   assert.deepEqual(requests,[])
   assert.ok(fixture.events.some(event=>event[0]==='notice'&&event[1]==='Mini voice is unavailable'))
  }
  assert.deepEqual(fixture.calls,[])
  requests.length=0
  for(const blocked of [{entryPending:true},{gate:{busy:true}},{chosen:{current:true}},{switching:{current:true}}])run(blocked)
  run({},false)
  assert.deepEqual(requests,[])
  const auth=[]
  const guest=greetingRelaxFixture({lang,personaId,accountId:null,greetingStarted:false,
   gate:{busy:false,begin:action=>auth.push(action)},openNativeVoice:()=>assert.fail('voice before sign-in')})
  await guest.open(true,true)
  assert.deepEqual(auth,[{id:ANTI_STRESS_MINI_SESSION_ID,locale:lang}])
  const fallback=greetingRelaxFixture({lang,personaId,greetingStarted:false})
  await fallback.open(true,true)
  assert.equal(fallback.calls.length,1)
  assert.equal(fallback.calls[0].personaId,personaId)
  assert.equal(fallback.calls[0].locale,lang)
  assert.equal(fallback.calls[0].startVoice,true)
 }
 assert.match(greeting,/const quickActionLabel=\(\{ru:'Чат',en:'Chat',es:'Chat'\}\)\[lang\]/)
 assert.match(greeting,/<span>\{guidedSelected\?guidedActionLabel:writtenIntake\?'Escribir':quickEntry\?\.id==='express-relax'&&nativeOwner\?\(\{ru:'Чат голосом',en:'Voice chat',es:'Chat de voz'\}\)\[lang\]:quickActionLabel\}<\/span>/)
 // The default opens the Smart Start voice session screen; no other service is launched.
 let opened=0
 const scope={quickEntry:{id:'smart-start'},quickHref:'/ru/coaching/sessions?coach=mira&coachFormat=smart-start',entryPending:false,gate:{busy:false},chosen:{current:false},switching:{current:false},openSmartStart:(...args)=>{assert.deepEqual(args,[true]);opened++},openRelax:()=>assert.fail('Smart Start must not launch Relax'),selectModule:()=>assert.fail('Smart Start must not launch a module'),router:{push:()=>assert.fail('Smart Start must not navigate before confirmation')}}
 const run=Function(...Object.keys(scope),actual+'\nreturn startQuickFormat')(...Object.values(scope))
 run(false);assert.equal(opened,0);run(true);assert.equal(opened,1)
 const guided='/ru/my-coach/programs/new-year-dream-session?coach=mira',navigations=[]
 const guidedScope={...scope,quickEntry:{id:'new-year-dream-session',execution:'local-authored-guidance'},quickHref:guided,quickVoiceModule:null,guidedSelected:true,router:{push:href=>navigations.push(href)},openSmartStart:()=>assert.fail('guided is independent')}
 const click=(overrides={},trusted=true)=>{const values={...guidedScope,...overrides};return Function(...Object.keys(values),actual+'\nreturn startQuickFormat')(...Object.values(values))(trusted)}
 click({},false);click({quickHref:null});click({entryPending:true});assert.deepEqual(navigations,[])
 click();assert.deepEqual(navigations,[guided])
})
test('Mini action cannot bypass Play, pending entry, another action or a coach switch',async()=>{
 for(const blocked of [
  {greetingStarted:false},{entryPending:true},{gate:{busy:true}},
  {chosen:{current:true}},{switching:{current:true}},
 ]){
  const fixture=greetingRelaxFixture(blocked)
  await fixture.open(true)
  assert.deepEqual(fixture.calls,[])
  assert.deepEqual(fixture.events,[])
  assert.equal(fixture.preview.open,false)
 }
})
test('guest Relax uses the same sign-in and onboarding gate without offering voice consent',async()=>{
 for(const lang of ['ru','en','es'])for(const direct of [false,true]){
  const actions=[]
  const fixture=greetingRelaxFixture({lang,accountId:null,expressIntent:direct?{}:null,greetingStarted:!direct,
   gate:{busy:false,begin:action=>actions.push(action)},openNativeVoice:()=>assert.fail('voice before sign-in')})
  await fixture.open(true)
  assert.deepEqual(fixture.calls,[])
  assert.deepEqual(fixture.events,[])
  assert.deepEqual(actions,[{id:ANTI_STRESS_MINI_SESSION_ID,locale:lang}])
 }
})
test('Mini waits for owner status and prefers the native voice panel without contacting the private host',async()=>{
 const pending=greetingRelaxFixture({nativeOwnerPending:true})
 await pending.open(true)
 assert.deepEqual(pending.calls,[]);assert.equal(pending.preview.open,false)
 const requests=[],native=greetingRelaxFixture({nativeOwner:true,personaId:'mira',openNativeVoice:(program,topic)=>{requests.push({program,topic});return true}})
 await native.open(true)
 assert.deepEqual(requests,[{program:'anti-stress',topic:ANTI_STRESS_MINI_SESSION_ID}])
 assert.deepEqual(native.calls,[]);assert.equal(native.preview.open,false)
 for(const [personaId,lang] of [['mira','es'],['unknown','ru']]){
  const unavailable=greetingRelaxFixture({nativeOwner:true,personaId,lang,openNativeVoice:()=>assert.fail('unreleased Mini must not open')})
  await unavailable.open(true)
  assert.deepEqual(unavailable.calls,[])
  assert.ok(unavailable.events.some(event=>event[0]==='notice'&&event[1]==='Mini voice is unavailable'))
  assert.equal(unavailable.scope.chosen.current,false)
 }
})
test('Mini passes the authored 180-second Therapy scope and explains an unavailable private host',async()=>{
 const fixture=greetingRelaxFixture()
 await fixture.open(true)
 assert.deepEqual(fixture.calls,[{
  kind:'anti-stress-mini',courseSessionId:ANTI_STRESS_MINI_SESSION_ID,scenarioVersion:ANTI_STRESS_MINI_VERSION,
  programType:'therapy',durationSeconds:ANTI_STRESS_MINI_SECONDS,
  accountId:'owner-a',personaId:'samir',locale:'ru',startVoice:true,
 }])
 assert.equal(ANTI_STRESS_MINI_SECONDS,180)
 assert.equal(fixture.preview.open,false)
 assert.ok(fixture.events.some(event=>Array.isArray(event)&&event[0]==='notice'&&event[1]==='Mini voice is unavailable'))
 assert.ok(!fixture.events.includes('scroll')&&!fixture.events.includes('focus'))
 assert.equal(fixture.scope.chosen.current,false)
 assert.equal(fixture.scope.player.current,null)
 assert.equal(fixture.scope.relaxRequest.current,null)
 assert.deepEqual(fixture.events.filter(event=>Array.isArray(event)&&event[0]==='busy'),[['busy',true],['busy',false]])
})
test('Mini duplicate taps share one in-flight host admission and never convert pending S00 to voice',async()=>{
 for(const result of ['pending',true]){
  let finish;const calls=[]
  const fixture=greetingRelaxFixture({onRelaxStart:intent=>{calls.push(intent);return new Promise(resolve=>{finish=resolve})}})
  const first=fixture.open(true)
  await fixture.open(true)
  assert.equal(calls.length,1)
  assert.equal(fixture.scope.chosen.current,true)
  finish(result);await first
  assert.equal(fixture.preview.open,false)
  assert.equal(fixture.scope.chosen.current,result===true)
  assert.equal(fixture.scope.relaxRequest.current,null)
  assert.deepEqual(fixture.events.filter(event=>Array.isArray(event)&&event[0]==='notice'),[['notice','']])
 }
})
test('absent, denied or failed Mini admission leaves a concise status, no outline or captured voice',async()=>{
 for(const callback of [undefined,()=>false,()=>{throw Error('UNAVAILABLE')}]){
  const fixture=greetingRelaxFixture({onRelaxStart:callback})
  await fixture.open()
  assert.equal(fixture.preview.open,false)
  assert.ok(fixture.events.some(event=>Array.isArray(event)&&event[0]==='notice'&&event[1]==='Mini voice is unavailable'))
  assert.ok(!fixture.events.includes('scroll')&&!fixture.events.includes('focus'))
  assert.equal(fixture.scope.chosen.current,false)
  assert.equal(fixture.scope.relaxRequest.current,null)
 }
 const fixture=greetingRelaxFixture()
 await fixture.open()
 assert.equal(fixture.calls[0].startVoice,false)
})
test('a late Mini result cannot reopen an outline or alter a new owner after request invalidation',async()=>{
 for(const rejected of [false,true]){
  let resolve,reject
  const fixture=greetingRelaxFixture({onRelaxStart:()=>new Promise((yes,no)=>{resolve=yes;reject=no})})
  const pending=fixture.open(true)
  fixture.scope.relaxRequest.current=null
  fixture.scope.chosen.current=false
  const before=fixture.events.slice()
  if(rejected)reject(Error('OLD_OWNER'));else resolve('unavailable')
  await pending
  assert.deepEqual(fixture.events,before)
  assert.equal(fixture.preview.open,false)
  assert.equal(fixture.scope.chosen.current,false)
 }
})
test('approved compact quick landing and legacy bound-session actions preserve distinct portrait entries',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const quick=greeting.indexOf('{quickLanding&&<div className={styles.approvedQuickActions}')
 const visible=greeting.indexOf(`{!expressIntent&&!quickLanding&&<div className={styles.entryChoices} data-coach-greeting-main-actions data-greeting-actions-visible={greetingStarted?'true':'false'} aria-hidden={!greetingStarted} inert={!greetingStarted}>`)
 assert.ok(quick>0&&visible>quick)
 const approved=greeting.slice(quick,visible)
 const miniPosition=approved.indexOf('data-coach-greeting-relax'),goal=approved.indexOf('data-coach-quick-goal'),proRelax=approved.indexOf('data-coach-quick-pro-relax'),dreams=approved.indexOf('data-coach-quick-pro-dreams')
 assert.ok(miniPosition>0&&goal>miniPosition&&proRelax>goal&&dreams>proRelax)
 assert.match(approved,/Express Relax<\/strong><small>\{expressRelaxCatalogIds\(lang\)\.length\} × \{expressRelaxCatalogDurationSeconds\(lang\)\/60\} /)
 assert.match(approved,/<strong>\{BASIC_COACHING_TITLE\}<\/strong><small>20 min/)
 assert.match(approved,/coachCourseLaunchHref\(lang,'advanced-anti-stress',personaId\)/)
 assert.match(approved,/coachCourseLaunchHref\(lang,'dreams-coaching',personaId\)/)
 assert.match(approved,/Pro: Relax Program<\/strong><small>8 sessions/)
 assert.match(approved,/Pro: Dreams Coaching<\/strong><small>6 sessions/)
 assert.match(greeting,/\{!quickLanding&&<><div className=\{styles.tiles\}/)
 assert.doesNotMatch(approved,/expressAnalysisHref|\/coaching\/intake/)
 assert.doesNotMatch(approved,/href=\{coachCourseEntryHref\(lang,'clarity',personaId\)\}/)
 assert.match(approved,/<button type="button"[^>]*data-coach-quick-goal[^>]*onClick=\{event=>choosePrimarySession\(event.nativeEvent.isTrusted\)\}/)
 assert.match(greeting,/restoredTopic:quickLanding\?null:restoredTopic/)
 assert.match(greeting,/router.push\(lifeEntry\|\|quickLanding\?href\+'&entry=express-coaching':href\)/)
 assert.match(greeting,/\{directCoaching\?<section data-coach-direct-coaching>/)
 assert.match(greeting,/\(!greetingStarted&&!directCoaching\)/)
 assert.match(approved,/id="hh-quick-course-voice">\{liveNotice\}/)
 assert.match(approved,/aria-hidden=\{!greetingStarted\} inert=\{!greetingStarted\}/)
 assert.match(greeting,/const catalogIntroEntry=query\?\.get\('greetingProgram'\)==='clarity'&&query\?\.get\('greetingTopic'\)===INTRODUCTORY_COACH_SESSION_ID/)
 assert.match(greeting,/const quickLanding=!expressIntent&&!goalTopic&&!clarityDay&&!courseRunId&&!businessRunId&&!initialBusinessCourseId&&!archiveResumeTopic&&program==='clarity'&&\(!query\?\.has\('greetingProgram'\)\|\|catalogIntroEntry\)/)
 const chat=greeting.indexOf('data-coach-greeting-acquaintance',visible)
 const relax=greeting.indexOf('data-coach-greeting-relax',visible)
 const main=greeting.indexOf('data-coach-greeting-live-start',visible)
 const stack=greeting.indexOf('data-coach-greeting-quick-stack',visible)
 assert.ok(visible>0&&stack>visible&&chat>stack&&relax>chat&&main>relax)
 assert.doesNotMatch(greeting,/data-coach-greeting-secondary-practice/)
 assert.match(greeting,/relax:'Релакс-чат',start:'Коучинг сессия'/)
 assert.match(greeting,/<small>\{sessionMinutes!==null\?durationLabel:primaryLabel\}<\/small>/)
 const style=read('components/my-coach-greeting-gate.module.css')
 assert.match(style,/\.entryChoices\{display:grid;grid-template-columns:minmax\(0,1fr\)/)
 assert.doesNotMatch(style,/\.entryChoices \.mainAction\{grid-column:1\/-1/)
 assert.match(style,/\.quickStack\{display:grid;grid-template-rows:repeat\(2,minmax\(44px,1fr\)\);gap:7px/)
 assert.match(style,/\.approvedQuickActions\{display:grid;gap:7px/)
 const quickHeight=style.match(/\.approvedQuickButton\{[^}]*min-height:(\d+)px/)
 assert.ok(quickHeight&&Number(quickHeight[1])>=44,'quick-offer touch target must be at least 44 CSS pixels')
 assert.match(greeting,/data-coach-greeting-action-seconds=\{COACH_ACQUAINTANCE_TARGET_SECONDS\}/)
 assert.match(greeting,/data-coach-greeting-action-mode="therapy"/)
 assert.match(greeting,/liveConsent:options\?\.startVoice===true&&readyForLive&&id===selectedTopic/)
 assert.match(greeting,/onClick=\{event=>choosePrimarySession\(event.nativeEvent.isTrusted\)\}/)
 const acquaintance=greeting.slice(greeting.indexOf(' function launchAcquaintance('),greeting.indexOf(' function showMiniUnavailable('))
 assert.match(acquaintance,/coachCourseEntryHref\(lang,'acquaintance',personaId\)/)
 assert.doesNotMatch(acquaintance,/liveConsent:|express-token|express_intro|acquaintance=start/)
 const mini=greeting.slice(greeting.indexOf(' function showMiniUnavailable('),greeting.indexOf(' function openAcquaintance('))
 assert.doesNotMatch(mini,/getUserMedia|AudioContext|appFetch|fetch\(|onStart\?\.|ANTI_STRESS_SESSION_SECONDS|free-live/)
 const duration=greeting.slice(greeting.indexOf(' const sessionSeconds='),greeting.indexOf(' const publicExpressCoach='))
 assert.ok(duration.startsWith(' const sessionSeconds=')&&duration.includes('const durationLabel='))
 const project=Function('businessLesson','businessDaybookCoachBlueprint','freshIntroduction','sessionProgram',
  'CLARITY_COURSE_SECONDS','ANTI_STRESS_SESSION_SECONDS','mainEntry','selectedTopic','clarityCourseDay','actions','clockText','primaryLabel','lang','modularScenario','standardScenarioDurationSeconds',
  duration+'\nreturn {sessionSeconds,remainingSeconds}')
 const run=(overrides={})=>project(overrides.businessLesson??null,()=>({durationSeconds:1200}),
  overrides.freshIntroduction??false,overrides.program??'clarity',CLARITY_COURSE_SECONDS,ANTI_STRESS_SESSION_SECONDS,
  overrides.entry??{kind:'new'},'clarity_day_1',id=>id==='clarity_day_1'?1:0,{minutes:String,remaining:String},String,'selected session','en',overrides.modularScenario??null,id=>id==='module_new_year_dream_live_v2'?900:1200)
 assert.deepEqual(run(),{sessionSeconds:1200,remainingSeconds:null})
 assert.equal(run({program:'anti-stress'}).sessionSeconds,900)
 assert.equal(run({program:'goal'}).sessionSeconds,null)
 assert.deepEqual(run({program:'goal',modularScenario:{id:'fixture-standard'}}),{sessionSeconds:1200,remainingSeconds:null})
 assert.equal(run({program:'goal',freshIntroduction:true,modularScenario:{id:'fixture-standard'}}).sessionSeconds,1200)
 assert.equal(run({program:'goal',modularScenario:{id:'module_new_year_dream_live_v2'}}).sessionSeconds,900)
 assert.equal(run({businessLesson:{id:'business_step_1'}}).sessionSeconds,1200)
 assert.equal(run({freshIntroduction:true}).sessionSeconds,null)
 const entry={kind:'resume',item:{courseSessionId:'clarity_day_1',courseRunId:'bound-run',
  clarityTime:{elapsedSeconds:300,remainingSeconds:900}}}
 assert.equal(run({entry}).remainingSeconds,900)
 for(const item of [
  {...entry.item,courseSessionId:'clarity_day_2'},
  {...entry.item,courseRunId:null},
  {...entry.item,clarityTime:{elapsedSeconds:300,remainingSeconds:901}},
  {...entry.item,clarityTime:{elapsedSeconds:-1,remainingSeconds:1201}},
 ]){
  assert.equal(run({entry:{kind:'resume',item}}).remainingSeconds,null)
 }
})


test('switching coach portraits preserves public presentation and explicit course scope',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const source=greeting.slice(greeting.indexOf(' function switchCoach('),greeting.indexOf(' function beginSwipe('))
 assert.ok(source.startsWith(' function switchCoach('))
 const run=Function('scope','direction','with(scope){'+source+';switchCoach(direction)}')
 const ref=current=>({current})
 const base={
  URL,canSwitch:true,chosen:ref(false),switching:ref(false),gate:{busy:false},categoryDialog:ref(null),practice:{mode:'coach',category:null},PUBLIC_COACH_RAIL_IDS:['merlin','mira'],
  personaId:'merlin',lang:'ru',greetingCoachNeighbor:(_ids,_id,direction)=>direction===1?'mira':'alex',
  coachSessionHref:(lang,id)=>'/'+lang+'/coaching/sessions?coach='+id,
  clarityCoachHref:(href,day,run)=>href+(day?'&clarityDay='+day:'')+(run?'&courseRunId='+run:''),
  clarityDay:null,courseRunId:null,goalTopic:null,businessLesson:null,businessRunId:null,
  touchOrigin:ref(null),shortGreetingReveal:ref(null),clearTimeout:()=>{},audioRun:ref(0),
  detachAudio:ref(()=>{}),player:ref(null),setGreetingStarted:()=>{},setPhase:()=>{},setError:()=>{},setAudioActive:()=>{},
  goalCoachHref:(href,id)=>href+'&goalCourse='+id,coachFeedProfileHref,isCoachFeedOrigin,coachPresentationHref,
  expressIntent:null,FRESH_EXPRESS_SCENARIO_RELEASE,expressRelaxCompletion:id=>id==='mira'?{current:{}}:null,selectedPresentationFormat:null,
  window:{location:{origin:'https://example.test',pathname:'/ru/coaching/sessions',search:'?coach=merlin',hash:''}},
  portraitFeed:false,program:'clarity',restoredTopic:null,INTRODUCTORY_COACH_SESSION_ID:'introductory',clarityCourseDay:topic=>topic==='clarity_day_2'?2:null,
 }
 const scenarios=[
  [{quickLanding:true,catalogIntroEntry:false},{}],
  [{quickLanding:true,catalogIntroEntry:false,selectedPresentationFormat:'advanced-anti-stress'},{coachFormat:'advanced-anti-stress'}],
  [{quickLanding:true,catalogIntroEntry:true,selectedPresentationFormat:'dreams-coaching'},{greetingProgram:'clarity',greetingTopic:'introductory',coachFormat:'dreams-coaching'}],
  [{quickLanding:true,catalogIntroEntry:true,restoredTopic:'introductory'},{greetingProgram:'clarity',greetingTopic:'introductory'}],
  [{quickLanding:false,catalogIntroEntry:false},{greetingProgram:'clarity'}],
  [{quickLanding:false,catalogIntroEntry:false,restoredTopic:'clarity_day_2'},{greetingProgram:'clarity',greetingTopic:'clarity_day_2'}],
  [{quickLanding:false,catalogIntroEntry:false,program:'anti-stress'},{greetingProgram:'anti-stress'}],
  [{quickLanding:false,catalogIntroEntry:false,clarityDay:2,courseRunId:'saved-run'},{clarityDay:'2',courseRunId:'saved-run',greetingProgram:'clarity'}],
  [{quickLanding:false,catalogIntroEntry:false,goalTopic:{id:'goal_v2_1'}},{goalCourse:'goal_v2_1'}],
  [{quickLanding:false,catalogIntroEntry:false,businessLesson:{id:'business_1'},businessRunId:'business-run'},{businessCourse:'business_1',businessRunId:'business-run'}],
 ]
 for(const lang of ['ru','en','es'])for(const direction of [-1,1])for(const fromFeed of [false,true])for(const [overrides,expected] of scenarios){
  const pushes=[]
  const location={origin:'https://example.test',pathname:'/'+lang+'/coaching/sessions',search:'?coach=merlin',hash:fromFeed?'#coach-feed':''}
  run({...base,lang,window:{location},switching:ref(false),...overrides,router:{push:href=>pushes.push(href)}},direction)
  assert.equal(pushes.length,1)
  const url=new URL(pushes[0],'https://example.test')
  assert.equal(url.pathname,'/'+lang+'/coaching/sessions')
  assert.deepEqual(Object.fromEntries(url.searchParams),{coach:direction===1?'mira':'alex',...expected})
  assert.equal(url.hash,fromFeed&&overrides.quickLanding?'#coach-feed':'','Feed origin survives only unbound presentation switching')
 }
})

test('greeting portrait leaves identity and action row unobstructed without dropping consent or allowance',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const name=greeting.indexOf('<div className={styles.coachName}>')
 const quick=greeting.indexOf('{quickLanding&&<div className={styles.approvedQuickActions}',name)
 const legacy=greeting.indexOf('{!expressIntent&&!quickLanding&&',quick)
 const stack=greeting.indexOf('<div className={styles.quickStack}',legacy)
 const main=greeting.indexOf('data-coach-greeting-live-start',stack)
 const nativeNotice=greeting.indexOf('id="hh-greeting-native-voice"',main)
 const privateNotice=greeting.indexOf('id="hh-greeting-course-voice"',main)
 const fieldsetEnd=greeting.indexOf('</fieldset>',main)
 const allowance=greeting.indexOf('data-coach-greeting-allowance-below',fieldsetEnd)
 assert.ok(name>=0&&quick>name&&legacy>quick&&stack>legacy&&main>stack&&nativeNotice>main&&privateNotice>nativeNotice&&fieldsetEnd>privateNotice&&allowance>fieldsetEnd)
 assert.doesNotMatch(greeting.slice(name,quick),/CoachingDailyAllowance|entryVoiceNotice|nativeVoiceStartNotice/)
 assert.match(greeting.slice(name,quick),/data-coach-profile-chat[^>]*aria-describedby=\{smartStartSelected&&smartStartVoiceAllowed\?'hh-profile-smart-start-voice':!smartStartSelected&&!separateEntry&&nativeOwner\?'hh-profile-live-voice-notice'/)
 assert.match(greeting.slice(quick,legacy),/id="hh-profile-live-voice-notice"[\s\S]*?nativeVoiceStartNotice\(lang,personaId\)/)
 const approved=greeting.slice(quick,legacy)
 assert.doesNotMatch(greeting,/type="checkbox"|smartStartConsentKey/)
 assert.doesNotMatch(greeting.slice(name,quick),/hh-smart-start-entry-notice/)
 assert.doesNotMatch(approved,/hh-smart-start-entry-notice|portraitNotice/)
 const smartGuide=read('components/my-coach-smart-guide.jsx')
 assert.doesNotMatch(smartGuide,/portraitNotice:/)
 assert.match(smartGuide,/!speaking&&<p id=\{notice\} className=\{styles\.callVoiceDisclosure\}>\{w\.voiceNotice\}<\/p>/)
 const disclosure=approved.indexOf('data-coach-quick-voice-notice')
 assert.ok(disclosure>approved.indexOf('data-coach-quick-goal'))
 assert.match(approved,/aria-describedby=\{nativeOwner\?'hh-quick-native-voice':undefined\} onClick=\{event=>void openRelax\(event.nativeEvent.isTrusted\)\}/)
 assert.match(approved,/id="hh-quick-native-voice" data-coach-quick-voice-notice>\{nativeVoiceStartNotice\(lang,personaId\)\}/)
 assert.doesNotMatch(approved,/setQuickVoiceConsent|Agree and start|data-coach-quick-voice-consent/)
 assert.match(greeting.slice(main,fieldsetEnd),/<details className=\{styles.entryVoiceNotice\} id="hh-greeting-native-voice">[\s\S]*?<summary>[\s\S]*?nativeVoiceStartNotice\(lang,personaId\)/)
 assert.match(greeting.slice(main,fieldsetEnd),/<details className=\{styles.entryVoiceNotice\} id="hh-greeting-course-voice">[\s\S]*?<summary>[\s\S]*?\{liveNotice\}/)
 assert.equal((greeting.match(/<CoachingDailyAllowance /g)||[]).length,1)
 assert.match(greeting.slice(allowance),/<CoachingDailyAllowance value=\{allowance\}/)
 assert.match(greeting.slice(stack,main),/aria-describedby=\{nativeOwner\?'hh-greeting-native-voice'/)
})


test('Express course entry bypasses only the greeting playback, not eligibility or action locks',async()=>{
 const intents=[]
 const expressIntent={position:1,current:{id:'express_relax_mira'}}
 const ready=greetingRelaxFixture({greetingStarted:false,expressIntent,nativeOwner:true,personaId:'mira',openNativeVoice:(program,topic,start)=>{intents.push({program,topic,start});return true}})
 await ready.open(true)
 assert.deepEqual(intents,[{program:'anti-stress',topic:ANTI_STRESS_MINI_SESSION_ID,start:true}]);assert.deepEqual(ready.calls,[])
 for(const blocked of [{entryPending:true},{gate:{busy:true}},{chosen:{current:true}},{switching:{current:true}}]){
  const fixture=greetingRelaxFixture({greetingStarted:false,expressIntent,...blocked,openNativeVoice:()=>{throw Error('unexpected voice launch')}})
  await fixture.open(true);assert.deepEqual(fixture.calls,[]);assert.deepEqual(fixture.events,[])
 }
 const greeting=read('components/my-coach-greeting-gate.jsx')
 assert.match(greeting,/aria-describedby=\{nativeOwner\?'hh-express-relax-voice':undefined\}/)
 assert.ok(greeting.indexOf('id="hh-express-relax-voice"')>greeting.indexOf('</fieldset>'))
 assert.match(greeting,/id="hh-express-relax-voice">[\s\S]*?nativeVoiceStartNotice\(lang,personaId\)/)
})

test('all My Coach launch modes render one shared Express visual system while preserving launch boundaries',()=>{
 const source=read('components/my-coach-course-launch.jsx'),shared=read('components/course-landing.jsx')
 assert.match(source,/return <CourseLanding lang=\{lang\} id=\{course.id\}/)
 assert.match(source,/startHref=\{selfGuided\?startHref:canOpen\?'#meet-course-coach':null\}/)
 assert.match(source,/const canOpen=Boolean\(startHref\|\|paidOffer\)/)
 assert.match(shared,/\{rows.length>0&&<section/)
 assert.match(shared,/\{count&&<div data-course-count=\{count\}>/)
 assert.match(shared,/\{minutes&&<div data-course-minutes=\{minutes\}>/)
 assert.match(shared,/startHref&&!preview/)
 assert.match(shared,/row.href&&!preview/)
 assert.match(source,/course.id==='clarity'\?CLARITY_COURSE_SECONDS\/60/)
 assert.match(source,/GOAL_V2_GROUP\.sessions\.map/)
 assert.match(source,/goalV2Blueprint\(row.id,lang\)/)
 assert.match(source,/<AntiStressSkillsCourse lang=\{lang\}/)
 const skills=read('components/anti-stress-skills-course.jsx')
 assert.match(skills,/Array\.from\(\{length:14\}/)
 assert.match(skills,/oporaAs60Day\(i\+1,lang\)/)
 assert.match(skills,/<CourseLanding/)
 for(const lang of ['en','ru','es'])for(const id of ['clarity','goal','anti-stress','anti-stress-skills','self-discovery','express-relax','psychosomatics','love','health']){
  const launch=getCoachCourseLaunch(lang,id)
  assert.ok(launch?.course.title,lang+'/'+id)
  assert.ok(Array.isArray(launch.course.rows),lang+'/'+id)
 }
})

test('portrait actions require eight seconds of actual greeting playback and reserve their geometry',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const css=read('components/my-coach-greeting-gate.module.css')
 assert.match(greeting,/const GREETING_ACTION_DELAY_SECONDS = 8/)
 const play=greeting.slice(greeting.indexOf(' function playGreeting()'),greeting.indexOf(' function toggleGreeting()'))
 assert.match(play,/seconds>=GREETING_ACTION_DELAY_SECONDS\)setGreetingStarted\(true\)/)
 assert.match(play,/!audio\.seeking&&!audio\.paused\)revealAtPosition\(audio\.currentTime\)/)
 assert.match(greeting,/data-greeting-actions-visible=\{greetingStarted\?'true':'false'\} aria-hidden=\{!greetingStarted\} inert=\{!greetingStarted\}/)
 assert.match(css,/\[data-greeting-actions-visible=false\]\{visibility:hidden;pointer-events:none\}/)
})

test('greeting video remains bright and hidden actions collapse without changing its frame',()=>{
 const css=read('components/my-coach-greeting-gate.module.css')
 assert.match(css,/--hh-coach-greeting-height:calc\(var\(--hh-coach-visible-height,100dvh\) - 56px\)/)
 assert.match(css,/\.cinema\[data-expanded='false'\] :is\(\.cinemaMedia,\.cinemaShade\)\{inset:0 0 auto;width:100%;height:var\(--hh-coach-greeting-height\)/)
 assert.match(css,/\.screen\[data-greeting-phase='playing'\] \.cinemaShade\{background:none\}/)
 assert.match(css,/\.cinema\[data-expanded='false'\] \.ctaArea \[data-greeting-actions-visible=false\]\{display:none\}/)
 assert.match(css,/\.approvedQuickActions\{display:grid;gap:7px;width:min\(100%,400px\)/)
})

test('native one-tap entry keeps trusted playback unlock while awaiting saved coach preferences',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const native=read('components/anti-stress-native-rehearsal.jsx')
 const hook=read('components/use-coach-skill-preference.js')
 const relay=read('components/my-coach-live-dialogue.jsx')
 assert.match(greeting,/flushSync\(\(\)=>setNativeRequest\(request\)\);nativeStartRef.current\?\.start\(true\)/)
 assert.match(native,/\[expanded,setExpanded\]=useState\(true\)/)
 assert.match(relay,/\[viewExpanded,setViewExpanded\]=useState\(true\)/)
 const start=native.slice(native.indexOf('async function start(trusted'),native.indexOf('function chooseRecoveryManually'))
 assert.match(start,/if\(trusted!==true/)
 assert.doesNotMatch(start,/if\(skillPreference.status==='loading'/)
 assert.ok(start.indexOf('r.context.resume()')<start.indexOf('await readiness'))
 const preferenceRead=start.indexOf('const skillsRead=skillPreference.readForStart(r.abort.signal)')
 const recovery=start.indexOf('const pendingRaw=await Promise.all')
 const preferenceJoin=start.indexOf('const skills=await skillsRead')
 const resolve=start.indexOf('r.dialogueSkills=resolveCoachSkills(personaId,skillMode,skills.values)')
 assert.ok(preferenceRead>start.indexOf('await readiness')&&recovery>preferenceRead&&preferenceJoin>recovery&&resolve>preferenceJoin)
 assert.ok(resolve<start.indexOf('await navigator.mediaDevices.getUserMedia'))
 assert.match(start,/if\(!skills\)throw Error\('COACH_PREFERENCES_UNAVAILABLE'\)/)
 assert.ok(start.indexOf('await navigator.mediaDevices.getUserMedia')<start.indexOf("fetch('/api/app/my-coach/native-live-token'"))
 assert.match(hook,/pending\?\.scope===scope\?pending.request:appFetch/)
 assert.match(hook,/signal\?\.aborted\|\|!check\(v\)/)
})

test('greeting browser draft reads follow only the current and explicit adjacent portrait',()=>{
 const browser=read('scripts/verify-my-coach-greeting-journey.mjs')
 const source=browser.slice(browser.indexOf('function greetingDraftReadScope('),browser.indexOf('export async function verifyMyCoachGreetingJourney('))
 assert.ok(source.startsWith('function greetingDraftReadScope('))
 const readScope=new Function(source+';return greetingDraftReadScope')()
 for(const [active,pending] of [['merlin',null],['merlin','harry'],['harry',null],['harry','merlin'],['merlin','genie']]){
  for(const lesson of ['clarity_day_1','clarity_day_2','introductory',null])
   for(const requested of ['merlin','harry','genie','alex',null]){
    const expected=lesson==='clarity_day_1'&&(requested===active||
      (requested===pending&&pending!==null&&((active==='merlin'&&pending==='harry')||(active==='harry'&&pending==='merlin'))))
    assert.equal(readScope(lesson,requested,active,pending),expected)
   }
 }
 assert.ok(browser.includes("assert.equal(body.personaId,'merlin')"))
 assert.equal(readScope('clarity_day_1','mira','merlin','mira',true),true)
 assert.equal(readScope('clarity_day_1','merlin','mira','merlin',true),true)
 assert.equal(readScope('clarity_day_1','harry','merlin','harry',true),false)
 assert.equal(readScope('clarity_day_1','mira','merlin','mira'),false)
 assert.equal(readScope('clarity_day_2','mira','merlin','mira',true),false)
 assert.ok(browser.includes("assert.deepEqual(acquaintancePreviews,['prepare-text'])"))
 assert.ok(browser.includes("assert.deepEqual(acquaintancePreviews,[])"))
 assert.ok(browser.includes("pendingDraftCoach=destination"))
 assert.ok(browser.includes("activeDraftCoach=destination"))
 assert.ok(browser.includes("url.pathname==='/'+routeLocale+'/coaching/sessions'&&url.searchParams.get('coach')===destination"))
})


test('Express action selects the current authorized Clarity scenario without a greeting-route bounce',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const source=greeting.slice(greeting.indexOf(' function choosePrimarySession('),greeting.indexOf('  function showTopics('))
 assert.ok(source.startsWith(' function choosePrimarySession('))
 const run=Function('scope','trusted','with(scope){'+source+';choosePrimarySession(trusted)}')
 for(const lang of ['ru','en','es'])for(const quickLanding of [true,false])for(const nativeClarityEntry of [true,false]){
  const calls=[]
  const scope={modularScenario:null,greetingStarted:quickLanding,directCoaching:!quickLanding,quickLanding,chosen:{current:false},switching:{current:false},primaryDisabled:false,setPrimaryNotice:()=>{},nativeClarityEntry,selectedTopic:'clarity_day_1',openNativeVoice:(...args)=>{calls.push(['native',...args]);return true},clarityPreparationFailed:false,launchIntent:{kind:'session'},mainEntry:{kind:'new'},chooseSession:(...args)=>calls.push(['session',...args]),lang}
  run(scope,true)
  assert.deepEqual(calls,nativeClarityEntry?[['native','clarity','clarity_day_1',true]]:[['session','clarity_day_1',{startVoice:true},scope.mainEntry]])
  calls.length=0;run({...scope,primaryDisabled:true},true);assert.deepEqual(calls,[])
  run({...scope,greetingStarted:false,directCoaching:false},true);assert.deepEqual(calls,[])
 }
})

test('signed-out direct Express entry requests authentication without starting a session or voice',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const start=greeting.indexOf(' function authorizeDirectCoaching(')
 // Restrict execution to the actual admission function; JSX declarations
 // between the handler and render must never be evaluated as plain JavaScript.
 const end=greeting.indexOf('\n }',start)
 assert.ok(start>0&&end>start,'Expected complete authorization handler')
 const source=greeting.slice(start,end+3)
 assert.ok(source.includes('gate.begin'))
 const run=Function('scope','with(scope){'+source+';authorizeDirectCoaching()}')
 for(const lang of ['ru','en','es']){
  const calls=[]
  const scope={directCoaching:true,accountSaving:false,launchIntent:{kind:'authorize',action:'clarity_day_2'},entryPending:false,
   gate:{busy:false,begin:action=>calls.push(action)},chosen:{current:false},switching:{current:false},lang,
   onStart:()=>assert.fail('Authentication must not start a session'),openNativeVoice:()=>assert.fail('Authentication must not start voice')}
  run(scope)
  assert.deepEqual(calls,[{id:'clarity_day_2',locale:lang}])
  for(const blocked of [{directCoaching:false},{accountSaving:true},{launchIntent:{kind:'session'}},{entryPending:true},
   {gate:{...scope.gate,busy:true}},{chosen:{current:true}},{switching:{current:true}}]){
   calls.length=0;run({...scope,...blocked});assert.deepEqual(calls,[])
  }
 }
 // The guest's authentication action cannot inherit the account-only start lock.
 assert.match(greeting,/data-coach-direct-coaching-sign-in disabled=\{entryPending\|\|gate\.busy\} onClick=\{authorizeDirectCoaching\}/)
 assert.match(greeting,/Boolean\(courseRunId&&!accountSaving\)/)
})

test('immersive quick profile preserves the archived greeting and independent consent-gated conversation',()=>{
 const gate=read('components/my-coach-greeting-gate.jsx')
 const css=read('components/my-coach-greeting-gate.module.css')
 assert.match(gate,/data-coach-profile-v2=\{profilePresentation\?'true':undefined\}/)
 assert.match(gate,/data-coach-profile-identity-row[\s\S]*?\{practiceMode\?practicePlay:greetingPlay\}/)
 assert.match(gate,/<a key=\{personaId\} href=\{coachProfileHref\(pageLocale,personaId,expressIntent\?'express-relax':selectedPresentationFormat\)\}[^>]*data-coach-profile-avatar/)
 assert.match(gate,/data-coach-profile-replay data-coach-greeting-replay disabled=\{!playerReady\} aria-label=\{ui.replay\} onClick=\{playGreeting\}/)
 assert.match(css,/\.profileIdentityRow\{[^}]*grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/)
 assert.doesNotMatch(gate,/className=\{styles.profilePlayTime\}/)
 assert.match(gate,/data-coach-profile-chat[^>]*onClick=\{event=>startQuickFormat\(event.nativeEvent.isTrusted\)\}/)
 assert.match(gate,/selectedId=\{quickEntry\?\.id\} selectedSessionId=\{quickSession\?\.id\} onChoose=\{chooseQuickFormat\}/)
 assert.match(gate,/if\(quickEntry\?\.id==='express-coaching'\)router\.push\(quickHref\)/)
 assert.match(gate,/openNativeVoice\('clarity',selectedTopic,true\)/)
 assert.match(gate,/chooseSession\(selectedTopic,\{portraitLife:true,startVoice:true\},mainEntry\)/)
 const menu=read('components/my-coach-session-menu.jsx')
 assert.match(menu,/data-coach-session-option-choose[^>]*disabled=\{!href\}/)
 assert.match(menu,/onChoose\(id,session\.id\);close\(true\)/)
 assert.doesNotMatch(menu,/index===0/)
 assert.match(gate,/const PROFILE_FAVORITES_KEY='hh-my-coach-favorites-v1'/)
 const sharing=gate.slice(gate.indexOf(' async function shareProfile()'),gate.indexOf(' const settingsLabel='))
 assert.match(sharing,/coachSessionHref\(pageLocale,personaId\)/)
 assert.doesNotMatch(sharing,/new URL\(window\.location\.href/)
 assert.match(gate,/data-coach-profile-rail/)
 // Server-rendered controls must not consume the first tap before hydration or storage restore.
 assert.match(gate,/const \[favoriteIds,setFavoriteIds\]=useState\(null\)/)
 assert.match(gate,/setFavoriteIds\(readProfileFavorites\(\)\)/)
 assert.match(gate,/const profileFavoriteReady=playerReady&&favoriteIds!==null/)
 assert.match(gate,/const profileFavoriteSelected=favoriteIds\?\.includes\(personaId\)\?\?false/)
 assert.match(gate,/data-coach-profile-favorite disabled=\{!profileFavoriteReady\}[^>]*aria-pressed=\{profileFavoriteSelected\} onClick=\{toggleProfileFavorite\}/)
 assert.match(gate,/if\(!profileFavoriteAvailable\|\|!profileFavoriteReady\)return/)
 assert.match(gate,/window\.localStorage\.setItem\(PROFILE_FAVORITES_KEY,JSON\.stringify\(next\)\)/)
 assert.match(gate,/data-coach-profile-share disabled=\{!playerReady\}/)
 assert.match(gate,/data-coach-settings-trigger disabled=\{!playerReady\}[^>]*onClick=\{\(\)=>setSettingsOpen\(true\)\}/)
 const journey=read('scripts/verify-my-coach-greeting-journey.mjs')
 assert.match(journey,/data-coach-profile-favorite\]:enabled/)
 assert.match(journey,/localStorage\.getItem\('hh-my-coach-favorites-v1'\)/)
 assert.match(css,/\.profileTalk\{border:1px solid #f7e1a0;background:#f7df9b/)
 assert.match(css,/\.profileRail button\{[^}]*width:44px;height:44px/)
 assert.match(gate,/<\/div>\s*\{profilePresentation&&<div className=\{styles\.profileRail\} data-coach-profile-rail>/)
 assert.match(css,/\.profileRail\{position:absolute;right:12px;top:44%;bottom:auto;z-index:3;/)
 assert.match(css,/\.cinema\[data-coach-profile-v2='true'\]\[data-expanded='false'\] \.profileRail\{top:clamp\(220px,calc\(var\(--hh-coach-profile-height\) \* \.45\),390px\)/)
})

test('portrait feed accepts vertical and horizontal gestures while course presentations stay horizontal',()=>{
 const source=read('components/my-coach-greeting-gate.jsx')
 const handlers=source.slice(source.indexOf(' function beginSwipe('),source.indexOf(' // Preserve the actual preview proportions'))
 assert.ok(handlers.includes('function endSwipe('))
 const make=Function('scope','with(scope){'+handlers+';return {begin:beginSwipe,end:endSwipe}}')
 const scenarios=[
   {dx:-120,dy:8,expected:1},{dx:120,dy:8,expected:-1},
   {dx:8,dy:120,expected:0},{dx:8,dy:-120,expected:1,feed:true},{dx:8,dy:-120,expected:0,feed:true,drawerOpen:true},{dx:8,dy:-120,expected:0,feed:true,filteredSingle:true},{dx:8,dy:120,expected:-1,feed:true},{dx:80,dy:75,expected:0,feed:true},{dx:0,dy:-35,expected:0,feed:true},{dx:0,dy:-120,expected:0,feed:true,control:true},
   {dx:55,dy:0,expected:0},{dx:120,dy:0,expected:0,control:true},
   {dx:-120,dy:0,expected:0,multi:true},{dx:-120,dy:0,expected:0,wrongId:true},
   {dx:-120,dy:0,expected:0,cancel:true},{dx:-120,dy:0,expected:0,chosen:true},
   {dx:120,dy:0,expected:0,switching:true},{dx:-120,dy:0,expected:0,disabled:true},
   {dx:-120,dy:0,expected:0,stillTouching:true},
 ]
 for(const c of scenarios){
   const calls=[],touchOrigin={current:null},scope={
     touchOrigin,canSwitch:!c.disabled,feedCanSwitch:!c.disabled&&!c.filteredSingle,categoryDialog:{current:c.drawerOpen?{open:true}:null},chosen:{current:Boolean(c.chosen)},switching:{current:Boolean(c.switching)},
     greetingSwipeDirection,greetingFeedSwipeDirection,portraitFeed:Boolean(c.feed),switchCoach:direction=>calls.push(direction),
   }
   const h=make(scope),start={identifier:5,clientX:200,clientY:200}
   h.begin({target:{closest:()=>c.control?{}:null},touches:c.multi?[start,start]:[start]})
   if(c.cancel)touchOrigin.current=null
   h.end({touches:c.stillTouching?[start]:[],changedTouches:[{identifier:c.wrongId?6:5,clientX:200+c.dx,clientY:200+c.dy}]})
   assert.deepEqual(calls,c.expected?[c.expected]:[])
   assert.equal(touchOrigin.current,null)
 }
 for(let i=0;i<PUBLIC_COACH_RAIL_IDS.length;i++){
   const id=PUBLIC_COACH_RAIL_IDS[i],n=PUBLIC_COACH_RAIL_IDS.length
   assert.equal(greetingCoachNeighbor(PUBLIC_COACH_RAIL_IDS,id,1),PUBLIC_COACH_RAIL_IDS[(i+1)%n])
   assert.equal(greetingCoachNeighbor(PUBLIC_COACH_RAIL_IDS,id,-1),PUBLIC_COACH_RAIL_IDS[(i+n-1)%n])
 }
 assert.match(source,/data-coach-profile-swipe=\{profilePresentation&&canSwitch\?'true':undefined\}/)
 assert.match(source,/\{\.\.\.\(profilePresentation\?swipeHandlers:\{\}\)\}/)
 assert.match(source,/\{\.\.\.\(!profilePresentation\?swipeHandlers:\{\}\)\}/)
 assert.match(source,/onTouchMove:event=>\{if\(event\.touches\.length!==1\)touchOrigin\.current=null\}/)
 assert.match(source,/onTouchCancel:\(\)=>\{touchOrigin\.current=null\}/)
 assert.match(source,/ru:\{about:'О себе',topicsLabel:/)
 assert.match(source,/en:\{about:'About me',topicsLabel:/)
 assert.match(source,/es:\{about:'Sobre mí',topicsLabel:/)
 assert.match(read('components/my-coach-greeting-gate.module.css'),/\.cinema\[data-coach-profile-swipe='true'\]\{touch-action:pan-y pinch-zoom\}/)
})

import {coachFeedProfileHref,isCoachFeedOrigin,coachFeedBackHref} from '../lib/coaching/coach-feed-navigation.mjs'
test('News Feed presentation returns to the feed without changing bound or active session navigation',()=>{
 for(const locale of ['ru','en','es']){
  const path='/'+locale+'/coaching/sessions?coach=mira&warmth=3&pace=balanced';const marked=coachFeedProfileHref(path);const fallback='/'+locale+'/my-coach?clarityDay=1';
  assert.equal(marked,path+'#coach-feed');assert.equal(coachFeedProfileHref(marked),marked);assert.equal(isCoachFeedOrigin(marked),true);assert.equal(isCoachFeedOrigin(path),false)
  assert.equal(coachFeedBackHref(locale,fallback,true,true),'/'+locale+'/my-coach#all-coaches')
  for(const [origin,unbound] of [[true,false],[false,true],[false,false]])assert.equal(coachFeedBackHref(locale,fallback,origin,unbound),fallback)
  const intro=path+'&greetingProgram=clarity&greetingTopic=introductory';assert.equal(coachFeedProfileHref(intro),intro+'#coach-feed')
   for(const format of ['express-relax','express-coaching','dreams-coaching','advanced-anti-stress','life-coaching','erotic-fantasies']){
    const contextual=coachPresentationHref(path,format)
    assert.equal(coachFeedProfileHref(contextual),contextual+'#coach-feed')
    assert.equal(isCoachFeedOrigin(contextual+'#coach-feed'),true)
   }
   for(const invalid of ['unknown','express-relax&coachFormat=dreams-coaching']){
    const malformed=path+'&coachFormat='+invalid
    assert.equal(coachFeedProfileHref(malformed),malformed)
    assert.equal(isCoachFeedOrigin(malformed+'#coach-feed'),false)
   }
  for(const bound of [path+'&clarityDay=1',path+'&courseRunId=private',path+'&entry=written-chat',path+'&greetingTopic=clarity_day_1',path+'&coach=max',path+'&%63oach=max',path+'&pace=%ZZ',path+'#other','https://example.invalid'+path]){
   assert.equal(coachFeedProfileHref(bound),bound);assert.equal(isCoachFeedOrigin(bound+'#coach-feed'),false)
  }
 }
 const dialogue=read('components/my-coach-live-dialogue.jsx');assert.match(dialogue,/data-coach-feed-back=/);assert.match(dialogue,/showCoachProfile&&!entryRecoveryVisible&&!expressOpen&&!channelEntry&&!clarityDay&&!courseRunId&&!businessRunId/);assert.match(dialogue,/onClick=\{navigateBackToCoaches\}/)
 assert.match(read('components/my-coach-news-feed.jsx'),/coachFeedProfileHref\(coachPresentationHref\(coachSessionHref\(locale,item.coachId\),presentationFormat\)\)/)
 assert.match(read('components/my-coach-greeting-gate.jsx'),/router\.push\(portraitFeed\?practice\.nextHref\(destination,nextId,nextMode,nextCategory\):isCoachFeedOrigin\(/)
})


test('public course landing reuses immersive presentation without losing exact session intent',()=>{
 const gate=read('components/my-coach-greeting-gate.jsx')
 const line=gate.match(/const profilePresentation=([^\n]+)/)?.[1]
 assert.ok(line)
 const show=Function('quickLanding','courseRunId','businessRunId','initialBusinessCourseId','requestedNativeResume','return '+line)
 for(const locale of ['ru','en','es'])for(const selected of ['clarityDay=1','goalCourse=goal_v2_1','greetingProgram=acquaintance','expressRelax=mira']){
   assert.equal(show(false,null,null,null,null),true,locale+' '+selected)
 }
 assert.equal(show(true,null,null,null,null),true)
 for(const scope of [['private-run',null,null,null],[null,'business-run','business_1',null],[null,null,'business_1',null],[null,null,null,'clarity_day_1']])assert.equal(show(false,...scope),false)
 assert.match(gate,/data-coach-profile-context=\{profilePresentation\?\(quickLanding\?'general':'course'\):undefined\}/)
 assert.match(gate,/restoredTopic:quickLanding\?null:restoredTopic/)
 assert.match(gate,/data-coach-greeting-live-start data-coach-greeting-session-id=\{selectedTopic\|\|undefined\}/)
 assert.match(gate,/\{!profilePresentation&&\(phase==='preview'\|\|phase==='paused'\)&&greetingPlay\}/)
})

test('coach presentation defaults to free Smart Start and carries a validated source format without authority',()=>{
 for(const [direction,expected] of [['all',null],['relax','express-relax'],['business','life-coaching'],['love','erotic-fantasies'],['unknown',null],['constructor',null],['__proto__',null],[null,null]]){
  assert.equal(coachPresentationFormatForSource(null,direction),expected)
  assert.equal(coachPresentationFormatForSource('dreams-coaching',direction),'dreams-coaching')
 }
 const rows=[{id:'express-coaching',href:'/analysis'},{id:'express-relax',href:'/relax'},
  {id:'advanced-anti-stress',href:'/pro'},{id:'dreams-coaching',href:null},{id:'life-coaching',href:'/life'}]
 const groups=STANDARD_PROGRAM_GROUPS.map(g=>({id:g.id,href:'/group',sessions:g.sessions.map(s=>({id:s.id,href:'/session'}))}))
 const singles=STANDARD_SCENARIO_GROUP.sessions.map(s=>({id:s.id,href:'/session',sessions:[{id:s.id,href:'/session'}]}))
 const smartStart={id:'smart-start',href:'/selection'}
 const entries=[smartStart,...rows,...groups,...singles]
 for(const input of [null,undefined,'',[],['advanced-anti-stress'],'unknown','https://outside.example']){
  assert.equal(resolveCoachPresentationFormat(entries,input).entry,smartStart)
 }
 assert.equal(resolveCoachPresentationFormat(entries,'smart-start').entry,smartStart)
 assert.equal(resolveCoachPresentationFormat(entries,'express-relax').entry,rows[1])
 assert.equal(resolveCoachPresentationFormat(entries,'dreams-coaching').entry,rows[3])
 assert.equal(resolveCoachPresentationFormat(entries,'dreams-coaching').entry.href,null)
 assert.equal(resolveCoachPresentationFormat(rows.slice(0,2),'dreams-coaching').entry,null)
 assert.equal(resolveCoachPresentationFormat(entries,'basic-coaching').entry?.id,'life-coaching')
 for(const g of groups)for(const s of g.sessions){
  const result=resolveCoachPresentationFormat(entries,s.id)
  assert.equal(result.entry,g);assert.equal(result.session,s)
 }
 for(const e of singles)assert.equal(resolveCoachPresentationFormat(entries,e.id).session,e.sessions[0])
 for(const lang of ['ru','en','es']){
  const root='/'+lang+'/coaching/sessions?coach=mira'
  const generic=root+'&greetingProgram=clarity&greetingTopic=introductory'
  for(const format of ['smart-start','express-coaching','express-relax','advanced-anti-stress','dreams-coaching','erotic-fantasies',...groups.map(g=>g.id),...singles.map(s=>s.id)]){
   const contextual=coachPresentationHref(generic,format)
   assert.equal(new URL(contextual,'https://holistichouse.vercel.app').searchParams.get('coachFormat'),format)
   assert.equal(safePageAuthReturnPath(contextual,'my-coach-action',lang),true)
   assert.equal(pageAuthReturnPath(contextual,'my-coach-action',lang),contextual)
   const profile=coachProfileHref(lang,'mira',format)
   assert.equal(safePageAuthReturnPath(profile,'my-coach-action',lang),true)
   assert.equal(pageAuthReturnPath(profile,'my-coach-action',lang),profile)
  }
  for(const bound of [root+'&clarityDay=1',root+'&goalCourse=goal_v2_1',root+'&expressRelax=mira',root+'&greetingProgram=goal',root+'&entry=written-chat']){
   assert.equal(coachPresentationHref(bound,'advanced-anti-stress'),bound)
   assert.equal(safePageAuthReturnPath(bound+'&coachFormat=advanced-anti-stress','my-coach-action',lang),false)
  }
  assert.equal(coachPresentationHref(root,'unknown'),root)
  assert.equal(coachProfileHref(lang,'mira',['express-relax']),'/'+lang+'/my-coach/profile/mira')
  assert.equal(safePageAuthReturnPath(root+'&coachFormat=unknown','my-coach-action',lang),false)
  assert.equal(safePageAuthReturnPath(root+'&coachFormat=express-relax&coachFormat=dreams-coaching','my-coach-action',lang),false)
  assert.equal(safePageAuthReturnPath('/'+lang+'/my-coach?coachFormat=express-relax','my-coach-action',lang),false)
 }
 const gate=read('components/my-coach-greeting-gate.jsx'),catalog=read('components/my-coach-catalog.jsx')
 assert.match(gate,/resolveCoachPresentationFormat\(quickEntries,selectedPresentationFormat\)/)
 assert.match(gate,/coachPresentationHref\(current,sessionId\|\|id\)/)
 assert.match(catalog,/setSourceFormat\(id\)/)
 assert.match(catalog,/coachPresentationHref\(introductoryCoachHref\(selectedHref\),presentationFormat\)/)
 assert.match(read('lib/coaching/coach-profile-data.mjs'),/coachPresentationHref\(introductoryCoachHref\(href\),format\)/)
})

// All current catalogue entries and coaches share this conversation-only route.
test('portrait Chat only resolves registered conversation routes across current formats',async()=>{
 const {portraitCoachChatHref,portraitCoachGuidedHref,portraitWrittenAnalysisHref}=await import('../lib/coaching/scenario-modules/smart-start.mjs')
 const {coachCourseMenuEntries}=await import('../lib/coaching/my-coach-course-menu.mjs')
 const {getVisibleCoachPrograms}=await import('../lib/coach-program-comparison.mjs')
 const {expressRelaxSessionHref}=await import('../lib/coaching/express-relax-completion.mjs')
 const {PUBLIC_COACH_PERSONA_IDS}=await import('../lib/coaching/public-persona-ids.mjs')
 for(const locale of ['ru','en','es'])for(const coachId of PUBLIC_COACH_PERSONA_IDS){
  const entries=coachCourseMenuEntries(locale,coachId,getVisibleCoachPrograms(locale).programs)
  const root='/'+locale+'/coaching/sessions?coach='+coachId
  for(const entry of entries){
   const relaxHref=expressRelaxSessionHref(locale,coachId)
   const resolve=(session=null,overrides={})=>portraitCoachChatHref({locale,coachId,entry,session,relaxHref,...overrides})
   if(entry.sessions?.length){
    assert.equal(resolve(),null)
    for(const session of entry.sessions){
     const href=resolve(session)
     if(href)assert.equal(href,root+'&goalCourse='+session.id)
     assert.equal(resolve({...session,id:'not-registered'}),null)
    }
   }else{
    const href=resolve()
    if(entry.id==='new-year-dream-session'){
     assert.equal(portraitCoachGuidedHref({locale,coachId,entry}),'/'+locale+'/my-coach/programs/new-year-dream-session?coach='+coachId)
     assert.equal(portraitCoachGuidedHref({locale,coachId,entry:{...entry,href:'https://example.invalid/'}}),null)
    }
    if(entry.id==='express-relax')assert.equal(href,relaxHref)
    else if(entry.id==='express-coaching'){
     assert.equal(entry.href,'/'+locale+'/coaching/intake?express=1&coach='+coachId)
     assert.equal(href,locale!=='es'?entry.href:null)
     assert.equal(portraitWrittenAnalysisHref({locale,coachId,entry}),locale==='es'?entry.href:null)
     assert.equal(portraitWrittenAnalysisHref({locale,coachId,entry:{...entry,href:entry.href+'&coach=mira'}}),null)
    }
    else if(entry.id==='life-coaching'&&href)assert.equal(href,root+'&greetingProgram=clarity&start=life-coaching')
    else assert.equal(href,null)
    if(href)assert.ok(!href.includes('/my-coach/programs/'))
   }
   assert.equal(resolve(null,{entry:{...entry,href:'https://example.invalid/',sessions:undefined,status:'held'}}),null)
  }
 }
 const page=read('app/[locale]/coaching/intake/page.tsx')
 assert.match(page,/!expressVoiceEntry && <section className=\{styles.hero\}/)
 assert.match(page,/!expressVoiceEntry && <PublicSiteHeader/)
 assert.match(page,/data-express-analysis-live-entry/)
 const voice=read('components/express-analysis-voice-panel.jsx')
 assert.match(voice,/data-express-analysis-coach-preview/)
 assert.match(voice,/analysisSelection=\{selection\}/)
 assert.match(voice,/canStart=\{canVoice&&snapshot.saved===true\}/)
 assert.match(read('components/coaching-intake-form.tsx'),/if\(expressMode&&!expressVoiceFinished\)return <ExpressAnalysisVoicePanel/)
})

test('Basic Coaching portrait Chat starts the exact admitted voice on its first trusted tap',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const actual=greeting.slice(greeting.indexOf(' function startQuickFormat('),greeting.indexOf(' const quickCourseChooser='))
 for(const lang of ['ru','en','es'])for(const personaId of PUBLIC_COACH_RAIL_IDS){
  const calls=[]
  const mainEntry={kind:'new'}
  const href='/'+lang+'/coaching/sessions?coach='+personaId+'&greetingProgram=clarity&start=life-coaching'
  const scope={quickEntry:{id:'life-coaching'},quickHref:href,quickVoiceModule:null,guidedSelected:false,
   entryPending:false,gate:{busy:false},chosen:{current:false},switching:{current:false},
   entryRecoveryVisible:false,nativeOwnerPending:false,accountSaving:true,accountId:'owner',
   launchIntent:{kind:'session'},mainEntry,primaryDisabled:false,nativeClarityEntry:true,
   selectedTopic:'clarity_day_1',clarityPreparationFailed:false,readyForLive:false,
   checkingLabel:'checking',gateError:'error',setPrimaryNotice:v=>calls.push(['notice',v]),
   courseLookup:{retry:()=>calls.push(['retry'])},prepareClarityRef:{current:(...args)=>calls.push(['prepare',...args])},
   openNativeVoice:(...args)=>{calls.push(['native',...args]);return true},
   chooseSession:(...args)=>calls.push(['private',...args]),router:{push:v=>calls.push(['route',v])}}
  const run=(overrides={},trusted=true)=>{
   calls.length=0
   const state={...scope,...overrides}
   Function(...Object.keys(state),actual+'\nreturn startQuickFormat')(...Object.values(state))(trusted)
   return calls.slice()
  }
  assert.deepEqual(run(),[['native','clarity','clarity_day_1',true]])
  assert.deepEqual(run({selectedTopic:'clarity_day_2'}),[['native','clarity','clarity_day_2',true]])
  assert.deepEqual(run({nativeClarityEntry:false,readyForLive:true}),[['private','clarity_day_1',{portraitLife:true,startVoice:true},mainEntry]])
  assert.deepEqual(run({nativeClarityEntry:false,readyForLive:false}),[['route',href]])
  assert.deepEqual(run({accountSaving:false,accountId:null}),[['route',href]])
  assert.deepEqual(run({mainEntry:{kind:'resume'}}),[['route',href]])
  assert.deepEqual(run({mainEntry:{kind:'route'}}),[['route',href]])
  assert.deepEqual(run({launchIntent:{kind:'completed'},mainEntry:null}),[['route',href]])
  assert.deepEqual(run({launchIntent:{kind:'lookup',status:'loading'},mainEntry:null}),[['notice','checking']])
  assert.deepEqual(run({launchIntent:{kind:'lookup',status:'error'},mainEntry:null}),[['retry']])
  assert.deepEqual(run({primaryDisabled:true}),[['notice','checking']])
  assert.deepEqual(run({nativeClarityEntry:false,clarityPreparationFailed:true}),[['prepare','clarity_day_1',{retry:true}]])
  for(const blocked of [{entryPending:true},{gate:{busy:true}},{chosen:{current:true}},{switching:{current:true}},{entryRecoveryVisible:true},{nativeOwnerPending:true},{quickHref:null}])assert.deepEqual(run(blocked),[])
  assert.deepEqual(run({},false),[])
 }
 // No private microphone request can be smuggled through a route or a
 // different selected entry. The existing prepared-session gate remains.
 assert.match(greeting,/const portraitLifeTap=options\?\.portraitLife===true&&options\.startVoice===true&&quickLanding&&accountSaving&&/)
 assert.match(greeting,/readyForLive&&!primaryDisabled&&quickEntry\?\.id==='life-coaching'&&id===selectedTopic/)
 assert.match(greeting,/selectedEntry===mainEntry&&mainEntry\?\.kind==='new'/)
 assert.match(greeting,/data-coach-profile-private-live-voice-notice>\{liveNotice\}/)
})

test('portrait practice uses published video after a deliberate tap; the legacy audio API preserves cache-only protection',()=>{
 const gate=read('components/my-coach-greeting-gate.jsx')
 const hook=read('components/use-coach-portrait-practice.js')
 const route=read('app/api/coaching/profile-meditation/[locale]/[coach]/[track]/route.js')
 assert.match(gate,/data-coach-portrait-mode-switch/)
 assert.match(gate,/!directCoaching&&!portraitFeed&&<div className=\{styles.profileBelow\}/)
 assert.match(hook,/coachPracticeVideos\(locale,personaId\)/)
 assert.match(hook,/function toggle\(\)[\s\S]*el\.src=src[\s\S]*el\.play\(/)
 assert.doesNotMatch(hook,/cachedOnly|profileMeditations|autoPlay/)
 const missGuard=route.indexOf("if(cachedOnly)throw")
 const reserve=route.indexOf("await consumeRate(")
 const synth=route.indexOf("inputs.map(input=>synthesizeGeminiCoachTts(")
 assert.ok(missGuard>=0&&reserve>missGuard&&synth>reserve,'Cache miss must reject before any quota reservation or parallel TTS synthesis')
 assert.ok(route.indexOf('if(cached)return storedResponse(cached)')>=0&&route.indexOf('if(cached)return storedResponse(cached)')<missGuard)
 assert.equal(greetingFeedWheelDirection(0,100),1)
 assert.equal(greetingFeedWheelDirection(0,-100),-1)
 assert.equal(greetingFeedWheelDirection(2,4,1),1)
 assert.equal(greetingFeedWheelDirection(90,100),0)
 assert.equal(greetingFeedWheelDirection(0,15),0)
})

test('filtered portrait switch follows actual category roster, carries mode, and does not escape an empty list',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const source=greeting.slice(greeting.indexOf(' function switchCoach('),greeting.indexOf(' function beginSwipe('))
 const run=Function('scope','direction','target','mode','category','with(scope){'+source+';switchCoach(direction,target,mode,category)}')
 const ref=current=>({current})
 for(const [ids,target,expected,drawerOpen] of [
  [['merlin','sofia'],null,'sofia',false],
  [['merlin','sofia'],'sofia','sofia',false],
  [['sofia'],'sofia','sofia',false],
  [['merlin'],null,null,false],
  [[],null,null,false],
  [['merlin','sofia'],'alex',null,false],
  [['merlin','sofia'],null,null,true],
 ]){
  const events=[]
  const scope={URL,canSwitch:true,portraitFeed:true,categoryRoster:(category,mode)=>{assert.equal(category,'love');return mode==='coach'?ids:[]},
   chosen:ref(false),switching:ref(false),gate:{busy:false},categoryDialog:ref({open:drawerOpen}),
   practice:{mode:'coach',category:'love',nextHref:(href,id,mode,category)=>{events.push('practice-stop');assert.equal(mode,'coach');assert.equal(category,'love');return href+'#coach-category:'+category}},
   PUBLIC_COACH_RAIL_IDS:['merlin','mira','sofia'],personaId:'merlin',lang:'ru',greetingCoachNeighbor,greetingPortraitNeighbor,
   coachSessionHref:(lang,id)=>'/'+lang+'/coaching/sessions?coach='+id,clarityCoachHref:href=>href,
   clarityDay:null,courseRunId:null,goalTopic:null,businessLesson:null,businessRunId:null,
   touchOrigin:ref(null),shortGreetingReveal:ref(null),clearTimeout:()=>{},audioRun:ref(0),
   detachAudio:ref(()=>events.push('detach')),player:ref({cancel:()=>events.push('cancel')}),
   setGreetingStarted:()=>{},setPhase:()=>{},setError:()=>{},setAudioActive:()=>{},
   window:{location:{origin:'https://example.test'}},expressIntent:null,quickLanding:true,catalogIntroEntry:false,
   coachPresentationHref,selectedPresentationFormat:'life-coaching',
   router:{push:href=>events.push(href)}
  }
  run(scope,1,target,'coach','love')
  assert.deepEqual(events,expected?['detach','cancel','practice-stop','/ru/coaching/sessions?coach='+expected+'&coachFormat=life-coaching#coach-category:love']:[])
 }
})

test('portrait sequence traverses all coaches then published practices, in both directions',()=>{
 const coaches=['merlin','harry','mira','sofia','alex'],videos=['merlin','mira','sofia']
 const items=[...coaches.map(id=>({id,mode:'coach'})),...videos.map(id=>({id,mode:'practice'}))]
 for(const [i,item] of items.entries()){
  assert.deepEqual(greetingPortraitNeighbor(coaches,videos,item.id,item.mode,1),items[(i+1)%items.length])
  assert.deepEqual(greetingPortraitNeighbor(coaches,videos,item.id,item.mode,-1),items[(i+items.length-1)%items.length])
 }
 assert.deepEqual(greetingPortraitNeighbor(coaches,[],'alex','coach',1),{id:'merlin',mode:'coach'})
 assert.deepEqual(greetingPortraitNeighbor([],videos,'sofia','practice',1),{id:'merlin',mode:'practice'})
 assert.equal(greetingPortraitNeighbor(['mira'],[],'mira','coach',1),null)
 assert.equal(greetingPortraitNeighbor(coaches,videos,'missing','coach',1),null)
 assert.equal(greetingPortraitNeighbor(coaches,videos,'merlin','coach',0),null)
 assert.deepEqual(greetingPortraitNeighbor(['mira'],['mira'],'mira','coach',1),{id:'mira',mode:'practice'})
 assert.deepEqual(greetingPortraitNeighbor(['mira'],['mira'],'mira','practice',1),{id:'mira',mode:'coach'})
})

test('portrait boundary switches public URL mode, or in-place for the same coach',()=>{
 const greeting=read('components/my-coach-greeting-gate.jsx')
 const source=greeting.slice(greeting.indexOf(' function switchCoach('),greeting.indexOf(' function beginSwipe('))
 const run=Function('scope','direction','with(scope){'+source+';switchCoach(direction)}')
 const ref=current=>({current})
 for(const [personaId,mode,direction,coachIds,practiceIds,expected] of [
  ['alex','coach',1,['merlin','alex'],['merlin','mira'],['merlin','practice']],
  ['mira','practice',1,['merlin','alex'],['merlin','mira'],['merlin','coach']],
  ['merlin','coach',-1,['merlin','alex'],['merlin','mira'],['mira','practice']],
  ['merlin','practice',-1,['merlin','alex'],['merlin','mira'],['alex','coach']],
  ['mira','coach',1,['mira'],['mira'],['mira','practice']],
  ['mira','practice',1,['mira'],['mira'],['mira','coach']],
 ]){
  const events=[]
  const scope={URL,canSwitch:true,portraitFeed:true,categoryRoster:(category,selected)=>{assert.equal(category,'relax');return selected==='coach'?coachIds:practiceIds},
   chosen:ref(false),switching:ref(false),gate:{busy:false},categoryDialog:ref(null),
   practice:{mode,category:'relax',choose:next=>events.push(['mode',next]),nextHref:(href,id,next,category)=>{events.push(['route',id,next,category]);return href}},
   PUBLIC_COACH_RAIL_IDS:coachIds,personaId,lang:'ru',greetingCoachNeighbor,greetingPortraitNeighbor,
   coachSessionHref:(lang,id)=>'/'+lang+'/coaching/sessions?coach='+id,clarityCoachHref:href=>href,
   clarityDay:null,courseRunId:null,goalTopic:null,businessLesson:null,businessRunId:null,
   touchOrigin:ref(null),shortGreetingReveal:ref(null),clearTimeout:()=>{},audioRun:ref(0),
   detachAudio:ref(()=>events.push('detach')),player:ref({cancel:()=>events.push('cancel')}),
   setGreetingStarted:()=>{},setPhase:()=>{},setError:()=>{},setAudioActive:()=>{},
   stopPortraitGreeting:()=>events.push('stop'),flushSync:fn=>fn(),
   window:{location:{origin:'https://example.test'}},expressIntent:null,quickLanding:true,catalogIntroEntry:false,
   coachPresentationHref,selectedPresentationFormat:null,
   router:{push:href=>events.push(href)}
  }
  run(scope,direction)
  if(expected[0]===personaId){
   assert.deepEqual(events,['stop',['mode',expected[1]]])
   assert.equal(scope.switching.current,false)
  }else{
   assert.deepEqual(events,['detach','cancel',['route',expected[0],expected[1],'relax'],'/ru/coaching/sessions?coach='+expected[0]])
   assert.equal(scope.switching.current,true)
  }
 }
})
