import './coach-archive-quality.test.mjs';
import './coach-supervisor.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {GOAL_SESSION_SCENARIOS,goalScenarioGuidance,goalScenarioTimeGuidance,goalResultOutline} from '../lib/coaching/goal-session-scenarios.mjs';
import {coachCourseProtocolSchema,coachCourseProtocolGuidance,coachCourseCheckpointGuidance} from '../lib/coaching/coach-course-protocol-schema.mjs';
import {COACH_PROGRAM_GROUPS} from '../lib/coaching/coach-program-topics.mjs';
test('eight Goal topics map all existing fields once and preserve partial results',()=>{
 assert.deepEqual(GOAL_SESSION_SCENARIOS.map(s=>s.id),COACH_PROGRAM_GROUPS.find(g=>g.id==='goal').sessions.map(s=>s.id));
 for(const s of GOAL_SESSION_SCENARIOS){
  assert.deepEqual(s.stages.map(t=>[t.start,t.end]),[[0,2],[2,5],[5,9],[9,13],[13,17],[17,20]]);
  const ids=s.stages.flatMap(t=>t.fields);assert.equal(new Set(ids).size,ids.length);
  for(const lang of ['en','ru','es']){
   assert.deepEqual([...ids].sort(),coachCourseProtocolSchema(s.id,lang).checkpoints.map(f=>f.id).sort());
   assert.ok(s.resultTitle[lang]);assert.ok(coachCourseProtocolGuidance(s.id,lang).includes('Goal course scenario'));
  }
  assert.equal(goalResultOutline(s.id).completeness,'partial');
  const rows=ids.map(id=>({id,status:'confirmed',quote:'A real client answer',turnIndex:1,source:'client_reviewed_quote'}));
  assert.equal(goalResultOutline(s.id,rows).completeness,'complete');
  assert.equal(goalResultOutline(s.id,[...rows,rows[0]]).completeness,'partial');
  assert.equal(goalResultOutline(s.id,rows.map(r=>({...r,source:'lexical_candidate'}))).completeness,'partial');
 }
 assert.equal(goalScenarioGuidance('clarity_discover'),'');assert.equal(goalResultOutline('business_strategy'),null);
});
test('Goal uses its authored time window without forcing questions, progress or action',()=>{
 const opening={completed:true,answers:{focus:{kind:'goal'}}};
 for(const s of GOAL_SESSION_SCENARIOS){
  assert.match(goalScenarioGuidance(s.id),/scenario is primary after consent/);
  assert.match(goalScenarioTimeGuidance(s.id,null),/Active time unverified/);
  assert.match(goalScenarioTimeGuidance(s.id,1200),/without opening another question/);
  for(const stage of s.stages){
   const hint=goalScenarioTimeGuidance(s.id,stage.start*60);
   assert.match(hint,new RegExp('Goal active phase: '+stage.id));
   for(const field of stage.fields)assert.ok(hint.includes(field));
   assert.match(hint,/Personal method is secondary/);
  }
  for(let seconds=0;seconds<=1200;seconds++)assert.ok(goalScenarioTimeGuidance(s.id,seconds).length<=450);
  for(const locale of ['en','ru','es']){
   const directive={conversationAct:'substantive_reply',timebox:{elapsedSeconds:300}};
   assert.equal(coachCourseCheckpointGuidance(s.id,locale,opening,directive,[],'I have considered this.'),goalScenarioTimeGuidance(s.id,300));
   assert.equal(coachCourseCheckpointGuidance(s.id,locale,opening,{...directive,conversationAct:'correction'},[],'No'), '');
   assert.equal(coachCourseCheckpointGuidance(s.id,locale,{...opening,completed:false},directive,[],'Yes'),'');
  }
 }
 assert.equal(goalScenarioTimeGuidance('business_strategy',300),'');
});

