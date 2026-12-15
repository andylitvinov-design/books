import {greetingRunPage} from '../lib/coaching/greeting-course-runs.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {createClarityRun,beginFreeClarityRun,advanceClarityRun,clarityRunSummary,clarityRunNotes,clarityRunScopeTag,validateClarityRun,clarityRunTranscript,clarityRunResumeMetadata,clarityRunReviewPatch,expireClarityRunObservation,assertClarityCredentialEvent} from '../lib/coaching/clarity-course-runs.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const input=(n,access,ordinal)=>({id:id(n),access,ordinal,protocolIds:[id(n+1),id(n+2),id(n+3)],createdAt:0})
function event(run,day,type,atMs,{seg=50,coachId='mira',decision='start',turn='consent:'+seg}={}){
 const protocolId=run.protocolIds[day-1],connectionId=id(seg+100)
 return {courseRunId:run.id,expectedRevision:run.clock?.revision||0,day,type,atMs,protocolId,segmentId:id(seg),connectionId,coachId,
  ...(type==='begin'?{consent:{kind:'explicit_client_session_consent',decision,protocolId,connectionId,coachId,atMs,turnId:turn}}:{evidence:type==='observe'?'server_observed_connected':'server_observed_stop'})}
}
function tick(run,day,start,duration,seg=50){for(let t=10000;t<=duration;t+=10000)run=advanceClarityRun(run,event(run,day,'observe',start+t,{seg}));return run}
test('an allowance-managed Clarity run preserves completed time and caps the next protocol credential',async()=>{
 const {clarityRunCredentialWindow}=await import('../lib/coaching/clarity-course-runs.mjs')
 const data=input(1,'free',1)
 let run=beginFreeClarityRun(data,event(data,1,'begin',0))
 run=tick(run,1,0,1200000)
 // The server may move an existing free clock to allowance-backed admission.
 run=validateClarityRun({...run,clock:{...run.clock,dailyPolicy:'shared_allowance'}})
 const now=1200001, cutoff=now+32000
 const window=clarityRunCredentialWindow(run,{day:2,protocolId:run.protocolIds[1],now,previousCredentialExpiresAt:now,allowanceExpiresAtMs:cutoff})
 assert.equal(Date.parse(window.expiresAt),cutoff)
 assert.equal(Date.parse(window.newSessionExpireTime),cutoff)
 const active=advanceClarityRun(run,event(run,2,'begin',now,{seg:51}))
 assert.equal(active.clock.days[0].elapsedMs,1200000)
 assert.equal(active.clock.days[1].status,'active')
})
import {ACTIVE_CLARITY_DIALOGUE_RELEASE} from '../lib/coaching/clarity-scenario-releases.mjs'
import {clarityRelayArchiveMatches,clarityRelayHandoffEligible,clarityRelayVisitMetadata} from '../lib/coaching/clarity-course-runs.mjs'
test('new Clarity runs pin all three days and reconnect preserves historical or unknown releases',()=>{
 const data=input(1,'free',1),fresh=createClarityRun(data)
 assert.equal(fresh.dialogueRelease,ACTIVE_CLARITY_DIALOGUE_RELEASE)
 const legacy={...fresh};delete legacy.dialogueRelease
 const historical=createClarityRun({...data,dialogueRelease:'clarity-20261128-topic'})
 // The first consent may be persisted after the release used to reserve its lease was superseded.
 assert.equal(beginFreeClarityRun({...data,dialogueRelease:historical.dialogueRelease},event(historical,1,'begin',0)).dialogueRelease,historical.dialogueRelease)
 for(const run of [fresh,historical,legacy]){
  let active=advanceClarityRun(run,event(run,1,'begin',0))
  active=advanceClarityRun(active,event(active,1,'coach_change',10000))
  const resumed=advanceClarityRun(active,event(active,1,'begin',10001,{seg:52,coachId:'merlin',decision:'continue'}))
  assert.equal(resumed.dialogueRelease,run.dialogueRelease)
  assert.equal(Object.hasOwn(resumed,'dialogueRelease'),Object.hasOwn(run,'dialogueRelease'))
 }
 assert.throws(()=>validateClarityRun({...historical,dialogueRelease:'missing'}),/INVALID/)
 const protocol={id:data.protocolIds[0],courseSessionId:'clarity_day_1',personaId:'mira',turns:[{role:'user',content:'Да'}],dialogueRelease:historical.dialogueRelease}
 const binding={day:1,protocolId:protocol.id,clarityTime:{status:'paused'},relayVisits:[{visitId:id(50),coachId:'mira'}],dialogueRelease:historical.dialogueRelease}
 assert.ok(clarityRelayHandoffEligible({protocol},binding))
 assert.ok(!clarityRelayArchiveMatches(binding,{...protocol,dialogueRelease:'clarity-20261129-contact'}))
 assert.ok(!clarityRelayArchiveMatches(binding,{...protocol,dialogueRelease:undefined}))
 assert.ok(!clarityRelayArchiveMatches({...binding,dialogueRelease:undefined},protocol))
})
test('first run is created only with actual first begin; no premature enrollment',()=>{
 const data=input(1,'free',1),begin=event(data,1,'begin',0)
 assert.throws(()=>beginFreeClarityRun(data,{...begin,consent:true}),/NOT_AUTHORIZED/)
 assert.throws(()=>beginFreeClarityRun(data,event(data,2,'begin',0)),/INVALID/)
 const run=beginFreeClarityRun(data,begin)
 assert.equal(run.clock.days[0].status,'active')
 assert.equal(clarityRunSummary(run).status,'in_progress')
 assert.equal(clarityRunSummary(run).days.length,3)
 assert.throws(()=>createClarityRun(input(10,'free',2)),/INVALID/)
})
test('two independent runs, 7 + 13 minutes, coach change, no reset or cross-run mutation',()=>{
 const d=input(1,'free',1),paid=createClarityRun(input(10,'paid',2))
 let run=beginFreeClarityRun(d,event(d,1,'begin',0))
 run=tick(run,1,0,420000)
 run=advanceClarityRun(run,event(run,1,'disconnect',420000))
 assert.equal(clarityRunSummary(run).days[0].remainingMs,780000)
 assert.equal(clarityRunSummary(paid).totalElapsedMs,0)
 assert.throws(()=>advanceClarityRun(paid,event(run,1,'begin',430000)),/CONFLICT/)
 assert.throws(()=>advanceClarityRun(run,{...event(run,1,'begin',430000,{seg:51,decision:'continue'}),protocolId:paid.protocolIds[0]}),/CONFLICT/)
 run=advanceClarityRun(run,event(run,1,'begin',430000,{seg:51,coachId:'caesar',decision:'continue'}))
 run=tick(run,1,430000,780000,51)
 assert.equal(run.clock.days[0].protocolId,d.protocolIds[0])
 assert.equal(run.clock.days[0].segments[1].coachId,'caesar')
 assert.equal(clarityRunSummary(run).totalElapsedMs,1200000)
 assert.equal(clarityRunSummary(run).currentDay,2)
 assert.throws(()=>advanceClarityRun(run,event(run,2,'begin',1210000,{seg:52})),/DAILY_SESSION_LIMIT/)
 assert.equal(clarityRunSummary(paid).status,'ready')
})
test('Mira to Max the next day restores the exact prior visit, answer, pending topic and 780 seconds',async()=>{
 const {coachDraftRecoveryContext}=await import('../lib/personal-coaching/protocol-draft.mjs')
 const {coachCourseProtocolSchema,deriveClarityRelayReview}=await import('../lib/coaching/coach-course-protocol-schema.mjs')
 const {resolveClarityDialogueRelease}=await import('../lib/coaching/clarity-scenario-releases.mjs')
 const {checkpointConfirmation}=await import('../lib/coaching/coach-course-question-binding.mjs')
 const start=Date.UTC(2026,10,25,17),nextDay=start+86400000
 const data={...input(1,'free',1),createdAt:start}
 let run=beginFreeClarityRun(data,event(data,1,'begin',start))
 run=tick(run,1,start,420000)
 run=advanceClarityRun(run,event(run,1,'disconnect',start+425000))
 const courseSessionId='clarity_day_1',protocolId=run.protocolIds[0]
 const {scenarioVersion}=resolveClarityDialogueRelease(courseSessionId,run.dialogueRelease)
 const pin={scenarioVersion,dialogueRelease:run.dialogueRelease}
 const fields=coachCourseProtocolSchema(courseSessionId,'en',pin).checkpoints
 const situation=fields.find(field=>field.id==='situation'),priority=fields.find(field=>field.id==='priority')
 const quote='I am choosing a new work schedule.'
 const turn=(role,content)=>({role,content,visitId:id(50),coachId:'mira',...(role==='assistant'?{authorPersonaId:'mira'}:{})})
 const turns=[turn('assistant',situation.question),turn('user',quote),turn('assistant',checkpointConfirmation(situation.question,quote,'en')),
  turn('user','Yes'),turn('assistant',priority.question)]
 const protocol={id:protocolId,courseSessionId,courseScenarioVersion:scenarioVersion,dialogueRelease:run.dialogueRelease,
  locale:'en',personaId:'mira',durationSeconds:1,turns}
 const draft={protocol,courseSessionId,privateCoachId:'max',updatedAt:new Date(nextDay).toISOString(),
  draftCourseReview:deriveClarityRelayReview(courseSessionId,turns,-1,run.dialogueRelease)}
 const binding={...clarityRunResumeMetadata(run,1,protocolId),dialogueRelease:run.dialogueRelease,protocolId,
  relayVisits:clarityRelayVisitMetadata(run,1,protocolId)}
 const options={binding,clarityTime:binding.clarityTime,now:nextDay}
 const recovery=coachDraftRecoveryContext(draft,options)
 assert.equal(recovery.previousCoach,'mira')
 assert.equal(recovery.previousMeetingAt,new Date(start+420000).toISOString())
 assert.equal(recovery.secondsSincePreviousMeeting,86400-420)
 assert.equal(recovery.elapsedSeconds,420)
 assert.equal(recovery.remainingSeconds,780)
 assert.equal(recovery.pendingQuestion,priority.question)
 assert.equal(recovery.topicId,'priority')
 assert.equal(recovery.stageId,'needs')
 assert.equal(recovery.pendingQuestionTurnIndex,4)
 assert.deepEqual(recovery.confirmed,[{id:'situation',label:situation.label,quote,turnIndex:1}])
 const restarted=coachDraftRecoveryContext({...draft,traversal:{startTurnIndex:turns.length}},options)
 assert.deepEqual(restarted.confirmed,[])
 assert.equal(restarted.pendingQuestion,null)
 assert.equal(restarted.remainingSeconds,780)
 assert.equal(restarted.previousCoach,'mira')
 const interrupted={...protocol,turns:[...turns.slice(0,-1),{...turns.at(-1),interrupted:true}]}
 assert.equal(coachDraftRecoveryContext({...draft,protocol:interrupted},options).pendingQuestion,null)
 const wrongBinding={...binding,protocolId:id(99)}
 const mismatch=coachDraftRecoveryContext(draft,{...options,binding:wrongBinding,clarityTime:null})
 assert.deepEqual(mismatch.confirmed,[])
 assert.equal(mismatch.pendingQuestion,null)
 assert.equal(mismatch.previousMeetingAt,null)
 assert.equal(mismatch.secondsSincePreviousMeeting,null)
 assert.equal(mismatch.remainingSeconds,null)
 run=advanceClarityRun(run,event(run,1,'begin',nextDay,{seg:51,coachId:'max',decision:'continue'}))
 run=tick(run,1,nextDay,780000,51)
 assert.equal(run.clock.days[0].protocolId,protocolId)
 assert.equal(run.clock.days[0].status,'time_limit')
 assert.deepEqual(run.clock.days[0].segments.map(s=>[s.coachId,s.elapsedMs]),[['mira',420000],['max',780000]])
})
test('paid run never uses a free slot; all three sessions cap at sixty minutes',()=>{
 let run=createClarityRun(input(10,'paid',2))
 for(let day=1;day<=3;day++){
  const at=(day-1)*1200000,seg=60+day
  run=advanceClarityRun(run,event(run,day,'begin',at,{seg}))
  run=tick(run,day,at,1200000,seg)
 }
 assert.equal(clarityRunSummary(run).totalElapsedMs,3600000)
 assert.equal(clarityRunSummary(run).status,'completed')
 assert.throws(()=>advanceClarityRun(run,event(run,3,'begin',3600000)),/CONFLICT/)
 assert.throws(()=>validateClarityRun({...run,access:'free',ordinal:1}),/INVALID/)
 assert.throws(()=>validateClarityRun({...run,protocolIds:[id(1),id(2),id(3)]}),/INVALID/)
})
test('journal scope isolates both runs and keeps ambiguous and legacy notes separate',()=>{
 const a=id(1),b=id(10),notes=[{id:'a',tags:[clarityRunScopeTag(a),'clarity-game-v1-1-1']},{id:'b',tags:[clarityRunScopeTag(b)]},{id:'old',tags:['clarity-game-v1-1-1']},{id:'ambiguous',tags:[clarityRunScopeTag(a),clarityRunScopeTag(b)]}]
 assert.equal(clarityRunScopeTag(a).length,39)
 assert.deepEqual(clarityRunNotes(notes,a).map(n=>n.id),['a'])
 assert.deepEqual(clarityRunNotes(notes,b).map(n=>n.id),['b'])
 assert.deepEqual(clarityRunNotes(notes).map(n=>n.id),['old'])
 assert.throws(()=>clarityRunScopeTag('wrong'),/INVALID/)
})

