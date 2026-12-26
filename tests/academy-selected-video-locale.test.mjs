import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {academyHref,academyGroups} from '../lib/academy-navigation.mjs';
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
 assert.match(read('components/my-reiki-header.tsx'),/academyView === "myvideo" \? academyHref\(language,academyView,academyVideo\)/);
 assert.match(read('components/academy-section-page.tsx'),/academyVideo=\{view==="myvideo"\?video:undefined\}/);
});
