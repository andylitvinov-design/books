import test from 'node:test'
import assert from 'node:assert/strict'
import {myPageTab,daybookCourseChoices,pendingDaybookActions,daybookActionHref,daybookTodayGrowthPractice} from '../lib/app/my-page-daybook.mjs'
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
