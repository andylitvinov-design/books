import test from 'node:test'
import assert from 'node:assert/strict'
import {ACQUAINTANCE_FIELDS,ACQUAINTANCE_QUESTIONS,ACQUAINTANCE_STAGES,acquaintanceClock,acquaintanceContinuation,acquaintanceScenario,acquaintanceInstruction,applyReviewedAcquaintance,projectAcquaintanceProfile,createAcquaintanceSessionProtocol,advanceAcquaintanceProtocolStage,issueAcquaintanceProtocolQuestion,checkAcquaintanceProtocolAnswer,markAcquaintanceProtocolReview} from '../lib/coaching/coach-acquaintance.mjs'

const review=(overrides={})=>({expectedRevision:0,protocolId:'protocol-1',recordedAt:'2026-11-28T12:00:00Z',shareApproved:true,changes:[{field:'support_preferences',status:'confirmed',value:'Please ask one question at a time',quote:'Please ask one question at a time',turnId:'turn-1'}],...overrides})
test('separate six-stage acquaintance, localized, three minutes hard limit',()=>{
 for(const l of ['en','ru','es']){
  const s=acquaintanceScenario(l)
  assert.equal(s.id,'acquaintance');assert.equal(s.targetSeconds,180);assert.equal(s.stages.length,6)
  assert.equal(s.stages[0].start,0);assert.equal(s.stages.at(-1).end,180)
  assert.equal(s.stages.every((x,i)=>x.title&&x.question&&(!i||x.start===s.stages[i-1].end)),true)
  assert.match(acquaintanceInstruction(l),/One question at a time/)
  assert.match(acquaintanceInstruction(l),/separate/i)
 }
 assert.equal(new Set(ACQUAINTANCE_FIELDS).size,ACQUAINTANCE_FIELDS.length)
})
test('only explicit sharing and exact reviewed evidence update the singleton',()=>{
 assert.throws(()=>applyReviewedAcquaintance(null,review({shareApproved:false})),/CONSENT_REQUIRED/)
 assert.throws(()=>applyReviewedAcquaintance(null,review({changes:[{...review().changes[0],quote:'different words'}]})),/INVALID/)
 assert.throws(()=>applyReviewedAcquaintance(null,review({changes:[{...review().changes[0],status:'candidate'}]})),/INVALID/)
 assert.throws(()=>applyReviewedAcquaintance(null,review({changes:[{...review().changes[0],field:'diagnosis'}]})),/INVALID/)
 const p=applyReviewedAcquaintance(null,review())
 assert.equal(p.revision,1);assert.equal(p.fields.support_preferences.value,review().changes[0].value)
 assert.deepEqual(projectAcquaintanceProfile(p),[])
 assert.deepEqual(projectAcquaintanceProfile(p,{shareApproved:true,allowedFields:['priorities']}),[])
 const result=projectAcquaintanceProfile(p,{shareApproved:true,allowedFields:['support_preferences']})
 assert.equal(result.length,1);assert.equal(result[0].historical,true)
 assert.equal('quote' in result[0],false);assert.equal('source' in result[0],true);assert.equal('turnId' in result[0],false)
})
test('cross-coach correction merges without erasing other fields or accepting stale writes',()=>{
 const initial=applyReviewedAcquaintance(null,review())
 const change={field:'priorities',status:'confirmed',value:'Finding time for family',quote:'Finding time for family',turnId:'turn-2'}
 const updated=applyReviewedAcquaintance(initial,review({expectedRevision:1,protocolId:'protocol-2',recordedAt:'2026-11-29T12:00:00Z',changes:[change]}))
 assert.equal(updated.revision,2);assert.deepEqual(updated.fields.support_preferences,initial.fields.support_preferences)
 assert.throws(()=>applyReviewedAcquaintance(updated,review()),/REVISION_CONFLICT/)
 const cleared=applyReviewedAcquaintance(updated,review({expectedRevision:2,protocolId:'protocol-3',recordedAt:'2026-11-30T12:00:00Z',changes:[{...review().changes[0],status:'cleared',value:'',quote:'Please forget that preference',turnId:'turn-3'}]}))
 assert.equal(cleared.fields.support_preferences.value,null)
 assert.deepEqual(projectAcquaintanceProfile(cleared,{shareApproved:true,allowedFields:['support_preferences']}),[])
 assert.throws(()=>applyReviewedAcquaintance(cleared,review({expectedRevision:3})),/STALE_EVIDENCE/)
})

