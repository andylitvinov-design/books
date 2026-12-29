import {test} from 'node:test';
import assert from 'node:assert/strict';
import {attunedRestScenario,resolveAttunedRestPlan,attunedRestDeliveryComplete,attunedRestBeatCue} from '../lib/coaching/express-relax-attuned-depth.mjs';
import {nativeAttunedRelaxProtocolFields,nativeAttunedRelaxCaptureInstruction} from '../lib/coaching/native-relax-attuned-capture.mjs';
import {createNativeRelaxRuntimeCapture} from '../lib/coaching/native-relax-capture-runtime.mjs';
import {submitAttunedRating} from '../lib/coaching/express-relax-private-rating.mjs';
import {createNativePracticeCueWatchdog} from '../lib/coaching/anti-stress-guided-voice.mjs';
import {createExpressLivePracticeGate} from '../lib/coaching/express-live-practice-selection.mjs';
import {nativeAttunedRelaxReviewSpec,matchNativeRehearsalQuestion,nativeDraftReviewCandidate} from '../lib/coaching/native-rehearsal-protocol.mjs';
const ids=['mira','max','harry','genie','alex','sofia','merlin','caesar'];
const make=(coachId='mira',locale='ru',format='depth')=>{
 const s=attunedRestScenario(coachId,locale,format),releaseId=s.releaseId;
 const spec=nativeAttunedRelaxReviewSpec(coachId,locale,releaseId);
 const scope={releaseId,sessionId:'s',attemptId:'a',coachId,locale,revision:1,readinessVerified:true};
 const cap=createNativeRelaxRuntimeCapture('s',spec,matchNativeRehearsalQuestion,{attunedScope:scope});
 let tick=0;
 const deliver=(text,{audio=true,drain=true}={})=>{
  if(audio){cap.noteAudio();cap.playbackStart();}
  cap.observe({outputTranscription:{text,finished:true},turnComplete:true},++tick);
  if(audio&&drain)cap.playbackEnd();
 };
 const say=(text,{mic=true,final=true,markerless=false,turnComplete=true}={})=>cap.observe({inputTranscription:{text,...(markerless?{}:{finished:final})},turnComplete},++tick,{humanSpeech:mic});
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
 const d={...scope,verified:true,paused:false,stopped:false,interrupted:false,connected:true,checkInContinued:true,completedBeatIds:s.beats.map(b=>b.id),lastAudioDrained:true,actualAudioMs:s.timing.minPracticeSeconds*1000,actualQuietMs:s.beats.reduce((a,b)=>a+b.quietAfterMs,0)};
 assert.equal(cap.recordPracticeDelivery(d),false);
 assert.ok(cap.beginPracticeCheckIn());deliver(s.checkIn.question);assert.ok(say('продолжим'));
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

test('Caesar accepts the actual voice choices he invites and a private scale read as digits',()=>{
 for(const locale of ['ru','en']){
  const ru=locale==='ru';
  for(const [index,choice] of (ru?['наблюдение','решения','просто отдохнуть']:['monitoring','decisions','simply rest']).entries()){
   const {s,cap,deliver,opening,say,rate}=make('caesar',locale,'express');
   const warm=ru?'Понимаю вас. ':'I hear you. ';
   deliver(opening(0));assert.ok(say(ru?'устал':'tired'));
   deliver(warm+opening(1).replace(';',','));assert.ok(say(ru?'мне подходит':'sounds good'));
   deliver(warm+opening(2));assert.ok(say(ru?'Давайте попробуем.':'Let’s try.'));
   deliver(opening(3));assert.equal(say(ru?'решения или наблюдение':'monitoring or decisions'),null);
   assert.equal(say(choice).rows.at(-1).value,s.choices[index].label);
   deliver(opening(4).replace(ru?'нуля до десяти':'zero to ten',ru?'0 до 10':'0 to 10'));
   assert.equal(cap.assessmentCheckpoint()?.target,index===2?'general':'focus:'+s.choices[index].id);
   assert.equal(rate(6),true);assert.equal(cap.canPractice(),true);
  }
 }
});

test('only a sent, unverified application checkpoint may be repeated once after a silent turn',()=>{
 for(const locale of ['ru','en']){
  const {cap,opening,say,deliver}=make('caesar',locale,'express');
  cap.startCue();cap.observe({turnComplete:true},1);
  assert.equal(cap.currentCheckpoint(),'current_state');
  assert.ok(cap.nextCorrection()?.realtimeInput.text.includes(opening(0)));
  cap.observe({turnComplete:true},2);
  assert.equal(cap.nextCorrection(),null);
  assert.equal(say(locale==='ru'?'да':'yes'),null);
  deliver(opening(0));assert.ok(say(locale==='ru'?'устал':'tired'));
  assert.ok(cap.takeContinuation().realtimeInput.text.includes(opening(1)));
  deliver(opening(1),{drain:false});
  assert.equal(cap.nextCorrection(),null);
  cap.playbackEnd();assert.ok(say(locale==='ru'?'да':'yes'));
  assert.ok(cap.takeContinuation().realtimeInput.text.includes(opening(2)));
  deliver(opening(2));assert.equal(say(locale==='ru'?'нет':'no'),null);
  assert.match(cap.nextCorrection().realtimeInput.text,/accept the refusal/u);
  assert.equal(cap.nextCorrection(),null);assert.equal(cap.canPractice(),false);
 }
});

test('watchdog retries only a silent authorized beat and rechecks its actual remaining budget',()=>{
 for(const mode of ['retry','late','cancelled','wrong']){
  const {cap,s,deliver,opening,say,rate}=make('caesar','ru','express');
  for(const [i,v] of ['устал','да','да','решения'].entries()){
   deliver(opening(i));assert.ok(say(v));
  }
  deliver(opening(4));assert.ok(rate(null,true));cap.takeContinuation();
  const p=cap.practicePacer,w=createNativePracticeCueWatchdog();
  const cue=p.nextCue(1000,80,400);assert.ok(p.ownsCue(cue));
  w.arm(cue,1000);assert.equal(p.retryAuthorized(cue,80,400),false);
  p.observe({turnComplete:true,...(mode==='wrong'?{outputTranscription:{text:'Другая реплика'}}:{})},1200,80,400,false,true);
  w.complete(1200);
  const retry=w.poll(2100,true);
  assert.equal(retry.cue,cue);
  if(mode==='cancelled')p.reset();
  assert.equal(p.retryAuthorized(structuredClone(cue),81,399),false);
  assert.equal(p.retryAuthorized(cue,81,mode==='late'?60:399),mode==='retry');
  assert.equal(p.retryAuthorized(cue,81,399),false);
  if(mode==='retry'){
   p.noteAudio();p.playbackStart(2500);
   p.observe({outputTranscription:{text:cue.realtimeInput.text.split('Do not read this control event. ').at(-1)},turnComplete:true},4100);
   p.playbackEnd(7000);
   assert.equal(p.quietRemainingMs(7000),s.beats[0].quietAfterMs);
  }else{
   assert.equal(cap.currentCheckpoint(),'return');
   assert.equal(cap.snapshot().incompletePractice,true);
  }
 }
});

test('a guided live selection never falls back to the Daybook roster or grants a stale release',()=>{
 const {cap,spec,deliver,opening,say,rate}=make('caesar','en','express');
 for(const [i,v] of ['tired','yes','yes','decisions'].entries()){
  deliver(opening(i));assert.ok(say(v));
 }
 deliver(opening(4));assert.ok(rate(null,true));cap.takeContinuation();
 const guidedCue=cap.practicePacer.nextCue(1000,80,400);
 const timing={guidedCue,elapsedSeconds:80,remainingSeconds:400};
 const history={complete:true,discomfortPracticeIds:[]};
 const gate=(patch={},memory=history)=>createExpressLivePracticeGate({spec:{...spec,...patch},capture:cap,memory});
 assert.equal(gate()(timing),guidedCue);
 for(const patch of [{releaseId:'legacy'},{version:'held'},{voicePlan:{durationSeconds:180}},{protocolSessionId:'anti_stress_mini_caesar'},{locale:'es'}]){
  assert.equal(gate(patch)(timing),null);
 }
 for(const memory of [null,{...history,complete:false},{...history,discomfortPracticeIds:['express_relax_caesar']},
  {...history,preferredPracticeIds:['unknown']},{...history,avoidRepeatPracticeIds:['express_relax_caesar']}]){
  assert.equal(gate({},memory)(timing),null);
 }
 assert.equal(gate()({...timing,remainingSeconds:120}),null);
 assert.equal(gate()({...timing,guidedCue:structuredClone(guidedCue)}),null);
});

test('attuned state uses one question binding in live capture and raw replay without extending consent',()=>{
 for(const id of ids)for(const locale of ['ru','en'])for(const format of ['express','depth']){
  const {cap,spec,deliver,say}=make(id,locale,format),ru=locale==='ru';
  const q=ru?'Как вы себя чувствуете в начале нашей встречи?':'How are you feeling at the start of our session?';
  const spoken=(ru?'Рад нашей встрече. ':'I am glad we met. ')+q.slice(0,-1);
  const reply=ru?'Хорошо себя чувствую.':"I'm good.";
  assert.equal(matchNativeRehearsalQuestion(spec,spoken)?.id,'current_state');
  const row=nativeDraftReviewCandidate(spec,spoken,reply);
  assert.equal(row?.value,ru?'Хорошее самочувствие':'Feeling good');
  deliver(spoken,{audio:false});assert.equal(say(reply),null);
  deliver(spoken,{drain:false});assert.equal(say(reply),null);
  cap.playbackEnd();assert.equal(say(reply,{mic:false}),null);
  assert.deepEqual(say(reply)?.rows,[row]);
  assert.equal(cap.currentCheckpoint(),'method_resonance');
  assert.equal(cap.canPractice(),false);
 }
});
test('wrong-language speech is not a neutral attuned state or an inferred permission',()=>{
 const {cap,spec,deliver,opening,say}=make('mira','en','express');
 const q=spec.fields[0].question;
 assert.equal(nativeDraftReviewCandidate(spec,q,'Errei. Tá bom.'),null);
 deliver(opening(0));assert.equal(say('Errei. Tá bom.'),null);
 assert.equal(cap.currentCheckpoint(),'current_state');
 assert.equal(cap.canPractice(),false);
 assert.ok(say("I'm okay.")?.rows.length);
 assert.equal(cap.currentCheckpoint(),'method_resonance');
 assert.equal(cap.canPractice(),false);
});

test('a paraphrased method lead does not freeze stage two, and its answer never grants practice consent',()=>{
 const {cap,s,deliver,say,opening}=make('mira','ru','express')
 deliver(opening(0));assert.ok(say('как-то жестковато'))
 assert.equal(cap.currentCheckpoint(),'method_resonance')
 deliver('Например, ' + s.opening[1].question)
 assert.equal(say('ну давай'),null)
 assert.equal(cap.currentCheckpoint(),'method_resonance')
 deliver('Начнём с того, что сейчас поддерживает вас. '+s.opening[1].question)
 assert.ok(say('ну давай'))
 assert.equal(cap.currentCheckpoint(),'practice_permission')
 assert.equal(cap.snapshot().rows.some(x=>x.fieldId==='practice_permission'),false)
 assert.equal(cap.canPractice(),false)
 deliver(opening(2));assert.ok(say('ну давай'))
 assert.equal(cap.currentCheckpoint(),'practice_focus')
})

function setupPermission(locale='ru',delivery='complete',coach='mira'){
 const session=make(coach,locale,'express');
 const {cap,deliver,say,opening}=session;
 deliver(opening(0));say(locale==='ru'?'немного напряжён':'a little tense');
 deliver(opening(1));say(locale==='ru'?'да':'yes');
 assert.equal(cap.currentCheckpoint(),'practice_permission');
 if(delivery!=='none')deliver(opening(2),{audio:delivery!=='silent',drain:delivery!=='undrained'});
 return session;
}
for(const phrase of ['ну давай','Ну, давай!','ну давайте.','Ну, давай здесь.','Давай здесь'])test('settled markerless permission: '+phrase,()=>{
 const {cap,say}=setupPermission();say(phrase,{markerless:true});
 assert.equal(cap.currentCheckpoint(),'practice_focus');
 assert.equal(cap.snapshot().rows.filter(row=>row.fieldId==='practice_permission').length,1);
 assert.equal(cap.canPractice(),false);
});
for(const coach of ['dion','carmen','cleopatra'])test('module coach exact heard phrase in both finalized and settled mic turns: '+coach,()=>{
 for(const markerless of [false,true]){
  const {cap,say}=setupPermission('ru','complete',coach);
  assert.ok(say('Ну, давай здесь.',{markerless}));
  assert.equal(cap.currentCheckpoint(),'practice_focus');
  assert.equal(cap.snapshot().rows.filter(r=>r.fieldId==='practice_permission').length,1);
  assert.equal(cap.canPractice(),false,'focus and rating still required');
 }
});
for(const [label,phrase,options,delivery] of [
 ['partial','ну давай',{finished:false}],['unfinished turn','ну давай',{turnComplete:false}],['no mic','ну давай',{mic:false}],
 ['no invitation','ну давай',{},'none'],['silent question','ну давай',{},'silent'],['undrained audio','ну давай',{},'undrained'],
 ['question','Ну, давай?',{}],['quoted response','«Ну давай»',{}],['qualified response','Ну давай, хотя я не уверен',{}],
 ['here question','Ну, давай здесь?',{}],['here quoted','«Ну давай здесь»',{}],['here refusal','Нет, давай здесь',{}],['here no mic','Ну давай здесь',{mic:false}],['here undrained','Ну давай здесь',{},'undrained'],['rating','7',{}],['explicit refusal','нет',{finished:true}]
])test('permission does not infer consent from '+label,()=>{
 const {cap,say}=setupPermission('ru',delivery);say(phrase,{markerless:options.finished===undefined,...options,final:options.finished});
 assert.equal(cap.snapshot().rows.some(row=>row.fieldId==='practice_permission'),false);
 assert.equal(cap.canPractice(),false);
});
test('existing English explicit invitation response still advances only to the choice',()=>{
 const {cap,say}=setupPermission('en');say("Let's do it",{markerless:true});
 assert.equal(cap.currentCheckpoint(),'practice_focus');
 assert.equal(cap.canPractice(),false);
});

function arriveAtMidpoint(locale='ru'){
 const {cap,s,scope,deliver,say,opening,rate}=make('mira',locale,'express');
 const choice=s.choices[0];
 const answers=[locale==='ru'?'немного напряжён':'a little tense',locale==='ru'?'да':'yes',locale==='ru'?'ну давай':'yes please',choice.label];
 answers.forEach((reply,i)=>{deliver(opening(i));assert.ok(say(reply))});
 deliver(opening(4));assert.ok(rate(null,true));assert.equal(cap.canPractice(),true);cap.takeContinuation();
 const rows=s.opening.map(({id:fieldId},i)=>({...scope,fieldId,sequence:i+1,verified:true,source:i===4?'private-ui':'human',finalHumanTurn:i!==4,finalInput:i===4,outcome:['answered','aligned','accepted',choice.id==='rest'?'rest':'selected','skipped'][i],...(i===2?{explicitConsent:true}:i===3?{explicitFocus:true,focusId:choice.id}:{})}));
 const plan=resolveAttunedRestPlan(scope,rows,[]);
 let now=0;const p=cap.practicePacer;
 for(let i=0;i<plan.checkIn.afterBeat;i++){
  const beat=plan.beats[i];
  const cue=p.nextCue(now,now/1000,s.timing.durationSeconds-now/1000);
  assert.ok(cue?.realtimeInput.text.endsWith(beat.text),'beat '+(i+1));
  p.noteAudio();p.playbackStart(now+1);now+=Math.ceil(beat.text.split(/\s+/).length*60000/plan.timing.planningWpm)+1;
  p.observe({outputTranscription:{text:beat.text,finished:true},turnComplete:true},now,now/1000,s.timing.durationSeconds-now/1000);
  p.playbackEnd(now);
  assert.equal(p.nextCue(now+beat.quietAfterMs-1,(now+beat.quietAfterMs-1)/1000,s.timing.durationSeconds-(now+beat.quietAfterMs-1)/1000),null);
  now+=beat.quietAfterMs;
 }
 const next=()=>p.nextCue(now,now/1000,s.timing.durationSeconds-now/1000);
 assert.ok(next()?.realtimeInput.text.includes(s.checkIn.question));
 assert.equal(next(),null);
 return {cap,s,plan,next,deliver};
}
for(const [locale,value] of [['ru','продолжим'],['ru','продолжай'],['en','continue']])test('second half resumes after completed markerless '+value,()=>{
 const {cap,s,deliver,next,plan}=arriveAtMidpoint(locale);
 deliver(s.checkIn.question);
 cap.observe({inputTranscription:{text:value},turnComplete:true},60000,{humanSpeech:true});
 assert.equal(cap.practiceCheckIn(),'continued');
 assert.ok(next()?.realtimeInput.text.endsWith(plan.beats[plan.checkIn.afterBeat].text));
});
for(const [label,packet,mic,played] of [
 ['interim',{text:'продолжим',finished:false},true,true],
 ['unheard question',{text:'продолжим'},true,false],
 ['no microphone',{text:'продолжим'},false,true],
 ['uncertainty',{text:'продолжим?'},true,true],
 ['mixed',{text:'продолжим, если можно, не уверен'},true,true]
])test('cannot advance midpoint with '+label,()=>{
 const {cap,s,deliver,next}=arriveAtMidpoint();
 if(played)deliver(s.checkIn.question);
 cap.observe({inputTranscription:packet,turnComplete:true},60000,{humanSpeech:mic});
 assert.notEqual(cap.practiceCheckIn(),'continued');assert.equal(next(),null);
});


test('practice permission suppresses provisional provider exercise and advances once to verified focus',()=>{
 for(const coach of ['dion','mira'])for(const locale of ['ru','en']){
  const {cap,s,deliver,say,opening}=make(coach,locale,'express'),ru=locale==='ru';
  deliver(opening(0));assert.ok(say(ru?'немного напряжён':'a little tense'));cap.takeContinuation();
  assert.equal(cap.liveDialogue(),true);deliver(opening(1));assert.ok(say(ru?'да':'yes'));cap.takeContinuation();
  assert.equal(cap.currentCheckpoint(),'practice_permission');assert.equal(cap.liveDialogue(),false);
  deliver(opening(2));assert.equal(cap.canPractice(),false);
  assert.ok(say(ru?'Ну давай.':"Let's do it",{markerless:true}));assert.equal(cap.currentCheckpoint(),'practice_focus');
  const cue=cap.takeContinuation();assert.ok(cue.realtimeInput.text.includes(s.opening[3].question));
  assert.equal(cap.takeContinuation(),null);assert.equal(cap.canPractice(),false);assert.equal(cap.practiceCue(1,{}),null);
  assert.equal(cap.liveDialogue(),true);
 }
});


test('Dion follows the shared 8-minute session and authored three-to-four-minute rest arc',()=>{
 for(const locale of ['ru','en']){
  const {cap,s,scope,deliver,say,opening,rate}=make('dion',locale,'express'),ru=locale==='ru';
  for(const [i,a] of [ru?'немного напряжён':'a little tense',ru?'да':'yes',ru?'ну давай':"Let's do it",s.choices[0].label].entries()){deliver(opening(i));assert.ok(say(a));}
  deliver(opening(4));assert.ok(rate(null,true));assert.equal(cap.canPractice(),true);
  const rows=s.opening.map(({id:fieldId},i)=>({...scope,fieldId,sequence:i+1,verified:true,source:i===4?'private-ui':'human',finalHumanTurn:i!==4,finalInput:i===4,outcome:['answered','aligned','accepted','rest','skipped'][i],...(i===2?{explicitConsent:true}:i===3?{explicitFocus:true,focusId:'rest'}:{})}));
  const plan=resolveAttunedRestPlan(scope,rows,[]);assert.ok(plan);
  assert.equal(plan.timing.durationSeconds,480);assert.equal(plan.timing.minPracticeSeconds,205);
  assert.equal(plan.beats.length,10);assert.equal(plan.checkIn.afterBeat,5);
  assert.deepEqual(plan.timing.voiceTargetWpm,[72,78]);
  assert.deepEqual(plan.beats.map(x=>x.text),s.beats.map(x=>x.text),'Dion authored narration is not replaced with generic rest');
  const count=x=>(x.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)||[]).length;
  const quiet=plan.beats.reduce((sum,x)=>sum+x.quietAfterMs,0);
  for(const pace of plan.timing.voiceTargetWpm){const voice=plan.beats.reduce((sum,x)=>sum+Math.ceil(count(x.text)*60000/pace),0);assert.ok(voice+quiet>=205000&&voice+quiet<=240000,`${locale} ${pace} ${voice+quiet}`);}
  const evidence={...scope,verified:true,stopped:false,interrupted:false,checkInContinued:true,paused:false,connected:true,completedBeatIds:[1,2,3,4,5,6,7,8,9,10],lastAudioDrained:true,actualAudioMs:plan.estimateMs-quiet,actualQuietMs:quiet};
  assert.equal(attunedRestDeliveryComplete(scope,rows,[],evidence),true);
  assert.equal(attunedRestDeliveryComplete(scope,rows,[],{...evidence,actualAudioMs:50000}),false);
  assert.equal(attunedRestDeliveryComplete(scope,rows,[],{...evidence,checkInContinued:false}),false);
  assert.equal(resolveAttunedRestPlan(scope,rows.filter(x=>x.fieldId!=='practice_permission'),[]),null);
  const cue=attunedRestBeatCue(scope,rows,[],1,{...scope,authorized:true,connected:true,paused:false,stopped:false,interrupted:false,checkInPending:false,lastCompletedBeat:0,admittedDurationSeconds:480,remainingMs:400000});
  assert.match(cue.realtimeInput.text,/72–78 words per minute/);
  assert.match(plan.beats.at(-1).text,ru?/вернитесь/i:/return/i);
 }
});
