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

test('public snapshot requires explicit document Accept on every route',()=>{
 for(const doc of PUBLIC_DOCUMENTS){
  assert.equal(candidate({pathname:doc.path},{accept:'*/*'}),null,doc.path);
  assert.equal(candidate({pathname:doc.path,method:'HEAD'},{accept:'*/*'}),null,doc.path+' HEAD');
 }
});

test('performance CI isolates the static pilot and owns real Next processes',async()=>{
 const {readFile}=await import('node:fs/promises');
 const workflow=await readFile(new URL('../.github/workflows/hh-public-performance-audit.yml',import.meta.url),'utf8');
 const step=name=>workflow.split('- name: '+name)[1]?.split('\n      - name:')[0]||'';
 const network=step('Measure stylesheet requests and document payloads on the exact PR build');
 const comparison=step('Compare protected BASE vs current PR on same local transport');
 const snapshot=step('Verify local production document routing, isolation and hydration');
 for(const block of [network,comparison,snapshot]){
  assert.ok(block.includes('node node_modules/next/dist/bin/next start --hostname 127.0.0.1'),'direct child');
  assert.doesNotMatch(block,/\bnpm start\b/);
  assert.ok(block.includes('kill -0'),'child readiness');
  assert.match(block,/trap '[^\n]*wait "/);
 }
 assert.match(comparison,/cd "\$baseline_dir" && exec node .*--port 3398/);
 assert.match(network,/--port 3399/);
 assert.match(comparison,/--port 3399/);
 assert.match(snapshot,/HH_SNAPSHOT_SMOKE_URL: http:\/\/127\.0\.0\.1:3401/);
 assert.match(snapshot,/--port 3401/);
 assert.doesNotMatch(snapshot,/--port 3399/);
 assert.ok(snapshot.includes('Accept: text/html'),'document request');
 assert.ok(snapshot.includes('build-static-v1'),'actual snapshot response');
 assert.ok(snapshot.includes('node scripts/verify-public-html-snapshot-local.mjs'),'full audit retained');
});

test('catalogue loader pins both representations, starts once on paint or input and keeps canonical fallback',async t=>{
 const {mkdtemp,readFile,rm}=await import('node:fs/promises')
 const {tmpdir}=await import('node:os')
 const {join}=await import('node:path')
 const {brotliDecompressSync}=await import('node:zlib')
 const {runInNewContext}=await import('node:vm')
 const staticDir=await mkdtemp(join(tmpdir(),'hh-public-sri-'))
 t.after(()=>rm(staticDir,{recursive:true,force:true}))
 const chunk=Buffer.from('window.fixture=1;'.repeat(2400))
 const src='/_next/static/chunks/123-456.js?dpl=fixture'
 const compressed='/_next/static/hh-br/'+createHash('sha256').update(chunk).digest('hex')+'.js'
 const html=doc('<main data-my-coach-catalog><link media="print" fetchpriority="low" data-hh-full-css="" rel="stylesheet" href="/a.css"></main>'+
  '<script src="'+src+'" async="" nonce="'+nonce+'"></script>')
 const args={html,item,csp:policy,staticDir,read:async()=>chunk}
 const result=await securePublicSnapshot(args)
 assert.deepEqual(brotliDecompressSync(await readFile(join(staticDir,compressed.slice('/_next/static/'.length)))),chunk)
 const loader=result.html.match(/<script>([\s\S]+)<\/script><\/body>/)?.[1]
 assert.ok(loader)
 for(const payload of [chunk,loader])assert.ok(result.csp.includes("'"+sha(payload)+"'"))
 assert.ok(result.html.includes('data-hh-full-css="" disabled=""'))
 assert.ok(result.html.includes('type="application/x-hh-chunk" src="'+src+'"'))
 assert.ok(result.html.includes('integrity="'+sha(chunk)+'"'))
 for(const invalid of ['../outside','123-456.js?dpl=x&extra=1','123-456.js?dpl=bad%3C']){
  await assert.rejects(securePublicSnapshot({...args,html:html.replace('123-456.js?dpl=fixture',invalid)}))
 }
 for(const [encoding,trigger] of [['br','frame'],['gzip','pointerdown'],[null,'keydown'],['br','beforeprint'],['br','timeout'],['identity','hidden']]){
  const frames=[],events=new Map(),appended=[],link={disabled:true}
  let timer
  const document={hidden:trigger==='hidden',querySelector:()=>null,querySelectorAll:()=>[link],
    createElement:tag=>{assert.equal(tag,'script');return {}},head:{appendChild:node=>appended.push(node)}}
  const window={performance:{getEntriesByType:()=>[{contentEncoding:encoding}]}}
  runInNewContext(loader,{document,window,requestAnimationFrame:fn=>frames.push(fn),setTimeout:fn=>{timer=fn},
    addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)})
  if(trigger!=='hidden'){
   assert.equal(appended.length,0)
   assert.equal(link.disabled,true)
   if(trigger==='timeout')timer()
   else if(trigger==='frame'){frames.shift()();assert.equal(appended.length,0);frames.shift()()}
   else events.get(trigger)()
  }
  while(frames.length)frames.shift()()
  timer()
  assert.equal(events.size,0)
  assert.equal(link.disabled,false)
  assert.equal(appended.length,1)
  assert.equal(appended[0].integrity,sha(chunk))
  if(encoding==='br'){
   assert.equal(appended[0].src,compressed+'?dpl=fixture')
   appended[0].onerror()
   assert.equal(appended.length,2)
  }
  assert.equal(appended.at(-1).src,src)
  assert.equal(appended.at(-1).integrity,sha(chunk))
  assert.equal(appended.at(-1).onerror,undefined)
 }
})

