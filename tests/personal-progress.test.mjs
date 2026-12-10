import test from 'node:test'
import assert from 'node:assert/strict'
import {readRelaxTensionNote} from '../lib/coaching/relax-tension-rating.mjs'
import {buildPersonalProgress,dailyProgressSeries,normalizeProgressEntries} from '../lib/app/personal-progress.mjs'
const note=(id,day,before,after,extra={})=>({id,kind:'note',revision:1,locale:'en',localDay:day,createdAt:day+'T12:00:00Z',updatedAt:day+'T12:00:00Z',goalId:null,tags:['native-practice','relax-preferences','anti_stress_mini','express-relax','express_relax_mira','relax-tension-v1','relax-topic-general'],text:[before===null?'':'Tension before: '+before+'/10',after===null?'':'Tension after: '+after+'/10'].filter(Boolean).join('\n'),...extra})
test('ES labels, legacy English import, zero and mixed labels',()=>{
 const row=note('a','2026-12-01',7,0,{locale:'es',text:'Tensión antes: 7/10\nTensión después: 0/10'})
 assert.deepEqual(readRelaxTensionNote(row),{before:7,after:0,topic:'general'})
 assert.deepEqual(readRelaxTensionNote({...row,text:'Tension before: 7/10\nTension after: 0/10'}),{before:7,after:0,topic:'general'})
 assert.equal(readRelaxTensionNote({...row,text:'Tension before: 7/10\nTensión después: 0/10'}),null)
 assert.equal(readRelaxTensionNote({...row,locale:'ru'}),null)
})
test('period, repeated attempts, incomplete pair, worsening and zero',()=>{
 const entries=[note('old','2026-11-20',6,1),note('a','2026-12-01',8,0),note('b','2026-12-02',null,5),note('c','2026-12-03',3,7)]
 const m=buildPersonalProgress(entries,{today:'2026-12-04',period:7,topic:'general',complete:true})
 assert.equal(m.attempts.length,3);assert.equal(m.paired,2)
 assert.equal(m.attempts[0].after,0);assert.equal(m.attempts[1].delta,null);assert.equal(m.latest.delta,4);assert.equal(m.closed,2)
 assert.equal(buildPersonalProgress(entries,{today:'2026-12-04',period:30}).attempts.length,4)
 assert.equal(buildPersonalProgress(entries,{today:'2026-12-04',course:'goal'}).attempts.length,0)
})
test('duplicate IDs and malformed days; no fabricated mastery',()=>{
 const a=note('a','2026-12-01',8,0)
 const duplicate=normalizeProgressEntries([a,a,note('bad','2026-02-31',4,3)])
 assert.equal(duplicate.conflict,true);assert.deepEqual(duplicate.entries,[])
 const m=buildPersonalProgress([a,a],{today:'2026-12-04',complete:true})
 assert.equal(m.complete,false);assert.equal(m.attempts.length,0)
 assert.equal(buildPersonalProgress([a],{today:'2026-12-04'}).skills.some(s=>s.level>1),false)
})
test('daily series never merges attempts or invents missing dates',()=>{
 const rows=[{id:'a',day:'2026-12-01',at:'a',before:8,after:2},{id:'b',day:'2026-12-01',at:'b',before:6,after:null},{id:'c',day:'2026-12-03',at:'c',before:null,after:0}]
 assert.deepEqual(dailyProgressSeries(rows,'2026-12-04',7),[{id:'b',day:'2026-12-01',before:6,after:null},{id:'c',day:'2026-12-03',before:null,after:0}])
})

