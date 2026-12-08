import test from 'node:test'
import assert from 'node:assert/strict'
import {createClarityCourseClock,validateClarityCourseClock} from '../lib/coaching/clarity-course-clock.mjs'
import {createAntiStressCourseClock,validateAntiStressCourseClock} from '../lib/coaching/anti-stress-clock.mjs'
import {ANTI_STRESS_SESSION_IDS} from '../lib/coaching/coach-program-mode.mjs'
import {antiStressScenario} from '../lib/coaching/anti-stress-course.mjs'
import {createAntiStressRun,validateAntiStressRun,advanceAntiStressRun,antiStressRunBinding,antiStressRunSummary,antiStressRunNewDailyClaims,antiStressBoundProtocol,antiStressRunDirective,appendAntiStressObservation,antiStressMeditationArtifact,expireAntiStressRunObservation,antiStressRunCredentialWindow,assertAntiStressCredentialEvent} from '../lib/coaching/anti-stress-runs.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const input=(n=1,access='free')=>({id:id(n),protocolIds:[id(n+1),id(n+2),id(n+3)],createdAt:0,access})
function event(run,day,type,atMs,{seg=50,decision='start',coachId='mira',...extra}={}){
 const protocolId=run.protocolIds[day-1],connectionId=id(seg+100)
 return {courseRunId:run.id,sessionId:ANTI_STRESS_SESSION_IDS[day-1],expectedRevision:run.clock.revision,day,type,atMs,protocolId,segmentId:id(seg),connectionId,coachId,
 ...(type==='begin'?{consent:{kind:'explicit_client_session_consent',decision,protocolId,connectionId,coachId,atMs,turnId:'consent:'+seg}}:{evidence:type==='observe'?'server_observed_connected':'server_observed_stop'}),...extra}
}
function tick(run,day,start,duration,seg=50){for(let t=10000;t<=duration;t+=10000)run=advanceAntiStressRun(run,event(run,day,'observe',start+t,{seg}));return run}
test('independent immutable therapy mode and 900-second trusted cap',()=>{
 let run=createAntiStressRun(input())
 assert.throws(()=>validateAntiStressRun({...run,programType:'coaching'}))
 assert.throws(()=>validateAntiStressCourseClock(createClarityCourseClock()))
 assert.throws(()=>validateClarityCourseClock(createAntiStressCourseClock()))
 assert.throws(()=>advanceAntiStressRun(run,event(run,1,'begin',0,{consent:true})),/NOT_AUTHORIZED/)
 run=advanceAntiStressRun(run,event(run,1,'begin',0))
 assert.deepEqual(antiStressRunNewDailyClaims(null,run),[{calendarDay:'1970-01-01',protocolId:id(2)}])
 run=tick(run,1,0,300000)
 run=advanceAntiStressRun(run,event(run,1,'disconnect',301000))
 assert.equal(antiStressRunSummary(run).days[0].remainingMs,600000)
 assert.throws(()=>advanceAntiStressRun(run,event(run,1,'begin',400000,{seg:51})),/NOT_AUTHORIZED/)
 run=advanceAntiStressRun(run,event(run,1,'begin',400000,{seg:51,decision:'continue',coachId:'caesar'}))
 assert.equal(antiStressRunBinding(run,ANTI_STRESS_SESSION_IDS[0],id(2)).time.elapsedSeconds,300)
 run=tick(run,1,400000,590000,51)
 run=advanceAntiStressRun(run,event(run,1,'observe',1001000,{seg:51}))
 assert.equal(antiStressRunSummary(run).days[0].elapsedMs,900000)
 assert.equal(antiStressRunSummary(run).days[0].remainingMs,0)
 assert.equal(run.clock.days[0].segments[1].coachId,'caesar')
 assert.throws(()=>advanceAntiStressRun(run,event(run,2,'begin',1002000,{seg:52})),/DAILY_SESSION_LIMIT/)
 assert.throws(()=>antiStressRunBinding(run,ANTI_STRESS_SESSION_IDS[1],id(2)),/CONFLICT/)
 for(let d=2;d<=3;d++){let at=(d-1)*86400000;run=advanceAntiStressRun(run,event(run,d,'begin',at,{seg:50+d}));run=tick(run,d,at,900000,50+d)}
 assert.equal(antiStressRunSummary(run).totalElapsedMs,2700000)
 assert.equal(antiStressRunSummary(run).status,'completed')
})
test('Director and report consume exact bound server data; browser timing cannot promote state',()=>{
 let run=createAntiStressRun(input())
 const sid=ANTI_STRESS_SESSION_IDS[0],pid=id(2),binding=antiStressRunBinding(run,sid,pid)
 const ledger={courseRunId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:binding.scenarioVersion,rows:[]}
 const context={safetyState:'clear',connected:true,elapsedSeconds:400,sessionConsent:'accepted',practiceConsent:'accepted'}
 assert.equal(antiStressRunDirective(run,sid,pid,ledger,context).action,'invite-explicit-start')
 assert.throws(()=>antiStressBoundProtocol(run,sid,pid,{...ledger,courseRunId:id(100)}),/CONFLICT/)
 run=advanceAntiStressRun(run,event(run,1,'begin',0));run=tick(run,1,0,360000)
 assert.equal(antiStressRunDirective(run,sid,pid,ledger,context).action,'invite-practice-consent')
 const accepted={...ledger,rows:[{fieldId:'practice_consent',scenarioVersion:binding.scenarioVersion,status:'confirmed',reviewed:true,evidenceId:'consent-1',value:'accepted'}]}
 assert.equal(antiStressRunDirective(run,sid,pid,accepted,context).action,'guide-one-cue-and-wait')
 assert.equal(antiStressRunDirective(run,sid,pid,accepted,{...context,distressIncreased:true}).action,'stop-practice-and-offer-support')
 assert.equal(antiStressBoundProtocol(run,sid,pid,accepted).result.stress.before,null)
 run=advanceAntiStressRun(run,event(run,1,'disconnect',361000))
 assert.equal(antiStressRunDirective(run,sid,pid,accepted,context).action,'hold')
})

