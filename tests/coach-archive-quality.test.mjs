import test from 'node:test'
import './coach-archive-boundary-observations.test.mjs'
import assert from 'node:assert/strict'
import {archivedSupervisorCandidate,archiveQualityProjection,archiveReviewStoredVerdict} from '../lib/personal-coaching/coach-archive-quality.mjs'
import {coachCourseProtocolSchema,COACH_COURSE_FIELD_REVIEW_VERSION} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
import {prepareSupervisorCandidate,validateSupervisorVerdict} from '../lib/coaching/coach-supervisor.mjs'
const id='11111111-1111-4111-8111-111111111111'
function fixture(locale='ru'){
 const courseSessionId='goal_result',field=coachCourseProtocolSchema(courseSessionId,locale).checkpoints.find(f=>f.id==='goal')
 const quote=({ru:'Хочу открыть студию',en:'I want to open a studio',es:'Quiero abrir un estudio'})[locale]
 const yes=({ru:'Да',en:'Yes',es:'Sí'})[locale]
 const turns=[{role:'assistant',content:field.question},{role:'user',content:quote},{role:'assistant',content:checkpointConfirmation(field.question,quote,locale)},{role:'user',content:yes}]
 return {id,provenance:'client_reviewed_dialogue',locale,courseSessionId,turns,courseFieldReview:{version:COACH_COURSE_FIELD_REVIEW_VERSION,courseSessionId,events:[{fieldId:'goal',status:'confirmed',turnIndex:1,quote,revision:1,binding:{questionTurnIndex:0,confirmationTurnIndex:3}}]}}
}
test('archive review selects only exact question-bound owner-source coaching fields in all languages',()=>{
 for(const locale of ['ru','en','es']){
  const p=fixture(locale),c=archivedSupervisorCandidate(p,'goal','review1')
  assert.ok(c);assert.equal(c.input.mode,'coaching');assert.equal(c.input.quote,p.turns[1].content)
  assert.deepEqual(c.input.context,[]);assert.equal(c.source.revision,1)
  assert.equal(archivedSupervisorCandidate({...p,provenance:'client_autosaved_unreviewed_draft'},'goal','review1'),null)
  const {binding,...manual}=p.courseFieldReview.events[0]
  assert.equal(archivedSupervisorCandidate({...p,courseFieldReview:{...p.courseFieldReview,events:[manual]}},'goal','review1'),null)
  assert.equal(archivedSupervisorCandidate({...p,turns:p.turns.map((r,i)=>i===1?{...r,content:'forged'}:r)},'goal','review1'),null)
  assert.equal(archivedSupervisorCandidate(p,'next','review1'),null)
 }
})
test('archive report distinguishes exact client evidence from independent semantic assessment, no grades or transcript',()=>{
 const p=fixture(),c=archivedSupervisorCandidate(p,'goal','review1'),original=JSON.stringify(p)
 const report=archiveQualityProjection(p,[],false)
 assert.equal(report.reviewEnabled,false);assert.equal(report.semanticEligible,1);assert.equal(report.semanticReviewed,0);assert.equal(report.qualityScore,null)
 assert.equal(JSON.stringify(report).includes(p.turns[1].content),false)
 const answer={reviewId:'review1',fieldId:'goal',verdict:'MATCH',informationType:'goal',reasonCode:'sufficient',evidence:[{turnId:'t:1',quote:p.turns[1].content}]}
 const valid=validateSupervisorVerdict(prepareSupervisorCandidate(c.input),answer)
 assert.equal(archiveReviewStoredVerdict(c,valid).verdict,'MATCH')
 assert.equal(archiveReviewStoredVerdict(c,{...valid,binding:{...valid.binding,revision:9}}),null)
 assert.equal(archiveReviewStoredVerdict(c,{...valid,evidence:[{turnId:'t:1',quote:'forged'}]}),null)
 for(const bad of [{...valid,binding:null},{...valid,binding:{...valid.binding,unexpected:'x'}},{...valid,informationType:'invalid'},{...valid,reasonCode:'unrelated'},{...valid,clarificationIntent:'clarify_missing'},{...valid,evidence:[...valid.evidence,...valid.evidence]}])assert.equal(archiveReviewStoredVerdict(c,bad),null)
 const checked=archiveQualityProjection(p,[{fieldId:'goal',state:'reviewed',verdict:'MATCH'}],true)
 assert.equal(checked.semanticReviewed,1);assert.equal(checked.qualityScore,null)
 assert.equal(archiveQualityProjection(p,[{fieldId:'goal',state:'revoked'}],false).semanticReviewed,0)
 assert.equal(JSON.stringify(p),original)
})

