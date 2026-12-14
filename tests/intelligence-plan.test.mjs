import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planIntelligenceRequest } from '../lib/holistic-support/intelligence-plan.mjs';

const videos = JSON.parse(readFileSync(new URL('../data/academy/meditation-catalog-candidates-20261028.json', import.meta.url), 'utf8')).videos;
const sourceId = 'HqfixazXqRY';
const intent = { language: 'en', selectedTopics: ['energy'] };
const preflight = { immediateDanger: 'no', selfHarmThoughts: 'no' };
const body = { requestId: 'd4502108-a8b8-4d3b-813f-c255b452bde4', surface: 'cabinet', intent, preflight };
const loader = async () => ({ videos, publishedSourceIds: [sourceId] });

test('plans one real, eligible meditation and returns a private-data-free response', async () => {
  const result = await planIntelligenceRequest(body, { loadCatalog: loader });
  assert.equal(result.status, 'recommend');
  assert.equal(result.primary.id, `youtube:${sourceId}`);
  assert.equal(result.primary.href, `https://www.youtube.com/watch?v=${sourceId}`);
  assert.equal(result.primary.requiresUserConfirmation, true);
  assert.ok(result.explanation);
  assert.equal(result.feedbackRecording, 'session_only');
  assert.equal(JSON.stringify(result).includes('immediateDanger'), false);
  assert.equal(JSON.stringify(result).includes(body.requestId), false);
  assert.ok(result.alternatives.length <= 2);
});
test('urgent or missing preflight never reads the catalog', async () => {
  const never = async () => { throw new Error('catalog must not be read'); };
  assert.equal((await planIntelligenceRequest({ ...body, preflight: undefined }, { loadCatalog: never })).status, 'unavailable');
  assert.equal((await planIntelligenceRequest({ ...body, preflight: { ...preflight, selfHarmThoughts: 'yes' } }, { loadCatalog: never })).status, 'safety_handoff');
  assert.equal((await planIntelligenceRequest({ ...body, intent: { ...intent, goalText: 'I want to die' } }, { loadCatalog: never })).status, 'safety_handoff');
});
test('invalid claimed ownership is rejected before reading any catalog', async () => {
  await assert.rejects(planIntelligenceRequest({ ...body, ownerScoped: true }, { loadCatalog: async () => { throw Error('unexpected read'); } }), /INVALID_INTELLIGENCE_REQUEST/);
});
test('dismissal changes the next step for this request without recording anything', async () => {
  const result = await planIntelligenceRequest({ ...body, session: { dismissedIds: [`youtube:${sourceId}`] } }, { loadCatalog: loader });
  assert.equal(result.status, 'no_match');
  assert.equal(result.feedbackRecording, 'session_only');
});
test('catalog failure returns unavailable without echoing sensitive input', async () => {
  const result = await planIntelligenceRequest({ ...body, intent: { ...intent, goalText: 'private detail' } }, { loadCatalog: async () => { throw Error('internal secret'); } });
  assert.equal(result.status, 'unavailable');
  assert.equal(JSON.stringify(result).includes('private detail'), false);
  assert.equal(JSON.stringify(result).includes('internal secret'), false);
});
test('crisis language in untrusted catalog titles is never emitted as a recommendation', async () => {
  const badVideo = { ...videos.find(video => video.youtube_id === sourceId), title: 'I want to die' };
  const result = await planIntelligenceRequest(body, { loadCatalog: async () => ({ videos:[badVideo], publishedSourceIds:[sourceId] }) });
  assert.equal(result.status, 'no_match');
  assert.equal(JSON.stringify(result).includes('I want to die'), false);
});
test('crisis handoff and empty results are localized without inventing audio in another language', async () => {
  for (const [language, phrase] of [['ru', 'не хочу больше жить'], ['es', 'quiero morir']]) {
    const risk = await planIntelligenceRequest({ ...body, intent: { language, selectedTopics:['energy'], goalText:phrase } }, { loadCatalog: loader });
    assert.equal(risk.status, 'safety_handoff');
    assert.equal(JSON.stringify(risk).includes(phrase), false);
    const empty = await planIntelligenceRequest({ ...body, intent: { language, selectedTopics:['energy'] } }, { loadCatalog: loader });
    assert.equal(empty.status, 'no_match');
    assert.equal(empty.primary, undefined);
  }
});
test('interface and soundtrack languages stay separate', async () => {
  const result = await planIntelligenceRequest({ ...body, intent:{ language:'ru', audioLanguage:'en', selectedTopics:['energy'] } }, { loadCatalog:loader });
  assert.equal(result.status, 'recommend');
  assert.equal(result.primary.audioLanguage, 'en');
  assert.match(result.explanation, /выбранной/);
});