test('trusted review append preserves provenance, rejects conflicting scope and supports correction',()=>{
 let run=createAntiStressRun(input())
 run=advanceAntiStressRun(run,event(run,1,'begin',0));run=tick(run,1,0,10000)
 const sid=ANTI_STRESS_SESSION_IDS[0],pid=id(2)
 const scope={courseRunId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:antiStressRunBinding(run,sid,pid).scenarioVersion,segmentId:id(50),connectionId:id(150),coachId:'mira',atMs:10000}
 let state=null
 const apply=e=>{state=appendAntiStressObservation(run,sid,pid,state,e)}
 const turn=(n,role,text)=>({...scope,eventId:'evt:'+n,turnId:'turn:'+n,expectedRevision:state?.revision??0,kind:'turn',proof:'server_observed_final_turn',role,text})
 apply(turn(1,'coach','Which resource?'));apply(turn(2,'client','Quiet shore'));apply(turn(3,'client','Yes, quiet shore'))
 const review={...scope,eventId:'review:1',expectedRevision:3,kind:'review',proof:'server_observed_explicit_field_review',role:'client',fieldId:'resource_selected',status:'confirmed',value:'Quiet shore',questionTurnId:'turn:1',answerTurnId:'turn:2',confirmationTurnId:'turn:3'}
 assert.throws(()=>apply({...review,courseRunId:id(99)}),/CONFLICT/)
 assert.throws(()=>apply({...review,confirmationTurnId:'turn:1'}),/CONFLICT/)
 assert.throws(()=>apply({...review,proof:'model_guess'}),/CONFLICT/)
 apply(review);assert.equal(state.revision,4);apply(review);assert.equal(state.revision,4)
 assert.throws(()=>apply({...review,value:'invented'}),/CONFLICT/)
 assert.equal(antiStressBoundProtocol(run,sid,pid,state).result.resources.selected,'Quiet shore')
 apply(turn(4,'coach','Remove resource?'));apply(turn(5,'client','Remove'));apply(turn(6,'client','Yes'))
 apply({...review,eventId:'review:2',expectedRevision:7,status:'skipped',value:null,questionTurnId:'turn:4',answerTurnId:'turn:5',confirmationTurnId:'turn:6'})
 assert.equal(state.rows.length,1);assert.equal(state.reviews.length,2);assert.equal(state.turns.length,6)
 assert.equal(antiStressBoundProtocol(run,sid,pid,state).result.resources.selected,null)
 assert.throws(()=>apply({...turn(7,'client','x'),atMs:10001}),/CONFLICT/)
})

test('separate meditation requires safe completion, preserves client edits and respects revocation',()=>{
 let run=createAntiStressRun(input())
 run=advanceAntiStressRun(run,event(run,1,'begin',0))
 const sid=ANTI_STRESS_SESSION_IDS[0],pid=id(2),version=antiStressRunBinding(run,sid,pid).scenarioVersion
 const ledger={courseRunId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:version,rows:Object.entries({practice_consent:'accepted',practice_status:'attempted',resource_kind:'imagery',resource_selected:'quiet shore',resource_response:'comfortable',meditation_consent:'accepted'}).map(([fieldId,value])=>({fieldId,value,status:'confirmed',reviewed:true,evidenceId:fieldId,scenarioVersion:version}))}
 const create={type:'create',expectedRevision:0,atMs:900000,safeClosureVerified:true,storageConsentVerified:true}
 assert.throws(()=>antiStressMeditationArtifact(run,pid,ledger,null,create),/CONFLICT/)
 run=tick(run,1,0,900000)
 assert.throws(()=>antiStressMeditationArtifact(run,pid,ledger,null,{...create,safeClosureVerified:false}),/CONFLICT/)
 assert.throws(()=>antiStressMeditationArtifact(run,pid,ledger,null,{...create,storageConsentVerified:false}),/CONFLICT/)
 const reviewLedger={...ledger,revision:8}
 const request={type:'owner_request',expectedRevision:0,expectedReviewRevision:8,ownerConfirmed:true,storageConsent:true,readyToRead:true,atMs:900000}
 assert.deepEqual(antiStressMeditationArtifact(run,pid,reviewLedger,null,{type:'availability'}),{eligible:true,reviewRevision:8})
 for(const change of [{ownerConfirmed:false},{storageConsent:false},{readyToRead:false},{expectedReviewRevision:7}])assert.throws(()=>antiStressMeditationArtifact(run,pid,reviewLedger,null,{...request,...change}),/CONFLICT/)
 const requested=antiStressMeditationArtifact(run,pid,reviewLedger,null,request,'ru')
 assert.equal(requested.origin,'owner_requested_after_session');assert.match(requested.body,/quiet shore/)
 assert.equal(antiStressMeditationArtifact(run,pid,reviewLedger,requested,{type:'availability'}),null)
 const draft=antiStressMeditationArtifact(run,pid,ledger,null,create,'ru')
 assert.equal(draft.status,'draft');assert.match(draft.body,/quiet shore/)
 assert.throws(()=>antiStressMeditationArtifact(run,pid,ledger,draft,create),/CONFLICT/)
 const saved=antiStressMeditationArtifact(run,pid,ledger,draft,{type:'save',expectedRevision:1,atMs:900001,body:'My own words'},'ru')
 assert.equal(saved.body,'My own words');assert.equal(saved.revision,2)
 assert.equal(antiStressMeditationArtifact(run,pid,ledger,saved,{type:'view'},'ru').body,'My own words')
 assert.throws(()=>antiStressMeditationArtifact(run,pid,ledger,saved,{type:'save',expectedRevision:1,atMs:900002,body:'stale'}),/CONFLICT/)
 // Changed or newly issued consent/comfort/type invalidates the earlier
 // version without destroying a client's edited text behind their back.
 for(const fieldId of ['meditation_consent','practice_consent','practice_status','resource_kind','resource_response']){
  const revised={...ledger,rows:ledger.rows.map(row=>row.fieldId===fieldId?{...row,evidenceId:fieldId+':new'}:row)}
  assert.equal(antiStressMeditationArtifact(run,pid,revised,saved,{type:'view'},'ru').status,'needs_review')
  assert.throws(()=>antiStressMeditationArtifact(run,pid,revised,saved,{type:'save',expectedRevision:2,atMs:900002,body:'stale'}),/CONFLICT/)
 }
 const revoked={...ledger,rows:ledger.rows.map(r=>r.fieldId==='meditation_consent'?{...r,value:'declined'}:r)}
 assert.equal(antiStressMeditationArtifact(run,pid,revoked,saved,{type:'view'},'ru').body,null)
 const declined=antiStressMeditationArtifact(run,pid,revoked,saved,{type:'decline',expectedRevision:2,atMs:900002})
 assert.equal(declined.status,'declined');assert.equal(declined.body,null)
})

