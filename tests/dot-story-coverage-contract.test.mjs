import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeOwnerStoryCoverage as summary} from '../lib/practitioners/owner-telegram-story-coverage.mjs';
const plot={id:'test-p1'},plotId=plot.id;
const photos=Array.from({length:4},(_,i)=>({id:'p-'+i,poster:'/videos/holistic-house/film-collection-v3/p-'+i+'.jpg'}));
const ranked={candidateCount:4,hasFourApprovedSources:true,clipIds:['a','b','c','d'],mediaFidelity:'symbolic',status:'topic_matched_symbolic_plot_preview'};
test('zero approved media is NOT_READY, never photo fallback ready',()=>{
 const x=summary({plotId,plot,ranked:{candidateCount:0},photos:[]});
 assert.equal(x.readyForPlanning,false);assert.equal(x.status,'insufficient_approved_media');
 assert.equal(x.plannedSource,null);assert.equal(x.physicalMediaVerified,false);
});
test('only four distinct approved clip IDs or four distinct stills qualify planning',()=>{
 let x=summary({plotId,plot,ranked,photos});assert.equal(x.plannedSource,'licensed_mp4');assert.equal(x.readyForPlanning,true);
 for(const invalid of [{...ranked,clipIds:['a','a','b','c']},{...ranked,candidateCount:3},{...ranked,clipIds:undefined}]){
  x=summary({plotId,plot,ranked:invalid,photos});assert.equal(x.plannedSource,'licensed_still_photos');assert.equal(x.physicalMediaVerified,false);
 }
 x=summary({plotId,plot,photos:[photos[0],photos[0],photos[2],photos[3]]});assert.equal(x.readyForPlanning,false);
 x=summary({plotId,plot,photos:photos.map(x=>({...x,poster:'https://external.example/foo.jpg'}))});assert.equal(x.readyForPlanning,false);
});
test('invalid plot/aspect never admits supposedly approved sources, portrait result explicit',()=>{
 for(const params of [{plotId:'other',plot},{plotId,plot,targetAspect:'square'}]){
  const x=summary({...params,ranked,photos});assert.equal(x.readyForPlanning,false);assert.equal(x.status,'invalid_plot_or_aspect');
 }
 const x=summary({plotId,plot,ranked,photos,targetAspect:'portrait'});assert.equal(x.targetAspect,'portrait');assert.equal(x.physicalMediaVerified,false);
});
