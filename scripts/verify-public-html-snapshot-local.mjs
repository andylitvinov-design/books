import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {request as httpRequest} from 'node:http';
import {request as httpsRequest} from 'node:https';
import {gunzipSync,brotliDecompressSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {INLINE_CRITICAL_CSS_MAX_BYTES,CRITICAL_CSS_MAX_BYTES} from '../lib/public-home-css-delivery.mjs';
import {PUBLIC_DOCUMENTS} from '../lib/public-html-snapshot-policy.mjs';
import {DIRECTORY_MEDIA_MARGIN_PX} from '../lib/public-coach-directory-media.mjs';
import {MY_COACH_STATIC_ARTWORK} from '../lib/coaching/my-coach-static-artwork.mjs';
const base=process.env.HH_SNAPSHOT_SMOKE_URL || 'http://127.0.0.1:3399';
const critical=process.env.HH_VERIFY_CRITICAL_CSS==='true';
const browserEngineNames=(process.env.HH_SNAPSHOT_BROWSER_ENGINES??'chromium,webkit').split(',').map(name=>name.trim());
assert.ok(browserEngineNames.length>0&&browserEngineNames.every(name=>['chromium','webkit'].includes(name))&&new Set(browserEngineNames).size===browserEngineNames.length,
 'HH_SNAPSHOT_BROWSER_ENGINES must contain chromium, webkit, or both, without duplicates');
const get=(path,headers={})=>fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{accept:'text/html',...headers}});
// Fetch transparently decompresses responses. Inspect actual wire bytes with
// Node HTTP instead, including clients that explicitly refuse compression.
async function rawDocument(path,encoding,method='GET',extraHeaders={}){
 const url=new URL(base+path),request=url.protocol==='https:'?httpsRequest:httpRequest;
 return new Promise((resolve,reject)=>{
  const req=request(url,{method,headers:{accept:'text/html','accept-encoding':encoding,...extraHeaders},agent:false},res=>{
   const chunks=[];
   res.on('data',chunk=>chunks.push(chunk));
   res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
   res.on('error',reject);
  });
  req.setTimeout(20000,()=>req.destroy(Error('raw document timeout')));
  req.on('error',reject);req.end();
 });
}
async function verifyEncoding(item,html,csp){
 const expected=Buffer.from(html,'utf8'),sizes={};
 for(const [encoding,decode] of [['identity',x=>x],['gzip',gunzipSync],['br',brotliDecompressSync]]){
  const raw=await rawDocument(item.path,encoding);
  assert.equal(raw.status,200,item.path+' '+encoding);
  assert.equal(raw.headers['x-hh-public-html'],'build-static-v1');
  assert.equal(raw.headers['content-encoding']||'identity',encoding);
  assert.match(raw.headers.vary||'',/\baccept-encoding\b/i);
  assert.equal(raw.headers['content-security-policy'],csp);
  assert.equal(raw.headers['set-cookie'],undefined);
  assert.equal(raw.headers['content-length'],String(raw.body.length));
  assert.deepEqual(decode(raw.body),expected,item.path+' '+encoding+' decoded HTML mismatch');
  sizes[encoding]=raw.body.length;
  if(encoding!=='identity')assert.ok(raw.body.length<expected.length*.6,item.path+' ineffective '+encoding);
  const head=await rawDocument(item.path,encoding,'HEAD');
  assert.equal(head.status,200);
  assert.equal(head.headers['content-encoding']||'identity',encoding);
  assert.equal(head.headers['content-length'],String(raw.body.length));
  assert.equal(head.body.length,0);
 }
 const forbidden=await rawDocument(item.path,'identity;q=0,gzip;q=0,br;q=0');
 assert.equal(forbidden.status,406);
 assert.match(forbidden.headers['cache-control']||'',/no-store/);
 console.log(JSON.stringify({check:'public-snapshot-wire-encoding',path:item.path,decodedBytes:expected.length,wireBytes:sizes}));
}
for(const item of PUBLIC_DOCUMENTS){
 const first=await get(item.path), body=await first.text();
 assert.equal(first.status,200,item.path);
 assert.equal(first.headers.get('x-hh-public-html'),'build-static-v1',item.path);
 assert.ok(body.includes(item.marker)&&body.includes('<html lang="'+item.locale+'"'),item.path);
 const csp=first.headers.get('content-security-policy')||'';
 assert.match(csp,/'sha256-/);assert.match(csp,/'strict-dynamic'/);assert.doesNotMatch(csp,/'nonce-/);
 assert.equal(first.headers.has('set-cookie'),false);
 await verifyEncoding(item,body,csp);
 if(critical&&item.page==='my-coach'){
  const {parse}=await import('parse5');
  function* walk(n){yield n;for(const child of n.childNodes||[])yield* walk(child);}
  const nodes=[...walk(parse(body))];
  const attrs=n=>Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]));
  const css=nodes.filter(n=>n.tagName==='link'&&attrs(n).rel==='stylesheet');
  const full=css.filter(n=>'data-hh-full-css' in attrs(n));
  const linked=css.filter(n=>'data-hh-critical-css' in attrs(n));
  const inline=nodes.filter(n=>n.tagName==='style'&&'data-hh-critical-css' in attrs(n));
  assert.ok(full.length>0&&inline.length+linked.length>0,item.path+' critical CSS absent');
  assert.equal(css.length,full.length+linked.length,item.path+' unclassified stylesheet');
  for(const n of full){const a=attrs(n);assert.equal(a.media,'print');assert.equal(a.fetchpriority,'low');assert.ok(!('data-hh-critical-css' in a));}
  const inlineCssBytes=inline.reduce((sum,n)=>sum+Buffer.byteLength((n.childNodes||[]).map(c=>c.value||'').join('')),0);
  assert.ok(inlineCssBytes<=INLINE_CRITICAL_CSS_MAX_BYTES,item.path+' inline CSS budget');
  let linkedCssBytes=0;
  for(const n of linked){
   const a=attrs(n),url=new URL(a.href,base);
   assert.equal(url.origin,new URL(base).origin,item.path+' external critical CSS origin');
   const hash=url.pathname.match(/^\/_next\/static\/css\/hh-critical-([a-f0-9]{64})\.css$/)?.[1];
   assert.ok(hash,item.path+' invalid critical CSS asset');
   assert.equal(a['data-precedence'],undefined,item.path+' critical CSS must not impersonate a React resource');
   assert.equal(a['data-hh-full-css'],undefined);
   const response=await get(url.pathname+url.search),asset=Buffer.from(await response.arrayBuffer());
   assert.equal(response.status,200,item.path+' critical CSS unavailable');
   assert.match(response.headers.get('content-type')||'',/^text\/css\b/i);
   assert.equal(createHash('sha256').update(asset).digest('hex'),hash,item.path+' critical CSS content mismatch');
   linkedCssBytes+=asset.length;
  }
  assert.ok(inlineCssBytes+linkedCssBytes<=CRITICAL_CSS_MAX_BYTES,item.path+' aggregate critical CSS budget');
  assert.ok(!nodes.some(n=>n.tagName==='link'&&attrs(n).rel==='preload'&&attrs(n).as==='style'&&full.some(s=>attrs(s).href===attrs(n).href)),item.path+' deferred stylesheet eagerly preloaded');
  const hero=nodes.find(n=>n.tagName==='img'&&attrs(n).fetchpriority==='high'&&attrs(n.parentNode||{})['data-coach-motion-context']==='hero');
  assert.ok(hero,item.path+' eager hero missing');
  const src=attrs(hero).src;
  const hints=(first.headers.get('link')||'').split(', ');
  const styles=[...new Set(linked.filter(n=>!attrs(n).media).map(n=>attrs(n).href))].slice(0,2);
  assert.deepEqual(hints,[
   '</images/holistic-house/my-coach-motion/mira-still.webp>; rel=preload; as="image"; fetchpriority="high"',
   '<'+src+'>; rel=preload; as="image"; fetchpriority="high"',
   ...styles.map(href=>'<'+href+'>; rel=preload; as="style"')
  ],item.path+' lightweight frame then original poster and matching critical sheets');
  // The root 404 boundary used to import the unrelated locale home entry
  // even on successful catalog responses. Keep that dependency out.
  assert.ok(!nodes.some(n=>n.tagName==='script'&&decodeURIComponent(attrs(n).src||'').includes('/chunks/app/[locale]/page-')),item.path+' unrelated homepage entry');
  const human=nodes.find(n=>n.tagName==='img'&&attrs(n).src?.includes('/portrait-static/andy-'));
  assert.ok(human&&attrs(human).loading==='lazy'&&attrs(human).src.includes('/andy-640-'),item.path+' human card fallback');
  assert.ok(nodes.some(n=>n.tagName==='link'&&attrs(n).rel==='preload'&&attrs(n).as==='image'&&attrs(n).href===src),item.path+' original hero preload missing');
  const fallbackNodes=[...walk(parse(body,{scriptingEnabled:false}))];
  const deferredCards=fallbackNodes.filter(n=>attrs(n)['data-coach-directory-poster']==='deferred');
  assert.ok(deferredCards.length>0,item.path+' no deferred directory cards');
  for(const card of deferredCards){
   const fallback=[...walk(card)].find(n=>n.tagName==='img'&&n.parentNode?.tagName==='noscript');
   assert.equal(attrs(fallback||{}).src,attrs(card)['data-coach-directory-poster-src'],item.path+' no-script poster mismatch');
   assert.equal(attrs(fallback||{}).loading,'lazy');
   assert.ok(!(card.childNodes||[]).some(n=>n.tagName==='img'||n.tagName==='video'),item.path+' eager directory media');
  }
  assert.match(first.headers.get('cache-control')||'',/public/);
  console.log(JSON.stringify({path:item.path,fullCss:full.length,blockingCriticalCss:linked.length,inlineCssBytes,linkedCssBytes,hero:src}));
 }
 const second=await get(item.path);
 assert.equal(await second.text(),body,'static bytes changed');
 // A plain wildcard request is deliberately not a snapshot. The explicit HTML
 // request above already proved we can serve the same anonymous document.
 const plain=await rawDocument(item.path,'identity','GET',{accept:'*/*'});
 assert.equal(plain.status,200,item.path+' wildcard response');
 assert.notEqual(plain.headers['x-hh-public-html'],'build-static-v1',item.path+' wildcard stays dynamic');
 for(const [path,headers] of [[item.path+'?__hh_dynamic=1',{}],[item.path,{cookie:'hh-cache-fixture=1'}],[item.path,{authorization:'Bearer fixture-not-a-real-token'}],[item.path,{rsc:'1',accept:'text/x-component'}]]){
  const dynamic=await get(path,headers);await dynamic.arrayBuffer();
  assert.notEqual(dynamic.headers.get('x-hh-public-html'),'build-static-v1',path);
 }
 console.log('Static document and isolation verified:',item.path);
}
const privateResponse=await get('/en/app');
assert.match(privateResponse.headers.get('cache-control')||'',/no-store/);
assert.notEqual(privateResponse.headers.get('x-hh-public-html'),'build-static-v1');
await privateResponse.arrayBuffer();
const internal=await get('/internal-public-html/en/my-coach');
assert.equal(internal.status,404);await internal.arrayBuffer();

