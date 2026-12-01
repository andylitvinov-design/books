import assert from 'node:assert/strict';
import {PUBLIC_DOCUMENTS} from '../lib/public-html-snapshot-policy.mjs';
const base=process.env.HH_SNAPSHOT_SMOKE_URL || 'http://127.0.0.1:3399';
const get=(path,headers={})=>fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(20000),headers:{accept:'text/html',...headers}});
for(const item of PUBLIC_DOCUMENTS){
 const first=await get(item.path), body=await first.text();
 assert.equal(first.status,200,item.path);
 assert.equal(first.headers.get('x-hh-public-html'),'build-static-v1',item.path);
 assert.ok(body.includes(item.marker)&&body.includes('<html lang="'+item.locale+'"'),item.path);
 const csp=first.headers.get('content-security-policy')||'';
 assert.match(csp,/'sha256-/);assert.match(csp,/'strict-dynamic'/);assert.doesNotMatch(csp,/'nonce-/);
 assert.equal(first.headers.has('set-cookie'),false);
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
for(const browserType of [chromium,webkit]){
 const browser=await browserType.launch({headless:true});
 try{
  for(const item of PUBLIC_DOCUMENTS){
   const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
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
