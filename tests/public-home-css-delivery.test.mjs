import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {deferredTag,rebaseCssUrls,restoreScript,optimizePublicHomeCss,extractCriticalSheet,CRITICAL_CSS_MAX_BYTES} from '../lib/public-home-css-delivery.mjs';

function loc(tag,offset=0) {
  const attrs={};
  for(const m of tag.matchAll(/([\w-]+)="([^"]*)"/g)) attrs[m[1].toLowerCase()]={startOffset:offset+m.index};
  return {startOffset:offset,endOffset:offset+tag.length,attrs};
}
test('keeps href and precedence and original media; lowers request priority',()=>{
 const t='<link rel="stylesheet" href="/_next/static/css/a.css?dpl=abc" media="screen" fetchPriority="high" data-precedence="next"/>';
 const out=deferredTag(t,loc(t,100));
 assert.match(out,/media="print" fetchpriority="low"/);
 assert.match(out,/data-hh-original-media="screen"/);
 assert.match(out,/data-hh-original-fetchPriority="high"/);
 assert.match(out,/href="\/_next\/static\/css\/a.css\?dpl=abc"/);
 assert.match(out,/data-precedence="next"/);
});
test('rebase relative fonts/images, preserve absolute URLs, fail closed on import',()=>{
 const css='@font-face{src:url(../media/x.woff2)} .a{background:url("../media/a.webp?v=1#x")} .b{background:url(/images/keep.webp)}';
 const out=rebaseCssUrls(css,'/_next/static/css/a.css?dpl=abc');
 assert.match(out,/url\("\/_next\/static\/media\/x.woff2"\)/);
 assert.match(out,/url\("\/_next\/static\/media\/a.webp\?v=1#x"\)/);
 assert.match(out,/url\(\/images\/keep.webp\)/);
 assert.throws(()=>rebaseCssUrls('@import "foo.css"','/_next/static/css/a.css'));
 assert.throws(()=>rebaseCssUrls(css,'https://evil.example/a.css'));
});
function loader({loaded=false,failed=false,original=null}={}) {
 const nodes=[{media:'print',removed:false,events:{},sheet:loaded?{cssRules:[1]}:null,
  getAttribute:n=>n==='data-hh-original-media'?original:null,
  setAttribute(n,v){this[n]=v},removeAttribute(n){delete this[n]},addEventListener(n,f){this.events[n]=f}}];
 const style={removed:false,remove(){this.removed=true}};let timeout;const events={};
 vm.runInNewContext(restoreScript,{document:{querySelectorAll:q=>q.startsWith('link')?nodes:[style]},
   setTimeout:f=>{timeout=f;return 1},clearTimeout:()=>{},addEventListener:(n,f)=>{events[n]=f}});
 if(failed)nodes[0].events.error();
 return {node:nodes[0],style,events,timeout:()=>timeout()};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('all full sheets loaded: restore media and remove duplicate critical rules',async()=>{
 const x=loader({loaded:true,original:'screen'});await flush();assert.equal(x.node.media,'screen');assert.equal(x.style.removed,true);
});
test('pending sheet is not render blocking; interaction restores it immediately',async()=>{
 const x=loader();assert.equal(x.node.media,'print');x.events.pointerdown();assert.equal(x.node.media,undefined);assert.equal(x.style.removed,false);x.node.events.load();await flush();assert.equal(x.style.removed,true);
});
test('failure and timeout retain critical fallback',async()=>{
 const x=loader({failed:true});await flush();assert.equal(x.node.media,undefined);assert.equal(x.style.removed,false);
 const y=loader();y.timeout();assert.equal(y.node.media,undefined);assert.equal(y.style.removed,false);
});
// Fixture parser only models these known literal tags; real parse5/Beasties
// and the actual Next markup must be tested in full build before merge.
const a='<link rel="stylesheet" href="/_next/static/css/a.css" data-precedence="next"/>';
const b='<link rel="stylesheet" href="/_next/static/css/b.css" media="screen"/>';
const preload='<link rel="preload" as="style" href="/_next/static/css/a.css"/>';
const imgPreload='<link rel="preload" as="image" href="/hero.webp" fetchpriority="high"/>';
const body='<main data-my-coach-page><div data-coach-motion-context="hero"><img src="/hero.webp" fetchpriority="high"/></div><h1>My Coach</h1></main>';
const html='<!DOCTYPE html><html lang="en"><head>'+preload+a+'<style>.x{color:red}</style>'+b+imgPreload+'</head><body>'+body+'</body></html>';
const parseFixture=source=>{
 const node=(tagName,tag)=>({tagName,attrs:[...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>({name:m[1].toLowerCase(),value:m[2]})),sourceCodeLocation:loc(tag,source.indexOf(tag))});
 const hero={tagName:'div',attrs:[{name:'data-coach-motion-context',value:'hero'}],childNodes:[]};
 const img=node('img','<img src="/hero.webp" fetchpriority="high"/>');img.parentNode=hero;hero.childNodes.push(img);
 return {childNodes:[{tagName:'head',sourceCodeLocation:{endTag:{startOffset:source.indexOf('</head>')}},childNodes:[preload,a,b,imgPreload].filter(t=>source.includes(t)).map(t=>node('link',t))},hero]};
};
const args={html,csp:"default-src 'self'; script-src 'self' 'nonce-test123' 'strict-dynamic'",item:{page:'my-coach'},staticDir:'/tmp/.next/static',parse:parseFixture,serialize:()=>'',extract:async({href})=>href.endsWith('a.css')?'.x{color:blue}':'.x{color:green}'};
test('only CSS delivery changes; inline order, original hero and CSP nonce preserved',async()=>{
 const out=await optimizePublicHomeCss(args);
 assert.ok(out.includes(body));assert.equal((out.match(/data-hh-full-css=""/g)||[]).length,2);
 assert.ok(!out.includes(preload));assert.ok(out.indexOf(imgPreload)<out.indexOf('data-hh-critical-css'));
 assert.ok(out.indexOf('.x{color:blue}')<out.indexOf('.x{color:red}'));
 assert.ok(out.indexOf('.x{color:red}')<out.indexOf('.x{color:green}'));
 assert.ok(out.includes('<noscript>'+a+'</noscript>'));assert.ok(out.includes('<noscript>'+b+'</noscript>'));
 assert.ok(out.includes('<script nonce="test123">'+restoreScript+'</script>'));
 assert.equal(await optimizePublicHomeCss({...args,item:{page:'services'}}),html);
});
test('missing CSS or weak source policy fails closed',async()=>{
 await assert.rejects(optimizePublicHomeCss({...args,extract:async()=>''}));
 await assert.rejects(optimizePublicHomeCss({...args,csp:"script-src 'self'"}));
});


test('adds exactly one early preload for the real hero when React omitted it',async()=>{
 const out=await optimizePublicHomeCss({...args,html:html.replace(imgPreload,'')});
 assert.equal((out.match(/<link rel="preload" as="image" href="\/hero\.webp" fetchpriority="high"\/>/g)||[]).length,1);
 assert.ok(out.indexOf(imgPreload)<out.indexOf('data-hh-critical-css'));
 assert.ok(out.includes(body));
});
test('missing or unexpected hero cannot publish a speculative preload',async()=>{
 const missing=source=>{const doc=parseFixture(source);doc.childNodes.pop();return doc;};
 const invalid=source=>{const doc=parseFixture(source);doc.childNodes[1].childNodes[0].attrs.find(x=>x.name==='src').value='//untrusted.example/hero.webp';return doc;};
 await assert.rejects(optimizePublicHomeCss({...args,parse:missing}),/exactly one eager hero/);
 await assert.rejects(optimizePublicHomeCss({...args,parse:invalid}),/unexpected hero image URL/);
});


test('production budget fallback preserves exact original HTML and reports size',async()=>{
 for(const css of ['', '.x{color:red}'.repeat(10000)]){
  const sizes=[];
  const out=await optimizePublicHomeCss({...args,extract:async()=>css,onBudgetFallback:n=>sizes.push(n)});
  assert.equal(out,html);
  assert.deepEqual(sizes,[2*Buffer.byteLength(css)]);
  assert.ok(!out.includes('data-hh-full-css'));
 }
 const sizes=[];
 const optimized=await optimizePublicHomeCss({...args,onBudgetFallback:n=>sizes.push(n)});
 assert.notEqual(optimized,html);
 assert.deepEqual(sizes,[]);
 await assert.rejects(optimizePublicHomeCss({...args,csp:"script-src 'self'",onBudgetFallback:()=>{throw Error('unexpected fallback')}}),/strict source CSP/);
 await assert.rejects(optimizePublicHomeCss({...args,extract:async()=> '@import "untrusted.css"',onBudgetFallback:()=>{throw Error('unexpected fallback')}}),/unexpected CSS import/);
});


test('critical CSS keeps its strict 100 KiB aggregate byte budget',async()=>{
 assert.equal(CRITICAL_CSS_MAX_BYTES,102400);
 const css='.x{color:red}';
 const fill=bytes=>css+' '.repeat(bytes-Buffer.byteLength(css));
 const sizes=[];
 const within=await optimizePublicHomeCss({...args,extract:async()=>fill(51200),onBudgetFallback:n=>sizes.push(n)});
 assert.notEqual(within,html);
 assert.equal(sizes.length,0);
 const overflow=await optimizePublicHomeCss({...args,extract:async({href})=>fill(href.endsWith('a.css')?51201:51200),onBudgetFallback:n=>sizes.push(n)});
 assert.equal(overflow,html);
 assert.deepEqual(sizes,[102401]);
});

test('closed known controls alone are narrowed; visible, findable and streamed nodes stay',async()=>{
 const make=(tagName,attrs={},children=[])=>{
  const n={tagName,attrs:Object.entries(attrs).map(([name,value])=>({name,value})),childNodes:children};
  for(const child of children)child.parentNode=n;
  return n;
 };
 const closed=make('div',{id:'my-coach-course-options',hidden:''},[make('ul')]);
 const human=make('div',{'data-my-coach-human-message-menu':'true',hidden:''},[make('button')]);
 const filter=make('div',{id:'my-coach-filter-panel',hidden:''},[make('label')]);
 const openFilter=make('div',{id:'my-coach-filter-panel'},[make('label')]);
 const findableFilter=make('div',{id:'my-coach-filter-panel',hidden:'until-found'},[make('label')]);
 const resourceFilter=make('div',{id:'my-coach-filter-panel',hidden:''},[make('link',{rel:'preload',as:'font',href:'/filter-font.woff2'})]);
 const opened=make('div',{id:'my-coach-course-options'},[make('ul')]);
 const findable=make('div',{id:'my-coach-course-options',hidden:'until-found'},[make('ul')]);
 const stream=make('div',{id:'S:0',hidden:''},[make('section')]);
 const resource=make('div',{id:'my-coach-course-options',hidden:''},[make('link',{rel:'preload',as:'font',href:'/font.woff2'})]);
 const original=make('html',{},[make('head',{},[make('link',{rel:'stylesheet',href:'/_next/static/css/a.css'})]),make('body',{},[closed,human,filter,openFilter,findableFilter,resourceFilter,opened,findable,stream,resource])]);
 let seen=false;
 class FakeBeasties {async process(value){seen=true;return value;}}
 const source='<html>unchanged original HTML</html>';
 const result=await extractCriticalSheet({html:source,href:'/_next/static/css/a.css',staticDir:'/tmp/.next/static',
  parse:value=>value===source?original:make('html',{},[make('style',{},[{value:'.hero{color:red}'}])]),
  serialize:doc=>{assert.equal(doc,original);assert.equal(closed.childNodes.length,0);assert.equal(human.childNodes.length,0);assert.equal(filter.childNodes.length,0);
   for(const n of [opened,findable,stream,resource,openFilter,findableFilter,resourceFilter])assert.equal(n.childNodes.length,1);
   assert.equal(closed.attrs.find(a=>a.name==='hidden').value,'');assert.equal(filter.attrs.find(a=>a.name==='hidden').value,'');return 'extraction-only';},
  Beasties:FakeBeasties});
 assert.equal(result,'.hero{color:red}');assert.equal(seen,true);
});
