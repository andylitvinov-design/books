import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GUIDED_IMMERSION_RELEASE,GUIDED_IMMERSION_EDITORIAL_IDS,GUIDED_IMMERSION_EXISTING_COURSE_IDS,GUIDED_IMMERSION_PACING,guidedImmersionPractice} from '../lib/coaching/express-relax-guided-immersion.mjs';
test('12 arts, 36 localized source editions and 360 distinctively authored fragments',()=>{
 assert.equal(GUIDED_IMMERSION_EDITORIAL_IDS.length,12);
 assert.deepEqual(GUIDED_IMMERSION_EXISTING_COURSE_IDS,['mira','max','harry','genie','alex','sofia','merlin','caesar']);
 for(const locale of ['ru','en','es']){
  const ps=GUIDED_IMMERSION_EDITORIAL_IDS.map(id=>guidedImmersionPractice(id,locale));
  assert.equal(new Set(ps.map(p=>p.method)).size,12);
  assert.equal(new Set(ps.map(p=>p.beats.map(b=>b.text).join('|'))).size,12);
  for(const p of ps){
   assert.equal(p.releaseId,GUIDED_IMMERSION_RELEASE);
   assert.equal(p.beats.length,10);
   assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.beats)&&p.beats.every(Object.isFrozen));
   assert.ok(p.permission.endsWith('?')&&p.focusQuestion.endsWith('?'));
   assert.ok(p.beats.every(b=>!b.text.includes('?')&&b.quietAfterMs>=2000&&b.maxQuietAfterMs<=10000));
   assert.deepEqual(p.beats.map(b=>b.id),[1,2,3,4,5,6,7,8,9,10]);
   assert.equal(p.requiresBodyAssessment,p.id==='dion'&&locale==='es');
   assert.equal(p.beats.some(b=>b.text.includes('{')),p.id==='dion'&&locale==='es');
  }
 }
 assert.equal(guidedImmersionPractice('unknown','ru'),null);
 assert.equal(guidedImmersionPractice('mira','fr'),null);
});
test('method corrections and held scopes remain explicit',()=>{
 assert.equal(guidedImmersionPractice('max','ru').method,'warrior-off-duty');
 assert.equal(guidedImmersionPractice('harry','ru').method,'carefree-companionship');
 assert.equal(guidedImmersionPractice('genie','ru').method,'sensory-oasis-immersion');
 assert.equal(guidedImmersionPractice('alex','ru').method,'guided-mental-unloading');
 for(const id of ['carmen','cleopatra','dion'])for(const locale of ['ru','en'])
  assert.equal(guidedImmersionPractice(id,locale).status,'course');
 for(const locale of ['ru','en','es'])assert.equal(guidedImmersionPractice('diana',locale).status,'admission-held');
 for(const id of ['carmen','cleopatra'])assert.equal(guidedImmersionPractice(id,'es').status,'admission-held');
 assert.equal(guidedImmersionPractice('dion','es').status,'editorial-concept');
 for(const locale of ['ru','en'])assert.equal(guidedImmersionPractice('dion',locale).method,'passive-rest');
 assert.equal(guidedImmersionPractice('caesar','ru').status,'course');
 assert.deepEqual(guidedImmersionPractice('dion','es').beats.filter(b=>b.text.startsWith('{')).map(b=>b.text),['{verifiedSupport}','{verifiedTarget}']);
 assert.equal(GUIDED_IMMERSION_PACING.durationSeconds,480);
 assert.equal(GUIDED_IMMERSION_PACING.minPracticeSeconds,205);
 assert.equal(GUIDED_IMMERSION_PACING.closingReserveSeconds,55);
});

import {attunedExpressProtocolIdentity,nativeMiniProtocolIdentity,expressProtocolIdentity} from '../lib/coaching/express-relax-protocol-identity.mjs';
test('Caesar shares the candidate protocol but legacy Mini is immutable',()=>{
 const legacy=nativeMiniProtocolIdentity('caesar');
 assert.equal(legacy.courseId,'anti-stress-mini');
 assert.equal(legacy.lessonId,'anti_stress_mini_caesar');
 assert.equal(expressProtocolIdentity('caesar'),null);
 const current=attunedExpressProtocolIdentity('caesar',GUIDED_IMMERSION_RELEASE);
 assert.equal(current.courseId,'express-relax');
 assert.equal(current.lessonId,'express_relax_caesar');
 assert.equal(current.version,'hh-express-relax-preferences-v4-caesar');
 assert.equal(attunedExpressProtocolIdentity('caesar','unknown'),null);
 assert.equal(attunedExpressProtocolIdentity('carmen',GUIDED_IMMERSION_RELEASE).lessonId,'express_relax_carmen');
 assert.equal(attunedExpressProtocolIdentity('diana',GUIDED_IMMERSION_RELEASE),null);
});
