import test from 'node:test'
import './coach-attuned-memory.test.mjs'
import './coach-acquaintance-greeting-recap.test.mjs'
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
test('a directly submitted answer keeps the complete original words and awaits client review without a model score',()=>{
 const session=createAcquaintanceSessionProtocol({protocolId:'direct-introduction',startedAt:1000,locale:'en'})
 const issued=issueAcquaintanceProtocolQuestion(session,{questionId:'Q01',assistantTurnId:'first',issuedAt:1000})
 const answer='Call me Taylor',check={questionId:'Q01',field:'preferred_name',status:'self_reported',confidence:'unknown',evidenceQuote:answer,normalizedValue:'Taylor'}
 const turn={turnId:'reply-1',questionId:'Q01',field:'preferred_name',answer,check,at:3000}
 const row=checkAcquaintanceProtocolAnswer(issued,turn).answers[0]
 assert.deepEqual([row.status,row.checkStatus,row.confidence,row.evidenceQuote,row.normalizedValue],['needs_review','self_reported','unknown',answer,'Taylor'])
 const isolated=checkAcquaintanceProtocolAnswer(issued,{...turn,reportedQuote:'Taylor',check:{...check,evidenceQuote:'Taylor'}}).answers[0]
 assert.equal(isolated.answer,answer)
 assert.equal(isolated.evidenceQuote,'Taylor')
 assert.throws(()=>checkAcquaintanceProtocolAnswer(issued,{...turn,reportedQuote:'Other',
  check:{...check,evidenceQuote:'Other',normalizedValue:'Other'}}),/EVIDENCE_INVALID/)
 for(const altered of [{evidenceQuote:'Taylor'},{normalizedValue:'Other'},{confidence:'high'}]){
  assert.throws(()=>checkAcquaintanceProtocolAnswer(issued,{...turn,check:{...check,...altered}}),/EVIDENCE_INVALID/)
 }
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
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q07',assistantTurnId:'assistant-1',issuedAt:57000})
 const first=checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q07',field:'priorities',answer:'Maybe, I am not sure yet.',check:{questionId:'Q07',field:'priorities',status:'ambiguous',confidence:'low',evidenceQuote:'',normalizedValue:'',clarificationQuestion:'Could you say a little more about what feels important?'},
  at:59000})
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
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q07',assistantTurnId:'assistant-1',issuedAt:57000})
 assert.throws(()=>checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q08',field:'self_description',answer:'Family matters',check:{questionId:'Q08',field:'self_description',status:'matched',confidence:'high',evidenceQuote:'Family matters',normalizedValue:'Family matters'},at:58000}),/QUESTION_MISMATCH/)
 assert.throws(()=>checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q07',field:'priorities',answer:'Family matters',check:{questionId:'Q07',field:'priorities',status:'matched',confidence:'high',evidenceQuote:'My career',normalizedValue:'My career'},at:58000}),/EVIDENCE_INVALID/)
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
 const issued=issueAcquaintanceProtocolQuestion(p,{questionId:'Q07',assistantTurnId:'assistant-1',issuedAt:57000})
 const checked=checkAcquaintanceProtocolAnswer(issued,{turnId:'client-1',questionId:'Q07',field:'priorities',answer:'I want more time with my family',check:{questionId:'Q07',field:'priorities',status:'matched',confidence:'high',evidenceQuote:'I want more time with my family',normalizedValue:'I want more time with my family'},at:59000})
 const reviewed=markAcquaintanceProtocolReview(checked,{notSharedTurnIds:['client-1']})
 assert.equal(reviewed.answers[0].status,'not_shared_by_client')
 assert.equal(projectAcquaintanceProfile(null,{shareApproved:true,allowedFields:['priorities']}).length,0)
})

test('new encounters follow the owner script while resumed v4 encounters keep their original clock',()=>{
 const current=createAcquaintanceSessionProtocol({protocolId:'new-session',startedAt:1000})
 assert.deepEqual(acquaintanceScenario('en').stages.map(s=>s.start),[0,25,45,75,105,145])
 const {scenarioVersion,...legacy}=current
 assert.equal(scenarioVersion,'hh-coach-acquaintance-v5')
 assert.equal(advanceAcquaintanceProtocolStage(legacy,51000).activeStageId,'priorities')
 assert.equal(advanceAcquaintanceProtocolStage(current,51000).activeStageId,'priorities')
 assert.equal(advanceAcquaintanceProtocolStage({...current,scenarioVersion:'hh-coach-acquaintance-v4'},51000).activeStageId,'continuity')
})

