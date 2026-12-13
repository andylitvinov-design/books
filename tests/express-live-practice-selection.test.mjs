import {DEEP_REST_RELEASE} from '../lib/coaching/express-deep-rest.mjs'
import {VARIED_REST_RELEASE,VARIED_REST_COURSE_IDS,variedRestCoursePractice} from '../lib/coaching/express-relax-varied-practices.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {PRACTICE_REGISTRY,choosePractice,registeredPractice} from '../lib/coaching/practice-intelligence.mjs'
import {relaxChatPreferenceSpec} from '../lib/coaching/relax-chat-preferences.mjs'
import {expressPracticeView} from '../lib/app/intelligent-daybook-express.mjs'
import {resolveExpressLiveSelection,makeExpressLiveCue,createExpressLivePracticeGate,loadExpressLivePracticeMemory} from '../lib/coaching/express-live-practice-selection.mjs'
import {createFreeTurnDirector,FREE_TURN_DIRECTOR_TOOL} from '../lib/coaching/free-coach-turn-director.mjs'
import {nativeRuntimeScenarioSpec,createNativeRehearsalCapture} from '../lib/coaching/native-rehearsal-protocol.mjs'
import {ACTIVE_EXPRESS_SCENARIO_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE} from '../lib/coaching/express-scenario-releases.mjs'
const memory={complete:true,discomfortPracticeIds:[]}
function fixture(coachId,locale,variant,focus){
 const spec=relaxChatPreferenceSpec({program:'anti-stress',courseSessionId:'anti_stress_mini',locale},coachId)
 const rows=['start_permission','support_focus','neutral_anchor','practice_permission'].map(fieldId=>{const f=spec.fields.find(r=>r.id===fieldId);return {fieldId,label:f.label,status:'candidate',value:f.options[fieldId==='neutral_anchor'?variant:fieldId==='support_focus'?focus:0].value}})
 const snapshot={...spec,id:'synthetic-attempt',rows}
 return {spec,snapshot,memory,elapsedSeconds:90,remainingSeconds:210,canPractice:true,resolveResource:registeredPractice,select:choosePractice,practiceView:expressPracticeView}
}
test('all 126 coach/voice language/variant/goal cases; no private history in cue',()=>{
 for(const r of PRACTICE_REGISTRY)for(const locale of ['en','ru'])for(let variant=0;variant<3;variant++)for(let focus=0;focus<3;focus++){
  const input=fixture(r.coachIds[0],locale,variant,focus),selected=resolveExpressLiveSelection(input)
  assert.equal(selected.practiceId,r.practiceId);assert.equal(selected.version,r.version);assert.equal(selected.variant,variant)
  assert.equal(selected.steps[1],expressPracticeView({coachId:r.coachIds[0],version:1,variant},locale).steps[1])
  const cue=makeExpressLiveCue(selected).realtimeInput.text
  assert.match(cue,/APPLICATION VERIFIED PRACTICE START/);assert.ok(cue.includes(selected.steps[1]))
  for(const secret of ['synthetic-attempt','discomfortPracticeIds','ownerId','support_focus'])assert.ok(!cue.includes(secret))
  for(const patch of [{memory:null},{memory:{complete:false,discomfortPracticeIds:[]}},{memory:{complete:true,discomfortPracticeIds:[r.practiceId]}},{canPractice:false},{remainingSeconds:54},{elapsedSeconds:206},{snapshot:{...input.snapshot,rows:input.snapshot.rows.filter(x=>x.fieldId!=='practice_permission')}},{snapshot:{...input.snapshot,coachId:'caesar'}}])assert.equal(resolveExpressLiveSelection({...input,...patch}),null)
 }
})
test('controlled Director requires exact issued cue and blocks pacing on denied selection',()=>{
 const raw={realtimeInput:{text:'[APPLICATION VERIFIED PRACTICE START — fixture]'}}
 const input=fixture('mira','en',0,2)
 const capture={snapshot:()=>input.snapshot,canPractice:()=>true,planHumanReply:()=>({instruction:'wait',awaitVerification:'practice_permission',holdAudio:true}),verifiedContinuation:()=>raw}
 const call=id=>({functionCalls:[{id,name:FREE_TURN_DIRECTOR_TOOL}]})
 for(const history of [null,{complete:true,discomfortPracticeIds:['express_relax_mira']},memory]){
  const director=createFreeTurnDirector({capture,coachId:input.spec.coachId,practiceGate:createExpressLivePracticeGate({spec:input.spec,capture,memory:history})})
  assert.throws(()=>director.appTurn(raw),/BOUNDARY/)
  director.humanTurn();director.toolCall(call('once'));director.complete()
  const cue=director.nextContinuation({elapsedSeconds:90,remainingSeconds:210})
  assert.equal(director.allowPacing(),false)
  if(history===memory){assert.match(cue.realtimeInput.text,/VERIFIED PRACTICE START/);assert.throws(()=>director.appTurn(raw),/BOUNDARY/)}
  else assert.match(cue.realtimeInput.text,/Close warmly without an exercise/)
  director.appTurn(cue);assert.equal(director.allowPacing(),history===memory);director.complete()
  director.humanTurn();assert.equal(director.allowPacing(),false)
 }
})
test('history load uses owner scoped existing reader; cancellation and invalid results fail closed',async()=>{
 const accountId='00000000-0000-4000-8000-000000000001',signal=new AbortController().signal
 let calls=0
 const read=async(path,body,method,opts)=>{calls++;assert.equal(path,'daybook-journal?limit=50');assert.equal(method,'GET');assert.equal(opts.accountId,accountId);assert.equal(opts.signal,signal);return {entries:[],nextCursor:null}}
 assert.deepEqual(await loadExpressLivePracticeMemory({fetcher:read,accountId,signal,isCurrent:()=>true}),memory)
 assert.equal(calls,1)
 assert.equal(await loadExpressLivePracticeMemory({fetcher:read,accountId,signal,isCurrent:()=>false}),null)
 assert.equal(await loadExpressLivePracticeMemory({fetcher:async()=>({entries:[],nextCursor:'bad'}),accountId,signal,isCurrent:()=>true}),null)
})