test('language independent explicit check-ins, skill levels, repeats and separate goal ratings',async()=>{
 const {progressJournalDraft,readProgressEvent,progressEvent}=await import('../lib/app/personal-progress-events.mjs')
 const goalId='a1111111-1111-4111-8111-111111111111'
 let index=0
 const row=(input,goal=null)=>{index++;return {...progressJournalDraft(input,{id:'b2222222-2222-4222-8222-'+String(index).padStart(12,'0'),goalId:goal,locale:'es',timezone:'UTC',localDay:'2026-12-01'}),revision:1,createdAt:'2026-12-01T12:00:00Z'}}
 assert.equal(progressEvent({type:'checkin',metric:'energy',value:0}).value,0)
 assert.equal(progressEvent({type:'checkin',metric:'energy',value:11}),null)
 assert.equal(progressEvent({type:'checkin',metric:'goal-progress',value:5}),null)
 assert.equal(progressEvent({type:'skill',skill:'grounding',level:5}),null)
 const first=row({type:'checkin',metric:'energy',value:0})
 assert.equal(readProgressEvent({...first,locale:'ru'}).value,0)
 const entries=[first,row({type:'skill',skill:'grounding',level:3}),row({type:'practice',coachId:'mira',minutes:3,usefulness:0}),row({type:'practice',coachId:'mira',minutes:null,usefulness:null}),row({type:'checkin',metric:'goal-progress',value:4},goalId)]
 const m=buildPersonalProgress(entries,{today:'2026-12-04',complete:true,goalIds:[goalId,'c3333333-3333-4333-8333-333333333333']})
 assert.equal(m.checkins.length,1);assert.equal(m.checkins[0].value,0)
 assert.equal(m.independent.length,2);assert.equal(m.independent[0].usefulness,0)
 assert.equal(m.skills.find(s=>s.id==='grounding').level,3)
 assert.equal(m.skills.find(s=>s.id==='grounding').selfReported,true)
 assert.equal(m.goals[0].ratings[0].value,4);assert.equal(m.goals[1].ratings.length,0)
 assert.equal(m.goals[0].completed,0);assert.equal(m.practices.length,0)
})

test('period PDF refuses incomplete history and preserves zero and subjective goals',async()=>{
 const {personalProgressPdfOptions}=await import('../lib/app/personal-progress-report.mjs')
 const m=buildPersonalProgress([note('a','2026-12-01',7,0)],{today:'2026-12-04',complete:true})
 const options=personalProgressPdfOptions(m,{locale:'ru',period:7,today:'2026-12-04'})
 assert.equal(options.slug,'personal-progress')
 assert.ok(options.entries.some(row=>row.answer.includes('0/10')))
 assert.throws(()=>personalProgressPdfOptions({...m,complete:false},{today:'2026-12-04'}))
})
test('Deep adapter accepts only exact finalized bindings and preserves zero',async()=>{
 const {deepProgressRecord}=await import('../lib/app/personal-progress-deep.mjs')
 const {ANTI_STRESS_COURSE}=await import('../lib/coaching/anti-stress-course.mjs')
 const run={programId:ANTI_STRESS_COURSE.id,programType:'therapy',id:'a1111111-1111-4111-8111-111111111111',totalElapsedMs:900000,days:ANTI_STRESS_COURSE.sessions.map((s,i)=>({sessionId:s.id,protocolId:'b2222222-2222-4222-8222-'+String(i).padStart(12,'0'),elapsedMs:i===0?900000:0,status:i===0?'time_limit':'not_started'}))}
 const day=run.days[0],data={run:{id:run.id},binding:{courseRunId:run.id,protocolId:day.protocolId,sessionId:day.sessionId,programType:'therapy',time:{status:'time_limit'}},reviewRevision:2,finalization:{revision:2,atMs:Date.parse('2026-12-04T12:00:00Z')},result:{sessionId:day.sessionId,programType:'therapy',stress:{selfReported:true,before:7,after:0}}}
 assert.equal(deepProgressRecord(run,day,data).after,0)
 assert.equal(deepProgressRecord(run,day,{...data,finalization:null}),null)
 assert.equal(deepProgressRecord(run,day,{...data,binding:{...data.binding,protocolId:run.days[1].protocolId}}),null)
 assert.equal(deepProgressRecord(run,day,{...data,result:{...data.result,stress:{selfReported:false,before:7,after:0}}}).after,null)
})

