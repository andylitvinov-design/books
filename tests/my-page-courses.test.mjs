import {test} from 'node:test'
import assert from 'node:assert/strict'
import {savedCoachCourseGroup,savedCoachCourseTitle,coursePercent,summarizeMyPageCourses,summarizeClarityRuns,combineMyPageCourses} from '../lib/app/my-page-courses.mjs'
test('only started owned courses; completion differs from saved position',()=>{
 const rows=summarizeMyPageCourses({growth:{courses:[{id:'a',stage:4,status:'active',completedLessons:2,durationDays:14},{id:'b',stage:0},{id:'c',stage:4,status:'completed',completedLessons:14,durationDays:14}]},reiki:{enrolled:true,slideId:'b',status:'active'},sequence:['a','b','c'],business:{course:{startedAt:'2026-11-01',days:{1:{done:true},2:{done:false}}}},protocols:{protocols:[{id:'p',courseSessionId:'goal_result',completedAt:'2026-11-01',provenance:'client_reviewed_dialogue',turns:[{content:'PRIVATE'}]}]}})
 assert.deepEqual(rows.map(c=>c.percent),[14,100,33,1,null])
 assert.equal(JSON.stringify(rows).includes('PRIVATE'),false)
 assert.deepEqual(summarizeMyPageCourses({reiki:{enrolled:false}}),[])
 assert.equal(coursePercent(3,3),99)
 assert.equal(coursePercent(4,3),null)
})
test('independent coaching runs use total server time and do not show ready unstarted purchases',()=>{
 const runs=[{id:'r1',ordinal:1,status:'in_progress',days:[{},{},{}],totalElapsedMs:1800000,currentDay:2},{id:'r2',ordinal:2,status:'ready',days:[{},{},{}],totalElapsedMs:0},{id:'r3',ordinal:3,status:'completed',days:[{},{},{}],totalElapsedMs:3600000}]
 assert.deepEqual(summarizeClarityRuns(runs).map(c=>[c.id,c.percent]),[['r1',50],['r3',100]])
 assert.equal(combineMyPageCourses([{key:'x',state:'closed'}],runs).at(0).id,'r1')
})

import {getCourseProgram} from '../lib/inner-growth/course-programs.js'
import {readFileSync} from 'node:fs'
test('My Page requires onboarding for reads and writes, then uses the chosen profile name',async()=>{
 const source=readFileSync(new URL('../lib/app/my-page.js',import.meta.url),'utf8')
 const actor={id:'owner',displayName:'OAuth name'}
 const run=async(state,action=null)=>{
  let calls=0
  const query=async(sql,args)=>{
   assert.equal(args[0],actor.id)
   if(++calls===1){
    assert.match(sql,/select onboarding_state,display_name from app.accounts where id=\$1 and status='active' for share/)
    return {rows:state?[{onboarding_state:state,display_name:'Chosen name'}]:[]}
   }
   assert.equal(state,'active')
   return {rows:sql.includes('count(*)')?[{n:0}]:[]}
  }
  const repo=Function('transaction','randomBytes','AppError',source.replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn {getMyPage,changeMyPage}')(
    async(_,user,read)=>{assert.equal(user,actor);return read({query})},()=>Buffer.alloc(4),Error)
  return action?repo.changeMyPage({},actor,{action}):repo.getMyPage({},actor)
 }
 for(const action of [null,'addPost']){
  await assert.rejects(run('new',action),/CONSENT_REQUIRED/)
  await assert.rejects(run(null,action),/ACCOUNT_UNAVAILABLE/)
 }
 assert.equal((await run('active')).suggested.name,'Chosen name')
})
test('My Page is the private course hub; real goal selection and saved lesson routing survive',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const courses=read('components/app/my-page-courses.jsx'),goal=read('components/app/profile-goal-console.jsx'),dashboard=read('components/app/profile-space-dashboard.jsx'),dock=read('lib/unified-mobile-dock.mjs')
 assert.ok(courses.includes('aria-expanded={expanded} aria-controls={region}'))
 assert.ok(courses.includes('hidden={!expanded}>{expanded&&content}'))
 assert.ok(courses.includes('guideGoalV2Progress(goalSnapshot?.entries,id)'))
 assert.ok(courses.includes('selectedGoalId={c.id} cabinetSnapshot={snapshot}'))
 assert.ok(goal.includes('goals.find(goal => String(goal.id) === selectedGoalId)'))
 assert.ok(goal.includes('goalV2DaybookHref(root, goalId, next.week, next.step)'))
 assert.ok(dashboard.includes('if (accountId && !embeddedSection) return <Link'))
 assert.ok(dock.includes('case "profile": return prefix+"/my-page";'))
 assert.ok(courses.includes("data-my-page-courses"))
 assert.ok(courses.includes("accountId,signal:controller.signal"))
})

