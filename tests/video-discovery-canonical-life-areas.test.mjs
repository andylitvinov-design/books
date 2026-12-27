import test from 'node:test';
import assert from 'node:assert/strict';
import {VIDEO_LIFE_AREAS,lifeAreasForIntent,lifeAreasForStudioCategory,normalizeDiscoveryFacets,videoMatchesFacets} from '../lib/video-discovery/taxonomy.mjs';
import {parseAiVideoLabels} from '../lib/video-discovery/curation.mjs';
import {rankDiscoveryVideos} from '../lib/video-discovery/ranker.mjs';

test('all four canonical life areas round trip from Studio and accepted suggestions',()=>{
  for(const area of VIDEO_LIFE_AREAS){
    assert.deepEqual(lifeAreasForIntent(area),[area]);
    assert.deepEqual(lifeAreasForStudioCategory(area),[area]);
    const labels=parseAiVideoLabels(JSON.stringify({goals:[area],summary:'Synthetic editorial label',confidence:'high',warnings:[]}));
    assert.equal(labels.reviewRequired,true);
    const video={id:'synthetic-'+area,kind:'video',topicTags:labels.suggestedGoals};
    assert.deepEqual(normalizeDiscoveryFacets(video).lifeAreas,[area]);
    assert.equal(videoMatchesFacets(video,{area}),true);
    assert.deepEqual(rankDiscoveryVideos([video],{area}),[video]);
  }
});
test('legacy aliases and explicit reviewed classification are unchanged',()=>{
  assert.deepEqual(lifeAreasForIntent('energy'),['energy_health']);
  assert.deepEqual(lifeAreasForIntent('health'),['energy_health']);
  assert.deepEqual(lifeAreasForIntent('meaning'),['personal_growth']);
  assert.deepEqual(lifeAreasForIntent('practices'),[]);
  assert.deepEqual(normalizeDiscoveryFacets({lifeAreas:['relationships'],topicTags:['energy_health']}).lifeAreas,['relationships']);
  const video={id:'mixed',kind:'video',topicTags:['energy','energy_health','health','work']};
  assert.deepEqual(normalizeDiscoveryFacets(video).lifeAreas,['energy_health','business']);
  assert.deepEqual(rankDiscoveryVideos([video],{area:'energy_health'}),[video]);
  assert.deepEqual(rankDiscoveryVideos([video],{area:'personal_growth'}),[]);
});
test('unknown or inherited keys never crash or invent a fifth life area',()=>{
  for(const key of ['__proto__','constructor','toString','hasOwnProperty','unknown',null,12])assert.deepEqual(lifeAreasForIntent(key),[]);
  const video={id:'mixed-invalid',kind:'video',topicTags:['energy_health','__proto__','constructor']};
  assert.deepEqual(normalizeDiscoveryFacets(video).lifeAreas,['energy_health']);
  assert.deepEqual(rankDiscoveryVideos([video],{area:'energy_health'}),[video]);
});
