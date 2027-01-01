import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {academyHref,academyGroups,academyVideoLocaleHref,academyVideoSelection} from '../lib/academy-navigation.mjs';
test('selected public video survives language switch in all locales',()=>{
 for(const locale of ['ru','en','es'])assert.equal(academyHref(locale,'myvideo','AbCdEf_123-'),'/'+locale+'/academy/principles-of-energywork?section=myvideo&video=AbCdEf_123-');
});
test('malformed, duplicate, external and arbitrary input cannot be carried into the link',()=>{
 for(const v of [undefined,null,'a','abcdefghijkl','abc&new=123','https://x','abcdefghi?x',['AbCdEf_123-']])assert.equal(academyHref('ru','myvideo',v),'/ru/academy/principles-of-energywork?section=myvideo');
});
test('every other destination remains unchanged even with a video parameter',()=>{
 for(const locale of ['ru','en','es'])for(const g of academyGroups)for(const c of g.children)assert.equal(academyHref(locale,c.id,'AbCdEf_123-'),academyHref(locale,c.id));
});
test('header receives selected video only in MyVideo, no navigation or playback bypass',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const header=read('components/my-reiki-header.tsx');
 const expression=header.match(/href=\{(academyView \?[\s\S]+?)\} lang=\{language\}/)?.[1];
 assert.ok(expression,'real header language destination');
 const route=new Function('language','academyView','academyVideo','videoSelection','academyHref','academyVideoLocaleHref','modulePath','program','section','return ('+expression+')');
 const clip='AbCdEf_123-';
 const resolve=(language,view,video,selection)=>route(language,view,video,selection,academyHref,academyVideoLocaleHref,null,'free',null);
 for(const locale of ['ru','en','es']){
  const root='/'+locale+'/academy/principles-of-energywork?section=myvideo';
  for(const selection of [undefined,academyVideoSelection()])assert.equal(resolve(locale,'myvideo',clip,selection),root+'&video='+clip);
  for(const topic of ['energy','money','egypt','greek']){
   for(const feed of ['practices','courses']){
    const selection=academyVideoSelection(topic,feed);
    assert.equal(resolve(locale,'myvideo',clip,selection),root+(feed==='practices'?'&video='+clip:'')+'&topic='+topic+'&feed='+feed);
    assert.equal(resolve(locale,'myvideo','https://x',selection),root+'&topic='+topic+'&feed='+feed);
    for(const group of academyGroups)for(const child of group.children)assert.equal(resolve(locale,child.id,clip,selection),academyHref(locale,child.id));
   }
  }
 }
 const section=read('components/academy-section-page.tsx');
 assert.match(section,/academyVideo=\{view==="myvideo"\?video:undefined\}/);
 assert.match(section,/videoSelection=\{view==="myvideo"\?videoSelection:undefined\}/);
});