import {coachCourseScenarioFirst,coachCourseLiveInstruction} from '../lib/coaching/coach-course-journey.mjs';
import {coachCourseIndependentQuestion} from '../lib/coaching/coach-course-protocol-schema.mjs';
import {coachSessionDirectivePrompt,enforceCoachSessionDirective} from '../lib/coaching/coach-session-director.mjs';
import {vetoMethodStepQuestion} from '../lib/coaching/method-protocol-v4.mjs';
import {geminiLiveThematicCheckpointGuidance} from '../lib/coaching/gemini-live-free.mjs';
test('all existing registered programs prefer their scenario, not the persona model',()=>{
 for(const group of COACH_PROGRAM_GROUPS)for(const item of group.sessions)for(const locale of ['en','ru','es']){
  assert.equal(coachCourseScenarioFirst(item.id),true);
  assert.match(coachCourseLiveInstruction(item.id,locale),/COURSE SCENARIO FIRST/);
  assert.match(coachCourseLiveInstruction(item.id,locale),/secondary toolbox/);
 }
 for(const id of [null,undefined,'life_direction','introductory','meaning_axes_inner_growth','goal_forged']){
  assert.equal(coachCourseScenarioFirst(id),false);
 }
});
test('course-first Director and Live preserve evidence and action safety',()=>{
 const base={version:'test',personaId:'mira',personaVersion:'test',methodId:'grow',methodShape:'Goal → Reality → Options',methodProtocolVersion:'test',provisionalPhase:'discovery',phase:'discovery',stageLimit:'goal',methodStepId:'grow:goal',interventionId:'clarify_goal',timebox:{elapsedSeconds:480,phase:'exploration'},evidence:{},readiness:{missing:[]},allowQuestion:true,canOfferAction:false,locale:'en'};
 assert.match(coachSessionDirectivePrompt(base),/Locked primary method=grow/);
 const d={...base,courseScenarioFirst:true,courseScenarioActive:true,courseSessionId:'goal_possibilities'};
 const prompt=coachSessionDirectivePrompt(d);
 assert.match(prompt,/COURSE SCENARIO FIRST/);
 assert.doesNotMatch(prompt,/Locked primary method=grow/);
 assert.match(prompt,/Do NOT suggest a plan/);
 assert.match(geminiLiveThematicCheckpointGuidance('',d,' Goal active phase: method.'),/course scenario first/);
 assert.doesNotMatch(geminiLiveThematicCheckpointGuidance('',d,' Goal active phase: method.'),/step grow:goal/);
 const row=coachCourseProtocolSchema(d.courseSessionId,'en').checkpoints.find(x=>x.id==='options');
 assert.equal(coachCourseIndependentQuestion(d.courseSessionId,'en',row.question),true);
 const response={mode:'ai',message:row.question,planSuggestion:'',evidenceQuote:''};
 assert.equal(enforceCoachSessionDirective(response,d).message,row.question);
 assert.throws(()=>enforceCoachSessionDirective({...response,message:'You must commit to a deadline.'},d));
 assert.throws(()=>enforceCoachSessionDirective(response,{...d,allowQuestion:false}));
 assert.equal(vetoMethodStepQuestion('When will you start?',{methodId:'oskar',methodStepId:'oskar:outcome'},{courseOwnedQuestion:true}),true);
});

import {goalCheckpointStage} from '../lib/coaching/goal-session-scenarios.mjs';
import {openingStagePosition,courseStagePosition,groupedSessionPosition} from '../lib/coaching/coach-session-stage-view.mjs';
test('Goal detailed questions and six UI segments share the scenario mapping without inventing archive answers',()=>{
 const required={goal_result:['why','next','timing'],goal_motivation:['future_scene','next','timing'],goal_plan:['success','review'],goal_resources:['practices','resource_observation'],goal_obstacles:['facts','stop_rule'],goal_possibilities:['stop_rule','decision_rule'],goal_acceleration:['learning','sustainable_pace'],goal_integration:['outcome_status','changes','resources','review']};
 for(const s of GOAL_SESSION_SCENARIOS)for(const locale of ['en','ru','es']){
  const fields=coachCourseProtocolSchema(s.id,locale).checkpoints;
  for(const id of required[s.id]){const row=fields.find(r=>r.id===id);assert.ok(row?.question);assert.ok(goalCheckpointStage(s.id,id));assert.ok(!row.question.includes('What would you like to record about'))}
  const ui=groupedSessionPosition(openingStagePosition({current:'invitation'},locale),courseStagePosition(fields.map(f=>({...f,status:'not_explored'}))),{mode:'course',courseId:s.id,locale});
  assert.equal(ui.total,6);assert.ok(ui.rows.every(r=>r.tone==='gray'));
  for(const group of ui.rows)assert.deepEqual(group.coreChildren.map(f=>f.id),s.stages.find(t=>t.id===group.id).fields);
 }
});

