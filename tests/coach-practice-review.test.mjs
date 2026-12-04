import test from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {coachPracticeReviewScope,practiceReviewDirection,practiceReviewRecordId,readAssignedPracticeReview,expressPreviousPracticeReview,clarityPreviousPracticeReview} from '../lib/app/coach-practice-review.mjs'
import {relaxChatPreferenceSpec,relaxChatPreferenceJournal} from '../lib/coaching/relax-chat-preferences.mjs'
import {EXPRESS_RELAX_LESSONS} from '../lib/coaching/express-relax.mjs'
const owner='11111111-1111-4111-8111-111111111111',source='22222222-2222-4222-8222-222222222222',attempt='33333333-3333-4333-8333-333333333333',now='2026-12-04T12:00:00Z',later='2026-12-04T12:03:00Z'
const digest=b=>webcrypto.subtle.digest('SHA-256',b)
function fixture(coachId='mira',locale='en',overrides={}){
 const spec=relaxChatPreferenceSpec({program:'anti-stress',courseSessionId:'anti_stress_mini',locale},coachId)
 const choices={start_permission:0,opening_preference:0,support_focus:1,coach_reflection:0,neutral_anchor:1,practice_permission:0,practice_feedback:0,practice_followup:1,...overrides.choices}
 const rows=spec.fields.map(f=>({fieldId:f.id,label:f.label,status:'candidate',value:f.options[choices[f.id]].value}))
 return {...relaxChatPreferenceJournal({...spec,id:source,rows,resumeCursor:overrides.cursor||'complete',tension:{before:5,after:overrides.after??3},tensionTopic:'general'},{timezone:'UTC',localDay:'2026-12-04'}),revision:1,createdAt:now,updatedAt:now}
}
async function record(lesson=EXPRESS_RELAX_LESSONS[0],overrides={}){
 const id=await practiceReviewRecordId(owner,source,digest)
 const data={offer:{version:1,courseId:'express-relax',sessionId:lesson.id,coachId:lesson.coachId,sourceId:source,sourceRevision:1,variant:1,focus:1,minutes:3,sessionNumber:EXPRESS_RELAX_LESSONS.indexOf(lesson)+1},decision:'accepted',runs:[{id:attempt,status:'completed',step:4,before:5,after:0,feedback:'useful',comment:'private synthetic comment',startedAt:now,finishedAt:later,...overrides}]}
 return {id,revision:1,kind:'note',goalId:null,tags:['hh-assigned-practice-v1','express-relax-practice',lesson.id,'src-'+source],text:JSON.stringify(data)}
}
test('review scope is explicit, previous ordered coach or exact bound run only',()=>{
 assert.equal(coachPracticeReviewScope({expressCoachId:'mira'}),null)
 assert.equal(coachPracticeReviewScope({expressCoachId:'caesar'}),null)
 assert.equal(coachPracticeReviewScope({expressCoachId:'harry',courseRunId:owner,clarityDay:2}),null)
 for(let n=1;n<EXPRESS_RELAX_LESSONS.length;n++)assert.deepEqual(coachPracticeReviewScope({expressCoachId:EXPRESS_RELAX_LESSONS[n].coachId}),{kind:'express-relax',previous:EXPRESS_RELAX_LESSONS[n-1].coachId,session:n+1})
 assert.deepEqual(coachPracticeReviewScope({courseRunId:owner,clarityDay:2}),{kind:'clarity',runId:owner,day:2})
 assert.equal(coachPracticeReviewScope({clarityDay:2}),null)
 assert.equal(coachPracticeReviewScope({courseRunId:owner,clarityDay:1}),null)
})
test('assignment projection retains zero, refuses altered source and never exposes note or ids',async()=>{
 const row=await record(),id=row.id
 const scope={id,sourceId:source,sourceRevision:1,coachId:'mira',variant:1,focus:1}
 const r=readAssignedPracticeReview(row,scope)
 assert.deepEqual(r,{status:'completed',before:5,after:0,feedback:'useful',attempts:1,direction:'keep'})
 assert.equal(readAssignedPracticeReview(row,{...scope,sourceRevision:2}),null)
 assert.equal(readAssignedPracticeReview(row,{...scope,coachId:'harry'}),null)
 assert.equal(readAssignedPracticeReview({...row,tags:[...row.tags,'other']},scope),null)
 assert.equal(readAssignedPracticeReview(await record(EXPRESS_RELAX_LESSONS[0],{after:11}),scope),null)
 assert.equal(readAssignedPracticeReview(await record(EXPRESS_RELAX_LESSONS[0],{finishedAt:'2026-12-03T12:00:00Z'}),scope),null)
 assert.notEqual(id,await practiceReviewRecordId(attempt,source,digest))
 assert.equal(JSON.stringify(r).includes('private synthetic comment'),false)
 assert.equal(JSON.stringify(r).includes(source),false)
 for(const x of [{status:'completed',before:0,after:1,feedback:'useful'},{status:'stopped',feedback:'uncomfortable'},{status:'completed',before:10,after:0,feedback:'uncomfortable'}])assert.equal(practiceReviewDirection(x),'avoid')
 assert.equal(practiceReviewDirection({status:'completed',before:null,after:null,feedback:null}),'reflect')
})
test('review reads only the exact prior reviewed attempt and fails closed on ambiguity',async()=>{
 for(let n=1;n<EXPRESS_RELAX_LESSONS.length;n++){
  const prev=EXPRESS_RELAX_LESSONS[n-1],scope=coachPracticeReviewScope({expressCoachId:EXPRESS_RELAX_LESSONS[n].coachId})
  for(const locale of ['ru','en']){
   const note=fixture(prev.coachId,locale),row=await record(prev)
   const r=await expressPreviousPracticeReview([note,row],scope,owner,digest)
   assert.equal(r.direction,'keep');assert.equal(r.previous,n);assert.equal(r.after,0)
   assert.equal((await expressPreviousPracticeReview([note],scope,owner,digest)).status,'pending')
   assert.equal(await expressPreviousPracticeReview([note,row,{...row,id:attempt}],scope,owner,digest),null)
   assert.equal(await expressPreviousPracticeReview([fixture(prev.coachId,locale,{cursor:'practice_feedback'}),row],scope,owner,digest),null)
   assert.equal((await expressPreviousPracticeReview([fixture(prev.coachId,locale,{choices:{practice_feedback:2}})],scope,owner,digest)).direction,'avoid')
   assert.equal((await expressPreviousPracticeReview([fixture(prev.coachId,locale,{after:8})],scope,owner,digest)).direction,'avoid')
   assert.equal(await expressPreviousPracticeReview([fixture(prev.coachId,locale,{choices:{practice_followup:0}})],scope,owner,digest),null)
   assert.equal(await expressPreviousPracticeReview([{...note,text:note.text+' edited'},row],scope,owner,digest),null)
   assert.equal(await expressPreviousPracticeReview([note,row,{...fixture(prev.coachId,locale,{cursor:'practice_feedback'}),id:attempt,createdAt:later}],scope,owner,digest),null)
  }
 }
})
test('Clarity requires the previous finalized exact-run reviewed report, not another run or draft',()=>{
 const ids=[source,attempt,'44444444-4444-4444-8444-444444444444']
 const run={id:owner,ordinal:1,access:'free',status:'in_progress',totalElapsedMs:1200000,days:ids.map((protocolId,i)=>({day:i+1,protocolId,elapsedMs:i===0?1200000:0,remainingMs:i===0?0:1200000,status:i===0?'time_limit':'not_started'}))}
 const scope=coachPracticeReviewScope({courseRunId:owner,clarityDay:2})
 const data={courseRunId:owner,day:1,protocolId:source,transcript:{id:source,courseRunId:owner,reviewed:true,turns:[]},sessionProtocol:{id:source,day:1,reviewed:true,rows:[]},result:{id:source,day:1,rows:[],homework:[]}}
 assert.deepEqual(clarityPreviousPracticeReview([],scope,run,data),{kind:'clarity',previous:1,exercises:0,exerciseTotal:3,homeworkDone:0,homeworkTotal:0,unverified:0,direction:'optional'})
 assert.equal(clarityPreviousPracticeReview([],scope,run,{...data,courseRunId:attempt}),null)
 assert.equal(clarityPreviousPracticeReview([],scope,run,{...data,transcript:{...data.transcript,reviewed:false}}),null)
 assert.equal(clarityPreviousPracticeReview([],scope,run,{...data,result:{...data.result,id:attempt}}),null)
 assert.equal(clarityPreviousPracticeReview([],scope,{...run,days:run.days.map((d,i)=>i===0?{...d,status:'paused'}:d)},data),null)
})