test('abandoned connection cannot credit lost time; remint is bounded by trusted remaining time and old expiry',()=>{
 let run=createAntiStressRun(input())
 const sid=ANTI_STRESS_SESSION_IDS[0],pid=id(2)
 const window=(now,previousCredentialExpiresAt=null)=>antiStressRunCredentialWindow(run,{sessionId:sid,protocolId:pid,now,previousCredentialExpiresAt})
 assert.equal(window(0).expiresAt,new Date(900000).toISOString())
 assert.throws(()=>window(0,1),/CREDENTIAL_BUSY/)
 run=advanceAntiStressRun(run,event(run,1,'begin',0));run=tick(run,1,0,300000)
 assert.throws(()=>window(300000),/CONFLICT/)
 assert.equal(expireAntiStressRunObservation(run,315000),run)
 assert.throws(()=>expireAntiStressRunObservation(run,299999),/CONFLICT/)
 run=expireAntiStressRunObservation(run,315001)
 assert.equal(run.clock.days[0].status,'paused')
 assert.equal(run.clock.days[0].elapsedMs,300000)
 assert.equal(run.clock.days[0].segments[0].reason,'lost_observation')
 assert.throws(()=>window(315001),/CREDENTIAL_BUSY/)
 assert.throws(()=>window(315001,900000),/CREDENTIAL_BUSY/)
 assert.throws(()=>window(900000,299999),/CREDENTIAL_BUSY/)
 assert.equal(window(900000,900000).expiresAt,new Date(1500000).toISOString())
 assert.equal(window(900000,900000).newSessionExpireTime,new Date(945000).toISOString())
 assert.throws(()=>antiStressRunCredentialWindow(run,{sessionId:ANTI_STRESS_SESSION_IDS[1],protocolId:id(3),now:900000,previousCredentialExpiresAt:900000}),/CONFLICT/)
 assert.throws(()=>advanceAntiStressRun(run,event(run,1,'begin',900000,{seg:51})),/NOT_AUTHORIZED/)
 run=advanceAntiStressRun(run,event(run,1,'begin',900000,{seg:51,decision:'continue',coachId:'caesar'}))
 assert.equal(run.clock.days[0].elapsedMs,300000)
 run=tick(run,1,900000,600000,51)
 assert.equal(run.clock.days[0].status,'time_limit')
 assert.throws(()=>window(1500000,1500000),/CONFLICT/)
})

test('therapy clock and reviewed turns must belong to the current shared credential, never Clarity or an expired token',()=>{
 const lease={programKind:'therapy',leaseId:id(90),courseRunId:id(1),protocolId:id(2),day:1,reservedAtMs:1000,possibleExpiresAtMs:901000}
 const start={type:'begin',courseRunId:lease.courseRunId,protocolId:lease.protocolId,day:1,sessionId:ANTI_STRESS_SESSION_IDS[0],connectionId:lease.leaseId,atMs:1000,consent:{connectionId:lease.leaseId}}
 const reject=/ANTI_STRESS_CREDENTIAL_EVENT_REJECTED/
 assert.equal(assertAntiStressCredentialEvent(lease,start),true)
 for(const wrong of [{courseRunId:id(3)},{protocolId:id(4)},{day:2},{sessionId:ANTI_STRESS_SESSION_IDS[1]},{connectionId:id(91)},{atMs:999},{atMs:901000},{consent:{connectionId:id(91)}},{type:'token_minted'}])assert.throws(()=>assertAntiStressCredentialEvent(lease,{...start,...wrong}),reject)
 assert.throws(()=>assertAntiStressCredentialEvent({...lease,programKind:'clarity'},start),reject)
 assert.throws(()=>assertAntiStressCredentialEvent({...lease,possibleExpiresAtMs:901001},start),reject)
 assert.equal(assertAntiStressCredentialEvent(lease,{...start,type:'observe',atMs:901000}),true)
 assert.throws(()=>assertAntiStressCredentialEvent(lease,{...start,type:'observe',atMs:901001}),reject)
 const {type,day,consent,...scope}=start
 assert.equal(assertAntiStressCredentialEvent(lease,{...scope,kind:'review',atMs:901000},{observation:true}),true)
 assert.throws(()=>assertAntiStressCredentialEvent(lease,{...scope,kind:'turn',atMs:901001},{observation:true}),reject)
 assert.throws(()=>assertAntiStressCredentialEvent(lease,{...start,kind:'turn',atMs:901000}),reject)
 assert.throws(()=>assertAntiStressCredentialEvent(lease,{...start,kind:'turn',atMs:901000},{observation:true}),reject)
 assert.equal(assertAntiStressCredentialEvent(lease,{...start,type:'disconnect',atMs:901001}),true)
})

