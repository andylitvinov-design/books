import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {request as httpRequest} from 'node:http';
import {request as httpsRequest} from 'node:https';
import {gunzipSync,brotliDecompressSync} from 'node:zlib';
import {PUBLIC_DOCUMENTS,SNAPSHOT_SOURCE,snapshotFileName} from '../lib/public-html-snapshot-policy.mjs';
import {DIRECTORY_MEDIA_MARGIN_PX} from '../lib/public-coach-directory-media.mjs';
import {MY_COACH_STATIC_ARTWORK} from '../lib/coaching/my-coach-static-artwork.mjs';
const base=process.env.HH_SNAPSHOT_SMOKE_URL || 'http://127.0.0.1:3399';
// The legacy CI flag enables the full CSS/media/visual audit, including
// the original-renderer CSS delivery candidate. Do not skip any browser gates.
const critical=process.env.HH_VERIFY_CRITICAL_CSS==='true';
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
  const inline=nodes.filter(n=>n.tagName==='style'&&'data-hh-critical-css' in attrs(n));
  assert.ok(css.length>0&&inline.length===0,item.path+' expected original renderer CSS without duplicate critical rules');
  assert.ok(!nodes.some(n=>'data-hh-full-css' in attrs(n)),item.path+' unexpected deferred CSS');
  const reference=await get(item.path+'?__hh_dynamic=1');
  assert.equal(reference.status,200,item.path+' renderer reference');
  assert.notEqual(reference.headers.get('x-hh-public-html'),'build-static-v1');
  const referenceBody=await reference.text();
  const cssSignature=source=>[...walk(parse(source))]
    .filter(n=>n.tagName==='link'&&attrs(n).rel==='stylesheet')
    .map(n=>{const a=attrs(n);delete a.nonce;return a;});
  assert.deepEqual(cssSignature(body),cssSignature(referenceBody),item.path+' original renderer stylesheet order changed');
  const blocking=css.filter(n=>!attrs(n).media||['screen','all'].includes(attrs(n).media)).length;
  assert.ok(blocking>0,item.path+' missing active renderer stylesheets');
  const hero=nodes.find(n=>n.tagName==='img'&&attrs(n).fetchpriority==='high'&&attrs(n.parentNode||{})['data-coach-motion-context']==='hero');
  assert.ok(hero,item.path+' eager hero missing');
  const src=attrs(hero).src;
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
  console.log(JSON.stringify({path:item.path,delivery:'renderer-original',fullCss:css.length,blockingCss:blocking,inlineCssBytes:inline.reduce((sum,n)=>sum+Buffer.byteLength((n.childNodes||[]).map(c=>c.value||'').join('')),0),hero:src}));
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
 await page.waitForFunction(()=>{
  const sheets=[...document.querySelectorAll('link[rel="stylesheet"]')].filter(l=>!l.disabled&&(!l.media||matchMedia(l.media).matches));
  return sheets.length>0&&sheets.every(l=>!!l.sheet)&&!document.querySelector('style[data-hh-critical-css],link[data-hh-full-css]');
 },{},{timeout:15000});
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
async function makeLegacyCssComparison(item){
 // This is an isolated local CI experiment, not a production delivery switch.
 // Recreate the retired CSS transform on the same renderer and signed assets,
 // without a second Next build, a public route, or intercepted browser requests.
 const origin=new URL(base);
 assert.equal(origin.protocol,'http:');
 assert.equal(origin.hostname,'127.0.0.1','never replace any remote snapshot');
 assert.equal(process.env.HH_PUBLIC_HTML_STATIC_PILOT,'true');
 const file=resolve('assets/public-html-snapshots',snapshotFileName(item));
 const original=await readFile(file);
 const current=JSON.parse(original.toString('utf8'));
 assert.equal(current.path,item.path);
 assert.ok(!/data-hh-(?:critical|full)-css/.test(current.html));
 const response=await get(item.path,{[SNAPSHOT_SOURCE]:'1'});
 assert.equal(response.status,200);
 assert.equal(response.headers.has('set-cookie'),false);
 assert.notEqual(response.headers.get('x-hh-public-html'),'build-static-v1');
 const csp=response.headers.get('content-security-policy')||'';
 const html=await response.text();
 const [{parse,serialize},{default:Beasties},{optimizePublicHomeCss,preservePublicMyCoachRendererCss},{securePublicSnapshot},{encodePublicSnapshot}]=await Promise.all([
  import('parse5'),import('beasties'),import('../lib/public-home-css-delivery.mjs'),
  import('../lib/public-html-snapshot-build.mjs'),import('../lib/public-html-snapshot-encoding.mjs')
 ]);
 const staticDir=resolve('.next/static');
 let budgetMiss=null;
 const legacyHtml=await optimizePublicHomeCss({html,csp,item,staticDir,parse,serialize,
  extract:async args=>(await import('../lib/public-home-css-delivery.mjs')).extractCriticalSheet({...args,Beasties}),
  onBudgetFallback:bytes=>{budgetMiss=bytes}
 });
 if(budgetMiss!==null){
  console.log(JSON.stringify({check:'legacy-css-comparison-unavailable',budgetMiss,reason:'retired compiler falls back to original renderer'}));
  return null;
 }
 assert.match(legacyHtml,/<style data-hh-critical-css/);
 const candidateHtml=preservePublicMyCoachRendererCss({html,item,parse});
 const [legacy,candidate]=await Promise.all([legacyHtml,candidateHtml].map(async source=>
  encodePublicSnapshot(await securePublicSnapshot({html:source,csp,item,staticDir}))
 ));
 assert.ok(!/data-hh-(?:critical|full)-css/.test(candidate.html));
 // Swap only this generated local fixture, atomically. Both arms keep the
 // exact same renderer input and real hashed CSP and compressed artifact.
 const install=async bytes=>{const tmp=file+'.comparison.tmp';await writeFile(tmp,bytes);await rename(tmp,file);};
 return {legacy,candidate,install,original};
}

