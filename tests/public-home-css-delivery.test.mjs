import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {deferredTag,rebaseCssUrls,restoreScript,optimizePublicHomeCss,extractCriticalSheet,CRITICAL_CSS_MAX_BYTES,INLINE_CRITICAL_CSS_MAX_BYTES} from '../lib/public-home-css-delivery.mjs';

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
 const style={removed:false,remove(){this.removed=true}},criticalLink={removed:false,remove(){this.removed=true}};let timeout;const events={};
 vm.runInNewContext(restoreScript,{document:{querySelectorAll:q=>q==='link[data-hh-full-css]'?nodes:[style,criticalLink]},
   setTimeout:f=>{timeout=f;return 1},clearTimeout:()=>{},addEventListener:(n,f)=>{events[n]=f}});
 if(failed)nodes[0].events.error();
 return {node:nodes[0],style,criticalLink,events,timeout:()=>timeout()};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('all full sheets loaded: restore media and remove duplicate critical rules',async()=>{
 const x=loader({loaded:true,original:'screen'});await flush();assert.equal(x.node.media,'screen');assert.equal(x.style.removed,true);assert.equal(x.criticalLink.removed,true);
});
test('pending sheet is not render blocking; interaction restores it immediately',async()=>{
 const x=loader();assert.equal(x.node.media,'print');x.events.pointerdown();assert.equal(x.node.media,undefined);assert.equal(x.style.removed,false);assert.equal(x.criticalLink.removed,false);x.node.events.load();await flush();assert.equal(x.style.removed,true);assert.equal(x.criticalLink.removed,true);
});
test('failure and timeout retain critical fallback',async()=>{
 const x=loader({failed:true});await flush();assert.equal(x.node.media,undefined);assert.equal(x.style.removed,false);assert.equal(x.criticalLink.removed,false);
 const y=loader();y.timeout();assert.equal(y.node.media,undefined);assert.equal(y.style.removed,false);assert.equal(y.criticalLink.removed,false);
 y.node.events.load();await flush();assert.equal(y.style.removed,true,'late success must release the inline copy');assert.equal(y.criticalLink.removed,true,'late success must release the cached critical copy');
 const z=loader();z.timeout();z.node.events.error();await flush();assert.equal(z.style.removed,false,'keep fallback on real error');
});
test('one finished full sheet cannot remove critical copies while another is pending or failed',async()=>{
 for(const secondSucceeds of [true,false]){
  const sheets=Array.from({length:2},()=>({media:'print',sheet:null,events:{},
   getAttribute:()=>null,removeAttribute(name){delete this[name]},setAttribute(name,value){this[name]=value},
   addEventListener(name,callback){this.events[name]=callback}}));
  const copies=Array.from({length:2},()=>({removed:false,remove(){this.removed=true}}));
  vm.runInNewContext(restoreScript,{document:{querySelectorAll:selector=>selector==='link[data-hh-full-css]'?sheets:copies},setTimeout:()=>1,clearTimeout:()=>{},addEventListener:()=>{}});
  sheets[0].events.load();await flush();
  assert.ok(copies.every(copy=>!copy.removed));
  assert.ok(sheets.every(sheet=>sheet.media==='print'));
  sheets[1].events[secondSucceeds?'load':'error']();await flush();
  assert.ok(sheets.every(sheet=>sheet.media===undefined));
  assert.ok(copies.every(copy=>copy.removed===secondSucceeds));
 }
});
// Fixture parser only models these known literal tags; real parse5/Beasties
// and the actual Next markup must be tested in full build before merge.
const a='<link rel="stylesheet" href="/_next/static/css/a.css" data-precedence="next"/>';
const b='<link rel="stylesheet" href="/_next/static/css/b.css" media="screen"/>';
const preload='<link rel="preload" as="style" href="/_next/static/css/a.css"/>';
const imgPreload='<link rel="preload" as="image" href="/hero.webp" fetchpriority="high"/>';
const body='<main data-my-coach-page><div data-coach-motion-context="hero"><img src="/hero.webp" fetchpriority="high"/></div><h1>My Coach</h1></main>';
const html='<!DOCTYPE html><html lang="en"><head>'+preload+a+'<style>.x{color:red}</style>'+b+imgPreload+'</head><body>'+body+'</body></html>';
const parseFixture=source=>parseSheetFixture(source,b);
const parseSheetFixture=(source,second)=>{
 const node=(tagName,tag)=>({tagName,attrs:[...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>({name:m[1].toLowerCase(),value:m[2]})),sourceCodeLocation:loc(tag,source.indexOf(tag))});
 const hero={tagName:'div',attrs:[{name:'data-coach-motion-context',value:'hero'}],childNodes:[]};
 const img=node('img','<img src="/hero.webp" fetchpriority="high"/>');img.parentNode=hero;hero.childNodes.push(img);
 return {childNodes:[{tagName:'head',sourceCodeLocation:{endTag:{startOffset:source.indexOf('</head>')}},childNodes:[preload,a,second,imgPreload].filter(t=>source.includes(t)).map(t=>node('link',t))},hero]};
};
const args={html,csp:"default-src 'self'; script-src 'self' 'nonce-test123' 'strict-dynamic'",item:{page:'my-coach'},staticDir:'/tmp/.next/static',parse:parseFixture,serialize:()=>'',extract:async({href})=>href.endsWith('a.css')?'.x{color:blue}':'.x{color:green}',emitCriticalAsset:async()=>{}};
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

