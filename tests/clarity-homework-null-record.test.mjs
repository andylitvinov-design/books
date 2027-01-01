import test from 'node:test'
import assert from 'node:assert/strict'
import {clarityHomeworkTags,clarityHomeworkNotes} from '../lib/coaching/clarity-course.mjs'
import {clarityResultProjection} from '../lib/coaching/clarity-course-results.mjs'
const reportId='00000000-0000-4000-8000-000000000001'
const otherId='00000000-0000-4000-8000-000000000002'
const field='outer_finance'
const note=(text='0',id=reportId)=>({kind:'note',goalId:null,revision:1,tags:clarityHomeworkTags(id,field),text})
const row={id:field,label:'Finance',question:'Current rating?',status:'not_explored',quote:'',ratingMode:'current',source:null}
const report={id:reportId,day:1,rows:[row],homework:[row]}
const project=(entries,journalComplete=true)=>clarityResultProjection(report,entries,{journalComplete})
test('malformed null journal records do not throw or erase valid owner-scoped note',()=>{
 const entries=[null,undefined,{},false,42,'junk',note('0')]
 assert.deepEqual(clarityHomeworkNotes(entries,reportId,field),[note('0')])
 const result=project(entries)
 assert.equal(result.rows[0].status,'self_reported')
 assert.equal(result.rows[0].quote,'0')
 assert.equal(result.rows[0].source,'daybook')
 assert.equal(result.homeworkDone,1)
})
test('null and foreign/missing notes never invent zero or confirmation',()=>{
 const r=project([null,note('0',otherId),{...note('0'),revision:0},{...note('0'),goalId:'other'}])
 assert.equal(r.rows[0].status,'not_explored')
 assert.equal(r.rows[0].quote,'')
 assert.equal(r.homeworkDone,0)
 assert.equal(r.rows[0].homeworkState,'pending')
})
test('valid duplicate notes remain ambiguous and incomplete journal not assessed',()=>{
 const entries=[null,note('0'),note('2')]
 assert.equal(project(entries).rows[0].homeworkState,'conflict')
 assert.equal(project(entries).homeworkDone,0)
 assert.equal(project(entries,false).rows[0].homeworkState,'unchecked')
})
test('wrong rating syntax remains invalid and no underlying report mutation',()=>{
 const before=JSON.stringify(report)
 assert.equal(project([null,note('2/10')]).rows[0].homeworkState,'invalid')
 assert.equal(project([null,note('11')]).rows[0].homeworkState,'invalid')
 assert.equal(JSON.stringify(report),before)
})