if(!process.env.HH_SNAPSHOT_PLAYWRIGHT)throw Error('Browser verification is required');
const {chromium,webkit}=await import(process.env.HH_SNAPSHOT_PLAYWRIGHT);
const browserEngines=browserEngineNames.map(name=>({chromium,webkit})[name]);
console.log(JSON.stringify({check:'public-snapshot-browser-engines',engines:browserEngineNames,completeEngineCoverage:browserEngines.length===2}));
if(critical)await mkdir('artifacts/my-coach-css',{recursive:true});
const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
async function settledImage(page,selector){
 await page.locator(selector).first().waitFor({state:'visible'});
 await page.evaluate(async()=>{
  await document.fonts.ready;
  const hero=document.querySelector('[data-coach-motion-context="hero"] img[fetchpriority="high"]');
  if(!hero)throw Error('hero not present');
  await hero.decode();
  // Decode other already visible images before an exact screenshot, not
  // offscreen images. Do not modify their bytes, styles or loading priority.
  const images=[...document.images].filter(img=>{
   const r=img.getBoundingClientRect();
   return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0;
  });
  await Promise.all(images.map(img=>img.decode().catch(()=>{})));
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 });
}
async function restored(page){
 await page.waitForFunction(()=>document.querySelectorAll('link[data-hh-full-css]').length>0&&!document.querySelector('[data-hh-critical-css]'),{},{timeout:15000});
}
async function openVisualReference(context,item){
 const page=await context.newPage();
 const response=await page.goto(base+item.path+'?__hh_dynamic=1',{waitUntil:'load'});
 assert.equal(response?.status(),200);
 assert.notEqual(response?.headers()['x-hh-public-html'],'build-static-v1');
 await settledImage(page,'['+item.marker+']');
 return page;
}
async function visibleGeometry(page){
 return page.evaluate(()=>{
  const selectors=['[data-my-coach-hero]','[data-my-coach-hero-start]','[data-my-coach-program-panel]','[data-my-coach-rail]','[data-my-coach-mode="ai"]'];
  return Object.fromEntries(selectors.map(selector=>{
   const el=document.querySelector(selector);
   if(!el)throw Error('missing visible geometry '+selector);
   const {x,y,width,height}=el.getBoundingClientRect();
   return [selector,[x,y,width,height]];
  }));
 });
}
async function pixelDiff(page,before,after){
 if(before.equals(after))return {differentPixels:0,maxChannelDelta:0,pngBytesEqual:true};
 // PNG encoders can differ while their decoded pixels are identical.
 // Compare every RGBA pixel without masks, tolerance or cropped regions.
 return page.evaluate(async({before,after})=>{
  async function decode(encoded){
   const blob=new Blob([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))],{type:'image/png'});
   const bitmap=await createImageBitmap(blob);
   const canvas=document.createElement('canvas');
   canvas.width=bitmap.width;canvas.height=bitmap.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(bitmap,0,0);bitmap.close();
   return {width:canvas.width,height:canvas.height,pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data};
  }
  const a=await decode(before),b=await decode(after);
  if(a.width!==b.width||a.height!==b.height)throw Error('screenshot dimensions differ');
  let differentPixels=0,maxChannelDelta=0;
  for(let i=0;i<a.pixels.length;i+=4){
   let delta=0;
   for(let k=0;k<4;k++)delta=Math.max(delta,Math.abs(a.pixels[i+k]-b.pixels[i+k]));
   if(delta)differentPixels++;
   maxChannelDelta=Math.max(maxChannelDelta,delta);
  }
  return {differentPixels,maxChannelDelta,pngBytesEqual:false};
 },{before:before.toString('base64'),after:after.toString('base64')});
}
const visualFailures=[];
async function standardizedRedraw(page){
 // Same reversible viewport redraw on both pages, at the same final viewport.
 // This resets compositor rasterization history without editing page styles.
 const frame=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await page.setViewportSize({width:391,height:844});
 await frame();
 await page.setViewportSize({width:390,height:844});
 await frame();
 await page.evaluate(()=>document.fonts.ready);
 await frame();
 return page.screenshot({animations:'disabled',caret:'hide',scale:'css'});
}
async function visibleStyleSignature(page){
 // A compositor-only discrepancy cannot excuse changed computed styles.
 // Compare all visible elements, their geometry, full computed CSS and
 // pseudo-elements, not just five boxes or a screenshot similarity score.
 return page.evaluate(()=>{
  function style(el,pseudo){
   const css=getComputedStyle(el,pseudo);
   // CSSOM enumeration order, especially custom properties, may differ
   // after the critical stylesheet is removed. Compare exact named values.
   return Array.from(css).sort().map(k=>[k,css.getPropertyValue(k)]);
  }
  return [...document.body.querySelectorAll('*')].flatMap(el=>{
   const r=el.getBoundingClientRect();
   if(r.width<=0||r.height<=0||r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)return [];
   const css=getComputedStyle(el);
   if(css.visibility==='hidden'||css.display==='none')return [];
   return [{tag:el.tagName,rect:[r.x,r.y,r.width,r.height],css:style(el),
    before:style(el,'::before'),after:style(el,'::after')}];
  });
 });
}
async function fixedVisualReference(context,item,browserName,prefix,preparePage=async()=>{}){
 // Warm only the original full-CSS renderer, then capture two independent
 // documents before opening the candidate. An unchanged-page mismatch is a
 // failure, never a reason to choose another baseline or retry until it fits.
 // The shared anonymous context fixes the asset/compositor history for this
 // visual comparison only; privacy and cold-loading tests use their own contexts.
 const captures=[];
 for(const name of ['warmup','reference','control']){
  const page=await context.newPage();
  await preparePage(page,name);
  const response=await page.goto(base+item.path+'?__hh_dynamic=1',{waitUntil:'load',timeout:30000});
  assert.equal(response?.status(),200);
  assert.notEqual(response?.headers()['x-hh-public-html'],'build-static-v1');
  await settledImage(page,'['+item.marker+']');
  assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-coach-motion-context="hero"] video')].every(v=>v.paused));
  if(name==='warmup'){await page.close();continue;}
  const rawPng=await page.screenshot({animations:'disabled'});
  const png=await standardizedRedraw(page),styles=await visibleStyleSignature(page);
  const controlName=prefix+'-control-'+(name==='reference'?'a':'b');
  await writeFile(controlName+'-raw.png',rawPng);await writeFile(controlName+'.png',png);
  captures.push({page,rawPng,png,styles});
 }
 const [reference,control]=captures;
 const rawDiff=await pixelDiff(control.page,reference.rawPng,control.rawPng);
 const diff=await pixelDiff(control.page,reference.png,control.png);
 const stylesEqual=JSON.stringify(reference.styles)===JSON.stringify(control.styles);
 const result={check:'public-visual-reference-self-control',path:item.path,browser:browserName,
  method:'one original-full warmup, two independent full-CSS pages, fixed baseline A',rawDifferentPixels:rawDiff.differentPixels,stylesEqual,...diff};
 console.log(JSON.stringify(result));
 await writeFile(prefix+'-reference-controls.json',JSON.stringify(result,null,2));
 if(!stylesEqual||diff.differentPixels!==0){
  await writeFile(prefix+'-control-style-signatures.json',JSON.stringify({a:reference.styles,b:control.styles}));
  visualFailures.push(item.path+' unchanged full-CSS reference controls differ in '+browserName);
 }
 return {...reference,controlPage:control.page};
}
async function measureColdPair(browser){
 // Diagnostic local performance only, never called LIVE PageSpeed/iPhone.
 // Use the same build and same HTTP transport, two fresh contexts per stage,
 // no additional production builds, external services, or paid previews.
 const records=[];
 for(let pass=1;pass<=2;pass++){
  for(const stage of (pass===1?['before','after']:['after','before'])){
   const context=await browser.newContext({...mobile,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    const page=await context.newPage(),cdp=await context.newCDPSession(page);
    await cdp.send('Network.enable');
    // Do not send cache-bypass headers; they select the dynamic SSR route.
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200*1024,uploadThroughput:90*1024,connectionType:'cellular4g'});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await page.addInitScript(()=>{
     window.__hhCold={lcp:[],cls:0};
     new PerformanceObserver(list=>{
      for(const e of list.getEntries())window.__hhCold.lcp.push({ms:e.startTime,renderTime:e.renderTime,loadTime:e.loadTime,url:e.url,tag:e.element?.tagName||null,size:e.size,criticalPresent:!!document.querySelector('[data-hh-critical-css]')});
     }).observe({type:'largest-contentful-paint',buffered:true});
     new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(!e.hadRecentInput)window.__hhCold.cls+=e.value;
     }).observe({type:'layout-shift',buffered:true});
    });
    const response=await page.goto(base+'/en/my-coach'+(stage==='before'?'?__hh_dynamic=1':''),{waitUntil:'domcontentloaded',timeout:60000});
    assert.equal(response?.status(),200);
    assert.equal(response?.headers()['x-hh-public-html']==='build-static-v1',stage==='after');
    const documentBytes=Buffer.byteLength(await response.text());
    await page.waitForFunction(()=>performance.now()>=10000,undefined,{timeout:60000});
    const m=await page.evaluate(()=>{
     const nav=performance.getEntriesByType('navigation')[0],lcp=window.__hhCold.lcp.at(-1);
     const res=lcp?.url?performance.getEntriesByName(lcp.url,'resource').at(-1):null;
     return {...window.__hhCold,lcpMs:lcp?.ms??null,fcpMs:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null,
      ttfbMs:nav.responseStart,loadMs:nav.loadEventEnd,htmlEncodedBytes:nav.encodedBodySize,htmlDecodedBytes:nav.decodedBodySize,
      lcpResourceDelayMs:res?res.startTime-nav.responseStart:null,
      lcpResourceDurationMs:res?res.responseEnd-res.startTime:null,
      lcpRenderDelayMs:res&&lcp?Math.max(0,lcp.ms-res.responseEnd):null,
      cssResources:performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.endsWith('.css')).map(e=>({name:new URL(e.name).pathname,startTime:e.startTime,responseEnd:e.responseEnd,encodedBodySize:e.encodedBodySize})),
      jsResources:performance.getEntriesByType('resource').filter(e=>new URL(e.name).origin===location.origin&&new URL(e.name).pathname.startsWith('/_next/static/')&&new URL(e.name).pathname.endsWith('.js')).map(e=>({name:new URL(e.name).pathname,encodedBodySize:e.encodedBodySize,decodedBodySize:e.decodedBodySize,transferSize:e.transferSize})),
      viewport:[innerWidth,innerHeight]};
    });
    assert.ok(Number.isFinite(m.lcpMs)&&Number.isFinite(m.fcpMs),'missing actual browser paint timings');
    const jsEncodedBytes=m.jsResources.reduce((sum,e)=>sum+e.encodedBodySize,0),jsDecodedBytes=m.jsResources.reduce((sum,e)=>sum+e.decodedBodySize,0);
    assert.ok(m.jsResources.length>0&&jsDecodedBytes>0,'missing first-load JS resource evidence');
    records.push({pass,stage,documentBytes,jsEncodedBytes,jsDecodedBytes,...m});
    console.log(JSON.stringify({check:'local-applied-slow4g',pass,stage,lcpMs:m.lcpMs,fcpMs:m.fcpMs,lcpRenderDelayMs:m.lcpRenderDelayMs,cls:m.cls,documentBytes,jsEncodedBytes,jsDecodedBytes,jsRequests:m.jsResources.length}));
   }finally{await context.close();}
  }
 }
 await writeFile('artifacts/my-coach-css/local-cold-pairs.json',JSON.stringify({
  method:'LOCAL DIAGNOSTIC ONLY: same production build, dynamic unoptimized reference vs compiled guest snapshot, HTTP loopback, actual CDP 150 ms / 1.6 Mbit/s / 4x CPU, reduced motion; no PSI score or real iPhone',
  records,localTargets:records.filter(r=>r.stage==='after').map(r=>({pass:r.pass,lcpUnder2500:r.lcpMs<2500,renderDelayUnder500:r.lcpRenderDelayMs!==null&&r.lcpRenderDelayMs<500,clsUnder01:r.cls<0.1}))
 },null,2));
}
async function compareCssDesign(browser,page,item,browserName){
 // The reference is the same-built unoptimized renderer. Record the
 // ordinary-motion frames separately: independent video playback is not a
 // deterministic pixel reference, even with screenshot CSS animations disabled.
 await restored(page);
 await settledImage(page,'['+item.marker+']');
 const prefix='artifacts/my-coach-css/'+browserName+'-'+item.locale;
 const naturalContext=await browser.newContext(mobile);
 try{
  const reference=await openVisualReference(naturalContext,item);
  const before=await reference.screenshot({animations:'disabled'});
  const after=await page.screenshot({animations:'disabled'});
  await writeFile(prefix+'-natural-before.png',before);
  await writeFile(prefix+'-natural-after.png',after);
  const geometryBefore=await visibleGeometry(reference),geometryAfter=await visibleGeometry(page);
  const geometryEqual=JSON.stringify(geometryBefore)===JSON.stringify(geometryAfter);
  const diff=await pixelDiff(page,before,after);
  console.log(JSON.stringify({path:item.path,browser:browserName,mode:'natural-motion',geometryEqual,geometryBefore,geometryAfter,...diff}));
  if(!geometryEqual)visualFailures.push(item.path+' natural-motion layout differs in '+browserName);
 }finally{await naturalContext.close();}
 // Use the app's existing OS reduced-motion behavior in independent pages
 // of one fresh visual context. This freezes the approved poster without CSS overrides,
 // masking, changing the source image, or modifying production behavior.
 const options={...mobile,reducedMotion:'reduce'};
 const visualContext=await browser.newContext(options);
 try{
  const baseline=await fixedVisualReference(visualContext,item,browserName,prefix);
  const reference=baseline.page;
  const candidate=await visualContext.newPage();
  const response=await candidate.goto(base+item.path,{waitUntil:'load'});
  assert.equal(response?.status(),200);
  assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1');
  await restored(candidate);
  await settledImage(candidate,'['+item.marker+']');
  for(const p of [reference,candidate]){
   assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
   await p.waitForFunction(()=>[...document.querySelectorAll('[data-coach-motion-context="hero"] video')].every(v=>v.paused));
  }
  const before=baseline.rawPng;
  const after=await candidate.screenshot({animations:'disabled'});
  await writeFile(prefix+'-before.png',before);
  await writeFile(prefix+'-after.png',after);
  const diff=await pixelDiff(candidate,before,after);
  console.log(JSON.stringify({path:item.path,browser:browserName,controlledViewport:'390x844',mode:'native-reduced-motion',reference:'same-build unoptimized dynamic renderer',...diff}));
  // Compare raw and redrawn candidate captures with their matching baseline A
  // captures from before candidate navigation. Never select control B or
  // recapture a reference in response to a candidate mismatch.
  const redrawBefore=baseline.png;
  const redrawAfter=await standardizedRedraw(candidate);
  await writeFile(prefix+'-redraw-before.png',redrawBefore);
  await writeFile(prefix+'-redraw-after.png',redrawAfter);
  const redraw=await pixelDiff(candidate,redrawBefore,redrawAfter);
  const styleBefore=baseline.styles,styleAfter=await visibleStyleSignature(candidate);
  const stylesEqual=JSON.stringify(styleBefore)===JSON.stringify(styleAfter);
  console.log(JSON.stringify({path:item.path,browser:browserName,mode:'standardized-redraw',rawDifferentPixels:diff.differentPixels,stylesEqual,...redraw}));
  if(!stylesEqual){
   // Keep the fail-closed exact style gate, and record the specific property
   // or geometry differences instead of rerunning a blind boolean failure.
   const differences=[];
   for(let i=0;i<Math.max(styleBefore.length,styleAfter.length);i++){
    const a=styleBefore[i],b=styleAfter[i];
    if(!a||!b||a.tag!==b.tag||JSON.stringify(a.rect)!==JSON.stringify(b.rect)){
     differences.push({index:i,kind:'geometry-or-element',before:a?{tag:a.tag,rect:a.rect}:null,after:b?{tag:b.tag,rect:b.rect}:null});
     continue;
    }
    for(const part of ['css','before','after']){
     const x=new Map(a[part]),y=new Map(b[part]);
     for(const key of new Set([...x.keys(),...y.keys()])){
      if(x.get(key)!==y.get(key))differences.push({index:i,tag:a.tag,part,property:key,before:x.get(key)??null,after:y.get(key)??null});
     }
    }
   }
   await writeFile(prefix+'-style-differences.json',JSON.stringify({beforeElements:styleBefore.length,afterElements:styleAfter.length,differences},null,2));
   console.log(JSON.stringify({path:item.path,browser:browserName,check:'exact-computed-style-differences',count:differences.length,first:differences.slice(0,12)}));
   visualFailures.push(item.path+' visible computed styles differ in '+browserName);
  }
  if(redraw.differentPixels!==0)visualFailures.push(item.path+' exact redrawn static-poster screenshot differs in '+browserName+': '+redraw.differentPixels+' pixels');
 }finally{await visualContext.close();}
}