test('large critical subsets are cached byte-for-byte in the original cascade positions',async()=>{
 const large='.hero{--copy:"'+ 'й'.repeat(2200)+'";color:blue}';
 const emitted=[];
 const output=await optimizePublicHomeCss({...args,
  extract:async({href})=>href.endsWith('a.css')?large:'.x{color:green}',
  emitCriticalAsset:async asset=>emitted.push(asset)});
 const filename='hh-critical-'+createHash('sha256').update(large).digest('hex')+'.css';
 const link='<link rel="stylesheet" href="/_next/static/css/'+filename+'" data-hh-critical-css=""/>';
 assert.deepEqual(emitted,[{staticDir:args.staticDir,filename,css:large}]);
 assert.ok(output.includes(link));
 assert.ok(output.indexOf(link)<output.indexOf(deferredTag(a,loc(a))));
 assert.ok(output.indexOf(link)<output.indexOf('<style>.x{color:red}</style>'));
 assert.ok(output.indexOf('<style>.x{color:red}</style>')<output.indexOf('.x{color:green}'));
 assert.ok(output.includes('<style data-hh-critical-css="" media="screen">.x{color:green}</style>'));
 assert.ok(!output.includes(large),'large critical bytes must not be duplicated in HTML');
 assert.ok(!link.includes('data-precedence'),'generated subset is not a React stylesheet resource');
 assert.ok(output.includes('<noscript>'+a+'</noscript>'));
 assert.ok(output.includes('<noscript>'+b+'</noscript>'));
 assert.equal((output.match(/data-hh-full-css=""/g)||[]).length,2);
});

test('inline cap is a separate aggregate UTF-8 budget; linked copies preserve source media',async()=>{
 assert.equal(INLINE_CRITICAL_CSS_MAX_BYTES,4096);
 const prefix='.x{--copy:"',suffix='"}',remaining=4096-prefix.length-suffix.length;
 const inside=prefix+'й'.repeat(Math.floor(remaining/2))+'x'.repeat(remaining%2)+suffix;
 assert.equal(Buffer.byteLength(inside),4096);
 const assets=[];
 const output=await optimizePublicHomeCss({...args,extract:async({href})=>href.endsWith('a.css')?inside:'.x{color:green}',emitCriticalAsset:async asset=>assets.push(asset)});
 assert.ok(output.includes('<style data-hh-critical-css="">'+inside+'</style>'));
 assert.equal(assets.length,1);
 assert.equal(assets[0].css,'.x{color:green}');
 assert.match(output,/<link rel="stylesheet" href="\/_next\/static\/css\/hh-critical-[a-f0-9]{64}\.css" data-hh-critical-css="" media="screen"\/>/);
 const sizes=[];
 const fallback=await optimizePublicHomeCss({...args,extract:async()=>'.x{color:red}'.repeat(10000),emitCriticalAsset:async()=>assert.fail('do not emit assets for a rejected extraction'),onBudgetFallback:n=>sizes.push(n)});
 assert.equal(fallback,html);assert.equal(sizes.length,1);
});

test('cached critical assets retain deployment pinning and use escaped HTML attributes',async()=>{
 const pinned=a.replace('a.css','a.css?dpl=previous-release&amp;v=1');
 const source=html.replace(a,pinned);
 const parse=value=>{
  const doc=parseFixture(value),head=doc.childNodes[0];
  head.childNodes.splice(1,0,{tagName:'link',attrs:[...pinned.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>({name:m[1].toLowerCase(),value:m[2].replace(/&amp;/g,'&')})),sourceCodeLocation:loc(pinned,value.indexOf(pinned))});
  return doc;
 };
 const output=await optimizePublicHomeCss({...args,html:source,parse,extract:async()=>'.x{color:red}'.repeat(400)});
 assert.match(output,/href="\/_next\/static\/css\/hh-critical-[a-f0-9]{64}\.css\?dpl=previous-release&amp;v=1" data-hh-critical-css/);
 assert.ok(output.includes(deferredTag(pinned,loc(pinned))));
});