test('reviewed therapy outcomes override the practice time window without repeating resolved questions',()=>{
 for(const locale of ['en','ru','es']){
  let run=createAntiStressRun(input());
  const sid=ANTI_STRESS_SESSION_IDS[0],pid=id(2),binding=antiStressRunBinding(run,sid,pid);
  const ledger={courseRunId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:binding.scenarioVersion,rows:[]};
  run=advanceAntiStressRun(run,event(run,1,'begin',0));run=tick(run,1,0,360000);
  const row=(fieldId,value,status='confirmed')=>({fieldId,value,status,scenarioVersion:binding.scenarioVersion,reviewed:true,evidenceId:'review:'+fieldId});
  const act=(rows,context={})=>antiStressRunDirective(run,sid,pid,{...ledger,rows},{safetyState:'clear',connected:true,...context},locale);
  const consent=row('practice_consent','accepted');
  assert.equal(act([consent],{practiceStatus:'attempted'}).action,'guide-one-cue-and-wait','untrusted status must not override ledger');
  for(const status of ['attempted','adapted']){
   const next=act([consent,row('practice_status',status),row('stress_after',0),row('resource_details',null,'skipped')]);
   assert.equal(next.action,'listen-and-reflect');assert.equal(next.stage,'reflect');assert.equal(next.maxQuestions,1);
   assert.match(next.instruction,/Do not repeat/);
   assert.equal(next.instruction.includes(antiStressScenario(sid,locale).fields.find(f=>f.id==='stress_after').question),false);
   assert.equal(next.instruction.includes(antiStressScenario(sid,locale).fields.find(f=>f.id==='resource_details').question),false);
   assert.equal(act([consent,row('practice_status',status)],{distressIncreased:true}).action,'stop-practice-and-offer-support');
  }
  for(const status of ['stopped','declined','not_attempted'])assert.equal(act([consent,row('practice_status',status)]).action,'respect-skip');
  assert.equal(act([row('practice_consent',null,'skipped')]).action,'respect-skip');
  assert.equal(act([consent,row('practice_status',null,'skipped')]).action,'respect-skip');
  const allReflection=antiStressScenario(sid,locale).fields.filter(f=>f.stage==='reflect').map(f=>row(f.id,null,'skipped'));
  assert.equal(act([consent,row('practice_status','attempted'),...allReflection]).maxQuestions,0);
  run=tick(run,1,360000,300000);
  const next=act(allReflection);assert.equal(next.action,'listen-and-reflect');assert.equal(next.maxQuestions,0);
 }
})

test('Therapy review requires exact question, client answer, exact echo and explicit real acknowledgement',async()=>{
 const {antiStressExactObservedReview,antiStressReviewEcho}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 const {antiStressScenario}=await import('../lib/coaching/anti-stress-course.mjs')
 const scenario=antiStressScenario('anti_stress_ground','ru')
 const field=scenario.fields.find(f=>f.id==='resource_selected')
 const scope={kind:'turn',proof:'server_observed_final_turn',scenarioVersion:scenario.version,sessionId:scenario.sessionId,courseRunId:'run',protocolId:'protocol',segmentId:'segment',connectionId:'lease',coachId:'mira'}
 const row=(n,role,text)=>({...scope,turnId:'turn-'+n,role,text,atMs:n})
 const t=[row(1,'coach',field.question),row(2,'client','Тихий сад'),row(3,'coach',antiStressReviewEcho('Тихий сад','ru')),row(4,'client','Да')]
 const review=antiStressExactObservedReview({sessionId:scenario.sessionId,turns:t,locale:'ru'})
 assert.equal(review.fieldId,'resource_selected');assert.equal(review.value,'Тихий сад');assert.equal(review.confirmationTurnId,'turn-4')
 for(const rows of [t.slice(0,3),[...t.slice(0,2),row(3,'coach',antiStressReviewEcho('Море','ru')),t[3]],[...t.slice(0,3),row(4,'client','Возможно')],[...t.slice(0,3),{...t[3],segmentId:'other'}],[row(1,'coach','Какой образ?'),...t.slice(1)]])
  assert.equal(antiStressExactObservedReview({sessionId:scenario.sessionId,turns:rows,locale:'ru'}),null)
 // Even exact echo and assent cannot turn a speech-control utterance into a fact.
 for(const answer of ['Повторите пожалуйста','Покажите протокол','Какой образ?','Моя мама сказала тихий сад','«Тихий сад»']){
  const rows=[row(1,'coach',field.question),row(2,'client',answer),row(3,'coach',antiStressReviewEcho(answer,'ru')),row(4,'client','Да')]
  assert.equal(antiStressExactObservedReview({sessionId:scenario.sessionId,turns:rows,locale:'ru'}),null,answer)
 }
 const permission=scenario.fields.find(f=>f.id==='practice_consent')
 const build=answer=>[row(1,'coach',permission.question),row(2,'client',answer),row(3,'coach',antiStressReviewEcho(answer,'ru')),row(4,'client','Да')]
 assert.equal(antiStressExactObservedReview({sessionId:scenario.sessionId,turns:build('Да'),locale:'ru'}),null)
 assert.equal(antiStressExactObservedReview({sessionId:scenario.sessionId,turns:build('попробовать'),locale:'ru'}).value,'accepted')
 assert.equal(antiStressExactObservedReview({sessionId:scenario.sessionId,turns:build('пропустить'),locale:'ru'}).status,'skipped')
})

