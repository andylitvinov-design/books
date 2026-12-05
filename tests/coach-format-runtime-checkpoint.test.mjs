import './coach-format-journal.test.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {coachFormatDraftTemplates} from '../lib/coaching/coach-format-draft-templates.mjs'
import {createCoachFormatCheckpoint,readCoachFormatCheckpoint,advanceCoachFormatCheckpoint,coachFormatCheckpointView,coachFormatResumePlan,persistCoachFormatCheckpointStep} from '../lib/coaching/coach-format-runtime-checkpoint.mjs'

const bind=(t,locale)=>({accountId:'owner',courseRunId:'run',protocolId:'attempt',programId:t.programId,sessionId:t.sessionId,variant:t.variant,templateVersion:t.templateVersion,scenarioVersion:t.sourceScenarioVersion,locale,coachId:'mira'})
const event=(b,revision,id,type,fieldId,extra)=>({id,type,expectedRevision:revision,sessionId:b.protocolId,courseSessionId:b.sessionId,coachId:b.coachId,fieldId,...extra})
test('all new authored scopes recover exact acknowledged fields and never credit a course from a checkpoint',()=>{
 for(const template of coachFormatDraftTemplates())for(const locale of ['en','ru','es']){
  const b=bind(template,locale);let cp=createCoachFormatCheckpoint(b)
  const step=(id,type,extra)=>{cp=advanceCoachFormatCheckpoint(cp,b,event(b,cp.revision,id,type,'topic_consent',extra))}
  assert.equal(coachFormatCheckpointView(cp,b).next.fieldId,'topic_consent')
  step('e1','issue',{questionId:'q1'})
  step('e2','delivery',{questionId:'q1',deliveryId:'d1',final:true})
  step('e3','answer',{questionId:'q1',deliveryId:'d1',turnId:'t1',final:true,text:locale==='ru'?'Да':locale==='es'?'Sí':'Yes'})
  assert.equal(coachFormatResumePlan(cp,b).action,'recover_pending_save')
  assert.equal(coachFormatCheckpointView(cp,b).fields[0].status,'awaiting_save')
  const ack=event(b,cp.revision,'e4','save_ack','topic_consent',{questionId:'q1',receipt:'e3',durableRevision:1})
  cp=advanceCoachFormatCheckpoint(cp,b,ack)
  assert.equal(coachFormatCheckpointView(cp,b).fields[0].status,'saved')
  assert.deepEqual(advanceCoachFormatCheckpoint(cp,b,ack),cp)
  assert.deepEqual(readCoachFormatCheckpoint(JSON.parse(JSON.stringify(cp)),b),cp)
  assert.throws(()=>readCoachFormatCheckpoint({...cp,revision:9},b))
  assert.throws(()=>readCoachFormatCheckpoint(cp,{...b,courseRunId:'other'}))
  assert.throws(()=>readCoachFormatCheckpoint({...cp,events:[...cp.events.slice(0,3),{...cp.events[3],receipt:'forged'}]},b))
  assert.equal(coachFormatResumePlan(cp,b).mayStartPractice,false)
  assert.equal(coachFormatCheckpointView(cp,b).courseCompletionVerified,false)
  assert.equal(coachFormatCheckpointView(cp,b).locale,locale)
 }
})
test('checkpoint CAS confirms exact readback; a false acknowledgment does not advance the owner view',async()=>{
 const b=bind(coachFormatDraftTemplates()[0],'ru');let stored=createCoachFormatCheckpoint(b)
 const issue=event(b,0,'step1','issue','topic_consent',{questionId:'q'})
 const store={read:async()=>stored,compareAndSwap:async(scope,revision,next)=>{
  assert.equal(scope.accountId,'owner');assert.equal(revision,stored.revision);stored=next
  return {saved:true,revision:next.revision,protocolId:b.protocolId}
 }}
 assert.equal((await persistCoachFormatCheckpointStep({binding:b,expectedRevision:0,event:issue,store})).revision,1)
 assert.equal((await persistCoachFormatCheckpointStep({binding:b,expectedRevision:0,event:issue,store})).revision,1)
 const delivery=event(b,1,'step2','delivery','topic_consent',{questionId:'q',deliveryId:'d',final:true})
 await assert.rejects(persistCoachFormatCheckpointStep({binding:b,expectedRevision:1,event:delivery,store:{
  read:async()=>stored,compareAndSwap:async()=>({saved:true,revision:2,protocolId:b.protocolId})
 }}),/READBACK_CONFLICT/)
 assert.equal(stored.revision,1)
})
