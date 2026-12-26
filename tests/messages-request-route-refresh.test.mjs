import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const file=name=>readFileSync(new URL('../components/app/'+name+'.jsx',import.meta.url),'utf8');
const A='11111111-1111-1111-1111-111111111111',B='22222222-2222-2222-2222-222222222222';
function effect(fileName,start,end,ctx){
 const src=file(fileName),a=src.indexOf(start),b=src.indexOf(end,a);
 assert.ok(a>=0&&b>a);
 const writes=[];
 runInNewContext(src.slice(a,b),{...ctx,useEffect:fn=>fn(),
  setSelectedId:v=>writes.push(['selected',v]),
  setSelectedKey:v=>writes.push(['selected',v]),
  setShowCard:v=>writes.push(['card',v]),
  setShowContact:v=>writes.push(['card',v]),
  setOpenDetail:v=>writes.push(['open',v]),setFilter:v=>writes.push(['filter',v]),setTab:v=>writes.push(['tab',v]),
  normalizeMessagesRequestId:v=>v,findMessagesRequestRow:(rows,id)=>rows.find(r=>r.kind==='request'&&r.id===id),
  inMessagesTab:()=>false
 });
 return writes;
}
function simple(route,prev,selected,rows,accountId='owner'){
 return effect('messages-simple-inbox',"  useEffect(()=>{\n    const previous=previousRequestIdRef.current\n    previousRequestIdRef.current=routeRequestId","\n  // Safari",{
 routeRequestId:route,previousRequestIdRef:{current:prev},selectedKey:selected,rows,accountId,embedded:false});
}
function client(route,prev,selected,requests){
 return effect('messages-client-requests',"  useEffect(()=>{\n    const previous=previousRequestIdRef.current\n    previousRequestIdRef.current=requestIdFromUrl","  const syncRequestUrl=",{
 requestIdFromUrl:route,previousRequestIdRef:{current:prev},selectedId:selected,requests});
}
const row=id=>({id,key:'request:'+id,kind:'request'});
test('unknown request URL must not retain a different request card',()=>{
 assert.deepEqual(simple(B,A,'request:'+A,[row(A)]),[['selected',''],['card',false],['open',true]]);
});
test('signed-out URL cannot retain old card',()=>{
 assert.deepEqual(simple(B,A,'request:'+A,[row(A)],''),[['selected',''],['card',false],['open',false]]);
});
test('same verified request refresh does not dismiss full details',()=>{
 assert.deepEqual(simple(A,A,'request:'+A,[row(A)]),[['tab','requests']]);
 assert.deepEqual(client(A,A,'request:'+A,[{id:A}]),[]);
});
test('client request unknown URL clears different selection',()=>{
 assert.deepEqual(client(B,A,'request:'+A,[{id:A}]),[['selected',''],['card',false]]);
});
test('new verified client request opens under same canonical route',()=>{
 assert.deepEqual(client(B,A,'request:'+A,[{id:A},{id:B}]),[['filter','all'],['selected','request:'+B],['card',false]]);
});
