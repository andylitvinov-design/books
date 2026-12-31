import assert from 'node:assert/strict';
import { isTransientYouTubePosterTimeout } from '../scripts/public-poster-readiness.mjs';
import { publicRouteFailureSummary, publicAuditHostResources, publicCspFailureSummary } from '../scripts/public-route-failure-evidence.mjs';
import { readFileSync } from 'node:fs';
import { attachCspRequestTelemetry } from '../scripts/csp-request-telemetry.mjs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
const read = path => readFileSync(path, 'utf8');
// Execute the real effect callbacks, transpiling TypeScript without rewriting their logic.
const navigationSource = read('components/site-navigation.tsx');
const navigationAst = ts.createSourceFile('site-navigation.tsx', navigationSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const navigationEffects = [];
function collectNavigationEffects(node) {
  if (ts.isCallExpression(node) && node.expression.getText(navigationAst) === 'useEffect') {
    navigationEffects.push(node);
  }
  ts.forEachChild(node, collectNavigationEffects);
}
collectNavigationEffects(navigationAst);
function navigationEffect(dependencies, context) {
  const matches = navigationEffects.filter(node => {
    const deps = node.arguments[1];
    return deps && ts.isArrayLiteralExpression(deps)
      && deps.elements.map(entry => entry.getText(navigationAst)).join(',') === dependencies.join(',');
  });
  assert.equal(matches.length, 1, `exactly one effect for [${dependencies}]`);
  const callback = matches[0].arguments[0].getText(navigationAst);
  const compiled = ts.transpileModule(`(${callback})`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  return runInNewContext(compiled, context)();
}
function navigationHarness() {
  class Node {}
  const menus = ['language', 'site'].map(name => {
    const inside = new Node();
    const menu = {
      name, inside, open: true, focusCount: 0, dataset: {},
      contains: target => target === inside || target === menu,
      querySelector: selector => {
        assert.equal(selector, 'summary');
        return { focus: () => { menu.focusCount += 1; } };
      },
    };
    return menu;
  });
  const listeners = new Map();
  const context = {
    Node,
    pathname: "/en", activeLocale: "en",
    previousNavigation: { current: { pathname: "/en", locale: "en" } },
    languageRef: { current: menus[0] }, siteMenuRef: { current: menus[1] },
    document: {
      addEventListener: (type, listener) => {
        assert.equal(listeners.has(type), false, `no duplicate ${type} listener`);
        listeners.set(type, listener);
      },
      removeEventListener: (type, listener) => {
        assert.equal(listeners.get(type), listener, `remove the registered ${type} listener`);
        listeners.delete(type);
      },
    },
  };
  const cleanup = navigationEffect([], context);
  assert.deepEqual([...listeners.keys()].sort(), ['focusin', 'keydown', 'pointerdown']);
  return { menus, context, listeners, cleanup, outside: new Node() };
}
test('both navigation disclosures dismiss outside pointer/focus, but retain the targeted menu', () => {
  for (const type of ['pointerdown', 'focusin']) {
    const { menus, listeners, outside, cleanup } = navigationHarness();
    for (const active of menus) {
      menus.forEach(menu => { menu.open = true; });
      listeners.get(type)({ target: active.inside });
      assert.equal(active.open, true, `${type} inside ${active.name} must keep it open`);
      assert.equal(menus.find(menu => menu !== active).open, false);
      listeners.get(type)({ target: outside });
      assert.ok(menus.every(menu => !menu.open), `${type} outside closes both menus`);
    }
    menus.forEach(menu => { menu.open = true; });
    listeners.get(type)({ target: null });
    assert.ok(menus.every(menu => menu.open), 'non-Node event targets are ignored');
    cleanup();
  }
});
test('Escape closes either disclosure and restores its summary focus; unrelated keys do nothing', () => {
  for (const index of [0, 1]) {
    const { menus, listeners, cleanup } = navigationHarness();
    menus.forEach((menu, i) => { menu.open = i === index; });
    let prevented = 0;
    const event = { key: 'Enter', preventDefault: () => { prevented += 1; } };
    listeners.get('keydown')(event);
    assert.equal(menus[index].open, true);
    assert.equal(prevented, 0);
    assert.ok(menus.every(menu => menu.focusCount === 0));
    event.key = 'Escape';
    listeners.get('keydown')(event);
    assert.ok(menus.every(menu => !menu.open));
    assert.equal(menus[index].focusCount, 1);
    assert.equal(menus[1 - index].focusCount, 0);
    assert.equal(prevented, 1);
    listeners.get('keydown')(event);
    assert.equal(prevented, 1, 'Escape without an open menu is not intercepted');
    assert.equal(menus[index].focusCount, 1, 'closed menus do not steal focus');
    cleanup();
  }
});
test('Escape closes both open disclosures and unmount removes every registered listener', () => {
  const { menus, listeners, cleanup } = navigationHarness();
  listeners.get('keydown')({ key: 'Escape', preventDefault() {} });
  assert.ok(menus.every(menu => !menu.open));
  assert.equal(menus.reduce((count, menu) => count + menu.focusCount, 0), 1);
  assert.equal(typeof cleanup, 'function');
  cleanup();
  assert.equal(listeners.size, 0);
});
test('route or active-locale changes close both disclosures without stealing focus', () => {
  const { menus, context, cleanup } = navigationHarness();
  context.pathname = '/en/services';
  navigationEffect(['pathname', 'activeLocale'], context);
  assert.ok(menus.every(menu => !menu.open));
  menus.forEach(menu => { menu.open = true; });
  context.activeLocale = 'ru';
  navigationEffect(['pathname', 'activeLocale'], context);
  assert.ok(menus.every(menu => !menu.open));
  assert.ok(menus.every(menu => menu.focusCount === 0));
  context.languageRef.current = null;
  context.siteMenuRef.current = null;
  assert.doesNotThrow(() => navigationEffect(['pathname', 'activeLocale'], context));
  cleanup();
});
test('locale selection and site-menu links close their own disclosures immediately', () => {
  assert.match(navigationSource, /function selectLocale\([^)]*\)\s*\{\s*if \(languageRef\.current\) languageRef\.current\.open = false/);
  assert.match(navigationSource, /onClick=\{\(\) => selectLocale\(next\)\}/);
  assert.equal((navigationSource.match(/onClick=\{\(\) => \{ if \(siteMenuRef\.current\) siteMenuRef\.current\.open = false; \}\}/g) ?? []).length, 9, 'All nine menu link groups close their disclosure, including Services, human specialists, Shop, Cart and Free App');
  assert.match(navigationSource, /data-nav-item="install"[\s\S]*?onClick=\{\(\) => \{ if \(siteMenuRef\.current\) siteMenuRef\.current\.open = false; \}\}/);
});
test('Maya hub changes its actual locale and reader destinations, not just the menu label', () => {
  const hub = read('app/books/maya-tradition/page.tsx');
  assert.match(hub, /localizedBookText\(volume, locale\)/);
  assert.ok(hub.includes('href={`/${locale}/books/${volume.id}`}'));
  assert.match(hub, /generateMetadata/);
  assert.match(read('components/site-navigation.tsx'), /pathname === "\/books\/maya-tradition"/);
});
test('Maya document language follows the actual unprefixed route contract', () => {
  const middleware = read('middleware.ts');
  assert.match(middleware, /pathname === '\/books\/maya-tradition'/);
  assert.match(middleware, /requestedLanguage === 'ru' \? 'ru' : 'en'/);
  assert.ok(middleware.includes("/^\\/books\\/[^/]+$/.test(pathname)"));
  assert.match(middleware, /requestedLanguage === 'en' \? 'en' : 'ru'/);
});
test('About keeps one consultation form and does not repeat the generic final CTA', () => {
  for (const path of ['app/[locale]/about/page.tsx', 'app/es/about/page.tsx']) {
    const source = read(path);
    assert.equal((source.match(/<PersonalConsultationForm\b/g) ?? []).length, 1, path);
    assert.doesNotMatch(source, /PublicConsultationCta/, path);
  }
});
test('optional translation never blanks the source and can be cancelled and retried', () => {
  const reader = read('components/translated-reader-content.jsx');
  assert.match(reader, /useState\(html\)/);
  assert.doesNotMatch(reader, /setContent\(''\)/);
  assert.match(reader, /controller\.abort\(\)/);
  assert.match(reader, /translations\.length !== texts\.length/);
  assert.match(reader, /clearTimeout\(timeout\)/);
  assert.match(reader, /Retry English translation/);
  assert.match(reader, /lang=\{translated \? 'en' : 'ru'\}/);
});
test('consultation never falls back to an accidental GET with private form fields', () => {
  const form = read('components/personal-consultation-form.tsx');
  const capture = read('components/consultation-choice-capture.tsx');
  assert.match(form, /ConsultationChoiceCapture/);
  assert.match(capture, /whatsappEnquiryUrl\(\{/);
  assert.match(capture, /request: t\.serviceMessages\[serviceChoice\]/);
  assert.match(capture, /Nothing is sent until you press Send/);
  assert.doesNotMatch(capture, /<form|<input|<textarea|FormData|sessionStorage|localStorage/);
});

// Exercise the real network-validation function without React, source rewriting or any external request.
const readerSource = read('components/translated-reader-content.jsx');
const batchSource = readerSource.slice(readerSource.indexOf('async function translateBatch('), readerSource.indexOf('export function TranslatedReaderContent'));
const { translateBatch } = await import('data:text/javascript,' + encodeURIComponent(batchSource + '\nexport { translateBatch };'));
test('translation rejects an incomplete response without losing positional correspondence', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ translations: [] }) }));
  await assert.rejects(translateBatch(['source'], new AbortController().signal), /Invalid translation response/);
});
test('translation rejects non-text response entries', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ translations: [null] }) }));
  await assert.rejects(translateBatch(['source'], new AbortController().signal), /Invalid translation response/);
});
test('translation preserves valid response order', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ translations: ['First', 'Second'] }) }));
  assert.deepEqual(await translateBatch(['one', 'two'], new AbortController().signal), ['First', 'Second']);
});
test('unmount cancellation aborts the real in-flight translation request', async t => {
  let requestSignal;
  t.mock.method(globalThis, 'fetch', (_url, options) => new Promise((_, reject) => {
    requestSignal = options.signal;
    options.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  }));
  const controller = new AbortController();
  const pending = translateBatch(['source'], controller.signal);
  controller.abort();
  await assert.rejects(pending, /aborted/);
  assert.equal(requestSignal.aborted, true);
});
test('changing paid service choices derives a fresh WhatsApp URL; free choices open assessment', () => {
  const capture = read('components/consultation-choice-capture.tsx');
  assert.match(capture, /onClick=\{\(\) => setServiceChoice\(choice\)\}/);
  assert.match(capture, /onClick=\{\(\) => setTopic\(choice\)\}/);
  assert.match(capture, /t\.serviceMessages\[serviceChoice\]/);
  assert.match(capture, /t\.topicOptions\[choice\]/);
  assert.match(capture, /const whatsappUrl =/);
  assert.match(capture, /isPaidRequest \? whatsappUrl/);
  assert.match(capture, /services\/free-situation-review/);
  assert.doesNotMatch(capture, /preparedUrl|setPreparedUrl/);
});

