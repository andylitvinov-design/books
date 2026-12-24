import { verifyMyCoachHome } from './verify-my-coach-home-entry.mjs';
import { verifyHistoryProvenance } from './csp-history-provenance-probe.mjs';
import { catalogStatsDiagnosticSource, attachCatalogStatsResponseDiagnostic } from './catalog-stats-request-diagnostics.mjs';
import { decodeReadyPoster, isTransientYouTubePosterTimeout } from './public-poster-readiness.mjs';
import { cspFetchTelemetrySource, attachCspRequestTelemetry } from './csp-request-telemetry.mjs';
import { assertSyntheticLoopback } from './helpers/contact-channel-verifier.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, webkit, expect } from '@playwright/test';
import { classifyCspNavigationCancellation, classifyRetiredLayoutChunk, traverseCspHistory } from './csp-navigation-diagnostics.mjs';
import { verifyAboutPlayerHydration } from './about-player-hydration-probe.mjs';
import { publicRouteFailureSummary, publicAuditHostResources, publicCspFailureSummary } from './public-route-failure-evidence.mjs';
import { boundedBestEffort } from './helpers/browser-failure-evidence.mjs';

const origin = process.env.REAUDIT_ORIGIN || 'http://127.0.0.1:3123';
const url = new URL(origin);
assert.ok(['127.0.0.1', 'localhost', 'holistichouse.vercel.app'].includes(url.hostname), 'Use only the local test build or canonical public site');
assert.ok(!url.username && !url.password && !url.search && !url.hash);
const label = process.env.REAUDIT_LABEL || 'local';
const evidence = '/tmp/release-reaudit';
mkdirSync(evidence, { recursive: true });
const results = [];
const media = new Set();
const routes = [
  ['/?lang=en', 'en'], ['/?lang=ru', 'ru'], ['/es', 'es'],
  ...['about', 'services', 'services?assist=quiz', 'homeopathy', 'books', 'client'].flatMap(section => ['en', 'ru', 'es'].map(locale => [`/${locale}/${section}`, locale])),
  ['/books/maya-tradition', 'en'], ['/books/maya-tradition?lang=ru', 'ru'],
];
const volumes = ['maya-egregor-gods', 'maya-calendar', 'maya-exorcism', 'maya-mysteries'];

// Check actual loaded CSS, including nested media rules, rather than inferring
// route isolation from filenames or successful source compilation.
async function hasScopedStyle(page, selector) {
  return page.evaluate(wanted => {
    const normalize = value => value.replace(/\s*>\s*/g, ' > ').replace(/\s+/g, ' ').trim();
    const visit = rules => [...rules].some(rule => {
      if (typeof rule.selectorText === 'string' &&
          rule.selectorText.split(',').some(part => normalize(part) === normalize(wanted))) return true;
      return rule.cssRules ? visit(rule.cssRules) : false;
    });
    return [...document.styleSheets].some(sheet => {
      try { return visit(sheet.cssRules); } catch { return false; }
    });
  }, selector);
}
const scopedReaderRule = '.reader-shell .reader-layout > *';
const scopedCabinetRule = '.cabinet-landing-shell .hh-test-mode-grid';

async function check(name, detail, fn) {
  try { const extra = await fn(); results.push({ name, ...detail, ok: true, ...extra }); return true; }
  catch (error) { results.push({ name, ...detail, ok: false, errorName: error.name, error: String(error.message).slice(0, 1800) }); return false; }
}
function readPublicDocumentDiagnostics() {
  const read = key => {
    try { return JSON.parse(sessionStorage.getItem(key) || '[]'); }
    catch { return null; }
  };
  return { lifecycle: read('__publicAuditLifecycle'), statsFetch: read('__catalogStatsDiagnostic') };
}
async function assertCspPublicHome(page) {
  await verifyMyCoachHome(page, 'en');
  await expect(page.locator('body')).toHaveAttribute('data-csp-class', 'coach-practice-media');
  await expect(page.locator('body[data-fast-home]')).toHaveCount(0);
  await expect(page.locator('[data-hh-unified-dock] [data-unified-dock-item="coach"]')).toHaveAttribute('aria-current','page');
}

async function assertAnonymousPrivateNavigation(page) {
  const response = await page.goto(origin + '/en/app/portrait', { waitUntil: 'networkidle' });
  assert.equal(response.status(), 200);
  await expect(page).toHaveURL(origin + '/en/app/portrait');
  await expect(page.locator('body')).toHaveAttribute('data-csp-class', 'private');
  // My Space Today is the Profile route for signed-in and anonymous visitors.
  // Guests see a free-tests link; private results and legacy test-first screens
  // must not be exposed without an authenticated account.
  const guest = page.locator('[data-cabinet-guest-overview]');
  await expect(guest).toBeVisible();
  // Guest cabinet has no signed-in Today tabs; protect private data and verify its public tests link below.
  await expect(guest.locator('a[href="/en/client/tests"]')).toBeVisible();
  await expect(page.locator('[data-profile-tests-first], [data-my-tests-dashboard], [data-profile-results-archive]')).toHaveCount(0);
  await expect(page.locator('.mobile-bottom-navigation')).toHaveCount(0);
}

