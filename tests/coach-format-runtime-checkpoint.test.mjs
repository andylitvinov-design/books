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


test('all registered draft scopes expose field-bound repair, once, from the exact replay',async()=>{
 const {coachFormatCheckpointDirectorCommand}=await import('../lib/coaching/coach-format-runtime-checkpoint.mjs')
 const {validateCoachProtocolFieldAnswer}=await import('../lib/coaching/coach-protocol-validation-gate.mjs')
 for(const template of coachFormatDraftTemplates())for(const locale of ['ru','en','es']){
  const b=bind(template,locale);let cp=createCoachFormatCheckpoint(b);let n=0
  const unknown={ru:'не знаю',en:'not sure',es:'no sé'}[locale]
  for(const field of template.fields){
   const definition={id:field.id,kind:field.kind,min:field.min,max:field.max,options:field.choices}
   assert.equal(validateCoachProtocolFieldAnswer(definition,unknown,{recognitionUncertain:true}).reason,'recognition')
   if(field.kind==='rating')assert.equal(validateCoachProtocolFieldAnswer(definition,String(field.max+1)).status,'repair')
   if(field.kind==='choice')assert.equal(validateCoachProtocolFieldAnswer(definition,'invalid_option').status,'repair')
  }
  const step=(type,extra)=>{cp=advanceCoachFormatCheckpoint(cp,b,event(b,cp.revision,'r'+(++n),type,'topic_consent',extra))}
  const first=template.fields.find(f=>f.id==='topic_consent')
  step('issue',{questionId:'rq1'});step('delivery',{questionId:'rq1',deliveryId:'rd1',final:true})
  step('answer',{questionId:'rq1',deliveryId:'rd1',turnId:'rt1',final:true,text:unknown,recognitionUncertain:true})
  const cmd=coachFormatCheckpointDirectorCommand(cp,b)
  assert.equal(cmd.fieldId,first.id);assert.equal(cmd.action,'clarify');assert.equal(cmd.reason,'recognition');assert.equal(cmd.revision,cp.revision)
  assert.ok(cmd.guidance.includes(first.question[locale]));assert.ok(cmd.guidance.length<=620);assert.ok(!cmd.guidance.includes(unknown))
  assert.equal(coachFormatCheckpointView(cp,b).next.fieldId,first.id)
  assert.equal(Object.hasOwn(coachFormatCheckpointView(cp,b).next,'repair'),false)
  assert.doesNotMatch(JSON.stringify(coachFormatCheckpointView(cp,b)),/FIELD_REPAIR|guidance/)
  assert.equal(coachFormatCheckpointView(cp,b).fields[0].status,'needs_confirmation')
  step('issue',{questionId:'rq2'});step('delivery',{questionId:'rq2',deliveryId:'rd2',final:true})
  step('answer',{questionId:'rq2',deliveryId:'rd2',turnId:'rt2',final:true,text:unknown})
  assert.equal(coachFormatCheckpointDirectorCommand(cp,b).action,'leave_open')
  assert.equal(coachFormatResumePlan(cp,b).action,'leave_field_open')
  assert.equal(coachFormatCheckpointView(cp,b).fields[0].status,'needs_confirmation')
  assert.equal(coachFormatResumePlan(cp,b).mayStartPractice,false)
 }
})
