import {bodyRelaxQuestion} from '../lib/coaching/express-body-relax-assessment.mjs';
import {EXPRESS_OPENING_PHASE_IDS,expressOpeningReady} from '../lib/coaching/express-relax-opening-standard.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GROUNDING_FIRST_RELEASE,GROUNDING_FIRST_EDITORIAL_IDS,GROUNDING_FIRST_EXISTING_COURSE_IDS,GROUNDING_FIRST_PACING,groundingFirstPractice,canStartGroundingFirstSignature} from '../lib/coaching/express-relax-grounding-first.mjs';
const good={releaseId:GROUNDING_FIRST_RELEASE,practiceConsent:true,groundingDelivered:true,connected:true,paused:false,interrupted:false,stopped:false,groundingAudioMs:25000,groundingQuietMs:20000,remainingMs:130000};
test('ten authored practices, all three locales, three separate blocks in order',()=>{
 assert.equal(GROUNDING_FIRST_EDITORIAL_IDS.length,10);
 for(const locale of ['ru','en','es']){
  const practices=GROUNDING_FIRST_EDITORIAL_IDS.map(id=>groundingFirstPractice(id,locale));
  assert.equal(new Set(practices.map(p=>p.method)).size,10);
  assert.equal(new Set(practices.map(p=>p.blocks[0])).size,10);
  for(const p of practices){
   assert.deepEqual(p.blockKinds,['grounding','signature','signature-integration']);
   assert.equal(p.blocks.length,3);
   assert.ok(p.blocks.every(b=>typeof b==='string'&&b.length>60));
   assert.equal(p.anchors.length,3);
   assert.ok(p.welcome.endsWith('?')&&p.permission.endsWith('?'));
   assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.blocks));
  }
 }
});
test('Harry gets a different method and anchors, not a color-shifting game',()=>{
 for(const locale of ['ru','en','es']) assert.equal(groundingFirstPractice('harry',locale).method,'permission-to-be-imperfect');
 assert.match(groundingFirstPractice('harry','ru').blocks[1],/экзаменатор/);
 assert.deepEqual(groundingFirstPractice('harry','ru').anchors,['Стопы','Спинка стула','Окружение']);
});
test('does not silently activate held coaches or unknown locales',()=>{
 assert.equal(GROUNDING_FIRST_EXISTING_COURSE_IDS.length,7);
 assert.equal(groundingFirstPractice('caesar','ru').status,'standalone-candidate');
 assert.equal(groundingFirstPractice('cleopatra','ru').status,'admission-held');
 assert.equal(groundingFirstPractice('carmen','ru').status,'admission-held');
 assert.equal(groundingFirstPractice('dion','ru'),null);
 assert.equal(groundingFirstPractice('mira','fr'),null);
});
test('signature begins only after actual grounding audio and quiet',()=>{
 assert.equal(canStartGroundingFirstSignature(good),true);
 for(const invalid of [{practiceConsent:false},{groundingDelivered:false},{groundingAudioMs:14999},{groundingQuietMs:9999},{groundingAudioMs:24000},{remainingMs:129999},{paused:true},{interrupted:true},{stopped:true},{connected:false},{paused:undefined},{groundingAudioMs:NaN},{groundingQuietMs:-1},{releaseId:'express-antistress-20261210-varied-rest'}]){
  assert.equal(canStartGroundingFirstSignature({...good,...invalid}),false,JSON.stringify(invalid));
 }
 assert.equal(canStartGroundingFirstSignature(null),false);
});
test('five minute budget can accommodate target or minimum without compressing grounding',()=>{
 const p=GROUNDING_FIRST_PACING;
 assert.equal(p.groundingMinMs+p.signatureMinMs,120000);
 assert.equal(p.groundingTargetMs+p.signatureTargetMs+p.closingReserveMs,220000);
 assert.ok(p.groundingTargetMs>=p.groundingMinMs&&p.signatureTargetMs>=p.signatureMinMs);
});

