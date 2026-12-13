import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attunedRestScenario} from '../lib/coaching/express-relax-attuned-depth.mjs';
import {nativeAttunedRelaxProtocolFields,nativeAttunedRelaxCaptureInstruction} from '../lib/coaching/native-relax-attuned-capture.mjs';
import {createNativeRelaxRuntimeCapture} from '../lib/coaching/native-relax-capture-runtime.mjs';
import {submitAttunedRating} from '../lib/coaching/express-relax-private-rating.mjs';
const ids=['mira','max','harry','genie','alex','sofia','merlin','caesar'];
const make=(coachId='mira',locale='ru',format='depth')=>{
 const s=attunedRestScenario(coachId,locale,format),releaseId=s.releaseId;
 const spec={program:'anti-stress',courseSessionId:'anti_stress_mini',mode:'relax-preferences',compactExpress:true,protocolCourseId:'express-relax',protocolSessionId:'express_relax_'+coachId,version:'held-attuned-'+coachId,releaseId,coachId,locale};
 spec.fields=nativeAttunedRelaxProtocolFields(spec);
 const scope={releaseId,sessionId:'s',attemptId:'a',coachId,locale,revision:1,readinessVerified:true};
 const cap=createNativeRelaxRuntimeCapture('s',spec,()=>null,{attunedScope:scope});
 let tick=0;
 const deliver=(text,{audio=true,drain=true}={})=>{
  if(audio){cap.noteAudio();cap.playbackStart();}
  cap.observe({outputTranscription:{text,finished:true},turnComplete:true},++tick);
  if(audio&&drain)cap.playbackEnd();
 };
 const say=(text,{mic=true,final=true}={})=>cap.observe({inputTranscription:{text,finished:final},turnComplete:true},++tick,{humanSpeech:mic});
 const opening=i=>[s.opening[i].lead,s.opening[i].question].filter(Boolean).join(' ');
 const rate=(value,skip=false)=>{
  const assessment=cap.assessmentCheckpoint();
  return submitAttunedRating({spec,snapshot:cap.snapshot(),assessment,when:assessment?.when,value,skip,controller:{setTension:()=>true},onDecision:row=>{assert.equal(cap.submitAssessmentDecision(row),true);}});
 };
 return {cap,s,spec,scope,deliver,say,opening,rate};
};
test('all eight common scenario candidates in RU/EN and both formats follow five observed opening checkpoints',()=>{
 for(const id of ids)for(const locale of ['ru','en'])for(const format of ['express','depth']){
  const {cap,s,spec,scope,deliver,say,opening,rate}=make(id,locale,format),tag=id+'/'+locale+'/'+format;
  assert.ok(nativeAttunedRelaxCaptureInstruction(spec).includes(s.opening[1].question),tag+' instruction');
  assert.equal(cap.currentCheckpoint(),'current_state',tag);assert.ok(cap.startCue().realtimeInput.text.includes(s.opening[0].question),tag+' start');
  deliver(opening(2));say(locale==='ru'?'да':'yes');assert.equal(cap.snapshot().rows.length,0,tag+' out of order');
  for(const [i,answer] of [locale==='ru'?'немного напряжён':'a little tense',locale==='ru'?'да':'yes',locale==='ru'?'ну давай':'yes please',s.choices[0].label].entries()){
   deliver(opening(i));assert.ok(say(answer),tag+' answer '+i+' '+answer);assert.equal(cap.snapshot().rows.length,i+1,tag);
   assert.equal(cap.canPractice(),false,tag);assert.equal(cap.practiceCue(1,{}),null,tag);assert.ok(cap.verifiedContinuation(s.opening[i].id),tag+' continuation '+i);
  }
  deliver(opening(4));assert.ok(cap.assessmentCheckpoint(),tag+' assessment');
  say(locale==='ru'?'семь':'seven');assert.equal(cap.canPractice(),false,tag);
  assert.equal(rate(7),true,tag);assert.equal(cap.canPractice(),true,tag);assert.ok(!JSON.stringify(cap.snapshot()).includes('ratingValue'),tag);
  assert.equal(cap.verifiedContinuation('baseline_tension'),null,tag);
  const p={...scope,authorized:true,connected:true,paused:false,stopped:false,interrupted:false,checkInPending:false,lastCompletedBeat:0,admittedDurationSeconds:s.timing.durationSeconds,remainingMs:s.timing.durationSeconds*1000};
  assert.ok(cap.practiceCue(1,p),tag+' practice cue');assert.equal(cap.practiceCue(1,{...p,revision:2}),null,tag);
 }
});
test('caption-only question, missing playback drain, interim input and stale score cannot advance',()=>{
 const {cap,scope,deliver,say,opening,rate}=make();
 deliver(opening(0),{audio:false});say('спокойно');assert.equal(cap.snapshot().rows.length,0);
 deliver(opening(0),{drain:false});say('спокойно');assert.equal(cap.snapshot().rows.length,0);
 cap.playbackEnd();say('спокойно',{mic:false});assert.equal(cap.snapshot().rows.length,0);
 say('спокойно',{final:false});assert.equal(cap.snapshot().rows.length,0);
 say('спокойно');assert.equal(cap.snapshot().rows.length,1);
 deliver(opening(1));say('да');deliver(opening(2));say('да');deliver(opening(3));say('да');assert.equal(cap.currentCheckpoint(),'practice_focus');
 say('стул');assert.equal(cap.currentCheckpoint(),'baseline_tension');deliver(opening(4));
 const a=cap.assessmentCheckpoint();assert.ok(a);
 assert.equal(cap.submitAssessmentDecision({...scope,fieldId:'baseline_tension',sequence:a.sequence,verified:true,source:'private-ui',finalInput:true,outcome:'rated',ratingValue:5,ratingTarget:'focus:floor'}),false);
 assert.equal(cap.submitAssessmentDecision({...scope,attemptId:'old',fieldId:'baseline_tension',sequence:a.sequence,verified:true,source:'private-ui',finalInput:true,outcome:'skipped'}),false);
 assert.equal(rate(null,true),true);assert.equal(cap.canPractice(),true);
});
test('verified return and same-focus private rating precede separate change, state, feedback and finish',()=>{
 const {cap,s,scope,deliver,say,opening,rate}=make();
 for(const [i,a] of ['устал','да','да','стул'].entries()){deliver(opening(i));assert.ok(say(a));}
 deliver(opening(4));assert.equal(rate(8),true);
 assert.equal(cap.recordPracticeDelivery({...scope,attemptId:'old',verified:true,incompleteAcknowledged:true}),false);
 const d={...scope,verified:true,paused:false,stopped:false,interrupted:false,connected:true,completedBeatIds:s.beats.map(b=>b.id),lastAudioDrained:true,actualAudioMs:s.timing.minPracticeSeconds*1000,actualQuietMs:s.beats.reduce((a,b)=>a+b.quietAfterMs,0)};
 assert.equal(cap.recordPracticeDelivery(d),true);assert.equal(cap.canPractice(),false);assert.equal(cap.currentCheckpoint(),'return');
 deliver(s.closure.returnText);assert.equal(cap.currentCheckpoint(),'post_rating');
 assert.ok(cap.takeContinuation().realtimeInput.text.includes(s.closure.ratingInvitation));
 deliver(s.closure.ratingInvitation);assert.equal(rate(3),true);assert.deepEqual(cap.privateResult(),{before:8,after:3,delta:-5});
 assert.equal(cap.currentCheckpoint(),'change_observation');deliver(s.closure.finalStateQuestion);say('спокойнее');assert.equal(cap.currentCheckpoint(),'change_observation');
 deliver(s.closure.feedbackQuestion);say('стало легче');deliver(s.closure.finalStateQuestion);say('спокойно');deliver(s.closure.processFeedbackQuestion);say('приятный темп');
 assert.equal(cap.currentCheckpoint(),'finish');deliver(s.closure.finishQuestion);say('да');assert.equal(cap.currentCheckpoint(),'closed');
 assert.ok(!JSON.stringify(cap.snapshot()).includes('ratingValue'));assert.equal(cap.snapshot().rows.length,10);
});
test('missing scope, legacy resume and held admission are rejected',()=>{
 const {spec,scope}=make();
 assert.throws(()=>createNativeRelaxRuntimeCapture('s',spec,()=>null),/NATIVE_ATTUNED_RELAX_HELD/);
 assert.throws(()=>createNativeRelaxRuntimeCapture('s',spec,()=>null,{attunedScope:scope,resumeCursor:'practice_permission'}),/NATIVE_ATTUNED_RELAX_HELD/);
 assert.throws(()=>createNativeRelaxRuntimeCapture('s',{...spec,fields:spec.fields.slice(0,4)},()=>null,{attunedScope:scope}),/NATIVE_ATTUNED_RELAX_SPEC/);
 const held={...spec,coachId:'carmen'};held.fields=nativeAttunedRelaxProtocolFields(held);
 assert.throws(()=>createNativeRelaxRuntimeCapture('s',held,()=>null,{attunedScope:{...scope,coachId:'carmen'}}),/NATIVE_ATTUNED_RELAX_HELD/);
 const es={...spec,locale:'es'};es.fields=nativeAttunedRelaxProtocolFields(es);
 assert.throws(()=>createNativeRelaxRuntimeCapture('s',es,()=>null,{attunedScope:{...scope,locale:'es'}}),/NATIVE_ATTUNED_RELAX_HELD/);
});
