import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'
import {getCoachCourseLaunch,coachCourseLaunchHref,normalizeLaunchCoach,courseLaunchNeighbor,courseLaunchPresentation} from '../lib/coach-course-launch.mjs'
import {coachGreetingIntent,projectCourseSession,resolveSavedCoachSession,validBoundClarityStart,projectClarityCard,resolvePrimaryCoachEntry,projectPrimarySessionProgress} from '../lib/coach-course-session-progress.mjs'
import {courseCoachChoice,verifyCourseCoachChoice} from '../lib/app/coach-course-choice.mjs'
import {isUnifiedMobileDockAppPath,unifiedMobileDockActive} from '../lib/unified-mobile-dock.mjs'
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')

function courseProgressFixture({sessionMayBePresent,bootstrapError=false,clock=null}){
 const source=read('components/my-coach-course-launch.jsx')
 const parsed=ts.createSourceFile('course.jsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX)
 const hook=parsed.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='useCourseSessionProgress')
 assert.ok(hook,'exercise the actual course progress hook')
 const effects=[],calls=[],listeners=new Map()
 let value=null
 const invokeProgress=runInNewContext('('+hook.getText(parsed)+')',{
  useState:initial=>{value=initial;return [value,next=>{value=next}]},
  useEffect:effect=>effects.push(effect),AbortController,projectCourseSession,
  document:{visibilityState:'visible',addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)},
  window:{addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)},
  appFetch:async(path,_body,_method,options)=>{
   calls.push({path,options})
   if(path.startsWith('bootstrap')){if(bootstrapError)throw new Error('SIGN_IN_REQUIRED');return {account:{id:'verified-owner'}}}
   return {clock}
  },
 })
 invokeProgress('clarity',3,true,sessionMayBePresent)
 const cleanups=effects.map(effect=>effect())
 return {calls,get value(){return value},settled:()=>new Promise(resolve=>setImmediate(resolve)),
  restore:()=>listeners.get('pageshow')?.({persisted:true}),dispose:()=>cleanups.forEach(cleanup=>cleanup?.())}
}

test('public course visitors do not request private bootstrap or invent zero progress',async()=>{
 for(const sessionMayBePresent of [false,undefined]){
  const fixture=courseProgressFixture({sessionMayBePresent})
  await fixture.settled();fixture.restore();await fixture.settled()
  assert.deepEqual(fixture.calls,[])
  assert.equal(fixture.value,null)
  fixture.dispose()
 }
})
test('a possible course session still verifies the owner before reading its clock',async()=>{
 const fixture=courseProgressFixture({sessionMayBePresent:true,clock:{complete:false,currentDay:1,days:[
  {day:1,status:'paused',elapsedMs:600000,remainingMs:600000},
  {day:2,status:'not_started',elapsedMs:0,remainingMs:1200000},
  {day:3,status:'not_started',elapsedMs:0,remainingMs:1200000},
 ]}})
 await fixture.settled()
 assert.deepEqual(fixture.calls.map(call=>call.path),['bootstrap?view=portrait','clarity-course/clock'])
 assert.equal(fixture.calls[1].options.accountId,'verified-owner')
 assert.deepEqual(fixture.value,{session:1,percent:50,complete:false})
 fixture.dispose()
 const rejected=courseProgressFixture({sessionMayBePresent:true,bootstrapError:true})
 await rejected.settled()
 assert.equal(rejected.calls.length,1,'a cookie hint cannot authorize the clock request')
 assert.equal(rejected.value,null)
 rejected.dispose()
})