import {webcrypto} from 'node:crypto'
import {expressRelaxJournalProgress,EXPRESS_RELAX_LESSONS} from '../lib/coaching/express-relax.mjs'
import {relaxChatPreferenceJournal} from '../lib/coaching/relax-chat-preferences.mjs'
import {expressPracticeOffer,expressPracticeId,newExpressPractice,expressPracticeTransition,expressPracticeDraft} from '../lib/app/intelligent-daybook-express.mjs'
import {mergeAssignedExpressPracticeMemory} from '../lib/coaching/express-assigned-practice-memory.mjs'
import {deepFollowupOffer,deepFollowupId,newDeepFollowup,deepFollowupTransition,deepFollowupDraft,readDeepFollowup} from '../lib/app/deep-assigned-practice.mjs'
const owner='11111111-1111-4111-8111-111111111111',source='22222222-2222-4222-8222-222222222222',attempt='33333333-3333-4333-8333-333333333333',courseRun='44444444-4444-4444-8444-444444444444',now='2026-12-04T12:00:00Z'
const digest=input=>webcrypto.subtle.digest('SHA-256',input)
function reviewedSource(coachId){
 const spec=relaxChatPreferenceSpec({program:'anti-stress',courseSessionId:'anti_stress_mini',locale:'en'},coachId)
 const choices={start_permission:0,opening_preference:0,support_focus:1,coach_reflection:0,neutral_anchor:1,practice_permission:0,practice_feedback:0,practice_followup:1}
 const rows=spec.fields.map(f=>({fieldId:f.id,label:f.label,status:'candidate',value:f.options[choices[f.id]].value}))
 return {...relaxChatPreferenceJournal({...spec,id:source,rows,resumeCursor:'complete',tension:{before:5,after:3},tensionTopic:'general'},{timezone:'UTC',localDay:'2026-12-04'}),revision:1,createdAt:now,updatedAt:now}
}
test('independent practice feedback locally excludes its verified method without adding private text to voice',async()=>{
 for(const lesson of EXPRESS_RELAX_LESSONS){
  const note=reviewedSource(lesson.coachId),offer=expressPracticeOffer(expressRelaxJournalProgress([note],{complete:true}))
  const id=await expressPracticeId(owner,offer,digest)
  for(const kind of ['decline','stop','in_progress','worse','uncomfortable','useful']){
   let record=newExpressPractice(offer)
   if(kind==='decline')record=expressPracticeTransition(record,{type:'decline'})
   else{
    record=expressPracticeTransition(record,{type:'start'},{id:attempt,now})
    if(kind==='stop')record=expressPracticeTransition(record,{type:'stop'},{now})
    else if(kind!=='in_progress'){
     for(let i=0;i<4;i++)record=expressPracticeTransition(record,{type:'advance',before:2})
     record=expressPracticeTransition(record,{type:'finish',after:kind==='worse'?4:1,feedback:kind==='uncomfortable'?'uncomfortable':'useful',comment:'private test'},{now})
    }
   }
   const assigned={...expressPracticeDraft({id,revision:0,record,locale:'en',timezone:'UTC',localDay:'2026-12-04'}),revision:1,createdAt:now,updatedAt:now}
   const args={entries:[note,assigned],accountId:owner,memory,deriveId:(a,o)=>expressPracticeId(a,o,digest)}
   const result=await mergeAssignedExpressPracticeMemory(args)
   assert.deepEqual(result,{complete:true,discomfortPracticeIds:kind==='useful'?[]:[lesson.id]})
   assert.equal(resolveExpressLiveSelection({...fixture(lesson.coachId,'en',1,1),memory:result})!==null,kind==='useful')
   assert.equal(JSON.stringify(result).includes('private test'),false)
   for(const bad of [[assigned],[note,{...assigned,id:attempt}],[{...note,revision:2},assigned],[note,assigned,{...assigned,id:attempt}]]){
    assert.equal((await mergeAssignedExpressPracticeMemory({...args,entries:bad})).complete,false)
   }
   assert.equal((await mergeAssignedExpressPracticeMemory({...args,accountId:attempt})).complete,false)
  }
 }
})
function deepFixture(i){
 const sessionId=['anti_stress_ground','anti_stress_calm','anti_stress_resource'][i],day={day:i+1,sessionId,protocolId:source,status:'time_limit'}
 const days=Array(3).fill(null);days[i]=day
 const run={id:courseRun,programType:'therapy',days}
 const data={run,binding:{courseRunId:courseRun,protocolId:source,sessionId,programType:'therapy',number:i+1,time:{status:'time_limit'}},reviewRevision:4,finalization:{revision:4},result:{sessionId,programType:'therapy',practiceConsent:'accepted',practiceStatus:'attempted',stress:{selfReported:true,before:5,after:3},carryover:'My personal reminder',resources:{response:'comfortable'}}}
 return {run,day,data}
}
test('Deep followup is exact-run finalized and consented, with private reference separate from stored practice',async()=>{
 for(let i=0;i<3;i++){
  const {run,day,data}=deepFixture(i),offer=deepFollowupOffer(run,day,data)
  assert.ok(offer);assert.equal(offer.reminder,'My personal reminder');assert.equal(offer.scope.runId,run.id)
  for(const bad of [{...data,finalization:null},{...data,reviewRevision:5},{...data,binding:{...data.binding,protocolId:attempt}},{...data,binding:{...data.binding,number:4}},{...data,result:{...data.result,practiceConsent:'declined'}},{...data,result:{...data.result,practiceStatus:'stopped'}},{...data,result:{...data.result,stress:{selfReported:true,before:2,after:8}}},{...data,result:{...data.result,carryover:''}}])assert.equal(deepFollowupOffer(run,day,bad),null)
  const scope=offer.scope,id=await deepFollowupId(owner,scope,digest)
  assert.notEqual(id,await deepFollowupId(attempt,scope,digest))
  assert.notEqual(id,await deepFollowupId(owner,{...scope,runId:attempt},digest))
  let r=newDeepFollowup(scope)
  assert.equal(deepFollowupTransition(r,{type:'start'},{id:attempt,now}),null)
  r=deepFollowupTransition(r,{type:'start',ready:true},{id:attempt,now})
  for(let j=0;j<4;j++)r=deepFollowupTransition(r,{type:'advance',before:0})
  r=deepFollowupTransition(r,{type:'finish',after:4,feedback:'uncomfortable',comment:'initial note'},{now})
  assert.equal(r.safetyHold,true)
  r=deepFollowupTransition(r,{type:'correct-feedback',after:0,feedback:'neutral',comment:'corrected note'})
  assert.equal(r.runs[0].status,'completed');assert.equal(r.runs[0].after,0);assert.equal(r.safetyHold,true)
  assert.equal(deepFollowupTransition(r,{type:'start',ready:true},{id:owner,now}),null)
  const saved={...deepFollowupDraft({id,revision:0,record:r,locale:'en',timezone:'UTC',localDay:'2026-12-04'}),revision:1}
  assert.deepEqual(readDeepFollowup(saved,id,scope),r)
  assert.equal(readDeepFollowup(saved,id,{...scope,runId:attempt}),null)
  assert.equal(saved.text.includes(offer.reminder),false)
 }
 const f=deepFixture(0);assert.equal(deepFollowupOffer(f.run,f.day,{...f.data,result:{...f.data.result,resources:{response:'uncomfortable'}}}),null)
 const g=deepFixture(1);assert.equal(deepFollowupOffer(g.run,g.day,{...g.data,result:{...g.data.result,stress:{selfReported:true,before:null,after:3}}}),null)
})