import {liveSupervisorCandidate,liveSupervisorAdvisory} from '../lib/coaching/coach-live-supervisor-binding.mjs'
test('live advisory binds only current persisted typed candidate and rejects stale or changed drafts',()=>{
 const p=fixture(),q=p.turns[0].content,a=p.turns[1].content,e=p.turns[2].content
 const state={protocol:{...p,provenance:'client_autosaved_unreviewed_draft',turns:p.turns.slice(0,3)},revision:5,courseSessionId:p.courseSessionId,courseGate:{paused:false,prompt:{kind:'confirm',fieldId:'goal',questionId:'q:1',text:e,turnIndex:2},gate:{sessionId:id,courseSessionId:p.courseSessionId,pending:{phase:'awaiting_echo',fieldId:'goal',questionId:'q:1',deliveryId:'display:0',candidate:{sourceId:'t:1',quote:a}},history:[{type:'issue',fieldId:'goal',questionId:'q:1'},{type:'delivery',fieldId:'goal',questionId:'q:1',deliveryId:'display:0',final:true},{type:'answer',fieldId:'goal',questionId:'q:1',deliveryId:'display:0',turnId:'t:1',text:a,final:true}]}}}
 const c=liveSupervisorCandidate(state,'review1');assert.ok(c);assert.equal(c.revision,5);assert.equal(c.question,q)
 const v=validateSupervisorVerdict(prepareSupervisorCandidate(c),{reviewId:'review1',fieldId:'goal',verdict:'PARTIAL',informationType:'goal',reasonCode:'incomplete',evidence:[{turnId:'t:1',quote:a}]})
 assert.equal(liveSupervisorAdvisory(state,v).intent,'clarify_missing')
 assert.equal(liveSupervisorAdvisory({...state,revision:6},v),null)
 assert.equal(liveSupervisorCandidate({...state,protocol:{...state.protocol,turns:[...state.protocol.turns,{role:'user',content:'Да'}]}},'review1'),null)
 assert.equal(liveSupervisorCandidate({...state,courseGate:{...state.courseGate,paused:true}},'review1'),null)
 assert.equal(liveSupervisorAdvisory(state,{...v,evidence:[{turnId:'t:1',quote:'fabricated'}]}),null)
 for(const bad of [{...v,binding:{reviewId:'review1'}},{...v,binding:{...v.binding,unexpected:'x'}},{...v,version:'unknown'},{...v,informationType:'invalid'},{...v,reasonCode:'sufficient'},{...v,clarificationIntent:'confirm_literal'},{...v,evidence:[...v.evidence,...v.evidence]}])assert.equal(liveSupervisorAdvisory(state,bad),null)
})


test('archive and live binding reject same-revision changes to the finalized candidate fingerprint',()=>{
 const p=fixture(),c=archivedSupervisorCandidate(p,'goal','review1')
 assert.ok(c)
 const reviewed=validateSupervisorVerdict(prepareSupervisorCandidate(c.input),{reviewId:'review1',fieldId:'goal',verdict:'MATCH',informationType:'goal',reasonCode:'sufficient',evidence:[{turnId:'t:1',quote:c.input.quote}]})
 assert.ok(reviewed);assert.match(reviewed.binding.candidateFingerprint,/^[a-f0-9]{64}$/)
 assert.equal(archiveReviewStoredVerdict(c,reviewed).verdict,'MATCH')
 for(const input of [{...c.input,quote:c.input.quote+' — later'},{...c.input,question:c.input.question+'?'},{...c.input,scenario:{courseSessionId:'clarity_day_3',version:'hh-clarity-day-three-goal-v1'}}])assert.equal(archiveReviewStoredVerdict({...c,input},reviewed),null)
 const {candidateFingerprint,...legacyBinding}=reviewed.binding
 assert.ok(candidateFingerprint)
 assert.equal(archiveReviewStoredVerdict(c,{...reviewed,binding:legacyBinding}),null)
})

test('an unavailable local audit carries a reason and offers no semantic review',()=>{
 for(const [patch,reason] of [[{courseSessionId:'introductory'},'course_schema_unavailable'],[{turns:null},'transcript_unavailable'],[{courseFieldReview:{version:'invalid'}},'invalid_review_evidence']]){
  const report=archiveQualityProjection({...fixture(),...patch},[],true)
  assert.equal(report.auditStatus,'unavailable')
  assert.equal(report.unavailableReason,reason)
  assert.equal(report.evidenceCounts,null)
  assert.deepEqual(report.fields,[])
  assert.equal(report.reviewEnabled,false)
 }
})

