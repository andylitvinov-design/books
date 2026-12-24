import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const require=createRequire(import.meta.url);
const dir='app/admin/command-center/';
const jsx=read(dir+'command-dependencies.jsx');
const {outputText}=ts.transpileModule(jsx,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,esModuleInterop:true}});
const exports={};
runInNewContext(outputText,{exports,require:x=>x.endsWith('.css')?{}:require(x)});
const html=(props)=>renderToStaticMarkup(createElement(exports.CommandDependencies,props));

test('owner auth precedes any dependency read; opt-in link has prefetch disabled',()=>{
 const page=read(dir+'page.tsx');
 assert.match(page,/if\(!await requireAdminRequest\(\)\)redirect\('\/admin\/login'\);[\s\S]*if\(showDependencies\)preview=await transaction\(/);
 assert.match(read(dir+'command-center-mobile.jsx'),/href="\/admin\/command-center\?view=dependencies" prefetch=\{false\}/);
 assert.doesNotMatch(jsx,/fetch\(|useEffect|setInterval|<button|<form/);
});
test('unavailable graph is distinctly unknown; ordinary candidates are never an execution button',()=>{
 for(const [lang,phrase] of [['en','Not enough data for a plan'],['ru','Недостаточно данных для плана'],['es','No hay datos suficientes para un plan']]){
  const text=html({lang,tasks:[],preview:{status:'unknown'}});
  assert(text.includes(phrase));
  assert(!text.includes('(0)'));
 }
 const text=html({lang:'en',tasks:[{id:'a',title:'<script>private title</script>'}],preview:{status:'planned',ready:[{id:'a'}],blocked:[{id:'b',reason:'WAITING_DEPENDENCY_EVIDENCE',dependencies:['a']}]}});
 assert(text.includes('Dependency evidence pending'));
 assert(text.includes('&lt;script&gt;'));
 assert.doesNotMatch(text,/<script|<button|<form/);
});

test('prerequisites distinguish functional proof and verified output without an execution action',()=>{
 const text=html({lang:'ru',tasks:[{id:'a',title:'Публикация'},{id:'b',title:'Аудит'}],preview:{status:'planned',
  ready:[{id:'a',impact:2}],blocked:[{id:'c',reason:'WAITING_DEPENDENCY_EVIDENCE',dependencies:['a','b'],dependencyRequirements:{a:'live',b:'verified'}}]}});
 assert.match(text,/Публикация · Нужна проверка работы на сайте/);
 assert.match(text,/Аудит · Нужен проверенный результат/);
 assert.match(text,/Зависящих задач: 2/);
 assert.doesNotMatch(text,/<button|<form/);
});