test('new My Ground runs keep their pinned template through serialization, review and Director',async()=>{
 const {antiStressExactObservedReview,antiStressReviewEcho}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 const {antiStressProgressProjection}=await import('../lib/coaching/anti-stress-progress.mjs')
 const sid=ANTI_STRESS_SESSION_IDS[0],version='hh-anti-stress-v2-s1-ground-2.0'
 const legacy=createAntiStressRun(input())
 let run=createAntiStressRun({...input(10),groundTemplateVersion:version})
 const pid=run.protocolIds[0]
 assert.equal(antiStressRunBinding(legacy,sid,legacy.protocolIds[0]).scenarioVersion,'hh-anti-stress-v2-s1')
 assert.equal(antiStressRunBinding(JSON.parse(JSON.stringify(run)),sid,pid).scenarioVersion,version)
 assert.equal(antiStressRunBinding(run,ANTI_STRESS_SESSION_IDS[1],run.protocolIds[1]).scenarioVersion,'hh-anti-stress-v2-s2')
 assert.throws(()=>validateAntiStressRun({...run,groundTemplateVersion:'unknown'}))
 assert.throws(()=>antiStressRunNewDailyClaims(legacy,{...legacy,groundTemplateVersion:version}),/ANTI_STRESS_RUN_CONFLICT/)
 run=advanceAntiStressRun(run,event(run,1,'begin',0))
 const ledger={courseRunId:run.id,protocolId:pid,sessionId:sid,scenarioVersion:version,rows:[]}
 const report=antiStressBoundProtocol(run,sid,pid,ledger)
 assert.equal(report.rows.find(r=>r.fieldId==='name').status,'not_explored')
 assert.equal(antiStressRunDirective(run,sid,pid,ledger,{safetyState:'clear',connected:true}).scenarioVersion,version)
 assert.throws(()=>antiStressBoundProtocol(run,sid,pid,{...ledger,scenarioVersion:'hh-anti-stress-v2-s1'}))
 const scope={courseRunId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:version,segmentId:id(50),connectionId:id(150),coachId:'mira',atMs:0}
 const turn=(n,role,text)=>({...scope,kind:'turn',eventId:'event-'+n,expectedRevision:n-1,proof:'server_observed_final_turn',turnId:'turn-'+n,role,text})
 const field=antiStressScenario(sid,'en',{version}).fields.find(f=>f.id==='name')
 let observations=null
 for(const t of [turn(1,'coach',field.question),turn(2,'client','Robin'),turn(3,'coach',antiStressReviewEcho('Robin')),turn(4,'client','Yes')]){
  observations=appendAntiStressObservation(run,sid,pid,observations,t)
 }
 const accepted=antiStressExactObservedReview({sessionId:sid,turns:observations.turns,scenarioVersion:version})
 assert.equal(accepted.fieldId,'name')
 assert.equal(antiStressExactObservedReview({sessionId:sid,turns:observations.turns}),null)
 const recorded=appendAntiStressObservation(run,sid,pid,observations,{...accepted,eventId:'review-1',expectedRevision:4})
 const saved={...ledger,rows:recorded.rows}
 const protocol=antiStressBoundProtocol(run,sid,pid,saved)
 const rail=antiStressProgressProjection({selection:{runId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:version},
  data:{binding:protocol.binding,protocol,run:antiStressRunSummary(run),reviewRevision:recorded.revision}})
 assert.equal(rail.groups[0].contactConfirmed,true)
 assert.equal(rail.groups[0].children.find(r=>r.fieldId==='name').value,'Robin')
 assert.equal(rail.groups[0].confirmed,1)
 assert.equal(rail.elapsedMinutes,0)
 const directive=antiStressRunDirective(run,sid,pid,saved,{safetyState:'clear',connected:true})
 assert.ok(!directive.instruction.includes(field.question))
})