async function settlePendingCriticalFrame(page,item){
 await page.locator('['+item.marker+']').first().waitFor({state:'visible',timeout:15000});
 await page.waitForFunction(()=>{
  const critical=[...document.querySelectorAll('[data-hh-critical-css]')];
  return critical.length>0&&critical.every(el=>{try{return el.sheet?.cssRules.length>0;}catch{return false;}});
 },{},{timeout:15000});
 return page.evaluate(async()=>{
  let timer;
  try{return await Promise.race([(async()=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const visible=el=>{const r=el.getBoundingClientRect(),css=getComputedStyle(el);return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0&&css.display!=='none'&&css.visibility==='visible';};
   const fonts=new Map();
   for(const el of document.body.querySelectorAll('*')){
    if(!visible(el))continue;
    const text=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim();
    if(!text)continue;
    const css=getComputedStyle(el),font=css.fontStyle+' '+css.fontWeight+' '+css.fontSize+' '+css.fontFamily;
    fonts.set(font,(fonts.get(font)||'')+text);
   }
   // document.fonts.ready waits for the intentionally held stylesheets.
   // Load/check every currently visible font against the declared critical
   // faces instead; the full-CSS reference still uses normal fonts.ready.
   await Promise.all([...fonts].map(([font,text])=>document.fonts.load(font,text)));
   await Promise.all([...document.fonts].filter(face=>face.status==='loading').map(face=>face.loaded));
   const checked=[...fonts].every(([font,text])=>document.fonts.check(font,text));
   if(!checked)throw Error('visible critical font is not ready');
   const images=[...document.images].filter(visible);
   await Promise.all(images.map(img=>img.decode()));
   if(images.some(img=>!img.complete||img.naturalWidth===0))throw Error('visible critical image is not ready');
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   return {visibleFonts:fonts.size,visibleFontsChecked:checked,declaredFontFaces:[...document.fonts].map(face=>({family:face.family,status:face.status})),visibleImages:images.length};
  })(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('critical font/image readiness exceeded 15s')),15000);})]);}
  finally{clearTimeout(timer);}
 });
}
async function pendingCriticalScreenshot(page,item,{redraw=false}={}){
 // Playwright normally waits on document.fonts.ready again inside screenshot.
 // That document-wide barrier is deliberately unreachable in this fixture.
 // Substitute the explicit face.loaded + visible-font check above only while
 // full CSS is held; always restore the setting before normal/restored gates.
 const previous=process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY;
 try{
  if(redraw){
   await page.setViewportSize({width:391,height:844});await settlePendingCriticalFrame(page,item);
   await page.setViewportSize({width:390,height:844});
  }
  await settlePendingCriticalFrame(page,item);
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('link[data-hh-full-css]')].some(el=>{try{return el.sheet?.cssRules.length>0;}catch{return false;}})),false,'full CSS must remain held during the critical screenshot');
  process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
  return await page.screenshot({animations:'disabled',caret:'hide',scale:'css'});
 }finally{
  if(previous===undefined)delete process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY;
  else process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY=previous;
 }
}
async function criticalFirstScreenLayout(page){
 return page.evaluate(()=>{
  const selectors=['[data-my-coach-hero]','[data-my-coach-hero-start]','[data-my-coach-program-panel]','[data-my-coach-rail]'];
  return Object.fromEntries(selectors.flatMap(selector=>{
   const el=document.querySelector(selector);if(!el)throw Error('missing first-screen box '+selector);
   const r=el.getBoundingClientRect();
   return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth?[[selector,[r.x,r.y,r.width,r.height]]]:[];
  }));
 });
}
async function compareCriticalOnlyDesign(browser,item,browserName){
 // Compare the real SSR first frame while only the original full stylesheets
 // are held. Next chunks are blocked in BOTH pages so hydration cannot make
 // their content diverge. Inline scripts, strict CSP and generated critical
 // styles remain intact; no stylesheet removal, masks or style overrides.
 const raw=await rawDocument(item.path,'identity');
 assert.equal(raw.status,200,item.path+' critical-only document');
 assert.equal(raw.headers['x-hh-public-html'],'build-static-v1');
 assert.equal(raw.headers['set-cookie'],undefined);
 assert.equal(raw.headers['content-encoding']||'identity','identity');
 assert.match(raw.headers['content-security-policy']||'',/'strict-dynamic'/);
 const {parse}=await import('parse5');
 function* walk(n){yield n;for(const child of n.childNodes||[])yield* walk(child);}
 const source=raw.body.toString('utf8'),nodes=[...walk(parse(source,{sourceCodeLocationInfo:true}))];
 const fullCssUrls=new Set(nodes.flatMap(n=>{
  const a=Object.fromEntries((n.attrs||[]).map(field=>[field.name,field.value]));
  return n.tagName==='link'&&'data-hh-full-css' in a?[new URL(a.href,base).href]:[];
 }));
 assert.ok(fullCssUrls.size>0,item.path+' critical-only fixture needs original CSS');
 // The extraction intentionally omits below-viewport rules and contents of
 // closed native details. Their unpainted boxes can have different CSSOM
 // geometry even when every viewport pixel is identical. Test delivery's full
 // computed-style equivalence against a lossless inline control, built ONLY
 // from these same verified asset bytes at their original cascade positions.
 // The control changes no script, CSP, media condition or original full sheet.
 assert.match(raw.headers['content-security-policy']||'',/(?:^|;)\s*style-src\s+[^;]*'unsafe-inline'/);
 const edits=[];
 for(const n of nodes){
  const a=Object.fromEntries((n.attrs||[]).map(field=>[field.name,field.value]));
  if(n.tagName!=='link'||!('data-hh-critical-css' in a))continue;
  const url=new URL(a.href,base),hash=url.pathname.match(/^\/_next\/static\/css\/hh-critical-([a-f0-9]{64})\.css$/)?.[1];
  assert.ok(hash&&url.origin===new URL(base).origin);
  const response=await get(url.pathname+url.search),bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(response.status,200);assert.match(response.headers.get('content-type')||'',/^text\/css\b/i);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,'inline-control CSS must match its content hash');
  const css=bytes.toString('utf8');assert.doesNotMatch(css,/<\/style/i);
  const media=a.media?' media="'+a.media.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"':'';
  const loc=n.sourceCodeLocation;assert.ok(loc);
  edits.push([loc.startOffset,loc.endOffset,'<style data-hh-critical-css=""'+media+'>'+css+'</style>']);
 }
 let inlineSource=source;
 for(const [start,end,replacement] of edits.sort((a,b)=>b[0]-a[0]))inlineSource=inlineSource.slice(0,start)+replacement+inlineSource.slice(end);
 const inlineBody=Buffer.from(inlineSource);
 const options={...mobile,reducedMotion:'reduce',serviceWorkers:'block'};
 const visualContext=await browser.newContext(options);
 let releaseFullCss;
 const fullCssGate=new Promise(resolve=>{releaseFullCss=resolve;});
 const heldCss=new Set(),heldInlineCss=new Set(),blockedScripts={warmup:0,reference:0,control:0,candidate:0,inlineControl:0};
 const prefix='artifacts/my-coach-css/'+browserName+'-'+item.locale+'-critical';
 const preparePage=async(p,name)=>{
   await p.addInitScript(()=>{window.__hhCriticalViolations=[];document.addEventListener('securitypolicyviolation',e=>{if(e.violatedDirective.startsWith('script-src'))window.__hhCriticalViolations.push(e.violatedDirective);});});
   await p.route('**/_next/static/**',route=>{
    if(route.request().resourceType()==='script'||/\.js(?:\?|$)/.test(route.request().url())){
     blockedScripts[name]++;return route.abort();
    }
    return route.continue();
   });
 };
 try{
  const baseline=await fixedVisualReference(visualContext,item,browserName,prefix,preparePage);
  const reference=baseline.page,candidate=await visualContext.newPage(),inlineControl=await visualContext.newPage();
  await preparePage(candidate,'candidate');await preparePage(inlineControl,'inlineControl');
  // Request routing may add Cache-Control:no-cache. Relay the actual raw
  // anonymous snapshot bytes instead of weakening the snapshot cache policy.
  for(const [p,body,held] of [[candidate,raw.body,heldCss],[inlineControl,inlineBody,heldInlineCss]]){
   await p.route(base+item.path,route=>{
    assert.ok(route.request().isNavigationRequest());
    const headers=Object.fromEntries(Object.entries(raw.headers)
     .filter(([key,value])=>value!==undefined&&!['connection','transfer-encoding','keep-alive'].includes(key))
     .map(([key,value])=>[key,Array.isArray(value)?value.join(', '):value]));
    headers['content-length']=String(body.length);
    return route.fulfill({status:raw.status,headers,body});
   });
   await p.route(url=>fullCssUrls.has(url.href),async route=>{
    held.add(route.request().url());await fullCssGate;await route.continue();
   });
  }
  // Held CSS can also postpone DOMContentLoaded. Assert the visible frame
  // directly instead of waiting for this deliberately unfinished document.
  const candidateResponse=await candidate.goto(base+item.path,{waitUntil:'commit',timeout:30000});
  assert.equal(candidateResponse?.headers()['x-hh-public-html'],'build-static-v1');
  await inlineControl.goto(base+item.path,{waitUntil:'commit',timeout:30000});
  await settledImage(reference,'['+item.marker+']');
  const fontReadiness=await settlePendingCriticalFrame(candidate,item);
  const inlineFontReadiness=await settlePendingCriticalFrame(inlineControl,item);
  const criticalState=await candidate.evaluate(()=>{
   const critical=[...document.querySelectorAll('[data-hh-critical-css]')];
   const rules=link=>{try{return link.sheet?.cssRules.length||0;}catch{return 0;}};
   const hero=document.querySelector('[data-coach-motion-context="hero"] img[fetchpriority="high"]'),r=hero?.getBoundingClientRect();
   const hit=r?document.elementFromPoint(Math.max(1,Math.min(innerWidth-1,r.x+r.width/2)),Math.max(1,Math.min(innerHeight-1,r.y+r.height/3))):null;
   let ancestorsVisible=!!hero;
   for(let el=hero;el;el=el.parentElement){const css=getComputedStyle(el);if(el.hidden||css.display==='none'||css.visibility!=='visible'||Number(css.opacity)<=0)ancestorsVisible=false;}
   return {copies:critical.length,linked:critical.filter(el=>el.tagName==='LINK').length,
    loadedCritical:critical.every(el=>rules(el)>0),
    loadedFull:[...document.querySelectorAll('link[data-hh-full-css]')].filter(el=>rules(el)>0).length,
    heroInViewport:!!r&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth,
    heroUncovered:!!hit&&!!hero?.closest('[data-my-coach-hero]')?.contains(hit),ancestorsVisible};
  });
  assert.ok(criticalState.copies>0&&criticalState.loadedCritical&&criticalState.loadedFull===0,
   item.path+' critical-only CSS unavailable: '+JSON.stringify(criticalState));
  assert.ok(criticalState.heroInViewport&&criticalState.heroUncovered&&criticalState.ancestorsVisible,item.path+' critical-only hero is covered or absent');
  assert.equal(heldCss.size,fullCssUrls.size,item.path+' must hold every original stylesheet');
  assert.equal(heldInlineCss.size,fullCssUrls.size,item.path+' inline control must hold every original stylesheet');
  assert.ok(Object.values(blockedScripts).every(count=>count>0),'critical-only fixture must block every chunk set');
  const before=baseline.rawPng,after=await pendingCriticalScreenshot(candidate,item);
  await writeFile(prefix+'-reference.png',before);await writeFile(prefix+'-only.png',after);
  const rawDiff=await pixelDiff(candidate,before,after);
  const redrawnBefore=baseline.png,redrawnAfter=await pendingCriticalScreenshot(candidate,item,{redraw:true});
  await writeFile(prefix+'-reference-redraw.png',redrawnBefore);await writeFile(prefix+'-only-redraw.png',redrawnAfter);
  const inlineCapture=await pendingCriticalScreenshot(inlineControl,item,{redraw:true});
  await writeFile(prefix+'-inline-control.png',inlineCapture);
  const redraw=await pixelDiff(candidate,redrawnBefore,redrawnAfter);
  const inlinePixels=await pixelDiff(candidate,inlineCapture,redrawnAfter);
  const styleBefore=baseline.styles,styleAfter=await visibleStyleSignature(candidate);
  const inlineStyles=await visibleStyleSignature(inlineControl),inlineStylesEqual=JSON.stringify(inlineStyles)===JSON.stringify(styleAfter);
  const fullStylesEqualDiagnostic=JSON.stringify(styleBefore)===JSON.stringify(styleAfter);
  const fullLayout=await criticalFirstScreenLayout(reference),criticalLayout=await criticalFirstScreenLayout(candidate);
  const layoutEqual=JSON.stringify(fullLayout)===JSON.stringify(criticalLayout);
  console.log(JSON.stringify({check:'public-critical-only-pixel-parity',path:item.path,browser:browserName,
   heldFullCss:heldCss.size,blockedScripts,criticalState,fontReadiness,inlineFontReadiness,rawDifferentPixels:rawDiff.differentPixels,
   inlineStylesEqual,inlineDifferentPixels:inlinePixels.differentPixels,fullStylesEqualDiagnostic,layoutEqual,...redraw}));
  if(!inlineStylesEqual||!fullStylesEqualDiagnostic){
   await writeFile(prefix+'-style-signatures.json',JSON.stringify({fullReference:styleBefore,inlineControl:inlineStyles,candidate:styleAfter}));
  }
  if(!inlineStylesEqual||inlinePixels.differentPixels!==0)visualFailures.push(item.path+' critical CSS delivery differs from its lossless inline control in '+browserName);
  if(!layoutEqual){await writeFile(prefix+'-first-screen-layout.json',JSON.stringify({full:fullLayout,critical:criticalLayout}));visualFailures.push(item.path+' critical-only first-screen layout differs in '+browserName);}
  if(redraw.differentPixels!==0)visualFailures.push(item.path+' critical-only exact screenshot differs in '+browserName+': '+redraw.differentPixels+' pixels');
  releaseFullCss();
  await restored(candidate);await settledImage(candidate,'['+item.marker+']');
  const restoredCapture=await standardizedRedraw(candidate);
  await writeFile(prefix+'-restored.png',restoredCapture);
  const restoredDiff=await pixelDiff(candidate,redrawnBefore,restoredCapture);
  const restoredStylesEqual=JSON.stringify(styleBefore)===JSON.stringify(await visibleStyleSignature(candidate));
  console.log(JSON.stringify({check:'public-critical-full-restoration-parity',path:item.path,browser:browserName,stylesEqual:restoredStylesEqual,...restoredDiff}));
  if(!restoredStylesEqual||restoredDiff.differentPixels!==0)visualFailures.push(item.path+' full CSS restoration differs in '+browserName);
  for(const p of [reference,baseline.controlPage,candidate,inlineControl])assert.deepEqual(await p.evaluate(()=>window.__hhCriticalViolations),[],item.path+' critical-only CSP violation');
 }finally{releaseFullCss();await visualContext.close();}
}