test('assigned history preserves protected voice-history worsening and never revives a blocked preference',async()=>{
 const voice={complete:true,discomfortPracticeIds:['express_relax_mira'],avoidRepeatPracticeIds:['express_relax_harry'],preferredPracticeIds:['express_relax_mira','express_relax_harry','express_relax_sofia']}
 const projected=await mergeAssignedExpressPracticeMemory({entries:[],accountId:owner,memory:voice})
 assert.deepEqual(projected,{complete:true,discomfortPracticeIds:['express_relax_mira'],avoidRepeatPracticeIds:['express_relax_harry'],preferredPracticeIds:['express_relax_sofia']})
 assert.equal(resolveExpressLiveSelection({...fixture('harry','en',1,1),memory:projected}),null)
 assert.ok(resolveExpressLiveSelection({...fixture('sofia','en',1,1),memory:projected}))
 const invalid=await mergeAssignedExpressPracticeMemory({entries:[],accountId:owner,memory:{...voice,avoidRepeatPracticeIds:['unknown']}})
 assert.equal(invalid.complete,false)
 const note=reviewedSource('sofia'),offer=expressPracticeOffer(expressRelaxJournalProgress([note],{complete:true})),id=await expressPracticeId(owner,offer,digest)
 const declined=expressPracticeTransition(newExpressPractice(offer),{type:'decline'})
 const row={...expressPracticeDraft({id,revision:0,record:declined,locale:'en',timezone:'UTC',localDay:'2026-12-04'}),revision:1,createdAt:now,updatedAt:now}
 const combined=await mergeAssignedExpressPracticeMemory({entries:[note,row],accountId:owner,memory:voice,deriveId:(a,o)=>expressPracticeId(a,o,digest)})
 assert.deepEqual(combined,{complete:true,discomfortPracticeIds:['express_relax_mira','express_relax_sofia'],avoidRepeatPracticeIds:['express_relax_harry']})
 assert.equal(resolveExpressLiveSelection({...fixture('sofia','en',1,1),memory:combined}),null)
})