test('transcript is scoped to exact run and logical day; retains coach authorship',()=>{
 const run=createClarityRun(input(1,'free',1))
 const protocol={id:run.protocolIds[0],courseSessionId:'clarity_day_1',personaId:'mira',provenance:'client_autosaved_unreviewed_draft',turns:[{role:'user',content:'hello'},{role:'assistant',content:'hi',authorPersonaId:'caesar',visitId:id(98)}]}
 const result=clarityRunTranscript(protocol,1,run,'2026-11-26T20:00:00Z')
 assert.equal(result.reviewed,false)
 assert.equal(result.personaId,'mira')
 assert.equal(result.courseRunId,run.id)
 assert.equal(result.turns[1].personaId,'caesar')
 assert.equal(result.turns[1].visitId,id(98))
 assert.equal(clarityRunTranscript(protocol,2,run,'now'),null)
 assert.equal(clarityRunTranscript(protocol,1,createClarityRun(input(10,'paid',2)),'now'),null)
 assert.equal(clarityRunTranscript({...protocol,provenance:'unverified'},1,run,'now'),null)
})

import {clarityClockNewDailyClaims,createClarityCourseClock} from '../lib/coaching/clarity-course-clock.mjs'
import {readFileSync} from 'node:fs'
test('shared day claims derive only from trusted start and credited midnight crossing',()=>{
 const midnight=86400000,d={...input(1,'free',1),createdAt:midnight-10000}
 let run=beginFreeClarityRun(d,event(d,1,'begin',midnight-10000)),before=run.clock
 assert.deepEqual(clarityClockNewDailyClaims(null,before),[{calendarDay:'1970-01-01',protocolId:d.protocolIds[0]}])
 run=advanceClarityRun(run,event(run,1,'observe',midnight))
 assert.deepEqual(clarityClockNewDailyClaims(before,run.clock),[])
 before=run.clock;run=advanceClarityRun(run,event(run,1,'observe',midnight+10000))
 assert.deepEqual(clarityClockNewDailyClaims(before,run.clock),[{calendarDay:'1970-01-02',protocolId:d.protocolIds[0]}])
 before=run.clock;run=advanceClarityRun(run,event(run,1,'disconnect',midnight+11000))
 assert.deepEqual(clarityClockNewDailyClaims(before,run.clock),[])
 before=run.clock;run=advanceClarityRun(run,event(run,1,'begin',midnight+20000,{seg:51,decision:'continue',coachId:'caesar'}))
 assert.deepEqual(clarityClockNewDailyClaims(before,run.clock),[])
 assert.throws(()=>clarityClockNewDailyClaims(run.clock,createClarityCourseClock()),/INVALID/)
 let paid=createClarityRun(input(10,'paid',2));paid=advanceClarityRun(paid,event(paid,1,'begin',0,{seg:60}))
 assert.deepEqual(clarityClockNewDailyClaims(null,paid.clock),[])
 assert.throws(()=>clarityClockNewDailyClaims(run.clock,paid.clock),/INVALID/)
})
test('shared quota is transactional and independent of coach, course, device, or paid fallback',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const store=read('lib/app/clarity-course-runs.js'),quota=read('lib/app/coaching-free-day-quota.js'),sql=read('docs/coaching/clarity-course-runs.proposal.sql')
 assert.ok(store.indexOf('await claimTrustedFreeCoachingDays(db,actor,clarityClockNewDailyClaims(null,run.clock))')<store.indexOf('await insert(db,actor,config,run)'))
 assert.match(store,/await claimTrustedFreeCoachingDays\(db,actor,clarityClockNewDailyClaims\(before.clock,after.clock\)\)\s+await writeClock/)
 assert.match(quota,/on conflict\(account_id,calendar_day\) do nothing returning protocol_id/)
 assert.match(quota,/where account_id=\$1 and calendar_day=\$2::date/)
 assert.match(sql,/primary key\(account_id,calendar_day\)/)
 assert.match(sql,/coaching_free_session_days force row level security/)
 assert.match(sql,/revoke all on app_private.coaching_free_session_days from public,anon,authenticated/)
 assert.doesNotMatch(sql,/grant update[^\n]*coaching_free_session_days/)
})