test('compact encrypted-envelope payload round-trips retained histories and reads existing plain subrecords',async()=>{
 const {packAcquaintanceRecord,unpackAcquaintanceRecord}=await import('../lib/app/my-coach-acquaintance-codec.mjs')
 const small={schema:'hh-acquaintance-store-v1',encounter:null}
 assert.deepEqual(unpackAcquaintanceRecord(small),small)
 const record={...small,fields:Array.from({length:70},(_,i)=>({id:i,value:'synthetic sample '.repeat(100)}))}
 const packed=packAcquaintanceRecord(record)
 assert.ok(packed.encoding);assert.equal(typeof packed.data,'string')
 assert.deepEqual(unpackAcquaintanceRecord(packed),record)
 assert.throws(()=>unpackAcquaintanceRecord({...packed,data:'bad'}))
 assert.throws(()=>packAcquaintanceRecord({...small,tooLarge:'x'.repeat(524289)}))
})

test('field correction history is bounded, traces owner and encounter revisions, and is purged when cleared',()=>{
 let profile=null
 for(let n=1;n<=7;n++){
  const value='Private revision '+n
  profile=applyReviewedAcquaintance(profile,review({expectedRevision:n-1,sourceKind:n%2?'owner_edit':'client_reviewed_encounter',
   protocolId:'shared',encounterId:n%2?null:'session-'+n,coachId:n%2?null:'max',consentRevision:2,
   changes:[{field:'support_preferences',status:'confirmed',value,quote:value,turnId:'turn-'+n}]}))
 }
 const current=profile.fields.support_preferences
 assert.equal(current.revision,7)
 assert.deepEqual(current.history.map(x=>x.revision),[6,5,4,3])
 assert.deepEqual(current.history.slice(0,2).map(x=>[x.sourceKind,x.coachId,x.encounterId]),[
  ['client_reviewed_encounter','max','session-6'],['owner_edit',null,null]])
 assert.ok(!JSON.stringify(current.history).includes('Private revision'))
 assert.throws(()=>applyReviewedAcquaintance(profile,review({expectedRevision:6})),/REVISION_CONFLICT/)
 const cleared=applyReviewedAcquaintance(profile,review({expectedRevision:7,changes:[{field:'support_preferences',
  status:'cleared',value:'',quote:'owner_removed_field',turnId:'removed'}]}))
 assert.deepEqual(cleared.fields.support_preferences.history,[])
 assert.ok(!JSON.stringify(cleared).includes('Private revision'))
})

test('v5 sessions persist exact question variants and keep review at 145 seconds', async()=>{
 const {ACQUAINTANCE_V5_SCENARIO_VERSION:scenarioVersion}=await import('../lib/coaching/acquaintance-v5-scenario.mjs')
 const scenario=acquaintanceScenario('es',scenarioVersion)
 assert.equal(scenario.questions.length,66)
 const protocol=createAcquaintanceSessionProtocol({protocolId:'v5-protocol',startedAt:1000,locale:'es',scenarioVersion})
 assert.deepEqual(protocol.stages.map(stage=>stage.id),['S01','S02','S03','S04','S05','S06'])
 const issued=issueAcquaintanceProtocolQuestion(protocol,{questionId:'Q01.3',assistantTurnId:'question-1',issuedAt:1100})
 assert.equal(issued.currentQuestion.questionId,'Q01.3')
 assert.equal(issued.currentQuestion.field,'preferred_name')
 assert.throws(()=>issueAcquaintanceProtocolQuestion(protocol,{questionId:'Q01',assistantTurnId:'question-1',issuedAt:1100}))
 assert.throws(()=>issueAcquaintanceProtocolQuestion(protocol,{questionId:'Q22.2',assistantTurnId:'question-2',issuedAt:146000,continueAcrossStages:true}))
 assert.equal(markAcquaintanceProtocolReview(issued).activeStageId,'S06')
})

test('v5 coverage keeps partial legacy topics eligible and skips confirmed or withheld topics',async()=>{
 const {acquaintanceV5Coverage,acquaintanceV5Questions}=await import('../lib/coaching/acquaintance-v5-coverage.mjs')
 const profile={fields:{preferred_name:{status:'confirmed'},address_style:{status:'confirmed'},occupation:{status:'cleared'}}}
 const coverage=acquaintanceV5Coverage({profile,skipped:['life_stage']})
 const status=Object.fromEntries(coverage.map(row=>[row.id,row.status]))
 assert.equal(status.T01,'confirmed')
 assert.equal(status.T03,'partial')
 assert.equal(status.T04,'private')
 assert.equal(status.T07,'skipped')
 const questions=acquaintanceV5Questions({locale:'ru',coverage,issued:['Q02.1'],variant:2})
 assert.equal(questions[0].id,'Q03.3')
 assert.equal(new Set(questions.map(q=>q.topicId)).size,questions.length)
 assert.ok(questions.every(q=>!['T01','T02','T04','T07'].includes(q.topicId)))
 const restarted=acquaintanceV5Coverage({profile,reuseProfile:false})
 assert.equal(restarted[0].status,'unknown')
 assert.equal(restarted[3].status,'private')
})

