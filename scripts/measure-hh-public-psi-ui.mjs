// Diagnostic only: official, unauthenticated public PageSpeed UI, plus a
// separate live browser network observation (never a substitute for PSI).
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const TARGET='https://holistichouse.vercel.app/en/my-coach';
const ORIGIN=new URL(TARGET).origin;
const REPORT_PATH=/^\/analysis\/https-holistichouse-vercel-app-en-my-coach\/[a-zA-Z0-9_-]+\/?$/;
const normalize=s=>s.replace(/[\u00a0\u202f]/g,' ').trim();
const safeUrl=s=>{try{const u=new URL(s);return u.origin===ORIGIN?u.pathname:u.origin}catch{return ''}};
const single=values=>{const v=[...new Set(values.filter(Number.isFinite))];return v.length===1?v[0]:null};
function metricsFromText(text){
  const body=normalize(text);
  const pos=body.indexOf('Diagnose performance issues');
  const lab=pos>=0?body.slice(pos):body;
  const duration=label=>single([...lab.matchAll(new RegExp(label+'\\s*[:\\n ]*([0-9]+(?:\\.[0-9]+)?)\\s*(ms|s)\\b','gi'))].map(m=>Number(m[1])*(m[2].toLowerCase()==='s'?1000:1)));
  const performance=single([...lab.matchAll(/(?:^|\n)\s*(\d{1,3})\s*\n\s*Performance\s*(?=\n|$)/g)].map(m=>Number(m[1])).filter(n=>n<=100));
  const cls=single([...lab.matchAll(/Cumulative Layout Shift\s*[:\n ]*([0-9]+(?:\.[0-9]+)?)(?=\s|$)/gi)].map(m=>Number(m[1])));
  return {performance,lcpMs:duration('Largest Contentful Paint'),fcpMs:duration('First Contentful Paint'),tbtMs:duration('Total Blocking Time'),speedIndexMs:duration('Speed Index'),cls};
}
async function reportTexts(p){
  const parts=[];
  for(const f of p.frames()){
    try{const t=await f.locator('body').innerText({timeout:2500});if(t)parts.push(t)}catch{}
  }
  return parts.join('\n');
}
function reportTime(text){
  const line=normalize(text).match(/Report from\s+([A-Za-z]{3,9}\s+\d{1,2},\s+\d{4},\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM))/i)?.[1];
  if(!line)return {displayedReportTime:null,fetchTime:null};
  const parsed=Date.parse(line+' UTC');
  return {displayedReportTime:line,fetchTime:Number.isFinite(parsed)?new Date(parsed).toISOString():null};
}
async function onePsi(browser,output,run){
  const context=await browser.newContext({locale:'en-US',timezoneId:'UTC',viewport:{width:1440,height:1080}});
  const p=await context.newPage();
  const started=Date.now();
  let text='';
  try{
    await p.goto('https://pagespeed.web.dev/',{waitUntil:'domcontentloaded',timeout:25000});
    const notice=p.getByText('Ok, Got it.',{exact:true}).first();
    if(await notice.isVisible().catch(()=>false))await notice.click({timeout:2000}).catch(()=>{});
    await p.getByRole('textbox').first().fill(TARGET,{timeout:15000});
    await p.getByRole('button',{name:'Analyze',exact:true}).first().click({timeout:15000});
    // Observe the ordinary public UI; no private RPC, login, challenge or quota bypass.
    await p.waitForURL(u=>u.origin==='https://pagespeed.web.dev'&&REPORT_PATH.test(u.pathname),{timeout:120000});
    const mobile=p.getByText('Mobile',{exact:true}).first();
    if(new URL(p.url()).searchParams.get('form_factor')!=='mobile'&&await mobile.isVisible().catch(()=>false)){
      await mobile.click({timeout:3000}).catch(()=>{});
    }
    const deadline=Date.now()+60000;
    let metrics;
    do{
      text=await reportTexts(p);
      metrics=metricsFromText(text);
      if(Number.isFinite(metrics.lcpMs)&&Number.isFinite(metrics.performance))break;
      await p.waitForTimeout(1200);
    }while(Date.now()<deadline);
    for(const label of ['LCP breakdown','LCP request discovery']){
      const item=p.getByText(label,{exact:true}).first();
      if(await item.isVisible().catch(()=>false))await item.click({timeout:1500}).catch(()=>{});
    }
    text=await reportTexts(p);
    const url=new URL(p.url()),time=reportTime(text);
    const values=await p.locator('input').evaluateAll(inputs=>inputs.map(i=>i.value)).catch(()=>[]);
    const targetVisible=values.includes(TARGET)||text.includes(TARGET);
    const mobileVerified=url.searchParams.get('form_factor')==='mobile';
    const fresh=Boolean(time.fetchTime&&Date.parse(time.fetchTime)>=started-90000&&Date.parse(time.fetchTime)<=Date.now()+60000);
    const result={run,source:'official-public-psi-ui',reportUrl:url.href,requestedUrl:targetVisible&&REPORT_PATH.test(url.pathname)?TARGET:null,
      finalUrl:null,formFactor:mobileVerified?'mobile':null,...time,...metrics,fresh,
      reportVerified:targetVisible&&mobileVerified&&fresh&&REPORT_PATH.test(url.pathname)&&Number.isFinite(metrics.performance)&&Number.isFinite(metrics.lcpMs)};
    writeFileSync(join(output,'psi-ui-'+run+'.txt'),text.slice(0,200000));
    await p.screenshot({path:join(output,'psi-ui-'+run+'.png'),fullPage:true,timeout:12000}).catch(()=>{});
    writeFileSync(join(output,'psi-ui-'+run+'.json'),JSON.stringify(result,null,2));
    return result;
  }catch(e){
    text=await reportTexts(p).catch(()=>text);
    writeFileSync(join(output,'psi-ui-'+run+'.txt'),text.slice(0,200000));
    await p.screenshot({path:join(output,'psi-ui-'+run+'.png'),timeout:8000}).catch(()=>{});
    return {run,source:'official-public-psi-ui',reportVerified:false,error:String(e?.message||e).slice(0,1200)};
  }finally{await context.close()}
}
async function observeLivePage(browser,output){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const p=await context.newPage();
  const cdp=await context.newCDPSession(p);
  const requests=new Map();
  try{
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
    cdp.on('Network.requestWillBeSent',e=>{
      if(requests.size>=350)return;
      requests.set(e.requestId,{url:safeUrl(e.request.url),type:e.type||null,priority:e.request.initialPriority||null,start:e.timestamp});
    });
    cdp.on('Network.responseReceived',e=>{const x=requests.get(e.requestId);if(x){x.status=e.response.status;x.mimeType=e.response.mimeType;x.fromDiskCache=e.response.fromDiskCache;}});
    cdp.on('Network.loadingFinished',e=>{const x=requests.get(e.requestId);if(x){x.end=e.timestamp;x.encodedDataLength=e.encodedDataLength;}});
    await p.addInitScript(()=>{
      const lcp=[];window.__hhAuditLcp=lcp;
      try{new PerformanceObserver(list=>{for(const e of list.getEntries())lcp.push({startTime:e.startTime,renderTime:e.renderTime,loadTime:e.loadTime,size:e.size,url:e.url,tag:e.element?.tagName||null,id:e.element?.id||null});}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    });
    const start=Date.now();
    await p.goto(ORIGIN+'/',{waitUntil:'commit',timeout:30000});
    await p.waitForTimeout(8000);
    const observation=await p.evaluate(()=>({
      page:location.href,
      lcp:window.__hhAuditLcp||[],
      navigation:performance.getEntriesByType('navigation').map(e=>({responseStart:e.responseStart,redirectStart:e.redirectStart,redirectEnd:e.redirectEnd,domContentLoadedEventEnd:e.domContentLoadedEventEnd,loadEventEnd:e.loadEventEnd})),
      paint:performance.getEntriesByType('paint').map(e=>({name:e.name,startTime:e.startTime})),
      resources:performance.getEntriesByType('resource').slice(0,300).map(e=>({name:e.name,initiatorType:e.initiatorType,startTime:e.startTime,responseEnd:e.responseEnd,transferSize:e.transferSize})),
      visibleHero:[...document.querySelectorAll('img')].filter(i=>{const r=i.getBoundingClientRect();return r.width>80&&r.height>80&&r.bottom>0&&r.top<innerHeight}).slice(0,12).map(i=>({src:i.currentSrc||i.src,complete:i.complete,naturalWidth:i.naturalWidth,fetchPriority:i.fetchPriority}))
    }));
    for(const r of observation.resources)r.name=safeUrl(r.name);
    for(const r of observation.lcp)if(r.url)r.url=safeUrl(r.url);
    for(const r of observation.visibleHero)r.src=safeUrl(r.src);
    const result={kind:'live-chromium-network-diagnostic-not-psi-or-iphone',profile:{viewport:'390x844',latencyMs:150,downloadBytesPerSec:200000,uploadBytesPerSec:93750},observedMs:Date.now()-start,...observation,network:[...requests.values()]};
    writeFileSync(join(output,'browser-network.json'),JSON.stringify(result,null,2));
    await p.screenshot({path:join(output,'browser-first-screen.png'),timeout:8000}).catch(()=>{});
    console.log('HH_LIVE_BROWSER',JSON.stringify({kind:result.kind,lcp:result.lcp,paint:result.paint,navigation:result.navigation,visibleHero:result.visibleHero,mediaRequests:result.network.filter(r=>/\.mp4$|mira.*\.webp$/.test(r.url)).slice(0,12)}));
    return {observed:true,lcp:result.lcp,paint:result.paint};
  }catch(e){return {observed:false,error:String(e?.message||e).slice(0,1200)}}
  finally{await context.close()}
}
export async function measurePublicPsiUi(output){
  if(!process.env.HH_PSI_PLAYWRIGHT)throw Error('Explicit pinned Playwright module is required');
  const {chromium}=await import(pathToFileURL(process.env.HH_PSI_PLAYWRIGHT).href);
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  try{
    const network=await observeLivePage(browser,output);
    const psi=[];
    for(let run=1;run<=2;run++){
      const r=await onePsi(browser,output,run);
      psi.push(r);
      console.log('HH_LIVE_PSI_UI',JSON.stringify(r));
      if(!r.reportVerified)break;
    }
    return {psi,network};
  }finally{await browser.close()}
}


// Controlled live A/B only: all three arms use the same real document,
// untouched CSS, scripts, images, CSP and signed bytes. Resource holds are
// an instrument, NOT proposed production script/CSS interception logic.
// A fresh context and route handling are used in all arms equally.
const CRITICAL_POSTERS=new Set([
  '/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp',
  '/images/holistic-house/my-coach-motion/mira-still.webp'
]);
async function resourceOrderArm(browser,output,mode,run){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'en-US'});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  const started=Date.now();
  const pathOf=value=>{try{const u=new URL(value);return u.origin===ORIGIN?u.pathname:null}catch{return null}};
  let release,releaseReason=null,releaseMs=null,timer;
  const gate=new Promise(resolve=>{release=resolve});
  const releaseGate=reason=>{
    if(releaseReason!==null)return;
    releaseReason=reason;releaseMs=Date.now()-started;clearTimeout(timer);release();
  };
  const completed=new Set(),held=[];
  let pageErrors=0;
  const failures=[];
  page.on('pageerror',()=>{pageErrors++});
  page.on('requestfailed',r=>{const p=pathOf(r.url());if(p&&failures.length<30)failures.push({path:p,type:r.resourceType(),error:r.failure()?.errorText||null})});
  page.on('requestfinished',r=>{
    const path=pathOf(r.url());
    if(CRITICAL_POSTERS.has(path)){
      completed.add(path);
      if(completed.size===CRITICAL_POSTERS.size)releaseGate('both-original-posters-received');
    }
  });
  try{
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
    await context.route('**/*',async route=>{
      const r=route.request(),path=pathOf(r.url()),type=r.resourceType();
      if(path&&!CRITICAL_POSTERS.has(path)&&mode!=='baseline'){
        const otherImage=type==='image'&&path.startsWith('/images/');
        const fullCss=type==='stylesheet'&&path.startsWith('/_next/static/')&&path.endsWith('.css');
        const appScript=type==='script'&&path.startsWith('/_next/static/chunks/')&&path.endsWith('.js');
        if(otherImage||fullCss||(mode==='hero-first'&&appScript)){
          if(releaseReason===null)held.push({path,type,heldMs:Date.now()-started});
          await gate;
        }
      }
      try{await route.continue()}catch{}
    });
    await page.addInitScript(()=>{
      window.__hhOrder={lcp:[],poster:null};
      try{
        new PerformanceObserver(list=>{
          for(const e of list.getEntries())window.__hhOrder.lcp.push({startTime:e.startTime,renderTime:e.renderTime,loadTime:e.loadTime,size:e.size,url:e.url,tag:e.element?.tagName||null});
        }).observe({type:'largest-contentful-paint',buffered:true});
      }catch{}
      let watched=false;
      const inspect=()=>{
        const img=document.querySelector('[data-coach-motion-context="hero"] img');
        if(!img||watched||!img.getAttribute('src')?.endsWith('/mira-natural-calm-v2.webp'))return;
        watched=true;
        const complete=()=>{
          if(!img.complete||img.naturalWidth<=0)return;
          const loadedAt=performance.now();
          // Capture the already decoded/loaded image's paint opportunity
          // without replacing the image, hiding content or mutating styles.
          requestAnimationFrame(()=>requestAnimationFrame(()=>{
            const rect=img.getBoundingClientRect(),style=getComputedStyle(img);
            window.__hhOrder.poster={loadedAt,paintOpportunityAt:performance.now(),naturalWidth:img.naturalWidth,width:rect.width,height:rect.height,display:style.display,visibility:style.visibility,opacity:style.opacity};
          }));
        };
        if(img.complete)complete();
        else img.addEventListener('load',complete,{once:true});
      };
      new MutationObserver(inspect).observe(document,{subtree:true,childList:true});
      document.addEventListener('DOMContentLoaded',inspect,{once:true});
    });
    timer=setTimeout(()=>releaseGate('bounded-3500ms-diagnostic-timeout'),3500);
    if(mode==='baseline')releaseGate('unchanged-no-hold');
    const response=await page.goto(ORIGIN+'/',{waitUntil:'commit',timeout:30000});
    await page.waitForTimeout(10000);
    const result=await page.evaluate(()=>({
      page:location.href,criticalInline:document.querySelectorAll('style[data-hh-critical-css]').length,
      fullCss:document.querySelectorAll('link[data-hh-full-css]').length,
      heading:!!document.querySelector('#my-coach-heading'),
      cta:!!document.querySelector('[data-my-coach-hero-start]'),
      hero:!!document.querySelector('[data-coach-motion-context="hero"] img'),
      paint:performance.getEntriesByType('paint').map(e=>({name:e.name,startTime:e.startTime})),
      navigation:performance.getEntriesByType('navigation').map(e=>({responseStart:e.responseStart,domContentLoadedEventEnd:e.domContentLoadedEventEnd,loadEventEnd:e.loadEventEnd})),
      lcp:window.__hhOrder?.lcp||[],poster:window.__hhOrder?.poster||null,
      resources:performance.getEntriesByType('resource').slice(0,400).map(e=>({name:e.name,initiatorType:e.initiatorType,startTime:e.startTime,responseEnd:e.responseEnd,transferSize:e.transferSize})),
    }));
    for(const r of result.resources)r.name=safeUrl(r.name);
    for(const r of result.lcp)if(r.url)r.url=safeUrl(r.url);
    const full={mode,run,source:'live-browser-controlled-request-order-not-psi',status:response?.status()??null,releaseReason,releaseMs,held,completed:[...completed],pageErrors,failures,...result};
    writeFileSync(join(output,'order-'+run+'-'+mode+'.json'),JSON.stringify(full,null,2));
    await page.screenshot({path:join(output,'order-'+run+'-'+mode+'.png'),timeout:8000}).catch(()=>{});
    const opening=result.resources.find(r=>r.name.endsWith('/mira-natural-calm-v2.webp'));
    const fallback=result.resources.find(r=>r.name.endsWith('/mira-still.webp'));
    const compact={mode,run,status:full.status,page:full.page,releaseReason,releaseMs,heldCount:held.length,criticalInline:result.criticalInline,fullCss:result.fullCss,heading:result.heading,cta:result.cta,hero:result.hero,pageErrors,failures:failures.length,paint:result.paint,poster:result.poster,lcp:result.lcp,openingEndMs:opening?.responseEnd??null,fallbackEndMs:fallback?.responseEnd??null,loadEndMs:result.navigation[0]?.loadEventEnd??null};
    console.log('HH_LIVE_RESOURCE_ORDER',JSON.stringify(compact));
    return compact;
  }catch(e){
    const result={mode,run,source:'live-browser-controlled-request-order-not-psi',error:String(e?.message||e).slice(0,1200),releaseReason,releaseMs,heldCount:held.length};
    console.log('HH_LIVE_RESOURCE_ORDER',JSON.stringify(result));return result;
  }finally{releaseGate('cleanup');clearTimeout(timer);await context.close()}
}
export async function measureLiveResourceOrder(output){
  if(!process.env.HH_PSI_PLAYWRIGHT)throw Error('Explicit pinned Playwright module is required');
  const {chromium}=await import(pathToFileURL(process.env.HH_PSI_PLAYWRIGHT).href);
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  const runs=[];
  try{
    const modes=['baseline','css-images','hero-first','hero-first','css-images','baseline'];
    for(let i=0;i<modes.length;i++)runs.push(await resourceOrderArm(browser,output,modes[i],i+1));
    // Do not convert this experiment into a pass/fail PSI or release gate.
    const summary={source:'live-browser-diagnostic-only',runs};
    writeFileSync(join(output,'resource-order-summary.json'),JSON.stringify(summary,null,2));
    console.log('HH_LIVE_RESOURCE_ORDER_SUMMARY',JSON.stringify(summary));
    return summary;
  }finally{await browser.close()}
}