test('five-minute Express live selection reserves 60 seconds of practice and 35 seconds of closing',()=>{
 const input=fixture('merlin','en',0,1)
 // Positive five-minute cases include the exact 205 s / 95 s boundary.
 // Former three-minute positive fixtures remain explicit negative cases.
 for(const [elapsedSeconds,remainingSeconds,allowed] of [[90,210,true],[195,105,true],[205,95,true],[206,94,false],[195,94,false],[200,100,true],[90,90,false],[115,65,false],[125,55,false],[120,60,false],[126,54,false],[115,54,false],[120,49,false]]){
  assert.equal(Boolean(resolveExpressLiveSelection({...input,elapsedSeconds,remainingSeconds})),allowed)
 }
})


test('Harry live current and pinned editions use the reviewed neutral script without relabeling Daybook v1',()=>{
 for(const locale of ['en','ru'])for(const releaseId of [ACTIVE_EXPRESS_SCENARIO_RELEASE,DEEP_REST_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE])for(let variant=0;variant<3;variant++){
  const input=fixture('harry',locale,variant,1)
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'harry',compactExpress:true,scenarioReleaseId:releaseId})
  const rows=input.snapshot.rows.filter(row=>spec.fields.some(f=>f.id===row.fieldId)).map(row=>{const field=spec.fields.find(f=>f.id===row.fieldId);return {...row,label:field.label,value:field.options[row.fieldId==='neutral_anchor'?variant:row.fieldId==='support_focus'?1:0].value}})
  const snapshot={...spec,id:'current-harry',rows}
  const before=expressPracticeView({coachId:'harry',version:1,variant},locale)
  const live=resolveExpressLiveSelection({...input,spec,snapshot})
  assert.ok(live)
  assert.deepEqual(live.steps,releaseId===VARIED_REST_RELEASE?variedRestCoursePractice('harry',locale).blocks:registeredPractice('express_relax_harry').instructions[locale])
  assert.notEqual(before.variant,spec.fields.find(f=>f.id==='neutral_anchor').options[variant].value)
  assert.deepEqual(expressPracticeView({coachId:'harry',version:1,variant},locale),before,'historical label/body is untouched')
  for(const broken of [
   {snapshot:{...snapshot,releaseId:releaseId===ACTIVE_EXPRESS_SCENARIO_RELEASE?PREVIOUS_EXPRESS_SCENARIO_RELEASE:ACTIVE_EXPRESS_SCENARIO_RELEASE}},
   {spec:{...spec,releaseId:'unknown-edition'},snapshot:{...snapshot,releaseId:'unknown-edition'}},
   {spec:{...spec,version:'unknown-version'},snapshot:{...snapshot,version:'unknown-version'}},
   {spec:{...spec,protocolSessionId:'other-method'}},
   {snapshot:{...snapshot,protocolSessionId:'other-method'}},
   {spec:{...spec,compactExpress:false}},
   {snapshot:{...snapshot,rows:rows.filter(row=>row.fieldId!=='practice_permission')}},
   {resolveResource:id=>({...registeredPractice(id),instructions:{}})},
  ])assert.equal(resolveExpressLiveSelection({...input,spec,snapshot,...broken}),null)
 }
})