test('Services re-audit waits for real hydration and decodes even hidden lazy posters', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const helper = read('scripts/public-poster-readiness.mjs');
  assert.ok(verifier.includes("waitUntil: (path.endsWith('/services') || path.endsWith('/services?assist=quiz')) ? 'domcontentloaded' : 'networkidle'"));
  assert.match(verifier,/await settlePublicDocument\('before-assertions'\)/);
  assert.match(verifier,/await decodeReadyPoster\(image, expect\)/);
  assert.match(helper,/if \(await image\.isVisible\(\)\)/);
  assert.match(helper,/el\.loading = 'eager'/);
  assert.match(helper,/if \(await summary\.isVisible\(\)\)/);
  assert.match(helper,/await details\.evaluate\(el => \{ el\.open = true; \}\)/);
  assert.match(helper,/await expect\.poll/);
  assert.match(helper,/el\.decode\(\)/);
  assert.match(helper,/el\.currentSrc === selected/);
  assert.doesNotMatch(helper,/return\s*;\s*\/\/.*hidden/);
});

test('home aliases keep strict network and hydration checks and decode the actual human portrait',()=>{
  const verifier=read('scripts/verify-release-reaudit.mjs');
  assert.ok(verifier.includes("waitUntil: (path.endsWith('/services') || path.endsWith('/services?assist=quiz')) ? 'domcontentloaded' : 'networkidle'"));
  assert.ok(verifier.includes("if (['/?lang=en', '/?lang=ru', '/es'].includes(path))"));
  assert.ok(verifier.includes('const home = await verifyMyCoachHome(page, locale)'));
  assert.ok(verifier.includes("home.locator('[data-my-coach-human-card=\"andrey-litvinov\"] img')"));
  assert.ok(verifier.includes('await expect(portrait).toHaveCount(1)'));
  assert.ok(verifier.includes('await decodeReadyPoster(image, expect)'));
  assert.ok(verifier.includes('const source = new URL(await decodeReadyPoster(image, expect))'));
  assert.ok(verifier.includes('Human portrait remains a public local asset'));
  assert.ok(verifier.includes('Human portrait must not require a runtime image transform'));
});

test('Services release audit scopes simulated directory failure without weakening page or image gates', () => {
  const verifier=read('scripts/verify-release-reaudit.mjs');
  const reiki=read('components/assist-reiki-session.tsx');
  assert.match(verifier,/context\.route\(\/\\\/api\\\/public\\\/remote-energy-support-masters/);
  assert.match(verifier,/status: 503, contentType: 'application\/json'/);
  for(const marker of ["'services', 'services?assist=quiz'", "main[data-support-programs-only] [data-support-program-screen] [data-profile-space-dashboard]", "locator('[data-assist-reiki-session]')).toHaveCount(0)", "if (path.endsWith('/services?assist=quiz'))"]) assert.ok(verifier.includes(marker),marker);
  assert.match(verifier,/\[data-assist-reiki-session\] \[role="status"\] button/);
  assert.match(verifier,/await settlePublicDocument\('before-assertions'\)/);
  assert.match(verifier,/await decodeReadyPoster\(image, expect\)/);
  assert.match(verifier,/assert\.deepEqual\(errors, \[\]/);
  assert.match(reiki,/const deadline = window\.setTimeout/);
  assert.match(reiki,/setFailed\(true\);\s*controller\.abort\(\)/);
  assert.match(reiki,/\}, 8000\)/);
  assert.match(reiki,/\.finally\(\(\) => window\.clearTimeout\(deadline\)\)/);
  assert.match(reiki,/return \(\) => \{ window\.clearTimeout\(deadline\); controller\.abort\(\); \}/);
  assert.match(reiki,/onClick=\{\(\) => setRetry\(value => value \+ 1\)\}/);
});

test('Public Services master directory has a real bounded abort and an unavailable state', () => {
  const gallery = read('components/holistic-support-master-gallery.tsx');
  assert.match(gallery,/const deadline = window\.setTimeout/);
  assert.match(gallery,/setFailed\(true\);\s*controller\.abort\(\)/);
  assert.match(gallery,/\}, 8000\)/);
  assert.match(gallery,/\.finally\(\(\) => window\.clearTimeout\(deadline\)\)/);
  assert.match(gallery,/return \(\) => \{ window\.clearTimeout\(deadline\); controller\.abort\(\); \}/);
  assert.match(gallery,/if \(!controller\.signal\.aborted\) setFailed\(true\)/);
});

