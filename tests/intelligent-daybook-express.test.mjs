import test from 'node:test'
import assert from 'node:assert/strict'
import {webcrypto} from 'node:crypto'
import {assignedProgressRecords} from '../lib/app/personal-progress-assigned.mjs'
import {buildPersonalProgress} from '../lib/app/personal-progress.mjs'
import {daybookIndependentPracticeCoaches} from '../lib/app/my-page-daybook.mjs'
import {EXPRESS_RELAX_LESSONS,expressRelaxJournalProgress} from '../lib/coaching/express-relax.mjs'
import {relaxChatPreferenceSpec,relaxChatPreferenceJournal} from '../lib/coaching/relax-chat-preferences.mjs'
import {expressPracticeOffer,expressPracticeView,expressPracticeId,newExpressPractice,expressPracticeTransition,expressPracticeDraft,readExpressPractice} from '../lib/app/intelligent-daybook-express.mjs'
const owner='11111111-1111-4111-8111-111111111111',source='22222222-2222-4222-8222-222222222222',run='33333333-3333-4333-8333-333333333333',now='2026-12-04T12:00:00Z'
function note(coachId,locale,{feedback=0,followup=1,variant=1,cursor='complete',before=5,after=3}={}){
 const spec=relaxChatPreferenceSpec({program:'anti-stress',courseSessionId:'anti_stress_mini',locale},coachId)
 const choices={start_permission:0,opening_preference:0,support_focus:1,coach_reflection:0,neutral_anchor:variant,practice_permission:0,practice_feedback:feedback,practice_followup:followup}
 const rows=spec.fields.map(f=>({fieldId:f.id,label:f.label,status:'candidate',value:f.options[choices[f.id]].value}))
 return {...relaxChatPreferenceJournal({...spec,id:source,rows,resumeCursor:cursor,tension:{before,after},tensionTopic:'general'},{timezone:'UTC',localDay:'2026-12-04'}),revision:1,createdAt:now,updatedAt:now}
}
const offer=n=>expressPracticeOffer(expressRelaxJournalProgress([n],{complete:true}))
test('each of seven methods preserves a reviewed selected variant, with all three display languages',()=>{
 for(const lesson of EXPRESS_RELAX_LESSONS)for(const lang of ['en','ru'])for(let variant=0;variant<3;variant++){
  const o=offer(note(lesson.coachId,lang,{variant}));assert.ok(o);assert.equal(o.variant,variant);assert.equal(o.coachId,lesson.coachId);assert.equal(o.sessionId,lesson.id)
  for(const display of ['en','ru','es'])assert.equal(expressPracticeView(o,display).steps.length,3)
 }
})
test('no recommendation on partial, decline, discomfort, worsening, incomplete history or tampered note',()=>{
 const n=note('mira','en')
 for(const changed of [note('mira','en',{cursor:'practice_feedback'}),note('mira','en',{followup:0}),note('mira','en',{feedback:2}),note('mira','en',{after:8}),{...n,text:n.text+' edited'}])assert.equal(offer(changed),null)
 assert.equal(expressPracticeOffer(expressRelaxJournalProgress([n],{complete:false})),null)
 const newer={...note('harry','en',{cursor:'practice_feedback'}),id:run,createdAt:'2026-12-04T13:00:00Z'}
 assert.equal(expressPracticeOffer(expressRelaxJournalProgress([n,newer],{complete:true})),null)
})
test('stable owner/source id, step restoration, zero and optional feedback, separate retries',async()=>{
 const o=offer(note('mira','ru')),digest=b=>webcrypto.subtle.digest('SHA-256',b)
 const id=await expressPracticeId(owner,o,digest)
 assert.equal(id,await expressPracticeId(owner,o,digest));assert.notEqual(id,await expressPracticeId(run,o,digest))
 let r=newExpressPractice(o);assert.equal(expressPracticeTransition(r,{type:'finish',after:null,feedback:null,comment:''},{now}),null)
 r=expressPracticeTransition(r,{type:'start'},{id:run,now});assert.equal(r.runs[0].step,0)
 r=expressPracticeTransition(r,{type:'advance',before:0});assert.equal(r.runs[0].before,0)
 const draft=expressPracticeDraft({id,revision:0,record:r,locale:'ru',timezone:'UTC',localDay:'2026-12-04'})
 assert.deepEqual(readExpressPractice({...draft,revision:1},id,o),r)
 const back=expressPracticeTransition(r,{type:'back'});assert.equal(back.runs[0].step,0);assert.equal(back.runs[0].before,0)
 assert.equal(readExpressPractice({...draft,revision:1},id,{...o,sourceRevision:2}),null)
 for(let i=0;i<3;i++)r=expressPracticeTransition(r,{type:'advance'})
 r=expressPracticeTransition(r,{type:'finish',after:null,feedback:null,comment:''},{now})
 assert.equal(r.runs[0].status,'completed');assert.equal(r.runs[0].after,null)
 r=expressPracticeTransition(r,{type:'start'},{id:owner,now});assert.equal(r.runs.length,2)
 r=expressPracticeTransition(r,{type:'stop'},{now});assert.equal(r.runs[1].status,'stopped')
 assert.equal(expressPracticeTransition(r,{type:'start'},{id:source,now}),null)
})

