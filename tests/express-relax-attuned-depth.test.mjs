import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ATTUNED_DEPTH_RELEASE,attunedRestScenario,resolveAttunedRestPlan,attunedRestBudget,attunedRestBeatCue,attunedRestDeliveryComplete} from '../lib/coaching/express-relax-attuned-depth.mjs';
import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_EDITORIAL_IDS,GUIDED_IMMERSION_EXISTING_COURSE_IDS} from '../lib/coaching/express-relax-guided-immersion.mjs';
import {EXPRESS_OPENING_PHASE_IDS} from '../lib/coaching/express-relax-opening-standard.mjs';
import {bodyRelaxQuestion,bodyRelaxBlockCue,resolveGroundingFirstBodyPractice} from '../lib/coaching/express-body-relax-assessment.mjs';
const locales=['ru','en','es'];
function evidence(id,locale,format,focusId){
 const s=attunedRestScenario(id,locale,format);
 const scope={releaseId:s.releaseId,coachId:id,locale,sessionId:'s',attemptId:'a',revision:1,readinessVerified:true};
 const openingRows=EXPRESS_OPENING_PHASE_IDS.map((fieldId,i)=>({...scope,fieldId,sequence:[1,2,3,20,21][i],source:'human',verified:true,finalHumanTurn:true,outcome:['answered','aligned','accepted',focusId==='rest'?'rest':'selected','described'][i],explicitConsent:i===2,explicitFocus:i===3,focusId:i===3?focusId:undefined,bodyAssessmentVerified:id==='dion'&&i===3}));
 const bodyRows=[];
 if(id==='dion')for(const [i,values] of [['neck','abdomen'],['legs'],['chair'],['neck'],['yes']].entries()){const q=bodyRelaxQuestion(scope,bodyRows);assert.ok(q);bodyRows.push({...scope,...q,sequence:5+i,verified:true,finalHumanTurn:true,values});}
 return {scope,openingRows,bodyRows};
}
const pacer=(scope,beat,remainingMs)=>({...scope,authorized:true,connected:true,paused:false,interrupted:false,stopped:false,checkInPending:false,lastCompletedBeat:beat-1,previousAudioDrained:true,previousQuietMs:8000,remainingMs});
test('all twelve coaches have individual complete three-language deep scripts and optional check-in, plus a distinct short edition',()=>{
 for(const l of locales){const scripts=new Set();for(const id of GUIDED_IMMERSION_EDITORIAL_IDS){
  const s=attunedRestScenario(id,l),x=attunedRestScenario(id,l,'express');
  assert.equal(s.releaseId,ATTUNED_DEPTH_RELEASE);assert.equal(x.releaseId,GUIDED_IMMERSION_RELEASE);
  assert.equal(s.beats.length,14);assert.equal(x.beats.length,10);assert.ok(Object.isFrozen(s.beats));
  assert.deepEqual(s.opening.map(q=>q.id),EXPRESS_OPENING_PHASE_IDS);
  assert.equal(s.opening[0].question,s.currentStateQuestion);assert.equal(s.opening[1].lead,s.methodExplanation);
  assert.equal(s.opening[2].lead,s.practiceExplanation);assert.equal(s.opening[2].question,s.permission);
  assert.equal(s.opening[3].question,s.focusQuestion);assert.equal(s.opening[4].privateNumeric,true);
  assert.ok(s.methodExplanation.length>45&&s.practiceExplanation.length>70);
  assert.ok(s.beats.every(b=>b.text.length>15&&!b.text.includes('?')&&b.quietAfterMs>=2000&&b.maxQuietAfterMs<=8000));
  assert.equal(s.checkIn.optional,true);assert.equal(s.checkIn.afterBeat,4);
  assert.ok(s.closure.returnText.length>45&&s.closure.feedbackQuestion.includes('?')&&s.closure.finishQuestion.includes('?')&&s.closure.privateNumeric);
  assert.equal(s.timing.durationSeconds,['genie','dion'].includes(id)?600:480);assert.equal(x.timing.durationSeconds,300);
  assert.equal(s.requiresBodyAssessment,id==='dion');assert.equal(s.opening[3].bodyAssessmentRequired===true,id==='dion');
  assert.equal(s.choices.length,new Set(s.choices.map(c=>c.id)).size);assert.ok(s.choices.every(c=>c.label));
  assert.ok(!scripts.has(s.beats.map(b=>b.text).join('|')));scripts.add(s.beats.map(b=>b.text).join('|'));
 }}
 assert.equal(attunedRestScenario('bad','ru'),null);assert.equal(attunedRestScenario('max','fr'),null);
});
test('verified focus and explicit body selection bind every practice, old Max body contract stays separate',()=>{
 for(const l of locales)for(const id of GUIDED_IMMERSION_EDITORIAL_IDS)for(const f of ['express','depth']){
 const s=attunedRestScenario(id,l,f),{scope,openingRows,bodyRows}=evidence(id,l,f,s.choices[0]?.id);
 const plan=resolveAttunedRestPlan(scope,openingRows,bodyRows);assert.ok(plan);assert.ok(plan.beats.every(b=>!/[{}]/.test(b.text)));
 assert.equal(resolveAttunedRestPlan(scope,openingRows.slice(0,4),bodyRows),null);
 assert.equal(resolveAttunedRestPlan({...scope,revision:2},openingRows,bodyRows),null);
 assert.equal(resolveAttunedRestPlan(scope,openingRows.map((r,i)=>i===2?{...r,explicitConsent:false}:r),bodyRows),null);
 if(id==='dion'){
  assert.deepEqual(plan.selectedBodyRegions,['neck']);assert.ok(plan.closure.feedbackQuestion.includes({ru:'шея',en:'neck',es:'cuello'}[l]));
  assert.equal(resolveAttunedRestPlan(scope,openingRows,[]),null);
  assert.equal(resolveAttunedRestPlan(scope,openingRows,bodyRows.map((r,i)=>i===4?{...r,values:['no']}:r)),null);
  assert.equal(resolveAttunedRestPlan(scope,openingRows,bodyRows.map((r,i)=>i===4?{...r,sequence:22}:r)),null);
  assert.equal(bodyRelaxBlockCue(scope,bodyRows,1,{...pacer(scope,1,600000),lastCompletedBlock:0}),null);
  assert.equal(resolveGroundingFirstBodyPractice({id,releaseId:scope.releaseId},scope,bodyRows),null);
 }else{
  assert.equal(plan.selectedFocusId,s.choices[0].id);
  assert.equal(resolveAttunedRestPlan(scope,openingRows.map((r,i)=>i===3?{...r,focusId:'unknown'}:r),bodyRows),null);
  assert.equal(resolveAttunedRestPlan(scope,openingRows.map((r,i)=>i===3?{...r,outcome:'rest'}:r),bodyRows),null);
  assert.equal(bodyRelaxQuestion(scope,[]),null);
 }
 const b=attunedRestBudget(plan,plan.requiredPracticeMs+s.timing.closingReserveSeconds*1000);assert.equal(b.canStart,true);
 assert.equal(attunedRestBudget(plan,b.neededMs-1).canStart,false);
 }
});
test('all cues guard verified playback, open check-in, time budget, current scope and held admission',()=>{
 for(const l of locales)for(const id of GUIDED_IMMERSION_EDITORIAL_IDS)for(const format of ['express','depth']){
 const s=attunedRestScenario(id,l,format),{scope,openingRows,bodyRows}=evidence(id,l,format,s.choices[0]?.id);
 const plan=resolveAttunedRestPlan(scope,openingRows,bodyRows);assert.ok(plan);
 for(let beat=1;beat<=s.beats.length;beat++){
  const g=pacer(scope,beat,600000),c=attunedRestBeatCue(scope,openingRows,bodyRows,beat,g);
  if(!GUIDED_IMMERSION_EXISTING_COURSE_IDS.includes(id)||l==='es'){assert.equal(c,null);continue;}
  assert.ok(c);assert.equal(c.beat,beat);assert.ok(c.realtimeInput.text.endsWith(plan.beats[beat-1].text));
  for(const patch of [{paused:true},{stopped:true},{interrupted:true},{connected:false},{authorized:false},{checkInPending:true},{revision:2},{lastCompletedBeat:beat},{remainingMs:0}]){
   assert.equal(attunedRestBeatCue(scope,openingRows,bodyRows,beat,{...g,...patch}),null);
  }
  if(beat>1)for(const patch of [{previousAudioDrained:false},{previousQuietMs:0}])assert.equal(attunedRestBeatCue(scope,openingRows,bodyRows,beat,{...g,...patch}),null);
 }
 const completed={...scope,verified:true,paused:false,stopped:false,interrupted:false,connected:true,completedBeatIds:s.beats.map(b=>b.id),lastAudioDrained:true,actualAudioMs:s.timing.minPracticeSeconds*1000,actualQuietMs:0};
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,completed),true);
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,{...completed,actualAudioMs:0,actualQuietMs:900000}),false);
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,{...completed,lastAudioDrained:false}),false);
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,{...completed,completedBeatIds:completed.completedBeatIds.slice(1)}),false);
 }
});