test('one finalized My Ground answer yields three pending fields and one atomic explicit review',async()=>{
 const {antiStressBatchReviewEcho,antiStressObservedBatch}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 const {antiStressProgressProjection}=await import('../lib/coaching/anti-stress-progress.mjs')
 const sid=ANTI_STRESS_SESSION_IDS[0],version='hh-anti-stress-v2-s1-ground-2.0'
 let run=createAntiStressRun({...input(10),groundTemplateVersion:version})
 run=advanceAntiStressRun(run,event(run,1,'begin',0))
 const pid=run.protocolIds[0]
 const binding={courseRunId:run.id,protocolId:pid,sessionId:sid,scenarioVersion:version}
 const scope={...binding,segmentId:id(50),connectionId:id(150),coachId:'mira',atMs:0}
 const fieldIds=['name','context','initial_state']
 const values=['My name is Robin','Work has been busy','I feel tense today']
 const fields=fieldIds.map(id=>antiStressScenario(sid,'en',{version}).fields.find(f=>f.id===id))
 const turn=(n,role,text)=>({...scope,kind:'turn',eventId:'event-'+n,expectedRevision:n-1,proof:'server_observed_final_turn',turnId:'turn-'+n,role,text})
 const echo=antiStressBatchReviewEcho(fields.map((f,i)=>({label:f.label,quote:values[i]})))
 let state
 for(const t of [turn(1,'coach',fields[0].question),turn(2,'client',values.join('. ')),turn(3,'coach',echo)])
  state=appendAntiStressObservation(run,sid,pid,state,t)
 const batchInput={sessionId:sid,scenarioVersion:version,turns:state.turns}
 assert.deepEqual(antiStressObservedBatch(batchInput).fields.map(f=>f.fieldId),fieldIds)
 assert.equal(antiStressObservedBatch({...batchInput,decision:true}),null)
 const protocol=antiStressBoundProtocol(run,sid,pid,{...binding,rows:[],pendingFieldIds:fieldIds})
 const rail=antiStressProgressProjection({selection:{runId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:version},
  data:{binding:protocol.binding,protocol,run:antiStressRunSummary(run),reviewRevision:3}})
 assert.equal(rail.groups[0].pending,3)
 assert.equal(rail.groups[0].confirmed,0)
 const ack=turn(4,'client','Yes')
 state=appendAntiStressObservation(run,sid,pid,state,ack)
 const confirmedInput={...batchInput,turns:state.turns,decision:true}
 const candidate=antiStressObservedBatch(confirmedInput)
 const review={...candidate,eventId:'review-batch',expectedRevision:4}
 const lease={leaseId:id(150),courseRunId:run.id,protocolId:pid,day:1,programKind:'therapy',reservedAtMs:0,possibleExpiresAtMs:900000}
 assert.equal(assertAntiStressCredentialEvent(lease,review,{observation:true}),true)
 assert.throws(()=>assertAntiStressCredentialEvent({...lease,protocolId:id(123)},review,{observation:true}),/REJECTED/)
 assert.throws(()=>appendAntiStressObservation(run,sid,pid,state,{...review,expectedRevision:3}),/CONFLICT/)
 assert.throws(()=>appendAntiStressObservation(run,sid,pid,state,{...review,fields:[...review.fields.slice(0,2),{...review.fields[2],value:'invented'}]}),/CONFLICT/)
 assert.equal(antiStressObservedBatch({...confirmedInput,turns:[...state.turns.slice(0,3),{...ack,connectionId:id(99)}]}),null)
 assert.equal(antiStressObservedBatch({...confirmedInput,turns:[...state.turns.slice(0,2),{...state.turns[2],text:echo.replace(values[2],'invented')},ack]}),null)
 const saved=appendAntiStressObservation(run,sid,pid,state,review)
 assert.equal(saved.revision,4)
 assert.equal(saved.reviews.length,1)
 assert.deepEqual(saved.rows.map(r=>r.value),values)
 assert.equal(new Set(saved.rows.map(r=>r.evidenceId)).size,3)
 const reopened=antiStressBoundProtocol(run,sid,pid,{...binding,rows:JSON.parse(JSON.stringify(saved.rows))})
 const updated=antiStressProgressProjection({selection:{runId:run.id,sessionId:sid,protocolId:pid,scenarioVersion:version},
  data:{binding:reopened.binding,protocol:reopened,run:antiStressRunSummary(run),reviewRevision:saved.revision}})
 assert.equal(updated.groups[0].pending,0)
 assert.equal(updated.groups[0].confirmed,3)
 assert.equal(updated.elapsedMinutes,rail.elapsedMinutes)
 assert.equal(appendAntiStressObservation(run,sid,pid,saved,review),saved)
 assert.equal(antiStressObservedBatch({...confirmedInput,turns:[...state.turns.slice(0,3),{...ack,text:'No'}]}),null)
 const skipped=antiStressObservedBatch({...confirmedInput,turns:[...state.turns.slice(0,3),{...ack,text:'Skip'}]})
 assert.ok(skipped.fields.every(r=>r.status==='skipped'&&r.value===null))
})

test('owner review restores a paused batch and applies confirm, correction and skip in one revision',async()=>{
 const {antiStressBatchReviewEcho,antiStressPendingBatch}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 const {applyAntiStressOwnerBatch}=await import('../lib/coaching/anti-stress-runs.mjs')
 const {projectAntiStressPrivateMemory}=await import('../lib/coaching/anti-stress-private-memory.mjs')
 const sessionId=ANTI_STRESS_SESSION_IDS[0],scenarioVersion='hh-anti-stress-v2-s1-ground-2.0'
 let run=createAntiStressRun({...input(10),groundTemplateVersion:scenarioVersion})
 const protocolId=run.protocolIds[0]
 run=advanceAntiStressRun(run,event(run,1,'begin',0))
 const scope={courseRunId:run.id,protocolId,sessionId,scenarioVersion,segmentId:id(50),connectionId:id(150),coachId:'mira',atMs:0}
 const fieldIds=['name','context','initial_state']
 const fields=antiStressScenario(sessionId,'en',{version:scenarioVersion}).fields.filter(f=>fieldIds.includes(f.id))
 const values=['My name is Robin','Work has been busy','I feel tense today']
 const echo=antiStressBatchReviewEcho(fields.map((f,i)=>({label:f.label,quote:values[i]})))
 let state
 for(const [i,[role,text]] of [['coach',fields[0].question],['client',values.join('. ')],['coach',echo],['coach','Welcome back']].entries()){
  state=appendAntiStressObservation(run,sessionId,protocolId,state,{...scope,kind:'turn',role,text,eventId:'event-'+i,turnId:'turn-'+i,proof:'server_observed_final_turn',expectedRevision:i})
 }
 state={...state,pendingFieldIds:fieldIds,pendingEchoTurnId:'turn-2'}
 const restored=JSON.parse(JSON.stringify(state))
 assert.deepEqual(antiStressPendingBatch(restored).fields.map(f=>f.value),values)
 const action={eventId:'owner-1',batchId:'turn-2',expectedRevision:4,atMs:1,decisions:[
  {fieldId:'name',decision:'confirm'},{fieldId:'context',decision:'correct',value:'I had a busy week'},{fieldId:'initial_state',decision:'skip'}]}
 assert.throws(()=>applyAntiStressOwnerBatch(run,sessionId,protocolId,restored,action),/CONFLICT/)
 run=advanceAntiStressRun(run,event(run,1,'pause',0))
 const review=(extra={})=>applyAntiStressOwnerBatch(run,sessionId,protocolId,restored,{...action,...extra})
 assert.throws(()=>review({expectedRevision:3}),/CONFLICT/)
 assert.throws(()=>review({batchId:'turn-1'}),/CONFLICT/)
 assert.throws(()=>review({decisions:[...action.decisions.slice(0,2),{fieldId:'practice_consent',decision:'confirm'}]}),/CONFLICT/)
 for(const value of ['Не знаю','Может быть','Покажите протокол','I do not know','Show the protocol','No sé','¿Qué significa?'])
  assert.throws(()=>review({decisions:action.decisions.map(decision=>decision.decision==='correct'?{...decision,value}:decision)}),/CONFLICT/,value)
 const ambiguous={...restored,turns:restored.turns.map(turn=>({...turn,text:turn.text.replace(values[1],'I do not know')}))}
 assert.equal(antiStressPendingBatch(ambiguous).fields[1].value,'I do not know','legacy pending history remains readable')
 assert.throws(()=>applyAntiStressOwnerBatch(run,sessionId,protocolId,ambiguous,{...action,decisions:action.decisions.map(decision=>decision.fieldId==='context'?{fieldId:'context',decision:'confirm'}:decision)}),/CONFLICT/)
 const skippedUnknown=applyAntiStressOwnerBatch(run,sessionId,protocolId,ambiguous,{...action,decisions:action.decisions.map(decision=>decision.fieldId==='context'?{fieldId:'context',decision:'skip'}:decision)})
 assert.equal(skippedUnknown.rows.find(row=>row.fieldId==='context').status,'skipped')
 const saved=review()
 assert.equal(saved.revision,5)
 assert.deepEqual(saved.rows.map(r=>[r.fieldId,r.status,r.value]),[
  ['name','confirmed',values[0]],['context','confirmed','I had a busy week'],['initial_state','skipped',null]])
 assert.equal(saved.reviews[0].proof,'authenticated_owner_batch_review')
 assert.equal(saved.rows[1].sourceTurnIds.length,0)
 assert.equal(saved.turns,restored.turns)
 assert.equal(antiStressPendingBatch(saved),null)
 const memory=projectAntiStressPrivateMemory(run,sessionId,protocolId,saved,1)
 assert.deepEqual(memory.fields,[])
 assert.equal(applyAntiStressOwnerBatch(run,sessionId,protocolId,saved,action),saved)
})