test('resume metadata is specific to the immutable course instance and day',()=>{
 const first=input(1,'free',1),second=input(10,'paid',2)
 let a=beginFreeClarityRun(first,event(first,1,'begin',0))
 a=tick(a,1,0,420000)
 a=advanceClarityRun(a,event(a,1,'disconnect',420000))
 let b=createClarityRun(second)
 assert.deepEqual(clarityRunResumeMetadata(a,1,first.protocolIds[0]),{courseRunId:first.id,courseOrdinal:1,day:1,clarityTime:{elapsedSeconds:420,remainingSeconds:780,status:'paused'}})
 assert.deepEqual(clarityRunResumeMetadata(b,1,second.protocolIds[0]),{courseRunId:second.id,courseOrdinal:2,day:1,clarityTime:null})
 assert.throws(()=>clarityRunResumeMetadata(b,1,first.protocolIds[0]),/CONFLICT/)
 assert.throws(()=>clarityRunResumeMetadata(a,2,first.protocolIds[0]),/CONFLICT/)
 b=advanceClarityRun(b,event(b,1,'begin',430000,{seg:61}))
 b=tick(b,1,430000,10000,61)
 assert.equal(clarityRunResumeMetadata(b,1,second.protocolIds[0]).clarityTime.elapsedSeconds,10)
 assert.equal(clarityRunResumeMetadata(a,1,first.protocolIds[0]).clarityTime.elapsedSeconds,420)
 assert.equal(clarityRunResumeMetadata(a,2,first.protocolIds[1]).clarityTime,null)
})
test('server reads run bindings in the same owner-scoped draft transaction',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const store=read('lib/app/clarity-course-runs.js'),draft=read('lib/app/my-coach-protocol-drafts.js')
 assert.match(store,/where s.account_id=\$1 and s.protocol_id=any\(\$2::uuid\[\]\)/)
 assert.match(store,/r.account_id=s.account_id and r.id=s.course_run_id/)
 assert.match(store,/requested.get\(id\)!=='clarity_day_'\+day/)
 assert.match(store,/clarityRunResumeMetadata\(run,day,id\)/)
 assert.match(draft,/day&&!binding\?await readClarityCourseClockInTransaction/)
 assert.match(draft,/await readClarityResumeBindings\(db,actor,config,courseItems,\{includeVisits:true,readOnly:true\}\)/)
})

