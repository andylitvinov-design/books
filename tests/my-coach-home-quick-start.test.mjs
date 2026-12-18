import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {resolveHomeEntry} from '../lib/home-entry-routing.mjs';

const require=createRequire(import.meta.url);
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
function compile(path,lookup){
  const {outputText,diagnostics}=ts.transpileModule(read(path),{
    reportDiagnostics:true,fileName:path,
    compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}
  });
  assert.equal(diagnostics.length,0);
  const exports={};
  runInNewContext(outputText,{exports,require:lookup});
  return exports;
}
const model=compile('lib/site-navigation-model.js',()=>{throw Error('public navigation has a runtime dependency');});
const {HomeQuickStart}=compile('components/home-quick-start.tsx',key=>{
  if(key==='react/jsx-runtime')return require(key);
  if(key==='@/lib/site-navigation-model')return model;
  if(key.endsWith('.module.css'))return {default:{}};
  throw Error('unexpected welcome dependency: '+key);
});
for(const locale of ['en','ru','es'])test('public welcome is scriptless and locale-correct: '+locale,()=>{
  const html=renderToStaticMarkup(createElement(HomeQuickStart,{locale}));
  const links=[...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
  assert.ok(Buffer.byteLength(html,'utf8')<2200,'keep the useful first screen compact');
  assert.equal(links.length,new Set(links).size);
  assert.ok(links.includes('/'+locale+'/my-coach'));
  assert.ok(links.includes('/'+locale+'/tests'));
  assert.ok(links.every(href=>href==='/'||href==='/?welcome=ru'||href==='/?welcome=es'||href.startsWith('/'+locale+'/')));
  for(const item of model.getSiteNavigation(locale).filter(x=>!['home','cabinet'].includes(x.id)))
    assert.ok(links.includes(item.href),'reuse canonical destination '+item.id);
  assert.match(html,/<form[^>]+action="\/"[^>]+method="get"/);
  for(const lang of ['en','ru','es'])assert.match(html,new RegExp('<button(?=[^>]*name="welcome")(?=[^>]*value="'+lang+'")[^>]*>'));
  assert.doesNotMatch(html,/<(?:script|iframe|video|img)\b/);
});

test('bare root and a single language query get welcome; parameterized My Coach links keep their destination',()=>{
  assert.deepEqual(resolveHomeEntry({}),{locale:'en',redirectTo:null});
  for(const locale of ['ru','en','es'])assert.deepEqual(resolveHomeEntry({welcome:locale}),{locale,redirectTo:null});
  const link=resolveHomeEntry({lang:'ru',clarityDay:'2',courseRunId:'internal-reference',utm_tag:['a','b']});
  assert.equal(link.redirectTo,'/ru/my-coach?lang=ru&clarityDay=2&courseRunId=internal-reference&utm_tag=a&utm_tag=b');
  assert.equal(resolveHomeEntry({lang:['es','en'],next:'//outside.example/x'}).redirectTo,'/es/my-coach?lang=es&lang=en&next=%2F%2Foutside.example%2Fx');
  assert.equal(resolveHomeEntry({full:'1'}).redirectTo,'/en/my-coach?full=1');
});
test('canonical My Coach retains the previously approved layout and route aliases',()=>{
  assert.doesNotMatch(read('app/[locale]/my-coach/page.jsx'),/HomeQuickStart/);
  assert.match(read('app/welcome/page.tsx'),/<main><HomeQuickStart locale=\{locale\} \/><\/main>/);
  const config=read('next.config.ts');
  const direct = config.indexOf('{ source: "/", destination: "/welcome/instant"');
  const fallback = config.indexOf('{ source: "/", destination: "/welcome" }');
  assert.ok(direct >= 0 && fallback > direct);
  const welcome = config.indexOf('{ source: "/welcome", destination: "/welcome/instant"');
  const guard = config.indexOf('const skipNonDocument = [');
  assert.ok(guard >= 0 && guard < direct && direct < welcome && welcome < fallback);
  const dispatch = config.slice(guard,fallback);
  assert.equal((dispatch.match(/missing: \[\.\.\.skipNonDocument\]/g)||[]).length,2);
  for(const key of ['rsc','next-router-state-tree','next-router-prefetch','next-router-segment-prefetch','_rsc','accept'])
    assert.ok(dispatch.includes('key: "'+key+'"'),key);
  const instant=read('app/welcome/instant/route.ts');
  assert.match(instant,/rootWelcomeDocument\(locale\)/);
  assert.match(instant,/private, no-store/);
  for(const locale of ['ru','en','es'])assert.ok(config.includes('{ source: "/'+locale+'", destination: "/'+locale+'/my-coach"'));
  assert.doesNotMatch(read('components/home-quick-start.tsx'),/^["']use client["']/m);
});