test('structured records are validated and cannot be retagged or shared through coach handoff',async()=>{
 const {progressJournalDraft,assertProgressJournalWrite,progressEventCorrection,isPrivateProgressSource}=await import('../lib/app/personal-progress-events.mjs')
 const row={...progressJournalDraft({type:'checkin',metric:'energy',value:8},{id:'b2222222-2222-4222-8222-222222222222',locale:'en',timezone:'UTC',localDay:'2026-12-04'}),revision:1}
 assert.doesNotThrow(()=>assertProgressJournalWrite(null,{...row,revision:0}))
 assert.equal(isPrivateProgressSource({...row,tags:[]}),true)
 assert.equal(isPrivateProgressSource({tags:['relax-tension-v1']}),true)
 assert.equal(isPrivateProgressSource({tags:['hh-assigned-practice-v1','express-relax-practice']}),true)
 assert.equal(isPrivateProgressSource({tags:['native-draft-v1']}),true)
 assert.equal(isPrivateProgressSource({nativeDraft:{schema:'HH_NATIVE_DRAFT_V1'},tags:[]}),true)
 assert.equal(isPrivateProgressSource({tags:['ordinary']}),false)
 assert.throws(()=>assertProgressJournalWrite(row,{...row,tags:[],text:'generic note'}))
 assert.throws(()=>assertProgressJournalWrite(null,{...row,text:'invalid'}))
 assert.throws(()=>assertProgressJournalWrite(row,{...row,material:{kind:'photo',id:'portrait'}}))
 assert.equal(progressEventCorrection(row,{metric:'stress'}),null)
 const corrected={...row,text:progressEventCorrection(row,{value:0})}
 assert.doesNotThrow(()=>assertProgressJournalWrite(row,corrected))
 assert.equal(JSON.parse(corrected.text).value,0)
})
test('calendar weeks preserve boundaries, and negative feedback cannot generate automatic repetition',async()=>{
 const {progressWeekBounds}=await import('../lib/app/personal-progress.mjs')
 assert.deepEqual(progressWeekBounds('2026-12-04'),{start:'2026-11-30',end:'2026-12-04',offset:0})
 assert.deepEqual(progressWeekBounds('2026-12-04',1),{start:'2026-11-23',end:'2026-11-29',offset:1})
 const entries=[note('outside','2026-11-29',5,4),note('inside','2026-12-01',4,8)]
 const m=buildPersonalProgress(entries,{today:'2026-12-04',fromDay:'2026-11-30',period:7,complete:true})
 assert.equal(m.attempts.length,1);assert.equal(m.recommendation.kind,'review')
 assert.equal(buildPersonalProgress(entries,{today:'2026-12-04',complete:false}).recommendation,null)
})

test('Clarity uses exact reviewed session and consent for a same-session support pair',async()=>{
 const {clarityProgressRecord}=await import('../lib/app/personal-progress-clarity.mjs')
 const run={id:'a1111111-1111-4111-8111-111111111111',ordinal:1,access:'free',status:'in_progress',totalElapsedMs:1200000,days:[1,2,3].map(day=>({day,protocolId:'b2222222-2222-4222-8222-'+String(day).padStart(12,'0'),elapsedMs:day===2?1200000:0,remainingMs:day===2?0:1200000,status:day===2?'time_limit':'not_started'}))}
 const day=run.days[1],v='version-1',baseRow={status:'confirmed',source:'client_reviewed_quote',scenarioVersion:v}
 const rows=[{...baseRow,id:'support_scale_consent',methodDecision:'accepted'},{...baseRow,id:'optional_scale_before',requiresConsent:'support_scale_consent',quote:'0'},{...baseRow,id:'optional_scale_after',requiresConsent:'support_scale_consent',quote:'7'}]
 const data={courseRunId:run.id,day:2,protocolId:day.protocolId,transcript:{id:day.protocolId,courseRunId:run.id,reviewed:true,turns:[]},sessionProtocol:{id:day.protocolId,day:2,reviewed:true,rows:[]},result:{id:day.protocolId,day:2,courseSessionId:'clarity_day_2',savedAt:'2026-12-04T12:00:00Z',rows}}
 assert.equal(clarityProgressRecord(run,day,data).before,0)
 assert.equal(clarityProgressRecord(run,day,data).delta,7)
 assert.equal(clarityProgressRecord(run,day,{...data,result:{...data.result,rows:[{...rows[0],methodDecision:'declined'},...rows.slice(1)]}}).delta,null)
 assert.equal(clarityProgressRecord(run,day,{...data,result:{...data.result,rows:[...rows,{...rows[1]}]}}).before,null)
 assert.throws(()=>clarityProgressRecord(run,day,{...data,courseRunId:'wrong'}))
 assert.throws(()=>clarityProgressRecord(run,day,{...data,transcript:{...data.transcript,reviewed:false}}))
})

