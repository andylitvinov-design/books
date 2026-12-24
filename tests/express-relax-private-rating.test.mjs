import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attunedRatingCheckpoint,submitAttunedRating,isAttunedRelaxRatingRelease} from '../lib/coaching/express-relax-private-rating.mjs';
const releaseId='express-antistress-20261212-attuned-depth',scope={releaseId,sessionId:'s',attemptId:'a',coachId:'mira',locale:'ru',revision:1},spec={releaseId,coachId:'mira',locale:'ru'},snapshot={id:'s',releaseId,coachId:'mira',locale:'ru'},assessment={scope,when:'before',sequence:5,target:'focus:chair',topic:'general'};
test('private rating uses existing reviewed controller and returns scoped evidence only after acceptance',()=>{
 const calls=[],rows=[],controller={setTension(...args){calls.push(args);return true}},onDecision=row=>rows.push(row);
 for(const value of [0,8,10])assert.equal(submitAttunedRating({spec,snapshot,assessment,when:'before',value,controller,onDecision}),true);
 assert.deepEqual(calls.map(x=>x.slice(1)),[['before',0,'general'],['before',8,'general'],['before',10,'general']]);
 assert.deepEqual(rows.map(x=>x.ratingValue),[0,8,10]);assert.ok(rows.every(x=>x.fieldId==='baseline_tension'&&x.ratingTarget==='focus:chair'&&x.source==='private-ui'&&x.finalInput&&x.verified));
 const after={...assessment,when:'after',sequence:9};
 assert.equal(submitAttunedRating({spec,snapshot,assessment:after,when:'after',value:3,controller,onDecision}),true);
 assert.equal(rows.at(-1).fieldId,'post_rating');
 const skipped=submitAttunedRating({spec,snapshot,assessment:after,when:'after',skip:true,controller,onDecision});
 assert.equal(skipped,true);assert.equal(rows.at(-1).outcome,'skipped');assert.equal(Object.hasOwn(rows.at(-1),'ratingValue'),false);assert.equal(calls.length,4);
});
test('stale scope, mismatched phase/target and failed saves produce no private decision',()=>{
 let writes=0,emits=0;
 const controller={setTension(){writes++;return false}},onDecision=()=>emits++;
 for(const a of [null,{...assessment,when:'after'},{...assessment,sequence:0},{...assessment,target:'body:neck',topic:'general'},{...assessment,target:'general',topic:'body'},{...assessment,scope:{...scope,sessionId:'old'}},{...assessment,scope:{...scope,releaseId:'old'}},{...assessment,scope:{...scope,coachId:'max'}},{...assessment,scope:{...scope,locale:'en'}},{...assessment,scope:{...scope,attemptId:''}},{...assessment,scope:{...scope,revision:0}}]){
  assert.equal(attunedRatingCheckpoint(spec,snapshot,a,'before'),null);
  assert.equal(submitAttunedRating({spec,snapshot,assessment:a,when:'before',value:3,controller,onDecision}),false);
 }
 for(const value of [-1,11,'3',NaN,null])assert.equal(submitAttunedRating({spec,snapshot,assessment,when:'before',value,controller,onDecision}),false);
 assert.equal(writes,0);assert.equal(submitAttunedRating({spec,snapshot,assessment,when:'before',value:3,controller,onDecision}),false);assert.equal(writes,1);assert.equal(emits,0);
 assert.equal(isAttunedRelaxRatingRelease('express-antistress-20261210-varied-rest'),false);
 assert.equal(attunedRatingCheckpoint(spec,snapshot,{...assessment,target:'body:neck,shoulders',topic:'body'},'before').fieldId,'baseline_tension');
});
