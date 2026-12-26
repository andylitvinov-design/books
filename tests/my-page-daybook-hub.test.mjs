import {readFileSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {myPageTab,daybookCourseChoices,pendingDaybookActions,daybookActionHref,daybookTodayGrowthPractice,daybookGoalSessions,daybookSelectedSession,daybookGoalProtocolTopic} from '../lib/app/my-page-daybook.mjs'
test('Daybook is the default; existing profile deep links still work',()=>{
 for(const key of ['', 'daybook','my-journal','my-page-entry','my-daybook-resources'])assert.equal(myPageTab(key),'daybook')
 for(const key of ['profile','my-courses','my-profile','my-settings','my-sessions','my-reports'])assert.equal(myPageTab(key),'live')
})
test('Only verified active courses with real internal destinations are proposed',()=>{
 const rows=[{key:'g',kind:'growth',state:'active'},{key:'goal',kind:'goal',state:'active',progress:{next:{week:2,step:3}}},{key:'unknown',kind:'goal',state:'active'},{key:'done',kind:'growth',state:'completed'},{key:'test',kind:'self-discovery',state:'active'},{key:'bad',kind:'clarity',state:'active'}]
 const result=daybookCourseChoices(rows,c=>({title:c.key,href:c.key==='bad'?'//invalid.example':'/en/app/course?view=courses&courseId='+c.key}))
 assert.deepEqual(result.map(x=>x.key),['g','goal'])
 assert.equal(result[0].href,'/en/app/course?courseId=g')
 assert.equal(result[0].exerciseHref,result[0].href)
})
test('No invented or completed homework is displayed',()=>{
 assert.deepEqual(pendingDaybookActions([{id:1,description:'Saved assignment',status:'active',clientConfirmedAt:'2026-12-02T12:00:00Z'},{id:2,description:'Done',status:'completed'},{id:3,description:'',status:'active'},{id:4,description:'Unconfirmed',status:'active'},{id:5,description:'Draft',status:'proposed',clientConfirmedAt:'2026-12-02T12:00:00Z'}]).map(x=>x.id),[1])
})

test('Homework opens its own verified goal without copying any private text to the URL',()=>{
 const goalId='00000000-0000-4000-8000-000000000001'
 assert.equal(daybookActionHref('/en/app',{goalId,description:'PRIVATE'}),'/en/app/my-coaching-plan?goal='+goalId)
 assert.equal(daybookActionHref('/en/app',{goalId:'PRIVATE'}),'/en/app/my-coaching-plan')
})

test('Daybook uses the actual owner-selected current lesson, never mockup examples or completed sessions',()=>{
 const c={kind:'growth',id:'course-1',sessionHref:'/en/app/course?courseId=course-1&practice=today'}
 const v={courseId:c.id,cycle:{status:'active'},lesson:{id:'lesson-1',title:'Actual title',durationMinutes:7},currentSession:null}
 assert.deepEqual(daybookTodayGrowthPractice(v,c),{key:'lesson-1',title:'Actual title',href:c.sessionHref,minutes:7})
 for(const value of [{...v,courseId:'other'},{...v,readOnly:true},{...v,requiresTarget:true},{...v,currentSession:{}},{...v,cycle:{status:'paused'}}])assert.equal(daybookTodayGrowthPractice(value,c),null)
 assert.equal(daybookTodayGrowthPractice({...v,lesson:{...v.lesson,durationMinutes:undefined}},c).minutes,null)
})

import {guideText,guideTag} from '../lib/app/daybook-guide.mjs'

test('Eight original sessions expose all three practices, including saved completions',()=>{
 const goalId='00000000-0000-4000-8000-000000000001'
 const record=(g,week,step,completed=true)=>({id:'saved-'+g+'-'+week+'-'+step,kind:'note',goalId:g,tags:[guideTag('g2_'+week,1,'p'+step)],text:guideText({weekId:'g2_'+week,level:1,stepId:'p'+step,answers:{answer:'Synthetic reflection'},completed}),updatedAt:'2026-12-03T15:00:00Z'})
 const other='00000000-0000-4000-8000-000000000002'
 const entries=[record(goalId,2,1),record(other,2,2),record(goalId,2,3,false)]
 for(const lang of ['en','ru','es']){
  const sessions=daybookGoalSessions(goalId,lang,entries)
  assert.equal(sessions.length,8)
  assert.equal(sessions.flatMap(s=>s.practices).length,24)
  assert.deepEqual(sessions[1].practices.map(p=>p.completed),[true,false,false])
  assert.equal(sessions[1].done,1)
  assert.equal(sessions[1].sessionHref,'/'+lang+'/my-coach?goalCourse=goal_v2_2')
  for(const session of sessions)for(const practice of session.practices){
   const u=new URL(practice.href,'https://example.test')
   assert.equal(u.pathname,'/'+lang+'/app/daybook')
   assert.equal(u.searchParams.get('goal'),goalId)
   assert.equal(u.searchParams.get('stage'),String(session.number))
   assert.equal(u.searchParams.get('step'),String(practice.number))
   assert.equal(u.searchParams.get('goalVersion'),'2')
   assert.ok(practice.title&&practice.hint)
  }
  const course={sessions,defaultSession:2}
  assert.equal(daybookSelectedSession(course,null).number,2)
  assert.equal(daybookSelectedSession(course,8).number,8)
  assert.equal(daybookSelectedSession(course,0).number,2)
 }
 assert.deepEqual(daybookGoalSessions(goalId,'en',null),[])
 assert.deepEqual(daybookGoalSessions('unverified','en',entries),[])
})
test('A fully practised goal can be reopened without asserting voice completion',()=>{
 const id='00000000-0000-4000-8000-000000000003'
 const rows=[{key:'done-goal',kind:'goal',state:'completed',id,progress:{next:null}},{key:'active-growth',kind:'growth',state:'active',id:'growth-id'}]
 const choices=daybookCourseChoices(rows,c=>({title:c.key,href:'/en/app/daybook'}),{goalSessionsFor:c=>daybookGoalSessions(c.id,'en',[])})
 assert.deepEqual(choices.map(c=>c.key),['active-growth','done-goal'])
 assert.equal(choices[1].defaultSession,8)
 assert.equal(daybookSelectedSession(choices[1],1).number,1)
})

test('Previous protocol topic is strictly bounded',()=>{
 for(let n=1;n<=8;n++)assert.equal(daybookGoalProtocolTopic(String(n)),'goal_v2_'+n)
 for(const v of [null,'0','9','01','goal_v2_1','1&goal=secret',1])assert.equal(daybookGoalProtocolTopic(v),null)
})

import {DAYBOOK_DEFAULT_COURSE,daybookExpressCourse,daybookPickerChoices,daybookCurrentCourse,daybookExpressProtocolTopic} from '../lib/app/my-page-daybook.mjs'
import {EXPRESS_RELAX_LESSONS,expressRelaxJournalProgress} from '../lib/coaching/express-relax.mjs'

test('Daybook shows exactly four owner-approved programs in order, even for multiple saved goals',()=>{
 const owned=Object.freeze([
  Object.freeze({key:'goal:1',id:'1',kind:'goal',title:'Health',href:'/ru/app/daybook'}),
  Object.freeze({key:'goal:2',id:'2',kind:'goal',title:'Money',href:'/ru/app/daybook'}),
  Object.freeze({key:'growth:2',id:'2',catalogId:'anti-stress-skills',kind:'growth',title:'Owned growth',href:'/ru/app/course'})
 ])
 const titles={ru:['Самопознание','Экспресс-релакс'],en:['Self Discovery','Express Relax'],es:['Autoconocimiento','Relajación exprés']}
 for(const locale of ['ru','en','es']){
  const choices=daybookPickerChoices(owned,locale)
  const ids=['self-discovery','express-relax','advanced-anti-stress','dreams-coaching']
  assert.deepEqual(choices.map(c=>c.id),ids)
  assert.deepEqual(choices.map(c=>c.title),[...titles[locale],'Pro: Relax Program','Pro: Dreams Coaching'])
  assert.deepEqual(daybookPickerChoices([],locale).map(c=>c.id),ids)
  assert.equal(new Set(choices.map(c=>c.key)).size,4)
  assert.equal(daybookCurrentCourse(choices,null).key,DAYBOOK_DEFAULT_COURSE)
  for(const invalid of ['not-a-valid-choice','goal:1','goal:2','growth:2','catalog:clarity'])assert.equal(daybookCurrentCourse(choices,invalid).key,DAYBOOK_DEFAULT_COURSE)
  for(const c of choices)assert.equal(daybookCurrentCourse(choices,c.key),c)
  assert.equal(choices[0].href,'/'+locale+'/my-coach/programs/self-discovery')
  assert.equal(choices[0].sessionHref,'/'+locale+'/app/daybook/self-discovery?version=13')
  assert.equal(choices[1].sessions.length,7)
  assert.equal(choices[1].detail,daybookExpressCourse(locale).detail)
  assert.equal(choices[2].href,'/'+locale+'/my-coach/programs/advanced-anti-stress')
  assert.equal(choices[3].href,'/'+locale+'/my-coach/programs/dreams-coaching')
  assert.match(choices[2].detail,/^8 /)
  assert.match(choices[3].detail,/^6 /)
  for(const c of [choices[0],choices[2],choices[3]])assert.equal(c.sessions,undefined)
 }
 assert.equal(owned.length,3)
 assert.equal(owned[0].title,'Health')
})

test('Daybook course actions use identity rather than menu position and open Self Discovery directly',()=>{
 const ui=readFileSync(new URL('../components/app/my-page-daybook.jsx',import.meta.url),'utf8')
 assert.ok(ui.includes("choices.find(c=>c.id==='express-relax')?.title"))
 assert.ok(ui.includes("<small>{choices.find(c=>c.id==='express-relax')?.detail}</small>"))
 assert.ok(!ui.includes('<small>7 × 3 {t.min}</small>'))
 assert.ok(!ui.includes('choices[0].title'))
 assert.ok(ui.includes("course?.kind==='catalog'&&!course.sessionHref?extra.details:sessionLabel"))
})

test('Seven sessions use canonical coach routes, scoped attempts and verified feedback only',()=>{
 const note=(coach,extra=[])=>({id:'note-'+coach,kind:'note',revision:1,tags:['native-practice','relax-preferences','express-relax','express_relax_'+coach,...extra],text:'Synthetic note',updatedAt:'2026-12-03T15:00:00Z'})
 const reviewed=note('mira',['express-relax-reviewed','relax-feedback-comfortable'])
 const ratingsOnly=note('harry',['relax-tension-v1','relax-topic-body'])
 const ambiguous=note('sofia',['express_relax_alex','express-relax-reviewed','relax-feedback-neutral'])
 for(const locale of ['ru','en','es']){
  const waiting=daybookExpressCourse(locale)
  assert.equal(waiting.defaultSession,1)
  assert.ok(waiting.sessions.every(s=>s.done===null))
  const progress=expressRelaxJournalProgress([reviewed,ratingsOnly,ambiguous],{complete:true})
  const course=daybookExpressCourse(locale,progress)
  assert.equal(course.sessions.length,7)
  assert.equal(course.defaultSession,2)
  assert.deepEqual(course.sessions.map(s=>s.coachId),EXPRESS_RELAX_LESSONS.map(l=>l.coachId))
  for(const s of course.sessions){
   assert.equal(s.done,s.coachId==='mira'?1:0)
   assert.deepEqual(s.notes,s.coachId==='mira'?[reviewed]:s.coachId==='harry'?[ratingsOnly]:[])
   assert.equal(s.practices[0].minutes,3)
   const url=new URL(s.sessionHref,'https://example.test')
   assert.equal(url.searchParams.get('expressRelax'),s.coachId)
   assert.equal(s.practices[0].href,'/'+locale+'/app/daybook/practice/'+s.coachId)
   assert.equal(daybookExpressProtocolTopic(s.coachId),'express_relax_'+s.coachId)
  }
 }
 for(const invalid of [null,'caesar','express_relax_mira','mira&goal=1','Mira'])assert.equal(daybookExpressProtocolTopic(invalid),null)
 const complete=expressRelaxJournalProgress(EXPRESS_RELAX_LESSONS.map(l=>note(l.coachId,['express-relax-reviewed','relax-feedback-neutral'])),{complete:true})
 assert.equal(daybookExpressCourse('ru',complete).defaultSession,7)
})

import {daybookIndependentPracticeCoaches,daybookPrimaryPractice,daybookRailPracticeState} from '../lib/app/my-page-daybook.mjs'
import {progressJournalDraft} from '../lib/app/personal-progress-events.mjs'
test('Approved Daybook: independent practice completion never follows from session feedback',()=>{
 const journal={id:'00000000-0000-4000-8000-000000000920',kind:'note',revision:1,goalId:null,tags:['native-practice','relax-preferences','express-relax','express_relax_mira','express-relax-reviewed','relax-feedback-comfortable'],locale:'en',text:'Synthetic feedback',updatedAt:'2026-12-04T12:00:00Z'}
 const progress=expressRelaxJournalProgress([journal],{complete:true})
 const completed={...progressJournalDraft({type:'practice',coachId:'harry',minutes:null,usefulness:null},{id:'00000000-0000-4000-8000-000000000921',locale:'en',timezone:'UTC',localDay:'2026-12-04'}),revision:1}
 const independent=daybookIndependentPracticeCoaches([journal,completed,{...completed,revision:0}])
 assert.deepEqual(independent,['harry'])
 const course=daybookExpressCourse('en',progress,independent)
 assert.equal(course.sessions[0].done,1)
 assert.equal(daybookRailPracticeState(course.sessions[0]),false)
 for(const session of course.sessions)assert.equal(daybookRailPracticeState(session),session.coachId==='harry')
 assert.equal(daybookRailPracticeState(daybookExpressCourse('en').sessions[0]),null)
 assert.equal(daybookRailPracticeState({done:1,total:3}),false)
 assert.equal(daybookRailPracticeState({done:3,total:3}),true)
 assert.equal(daybookRailPracticeState({done:0,total:0}),null)
 const all=[{href:'/one',completed:true},{href:'/two',completed:false},{href:'/three',completed:false}]
 assert.equal(daybookPrimaryPractice(all).href,'/two')
 assert.equal(daybookPrimaryPractice(all.map(x=>({...x,completed:true}))).href,'/one')
 assert.equal(daybookPrimaryPractice([]),null)
})

// Retain the merged assignment state-machine coverage.
import './intelligent-daybook-express.test.mjs'


test('Daybook initializes route scope before resolving its report',()=>{
 const source=readFileSync(new URL('../components/app/daybook-journal.jsx',import.meta.url),'utf8')
 const declaration=source.indexOf('const routePractice=serverRoute.initialPracticeCoach??null')
 const use=source.indexOf('const runReport=routePractice===null?daybookRunReportSelection(searchParams):null')
 assert.ok(declaration>=0&&use>declaration,'routePractice must be initialized before report selection')
})

import {daybookJourneyProgress} from '../lib/app/my-page-daybook.mjs'
test('Course journey requires both independent saved completions and preserves unknown states',()=>{
 const sessions=Array.from({length:7},(_,i)=>({number:i+1,sessionClosed:i===0,practiceDone:i===0}))
 const progress=daybookJourneyProgress(sessions,true)
 assert.equal(progress.completed,1)
 assert.equal(progress.current,2)
 assert.equal(progress.allKnown,true)
 assert.equal(daybookJourneyProgress([{number:1,sessionClosed:true,practiceDone:false}],true).completed,0)
 assert.equal(daybookJourneyProgress([{number:1,sessionClosed:false,practiceDone:true}],true).completed,0)
 assert.equal(daybookJourneyProgress([{number:1,sessionClosed:false,practiceDone:null}],false).allKnown,false)
 assert.equal(daybookJourneyProgress([{number:1,sessionClosed:false,practiceDone:null}],false).rows[0].live,null)
 assert.equal(daybookJourneyProgress(sessions.map(s=>({...s,sessionClosed:true,practiceDone:true})),true).completed,7)
})
test('Express Daybook uses a single scroll journey with two real links per session; other courses retain their controls',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const ui=read('components/app/my-page-daybook.jsx'),journey=read('components/app/daybook-course-journey.jsx'),css=read('components/app/my-page-daybook.module.css')
 assert.ok(ui.includes('data-express-journey')&&ui.includes('sessions.map(s=>')&&ui.includes('scrollIntoView'))
 assert.ok(ui.includes('express?<DaybookCourseJourney')&&ui.includes('data-daybook-course-picker'))
 assert.ok(ui.includes("const hasCoursePracticums=['advanced-anti-stress','dreams-coaching'].includes(course?.id)"))
 assert.ok(ui.includes('hasCoursePracticums&&<CoursePracticum key={course.id} programId={course.id} accountId={owner}'))
 assert.ok(ui.includes('!express&&!hasCoursePracticums&&<section className={styles.panel} aria-label={practiceTitle} data-daybook-practice>'))
 assert.ok(journey.includes('data-journey-step="live"')&&journey.includes('href={s.sessionHref}'))
 assert.ok(journey.includes('data-journey-step="practice"')&&journey.includes('href={exercise.href}'))
 assert.ok(journey.indexOf('data-journey-step="live"')<journey.indexOf('data-journey-step="practice"'))
 assert.ok(journey.includes('sessions.map(s=>')&&!journey.includes('<details')&&!journey.includes('window.localStorage'))
 assert.ok(css.includes('.journeySession{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr)')&&css.includes('.journeyLive{grid-column:1}')&&css.includes('.journeyExercise{grid-column:2}'))
 assert.ok(!journey.includes('journeyConnector')&&!css.includes('.journeyConnector'))
 assert.ok(css.includes('height:clamp(135px,41vw,220px)')&&css.includes('min-height:44px'))
 assert.ok(journey.includes('data-active-step={liveActive}')&&journey.includes('data-active-step={practiceActive}'))
 assert.ok(journey.includes('liveActive=isCurrent&&status.live!==true,practiceActive=isCurrent&&status.live===true&&status.practice!==true'))
 assert.ok(journey.includes('<JourneyMark done={status.practice} practice/>')&&journey.includes('c.exercises(exercise.exerciseCount)'))
 assert.ok(ui.includes("data-express-journey-hero={express?'true':undefined}"))
})

