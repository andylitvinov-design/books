import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ATTUNED_DEPTH_RELEASE,attunedRestScenario,resolveAttunedRestPlan,attunedRestBudget,attunedRestBeatCue,attunedRestDeliveryComplete,attunedRestClosingStep,attunedRestTensionResult} from '../lib/coaching/express-relax-attuned-depth.mjs';
import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_EDITORIAL_IDS,GUIDED_IMMERSION_EXISTING_COURSE_IDS} from '../lib/coaching/express-relax-guided-immersion.mjs';
import {EXPRESS_OPENING_PHASE_IDS} from '../lib/coaching/express-relax-opening-standard.mjs';
import {bodyRelaxQuestion,bodyRelaxBlockCue,resolveGroundingFirstBodyPractice} from '../lib/coaching/express-body-relax-assessment.mjs';
const locales=['ru','en','es'];
function evidence(id,locale,format,focusId){
 const s=attunedRestScenario(id,locale,format);
 const scope={releaseId:s.releaseId,coachId:id,locale,sessionId:'s',attemptId:'a',revision:1,readinessVerified:true};
 const openingRows=EXPRESS_OPENING_PHASE_IDS.map((fieldId,i)=>({...scope,fieldId,sequence:[1,2,3,20,21][i],source:'human',verified:true,finalHumanTurn:true,outcome:['answered','aligned','accepted',focusId==='rest'?'rest':'selected','described'][i],explicitConsent:i===2,explicitFocus:i===3,focusId:i===3?focusId:undefined,bodyAssessmentVerified:s.requiresBodyAssessment&&i===3}));
 const bodyRows=[];
 if(s.requiresBodyAssessment)for(const [i,values] of [['neck','abdomen'],['legs'],['chair'],['neck'],['yes']].entries()){const q=bodyRelaxQuestion(scope,bodyRows);assert.ok(q);bodyRows.push({...scope,...q,sequence:5+i,verified:true,finalHumanTurn:true,values});}
 return {scope,openingRows,bodyRows};
}
const pacer=(scope,beat,remainingMs)=>{const s=attunedRestScenario(scope.coachId,scope.locale,scope.releaseId===ATTUNED_DEPTH_RELEASE?'depth':'express');return {...scope,authorized:true,connected:true,paused:false,interrupted:false,stopped:false,checkInPending:false,checkInContinued:true,lastCompletedBeat:beat-1,previousAudioDrained:true,previousQuietMs:s.beats[beat-2]?.quietAfterMs??0,remainingMs:Math.min(remainingMs,s.timing.durationSeconds*1000),admittedDurationSeconds:s.timing.durationSeconds};};
test('all twelve coaches have individual complete three-language deep scripts and midpoint check-in, plus a distinct short edition',()=>{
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
  assert.equal(s.checkIn.afterBeat,7);assert.equal(x.checkIn.afterBeat,5);
  assert.ok(s.closure.returnText.length>45&&s.closure.feedbackQuestion.includes('?')&&s.closure.finishQuestion.includes('?')&&s.closure.privateNumeric);
  assert.equal(s.timing.durationSeconds,['genie','dion'].includes(id)?720:600);assert.equal(x.timing.durationSeconds,480);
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
 if(id==='dion'&&(f==='depth'||l==='es')){
  assert.deepEqual(plan.selectedBodyRegions,['neck']);assert.ok(plan.closure.feedbackQuestion.includes({ru:'шея',en:'neck',es:'cuello'}[l]));
  assert.equal(resolveAttunedRestPlan(scope,openingRows,[]),null);
  assert.equal(resolveAttunedRestPlan(scope,openingRows,bodyRows.map((r,i)=>i===4?{...r,values:['no']}:r)),null);
  assert.equal(resolveAttunedRestPlan(scope,openingRows,bodyRows.map((r,i)=>i===4?{...r,sequence:22}:r)),null);
  assert.equal(bodyRelaxBlockCue(scope,bodyRows,1,{...pacer(scope,1,600000),lastCompletedBlock:0}),null);
  assert.equal(resolveGroundingFirstBodyPractice({id,releaseId:scope.releaseId},scope,bodyRows),null);
 }else{
  assert.equal(plan.selectedFocusId,s.choices[0].id);
  assert.equal(resolveAttunedRestPlan(scope,openingRows.map((r,i)=>i===3?{...r,focusId:'unknown'}:r),bodyRows),null);
  assert.equal(resolveAttunedRestPlan(scope,openingRows.map((r,i)=>i===3?{...r,outcome:s.choices[0].id==='rest'?'selected':'rest'}:r),bodyRows),null);
  if(id!=='dion')assert.equal(bodyRelaxQuestion(scope,[]),null);
  else {
   assert.equal(plan.selectedBodyRegions,null);
   assert.equal(plan.requiresBodyAssessment,false);
  }
 }
 const need=plan.requiredPracticeMs+s.timing.closingReserveSeconds*1000,b=attunedRestBudget(plan,Math.min(need,plan.timing.durationSeconds*1000));assert.equal(b.canStart,need<=plan.timing.durationSeconds*1000);
 assert.equal(attunedRestBudget(plan,Math.min(need-1,plan.timing.durationSeconds*1000)).canStart,false);
 assert.equal(attunedRestBudget(plan,plan.timing.durationSeconds*1000+1),null);
 }
});
test('all cues guard verified playback, open check-in, time budget, current scope and held admission',()=>{
 for(const l of locales)for(const id of GUIDED_IMMERSION_EDITORIAL_IDS)for(const format of ['express','depth']){
 const s=attunedRestScenario(id,l,format),{scope,openingRows,bodyRows}=evidence(id,l,format,s.choices[0]?.id);
 const plan=resolveAttunedRestPlan(scope,openingRows,bodyRows);assert.ok(plan);
 for(let beat=1;beat<=s.beats.length;beat++){
  const g=pacer(scope,beat,plan.timing.durationSeconds*1000),c=attunedRestBeatCue(scope,openingRows,bodyRows,beat,g);
  const newStandard=format==='express'&&['carmen','cleopatra','dion'].includes(id);
  if(l==='es'||(!GUIDED_IMMERSION_EXISTING_COURSE_IDS.includes(id)&&!newStandard)){assert.equal(c,null);continue;}
  assert.ok(c);assert.equal(c.beat,beat);assert.ok(c.realtimeInput.text.endsWith(plan.beats[beat-1].text));
  for(const patch of [{paused:true},{stopped:true},{interrupted:true},{connected:false},{authorized:false},{checkInPending:true},{revision:2},{lastCompletedBeat:beat},{remainingMs:0},{admittedDurationSeconds:1},{remainingMs:plan.timing.durationSeconds*1000+1}]){
   assert.equal(attunedRestBeatCue(scope,openingRows,bodyRows,beat,{...g,...patch}),null);
  }
  if(beat>plan.checkIn.afterBeat)assert.equal(attunedRestBeatCue(scope,openingRows,bodyRows,beat,{...g,checkInContinued:false}),null);
  if(beat>1)for(const patch of [{previousAudioDrained:false},{previousQuietMs:0}])assert.equal(attunedRestBeatCue(scope,openingRows,bodyRows,beat,{...g,...patch}),null);
 }
 const completed={...scope,verified:true,paused:false,stopped:false,interrupted:false,connected:true,checkInContinued:true,completedBeatIds:s.beats.map(b=>b.id),lastAudioDrained:true,actualAudioMs:plan.timing.minPracticeSeconds*1000,actualQuietMs:plan.beats.reduce((a,b)=>a+b.quietAfterMs,0)};
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,completed),true);
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,{...completed,actualAudioMs:0,actualQuietMs:900000}),false);
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,{...completed,lastAudioDrained:false}),false);
 assert.equal(attunedRestDeliveryComplete(scope,openingRows,bodyRows,{...completed,completedBeatIds:completed.completedBeatIds.slice(1)}),false);
 }
});