test('an early change of coach makes the initial Talk link inert until cancellation or handoff',async()=>{
 const {loadCatalogueResources}=await import('../lib/public-snapshot-hydration.mjs')
 const {runInNewContext}=await import('node:vm')
 const link={inert:false,toggleAttribute(name,on){assert.equal(name,'inert');this.inert=on}}
 const rail={closest:()=>({querySelector:selector=>{
  assert.match(selector,/data-my-coach-hero-start.*data-my-coach-mira-talk.*:not\(\[inert\]\)/)
  return link
 }})}
 let click
 runInNewContext('('+loadCatalogueResources.toString()+')([])',{
  document:{querySelector:()=>rail,querySelectorAll:()=>[]},window:{},
  requestAnimationFrame:()=>{},setTimeout:()=>{},
  addEventListener(name,fn){if(name==='click')click=fn},removeEventListener(){},
 })
 function choose(persona){
  const button={parentNode:rail,querySelector:()=>({dataset:{persona}}),
   getAttribute:key=>key==='aria-pressed'?String(persona==='mira'):null,
   setAttribute(){},removeAttribute(){}}
  click({isTrusted:true,type:'click',stopPropagation(){},
   target:{closest:selector=>selector==='button[type="button"]'?button:null}})
 }
 assert.equal(link.inert,false)
 choose('merlin')
 assert.equal(link.inert,true)
 choose('mira')
 assert.equal(link.inert,false)
 choose('merlin')
 choose('harry')
 assert.equal(link.inert,true)
 assert.equal(rail.takePortraitSelection(),'harry')
 assert.equal(link.inert,false)
})

test('only a trusted public portrait click queues a choice before hydration and listeners detach at handoff',async()=>{
 const {loadCatalogueResources}=await import('../lib/public-snapshot-hydration.mjs')
 const {runInNewContext}=await import('node:vm')
 const listeners=new Map(),rail={}
 const target=(persona,options={})=>{
  const button={parentNode:rail,querySelector:()=>({dataset:{persona}}),
   setAttribute(){this.pending=true},removeAttribute(){this.pending=false},...options}
  return {button,closest:selector=>selector==='button[type="button"]'?button:null}
 }
 const a=target('mira'),b=target('merlin')
 const doc={querySelector:()=>rail,querySelectorAll:()=>[]}
 runInNewContext('('+loadCatalogueResources.toString()+')([])',{
  document:doc,window:{},requestAnimationFrame:()=>{},setTimeout:()=>{},
  addEventListener:(name,fn,options)=>{
   assert.equal(options.capture,true)
   assert.equal(options.passive,true)
   if(!listeners.has(name))listeners.set(name,new Set())
   listeners.get(name).add(fn)
  },
  removeEventListener:(name,fn,capture)=>{assert.equal(capture,true);listeners.get(name).delete(fn)}
 })
 function send(type,target,isTrusted=true){
  let stops=0
  for(const fn of listeners.get(type)||[])fn({target,type,isTrusted,stopPropagation(){stops++}})
  return stops
 }
 assert.equal(send('click',a,false),0)
 assert.equal(send('click',target('max',{parentNode:{}})),0)
 assert.equal(send('click',target('max',{form:{}})),0)
 assert.equal(send('click',target('max',{disabled:true})),0)
 assert.equal(send('click',target('max',{querySelector:()=>null})),0)
 assert.equal(send('click',{closest:()=>null}),0)
 assert.equal(send('click',{closest:()=>a.button}),0)
 assert.equal(send('keydown',a),0)
 for(const type of ['pointerdown','touchstart','touchend','pointerup','mousedown','mouseup'])assert.equal(send(type,a),1)
 assert.equal(a.button.pending,undefined)
 assert.equal(send('click',a),1)
 assert.equal(a.button.pending,true)
 assert.equal(send('click',b),1)
 assert.equal(a.button.pending,false)
 assert.equal(rail.takePortraitSelection(),'merlin')
 assert.equal(rail.takePortraitSelection,undefined)
 assert.equal(b.button.pending,false)
 for(const events of listeners.values())assert.equal(events.size,0)
 assert.equal(send('click',b),0)
})