test('historical Harry variant labels cannot be silently converted into current live permission',()=>{
 for(const locale of ['en','ru']){
  const input=fixture('harry',locale,0,1)
  const oldLabels=[0,1,2].map(variant=>expressPracticeView({coachId:'harry',version:1,variant},locale).variant)
  const fields=input.spec.fields.map(field=>field.id==='neutral_anchor'?{...field,options:field.options.map((option,i)=>({...option,value:oldLabels[i]}))}:field)
  const spec={...input.spec,fields},snapshot={...input.snapshot,rows:input.snapshot.rows.map(row=>row.fieldId==='neutral_anchor'?{...row,value:oldLabels[0]}:row)}
  assert.equal(resolveExpressLiveSelection({...input,spec,snapshot}),null,'a legacy choice must not select a different current method by index')
  assert.deepEqual(oldLabels,locale==='en'?['Holiday','Free day','Friendly company']:['Каникулы','Свободный день','Дружеская компания'])
 }
})


test('Harry live gate accepts only actual separately completed readiness and practice permission',()=>{
 for(const locale of ['en','ru'])for(const releaseId of [ACTIVE_EXPRESS_SCENARIO_RELEASE,DEEP_REST_RELEASE,PREVIOUS_EXPRESS_SCENARIO_RELEASE]){
  const spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:'harry',compactExpress:true,scenarioReleaseId:releaseId})
  const capture=createNativeRehearsalCapture('actual-harry',spec)
  const gate=createExpressLivePracticeGate({spec,capture,memory})
  const timing={elapsedSeconds:90,remainingSeconds:210}
  let at=0
  for(let turn=0;turn<10&&!capture.canPractice();turn++){
   const field=spec.fields.find(f=>f.id===(capture.checkpointCursor()||'start_permission'))
   assert.ok(field)
   capture.observe({outputTranscription:{text:field.question},turnComplete:true},++at)
   assert.equal(gate(timing),null,'a question or an incomplete checkpoint never starts practice')
   capture.observe({inputTranscription:{text:field.options[0].answers[0]},turnComplete:true},++at)
  }
  assert.equal(capture.canPractice(),true)
  const cue=gate(timing)
  assert.match(cue.realtimeInput.text,/APPLICATION VERIFIED PRACTICE START/)
  for(const step of releaseId===VARIED_REST_RELEASE?variedRestCoursePractice('harry',locale).blocks:registeredPractice('express_relax_harry').instructions[locale])assert.ok(cue.realtimeInput.text.includes(step))
  assert.equal(gate({elapsedSeconds:90,remainingSeconds:90}),null,'existing minimum and closing reserve remain protected')
 }
})