test('bound early archive review preserves the draft until a genuine trusted timed end',()=>{
 const data=input(1,'free',1)
 assert.equal(clarityRunReviewPatch(null),null) // historical unbound archive
 let run=createClarityRun(data)
 const binding=()=>clarityRunResumeMetadata(run,1,data.protocolIds[0])
 assert.throws(()=>clarityRunReviewPatch(binding()),/CLARITY_SESSION_STILL_OPEN/)
 run=beginFreeClarityRun(data,event(data,1,'begin',0))
 assert.throws(()=>clarityRunReviewPatch(binding()),/CLARITY_SESSION_STILL_OPEN/)
 run=tick(run,1,0,420000)
 run=advanceClarityRun(run,event(run,1,'disconnect',420000))
 assert.throws(()=>clarityRunReviewPatch(binding()),/CLARITY_SESSION_STILL_OPEN/)
 run=advanceClarityRun(run,event(run,1,'begin',430000,{seg:51,decision:'continue',coachId:'caesar'}))
 run=tick(run,1,430000,780000,51)
 assert.deepEqual(clarityRunReviewPatch(binding()),{durationSeconds:1200,clarityTimeLimitReached:true})
 assert.throws(()=>clarityRunReviewPatch(clarityRunResumeMetadata(run,2,data.protocolIds[1])),/CLARITY_SESSION_STILL_OPEN/)
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const server=read('lib/app/personal-coaching.js'),ui=read('components/my-coach-live-dialogue.jsx')
 assert.ok(server.indexOf('verifiedTime=clarityRunReviewPatch(binding)')<server.indexOf('const result=existing?{saved:true,id:protocol.id,alreadySaved:true}'))
 assert.match(server,/if\(!existing&&draft\?\.state!=='active'\)/)
 assert.match(ui,/response.status===409&&result\?\.error==='CLARITY_SESSION_STILL_OPEN'/)
 assert.match(ui,/protocolSaveSnapshotRef.current=null;setProtocolSaveLocked\(false\)/)
})