import {groundingFirstCoursePractice,groundingFirstCourseCard,groundingFirstProtocolFields,groundingFirstInstruction,groundingFirstBudget,createGroundingFirstDelivery} from '../lib/coaching/express-relax-grounding-first.mjs';
const fields=[{id:'start_permission',question:'old',options:[{value:'Да',answers:['да']}],legacySpokenQuestion:'old'},{id:'neutral_anchor',question:'old',options:[{value:'Цвет',answers:['цвет','да']}],historicalValues:['Цвет'],hypothesisAffirmatives:['да'],hypothesisQuestions:['old']},{id:'practice_permission',question:'old',questionVariants:['old'],options:[{value:'Да',answers:['да']}]},{id:'practice_feedback',question:'unchanged'}];
test('new protocol preserves permissions and removes obsolete Harry aliases',()=>{
 const p=groundingFirstCoursePractice('harry','ru'),f=groundingFirstProtocolFields(fields,'harry','ru');
 assert.equal(f[0].question,p.welcome);assert.deepEqual(f[1].options.map(x=>x.value),p.anchors);
 assert.ok(f[1].options.every(x=>!x.answers.some(a=>['цвет','форма','звук','да'].includes(a))));
 assert.deepEqual(f[1].hypothesisQuestions,[]);assert.equal(f[2].question,p.permission);assert.equal(f[3],fields[3]);
 assert.equal(fields[1].options[0].value,'Цвет');assert.equal(groundingFirstCoursePractice('carmen','ru'),null);
 assert.equal(groundingFirstCourseCard('harry','ru').title,'Искусство лёгкости');assert.throws(()=>groundingFirstProtocolFields(fields,'carmen','ru'));
});
test('protocol projection has distinct, unambiguous choices in each admitted locale',()=>{
 for(const locale of ['ru','en']) for(const id of GROUNDING_FIRST_EXISTING_COURSE_IDS){const f=groundingFirstProtocolFields(fields,id,locale)[1];const all=f.options.flatMap(o=>o.answers.map(x=>x.toLowerCase()));for(const a of all){assert.equal(f.options.filter(o=>o.answers.some(x=>x.toLowerCase()===a)).length,1,id+': '+a)} }
});
test('release instruction and budget explicitly protect the grounding stage',()=>{
 for(const id of GROUNDING_FIRST_EXISTING_COURSE_IDS) for(const locale of ['ru','en']){const p=groundingFirstCoursePractice(id,locale),s=groundingFirstInstruction(id,locale);assert.match(s,/ONLY block 1/);assert.ok(p.opening.every(q=>s.includes(q.question)));assert.ok(p.blocks.every(b=>!s.includes(b)));}
 assert.equal(groundingFirstBudget(80,220),165);assert.equal(groundingFirstBudget(125,175),120);assert.equal(groundingFirstBudget(126,174),null);assert.equal(groundingFirstBudget(10,174),null);
});
function grounded(){const g=createGroundingFirstDelivery();assert.ok(g.begin(0));assert.ok(g.audioStart(1000));assert.ok(g.completeTurn(25000,true));assert.ok(g.audioEnd(26000));return g;}
test('actual audio and quiet are necessary; merely elapsed time is insufficient',()=>{
 const g=createGroundingFirstDelivery();g.begin(0);assert.equal(g.authorize(65000,180000),false);
 const h=grounded();assert.equal(h.authorize(45000,170000),false);assert.equal(h.authorize(66000,150000),true);assert.equal(h.authorize(67000,149000),false);
 const min=grounded();assert.equal(min.authorize(46000,130000),true);
});
test('parked time is excluded and interrupted audio cannot unlock the signature',()=>{
 const g=grounded();assert.ok(g.pause(30000));assert.equal(g.authorize(90000,170000),false);assert.ok(g.resume(90000));assert.equal(g.authorize(106000,170000),false);assert.equal(g.authorize(126000,140000),true);
 const h=createGroundingFirstDelivery();h.begin(0);h.audioStart(1000);h.pause(20000);h.resume(50000);assert.equal(h.audioEnd(51000),false);assert.equal(h.authorize(150000,200000),false);assert.equal(h.state().audioMs,0);
});
test('caption rejection, stale callbacks, and reset fail closed',()=>{
 const g=createGroundingFirstDelivery();g.begin(100);g.audioStart(200);assert.equal(g.audioEnd(199),false);assert.equal(g.completeTurn(300,false),false);assert.equal(g.audioEnd(50000),false);assert.equal(g.authorize(90000,160000),false);
 const h=grounded();h.reset();assert.equal(h.authorize(70000,150000),false);assert.equal(h.state().active,false);
});
test('a completed caption may precede actual audio playback, but never substitute for it',()=>{
 const g=createGroundingFirstDelivery();g.begin(0);g.completeTurn(100,true);assert.equal(g.authorize(200,200000),false);g.audioStart(1000);g.audioEnd(26000);assert.equal(g.authorize(66000,150000),true);
});

