import test from 'node:test'
import assert from 'node:assert/strict'
import {createClarityResumeProgress,validateClarityResumeProgress,clarityResumeProgressMessage} from '../lib/coaching/clarity-resume-progress.mjs'
import {coachDraftClarityProgress} from '../lib/personal-coaching/protocol-draft.mjs'
import {coachCourseProtocolSchema,coachCourseProtocolRows,deriveClarityRelayReview} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {clarityPlaybackRelease} from '../lib/coaching/clarity-dialogue-scope.mjs'
import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
import {createClarityRun,advanceClarityRun} from '../lib/coaching/clarity-course-runs.mjs'
import {clarityRelayRecoveryProof} from '../lib/coaching/clarity-relay-entry.mjs'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
function fixture(day=1,locale='en'){
 const courseSessionId='clarity_day_'+day,release=clarityPlaybackRelease(courseSessionId,undefined)
 const scope={courseSessionId,dialogueRelease:release.id},pin={scenarioVersion:release.scenarioVersion,dialogueRelease:release.id}
 const rows=coachCourseProtocolRows(courseSessionId,[],null,locale,pin)
 return {scope,pin,rows}
}

test('all three Express sessions project filled, skipped, partial and remaining fields without private content',()=>{
 for(const day of [1,2,3]){
  const {scope,rows}=fixture(day)
  rows[0]={...rows[0],status:'confirmed',quote:'PRIVATE_SENTINEL_ANSWER',question:'PRIVATE_SENTINEL_QUESTION'}
  rows[1]={...rows[1],status:'skipped_by_client'}
  rows[2]={...rows[2],status:'needs_confirmation',quote:'PRIVATE_SENTINEL_PARTIAL'}
  const progress=createClarityResumeProgress({...scope,rows,pendingFieldId:rows[2].id})
  assert.deepEqual(progress.fields.slice(0,3).map(field=>field.state),['filled','skipped','partial'])
  assert.equal(progress.pendingFieldId,rows[2].id)
  assert.equal(progress.fields.length,rows.length)
  assert.ok(progress.fields.slice(3).every(field=>field.state==='unfilled'))
  const message=clarityResumeProgressMessage(progress,scope)
  assert.equal(message.clientContent.turnComplete,false)
  const serialized=JSON.stringify(message)
  assert.doesNotMatch(serialized,/PRIVATE_SENTINEL/)
  assert.match(serialized,/Do not repeat filled or skipped/)
  assert.match(serialized,/consent marks are historical only/)
  assert.match(serialized,/Do not reconstruct, summarize or pretend/)
 }
})

test('private draft projection uses validated same-run review and pending question, retaining no historical speech',()=>{
 for(const day of [1,2,3])for(const locale of ['en','ru','es']){
  const {scope,pin}=fixture(day,locale)
  const fields=coachCourseProtocolSchema(scope.courseSessionId,locale,pin).checkpoints
  const [first,next]=fields
  const quote=({en:'I would like a calmer work schedule.',ru:'Мне нужен более спокойный рабочий график.',es:'Quiero un horario laboral más tranquilo.'})[locale]
  const turn=(role,content)=>({role,content,coachId:'mira',visitId:id(10),...(role==='assistant'?{authorPersonaId:'mira'}:{})})
  const turns=[turn('assistant',first.question),turn('user',quote),turn('assistant',checkpointConfirmation(first.question,quote,locale)),
   turn('user',({en:'Yes',ru:'Да',es:'Sí'})[locale]),turn('assistant',next.question)]
  const protocol={id:id(day),...scope,courseScenarioVersion:pin.scenarioVersion,personaId:'mira',locale,turns}
  const draft={courseSessionId:scope.courseSessionId,protocol,
   draftCourseReview:deriveClarityRelayReview(scope.courseSessionId,turns,-1,scope.dialogueRelease)}
  const binding={day,protocolId:protocol.id,dialogueRelease:scope.dialogueRelease,relayVisits:[{visitId:id(10),coachId:'mira',observedAt:1000}]}
  const before=JSON.stringify(draft)
  const progress=coachDraftClarityProgress(draft,{binding,now:2000})
  assert.equal(progress.fields[0].state,'filled')
  assert.equal(progress.pendingFieldId,next.id)
  assert.ok(!JSON.stringify(progress).includes(quote))
  assert.ok(!JSON.stringify(progress).includes(first.question))
  assert.ok(!JSON.stringify(progress).includes(next.question))
  assert.equal(JSON.stringify(draft),before)
  for(const change of [{protocolId:id(99)},{day:day===1?2:1},{relayVisits:[{visitId:id(10),coachId:'max'}]}])
   assert.equal(coachDraftClarityProgress(draft,{binding:{...binding,...change},now:2000}),null)
  const restarted=coachDraftClarityProgress({...draft,traversal:{startTurnIndex:turns.length}},{binding,now:2000})
  assert.ok(restarted.fields.every(field=>field.state==='unfilled'))
  assert.equal(restarted.pendingFieldId,null)
 }
})

