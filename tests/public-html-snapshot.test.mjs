import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {PUBLIC_DOCUMENTS,snapshotCandidate} from '../lib/public-html-snapshot-policy.mjs';
import {securePublicSnapshot} from '../lib/public-html-snapshot-build.mjs';

const item=PUBLIC_DOCUMENTS[0];
const candidate=(overrides={},headers={})=>snapshotCandidate({
 pathname:item.path,method:'GET',search:'',enabled:true,
 headers:new Headers({accept:'text/html',...headers}),...overrides
});
test('exact public document allowlist has all nine localized routes',()=>{
 assert.equal(PUBLIC_DOCUMENTS.length,9);
 for(const doc of PUBLIC_DOCUMENTS)assert.equal(candidate({pathname:doc.path}),doc);
 for(const pathname of ['/','/en/app','/ru/app/daybook','/en/my-coach/sessions','/admin','/api/app','/en/my-coach/','/en/my-coach/programs/other'])assert.equal(candidate({pathname}),null);
});
test('all account, query, RSC, action, cache-bypass and non-document requests bypass snapshots',()=>{
 for(const name of ['cookie','authorization','rsc','next-router-state-tree','next-router-prefetch','next-router-segment-prefetch','next-url','x-nextjs-data','next-action','range','x-hh-snapshot-source']) assert.equal(candidate({}, {[name]:'1'}),null,name);
 for(const search of ['?clarityDay=1','?courseRunId=demo','?coach=max','?goalCourse=demo','?__hh_dynamic=1','?_rsc=abc'])assert.equal(candidate({search}),null);
 assert.equal(candidate({enabled:false}),null);
 assert.equal(candidate({method:'POST'}),null);
 assert.equal(candidate({}, {accept:'text/x-component'}),null);
 assert.equal(candidate({}, {'cache-control':'no-cache'}),null);
 assert.equal(candidate({}, {pragma:'no-cache'}),null);
 assert.equal(candidate({method:'HEAD'}),item);
});
const nonce='fixture123';
const policy="default-src 'self'; script-src 'self' 'nonce-"+nonce+"' 'strict-dynamic' https://www.googletagmanager.com; object-src 'none'; frame-ancestors 'none'";
const inline='self.__next_f.push([1,"test"]);';
const bytes=Buffer.from('window.fixture=1;');
const sha=x=>'sha256-'+createHash('sha256').update(x).digest('base64');
const doc=(scripts)=>'<!DOCTYPE html><html lang="en"><body data-my-coach-page>'+scripts+'</body></html>';
const validScripts='<script nonce="'+nonce+'">'+inline+'</script><script src="/_next/static/chunks/example.js?dpl=fixture" nonce="'+nonce+'"></script>';
const input={item,csp:policy,staticDir:'/tmp/hh-fixture',read:async file=>{assert.match(file,/\/chunks\/example\.js$/);return bytes;}};
test('exact Next script bytes receive CSP hashes and external script integrity',async()=>{
 const output=await securePublicSnapshot({...input,html:doc(validScripts)});
 assert.equal(output.path,item.path);
 assert.ok(output.csp.includes("'"+sha(inline)+"'"));
 assert.ok(output.csp.includes("'"+sha(bytes)+"'"));
 assert.ok(output.html.includes('integrity="'+sha(bytes)+'"'));
 assert.ok(output.csp.includes("'strict-dynamic'"));
 assert.ok(output.csp.includes("frame-ancestors 'none'"));
 assert.ok(!output.csp.includes('nonce-'));
 assert.ok(!output.csp.includes('unsafe-inline'));
});
test('reject unexpected scripts, missing nonce, traversal, unsafe CSP and wrong locale',async()=>{
 for(const invalid of [
 '<script>alert(1)</script>',
 '<script nonce="wrong">alert(1)</script>',
 '<script nonce="'+nonce+'" src="https://evil.example/test.js"></script>',
 '<script nonce="'+nonce+'" src="/_next/static/%2e%2e/%2e%2e/test.js"></script>',
 '<script nonce="'+nonce+'" src="/_next/static/chunks/example.js" integrity="wrong"></script>',
 ]) await assert.rejects(securePublicSnapshot({...input,html:doc(invalid)}));
 await assert.rejects(securePublicSnapshot({...input,html:doc(validScripts).replace('lang="en"','lang="ru"')}));
 await assert.rejects(securePublicSnapshot({...input,html:doc(validScripts),csp:policy.replace("'strict-dynamic'","'unsafe-inline'")}));
});