import {sessionBlueprint,sessionBlueprintGuidance} from '../lib/coaching/session-blueprint.mjs';
import {COACH_COURSE_SESSIONS} from '../lib/coaching/coach-course-journey.mjs';
test('registered thematic blueprints, schema and grouped UI have the same field identities and stage labels',()=>{
 for(const item of [...COACH_PROGRAM_GROUPS.flatMap(g=>g.sessions),...COACH_COURSE_SESSIONS])for(const locale of ['en','ru','es']){
  const b=sessionBlueprint(item.id,locale),schema=coachCourseProtocolSchema(item.id,locale);
  assert.ok(b,item.id);assert.equal(b.stages.length,6);assert.equal(b.durationSeconds,1200);
  const fields=b.stages.flatMap(s=>s.fields);assert.equal(new Set(fields).size,fields.length);
  assert.deepEqual([...fields].sort(),schema.checkpoints.map(f=>f.id).sort(),item.id);
  const p=groupedSessionPosition(openingStagePosition({current:'invitation'},locale),courseStagePosition(schema.checkpoints.map(f=>({...f,status:'not_explored'}))),{mode:'course',courseId:item.id,locale});
  assert.deepEqual(p.rows.map(s=>s.label),b.stages.map(s=>s.label));
  for(const stage of b.stages){assert.deepEqual(p.rows.find(g=>g.id===stage.id).coreChildren.map(f=>f.id),stage.fields);assert.ok(sessionBlueprintGuidance(item.id,locale).includes(stage.label));}
  assert.ok(p.rows.every(g=>g.tone==='gray'));
 }
});

test('all eight Goal sessions have a real final evidence checkpoint without changing stored field identities',()=>{
 for(const s of GOAL_SESSION_SCENARIOS){
  assert.ok(s.stages.slice(1).every(stage=>stage.fields.length>0),s.id);
  for(const locale of ['en','ru','es']){
   const schema=coachCourseProtocolSchema(s.id,locale);
   assert.deepEqual(s.stages.flatMap(stage=>stage.fields),schema.checkpoints.map(f=>f.id));
   const last=s.stages.at(-1);
   for(const field of last.fields){assert.ok(goalScenarioTimeGuidance(s.id,1080).includes(field));}
   const rows=schema.checkpoints.map(f=>({...f,status:last.fields.includes(f.id)?'confirmed':'not_explored',quote:last.fields.includes(f.id)?'Client confirmed answer':''}));
   const view=groupedSessionPosition(openingStagePosition({current:'invitation'},locale),courseStagePosition(rows),{mode:'course',courseId:s.id,locale});
   assert.equal(view.rows.at(-1).tone,'green');assert.equal(view.rows.at(-1).total,last.fields.length);
  }
 }
});

import {thematicScenarioVersion,THEMATIC_EXPANDED_VERSION,THEMATIC_EXPANDED_REVIEW_VERSION} from '../lib/coaching/session-blueprint.mjs';
import {coachCourseProtocolRows,normalizeCoachCourseFieldReview,coachReviewScenarioVersion} from '../lib/coaching/coach-course-protocol-schema.mjs';
import {checkpointConfirmation} from '../lib/coaching/coach-course-question-binding.mjs';
test('expanded thematic scenario binds every non-contact stage to individual questions; historical reviews stay versionless',()=>{
 for(const item of [...COACH_PROGRAM_GROUPS.flatMap(g=>g.sessions),...COACH_COURSE_SESSIONS].filter(x=>thematicScenarioVersion(x.id)===THEMATIC_EXPANDED_VERSION))for(const locale of ['en','ru','es']){
  const id=item.id,version=THEMATIC_EXPANDED_VERSION,b=sessionBlueprint(id,locale,{expanded:true});
  const old=coachCourseProtocolSchema(id,locale),schema=coachCourseProtocolSchema(id,locale,{scenarioVersion:version});
  assert.equal(b.stages.length,6);assert.ok(b.stages.slice(1).every(s=>s.fields.length>0));
  assert.deepEqual(b.stages.flatMap(s=>s.fields),schema.checkpoints.map(f=>f.id));
  assert.deepEqual(schema.checkpoints.filter(f=>old.checkpoints.some(o=>o.id===f.id)).map(f=>f.id),old.checkpoints.map(f=>f.id));
  assert.ok(schema.checkpoints.every(f=>f.scenarioVersion===version&&f.question));
  const review={version:THEMATIC_EXPANDED_REVIEW_VERSION,courseSessionId:id,events:[]};
  assert.equal(coachReviewScenarioVersion(normalizeCoachCourseFieldReview(review,id,[])),version);
  const rows=coachCourseProtocolRows(id,[],review,locale);assert.equal(rows.length,schema.checkpoints.length);
  const p=groupedSessionPosition(openingStagePosition({current:'invitation'},locale),courseStagePosition(rows),{mode:'course',courseId:id,locale});
  for(const stage of b.stages)assert.deepEqual(p.rows.find(g=>g.id===stage.id).coreChildren.map(f=>f.id),stage.fields);
  assert.ok(p.rows.every(g=>g.tone==='gray'));
  const field=b.additionalCheckpoints[0];assert.ok(field);const quote=({en:'A specific resource is available.',ru:'У меня есть конкретная поддержка.',es:'Tengo un apoyo concreto.'})[locale];
  const turns=[{role:'assistant',content:field.question},{role:'user',content:quote},{role:'assistant',content:checkpointConfirmation(field.question,quote,locale)},{role:'user',content:({en:'yes',ru:'да',es:'sí'})[locale]}];
  const event={fieldId:field.id,status:'confirmed',turnIndex:1,quote,revision:1,binding:{questionTurnIndex:0,confirmationTurnIndex:3}};
  const verified=normalizeCoachCourseFieldReview({...review,events:[event]},id,turns);
  assert.equal(coachCourseProtocolRows(id,turns,verified,locale).find(f=>f.id===field.id).quote,quote);
  assert.throws(()=>normalizeCoachCourseFieldReview({...review,events:[{...event,binding:undefined}]},id,turns));
  assert.throws(()=>normalizeCoachCourseFieldReview({...review,events:[event]},id,turns.map((t,i)=>i===3?{...t,unanswered:true}:t)));
  assert.throws(()=>coachCourseProtocolRows(id,turns,verified,locale,{scenarioVersion:null}));
  assert.equal(coachCourseProtocolRows(id,[],null,locale).length,old.checkpoints.length);
 }
});