test('My Reports uses same-attempt ratings, explicit missing target and one complete private PDF',async()=>{
 const {expressDaybookReport,expressDaybookReportPdf,expressReportCopy}=await import('../lib/app/express-daybook-report.mjs')
 const reviewed=note('rated','2026-12-03',7,0)
 reviewed.tags.push('express-relax-reviewed','relax-feedback-comfortable')
 const args={today:'2026-12-04',complete:true}
 const r=expressDaybookReport([reviewed],args)
 assert.equal(r.methods.length,7);assert.equal(r.latest.before,7);assert.equal(r.latest.after,0);assert.equal(r.target,null);assert.equal(r.reviewed,1)
 assert.equal(r.recommendations[0].kind,'review')
 const pdf=expressDaybookReportPdf(r,args);assert.equal(pdf.entryKind,'course');assert.ok(pdf.entries.some(e=>e.answer.includes('0/10')))
 assert.equal(expressDaybookReportPdf(expressDaybookReport([reviewed],{...args,complete:false}),args),null)
 assert.equal(expressDaybookReportPdf(expressDaybookReport([reviewed,reviewed],args),args),null)
 const newer=expressDaybookReport([reviewed,note('partial','2026-12-04',5,null)],args)
 assert.equal(newer.latest.after,null);assert.equal(newer.latest.delta,null);assert.equal(newer.methods[0].feedback,null)
 const bad=note('bad','2026-12-04',2,7)
 bad.tags.push('express-relax-reviewed','relax-feedback-uncomfortable')
 assert.equal(expressDaybookReport([bad],args).recommendations[0].kind,'avoid')
 assert.equal(expressDaybookReportPdf(expressDaybookReport([],args),args),null)
 for(const locale of ['en','ru','es'])assert.ok(Object.values(expressReportCopy(locale)).every(v=>typeof v==='string'&&v.length))
})

test('Express target is a private, topic-specific user decision, including zero and clear',async()=>{
 const {progressJournalDraft,readProgressEvent,progressEvent,assertProgressJournalWrite,progressEventCorrection,progressEventReadable,isPrivateProgressSource}=await import('../lib/app/personal-progress-events.mjs')
 const {expressDaybookReport,expressDaybookReportPdf}=await import('../lib/app/express-daybook-report.mjs')
 const make=(suffix,topic,value,day)=>({...progressJournalDraft({type:'express-target',topic,value},{id:'b2222222-2222-4222-8222-'+String(suffix).padStart(12,'0'),locale:'en',timezone:'UTC',localDay:day}),revision:1,createdAt:day+'T12:00:00Z'})
 const target=make(940,'general',0,'2026-12-03'),other=make(941,'body',5,'2026-12-04'),clear=make(942,'general',null,'2026-12-04')
 assert.equal(readProgressEvent(target).value,0)
 assert.equal(progressEvent({type:'express-target',topic:'other',value:3}),null)
 assert.equal(progressEvent({type:'express-target',topic:'general',value:11}),null)
 assert.equal(progressEvent({type:'express-target',topic:'general',value:3,claim:'inferred'}),null)
 assert.ok(isPrivateProgressSource(target));assert.ok(progressEventReadable(target,'ru').includes('0/10'))
 assert.doesNotThrow(()=>assertProgressJournalWrite(null,{...target,revision:0}))
 assert.throws(()=>assertProgressJournalWrite(target,{...other,id:target.id}))
 assert.equal(progressEventCorrection(target,{topic:'body'}),null)
 assert.doesNotThrow(()=>assertProgressJournalWrite(target,{...target,text:progressEventCorrection(target,{value:null})}))
 const ratings=[note('r1','2026-12-02',8,6),note('r2','2026-12-04',6,0)]
 const args={today:'2026-12-04',complete:true}
 const r=expressDaybookReport([...ratings,target,other],args)
 assert.equal(r.target,0);assert.equal(r.targetRecordId,target.id)
 assert.equal(r.series.length,2);assert.equal(r.series[1].after,0)
 assert.ok(expressDaybookReportPdf(r,args).entries[0].answer.includes('Plan: 0/10'))
 assert.equal(expressDaybookReport([...ratings,target,other,clear],args).target,null)
 assert.equal(expressDaybookReport([...ratings,target],{...args,complete:false}).target,null)
 assert.equal(buildPersonalProgress([target],args).checkins.length,0)
})