test('webpack script preload carries the same verified integrity as its script',async()=>{
 const preload='<link rel="preload" as="script" fetchPriority="low" nonce="'+nonce+'" href="/_next/static/chunks/example.js?dpl=fixture"/>';
 const result=await securePublicSnapshot({...input,html:doc(preload+validScripts)});
 const integrity=sha(bytes);
 assert.ok(result.html.includes('href="/_next/static/chunks/example.js?dpl=fixture" integrity="'+integrity+'"/>'));
 assert.ok(result.html.includes('src="/_next/static/chunks/example.js?dpl=fixture" nonce="'+nonce+'" integrity="'+integrity+'">'));
 assert.ok(result.csp.includes("'"+integrity+"'"));
 for(const bad of [
  preload.replace('example.js','unknown.js'),
  preload.replace('nonce="'+nonce+'"','nonce="wrong"'),
  preload.replace('/>',' integrity="sha256-wrong"/>'),
 ]) await assert.rejects(securePublicSnapshot({...input,html:doc(bad+validScripts)}));
});


test('Vercel and existing performance CI use the same fail-closed snapshot build sequence',async()=>{
 const {readFile}=await import('node:fs/promises');
 const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
 const config=JSON.parse(await read('vercel.json'));
 const pkg=JSON.parse(await read('package.json'));
 const workflow=await read('.github/workflows/hh-public-performance-audit.yml');
 const command='node scripts/build-public-html-snapshots.mjs --prepare && npm run build && node scripts/build-public-html-snapshots.mjs';
 assert.equal(config.buildCommand,command);
 assert.equal(config.git.deploymentEnabled,false);
 assert.equal(pkg.scripts.build,'next build');
 assert.ok(!JSON.stringify(pkg.scripts).includes('build-public-html-snapshots.mjs'));
 const step=workflow.split('- name: Actual Next production build and public document generation')[1]?.split('\n      - name:')[0];
 assert.ok(step?.includes('HH_PUBLIC_HTML_STATIC_PILOT: \'true\''));
 assert.ok(step?.includes('run: '+command));
});

test('plain anonymous curl can reach only canonical My Coach snapshots',()=>{
 for(const doc of PUBLIC_DOCUMENTS){
  assert.equal(candidate({pathname:doc.path},{accept:'*/*'}),doc.page==='my-coach'?doc:null);
 }
 assert.equal(candidate({method:'HEAD'},{accept:'*/*'}),item);
 assert.equal(candidate({}, {accept:'*/*','sec-fetch-dest':'document','sec-fetch-mode':'navigate'}),item);
 for(const accept of ['','application/json','text/x-component','application/json, */*','*/*;q=0'])assert.equal(candidate({}, {accept}),null,accept);
 for(const name of ['cookie','authorization','rsc','next-router-state-tree','next-router-prefetch','next-router-segment-prefetch','next-url','x-nextjs-data','next-action','range','x-hh-snapshot-source']) assert.equal(candidate({}, {accept:'*/*',[name]:'1'}),null,name);
 for(const headers of [{'sec-fetch-dest':'empty'},{'sec-fetch-dest':'script'},{'sec-fetch-mode':'cors'},{'sec-fetch-mode':'no-cors'},{'cache-control':'no-cache'},{pragma:'no-cache'}])assert.equal(candidate({}, {accept:'*/*',...headers}),null);
 assert.equal(candidate({search:'?_rsc=fixture'},{accept:'*/*'}),null);
 assert.equal(candidate({method:'POST'},{accept:'*/*'}),null);
 assert.equal(candidate({pathname:'/en/app'},{accept:'*/*'}),null);
});