import {normalizeThematicConversationVersion,thematicConversationTimeGuidance} from '../lib/coaching/session-blueprint.mjs';
test('explicit expanded conversation version uses the same localized questions and timing in shared model guidance',()=>{
 for(const item of [...COACH_PROGRAM_GROUPS.flatMap(g=>g.sessions),...COACH_COURSE_SESSIONS].filter(x=>thematicScenarioVersion(x.id)))for(const locale of ['en','ru','es']){
  const id=item.id,version=thematicScenarioVersion(id),b=sessionBlueprint(id,locale,{expanded:true});
  const prompt=coachCourseLiveInstruction(id,locale,version);assert.ok(prompt.includes('COURSE SCENARIO FIRST'));
  for(const f of b.checkpoints||b.additionalCheckpoints){assert.ok(prompt.includes(f.question));assert.equal(coachCourseIndependentQuestion(id,locale,f.question,version),true);assert.equal(coachCourseIndependentQuestion(id,locale,f.question),false)}
  for(const stage of b.stages){const hint=thematicConversationTimeGuidance(id,locale,stage.start*60,version);for(const f of stage.fields)assert.ok(hint.includes(f));assert.ok(hint.length<=450)}
 }
 assert.throws(()=>normalizeThematicConversationVersion('goal_result',THEMATIC_EXPANDED_VERSION));assert.throws(()=>normalizeThematicConversationVersion('business_strategy','forged'));
});

