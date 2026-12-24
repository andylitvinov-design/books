import test from 'node:test'
import assert from 'node:assert/strict'
import {BASIC_GOAL_MEASURED_VERSION as version,BASIC_GOAL_MEASURED_RELEASE as release,BASIC_GOAL_SCORE_FIELDS,basicGoalMeasurements,basicGoalMetricCanRecord} from '../lib/coaching/basic-coaching-measurements.mjs'
import {clarityReleaseScenario,clarityReleaseGuidance,clarityReleaseTimeGuidance,clarityReleaseClosing,clarityReleaseGateFields} from '../lib/coaching/clarity-scenario-releases-content.mjs'
import {clarityMetricScore,clarityIsMetric} from '../lib/coaching/clarity-course-scenarios.mjs'
import {normalizeCoachCourseFieldReview,coachCourseProtocolRows} from '../lib/coaching/coach-course-protocol-schema.mjs'
import {checkpointAnswerMismatch,checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs'
import {clarityMethodOutcome,claritySemanticResult} from '../lib/coaching/clarity-session-fields.mjs'
import {authoredProtocolTemplates} from '../lib/coaching/protocol-template-seed.mjs'
import {coachSessionOpeningLine} from '../lib/coaching/coach-opening-protocol.mjs'
import {coachSessionOpeningAudioPath} from '../lib/personal-coaching/direct-coach-intro-audio.mjs'
import {coachGreetingObjectKey} from '../lib/coaching/coach-greeting-mp3-store.mjs'
import {ACTIVE_CLARITY_DIALOGUE_RELEASE,resolveClarityDialogueRelease} from '../lib/coaching/clarity-scenario-releases.mjs'
const session='clarity_day_1'
const row=(id,quote,turnIndex,extra={})=>({id,quote,turnIndex,scenarioVersion:version,status:'confirmed',source:'client_reviewed_quote',...extra})
test('V8 exact localized fields, consent and timebox keep eight canonical wheel axes and six optional scores',()=>{
 for(const locale of ['en','ru','es']){
  const s=clarityReleaseScenario(session,release,locale)
  assert.equal(s.version,version)
  assert.equal(s.fields.filter(f=>f.id.startsWith('outer_')).length,8)
  for(const id of BASIC_GOAL_SCORE_FIELDS){
   const f=s.fields.find(x=>x.id===id)
   assert.ok(f.metric&&f.question&&f.label)
   assert.equal(f.stage,id.endsWith('_before')?'situation':'integration')
   assert.ok(clarityIsMetric(id))
  }
  assert.ok(clarityReleaseGateFields(session,release).find(f=>f.id==='balance_review').requiresConsent==='balance_consent')
  assert.match(clarityReleaseGuidance(session,release,locale),/Never reconstruct a baseline/)
  assert.match(coachSessionOpeningLine('mira',locale,'',{courseSessionId:session,dialogueRelease:release,openingPolicy:'contact-first'}),locale==='ru'?/проясним вашу цель/:locale==='es'?/aclararemos tu meta/:/clarify your goal/)
 }
 for(const [n,re] of [[0,/baseline/],[150,/wheel/],[360,/priority/],[450,/desired future/],[630,/pathways/],[780,/people/],[930,/first concrete action/],[1050,/after scores/],[1140,/summarize/],[1170,/Dreams Coaching/]])assert.match(clarityReleaseTimeGuidance(session,release,n),re)
 assert.equal(clarityReleaseClosing(session,release,1049),false)
 assert.equal(clarityReleaseClosing(session,release,1050),true)
 assert.match(clarityReleaseTimeGuidance(session,release,1200),/time limit reached/)
 const t=authoredProtocolTemplates().find(x=>x.template.sessionId===session&&x.template.releaseId===release).template
 assert.equal(t.fields.filter(f=>f.metric).length,6)
 assert.ok(t.fields.filter(f=>f.metric).every(f=>f.kind==='text'))
})
test('strict numeric evidence accepts spoken integers including zero; rejects ranges, wrong scale and narrative',()=>{
 for(const id of BASIC_GOAL_SCORE_FIELDS){
  for(const [input,expected] of [['0',0],['десять',10],['siete',7],['five',5],['5/10',5],['6 из 10',6]]){
   assert.equal(clarityMetricScore(id,input),expected);assert.equal(checkpointAnswerMismatch(id,input),false)
  }
  for(const bad of ['-1','11','5–7','5/5','7.5','maybe 6','не знаю','I feel better','да']){
   assert.equal(clarityMetricScore(id,bad),null);assert.equal(checkpointAnswerMismatch(id,bad),true)
  }
 }
})
test('same-version, confirmed, chronologically ordered self-ratings only; zero and negative changes remain real',()=>{
 const core=[row('priority','work',10),row('goal','change roles',15),row('next','send an email',20)]
 const rows=[row('goal_clarity_score_before','0',1),row('goal_clarity_score_after','7',30),row('path_clarity_score_before','8',2),row('path_clarity_score_after','5',31),row('action_readiness_score_before','5',3),row('action_readiness_score_after','5',32),...core]
 assert.deepEqual(basicGoalMeasurements(rows,'ru').map(m=>[m.before,m.after,m.change]),[[0,7,7],[8,5,-3],[5,5,0]])
 assert.equal(basicGoalMeasurements([...core,row('goal_clarity_score_before','6',21),row('goal_clarity_score_after','8',30)])[0].change,null)
 assert.equal(basicGoalMeasurements([...core,row('goal_clarity_score_before','6',1),row('goal_clarity_score_after','8',12)])[0].change,null)
 for(const extra of [{source:'daybook'},{status:'self_reported'},{scenarioVersion:'hh-clarity-day-one-v7-goal'},{turnIndex:null}]){
  const x=basicGoalMeasurements([...core,row('goal_clarity_score_before','6',1),row('goal_clarity_score_after','8',30,extra)])[0]
  assert.equal(x.after,null);assert.equal(x.change,null)
 }
 assert.equal(basicGoalMetricCanRecord('goal_clarity_score_before',id=>core.find(r=>r.id===id)),false)
 assert.equal(basicGoalMetricCanRecord('goal_clarity_score_after',()=>null),false)
 assert.equal(basicGoalMeasurements([{scenarioVersion:'hh-clarity-day-one-v7-goal'}]),null)
})
test('measured outcome is independently reviewed; high score is not a plan or completed action',()=>{
 const keys=['priority','needs','goal','success','options','chosen_path','people','next','timing']
 const full=[row('balance_consent','yes',9),...keys.map((id,i)=>row(id,'confirmed content '+id,10+i)),row('reviewed_summary','yes',40,{reviewDecision:'accepted'})]
 assert.equal(clarityMethodOutcome(1,full).outcome,'goal_plan')
 assert.equal(clarityMethodOutcome(1,full.filter(r=>r.id!=='timing')).outcome,'goal_partial_plan')
 assert.equal(clarityMethodOutcome(1,full.filter(r=>r.id!=='reviewed_summary')).outcome,'partial')
 const incomplete=[row('balance_consent','yes',9),row('goal_clarity_score_before','1',1),row('goal_clarity_score_after','10',40)]
 assert.equal(clarityMethodOutcome(1,incomplete).outcome,'partial')
 assert.equal(claritySemanticResult(1,full,'ru').measurements.length,3)
 assert.equal(claritySemanticResult(1,full,'ru').nodes.find(n=>n.id==='next').value,'confirmed content next')
})

test('new runs select the database-staged measured edition, and a separate opening audio cache cannot replay the old generic line',()=>{
 assert.equal(ACTIVE_CLARITY_DIALOGUE_RELEASE,release)
 assert.equal(resolveClarityDialogueRelease(session).scenarioVersion,version)
 for(const locale of ['en','ru','es'])for(const coach of ['mira','max','merlin','caesar']){
  const scope={courseSessionId:session,dialogueRelease:release,openingPolicy:'contact-first'}
  assert.equal(coachSessionOpeningAudioPath(coach,locale,scope),'/api/coaching/intro/'+locale+'/'+coach+'?v=14')
  assert.equal(coachGreetingObjectKey(coach,locale,'v14'),'v14/'+locale+'/'+coach+'.mp3')
  assert.notEqual(coachSessionOpeningAudioPath(coach,locale,{...scope,dialogueRelease:'clarity-20261130-timing'}),coachSessionOpeningAudioPath(coach,locale,scope))
 }
})

test('actual V8 question-bound review ledger retains real scores and rejects late or premature measurements',()=>{
 const t=authoredProtocolTemplates().find(x=>x.template.sessionId===session&&x.template.releaseId===release).template
 const scenarioReview='hh-coach-course-review-day-one-v8-measured'
 const fixture=entries=>{
  const turns=[],events=[]
  for(const [id,quote] of entries){
   const field=t.fields.find(f=>f.id===id),question=field.question.en,n=turns.length
   turns.push({role:'assistant',content:question},{role:'user',content:quote},{role:'assistant',content:checkpointConfirmation(question,quote,'en')},{role:'user',content:'yes'})
   events.push({fieldId:id,status:'confirmed',turnIndex:n+1,quote,revision:events.length+1,binding:{questionTurnIndex:n,confirmationTurnIndex:n+3}})
  }
  return {turns,review:{version:scenarioReview,courseSessionId:session,events}}
 }
 const valid=fixture([['goal_clarity_score_before','0'],['priority','Work'],['goal_clarity_score_after','7']])
 const normalized=normalizeCoachCourseFieldReview(valid.review,session,valid.turns,t)
 const rows=coachCourseProtocolRows(session,valid.turns,normalized,'en',{scenarioVersion:version,dialogueRelease:release,template:t})
 assert.equal(basicGoalMeasurements(rows)[0].change,7)
 for(const entries of [[['priority','Work'],['goal_clarity_score_before','0']],[['goal_clarity_score_after','7']],[['goal_clarity_score_before','11']]]){
  const f=fixture(entries)
  assert.throws(()=>normalizeCoachCourseFieldReview(f.review,session,f.turns,t))
 }
})