test('chosen scene and simple rest are distinct; no unexpected long gap or duration bypass',()=>{
 for(const l of locales)for(const id of ['genie','diana']){
  const a=id==='genie'?'garden':'forest',b='shore',x=evidence(id,l,'depth',a),y=evidence(id,l,'depth',b),z=evidence(id,l,'depth','rest');
  const px=resolveAttunedRestPlan(x.scope,x.openingRows,x.bodyRows),py=resolveAttunedRestPlan(y.scope,y.openingRows,y.bodyRows),pz=resolveAttunedRestPlan(z.scope,z.openingRows,z.bodyRows);
  assert.ok(px&&py&&pz);assert.ok(px.beats[1].text!==py.beats[1].text&&px.beats[5].text!==py.beats[5].text&&px.beats[9].text!==py.beats[9].text);assert.ok(px.beats[1].text!==pz.beats[1].text);assert.ok(pz.beats.every(v=>!/[{}]/.test(v.text)));
 }
 const x=evidence('mira','ru','depth','chair'),g=pacer(x.scope,2,540000),late={...g,previousQuietMs:45000};
 assert.ok(attunedRestBeatCue(x.scope,x.openingRows,x.bodyRows,2,g));
 assert.equal(attunedRestBeatCue(x.scope,x.openingRows,x.bodyRows,2,late),null);
 assert.equal(attunedRestBeatCue(x.scope,x.openingRows,x.bodyRows,2,{...late,recovery:{...x.scope,revision:2,verified:true,previousBeatId:1,statusDelivered:true}}),null);
 assert.ok(attunedRestBeatCue(x.scope,x.openingRows,x.bodyRows,2,{...late,recovery:{...x.scope,verified:true,previousBeatId:1,statusDelivered:true}}));
});
test('closing stages are separately verified, with no claimed full result on early interruption',()=>{
 for(const l of locales)for(const id of GUIDED_IMMERSION_EDITORIAL_IDS){
  const s=attunedRestScenario(id,l),{scope,openingRows,bodyRows}=evidence(id,l,'depth',s.choices[0]?.id);
  const plan=resolveAttunedRestPlan(scope,openingRows,bodyRows);
  const delivery={...scope,verified:true,paused:false,stopped:false,interrupted:false,connected:true,checkInContinued:true,completedBeatIds:plan.beats.map(b=>b.id),lastAudioDrained:true,actualAudioMs:plan.timing.minPracticeSeconds*1000,actualQuietMs:plan.beats.reduce((a,b)=>a+b.quietAfterMs,0)};
  const rows=[];
  for(const [i,fieldId] of ['return','post_rating','change_observation','final_state','feedback','finish'].entries()){
   assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,rows).id,fieldId);
   const r={...scope,fieldId,sequence:30+i,verified:true,source:i===0?'player':i===1?'private-ui':'human',audioDrained:i===0,finalHumanTurn:i>=2,finalInput:i===1,outcome:i===0?undefined:i===1?'skipped':i===5?'accepted':'answered',explicitConsent:i===5};
   assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,[...rows,{...r,verified:false}]),null);rows.push(r);
  }
  assert.deepEqual(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,rows),{id:'closed',completePractice:true});
  assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,rows.map((r,i)=>i===5?{...r,explicitConsent:false}:r)),null);
  const incomplete={...delivery,completedBeatIds:[],actualAudioMs:0,actualQuietMs:0,incompleteAcknowledged:true};
  assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,incomplete,[]).completePractice,false);
  assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,{...incomplete,incompleteAcknowledged:false},[]),null);
 }
});