test('the local audit uses the archived scenario version before the first field review',()=>{
 const scenarioVersion='hh-coach-thematic-v2-20261128'
 for(const locale of ['en','ru','es']){
  const source={...fixture(locale),courseSessionId:'business_strategy',courseScenarioVersion:scenarioVersion,courseFieldReview:null,turns:[]}
  const expected=coachCourseProtocolSchema(source.courseSessionId,locale,{scenarioVersion}).checkpoints
  const report=archiveQualityProjection(source)
  assert.equal(report.auditStatus,'audited')
  assert.equal(report.unavailableReason,null)
  assert.deepEqual(report.fields.map(f=>[f.fieldId,f.label]),expected.map(f=>[f.id,f.label]))
  assert.equal(report.evidenceCounts.total,5)
  assert.equal(archiveQualityProjection({...source,courseScenarioVersion:undefined}).evidenceCounts.total,3)
 }
})

test('non-final, uncertain, interrupted or private turns cannot be reused in archived or live supervisor evidence',()=>{
 for(const locale of ['ru','en','es']){
  const p=fixture(locale),q=p.turns[0].content,a=p.turns[1].content,e=p.turns[2].content
  const state={protocol:{...p,provenance:'client_autosaved_unreviewed_draft',turns:p.turns.slice(0,3)},revision:5,courseSessionId:p.courseSessionId,courseGate:{paused:false,prompt:{kind:'confirm',fieldId:'goal',questionId:'q:1',text:e,turnIndex:2},gate:{sessionId:id,courseSessionId:p.courseSessionId,pending:{phase:'awaiting_echo',fieldId:'goal',questionId:'q:1',deliveryId:'display:0',candidate:{sourceId:'t:1',quote:a}},history:[{type:'issue',fieldId:'goal',questionId:'q:1'},{type:'delivery',fieldId:'goal',questionId:'q:1',deliveryId:'display:0',final:true},{type:'answer',fieldId:'goal',questionId:'q:1',deliveryId:'display:0',turnId:'t:1',text:a,final:true}]}}}
  assert.ok(archivedSupervisorCandidate(p,'goal','review1'))
  const candidate=liveSupervisorCandidate(state,'review1');assert.ok(candidate)
  const review=validateSupervisorVerdict(prepareSupervisorCandidate(candidate),{reviewId:'review1',fieldId:'goal',verdict:'PARTIAL',informationType:'goal',reasonCode:'incomplete',evidence:[{turnId:'t:1',quote:a}]})
  assert.ok(liveSupervisorAdvisory(state,review))
  for(const flag of ['requestedSavedContext','privateGreetingPrefix','interim','recognitionUncertain','interrupted','unanswered','rejected','final']){
   for(let i=0;i<4;i++){
    const flagged={...p,turns:p.turns.map((turn,j)=>j===i?{...turn,[flag]:flag!=='final'}:turn)}
    assert.equal(archivedSupervisorCandidate(flagged,'goal','review1'),null)
    const report=archiveQualityProjection(flagged,[{fieldId:'goal',state:'reviewed',verdict:'MATCH'}],true)
    assert.equal(report.semanticEligible,0);assert.equal(report.semanticReviewed,0)
    assert.ok(report.fields.every(field=>field.semanticStatus==='not_performed'))
    if(i<3){
     const next={...state,protocol:{...state.protocol,turns:flagged.turns.slice(0,3)}}
     assert.equal(liveSupervisorCandidate(next,'review1'),null)
     assert.equal(liveSupervisorAdvisory(next,review),null)
    }
   }
  }
 }
})