test('separate reports route uses one exact owned run and refuses invalid binding',async()=>{
 const {daybookRunReportHref,daybookRunReportSelection,collectDaybookRunReport}=await import('../lib/app/daybook-run-reports.mjs')
 const id='a1111111-1111-4111-8111-111111111111',other='b1111111-1111-4111-8111-111111111111'
 const href=daybookRunReportHref({kind:'clarity',id},'ru')
 assert.equal(href,'/ru/app/daybook?program=clarity&courseRunId='+id+'&view=reports')
 assert.deepEqual(daybookRunReportSelection(new URL(href,'https://test.example').searchParams),{program:'clarity',id,invalid:false})
 assert.equal(daybookRunReportSelection(new URLSearchParams('program=clarity&view=reports&courseRunId='+id+'&courseRunId='+other)).invalid,true)
 assert.equal(daybookRunReportHref({kind:'catalog',id},'en'),null)
 assert.equal(daybookRunReportSelection(new URLSearchParams('program=express-relax&view=reports')),null)
 const run={id,ordinal:1,access:'free',status:'ready',totalElapsedMs:0,days:[1,2,3].map(day=>({day,protocolId:'b2222222-2222-4222-8222-'+String(day).padStart(12,'0'),elapsedMs:0,remainingMs:1200000,status:'not_started'}))}
 const args={accountId:other,program:'clarity',runId:id,locale:'en'}
 let reads=0
 const report=await collectDaybookRunReport(async(path,body,method,opts)=>{reads++;assert.equal(opts.accountId,other);assert.equal(path,'clarity-course/runs?id='+id);return {run}},args)
 assert.equal(reads,1);assert.equal(report.reviewed,0);assert.equal(report.latest,null);assert.equal(report.pdf,null);assert.equal(report.sections.length,3)
 await assert.rejects(()=>collectDaybookRunReport(async()=>({run:{...run,id:other}}),args),/REPORT_SCOPE/)
 const {ANTI_STRESS_COURSE}=await import('../lib/coaching/anti-stress-course.mjs')
 const deep={id,programId:ANTI_STRESS_COURSE.id,programType:'therapy',revision:1,totalElapsedMs:0,days:ANTI_STRESS_COURSE.sessions.map((s,i)=>({sessionId:s.id,protocolId:'c2222222-2222-4222-8222-'+String(i).padStart(12,'0'),elapsedMs:0,status:'not_started'}))}
 const r=await collectDaybookRunReport(async(path,body,method,opts)=>{assert.equal(path,'anti-stress/session?view=run&runId='+id);assert.equal(opts.accountId,other);return {run:deep}},{...args,program:'anti-stress'})
 assert.equal(r.reviewed,0);assert.equal(r.pdf,null);assert.equal(r.sections.length,3)
 await assert.rejects(()=>collectDaybookRunReport(async()=>({run:{...deep,days:[deep.days[0],{...deep.days[1],protocolId:deep.days[0].protocolId},deep.days[2]]}}),{...args,program:'anti-stress'}),/REPORT_SCOPE/)
})


