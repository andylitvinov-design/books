// Local-only, read-only visual and hydration acceptance of two Next builds.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const out = resolve(process.argv[2] || 'artifacts/home-perf');
const origins = { before: 'https://127.0.0.1:3498', after: 'https://127.0.0.1:3499' };
const locales = { en: '/en/my-coach', ru: '/ru/my-coach', es: '/es/my-coach' };
const { chromium } = await import(pathToFileURL(resolve(process.env.HH_PLAYWRIGHT_MODULE)).href);
assert.ok(process.env.CHROME_PATH, 'Pinned audit browser path required');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({executablePath: process.env.CHROME_PATH, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage']});
const reports = [], pairs = [];
const pause = ms => new Promise(r => setTimeout(r, ms));
// Keep the original natural captures and strict comparison. Only the first
// failed EN pair is repeated in logs, so its existing artifact can be inspected
// when an executor cannot unpack the ZIP. Never synthesize or redraw these PNGs.
function emitNaturalMismatchEvidence(locale, pass, before, after) {
  if (locale !== 'en' || pass !== 1 ||
      (before.natural && after.natural && before.natural.equals(after.natural))) return;
  console.log(JSON.stringify({schema: 'HH_HOME_NATURAL_MISMATCH_V1', locale, pass,
    before: before.report, after: after.report}));
  for (const [stage, sample] of [['before', before], ['after', after]]) {
    const png = sample.natural;
    if (!png) continue;
    assert.ok(Buffer.isBuffer(png), 'Natural screenshot must be the original PNG buffer');
    const base64 = png.toString('base64');
    const count = Math.ceil(base64.length / 24000);
    for (let index = 0; index < count; index++) {
      console.log(JSON.stringify({schema: 'HH_HOME_NATURAL_PNG_CHUNK_V1', locale, pass,
        stage, encoding: 'base64', mimeType: 'image/png', byteLength: png.length,
        index, count, base64: base64.slice(index * 24000, (index + 1) * 24000)}));
    }
  }
}

async function sample(stage, locale, pass) {
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, ignoreHTTPSErrors: true, isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce', locale: locale === 'en' ? 'en-US' : locale});
  const page = await ctx.newPage();
  const errors = [];
  const cssRequests = new Map();
  page.on('request', request => {
    if (request.resourceType() === 'stylesheet') {
      const url = new URL(request.url());
      if (url.pathname.startsWith('/_next/static/css/')) {
        const key = url.pathname + url.search;
        cssRequests.set(key, (cssRequests.get(key) || 0) + 1);
      }
    }
  });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => {
    if (m.type() === 'error' && /hydrat|react error|content security policy|refused to execute|refused to apply/i.test(m.text())) errors.push(m.text());
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  // A fresh context has an empty cache. Forcing Chromium's cache off sends
  // no-cache and deliberately selects the private SSR fallback on this route.
  await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 150, downloadThroughput: 200 * 1024, uploadThroughput: 90 * 1024, connectionType: 'cellular4g'});
  await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
  await page.addInitScript(() => {
    window.__hhPerf = {lcp: null, cls: 0, csp: [], lcpEntries: [], longTasks: []};
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        window.__hhPerf.lcp = {ms: e.startTime, url: e.url, element: e.element?.tagName || null};
        if (window.__hhPerf.lcpEntries.length < 20) window.__hhPerf.lcpEntries.push({
          ...window.__hhPerf.lcp, loadTime: e.loadTime, renderTime: e.renderTime, size: e.size,
          criticalStylePresent: Boolean(document.querySelector('style[data-home-critical-css]')),
          pendingPrintStyles: document.querySelectorAll('link[data-home-full-style][media="print"]').length,
        });
      }
    }).observe({type:'largest-contentful-paint', buffered:true});
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__hhPerf.cls += e.value;
    }).observe({type:'layout-shift', buffered:true});
    addEventListener('securitypolicyviolation', e => window.__hhPerf.csp.push({directive:e.violatedDirective, blocked:e.blockedURI}));
    // Read-only timing evidence on the existing page; no request interception,
    // extra navigation, DOM/style mutation or altered acceptance threshold.
    if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) if (window.__hhPerf.longTasks.length < 40) {
          window.__hhPerf.longTasks.push({startTime: entry.startTime, duration: entry.duration});
        }
      }).observe({type: 'longtask', buffered: true});
    }
  });
  const prefix = 'browser-' + stage + '-' + locale + '-' + pass;
  let documentResponse;
  try {
    const response = await page.goto(origins[stage] + locales[locale], {waitUntil: 'domcontentloaded', timeout: 45000});
    assert.equal(response.status(), 200);
    assert.equal(page.url(), origins[stage] + locales[locale]);
    const [sent, headers, body] = await Promise.all([
      response.request().allHeaders(), response.allHeaders(), response.text(),
    ]);
    const criticalStyle = /<style\b[^>]*\sdata-home-critical-css(?:[=\s>])/i.test(body);
    documentResponse = {
      mode: criticalStyle ? 'compiled-guest' : 'html-without-critical-style',
      decodedBytes: Buffer.byteLength(body),
      requestCacheControl: sent['cache-control'] ?? null,
      requestPragma: sent.pragma ?? null,
      cacheControl: headers['cache-control'] ?? null,
      vercelCdnCacheControl: headers['vercel-cdn-cache-control'] ?? null,
      setsCookie: Object.hasOwn(headers, 'set-cookie'),
    };
    assert.match(headers['content-type'] || '', /^text\/html\b/i);
    assert.doesNotMatch(documentResponse.requestCacheControl || '', /no-cache|no-store/i);
    assert.doesNotMatch(documentResponse.requestPragma || '', /no-cache/i);
    if (stage === 'after') {
      assert.ok(criticalStyle, 'The candidate must serve the compiled critical style in its raw HTML');
      assert.match(documentResponse.cacheControl || '', /\bpublic\b/i);
      assert.doesNotMatch(documentResponse.cacheControl, /private|no-cache|no-store/i);
      assert.match(documentResponse.vercelCdnCacheControl || '', /\bpublic\b/i);
      assert.match(documentResponse.vercelCdnCacheControl, /\bmax-age=3600\b/i);
      assert.equal(documentResponse.setsCookie, false, 'A shared guest document must not set cookies');
    }
    assert.equal(await page.locator('[data-my-coach-catalog]').getAttribute('lang'), locale);
    await page.locator('[data-my-coach-catalog]').waitFor({timeout: 45000});
    await page.waitForFunction(() => [...document.querySelectorAll('link[data-home-full-style]')].every(l => !l.disabled && l.media !== 'print' && l.sheet), undefined, {timeout: 30000});
    await page.evaluate(() => document.fonts.ready);
    // A horizontally clipped rail image can remain lazy. Wait for the actual
    // viewport, and retain broken-image evidence instead of losing screenshots.
    await page.waitForFunction(() => [...document.images].every(img => {
      const r = img.getBoundingClientRect();
      return !r.width || !r.height || r.right <= 0 || r.left >= innerWidth ||
        r.bottom <= 0 || r.top >= innerHeight || img.complete;
    }), undefined, {timeout: 30000});
    await pause(1200);
    const metrics = await page.evaluate(() => {
      const nav=performance.getEntriesByType('navigation')[0];
      const brokenVisibleImages = [...document.images].filter(img => {
        const r = img.getBoundingClientRect();
        return r.width && r.height && r.left < innerWidth && r.right > 0 && r.top < innerHeight && r.bottom > 0 && !img.naturalWidth;
      }).map(img => img.currentSrc || img.src);
      const cta = document.querySelector('[data-my-coach-hero-start]');
      const r = cta?.getBoundingClientRect();
      const ctaVisible = Boolean(r?.width && r?.height && cta.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
      return {...window.__hhPerf, path:location.pathname, brokenVisibleImages, ctaVisible,
        loadMs: nav?.loadEventEnd || null, fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
        portrait:document.querySelector('[data-my-coach-hero] [data-coach-motion-context="hero"] img')?.getAttribute('src'),
        navigation: nav ? {responseEnd: nav.responseEnd, domInteractive: nav.domInteractive,
          domContentLoadedEventStart: nav.domContentLoadedEventStart, loadEventEnd: nav.loadEventEnd} : null,
        resources: performance.getEntriesByType('resource').filter(entry =>
          ['img', 'css', 'link', 'script'].includes(entry.initiatorType)).slice(0, 100).map(entry => ({
          name: entry.name, initiatorType: entry.initiatorType, startTime: entry.startTime,
          responseStart: entry.responseStart, responseEnd: entry.responseEnd,
          transferSize: entry.transferSize, encodedBodySize: entry.encodedBodySize,
        }))};
    });
    assert.equal(await page.evaluate(() => performance.getEntriesByType('navigation')[0]?.nextHopProtocol), 'h2');
    // Keep the natural screenshot as evidence. Then apply exactly the same
    // reversible viewport redraw to BOTH pages before the reference capture.
    // This standardizes compositor rasterization without changing CSS or DOM.
    const options = {animations:'disabled',caret:'hide',scale:'css'};
    const natural = await page.screenshot({...options,path:join(out,prefix+'-natural.png')});
    const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.setViewportSize({width:391,height:844});
    await frame();
    await page.setViewportSize({width:390,height:844});
    await frame();
    await page.evaluate(() => document.fonts.ready);
    await frame();
    const image = await page.screenshot({...options,path:join(out,prefix+'.png')});
    // Typing alone also works without React. Require the actual catalog
    // result list to change and restore on both builds after their captures.
    const cards = page.locator('[data-my-coach-card]');
    const cardCount = await cards.count();
    assert.ok(cardCount > 1, 'Expected the public coach directory');
    const input = page.locator('[data-my-coach-catalog] input[type="search"]');
    await input.fill('zzzz-unmatched-visual-audit');
    await page.waitForFunction(() => !document.querySelector('[data-my-coach-card]'), undefined, {timeout: 5000});
    await input.fill('');
    await page.waitForFunction(count => document.querySelectorAll('[data-my-coach-card]').length === count, cardCount, {timeout: 5000});
    const report = {stage,locale,pass,documentResponse,...metrics,errors:[...errors],cssRequests:Object.fromEntries(cssRequests),duplicateCssRequests:[...cssRequests].filter(([,count])=>count>1).map(([url,count])=>({url,count}))};
    reports.push(report);
    return {image,natural,report};
  } catch (e) {
    reports.push({stage,locale,pass,documentResponse,error:String(e),errors:[...errors]});
    await page.screenshot({path:join(out,prefix+'-failure.png'),timeout:5000}).catch(()=>{});
    return {image:null,report:reports.at(-1)};
  } finally { await ctx.close(); }
}
async function verifyBenefitTileCriticalCss() {
  const context = await browser.newContext({viewport: {width: 393, height: 659}, isMobile: true, hasTouch: true, reducedMotion: 'reduce', ignoreHTTPSErrors: true, serviceWorkers: 'block'});
  try {
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    const pending = [];
    session.on('Fetch.requestPaused', event => pending.push(event.requestId));
    // Intercept only stylesheets. Intercepting the document itself can make
    // it a no-cache request and silently bypass the compiled guest page.
    await session.send('Fetch.enable', {patterns: [{urlPattern: '*/_next/static/css/*', resourceType: 'Stylesheet'}]});
    const response = await page.goto(origins.after + locales.en, {waitUntil: 'commit', timeout: 15000});
    assert.equal(response.status(), 200);
    const tile = page.locator('[data-my-coach-catalog] a[href="/en/holistic-support/mobile"]');
    await tile.waitFor({state: 'attached'});
    const readLayout = () => tile.evaluate(link => {
      const card = link.getBoundingClientRect();
      return [link, link.querySelector('svg'), link.querySelector('strong')].map(el => {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return [rect.x - card.x, rect.y - card.y, rect.width, rect.height, style.display, style.fontSize, style.color];
      });
    });
    assert.equal(await page.locator('style[data-home-critical-css]').count(), 1, 'Expected the compiled guest fallback');
    const criticalLayout = await readLayout();
    assert.ok(pending.length, 'Expected a held stylesheet');
    await session.send('Fetch.disable');
    await page.waitForFunction(() => !document.querySelector('style[data-home-critical-css]'), undefined, {timeout: 15000});
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(criticalLayout, await readLayout(), 'The service card, icon and label must keep their geometry and style when full CSS arrives');
  } finally { await context.close(); }
}