async function measureColdPair(browser){
 // Diagnostic local performance only, never called LIVE PageSpeed/iPhone.
 // Use the same build and same HTTP transport, two fresh contexts per stage,
 // no additional production builds, external services, or paid previews.
 const records=[];
 const item=PUBLIC_DOCUMENTS.find(x=>x.path==='/en/my-coach');
 assert.ok(item);
 const comparison=await makeLegacyCssComparison(item);
 const stages=comparison?['before','legacy-inline','after']:['before','after'];
 try{
 for(let pass=1;pass<=2;pass++){
  for(const stage of (pass===1?stages:[...stages].reverse())){
   const fixture=comparison&&stage!=='before'?(stage==='legacy-inline'?comparison.legacy:comparison.candidate):null;
   if(fixture)await comparison.install(JSON.stringify(fixture));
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
      for(const e of list.getEntries())window.__hhCold.lcp.push({ms:e.startTime,renderTime:e.renderTime,loadTime:e.loadTime,url:e.url,tag:e.element?.tagName||null,size:e.size,criticalPresent:!!document.querySelector('style[data-hh-critical-css]')});
     }).observe({type:'largest-contentful-paint',buffered:true});
     new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(!e.hadRecentInput)window.__hhCold.cls+=e.value;
     }).observe({type:'layout-shift',buffered:true});
    });
    const response=await page.goto(base+'/en/my-coach'+(stage==='before'?'?__hh_dynamic=1':''),{waitUntil:'domcontentloaded',timeout:60000});
    assert.equal(response?.status(),200);
    assert.equal(response?.headers()['x-hh-public-html']==='build-static-v1',stage!=='before');
    const actualHtml=await response.text();
    if(fixture){
     assert.equal(actualHtml,fixture.html,'the browser must receive the actual selected signed local fixture');
     assert.equal(response.headers()['content-security-policy'],fixture.csp);
    }
    const documentBytes=Buffer.byteLength(actualHtml);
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
    await page.screenshot({path:'artifacts/my-coach-css/cold-'+pass+'-'+stage+'.png',animations:'disabled'});
    records.push({pass,stage,documentBytes,jsEncodedBytes,jsDecodedBytes,...m});
    console.log(JSON.stringify({check:'local-applied-slow4g',pass,stage,lcpMs:m.lcpMs,fcpMs:m.fcpMs,lcpRenderDelayMs:m.lcpRenderDelayMs,cls:m.cls,documentBytes,jsEncodedBytes,jsDecodedBytes,jsRequests:m.jsResources.length}));
   }finally{await context.close();}
  }
 }
 }finally{if(comparison)await comparison.install(comparison.original);}
 const mean=stage=>{
  const values=records.filter(r=>r.stage===stage).map(r=>r.lcpMs);
  return values.length===2?values.reduce((a,b)=>a+b,0)/values.length:null;
 };
 const beforeLcp=mean('legacy-inline'),afterLcp=mean('after');
 console.log(JSON.stringify({check:'local-cached-css-matched-comparison',legacyAvailable:!!comparison,beforeLcp,afterLcp,observedImprovementPct:beforeLcp&&afterLcp!==null?100*(1-afterLcp/beforeLcp):null}));
 await writeFile('artifacts/my-coach-css/local-cold-pairs.json',JSON.stringify({
  method:'LOCAL DIAGNOSTIC ONLY: same renderer input and build; dynamic reference, old signed critical-inline snapshot and new signed renderer-CSS snapshot, actual HTTP loopback without request interception, CDP 150 ms / 1.6 Mbit/s / 4x CPU, reduced motion; not official PSI or a real iPhone',
  legacyAvailable:!!comparison,legacyMeanLcpMs:beforeLcp,candidateMeanLcpMs:afterLcp,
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
 // Use the app's existing OS reduced-motion behavior in BOTH independent
 // contexts. This freezes the real approved poster without CSS overrides,
 // masking, changing the source image, or modifying production behavior.
 const options={...mobile,reducedMotion:'reduce'};
 const referenceContext=await browser.newContext(options);
 const candidateContext=await browser.newContext(options);
 try{
  const reference=await openVisualReference(referenceContext,item);
  const candidate=await candidateContext.newPage();
  const response=await candidate.goto(base+item.path,{waitUntil:'load'});
  assert.equal(response?.status(),200);
  assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1');
  await restored(candidate);
  await settledImage(candidate,'['+item.marker+']');
  for(const p of [reference,candidate]){
   assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
   await p.waitForFunction(()=>[...document.querySelectorAll('[data-coach-motion-context="hero"] video')].every(v=>v.paused));
  }
  const before=await reference.screenshot({animations:'disabled'});
  const after=await candidate.screenshot({animations:'disabled'});
  await writeFile(prefix+'-before.png',before);
  await writeFile(prefix+'-after.png',after);
  const diff=await pixelDiff(candidate,before,after);
  console.log(JSON.stringify({path:item.path,browser:browserName,controlledViewport:'390x844',mode:'native-reduced-motion',reference:'same-build unoptimized dynamic renderer',...diff}));
  // Preserve the unmodified settled captures and exact result above, then
  // require an exact standardized redraw and identical visible CSS on BOTH.
  // Raw compositor differences remain reported, not rounded or hidden.
  const redrawBefore=await standardizedRedraw(reference);
  const redrawAfter=await standardizedRedraw(candidate);
  await writeFile(prefix+'-redraw-before.png',redrawBefore);
  await writeFile(prefix+'-redraw-after.png',redrawAfter);
  const redraw=await pixelDiff(candidate,redrawBefore,redrawAfter);
  const styleBefore=await visibleStyleSignature(reference),styleAfter=await visibleStyleSignature(candidate);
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
 }finally{await referenceContext.close();await candidateContext.close();}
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
  // Keep the original 30-second handoff budget for BOTH actual user paths.
  // Passive visitors retain the decoded final opening frame; pilot return
  // and presence deliberately require a real coach selection.
  const handoffDeadline=Date.now()+30000;
  const handoffRemaining=()=>{const remaining=handoffDeadline-Date.now();assert.ok(remaining>0,'original 30-second handoff budget expired');return remaining;};
  phase='passive-opening-ended';
  resume();
  await page.waitForFunction(selector=>{
   const video=document.querySelector(selector);
   return video?.ended===true&&video.readyState>=2&&video.videoWidth>0&&video.getAttribute('data-presentation-visible')==='true';
  },'[data-coach-motion-context="hero"][data-coach-motion-media="mira"] video[data-presentation-layer="opening"]',{timeout:handoffRemaining()});
  const passive=await hero.evaluate(node=>{
   const video=node.querySelector('video[data-presentation-layer="opening"]');
   const style=getComputedStyle(video),rect=video.getBoundingClientRect();
   return {
    src:node.querySelector('img').getAttribute('src'),ready:node.getAttribute('data-coach-motion-ready'),
    sources:[...new Set(node.__hhPosterSources)],
    visibleLayers:[...node.querySelectorAll('video')].filter(v=>v.getAttribute('data-presentation-visible')==='true').map(v=>v.getAttribute('data-presentation-layer')),
    hiddenSources:[...node.querySelectorAll('video')].filter(v=>v.getAttribute('data-presentation-layer')!=='opening').map(v=>v.getAttribute('src')).filter(Boolean),
    frame:{display:style.display,visibility:style.visibility,opacity:style.opacity,width:rect.width,height:rect.height,
     inViewport:rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth}
   };
  });
  assert.equal(passive.src,original.replace('.mp4','.webp'));
  assert.deepEqual(passive.sources,[original.replace('.mp4','.webp')]);
  assert.deepEqual(passive.visibleLayers,['opening']);
  assert.equal(passive.ready,'true');
  assert.notEqual(passive.frame.display,'none');
  assert.equal(passive.frame.visibility,'visible');
  assert.equal(Number(passive.frame.opacity),1);
  assert.ok(passive.frame.width>0&&passive.frame.height>0&&passive.frame.inViewport,'retained frame must really be visible');
  assert.deepEqual(passive.hiddenSources,[],'passive visit must not activate pilot layers');
  assert.ok(!requests.has(anchor),'hidden HD anchor requested after passive opening');
  assert.ok(![...requests].some(path=>/\/mir-0[12]-reaction-v4\.mp4$/.test(path)),'pilot requested without coach selection');
  console.log(JSON.stringify({check:'public-hero-passive-ending-poster',browser:browserName,...passive,hdAnchorRequested:false,pilotRequested:false}));

  phase='trusted-mira-selection';
  const miraChoice=page.locator('[data-my-coach-rail] button:has([data-persona="mira"])');
  assert.equal(await miraChoice.count(),1,'one real Mira choice');
  await miraChoice.click({timeout:handoffRemaining()});
  // A rail click can scroll the portrait out of view. Restore the actual
  // viewport; do not force playback or bypass the existing pilot guard.
  await page.evaluate(()=>scrollTo({top:0,left:0,behavior:'instant'}));
  await hero.scrollIntoViewIfNeeded({timeout:handoffRemaining()});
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
 // Directory filters and the four approved V4 landing directions are independent.
 const directions=await page.locator('[data-my-coach-landing-mode]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-my-coach-landing-mode')));
 assert.deepEqual(directions,['all','relax','business','pro']);
 const activeDirection=page.locator('[data-my-coach-landing-mode][aria-pressed="true"]');
 assert.equal(await activeDirection.count(),1);
 const direction=await activeDirection.getAttribute('data-my-coach-landing-mode');
 assert.equal(direction,'all','fresh V4 landing must start with all directions');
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
 const img=page.locator('[data-my-coach-rail] [data-persona="genie"] img').first();
 await img.waitFor({state:'visible',timeout:15000});
 await img.evaluate(el=>el.decode());
 const image=await img.evaluate(el=>({src:el.currentSrc,fallback:el.getAttribute('src'),srcSet:el.getAttribute('srcset'),sizes:el.getAttribute('sizes'),decoded:el.complete&&el.naturalWidth>0,cssWidth:el.getBoundingClientRect().width,encodedBytes:performance.getEntriesByName(el.currentSrc,'resource').at(-1)?.encodedBodySize??null}));
 assert.ok(image.decoded&&image.cssWidth>0,'Genie rail must remain visible');
 const {genie256,genie512}=MY_COACH_STATIC_ARTWORK;
 for(const src of [genie256,genie512])assert.match(src,/^\/images\/holistic-house\/static-card-media\/pixel-exact-[a-f0-9]{64}\.webp$/);
 assert.equal(image.fallback,genie256);
 assert.equal(image.srcSet,genie256+' 256w, '+genie512+' 512w');
 assert.equal(image.sizes,'(max-width: 540px) 80px, 140px');
 assert.ok([genie256,genie512].includes(new URL(image.src).pathname),'Genie must select a verified content-addressed rail image');
 console.log(JSON.stringify({check:'public-genie-rail-responsive-artwork',browser:browserName,mode,...image}));
}
// Real no-JS selection in both Chromium and WebKit. Low density uses
// smaller prebuilt artwork; high density keeps the exact original image.
async function verifyFeaturedCourseArtwork(page,browserName,dpr){
 for(const [id,source,hash] of [
  ['bright-mind-coaching','course-focus-mountain-boy.webp','e04bca8a7b75698d'],
  ['express-relax','reiki-approved-sunrise-v3.webp','9def1577e6b786de'],
 ]){
  const img=page.locator('[data-my-coach-featured-course="'+id+'"] img').first();
  await img.scrollIntoViewIfNeeded();
  await img.evaluate(el=>el.decode());
  const info=await img.evaluate(el=>({src:el.getAttribute('src'),chosen:new URL(el.currentSrc).pathname,decoded:el.complete&&el.naturalWidth>0,cssWidth:el.getBoundingClientRect().width,cssHeight:el.getBoundingClientRect().height,dpr:devicePixelRatio,encodedBytes:performance.getEntriesByName(el.currentSrc,'resource').at(-1)?.encodedBodySize??null}));
  assert.equal(info.src,'/images/holistic-house/'+source);
  assert.equal(info.dpr,dpr);
  assert.ok(info.decoded&&info.cssWidth>0&&info.cssHeight>0);
  if(dpr<=2)assert.equal(info.chosen,'/images/holistic-house/static-card-media/'+hash+'-w'+(dpr===1?384:640)+'.webp');
  else assert.equal(info.chosen,info.src);
  console.log(JSON.stringify({check:'public-responsive-course-artwork',browser:browserName,id,...info}));
 }
 // Basic Coaching owns the approved Reiki Week image. Its exact-pixel output
 // has one immutable source at every DPR; Express Relax above keeps its own
 // independently pinned 384/640/original responsive artwork.
 const id='basic-coaching',source=MY_COACH_STATIC_ARTWORK.reikiWeek;
 assert.match(source,/^\/images\/holistic-house\/static-card-media\/pixel-exact-[a-f0-9]{64}\.webp$/);
 const img=page.locator('[data-my-coach-featured-course="'+id+'"] img').first();
 await img.scrollIntoViewIfNeeded();
 await img.evaluate(el=>el.decode());
 const info=await img.evaluate(el=>({src:el.getAttribute('src'),srcSet:el.getAttribute('srcset'),chosen:new URL(el.currentSrc).pathname,decoded:el.complete&&el.naturalWidth>0,cssWidth:el.getBoundingClientRect().width,cssHeight:el.getBoundingClientRect().height,dpr:devicePixelRatio,encodedBytes:performance.getEntriesByName(el.currentSrc,'resource').at(-1)?.encodedBodySize??null}));
 assert.equal(info.src,source);
 assert.equal(info.srcSet,null);
 assert.equal(info.chosen,source);
 assert.equal(info.dpr,dpr);
 assert.ok(info.decoded&&info.cssWidth>0&&info.cssHeight>0);
 console.log(JSON.stringify({check:'public-pixel-exact-course-artwork',browser:browserName,id,...info}));
}
async function verifyCourseArtworkDpr(browser,browserName,dpr){
 const context=await browser.newContext({...mobile,deviceScaleFactor:dpr,javaScriptEnabled:false,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
  const page=await context.newPage();
  const response=await page.goto(base+'/en/my-coach',{waitUntil:'domcontentloaded',timeout:30000});
  assert.equal(response?.status(),200);
  assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1');
  await verifyFeaturedCourseArtwork(page,browserName,dpr);
 }finally{await context.close();}
}
async function verifyHeroWithoutHydration(browser,browserName){
 for(const mode of ['no-js','blocked-chunks']){
  const context=await browser.newContext({...mobile,reducedMotion:'reduce',serviceWorkers:'block',javaScriptEnabled:mode!=='no-js'});
  try{
   const page=await context.newPage();
   let blocked=0;
   if(mode==='blocked-chunks'){
    // Playwright routing disables the browser HTTP cache. Chromium may add
    // Cache-Control: no-cache, which correctly bypasses the public snapshot.
    // Fetch the actual anonymous snapshot via the same raw HTTP helper used
    // above, then relay its unmodified bytes and CSP to the browser. Do not
    // fabricate the snapshot marker or weaken the production cache policy.
    await page.route(base+'/en/my-coach',async route=>{
     assert.ok(route.request().isNavigationRequest(),'expected document navigation');
     const raw=await rawDocument('/en/my-coach','identity');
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
    await page.route('**/_next/static/**',route=>{
     if(route.request().resourceType()==='script'||/\.js(?:\?|$)/.test(route.request().url())){
      blocked++;return route.abort();
     }
     return route.continue();
    });
   }
   const response=await page.goto(base+'/en/my-coach',{waitUntil:'domcontentloaded',timeout:30000});
   assert.equal(response?.status(),200);
   assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1');
   const hero=page.locator('[data-my-coach-hero="mira"]');
   const poster=hero.locator('[data-coach-motion-context="hero"] img[fetchpriority="high"]');
   await poster.waitFor({state:'visible',timeout:15000});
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
   if(mode==='blocked-chunks')assert.ok(blocked>0,'the failure fixture must actually block JS');
   await verifyGenieRailArtwork(page,browserName,mode);
   await page.screenshot({path:'artifacts/my-coach-css/'+browserName+'-'+mode+'-first-screen.png',animations:'disabled'});
   console.log(JSON.stringify({check:'public-hero-without-hydration',browser:browserName,mode,blocked,...visible}));
  }finally{await context.close();}
 }
}
for(const browserType of [chromium,webkit]){
 const browser=await browserType.launch({headless:true});
 try{
  if(critical){await verifyHeroWithoutHydration(browser,browserType.name());await verifyFirstHeroNetwork(browser,browserType.name());}
  // Course artwork is a separate contract from critical CSS. Always run
  // the no-JS responsive selection checks on the real snapshot builds.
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
