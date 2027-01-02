import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rankDiscoveryVideos} from '../lib/video-discovery/ranker.mjs';
import {VIDEO_LIFE_AREAS,normalizeDiscoveryFacets,videoMatchesFacets,lifeAreasForIntent} from '../lib/video-discovery/taxonomy.mjs';
const base={kind:'video',youtubeId:'synthetic01',audioLanguage:'ru',title:'Synthetic example',curation:'verified',contentType:'soft_meditation',directions:['temple','magical'],traditions:['egyptian']};
test('exact four roots, no fifth practice or goals category',()=>{
 assert.deepEqual(VIDEO_LIFE_AREAS,['business','relationships','energy_health','personal_growth']);
 assert.deepEqual(lifeAreasForIntent('money'),['business']);assert.deepEqual(lifeAreasForIntent('goals'),['personal_growth']);assert.deepEqual(lifeAreasForIntent('health'),['energy_health']);assert.deepEqual(lifeAreasForIntent('practices'),[]);
});
test('same canonical ID may match four distinct filtered views once per view',()=>{
 const entry={...base,lifeAreas:[...VIDEO_LIFE_AREAS,'business','invalid']};
 for(const area of VIDEO_LIFE_AREAS){const results=rankDiscoveryVideos([entry,{...entry}],{area,contentType:'soft_meditation',direction:'magical',tradition:'egyptian'});assert.equal(results.length,1);assert.equal(results[0].youtubeId,base.youtubeId);}
 assert.equal(rankDiscoveryVideos([entry],{area:'not-a-root'}).length,0);
});
test('facets do not silently follow platform; explicit type and direction win, tradition only if eligible',()=>{
 const x=normalizeDiscoveryFacets({...base,sourceGroup:'videos/egypt-osiris',contentType:'energy_boost_practice',directions:['somatic'],lifeAreas:['relationships','relationships']});
 assert.deepEqual(x,{lifeAreas:['relationships'],contentType:'energy_boost_practice',directions:['somatic'],traditions:[]});
 assert.equal(videoMatchesFacets({...base,directions:['somatic']},{tradition:'egyptian'}),false);
});
test('duplicate alias failing area filter must not suppress same canonical eligible card',()=>{
 const first={...base,lifeAreas:['business']}, second={...base,lifeAreas:['relationships']};
 assert.equal(rankDiscoveryVideos([first,second,second],{area:'relationships'}).length,1);
});
test('duplicate earlier audio variant must not suppress eligible selected language',()=>{
 const first={...base,audioLanguage:'ru'},second={...base,audioLanguage:'en'};
 const result=rankDiscoveryVideos([first,second,second],{language:'en'});
 assert.equal(result.length,1);assert.equal(result[0].audioLanguage,'en');
});
test('hidden and saved-only filters are preserved, no duplicate or malformed item',()=>{
 const a={...base,id:'a'},b={...base,youtubeId:'synthetic02'};
 assert.deepEqual(rankDiscoveryVideos([null,{},a,a,b],{hiddenIds:[a.youtubeId]}).map(x=>x.youtubeId),[b.youtubeId]);
 assert.deepEqual(rankDiscoveryVideos([a,a,b],{savedOnly:true,savedIds:[a.youtubeId]}).map(x=>x.youtubeId),[a.youtubeId]);
});
test('actual component exposes independent axes, conditional tradition and passes them to ranking',()=>{
 const src=readFileSync(new URL('../components/video-discovery.tsx',import.meta.url),'utf8');
 for(const name of ['VIDEO_CONTENT_TYPES','VIDEO_DIRECTIONS','VIDEO_TRADITIONS']) assert.match(src,new RegExp(name+'\\.map'));
 assert.match(src,/VIDEO_LIFE_AREAS\.indexOf\(area\)/);
 assert.match(src,/setDirection\(event.target.value\);setTradition\("all"\)/);
 assert.match(src,/direction==="temple"\|\|direction==="magical"/);
 assert.match(src,/rankDiscoveryVideos\(collectionVideos,\{\s*goal,area,contentType,direction,tradition,language/);
});