async function verifyFirstHeroNetwork(browser,browserName){
 // A fresh, real browser with the approved initial opening held in flight:
 // never count a hidden HD poster or successor request as first-paint work.
 // This is a deterministic transport assertion, not a simulated PSI result.
 const context=await browser.newContext({...mobile,reducedMotion:'no-preference',serviceWorkers:'block'});
 let resume,hero,phase='held-opening';
 const held=new Promise(resolve=>{resume=resolve;});
 try{
  const page=await context.newPage(),requests=new Set();
  page.on('request',request=>requests.add(new URL(request.url()).pathname));
  const original='/images/holistic-house/my-coach-motion/mira-natural-calm-v2.mp4';
  const anchor='/images/holistic-house/my-coach-motion/reaction-v4/mira-original-contact-anchor-v3.png';
  const contactPoster='/images/holistic-house/portrait-static/mira-contact-768-ead394491a96.webp';
  await page.route('**'+original,async route=>{await held;await route.continue().catch(()=>{});});
  const response=await page.goto(base+'/en/my-coach',{waitUntil:'domcontentloaded'});
  assert.equal(response?.status(),200);
  hero=page.locator('[data-coach-motion-context="hero"][data-coach-motion-media="mira"]');
  phase='passive-poster';
  await page.waitForLoadState('load');
  await hero.locator('img').evaluate(img=>img.decode());
  // Include the previous load + two paints and its 1.8 s fallback in the observation.
  await page.waitForTimeout(2000);
  assert.equal(await hero.locator('video[src]').count(),0);
  assert.equal(await hero.locator('img').getAttribute('src'),original.replace('.mp4','.webp'));
  assert.ok(await hero.locator('img').isVisible());
  assert.ok(![...requests].some(path=>/\.(?:mp4|webm|mp3|m4a|wav|ogg|opus)$/i.test(path)),'media before intentional selection');
  assert.ok(!requests.has(anchor),'hidden HD anchor requested before selection');
  const handoffDeadline=Date.now()+30000;
  const handoffRemaining=()=>{const remaining=handoffDeadline-Date.now();assert.ok(remaining>0,'original 30-second handoff budget expired');return remaining;};
  phase='trusted-mira-selection';
  const miraChoice=page.locator('[data-my-coach-rail] button:has([data-persona="mira"])');
  assert.equal(await miraChoice.count(),1,'one real Mira choice');
  await miraChoice.click({timeout:handoffRemaining()});
  // A rail click can scroll the portrait out of view. Restore the actual
  // viewport; do not force playback or bypass the existing pilot guard.
  await page.evaluate(()=>scrollTo({top:0,left:0,behavior:'instant'}));
  await hero.scrollIntoViewIfNeeded({timeout:handoffRemaining()});
  await hero.locator('video[data-presentation-layer="opening"][src]').waitFor({state:'attached',timeout:15000});
  const data=await hero.evaluate(node=>({
   original:node.querySelector('img')?.getAttribute('src'),
   layers:[...node.querySelectorAll('video')].map(v=>({role:v.getAttribute('data-presentation-layer'),src:v.getAttribute('src'),poster:v.getAttribute('poster'),visible:v.getAttribute('data-presentation-visible')}))
  }));
  assert.equal(data.original,original.replace('.mp4','.webp'));
  assert.equal(data.layers.find(v=>v.role==='opening')?.src,original);
  assert.ok(data.layers.length>=2,'expected distinct approved presentation layers');
  assert.ok(data.layers.every(v=>v.poster===null),'duplicate hidden video poster');
  assert.ok(data.layers.filter(v=>v.role!=='opening').every(v=>!v.src),'hidden video source before first frame');
  assert.ok(data.layers.every(v=>v.visible!=='true'),'held opening cannot have a revealed frame');
  assert.ok(!requests.has(anchor),'HD anchor requested before first hero frame');
  assert.ok(![...requests].some(path=>/\/mir-0[12]-reaction-v4\.mp4$/.test(path)),'HD successor requested before first hero frame');
  console.log(JSON.stringify({check:'public-hero-first-frame-network',browser:browserName,initialLayers:data.layers,hdAnchorRequested:false,hdSuccessorRequested:false}));
  await hero.evaluate(node=>{
   const img=node.querySelector('img');
   node.__hhPosterSources=[img.getAttribute('src')];
   node.__hhPosterObserver=new MutationObserver(()=>node.__hhPosterSources.push(img.getAttribute('src')));
   node.__hhPosterObserver.observe(img,{attributes:true,attributeFilter:['src']});
  });
  phase='selected-opening';
  resume();
  await page.waitForFunction(selector=>{
   const video=document.querySelector(selector);
   return video&&!video.paused&&video.readyState>=2&&video.currentTime>.3&&video.videoWidth>0&&video.getAttribute('data-presentation-visible')==='true';
  },'[data-coach-motion-context="hero"][data-coach-motion-media="mira"] video[data-presentation-layer="opening"]',{timeout:handoffRemaining()});
  const playing=await hero.evaluate(node=>{
   const video=node.querySelector('video[data-presentation-layer="opening"]');
   const style=getComputedStyle(video),rect=video.getBoundingClientRect();
   return {
    src:node.querySelector('img').getAttribute('src'),ready:node.getAttribute('data-coach-motion-ready'),
    sources:[...new Set(node.__hhPosterSources)],
    visibleLayers:[...node.querySelectorAll('video')].filter(v=>v.getAttribute('data-presentation-visible')==='true').map(v=>v.getAttribute('data-presentation-layer')),
    frame:{display:style.display,visibility:style.visibility,opacity:style.opacity,width:rect.width,height:rect.height,
     inViewport:rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth}
   };
  });
  assert.equal(playing.src,original.replace('.mp4','.webp'));
  assert.deepEqual(playing.sources,[original.replace('.mp4','.webp')]);
  assert.deepEqual(playing.visibleLayers,['opening']);
  assert.equal(playing.ready,'true');
  assert.notEqual(playing.frame.display,'none');
  assert.equal(playing.frame.visibility,'visible');
  assert.equal(Number(playing.frame.opacity),1);
  assert.ok(playing.frame.width>0&&playing.frame.height>0&&playing.frame.inViewport,'opening frame must really be visible');
  assert.ok(!requests.has(anchor),'hidden HD anchor requested during selected opening');
  console.log(JSON.stringify({check:'public-hero-selected-opening',browser:browserName,...playing,hdAnchorRequested:false}));
  phase='activated-return-handoff';
  await hero.locator('video[data-presentation-layer="return"][data-presentation-visible="true"]').waitFor({state:'visible',timeout:handoffRemaining()});
  phase='activated-presence-handoff';
  await hero.locator('video[data-presentation-layer="presence"][data-presentation-visible="true"]').waitFor({state:'visible',timeout:handoffRemaining()});
  assert.ok(Date.now()<handoffDeadline,'original 30-second handoff budget expired');
  const stable=await hero.evaluate(node=>{
   node.__hhPosterObserver.disconnect();
   return {src:node.querySelector('img').getAttribute('src'),sources:[...new Set(node.__hhPosterSources)]};
  });
  assert.equal(stable.src,original.replace('.mp4','.webp'));
  assert.deepEqual(stable.sources,[original.replace('.mp4','.webp')]);
  assert.ok(!requests.has(anchor),'hidden HD anchor requested during normal opening-to-presence handoff');
  console.log(JSON.stringify({check:'public-hero-post-opening-poster',browser:browserName,...stable,hdAnchorRequested:false}));
  // Verify that the contact-frame WebP decodes when reduced motion hides the video.
  try{
   phase='reduced-motion-fallback';
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(expected=>document.querySelector('[data-coach-motion-context="hero"][data-coach-motion-media="mira"] img')?.getAttribute('src')===expected,contactPoster,{timeout:15000});
   const fallback=hero.locator('img[fetchpriority="high"]');
   await fallback.evaluate(img=>img.decode());
   assert.ok(requests.has(contactPoster),'expected the browser to request the contact WebP');
   assert.ok(!requests.has(anchor),'reduced motion requested the HD anchor');
   await page.screenshot({path:'artifacts/my-coach-css/'+browserName+'-reduced-motion-contact.png',animations:'disabled'});
   console.log(JSON.stringify({check:'public-hero-reduced-motion-fallback',browser:browserName,src:contactPoster,hdAnchorRequested:false}));
  }finally{await page.emulateMedia({reducedMotion:'no-preference'});}
  await verifyGenieRailArtwork(page,browserName,'normal-motion');
 }catch(error){
  // Emit bounded public media state before cleanup. Keep URL queries, DOM
  // content and arbitrary error payloads out of the available CI log.
  let timer;
  try{
   const state=await Promise.race([
    hero?hero.evaluate(node=>{
     const path=value=>{try{if(!value)return null;const url=new URL(value,location.href);return /^https?:$/.test(url.protocol)?url.pathname.slice(0,256):null;}catch{return null;}};
     return {pathname:location.pathname,visibility:document.visibilityState,poster:path(node.querySelector('img')?.currentSrc),
      layers:[...node.querySelectorAll('video')].slice(0,3).map(v=>({
       role:v.getAttribute('data-presentation-layer'),visible:v.getAttribute('data-presentation-visible'),
       src:path(v.currentSrc||v.getAttribute('src')),readyState:v.readyState,networkState:v.networkState,
       currentTime:Number.isFinite(v.currentTime)?v.currentTime:null,duration:Number.isFinite(v.duration)?v.duration:null,
       decodedWidth:v.videoWidth,paused:v.paused,ended:v.ended,errorCode:v.error?.code||null
      }))};
    }).catch(()=>null):Promise.resolve(null),
    new Promise(resolve=>{timer=setTimeout(()=>resolve({unavailable:'bounded-read-timeout'}),1000);})
   ]);
   console.error(JSON.stringify({check:'public-hero-handoff-failure',browser:browserName,phase,state}));
  }catch{}finally{clearTimeout(timer);}
  throw error;
 }finally{resume();await context.close();}
}