test('20 stable localized questions and hard time boundaries',()=>{
 assert.equal(ACQUAINTANCE_QUESTIONS.length,20)
 assert.equal(new Set(ACQUAINTANCE_QUESTIONS.map(q=>q.id)).size,20)
 for(const l of ['en','ru','es'])assert.equal(acquaintanceScenario(l).questions.every(q=>q.question.endsWith('?')),true)
 assert.equal(acquaintanceClock(1000,145999).mayAsk,true)
 assert.equal(acquaintanceClock(1000,146000).mayAsk,false)
 assert.equal(acquaintanceClock(1000,180999).mayTransport,true)
 assert.equal(acquaintanceClock(1000,181000).mayTransport,false)
 assert.equal(acquaintanceClock(1000,500000).remainingMs,0)
})
test('continuation uses known and eligible unknown fields only, never equates unavailable with empty',()=>{
 const view={profileReady:true,shareApproved:true,allowedFields:ACQUAINTANCE_FIELDS,locale:'ru',mayAsk:true,
 coverage:{preferred_name:'confirmed',life_context:'confirmed',priorities:'unknown',values:'skipped',boundaries:'hidden',resources:'cleared',aspirations:'stale',current_feelings:'candidate'}}
 assert.deepEqual(acquaintanceContinuation(view).known,['preferred_name','life_context'])
 assert.deepEqual(acquaintanceContinuation(view).unknown,['priorities','aspirations'])
 assert.equal(acquaintanceContinuation(view).next.field,'priorities')
 assert.equal(acquaintanceContinuation({...view,preferredFields:['aspirations']}).next.field,'aspirations')
 assert.equal(acquaintanceContinuation({...view,mayAsk:false}).next,null)
 assert.equal(acquaintanceContinuation({...view,allowedFields:['preferred_name']}).next,null)
 assert.deepEqual(acquaintanceContinuation({...view,shareApproved:false}),{status:'unavailable',known:[],unknown:[],next:null})
})