// Correct the previous routing diagnostic: Playwright route disables the
// HTTP cache and can change document admission. Observe real network requests,
// with NO interception, NO manual cache-bypass headers, NO changed bytes.
// Only the existing explicit public query selects the dynamic reference.
export async function measureLiveDocumentPair(output){
  if(!process.env.HH_PSI_PLAYWRIGHT)throw Error('Explicit pinned Playwright module is required');
  const {chromium}=await import(pathToFileURL(process.env.HH_PSI_PLAYWRIGHT).href);
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  const runs=[];
  try{
    for(const [i,mode] of ['snapshot','dynamic','dynamic','snapshot'].entries()){
      const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block',locale:'en-US'});
      try{
        const page=await context.newPage();
        const cdp=await context.newCDPSession(page);
        const requests=new Map();
        let pageErrors=0;
        page.on('pageerror',()=>{pageErrors++});
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});
        cdp.on('Network.requestWillBeSent',e=>{
          if(requests.size>=350)return;
          requests.set(e.requestId,{url:safeUrl(e.request.url),type:e.type||null,priority:e.request.initialPriority||null,start:e.timestamp});
        });
        cdp.on('Network.responseReceived',e=>{const x=requests.get(e.requestId);if(x){x.status=e.response.status;x.mimeType=e.response.mimeType;x.fromDiskCache=e.response.fromDiskCache}});
        cdp.on('Network.loadingFinished',e=>{const x=requests.get(e.requestId);if(x){x.end=e.timestamp;x.encodedDataLength=e.encodedDataLength}});
        await page.addInitScript(()=>{
          window.__hhPair={lcp:[],cls:0,poster:null};
          try{
            new PerformanceObserver(list=>{for(const e of list.getEntries())window.__hhPair.lcp.push({ms:e.startTime,renderTime:e.renderTime,loadTime:e.loadTime,size:e.size,url:e.url,tag:e.element?.tagName||null,criticalPresent:!!document.querySelector('style[data-hh-critical-css]')})}).observe({type:'largest-contentful-paint',buffered:true});
            new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)window.__hhPair.cls+=e.value}).observe({type:'layout-shift',buffered:true});
          }catch{}
          let watched=false;
          function observe(){
            const img=document.querySelector('[data-coach-motion-context="hero"] img');
            if(!img||watched)return;
            watched=true;
            const done=()=>{
              if(!img.complete||!img.naturalWidth)return;
              const loadedAt=performance.now();
              requestAnimationFrame(()=>requestAnimationFrame(()=>{
                const r=img.getBoundingClientRect(),s=getComputedStyle(img);
                window.__hhPair.poster={loadedAt,paintOpportunityAt:performance.now(),src:img.currentSrc||img.src,width:r.width,height:r.height,visible:r.width>0&&r.height>0&&s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>0};
              }));
            };
            if(img.complete)done();else img.addEventListener('load',done,{once:true});
          }
          new MutationObserver(observe).observe(document,{childList:true,subtree:true});
          document.addEventListener('DOMContentLoaded',observe,{once:true});
        });
        const url=TARGET+(mode==='dynamic'?'?__hh_dynamic=1':'');
        const response=await page.goto(url,{waitUntil:'commit',timeout:45000});
        const headers=response?.headers()||{};
        const requestHeaders=response?.request().headers()||{};
        const isSnapshot=headers['x-hh-public-html']==='build-static-v1';
        const pathVerified=response?.status()===200&&isSnapshot===(mode==='snapshot');
        // Document source markers, not secrets, prove which delivery was used.
        const html=await response.text();
        const documentMarkers={criticalInline:(html.match(/<style\b[^>]*\bdata-hh-critical-css(?:[\s=>])/g)||[]).length,fullCss:(html.match(/<link\b[^>]*\bdata-hh-full-css(?:[\s=>])/g)||[]).length};
        await page.waitForFunction(()=>performance.now()>=10000,undefined,{timeout:60000});
        const m=await page.evaluate(()=>({
          ...window.__hhPair,
          paint:performance.getEntriesByType('paint').map(e=>({name:e.name,startTime:e.startTime})),
          navigation:performance.getEntriesByType('navigation').map(e=>({responseStart:e.responseStart,domContentLoadedEventEnd:e.domContentLoadedEventEnd,loadEventEnd:e.loadEventEnd,encodedBodySize:e.encodedBodySize,decodedBodySize:e.decodedBodySize})),
          resources:performance.getEntriesByType('resource').slice(0,400).map(e=>({name:e.name,initiatorType:e.initiatorType,startTime:e.startTime,responseEnd:e.responseEnd,transferSize:e.transferSize})),
          heading:!!document.querySelector('#my-coach-heading'),cta:!!document.querySelector('[data-my-coach-hero-start]'),
          hero:!!document.querySelector('[data-coach-motion-context="hero"] img'),
          remainingCritical:document.querySelectorAll('style[data-hh-critical-css]').length,
          activeFullCss:[...document.querySelectorAll('link[data-hh-full-css]')].filter(l=>l.media!=='print').length
        }));
        for(const r of m.resources)r.name=safeUrl(r.name);
        for(const r of m.lcp)if(r.url)r.url=safeUrl(r.url);
        if(m.poster?.src)m.poster.src=safeUrl(m.poster.src);
        const record={run:i+1,mode,status:response.status(),pathVerified,isSnapshot,documentMarkers,
          cache:headers['x-vercel-cache']||null,requestCacheControl:requestHeaders['cache-control']||null,
          requestCookiePresent:Object.hasOwn(requestHeaders,'cookie'),requestDocumentAccept:/text\/html/i.test(requestHeaders.accept||''),
          pageErrors,...m,network:[...requests.values()]};
        writeFileSync(join(output,'document-pair-'+(i+1)+'.json'),JSON.stringify(record,null,2));
        await page.screenshot({path:join(output,'document-pair-'+(i+1)+'.png'),timeout:8000}).catch(()=>{});
        const summary={run:record.run,mode,status:record.status,pathVerified,isSnapshot,documentMarkers,cache:record.cache,requestCacheControl:record.requestCacheControl,requestCookiePresent:record.requestCookiePresent,requestDocumentAccept:record.requestDocumentAccept,pageErrors,heading:m.heading,cta:m.cta,hero:m.hero,lcp:m.lcp,paint:m.paint,poster:m.poster,cls:m.cls,activeFullCss:m.activeFullCss,remainingCritical:m.remainingCritical,navigation:m.navigation};
        runs.push(summary);
        console.log('HH_LIVE_DOCUMENT_PAIR',JSON.stringify(summary));
      }catch(e){
        const record={run:i+1,mode,pathVerified:false,error:String(e?.message||e).slice(0,1200)};runs.push(record);console.log('HH_LIVE_DOCUMENT_PAIR',JSON.stringify(record));
      }finally{await context.close()}
    }
    const summary={source:'actual-live-browser-comparison-not-official-PSI',matched:runs.length===4&&runs.every(r=>r.pathVerified&&r.status===200&&r.pageErrors===0&&r.heading&&r.cta&&r.hero),runs};
    writeFileSync(join(output,'document-pair-summary.json'),JSON.stringify(summary,null,2));
    console.log('HH_LIVE_DOCUMENT_PAIR_SUMMARY',JSON.stringify(summary));return summary;
  }finally{await browser.close()}
}