async function verifyDirectoryMedia(page,item,browserName,requests){
 // Use the actual first-screen browser request log, not just an attribute.
 // A directory poster shared by the rail or hero may already be cached.
 const possible=await page.evaluate(margin=>{
  const cards=[...document.querySelectorAll('[data-coach-directory-poster="deferred"]')];
  const requested=new Set(performance.getEntriesByType('resource').map(r=>r.name));
  return cards.filter(n=>{
   const r=n.getBoundingClientRect(),src=n.getAttribute('data-coach-directory-poster-src');
   return r.width>0&&r.top>innerHeight+margin+20&&src&&!n.querySelector('img,video')&&!requested.has(new URL(src,location.href).href);
  }).map(n=>({persona:n.getAttribute('data-coach-motion-media'),src:n.getAttribute('data-coach-directory-poster-src')}));
 },DIRECTORY_MEDIA_MARGIN_PX);
 const before=possible.filter(n=>!requests.has(new URL(n.src,base).href));
 assert.ok(before.length>0,item.path+' no far, unrequested directory poster');
 const chosen=before.find(n=>n.persona==='merlin')||before[0];
 const target=page.locator('[data-coach-motion-context="card"][data-coach-motion-media="'+chosen.persona+'"]');
 const card=page.locator('[data-my-coach-card="'+chosen.persona+'"]');
 const reserved=await card.boundingBox();
 await target.scrollIntoViewIfNeeded();
 const image=target.locator('img').first();
 await image.waitFor({state:'visible',timeout:15000});
 const result=await image.evaluate(async img=>{
  await img.decode();
  return {src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight,priority:img.getAttribute('fetchpriority')};
 });
 assert.equal(result.src,chosen.src,item.path+' original directory artwork changed');
 assert.ok(result.width>0&&result.height>0);
 assert.equal(result.priority,'low');
 assert.ok(requests.has(new URL(result.src,base).href),item.path+' missing real directory poster request');
 assert.equal(await target.getAttribute('data-coach-directory-poster'),'requested');
 // A large placeholder collapse can move the next button between
 // pointerdown and click. Measure the live controls, not just their parent.
 const rendered=await card.boundingBox();
 assert.ok(reserved&&rendered&&Math.abs(reserved.height-rendered.height)<44,
   item.path+' lazy card height changed by a full touch target or more');
 for(const selector of ['button[aria-controls="my-coach-profile-'+chosen.persona+'"]','button[aria-pressed]']){
   const box=await card.locator(selector).boundingBox();
   assert.ok(box&&box.width>=44&&box.height>=44,item.path+' mobile touch target smaller than 44 × 44 CSS pixels: '+selector);
 }
 console.log(JSON.stringify({check:'directory-media-near-viewport',path:item.path,browser:browserName,unrequestedBeforeScroll:before.length,loadedAfterScroll:chosen.persona,src:result.src}));
 // The following hydration interaction must not race an unfinished WebKit
 // scroll or lazy-card relayout. Use instant positioning, not a fixed delay.
 await page.evaluate(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));
 await page.waitForFunction(()=>Math.abs(scrollY)<=1);
}
async function verifyDirectoryModeToggle(page,item,browserName){
 const mode=await page.locator('[data-my-coach-mode="ai"]').first().getAttribute('aria-pressed')==='true'?'all':'ai';
 const selector='[data-my-coach-mode="'+mode+'"]';
 const target=page.locator(selector).first();
 // Directory filters and landing directions are independent.
 const directions=await page.locator('[data-my-coach-landing-mode]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-my-coach-landing-mode')));
 assert.deepEqual(directions,['relax','business','love','magic']);
 assert.equal(await page.locator('[data-my-coach-landing-mode="love"]').innerText(),({en:'Love',ru:'Любовь',es:'Amor'})[item.locale]);
 const activeDirection=page.locator('[data-my-coach-landing-mode][aria-pressed="true"]');
 assert.equal(await activeDirection.count(),1);
 const direction=await activeDirection.getAttribute('data-my-coach-landing-mode');
 assert.equal(direction,'relax','fresh My Coach landing must start with Relax');
 await target.evaluate(node=>node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
 try{
  await page.waitForFunction(async selector=>{
   const locate=()=>{
    const node=document.querySelector(selector);if(!node)return null;
    const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
    if(r.width<=0||r.height<=0||x<0||y<0||x>=innerWidth||y>=innerHeight||!node.contains(document.elementFromPoint(x,y)))return null;
    return [r.left,r.top,r.width,r.height,scrollX,scrollY];
   };
   const before=locate();if(!before)return false;
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const after=locate();return !!after&&before.every((v,i)=>Math.abs(v-after[i])<1);
  },selector);
  await target.click();
  await page.waitForFunction(({mode,direction})=>document.querySelector('[data-my-coach-mode="'+mode+'"]')?.getAttribute('aria-pressed')==='true'&&document.querySelector('[data-my-coach-landing-mode="'+direction+'"]')?.getAttribute('aria-pressed')==='true'&&document.querySelectorAll('[data-my-coach-mode][aria-pressed="true"]').length===1&&document.querySelectorAll('[data-my-coach-landing-mode][aria-pressed="true"]').length===1,{mode,direction});
 }catch(error){
  const details=await page.evaluate(selector=>{const n=document.querySelector(selector),r=n?.getBoundingClientRect(),hit=r&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {scrollX,scrollY,pressed:n?.getAttribute('aria-pressed'),bounds:r?.toJSON(),hit:hit?.closest('[data-my-coach-mode]')?.getAttribute('data-my-coach-mode')||hit?.tagName||null};},selector).catch(()=>null);
  console.error(JSON.stringify({check:'directory-mode-real-click',path:item.path,browser:browserName,mode,details}));throw error;
 }
}
// The actual server-rendered portrait must stay visible even when hydration
// never starts. Separate true no-JS and network chunk-failure cases.
async function verifyGenieRailArtwork(page,browserName,mode){
 const selector='[data-my-coach-rail] [data-persona="genie"] img';
 const img=page.locator(selector).first();
 await img.waitFor({state:'visible',timeout:15000});
 // WebKit can replace the fallback with the selected picture candidate
 // during layout. Decode the actual complete candidate and reject a change
 // during decode. Never swallow EncodingError or substitute another image.
 // Poll from the test process. In the no-JS case the page itself cannot
 // schedule animation frames. Require two complete, identical observations.
 let stableSrc='';
 const deadline=Date.now()+15000;
 for(;;){
  assert.ok(Date.now()<deadline,'Genie responsive candidate did not settle');
  const src=await img.evaluate(el=>el.isConnected&&el.complete&&el.naturalWidth>0?el.currentSrc:'');
  if(src&&src===stableSrc)break;
  stableSrc=src;
  await new Promise(resolve=>setTimeout(resolve,40));
 }
 const decodedSrc=await img.evaluate(async el=>{
  await el.decode();
  return el.currentSrc;
 });
 assert.equal(decodedSrc,stableSrc,'Genie source changed during decode');
 const image=await img.evaluate(el=>({src:el.currentSrc,fallback:el.getAttribute('src'),srcSet:el.getAttribute('srcset'),sizes:el.getAttribute('sizes'),decoded:el.complete&&el.naturalWidth>0,cssWidth:el.getBoundingClientRect().width,encodedBytes:performance.getEntriesByName(el.currentSrc,'resource').at(-1)?.encodedBodySize??null}));
 assert.equal(image.src,decodedSrc,'Genie must display the decoded responsive candidate');
 assert.ok(image.decoded&&image.cssWidth>0,'Genie rail must remain visible');
 const {genie256,genie512}=MY_COACH_STATIC_ARTWORK;
 for(const src of [genie256,genie512])assert.match(src,/^\/images\/holistic-house\/static-card-media\/pixel-exact-[a-f0-9]{64}\.webp$/);
 assert.equal(image.fallback,genie256);
 assert.equal(image.srcSet,genie256+' 256w, '+genie512+' 512w');
 assert.equal(image.sizes,'(max-width: 540px) 80px, 140px');
 assert.ok([genie256,genie512].includes(new URL(image.src).pathname),'Genie must select a verified content-addressed rail image');
 console.log(JSON.stringify({check:'public-genie-rail-responsive-artwork',browser:browserName,mode,...image}));
}
async function visibleFeaturedArtwork(page,id){
 const card=page.locator('[data-my-coach-featured-course="'+id+'"]');
 // In the hydrated catalogue the image mounts when the card enters the viewport.
 await card.scrollIntoViewIfNeeded();
 const image=card.locator('img').first();
 await image.evaluate(element=>element.decode());
 return image;
}