test('Express Daybook and landing use a real document entry for route-scoped Gemini CSP',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
 const journey=read('components/app/daybook-course-journey.jsx'),landing=read('components/course-landing.jsx'),middleware=read('middleware.ts')
 assert.ok(journey.includes('<a href={s.sessionHref} data-express-live-document-entry'))
 assert.ok(!journey.includes('<Link href={s.sessionHref}'))
 assert.ok(journey.includes('<Link href={exercise.href} prefetch={false}'))
 assert.ok(landing.includes("const SessionLink=editorial||portraitFeed?'a':CoachSessionDocumentLink"))
 assert.ok(landing.includes('<SessionLink href={row.href} {...sessionLinkProps}'))
 assert.equal(landing.split('<SessionLink href={startHref}').length-1,3)
 assert.ok(middleware.includes("geminiCoachLiveSocket ? ' wss://generativelanguage.googleapis.com' : ''"))
})

import {createHash} from 'node:crypto'
import {COURSE_PRACTICUMS,coursePracticumList} from '../lib/coaching/course-practicums.mjs'
import {PRO_RELAX_RESOURCE_LESSONS} from '../lib/coaching/pro-relax-resource-v3.mjs'
import {DREAMS_COACHING_LESSONS} from '../lib/coaching/coach-format-curriculum.mjs'
import {newCoursePracticum,advanceCoursePracticum,coursePracticumId,coursePracticumDraft,readCoursePracticum,MAX_PRACTICUM_ATTEMPTS} from '../lib/app/course-practicum-journal.mjs'

