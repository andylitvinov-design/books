import test from 'node:test';
import assert from 'node:assert/strict';
import {observeDirectoryMedia,DIRECTORY_MEDIA_MARGIN_PX,publicHeroLayerRequested} from '../lib/public-coach-directory-media.mjs';
function directoryObserverFixture(){
 const element={},other={};let notify,observed,options,disconnects=0,requests=0;
 class Observer{
  constructor(callback,config){notify=callback;options=config;}
  observe(node){observed=node;}
  disconnect(){disconnects++;}
 }
 const stop=observeDirectoryMedia(element,()=>requests++,Observer);
 const entry=(target=element,isIntersecting=true,width=100,height=130)=>({target,isIntersecting,boundingClientRect:{width,height}});
 return {element,other,entry,notify,stop,observed,options,requests:()=>requests,disconnects:()=>disconnects};
}
test('directory media requests exactly once, only for its near and sized card',()=>{
 const f=directoryObserverFixture();
 assert.equal(f.observed,f.element);
 assert.deepEqual(f.options,{rootMargin:DIRECTORY_MEDIA_MARGIN_PX+'px 0px',threshold:0});
 f.notify([f.entry(f.other),f.entry(f.element,false),f.entry(f.element,true,0,0)]);
 assert.equal(f.requests(),0);
 f.notify([f.entry()]);f.notify([f.entry()]);
 assert.equal(f.requests(),1);assert.equal(f.disconnects(),1);
});
test('unmounted directory media cannot request a late poster',()=>{
 const f=directoryObserverFixture();f.stop();f.notify([f.entry()]);
 assert.equal(f.requests(),0);assert.equal(f.disconnects(),1);
});
test('unsupported observer fails open to the original visible media',()=>{
 let requests=0;
 const stop=observeDirectoryMedia({},()=>requests++,null);
 stop();assert.equal(requests,1);
 assert.throws(()=>observeDirectoryMedia(null,()=>{},null),/target required/);
});

test('initial public hero loads only the active original, not hidden HD roles',()=>{
 const requested=(role,visibleRole,hasReturn=true)=>['opening','return','presence'].filter(videoRole=>publicHeroLayerRequested({role,videoRole,visibleRole,hasReturn}));
 assert.deepEqual(requested('opening',null),['opening']);
 assert.deepEqual(requested('opening','opening'),['opening','return']);
 assert.deepEqual(requested('return','opening'),['opening','return']);
 assert.deepEqual(requested('return','return'),['return','presence']);
 assert.deepEqual(requested('presence','return'),['return','presence']);
 assert.deepEqual(requested('presence','presence'),['presence']);
 assert.deepEqual(requested('opening','opening',false),['opening','presence']);
 assert.deepEqual(requested('presence',null,false),['presence']);
 assert.equal(publicHeroLayerRequested({role:'invalid',videoRole:'invalid',visibleRole:null}),false);
});