test('same-target private tension scores, signed delta, separate final state and process feedback',()=>{
 for(const locale of locales)for(const id of GUIDED_IMMERSION_EDITORIAL_IDS)for(const format of ['express','depth']){
  const s=attunedRestScenario(id,locale,format),{scope,openingRows,bodyRows}=evidence(id,locale,format,s.choices[0]?.id);
  openingRows[4]={...openingRows[4],source:'private-ui',finalInput:true,outcome:'rated',ratingValue:8,ratingTarget:'general'};
  const plan=resolveAttunedRestPlan(scope,openingRows,bodyRows);
  const delivery={...scope,verified:true,incompleteAcknowledged:true};
  const returned={...scope,fieldId:'return',sequence:30,verified:true,source:'player',audioDrained:true};
  const rating={...scope,fieldId:'post_rating',sequence:31,verified:true,source:'private-ui',finalInput:true,outcome:'rated',ratingValue:3,ratingTarget:'general'};
  assert.ok(plan);
  assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,[returned]).id,'post_rating');
  for(const [score,delta] of [[3,-5],[8,0],[10,2],[0,-8]]){
   const r={...rating,ratingValue:score};
   assert.deepEqual(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[returned,r]),{before:8,after:score,delta});
   assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,[returned,r]).id,'change_observation');
  }
  assert.deepEqual(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[returned,{...rating,outcome:'skipped'}]),{before:8,after:null,delta:null});
  assert.equal(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[returned,{...rating,ratingValue:11}]),null);
  assert.equal(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[returned,{...rating,ratingValue:'3'}]),null);
  assert.equal(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[returned,{...rating,attemptId:'stale'}]),null);
  assert.equal(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[returned,{...rating,source:'human'}]),null);
  assert.equal(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[rating,returned]),null);
  const target=plan.selectedBodyRegions?.length?'body:'+plan.selectedBodyRegions.slice().sort().join(','):'focus:'+plan.selectedFocusId;
  assert.equal(attunedRestTensionResult(scope,openingRows,bodyRows,delivery,[returned,{...rating,ratingTarget:target}]),null);
  const missing=openingRows.map((r,i)=>i===4?{...r,outcome:'skipped'}:r);
  assert.deepEqual(attunedRestTensionResult(scope,missing,bodyRows,delivery,[returned,rating]),{before:null,after:3,delta:null});
  const change={...scope,fieldId:'change_observation',sequence:32,verified:true,source:'human',finalHumanTurn:true,outcome:'answered'};
  assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,[returned,rating,change]).id,'final_state');
  assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,[returned,rating,change,{...change,fieldId:'feedback',sequence:33}]),null);
  const state={...change,fieldId:'final_state',sequence:33};
  assert.equal(attunedRestClosingStep(scope,openingRows,bodyRows,delivery,[returned,rating,change,state]).id,'feedback');
 }
});

test('all admitted Carmen and Cleopatra choices fit both express halves and leave time for closing',()=>{
 for(const id of ['carmen','cleopatra'])for(const locale of ['ru','en']){
  const s=attunedRestScenario(id,locale,'express');
  assert.equal(s.status,'course');
  assert.equal(attunedRestScenario(id,locale,'depth').status,'admission-held');
  for(const {id:focus} of s.choices){
   const {scope,openingRows,bodyRows}=evidence(id,locale,'express',focus);
   const plan=resolveAttunedRestPlan(scope,openingRows,bodyRows);
   assert.equal(plan.selectedFocusId,focus);
   assert.equal(plan.checkIn.afterBeat,5);
   assert.ok(plan.estimateMs>=plan.timing.minPracticeSeconds*1000,JSON.stringify({id,locale,focus}));
   assert.ok(plan.plannedSlackMs>=10000,JSON.stringify({id,locale,focus}));
   const next=plan.checkIn.afterBeat+1,g=pacer(scope,next,360000);
   assert.equal(attunedRestBeatCue(scope,openingRows,bodyRows,next,{...g,checkInContinued:false}),null);
   assert.ok(attunedRestBeatCue(scope,openingRows,bodyRows,next,g));
  }
 }
});
