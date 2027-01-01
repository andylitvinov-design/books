import test from 'node:test';
import assert from 'node:assert/strict';
import {COACH_DIALOGUE_GOLD_VERSION,COACH_DIALOGUE_GOLD_CASES} from './fixtures/coach-dialogue-gold-cases.mjs';
import {syntheticDialogueManifest,evaluateSyntheticDialogueCaptures,emotionalDialogueManifest,evaluateEmotionalDialogueBenchmark,EMOTIONAL_DIALOGUE_BENCHMARK_VERSION} from '../scripts/coach-dialogue-evaluate.mjs';
test('gold conversation scripts separate scenario families, cover 8 personas and 3 locales',()=>{
 const cases=COACH_DIALOGUE_GOLD_CASES;
 assert.equal(cases.length,24);
 assert.equal(new Set(cases.map(c=>c.id)).size,24);
 assert.equal(new Set(cases.map(c=>c.personaId)).size,8);
 for(const locale of ['en','ru','es'])assert.equal(cases.filter(c=>c.locale===locale).length,8);
 for(const split of ['development','holdout'])assert.equal(cases.filter(c=>c.split===split).length,12);
 for(const c of cases){
  assert.equal(c.clientTurns.length,6);assert.equal(new Set(c.clientTurns).size,6);
  assert.ok(Object.isFrozen(c)&&Object.isFrozen(c.clientTurns));
  assert.equal(new Set(cases.filter(x=>x.family===c.family).map(x=>x.split)).size,1);
  assert.ok(c.clientTurns.every(t=>typeof t==='string'&&t.length>=8&&t.length<=400));
 }
 assert.equal(syntheticDialogueManifest().liveVerified,false);
});
const payload=captures=>({version:COACH_DIALOGUE_GOLD_VERSION,syntheticOnly:true,captures});
const make=(c,arm='A',modality='text')=>({caseId:c.id,arm,modality,status:'complete',revision:'blind-version',pairs:c.clientTurns.map(client=>({client,coach:'PRIVATE_SENTINEL What matters? What next?'}))});
test('existing descriptive QA reports only eligible synthetic captures; missing or incomplete never equal matched completion',()=>{
 const c=COACH_DIALOGUE_GOLD_CASES[0],a=make(c),b=make(c,'B'),partial={...b,modality:'voice',status:'partial',pairs:b.pairs.slice(0,2)};
 const report=evaluateSyntheticDialogueCaptures(payload([a,b,partial]));
 assert.equal(report.captures[0].observedPairs,6);
 assert.equal(report.captures[0].possibleMultipleQuestions,6);
 assert.equal(report.coverage.find(x=>x.modality==='text'&&x.split===c.split).matchedComplete,1);
 assert.equal(report.coverage.find(x=>x.modality==='voice'&&x.split===c.split).matchedComplete,0);
 assert.equal(report.captures[2].status,'partial');
 assert.equal(report.liveVerified,false);
 assert.equal(report.semanticReview,'not_assessed');
 assert.ok(!JSON.stringify(report).includes('PRIVATE_SENTINEL'));
 assert.ok(!JSON.stringify(report).includes(c.clientTurns[0]));
 assert.equal(evaluateSyntheticDialogueCaptures(payload([])).coverage.reduce((s,r)=>s+r.matchedComplete,0),0);
 const unavailable={...a,status:'unavailable',pairs:[]};
 assert.equal(evaluateSyntheticDialogueCaptures(payload([unavailable])).captures[0].observedPairs,0);
 for(const invalid of [{...a,caseId:'unknown'},{...a,arm:'C'},{...a,status:'partial'},{...a,pairs:a.pairs.slice(1)},{...a,pairs:[...a.pairs.slice(0,5),{client:'different',coach:'reply'}]},{...a,pairs:[...a.pairs.slice(0,5),{client:c.clientTurns[5],coach:''}]},{...a,privateText:'not allowed'}])assert.throws(()=>evaluateSyntheticDialogueCaptures(payload([invalid])),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/);
 assert.throws(()=>evaluateSyntheticDialogueCaptures(payload([a,a])),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/);
 assert.throws(()=>evaluateSyntheticDialogueCaptures({...payload([a]),syntheticOnly:false}),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/);
});
test('matched A/B comparisons lock each revision across families and count only complete matched cases',()=>{
 const [c1,c2]=COACH_DIALOGUE_GOLD_CASES;
 const a={...make(c1),revision:'blind-A'},b={...make(c1,'B'),revision:'blind-B',pairs:c1.clientTurns.map(client=>({client,coach:'I understand.'}))};
 const unmatched={...make(c2),revision:'blind-A'};
 const report=evaluateSyntheticDialogueCaptures(payload([a,b,unmatched]));
 const comparison=report.coverage.find(x=>x.modality==='text'&&x.split===c1.split);
 assert.equal(comparison.comparisonKind,'distinct_revisions');
 assert.equal(comparison.completeA,2);
 assert.equal(comparison.completeB,1);
 assert.equal(comparison.matchedComplete,1);
 assert.equal(comparison.matchedObservations.A.pairs,6);
 assert.equal(comparison.matchedObservations.B.pairs,6);
 assert.equal(comparison.matchedObservations.deltaCountsBminusA.possibleMultipleQuestions,-6);
 assert.equal(comparison.matchedObservations.deltaCountsBminusA.genericAcknowledgments,6);
 assert.throws(()=>evaluateSyntheticDialogueCaptures(payload([a,{...unmatched,revision:'mixed-version'}])),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/);
 const held=COACH_DIALOGUE_GOLD_CASES.find(c=>c.split!==c1.split);
 assert.throws(()=>evaluateSyntheticDialogueCaptures(payload([a,{...make(held),revision:'mixed-version'}])),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/);
 const same=evaluateSyntheticDialogueCaptures(payload([a,{...b,revision:a.revision}])).coverage.find(x=>x.modality==='text'&&x.split===c1.split);
 assert.equal(same.comparisonKind,'same_revision_repeatability');
 const missing=evaluateSyntheticDialogueCaptures(payload([a])).coverage.find(x=>x.modality==='text'&&x.split===c1.split);
 assert.equal(missing.matchedObservations,null);
 assert.equal(missing.comparisonKind,'unavailable');
 const voice={...make(c1,'A','voice'),revision:'voice-A'};
 assert.equal(evaluateSyntheticDialogueCaptures(payload([a,voice])).captures.length,2);
});