test('each encounter owns its six-stage session protocol and question checkpoints',()=>{
 const p=createAcquaintanceSessionProtocol({protocolId:'encounter-1',startedAt:1000,locale:'en'})
 assert.equal(p.protocolId,'encounter-1')
 assert.equal(p.stages.length,6)
 assert.equal(p.activeStageId,'contact')
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q01',assistantTurnId:'assistant-1',issuedAt:1000})
 assert.equal(issued.currentQuestion.questionId,'Q01')
 assert.equal(issued.currentQuestion.status,'awaiting_answer')
 assert.throws(()=>issueAcquaintanceProtocolQuestion(issued,{questionId:'Q02',assistantTurnId:'assistant-2',issuedAt:5000}),/ANSWER_PENDING/)
})
test('a clear answer requires exact evidence, stays provisional until client review, then becomes confirmed',()=>{
 const p=createAcquaintanceSessionProtocol({protocolId:'encounter-2',startedAt:1000,locale:'en'})
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q01',assistantTurnId:'assistant-1',issuedAt:1000})
 const checked=checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q01',field:'preferred_name',answer:'Please call me Andy from now on.',check:{questionId:'Q01',field:'preferred_name',status:'matched',confidence:'high',evidenceQuote:'Andy',normalizedValue:'Andy'},at:4000})
 assert.equal(checked.answers[0].status,'needs_review')
 assert.equal(checked.answers[0].evidenceQuote,'Andy')
 assert.equal(checked.currentQuestion,null)
 const reviewed=markAcquaintanceProtocolReview(checked,{confirmedTurnIds:['client-1']})
 assert.equal(reviewed.answers[0].status,'confirmed_by_client')
 assert.equal(reviewed.stages[0].status,'reviewed')
})
test('mismatch and partial answers keep the same question open for one clarification only',()=>{
 const p=createAcquaintanceSessionProtocol({protocolId:'encounter-3',startedAt:1000,locale:'en'})
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q07',assistantTurnId:'assistant-1',issuedAt:50000})
 const first=checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q07',field:'priorities',answer:'Maybe, I am not sure yet.',check:{questionId:'Q07',field:'priorities',status:'ambiguous',confidence:'low',evidenceQuote:'',normalizedValue:'',clarificationQuestion:'Could you say a little more about what feels important?'},
  at:55000})
 assert.equal(first.currentQuestion.status,'needs_clarification')
 assert.equal(first.currentQuestion.questionId,'Q07')
 const second=checkAcquaintanceProtocolAnswer(first,{turnId:'client-2',questionId:'Q07',field:'priorities',answer:'I still cannot say.',check:{questionId:'Q07',field:'priorities',status:'ambiguous',confidence:'low',evidenceQuote:'',normalizedValue:'',clarificationQuestion:'Could you say a little more?'},
  at:60000})
 assert.equal(second.answers.at(-1).status,'unresolved')
 assert.equal(second.currentQuestion.status,'unresolved')
 assert.equal(second.answers.filter(x=>x.status==='needs_review').length,0)
})
test('mismatched question ID or unsupported answer quote can never be recorded as verified',()=>{
 const p=createAcquaintanceSessionProtocol({protocolId:'encounter-4',startedAt:1000,locale:'en'})
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q07',assistantTurnId:'assistant-1',issuedAt:50000})
 assert.throws(()=>checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q08',field:'self_description',answer:'Family matters',check:{questionId:'Q08',field:'self_description',status:'matched',confidence:'high',evidenceQuote:'Family matters',normalizedValue:'Family matters'},at:51000}),/QUESTION_MISMATCH/)
 assert.throws(()=>checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q07',field:'priorities',answer:'Family matters',check:{questionId:'Q07',field:'priorities',status:'matched',confidence:'high',evidenceQuote:'My career',normalizedValue:'My career'},at:51000}),/EVIDENCE_INVALID/)
})
test('stages advance on the server clock and stage six never issues a question',()=>{
 const p=createAcquaintanceSessionProtocol({protocolId:'encounter-5',startedAt:1000,locale:'ru'})
 const second=advanceAcquaintanceProtocolStage(p,27000)
 assert.equal(second.activeStageId,'continuity')
 assert.equal(second.stages[0].status,'completed')
 const sixth=advanceAcquaintanceProtocolStage(second,146000)
 assert.equal(sixth.activeStageId,'review')
 assert.throws(()=>issueAcquaintanceProtocolQuestion(sixth,{questionId:'Q20',assistantTurnId:'assistant-6',issuedAt:146000}),/COACH_ACQUAINTANCE_INVALID/)
})
test('unselected verified answers remain session-only, not in the shared profile',()=>{
 const p=createAcquaintanceSessionProtocol({protocolId:'encounter-6',startedAt:1000,locale:'en'})
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q07',assistantTurnId:'assistant-1',issuedAt:50000})
 const checked=checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q07',field:'priorities',answer:'I want more time with my family',check:{questionId:'Q07',field:'priorities',status:'matched',confidence:'high',evidenceQuote:'I want more time with my family',normalizedValue:'I want more time with my family'},at:55000})
 const reviewed=markAcquaintanceProtocolReview(checked,{notSharedTurnIds:['client-1']})
 assert.equal(reviewed.answers[0].status,'not_shared_by_client')
 assert.equal(projectAcquaintanceProfile(null,{shareApproved:true,allowedFields:['priorities']}).length,0)
})
