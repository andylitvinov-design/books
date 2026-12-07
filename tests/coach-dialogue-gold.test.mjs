import test from 'node:test';
import assert from 'node:assert/strict';
import {COACH_DIALOGUE_GOLD_VERSION,COACH_DIALOGUE_GOLD_CASES} from './fixtures/coach-dialogue-gold-cases.mjs';
import {syntheticDialogueManifest,evaluateSyntheticDialogueCaptures} from '../scripts/coach-dialogue-evaluate.mjs';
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