test('long Maya readers wait for rendered content instead of global network idleness', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const block = verifier.match(/check\('maya-reader-and-images'[\s\S]*?return \{ sourceVisible: true, \.\.\.language \};/)?.[0] ?? '';
  assert.match(block, /waitUntil: 'domcontentloaded'/);
  assert.match(block, /reader-article'\)\.waitFor/);
  assert.doesNotMatch(block, /waitUntil: 'networkidle'/);
});



test('release browser audit preserves separate free-topic and paid-service safety contracts', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  assert.match(verifier, /check\('consultation-safe-handoff'/);
  assert.match(verifier, /check\('paid-imagery-consultation-messenger-only-handoff'/);
  assert.match(verifier, /data-consultation-action/);
  assert.match(verifier, /searchParams\.get\('topic'\)/);
  assert.match(verifier, /option\[value="30-min"\].*€50/);
  assert.match(verifier, /option\[value="60-min"\].*€100/);
  assert.match(verifier, /data-messenger-only-intake/);
  assert.match(verifier, /data-messenger-only-channel/);
  assert.match(verifier, /contactFieldsAbsent: true/);
  assert.match(verifier, /check\('csp-navigation-and-history'/);
  assert.match(verifier, /privateIframeBlocked: true/);
  assert.match(verifier, /ignoreDefaultArgs: \['--disable-back-forward-cache'\]/);
  assert.match(verifier, /event\.persisted === true && event\.probe === originalProbe && event\.url/);
  assert.match(verifier, /check\('csp-bfcache-raw-cdp'/);
  assert.match(verifier, /Page\.navigateToHistoryEntry/);
  assert.match(verifier, /assert\.deepEqual\(exceptions, \[\]/);
  assert.match(verifier, /assert\.deepEqual\(cspErrors, \[\]/);
  assert.match(verifier, /decodedPlaybackClaimed: false/);
  assert.match(verifier, /check\('api-video-csp-restrictive'/);
});

test('release audit verifies messenger-only paid service capture without collecting typed personal data', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const paid = verifier.slice(verifier.indexOf("check('paid-imagery-consultation-messenger-only-handoff'"), verifier.indexOf('if (width === 390)'));
  assert.match(paid, /data-service-visual-screen="final-capture"/);
  assert.match(paid, /data-messenger-only-intake/);
  assert.match(paid, /form, input, textarea/);
  assert.match(paid, /data-messenger-offer-format/);
  assert.match(paid, /option\[value="30-min"\].*€50/);
  assert.match(paid, /option\[value="60-min"\].*€100/);
  assert.match(paid, /data-messenger-only-channel/);
  assert.match(paid, /noopener/);
  assert.match(paid, /noreferrer/);
  assert.match(paid, /referrerpolicy/);
  assert.match(paid, /Only approved WhatsApp or Telegram destinations/);
  assert.match(paid, /services\/free-situation-review/);
  assert.match(paid, /messageSent: false/);
  assert.match(paid, /contactFieldsAbsent: true/);
  assert.doesNotMatch(paid, /data-compact-hydrated|contactConsent|enquiry-qa@/);
});

test('initial navigation effect and identical replay preserve preopened native menus', () => {
  const { menus, context, cleanup } = navigationHarness();
  navigationEffect(['pathname', 'activeLocale'], context);
  navigationEffect(['pathname', 'activeLocale'], context);
  assert.ok(menus.every(menu => menu.open));
  assert.ok(menus.every(menu => menu.focusCount === 0));
  cleanup();
});

test('release audit preserves all four browser lanes while isolating CI process load', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const segment = verifier.match(/const browserLanes = \[([\s\S]*?)\];/)?.[1] || '';
  const lanes = [...segment.matchAll(/\['(chromium|webkit)',\s*(chromium|webkit),\s*(390|1365)\]/g)];
  assert.deepEqual(lanes.map(row => row[1] + '/' + row[3]),
    ['webkit/390', 'webkit/1365', 'chromium/390', 'chromium/1365']);
  assert.ok(lanes.every(row => row[1] === row[2]), 'Browser names must match launchers');
  assert.match(verifier, /for \(const \[engine, browserType, width\] of browserLanes\) \{/);
  assert.match(verifier, /await exercise\(engine, browserType, width\)/);
  assert.doesNotMatch(verifier, /Promise\.all\(\[exercise\(/);
  assert.match(verifier, /console\.info\('\[release-reaudit\] public route '/);
  for (const safety of ["check('public-page'", "check('csp-navigation-and-history'",
    "check('private-anonymous'", "check('api-video-csp-restrictive'"]) {
    assert.ok(verifier.includes(safety), 'Preserve release safety contract: ' + safety);
  }
});


test('release re-audit follows current My Space Today guest Profile and explicit CSP transitions', () => {
  const source = read('scripts/verify-release-reaudit.mjs');
  const navigation = read('lib/unified-mobile-dock.mjs');
  const route = read('app/[locale]/app/portrait/page.jsx');
  const workspace = read('components/app/app-workspace.jsx');
  const guest = read('components/app/cabinet-guest-overview.jsx');
  const hub = read('components/app/profile-hub-tabs.jsx');
  const builder = read('components/personality-profiles-builder.tsx');
  assert.ok(navigation.includes('case "profile": return prefix+"/my-page"'), 'Profile dock keeps canonical route');
  assert.ok(route.includes("return <AppWorkspaceNavigator locale={locale} path={['portrait']} />"), 'My Space Today is the real entry');
  assert.ok(!route.includes('ProfileTestEntry') && !route.includes('hasPrivateIntent'), 'No obsolete test-first route');
  assert.ok(workspace.includes("state !== 'ready' && page === 'portrait'"), 'Signed-out visitors need a guest view');
  assert.ok(workspace.includes('<CabinetGuestOverview'), 'Approved My Space guest view remains');
  assert.ok(workspace.includes('<ProfileHubTabs locale={locale} active="today" />'), 'Today is the first tab');
  assert.ok(guest.includes('data-cabinet-guest-overview'));
  assert.ok(guest.includes("'/client/tests'"), 'Free tests remain reachable without sign-in');
  assert.ok(!guest.includes('appFetch('), 'Guest overview does not fetch private client data');
  assert.ok(hub.includes('publicEntry = false') && hub.includes('data-profile-hub-tabs'));
  assert.ok(builder.includes('data-profile-direct-tests'), 'Public builder still exposes tests');
  const start = source.indexOf('const profileLink = cspPage.locator(');
  const finish = source.indexOf('const discoveryBottom = cspPage.locator(');
  assert.ok(start > 0 && finish > start + 1000, 'Real CSP browser journey is preserved');
  const flow = source.slice(start, finish);
  for (const required of [
    "toHaveURL(origin + '/en/my-page')",
    "locator('[data-universal-my-page]')",
    "request.get(myPageApi, { maxRedirects: 0 })",
    "assertSyntheticLoopback(origin)",
    "await cspPage.unroute(myPageApi, signedOut)",
    "locator('[data-my-page-private-feed]')).toHaveCount(0)",
    "await discover.click()",
    "toHaveURL(origin + '/en/app/portrait')",
    "toHaveAttribute('data-csp-class', 'private')",
    "locator('[data-cabinet-guest-overview]')",
    "locator('a[href=\"/en/client/tests\"]')",
    // Signed-out visitors must see the guest cabinet, not the authenticated Today tab.
    "locator('[data-profile-tests-first], [data-my-tests-dashboard], [data-profile-results-archive]')).toHaveCount(0)",
    "locator('.mobile-bottom-navigation')).toHaveCount(0)",
    "cspPage.goto(origin + '/en/personality-profiles', { waitUntil: 'domcontentloaded' })",
    "toHaveURL(origin + '/en/personality-profiles')",
    "toHaveAttribute('data-csp-class', 'public-video')",
    "locator('[data-profile-direct-tests]').click()",
    "toHaveURL(origin + '/en/client/tests')",
  ]) assert.ok(flow.includes(required), 'Missing My Space/CSP regression: ' + required);
  assert.ok(!flow.includes("locator('[data-profile-hub-tabs] [data-profile-tab=\"today\"]')"),
    'Anonymous My Space no longer relies on signed-in Today navigation');
  assert.equal(source.split("locator('[data-unified-dock-item=\"profile\"]')).toHaveAttribute('href', '/en/my-page')").length - 1, 2, 'Private Test and restored Test docks return to My Page');
  assert.ok(!source.includes('Public profile discovery must retain same-policy soft navigation'));
});

test('release audit refuses unbounded public animation frame stalls while retaining real browser coverage', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const begin = verifier.indexOf('const settlePublicDocument = async stage =>');
  const end = verifier.indexOf('const routePassed = await check(', begin);
  assert.ok(begin > 0 && end > begin, 'Exact public document settling scope exists');
  const scope = verifier.slice(begin, end);
  for (const anchor of [
    'await Promise.race([',
    'requestAnimationFrame(() => requestAnimationFrame(resolve))',
    'frameTimer = setTimeout(() => reject(new Error',
    'two-frame wait exceeded 5000ms',
    'clearTimeout(frameTimer)',
    'pendingPublicRequests.size === 0',
    "checkpoints.push({ type: 'settled'",
  ]) assert.ok(scope.includes(anchor), 'Bounded WebKit settling preserves '+anchor);
});

test('Maya hub route remains fatal with bounded WebKit navigation and poster decode', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const poster = read('scripts/public-poster-readiness.mjs');
  for (const anchor of [
    "['/books/maya-tradition', 'en']",
    "['/books/maya-tradition?lang=ru', 'ru']",
    'const routeTimer = setTimeout(',
    "'[release-reaudit] ROUTE_STALLED '",
    'process.exit(1)',
    "if (path === '/books/maya-tradition')",
    'publicPageState = await createPublicPage()',
    "console.info('[release-reaudit] strict poster decode count='",
    'await decodeReadyPoster(image, expect)',
    "fullPage: path !== '/books/maya-tradition', timeout: 15000",
    'clearTimeout(routeTimer)',
  ]) assert.ok(verifier.includes(anchor), 'Real route remains checked: ' + anchor);
  for (const anchor of [
    'await Promise.race([',
    'el.decode()',
    'Poster decode timed out after 7000ms',
    'clearTimeout(decodeDeadline)',
    "throw new Error('Poster identity/readiness changed during decode')",
  ]) assert.ok(poster.includes(anchor), 'Strict bounded poster decoding: ' + anchor);
});

function runPublicRouteWatchdog({ writeFails = false } = {}) {
  const source = read('scripts/verify-release-reaudit.mjs');
  const ast = ts.createSourceFile('verify-release-reaudit.mjs', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const timers = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'routeTimer') timers.push(node.initializer);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(timers.length, 1, 'Exercise the actual public route watchdog');
  const secret = 'private-draft-not-for-artifacts';
  const origin = 'http://127.0.0.1:3123';
  const path = '/es/books?draft=' + secret;
  const row = index => ({
    phase: path, time: index, method: 'GET', resourceType: 'image',
    url: origin.replace('://', '://private-user:private-password@') + '/images/portrait.webp?token=' + secret + '#' + secret,
    headers: { authorization: secret }, body: secret, error: secret, stack: secret,
  });
  const entries = Array.from({ length: 64 }, (_, i) => row(i));
  entries[60].url = origin + '/' + 'x'.repeat(10000);
  entries[61].url = 'data:text/plain,' + secret;
  entries[62].url = origin + '/_next/image?url=/private/' + secret;
  entries[63].url = origin + '/_next/image?url=/images/portrait.webp&token=' + secret;
  const pending = new Set(entries.map((entry, i) => ({
    url() { if (i === 0) throw Error(secret); return entry.url; },
    method: () => entry.method, resourceType: () => entry.resourceType,
    headers() { throw Error('Do not read request headers'); },
  })));
  const writes = [], logs = [], exits = [];
  let callback;
  const exit = new Error('fatal route exit');
  runInNewContext(timers[0].getText(ast), {
    URL, origin, path, engine: 'webkit', width: 390, label: 'local', evidence: '/tmp/evidence',
    publicPhase: path, publicStage: 'before-assertions:document-kind',
    publicPageState: { pendingPublicRequests: pending, lastPublicRequestActivity: Date.now() - 1000 },
    publicDiagnostics: {
      requests: entries, responses: entries, failedRequests: entries,
      browserEvents: [], hostResources: [],
      pageErrors: [{ message: secret }],
      checkpoints: entries.map((entry, i) => ({ type: 'settled', stage: 'before-next-navigation', path, time: i, pendingRequests: 0, state: { hydrated: true, readyState: 'complete', url: entry.url, privateDraft: secret } })),
      lifecycle: entries.map((entry, i) => ({ type: 'load', time: i, url: entry.url, readyState: 'complete', persisted: false, message: secret })),
    },
    page: new Proxy({}, { get() { throw Error('Renderer is unavailable'); } }),
    captureHostResources() {},
    setTimeout(fn, milliseconds) { assert.equal(milliseconds, 90000, 'Fatal deadline is unchanged'); callback = fn; return 1; },
    writeFileSync(file, content) { if (writeFails) throw Error(secret); writes.push({ file, content }); },
    console: { error: message => logs.push(message) },
    process: { exit(code) { exits.push(code); throw exit; } },
  });
  assert.throws(callback, error => error === exit);
  assert.deepEqual(exits, [1], 'Every stall remains fatal, including an evidence write failure');
  assert.doesNotMatch(JSON.stringify({ writes, logs }), /private-draft|private-user|private-password/);
  return { writes, logs };
}

test('public route watchdog saves bounded sanitized host evidence even when the renderer is unavailable', () => {
  const { writes, logs } = runPublicRouteWatchdog();
  assert.equal(writes.length, 1, 'Save evidence synchronously before fatal exit');
  assert.equal(writes[0].file, '/tmp/evidence/local-webkit-390-route-stall.json');
  const snapshot = JSON.parse(writes[0].content);
  assert.equal(snapshot.schema, 'HH_PUBLIC_ROUTE_STALL_V1');
  assert.equal(snapshot.route.pathname, '/es/books');
  assert.equal(snapshot.stage, 'before-assertions:document-kind');
  assert.equal(snapshot.timeoutMs, 90000);
  assert.equal(snapshot.pendingRequests, 64);
  assert.equal(snapshot.pending.length, 25);
  assert.equal(snapshot.pending[0].unavailable, true, 'One stale request must not lose the remaining evidence');
  assert.ok(snapshot.quietForMs >= 1000);
  assert.equal(snapshot.pageErrorCount, 1);
  for (const key of ['requests', 'responses', 'failedRequests']) {
    assert.equal(snapshot[key].length, 25);
    assert.equal(snapshot[key].at(-1).time, 63, 'Keep the latest observations');
    assert.equal(snapshot[key].at(-4).url.pathname.length, 512, 'Individual fields remain bounded');
    assert.equal(snapshot[key].at(-3).url, null, 'Do not serialize data URL payloads');
    assert.equal(snapshot[key].at(-2).url.imageSource, null, 'Only validated public image paths may leave the optimizer query');
    assert.equal(snapshot[key].at(-1).url.imageSource, '/images/portrait.webp');
  }
  assert.equal(snapshot.checkpoints.length, 8);
  assert.equal(snapshot.lastReadLifecycle.length, 20);
  assert.equal(snapshot.lastReadLifecycle.at(-3).url, null);
  assert.ok(logs.some(row => row.includes('ROUTE_STALLED')));
});

test('public route watchdog stays fatal if its evidence cannot be written', () => {
  const { writes, logs } = runPublicRouteWatchdog({ writeFails: true });
  assert.equal(writes.length, 0);
  assert.ok(logs.some(row => row.includes('ROUTE_STALL_EVIDENCE_WRITE_FAILED')));
});

test('public route stages distinguish a stalled lifecycle read from completed settlement and retain the first failure', async () => {
  const source = read('scripts/verify-release-reaudit.mjs');
  const begin = source.indexOf("await settlePublicDocument('before-next-navigation');");
  const end = source.indexOf('return { ...state, posterWarnings };', begin);
  assert.ok(begin > 0 && end > begin);
  let lifecycleReads = 0;
  const context = {
    assert, path: '/es/books', publicStage: 'assertions',
    origin: 'http://127.0.0.1:3123', engine: 'webkit', width: 1365, label: 'local', evidence: '/tmp/evidence',
    results: [{ errorName: 'TimeoutError', error: 'locator.waitFor: Timeout 30000ms exceeded.', path: '/es/books' }],
    publicRouteFailureSummary, captureHostResources() {}, writeFileSync() {},
    boundedBestEffort: operation => operation(), readPublicDocumentDiagnostics() {},
    publicPageState: { pendingPublicRequests: new Set() },
    publicDiagnostics: { lifecycle: [], checkpoints: [], browserEvents: [], hostResources: [] },
    page: { evaluate() { lifecycleReads += 1; return new Promise(() => {}); } },
    async settlePublicDocument() { context.publicStage = 'before-next-navigation:request-settlement'; },
  };
  // Keep the empty error arrays in the same VM realm as the real assertion.
  runInNewContext('(async () => { const errors = []; ' + source.slice(begin, end) + '})()', context)
    .catch(error => { context.failure = error; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(context.failure, undefined);
  assert.equal(lifecycleReads, 1);
  assert.equal(context.publicStage, 'before-next-navigation:lifecycle-read', 'Do not blame requests that have already settled');

  const ast = ts.createSourceFile('verify-release-reaudit.mjs', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const failures = [];
  function visit(node) {
    if (ts.isIfStatement(node) && node.expression.getText(ast) === '!routePassed') failures.push(node.thenStatement);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(failures.length, 1);
  context.publicStage = 'main-visible';
  runInNewContext('(async () => ' + failures[0].getText(ast) + ')()', context)
    .catch(error => { context.failure = error; });
  await Promise.resolve();
  assert.equal(context.failure, undefined);
  assert.equal(lifecycleReads, 2);
  assert.equal(context.publicStage, 'failed-route-retirement:diagnostics');
  assert.equal(context.publicDiagnostics.checkpoints.length, 1);
  assert.equal(context.publicDiagnostics.checkpoints[0].type, 'route-failure');
  assert.equal(context.publicDiagnostics.checkpoints[0].stage, 'main-visible', 'Cleanup cannot erase the original failure stage');
});

test('the real first failed public check is written before a hung cleanup and survives the fatal watchdog', async () => {
  const source = read('scripts/verify-release-reaudit.mjs');
  const ast = ts.createSourceFile('verify-release-reaudit.mjs', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  let check, failureBlock, watchdog;
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name?.text === 'check') check = node;
    if (ts.isIfStatement(node) && node.expression.getText(ast) === '!routePassed') failureBlock = node.thenStatement;
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'routeTimer') watchdog = node.initializer;
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(check && failureBlock && watchdog, 'Execute the actual check, retirement and fatal callback');
  for (const writeFails of [false, true]) for (const projectionFails of [false, true]) {
    const secret = 'private-first-error-payload';
    const order = [], writes = [], logs = [], exits = [];
    const actualError = new Error('locator.waitFor: Timeout 30000ms exceeded. URL http://user:password@127.0.0.1:3123/ru/books?token=' + secret + '#' + secret + '\nCall log:\n - locator resolved to hidden <main>' + secret + '</main>');
    actualError.name = 'TimeoutError';
    let callback;
    const fatal = new Error('fatal exit');
    const context = {
      URL, origin: 'http://127.0.0.1:3123', path: '/ru/books', engine: 'webkit', width: 1365,
      label: 'local', evidence: '/tmp/evidence', results: [], actualError,
      publicPhase: '/ru/books', publicStage: 'main-visible', publicRouteFailureSummary,
      boundedBestEffort: operation => operation(), readPublicDocumentDiagnostics() {},
      publicDiagnostics: { requests: [], responses: [], failedRequests: [], pageErrors: [], lifecycle: [], checkpoints: [], browserEvents: [], hostResources: [] },
      publicPageState: { pendingPublicRequests: new Set(), lastPublicRequestActivity: Date.now() },
      captureHostResources(reason) { order.push(reason); },
      page: { evaluate() { order.push('evaluate'); return new Promise(() => {}); } },
      writeFileSync(file, content) { order.push('write'); if (writeFails) throw Error(secret); writes.push({ file, data: JSON.parse(content) }); },
      console: { error: message => { logs.push(message); if (projectionFails && message.includes('PUBLIC_ROUTE_FAILURE')) throw Error(secret); } },
      setTimeout(fn, timeout) { assert.equal(timeout, 90000); callback = fn; return 1; },
      process: { exit(code) { exits.push(code); throw fatal; } },
    };
    assert.equal(await runInNewContext(check.getText(ast) + "\ncheck('public-page', {engine, width, path}, async () => {throw actualError})", context), false);
    runInNewContext('(async () => ' + failureBlock.getText(ast) + ')()', context).catch(error => { context.unexpected = error; });
    await Promise.resolve();
    assert.equal(context.unexpected, undefined);
    assert.deepEqual(order, ['first-failed-check', 'write', 'evaluate'], 'No cleanup browser call precedes the synchronous failure write');
    const first = context.publicDiagnostics.firstFailure;
    const projection = logs.find(line => line.includes('PUBLIC_ROUTE_FAILURE '));
    assert.ok(projection && projection.length < 2048);
    assert.deepEqual(JSON.parse(projection.split('PUBLIC_ROUTE_FAILURE ')[1]).firstFailure, first);
    assert.equal(first.stage, 'main-visible');
    assert.equal(first.error.name, 'TimeoutError');
    assert.match(first.error.message, /locator\.waitFor: Timeout 30000ms exceeded/);
    assert.equal(first.error.hiddenElementReported, true);
    assert.equal(first.error.locatorResolutionCount, 1);
    assert.equal(context.publicStage, 'failed-route-retirement:diagnostics');
    runInNewContext(watchdog.getText(ast), context);
    assert.throws(callback, error => error === fatal);
    assert.deepEqual(exits, [1]);
    assert.equal(context.publicDiagnostics.firstFailure, first, 'Cleanup and evidence errors cannot replace the actual cause');
    assert.doesNotMatch(JSON.stringify({ writes, logs, first }), /private-first-error|user:password|token=|<main>/);
    if (writeFails) {
      assert.equal(writes.length, 0);
      assert.ok(logs.some(line => line.includes('FIRST_FAILURE_EVIDENCE_WRITE_FAILED')));
      assert.ok(logs.some(line => line.includes('ROUTE_STALL_EVIDENCE_WRITE_FAILED')));
    } else {
      assert.equal(writes.length, 2);
      assert.match(writes[0].file, /first-failure\.json$/);
      assert.equal(writes[0].data.schema, 'HH_PUBLIC_ROUTE_FAILURE_V1');
      assert.match(writes[1].file, /route-stall\.json$/);
      assert.deepEqual(writes[0].data.firstFailure, writes[1].data.firstFailure);
    }
  }
});

test('public failure evidence excludes call-log DOM, URL secrets, headers and arbitrary error names', () => {
  const secret = 'secret-customer-payload';
  const failure = publicRouteFailureSummary({ path: '/ru/books?token=' + secret,
    errorName: secret,
    error: 'page.evaluate: URL https://user:password@example.test/books?token=' + secret + '#' + secret + ' Authorization: Bearer ' + secret + '\nCall log: waiting for navigation to finish\n<main>' + secret + '</main>' },
  { origin: 'http://127.0.0.1:3123', stage: 'main-visible', time: 12 });
  assert.equal(failure.error.name, 'Error');
  assert.equal(failure.pathname, '/ru/books');
  assert.match(failure.error.message, /https:\/\/example\.test\/books/);
  assert.equal(failure.error.waitingForNavigationReported, true);
  assert.doesNotMatch(JSON.stringify(failure), /secret-customer|user:password|token=|<main>/);
  const data = publicRouteFailureSummary({ error: 'page.evaluate: data:text/plain,' + secret + ' /ru/books?token=' + secret },
    { origin: 'http://127.0.0.1:3123', stage: 'main-visible' });
  assert.doesNotMatch(JSON.stringify(data), /secret-customer|token=/);
});

test('host evidence emits only a bounded own process tree and numeric cgroup memory without arguments or environment', () => {
  const calls = [];
  const status = (parent, rss, name = 'private-name') => `Name:\t${name}\nPPid:\t${parent}\nVmRSS:\t${rss} kB\n`;
  const stat = (id, parent) => `${id} (private-name) ${['S', parent, ...Array(9).fill(0), 20, 4].join(' ')}`;
  const files = new Map([
    ['/proc/10/status', status(7, 100)], ['/proc/11/status', status(10, 200, 'WPEWebProcess')], ['/proc/12/status', status(11, 300)],
    ['/proc/55/status', status(7, 900000)], ['/proc/10/stat', stat(10, 7)], ['/proc/11/stat', stat(11, 10)], ['/proc/12/stat', stat(12, 11)],
    ['/proc/self/cgroup', '0::/private-container-path\n'],
    ['/sys/fs/cgroup/memory.current', '123456\n'], ['/sys/fs/cgroup/memory.max', 'max\n'],
    ['/sys/fs/cgroup/memory.events', 'low 0\noom 2\noom_kill 1\nprivate 999\n'],
  ]);
  const read = path => { calls.push(path); if (!files.has(path)) throw Error('unreadable-private-value'); return files.get(path); };
  const sample = publicAuditHostResources({ pid: 10, platform: 'linux', list: () => ['12', '55', '11', '10', '77', 'self'], read });
  assert.deepEqual(sample.processes.map(row => row.pid).sort(), [10, 11, 12]);
  assert.equal(sample.sumRssKiB, 600, 'Unrelated processes never enter the RSS sum');
  assert.equal(sample.processes.find(row => row.pid === 10).role, 'audit-node');
  assert.equal(sample.processes.find(row => row.pid === 11).role, 'webkit-renderer');
  assert.equal(sample.processes.find(row => row.pid === 12).role, 'child', 'Unknown private process names become a fixed enum');
  assert.equal(sample.processes[0].userTicks, 20);
  assert.equal(sample.processes[0].systemTicks, 4);
  assert.equal(sample.cgroup.memoryCurrentBytes, 123456);
  assert.equal(sample.cgroup.memoryMaxUnlimited, true);
  assert.deepEqual(sample.cgroup.events, { low: 0, oom: 2, oom_kill: 1 });
  assert.doesNotMatch(JSON.stringify(sample), /private|unreadable|900000/);
  assert.ok(calls.every(path => !/cmdline|environ/.test(path)));
  const unavailable = publicAuditHostResources({ pid: 10, platform: 'linux', list() { throw Error('unreadable'); }, read });
  assert.equal(unavailable.sumRssKiB, null);
  assert.deepEqual(unavailable.processes, []);
  let reads = 0;
  const bounded = publicAuditHostResources({ pid: 10, platform: 'linux', list: () => Array.from({ length: 1000 }, (_, i) => String(i + 10)),
    read(path) { reads += 1; if (/\/status$/.test(path)) return status(10, 1); throw Error('gone'); } });
  assert.equal(bounded.processes.length, 64);
  assert.equal(bounded.processListTruncated, true);
  assert.ok(reads < 600, 'An unbounded host process list cannot expand diagnostics indefinitely');
});

test('language menu keyboard readiness is installed with native handlers and cleared on cleanup', () => {
  const { menus, listeners, cleanup } = navigationHarness();
  assert.equal(menus[0].dataset.hhKeyboardReady, 'true');
  assert.equal(listeners.has('keydown'),true);
  cleanup();
  assert.equal(menus[0].dataset.hhKeyboardReady,undefined);
  assert.equal(listeners.size,0);
});

test('WebKit starts a fresh books group without breaking RU to ES navigation or retrying failures', async () => {
  const source = read('scripts/verify-release-reaudit.mjs');
  const start = source.indexOf("if (engine === 'webkit' && path === '/en/books')");
  const check = source.indexOf("const routePassed = await check('public-page'", start);
  assert.ok(start > source.indexOf('const routeTimer = setTimeout(') && check > start);
  const body = source.slice(start, check);
  const run = runInNewContext('(async (engine, path, createPublicPage, page, errors) => {' +
    'let publicPageState;' + body + 'return {page,errors};})');
  for (const engine of ['webkit', 'chromium']) {
    const trace = [];
    const old = {close:async () => { trace.push('close'); }};
    const state = {page:{close:old.close}, errors:[]};
    const create = async () => { trace.push('open'); return state; };
    let current = {page:old, errors:[]};
    for (const locale of ['en','ru','es']) {
      current = await run(engine, '/' + locale + '/books', create, current.page, current.errors);
      assert.equal(current.page, engine === 'webkit' ? state.page : old);
      if (engine === 'webkit') assert.equal(current.errors, state.errors);
    }
    assert.deepEqual(trace, engine === 'webkit' ? ['close', 'open'] : []);
  }
  await assert.rejects(run('webkit', '/en/books', async () => { throw Error('open failed'); },
    {close:async () => {}}, []), /open failed/);
  const assertions = source.slice(check, source.indexOf('if (!routePassed)', check));
  for (const required of ['assert.equal(response.status(), 200)', "await page.locator('main').first().waitFor()",
    "await settlePublicDocument('before-assertions')", 'assert.equal(state.htmlLang, locale',
    "await settlePublicDocument('before-next-navigation')"]) assert.ok(assertions.includes(required), required);
});

test('client landing locale pages use independent real browser pages and retain fatal acceptance', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const isolate = verifier.indexOf("if (['/en/client','/ru/client','/es/client'].includes(path))");
  const assertRoute = verifier.indexOf("const routePassed = await check('public-page'", isolate);
  assert.ok(isolate > 0 && assertRoute > isolate,
    'all three guest Client locales isolate the previous WebKit document before audit');
  const scope = verifier.slice(isolate, assertRoute);
  for (const assertion of ['await page.close()', 'publicPageState = await createPublicPage()',
    'page = publicPageState.page', 'errors = publicPageState.errors'])
    assert.ok(scope.includes(assertion), 'isolated route retains new document tracking: ' + assertion);
  for (const required of ['const routeTimer = setTimeout(',
    "process.exit(1)", "await settlePublicDocument('before-assertions')",
    "await settlePublicDocument('before-next-navigation')",
    'await decodeReadyPoster(image, expect)', "assert.equal(state.htmlLang, locale",
    "if (path === '/books/maya-tradition')"])
    assert.ok(verifier.includes(required), 'Do not skip original public/CSP/locale checks: ' + required);
});

test('private public-test discovery keeps the current unified seven-destination dock through real CSP back navigation', () => {
  const verifier = read('scripts/verify-release-reaudit.mjs');
  const first = verifier.slice(verifier.indexOf('const discoveryBottom ='), verifier.indexOf('const privateContext ='));
  const back = verifier.slice(verifier.indexOf("historyPhase = 'back-to-private'"), verifier.indexOf("historyPhase = 'forward-to-public-home'"));
  for (const scope of [first, back]) {
    assert.ok(scope.includes("locator('[data-hh-unified-dock]')"), 'The real single shared dock must mount on private test discovery');
    assert.ok(scope.includes("locator('[data-unified-dock-item]')).toHaveCount(7)"), 'All seven real dock links must remain present');
    assert.ok(scope.includes("locator('[data-unified-dock-item=\"profile\"]')).toHaveAttribute('href', '/en/my-page')"), 'Profile opens the canonical My Page');
    assert.ok(scope.includes("locator('.mobile-bottom-navigation')).toHaveCount(0)"), 'No duplicate retired mobile bar');
    assert.ok(!scope.includes("locator('.mobile-bottom-navigation')).toBeVisible()"), 'A retired bar cannot be required as the release condition');
  }
  assert.ok(verifier.includes("window.__cspViolations.includes('frame-src')"), 'Private media CSP denial remains a real browser gate');
  assert.ok(verifier.includes('assert.deepEqual(unexpectedErrors, []'), 'Browser error failures remain enforced');
});


test('a pending allowlisted YouTube thumbnail timeout is diagnostic, not a release defect', () => {
  const thumbnail = { origin: 'https://i.ytimg.com', pathname: '/vi/m9RfDgK76PU/hqdefault.jpg', search: '', hash: '' };
  const poster = { src: { ...thumbnail }, current: { ...thumbnail }, connected: true,
    visibility: 'visible', complete: false, naturalWidth: 0, naturalHeight: 0 };
  const message = 'Current poster must finish loading before strict decode\nTimeout 7000ms exceeded while waiting on the predicate';
  const error = (overrides = {}, text = message) => Object.assign(new Error(text), {
    posterDiagnostic: { ...poster, ...overrides },
  });
  assert.equal(isTransientYouTubePosterTimeout(error()), true);
  assert.equal(isTransientYouTubePosterTimeout(error({ current: { ...thumbnail, origin: 'https://img.youtube.com' } })), true);
  for (const diagnostic of [
    { src: { ...thumbnail, origin: 'http://i.ytimg.com' } },
    { current: { ...thumbnail, origin: 'https://i.ytimg.com.evil.invalid' } },
    { current: { ...thumbnail, origin: 'http://127.0.0.1:3123' } },
    { src: { ...thumbnail, pathname: '/private/video.mp4' } },
    { current: { ...thumbnail, pathname: '/vi/invalid/hqdefault.jpg' } },
    { current: { ...thumbnail, search: '?token=secret' } },
    { complete: true },
    { naturalWidth: 1 },
    { connected: false },
    { visibility: 'hidden' },
  ]) assert.equal(isTransientYouTubePosterTimeout(error(diagnostic)), false, JSON.stringify(diagnostic));
  assert.equal(isTransientYouTubePosterTimeout(error({}, 'Poster decode timed out after 7000ms')), false);
  assert.equal(isTransientYouTubePosterTimeout(error({}, 'Poster source changed before decode')), false);
  assert.equal(isTransientYouTubePosterTimeout(new Error(message)), false);
});

test('release WebKit warning does not bypass browser, local poster, CSP or build failure gates', () => {
  const source = read('scripts/verify-release-reaudit.mjs');
  assert.match(source, /if \(engine !== 'webkit' \|\| !isTransientYouTubePosterTimeout\(error\)\) throw error/);
  assert.match(source, /await decodeReadyPoster\(image, expect\)/);
  assert.match(source, /posterWarnings\.push\(warning\)/);
  assert.match(source, /return \{ \.\.\.state, posterWarnings \}/);
  assert.match(source, /warningCount: warnings\.length/);
  assert.match(source, /assert\.deepEqual\(errors, \[\]/);
  assert.match(source, /assert\.equal\(failed\.length, 0, 'Re-audit failed; inspect evidence'\)/);
});

test('release audit retains real default Support and compatibility Reiki outage coverage', () => {
  const s = read('scripts/verify-release-reaudit.mjs');
  for (const marker of ["'services', 'services?assist=quiz'", "main[data-support-programs-only] [data-support-program-screen] [data-profile-space-dashboard]", "locator('[data-assist-reiki-session]')).toHaveCount(0)", "if (path.endsWith('/services?assist=quiz'))", "locator('[data-assist-reiki-session] [role=\"status\"] button')"]) assert.ok(s.includes(marker), marker);
});
test('CSP journey follows the Resources health consultation and About in both history directions', () => {
  const s = read('scripts/verify-release-reaudit.mjs');
  for (const marker of [
    '[data-alchemy-track-tab="wu-xing"]',
    "await expect(healthTab).toHaveAttribute('aria-current', 'page')",
    "await expect(healthTab).toHaveAttribute('href', healthPath)",
    "historyPhase = 'back-to-health-track'",
    "historyPhase = 'forward-to-health-track'",
    "toHaveAttribute('data-alchemy-track', 'wu-xing')",
    'details[data-support-individual-therapy]',
    "await expect(individualServices).toHaveAttribute('open', '')",
    '[data-express-part="homeopathy"] a[href="/en/services/alchemy-of-soul"]',
    'await publicServiceLink.click()',
    'main[data-core-service-detail="alchemy"][data-alchemy-soul-landing]',
    'actualAboutClick?.trusted, true',
    "historyPhase = 'back-to-resource-service'",
    "historyPhase = 'forward-to-resource-service'",
    'Resources service stays same-policy',
  ]) assert.ok(s.includes(marker), marker);
});

// The public About document participates in rapid cross-policy history restores.
// Do not start speculative RSC requests for links the visitor has not selected.
test('About page links opt out of speculative RSC prefetch without changing destinations', () => {
  const source = read('app/[locale]/about/page.tsx');
  const links = source.match(/<Link\s[^>]*>/g) || [];
  assert.equal(links.length, 3);
  for (const link of links) assert.ok(link.includes('prefetch={false}'), link);
  assert.ok(source.includes('href={link.href} key={link.href}'));
  assert.ok(source.includes('href={"/" + typedLocale + "/client"}'));
  assert.ok(source.includes('href={current.cabinet.href}'));
  const boundary = read('scripts/verify-release-reaudit.mjs');
  assert.ok(boundary.includes("No unexplained JavaScript diagnostics during CSP navigation"));
  assert.ok(boundary.includes("No unexplained uncaught browser errors during CSP navigation"));
});

test('active Soul Alchemy landing retains localized links without speculative RSC', () => {
  for (const path of ['app/[locale]/services/alchemy-of-soul/page.tsx', 'app/es/services/alchemy-of-soul/page.tsx']) {
    const route = read(path);
    assert.match(route, /\bfrom\s+["']@\/components\/alchemy-soul-landing["']/);
    assert.match(route, /<AlchemySoulLanding\s+locale=/);
  }
  const source = read('components/alchemy-soul-landing.tsx');
  const links = source.match(/<Link(?=\s)[^>]*>/g) || [];
  assert.equal(links.length, 6);
  for (const link of links) {
    assert.match(link, /\bprefetch=\{false\}/);
    assert.match(link, /\bhref=/);
  }
  assert.ok(source.includes('href={"/" + locale + "/services"}'));
  assert.equal(links.filter(link => link.includes('href={freeReview}')).length, 2);
  const verifier = read('scripts/verify-release-reaudit.mjs');
  assert.ok(verifier.includes('No unexplained JavaScript diagnostics during CSP navigation'));
  assert.ok(verifier.includes('No unexplained uncaught browser errors during CSP navigation'));
});

test('optional therapy catalogue settles once and cannot insert late content above a usable link', async () => {
  const {settleTherapyCatalogue}=await import('../lib/browser/settle-therapy-catalogue.mjs');
  const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
  const cases=[];
  function fixture(load){
    let timeout,clears=0;
    const values=[];
    const dispose=settleTherapyCatalogue(load,value=>values.push(value),{
      schedule(fn,ms){assert.equal(ms,8000);timeout=fn;return 7},
      cancel(id){assert.equal(id,7);clears++}
    });
    const row={values,dispose,timeout:()=>timeout(),clears:()=>clears};
    cases.push(row);return row;
  }
  const Component=()=>null;
  const ready=fixture(()=>Promise.resolve(Component));await flush();
  assert.deepEqual(ready.values,[{Component}]);ready.timeout();
  assert.equal(ready.values.length,1);
  const rejected=fixture(()=>Promise.reject(Error('chunk')));await flush();
  assert.deepEqual(rejected.values,[{Component:null}]);
  let late;const slow=fixture(()=>new Promise(resolve=>{late=resolve}));await flush();
  slow.timeout();assert.deepEqual(slow.values,[{Component:null}]);
  late(Component);await flush();assert.equal(slow.values.length,1);
  let afterUnmount;const gone=fixture(()=>new Promise(resolve=>{afterUnmount=resolve}));await flush();
  gone.dispose();afterUnmount(Component);gone.timeout();await flush();
  assert.deepEqual(gone.values,[]);
  assert.ok(cases.every(row=>row.clears()>=1));
});

test('Resources keeps the loaded catalogue and permanent CTA in the same committed branch', () => {
  const source=read('components/app/profile-space-dashboard.jsx');
  const start=source.indexOf("&& (therapyCatalogue?<>");
  const finish=source.indexOf("</>)",start);
  const slot=source.slice(start,finish);
  assert.ok(start>=0&&finish>start);
  assert.ok(slot.includes('<AlchemyHomeopathySlides locale={selected}/>'));
  assert.ok(slot.indexOf('<AlchemyHomeopathySlides')<slot.indexOf('<ExpressProgramOverview'));
  assert.ok(slot.includes('onlyPart="homeopathy"'));
  assert.ok(slot.includes('/services/psychohomeopathy'));
  assert.ok(slot.includes('role="status"'));
  assert.ok(slot.includes('<noscript>'));
  assert.ok(source.includes('settleTherapyCatalogue(loadAlchemyHomeopathySlides,setTherapyCatalogue)'));
  const audit=read('scripts/verify-release-reaudit.mjs');
  assert.ok(audit.includes("toHaveAttribute('data-therapy-catalogue-state', 'ready'"));
  assert.ok(audit.includes('await publicServiceLink.click()'));
  assert.ok(audit.includes("assert.equal(serviceClick?.trusted,true)"));
  assert.ok(audit.includes("'Resources service stays same-policy'"));
  assert.ok(audit.includes('No unexplained JavaScript diagnostics during CSP navigation'));
});

// Keep explicit click navigation; avoid speculative viewport RSC from a restoring service document.
test('core service detail links keep explicit navigation without speculative RSC', () => {
  const source = read('components/core-service-detail.tsx');
  const links = source.match(/<Link(?=\s)[^>]*>/g) || [];
  assert.equal(links.length, 3);
  for (const link of links) {
    assert.match(link, /\bprefetch=\{false\}/);
    assert.match(link, /\bhref=/);
  }
  const verifier = read('scripts/verify-release-reaudit.mjs');
  assert.match(verifier, /\['rapid-history', 'loaded-history'\]/);
  assert.ok(verifier.includes('No unexplained JavaScript diagnostics during CSP navigation'));
  assert.ok(verifier.includes('No unexplained uncaught browser errors during CSP navigation'));
});


// Keep these diagnostics in the mandatory Release suite, including formatter/logger failures.
test('CSP response diagnostics add passive HTTP status without reading response payloads', () => {
  const listeners = {}, events = [];
  const origin = 'http://127.0.0.1:3123';
  let time = 1000;
  attachCspRequestTelemetry({ on: (name, fn) => { listeners[name] = fn; } }, origin, events, () => time++);
  const request = { url: () => origin + '/en/services?_rsc=private-query#private-fragment' };
  const forbidden = () => { throw Error('Response payload must not be read'); };
  listeners.request(request);
  for (const status of [200, 304, 599, 99, 600, NaN, '200', null]) {
    listeners.response({ request: () => request, status: () => status,
      headers: forbidden, body: forbidden, text: forbidden, json: forbidden });
  }
  listeners.response({ request: () => request, status() { throw Error('unavailable'); } });
  listeners.response({ request: () => request });
  listeners.requestfailed(request);
  assert.deepEqual(events.slice(1, 11).map(row => row.status ?? null),
    [200, 304, 599, null, null, null, null, null, null, null]);
  assert.ok(events.every(row => row.id === 'request-1' && row.path === '/en/services' && row.rsc === true));
  assert.equal(events.at(-1).type, 'request-failed');
  assert.doesNotMatch(JSON.stringify(events), /private-query|private-fragment|headers|body|http/);
  for (let i = 0; i < 600; i++) listeners.request(request);
  assert.equal(events.length, 512);
});

test('CSP failure console projection preserves the first cause and safe event correlation', () => {
  const origin = 'http://127.0.0.1:3123', privateId = 'private-identifier-sentinel';
  const documentProbe = privateId + '-document', navigationEntryKey = privateId + '-entry';
  const common = { documentProbe, navigationEntryKey, url: origin + '/en/services',
    ownsHistoryEntry: true, readyState: 'complete', visibilityState: 'visible', documentClass: 'public-video' };
  const input = {
    engine: 'chromium', width: 390, readiness: 'rapid-history', phase: 'forward-to-tantra', origin,
    interruptedDocumentProbe: documentProbe,
    lifecycleTrace: [
      { ...common, type: 'pageshow', time: 990, persisted: false },
      { ...common, type: 'window-error', time: 1000, message: 'Uncaught Error: Connection closed.\n' + privateId,
        filename: 'http://private-user:private-password@127.0.0.1:3123/_next/static/chunks/31255-c7c904d6581c47f1.js?token=' + privateId + '#' + privateId, line: 1 },
      { ...common, type: 'pagehide', time: 1001, persisted: false },
      { ...common, type: 'init', time: 1002, documentProbe: privateId + '-other-document',
        navigationEntryKey: privateId + '-other-entry', url: origin + '/en/academy/reiki/tantra-reiki', documentClass: 'tantra-media' },
    ],
    cspErrors: [{ phase: 'back-to-resource-service', time: 1000.5, message: 'Connection closed.',
      stack: 'Error: Connection closed.\n at ' + origin + '/_next/static/chunks/31255-c7c904d6581c47f1.js?token=' + privateId + ':1:10' }],
    requestTelemetry: [
      { type: 'request-start', time: 998, path: '/en/services', rsc: true, id: privateId + '-request' },
      { type: 'request-response', time: 999, path: '/en/services', rsc: true, id: privateId + '-request', status: 503 },
      { type: 'request-failed', time: 1000.1, path: '/en/services', rsc: true, id: privateId + '-request' },
      { type: 'request-start', time: 1003, path: '/api/app/private', rsc: false, id: privateId },
    ],
    fetchTelemetry: [{ type: 'fetch-start', time: 997, path: '/en/services', rsc: true, documentProbe }],
    failedRequests: [{ phase: 'back-to-resource-service', url: origin + '/en/services?_rsc=' + privateId,
      method: 'GET', error: 'net::ERR_ABORTED ' + privateId }],
    nativeHistoryCancellations: [{ kind: 'native-history-read-detached-before-traversal',
      phase: 'back-to-resource-service', method: 'goBack', from: origin + '/en/about', target: origin + '/en/services' }],
  };
  const unchanged = JSON.stringify(input);
  const summary = publicCspFailureSummary(input), encoded = JSON.stringify(summary);
  assert.equal(JSON.stringify(input), unchanged, 'Projection cannot mutate observations or classify the error');
  assert.equal(summary.firstError.kind, 'connection-closed');
  assert.equal(summary.firstError.message, 'Connection closed.');
  assert.equal(summary.firstError.sourceChunk, '/_next/static/chunks/31255-c7c904d6581c47f1.js');
  assert.equal(summary.firstError.nearbyPageErrorPhase, 'back-to-resource-service');
  assert.equal(summary.firstError.ownsEntry, true);
  assert.equal(summary.firstError.fromInterruptedDocument, true);
  assert.equal(summary.firstError.atMs, 0);
  assert.equal(summary.fetches[0].document, summary.firstError.document);
  assert.notEqual(summary.lifecycle.at(-1).document, summary.firstError.document);
  assert.notEqual(summary.lifecycle.at(-1).entry, summary.firstError.entry);
  assert.deepEqual(summary.requests.map(row => row.type), ['request-start', 'request-response', 'request-failed']);
  assert.ok(summary.requests.every(row => row.request === summary.requests[0].request));
  assert.equal(summary.requests[1].status, 503);
  assert.equal(summary.failedRequests[0].reason, 'aborted');
  assert.equal(summary.truncated, true, 'Omitted unapproved paths are explicit');
  assert.doesNotMatch(encoded, /private-identifier|private-user|private-password|private-query|token|headers|body|https?:|[?#]/);
  assert.ok(encoded.length <= 8192);
  const unknown = publicCspFailureSummary({ origin, engine: privateId, width: privateId, phase: privateId,
    cspErrors: [{ message: privateId, time: 1 }] });
  assert.equal(unknown.firstError.message, 'Runtime error; full detail retained in artifact');
  assert.doesNotMatch(JSON.stringify(unknown), /private-identifier/);
  const large = publicCspFailureSummary({ ...input,
    lifecycleTrace: [...Array.from({ length: 1200 }, (_, i) => ({ ...common, type: 'load', time: i - 1200 })),
      ...input.lifecycleTrace, ...Array.from({ length: 1200 }, (_, i) => ({ ...common, type: 'load', time: 1100 + i }))],
    requestTelemetry: Array.from({ length: 2000 }, (_, i) => ({ ...input.requestTelemetry[1], time: i })),
  });
  assert.equal(large.firstError.kind, 'connection-closed', 'Keep the first cause even outside the bounded context sample');
  assert.equal(large.counts.lifecycle, 2404);
  assert.equal(large.counts.requests, 2000);
  assert.equal(large.truncated, true);
  assert.ok(JSON.stringify(large).length <= 8192);
  assert.equal(publicCspFailureSummary().firstError, null);
});

test('actual CSP failure finally keeps failure, artifact and cleanup if formatting or console fails', async () => {
  const source = read('scripts/verify-release-reaudit.mjs');
  const ast = ts.createSourceFile('verify-release-reaudit.mjs', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const scopes = [];
  function visit(node) {
    if (ts.isTryStatement(node) && node.finallyBlock?.getText(ast).includes('CSP_FAILURE_EVIDENCE')) scopes.push(node);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.equal(scopes.length, 1, 'Exercise the actual CSP catch/finally');
  const scope = scopes[0];
  for (const mode of ['normal', 'formatter-fails', 'console-fails', 'successful-check']) {
    const calls = [], logs = [], writes = [];
    const lifecycleTrace = [{ type: 'window-error', time: 1, message: 'Uncaught Error: Connection closed.',
      url: 'http://127.0.0.1:3123/en/services', ownsHistoryEntry: true }];
    const context = {
      origin: 'http://127.0.0.1:3123', engine: 'chromium', width: 390, readiness: 'rapid-history',
      historyPhase: 'back-to-resource-service', evidence: '/tmp/evidence', label: 'local',
      lifecycleTrace, requestTelemetry: [], cspErrors: [], failedRequests: [], nativeHistoryCancellations: [],
      interruptedDocumentProbe: undefined, navigationTrace: [], pageShows: [], statsResponses: [],
      navigationCancellations: [], bfcacheNotUsed: [], original: new Error('original CSP check failed'),
      cspPage: { async evaluate(fn) {
        calls.push('evaluate');
        const text = String(fn);
        if (text.includes('__cspLifecycleTrace')) return lifecycleTrace;
        if (text.includes('__cspRequestTelemetry') || text.includes('__catalogStatsDiagnostic')) return [];
        return { url: 'http://127.0.0.1:3123/en/services', documentClass: 'public-video', documentReady: 'complete' };
      } },
      publicCspFailureSummary(input) {
        calls.push('format');
        if (mode === 'formatter-fails') throw Error('private diagnostic failure');
        return publicCspFailureSummary(input);
      },
      console: { error(line) { calls.push('console'); if (mode === 'console-fails') throw Error('private logger failure'); logs.push(line); } },
      writeFileSync(path, content) { calls.push('artifact'); writes.push({ path, content }); },
      cspContext: { async close() { calls.push('context-close'); } },
      cspBrowser: { async close() { calls.push('browser-close'); } }, browser: {},
    };
    const body = mode === 'successful-check' ? "return 'ok';" : 'throw original;';
    const actual = '(async () => { let cspCheckFailed = false; try {' + body + '} '
      + scope.catchClause.getText(ast) + ' finally ' + scope.finallyBlock.getText(ast) + ' })()';
    const result = runInNewContext(actual, context);
    if (mode === 'successful-check') assert.equal(await result, 'ok');
    else await assert.rejects(result, error => error.message.startsWith('original CSP check failed')
      && !error.message.includes('private diagnostic') && !error.message.includes('private logger'));
    assert.equal(writes.length, 1);
    assert.deepEqual(JSON.parse(writes[0].content).lifecycleTrace, lifecycleTrace);
    assert.deepEqual(calls.slice(-3), ['artifact', 'context-close', 'browser-close']);
    assert.equal(calls.filter(item => item === 'evaluate').length, mode === 'successful-check' ? 3 : 4,
      'Diagnostic hook adds no browser RPC');
    assert.equal(calls.includes('format'), mode !== 'successful-check');
    assert.equal(logs.length, mode === 'normal' ? 1 : 0);
    if (logs.length) assert.match(logs[0], /^\[release-reaudit\] CSP_FAILURE_EVIDENCE /);
  }
  assert.ok(source.includes("if (!['window-error', 'unhandled-rejection'].includes(event.type)) return false;"));
  assert.ok(source.includes("classifyRetiredLayoutChunk(event, { engine, readiness, origin, lifecycle: lifecycleTrace, failedRequests })"));
  assert.ok(source.includes("if (evidence) navigationCancellations.push(evidence);"));
  assert.match(source, /return !evidence;\s*\}\);\s*assert\.deepEqual\(unexplainedWindowErrors, \[\], 'No unexplained uncaught browser errors during CSP navigation'\)/);
  assert.ok(source.includes("assert.deepEqual(unexpectedErrors, [], 'No unexplained JavaScript diagnostics during CSP navigation')"));
  assert.ok(source.includes("if (readiness === 'loaded-history') assert.deepEqual(cspErrors, [], 'No page errors in the fully loaded navigation journey')"));
});

test('shared first-paint navigation and locale read the original document during hydration, then the live router',()=>{
 const hook=read('components/document-pathname.tsx');
 const body=hook.slice(hook.indexOf('export function useDocumentPathname()')).replace('export ','');
 const build=new Function('usePathname','useContext','useSyncExternalStore','DocumentPath','subscribe',body+';return useDocumentPathname;');
 for(const original of ['/en/about','/ru/about','/es/about','/en/my-coach','/en/app/portrait']){
  for(const destination of ['/en/academy/reiki/tantra-reiki','/en/services','/ru/about','/es/about','/en/app/portrait']){
   const during=build(()=>destination,()=>original,(_subscribe,_client,server)=>server(),null,()=>()=>{});
   const after=build(()=>destination,()=>original,(_subscribe,client)=>client(),null,()=>()=>{});
   assert.equal(during(),original);assert.equal(after(),destination);
  }
 }
 const fallback=build(()=>'/en/about',()=>null,(_subscribe,_client,server)=>server(),null,()=>()=>{});
 assert.equal(fallback(),'/en/about');
 for(const path of [
  'components/site-navigation.tsx','components/sitewide-ihelp.tsx',
  'components/sitewide-review-ribbon.tsx','components/mobile-bottom-navigation.tsx',
  'components/unified-mobile-dock.tsx','components/home-personal-space.tsx','components/use-navigation-locale.ts',
 ]){
  const component=read(path);assert.match(component,/useDocumentPathname\(\)/,path);
  assert.doesNotMatch(component,/\busePathname\(\)/,path);
 }
 const root=read('app/layout.tsx'),shell=read('components/site-shell.tsx');
 assert.match(root,/<SiteShell initialPathname=\{initialPathname\}/);
 assert.match(shell,/<DocumentPathProvider pathname=\{initialPathname\}>/);
 assert.ok(read('components/sitewide-antistress-banner.tsx').includes('export { SitewideAntistressBanner } from "./sitewide-review-ribbon";'));
 const verifier=read('scripts/verify-release-reaudit.mjs');
 assert.match(verifier,/\['rapid-history', 'loaded-history'\]/);
 assert.ok(verifier.includes('No unexplained uncaught browser errors during CSP navigation'));
});

// Keep explicit click navigation; do not start optional viewport RSC requests.

test('About and core service links never prefetch speculative RSC on history restoration',()=>{
 for(const path of ['app/[locale]/about/page.tsx','app/es/about/page.tsx','components/core-service-detail.tsx']){
  const source=read(path);
  const links=source.match(/<Link(?=\s)[^>]*>/g)||[];
  assert.equal(links.length,3,path);
  for(const link of links){assert.match(link,/\bprefetch=\{false\}/,path);assert.match(link,/\bhref=/,path)}
 }
 const source=read('scripts/verify-release-reaudit.mjs');
 assert.match(source,/\['rapid-history', 'loaded-history'\]/);
 assert.ok(source.includes('No unexplained JavaScript diagnostics during CSP navigation'));
 assert.ok(source.includes('No unexplained uncaught browser errors during CSP navigation'));
});


// Execute the actual retirement/finally blocks and the existing deadline helper.
// Fake host timers avoid slowing CI or cancelling any tested browser assertion.
function boundedPublicCleanupFixture() {
  const source = read('scripts/verify-release-reaudit.mjs');
  const ast = ts.createSourceFile('verify-release-reaudit.mjs', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  let retirement, outer, diagnosticRead;
  function visit(node) {
    if (ts.isIfStatement(node) && node.expression.getText(ast) === '!routePassed') retirement = node.thenStatement;
    if (ts.isTryStatement(node) && node.finallyBlock?.getText(ast).includes('publicDiagnostics.teardown = teardown')) outer = node;
    if (ts.isFunctionDeclaration(node) && node.name?.text === 'readPublicDocumentDiagnostics') diagnosticRead = node;
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(retirement && outer?.catchClause && diagnosticRead);
  const helperSource = read('scripts/helpers/browser-failure-evidence.mjs');
  const helperAst = ts.createSourceFile('browser-failure-evidence.mjs', helperSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const helper = helperAst.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'boundedBestEffort');
  assert.ok(helper);
  const timers = new Map(), order = [], logs = [], writes = [];
  let timerId = 0;
  const boundedBestEffort = runInNewContext(helper.getText(helperAst).replace(/^export\s+/, '') + '\nboundedBestEffort;', {
    setTimeout(fn, ms) { assert.equal(ms, 5000); const id = ++timerId; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
  });
  const freshPage = { close: async () => order.push('late-close') };
  const freshState = { page: freshPage, errors: [], pendingPublicRequests: new Set() };
  const page = {
    evaluate: async () => { order.push('evaluate'); return { lifecycle: ['current'], statsFetch: ['stats'] }; },
    close: async () => order.push('page-close'),
  };
  const context = {
    origin: 'http://127.0.0.1:3123', engine: 'webkit', width: 1365,
    path: '/es/books', label: 'local', evidence: '/tmp/evidence',
    publicStage: 'main-visible', publicLaneFailed: false,
    results: [{ name: 'public-page', ok: false, path: '/es/books', errorName: 'TimeoutError', error: 'locator.waitFor: Timeout 30000ms exceeded.' }],
    publicDiagnostics: { lifecycle: ['last-read'], statsFetch: ['last-stats'], checkpoints: [], browserEvents: [], hostResources: [] },
    publicPageState: { page, errors: [], pendingPublicRequests: new Set() }, page, errors: [],
    publicRouteFailureSummary, boundedBestEffort,
    readPublicDocumentDiagnostics: runInNewContext(diagnosticRead.getText(ast) + '\nreadPublicDocumentDiagnostics;'),
    createPublicPage: async () => { order.push('create'); return freshState; },
    captureHostResources: () => order.push('host'),
    writeFileSync(file, content) { order.push('write'); writes.push({ file, value: JSON.parse(content) }); },
    console: { error: message => { order.push('log'); logs.push(message); } },
    context: { close: async () => order.push('context-close') },
    browser: { close: async () => order.push('browser-close') },
  };
  const track = promise => { promise.catch(() => {}); return promise; };
  return {
    context, freshState, page, order, logs, writes, timers,
    async flush() { for (let i = 0; i < 20; i++) await Promise.resolve(); },
    expire() { const pending = [...timers]; assert.ok(pending.length); for (const [id, fn] of pending) { timers.delete(id); fn(); } },
    retirement() { return track(runInNewContext('(async () => ' + retirement.getText(ast) + ')()', context)); },
    finish(...failures) {
      context.hasOriginalError = failures.length > 0;
      context.originalError = failures[0];
      return track(runInNewContext('(async () => { try { if (hasOriginalError) throw originalError; } ' +
        outer.catchClause.getText(ast) + ' finally ' + outer.finallyBlock.getText(ast) + ' })()', context));
    },
    readDiagnostics(storage) { return runInNewContext(diagnosticRead.getText(ast) + '\nreadPublicDocumentDiagnostics();', { sessionStorage: { getItem: key => storage[key] ?? null } }); },
  };
}

test('public cleanup reads preserve the valid diagnostic when the other storage key is malformed', () => {
  const fixture = boundedPublicCleanupFixture();
  for (const broken of ['__publicAuditLifecycle', '__catalogStatsDiagnostic']) {
    const storage = { __publicAuditLifecycle: '[{"type":"pagehide"}]', __catalogStatsDiagnostic: '[{"state":"done"}]', [broken]: '{bad-json' };
    const value = JSON.parse(JSON.stringify(fixture.readDiagnostics(storage)));
    assert.deepEqual(value, broken === '__publicAuditLifecycle'
      ? { lifecycle: null, statsFetch: [{ state: 'done' }] }
      : { lifecycle: [{ type: 'pagehide' }], statsFetch: null });
  }
});

test('failed public retirement bounds stalled evidence and adopts only a completed isolated replacement', async () => {
  const fixture = boundedPublicCleanupFixture(), { context, order } = fixture;
  context.page.evaluate = () => { order.push('evaluate'); return new Promise(() => {}); };
  const pending = fixture.retirement();
  await fixture.flush();
  assert.equal(context.publicStage, 'failed-route-retirement:diagnostics');
  assert.ok(order.indexOf('log') < order.indexOf('write'));
  assert.ok(order.indexOf('write') < order.indexOf('evaluate'));
  fixture.expire();
  await pending;
  assert.deepEqual({ ...context.publicDiagnostics.retiredDocuments[0].outcomes },
    { diagnostics: 'timed_out', close: 'completed', replacement: 'completed' });
  assert.equal(context.publicDiagnostics.retiredDocuments[0].lifecycle, null);
  assert.equal(context.page, fixture.freshState.page);
  assert.equal(context.publicPageState, fixture.freshState);
  assert.equal(context.errors, fixture.freshState.errors);
  assert.equal(context.results[0].ok, false);
  assert.equal(context.publicDiagnostics.firstFailure.error.name, 'TimeoutError');
  assert.equal(fixture.timers.size, 0);
});

test('failed public retirement remains fatal on close failure and never adopts a late replacement', async () => {
  for (const failure of ['close-reject', 'close-timeout', 'replacement-reject', 'replacement-timeout', 'replacement-deadline-race']) {
    const fixture = boundedPublicCleanupFixture(), { context, order, page } = fixture;
    let resolveLate;
    if (failure === 'close-reject') page.close = async () => { order.push('page-close'); throw Error('private cleanup detail'); };
    if (failure === 'close-timeout') page.close = () => { order.push('page-close'); return new Promise(() => {}); };
    if (failure === 'replacement-reject') context.createPublicPage = async () => { order.push('create'); throw Error('private replacement detail'); };
    if (['replacement-timeout', 'replacement-deadline-race'].includes(failure)) context.createPublicPage = () => { order.push('create'); return new Promise(resolve => { resolveLate = resolve; }); };
    const pending = fixture.retirement();
    await fixture.flush();
    if (failure.endsWith('timeout') || failure === 'replacement-deadline-race') fixture.expire();
    if (failure === 'replacement-deadline-race') resolveLate(fixture.freshState);
    await assert.rejects(pending, error => error.name === 'TimeoutError' && error.message === context.results[0].error);
    const first = context.publicDiagnostics.firstFailure;
    assert.equal(context.page, page);
    assert.equal(context.results[0].ok, false);
    if (failure.startsWith('close-')) assert.equal(order.includes('create'), false);
    if (resolveLate) {
      if (failure !== 'replacement-deadline-race') resolveLate(fixture.freshState);
      await fixture.flush();
      assert.equal(order.filter(item => item === 'late-close').length, 1);
      assert.equal(context.page, page);
      assert.notEqual(context.publicPageState, fixture.freshState);
      assert.equal(context.publicDiagnostics.firstFailure, first);
    }
    assert.equal(fixture.timers.size, 0);
  }
});

test('public finally persists host evidence, bounds both resource closes and preserves primary failure precedence', async () => {
  const fixture = boundedPublicCleanupFixture(), { context, order } = fixture;
  const original = new Error('original public route failure');
  let finishLateRead;
  context.page.evaluate = () => { order.push('evaluate'); return new Promise(resolve => { finishLateRead = resolve; }); };
  context.writeFileSync = () => { order.push('write'); throw Error('evidence write failure'); };
  context.context.close = () => { order.push('context-close'); return new Promise(() => {}); };
  context.browser.close = async () => { order.push('browser-close'); throw Error('browser close failure'); };
  const pending = fixture.finish(original);
  await fixture.flush();
  assert.deepEqual(order, ['write', 'evaluate']);
  fixture.expire(); await fixture.flush();
  assert.ok(order.includes('context-close'));
  fixture.expire();
  await assert.rejects(pending, error => error === original);
  assert.ok(order.indexOf('browser-close') > order.indexOf('context-close'));
  assert.equal(order.filter(item => item === 'write').length, 2);
  assert.deepEqual({ ...context.publicDiagnostics.teardown },
    { diagnostics: 'timed_out', contextClose: 'timed_out', browserClose: 'rejected' });
  assert.equal(context.publicDiagnostics.lifecycle[0], 'last-read');
  finishLateRead({ lifecycle: ['late'], statsFetch: ['late-stats'] });
  await fixture.flush();
  assert.equal(context.publicDiagnostics.lifecycle[0], 'last-read');
  assert.equal(context.publicDiagnostics.statsFetch[0], 'last-stats');
  assert.equal(context.publicLaneFailed, true);
  assert.equal(fixture.timers.size, 0);


  for (const original of [null, undefined, false, 0, '']) {
    const falsy = boundedPublicCleanupFixture();
    falsy.context.writeFileSync = () => { throw Error('secondary evidence error'); };
    falsy.context.context.close = async () => { throw Error('secondary context error'); };
    let rejected = false, observed;
    try { await falsy.finish(original); } catch (error) { rejected = true; observed = error; }
    assert.equal(rejected, true);
    assert.equal(observed, original);
    assert.equal(falsy.context.publicLaneFailed, true);
    assert.ok(falsy.order.includes('browser-close'));
  }


  for (const firstWriteError of [null, undefined, false, 0, '']) {
    const falsyWrite = boundedPublicCleanupFixture();
    falsyWrite.context.results = [];
    let writes = 0;
    falsyWrite.context.writeFileSync = () => { throw writes++ === 0 ? firstWriteError : new Error('later evidence error'); };
    let rejected = false, observed;
    try { await falsyWrite.finish(); } catch (error) { rejected = true; observed = error; }
    assert.equal(rejected, true);
    assert.equal(observed, firstWriteError);
    assert.equal(writes, 2);
    assert.ok(falsyWrite.order.includes('context-close'));
    assert.ok(falsyWrite.order.includes('browser-close'));
  }

  for (const failure of ['context', 'browser', 'write']) {
    const successPath = boundedPublicCleanupFixture();
    successPath.context.results = [];
    if (failure === 'write') successPath.context.writeFileSync = () => { throw Error('evidence write failure'); };
    else successPath.context[failure].close = async () => { throw Error('cleanup failure'); };
    await assert.rejects(successPath.finish(), /cleanup did not complete|evidence write failure/);
    assert.ok(successPath.order.includes(failure === 'browser' ? 'context-close' : 'browser-close'));
  }
});

test('a therapy catalogue opened before hydration loads exactly like a normal open',()=>{
 const source=read('components/app/profile-space-dashboard.jsx');
 const start=source.indexOf('  useEffect(()=>{\n    // Native details');
 const end=source.indexOf('  const dreamsActive',start);
 assert.ok(start>=0&&end>start);
 assert.match(source,/ref=\{therapyCatalogueDetails\} data-support-individual-therapy/);
 const hydrate=new Function('useEffect','therapyCatalogueDetails','alchemyActive','alchemyTrack','goalFormat','setTherapyCatalogueRequested',source.slice(start,end));
 for(const [node,alchemy,track,expected] of [
  [{open:true},true,'wu-xing',[true]],
  [{open:false},true,'wu-xing',[]],
  [{open:true},true,'personality',[]],
  [{open:true},false,'about',[true]],
  [null,false,'about',[]],
 ]){
  const calls=[];
  hydrate(callback=>callback(),{current:node},alchemy,track,'advanced',value=>calls.push(value));
  assert.deepEqual(calls,expected);
 }
});
