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