async function verifyRootRedirects() {
  const targets=[['/','/en/my-coach'],['/ru','/ru/my-coach'],['/es','/es/my-coach'],['/?lang=es&topic=career&topic=clarity','/es/my-coach?topic=career&topic=clarity']];
  for(const [source,target] of targets){
    const ctx=await browser.newContext({viewport:{width:390,height:844},ignoreHTTPSErrors:true,javaScriptEnabled:false,serviceWorkers:'block'});
    try {
      const page=await ctx.newPage();
      const response=await page.goto(origins.after+source,{waitUntil:'domcontentloaded',timeout:15000});
      assert.equal(response.status(),200);
      assert.equal(page.url(),origins.after+target);
      assert.equal(await page.locator('[data-my-coach-catalog] h1').count(),1);
    } finally {await ctx.close();}
  }
}
async function verifyIndependentFirstPaint() {
  for (const locale of Object.keys(locales)) for (const suffix of ['', '?full=1']) {
    for (const mode of ['no-js', 'blocked-chunks']) {
      const ctx=await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:1,
        ignoreHTTPSErrors:true, javaScriptEnabled:mode!=='no-js', serviceWorkers:'block' });
      try {
        const page=await ctx.newPage();
        if(mode==='blocked-chunks') await page.route('**/_next/static/chunks/**',route=>route.abort());
        const response=await page.goto(origins.after+locales[locale]+suffix,{waitUntil:'domcontentloaded',timeout:30000});
        assert.equal(response.status(),200);
        const hero=page.locator('[data-my-coach-hero] [data-coach-motion-context="hero"] img').first();
        await hero.waitFor({state:'visible',timeout:3000});
        await page.waitForFunction(()=>{const img=document.querySelector('[data-my-coach-hero] [data-coach-motion-context="hero"] img');return !!(img&&img.complete&&img.naturalWidth>0);},{},{timeout:3000});
        const result=await page.evaluate(()=>({ navigationMs:performance.now(),
          sinceHtml:performance.now()-performance.getEntriesByType('navigation')[0].responseEnd,
          splash:[...document.querySelectorAll('[class*="holistic-house-loading-scene_scene"]')].some(el=>el.getClientRects().length>0),
          headings:document.querySelectorAll('h1').length,
          hiddenAncestor:!!document.querySelector('[data-my-coach-catalog]')?.closest('[hidden]') }));
        // The owner's 3-second promise is measured from navigation start,
        // not merely from responseEnd (which would hide network/server delay).
        assert.ok(result.navigationMs<=3000,JSON.stringify(result));
        assert.equal(result.splash,false);
        assert.equal(result.hiddenAncestor,false);
        assert.equal(result.headings,1);
        console.log(JSON.stringify({locale,suffix,mode,...result}));
        await page.screenshot({path:join(out,'independent-first-paint-'+locale+'-'+(suffix?'full':'guest')+'-'+mode+'.png'),animations:'disabled'});
      } finally { await ctx.close(); }
    }
  }
}
async function verifyCoachColdEntry() {
  // My Coach must render its real selected-coach poster before JavaScript and
  // remain usable when all Next chunks are blocked during a deployment race.
  for (const locale of Object.keys(locales)) for (const mode of ['no-js','blocked-chunks']) {
    const ctx=await browser.newContext({viewport:{width:390,height:844},ignoreHTTPSErrors:true,
      serviceWorkers:'block',javaScriptEnabled:mode!=='no-js',reducedMotion:'no-preference'});
    try {
      const page=await ctx.newPage();
      const requests=[];
      page.on('request',r=>{if(/my-coach-motion\/[^?]*\.mp4(?:\?|$)/i.test(r.url()))requests.push(r.url());});
      if(mode==='blocked-chunks') await page.route('**/_next/static/chunks/**',route=>route.abort());
      const response=await page.goto(origins.after+locales[locale],{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(response.status(),200);
      const hero=page.locator('[data-my-coach-hero] [data-coach-motion-context="hero"]');
      const image=hero.locator('img').first();
      await image.waitFor({state:'visible',timeout:3000});
      assert.equal(await image.getAttribute('loading'),'eager');
      assert.equal(await image.getAttribute('fetchpriority'),'high');
      await page.waitForFunction(() => {
        const img=document.querySelector('[data-my-coach-hero] [data-coach-motion-context="hero"] img');
        return !!(img&&img.complete&&img.naturalWidth>0);
      },{},{timeout:3000});
      await pause(1500);
      assert.equal(await page.locator('[data-my-coach-catalog] video').count(),0);
      assert.equal(requests.length,0,'coach MP4 requested before any persona tap');
      console.log(JSON.stringify({check:'my-coach-independent-first-paint',locale,mode,posterVisible:true,mp4BeforeTap:0}));
      if(locale==='en'&&mode==='no-js')
        await page.screenshot({path:join(out,'my-coach-before-tap.png'),animations:'disabled'});
    } finally {await ctx.close();}
  }
  // A real user tap is the only entry point that enables the decorative hero MP4.
  const ctx=await browser.newContext({viewport:{width:390,height:844},ignoreHTTPSErrors:true,
    serviceWorkers:'block',reducedMotion:'no-preference'});
  try {
    const page=await ctx.newPage(),requests=[],responses=new Map();
    const creditReads = [];
    page.on('request', r => {
      if (/my-coach-motion\/[^?]*\.mp4(?:\?|$)/i.test(r.url())) requests.push(r.url());
      const path = new URL(r.url()).pathname;
      if (path === '/api/app/video-credits/catalog' || path === '/api/app/video-credits/status') creditReads.push(path);
    });
    page.on('response', r => {
      if (/my-coach-motion\/[^?]*\.mp4(?:\?|$)/i.test(r.url())) responses.set(r.url(), r);
    });
    const response=await page.goto(origins.after+locales.en,{waitUntil:'domcontentloaded',timeout:30000});
    assert.equal(response.status(),200);
    const hero=page.locator('[data-my-coach-hero] [data-coach-motion-context="hero"]');
    await hero.locator('img').waitFor({state:'visible',timeout:3000});
    // A hydrated, foreground visit with JS and motion enabled must remain
    // quiet. Changing directory mode is an interaction, not a persona tap.
    const aiMode = page.locator('[data-my-coach-landing-mode="ai"]');
    await aiMode.click();
    await page.waitForFunction(() => document.querySelector('[data-my-coach-landing-mode="ai"]')?.getAttribute('aria-pressed') === 'true');
    await pause(1500);
    assert.equal(requests.length, 0, 'MP4 downloaded during cold interactive entry');
    assert.equal(await page.locator('[data-my-coach-catalog] video').count(), 0);
    assert.deepEqual(creditReads, [], 'The anonymous snapshot must not request private credit data on entry');
    const rail = page.locator('[data-my-coach-rail] button');
    const personas = await rail.locator('[data-persona]').evaluateAll(items => items.map(item => item.dataset.persona));
    assert.ok(personas.includes('mira') && new Set(personas).size === personas.length);
    for (const [index, id] of personas.entries()) {
      await rail.nth(index).click();
      const selectedHero = page.locator('[data-my-coach-hero="' + id + '"]');
      await selectedHero.scrollIntoViewIfNeeded();
      if (id === 'caesar') {
        // Caesar currently has an approved static portrait and no released video.
        assert.equal(await selectedHero.locator('video').count(), 0);
        continue;
      }
      const video = selectedHero.locator('video[src]').first();
      await video.waitFor({state:'attached',timeout:10000});
      const src = new URL(await video.getAttribute('src'),origins.after).href;
      await page.waitForFunction(url => [...document.querySelectorAll('[data-my-coach-hero] video')].some(v =>
        v.currentSrc === url && v.readyState >= 1 && v.videoWidth > 0 && v.videoHeight > 0),
        src, {timeout:15000});
      assert.ok(requests.includes(src), id + ': selected hero MP4 must be requested');
      const mediaResponse = responses.get(src);
      assert.ok(mediaResponse && [200,206].includes(mediaResponse.status()), id + ': playable MP4 response required');
      assert.match(mediaResponse.headers()['content-type'] || '', /^video\//i);
      console.log(JSON.stringify({check:'my-coach-tap-only',persona:id,src}));
    }
  } finally {await ctx.close();}
}

async function verifyPublicCreditDisclosure() {
  // The existing catalog header shows the credit disclosure on desktop.
  const ctx = await browser.newContext({viewport: {width: 960, height: 844},
    ignoreHTTPSErrors: true, serviceWorkers: 'block'});
  try {
    const page = await ctx.newPage();
    const response = await page.goto(origins.after + locales.en, {waitUntil: 'domcontentloaded'});
    assert.equal(response.status(), 200);
    const mode = page.locator('[data-my-coach-landing-mode="ai"]');
    await mode.click();
    await page.waitForFunction(() => document.querySelector('[data-my-coach-landing-mode="ai"]')?.getAttribute('aria-pressed') === 'true');
    const balance = page.locator('[data-my-coach-catalog] [data-hh-credit-profile] summary');
    await balance.waitFor({state: 'visible'});
    const [request] = await Promise.all([
      page.waitForRequest(r => new URL(r.url()).pathname === '/api/app/video-credits/catalog'),
      balance.click(),
    ]);
    assert.equal(request.method(), 'GET');
    assert.equal(await balance.evaluate(el => el.parentElement.open), true);
    console.log(JSON.stringify({check:'public-credit-disclosure', request: 'GET /api/app/video-credits/catalog'}));
  } finally { await ctx.close(); }
}

try {
  await verifyBenefitTileCriticalCss();
  await verifyRootRedirects();
  await verifyIndependentFirstPaint();
  await verifyCoachColdEntry();
  await verifyPublicCreditDisclosure();
  for (let pass=1;pass<=2;pass++) for (const locale of Object.keys(locales)) {
    const before=await sample('before',locale,pass), after=await sample('after',locale,pass);
    // Exact equality of lossless PNG output establishes pixel parity. Any
    // difference remains a failure requiring review, never silently ignored.
    const identical=Boolean(before.image && after.image && before.image.equals(after.image));
    const naturalIdentical=Boolean(before.natural && after.natural && before.natural.equals(after.natural));
    if (!naturalIdentical) emitNaturalMismatchEvidence(locale,pass,before,after);
    const clean=[before.report,after.report].every(r=>!r.error && r.errors.length===0 && r.csp.length===0 && Number.isFinite(r.lcp?.ms));
    const visualReady = [before.report,after.report].every(r => r.ctaVisible && r.brokenVisibleImages?.length === 0);
    const localTargets=clean && after.report.lcp.ms < 2500 && after.report.cls < 0.1;
    pairs.push({locale,pass,identical,naturalIdentical,clean,visualReady,localTargets});
    console.log(JSON.stringify({locale,pass,identical,naturalIdentical,clean,localTargets,beforeLcp:before.report.lcp?.ms,afterLcp:after.report.lcp?.ms,duplicateCssRequests:after.report.duplicateCssRequests}));
  }
} finally {
  await browser.close();
  await writeFile(join(out,'applied-slow4g-browser.json'),JSON.stringify({method:'CDP applied 150 ms / 1.6 Mbit/s / 4x CPU over HTTPS/HTTP2; 390x844 mobile; two fresh runs per locale and build; natural and exact standardized-redraw captures',reports,pairs},null,2));
}
assert.ok(pairs.length===6 && pairs.every(x=>x.naturalIdentical && x.identical && x.clean && x.visualReady && x.localTargets),'Exact natural and standardized screenshots, hydration and applied slow-4G targets must pass');