test('combined report separates course metrics, periods and zero, rejects incomplete sources',async()=>{
 const {unifiedProgressPdfOptions}=await import('../lib/app/personal-progress-unified-pdf.mjs')
 const model=buildPersonalProgress([note('a','2026-12-04',5,0)],{today:'2026-12-04',complete:true})
 const id=n=>'a1111111-1111-4111-8111-'+String(n).padStart(12,'0')
 const deep=[{id:id(1),runId:id(10),sessionId:'anti_stress_ground',at:'2026-12-04T12:00:00Z',before:7,after:0},{id:id(2),runId:id(11),sessionId:'anti_stress_calm',at:'2026-11-01T12:00:00Z',before:9,after:1}]
 const clarity=[{id:id(3),runId:id(12),ordinal:1,session:2,at:'2026-12-04T12:00:00Z',before:0,after:6,confidence:null},{id:id(4),runId:id(12),ordinal:1,session:3,at:'2026-12-04T13:00:00Z',before:null,after:null,confidence:0}]
 const opts={locale:'ru',today:'2026-12-04',period:7,timezone:'UTC'}
 const pdf=unifiedProgressPdfOptions({model,deep,clarity},opts)
 assert.equal(pdf.entryKind,'course');assert.equal(pdf.slug,'personal-progress-combined')
 assert.ok(pdf.entries.some(e=>e.question.startsWith('Deep Anti-Stress')&&e.answer.includes('Напряжение')&&e.answer.includes('0/10')))
 assert.ok(pdf.entries.some(e=>e.question.startsWith('Экспресс-коучинг')&&e.answer.includes('Доступность поддержки')&&e.answer.includes('0/10')))
 assert.ok(pdf.entries.some(e=>e.answer.includes('Уверенность в следующем шаге: 0/10')))
 assert.ok(!JSON.stringify(pdf).includes('2026-11-01'))
 assert.throws(()=>unifiedProgressPdfOptions({model,deep:null,clarity},opts))
 assert.throws(()=>unifiedProgressPdfOptions({model:{...model,complete:false},deep,clarity},opts))
 assert.throws(()=>unifiedProgressPdfOptions({model:{...model,assignedUnverified:1},deep,clarity},opts))
 assert.throws(()=>unifiedProgressPdfOptions({model,deep:[deep[0],deep[0]],clarity},opts))
 assert.throws(()=>unifiedProgressPdfOptions({model,deep,clarity:[{...clarity[0],confidence:3}]},opts))
 for(const locale of ['en','es'])assert.equal(unifiedProgressPdfOptions({model,deep,clarity},{...opts,locale}).locale,locale)
})


test('coaching effect uses one exact private attempt and immutable pre/post phases',async()=>{
 const {coachingEffectJournalId,coachingEffectRows,normalizeCoachingEffect,validCoachingEffectTransition}=await import('../lib/coaching/coaching-effect.mjs')
 const {progressJournalDraft,readProgressEvent,assertProgressJournalWrite,progressEventReadable,isPrivateProgressSource,progressEventCorrection}=await import('../lib/app/personal-progress-events.mjs')
 const sessionId='b2222222-2222-4222-8222-222222222222',otherId='b2222222-2222-4222-8222-222222222223'
 for(const [sessionKind,scenarioVersion] of [['life','clarity-20261130-timing'],['life','hh-coaching-attuned-20261205-v1-native-clarity'],['goal','hh-goal-g1-v1-20261129']])for(const locale of ['ru','en','es']){
  const before={type:'coaching-effect',sessionId,sessionKind,scenarioVersion,before:[0,null,7],after:null}
  const after={...before,after:[8,4,2]}
  const options={id:coachingEffectJournalId(sessionId),locale,timezone:'UTC',localDay:'2026-12-09'}
  const start={...progressJournalDraft(before,options),revision:1},end={...progressJournalDraft(after,options),revision:2}
  assert.notEqual(coachingEffectJournalId(sessionId),coachingEffectJournalId(otherId))
  assert.equal(readProgressEvent(start).before[0],0)
  assert.deepEqual(coachingEffectRows(readProgressEvent(end),locale).map(r=>r.change),[8,null,-5])
  assert.doesNotThrow(()=>assertProgressJournalWrite(null,{...start,revision:0}))
  assert.doesNotThrow(()=>assertProgressJournalWrite(start,end))
  assert.throws(()=>assertProgressJournalWrite(null,end))
  assert.equal(isPrivateProgressSource(end),true)
  assert.equal(progressEventCorrection(end,{before:[1,2,3]}),null)
  assert.match(progressEventReadable(end,locale),/\+8/)
  assert.match(progressEventReadable(end,locale),/-5/)
  assert.equal(readProgressEvent({...end,id:coachingEffectJournalId(otherId)}),null)
  assert.throws(()=>progressJournalDraft(before,{...options,id:sessionId}))
  for(const bad of [{...after,before:[1,null,7]},{...after,scenarioVersion:'wrong'},{...after,sessionId:otherId},{...after,before:null}])assert.equal(validCoachingEffectTransition(before,bad),false)
  for(const scores of [[11,2,3],[-1,2,3],['0',2,3],[null,null,null],[0,2],Array(3)])assert.equal(normalizeCoachingEffect({...before,before:scores}),null)
  const missing={...after,before:null}
  assert.equal(validCoachingEffectTransition(null,missing),true)
  assert.equal(validCoachingEffectTransition(missing,after),false)
  assert.deepEqual(coachingEffectRows(missing,locale).map(r=>r.change),[null,null,null])
  assert.equal(validCoachingEffectTransition(after,{...after,after:[8,4,3]}),false)
 }
})