import { rankPracticeAssessments, reviewedPracticeVideos } from '../lib/holistic-support/practice-library-sources.mjs';
import { buildExplorerEntries } from '../lib/assessments/test-explorer.js';

test('explicit coaching test recommendations use selectable exact real source keys, not diagnoses or auto-starts', async () => {
  for (const language of ['en','ru','es']) {
    const entries=buildExplorerEntries({locale:language,audience:'account'});
    const request={...body,surface:'coaching',intent:{language,selectedTopics:['stress'],formats:['test'],maxDurationMinutes:1}};
    const result=await planIntelligenceRequest(request,{loadCatalog:async()=>{throw Error('video must not be loaded')}});
    assert.equal(result.status,'recommend');
    assert.equal(result.primary.resourceId,'hh-current-state');
    assert.equal(result.primary.resourceVersion,'v2');
    assert.equal(result.primary.href,'/'+language+'/app/tests?suggest=hh-current-state');
    assert.equal(result.primary.instrumentLanguage,language==='es'?'en':language);
    assert.equal(result.primary.durationSeconds,60);
    assert.equal(result.primary.requiresUserConfirmation,true);
    assert.equal(result.primary.audioLanguage,undefined);
    const actual=entries.find(x=>x.key===result.primary.resourceId);
    assert.equal(actual.selectable,true);
    assert.equal(actual.definition.instrumentLocale,result.primary.instrumentLanguage);
    const blocked={...actual,selectable:false};
    assert.deepEqual(rankPracticeAssessments([blocked],request.intent),[]);
    assert.deepEqual(rankPracticeAssessments([{...actual,managedSafety:true}],request.intent),[]);
    assert.deepEqual(rankPracticeAssessments(entries,{...request.intent,avoidSafetyFlags:['unknown']}),[]);
    const dismissed=await planIntelligenceRequest({...request,session:{dismissedIds:[result.primary.id]}});
    assert.equal(dismissed.status,'no_match');
  }
});
test('coaching library does not read catalogs when stopped, declined, or risk is unresolved',async()=>{
  let reads=0;
  const loaders={loadCatalog:async()=>{reads++;return {}},loadAssessments:async()=>{reads++;return []}};
  const request={...body,surface:'coaching',intent:{language:'en',selectedTopics:['stress'],formats:['test','video']}};
  assert.equal((await planIntelligenceRequest({...request,preflight:undefined},loaders)).status,'unavailable');
  assert.equal((await planIntelligenceRequest({...request,preflight:{immediateDanger:'yes',selfHarmThoughts:'no'}},loaders)).status,'safety_handoff');
  assert.equal((await planIntelligenceRequest({...request,clientAction:'decline'},loaders)).status,'no_match');
  assert.equal(reads,0);
});
test('coaching video resources require explicit rights, content review, verified time and matching audio language',async()=>{
  const candidate=videos.find(x=>x.youtube_id===sourceId);
  const request={...body,surface:'coaching',intent:{language:'en',selectedTopics:['energy'],formats:['video'],maxDurationMinutes:5}};
  assert.deepEqual(reviewedPracticeVideos([candidate],request.intent),[]);
  assert.equal((await planIntelligenceRequest(request,{loadCatalog:loader})).status,'no_match');
  // Synthetic fixture tests eligibility only, never a claim that this media has actually been reviewed.
  const reviewed={...candidate,editorial_status:'approved',embed_status:'confirmed',rights_status:'embed_approved',content_checked_at:'2026-12-04T00:00:00Z',claims_risk:'low',duration_verified_seconds:120,safety_flags:[]};
  const result=await planIntelligenceRequest(request,{loadCatalog:async()=>({videos:[reviewed]})});
  assert.equal(result.status,'recommend');assert.equal(result.primary.resourceId,sourceId);
  assert.equal(result.primary.durationKind,'verified');assert.equal(result.primary.durationSeconds,120);
  assert.equal(result.primary.requiresUserConfirmation,true);
  for(const patch of [{rights_status:'pending_embed_check'},{duration_verified_seconds:null},{duration_verified_seconds:301},{audio_language:'ru'},{claims_risk:'unknown'},{content_checked_at:'bad'},{safety_flags:null},{source_url:'https://example.test'}])assert.deepEqual(reviewedPracticeVideos([{...reviewed,...patch}],request.intent),[]);
  assert.deepEqual(reviewedPracticeVideos([{...reviewed,safety_flags:['imagery']}],{...request.intent,avoidSafetyFlags:['imagery']}),[]);
});
