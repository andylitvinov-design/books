import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../lib/coaching/express-body-relax-assessment.mjs';
function contractTests(api,test,assert){
 const {bodyRelaxQuestion:q,resolveBodyRelaxPlan:plan,resolveGroundingFirstBodyPractice:practice,bodyRelaxBlockCue:cue}=api;
 const scope={releaseId:'express-antistress-20261210-grounding-first',sessionId:'s1',attemptId:'a1',coachId:'max',locale:'ru',revision:1,readinessVerified:true};
 function rows(s=scope,choices=[['neck','abdomen'],['legs'],['chair'],['neck'],['yes']]){
  const out=[];
  for(let i=0;i<choices.length;i++){
   const next=q(s,out);assert.ok(next);
   out.push({...s,...next,sequence:i+1,verified:true,finalHumanTurn:true,values:choices[i]});
  }
  return out;
 }
 const pacer=(s=scope,block=1)=>({...s,authorized:true,connected:true,paused:false,interrupted:false,stopped:false,lastCompletedBlock:block-1});
 test('open assessment is sequential and separate from readiness and practice consent',()=>{
  const e=rows();
  assert.deepEqual(e.map(x=>x.fieldId),['body_tension','body_ease','body_support','body_target','practice_permission']);
  assert.match(e[3].question,/шея.*живот/u);
  assert.match(e[4].question,/шея/u);
  assert.equal(q(scope,e),null);
  assert.equal(q({...scope,readinessVerified:false},[]),null);
  for(let i=0;i<5;i++)assert.equal(plan(scope,e.slice(0,i)),null);
 });
 test('neck chosen out of original options: no shoulders or abdomen imposed',()=>{
  const p=plan(scope,rows());assert.ok(p);assert.deepEqual(p.target,['neck']);
  assert.match(p.blocks[1],/шея/u);assert.match(p.feedbackQuestion,/шея/u);
  assert.ok(!p.blocks.join(' ').includes('плеч')&&!p.blocks.join(' ').includes('живот'));
  assert.ok(Object.isFrozen(p.blocks));
 });
 test('multiple explicitly selected areas and other region are supported',()=>{
  const p=plan(scope,rows(scope,[['feet','other'],['hands'],['floor'],['feet','other'],['yes']]));
  assert.deepEqual(p.target,['feet','other']);assert.match(p.blocks[1],/стопы.*другая согласованная область/u);
 });
 test('all three locale editions are separate and targeted',()=>{
  for(const [locale,word] of [['ru','шея'],['en','neck'],['es','cuello']]){
   const s={...scope,locale},p=plan(s,rows(s));
   assert.ok(p.blocks.every(b=>b.length>60));assert.ok(p.blocks[1].includes(word));assert.ok(p.feedbackQuestion.includes(word));
  }
 });
 test('no tension, no support, skip and unknown are valid only with separate chosen rest and consent',()=>{
  const e=rows(scope,[['none'],['unknown'],['skip'],['rest'],['yes']]);
  const p=plan(scope,e);assert.deepEqual(p.target,['rest']);
  assert.equal(plan(scope,e.slice(0,4)),null);assert.ok(!p.blocks[1].includes('плеч'));
 });
 test('no default yes, unreported target, ambiguous selection, or fabricated region',()=>{
  for(const values of [['yes'],['shoulders'],['neck','unknown'],['neck','neck'],['made_up'],[]]){
   const e=rows();e[3]={...e[3],values};assert.equal(plan(scope,e),null);assert.equal(q(scope,e.slice(0,4)),null);
  }
 });
 test('refusal or incomplete and unverified replies cannot authorize',()=>{
  for(const values of [['no'],['skip'],['unknown'],['yes','no'],[]]){
   const e=rows();e[4]={...e[4],values};assert.equal(plan(scope,e),null);
  }
  for(let i=0;i<5;i++)for(const patch of [{verified:false},{finalHumanTurn:false},{question:'wrong question'}]){
   const e=rows();e[i]={...e[i],...patch};assert.equal(plan(scope,e),null);
  }
 });
 test('attempt, locale, release and selection revision are binding',()=>{
  const e=rows();
  for(const patch of [{attemptId:'a2'},{sessionId:'s2'},{locale:'en'},{coachId:'mira'},{revision:2},{releaseId:'express-antistress-20261210-varied-rest'}])assert.equal(plan({...scope,...patch},e),null);
  const changed=rows({...scope,revision:2},[['neck','abdomen'],['legs'],['chair'],['abdomen'],['yes']]);
  assert.equal(plan({...scope,revision:2},[...changed.slice(0,4),e[4]]),null);
  assert.deepEqual(plan({...scope,revision:2},changed).target,['abdomen']);
 });
 test('wrong order, duplicate sequence and mixed none plus region rejected',()=>{
  const e=rows();assert.equal(plan(scope,[e[1],e[0],...e.slice(2)]),null);
  assert.equal(plan(scope,[e[0],{...e[1],sequence:1},...e.slice(2)]),null);
  assert.equal(plan(scope,[{...e[0],values:['none','neck']},...e.slice(1)]),null);
 });
 test('every initial and later cue needs current map, consent, current pacer and completed prior block',()=>{
  const e=rows();
  for(let b=1;b<=3;b++){
   assert.ok(cue(scope,e,b,pacer(scope,b)));
   assert.equal(cue(scope,e.slice(0,4),b,pacer(scope,b)),null);
   for(const patch of [{authorized:false},{connected:false},{paused:true},{interrupted:true},{stopped:true},{revision:2},{lastCompletedBlock:b}]){
    assert.equal(cue(scope,e,b,{...pacer(scope,b),...patch}),null);
   }
  }
 });
 test('grounding-first adapter replaces stock blocks only with verified personalized plan',()=>{
  const p={id:'max',releaseId:scope.releaseId,blocks:['fixed shoulders','fixed shoulders','fixed shoulders']};
  assert.equal(practice(p,scope,[]),null);
  assert.equal(practice({...p,id:'mira'},scope,rows()),null);
  const out=practice(p,scope,rows());assert.ok(out.requiresBodyAssessment);assert.ok(!out.blocks.join(' ').includes('fixed shoulders'));assert.match(out.blocks[1],/шея/u);
 });
}
contractTests(api,test,assert);
