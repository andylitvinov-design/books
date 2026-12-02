import test from 'node:test'
import assert from 'node:assert/strict'
import {myPageTab,daybookCourseChoices,pendingDaybookActions} from '../lib/app/my-page-daybook.mjs'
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
 assert.deepEqual(pendingDaybookActions([{id:1,description:'Saved assignment',status:'active'},{id:2,description:'Done',status:'completed'},{id:3,description:'',status:'active'}]).map(x=>x.id),[1])
})