// Low density uses smaller prebuilt artwork; high density keeps the original.
async function verifyFeaturedCourseArtwork(page,browserName,dpr,direction){
 for(const [courseDirection,id,source,hash] of [
  ['business','dreams-coaching','course-focus-mountain-boy.webp','e04bca8a7b75698d'],
  ['relax','express-relax','reiki-approved-sunrise-v3.webp','9def1577e6b786de'],
 ]){
  if(courseDirection!==direction)continue;
  const img=await visibleFeaturedArtwork(page,id);
  const info=await img.evaluate(el=>({src:el.getAttribute('src'),chosen:new URL(el.currentSrc).pathname,decoded:el.complete&&el.naturalWidth>0,cssWidth:el.getBoundingClientRect().width,cssHeight:el.getBoundingClientRect().height,dpr:devicePixelRatio,encodedBytes:performance.getEntriesByName(el.currentSrc,'resource').at(-1)?.encodedBodySize??null}));
  assert.equal(info.src,'/images/holistic-house/'+source);
  assert.equal(info.dpr,dpr);
  assert.ok(info.decoded&&info.cssWidth>0&&info.cssHeight>0);
  if(dpr<=2)assert.equal(info.chosen,'/images/holistic-house/static-card-media/'+hash+'-w'+(dpr===1?384:640)+'.webp');
  else assert.equal(info.chosen,info.src);
  console.log(JSON.stringify({check:'public-responsive-course-artwork',browser:browserName,id,...info}));
 }
 if(direction!=='business')return;
 // Basic Coaching owns the approved Reiki Week image. Its exact-pixel output
 // has one immutable source at every DPR; Express Relax above keeps its own
 // independently pinned 384/640/original responsive artwork.
 const id='basic-coaching',source=MY_COACH_STATIC_ARTWORK.reikiWeek;
 assert.match(source,/^\/images\/holistic-house\/static-card-media\/pixel-exact-[a-f0-9]{64}\.webp$/);
 const img=await visibleFeaturedArtwork(page,id);
 const info=await img.evaluate(el=>({src:el.getAttribute('src'),srcSet:el.getAttribute('srcset'),chosen:new URL(el.currentSrc).pathname,decoded:el.complete&&el.naturalWidth>0,cssWidth:el.getBoundingClientRect().width,cssHeight:el.getBoundingClientRect().height,dpr:devicePixelRatio,encodedBytes:performance.getEntriesByName(el.currentSrc,'resource').at(-1)?.encodedBodySize??null}));
 assert.equal(info.src,source);
 assert.equal(info.srcSet,null);
 assert.equal(info.chosen,source);
 assert.equal(info.dpr,dpr);
 assert.ok(info.decoded&&info.cssWidth>0&&info.cssHeight>0);
 console.log(JSON.stringify({check:'public-pixel-exact-course-artwork',browser:browserName,id,...info}));
}
async function verifyCourseArtworkDpr(browser,browserName,dpr){
 for(const direction of ['relax','business']){
  const context=await browser.newContext({...mobile,deviceScaleFactor:dpr,javaScriptEnabled:direction==='business',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   const page=await context.newPage();
   const response=await page.goto(base+'/en/my-coach',{waitUntil:'domcontentloaded',timeout:30000});
   assert.equal(response?.status(),200);
   assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1');
   if(direction==='business'){
    await page.waitForFunction(()=>parseFloat(document.body.style.getPropertyValue('--hh-unified-nav-height'))>0);
    await page.locator('[data-my-coach-landing-mode="business"]').click();
   }
   await page.locator('[data-my-coach-course-direction="'+direction+'"]').waitFor();
   await verifyFeaturedCourseArtwork(page,browserName,dpr,direction);
  }finally{await context.close();}
 }
}
async function verifyHeroWithoutHydration(browser,browserName){
 for(const mode of ['no-js','stale-snapshot-chunk-404','snapshot-poster-pending-chunk-404','dynamic-chunk-404']){
  const context=await browser.newContext({...mobile,reducedMotion:'reduce',serviceWorkers:'block',javaScriptEnabled:mode!=='no-js'});
  let releasePoster;
  try{
   const page=await context.newPage();
   let missing=0, documentLoads=0;
   const failedChunks=new WeakSet();
   const stale=mode==='stale-snapshot-chunk-404';
   const dynamic=mode==='dynamic-chunk-404';
   // The stale-tab case intentionally keeps the first visit's decoded image:
   // WebKit can reuse it on reload without making an interceptable request.
   // Test the pending full poster independently in a fresh context for both
   // the cached document and dynamic SSR, without weakening either assertion.
   let posterHeld=false;
   if(mode!=='no-js'&&!stale){
    const gate=new Promise(resolve=>{releasePoster=resolve;});
    await page.route('**/my-coach-motion/mira-natural-calm-v2.webp',async route=>{
     posterHeld=true;
     await gate;
     await route.continue().catch(()=>{});
    });
   }
   if(dynamic)await context.addCookies([{name:'hh-cache-fixture',value:'1',url:base}]);
   if(!dynamic&&mode!=='no-js'){
    // Playwright routing disables the browser HTTP cache. Chromium may add
    // Cache-Control: no-cache, which correctly bypasses the public snapshot.
    // Fetch the actual anonymous snapshot via the same raw HTTP helper used
    // above, then relay its unmodified bytes and CSP to the browser. Do not
    // fabricate the snapshot marker or weaken the production cache policy.
    const raw=await rawDocument('/en/my-coach','identity');
    await page.route(base+'/en/my-coach',async route=>{
     assert.ok(route.request().isNavigationRequest(),'expected document navigation');
     documentLoads++;
     assert.equal(raw.status,200);
     assert.equal(raw.headers['x-hh-public-html'],'build-static-v1');
     assert.equal(raw.headers['set-cookie'],undefined);
     assert.equal(raw.headers['content-encoding']||'identity','identity');
     assert.match(raw.headers['content-security-policy']||'',/'strict-dynamic'/);
     const headers=Object.fromEntries(Object.entries(raw.headers)
      .filter(([key,value])=>value!==undefined&&!['connection','transfer-encoding','keep-alive'].includes(key))
      .map(([key,value])=>[key,Array.isArray(value)?value.join(', '):value]));
     await route.fulfill({status:raw.status,headers,body:raw.body});
    });
   }
   if(mode!=='no-js'){
    await page.route('**/_next/static/**',route=>{
     if(route.request().resourceType()==='script'||/\.js(?:\?|$)/.test(route.request().url())){
      // First visit sees its local chunks. Reload the same tab with the old
      // HTML but missing script files, exactly like a retired deployment.
      if(stale&&documentLoads<2)return route.continue();
      failedChunks.add(route.request());
      missing++;
      return route.fulfill({status:404,contentType:'text/plain',body:'Not Found'});
     }
     return route.continue();
    });
   }
   const options={waitUntil:'domcontentloaded',timeout:30000};
   const visit=()=>page.goto(base+'/en/my-coach',options);
   if(stale){
    const first=await visit();
    assert.equal(first?.status(),200);
    await page.locator('[data-my-coach-hero="mira"]').waitFor({state:'visible'});
    // Finish the first visit before retiring its chunks. A decoded poster
    // alone can be available before the deferred script loader runs.
    await page.waitForFunction(()=>{
     const rail=document.querySelector('[data-my-coach-rail]');
     return rail&&!rail.takePortraitSelection;
    },undefined,{timeout:15000});
   }
   // WebKit can decode its cached poster before the first animation frame.
   // Observe the actual failed response from this navigation, concurrently
   // with the document. A request count or an unrelated 404 is insufficient.
   const [,response]=await Promise.all([
    mode==='no-js'?null:page.waitForResponse(
     response=>response.status()===404&&failedChunks.has(response.request()),{timeout:15000}),
    stale?page.reload(options):visit(),
   ]);
   if(stale)assert.equal(documentLoads,2,'must replay the old document in the same tab');
   assert.equal(response?.status(),200);
   if(dynamic)assert.notEqual(response?.headers()['x-hh-public-html'],'build-static-v1','cookie-bearing SSR must bypass guest snapshot');
   else assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1');
   const hero=page.locator('[data-my-coach-hero="mira"]');
   const poster=hero.locator('[data-coach-motion-context="hero"] img[fetchpriority="high"]');
   await poster.waitFor({state:'visible',timeout:15000});
   if(releasePoster){
    const rail=page.locator('[data-my-coach-rail] [data-persona="mira"] img').first();
    await rail.evaluate(img=>img.decode());
    const still=await poster.evaluate(img=>{
     const layer=getComputedStyle(img.parentElement,'::before');
     return {pending:!img.complete,image:layer.backgroundImage,content:layer.content,
      size:layer.backgroundSize,width:parseFloat(layer.width),height:parseFloat(layer.height)};
    });
    assert.ok(posterHeld&&still.pending,'fixture must hold the full poster');
    assert.match(still.image,/\/my-coach-motion\/mira-still\.webp/);
    assert.ok(still.content!=='none'&&still.size==='cover'&&still.width>0&&still.height>0,JSON.stringify(still));
    releasePoster();
   }
   await poster.evaluate(img=>img.decode());
   const visible=await poster.evaluate(img=>{
    const rect=img.getBoundingClientRect(),stage=img.closest('[data-my-coach-hero]');
    const x=Math.max(1,Math.min(innerWidth-1,rect.x+rect.width/2));
    const y=Math.max(1,Math.min(innerHeight-1,rect.y+rect.height/3));
    const hit=document.elementFromPoint(x,y);
    const ancestors=[];
    for(let el=img;el;el=el.parentElement){
     const css=getComputedStyle(el);
     ancestors.push(!el.hidden&&css.display!=='none'&&css.visibility==='visible'&&Number(css.opacity)>0);
    }
    return {src:img.getAttribute('src'),decoded:img.complete&&img.naturalWidth>0,
     inViewport:rect.width>0&&rect.height>0&&rect.right>0&&rect.bottom>0&&rect.x<innerWidth&&rect.y<innerHeight,
     ancestorsVisible:ancestors.every(Boolean),uncovered:!!(stage&&hit&&stage.contains(hit))};
   });
   assert.match(visible.src||'',/mira-natural-calm-v2\.webp$/);
   assert.ok(visible.decoded&&visible.inViewport&&visible.ancestorsVisible&&visible.uncovered,JSON.stringify({mode,...visible}));
   if(mode!=='no-js')assert.ok(missing>0,'the fixture must actually return 404 for route JS');
   await verifyGenieRailArtwork(page,browserName,mode);
   await page.screenshot({path:'artifacts/my-coach-css/'+browserName+'-'+mode+'-first-screen.png',animations:'disabled'});
   console.log(JSON.stringify({check:'public-hero-without-hydration',browser:browserName,mode,missing,documentLoads,...visible}));
  }finally{releasePoster?.();await context.close();}
 }
}
for(const browserType of browserEngines){
 const launchOptions={headless:true};
 if(browserType===chromium&&process.env.HH_CHROMIUM_EXECUTABLE_PATH)launchOptions.executablePath=process.env.HH_CHROMIUM_EXECUTABLE_PATH;
 const browser=await browserType.launch(launchOptions);
 try{
  if(critical){await verifyHeroWithoutHydration(browser,browserType.name());await verifyFirstHeroNetwork(browser,browserType.name());}
  // Test the initial Relax snapshot without JS and open Business with a real click.
  for(const dpr of [1,2,3])await verifyCourseArtworkDpr(browser,browserType.name(),dpr);
  for(const item of PUBLIC_DOCUMENTS){
   const context=await browser.newContext(mobile);
   try{
    const page=await context.newPage();
    await page.addInitScript(()=>{window.__hhSnapshotViolations=[];document.addEventListener('securitypolicyviolation',e=>{if(e.violatedDirective.startsWith('script-src'))window.__hhSnapshotViolations.push({directive:e.violatedDirective,blocked:e.blockedURI?.split('?')[0],source:e.sourceFile?.split('?')[0],line:e.lineNumber,column:e.columnNumber,sample:e.sample});});});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    const imageRequests=new Set();page.on('request',request=>{if(request.resourceType()==='image')imageRequests.add(request.url());});
    page.on('console',message=>{if(message.type()==='error'&&/content security policy|integrity|refused to execute|refused to load/i.test(message.text()))console.error('Browser security diagnostic:',message.text().replace(/\?[^\s"']+/g,'?[redacted]').slice(0,1200));});
    page.on('requestfailed',request=>{if(request.resourceType()==='script')console.error('Script load failure:',new URL(request.url()).pathname,request.failure()?.errorText);});
    const response=await page.goto(base+item.path,{waitUntil:'load'});
    assert.equal(response?.status(),200,item.path);
    assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1',item.path);
    await page.locator('['+item.marker+']').first().waitFor({state:'visible'});
    if(item.page==='my-coach'){
      if(critical){
        await compareCriticalOnlyDesign(browser,item,browserType.name());
        await compareCssDesign(browser,page,item,browserType.name());
        await verifyDirectoryMedia(page,item,browserType.name(),imageRequests);
      }
      await verifyDirectoryModeToggle(page,item,browserType.name());
    }
    const violations=await page.evaluate(()=>window.__hhSnapshotViolations);
    assert.deepEqual(violations,[],item.path+' CSP violations');
    assert.deepEqual(errors,[],item.path+' page errors');
    console.log(browserType.name()+': '+item.path);
   }finally{await context.close();}
  }
  if(critical&&browserType===chromium)await measureColdPair(browser);
 }finally{await browser.close();}
}
// Preserve all locale/browser evidence before enforcing the exact visual gate.
assert.deepEqual(visualFailures,[],'My Coach visual parity failed');
