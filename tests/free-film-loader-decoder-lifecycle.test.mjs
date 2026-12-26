import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareFourFilmSources} from '../lib/mandala/free-film-source-loader.mjs';
const shots=['a','b','c','d'].map(sceneId=>({sceneId}));
class Player extends EventTarget {
 constructor(ready=false){
  super();this.readyState=ready?2:0;this.videoWidth=ready?640:0;this.videoHeight=ready?360:0;
  this.currentTime=0;this.duration=10;this.seeking=false;this.networkState=1;this.error=null;
  this.pauses=0;this.plays=0;
 }
 play(){this.plays++;return new Promise(resolve=>{this.resolvePlay=resolve})}
 pause(){this.pauses++}
 load(){}
 decoded(){this.readyState=2;this.videoWidth=640;this.videoHeight=360;this.dispatchEvent(new Event('loadeddata'))}
}
const players=()=>Object.fromEntries(shots.map(({sceneId})=>[sceneId,new Player()]));
test('distinct scene IDs cannot alias one decoder',async()=>{
 const v=new Player(true);
 await assert.rejects(prepareFourFilmSources(shots,{a:v,b:v,c:v,d:v}),/four_scene_player_reused/);
});
test('failure stops every decoder primed by this preparation',async()=>{
 const p=players(),result=prepareFourFilmSources(shots,p,{timeoutMs:100});
 p.b.error={code:3};p.b.dispatchEvent(new Event('error'));
 await assert.rejects(result,/four_scene_decode_failed:b/);
 for(const v of Object.values(p))assert.ok(v.pauses>=1);
});
test('timeout releases primed decoders',async()=>{
 const p=players();
 await assert.rejects(prepareFourFilmSources(shots,p,{timeoutMs:5}),/four_scene_load_timeout/);
 for(const v of Object.values(p))assert.ok(v.pauses>=1);
});
test('late play settlement after readiness cannot pause a newly started renderer',async()=>{
 const p=players(),result=prepareFourFilmSources(shots,p,{timeoutMs:100});
 for(const v of Object.values(p))v.decoded();
 assert.deepEqual(await result,{ready:4,total:4});
 const counts=Object.values(p).map(v=>v.pauses);
 for(const v of Object.values(p))v.resolvePlay();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(Object.values(p).map(v=>v.pauses),counts);
});