test('new Therapy observations cannot confirm uncertainty or a question through an exact model echo',async()=>{
 const {antiStressExactObservedReview,antiStressReviewEcho}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 for(const [locale,yes,valid,uncertain] of [
  ['ru','Да','Тихий сад',['Не знаю','Может быть','Да, но я не уверен']],
  ['en','Yes','A quiet garden',['I do not know','Maybe','Yes, but I am not sure']],
  ['es','Sí','Un jardín tranquilo',['No sé','Quizás','Sí, pero no estoy seguro']],
 ]){
  const scenario=antiStressScenario('anti_stress_ground',locale),field=scenario.fields.find(field=>field.id==='resource_selected')
  const scope={kind:'turn',proof:'server_observed_final_turn',scenarioVersion:scenario.version,sessionId:scenario.sessionId,courseRunId:'run',protocolId:'protocol',segmentId:'segment',connectionId:'lease',coachId:'mira'}
  const row=(n,role,text)=>({...scope,turnId:'live-turn-'+n,role,text,atMs:n})
  const input=(answer,ack=yes)=>({sessionId:scenario.sessionId,locale,turns:[row(1,'coach',field.question),row(2,'client',answer),row(3,'coach',antiStressReviewEcho(answer,locale)),row(4,'client',ack)]})
  assert.equal(antiStressExactObservedReview({...input(valid),live:true})?.value,valid)
  for(const answer of uncertain)assert.equal(antiStressExactObservedReview({...input(answer),live:true}),null,locale+': '+answer)
  assert.equal(antiStressExactObservedReview({...input(valid,yes+'?'),live:true}),null)
  // Replay of historical evidence keeps its original semantics.
  assert.equal(antiStressExactObservedReview(input(uncertain[0]))?.value,uncertain[0])
 }
})

test('live Therapy batch uses the same confirmation gate and preserves explicit skip',async()=>{
 const {antiStressObservedBatch,antiStressBatchReviewEcho}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 for(const [locale,yes,skip,values] of [
  ['en','Yes','Skip',['My name is Robin','Work has been busy','I feel tense today']],
  ['ru','Да','Пропустить',['Меня зовут Робин','Работа требует много времени','Я чувствую напряжение']],
  ['es','Sí','Omitir',['Me llamo Robin','El trabajo ocupa mucho tiempo','Me siento tenso']],
 ]){
  const sessionId='anti_stress_ground',scenarioVersion='hh-anti-stress-v2-s1-ground-2.0'
  const scenario=antiStressScenario(sessionId,locale,{version:scenarioVersion})
  const fields=['name','context','initial_state'].map(id=>scenario.fields.find(field=>field.id===id))
  const scope={kind:'turn',proof:'server_observed_final_turn',sessionId,scenarioVersion,courseRunId:'run',protocolId:'protocol',segmentId:'segment',connectionId:'lease',coachId:'mira'}
  const row=(n,role,text)=>({...scope,turnId:'batch-turn-'+n,role,text,atMs:n})
  const turns=[row(1,'coach',fields[0].question),row(2,'client',values.join('; ')),row(3,'coach',antiStressBatchReviewEcho(fields.map((field,i)=>({label:field.label,quote:values[i]})),locale))]
  const input={sessionId,scenarioVersion,locale,turns,live:true}
  assert.equal(antiStressObservedBatch(input)?.fields.length,3,locale)
  assert.equal(antiStressObservedBatch({...input,decision:true,turns:[...turns,row(4,'client',yes)]})?.fields.length,3)
  assert.equal(antiStressObservedBatch({...input,decision:true,turns:[...turns,row(4,'client',yes+'?')]}),null)
  assert.ok(antiStressObservedBatch({...input,decision:true,turns:[...turns,row(4,'client',skip)]})?.fields.every(field=>field.status==='skipped'))
  const unknown={en:'I do not know',ru:'Не знаю',es:'No sé'}[locale]
  const ambiguousTurns=turns.map(turn=>({...turn,text:turn.text.replace(values[1],unknown)}))
  assert.equal(antiStressObservedBatch({...input,turns:ambiguousTurns,live:false})?.fields.length,3)
  assert.equal(antiStressObservedBatch({...input,turns:ambiguousTurns}),null)
  assert.equal(antiStressObservedBatch({...input,decision:true,turns:[...ambiguousTurns,row(4,'client',yes)]}),null)
 }
})