import {BUSINESS_DAYBOOK_COACH_IDS,BUSINESS_DAYBOOK_COACH_GROUP,businessDaybookCoachBlueprint,businessDaybookCoachSession} from '../lib/coaching/business-daybook-coach-scenarios.mjs';
import {BUSINESS_SYLLABUS} from '../lib/app/business-daybook.mjs';
import {normalizeCoachCourseSessionId} from '../lib/coaching/coach-course-journey.mjs';
import {safePageAuthReturnPath,pageAuthReturnPath} from '../lib/app/page-auth-continuation.mjs';
test('eight Business Daybook topics use distinct exact six-stage blueprints without relabeling historical records',()=>{
 const globalIds=new Set();
 assert.equal(BUSINESS_DAYBOOK_COACH_IDS.length,8);
 for(const [i,id] of BUSINESS_DAYBOOK_COACH_IDS.entries()){
  assert.equal(normalizeCoachCourseSessionId(id),id);
  assert.equal(thematicScenarioVersion(id),THEMATIC_EXPANDED_VERSION);
  assert.equal(businessDaybookCoachSession(id).number,i+1);
  for(const locale of ['en','ru','es']){
   const b=businessDaybookCoachBlueprint(id,locale),schema=coachCourseProtocolSchema(id,locale,{scenarioVersion:THEMATIC_EXPANDED_VERSION});
   assert.equal(BUSINESS_DAYBOOK_COACH_GROUP.sessions[i].title[locale],BUSINESS_SYLLABUS[locale][i][0]);
   assert.equal(b.practiceTasks.length,3);
   assert.deepEqual(b.practiceTasks.map(x=>x.label),BUSINESS_SYLLABUS[locale][i][2].map(x=>x[0]));
   assert.equal(b.stages.length,6);
   assert.equal(b.durationSeconds,1200);
   assert.deepEqual(b.stages.flatMap(s=>s.fields),schema.checkpoints.map(f=>f.id));
   assert.deepEqual(schema.checkpoints.map(f=>f.question),b.checkpoints.map(f=>f.question));
   assert.ok(b.stages.slice(1).every(s=>s.fields.length===1));
   const instruction=coachCourseLiveInstruction(id,locale,THEMATIC_EXPANDED_VERSION);
   assert.ok(instruction.includes('COURSE SCENARIO FIRST'));
   const empty=coachCourseProtocolRows(id,[],null,locale);
   const view=groupedSessionPosition(openingStagePosition({current:'invitation'},locale),courseStagePosition(empty),{mode:'course',courseId:id,locale});
   assert.equal(view.rows.length,6);
   assert.deepEqual(view.rows.map(s=>s.label),b.stages.map(s=>s.label));
   assert.ok(view.rows.every(s=>s.tone==='gray'));
   for(const f of schema.checkpoints){
    assert.ok(instruction.includes(f.question));
    assert.ok(coachCourseIndependentQuestion(id,locale,f.question,THEMATIC_EXPANDED_VERSION));
    assert.ok(thematicConversationTimeGuidance(id,locale,b.stages.find(s=>s.fields.includes(f.id)).start*60,THEMATIC_EXPANDED_VERSION).includes(f.id));
    if(locale==='en'){assert.ok(!globalIds.has(f.id));globalIds.add(f.id)}
    const quote=({en:'A limited pilot is realistic.',ru:'Реалистична ограниченная проба.',es:'Una prueba limitada es realista.'})[locale];
    const turns=[{role:'assistant',content:f.question},{role:'user',content:quote},{role:'assistant',content:checkpointConfirmation(f.question,quote,locale)},{role:'user',content:({en:'yes',ru:'да',es:'sí'})[locale]}];
    const event={fieldId:f.id,status:'confirmed',turnIndex:1,quote,revision:1,binding:{questionTurnIndex:0,confirmationTurnIndex:3}};
    const review={version:THEMATIC_EXPANDED_REVIEW_VERSION,courseSessionId:id,events:[event]};
    assert.equal(coachCourseProtocolRows(id,turns,review,locale).find(r=>r.id===f.id).quote,quote);
    assert.throws(()=>normalizeCoachCourseFieldReview({...review,version:'hh-coach-course-review-v1'},id,turns));
    assert.throws(()=>normalizeCoachCourseFieldReview({...review,courseSessionId:BUSINESS_DAYBOOK_COACH_IDS[(i+1)%8]},BUSINESS_DAYBOOK_COACH_IDS[(i+1)%8],turns));
   }
  }
 }
 assert.equal(globalIds.size,40);
 assert.equal(COACH_PROGRAM_GROUPS.find(g=>g.id==='business').sessions.length,4);
 assert.equal(businessDaybookCoachSession('business_strategy'),null);
 assert.throws(()=>normalizeCoachCourseSessionId('business_daybook_9'));
});
test('Business topic is retained only in exact same-origin coach OAuth navigation',()=>{
 const topicOnly='/ru/coaching/sessions?coach=mira&businessCourse=business_daybook_8';
 assert.equal(safePageAuthReturnPath(topicOnly,'my-coach-action','ru'),false);
 const path=topicOnly+'&businessRunId=1bc542d2-c817-44c7-8894-3c6516002376';
 assert.ok(safePageAuthReturnPath(path,'my-coach-action','ru'));
 assert.equal(pageAuthReturnPath('https://holistichouse.vercel.app'+path,'my-coach-action','ru'),path);
 assert.equal(safePageAuthReturnPath(path+'&clarityDay=1','my-coach-action','ru'),false);
 assert.equal(safePageAuthReturnPath(path.replace('_8','_9'),'my-coach-action','ru'),false);
 assert.equal(safePageAuthReturnPath(path.replace('coach=mira&',''),'my-coach-action','ru'),false);
 assert.equal(safePageAuthReturnPath(path,'business-daybook','ru'),false);
});

test('Business blueprints reject Clarity release identifiers while retaining their own stages',()=>{
 for(const id of BUSINESS_DAYBOOK_COACH_IDS){
  assert.equal(sessionBlueprint(id,'en').id,id)
  assert.equal(sessionBlueprint(id,'en',{dialogueRelease:'clarity-20261128-contact'}),null)
  assert.equal(sessionBlueprint(id,'en',{dialogueRelease:'invalid'}),null)
 }
})