test('run transcript preserves legacy coach labels and exact visit attribution without inference metadata',()=>{
 const run=createClarityRun(input(1,'free',1)),visitId=id(91),capturedAt='2026-11-27T09:00:00.000Z'
 const record={id:run.protocolIds[0],courseSessionId:'clarity_day_1',personaId:'mira',provenance:'client_reviewed_dialogue',turns:[
  {role:'assistant',content:'Welcome',coachId:'mira',locale:'en',capturedAt},
  {role:'user',content:'Continue',coachId:'caesar',visitId,locale:'en',capturedAt},
  {role:'assistant',content:'Let us continue',coachId:'caesar',authorPersonaId:'caesar',visitId,locale:'en',capturedAt,inference:{provider:'gemini_live_free',model:'private'}},
  {role:'assistant',content:'Legacy captured reply',coachId:'sofia'}
 ]}
 const log=clarityRunTranscript(record,1,run,capturedAt)
 assert.equal(log.turns[0].personaId,'mira')
 assert.equal(log.turns[1].coachId,'caesar')
 assert.equal(log.turns[1].visitId,visitId)
 assert.equal(log.turns[1].capturedAt,capturedAt)
 assert.equal(log.turns[2].personaId,'caesar')
 assert.equal(log.turns[2].locale,'en')
 assert.equal(log.turns[2].inference,undefined)
 assert.equal(log.turns[3].personaId,'sofia')
})


test('expired observation recovery pauses the same logical session without charging the gap or making homework eligible',()=>{
 const data=input(1,'free',1)
 let run=beginFreeClarityRun(data,event(data,1,'begin',0))
 run=tick(run,1,0,420000)
 const before=run
 assert.equal(expireClarityRunObservation(before,435000),before,'exact grace limit is not a lost observation')
 assert.throws(()=>expireClarityRunObservation(before,419999),/CONFLICT/)
 assert.throws(()=>expireClarityRunObservation(before,'435001'),/CONFLICT/)
 run=expireClarityRunObservation(before,435001)
 assert.equal(run.clock.revision,before.clock.revision+1)
 assert.equal(run.clock.days[0].status,'paused')
 assert.equal(run.clock.days[0].elapsedMs,420000)
 assert.equal(run.clock.days[0].segments[0].reason,'lost_observation')
 assert.equal(run.clock.days[0].segments[0].observedAt,420000)
 assert.equal(run.clock.days[0].segments[0].endedAt,435001)
 assert.equal(run.clock.days[0].protocolId,data.protocolIds[0])
 assert.equal(run.clock.days[1].status,'not_started')
 assert.deepEqual(clarityClockNewDailyClaims(before.clock,run.clock),[])
 assert.equal(expireClarityRunObservation(run,440000),run,'recovery retry is a no-op')
 assert.throws(()=>clarityRunReviewPatch(clarityRunResumeMetadata(run,1,data.protocolIds[0])),/STILL_OPEN/)
 assert.throws(()=>advanceClarityRun(run,event(before,1,'observe',440000)),/CONFLICT/)
 assert.throws(()=>advanceClarityRun(run,event(run,1,'observe',440000)),/CONFLICT/)
 assert.throws(()=>advanceClarityRun(run,event(run,1,'begin',440000,{seg:51,coachId:'caesar'})),/NOT_AUTHORIZED/)
 run=advanceClarityRun(run,event(run,1,'begin',440000,{seg:51,coachId:'caesar',decision:'continue'}))
 assert.equal(run.clock.days[0].segments[1].coachId,'caesar')
 assert.equal(run.clock.days[0].elapsedMs,420000)
 run=tick(run,1,440000,780000,51)
 assert.equal(run.clock.days[0].elapsedMs,1200000)
 assert.equal(clarityRunSummary(run).currentDay,2)
 assert.equal(expireClarityRunObservation(run,2000000),run)
 assert.equal(before.clock.days[0].status,'active')
})

test('stale connection recovery uses owner lock, database time and CAS, never a browser event route',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const store=read('lib/app/clarity-course-runs.js')
 const wrapper=store.slice(store.indexOf('export async function recoverExpiredClarityRun('),store.indexOf('// Called by existing draft/report adapters'))
 assert.match(wrapper,/prepareClarityRunRecoveryInTransaction\(db,actor,config,runId\)/)
 assert.match(wrapper,/return clarityRunSummary\(await recovery\.commit\(\)\)/)
 const recovery=store.slice(store.indexOf('export async function prepareClarityRunRecoveryInTransaction('),store.indexOf('export async function listClarityRuns('))
 assert.match(recovery,/requireEnabled\(\)/)
 assert.match(recovery,/await lockCourseOwner\(db,actor\)/)
 assert.match(recovery,/await read\(db,actor,config,id,true\)/)
 assert.match(recovery,/row\.lease_id!==segment\.connectionId/)
 assert.match(recovery,/row\.course_run_id!==id/)
 assert.match(recovery,/Math\.min\(closed,expires\)>now/)
 assert.match(recovery,/const now=await serverStamp\(db\)/)
 assert.match(recovery,/row\.program_kind!=='clarity'/)
 assert.match(recovery,/directCoachingWindowActive\(db,actor,now\)/)
 assert.match(recovery,/leaseProof=operationHash/)
 assert.match(store.slice(store.indexOf('export async function readClarityRunForRelay(')),/requireLiveEnabled\(\)/)
 assert.match(recovery,/expireClarityRunObservation\(before,now\)/)
 assert.match(recovery,/if\(after!==before\)await writeClock\(db,actor,config,before,after\)/)
 assert.doesNotMatch(recovery,/claimTrustedFreeCoachingDays|issueGeminiFreeLiveToken|fetch\(/)
 const api=read('app/api/app/clarity-course/runs/route.js')
 assert.doesNotMatch(api,/recoverExpiredClarityRun|export (?:const|async function|function) POST/)
 assert.match(store,/TRUSTED_RUN_ADAPTER_READY=false/)
})