test('provider boundary rejects richer objects, foreign schemas and tampered completion identifiers',()=>{
 const {scope,rows}=fixture(),progress=createClarityResumeProgress({...scope,rows,pendingFieldId:rows[0].id})
 assert.deepEqual(validateClarityResumeProgress(progress,scope),progress)
 const alterations=[
  value=>({...value,quote:'PRIVATE_SENTINEL'}),
  value=>({...value,courseSessionId:'clarity_day_2'}),
  value=>({...value,dialogueRelease:'unknown-release'}),
  value=>({...value,fields:value.fields.slice(1)}),
  value=>({...value,pendingFieldId:'unknown'}),
  value=>({...value,fields:value.fields.map((field,index)=>index?field:{...field,quote:'PRIVATE_SENTINEL'})}),
  value=>({...value,fields:value.fields.map((field,index)=>index?field:{...field,id:'unknown'})}),
  value=>({...value,fields:value.fields.map((field,index)=>index?field:{...field,stageId:'unknown'})}),
  value=>({...value,fields:value.fields.map((field,index)=>index?field:{...field,state:'anything'})}),
  value=>({...value,fields:value.fields.map((field,index)=>index?field:{...field,state:'filled'})}),
 ]
 for(const alter of alterations){
  const value=alter(structuredClone(progress))
  assert.equal(validateClarityResumeProgress(value,scope),null)
  assert.equal(clarityResumeProgressMessage(value,scope),null)
 }
 assert.equal(createClarityResumeProgress({...scope,rows:[...rows,rows[0]]}),null)
 assert.equal(createClarityResumeProgress({...scope,rows:rows.slice(1)}),null)
 const done=createClarityResumeProgress({...scope,rows:rows.map(row=>({...row,status:'confirmed'})),pendingFieldId:rows[0].id})
 assert.equal(done.pendingFieldId,null)
 assert.match(JSON.stringify(clarityResumeProgressMessage(done,scope)),/no eligible fields remain/)
})

test('S00 proof binds structural progress to owner, run, coach and latest handoff; restart discards progress',async()=>{
 const {scope,rows}=fixture(),protocolId=id(1),segmentId=id(8),connectionId=id(9)
 let run=createClarityRun({id:id(5),ordinal:1,access:'free',protocolIds:[protocolId,id(2),id(3)],createdAt:1000,dialogueRelease:scope.dialogueRelease})
 run=advanceClarityRun(run,{type:'begin',atMs:1000,expectedRevision:0,courseRunId:run.id,day:1,protocolId,segmentId,connectionId,coachId:'mira',
  consent:{kind:'explicit_client_session_consent',decision:'start',protocolId,connectionId,coachId:'mira',atMs:1000,turnId:'start:1'}})
 let progress=createClarityResumeProgress({...scope,rows,pendingFieldId:rows[0].id})
 let restartAfterVisitId=null
 const input={runId:run.id,day:1,personaId:'max',dialogueRelease:scope.dialogueRelease,confirmed:true}
 const context={actor:{id:id(100),claims:{session_id:'session-1'}},key:Buffer.alloc(32,8),now:2000,
  readRun:async()=>run,readHandoff:async(requested,coach,selectedRun)=>{
   assert.equal(requested,protocolId);assert.equal(coach,'max');assert.equal(selectedRun.id,run.id)
   return {request:'verified-decision',restartAfterVisitId,progress}
  }}
 const prepared=await clarityRelayRecoveryProof(input,context)
 const verifiedInput={...input,recoveryProof:prepared.recoveryProof}
 assert.deepEqual((await clarityRelayRecoveryProof(verifiedInput,{...context,verify:true})).progress,progress)
 progress={...progress,fields:progress.fields.map((field,index)=>index===1?{...field,state:'filled'}:field)}
 await assert.rejects(clarityRelayRecoveryProof(verifiedInput,{...context,verify:true}),/CLARITY_RELAY_ENTRY_INVALID/)
 await assert.rejects(clarityRelayRecoveryProof(verifiedInput,{...context,actor:{id:id(101),claims:{session_id:'session-1'}},verify:true}),/CLARITY_RELAY_ENTRY_INVALID/)
 restartAfterVisitId=segmentId
 const restarted=await clarityRelayRecoveryProof(input,context)
 const decision=await clarityRelayRecoveryProof({...input,recoveryProof:restarted.recoveryProof},{...context,verify:true})
 assert.equal(decision.restartOpening,true)
 assert.equal(decision.progress,undefined)
})
