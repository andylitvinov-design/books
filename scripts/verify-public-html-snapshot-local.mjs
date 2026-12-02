import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {PUBLIC_DOCUMENTS} from '../lib/public-html-snapshot-policy.mjs';
const base=process.env.HH_SNAPSHOT_SMOKE_URL || 'http://127.0.0.1:3399';
const critical=process.env.HH_VERIFY_CRITICAL_CSS==='true';
const get=(path,headers={})=>fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{accept:'text/html',...headers}});
for(const item of PUBLIC_DOCUMENTS){
 const first=await get(item.path), body=await first.text();
 assert.equal(first.status,200,item.path);
 assert.equal(first.headers.get('x-hh-public-html'),'build-static-v1',item.path);
 assert.ok(body.includes(item.marker)&&body.includes('<html lang="'+item.locale+'"'),item.path);
 const csp=first.headers.get('content-security-policy')||'';
 assert.match(csp,/'sha256-/);assert.match(csp,/'strict-dynamic'/);assert.doesNotMatch(csp,/'nonce-/);
 assert.equal(first.headers.has('set-cookie'),false);
 if(critical&&item.page==='my-coach'){
  const {parse}=await import('parse5');
  function* walk(n){yield n;for(const child of n.childNodes||[])yield* walk(child);}
  const nodes=[...walk(parse(body))];
  const attrs=n=>Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]));
  const css=nodes.filter(n=>n.tagName==='link'&&attrs(n).rel==='stylesheet');
  const inline=nodes.filter(n=>n.tagName==='style'&&'data-hh-critical-css' in attrs(n));
  assert.ok(css.length>0&&inline.length>0,item.path+' critical CSS absent');
  for(const n of css){const a=attrs(n);assert.equal(a.media,'print');assert.equal(a.fetchpriority,'low');assert.ok('data-hh-full-css' in a);}
  assert.ok(!nodes.some(n=>n.tagName==='link'&&attrs(n).rel==='preload'&&attrs(n).as==='style'&&css.some(s=>attrs(s).href===attrs(n).href)),item.path+' deferred stylesheet eagerly preloaded');
  const hero=nodes.find(n=>n.tagName==='img'&&attrs(n).fetchpriority==='high'&&attrs(n.parentNode||{})['data-coach-motion-context']==='hero');
  assert.ok(hero,item.path+' eager hero missing');
  const src=attrs(hero).src;
  assert.ok(nodes.some(n=>n.tagName==='link'&&attrs(n).rel==='preload'&&attrs(n).as==='image'&&attrs(n).href===src),item.path+' original hero preload missing');
  assert.match(first.headers.get('cache-control')||'',/public/);
  console.log(JSON.stringify({path:item.path,fullCss:css.length,blockingCss:0,inlineCssBytes:inline.reduce((sum,n)=>sum+Buffer.byteLength((n.childNodes||[]).map(c=>c.value||'').join('')),0),hero:src}));
 }
 const second=await get(item.path);
 assert.equal(await second.text(),body,'static bytes changed');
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
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 });
}
async function compareCssDesign(browser,page,item,browserName){
 // Same built renderer and assets. The explicit dynamic bypass is the
 // unoptimized visual reference, not an independent LIVE performance result.
 await page.waitForFunction(()=>document.querySelectorAll('link[data-hh-full-css]').length>0&&!document.querySelector('style[data-hh-critical-css]'),{},{timeout:15000});
 await settledImage(page,'['+item.marker+']');
 const context=await browser.newContext(mobile);
 try{
  const reference=await context.newPage();
  const response=await reference.goto(base+item.path+'?__hh_dynamic=1',{waitUntil:'load'});
  assert.equal(response?.status(),200);
  assert.notEqual(response?.headers()['x-hh-public-html'],'build-static-v1');
  await settledImage(reference,'['+item.marker+']');
  const prefix='artifacts/my-coach-css/'+browserName+'-'+item.locale;
  const before=await reference.screenshot({animations:'disabled'});
  const after=await page.screenshot({animations:'disabled'});
  await writeFile(prefix+'-before.png',before);
  await writeFile(prefix+'-after.png',after);
  const exact=before.equals(after);
  console.log(JSON.stringify({path:item.path,browser:browserName,controlledViewport:'390x844',animations:'disabled',reference:'same-build unoptimized dynamic renderer',exactPngBytes:exact}));
  assert.ok(exact,item.path+' controlled first-viewport screenshot differs in '+browserName);
 }finally{await context.close();}
}
for(const browserType of [chromium,webkit]){
 const browser=await browserType.launch({headless:true});
 try{
  for(const item of PUBLIC_DOCUMENTS){
   const context=await browser.newContext(mobile);
   try{
    const page=await context.newPage();
    await page.addInitScript(()=>{window.__hhSnapshotViolations=[];document.addEventListener('securitypolicyviolation',e=>{if(e.violatedDirective.startsWith('script-src'))window.__hhSnapshotViolations.push({directive:e.violatedDirective,blocked:e.blockedURI?.split('?')[0],source:e.sourceFile?.split('?')[0],line:e.lineNumber,column:e.columnNumber,sample:e.sample});});});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',message=>{if(message.type()==='error'&&/content security policy|integrity|refused to execute|refused to load/i.test(message.text()))console.error('Browser security diagnostic:',message.text().replace(/\?[^\s"']+/g,'?[redacted]').slice(0,1200));});
    page.on('requestfailed',request=>{if(request.resourceType()==='script')console.error('Script load failure:',new URL(request.url()).pathname,request.failure()?.errorText);});
    const response=await page.goto(base+item.path,{waitUntil:'load'});
    assert.equal(response?.status(),200,item.path);
    assert.equal(response?.headers()['x-hh-public-html'],'build-static-v1',item.path);
    await page.locator('['+item.marker+']').first().waitFor({state:'visible'});
    if(item.page==='my-coach'){
      if(critical)await compareCssDesign(browser,page,item,browserType.name());
      const toggle=page.locator('[data-my-coach-mode="ai"]').first();
      const prior=await toggle.getAttribute('aria-pressed');
      if(prior!=='true'){
        await toggle.click();
        await page.waitForFunction(()=>document.querySelector('[data-my-coach-mode="ai"]')?.getAttribute('aria-pressed')==='true');
      }else{
        const other=page.locator('[data-my-coach-mode="all"]').first();
        await other.click();
        await page.waitForFunction(()=>document.querySelector('[data-my-coach-mode="all"]')?.getAttribute('aria-pressed')==='true');
      }
    }
    const violations=await page.evaluate(()=>window.__hhSnapshotViolations);
    assert.deepEqual(violations,[],item.path+' CSP violations');
    assert.deepEqual(errors,[],item.path+' page errors');
    console.log(browserType.name()+': '+item.path);
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