test('finalization keeps the same protocol and one immutable revision across retries and reads',async()=>{
 const {finalizeAntiStressProtocol,antiStressFinalProtocolEntries}=await import('../lib/coaching/anti-stress-runs.mjs')
 const sid=ANTI_STRESS_SESSION_IDS[0],version='hh-anti-stress-v2-s1-ground-2.0'
 let run=createAntiStressRun({...input(10,'paid'),groundTemplateVersion:version})
 run=advanceAntiStressRun(run,event(run,1,'begin',0))
 const pid=run.protocolIds[0]
 const binding={courseRunId:run.id,protocolId:pid,sessionId:sid,scenarioVersion:version}
 const action={eventId:'final-1',expectedRevision:1,atMs:900001}
 const prior={...binding,revision:1,pendingFieldIds:[],turns:[],reviews:[{eventId:'review-1',kind:'owner_batch',atMs:1}],
  rows:[{fieldId:'name',value:'Robin',scenarioVersion:version,status:'confirmed',reviewed:true,evidenceId:'review-1:name'},
   {fieldId:'context',value:null,scenarioVersion:version,status:'skipped',reviewed:true,evidenceId:'review-1:context'}]}
 assert.throws(()=>finalizeAntiStressProtocol(run,sid,pid,prior,action),/CONFLICT/)
 run=tick(run,1,0,900000)
 assert.throws(()=>finalizeAntiStressProtocol(run,sid,pid,{...prior,pendingFieldIds:['name']},action),/CONFLICT/)
 assert.throws(()=>finalizeAntiStressProtocol(run,sid,pid,prior,{...action,expectedRevision:0}),/CONFLICT/)
 const done=finalizeAntiStressProtocol(run,sid,pid,prior,action)
 assert.equal(done.revision,2)
 assert.equal(done.protocolId,pid)
 assert.equal(done.rows,prior.rows)
 assert.equal(finalizeAntiStressProtocol(run,sid,pid,done,{...action,eventId:'retry',atMs:901000}),done)
 const report=antiStressBoundProtocol(run,sid,pid,JSON.parse(JSON.stringify(done)))
 assert.deepEqual(report.finalization,{eventId:'final-1',revision:2,atMs:900001})
 const entries=antiStressFinalProtocolEntries(report,'Skipped')
 assert.deepEqual(entries.map(entry=>entry.answer),['Robin','Skipped'])
 assert.throws(()=>appendAntiStressObservation(run,sid,pid,done,{...binding,kind:'turn',atMs:900000,eventId:'late-turn'}),/CONFLICT/)
})

test('later Therapy sessions review separate literal facts from the pinned localized protocol',async()=>{
 const {authoredProtocolTemplates}=await import('../lib/coaching/protocol-template-seed.mjs')
 const {antiStressBatchReviewEcho,antiStressObservedBatch}=await import('../lib/coaching/anti-stress-observed-review.mjs')
 const inventory=authoredProtocolTemplates()
 for(const sessionId of ANTI_STRESS_SESSION_IDS.slice(1)){
  const {template}=inventory.find(x=>x.current&&x.template.sessionId===sessionId)
  for(const locale of ['en','ru','es']){
   const scenarioVersion=template.schemaVersion
   const fields=antiStressScenario(sessionId,locale,{version:scenarioVersion,template}).fields.filter(f=>f.kind==='text').slice(0,3)
   const values={en:['I want a calm evening','There is time after lunch','Reading quietly helps me'],ru:['Мне нужен спокойный вечер','У меня есть время после обеда','Мне помогает тихое чтение'],es:['Quiero una tarde tranquila','Tengo tiempo después del almuerzo','Leer en silencio me ayuda']}[locale]
   const scope={sessionId,scenarioVersion,courseRunId:id(10),protocolId:id(20),segmentId:id(30),connectionId:id(40),coachId:'mira',kind:'turn',proof:'server_observed_final_turn'}
   const turn=(i,role,text)=>({...scope,role,text,turnId:'turn-'+i,atMs:i})
   const turns=[turn(1,'coach',fields[0].question),turn(2,'client',values.join('; ')),
    turn(3,'coach',antiStressBatchReviewEcho(fields.map((f,i)=>({label:f.label,quote:values[i]})),locale))]
   const request={sessionId,scenarioVersion,locale,turns,template}
   assert.deepEqual(antiStressObservedBatch(request)?.fields.map(f=>f.fieldId),fields.map(f=>f.id))
   assert.equal(antiStressObservedBatch({...request,template:undefined}),null)
   assert.equal(antiStressObservedBatch({...request,decision:true}),null)
   assert.deepEqual(antiStressObservedBatch({...request,decision:true,turns:[...turns,turn(4,'client',{en:'Yes',ru:'Да',es:'Sí'}[locale])]})?.fields.map(f=>f.value),values)
  }
 }
})