test('standalone volunteered evidence belongs to one observed human turn and topic',async()=>{
 const {recordVolunteeredAcquaintanceFact}=await import('../lib/coaching/coach-acquaintance.mjs')
 const {ACQUAINTANCE_V5_SCENARIO_VERSION:scenarioVersion}=await import('../lib/coaching/acquaintance-v5-scenario.mjs')
 const protocol=createAcquaintanceSessionProtocol({protocolId:'freeform-record',startedAt:1000,scenarioVersion})
 const human={id:'human-turn',role:'user',content:'I teach music.'}
 const check={questionId:'Q04.2',field:'occupation',status:'matched',confidence:'high',evidenceQuote:'I teach music',normalizedValue:'I teach music'}
 assert.equal(recordVolunteeredAcquaintanceFact(protocol,{sourceTurn:{...human,role:'assistant'},check,at:3000}),null)
 assert.equal(recordVolunteeredAcquaintanceFact(protocol,{sourceTurn:human,check:{...check,evidenceQuote:'I teach art'},at:3000}),null)
 const result=recordVolunteeredAcquaintanceFact(protocol,{sourceTurn:human,check,at:3000})
 assert.equal(result.protocol.currentQuestion,null)
 assert.equal(result.protocol.answers[0].status,'needs_review')
 assert.equal(result.protocol.answers[0].sourceTurnId,human.id)
 assert.equal(recordVolunteeredAcquaintanceFact(result.protocol,{sourceTurn:human,check:{...check,questionId:'Q04.3'},at:3000}),null)
})

test('aged current-state answers reopen for review while stable and private topics retain their status',async()=>{
 const {acquaintanceV5Coverage,acquaintanceV5Questions}=await import('../lib/coaching/acquaintance-v5-coverage.mjs')
 const now=Date.parse('2026-11-29T18:00:00Z')
 const older='2026-11-28T18:00:00Z',recent='2026-11-28T18:00:01Z'
 const profile={fields:{
  current_feelings:{status:'confirmed',recordedAt:older},current_concerns:{status:'confirmed',recordedAt:recent},
  current_needs:{status:'cleared',recordedAt:older},priorities:{status:'confirmed',recordedAt:older},
  values:{status:'confirmed',recordedAt:older},current_challenges:{status:'confirmed',recordedAt:older},
 }}
 const coverage=acquaintanceV5Coverage({profile,now,skipped:['current_challenges']})
 const status=Object.fromEntries(coverage.map(row=>[row.field,row.status]))
 assert.deepEqual(Object.fromEntries(Object.keys(profile.fields).map(field=>[field,status[field]])),{
  current_feelings:'stale',current_concerns:'confirmed',current_needs:'private',priorities:'stale',
  values:'confirmed',current_challenges:'skipped',
 })
 const allowed=acquaintanceV5Questions({coverage,locale:'ru',issued:['Q12.3']}).map(row=>row.field)
 assert.ok(allowed.includes('current_feelings'))
 assert.ok(['priorities','current_concerns','current_needs','current_challenges','values'].every(field=>!allowed.includes(field)))
 const pending=acquaintanceV5Coverage({profile,now,protocol:{answers:[{field:'current_feelings',status:'needs_review'}]}})
 assert.equal(pending.find(row=>row.field==='current_feelings').status,'pending')
})

test('first-party review recognizes every authored v5 label and leaves a conflicting field unresolved',async()=>{
 const {acquaintanceScenario}=await import('../lib/coaching/coach-acquaintance.mjs')
 const {ACQUAINTANCE_V5_SCENARIO_VERSION}=await import('../lib/coaching/acquaintance-v5-scenario.mjs')
 const {checkpointVolunteeredEvidence}=await import('../lib/coaching/coach-course-question-binding.mjs')
 for(const locale of ['en','ru','es']){
  const topics=acquaintanceScenario(locale,ACQUAINTANCE_V5_SCENARIO_VERSION).questions
   .filter(row=>row.id.endsWith('.1')).map(({field,label})=>({id:field,label}))
  const lines=topics.map(({label},index)=>label+': literal '+index)
  const result=checkpointVolunteeredEvidence(topics,[...lines,topics[0].label+': a different value'].join('; '))
  assert.equal(topics.length,22)
  assert.deepEqual(result.observed,topics.map(({id})=>id))
  assert.deepEqual(result.answers,topics.slice(1).map(({id},index)=>({fieldId:id,quote:'literal '+(index+1)})))
 }
})