test('the course page passes only a server cookie-presence hint and ignores PKCE cookies',async()=>{
 const compiled=ts.transpileModule(read('app/[locale]/my-coach/programs/[program]/page.jsx'),{
  compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX},
 }).outputText
 for(const [cookieList,expected] of [
  [[],false],[[{name:'hh-app-auth-code-verifier',value:'synthetic-pkce'}],false],
  [[{name:'hh-app-auth',value:''}],false],[[{name:'hh-app-auth',value:'synthetic-token'}],true],
  [[{name:'hh-app-auth.0',value:'synthetic-chunk'}],true],
  [[{name:'unrelated',value:'synthetic-token'}],false],
 ]){
  const compiledModule={exports:{}}
  const modules={
   'react/jsx-runtime':{jsx:(type,props)=>({type,props})},
   'next/navigation':{notFound(){throw new Error('NOT_FOUND')},permanentRedirect(){throw new Error('REDIRECT')}},
   'next/headers':{cookies:async()=>({getAll:()=>cookieList})},
   '@/data/site-metadata':{},'@/lib/coach-program-comparison.mjs':{},
   '@/lib/coach-course-launch.mjs':{getCoachCourseLaunch,normalizeLaunchCoach,coachCourseLaunchHref},
   '@/components/my-coach-course-launch':{default:'course'},
  }
  runInNewContext(compiled,{module:compiledModule,exports:compiledModule.exports,
   require:name=>{assert.ok(Object.hasOwn(modules,name),name);return modules[name]},
  })
  const rendered=await compiledModule.exports.default({params:Promise.resolve({locale:'en',program:'clarity'}),searchParams:Promise.resolve({})})
  assert.equal(rendered.props.sessionMayBePresent,expected)
  assert.doesNotMatch(JSON.stringify(rendered.props),/synthetic-(?:pkce|token|chunk)/)
 }
})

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
 assert.ok(landing.includes("'/my-coach/programs'"))
 assert.match(landing,/data-my-coach-program-details/)
 assert.doesNotMatch(landing,/data-my-coach-free-course/)
 assert.match(comparison,/coachCourseLaunchHref\(lang,p\.id,coach\)/)
 assert.match(page,/normalizeLaunchCoach\(query\?\.coach\)/)
 assert.match(view,/data-my-coach-hero=\{selected\.id\}/)
 assert.match(view,/data-course-coach-choice=\{id\}/)
 assert.match(view,/course\.available&&course\.id==='clarity'/)
 assert.match(view,/coachCourseEntryHref\(lang,course.id,selected.id\)/)
 assert.match(view,/<Link href=\{startHref\} data-course-greeting-start/)
 assert.match(view,/data-course-greeting-start data-course-selected-coach=\{selected\.id\}/)
 assert.doesNotMatch(view,/<ClarityStartLink/)
 const greeting=read('components/my-coach-greeting-gate.jsx')
 assert.match(greeting,/query\?\.get\('greetingProgram'\)/)
 assert.match(greeting,/<ClarityStartLink locale=\{lang\} coachId=\{personaId\}/)
 assert.ok(view.indexOf('id="course-coach-rail"')<view.indexOf('data-course-session-details'))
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

test('archive-only query accepts the exact version and archive flag in either order',()=>{
 const route=read('app/api/coaching/intro/[locale]/[coach]/route.js')
 const match=route.match(/if\s*\(\s*archiveOnly\s*\)\s*\{\s*if\s*\(\s*!\s*\/(.+?)\/\s*\.test\s*\(\s*url\.search\s*\)/)
 assert.ok(match,'The archive-only branch validates the complete raw query')
 const re=new RegExp(match[1])
 for(const v of [2,3,4,5,6,7,8,9]){
  for(const query of ['?v='+v+'&archive=1','?archive=1&v='+v])assert.equal(re.test(query),true,query)
 }
 for(const bad of ['v=4&archive=1','?v=1&archive=1','?archive=1&v=10','?v=4&archive=2',
  '?v=4&archive=1&archive=1','?archive=1&v=4&v=4','?v=4&archive=1&text=hello','?v=4',
  '?%61rchive=1&v=4','?archive=%31&v=4','?archive=1&v=%34'])assert.equal(re.test(bad),false,bad)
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
 assert.ok(view.indexOf('data-course-nav')<view.indexOf('className={styles.intro}'))
 assert.match(css,/\.courseNav\{display:flex;align-items:center;justify-content:space-between;/)
})

test('greeting course metadata is real and course selection wraps without changing coach',()=>{
 for(const lang of ['en','ru','es']){
  const p=courseLaunchPresentation(lang,getCoachCourseLaunch(lang,'clarity').course)
  assert.equal(p.bonus,({en:'18 Daybook practices',ru:'Практик в дневнике: 18',es:'18 prácticas en el diario'})[lang])
  assert.match(p.duration,/3.*20/)
  assert.equal(courseLaunchPresentation(lang,getCoachCourseLaunch(lang,'business').course).bonus,null)
 }
 assert.equal(courseLaunchPresentation('ru',getCoachCourseLaunch('ru','clarity').course).title,'Ясность цели')
 assert.equal(courseLaunchNeighbor('clarity',-1),'acquaintance')
 assert.equal(courseLaunchNeighbor('clarity',1),'goal')
 assert.equal(courseLaunchNeighbor('self-discovery',1),'acquaintance')
})

test('old personal review ribbon is excluded from program launch and greeting routes in all locales',()=>{
 const source=read('components/sitewide-antistress-banner.tsx')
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
 const action=gate.split('function choosePrimarySession(startVoice=false){')[1].split('function showTopics')[0]
 assert.match(action,/chooseSession\(selectedTopic,\{startVoice\},mainEntry\)/)
 assert.match(gate,/if\(entry.kind==='resume'&&onResumeSession\)\{void onResumeSession\(entry.item\);return\}/)
 assert.match(gate,/data-coach-greeting-start disabled=\{primaryDisabled\} onClick=\{\(\)=>choosePrimarySession\(\)\}/)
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