async function verifyCspBfcache() {
  // Playwright Page lifecycle/locators explicitly do not support BFCache.
  // Use its browser launcher only; every observation/navigation below is CDP.
  const browser = await chromium.launch({ channel: 'chromium', ignoreDefaultArgs: ['--disable-back-forward-cache'] });
  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const exceptions = [];
  const frames = [];
  const notRestored = [];
  const snapshots = [];
  let phase = 'initial';
  let originalProbe;
  cdp.on('Runtime.exceptionThrown', value => exceptions.push({ phase, ...value }));
  cdp.on('Page.frameNavigated', value => frames.push({ phase, ...value }));
  cdp.on('Page.backForwardCacheNotUsed', value => notRestored.push({ phase, ...value }));
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (window.top === window) {
      window.__rawCspProbe = crypto.randomUUID();
      const record = (type, extra = {}) => {
        const entries = JSON.parse(sessionStorage.getItem('__rawCspLifecycle') || '[]');
        const nav = performance.getEntriesByType('navigation')[0];
        entries.push({ type, time: performance.timeOrigin + performance.now(), probe: window.__rawCspProbe, url: location.href, documentClass: document.body?.dataset.cspClass, readyState: document.readyState, navigationEntryKey: window.navigation?.currentEntry?.key ?? null, ownsHistoryEntry: window.__hhOwnsHistoryEntry?.() ?? null, notRestoredReasons: nav?.notRestoredReasons?.toJSON?.() ?? null, ...extra });
        sessionStorage.setItem('__rawCspLifecycle', JSON.stringify(entries));
      };
      record('init');
      addEventListener('pageshow', event => record('pageshow', { persisted: event.persisted }), true);
      addEventListener('pagehide', event => record('pagehide', { persisted: event.persisted }), true);
      addEventListener('popstate', () => record('popstate'), true);
    }
  ` });
  const evaluate = async expression => {
    const value = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    assert.ok(!value.exceptionDetails, JSON.stringify(value.exceptionDetails));
    return value.result.value;
  };
  const snapshot = () => evaluate(`({url:location.href,documentClass:document.body?.dataset.cspClass,readyState:document.readyState,probe:window.__rawCspProbe,navigationEntryKey:window.navigation?.currentEntry?.key??null,ownsHistoryEntry:window.__hhOwnsHistoryEntry?.()??null,hydrated:history.pushState.toString().includes('__NA'),lifecycle:JSON.parse(sessionStorage.getItem('__rawCspLifecycle')||'[]')})`);
  const waitFor = async (description, predicate) => {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const state = await snapshot().catch(error => ({ protocolError: error.message }));
      snapshots.push({ phase, time: Date.now(), state });
      if (predicate(state)) return state;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.fail(description + '; last=' + JSON.stringify(snapshots.at(-1)));
  };
  try {
    await cdp.send('Page.navigate', { url: origin + '/en/about' });
    const initial = await waitFor('Initial public document must hydrate', state => state.url === origin + '/en/about' && state.documentClass === 'public-video' && state.readyState === 'complete' && state.hydrated);
    originalProbe = initial.probe;
    const candidateProvenance = ['localhost', '127.0.0.1'].includes(new URL(origin).hostname);
    if (candidateProvenance) {
      assert.ok(initial.navigationEntryKey, 'Native entry key must be available in raw BFCache probe');
      assert.equal(initial.ownsHistoryEntry, true, 'Initial entry belongs to its document');
    }
    phase = 'full-document-to-tantra';
    await evaluate(`location.assign('/en/academy/reiki/tantra-reiki')`);
    await waitFor('Full cross-policy navigation must load a fresh Tantra document', state => state.url === origin + '/en/academy/reiki/tantra-reiki' && state.documentClass === 'tantra-media' && state.probe !== originalProbe && state.readyState === 'complete' && state.hydrated);
    const beforeBack = await cdp.send('Page.getNavigationHistory');
    const publicEntry = beforeBack.entries[beforeBack.currentIndex - 1];
    assert.equal(publicEntry.url, origin + '/en/about');
    phase = 'back-to-cached-public';
    await cdp.send('Page.navigateToHistoryEntry', { entryId: publicEntry.id });
    const restored = await waitFor('Back must restore the correct public URL and document policy', state => state.url === origin + '/en/about' && state.documentClass === 'public-video' && state.readyState === 'complete' && state.hydrated);
    const bfcachePersistedVerified = restored.probe === originalProbe && restored.lifecycle.some(event => event.type === 'pageshow' && event.persisted === true && event.probe === originalProbe && event.url === origin + '/en/about');
    if (candidateProvenance) {
      assert.equal(restored.ownsHistoryEntry, true, 'Restored public entry must belong to its document');
      if (bfcachePersistedVerified) assert.equal(restored.navigationEntryKey, initial.navigationEntryKey, 'Owned BFCache restoration retains its native entry key');
    }
    let ineligibilityReasons = [];
    if (!bfcachePersistedVerified) {
      assert.notEqual(restored.probe, originalProbe, 'A retained original document requires actual persisted evidence');
      const { frameTree } = await cdp.send('Page.getFrameTree');
      const refusedRestore = notRestored.find(event => event.phase === 'back-to-cached-public' && event.frameId === frameTree.frame.id && event.loaderId === frameTree.frame.loaderId && event.notRestoredExplanationsTree?.url === origin + '/en/about');
      assert.ok(refusedRestore, 'Missing exact-frame/loader BFCache ineligibility evidence');
      ineligibilityReasons = refusedRestore.notRestoredExplanations.map(item => item.reason);
      const knownActualPolicyReasons = ['MainResourceHasCacheControlNoStore', 'JsNetworkRequestReceivedCacheControlNoStoreResource', 'BrowsingInstanceNotSwapped', 'CacheControlNoStoreCookieModified'];
      // The public page may be BFCache-eligible independently of the CDN
      // Home's cacheability. For a real ineligible traversal, demand exact-frame
      // browser evidence with ONLY known actual reasons, not an invented
      // requirement that the main resource alone caused it.
      assert.ok(ineligibilityReasons.length > 0 &&
        ineligibilityReasons.every(reason => knownActualPolicyReasons.includes(reason)),
        'Unknown or missing BFCache blocking reason requires investigation');
    }
    phase = 'forward-to-tantra';
    const beforeForward = await cdp.send('Page.getNavigationHistory');
    const tantraEntry = beforeForward.entries[beforeForward.currentIndex + 1];
    assert.equal(tantraEntry.url, origin + '/en/academy/reiki/tantra-reiki');
    await cdp.send('Page.navigateToHistoryEntry', { entryId: tantraEntry.id });
    await waitFor('Forward must retain the correct Tantra document policy', state => state.url === origin + '/en/academy/reiki/tantra-reiki' && state.documentClass === 'tantra-media' && state.readyState === 'complete' && state.hydrated);
    assert.deepEqual(exceptions, [], 'No runtime exceptions during real BFCache navigation');
    return { rawCDP: true, originalProbe, restoredPublicProbe: restored.probe, bfcacheStatus: bfcachePersistedVerified ? 'restored' : 'ineligible', bfcachePersistedVerified, ineligibilityReasons, interruptedBranchPersistedVerified: false, backForwardVerified: true, decodedPlaybackClaimed: false };
  } finally {
    const finalState = await snapshot().catch(error => ({ protocolError: error.message }));
    writeFileSync(`${evidence}/${label}-csp-chromium-bfcache-cdp.json`, JSON.stringify({ originalProbe, phase, finalState, exceptions, frames, notRestored, snapshots }, null, 2));
    await context.close();
    await browser.close();
  }
}

async function exercise(engine, browserType, width) {
  const browser = await browserType.launch();
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  // The page-level synthetic enquiry mock takes precedence. Any other API
  // mutation is blocked before reaching either a local or deployed server.
  await context.route('**/api/**', route =>
    ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
  // The cross-page privacy/visual audit cannot depend on a live external
  // practitioner directory. Exercise its real error+Retry UI with a strict
  // request-scoped 503; a dedicated Public Services browser suite validates
  // successful real catalogue delivery separately. No private data or writes.
  await context.route(/\/api\/public\/remote-energy-support-masters\?/, route => {
    if (route.request().method() !== 'GET') return route.abort();
    return route.fulfill({
      status: 503, contentType: 'application/json',
      body: JSON.stringify({ error: 'PRACTITIONERS_UNAVAILABLE' }),
    });
  });
  const publicDiagnostics = { pageErrors: [], requests: [], responses: [], failedRequests: [], checkpoints: [], lifecycle: [], statsResponses: [], statsFetch: [], browserEvents: [], hostResources: [] };
  let publicPhase = 'initial';
  let publicStage = 'initial';
  const recordBrowserEvent = type => {
    publicDiagnostics.browserEvents.push({ type, time: Date.now(), stage: publicStage });
    if (publicDiagnostics.browserEvents.length > 16) publicDiagnostics.browserEvents.shift();
  };
  const captureHostResources = reason => {
    publicDiagnostics.hostResources.push({ reason, time: Date.now(), stage: publicStage, ...publicAuditHostResources() });
    if (publicDiagnostics.hostResources.length > 4) publicDiagnostics.hostResources.shift();
  };
  browser.on('disconnected', () => recordBrowserEvent('browser-disconnected'));
  await context.addInitScript({ content: catalogStatsDiagnosticSource() });
  await context.addInitScript(() => {
    if (window.top !== window) return;
    window.__publicAuditProbe = crypto.randomUUID();
    const record = (type, extra = {}) => {
      const rows = JSON.parse(sessionStorage.getItem('__publicAuditLifecycle') || '[]');
      rows.push({ type, time: performance.timeOrigin + performance.now(), documentProbe: window.__publicAuditProbe,
        url: location.href, readyState: document.readyState, ...extra });
      sessionStorage.setItem('__publicAuditLifecycle', JSON.stringify(rows));
    };
    record('init');
    addEventListener('pageshow', event => record('pageshow', { persisted: event.persisted }), true);
    addEventListener('pagehide', event => record('pagehide', { persisted: event.persisted }), true);
    addEventListener('load', () => record('load'), true);
    document.addEventListener('DOMContentLoaded', () => record('domcontentloaded'), true);
    addEventListener('error', event => {
      if (event instanceof ErrorEvent) record('window-error', { message: event.message, filename: event.filename, line: event.lineno });
      else record('resource-error', { targetTag: event.target?.tagName, resourceUrl: event.target?.currentSrc || event.target?.src || event.target?.href });
    }, true);
    addEventListener('unhandledrejection', event => record('unhandled-rejection', { message: String(event.reason?.message || event.reason) }), true);
    window.navigation?.addEventListener('navigate', event => record('navigate', { destination: event.destination.url, sameDocument: event.destination.sameDocument, navigationType: event.navigationType }));
  });
  const createPublicPage = async () => {
  const errors = [];
  const page = await context.newPage();
  page.on('crash', () => recordBrowserEvent('page-crash'));
  page.on('close', () => recordBrowserEvent('page-close'));
  attachCatalogStatsResponseDiagnostic(page, origin, publicDiagnostics.statsResponses);
  page.on('pageerror', error => {
    errors.push(String(error.message).slice(0, 300));
    publicDiagnostics.pageErrors.push({ phase: publicPhase, time: Date.now(), pageUrl: page.url(), message: error.message, stack: error.stack });
  });
  const requestDetails = request => {
    let frameUrl = null;
    try { frameUrl = request.frame()?.url() ?? null; } catch { /* Service-worker requests do not have a frame. */ }
    return { phase: publicPhase, time: Date.now(), url: request.url(), method: request.method(), resourceType: request.resourceType(), frameUrl };
  };
  const pendingPublicRequests = new Set();
  let lastPublicRequestActivity = Date.now();
  const finishPublicRequest = request => {
    if (pendingPublicRequests.delete(request)) lastPublicRequestActivity = Date.now();
  };
  page.on('request', request => {
    publicDiagnostics.requests.push(requestDetails(request));
    if (new URL(request.url()).origin === origin) {
      pendingPublicRequests.add(request);
      lastPublicRequestActivity = Date.now();
    }
  });
  page.on('requestfinished', request => {
    publicDiagnostics.responses.push({ ...requestDetails(request), event: 'requestfinished' });
    finishPublicRequest(request);
  });
  page.on('requestfailed', request => {
    publicDiagnostics.failedRequests.push({ ...requestDetails(request), error: request.failure()?.errorText });
    finishPublicRequest(request);
  });
    return { page, errors, pendingPublicRequests, get lastPublicRequestActivity() { return lastPublicRequestActivity; } };
  };
  let publicPageState = await createPublicPage();
  let page = publicPageState.page;
  let errors = publicPageState.errors;
  captureHostResources('public-lane-start');
  const settlePublicDocument = async stage => {
    // A previously reached Playwright networkidle state can precede hydration's
    // queued Next prefetches. Observe their actual completion after hydration,
    // including requests triggered by poster scrolling, before replacing a page.
    publicStage = stage + ':document-kind';
    const fastHome = await page.locator('body[data-fast-home]').count();
    publicStage = stage + ':hydration';
    if (fastHome) {
      await expect.poll(() => page.evaluate(() => document.documentElement.dataset.homeInteractive === 'true'),
        { timeout: 15000 }).toBe(true);
    } else {
      await expect.poll(() => page.evaluate(() => history.pushState.toString().includes('__NA')),
        { timeout: 15000 }).toBe(true);
    }
    let frameTimer = null;
    try {
      publicStage = stage + ':animation-frames';
      // WebKit may stall requestAnimationFrame on a background or suspended page.
      // Fail this real release check explicitly rather than hanging the 35-minute job.
      await Promise.race([
        page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))),
        new Promise((_, reject) => {
          frameTimer = setTimeout(() => reject(new Error('Release re-audit two-frame wait exceeded 5000ms at ' + stage + ' ' + publicPhase)), 5000);
        }),
      ]);
    } finally {
      if (frameTimer !== null) clearTimeout(frameTimer);
    }
    try {
      publicStage = stage + ':request-settlement';
      await expect.poll(() => publicPageState.pendingPublicRequests.size === 0 && Date.now() - publicPageState.lastPublicRequestActivity >= 500, { timeout: 15000, message: 'Hydrated public document requests must finish before the next audit navigation' }).toBe(true);
    } catch (error) {
      // Keep the full settlement gate. Emit bounded, query-free request
      // diagnostics so a real stalled resource can be repaired, not waived.
      const pending = [...publicPageState.pendingPublicRequests].slice(0, 25).map(request => ({
        path: new URL(request.url()).pathname,
        // Only report a validated local public image path, never arbitrary query data.
        imageSource: (() => {
          const url = new URL(request.url());
          const image = url.pathname === '/_next/image' ? url.searchParams.get('url') : null;
          return image && /^\/(?:images|academy|videos)\/[a-zA-Z0-9_./-]+$/.test(image) && !image.includes('..') ? image : null;
        })(),
        method: request.method(), resourceType: request.resourceType(),
        prefetch: request.headers()['next-router-prefetch'] === '1' || request.headers().purpose === 'prefetch',
      }));
      console.error('[release-reaudit] PUBLIC_REQUEST_SETTLEMENT_FAILED ' + JSON.stringify({
        engine, width, stage, path: publicPhase, total: publicPageState.pendingPublicRequests.size, pending,
        quietForMs: Date.now() - publicPageState.lastPublicRequestActivity,
      }));
      throw error;
    }
    publicDiagnostics.checkpoints.push({ type: 'settled', stage, path: publicPhase, time: Date.now(), pendingRequests: publicPageState.pendingPublicRequests.size, lastRequestActivity: publicPageState.lastPublicRequestActivity });
  };
  let publicLaneFailed = false;
  try {
    for (const [path, locale] of routes) {
      publicStage = 'route-setup';
      // The Maya hub is audited fully, but in a new tab to avoid retaining
      // the previous eighteen WebKit document/reader render trees.
      const routeTimer = setTimeout(() => {
        console.error('[release-reaudit] ROUTE_STALLED ' + engine + '/' + width +
          ' after 90s; stage=' + publicStage);
        try {
          captureHostResources('route-watchdog');
          // A stalled renderer cannot answer another evaluate or screenshot.
          // Preserve only bounded host-side observations before the fatal exit.
          const safeUrl = value => {
            if (typeof value !== 'string') return null;
            try {
              const url = new URL(value, origin);
              if (!['http:', 'https:'].includes(url.protocol)) return null;
              const image = url.pathname === '/_next/image' ? url.searchParams.get('url') : null;
              return { origin: url.origin.slice(0, 256), pathname: url.pathname.slice(0, 512),
                imageSource: image && image.length <= 512 && /^\/(?:images|academy|videos)\/[a-zA-Z0-9_./-]+$/.test(image) && !image.includes('..') ? image : null };
            } catch { return null; }
          };
          const requestRow = row => ({ phase: safeUrl(row.phase), time: row.time,
            url: safeUrl(row.url), method: row.method, resourceType: row.resourceType });
          const pending = [...publicPageState.pendingPublicRequests].slice(0, 25).map(request => {
            try { return { url: safeUrl(request.url()), method: request.method(), resourceType: request.resourceType() }; }
            catch { return { unavailable: true }; }
          });
          const snapshot = {
            schema: 'HH_PUBLIC_ROUTE_STALL_V1', engine, width, route: safeUrl(path), stage: publicStage, timeoutMs: 90000,
            firstFailure: publicDiagnostics.firstFailure || null,
            browserEvents: publicDiagnostics.browserEvents.slice(-16),
            hostResources: publicDiagnostics.hostResources.slice(-4),
            pendingRequests: publicPageState.pendingPublicRequests.size, pending,
            quietForMs: Date.now() - publicPageState.lastPublicRequestActivity,
            pageErrorCount: publicDiagnostics.pageErrors.length,
            requests: publicDiagnostics.requests.slice(-25).map(requestRow),
            responses: publicDiagnostics.responses.slice(-25).map(requestRow),
            failedRequests: publicDiagnostics.failedRequests.slice(-25).map(requestRow),
            checkpoints: publicDiagnostics.checkpoints.slice(-8).map(row => ({ type: row.type, stage: row.stage,
              path: safeUrl(row.path), time: row.time, pendingRequests: row.pendingRequests,
              hydrated: row.state?.hydrated, readyState: row.state?.readyState })),
            // These are explicitly the last successful reads, not a fabricated
            // current-document lifecycle snapshot from an unresponsive renderer.
            lastReadLifecycle: publicDiagnostics.lifecycle.slice(-20).map(row => ({ type: row.type, time: row.time,
              url: safeUrl(row.url), readyState: row.readyState, persisted: row.persisted })),
          };
          writeFileSync(`${evidence}/${label}-${engine}-${width}-route-stall.json`, JSON.stringify(snapshot, null, 2));
        } catch {
          console.error('[release-reaudit] ROUTE_STALL_EVIDENCE_WRITE_FAILED');
        } finally {
          process.exit(1); // Fatal: do not count unverified route as passing.
        }
      }, 90000);
      // WebKit twice stopped resolving main on the 18th document (/es/books)
      // despite HTTP 200. Release the preceding 15 documents at the section
      // boundary. All three books locales still navigate in the same tab,
      // including RU -> ES, under the original watchdog and context.
      if (engine === 'webkit' && path === '/en/books') {
        console.info('[release-reaudit] starting WebKit books group in a fresh page');
        await page.close();
        publicPageState = await createPublicPage();
        page = publicPageState.page;
        errors = publicPageState.errors;
      }
      if (path === '/books/maya-tradition') {
        console.info('[release-reaudit] isolating real Maya hub after previous navigations');
        await page.close();
        publicPageState = await createPublicPage();
        page = publicPageState.page;
        errors = publicPageState.errors;
      }
      // In the real WebKit mobile audit /en/client completed and fully settled,
      // but the following /ru/client navigation never resolved. Each private
      // landing locale now gets an isolated page so no prior guest/Next document
      // can block the NEXT locale's navigation. All route, CSP, poster, language,
      // 90-second fatal timeout, and no-JS-error assertions still execute.
      if (['/en/client','/ru/client','/es/client'].includes(path)) {
        console.info('[release-reaudit] isolating real client landing document: ' + path);
        await page.close();
        publicPageState = await createPublicPage();
        page = publicPageState.page;
        errors = publicPageState.errors;
      }
      const routePassed = await check('public-page', { engine, width, path }, async () => {
        publicPhase = path;
        console.info('[release-reaudit] public route ' + engine + '/' + width + ': ' + path);
        publicDiagnostics.checkpoints.push({ type: 'goto', path, from: page.url(), time: Date.now() });
        errors.length = 0;
        // The Services catalog keeps requesting nonessential content after first paint.
        // Use document readiness, then the existing full hydration, lifecycle,
        // CSP, image-decoding and pending-request assertions below. No silent pass.
        publicStage = 'navigation';
        const response = await page.goto(origin + path, {
          waitUntil: (path.endsWith('/services') || path.endsWith('/services?assist=quiz')) ? 'domcontentloaded' : 'networkidle',
          timeout: 35000,
        });
        console.info('[release-reaudit] navigated ' + engine + '/' + width + ': ' + path);
        assert.equal(response.status(), 200);
        publicStage = 'main-visible';
        await page.locator('main').first().waitFor();
        await settlePublicDocument('before-assertions');
        publicStage = 'assertions';
        if (['/?lang=en', '/?lang=ru', '/es'].includes(path)) {
          const home = await verifyMyCoachHome(page, locale);
          const portrait = home.locator('[data-my-coach-human-card="andrey-litvinov"] img');
          await expect(portrait).toHaveCount(1);
          const image = await portrait.elementHandle();
          const source = new URL(await decodeReadyPoster(image, expect));
          assert.equal(source.origin, new URL(origin).origin, 'Human portrait remains a public local asset');
          assert.match(source.pathname, /^\/images\/holistic-house\/portrait-static\/andy-\d+-[a-f0-9]+\.webp$/, 'Human portrait must not require a runtime image transform');
          await page.evaluate(() => scrollTo(0, 0));
        }
        // The approved Home must not receive these private/reader route styles.
        if (path.startsWith('/?lang=') || path === '/es') {
          assert.equal(await hasScopedStyle(page, scopedReaderRule), false, 'Home must not load reader-specific CSS');
          assert.equal(await hasScopedStyle(page, scopedCabinetRule), false, 'Home must not load Cabinet-specific CSS');
        }
        if (path === '/en/client' || path === '/ru/client') {
          await expect(page.locator('main.cabinet-landing-shell')).toBeVisible();
          assert.equal(await hasScopedStyle(page, scopedCabinetRule), true, 'Cabinet route retains its actual stylesheet');
          assert.equal(await hasScopedStyle(page, scopedReaderRule), false, 'Cabinet must not load reader-specific CSS');
        }
        if (path.endsWith('/services')) {
          // The owner-approved default Support entry has only the program screen.
          await expect(page.locator('main[data-support-programs-only] [data-support-program-screen] [data-profile-space-dashboard]')).toBeVisible();
          await expect(page.locator('[data-assist-reiki-session]')).toHaveCount(0);
        }
        if (path.endsWith('/services?assist=quiz')) {
          // Keep the actual compatibility route's scoped synthetic outage gate.
          await expect(page.locator('main[data-support-programs-only]')).toHaveCount(0);
          await page.locator('[data-assist-reiki-session] [role="status"] button')
            .first().waitFor({ state: 'attached', timeout: 10000 });
        }
        const state = await page.evaluate(() => ({ lang: document.querySelector('main')?.lang, htmlLang: document.documentElement.lang, overflow: document.documentElement.scrollWidth - innerWidth, title: document.querySelector('h1')?.textContent, players: document.querySelectorAll('.site-video-player').length, iframesBeforeClick: document.querySelectorAll('.site-video-player iframe').length }));
        assert.equal(state.htmlLang, locale, 'Document language must match the visible page locale');
        assert.equal(state.lang || state.htmlLang, locale, 'Effective page language (including valid inheritance)');
        assert.ok(state.title?.trim(), 'Missing main heading');
        assert.ok(state.overflow <= 2, `Horizontal overflow ${state.overflow}px`);
        assert.equal(state.iframesBeforeClick, 0, 'Video must be poster-first');
        if (path.endsWith('/about')) {
          assert.equal(await page.locator('[data-consultation-capture="personal"]').count(), 1, 'About must contain one accessible personal consultation selector');
          assert.equal(await page.locator('.public-consultation-cta').count(), 0, 'About must not repeat the generic consultation CTA');
        }
        publicDiagnostics.lifecycle = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__publicAuditLifecycle') || '[]'));
        publicDiagnostics.statsFetch = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__catalogStatsDiagnostic') || '[]'));
        publicDiagnostics.checkpoints.push({ type: 'assert', path, time: Date.now(), state: await page.evaluate(() => ({ probe: window.__publicAuditProbe, url: location.href, readyState: document.readyState, hydrated: history.pushState.toString().includes('__NA') })) });
        assert.deepEqual(errors, [], 'Unexpected page JS error');
        assert.deepEqual(publicDiagnostics.lifecycle.filter(event => ['window-error', 'unhandled-rejection'].includes(event.type)), [], 'No uncaught errors in public documents');
        // Snapshot the expected elements so index shifts or removed posters
        // cannot reduce coverage. Each same element must load and strictly decode.
        const posters = page.locator('.site-video-poster');
        const posterImages = await posters.elementHandles();
        const posterWarnings = [];
        console.info('[release-reaudit] strict poster decode count=' + posterImages.length + ' ' + path);
        for (const [posterIndex, image] of posterImages.entries()) {
          await expect(posters).toHaveCount(posterImages.length);
          try {
            await decodeReadyPoster(image, expect);
          } catch (error) {
            // Only a still-pending, allowlisted third-party thumbnail in WebKit is
            // nonblocking. Broken images, renderer bugs and first-party posters
            // remain fatal. Keep the observation in the release evidence.
            if (engine !== 'webkit' || !isTransientYouTubePosterTimeout(error)) throw error;
            const warning = { type: 'youtube-thumbnail-network-timeout', engine, width, path,
              poster: posterIndex + 1, origin: error.posterDiagnostic.current.origin,
              sourcePath: error.posterDiagnostic.current.pathname };
            posterWarnings.push(warning);
            console.warn('[release-reaudit] NON_BLOCKING_EXTERNAL_POSTER ' + JSON.stringify(warning));
            continue;
          }
          console.info('[release-reaudit] decoded poster ' + (posterIndex + 1) + '/' + posterImages.length + ' ' + path);
        }
        await expect(posters).toHaveCount(posterImages.length);
        if (['/en/about', '/es/about', '/books/maya-tradition'].includes(path)) {
          await page.evaluate(() => scrollTo(0, 0));
          console.info('[release-reaudit] capture screenshot ' + path);
          // The four-volume Maya hub gets a real viewport image instead of an
          // unbounded, memory-intensive full-page WebKit stitched screenshot.
          // Its rendered DOM, poster decode and locale/CSP assertions remain fatal.
          await page.screenshot({
            path: `${evidence}/${label}-${engine}-${width}-${path.replaceAll('/', '_')}.png`,
            fullPage: path !== '/books/maya-tradition', timeout: 15000,
          });
          console.info('[release-reaudit] captured screenshot ' + path);
        }
        await settlePublicDocument('before-next-navigation');
        assert.deepEqual(errors, [], 'No page errors after public poster decoding and scrolling');
        publicStage = 'before-next-navigation:lifecycle-read';
        publicDiagnostics.lifecycle = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__publicAuditLifecycle') || '[]'));
        assert.deepEqual(publicDiagnostics.lifecycle.filter(event => ['window-error', 'unhandled-rejection'].includes(event.type)), [], 'No uncaught errors before leaving the public document');
        return { ...state, posterWarnings };
      });
      if (!routePassed) {
        // Keep the original failed check authoritative before any browser cleanup.
        publicDiagnostics.firstFailure ??= publicRouteFailureSummary(results.at(-1), { origin, stage: publicStage });
        publicDiagnostics.checkpoints.push({ type: 'route-failure', stage: publicStage, path, time: Date.now() });
        try {
          console.error('[release-reaudit] PUBLIC_ROUTE_FAILURE ' + JSON.stringify({
            schema: 'HH_PUBLIC_ROUTE_FAILURE_V1', engine, width,
            firstFailure: publicDiagnostics.firstFailure,
          }));
        } catch { /* Console diagnostics cannot replace the original failed check. */ }
        // Preserve host evidence synchronously even if the renderer never replies.
        try {
          captureHostResources('first-failed-check');
          writeFileSync(evidence + '/' + label + '-' + engine + '-' + width + '-first-failure.json', JSON.stringify({
            schema: 'HH_PUBLIC_ROUTE_FAILURE_V1', engine, width,
            firstFailure: publicDiagnostics.firstFailure,
            browserEvents: publicDiagnostics.browserEvents.slice(-16),
            hostResources: publicDiagnostics.hostResources.slice(-4),
          }, null, 2));
        } catch {
          try { console.error('[release-reaudit] FIRST_FAILURE_EVIDENCE_WRITE_FAILED'); } catch {}
        }
        const failedPage = page;
        const retired = { path, lifecycle: null, statsFetch: null,
          pendingRequests: publicPageState.pendingPublicRequests.size, outcomes: {} };
        publicDiagnostics.retiredDocuments ??= [];
        publicDiagnostics.retiredDocuments.push(retired);
        publicStage = 'failed-route-retirement:diagnostics';
        let observed = null;
        retired.outcomes.diagnostics = await boundedBestEffort(async () => {
          observed = await failedPage.evaluate(readPublicDocumentDiagnostics);
        });
        if (retired.outcomes.diagnostics === 'completed') {
          retired.lifecycle = observed.lifecycle;
          retired.statsFetch = observed.statsFetch;
        }
        publicStage = 'failed-route-retirement:close';
        retired.outcomes.close = await boundedBestEffort(() => failedPage.close());
        if (retired.outcomes.close !== 'completed') {
          throw Object.assign(new Error(publicDiagnostics.firstFailure.error.message),
            { name: publicDiagnostics.firstFailure.error.name });
        }
        publicStage = 'failed-route-retirement:replacement';
        let replacement = null, acceptReplacement = true;
        retired.outcomes.replacement = await boundedBestEffort(async () => {
          const next = await createPublicPage();
          if (acceptReplacement) replacement = next;
          else await boundedBestEffort(() => next.page.close());
        });
        acceptReplacement = false;
        if (retired.outcomes.replacement !== 'completed' || !replacement) {
          // A deadline may win just before the result becomes locally available.
          if (replacement) await boundedBestEffort(() => replacement.page.close());
          throw Object.assign(new Error(publicDiagnostics.firstFailure.error.message),
            { name: publicDiagnostics.firstFailure.error.name });
        }
        // Only this completed operation may adopt a new document. Late promises
        // may retire their own page, never overwrite the active page or errors.
        publicPageState = replacement;
        page = publicPageState.page;
        errors = publicPageState.errors;
      }
      clearTimeout(routeTimer);
    }
    await page.goto(origin + '/en/about', { waitUntil: 'networkidle' });
    const menu = page.locator('.site-language-menu');
    const trigger = page.locator('.site-language-menu-trigger');
    await check('menu-escape', { engine, width }, async () => {
      await trigger.click();
      assert.equal(await menu.evaluate(el => el.open), true);
      for (const option of await menu.locator('[lang]').all()) {
        assert.ok(await option.evaluate(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        }), 'Open menu option must be visible, unclipped and clickable');
      }
      await page.screenshot({ path: `${evidence}/${label}-menu-${engine}-${width}.png` });
      await page.keyboard.press('Escape');
      assert.equal(await menu.evaluate(el => el.open), false, 'Escape must dismiss the language menu');
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true, 'Focus must return to the trigger');
    });
    await check('menu-outside', { engine, width }, async () => {
      if (!await menu.evaluate(el => el.open)) await trigger.click();
      await page.locator('h1').first().click();
      assert.equal(await menu.evaluate(el => el.open), false, 'Click outside must dismiss the menu');
    });
    await check('menu-current-selection', { engine, width }, async () => {
      if (!await menu.evaluate(el => el.open)) await trigger.click();
      await menu.locator('[lang="en"]').click();
      await page.waitForTimeout(300);
      assert.equal(await menu.evaluate(el => el.open), false, 'Selection must dismiss the menu');
    });
    for (const locale of ['ru', 'es', 'en']) {
      await check('about-language-navigation', { engine, width, locale }, async () => {
        await trigger.click();
        await menu.locator(`[lang="${locale}"]`).click();
        await expect(page).toHaveURL(origin + `/${locale}/about`);
        await expect(page.locator('main').first()).toHaveAttribute('lang', locale);
        await expect(page.locator('.site-language-menu')).not.toHaveAttribute('open', '');
      });
    }
    await page.goto(origin + '/books/maya-tradition', { waitUntil: 'networkidle' });
    for (const locale of ['ru', 'en']) {
      await check('maya-language-navigation', { engine, width, locale }, async () => {
        await page.locator('.site-language-menu-trigger').click();
        await page.locator(`.site-language-menu [lang="${locale}"]`).click();
        await expect(page).toHaveURL(origin + `/books/maya-tradition?lang=${locale}`);
        await expect(page.locator('main').first()).toHaveAttribute('lang', locale);
        await expect(page.locator(`main ol a[href^="/${locale}/books/"]`)).toHaveCount(4);
      });
    }
    for (const locale of ['en', 'ru', 'es']) {
      await check('home-and-paid-consultation-entry', { engine, width, locale }, async () => {
        // Isolate the cross-document booking journey from public audit telemetry.
        const bookingPage = await context.newPage();
        try {
          const home = locale === 'en' ? '/' : '/' + locale;
          const destination = '/' + locale + '/services?consultation=1#consultation';
          await bookingPage.goto(origin + home, { waitUntil: 'domcontentloaded', timeout: 35000 });
          await verifyMyCoachHome(bookingPage, locale);
          const support = bookingPage.locator('[data-hh-unified-dock] [data-unified-dock-item="services"]');
          await expect(support).toHaveAttribute('href', '/' + locale + '/services');
          if (await support.isVisible()) {
            await support.click();
            await expect(bookingPage).toHaveURL(origin + '/' + locale + '/services');
          }
          // The owner retired the Home booking button. Keep the actual paid
          // offer and its explicit compatibility URL under independent test.
          await bookingPage.goto(origin + destination, { waitUntil: 'domcontentloaded', timeout: 35000 });
          await expect(bookingPage).toHaveURL(origin + destination, { timeout: 35000 });
          const panel = bookingPage.locator('[data-services-unified-panel="consultation"]');
          await expect(panel).toHaveAttribute('data-expanded', 'true', { timeout: 20000 });
          const booking = panel.locator('#consultation[data-consultation-capture="service"]');
          await expect(booking).toBeVisible();
          await expect(booking.locator('[data-service-product]')).toHaveCount(2);
          await expect(booking.locator('h2')).toBeInViewport({ timeout: 10000 });
          return { myCoachHome: true, realPaidOffer: true, explicitConsultationEntry: true, paymentsOrBookingsMade: false };
        } finally { await bookingPage.close(); }
      });
      await check('consultation-safe-handoff', { engine, width, locale }, async () => {
        await page.goto(origin + `/${locale}/about`, { waitUntil: 'networkidle' });
        const capture = page.locator('[data-consultation-capture="personal"]');
        await expect(capture).toHaveCount(1);
        await expect(capture.locator('[role="group"] button')).toHaveCount(4);
        assert.equal(await capture.locator('form, input, textarea').count(), 0, 'Personal details must not be required');
        // Personal topics start the free internal assessment. WhatsApp is reserved
        // for paid service enquiries, not this first step of the free flow.
        const action = capture.locator('[data-consultation-action]');
        const assertFreeUrl = raw => {
          const target = new URL(raw, origin);
          assert.equal(target.origin, origin);
          assert.equal(target.pathname, `/${locale}/services/free-situation-review`);
          assert.deepEqual([...target.searchParams.keys()], ['topic'], 'Only the non-sensitive topic may be in the URL');
          return target;
        };
        const originalUrl = assertFreeUrl(await action.getAttribute('href'));
        assert.equal(originalUrl.searchParams.get('topic'), 'personal');
        assert.equal(await capture.locator('[data-contact-channel="whatsapp"]').count(), 0);
        for (const [index, topic] of ['goal', 'business', 'wellbeing'].entries()) {
          const selected = capture.locator('[role="group"] button').nth(index + 1);
          await selected.click();
          await expect(selected).toHaveAttribute('aria-pressed', 'true');
          await expect(action).toHaveAttribute('data-consultation-action', topic);
          assert.equal(assertFreeUrl(await action.getAttribute('href')).searchParams.get('topic'), topic);
        }
        await capture.locator('[role="group"] button').nth(0).click();
        await expect(action).toHaveAttribute('data-consultation-action', 'personal');
        assert.equal(assertFreeUrl(await action.getAttribute('href')).href, originalUrl.href, 'Resetting topic must restore the original destination');
        assert.equal(await capture.locator('[data-contact-channel="telegram"]').count(), 0);
        return { messageSent: false, privateFieldsAbsent: true, changingTopicRebuildsUrl: true, freeAssessmentInternal: true };
      });
      await check('paid-imagery-consultation-messenger-only-handoff', { engine, width, locale }, async () => {
        const paidPage = await context.newPage();
        try {
          await paidPage.goto(origin + `/${locale}/services/imagery-therapy`, { waitUntil: 'networkidle' });
          const capture = paidPage.locator('[data-service-visual-screen="final-capture"]');
          await expect(capture).toHaveCount(1);
          const intake = capture.locator('[data-messenger-only-intake]');
          await expect(intake).toHaveCount(1);
          // Current site policy deliberately avoids typed email/phone capture:
          // a messenger link click alone is not a verified conversation.
          await expect(intake.locator('form, input, textarea')).toHaveCount(0);
          const formats = intake.locator('select[data-messenger-offer-format]');
          await expect(formats).toHaveCount(1);
          await expect(formats.locator('option[value="30-min"]')).toContainText('€50');
          await expect(formats.locator('option[value="60-min"]')).toContainText('€100');
          await formats.selectOption('60-min');
          await expect(formats).toHaveValue('60-min');
          await formats.selectOption('30-min');
          await expect(formats).toHaveValue('30-min');
          const channels = intake.locator('a[data-messenger-only-channel]');
          await expect(channels).toHaveCount(2);
          // Each channel attribute is on the anchor itself, not a nested child.
          const whatsapp = intake.locator('a[data-messenger-only-channel="whatsapp"]');
          const telegram = intake.locator('a[data-messenger-only-channel="telegram"]');
          for (const link of [whatsapp, telegram]) {
            await expect(link).toHaveAttribute('target', '_blank');
            await expect(link).toHaveAttribute('rel', /noopener/);
            await expect(link).toHaveAttribute('rel', /noreferrer/);
            await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer');
            const href = new URL(await link.getAttribute('href'));
            assert.ok(href.protocol === 'https:', 'Messenger handoff must use HTTPS');
            assert.ok(['wa.me', 'api.whatsapp.com', 't.me', 'telegram.me'].includes(href.hostname),
              'Only approved WhatsApp or Telegram destinations are allowed');
          }
          assert.equal(await capture.locator('a[data-compact-channel], form[data-compact-lead-form]').count(), 0,
            'Legacy contact capture and CRM-confirmation controls must not appear in messenger-only mode');
          const free = capture.locator(`a[href="/${locale}/services/free-situation-review"]`);
          await expect(free).toHaveCount(1);
          return {
            messageSent: false,
            contactFieldsAbsent: true,
            paidPricesVerified: true,
            bothChannelsVerified: true,
            secureExternalHandoff: true,
            freeAssessmentInternal: true,
          };
        } finally { await paidPage.close(); }
      });
    }
    if (width === 390) {
      if (['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) {
        await check('csp-history-provenance', { engine, width }, () => verifyHistoryProvenance({ browser, origin, evidencePath: `${evidence}/${label}-csp-${engine}-provenance.json` }));
      }
      for (const readiness of ['rapid-history', 'loaded-history']) {
      await check('csp-navigation-and-history', { engine, width, readiness }, async () => {
        // New context isolates document policies and service-worker caching. This
        // checks real navigation/CSP enforcement, not third-party video decoding.
        // Preserve Playwright's supported lifecycle in this functional matrix.
        // Actual persisted restoration is verified separately through raw CDP:
        // https://playwright.dev/docs/navigations#backforward-cache-bfcache
        const cspBrowser = browser;
        const cspContext = await cspBrowser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
        const pageShows = [];
        const cspErrors = [];
        const navigationCancellations = [];
        const failedRequests = [];
        const bfcacheNotUsed = [];
        let interruptedDocumentProbe;
        let lifecycleTrace = [];
        let historyPhase = 'initial';
        let cspCheckFailed = false;
        await cspContext.exposeBinding('__recordCspPageShow', (_source, state) => pageShows.push({ phase: historyPhase, ...state }));
        await cspContext.addInitScript(() => {
          if (window.top !== window) return;
          // Register before application scripts so its capture listener cannot
          // hide the persisted event when replacing an interrupted router.
          window.__cspInitDocumentProbe = crypto.randomUUID();
          // Synchronous same-origin storage survives an immediate document
          // replacement; the asynchronous exposed binding alone may be lost.
          const record = (type, extra = {}) => {
            const navigation = performance.getEntriesByType('navigation')[0];
            const state = { type, time: performance.timeOrigin + performance.now(), documentProbe: window.__cspInitDocumentProbe, url: location.href, readyState: document.readyState, visibilityState: document.visibilityState, documentClass: document.body?.dataset.cspClass, navigationEntryKey: window.navigation?.currentEntry?.key ?? null, ownsHistoryEntry: window.__hhOwnsHistoryEntry?.() ?? null, notRestoredReasons: navigation?.notRestoredReasons?.toJSON?.() ?? null, ...extra };
            const entries = JSON.parse(sessionStorage.getItem('__cspLifecycleTrace') || '[]');
            entries.push(state);
            sessionStorage.setItem('__cspLifecycleTrace', JSON.stringify(entries));
            return state;
          };
          record('init');
          document.addEventListener('securitypolicyviolation', event => {
            let blockedPath = null;
            try {
              const blocked = new URL(event.blockedURI, location.origin);
              if (blocked.origin === location.origin && blocked.pathname === '/api/test-catalog/stats' && !blocked.search) blockedPath = blocked.pathname;
            } catch { /* Do not retain unrecognized URLs. */ }
            record('policy-violation', { directive: event.effectiveDirective, disposition: event.disposition, blockedPath });
          }, true);
          // Observe actual uncaught errors independently of WebKit's console
          // diagnostics, which Playwright also exposes through pageerror.
          window.addEventListener('error', event => {
            if (event instanceof ErrorEvent) record('window-error', { message: event.message, filename: event.filename, line: event.lineno });
            else record('resource-error', { targetTag: event.target?.tagName, resourceUrl: event.target?.currentSrc || event.target?.src || event.target?.href });
          }, true);
          window.addEventListener('unhandledrejection', event => record('unhandled-rejection', { message: String(event.reason?.message || event.reason) }), true);
          window.addEventListener('pageshow', event => {
            const state = record('pageshow', { persisted: event.persisted });
            void window.__recordCspPageShow(state);
          }, true);
          window.addEventListener('pagehide', event => record('pagehide', { persisted: event.persisted }), true);
          window.addEventListener('popstate', () => record('popstate'), true);
          window.navigation?.addEventListener('currententrychange', event => record('currententrychange', { navigationType: event.navigationType }));
          window.addEventListener('load', () => record('load'), true);
          document.addEventListener('DOMContentLoaded', () => record('domcontentloaded'), true);
          document.addEventListener('visibilitychange', () => record('visibilitychange'), true);
          // Passive synchronous stack capture identifies who issued competing
          // hard replaces. Do not wrap Location/history or cancel navigation:
          // either would change the WebKit race this audit is measuring.
          window.navigation?.addEventListener('navigate', event => {
            record('navigate', {
              destination: event.destination.url,
              sameDocument: event.destination.sameDocument,
              navigationType: event.navigationType,
              cancelable: event.cancelable,
              canIntercept: event.canIntercept,
              userInitiated: event.userInitiated,
              defaultPrevented: event.defaultPrevented,
              sourceElementTag: event.sourceElement?.tagName ?? null,
              initiatorStack: new Error('CSP navigation initiator').stack,
            });
          });
        });
        await cspContext.addInitScript({ content: cspFetchTelemetrySource() });
        await cspContext.addInitScript({ content: catalogStatsDiagnosticSource() });
        const cspPage = await cspContext.newPage();
        const requestTelemetry = [];
        const statsResponses = [];
        attachCatalogStatsResponseDiagnostic(cspPage, origin, statsResponses);
        attachCspRequestTelemetry(cspPage, origin, requestTelemetry);
        const navigationTrace = [];
        const nativeHistoryCancellations = [];
        const traverseHistory = async (direction, pathname, policy, landmark) => {
          const target = origin + pathname;
          const from = cspPage.url();
          const traceStart = navigationTrace.length;
          await traverseCspHistory({ page: cspPage, direction, engine, readiness, sourceUrl: from,
            verifyArrival: async () => {
              assert.notEqual(from, target, 'A native traversal must leave the previous entry');
              await expect(cspPage).toHaveURL(target, { timeout: 20000 });
              await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', policy, { timeout: 20000 });
              await expect(cspPage.locator(landmark).first()).toBeVisible({ timeout: 20000 });
              await expect.poll(() => navigationTrace.slice(traceStart).includes(target),
                { timeout: 20000, message: 'Cancelled waiter must have actual target frame navigation' }).toBe(true);
              await expect.poll(async () => {
                try {
                  return await cspPage.evaluate(({ target, policy, landmark }) =>
                    location.href === target && document.readyState !== 'loading' &&
                    document.body?.dataset.cspClass === policy && !!document.querySelector(landmark),
                    { target, policy, landmark });
                } catch (error) {
                  if (/Execution context was destroyed, most likely because of a navigation/.test(String(error?.message))) return false;
                  throw error;
                }
              }, { timeout: 20000, message: 'Verify the replacement document, not the cancelled waiter' }).toBe(true);
            },
            onCancellation: record => nativeHistoryCancellations.push({ ...record, phase: historyPhase, from, target }),
          });
        };
        const waitForDocument = async () => {
          if (readiness !== 'loaded-history') return;
          await cspPage.waitForLoadState('load');
          // The pinned Next app router installs this wrapper in its hydration
          // effect. A parsed SSR body alone does not prove listener readiness.
          if (await cspPage.locator('body[data-fast-home]').count()) {
            await expect.poll(() => cspPage.evaluate(() => document.documentElement.dataset.homeInteractive === 'true')).toBe(true);
          } else {
            await expect.poll(() => cspPage.evaluate(() => history.pushState.toString().includes('__NA'))).toBe(true);
          }
          // A WebKit Back/Forward restore can start a second, mandatory full
          // document navigation when the CSP boundary rejects a foreign router
          // history tree. Do not evaluate the outgoing document while it is
          // being replaced. Retry ONLY that transient navigation race; the
          // actual CSP, JS-error and history assertions below remain fatal.
          await expect.poll(async () => {
            let settled;
            try {
              settled = await cspPage.evaluate(() => new Promise(resolve =>
                requestAnimationFrame(() => requestAnimationFrame(() => resolve({
                  href: location.href, readyState: document.readyState,
                  policy: document.body?.dataset.cspClass,
                })))));
            } catch (error) {
              if (engine === 'webkit' &&
                  /Execution context was destroyed, most likely because of a navigation/.test(String(error?.message)))
                return false; // A navigation is in flight, NOT a successful check.
              throw error;
            }
            const pathname = new URL(settled.href).pathname;
            const expectedPolicy = pathname === '/en/academy/reiki/tantra-reiki'
              ? 'tantra-media'
              : pathname === '/en/my-coach'
                ? 'coach-practice-media'
                : ['/en/client/tests', '/en/app/portrait'].includes(pathname)
                  ? 'private' : 'public-video';
            return settled.href === cspPage.url() && settled.readyState === 'complete'
              && settled.policy === expectedPolicy;
          }, { timeout: 20000, message: 'After history traversal wait for the final loaded document and matching CSP' }).toBe(true);
        };
        if (engine === 'chromium') {
          const cdp = await cspContext.newCDPSession(cspPage);
          cdp.on('Page.backForwardCacheNotUsed', state => bfcacheNotUsed.push({ phase: historyPhase, ...state }));
          await cdp.send('Page.enable');
        }
        cspPage.on('requestfailed', request => failedRequests.push({ phase: historyPhase, url: request.url(), method: request.method(), error: request.failure()?.errorText }));
        cspPage.on('framenavigated', frame => { if (frame === cspPage.mainFrame()) navigationTrace.push(frame.url()); });
        cspPage.on('pageerror', error => { cspErrors.push({ phase: historyPhase, time: Date.now(), message: error.message, stack: error.stack }); navigationTrace.push('JS: ' + error.message); });
        await cspPage.route('https://app.heygen.com/embeds/**', route => route.fulfill({ contentType: 'text/html', body: '<p data-csp-probe>Allowed embed reached</p>' }));
        try {
          await cspPage.goto(origin + '/en/about', { waitUntil: 'networkidle' });
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          await cspPage.locator('#psychic-alchemy-video button').click();
          await expect(cspPage.frameLocator('#psychic-alchemy-video iframe').locator('[data-csp-probe]')).toBeVisible();
          await cspPage.evaluate(() => { window.__cspDocumentProbe = 'same-public-document'; });
          await cspPage.locator('.site-main-menu-trigger').click();
          await cspPage.locator('.site-main-menu-more [data-nav-item="services"]').click();
          await expect(cspPage).toHaveURL(origin + '/en/services');
          await expect(cspPage.locator('main')).toHaveClass(/services-shell/);
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe), 'same-public-document', 'Same-policy links must retain soft navigation');
          // The unified dock opens My Page. The Discover link then crosses into the private cabinet.
          const profileLink = cspPage.locator('[data-hh-unified-dock] [data-unified-dock-item="profile"]');
          await expect(profileLink).toHaveAttribute('href', '/en/my-page');
          await profileLink.click();
          await expect(cspPage).toHaveURL(origin + '/en/my-page');
          await expect(cspPage.locator('[data-universal-my-page]')).toBeVisible();
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          const myPageApi = origin + '/api/app/my-page';
          const anonymous = await cspPage.request.get(myPageApi, { maxRedirects: 0 });
          let myPageGuestFixtureUsed = false;
          if (anonymous.status() === 503) {
            // CI without account infrastructure must first prove the real API failed closed.
            assertSyntheticLoopback(origin);
            assert.deepEqual(await anonymous.json(), { error: 'APP_UNAVAILABLE' });
            const unavailable = cspPage.locator('[data-my-page-public-fallback="error"]');
            await expect(unavailable).toBeVisible();
            await expect(cspPage.locator('[data-my-page-private-feed]')).toHaveCount(0);
            const signedOut = route => route.request().method() === 'GET'
              ? route.fulfill({ status: 401, contentType: 'application/json', headers: { 'cache-control': 'no-store' },
                body: JSON.stringify({ error: 'SIGN_IN_REQUIRED' }) })
              : route.abort();
            await cspPage.route(myPageApi, signedOut);
            try {
              await unavailable.getByRole('button', { name: 'Try again', exact: true }).click();
              await expect(cspPage.locator('[data-my-page-public-fallback="guest"] [data-my-page-google]')).toBeVisible();
              myPageGuestFixtureUsed = true;
            } finally { await cspPage.unroute(myPageApi, signedOut); }
          } else {
            assert.equal(anonymous.status(), 401, 'Anonymous API must reject the request without redirecting');
            assert.deepEqual(await anonymous.json(), { error: 'SIGN_IN_REQUIRED' });
          }
          await expect(cspPage.locator('[data-my-page-public-fallback="guest"] [data-my-page-google]')).toBeVisible();
          await expect(cspPage.locator('[data-my-page-private-feed]')).toHaveCount(0);
          const courseCatalog = cspPage.locator('[data-my-page-course-catalog]');
          await expect(courseCatalog).toBeVisible();
          await expect(courseCatalog).toHaveAttribute('href', '/en/my-coach/programs');
          const discover = cspPage.locator('[data-my-page-discover]');
          await expect(discover).toHaveAttribute('href', '/en/app/portrait');
          await discover.click();
          await expect(cspPage).toHaveURL(origin + '/en/app/portrait');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'private');
          await waitForDocument();
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe), undefined, 'Public to private Profile must load a new document');
           // My Space Today is the approved Profile entry; anonymous visitors
           // get a public tests link, never private account content.
           const guestProfile = cspPage.locator('[data-cabinet-guest-overview]');
           await expect(guestProfile).toBeVisible();
           await expect(guestProfile.locator('a[href="/en/client/tests"]')).toBeVisible();
           // Guest cabinet has no signed-in Today tab; the secured boundary and guest link above are the assertions.
           await expect(cspPage.locator('[data-profile-tests-first], [data-my-tests-dashboard], [data-profile-results-archive]')).toHaveCount(0);
           await expect(cspPage.locator('.mobile-bottom-navigation')).toHaveCount(0);
          await cspPage.evaluate(() => { window.__cspDocumentProbe = 'private-profile-before-public-builder'; });
          // The builder is now a separate public route. Exercise the real
          // private-to-public CSP boundary with a fresh document navigation.
          await cspPage.goto(origin + '/en/personality-profiles', { waitUntil: 'domcontentloaded' });
          await expect(cspPage).toHaveURL(origin + '/en/personality-profiles');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe), undefined, 'Private Profile to public builder must load a new document');
          await expect(cspPage.locator('[data-profile-direct-tests]')).toBeVisible();
          await cspPage.evaluate(() => { window.__cspDocumentProbe = 'public-builder-before-private-tests'; });
          await cspPage.locator('[data-profile-direct-tests]').click();
          await expect(cspPage).toHaveURL(origin + '/en/client/tests');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'private');
          await waitForDocument();
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe), undefined, 'Public tests to private must load a new document');
          await cspPage.evaluate(() => {
            window.__cspViolations = [];
            document.addEventListener('securitypolicyviolation', event => window.__cspViolations.push(event.effectiveDirective));
            const frame = document.createElement('iframe');
            frame.src = 'https://app.heygen.com/embeds/csp-private-probe';
            document.body.append(frame);
          });
          await expect.poll(() => cspPage.evaluate(() => window.__cspViolations.includes('frame-src'))).toBe(true);
          // Private test discovery uses the single seven-destination unified
          // dock; the retired bottom navigation must NOT mount a second bar.
          // Keep the real CSP, Profile destination and Back/Forward checks.
          const discoveryBottom = cspPage.locator('[data-hh-unified-dock]');
          await expect(discoveryBottom).toBeVisible();
          await expect(discoveryBottom.locator('[data-unified-dock-item]')).toHaveCount(7);
          await expect(discoveryBottom.locator('[data-unified-dock-item="profile"]')).toHaveAttribute('href', '/en/my-page');
          await expect(cspPage.locator('.mobile-bottom-navigation')).toHaveCount(0);
          const privateContext = await cspBrowser.newContext({viewport:{width,height:900}, serviceWorkers: 'block'});
          await privateContext.route('**/api/**', route => ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
          const privatePage = await privateContext.newPage();
          privatePage.on('pageerror', error => cspErrors.push({ phase: 'anonymous-private-account', time: Date.now(), message: error.message, stack: error.stack }));
          try {
            await assertAnonymousPrivateNavigation(privatePage);
          } finally { await privateContext.close(); }
          // Leave discovery through its visible header wordmark, then use the
          // public About content link to preserve the cross-policy history test.
          await cspPage.evaluate(() => { window.__cspDocumentProbe = 'private-before-home'; });
          const privateWordmark = cspPage.locator('.house-header--services a[data-hh-site-brand="en"]');
          await expect(privateWordmark).toHaveCount(1);
          await expect(privateWordmark).toBeVisible();
          await expect(privateWordmark).toHaveAttribute('href', '/en/my-coach');
          await privateWordmark.click();
          await assertCspPublicHome(cspPage);
          await waitForDocument();
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe), undefined, 'Leaving private must load a new public document');
          await cspPage.evaluate(() => { window.__cspDocumentProbe = 'public-home-before-about'; });
          // My Coach and the programs-only Support mobile screen intentionally
          // have no visible legacy menu. Resources now opens Soul Alchemy.
          // Select the real Health tab and open the existing consultation disclosure,
          // then use its reviewed public service link and that page's About menu.
          await cspPage.locator('[data-hh-unified-dock] [data-unified-dock-item="services"]').click();
          await expect(cspPage).toHaveURL(origin + '/en/services');
          await waitForDocument();
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe),undefined,'Leaving My Coach removes the media-only policy with a fresh document');
          const healthPath = '/en/services?track=wu-xing';
          const healthTab = cspPage.locator('[data-alchemy-track-tab="wu-xing"]');
          await expect(healthTab).toHaveCount(1);
          await expect(healthTab).toBeVisible();
          await expect(healthTab).toHaveAttribute('href', healthPath);
          await healthTab.click();
          await expect(cspPage).toHaveURL(origin + healthPath);
          await expect(healthTab).toHaveAttribute('aria-current', 'page');
          await expect(cspPage.locator('[data-profile-space-dashboard]')).toHaveAttribute('data-alchemy-track', 'wu-xing');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await cspPage.evaluate(() => { window.__cspDocumentProbe = 'support-before-about'; });
          const individualServices = cspPage.locator('details[data-support-individual-therapy]');
          await expect(individualServices).toHaveCount(1);
          await expect(individualServices.locator('summary')).toBeVisible();
          await individualServices.locator('summary').click();
          await expect(individualServices).toHaveAttribute('open', '');
          // The catalogue and the permanent CTA must arrive in the same render.
          // Explicitly require the real loaded catalogue, not its timeout fallback.
          await expect(individualServices).toHaveAttribute('data-therapy-catalogue-state', 'ready', { timeout: 12000 });
          await expect(individualServices.locator('[data-goal-homeopathy-slides]')).toBeVisible();
          const publicServiceLink = individualServices.locator('[data-express-part="homeopathy"] a[href="/en/services/alchemy-of-soul"]');
          await expect(publicServiceLink).toHaveCount(1);
          await expect(publicServiceLink).toBeVisible();
          await cspPage.evaluate(() => {
            window.__hhResourceServiceClicks = [];
            for (const type of ['pointerdown', 'pointerup', 'click']) {
              document.addEventListener(type, event => {
                const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
                const rect = anchor?.getBoundingClientRect();
                window.__hhResourceServiceClicks.push({type, trusted:event.isTrusted, href:anchor?.getAttribute('href') || null,
                  x:event.clientX, y:event.clientY, rect:rect?{x:rect.x,y:rect.y,width:rect.width,height:rect.height}:null});
              }, {capture:true,once:true});
            }
          });
          await publicServiceLink.click();
          try {
            await expect(cspPage).toHaveURL(origin + '/en/services/alchemy-of-soul');
          } catch(error) {
            const evidence = await cspPage.evaluate(()=>window.__hhResourceServiceClicks).catch(()=>null);
            throw new Error(`${error.message}; resourceServiceClick=${JSON.stringify(evidence)}`);
          }
          const serviceClick=await cspPage.evaluate(()=>window.__hhResourceServiceClicks?.find(event=>event.type==='click'));
          assert.equal(serviceClick?.href,'/en/services/alchemy-of-soul');
          assert.equal(serviceClick?.trusted,true);
          await expect(cspPage.locator('main[data-core-service-detail="alchemy"][data-alchemy-soul-landing]')).toBeVisible();
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe),'support-before-about','Resources service stays same-policy');
          await expect(cspPage.locator('.site-main-menu-trigger')).toBeVisible();
          await cspPage.locator('.site-main-menu-trigger').click();
          const publicAbout = cspPage.locator('.site-main-menu-more [data-nav-item="about"]');
          await expect(publicAbout).toHaveCount(1);
          await expect(publicAbout).toBeVisible();
          await cspPage.evaluate(() => {
            window.__hhAboutClickEvidence = null;
            document.addEventListener('click', event => {
              const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
              window.__hhAboutClickEvidence = { href: link?.getAttribute('href') || null, trusted: event.isTrusted,
                tag: event.target instanceof Element ? event.target.tagName : null };
            }, { capture: true, once: true });
          });
          await publicAbout.click();
          try {
            await expect(cspPage).toHaveURL(origin + '/en/about', { timeout: 20000 });
          } catch (error) {
            const clickEvidence = await cspPage.evaluate(() => window.__hhAboutClickEvidence).catch(() => null);
            throw new Error(`${error.message}; aboutClick=${JSON.stringify(clickEvidence)}`);
          }
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe),
            'support-before-about', 'Resources service About preserves same-policy soft navigation');
          const actualAboutClick = await cspPage.evaluate(() => window.__hhAboutClickEvidence);
          assert.equal(actualAboutClick?.href, '/en/about');
          assert.equal(actualAboutClick?.trusted, true);
          await cspPage.locator('#psychic-alchemy-video button').click();
          await expect(cspPage.frameLocator('#psychic-alchemy-video iframe').locator('[data-csp-probe]')).toBeVisible();
          interruptedDocumentProbe = await cspPage.evaluate(() => window.__cspInitDocumentProbe);
          await cspPage.evaluate(() => { window.__cspDocumentProbe = 'before-tantra'; });
          // Next supports native history navigation; exercise the programmatic
          // fallback too, rather than relying only on the anchor interceptor.
          await cspPage.evaluate(() => history.pushState(null, '', '/en/academy/reiki/tantra-reiki'));
          await expect(cspPage).toHaveURL(origin + '/en/academy/reiki/tantra-reiki');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'tantra-media');
          await waitForDocument();
          assert.equal(await cspPage.evaluate(() => window.__cspDocumentProbe), undefined, 'Tantra media policy requires a fresh document');
          historyPhase = 'back-from-tantra';
          await traverseHistory('back', '/en/about', 'public-video', '#psychic-alchemy-video');
          await expect(cspPage).toHaveURL(origin + '/en/about');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          await expect.poll(() => cspPage.evaluate(() => window.__cspInitDocumentProbe), { message: 'Restored interrupted router must be replaced with a fresh document' }).not.toBe(interruptedDocumentProbe);
          historyPhase = 'back-to-resource-service';
          await traverseHistory('back', '/en/services/alchemy-of-soul', 'public-video', 'main[data-core-service-detail="alchemy"][data-alchemy-soul-landing]');
          await expect(cspPage).toHaveURL(origin + '/en/services/alchemy-of-soul');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          historyPhase = 'back-to-health-track';
          await traverseHistory('back', healthPath, 'public-video', '[data-alchemy-track="wu-xing"]');
          await expect(healthTab).toHaveAttribute('aria-current', 'page');
          await waitForDocument();
          historyPhase = 'back-to-support';
          await traverseHistory('back', '/en/services', 'public-video', 'main[data-support-programs-only]');
          await expect(cspPage).toHaveURL(origin + '/en/services');
          await waitForDocument();
          if (engine === 'webkit' && readiness === 'rapid-history') {
            // Back already reached the Services URL, but it may still be
            // rendered by the outgoing router while its mandatory document
            // replacement is pending. Do not issue the next native Back on
            // that document. This does not wait for Next hydration.
            await expect.poll(async () => {
              try {
                return await cspPage.evaluate(target =>
                  location.href === target &&
                  document.readyState !== 'loading' &&
                  document.body?.dataset.cspClass === 'public-video' &&
                  window.__hhOwnsHistoryEntry?.() === true,
                  origin + '/en/services');
              } catch (error) {
                if (/Execution context was destroyed, most likely because of a navigation/.test(String(error?.message))) return false;
                throw error;
              }
            }, { timeout: 20000, message: 'WebKit must finish owning the restored Services entry before the next Back' }).toBe(true);
          }
          historyPhase = 'back-to-public-home';
          await traverseHistory('back', '/en/my-coach', 'coach-practice-media', 'main[data-my-coach-catalog]');
          await assertCspPublicHome(cspPage);
          await waitForDocument();
          historyPhase = 'back-to-private';
          await traverseHistory('back', '/en/client/tests', 'private', '[data-hh-unified-dock]');
          await expect(cspPage).toHaveURL(origin + '/en/client/tests');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'private');
          await waitForDocument();
          const restoredDiscoveryBottom = cspPage.locator('[data-hh-unified-dock]');
          await expect(restoredDiscoveryBottom).toBeVisible();
          await expect(restoredDiscoveryBottom.locator('[data-unified-dock-item]')).toHaveCount(7);
          await expect(restoredDiscoveryBottom.locator('[data-unified-dock-item="profile"]')).toHaveAttribute('href', '/en/my-page');
          await expect(cspPage.locator('.mobile-bottom-navigation')).toHaveCount(0);
          historyPhase = 'forward-to-public-home';
          await traverseHistory('forward', '/en/my-coach', 'coach-practice-media', 'main[data-my-coach-catalog]');
          await assertCspPublicHome(cspPage);
          await waitForDocument();
          historyPhase = 'forward-to-support';
          await traverseHistory('forward', '/en/services', 'public-video', 'main[data-support-programs-only]');
          await expect(cspPage).toHaveURL(origin + '/en/services');
          await waitForDocument();
          historyPhase = 'forward-to-health-track';
          await traverseHistory('forward', healthPath, 'public-video', '[data-alchemy-track="wu-xing"]');
          await expect(healthTab).toHaveAttribute('aria-current', 'page');
          await waitForDocument();
          historyPhase = 'forward-to-resource-service';
          await traverseHistory('forward', '/en/services/alchemy-of-soul', 'public-video', 'main[data-core-service-detail="alchemy"][data-alchemy-soul-landing]');
          await expect(cspPage).toHaveURL(origin + '/en/services/alchemy-of-soul');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          historyPhase = 'forward-to-public';
          await traverseHistory('forward', '/en/about', 'public-video', '#psychic-alchemy-video');
          await expect(cspPage).toHaveURL(origin + '/en/about');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'public-video');
          await waitForDocument();
          historyPhase = 'forward-to-tantra';
          await traverseHistory('forward', '/en/academy/reiki/tantra-reiki', 'tantra-media', 'main');
          await expect(cspPage).toHaveURL(origin + '/en/academy/reiki/tantra-reiki');
          await expect(cspPage.locator('body')).toHaveAttribute('data-csp-class', 'tantra-media');
          await waitForDocument();
          // This marker observes existing URL/CSP assertions, without waiting.
          await cspPage.evaluate(() => {
            const allowed = ['/', '/en/about', '/en/services', '/en/services/alchemy-of-soul', '/en/academy/reiki/tantra-reiki'];
            if (!['127.0.0.1', 'localhost'].includes(location.hostname) || !allowed.includes(location.pathname) || location.search || location.hash) return;
            const key = '__cspRequestTelemetry';
            try {
              const entries = JSON.parse(sessionStorage.getItem(key) || '[]');
              if (entries.length >= 512) return;
              entries.push({ type: 'target-ready', path: location.pathname, rsc: false, documentProbe: window.__cspInitDocumentProbe, time: performance.timeOrigin + performance.now() });
              sessionStorage.setItem(key, JSON.stringify(entries));
            } catch { /* Diagnostic storage must not affect navigation. */ }
          });
          lifecycleTrace = await cspPage.evaluate(() => JSON.parse(sessionStorage.getItem('__cspLifecycleTrace') || '[]'));
          const unexplainedWindowErrors = lifecycleTrace.filter(event => {
            if (!['window-error', 'unhandled-rejection'].includes(event.type)) return false;
            const evidence = classifyRetiredLayoutChunk(event, { engine, readiness, origin, lifecycle: lifecycleTrace, failedRequests });
            if (evidence) navigationCancellations.push(evidence);
            return !evidence;
          });
          assert.deepEqual(unexplainedWindowErrors, [], 'No unexplained uncaught browser errors during CSP navigation');
          const evidenceFetches = await cspPage.evaluate(() => JSON.parse(sessionStorage.getItem('__cspRequestTelemetry') || '[]'));
          const unexpectedErrors = cspErrors.filter(error => {
            const attribution = classifyCspNavigationCancellation(error, { engine, readiness, origin, lifecycle: lifecycleTrace, fetchTelemetry: evidenceFetches });
            if (attribution) navigationCancellations.push(attribution);
            return !attribution;
          });
          if (readiness === 'loaded-history') assert.deepEqual(cspErrors, [], 'No page errors in the fully loaded navigation journey');
          assert.deepEqual(unexpectedErrors, [], 'No unexplained JavaScript diagnostics during CSP navigation');
          return { interruptedDocumentProbe, pageShows, cspErrors, navigationCancellations, nativeHistoryCancellations, myPageGuestFixtureUsed, bfcachePersistedVerified: false, samePolicySoftNavigation: true, privatePublicReload: true, privateBottomNavigationAbsent: true, publicTestsNavigationVerified: true, visibleWordmarkExit: true, publicHomeHistoryVerified: true, tantraReload: true, backForwardVerified: true, privateIframeBlocked: true, aboutRendererAllowed: true, providerResponseStubbed: true, decodedPlaybackClaimed: false };
        } catch (error) {
          cspCheckFailed = true;
          const state = await cspPage.evaluate(() => ({ url: location.href, documentClass: document.body.dataset.cspClass, documentReady: document.readyState })).catch(() => null);
          throw new Error(`${error.message}; document=${JSON.stringify(state)}; navigation=${JSON.stringify(navigationTrace)}; pageShows=${JSON.stringify(pageShows)}; cspErrors=${JSON.stringify(cspErrors)}`);
        } finally {
          // Keep full structured diagnostics even when check() bounds its message.
          lifecycleTrace = await cspPage.evaluate(() => JSON.parse(sessionStorage.getItem('__cspLifecycleTrace') || '[]')).catch(() => lifecycleTrace);
          const fetchTelemetry = await cspPage.evaluate(() => JSON.parse(sessionStorage.getItem('__cspRequestTelemetry') || '[]')).catch(() => []);
          const statsFetch = await cspPage.evaluate(() => JSON.parse(sessionStorage.getItem('__catalogStatsDiagnostic') || '[]')).catch(() => []);
          if (cspCheckFailed) {
            try {
              console.error('[release-reaudit] CSP_FAILURE_EVIDENCE ' + JSON.stringify(publicCspFailureSummary({
                engine, width, readiness, phase: historyPhase, origin, lifecycleTrace,
                requestTelemetry, fetchTelemetry, cspErrors, failedRequests, nativeHistoryCancellations,
                interruptedDocumentProbe,
              })));
            } catch { /* Console diagnostics must not replace the original failed check. */ }
          }
          writeFileSync(`${evidence}/${label}-csp-${engine}-${readiness}.json`, JSON.stringify({ statsResponses, statsFetch, requestTelemetry, fetchTelemetry, readiness, interruptedDocumentProbe, pageShows, lifecycleTrace, navigationTrace, cspErrors, navigationCancellations, nativeHistoryCancellations, failedRequests, bfcacheNotUsed }, null, 2));
          await cspContext.close(); if (cspBrowser !== browser) await cspBrowser.close();
        }
      });
      }
      if (engine === 'chromium') {
        await check('csp-bfcache-raw-cdp', { engine, width }, verifyCspBfcache);
      }
    }
    if (width === 390) {
      await check('translation-failure-invalid-response-and-recovery', { engine, width }, async () => {
        // Isolate network fixtures: service-worker-owned requests can bypass page.route.
        // The ordinary public, form and image audits retain service workers enabled.
        const translationContext = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
        const page = await translationContext.newPage();
        const networkErrors = [];
        page.on('requestfailed', request => networkErrors.push({ url: request.url(), error: request.failure()?.errorText }));
        page.on('pageerror', error => networkErrors.push({ error: error.message }));
        let mode = 'failure';
        const calls = { failure: 0, invalid: 0, success: 0 };
        let releaseInvalid;
        const invalidGate = new Promise(resolve => { releaseInvalid = resolve; });
        await page.route('**/api/public-translate', async route => {
          const phase = mode;
          calls[phase]++;
          const payload = route.request().postDataJSON();
          if (phase === 'failure') return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
          if (phase === 'invalid') await invalidGate;
          const translations = phase === 'invalid' ? [] : payload.texts.map((_, i) => `English test fixture ${i}`);
          // A sibling failed batch may already have cancelled this request.
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ translations }) }).catch(() => {});
        });
        try {
          await page.goto(origin + '/books/maya-mysteries?lang=en', { waitUntil: 'networkidle' });
          await expect.poll(() => calls.failure).toBeGreaterThan(0);
          await expect(page.locator('.reader-translation-error')).toBeVisible();
          const original = page.locator('.reader-content[lang="ru"]');
          assert.ok((await original.innerText()).length > 1000, 'Original must remain readable after service failure');
          mode = 'invalid';
          await page.getByRole('button', { name: 'Retry English translation' }).click();
          // Observe this retry's in-flight state, not the previous error still on screen.
          await expect.poll(() => calls.invalid).toBeGreaterThan(0);
          await expect(page.locator('.reader-translation-progress')).toBeVisible();
          releaseInvalid();
          await expect(page.locator('.reader-translation-error')).toBeVisible();
          assert.ok((await original.innerText()).length > 1000, 'Original must survive malformed translation');
          mode = 'success';
          await page.getByRole('button', { name: 'Retry English translation' }).click();
          await expect.poll(() => calls.success).toBeGreaterThan(0);
          await expect(page.locator('.reader-content[lang="en"]')).toBeVisible({ timeout: 20000 });
          await expect(page.locator('.reader-translation-error')).toHaveCount(0);
          return { translationServiceStubbed: true, paidCalls: 0, originalPreserved: true, retryVerified: true, fixtureServiceWorkersBlocked: true, calls };
        } catch (error) {
          await page.screenshot({ path: `${evidence}/${label}-translation-${engine}-failed.png` });
          throw new Error(`${error.message}; requests=${JSON.stringify(calls)}; networkErrors=${JSON.stringify(networkErrors)}; status=${await page.locator('[role="status"]').allTextContents()}`);
        } finally { releaseInvalid(); await translationContext.close(); }
      });
    }
    if (engine === 'chromium' && width === 390) {
      for (const book of volumes) {
        for (const [readerPath, locale] of [[`/en/books/${book}`, 'en'], [`/ru/books/${book}`, 'ru']]) {
          await check('maya-reader-and-images', { path: readerPath, locale }, async () => {
            const response = await page.goto(origin + readerPath, { waitUntil: 'domcontentloaded', timeout: 35000 });
            assert.equal(response.status(), 200);
            await page.locator('.reader-article').waitFor({ state: 'visible', timeout: 20000 });
            await expect.poll(() => hasScopedStyle(page, scopedReaderRule)).toBe(true);
            assert.equal(await hasScopedStyle(page, scopedCabinetRule), false, 'Book reader must not load Cabinet CSS');
            const language = await page.evaluate(() => ({ htmlLang: document.documentElement.lang, mainLang: document.querySelector('main')?.lang }));
            assert.equal(language.htmlLang, locale, 'Reader document language');
            assert.equal(language.mainLang, locale, 'Reader main language');
            assert.ok((await page.locator('.reader-article').innerText()).length > 1000, 'Source text must render');
            for (const src of await page.locator('.reader-shell img').evaluateAll(images => images.map(img => img.getAttribute('src')))) {
              const asset = new URL(src, origin);
              if (asset.origin === origin) media.add(asset.pathname);
            }
            const img = page.locator('.reader-cover img');
            await img.scrollIntoViewIfNeeded();
            await img.evaluate(el => el.decode());
            return { sourceVisible: true, ...language };
          });
        }
      }
    }
  } catch (error) {
    publicLaneFailed = true;
    throw error;
  } finally {
    const finalPage = page, teardown = {};
    publicDiagnostics.teardown = teardown;
    let evidenceError, evidenceWriteFailed = false;
    const persistDiagnostics = () => {
      try {
        writeFileSync(evidence + '/' + label + '-public-' + engine + '-' + width + '-diagnostics.json',
          JSON.stringify(publicDiagnostics, null, 2));
      } catch (error) {
        if (!evidenceWriteFailed) evidenceError = error;
        evidenceWriteFailed = true;
      }
    };
    // A failed diagnostics read must not withhold the last host-side snapshot.
    persistDiagnostics();
    let observed = null;
    teardown.diagnostics = await boundedBestEffort(async () => {
      observed = await finalPage.evaluate(readPublicDocumentDiagnostics);
    });
    if (teardown.diagnostics === 'completed') {
      if (observed.lifecycle !== null) publicDiagnostics.lifecycle = observed.lifecycle;
      if (observed.statsFetch !== null) publicDiagnostics.statsFetch = observed.statsFetch;
    }
    teardown.contextClose = await boundedBestEffort(() => context.close());
    teardown.browserClose = await boundedBestEffort(() => browser.close());
    persistDiagnostics();
    if (!publicLaneFailed && (evidenceWriteFailed || teardown.contextClose !== 'completed' || teardown.browserClose !== 'completed')) {
      if (publicDiagnostics.firstFailure) {
        throw Object.assign(new Error(publicDiagnostics.firstFailure.error.message),
          { name: publicDiagnostics.firstFailure.error.name });
      }
      if (evidenceWriteFailed) throw evidenceError;
      throw new Error('Release re-audit public browser cleanup did not complete');
    }
  }
}
if (label === 'local' && ['127.0.0.1', 'localhost'].includes(url.hostname)) {
  for (const browserType of [chromium, webkit]) {
    await check('about-player-hydration', { engine: browserType.name(), providerStubbed: true }, () => verifyAboutPlayerHydration(browserType, { origin, evidence, label }));
  }
}
// The existing 35-minute shared job repeatedly cancelled only the WebKit 390
// lane after the other three lanes completed and wrote browser evidence.
// Keep all four full browser passes on the same runner but avoid running
// four competing browsers against the same Next server simultaneously.
// Do not alter any assertions, CI gates or private/public test fixtures.
const browserLanes = [
  ['webkit', webkit, 390],
  ['webkit', webkit, 1365],
  ['chromium', chromium, 390],
  ['chromium', chromium, 1365],
];
for (const [engine, browserType, width] of browserLanes) {
  console.info("[release-reaudit] starting " + engine + "/" + width);
  await exercise(engine, browserType, width);
  console.info("[release-reaudit] finished " + engine + "/" + width);
}
const browser = await chromium.launch();
const context = await browser.newContext();
try {
  for (const locale of ['en', 'ru', 'es']) {
    for (const [path, policy] of [[`/${locale}/about`, 'public'], [`/${locale}/academy/reiki/tantra-reiki`, 'tantra'], [`/${locale}/client`, 'private']]) {
      await check('scoped-video-csp-headers', { path, policy }, async () => {
        const response = await context.request.get(origin + path);
        assert.equal(response.status(), 200);
        const csp = response.headers()['content-security-policy'];
        assert.ok(csp, 'Missing document policy');
        const directives = Object.fromEntries(csp.split(';').map(value => value.trim().split(/\s+/)).map(([name, ...values]) => [name, values]));
        assert.deepEqual(directives['frame-src'], policy === 'private' ? ["'none'"] : ['https://www.youtube-nocookie.com', 'https://app.heygen.com']);
        assert.deepEqual(directives['media-src'], policy === 'tantra' ? ["'self'", 'https://psitrends.com'] : ["'self'"]);
        for (const directive of ['object-src', 'base-uri', 'frame-ancestors']) assert.deepEqual(directives[directive], ["'none'"]);
        return { exactAllowlist: true, nativeMediaScoped: true };
      });
    }
  }
  await check('api-video-csp-restrictive', {}, async () => {
    const response = await context.request.get(origin + '/api/csp-regression-nonexistent');
    assert.equal(response.status(), 404);
    const csp = response.headers()['content-security-policy'] || '';
    assert.match(csp, /(?:^|;)\s*frame-src 'none'(?:;|$)/);
    assert.match(csp, /(?:^|;)\s*media-src 'self'(?:;|$)/);
    assert.doesNotMatch(csp, /youtube-nocookie|app\.heygen|psitrends/);
    return { privateDataRead: false, apiEmbedBlocked: true };
  });
  await check('consultation-SSR-privacy', {}, async () => {
    const response = await context.request.get(origin + '/en/about');
    const html = await response.text();
    assert.doesNotMatch(html, /<form[^>]*class="personal-consultation-form"/, 'Do not SSR an intake form');
    assert.doesNotMatch(html, /<input[^>]+name="(?:name|contact|request)"/, 'Do not request private contact details');
    return { noDefaultGET: true, noCompulsoryPersonalFields: true };
  });
  const paths = [...media];
  for (let i = 0; i < paths.length; i += 6) {
    await Promise.all(paths.slice(i, i + 6).map(path => check('reader-image-http', { path }, async () => {
      const response = await context.request.get(origin + path, { timeout: 20000 });
      assert.equal(response.status(), 200, 'Image HTTP status');
      assert.match(response.headers()['content-type'] || '', /^image\//);
      assert.ok((await response.body()).length > 100, 'Image must have content');
    })));
  }
  for (const path of ['/admin', '/admin/clients', '/admin/consultations/new']) {
    await check('admin-anonymous', { path }, async () => {
      const response = await context.request.get(origin + path);
      assert.match(response.url(), /\/admin\/login$/);
      assert.equal(response.status(), 200);
    });
  }
  const selector = 'reauditSyntheticOnly001';
  for (const path of [`/api/client/${selector}/documents/reaudit-nonexistent/pdf?locale=en`, `/api/client/${selector}/documents/reaudit-nonexistent/pdf?locale=es`, `/es/client/${selector}`]) {
    await check('private-anonymous', { path }, async () => {
      const response = await context.request.get(origin + path);
      assert.equal(response.status(), 404);
      assert.match(response.headers()['cache-control'] || '', /no-store/);
      const robots = response.headers()['x-robots-tag'] || (await response.text()).match(/<meta[^>]*name=["']robots["'][^>]*content=["']([^"']+)["']/i)?.[1] || '';
      assert.match(robots, /noindex/);
      if (path.startsWith('/api/')) assert.equal((await response.body()).length, 0);
    });
  }
} finally { await context.close(); await browser.close(); }
const failed = results.filter(row => !row.ok);
const warnings = results.flatMap(row => row.posterWarnings || []);
writeFileSync(`${evidence}/${label}-results.json`, JSON.stringify({ origin, checkedAt: new Date().toISOString(), commit: process.env.GITHUB_SHA, total: results.length, failed: failed.length, warningCount: warnings.length, warnings, results }, null, 2));
console.log(JSON.stringify({ label, total: results.length, failed: failed.length, warningCount: warnings.length, warnings, failures: failed }, null, 2));
if (!process.argv.includes('--observe')) assert.equal(failed.length, 0, 'Re-audit failed; inspect evidence');