test('private credential reservation is account-locked, bounded and cannot expose a public mint or release',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const store=read('lib/app/clarity-course-runs.js'),sql=read('docs/coaching/clarity-course-runs.proposal.sql')
 const body=store.slice(store.indexOf('export async function reserveClarityCredentialInTransaction'),store.indexOf('export async function reserveClarityRunCredential'))
 assert.ok(body.indexOf('await lockCourseOwner')<body.indexOf('for update'))
 assert.ok(body.indexOf('clarityRunCredentialWindow(')<body.indexOf('insert into '))
 assert.match(body,/possible_expires_at_ms<=excluded\.reserved_at_ms/)
 assert.match(body,/previousCredentialExpiresAt/)
 assert.match(sql,/clarity_live_credential_windows force row level security/)
 assert.match(sql,/account_id uuid primary key references app.accounts\(id\) on delete cascade/)
 assert.doesNotMatch(sql,/grant delete[^\n]*clarity_live_credential_windows/i)
 assert.match(store,/const TRUSTED_RUN_ADAPTER_READY=false/)
 assert.match(store,/clarityRunLiveEnabled=.*TRUSTED_RUN_ADAPTER_READY&&clarityRunStorageEnabled/)
 const reservation=store.slice(store.indexOf('export async function reserveClarityRunCredential('),store.indexOf('// Internal relay only:'))
 assert.match(reservation,/requireLiveEnabled\(\)/)
})


test('trusted clock events must match the durable credential, never another run, day or expired connection',()=>{
 const lease={leaseId:id(90),courseRunId:id(1),protocolId:id(2),day:1,reservedAtMs:1000,possibleExpiresAtMs:1201000}
 const begin={type:'begin',courseRunId:lease.courseRunId,protocolId:lease.protocolId,day:1,
  connectionId:lease.leaseId,atMs:1000,consent:{connectionId:lease.leaseId}}
 const reject=/CLARITY_CREDENTIAL_EVENT_REJECTED/
 assert.equal(assertClarityCredentialEvent(lease,begin),true)
 assert.throws(()=>assertClarityCredentialEvent(null,begin),reject)
 for(const wrong of [{courseRunId:id(3)},{protocolId:id(4)},{day:2},{connectionId:id(91)},
  {atMs:999},{atMs:1201000},{consent:{connectionId:id(91)}},{type:'token_minted'}])
  assert.throws(()=>assertClarityCredentialEvent(lease,{...begin,...wrong}),reject)
 const observe={...begin,type:'observe',atMs:1201000}
 assert.equal(assertClarityCredentialEvent(lease,observe),true)
 assert.throws(()=>assertClarityCredentialEvent(lease,{...observe,atMs:1201001}),reject)
 assert.throws(()=>assertClarityCredentialEvent({...lease,leaseId:id(91)},observe),reject)
 assert.throws(()=>assertClarityCredentialEvent({...lease,possibleExpiresAtMs:1201001},observe),reject)
 assert.throws(()=>assertClarityCredentialEvent({...lease,reservedAtMs:'1000'},observe),reject)
 for(const type of ['disconnect','pause','coach_change','lost_observation'])
  assert.equal(assertClarityCredentialEvent(lease,{...observe,type,atMs:1210000}),true)
 // Matching a lease still cannot start or credit a clock without trusted
 // explicit consent / server observation, enforced by the domain reducer.
 const d=input(1,'free',1)
 assert.throws(()=>beginFreeClarityRun(d,{...event(d,1,'begin',1000),connectionId:lease.leaseId,consent:begin.consent}),/NOT_AUTHORIZED/)
})

test('credential interlock is in both owner-locked mutation paths before time or quota is committed',()=>{
 const store=readFileSync(new URL('../lib/app/clarity-course-runs.js',import.meta.url),'utf8')
 const interlock=store.slice(store.indexOf('async function requireClarityCredentialEvent'),store.indexOf('// No public POST.'))
 assert.match(interlock,/where account_id=\$1 for update/)
 assert.match(interlock,/assertClarityCredentialEvent\(/)
 for(const [start,end] of [['export async function startFirstClarityRun','// Never accept an order object'],
  ['export async function applyTrustedClarityRunEvent','// Internal recovery only.']]){
  const body=store.slice(store.indexOf(start),store.indexOf(end))
  const lock=body.indexOf('await lockCourseOwner(db,actor)'),check=body.indexOf('await requireClarityCredentialEvent(db,actor,event)')
  assert.ok(lock>=0&&check>lock&&check<body.indexOf('await claimTrustedFreeCoachingDays'))
 }
 const route=readFileSync(new URL('../app/api/app/clarity-course/runs/route.js',import.meta.url),'utf8')
 assert.doesNotMatch(route,/requireClarityCredentialEvent|applyTrustedClarityRunEvent|startFirstClarityRun/)
})


test('daily quota preflight reads the shared slot before credential reservation and never claims consent',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const store=read('lib/app/clarity-course-runs.js'),quota=read('lib/app/coaching-free-day-quota.js')
 const preflight=quota.slice(quota.indexOf('export async function assertFreeCoachingDayAvailable'),quota.indexOf('// INTERNAL ONLY:'))
 assert.match(preflight,/where account_id=\$1 and calendar_day=\$2::date/)
 assert.match(preflight,/protocolId.toLowerCase\(\)/)
 assert.doesNotMatch(preflight,/insert into|update |delete from/i)
 const body=store.slice(store.indexOf('export async function reserveClarityCredentialInTransaction'),store.indexOf('export async function reserveClarityRunCredential'))
 const lock=body.indexOf('await lockCourseOwner'),check=body.indexOf('await assertFreeCoachingDayAvailable')
 assert.ok(lock>=0&&check>lock&&check<body.indexOf('insert into '))
 assert.doesNotMatch(store,/reserveTrustedFreeCoachingTime|settleTrustedFreeCoachingTime|hasTrustedFreeCoachingWindow/)
 assert.match(body,/new Date\(now\).toISOString\(\).slice\(0,10\)/)
 assert.doesNotMatch(body,/await claimTrustedFreeCoachingDays/)
})


