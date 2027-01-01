import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveLicensedSourceFrame as resolve,assessLicensedSourceFrame as assess} from '../lib/mandala/free-film-source-clock.mjs';
const plan={durationSeconds:10,shots:[0,2.51,5,7.5].map((startSeconds,i)=>({sceneId:String(i),startSeconds,durationSeconds:2.5}))};
test('tolerated rounding cannot leave a gap in the scene clock',()=>{
 const f=resolve(plan,2.505,20);
 assert.equal(f.sceneId,'1');assert.ok(Math.abs(f.stageSeconds-.005)<1e-8);
});
test('rounded overlap selects the correct cumulative scene',()=>{
 const p={...plan,shots:plan.shots.map((s,i)=>i===1?{...s,startSeconds:2.49}:s)};
 const f=resolve(p,2.505,20);assert.equal(f.sceneId,'1');assert.ok(Math.abs(f.stageSeconds-.005)<1e-8);
});
test('tolerated final rounding stays in last scene, not a missing frame',()=>{
 const p={...plan,durationSeconds:10.01,shots:plan.shots.map((s,i)=>({...s,startSeconds:i*2.5}))};
 const f=resolve(p,10.005,20);assert.equal(f.sceneId,'3');assert.ok(f.stageSeconds<2.5);
});
test('large discontinuities still fail closed',()=>{
 const p={...plan,shots:plan.shots.map((s,i)=>i===1?{...s,startSeconds:2.6}:s)};
 assert.throws(()=>resolve(p,2.51,20),/invalid_licensed_source_clock/);
});
const frame=resolve(plan,1,20);
const video={readyState:2,videoWidth:640,videoHeight:360,currentTime:1,seeking:false};
test('missing or non-finite native decoder dimensions never count as ready',()=>{
 for(const bad of [{readyState:NaN},{videoWidth:NaN},{videoHeight:undefined}])
  assert.equal(assess({...video,...bad},frame).status,'unavailable');
});
test('invalid source clock data cannot produce a ready NaN drift',()=>{
 for(const bad of [{sourceInSeconds:undefined},{sourceInSeconds:NaN},{expectedSourceSeconds:99},{sourceInSeconds:-1}])
  assert.throws(()=>assess(video,{...frame,...bad}),/invalid_licensed_source_clock/);
});
test('valid decoder and seek still preserve existing contract',()=>{
 assert.equal(assess(video,frame).status,'ready');
 assert.equal(assess({...video,seeking:true},frame).status,'waiting');
});