test('guest cabinet does not require login for public program discovery or MyVideo',()=>{
 const source=readFileSync(new URL('../components/app/my-page-client.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('data-my-page-google'))
 assert.ok(source.includes('data-my-page-discover'))
 assert.ok(source.includes('data-my-page-my-video'))
 assert.ok(source.includes("status==='ready'&&data"))
})

test('My Page keeps public navigation available during private API errors without pretending the user is signed out',()=>{
 const source=readFileSync(new URL('../components/app/my-page-client.jsx',import.meta.url),'utf8')
 const fallback=source.slice(source.indexOf("status==='guest'||status==='error'"),source.indexOf("{notice?"))
 assert.ok(fallback.includes('data-my-page-public-fallback={status}'))
 assert.ok(fallback.includes("status==='error'?"))
 assert.ok(fallback.includes('onClick={()=>void load()}'))
 assert.ok(fallback.includes('data-my-page-discover'))
 assert.ok(fallback.includes('data-my-page-my-video'))
 assert.ok(fallback.includes("+'/holistic-support/mandala'"))
 assert.ok(source.includes("err?.code==='SIGN_IN_REQUIRED'?'guest':'error'"))
 assert.ok(source.includes("status==='ready'&&data"))
 const profile=readFileSync(new URL('../components/app/profile-personal-summary.jsx',import.meta.url),'utf8')
 assert.match(profile, /<Link href=\{'\/'\+language\+'\/holistic-support\/mandala'\}[^>]*data-my-page-my-video>/)
})

import {coachCourseEntryHref} from '../lib/coaching/course-catalog.mjs'
import {programDaybookPath} from '../lib/app/program-daybook-entry.mjs'
import {safePageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs'
import {summarizeDiscoveryCoverage} from '../lib/app/my-page-courses.mjs'
test('Self Discovery catalogue coverage is ongoing, private and based on actual measurements',()=>{
 assert.equal(summarizeDiscoveryCoverage({done:0,total:100,axes:0,attempts:0}),null)
 assert.deepEqual(summarizeDiscoveryCoverage({done:4,total:100,axes:8,attempts:7}),{key:'self-discovery',kind:'self-discovery',state:'active',done:4,total:100,axes:8,percent:4})
 assert.equal(summarizeDiscoveryCoverage({done:0,total:100,axes:1,attempts:0}).percent,0)
 assert.equal(summarizeDiscoveryCoverage({done:100,total:100,axes:16,attempts:110}).state,'active')
 assert.equal(summarizeDiscoveryCoverage({done:2,total:1,axes:0,attempts:2}),null)
 assert.equal(summarizeDiscoveryCoverage({done:0,total:1,axes:17,attempts:0}),null)
})

test('Self Discovery is an independent expandable cabinet course and shows measured catalogue coverage',()=>{
 const source=readFileSync(new URL('../components/app/my-page-courses.jsx',import.meta.url),'utf8')
 const view=readFileSync(new URL('../components/app/my-page-course-view.js',import.meta.url),'utf8')
 assert.ok(view.includes("case 'self-discovery':"))
 assert.ok(source.includes("COACH_COURSE_IDS.map(id=>"))
 assert.ok(source.includes("coachCourseEntryHref(lang,id)"))
 assert.ok(source.includes('Test catalogue coverage'))
 assert.ok(view.includes("historyHref:root+'/app/daybook/self-discovery?theme=all&view=results'"))
 assert.ok(source.includes('return expand(c.key,view,c.percent,status,label,content,c.kind)'))
})


test('My Courses offers both assessments during goal errors and keeps course results separate from full history',()=>{
 const ui=readFileSync(new URL('../components/app/my-page-courses.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes('const canExplore=Boolean(current&&goalSnapshot)'))
 assert.ok(ui.includes('canExplore&&!current.partial&&!goalSnapshot.error&&<p'))
 const source=readFileSync(new URL('../components/app/my-page-course-view.js',import.meta.url),'utf8')
 const courseView=Function('coachCourseEntryHref','BookOpen',source.replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\nreturn courseView')(coachCourseEntryHref,()=>null)
 assert.ok(ui.includes('const action=<Link href={view.href}'))
 assert.ok(ui.includes("href={view.href+'&tab=results'} prefetch={false}>{assessment.results}"))
 assert.ok(ui.includes("href={view.historyHref} prefetch={false}>{assessment.history}"))
 assert.ok(ui.includes("key:'new:business-efficiency',art:'business',title:assessment.business,detail:assessment.detail,href:programDaybookPath(lang,'business-efficiency')"))
 for(const locale of ['ru','en','es']){
  const discovery=coachCourseEntryHref(locale,'self-discovery')
  const business=programDaybookPath(locale,'business-efficiency')
  const card=courseView(summarizeDiscoveryCoverage({done:3,total:130,axes:2,attempts:4}),locale)
  assert.equal(card.href,discovery)
  assert.ok(card.detail.includes('3/130'))
  assert.equal(card.historyHref,'/'+locale+'/app/daybook/self-discovery?theme=all&view=results')
  assert.equal(discovery,programDaybookPath(locale,'self-discovery-v13'))
  assert.equal(discovery,'/'+locale+'/app/daybook/self-discovery?version=13')
  assert.equal(business,'/'+locale+'/app/daybook/courses/business-efficiency')
  assert.equal(safePageAuthReturnPath(discovery+'&tab=results','self-discovery-v13-daybook',locale),true)
  assert.equal(safePageAuthReturnPath(business,'business-efficiency-daybook',locale),true)
  assert.notEqual(business,programDaybookPath(locale,'business'))
 }
})

test('Spanish public program discovery stays localized without changing private cabinet bookmarks',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const route=read('app/[locale]/app/portrait/page.jsx')
 assert.ok(route.includes("query.discover === 'programs' && Object.keys(query).length === 1"))
 assert.ok(route.includes('<ProfileSpaceDashboard locale="es" root="/en/app" accountId={null}/>'))
 assert.ok(route.includes("englishCabinetTarget(['portrait'], query)"))
 assert.ok(read('components/app/my-page-client.jsx').includes("href={'/'+locale+'/my-coach/programs'}"))
 assert.ok(read('components/app/clarity-program.jsx').includes("href={'/'+lang+'/my-coach/programs'}"))
})

import {summarizeAntiStressRuns} from '../lib/app/my-page-courses.mjs'
test('therapy run progress uses only exact verified 45-minute course records',()=>{
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0'),sessions=['anti_stress_ground','anti_stress_calm','anti_stress_resource']
 const run={id:id(1),programId:'anti-stress-three-session',programType:'therapy',status:'in_progress',totalElapsedMs:1350000,days:sessions.map((sessionId,i)=>({sessionId,protocolId:id(i+2),elapsedMs:[900000,450000,0][i],status:['time_limit','paused','not_started'][i]}))}
 assert.deepEqual(summarizeAntiStressRuns([run,run]).map(c=>[c.percent,c.state,c.day]),[[50,'paused',2]])
 assert.deepEqual(summarizeAntiStressRuns([{...run,totalElapsedMs:1},{...run,status:'completed'},{...run,programType:'coaching'},{...run,status:'ready'}]),[])
 const done={...run,status:'completed',totalElapsedMs:2700000,days:run.days.map(d=>({...d,elapsedMs:900000,status:'time_limit'}))}
 assert.equal(summarizeAntiStressRuns([done])[0].percent,100)
})

test('approved compact My Page dashboard preserves owner-scoped data and real course disclosures',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const profile=read('components/app/profile-personal-summary.jsx'),courses=read('components/app/my-page-courses.jsx'),css=read('components/app/profile-personal-summary.module.css'),courseCss=read('components/app/my-page-courses.module.css'),client=read('components/app/my-page-client.jsx'),help=read('components/sitewide-ihelp.tsx')
 const daybook=read('components/app/my-page-daybook.jsx')
 for(const marker of ['data-my-page-dashboard-grid','data-my-page-overall-progress','data-my-page-sessions','data-my-page-settings'])assert.ok(profile.includes(marker))
 assert.ok(daybook.includes('data-my-page-today'))
 assert.ok(profile.includes('<MyPageDaybook'))
 assert.ok(profile.includes("currentDaily?.intention?.actionIds"))
 assert.ok(profile.includes("daily?.owner===accountId"))
 assert.ok(profile.includes("courseSummary?.owner===accountId"))
 assert.ok(profile.includes("x?.provenance==='client_reviewed_dialogue'"))
 assert.ok(courses.includes("c.state==='completed'"))
 assert.ok(courses.includes("complete&&eligible.length?Math.round(100*done/eligible.length):null"))
 assert.ok(courses.includes("hidden={!expanded}>{expanded&&content}"))
 assert.ok(courses.includes("data-course-art={art}"))
 assert.ok(css.includes(".shortcuts{grid-template-columns:repeat(4,minmax(0,1fr))"))
 assert.ok(css.includes(".profileCards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))"))
 assert.ok(courseCss.includes('min-height:62px'))
 assert.ok(client.includes('data-my-page-inline-help'))
 assert.ok(help.includes('[data-my-page-inline-help]'))
 assert.ok(client.includes('data-my-page-private-feed'))
})

import {selectLastCoachSession} from '../lib/app/my-page-session-history.mjs'
test('Last Session includes active saved drafts without claiming review or leaking transcript',()=>{
 const reviewed={id:'a',personaId:'mira',completedAt:'2026-11-25T10:00:00Z',provenance:'client_reviewed_dialogue',turns:[{content:'PRIVATE'}]}
 const draft={id:'b',personaId:'max',updatedAt:'2026-11-26T10:00:00Z',startedAt:'2026-11-26T09:58:00Z',turnCount:3,durationSeconds:120,courseSessionId:'life_direction'}
 assert.equal(selectLastCoachSession([], [draft]).status,'draft')
 assert.equal(selectLastCoachSession([], [draft]).startedAt,draft.startedAt)
 assert.equal(selectLastCoachSession([], [{...draft,startedAt:'2026-11-27'}]).startedAt,null)
 assert.equal(selectLastCoachSession([], [{...draft,startedAt:undefined}]).startedAt,null)
 assert.equal(selectLastCoachSession([reviewed], [draft]).id,'b')
 assert.equal(selectLastCoachSession([reviewed], [{...draft,id:'a'}]).status,'reviewed')
 assert.equal(selectLastCoachSession(null, [{...draft,turnCount:0}]),null)
 assert.equal(selectLastCoachSession([], [{...draft,updatedAt:'invalid'}]),null)
 assert.equal(JSON.stringify(selectLastCoachSession([reviewed],[])).includes('PRIVATE'),false)
 const source=readFileSync(new URL('../components/app/profile-personal-summary.jsx',import.meta.url),'utf8')
 assert.ok(source.includes('/api/app/my-coach/draft?view=summary'))
 assert.ok(source.includes('selectLastCoachSession(reviewed,drafts)'))
 assert.ok(source.includes('daily?.owner===accountId'))
})

import {coachArchiveSessionMetadata} from '../lib/app/coach-archive-session-metadata.mjs'
test('private archive shows real start date and recorded duration for drafts and reviewed sessions',()=>{
 const p={personaId:'mira',courseSessionId:'introductory',startedAt:'2026-11-25T10:00:00Z',completedAt:'2026-11-25T10:05:00Z',durationSeconds:125,turns:[{content:'PRIVATE'}]}
 const m=coachArchiveSessionMetadata(p,'2026-11-26T10:00:00Z')
 assert.deepEqual(m,{date:p.startedAt,dateKind:'start',duration:'2:05',personaId:'mira',courseSessionId:'introductory'})
 assert.equal(coachArchiveSessionMetadata(p).date,p.startedAt)
 assert.equal(coachArchiveSessionMetadata({durationSeconds:null},p.completedAt).dateKind,'saved')
 assert.equal(coachArchiveSessionMetadata({durationSeconds:7201}).duration,null)
 assert.equal(coachArchiveSessionMetadata({startedAt:'2026-11-26'},'2026-11-25').date,'2026-11-25')
 assert.equal(coachArchiveSessionMetadata({}).date,null)
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 assert.ok(read('components/app/my-coach-draft-archive.jsx').includes('<CoachSessionArchiveHeader protocol={p}'))
 assert.ok(read('components/app/my-coaching-plan.jsx').includes('<CoachSessionArchiveHeader protocol={protocol} locale={lang} reviewed/>'))
})

test('Daybook and Profile share owned data and retain real profile disclosures',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const view=read('components/app/profile-personal-summary.jsx')
 const client=read('components/app/my-page-client.jsx')
 const daybook=read('components/app/my-page-daybook.jsx')
 const landmarks=['<MyPageDaybook','className={styles.hero}','data-my-page-dashboard-grid','<MyPageCourses']
 const positions=landmarks.map(landmark=>view.indexOf(landmark))
 assert.ok(positions.every((offset,i)=>offset>=0&&(i===0||offset>positions[i-1])))
 for(const marker of ['my-courses','my-wellbeing','my-sessions','my-reports','my-resources','my-settings'])assert.ok(view.includes("'"+marker+"'"))
 for(const panel of ['my-profile','my-sessions','my-reports','my-settings','my-resources'])assert.ok(view.includes('id="'+panel+'"'))
 assert.ok(view.includes("hidden={daybookMode||section!=='my-courses'}"))
 assert.ok(view.includes('hidden={daybookMode}'))
 assert.ok(daybook.includes('data-daybook-resume'))
 assert.ok(daybook.includes('data-daybook-task="journal"'))
 assert.ok(client.includes('id="my-journal"'))
 assert.ok(client.includes("window.addEventListener('hashchange',readSection)"))
 assert.ok(client.includes("section==='my-page-name'"))
})

test('archive groups keep historical topics separate from the current three- and eight-session courses',()=>{
 const title=id=>savedCoachCourseTitle(savedCoachCourseGroup(id),'ru')
 assert.equal(title('goal_result'),'Достижение цели (бизнес-коучинг)')
 assert.equal(title('goal_v2_1'),'Моя цель — от видения к самореализации')
 assert.equal(savedCoachCourseGroup('goal_result'),'goal')
 assert.equal(savedCoachCourseGroup('goal_v2_8'),'goal_v2')
 const sessions=['goal_result','goal_v2_1','goal_v2_2'].map((courseSessionId,i)=>({id:'p'+i,courseSessionId,completedAt:'2026-12-01',provenance:'client_reviewed_dialogue'}))
 assert.deepEqual(summarizeMyPageCourses({protocols:{protocols:sessions}}).map(({group,done,percent})=>({group,done,percent})),[{group:'goal',done:1,percent:null},{group:'goal_v2',done:2,percent:null}])
 const view=readFileSync(new URL('../components/app/my-page-course-view.js',import.meta.url),'utf8')
 assert.ok(view.includes("goalV2DaybookHref(root+'/app',c.id,c.progress.next.week,c.progress.next.step)"))
 assert.equal(savedCoachCourseGroup('clarity_day_3'),'clarity')
 assert.equal(title('clarity_day_3'),'Basic Coaching')
 assert.equal(title('anti_stress_ground'),'Антистресс: опора')
 assert.match(title('clarity_support'),/архивные темы/)
 assert.match(title('business_strategy'),/архивные темы/)
 assert.equal(title('unknown'),'')
})

test('My Courses recognizes the skills curriculum without relabelling independent personalized presets',()=>{
 const base={id:'skills',stage:1,focusTags:getCourseProgram('stress').focusTags}
 const preset={...base,id:'preset',presetId:'calm_balance'}
 const courses=summarizeMyPageCourses({growth:{courses:[base,preset]}})
 assert.deepEqual(courses.map(row=>row.courseId),['anti-stress-skills',null])
})

test('My Page keeps co-mounted profile forms distinct',()=>{
 const profile=readFileSync(new URL('../components/app/profile-personal-summary.jsx',import.meta.url),'utf8')
 assert.match(profile,/<MyPageClientProfile key=\{'client-profile:'\+\(accountId\|\|'guest'\)\}/)
 assert.match(profile,/<MyPageAcquaintanceProfile key=\{'acquaintance-profile:'\+accountId\}/)
})

import {readGreetingCourseHistory} from '../lib/coaching/greeting-course-runs.mjs'

test('greeting preserves independent authenticated enrollments, units and history across sources',async()=>{
 const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
 const owner=id(500),sessionIds=['anti_stress_ground','anti_stress_calm','anti_stress_resource']
 const days=sessionIds.map((sessionId,i)=>({day:i+1,sessionId,protocolId:id(30+i),elapsedMs:i?0:300000,status:i?'not_started':'paused',context:'private'}))
 const therapy={id:id(10),programId:'anti-stress-three-session',programType:'therapy',status:'in_progress',totalElapsedMs:300000,days}
 const [card]=summarizeAntiStressRuns([therapy])
 assert.equal(card.percent,11)
 assert.deepEqual(card.days.map(d=>[d.protocolId,d.targetMs]),days.map(d=>[d.protocolId,900000]))
 assert.ok(!JSON.stringify(card).includes('private'))
 const others=['growth','reiki','business','self-discovery'].map(kind=>({kind,key:kind,state:'active'}))
 const saved={accountId:owner,courses:[card,card,...others,{kind:'legacy',key:'legacy',state:'saved'},{kind:'growth',key:'archived',state:'closed'}],
   coursePurchases:[{id:id(60),status:'paid'}],therapyNextCursor:id(9),therapyPresentation:{title:{en:'Inner Balance'}},partial:true,courseHistoryIncomplete:false}
 const clarityDays=days.map((d,i)=>({...d,protocolId:id(40+i),remainingMs:1200000-d.elapsedMs}))
 const run={id:id(4),access:'free',ordinal:1,status:'in_progress',totalElapsedMs:300000,currentDay:1,days:clarityDays}
 const results={'clarity-course/runs':{runs:[run],nextCursor:null,hasMore:false},'my-page?view=enrollments':saved,
   ['anti-stress/session?view=catalog&before='+id(9)]:{runs:[{...therapy,id:id(8)}],nextCursor:null}}
 const calls=[]
 const read=async(path,body,method,options)=>{
   calls.push(path);assert.equal(body,undefined);assert.equal(method,'GET');assert.equal(options.accountId,owner)
   return results[path]
 }
 const first=await readGreetingCourseHistory(read,owner)
 assert.deepEqual(first.cards.map(c=>[c.id,c.percent,c.targetMs]),[[id(4),8,3600000]])
 assert.deepEqual(first.owned.map(c=>c.key),[card.key,...others.map(c=>c.key)])
 assert.equal(first.incomplete,false)
 const next=await readGreetingCourseHistory(read,owner,undefined,first)
 assert.deepEqual(next.owned.map(c=>c.key),[card.key,...others.map(c=>c.key),'therapy:'+id(8)])
 assert.equal(next.therapyCursor,null)
 assert.deepEqual(next.therapyPresentation,saved.therapyPresentation)
 assert.equal(calls.length,3)
 const mismatch=async path=>path==='my-page?view=enrollments'?{...saved,accountId:id(501)}:results[path]
 await assert.rejects(readGreetingCourseHistory(mismatch,owner),{message:'ACCOUNT_CHANGED'})
 const unavailable=async path=>{if(path==='clarity-course/runs')throw Object.assign(Error(),{status:503});return results[path]}
 const partial=await readGreetingCourseHistory(unavailable,owner)
 assert.equal(partial.cards.length,0);assert.equal(partial.owned.length,5);assert.equal(partial.incomplete,true)
 const revoked=async()=>{throw Object.assign(Error('SIGN_IN_REQUIRED'),{status:401})}
 await assert.rejects(readGreetingCourseHistory(revoked,owner,undefined,first),{message:'SIGN_IN_REQUIRED'})
 const repeat=await readGreetingCourseHistory(async()=>({runs:[{...therapy,id:id(9)}],nextCursor:id(9)}),owner,undefined,first)
 assert.equal(repeat.incomplete,true);assert.equal(repeat.owned.length,first.owned.length);assert.equal(repeat.therapyCursor,id(9))
})

test('Business history paginates exact paid runs without conflating the 90-day workbook',async()=>{
 const owner='00000000-0000-4000-8000-000000000099'
 const before='00000000-0000-4000-8000-000000000002'
 const id='00000000-0000-4000-8000-000000000001'
 const workbook={kind:'business',state:'active',key:'business'}
 const course={kind:'business-coaching',state:'active',key:'business-coaching:'+id,id,day:3,done:1,total:8,percent:12}
 const calls=[]
 const load=async(path,body,method,{accountId})=>{
  calls.push(path);assert.equal(method,'GET');assert.equal(accountId,owner)
  if(path==='clarity-course/runs')return {runs:[],nextCursor:null,hasMore:false}
  if(path==='my-page?view=enrollments')return {accountId,courses:[workbook],businessNextCursor:before}
  if(path==='my-page?view=enrollments&beforeBusiness='+before)return {accountId,courses:[course],businessNextCursor:null}
  throw Error('unexpected path')
 }
 const first=await readGreetingCourseHistory(load,owner)
 assert.deepEqual(first.owned,[workbook])
 const last=await readGreetingCourseHistory(load,owner,undefined,first)
 assert.deepEqual(last.owned,[workbook,course]);assert.equal(last.businessCursor,null);assert.equal(last.incomplete,false)
 assert.equal(calls.length,3)
 const repeated=await readGreetingCourseHistory(async()=>({accountId:owner,courses:[course],businessNextCursor:before}),owner,undefined,first)
 assert.equal(repeated.incomplete,true);assert.deepEqual(repeated.owned,[workbook]);assert.equal(repeated.businessCursor,before)
})

test('Profile landing follows the photo-first mockup without hiding the real private panels or fabricating identity',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const profile=read('components/app/profile-personal-summary.jsx'),client=read('components/app/my-page-client.jsx'),css=read('components/app/profile-personal-summary.module.css'),route=read('app/api/app/my-page/route.js')
 const hero=profile.slice(profile.indexOf('data-profile-hero'),profile.indexOf('data-my-page-dashboard-grid'))
 assert.match(hero,/data-has-photo/)
 assert.match(hero,/referrerPolicy="no-referrer"/)
 assert.match(hero,/href="#my-profile"/)
 assert.doesNotMatch(hero,/data-my-page-dashboard-shortcuts/)
 assert.match(profile,/id="my-profile"[\s\S]*data-my-page-dashboard-shortcuts/)
 assert.match(profile,/summary\?\.goalCount/)
 assert.match(profile,/summary\.percent\+'%'/)
 assert.match(client,/section==='my-settings'\?data\?\.accountId:null/)
 assert.match(profile,/id="my-settings"[\s\S]*data-my-page-coaching-allowance/)
 assert.match(route,/profilePhotoUrl:actor\.profilePhotoUrl\?\?null/)
 assert.match(css,/profile-card-photos\.webp/)
 assert.match(css,/\.profileProgress/)
})
