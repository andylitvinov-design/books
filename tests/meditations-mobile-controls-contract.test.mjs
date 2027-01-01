import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../components/meditation-practice-app.module.css',import.meta.url),'utf8');
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const rules=sel=>[...css.matchAll(new RegExp(escape(sel)+'\\s*\\{([^{}]+)\\}','g'))].map(x=>x[1]);
test('visible meditation controls retain 44px minimum in all height queries',()=>{
 for(const selector of ['.back','.topic','.field select','.viewTabs button','.navigate button','.footerLinks a','.empty a']){
  const values=rules(selector).flatMap(x=>[...x.matchAll(/min-height:\s*(\d+)px/g)].map(y=>Number(y[1])));
  assert.ok(values.length,selector);assert.ok(values.every(n=>n>=44),selector+': '+values);
 }
});
test('narrow 320px grid has no fixed column minimum larger than available width',()=>{
 const controls=rules('.controlRow').filter(r=>r.includes('grid-template-columns'));
 assert.ok(controls.length>=2);
 for(const r of controls)assert.match(r,/grid-template-columns:minmax\(0,1fr\) minmax\(0,1\.[24]fr\)/);
});
test('short app allows vertical scroll, preserves footer copy and video iframe',()=>{
 assert.match(rules('.app')[0],/overflow-y:auto/);assert.match(rules('.shell')[0],/min-height:100%;height:auto/);
 assert.doesNotMatch(css,/\.footer p\s*\{[^{}]*display:none/);
 assert.match(rules('.stage')[0],/aspect-ratio:16\/9/);
 assert.match(rules('.stage iframe')[0],/width:100%;height:100%/);
});