import {resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
test('Clarity archived semantic review is bound to the exact saved release and version',()=>{
 const cases=[['clarity_day_1','situation',{en:'I have a lot of work',ru:'У меня много работы',es:'Tengo mucho trabajo'}],['clarity_day_2','episode',{en:'I worked late twice',ru:'Я дважды работал допоздна',es:'Trabajé hasta tarde dos veces'}],['clarity_day_3','priority',{en:'Relationships',ru:'Отношения',es:'Relaciones'}]]
 for(const releaseId of ['clarity-20261128-contact','clarity-20261130-timing'])for(const locale of ['en','ru','es'])for(const [courseSessionId,fieldId,quotes] of cases){
  const release=resolveClarityDialogueRelease(courseSessionId,releaseId),scenarioVersion=release.scenarioVersion
  const field=coachCourseProtocolSchema(courseSessionId,locale,{scenarioVersion,dialogueRelease:releaseId}).checkpoints.find(row=>row.id===fieldId)
  const quote=quotes[locale],yes={en:'Yes',ru:'Да',es:'Sí'}[locale]
  const p={id,provenance:'client_reviewed_dialogue',locale,courseSessionId,courseScenarioVersion:scenarioVersion,dialogueRelease:releaseId,turns:[{role:'assistant',content:field.question},{role:'user',content:quote},{role:'assistant',content:checkpointConfirmation(field.question,quote,locale)},{role:'user',content:yes}],courseFieldReview:{version:release.reviewVersion,courseSessionId,events:[{fieldId,status:'confirmed',turnIndex:1,quote,revision:1,binding:{questionTurnIndex:0,confirmationTurnIndex:3}}]}}
  const c=archivedSupervisorCandidate(p,fieldId,'review1')
  assert.ok(c,courseSessionId+' '+locale+' '+releaseId)
  assert.deepEqual(c.input.scenario,{courseSessionId,version:scenarioVersion})
  assert.equal(c.source.scenarioVersion,scenarioVersion);assert.equal(c.source.dialogueRelease,releaseId)
  assert.equal(c.input.context.length,0)
  assert.equal(archiveQualityProjection(p).semanticEligible,1)
  assert.equal(archivedSupervisorCandidate({...p,dialogueRelease:'invalid'},fieldId,'review1'),null)
  assert.equal(archivedSupervisorCandidate({...p,courseScenarioVersion:'invalid'},fieldId,'review1'),null)
  assert.equal(archivedSupervisorCandidate({...p,courseFieldReview:{...p.courseFieldReview,version:'invalid'}},fieldId,'review1'),null)
  const flagged={...p,turns:p.turns.map((t,i)=>i===0?{...t,requestedSavedContext:true}:t)}
  assert.equal(archivedSupervisorCandidate(flagged,fieldId,'review1'),null)
  const audit=archiveQualityProjection(flagged)
  assert.equal(audit.semanticEligible,0);assert.equal(audit.evidenceCounts.questionBound,0)
  assert.equal(audit.evidenceCounts.clientReviewed,1)
 }
})

import {archiveDialogueObservations} from '../lib/personal-coaching/coach-archive-quality.mjs'
test('private archive exposes bounded descriptive dialogue observations without quotes or semantic ratings',()=>{
 const u=content=>({role:'user',content}),a=content=>({role:'assistant',content})
 for(const [generic,q1,q2] of [['Понимаю вас.','Что важно?','Что мешает?'],['I understand.','What matters?','What is difficult?'],['Te entiendo.','¿Qué importa?','¿Qué te preocupa?']]){
  const turns=[u('PRIVATE_SENTINEL'),a(generic),u('PRIVATE_SENTINEL'),a(q1),u('PRIVATE_SENTINEL'),a(q2),u('PRIVATE_SENTINEL'),a(q1+' '+q2)]
  const p={...fixture(),turns},report=archiveDialogueObservations(p)
  assert.equal(report.status,'observed_only');assert.equal(report.eligiblePairs,4);assert.equal(report.genericAcknowledgments,1);assert.equal(report.questionOnlyStreaks,1);assert.equal(report.possibleMultipleQuestions,1)
  assert.equal(report.overallScore,null);assert.equal(report.semanticStatus,'not_assessed')
  assert.doesNotMatch(JSON.stringify(report),/PRIVATE_SENTINEL/)
  assert.deepEqual(archiveQualityProjection(p).dialogueObservations,report)
  assert.equal(archiveDialogueObservations({...p,provenance:'client_autosaved_unreviewed_draft'}).status,'not_assessed')
  for(const flag of ['interrupted','unanswered','requestedSavedContext','privateGreetingPrefix','rejected','final','interim','recognitionUncertain']){
   const restricted=turns.map(r=>({...r,[flag]:flag!=='final'}))
   assert.equal(archiveDialogueObservations({...p,turns:restricted}).eligiblePairs,0)
  }
  assert.equal(archiveDialogueObservations({...p,turns:Array.from({length:300},(_,i)=>i%2? a(generic):u('PRIVATE_SENTINEL'))}).eligiblePairs,100)
 }
})
