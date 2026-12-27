import { isExpressAnalysisDocument } from '../lib/coaching/express-analysis-document.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
import { CSP_PREHYDRATION_SCRIPT, CSP_PREHYDRATION_SOURCE } from '../lib/csp-prehydration.js';
import { coachVideoPilotPath, configuredCoachVideoOrigin } from '../lib/coaching/coach-video-sources.mjs';
import { carmenDiariesProfilePath } from '../lib/coaching/carmen-diaries-media.mjs';

import { coachPracticeVideoPath } from '../lib/coaching/coach-practice-videos.mjs';

const source = readFileSync(new URL('../components/csp-navigation-boundary.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { fileName: 'csp-navigation-boundary.tsx', compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
function fixture({ key = 'home-entry', path = '/', navigationAvailable = true, cspClass = 'public-video', pilotOrigin = '', deferEffects = false } = {}) {
  const listeners = new Map(), navigationListeners = new Map(), documentListeners = new Map();
  const replacements = [], assignments = [], effects = [];
  let url = new URL(path, 'https://example.test');
  const location = { get href() { return url.href; }, get pathname() { return url.pathname; }, get search() { return url.search; }, get origin() { return url.origin; }, replace(value) { replacements.push(value); }, assign(value) { assignments.push(value); } };
  const history = Object.freeze({ state: Object.freeze({ __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: Object.freeze(['original-next-tree']) }), pushState() {}, replaceState() {} });
  const nativePush = history.pushState, nativeReplace = history.replaceState, nativeState = history.state;
  const window = {
    location, history,
    addEventListener(type, fn) { const group = listeners.get(type) ?? []; group.push(fn); listeners.set(type, group); },
    removeEventListener(type, fn) { listeners.set(type, (listeners.get(type) ?? []).filter(handler => handler !== fn)); },
  };
  if (navigationAvailable) window.navigation = { currentEntry: { key },
    removeEventListener(type, fn) { navigationListeners.set(type, (navigationListeners.get(type) ?? []).filter(handler => handler !== fn)); },
    addEventListener(type, fn) { const group = navigationListeners.get(type) ?? []; group.push(fn); navigationListeners.set(type, group); } };
  const document = { body: { dataset: { cspClass } }, visibilityState: 'visible', addEventListener(type, fn) { documentListeners.set(type, fn); }, removeEventListener(type) { documentListeners.delete(type); } };
  class Element { closest() { return this; } }
  runInNewContext(CSP_PREHYDRATION_SCRIPT, { window, document });
  const ownsCurrentEntry = window.__hhOwnsHistoryEntry;
  const modules = { '@/lib/coaching/express-analysis-document.mjs': { isExpressAnalysisDocument }, react: { useEffect(fn) { effects.push(fn); }, useRef(value) { return { current: value }; } }, 'next/navigation': { usePathname: () => path }, '@/lib/native/client': { isNativePsiAlchemy: () => false }, '@/lib/coaching/coach-video-sources.mjs': { coachVideoPilotPath, configuredCoachVideoOrigin: () => configuredCoachVideoOrigin(pilotOrigin ? 'true' : '', pilotOrigin) }, '@/lib/coaching/carmen-diaries-media.mjs': { carmenDiariesProfilePath }, '@/lib/coaching/coach-practice-videos.mjs': { coachPracticeVideoPath } };
  const exports = {};
  runInNewContext(compiled, { exports, window, document, URL, URLSearchParams, Element, require(name) { assert.ok(Object.hasOwn(modules, name), name); return modules[name]; } });
  exports.CspNavigationBoundary();
  let cleanups = deferEffects ? [] : effects.map(effect => effect());
  function emit(type, extras = {}) {
    const event = { type, stopped: false, stopImmediatePropagation() { this.stopped = true; }, ...extras };
    for (const fn of listeners.get(type) ?? []) { fn(event); if (event.stopped) break; }
    return event;
  }
  function changeEntry(nextKey, nextPath, navigationType) {
    url = new URL(nextPath, url);
    if (window.navigation) {
      window.navigation.currentEntry = { key: nextKey };
      for (const fn of navigationListeners.get('currententrychange') ?? []) fn({ navigationType });
    }
  }
  return { window, replacements, assignments, ownsCurrentEntry, changeEntry, emit,
    navigate(navigationType, destination, extra = {}) {
      const event = { navigationType, destination, userInitiated: false, cancelable: true,
        defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
      for (const fn of navigationListeners.get('navigate') ?? []) fn(event);
      return event;
    },
    remountEffects() { for (const cleanup of cleanups) cleanup?.(); cleanups = effects.map(effect => effect()); },
    flushPathnameEffect() { effects[1](); },
    pop(nextKey, nextPath) { changeEntry(nextKey, nextPath, 'traverse'); return emit('popstate'); },
    click(nextPath) {
      const anchor = new Element(); anchor.href = new URL(nextPath, url).href; anchor.hasAttribute = () => false;
      const event = { button: 0, target: anchor, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
      documentListeners.get('click')(event); return event;
    },
    assertNextUnchanged() { assert.equal(history.pushState, nativePush); assert.equal(history.replaceState, nativeReplace); assert.equal(history.state, nativeState); },
  };
}

test('Back/Forward to a foreign same-policy entry reloads before the Next history listener', () => {
  const f = fixture(); let routerRestores = 0;
  f.window.addEventListener('popstate', () => routerRestores++);
  assert.equal(f.pop('about-from-previous-document', '/en/about').stopped, true);
  assert.equal(f.ownsCurrentEntry(), false, 'A traverse must not be recorded as locally created history');
  assert.deepEqual(f.replacements, ['https://example.test/en/about']);
  assert.equal(routerRestores, 0, 'No old About tree may initiate route chunk loading');
  f.assertNextUnchanged();
});

test('native same-document Back/Forward and repeated visits remain soft', () => {
  const f = fixture(); let routerRestores = 0;
  f.window.addEventListener('popstate', () => routerRestores++);
  f.changeEntry('about', '/en/about', 'push');
  f.changeEntry('about', '/en/about', 'replace');
  for (let n = 0; n < 3; n++) {
    assert.equal(f.pop('home-entry', '/').stopped, false);
    assert.equal(f.pop('about', '/en/about').stopped, false);
  }
  assert.equal(routerRestores, 6);
  assert.deepEqual(f.replacements, []);
  f.assertNextUnchanged();
});

test('a newly loaded document owns its arrival entry but not the previous document entries', () => {
  const f = fixture({ key: 'about', path: '/en/about' });
  assert.equal(f.pop('about', '/en/about').stopped, false, 'No reload loop on the arrival entry');
  assert.equal(f.pop('home-from-older-document', '/').stopped, true);
  assert.deepEqual(f.replacements, ['https://example.test/']);
});

test('same-document hash entries retain soft traversal and ordinary same-policy clicks remain untouched', () => {
  const f = fixture();
  f.changeEntry('hash-entry', '/#free-start', 'push');
  assert.equal(f.pop('home-entry', '/').stopped, false);
  assert.equal(f.pop('hash-entry', '/#free-start').stopped, false);
  assert.equal(f.click('/en/services').defaultPrevented, false);
  assert.deepEqual(f.replacements, []);
  assert.deepEqual(f.assignments, []);
  f.assertNextUnchanged();
});

test('bfcache restoration retains locally owned entries and interrupted-router recovery', () => {
  const f = fixture();
  f.changeEntry('about', '/en/about', 'push');
  f.emit('pageshow', { persisted: true });
  assert.equal(f.pop('home-entry', '/').stopped, false);
  assert.deepEqual(f.replacements, []);
  f.pop('foreign-about', '/en/about');
  f.changeEntry('home-entry', '/', 'traverse');
  f.emit('pageshow', { persisted: true });
  assert.deepEqual(f.replacements, ['https://example.test/en/about', 'https://example.test/'], 'Restoring an interrupted router still replaces it as before');
});

test('cross-policy history still reloads even when the entry is known', () => {
  const f = fixture();
  f.changeEntry('private', '/en/client/tests', 'push');
  assert.equal(f.pop('private', '/en/client/tests').stopped, true);
  assert.deepEqual(f.replacements, ['https://example.test/en/client/tests']);
});

test('engines without native entry keys keep existing CSP-class behavior without state or API mutation', () => {
  for (const options of [{ navigationAvailable: false }, { key: undefined }]) {
    const f = fixture(options);
    if (f.window.navigation) f.window.navigation.currentEntry = null;
    assert.equal(f.ownsCurrentEntry(), true);
    assert.equal(f.emit('popstate').stopped, false);
    assert.equal(f.pop('private', '/en/client/tests').stopped, true);
    f.assertNextUnchanged();
  }
});

test('effect remount retains document provenance after the prehydration guard is disposed', () => {
  const f = fixture();
  assert.equal(f.window.__cspPreHydration, undefined);
  f.changeEntry('about', '/en/about', 'push');
  f.remountEffects();
  assert.equal(f.pop('home-entry', '/').stopped, false);
  assert.equal(f.pop('foreign-about', '/en/about').stopped, true);
  assert.deepEqual(f.replacements, ['https://example.test/en/about']);
  f.assertNextUnchanged();
});


test('persisted pageshow blocks a foreign tree before Next restores it, without a prior interruption', () => {
  const f = fixture(); let routerRestores = 0;
  f.window.addEventListener('pageshow', event => { if (event.persisted) routerRestores++; });
  // BFCache reactivation updates currentEntry before pageshow; do not emit a
  // preceding popstate or mark this document's router as interrupted.
  f.changeEntry('foreign-about', '/en/about', 'traverse');
  assert.equal(f.ownsCurrentEntry(), false);
  assert.equal(f.emit('pageshow', { persisted: true }).stopped, true);
  assert.equal(routerRestores, 0);
  assert.deepEqual(f.replacements, ['https://example.test/en/about']);
  f.assertNextUnchanged();
});

test('persisted pageshow allows Next to restore an owned same-policy BFCache entry', () => {
  const f = fixture(); let routerRestores = 0;
  f.window.addEventListener('pageshow', event => { if (event.persisted) routerRestores++; });
  f.changeEntry('about', '/en/about', 'push');
  f.changeEntry('home-entry', '/', 'traverse');
  assert.equal(f.emit('pageshow', { persisted: true }).stopped, false);
  assert.equal(routerRestores, 1);
  assert.deepEqual(f.replacements, []);
  f.assertNextUnchanged();
});

test('non-persisted pageshow does not trigger foreign-entry recovery', () => {
  const f = fixture();
  f.changeEntry('foreign-about', '/en/about', 'traverse');
  assert.equal(f.emit('pageshow', { persisted: false }).stopped, false);
  assert.deepEqual(f.replacements, []);
});

function parserHistoryFixture(requestPath, addressPath, readyState = 'loading') {
  const calls = [], listeners = {};
  let at = new URL(addressPath, 'https://example.test');
  const location = {
    get href() { return at.href; },
    get origin() { return at.origin; },
    get pathname() { return at.pathname; },
    get search() { return at.search; },
    replace(destination) { calls.push('replace:' + destination); },
  };
  const window = {
    location,
    performance: { getEntriesByType(type) {
      return type === 'navigation' ? [{ name: new URL(requestPath, location.origin).href }] : [];
    }},
    stop() { calls.push('stop'); },
    addEventListener(type, cb) { listeners[type] = cb; },
    removeEventListener(type) { delete listeners[type]; },
  };
  const document = { visibilityState: 'visible', readyState };
  runInNewContext(CSP_PREHYDRATION_SCRIPT, { window, document, URL });
  return { window, calls, listeners, navigate(url) { at = new URL(url, at); } };
}

test('rapid WebKit history traversal before parser-time script interrupts stale HTML and CSP', () => {
  const f = parserHistoryFixture('/en/academy/reiki/tantra-reiki', '/en/about');
  assert.deepEqual(f.calls, ['stop', 'replace:https://example.test/en/about']);
  assert.equal(f.window.__hhOptionalReadsDeparting, true);
  assert.equal(f.window.__cspPreHydration.destination, 'https://example.test/en/about');
  assert.equal(f.listeners.popstate, undefined, 'No hydration/router guards may bootstrap on a stale document');
});

test('parser-time popstate stops a still-loading document before fresh document replace', () => {
  const f = parserHistoryFixture('/en/academy/reiki/tantra-reiki', '/en/academy/reiki/tantra-reiki');
  assert.deepEqual(f.calls, []);
  f.navigate('/en/about');
  f.listeners.popstate({ stopImmediatePropagation() { f.calls.push('block-router'); } });
  assert.deepEqual(f.calls, ['block-router', 'stop', 'replace:https://example.test/en/about']);
  assert.equal(f.window.__cspPreHydration.destination, 'https://example.test/en/about');
});

for (const readyState of ['interactive', 'complete']) {
  test(`${readyState} prehydration popstate preserves the destination without aborting runtime chunks`, () => {
    const f = parserHistoryFixture('/en/about', '/en/about', readyState);
    assert.deepEqual(f.calls, []);
    f.navigate('/en/academy/reiki/tantra-reiki');
    f.listeners.popstate({ stopImmediatePropagation() { f.calls.push('block-router'); } });
    assert.deepEqual(f.calls, ['block-router', 'replace:https://example.test/en/academy/reiki/tantra-reiki']);
    assert.equal(f.window.__hhOptionalReadsDeparting, true);
    assert.equal(f.window.__cspPreHydration.destination, 'https://example.test/en/academy/reiki/tantra-reiki');
  });

  test(`${readyState} document whose URL already raced still stops stale HTML before startup`, () => {
    const f = parserHistoryFixture('/en/academy/reiki/tantra-reiki', '/en/about', readyState);
    assert.deepEqual(f.calls, ['stop', 'replace:https://example.test/en/about']);
    assert.equal(f.window.__hhOptionalReadsDeparting, true);
    assert.equal(f.window.__cspPreHydration.destination, 'https://example.test/en/about');
    assert.equal(f.listeners.popstate, undefined);
  });
}

test('normal parser-time documents and hash-only navigation never reload spuriously', () => {
  const fresh = parserHistoryFixture('/en/about', '/en/about');
  const hash = parserHistoryFixture('/en/about', '/en/about#profile');
  assert.deepEqual(fresh.calls, []);
  assert.deepEqual(hash.calls, []);
  assert.equal(fresh.window.__hhOptionalReadsDeparting, false);
  assert.equal(typeof fresh.listeners.popstate, 'function');
});

test('native fragment entry and Back stay in the loading document, while query changes still replace it', () => {
  const path = '/ru/shamanica';
  const f = parserHistoryFixture(path, path);
  const pop = () => f.listeners.popstate({ stopImmediatePropagation() { f.calls.push('block-router'); } });
  for (const fragment of ['#taoist-advice', '#homeopath-advice', '#homeopath-advice', '']) {
    f.navigate(path + fragment);
    pop();
  }
  assert.deepEqual(f.calls, []);
  assert.equal(f.window.__hhOptionalReadsDeparting, false);
  assert.equal(f.window.__cspPreHydration.destination, null);
  const other = path + '?view=other#shamanic-artifacts';
  f.navigate(other);
  pop();
  pop();
  assert.deepEqual(f.calls, ['block-router', 'stop', 'replace:https://example.test' + other, 'block-router']);
});

test('outgoing hydration cannot rewrite a foreign entry while its real URL is being replaced', () => {
  const diagnostics = 'https://example.test/en/services/free-situation-review';
  const support = 'https://example.test/en/services';
  const f = fixture({ key: 'diagnostics', path: '/en/services/free-situation-review' });
  const stale = { sameDocument: true, url: diagnostics };
  f.navigate('traverse', { sameDocument: true, url: support });
  f.pop('support', '/en/services');
  assert.equal(f.navigate('replace', stale).defaultPrevented, false, 'No hard replacement has begun');
  f.navigate('replace', { sameDocument: false, url: support });
  assert.equal(f.navigate('replace', stale).defaultPrevented, true, 'The old router must not corrupt the Support history entry');
  assert.equal(f.navigate('replace', { sameDocument: true, url: support }).defaultPrevented, false);
  assert.equal(f.navigate('replace', stale, { userInitiated: true }).defaultPrevented, true, 'WebKit retains the earlier traversal activation');
  assert.equal(f.navigate('replace', { sameDocument: true, url: support + '?other' }).defaultPrevented, false);
  assert.equal(f.navigate('replace', stale, { sourceElement: {} }).defaultPrevented, false);
  assert.equal(f.navigate('replace', stale, { cancelable: false }).defaultPrevented, false);
  f.emit('pointerdown', { isTrusted: true });
  assert.equal(f.navigate('replace', stale).defaultPrevented, false, 'A fresh user action owns the next navigation');
  f.emit('pagehide');
  assert.equal(f.navigate('replace', stale).defaultPrevented, false, 'A restored document has no stale pending replacement');
  f.assertNextUnchanged();
});


test('enabled coach CDN crosses only the approved document policy boundary',()=>{
 const pilotOrigin='https://media.example.com';
 const normal=fixture({pilotOrigin});
 assert.equal(normal.click('/en/my-coach').defaultPrevented,true);
 assert.deepEqual(normal.assignments,['https://example.test/en/my-coach']);
 const coach=fixture({path:'/en/my-coach',cspClass:'coach-practice-r2',pilotOrigin});
 assert.equal(coach.click('/en/my-coach/programs/anti-stress').defaultPrevented,true);
 assert.deepEqual(coach.assignments,['https://example.test/en/my-coach/programs/anti-stress']);
 coach.assignments.length=0;
 assert.equal(coach.click('/en/about').defaultPrevented,true);
 assert.deepEqual(coach.assignments,['https://example.test/en/about']);
});

for (const locale of ['ru', 'en', 'es']) {
  for (const pilotOrigin of ['', 'https://media.example.com']) {
    test(`${locale} course entry loads session CSP with coach CDN ${pilotOrigin ? 'enabled' : 'disabled'}`, () => {
      const path = `/${locale}/my-coach/programs/clarity`;
      const destination = `/${locale}/coaching/sessions?coach=mira&clarityDay=1#session`;
      const f = fixture({ path, cspClass: pilotOrigin ? 'public-coach-r2' : 'public-video', pilotOrigin });
      assert.equal(f.click(destination).defaultPrevented, true);
      assert.deepEqual(f.assignments, ['https://example.test' + destination]);
      assert.deepEqual(f.replacements, [], 'Course arrival must not trigger a reload loop');
      f.assertNextUnchanged();
    });
  }

  test(`${locale} session arrival and same-locale query/history updates do not reload`, () => {
    const path = `/${locale}/coaching/sessions?coach=mira&clarityDay=1`;
    const destination = `/${locale}/coaching/sessions?coach=caesar&program=anti-stress#session`;
    const f = fixture({ key: 'session', path, cspClass: `coach-session-${locale}` });
    assert.deepEqual(f.replacements, [], 'A fresh session document must match its server class');
    assert.equal(f.click(destination).defaultPrevented, false);
    f.changeEntry('second-coach', destination, 'push');
    f.flushPathnameEffect();
    assert.equal(f.pop('session', path).stopped, false);
    assert.equal(f.pop('second-coach', destination).stopped, false);
    assert.deepEqual(f.replacements, []);
    assert.deepEqual(f.assignments, []);
    f.assertNextUnchanged();
  });

  test(`${locale} programmatic session entry replaces the document and preserves the query`, () => {
    const f = fixture({ path: `/${locale}/my-coach/programs/clarity` });
    const destination = `/${locale}/coaching/sessions?coach=mira&clarityDay=1`;
    f.changeEntry('session', destination, 'push');
    f.flushPathnameEffect();
    assert.deepEqual(f.replacements, ['https://example.test' + destination]);
    f.assertNextUnchanged();
  });
}

test('session locale changes and exits load the destination document policy', () => {
  for (const from of ['ru', 'en', 'es']) {
    const f = fixture({ path: `/${from}/coaching/sessions`, cspClass: `coach-session-${from}` });
    const destinations = ['ru', 'en', 'es'].filter(locale => locale !== from)
      .map(locale => `/${locale}/coaching/sessions?coach=caesar`);
    destinations.push(`/${from}/my-coach/programs/clarity`);
    for (const destination of destinations) assert.equal(f.click(destination).defaultPrevented, true);
    assert.deepEqual(f.assignments, destinations.map(path => 'https://example.test' + path));
    f.assertNextUnchanged();
  }
});

test('Back and Forward cross session policies even without the Navigation API', () => {
  const course = '/ru/my-coach/programs/clarity';
  const session = '/ru/coaching/sessions?coach=mira&clarityDay=1';
  for (const navigationAvailable of [true, false]) {
    const publicDocument = fixture({ key: 'course', path: course, navigationAvailable });
    // Existing tabs may already have created these entries under the old policy.
    publicDocument.changeEntry('session', session, 'push');
    assert.equal(publicDocument.pop('course', course).stopped, false);
    assert.equal(publicDocument.pop('session', session).stopped, true);
    assert.deepEqual(publicDocument.replacements, ['https://example.test' + session]);
    const sessionDocument = fixture({ key: 'session', path: session, cspClass: 'coach-session-ru', navigationAvailable });
    assert.deepEqual(sessionDocument.replacements, [], 'The replacement document must not reload itself');
    assert.equal(sessionDocument.pop('course', course).stopped, true);
    assert.deepEqual(sessionDocument.replacements, ['https://example.test' + course]);
    publicDocument.assertNextUnchanged();
    sessionDocument.assertNextUnchanged();
  }
});

test('two rapid foreign history traversals preserve the original owned URL and read gate', () => {
  const origin = 'https://example.test';
  const alchemy = origin + '/en/services/alchemy-of-soul';
  const about = origin + '/en/about';
  const tantra = origin + '/en/academy/reiki/tantra-reiki';
  const f = fixture({ key: 'alchemy', path: '/en/services/alchemy-of-soul' });
  // Browser evidence 16299132651: the Alchemy document begins a hard
  // replacement to About, receives a late pageshow, then traverses to Tantra.
  f.navigate('traverse', { sameDocument: true, url: about });
  assert.equal(f.pop('foreign-about', '/en/about').stopped, true);
  f.navigate('replace', { sameDocument: false, url: about });
  f.emit('pageshow', { persisted: false });
  assert.equal(f.window.__hhOptionalReadsDeparting, true);
  assert.equal(f.ownsCurrentEntry(), false);
  f.navigate('traverse', { sameDocument: true, url: tantra });
  assert.equal(f.pop('foreign-tantra', '/en/academy/reiki/tantra-reiki').stopped, true);
  f.navigate('replace', { sameDocument: false, url: tantra });
  const stale = { sameDocument: true, url: alchemy };
  assert.equal(f.navigate('replace', stale).defaultPrevented, true);
  assert.equal(f.navigate('replace', stale, { userInitiated: true }).defaultPrevented, true);
  assert.equal(f.navigate('replace', { sameDocument: true, url: tantra }).defaultPrevented, false);
  assert.equal(f.navigate('replace', { sameDocument: true, url: origin + '/en/services' }).defaultPrevented, false);
  assert.equal(f.navigate('replace', stale, { sourceElement: {} }).defaultPrevented, false);
  assert.equal(f.navigate('replace', stale, { cancelable: false }).defaultPrevented, false);
  assert.deepEqual(f.replacements, [about, tantra]);
  assert.equal(f.ownsCurrentEntry(), false);
  f.changeEntry('alchemy', '/en/services/alchemy-of-soul', 'traverse');
  f.emit('pageshow', { persisted: true });
  assert.equal(f.ownsCurrentEntry(), true);
  assert.equal(f.window.__hhOptionalReadsDeparting, false);
  f.assertNextUnchanged();
});

test('private Express intake stays mounted for Dion, including OAuth and protocol returns', () => {
  for (const lang of ['en', 'ru', 'es']) {
    const root = '/' + lang + '/coaching/intake';
    for (const suffix of ['?express=1&coach=dion', '?coach=dion&express=1&hh_resume=my-coach-action',
      '/?express=1&coach=dion&attempt=12345678-1234-4234-8234-123456789abc']) {
      const path = root + suffix;
      const intake = fixture({ path, cspClass: 'private' });
      intake.remountEffects();
      intake.emit('pageshow', { persisted: true });
      assert.deepEqual(intake.replacements, [], 'hydrating an Express URL must never reload itself');
      assert.equal(intake.click(root).defaultPrevented, true);
      assert.deepEqual(intake.assignments, ['https://example.test' + root]);
      const catalog = fixture({ path: '/' + lang + '/coaching/sessions?coach=dion' });
      assert.equal(catalog.click(path).defaultPrevented, true);
      assert.deepEqual(catalog.assignments, ['https://example.test' + path]);
    }
    for (const suffix of ['', '?express=0', '?express=1&express=1']) {
      const other = fixture({ path: root + suffix });
      assert.deepEqual(other.replacements, []);
      assert.equal(other.click(root + '?express=1&coach=dion').defaultPrevented, true);
    }
  }
});


test('recorded meditation opens under its media CSP and stays soft between matching portraits',()=>{
 const from=fixture({path:'/ru/about'});
 const destination='/ru/my-coach/profile/merlin#practice';
 assert.equal(from.click(destination).defaultPrevented,true);
 assert.deepEqual(from.assignments,['https://example.test'+destination]);
 const portrait=fixture({path:destination,cspClass:'coach-practice-media'});
 assert.deepEqual(portrait.replacements,[]);
 assert.equal(portrait.click('/ru/my-coach/profile/mira#practice').defaultPrevented,false);
 assert.equal(portrait.click('/ru/my-coach/profile/carmen#practice').defaultPrevented,true);
 assert.equal(portrait.click('/ru/about').defaultPrevented,true);
 portrait.assertNextUnchanged();
});

test('a second cross-document Back cannot reopen stale history replacement on the departing key', () => {
  const origin = 'https://example.test';
  const from = '/en/services/alchemy-of-soul', services = '/en/services', coach = '/en/my-coach';
  const f = fixture({ key: 'alchemy', path: from });
  f.navigate('traverse', { sameDocument: true, url: origin + services });
  assert.equal(f.pop('services', services).stopped, true);
  f.navigate('replace', { sameDocument: false, url: origin + services });
  const realBack = f.navigate('traverse', { sameDocument: false, url: origin + coach }, { cancelable: false });
  assert.equal(realBack.defaultPrevented, false);
  assert.equal(f.ownsCurrentEntry(), false, 'WebKit has not committed its next native entry');
  const stale = { sameDocument: true, url: origin + from };
  assert.equal(f.navigate('replace', stale).defaultPrevented, true, 'Preserve Services until the second Back really commits');
  assert.equal(f.navigate('replace', { sameDocument: true, url: origin + services + '?explicit=1' }).defaultPrevented, false);
  f.changeEntry('coach', coach, 'traverse');
  assert.equal(f.navigate('replace', stale).defaultPrevented, false, 'A different current key must not inherit the old replay guard');
  assert.deepEqual(f.replacements, [origin + services]);
  f.assertNextUnchanged();
});

test('WebKit 390: a stale layout replacement cannot cancel the second cross-document Back', () => {
 const origin = 'https://example.test', service = '/en/services', home = '/en/my-coach';
 const f = fixture({ key:'track', path: service + '?track=wu-xing' });
 f.navigate('traverse', { sameDocument:true, url:origin+service });
 f.pop('services',service);
 assert.equal(f.navigate('replace',{sameDocument:false,url:origin+service}).defaultPrevented,false,'first foreign-tree repair remains allowed');
 assert.equal(f.navigate('traverse',{sameDocument:false,url:origin+home},{cancelable:false}).defaultPrevented,false);
 assert.equal(f.navigate('replace',{sameDocument:true,url:origin+service}).defaultPrevented,false,'Next may write the same state without redirecting');
 assert.equal(f.navigate('replace',{sameDocument:false,url:origin+service}).defaultPrevented,true,'the late app-layout location.replace must not cancel Back');
 assert.equal(f.navigate('replace',{sameDocument:false,url:origin+service},{userInitiated:true}).defaultPrevented,false);
 assert.equal(f.navigate('replace',{sameDocument:false,url:origin+service+'?explicit=1'}).defaultPrevented,false);
 f.changeEntry('home',home,'traverse');
 assert.equal(f.navigate('replace',{sameDocument:false,url:origin+home}).defaultPrevented,false,'new entry is not blocked');
 f.assertNextUnchanged();
});

test('late hydration never restarts a parser redirect superseded by a new native Back', () => {
 const origin = 'https://example.test', services = '/en/services', coach = '/en/my-coach';
 const f = fixture({ key:'track', path: services + '?track=wu-xing', deferEffects:true });
 f.navigate('traverse',{sameDocument:true,url:origin+services});
 assert.equal(f.pop('services',services).stopped,true);
 assert.equal(f.window.__cspPreHydration.destination,origin+services);
 assert.equal(f.navigate('traverse',{sameDocument:false,url:origin+coach},{cancelable:false}).defaultPrevented,false);
 assert.equal(f.window.__cspPreHydration.destination,null);
 f.remountEffects();
 assert.deepEqual(f.replacements,[origin+services]);
 f.assertNextUnchanged();
});


test('parser-time CSP guard compacts only static trivia and retains every executable token', () => {
  const original=CSP_PREHYDRATION_SOURCE.split('\n'), compact=CSP_PREHYDRATION_SCRIPT.split('\n');
  assert.equal(original.length,compact.length,'preserve every ASI line boundary');
  assert.ok(!CSP_PREHYDRATION_SOURCE.includes(String.fromCharCode(96)),'no nested template string with meaningful indentation');
  assert.ok(original.every(line=>!line.endsWith(String.fromCharCode(92))),'no multiline string continuations');
  for(let i=0;i<original.length;i++){
    const expected=original[i].trimStart();
    assert.equal(compact[i],expected.startsWith('//')?'':expected,'noncomment line '+i);
  }
  const tokens=script=>{
    const scanner=ts.createScanner(ts.ScriptTarget.Latest,true,ts.LanguageVariant.Standard,script), result=[];
    for(let kind=scanner.scan();kind!==ts.SyntaxKind.EndOfFileToken;kind=scanner.scan())result.push([kind,scanner.getTokenText()]);
    return result;
  };
  assert.deepEqual(tokens(CSP_PREHYDRATION_SCRIPT),tokens(CSP_PREHYDRATION_SOURCE),'every nontrivia token is unchanged');
  assert.doesNotThrow(()=>new Function(CSP_PREHYDRATION_SCRIPT));
  assert.ok(Buffer.byteLength(CSP_PREHYDRATION_SOURCE)-Buffer.byteLength(CSP_PREHYDRATION_SCRIPT)>2500);
});

test('a programmatic cross-policy push replaces the document before a delayed pathname render', async () => {
  const page = fixture({path:'/en/about'});
  page.remountEffects();
  const target='/en/academy/reiki/tantra-reiki?source=course#start';
  page.changeEntry('tantra',target,'push');
  await Promise.resolve();
  assert.deepEqual(page.replacements,['https://example.test'+target]);
  page.flushPathnameEffect();
  assert.equal(page.replacements.length,1);
  page.assertNextUnchanged();
});

test('a superseded push cannot reload the outgoing destination', async () => {
  const page = fixture({path:'/en/about'});
  page.changeEntry('tantra','/en/academy/reiki/tantra-reiki','push');
  page.changeEntry('services','/en/services','push');
  await Promise.resolve();
  assert.deepEqual(page.replacements,[]);
  page.assertNextUnchanged();
});