test('Relax Pro and Dreams have a localized practice for every authored lesson',()=>{
 assert.equal(COURSE_PRACTICUMS.length,14)
 assert.deepEqual(coursePracticumList('advanced-anti-stress').map(p=>p.sessionId),PRO_RELAX_RESOURCE_LESSONS.map(l=>l.id))
 assert.deepEqual(coursePracticumList('dreams-coaching').map(p=>p.sessionId),DREAMS_COACHING_LESSONS.map(l=>l.id))
 for(const p of COURSE_PRACTICUMS){
  assert.equal(p.steps.length,3);assert.equal(p.steps.reduce((n,s)=>n+s.minutes,0),7)
  assert.equal(new Set(p.steps.map(s=>s.id)).size,3)
  for(const lang of ['en','ru','es'])assert.ok(p.title[lang]&&p.steps.every(s=>s.instruction[lang]))
 }
 assert.deepEqual(coursePracticumList('clarity'),[])
})
test('Practice progress is account- and lesson-scoped, resumable and not course credit',async()=>{
 const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002'
 const digest=input=>createHash('sha256').update(input).digest()
 const ids=new Set()
 for(const p of COURSE_PRACTICUMS){
  const {programId,sessionId}=p,id=await coursePracticumId(owner,programId,sessionId,digest)
  ids.add(id)
  assert.equal(id,await coursePracticumId(owner,programId,sessionId,digest))
  assert.notEqual(id,await coursePracticumId(other,programId,sessionId,digest))
  let record=newCoursePracticum(programId,sessionId)
  assert.equal(advanceCoursePracticum(record,'done'),null)
  for(const action of ['start','done','pause'])record=advanceCoursePracticum(record,action)
  assert.equal(record.attempts[0].status,'paused')
  assert.equal(advanceCoursePracticum(record,'done'),null)
  for(const action of ['resume','skip','done'])record=advanceCoursePracticum(record,action)
  assert.deepEqual(record.attempts[0],{status:'finished',answers:['done','skipped','done']})
  const draft=coursePracticumDraft({id,revision:0,record,locale:'ru',timezone:'America/Toronto',localDay:'2026-12-12'})
  const entry={...draft,revision:1}
  assert.deepEqual(readCoursePracticum(entry,id,programId,sessionId),record)
  assert.equal(readCoursePracticum({...entry,id:other},id,programId,sessionId),null)
  assert.equal(readCoursePracticum({...entry,tags:[]},id,programId,sessionId),null)
  assert.equal(readCoursePracticum({...entry,revision:0},id,programId,sessionId),null)
  record=advanceCoursePracticum(record,'start')
  assert.equal(record.attempts.length,2)
  assert.equal(record.attempts[0].status,'finished')
  record=advanceCoursePracticum(record,'stop')
  for(let n=2;n<MAX_PRACTICUM_ATTEMPTS;n++)record=advanceCoursePracticum(advanceCoursePracticum(record,'start'),'stop')
  assert.equal(advanceCoursePracticum(record,'start'),null)
 }
 assert.equal(ids.size,14)
})