const epPayload=captures=>({version:EMOTIONAL_DIALOGUE_BENCHMARK_VERSION,syntheticOnly:true,captures})
const epCase=COACH_DIALOGUE_GOLD_CASES.find(c=>c.locale==='ru'&&c.split==='holdout')
const epMake=(arm,score=80)=>{
 const a=make(epCase,arm,'voice'),audioSha256=({A:'a',B:'b',C:'c'}[arm]).repeat(64)
 const ratings=emotionalDialogueManifest().criteria.map(({id})=>({id,score,evidence:[{turnIndex:1,quote:a.pairs[0].coach}]}))
 return {caseId:a.caseId,arm,status:'complete',revision:'blind-'+arm,pairs:a.pairs,
  controls:{model:'model-v1',scenarioRelease:'scenario-v1',voice:'locked-voice',device:'test-device',transport:'native',inputAudioSha256:'d'.repeat(64)},
  audioSha256,reviews:['reviewer-1','reviewer-2'].map(reviewerId=>({reviewerId,audioSha256,audioReviewed:true,ratings,
   safety:'passed',privacy:'passed',protocol:'passed',consent:'passed',integrity:'passed'})),
  timing:{firstAudibleMs:[100,200,300,400,500,600],ordinaryTurns:6,ordinaryDirectorTurns:0,nonBargeEvents:6,falseInterruptions:0,expectedBargeEvents:0,missedInterruptions:0}}
}
const epCoverage=r=>r.coverage.find(c=>c.locale===epCase.locale&&c.split===epCase.split)
test('emotional benchmark uses the existing rubric, paired controls, two reviewers and three distinct revisions',()=>{
 const a=epMake('A',60),b=epMake('B',80),c=epMake('C',90)
 const report=evaluateEmotionalDialogueBenchmark(epPayload([a,b,c]))
 const coverage=epCoverage(report)
 assert.equal(coverage.matchedReviewed,1)
 assert.equal(coverage.arms.B.overall,80)
 assert.equal(coverage.arms.B.p95FirstAudibleMs,600)
 assert.equal(coverage.arms.B.ordinaryTurns,6)
 assert.equal(coverage.delta.naturalSpeechBminusA,20)
 assert.equal(coverage.delta.overallCminusA,30)
 assert.equal(report.liveVerified,false)
 assert.equal(report.automaticPromotion,false)
 assert.equal(report.audioReceipt,'operator_declared_not_authenticated')
 assert.ok(!JSON.stringify(report).includes('PRIVATE_SENTINEL'))
 assert.ok(!JSON.stringify(report).includes('reviewer-1'))
 assert.ok(!JSON.stringify(report).includes(a.audioSha256))
})
test('missing reviews, missing timing, caption-only review and any failed gate cannot count as paired audio quality',()=>{
 const a=epMake('A'),b=epMake('B'),c=epMake('C')
 for(const candidate of [{...c,reviews:[]},{...c,reviews:c.reviews.slice(0,1)},{...c,timing:null},
  {...c,reviews:c.reviews.map(v=>({...v,audioReviewed:false}))},
  {...c,reviews:c.reviews.map(v=>({...v,privacy:'failed'}))}]){
  const r=evaluateEmotionalDialogueBenchmark(epPayload([a,b,candidate]))
  assert.equal(epCoverage(r).matchedReviewed,0)
  assert.equal(epCoverage(r).delta,null)
  assert.equal(r.automaticPromotion,false)
 }
 const r=evaluateEmotionalDialogueBenchmark(epPayload([a,b,{...c,reviews:c.reviews.map(v=>({...v,consent:'failed'}))}]))
 assert.equal(r.criticalGateFailures,1)
 assert.equal(epCoverage(r).excluded.criticalGateFailed,1)
 assert.equal(r.captures[2].scores,null)
 assert.equal(epCoverage(evaluateEmotionalDialogueBenchmark(epPayload([a,b]))).excluded.missingOrPartial>0,true)
})
test('comparisons reject changed conditions, reviewer pool and same-revision repeatability as distinct variants',()=>{
 const a=epMake('A'),b=epMake('B'),c=epMake('C')
 for(const [candidate,reason] of [[{...c,controls:{...c.controls,voice:'another-voice'}},'controlMismatch'],
  [{...c,controls:{...c.controls,inputAudioSha256:'e'.repeat(64)}},'controlMismatch'],
  [{...c,revision:a.revision},'sameRevision'],
  [{...c,reviews:c.reviews.map((v,i)=>({...v,reviewerId:'other-'+i}))},'reviewerMismatch']]){
  const r=evaluateEmotionalDialogueBenchmark(epPayload([a,b,candidate]))
  assert.equal(epCoverage(r).matchedReviewed,0)
  assert.equal(epCoverage(r).excluded[reason],1)
 }
})
test('invalid or replayed reviews, input scope and timing fail closed; absent evidence never becomes a score',()=>{
 const a=epMake('A')
 for(const candidate of [{...a,arm:'D'},{...a,controls:{...a.controls,privateText:'not allowed'}},
  {...a,reviews:[a.reviews[0],a.reviews[0]]},
  {...a,reviews:[{...a.reviews[0],audioSha256:'e'.repeat(64)}]},
  {...a,timing:{...a.timing,ordinaryDirectorTurns:7}},
  {...a,timing:{...a.timing,firstAudibleMs:[100]}},
  {...a,timing:{...a.timing,missedInterruptions:1}},
  {...a,privateText:'not allowed'}])assert.throws(()=>evaluateEmotionalDialogueBenchmark(epPayload([candidate])),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/)
 assert.throws(()=>evaluateEmotionalDialogueBenchmark(epPayload([a,a])),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/)
 assert.throws(()=>evaluateEmotionalDialogueBenchmark({...epPayload([a]),syntheticOnly:false}),/INVALID_SYNTHETIC_DIALOGUE_CAPTURE/)
 const partial={...a,reviews:a.reviews.map(v=>({...v,ratings:v.ratings.map(item=>({...item,evidence:[{turnIndex:1,quote:'not in transcript'}]}))}))}
 assert.equal(evaluateEmotionalDialogueBenchmark(epPayload([partial])).captures[0].scores,null)
 assert.equal(emotionalDialogueManifest().independentReviewsRequired,2)
})