test('the default emitter writes a content-addressed Next static asset without changing CSS',async()=>{
 const staticDir=await mkdtemp(join(tmpdir(),'hh-critical-css-'));
 const css='.hero{background:url(/images/hero.webp);color:blue}'.repeat(100);
 try{
  const output=await optimizePublicHomeCss({...args,staticDir,extract:async()=>css,emitCriticalAsset:undefined});
  const filename='hh-critical-'+createHash('sha256').update(css).digest('hex')+'.css';
  assert.equal(await readFile(join(staticDir,'css',filename),'utf8'),css);
  assert.equal(output.split('/_next/static/css/'+filename).length,3,'identical content reuses a stable asset URL');
  await assert.rejects(optimizePublicHomeCss({...args,extract:async()=>css,emitCriticalAsset:async()=>{throw Error('asset write failed')}}),/asset write failed/);
 }finally{await rm(staticDir,{recursive:true,force:true});}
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

test('deferred directories and known closed controls retain their roots, visible summary and resource guards',async()=>{
 const make=(tagName,attrs={},children=[])=>{
  const n={tagName,attrs:Object.entries(attrs).map(([name,value])=>({name,value})),childNodes:children};
  for(const child of children)child.parentNode=n;
  return n;
 };
 const content=()=>make('p',{},[make('span')]);
 const sheet=()=>make('style',{},[{value:'.protected{color:red}'}]);
 const credits=(open,known=true,resource=false)=>{
  const summary=make('summary',{},[make('svg'),make('span',{},[make('strong')])]);
  const copy=content(),popover=make('div',{'data-hh-credit-details':''},resource?[copy,sheet()]:[copy]);
  const details=make('details',open===undefined?{}:{open},[summary,popover]);
  const widget=make('div',known?{'data-hh-credit-profile':''}:{},[details]);
  return {widget,details,summary,popover,copy};
 };
 const closed=make('dialog',{id:'home-personal-space-dialog'},[content()]);
 const openEmpty=make('dialog',{id:'home-personal-space-dialog',open:''},[content()]);
 const openFalse=make('dialog',{id:'home-personal-space-dialog',open:'false'},[content()]);
 const unknown=make('dialog',{id:'another-dialog'},[content()]);
 const protectedCopy=content(),protectedDialog=make('dialog',{id:'home-personal-space-dialog'},[protectedCopy,sheet()]);
 const closedCredits=credits(undefined),openCredits=credits(''),falseCredits=credits('false');
 const unknownCredits=credits(undefined,false),protectedCredits=credits(undefined,true,true);
 const detachedPopover=make('div',{'data-hh-credit-details':''},[content()]);
 const media=make('div',{'data-coach-motion-context':'card'},[content()]);
 const portrait=make('div',{class:'portrait','data-persona':'mira'},[media]);
 const cardBody=make('div',{class:'cardBody'},[content(),make('button')]);
 const article=make('article',{class:'card','data-my-coach-card':'mira'},[portrait,cardBody,content(),make('button')]);
 const grid=make('div',{class:'grid'},[article]);
 const directories=[make('section',{'data-my-coach-deferred':'','data-directory':'ai'},[grid,content()]),make('section',{'data-my-coach-deferred':'','data-directory':'human'},[content()])];
 const protectedDirectoryCopy=content(),protectedDirectory=make('section',{'data-my-coach-deferred':''},[protectedDirectoryCopy,sheet()]);
 const markedMediaRoot=make('div',{'data-my-coach-deferred':'','data-coach-motion-context':'card'},[content()]);
 const hero=make('section',{'data-my-coach-hero':'mira'},[content()]);
 const navigation=make('nav',{},[make('button')]);
 const controls=[closedCredits,openCredits,falseCredits,unknownCredits,protectedCredits];
 const body=make('body',{'data-persona':'outside-deferred-scope'},[hero,navigation,...directories,protectedDirectory,markedMediaRoot,closed,openEmpty,openFalse,unknown,protectedDialog,...controls.map(x=>x.widget),detachedPopover]);
 const original=make('html',{},[make('head',{},[make('link',{rel:'stylesheet',href:'/_next/static/css/a.css'})]),body]);
 const source='<html>original controls and directories</html>';
 class FakeBeasties {async process(value){return value;}}
 const result=await extractCriticalSheet({html:source,href:'/_next/static/css/a.css',staticDir:'/tmp/.next/static',
  parse:value=>value===source?original:make('html',{},[make('style',{},[{value:'.hero{color:red}'}])]),
  serialize:doc=>{
   assert.equal(doc,original);
   for(const n of [directories[1],closed,closedCredits.popover,media])assert.equal(n.childNodes.length,0);
   assert.deepEqual(directories[0].childNodes,[grid]);
   assert.deepEqual(grid.childNodes,[article]);
   assert.deepEqual(article.childNodes,[portrait,cardBody]);
   assert.equal(cardBody.childNodes.length,0);
   assert.equal(cardBody.attrs.find(a=>a.name==='class').value,'cardBody');
   assert.deepEqual(portrait.childNodes,[media]);
   assert.equal(portrait.parentNode,article);
   assert.equal(media.parentNode,portrait);
   assert.equal(portrait.attrs.find(a=>a.name==='class').value,'portrait');
   assert.ok(!portrait.attrs.some(a=>a.name==='data-persona'));
   for(const n of [hero,navigation,openEmpty,openFalse,unknown,detachedPopover,openCredits.popover,falseCredits.popover,unknownCredits.popover])assert.equal(n.childNodes.length,1);
   assert.deepEqual(protectedDialog.childNodes,[protectedCopy]);
   assert.deepEqual(protectedDirectory.childNodes,[protectedDirectoryCopy]);
   assert.deepEqual(protectedCredits.popover.childNodes,[protectedCredits.copy]);
   assert.equal(markedMediaRoot.childNodes.length,0);
   assert.equal(body.attrs.find(a=>a.name==='data-persona').value,'outside-deferred-scope');
   for(const control of controls){
    assert.deepEqual(control.details.childNodes,[control.summary,control.popover]);
    assert.deepEqual(control.summary.childNodes.map(n=>n.tagName),['svg','span']);
    assert.equal(control.summary.childNodes[1].childNodes[0].tagName,'strong');
   }
   for(const directory of directories){assert.ok(body.childNodes.includes(directory));assert.ok(directory.attrs.some(a=>a.name==='data-my-coach-deferred'));}
   assert.ok(body.childNodes.includes(closed));
   assert.equal(closed.attrs.find(a=>a.name==='id').value,'home-personal-space-dialog');
   return 'extraction-only';
  },Beasties:FakeBeasties});
 assert.equal(result,'.hero{color:red}');
});

// This contract runs before npm install. Inspect the actual flat, literal
// artwork rules, including selector lists and rules inside media blocks.
// Reject unsupported nested declarations rather than silently skipping them.
function assertCardIdentityArtwork(css){
 const source=css.replace(/\/\*[\s\S]*?\*\//g,'');
 let inspected=0;
 for(const rule of source.matchAll(/([^{}]+)\{/g)){
  // Descendant avatar decorations are omitted with their nodes. This contract
  // protects the retained portrait container's size and containing block.
  if(!rule[1].split(',').some(selector=>/^\.cardPortrait\[data-persona=[^\]]+\]$/.test(selector.trim())))continue;
  inspected++;
  const start=rule.index+rule[0].length,end=source.indexOf('}',start);
  assert.notEqual(end,-1,'unterminated card identity rule');
  const body=source.slice(start,end);
  assert.doesNotMatch(body,/[{\\]/,'card identity contract requires flat literal declarations');
  for(const raw of body.split(';').map(value=>value.trim()).filter(Boolean)){
   const declaration=raw.match(/^([a-z-]+)\s*:\s*(.+)$/s);
   assert.ok(declaration,'unsupported card identity declaration: '+raw);
   const [,property,value]=declaration;
   if(property==='font-size'&&value.replace(/\s*!important\s*$/,'').trim()==='0')continue;
   assert.match(property,/^background(?:-(?:image|size|position|repeat))?$/,rule[1].trim()+' must keep its containing block independent of card identity');
  }
 }
 assert.ok(inspected>0,'expected the actual directory artwork selectors');
}
test('deferred card identity only selects artwork and suppresses fallback glyphs',()=>{
 assertCardIdentityArtwork(readFileSync(new URL('../components/my-coach-catalog.module.css',import.meta.url),'utf8'));
});
test('card identity guard rejects geometry mutations in grouped and media rules',()=>{
 const css=readFileSync(new URL('../components/my-coach-catalog.module.css',import.meta.url),'utf8');
 const selectors='.avatarLarge[data-persona=mira],.cardPortrait[data-persona=mira]';
 assertCardIdentityArtwork(css+'@media(min-width:1px){'+selectors+'{background-image:url("/portrait.webp");font-size:0!important}}');
 for(const declaration of ['position:absolute','inset:0','width:100vw','height:100vh','transform:translateY(-100vh)','font-size:12px']){
  assert.throws(()=>assertCardIdentityArtwork(css+'@media(min-width:1px){'+selectors+'{'+declaration+'}}'),/containing block independent/);
 }
 assert.throws(()=>assertCardIdentityArtwork(css+selectors+'{background:none;& .child{position:absolute}}'),/flat literal declarations/);
});

test('move only the existing mobile Mira hint before critical CSS, once',async()=>{
 const poster='/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp';
 const backdrop='/images/holistic-house/my-coach-motion/mira-still.webp';
 const hint='<link rel="preload" as="image" href="'+backdrop+'" media="(max-width: 540px)" fetchPriority="high"/>';
 const input=html.replace(imgPreload,hint).replace('/hero.webp',poster);
 const parse=source=>{
  const doc=parseFixture(source);
  doc.childNodes[1].childNodes[0].attrs.find(x=>x.name==='src').value=source.includes(poster)?poster:'/other.webp';
  if(source.includes(hint))doc.childNodes[0].childNodes.push({tagName:'link',
   attrs:[...hint.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>({name:m[1].toLowerCase(),value:m[2]})),
   sourceCodeLocation:loc(hint,source.indexOf(hint))});
  return doc;
 };
 const output=await optimizePublicHomeCss({...args,html:input,parse});
 assert.equal(output.split(hint).length,2);
 assert.ok(output.indexOf(hint)<output.indexOf('data-hh-critical-css'));
 assert.ok(output.indexOf(poster)<output.indexOf('data-hh-critical-css'));
 const other=await optimizePublicHomeCss({...args,html:input.replace(poster,'/other.webp'),parse});
 assert.ok(other.indexOf(hint)>other.indexOf('data-hh-critical-css'));
 const absent=await optimizePublicHomeCss({...args,html:input.replace(hint,''),parse});
 assert.ok(!absent.includes(backdrop));
});

test('only adjacent compatible critical sheets share a request and keep both restoration targets',async()=>{
 // This contract runs before npm ci. Supply the exact literal tag and offsets
 // for each case. The built snapshots also run through parse5 and Beasties.
 const blue='.x{color:blue}'.repeat(380),green='.x{color:green}'.repeat(380);
 const same=b.replace(' media="screen"','');
 for(const [between,next,first,count] of [
  ['',same,blue,1],['<style>.x{color:red}</style>',same,blue,2],
  ['',b,blue,2],['',same.replace('.css','.css?dpl=next'),blue,2],
  ['',same,'@namespace svg url("https://example.org");'+blue,2]
 ]){
  const emitted=[];
  const parse=source=>parseSheetFixture(source,next);
  const out=await optimizePublicHomeCss({...args,parse,
   html:html.replace(a+'<style>.x{color:red}</style>'+b,a+between+next),
   extract:async({href})=>href.endsWith('a.css')?first:green,
   emitCriticalAsset:async asset=>emitted.push(asset.css)});
  assert.deepEqual(emitted,count===1?[blue+'\n'+green]:[first,green]);
  assert.equal((out.match(/data-hh-critical-css=""/g)||[]).length,count);
  assert.equal((out.match(/data-hh-full-css=""/g)||[]).length,2);
  assert.ok(out.includes('<noscript>'+a+'</noscript>')&&out.includes('<noscript>'+next+'</noscript>'));
 }
});

test('only emitted blocking styles without media conditions join image preloads',async()=>{
 const hints=[];
 const capture=href=>hints.push(href);
 const out=await optimizePublicHomeCss({...args,extract:async({href})=>'.x{color:red}'.repeat(href.endsWith('a.css')?400:450),onBlockingStyle:capture});
 const linked=[...out.matchAll(/<link rel="stylesheet" href="([^"]+)" data-hh-critical-css=""/g)].map(m=>m[1]);
 assert.equal(linked.length,2);
 assert.deepEqual(hints,[linked[0]]);
 await optimizePublicHomeCss({...args,onBlockingStyle:capture});
 await optimizePublicHomeCss({...args,onBlockingStyle:capture,extract:async()=>'',onBudgetFallback:()=>{}});
 assert.deepEqual(hints,[linked[0]],'no hints for inline CSS or original sheets on fallback');
});