import {matchesGroundingFirstBlockCaption,groundingFirstBlockCue,resolveGroundingFirstAuthorizedPractice} from '../lib/coaching/express-relax-grounding-first.mjs';
test('the first cue contains only the grounding, not the signature exercise',()=>{
 for(const locale of ['ru','en','es'])for(const id of GROUNDING_FIRST_EDITORIAL_IDS){const p=groundingFirstPractice(id,locale),e=verifiedOpening(p),plan=resolveGroundingFirstAuthorizedPractice(p,e),cue=groundingFirstBlockCue(p,1,withPacer(e,1)).realtimeInput.text;assert.ok(cue.includes(plan.blocks[0]));assert.ok(!cue.includes(plan.blocks[1])&&!cue.includes(plan.blocks[2]));}
});
test('completed caption must match the authorized block and not sneak in the next one',()=>{
 const p=groundingFirstPractice('harry','ru');assert.equal(matchesGroundingFirstBlockCaption(p,1,p.blocks[0]),true);assert.equal(matchesGroundingFirstBlockCaption(p,1,'Хорошо, начинаем. '+p.blocks[0]),true);assert.equal(matchesGroundingFirstBlockCaption(p,1,p.blocks[0].slice(0,50)),false);assert.equal(matchesGroundingFirstBlockCaption(p,1,p.blocks[0]+' '+p.blocks[1]),false);assert.equal(matchesGroundingFirstBlockCaption(p,1,p.blocks[1]),false);
});