test('coaching effect recorder retries the same operation and restores the actual baseline',async()=>{
 const {createCoachingEffectRecorder}=await import('../lib/coaching/coaching-effect-recorder.mjs')
 const {coachingEffectJournalId,coachingEffectRows}=await import('../lib/coaching/coaching-effect.mjs')
 const {assertProgressJournalWrite}=await import('../lib/app/personal-progress-events.mjs')
 const accountId='a1111111-1111-4111-8111-111111111111',sessionId='b2222222-2222-4222-8222-222222222222'
 const options={accountId,sessionId,sessionKind:'life',scenarioVersion:'clarity-20261130-timing',locale:'ru',timezone:'UTC',day:'2026-12-09'}
 let stored=null,failFirst=true,operations=[],counter=0
 const fetcher=async(path,body,method,scope)=>{
  assert.equal(scope.accountId,accountId)
  if(method==='GET'){assert.equal(path,'daybook-journal?id='+coachingEffectJournalId(sessionId));return {entry:stored}}
  assert.equal(path,'daybook-journal');operations.push(body.operationId)
  if(stored?.lastOperation===body.operationId)return {saved:true,entry:stored}
  assert.equal(body.revision,stored?.revision??0)
  assertProgressJournalWrite(stored,body)
  stored={...body,revision:body.revision+1,lastOperation:body.operationId}
  if(failFirst){failFirst=false;throw Error('lost ACK')}
  return {saved:true,entry:stored}
 }
 const newId=()=>('c3333333-3333-4333-8333-'+String(++counter).padStart(12,'0'))
 const first=createCoachingEffectRecorder({...options,fetcher,newId,fresh:true})
 assert.equal(first.record('before',[0,5,null]),true)
 assert.equal(await first.flush(),false)
 assert.equal(first.snapshot().pendingPhase,'before')
 assert.equal(first.record('after',[1,2,3]),false)
 assert.equal(await first.retry(),true)
 assert.equal(operations[0],operations[1])
 assert.deepEqual(first.snapshot().event.before,[0,5,null])
 assert.equal(first.record('before',[1,2,3]),false)
 const resumed=createCoachingEffectRecorder({...options,fetcher,newId})
 assert.equal(await resumed.load(),true)
 assert.deepEqual(resumed.snapshot().event.before,[0,5,null])
 assert.equal(resumed.record('after',[8,3,7]),true)
 assert.equal(await resumed.flush(),true)
 assert.deepEqual(coachingEffectRows(resumed.snapshot().event,'ru').map(r=>r.change),[8,-2,null])
 assert.equal(resumed.record('after',[1,2,3]),false)
 const conflict=createCoachingEffectRecorder({...options,fetcher,newId,scenarioVersion:'hh-coaching-attuned-20261205-v1-native-clarity'})
 assert.equal(await conflict.load(),false)
 assert.equal(conflict.record('after',[1,2,3]),false)
})
