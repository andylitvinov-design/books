import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
import ts from 'typescript';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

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
  assert.ok(Buffer.byteLength(html,'utf8')<1800,'keep the useful first screen compact');
  assert.equal(links.length,new Set(links).size);
  assert.ok(links.includes('#my-coach-heading'));
  assert.ok(links.includes('/'+locale+'/tests'));
  assert.ok(links.every(href=>href==='#my-coach-heading'||href.startsWith('/'+locale+'/')));
  for(const item of model.getSiteNavigation(locale).filter(x=>!['home','cabinet'].includes(x.id)))
    assert.ok(links.includes(item.href),'reuse canonical destination '+item.id);
  assert.doesNotMatch(html,/<(?:script|iframe|video|img)\b/);
});
test('welcome precedes catalog on public entry, not on course or resumed sessions',()=>{
  const page=read('app/[locale]/my-coach/page.jsx');
  const entry='{!day&&!goalCourseId&&query?.courseRunId===undefined&&<HomeQuickStart locale={locale} />}';
  assert.ok(page.includes(entry));
  assert.ok(page.indexOf(entry)<page.indexOf('<MyCoachCatalog'));
  assert.doesNotMatch(read('components/home-quick-start.tsx'),/^["']use client["']/m);
});