function verifiedOpening(p,{choices=[['neck','abdomen'],['legs'],['chair'],['neck'],['yes']]}={}){
 const scope={releaseId:p.releaseId,sessionId:'s',attemptId:'a',coachId:p.id,locale:p.locale,revision:1,readinessVerified:true};
 const bodyRows=[];
 if(p.id==='max')for(const values of choices){
  const next=bodyRelaxQuestion(scope,bodyRows);assert.ok(next);
  bodyRows.push({...scope,...next,sequence:bodyRows.length+4,verified:true,finalHumanTurn:true,values});
 }
 const sequence=p.id==='max'?[1,2,3,8,9]:[1,2,3,4,5];
 return {scope,bodyRows,openingRows:EXPRESS_OPENING_PHASE_IDS.map((fieldId,i)=>({...scope,fieldId,sequence:sequence[i],verified:true,source:'human',finalHumanTurn:true,outcome:['answered','aligned','accepted',p.id==='max'&&choices[3][0]==='rest'?'rest':'selected','described'][i],explicitConsent:i===2,explicitFocus:i===3,bodyAssessmentVerified:i===3}))};
}
function withPacer(e,block){return {...e,pacer:{...e.scope,authorized:true,connected:true,paused:false,interrupted:false,stopped:false,lastCompletedBlock:block-1}}}
test('five individual opening questions in all ten authored practices and all three locales',()=>{for(const id of GROUNDING_FIRST_EDITORIAL_IDS)for(const locale of ['ru','en','es']){const p=groundingFirstPractice(id,locale);assert.deepEqual(p.opening.map(x=>x.id),EXPRESS_OPENING_PHASE_IDS);assert.ok(p.opening.every(x=>x.question.includes('?')));assert.ok(p.opening[1].lead.includes(p.perspective));assert.equal(p.opening[2].question,p.permission);assert.equal(p.opening[4].privateNumeric,true);}});
function combinedTests(test,assert){
 test('every exercise cue fails closed on missing, stale, declined or out-of-order opening evidence',()=>{
  for(const id of GROUNDING_FIRST_EDITORIAL_IDS)for(const locale of ['ru','en','es']){
   const p=groundingFirstPractice(id,locale),e=verifiedOpening(p),{scope,openingRows}=e;
   assert.equal(expressOpeningReady(scope,openingRows),true);
   for(let block=1;block<=3;block++){
    const v=withPacer(e,block);
    assert.ok(groundingFirstBlockCue(p,block,v));
    assert.equal(groundingFirstBlockCue(p,block),null);
    for(let i=0;i<5;i++){
     assert.equal(groundingFirstBlockCue(p,block,{...v,openingRows:openingRows.filter((_,j)=>i!==j)}),null);
     assert.equal(groundingFirstBlockCue(p,block,{...v,openingRows:openingRows.map((row,j)=>i===j?{...row,attemptId:'stale'}:row)}),null);
    }
    for(const [i,patch] of [[2,{explicitConsent:false}],[3,{explicitFocus:false}],[4,{outcome:'rated'}]])assert.equal(groundingFirstBlockCue(p,block,{...v,openingRows:openingRows.map((row,j)=>i===j?{...row,...patch}:row)}),null);
    assert.ok(groundingFirstBlockCue(p,block,{...v,openingRows:openingRows.map((row,i)=>i===4?{...row,outcome:'rated',source:'private-ui',finalInput:true}:row)}));
   }
  }
 });
 test('Max requires the entire verified body map, not just a true flag; all blocks use selected region',()=>{
  for(const [locale,neck,unwanted] of [['ru','шея','плеч'],['en','neck','shoulder'],['es','cuello','hombro']]){
   const p=groundingFirstPractice('max',locale),e=verifiedOpening(p),plan=resolveGroundingFirstAuthorizedPractice(p,e);
   assert.equal(p.opening[3].question,e.bodyRows[0].question);
   assert.deepEqual(plan.target,['neck']);assert.ok(plan.feedbackQuestion.includes(neck));assert.ok(!plan.blocks.join(' ').toLowerCase().includes(unwanted));
   for(let block=1;block<=3;block++){
    const v=withPacer(e,block);
    assert.equal(groundingFirstBlockCue(p,block,{...v,bodyRows:[]}),null);
    assert.equal(groundingFirstBlockCue(p,block,{...v,pacer:undefined}),null);
    assert.equal(groundingFirstBlockCue(p,block,{...v,pacer:{...v.pacer,lastCompletedBlock:block}}),null);
    assert.equal(groundingFirstBlockCue(p,block,{...v,pacer:{...v.pacer,paused:true}}),null);
    assert.equal(groundingFirstBlockCue(p,block,{...v,bodyRows:e.bodyRows.map((row,i)=>i===4?{...row,revision:2}:row)}),null);
    assert.equal(groundingFirstBlockCue(p,block,{...v,bodyRows:e.bodyRows.map((row,i)=>i===4?{...row,sequence:7}:row)}),null);
    const cue=groundingFirstBlockCue(p,block,v);
    assert.ok(cue.realtimeInput.text.includes(plan.blocks[block-1]));assert.ok(!cue.realtimeInput.text.toLowerCase().includes(unwanted));
    assert.equal(matchesGroundingFirstBlockCaption(p,block,plan.blocks[block-1],e),true);
    assert.equal(matchesGroundingFirstBlockCaption(p,block,p.blocks[block-1],e),false);
    assert.equal(matchesGroundingFirstBlockCaption(p,block,plan.blocks[block-1]),false);
   }
  }
 });
 test('body map must follow method consent and complete before baseline, with matching focus outcome',()=>{
  const p=groundingFirstPractice('max','ru'),e=verifiedOpening(p);
  const move=(rows,i,patch)=>rows.map((row,j)=>i===j?{...row,...patch}:row);
  for(const openingRows of [move(e.openingRows,2,{sequence:4}),move(e.openingRows,3,{sequence:7}),move(e.openingRows,3,{outcome:'rest'}),move(e.openingRows,4,{sequence:8})])assert.equal(resolveGroundingFirstAuthorizedPractice(p,{...e,openingRows}),null);
  const rest=verifiedOpening(p,{choices:[['none'],['unknown'],['skip'],['rest'],['yes']]});
  assert.deepEqual(resolveGroundingFirstAuthorizedPractice(p,rest).target,['rest']);
  assert.equal(resolveGroundingFirstAuthorizedPractice(p,{...rest,openingRows:move(rest.openingRows,3,{outcome:'selected'})}),null);
 });
 test('caller-provided stock or modified blocks never replace the canonical or personalized source',()=>{
  for(const id of ['max','mira']){
   const p=groundingFirstPractice(id,'en'),e=verifiedOpening(p),fake={...p,blocks:['unverified','unverified','unverified']};
   assert.ok(!groundingFirstBlockCue(fake,1,withPacer(e,1)).realtimeInput.text.includes('unverified'));
  }
 });
}
combinedTests(test,assert);