test('controlled live selection uses the seven new authored techniques and never an old Daybook anchor or late start',()=>{
 for(const coachId of VARIED_REST_COURSE_IDS)for(const locale of ['ru','en'])for(let variant=0;variant<3;variant++){
  const input=fixture(coachId,locale,variant,1),spec=nativeRuntimeScenarioSpec('anti-stress','anti_stress_mini',locale,{relaxPreferences:true,personaId:coachId,compactExpress:true})
  const rows=input.snapshot.rows.filter(row=>spec.fields.some(f=>f.id===row.fieldId)).map(row=>{const field=spec.fields.find(f=>f.id===row.fieldId);return {...row,label:field.label,value:field.options[row.fieldId==='neutral_anchor'?variant:0].value}})
  const snapshot={...spec,id:'varied-rest',rows},p=variedRestCoursePractice(coachId,locale)
  const args={...input,spec,snapshot}
  const selected=resolveExpressLiveSelection(args)
  assert.ok(selected,coachId+' '+locale+' '+variant)
  assert.equal(selected.scenarioReleaseId,VARIED_REST_RELEASE)
  assert.deepEqual(selected.steps,p.blocks)
  assert.match(makeExpressLiveCue(selected).realtimeInput.text,/ONLY authored block 1/)
  assert.equal(resolveExpressLiveSelection({...args,elapsedSeconds:126,remainingSeconds:174}),null)
  assert.equal(resolveExpressLiveSelection({...args,snapshot:{...snapshot,releaseId:DEEP_REST_RELEASE}}),null)
  assert.equal(resolveExpressLiveSelection({...args,memory:{complete:true,discomfortPracticeIds:[selected.practiceId]}}),null)
  const altered=spec.fields.map(f=>f.id==='practice_permission'?{...f,question:'Unknown invitation?'}:f)
  assert.equal(resolveExpressLiveSelection({...args,spec:{...spec,fields:altered}}),null)
 }
})
