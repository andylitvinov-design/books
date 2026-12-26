import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../components/practice-showcase.module.css',import.meta.url),'utf8');
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const rules=sel=>[...css.matchAll(new RegExp(escape(sel)+'\\s*\\{([^{}]+)\\}','g'))].map(x=>x[1]);
test('actual practice workspace small controls get an explicit 44px minimum target',()=>{
 for(const selector of ['.sectionTitle button','.resumeDismiss','.modalPrimary','.modalSecondary']){
  const heights=rules(selector).flatMap(x=>[...x.matchAll(/min-height:\s*(\d+)px/g)].map(y=>Number(y[1])));
  assert.ok(heights.length,selector);assert.ok(heights.every(n=>n>=44),selector+': '+heights);
 }
});
const rgb=hex=>hex.slice(1).match(/../g).map(x=>Number.parseInt(x,16)/255);
const lum=rgb=>rgb.map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
test('white text on primary practice actions satisfies 4.5:1 through both gradients',()=>{
 for(const selector of ['.modalPrimary','.screen .createActionPrimary']){
  const fills=rules(selector).flatMap(x=>[...x.matchAll(/background\s*:\s*([^;]+);/g)].map(y=>y[1]));
  assert.ok(fills.length,selector);
  for(const fill of fills){
   const colors=[...fill.matchAll(/#[0-9a-f]{6}/gi)].map(y=>rgb(y[0]));assert.equal(colors.length,2);
   for(let i=0;i<=100;i++){
    const pixel=colors[0].map((v,k)=>v+(colors[1][k]-v)*i/100);
    assert.ok(1.05/(lum(pixel)+.05)>=4.5,selector+': '+i+'%');
   }
  }
 }
});