test('missing chunk scenarios require a real browser 404 from the interrupted navigation',async()=>{
 const {readFile}=await import('node:fs/promises');
 const verifier=await readFile(new URL('../scripts/verify-public-html-snapshot-local.mjs',import.meta.url),'utf8');
 const scope=verifier.slice(verifier.indexOf('async function verifyHeroWithoutHydration'),verifier.indexOf('for(const browserType of browserEngines)'));
 assert.ok(scope.includes('failedChunks.add(route.request())'));
 assert.ok(scope.includes('response.status()===404&&failedChunks.has(response.request())'));
 assert.ok(scope.indexOf('page.waitForResponse(')>=0&&scope.indexOf('page.waitForResponse(')<scope.indexOf('page.reload('));
 assert.ok(scope.includes('assert.ok(missing>0'));
})

test('automatic hydration yields the second paint, while input wins the queued task exactly once',async()=>{
 const {runInNewContext}=await import('node:vm')
 const {loadCatalogueResources}=await import('../lib/public-snapshot-hydration.mjs')
 for(const trigger of ['task','pointerdown','deadline']){
  const frames=[],timers=new Map(),events=new Map(),loaded=[]
  const document={hidden:false,querySelector:()=>null,querySelectorAll:()=>[],
   createElement:()=>({}),head:{appendChild:node=>loaded.push(node.src)}}
  runInNewContext('('+loadCatalogueResources.toString()+')([["/boot.js","hash"]])',{
   window:{},document,requestAnimationFrame:fn=>frames.push(fn),setTimeout:(fn,ms)=>timers.set(ms,fn),
   addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)})
  frames.shift()()
  frames.shift()()
  assert.deepEqual(loaded,[])
  assert.equal(typeof timers.get(750),'function')
  assert.equal(typeof timers.get(0),'function')
  if(trigger==='pointerdown')events.get(trigger)()
  else timers.get(trigger==='deadline'?750:0)()
  assert.deepEqual(loaded,['/boot.js'])
  for(const fn of timers.values())fn()
  assert.deepEqual(loaded,['/boot.js'])
  assert.equal(events.size,0)
 }
})

test('automatic catalogue startup follows first content even when frames run before paint',async()=>{
 const {runInNewContext}=await import('node:vm')
 const {loadCatalogueResources}=await import('../lib/public-snapshot-hydration.mjs')
 for(const trigger of ['paint','pointerdown','keydown','beforeprint','visibilitychange','deadline','unsupported']){
  const frames=[],timers=new Map(),events=new Map(),loaded=[]
  let observer,disconnected=false
  class PerformanceObserver{
   static supportedEntryTypes=['paint']
   constructor(cb){observer=name=>cb({getEntries:()=>[{name}]})}
   observe(opts){
    assert.equal(opts.type,'paint')
    assert.equal(opts.buffered,true)
    if(trigger==='unsupported')throw Error('buffered observation unavailable')
   }
   disconnect(){disconnected=true}
  }
  const sheet={disabled:true}
  const document={hidden:false,querySelector:()=>null,querySelectorAll:()=>[sheet],
   createElement:()=>({}),head:{appendChild:node=>loaded.push(node.src)}}
  runInNewContext('('+loadCatalogueResources.toString()+')([["/boot.js","hash"]])',{
   window:{},document,PerformanceObserver,requestAnimationFrame:fn=>frames.push(fn),setTimeout:(fn,ms)=>timers.set(ms,fn),
   addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)})
  if(trigger!=='unsupported'){
   observer('first-paint')
   assert.equal(frames.length,0)
   assert.equal(sheet.disabled,true)
   assert.deepEqual(loaded,[])
   if(trigger==='paint')observer('first-contentful-paint')
   else if(trigger==='deadline')timers.get(750)()
   else events.get(trigger)()
  }
  if(trigger==='paint'||trigger==='unsupported'){
   frames.shift()()
   frames.shift()()
   assert.deepEqual(loaded,[])
   timers.get(0)()
  }
  assert.equal(disconnected,true)
  assert.equal(sheet.disabled,false)
  assert.equal(events.size,0)
  observer('first-contentful-paint')
  for(const fn of timers.values())fn()
  assert.equal(frames.length,0)
  assert.deepEqual(loaded,['/boot.js'])
 }
})