test('credential retirement is private, exact-lease, owner-locked, and cannot leave an active run',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 const store=read('lib/app/clarity-course-runs.js'),relay=read('lib/app/clarity-live-relay.js')
 const body=store.slice(store.indexOf('export async function retireClarityCredentialInTransaction'),store.indexOf('// Bind every real clock mutation'))
 assert.match(body,/await lockCourseOwner/)
 assert.match(body,/row.lease_id!==leaseId/)
 assert.match(body,/run.clock.days.some\(d=>d.status==='active'\)/)
 assert.match(body,/where account_id=\$1 and lease_id=\$2 and provider_closed_at_ms is null/)
 assert.match(store,/if\(!row\|\|row.provider_closed_at_ms!==null\)throw conflict\(\)/)
 assert.match(relay,/retireLease:binding=>retireClarityCredential\(config,actor,binding\)/)
 assert.doesNotMatch(read('app/api/app/clarity-course/runs/route.js'),/retireClarityCredential/)
})


test('bound day eligibility requires reviewed prior protocols and rejects a preexisting archive or draft',async()=>{
 const source=readFileSync(new URL('../lib/app/clarity-course-runs.js',import.meta.url),'utf8')
 const code=source.slice(source.indexOf('async function canStartBoundDay('),source.indexOf('export async function readClarityBoundStart('))
 const canStart=new Function(code+'\nreturn canStartBoundDay')()
 const actor={id:'owner'},run={protocolIds:[id(91),id(92),id(93)],clock:{days:[{day:1,status:'time_limit',elapsedMs:1200000},{day:2,status:'not_started',elapsedMs:0},{day:3,status:'not_started',elapsedMs:0}]}}
 const records=new Set([run.protocolIds[0]]),drafts=new Set()
 const db={query:async(sql,args)=>{
  assert.equal(args[0],actor.id)
  assert.match(sql,/account_id=\$1 and protocol_id=\$2/)
  const set=sql.includes('my_coach_protocol_drafts')?drafts:records
  return {rows:set.has(args[1])?[{protocol_id:args[1]}]:[]}
 }}
 assert.equal(await canStart(db,actor,run,2),true)
 assert.equal(await canStart(db,actor,run,3),false)
 records.clear();assert.equal(await canStart(db,actor,run,2),false)
 records.add(run.protocolIds[0]);records.add(run.protocolIds[1]);assert.equal(await canStart(db,actor,run,2),false)
 records.delete(run.protocolIds[1]);drafts.add(run.protocolIds[1]);assert.equal(await canStart(db,actor,run,2),false)
 drafts.clear();assert.equal(await canStart(db,actor,run,2),true)
 assert.match(source,/if\(run.clock.days\[day-1\]\?\.status==='not_started'&&!await canStartBoundDay\(db,actor,run,day\)\)throw conflict\(\)/)
 const apply=source.slice(source.indexOf('export async function applyTrustedClarityRunEvent('),source.indexOf('export async function recoverExpiredClarityRun('))
 const guard=apply.indexOf("if(before.clock.days[event.day-1]?.status==='not_started'&&!await canStartBoundDay(db,actor,before,event.day))throw conflict()")
 assert.ok(guard>apply.indexOf('await requireClarityCredentialEvent(db,actor,event)'))
 assert.ok(guard<apply.indexOf('await claimTrustedFreeCoachingDays'))
 assert.ok(guard<apply.indexOf('await writeClock'))

 const draftsSource=readFileSync(new URL('../lib/app/my-coach-protocol-drafts.js',import.meta.url),'utf8')
 assert.match(draftsSource,/courseRunId&&!cursor&&!hasMore&&drafts.length===0\?await readClarityBoundStart/)
})