test('assigned practice progress keeps completed and stopped runs separate; no comment or invented duration',async()=>{
 const n=note('mira','en'),o=offer(n),id=await expressPracticeId(owner,o,b=>webcrypto.subtle.digest('SHA-256',b))
 let r=expressPracticeTransition(newExpressPractice(o),{type:'start'},{id:run,now})
 r=expressPracticeTransition(r,{type:'advance',before:7})
 for(let i=0;i<3;i++)r=expressPracticeTransition(r,{type:'advance'})
 r=expressPracticeTransition(r,{type:'finish',after:0,feedback:'useful',comment:'private comment'},{now})
 r=expressPracticeTransition(r,{type:'start'},{id:owner,now});r=expressPracticeTransition(r,{type:'stop'},{now})
 const entry={...expressPracticeDraft({id,revision:0,record:r,locale:'en',timezone:'UTC',localDay:'2026-12-04'}),revision:1,createdAt:now,updatedAt:now}
 const a=assignedProgressRecords([n,entry]);assert.equal(a.unverified,0);assert.equal(a.records.length,2);assert.equal(a.records.find(x=>x.status==='completed').after,0);assert.equal(a.records.find(x=>x.status==='stopped').after,null)
 assert.equal(JSON.stringify(a).includes('private comment'),false)
 assert.equal(assignedProgressRecords([entry]).unverified,1);assert.equal(assignedProgressRecords([entry]).records.length,0)
 assert.deepEqual(daybookIndependentPracticeCoaches([n,entry]),['mira'])
 const model=buildPersonalProgress([n,entry],{today:'2026-12-04',complete:true});assert.equal(model.independent.length,0);assert.equal(model.assigned.filter(x=>x.status==='completed').length,1)
 const {expressDaybookReport,expressDaybookReportPdf}=await import('../lib/app/express-daybook-report.mjs')
 const opts={today:'2026-12-04',complete:true,locale:'ru'}
 const report=expressDaybookReport([n,entry],opts)
 assert.equal(report.independent,1);assert.equal(report.assigned.length,2)
 const pdf=expressDaybookReportPdf(report,opts)
 assert.ok(pdf.entries.some(e=>e.question.includes('Назначенная практика')&&e.answer.includes('0/10')))
 assert.ok(pdf.entries.some(e=>e.answer.includes('Остановлено')))
 assert.equal(JSON.stringify(pdf).includes('private comment'),false)
})

import {createAssignedPracticePacer} from '../lib/app/assigned-practice-pacer.mjs'
import {expressAssignedPracticeHistory} from '../lib/app/intelligent-daybook-express.mjs'
test('optional timer counts observed intervals, pauses, ignores suspension and never completes a practice',()=>{
 let ms=0
 const pace=createAssignedPracticePacer({now:()=>ms})
 assert.equal(pace.snapshot().used,false);pace.start()
 ms=1200;assert.equal(pace.sample().seconds,1)
 ms=5000;assert.equal(pace.sample().seconds,1)
 ms=5800;assert.equal(pace.pause().seconds,2)
 ms=100000;assert.equal(pace.sample().seconds,2)
 pace.start();ms=102000;assert.equal(pace.pause().seconds,4)
 const resumed=createAssignedPracticePacer({savedSeconds:178,now:()=>ms})
 resumed.start();ms+=2000;assert.deepEqual(resumed.sample(),{running:false,seconds:180,used:true,done:true})
 assert.equal(resumed.start().running,false)
})
test('timed portion is optional, monotone and independently persisted, including explicit stop',()=>{
 const o=offer(note('mira','en'));let r=newExpressPractice(o)
 r=expressPracticeTransition(r,{type:'start'},{id:run,now})
 assert.equal(r.runs[0].timedSeconds,undefined)
 assert.equal(expressPracticeTransition(r,{type:'checkpoint',timedSeconds:20}),null)
 r=expressPracticeTransition(r,{type:'advance',before:0})
 r=expressPracticeTransition(r,{type:'checkpoint',timedSeconds:20})
 assert.equal(r.runs[0].timedSeconds,20);assert.equal(r.runs[0].step,1)
 assert.equal(expressPracticeTransition(r,{type:'checkpoint',timedSeconds:19}),null)
 assert.equal(expressPracticeTransition(r,{type:'checkpoint',timedSeconds:181}),null)
 r=expressPracticeTransition(r,{type:'advance',timedSeconds:40})
 r=expressPracticeTransition(r,{type:'stop',timedSeconds:42},{now})
 assert.equal(r.runs[0].status,'stopped');assert.equal(r.runs[0].timedSeconds,42)
})
test('all-source history verifies exact source and owner, rejects duplicates and does not activate old offers',async()=>{
 const n=note('mira','en'),o=offer(n),digest=b=>webcrypto.subtle.digest('SHA-256',b),id=await expressPracticeId(owner,o,digest)
 let r=expressPracticeTransition(newExpressPractice(o),{type:'start'},{id:run,now})
 r=expressPracticeTransition(r,{type:'advance',before:0})
 r=expressPracticeTransition(r,{type:'stop',timedSeconds:15},{now})
 const saved={...expressPracticeDraft({id,revision:0,record:r,locale:'en',timezone:'UTC',localDay:'2026-12-04'}),revision:1,createdAt:now,updatedAt:now}
 assert.equal(await expressAssignedPracticeHistory([n,saved],owner,{complete:false,digest}),null)
 const h=await expressAssignedPracticeHistory([n,saved],owner,{complete:true,digest})
 assert.equal(h.rows.length,1);assert.equal(h.rows[0].timedSeconds,15);assert.equal(h.rows[0].status,'stopped');assert.equal(h.rows[0].before,0)
 assert.equal((await expressAssignedPracticeHistory([n,saved],run,{complete:true,digest})).rows.length,0)
 assert.equal((await expressAssignedPracticeHistory([n,saved,{...saved,id:run}],owner,{complete:true,digest})).rows.length,0)
 assert.equal((await expressAssignedPracticeHistory([{...n,revision:2},saved],owner,{complete:true,digest})).rows.length,0)
})