const uuid=n=>'b1074911-5534-41eb-a3c1-'+String(n).padStart(12,'0')
function run(ordinal,elapsed=[300000,0,0]){
 const days=elapsed.map((elapsedMs,i)=>({day:i+1,protocolId:uuid(ordinal*4+i+1),elapsedMs,remainingMs:1200000-elapsedMs,status:elapsedMs===1200000?'time_limit':elapsedMs?'paused':'not_started'}))
 const currentDay=days.find(d=>d.status!=='time_limit')?.day??null
 return {id:uuid(ordinal*4),ordinal,access:ordinal===1?'free':'paid',status:currentDay?'in_progress':'completed',days,currentDay,totalElapsedMs:elapsed.reduce((a,b)=>a+b)}
}
const page=(...runs)=>({runs,hasMore:false,nextCursor:null})
test('one enrollment with five elapsed minutes has 8% total and 25% on its own day',()=>{
 const [card]=greetingRunPage(page(run(1))).cards
 assert.equal(card.percent,8);assert.deepEqual(card.days.map(d=>d.percent),[25,0,0]);assert.equal(card.elapsedMs,300000);assert.equal(card.targetMs,3600000)
 assert.equal(card.id,uuid(4));assert.deepEqual(card.days.map(d=>d.protocolId),[uuid(5),uuid(6),uuid(7)])
})
test('empty account is empty; enrollment history separates completed and active runs even for the same coach',()=>{
 assert.deepEqual(greetingRunPage(page()),{cards:[],nextCursor:null})
 const cards=greetingRunPage(page(run(3),run(2,[1200000,1200000,1200000]),run(1,[1200000,600000,0]))).cards
 assert.deepEqual(cards.map(c=>[c.ordinal,c.complete,c.percent]),[[3,false,8],[2,true,100],[1,false,50]])
})
test('invalid clock, shared logical day or run ID, improperly ordered pages and forged cursors fail closed',()=>{
 assert.equal(greetingRunPage(page(run(1,[0,100,0]))),null)
 const cross=run(1);cross.days[0].protocolId=run(2).days[0].protocolId
 assert.equal(greetingRunPage(page(run(2),cross)),null);assert.equal(greetingRunPage(page(run(2),run(2))),null)
 assert.equal(greetingRunPage(page(run(1),run(2))),null);assert.equal(greetingRunPage(page(run(3)),3),null)
 assert.equal(greetingRunPage({...page(run(2)),hasMore:true,nextCursor:4}),null)
 const first=Array.from({length:20},(_,i)=>run(23-i));assert.equal(greetingRunPage({runs:first,hasMore:true,nextCursor:4}).nextCursor,4)
 assert.equal(greetingRunPage(page({...run(1),totalElapsedMs:9})),null)
})

// Owner storage recovery shares the required coaching release suite.
import './clarity-owner-recovery.test.mjs'

import './clarity-provider-scope.test.mjs'


import {confirmedPassportFields,relaxPassportPreferences,projectClarityActionPlan} from '../lib/coaching/personal-passport.mjs'
test('Personal Passport rejects unconfirmed, archived, duplicate and unrelated evidence',()=>{
 const row={id:'goal',label:'Goal',status:'confirmed',source:'client_reviewed_quote',quote:'Client goal'}
 const savedAt='2026-12-04T12:00:00.000Z'
 assert.deepEqual(confirmedPassportFields([row],['goal'],id(1),savedAt),[{id:'goal',label:'Goal',value:'Client goal',source:{protocolId:id(1),fieldId:'goal',savedAt}}])
 for(const rejected of [{...row,status:'needs_confirmation'},{...row,source:'daybook'},{...row,archived:true},{...row,requiresSeparateReview:true},{...row,quote:' '},{...row,id:'other'}])
  assert.deepEqual(confirmedPassportFields([rejected],['goal'],id(1),savedAt),[])
 assert.deepEqual(confirmedPassportFields([row,row],['goal'],id(1),savedAt),[])
})
test('Personal Action Plan accepts only one exact run/day reviewed record and marks partial',()=>{
 const run=clarityRunSummary(createClarityRun(input(800,'free',1)))
 const d=run.days[0],savedAt='2026-12-04T12:00:00.000Z'
 const snapshot={courseRunId:run.id,day:1,protocolId:d.protocolId,
  transcript:{courseRunId:run.id,id:d.protocolId,reviewed:true},
  sessionProtocol:{id:d.protocolId,day:1,reviewed:true},
  result:{id:d.protocolId,day:1,courseSessionId:'clarity_day_1',savedAt,rows:[{id:'request',label:'Request',status:'confirmed',source:'client_reviewed_quote',quote:'Client request'}],homework:[]}}
 const plan=projectClarityActionPlan(run,[snapshot])
 assert.equal(plan.reviewed,1);assert.equal(plan.complete,false)
 assert.equal(plan.sections[0].fields[0].value,'Client request')
 assert.equal(plan.sections[1].status,'missing')
 for(const rejected of [{...snapshot,courseRunId:id(900)},{...snapshot,protocolId:id(900)},{...snapshot,sessionProtocol:{...snapshot.sessionProtocol,reviewed:false}},{...snapshot,transcript:{...snapshot.transcript,courseRunId:id(900)}}])
  assert.equal(projectClarityActionPlan(run,[rejected]).reviewed,0)
 assert.equal(projectClarityActionPlan(run,[snapshot,snapshot]).sections[0].status,'unavailable')
 assert.equal(projectClarityActionPlan(run,[{day:1,error:true}]).sections[0].status,'unavailable')
 assert.equal(projectClarityActionPlan(run,[{...snapshot,result:null}]).sections[0].status,'needs_review')
})
test('Relax Passport never promotes older feedback, incomplete pages or noncomfortable practices',()=>{
 const lesson={id:'express_relax_mira',coachId:'mira'}
 const progress={complete:true,lessons:[{lesson,reviewed:{id:id(1)},feedback:'comfortable'}]}
 const comparison={complete:true,rows:[{lesson,attemptId:id(1),localDay:'2026-12-04',before:0,after:0}]}
 assert.equal(relaxPassportPreferences(progress,comparison)[0].attemptId,id(1))
 assert.deepEqual(relaxPassportPreferences({...progress,complete:false},comparison),[])
 assert.deepEqual(relaxPassportPreferences(progress,{...comparison,complete:false}),[])
 assert.deepEqual(relaxPassportPreferences(progress,{...comparison,rows:[{lesson,attemptId:id(2)}]}),[])
 assert.deepEqual(relaxPassportPreferences({...progress,lessons:[{lesson,reviewed:{id:id(1)},feedback:'uncomfortable'}]},comparison),[])
 assert.deepEqual(relaxPassportPreferences(progress,{...comparison,rows:[...comparison.rows,...comparison.rows]}),[])
})
