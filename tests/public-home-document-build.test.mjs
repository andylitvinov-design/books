import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { restoreStyles } from '../scripts/home-deferred-css.mjs';
import { compilePublicDocument, deferStylesheetTag } from '../scripts/build-public-home-documents.mjs';

const nonce = 'a'.repeat(32);
const csp = "default-src 'self'; script-src 'self' 'nonce-" + nonce + "' 'strict-dynamic'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
const source = '<!DOCTYPE html><html lang="en"><head>' +
  '<style>.original-inline-fixture{color:teal}</style>' +
  '<link rel="preload" as="image" fetchpriority="high" href="/images/holistic-house/scenic.webp">' +
  '<link rel="preload" as="image" fetchpriority="high" href="/images/holistic-house/my-coach-motion/mira-still.webp">' +
  '<link rel="preload" as="style" href="/_next/static/css/home.css?dpl=fixture">' +
  '<link rel="stylesheet" href="/_next/static/css/home.css?dpl=fixture" data-precedence="next">' +
  '<script src="/_next/static/chunks/app.js?dpl=fixture" nonce="' + nonce + '" async></script>' +
  '</head><body><main data-my-coach-catalog><h1 class="mast">My Coach</h1><section data-my-coach-hero="mira"><span data-coach-motion-context="hero"><img src="/images/holistic-house/my-coach-motion/mira-still.webp" loading="eager" fetchpriority="high"></span></section><details><summary class="visible-summary">Menu</summary><p class="closed-menu">Menu content</p><div hidden><p class="hidden-stream">Hidden content</p></div></details></main><section class="service-home-about"><p class="below-fold-copy">Below the fold</p></section>' +
  '<script nonce="' + nonce + '">self.initial="' + nonce + '"</script></body></html>';
const hash = bytes => 'sha256-' + createHash('sha256').update(bytes).digest('base64');

test('the build pins only authorized scripts, preserves the public React document and defers complete styles', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'public-home-'));
  try {
    await mkdir(join(dir, 'static/css'), {recursive: true});
    await mkdir(join(dir, 'static/chunks'), {recursive: true});
    await writeFile(join(dir, 'static/css/home.css'), '.mast{color:green}.admin-editor{color:red}.service-home-about{display:grid}.below-fold-copy{color:purple}.visible-summary{color:blue}.closed-menu{color:orange}.hidden-stream{color:brown}');
    await writeFile(join(dir, 'static/chunks/app.js'), 'self.started=true');
    const options = {source, csp, locale: 'en', origin: 'http://127.0.0.1:8765', buildDir: dir, buildId: 'exact-build'};
    await assert.rejects(compilePublicDocument({...options, source: source.replace('<main data-my-coach-catalog>', '<main hidden data-my-coach-catalog>')}), /hero is hidden behind a JavaScript-dependent boundary/);
    const result = await compilePublicDocument(options);
    assert.equal(result.buildId, 'exact-build');
    assert.equal(gunzipSync(Buffer.from(result.gzip, 'base64')).toString(), result.html);
    assert.equal(brotliDecompressSync(Buffer.from(result.br, 'base64')).toString(), result.html);
    assert.equal(result.portrait, '/images/holistic-house/my-coach-motion/mira-still.webp');
    const heroPreload = '<link rel="preload" as="image" fetchpriority="high" href="/images/holistic-house/my-coach-motion/mira-still.webp">';
    const lateSource = source.replace(heroPreload, '').replace('</head>', heroPreload + '</head>');
    const late = await compilePublicDocument({...options, source: lateSource});
    assert.ok(late.html.indexOf(heroPreload) < late.html.indexOf('<style data-home-critical-css="">'));
    assert.equal(late.html.split(heroPreload).length - 1, 1);
    assert.equal(result.html.split(heroPreload).length - 1, 1);
    assert.equal(late.policy, result.policy);
    const media = await compilePublicDocument({...options, source: source.replace('data-precedence="next">', 'data-precedence="next" media="screen">')});
    assert.ok(media.html.includes('data-home-original-media="screen"'));
    assert.ok(media.html.includes('<link media="print" fetchpriority="high" data-home-full-style=""'));
    assert.ok(media.html.includes('<noscript><link rel="stylesheet"'));
    assert.ok(!media.html.includes('<link disabled data-home-full-style'));
    const prioritySource = source.replace('data-precedence="next">', 'fetchpriority="low" data-precedence="next" media="screen">');
    const priority = await compilePublicDocument({...options, source: prioritySource});
    const liveStyle = priority.html.match(/<link\b[^>]*\bdata-home-full-style=""[^>]*>/)?.[0];
    assert.ok(liveStyle, 'The original full stylesheet must remain a live non-blocking link');
    assert.equal((liveStyle.match(/\sfetchpriority=/g) || []).length, 1, 'Do not emit duplicate priority attributes');
    assert.match(liveStyle, /\sfetchpriority="high"/);
    assert.match(liveStyle, /\smedia="print"/);
    assert.match(liveStyle, /\sdata-home-original-media="screen"/);
    assert.match(liveStyle, /\sdata-home-original-fetchpriority="low"/);
    assert.match(liveStyle, /href="\/_next\/static\/css\/home\.css\?dpl=fixture"/);
    assert.ok(priority.html.includes('<noscript><link rel="stylesheet" href="/_next/static/css/home.css?dpl=fixture" fetchpriority="low" data-precedence="next" media="screen"></noscript>'));
    assert.equal(priority.policy, result.policy, 'A priority hint must not alter authorized scripts');

    assert.ok(result.html.includes('integrity="' + hash('self.started=true') + '"'));
    assert.ok(result.html.includes('src="/_next/static/chunks/app.js?dpl=fixture"'), 'Keep the original deployment on requests for SRI-pinned JavaScript');
    assert.ok(result.policy.includes("'" + hash('self.initial=""') + "'"));
    assert.ok(result.policy.includes("object-src 'none'; base-uri 'none'; frame-ancestors 'none'"));
    assert.ok(!result.html.includes(nonce) && !result.policy.includes(nonce));
    assert.match(result.html, /<style data-home-critical-css="">[^<]*\.mast\{/);
    assert.doesNotMatch(result.html, /\.admin-editor/);
    assert.match(result.html, /<style data-home-critical-css="">[^<]*\.service-home-about\{/);
    assert.doesNotMatch(result.html, /\.below-fold-copy\{/);
    assert.ok(result.html.includes('<p class="below-fold-copy">Below the fold</p>'));
    assert.match(await readFile(join(dir, 'static/css/home.css'), 'utf8'), /\.below-fold-copy\{color:purple\}/);
    assert.match(result.html, /<noscript><link rel="stylesheet"/);
    assert.doesNotMatch(result.html, /rel="preload" as="style"/);
    assert.match(result.html, /<link media="print" fetchpriority="high" data-home-full-style="" rel="stylesheet" href="\/_next\/static\/css\/home\.css\?dpl=fixture" data-precedence="next">/);
    assert.match(result.html, /data-home-full-style/);
    assert.equal(result.html.split('.original-inline-fixture{color:teal}').length - 1, 1, 'original inline styles must not be copied into critical CSS');
    assert.match(result.html, /Promise\.all\(pending\)/);
    assert.match(result.html, /setTimeout\(activateFallback, 2500\)/);
    assert.match(result.html, /<link media="print" fetchpriority="high" data-home-full-style/);
    assert.ok(result.policy.includes("'" + hash(restoreStyles) + "'"));
    assert.match(result.html, /<style data-home-critical-css="">[^<]*\.visible-summary\{/);
    assert.doesNotMatch(result.html, /\.closed-menu\{|\.hidden-stream\{/);
    assert.ok(result.html.includes('<p class="closed-menu">Menu content</p>'));
    assert.ok(result.html.includes('<p class="hidden-stream">Hidden content</p>'));
    await assert.rejects(compilePublicDocument({...options, locale: 'es'}), /public production home/);
    await assert.rejects(compilePublicDocument({...options, source: source.replace('</body>', '<template data-dgst="fixture"></template></body>')}), /failed React boundary/);
    await assert.rejects(compilePublicDocument({...options, source: source.replace('</head>', '<link rel="stylesheet" href="/_next/static/css/missing.css"></head>')}), /ENOENT/);
    await assert.rejects(compilePublicDocument({...options, source: source.replace('<script nonce=', '<script data-untrusted=')}), /outside the server nonce policy/);
    await assert.rejects(compilePublicDocument({...options, source: source.replace('/_next/static/chunks/app.js', '/api/client')}), /Unexpected public build asset/);
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});


test('deferred stylesheet hints preserve exact href, precedence and original attributes in either order', () => {
  const examples = [
    ['<link rel="stylesheet" href="/_next/static/css/home.css?dpl=a" data-precedence="next">', {}],
    ['<link media="screen" rel="stylesheet" fetchpriority="low" href="/_next/static/css/home.css?dpl=a" data-precedence="next">', {media: 'screen', fetchpriority: 'low'}],
    ["<LINK FETCHPRIORITY='auto' href='/_next/static/css/home.css?dpl=a' MEDIA='print' data-precedence='next'>", {media: 'print', fetchpriority: 'auto'}],
  ];
  for (const [tag, attributes] of examples) {
    const loc = {startOffset: 137, attrs: {}};
    for (const name of Object.keys(attributes)) {
      const match = new RegExp('\\s' + name + '\\s*=', 'i').exec(tag);
      assert.ok(match);
      loc.attrs[name] = {startOffset: loc.startOffset + match.index + 1};
    }
    const result = deferStylesheetTag(tag, loc);
    assert.equal((result.match(/\sfetchpriority=/gi) || []).length, 1);
    assert.equal((result.match(/\smedia=/gi) || []).length, 1);
    assert.match(result, /^<link media="print" fetchpriority="high" data-home-full-style=""/);
    assert.ok(result.includes("/_next/static/css/home.css?dpl=a"));
    assert.match(result, /data-precedence=["']next["']/);
    for (const [name, value] of Object.entries(attributes)) {
      assert.match(result, new RegExp('data-home-original-' + name + '=["\\x27]' + value + '["\\x27]', 'i'));
    }
  }
});

function deferredFixture(globals = {}, posters = [], initialReadyState = 'loading', portraitOptions = {}) {
  const events = {}, frames = [], timers = new Map(), requests = [];
  let decoded, removed = false, count = 0;
  const links = [null, 'screen'].map(media => ({
    media: 'print', 'data-home-original-media': media, sheet: null, handlers: {},
    getAttribute(k) { return this[k]; },
    setAttribute(k, v) { this[k] = v; },
    removeAttribute(k) { this[k] = null; },
    addEventListener(k, fn) { this.handlers[k] = fn; },
    fire(k) { if (k === 'load') this.sheet = {}; this.handlers[k](); },
  }));
  links.forEach((link, i) => Object.defineProperty(link, 'disabled', {
    get() { return this.off ?? false; },
    set(v) { this.off = v; if (!v) requests.push(i); },
  }));
  const portrait = {
    complete: true, naturalWidth: 100, handlers: {}, ...portraitOptions,
    addEventListener(type, listener) { this.handlers[type] = listener; },
    removeEventListener(type, listener) { if (this.handlers[type] === listener) delete this.handlers[type]; },
    decode: () => new Promise(resolve => { decoded = resolve; }),
  };
  const document = {
    readyState: initialReadyState,
    adoptedStyleSheets: [],
    querySelectorAll: selector => selector.startsWith('link[') ? links : posters,
    querySelector(selector) {
      if (selector === 'style[data-home-critical-css]') return {remove() { removed = true; }};
      if (selector === '[data-my-coach-hero] [data-coach-motion-context="hero"] img') return portrait;
      return null;
    },
  };
  vm.runInNewContext(restoreStyles, {
    ...globals, document,
    addEventListener(k, listener) {
      const previous = events[k];
      events[k] = () => { previous?.(); listener(); };
    },
    removeEventListener() {},
    requestAnimationFrame: f => frames.push(f),
    setTimeout: (f, ms) => { timers.set(++count, {f, ms}); return count; },
    clearTimeout: id => timers.delete(id),
  });
  return {links, requests, frames, events, document, portrait, decode: () => decoded(),
    removed: () => removed, tick(ms) {
      for (const [id, timer] of [...timers]) if (timer.ms === ms) {
        timers.delete(id); timer.f();
      }
    }};
}
const flush = () => new Promise(resolve => setImmediate(resolve));
test('observes the original sheets at DOM ready without waiting for portrait decode or another frame', async () => {
  const f = deferredFixture();
  assert.equal(f.links[0].handlers.load, undefined, 'Do not take a partial stylesheet inventory before DOM readiness');
  f.document.readyState = 'interactive'; f.events.DOMContentLoaded();
  assert.deepEqual(f.requests, []);
  assert.equal(typeof f.links[0].handlers.load, 'function');
  assert.equal(f.frames.length, 0, 'An available complete cascade must not depend on a paint callback');
  f.links[0].fire('load'); await flush();
  assert.equal(f.links[0].media, 'print', 'Preserve the atomic cascade until all original sheets are ready');
  f.links[1].fire('load'); await flush();
  assert.equal(f.links[0].media, null); assert.equal(f.links[1].media, 'screen');
  assert.equal(f.removed(), true);
  f.events.scroll(); assert.deepEqual(f.requests, []);
});
test('already loaded sheets take over at DOM ready even when the portrait never decodes', async () => {
  const f = deferredFixture();
  for (const link of f.links) link.sheet = {cssRules: [{}]};
  f.document.readyState = 'interactive'; f.events.DOMContentLoaded();
  await flush();
  assert.equal(f.links[0].media, null); assert.equal(f.links[1].media, 'screen');
  assert.equal(f.frames.length, 0);
  assert.equal(f.removed(), true);
});
test('early loading interaction does not strand the stylesheet inventory and late installation remains idempotent', async () => {
  const loading = deferredFixture();
  loading.events.pointerdown();
  assert.equal(loading.links[0].handlers.load, undefined);
  loading.document.readyState = 'interactive'; loading.events.DOMContentLoaded();
  loading.links[0].fire('load'); loading.links[1].fire('load'); await flush();
  assert.equal(loading.removed(), true);
  const late = deferredFixture({}, [], 'complete');
  assert.equal(late.events.DOMContentLoaded, undefined);
  const listener = late.links[0].handlers.load;
  assert.equal(typeof listener, 'function');
  late.events.pointerdown();
  assert.equal(late.links[0].handlers.load, listener, 'Interaction cannot replace the pending sheet observers');
  late.links[0].fire('load'); late.links[1].fire('load'); await flush();
  assert.equal(late.removed(), true);
});

test('early interaction enables CSS and stylesheet errors keep the critical fallback', async () => {
  const f = deferredFixture();
  f.document.readyState = 'interactive'; f.events.DOMContentLoaded(); f.events.pointerdown();
  assert.deepEqual(f.requests, []);
  f.links[0].fire('error'); f.links[1].fire('load'); await flush();
  assert.equal(f.links[1].media, 'screen'); assert.equal(f.removed(), false);
});
test('a sheet whose error event has already fired keeps the critical fallback', async () => {
  const f = deferredFixture();
  f.links[0].sheet = {cssRules: []};
  f.links[1].sheet = {cssRules: [{}]};
  f.document.readyState = 'interactive'; f.events.DOMContentLoaded(); f.events.pointerdown();
  await flush(); f.tick(2500);
  assert.equal(f.links[0].media, null);
  assert.equal(f.links[1].media, 'screen');
  assert.equal(f.removed(), false);
});
test('bounded stylesheet fallback restores media without waiting for a portrait or paint frame', () => {
  const f = deferredFixture();
  f.document.readyState = 'interactive'; f.events.DOMContentLoaded();
  assert.deepEqual(f.requests, []); f.tick(2500);
  assert.equal(f.links[0].media, null); assert.equal(f.links[1].media, 'screen');
  assert.equal(f.removed(), false);
});

test('catalog images return to native loading on proximity, focus and stylesheet failure', async () => {
  for (const exit of ['near', 'focus', 'css-error', 'prior-error', 'unsupported']) {
    let deliver;
    const observed = new Set();
    const posters = ['max', 'alex'].map(id => ({getAttribute: () => id}));
    const f = deferredFixture({
      CSS: {escape: value => value}, CSSStyleSheet: class { replaceSync(rule) { this.rule = rule; } },
      matchMedia: () => ({matches: true}), location: {hash: ''}, scrollY: 0,
      IntersectionObserver: class {
        constructor(callback) { if (exit === 'unsupported') throw Error('unavailable'); deliver = callback; }
        observe(node) { observed.add(node); }
        unobserve(node) { observed.delete(node); }
        disconnect() { observed.clear(); }
      },
    }, posters);
    const sheet = f.document.adoptedStyleSheets[0];
    if (exit === 'unsupported') assert.equal(sheet, undefined);
    else assert.match(sheet.rule, /img\[loading="lazy"\]\{display:none/);
    f.document.readyState = 'interactive';
    if (exit === 'prior-error') f.links[0].sheet = {cssRules: []};
    f.events.DOMContentLoaded(); f.tick(1200);
    if (exit === 'prior-error') f.tick(2500);
    else f.links[0].fire(exit === 'css-error' ? 'error' : 'load');
    f.links[1].fire('load');
    await flush();
    assert.equal(f.links[0].media, null, 'the original stylesheet was activated');
    if (exit === 'near') {
      assert.equal(observed.size, 2);
      deliver([{target: posters[0], isIntersecting: true}]);
      assert.match(sheet.rule, /:not\(\[data-coach-motion-media="max"\]\)/);
      assert.equal(observed.size, 1);
      deliver([{target: posters[1], isIntersecting: true}]);
    } else if (exit === 'focus') f.events.focusin();
    assert.equal(f.document.adoptedStyleSheets.length, 0, exit);
    assert.equal(observed.size, 0, exit);
  }
});

test('the first eager portrait precedes secondary requests under either motion preference without changing the cascade', async () => {
  for (const reducedMotion of [false, true]) for (const finish of ['load', 'error', 'cached', 'cached-error']) {
    const f = deferredFixture({
      CSS: {escape: value => value}, CSSStyleSheet: class { replaceSync(rule) { this.rule = rule; } },
      matchMedia: query => ({matches: query.includes('prefers-reduced-motion') ? reducedMotion : true}), location: {hash: ''}, scrollY: 0,
      IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    }, [{getAttribute: () => 'alex'}], 'loading', {
      complete: finish.startsWith('cached'), naturalWidth: finish === 'cached-error' ? 0 : 100,
      src: '/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp',
    });
    const [directory, priority] = f.document.adoptedStyleSheets;
    assert.ok(priority, 'The same supported first-screen admission installs the bounded secondary hint');
    assert.match(priority.rule, /\[data-my-coach-rail\] \[data-persona="genie"\] > picture > img\[loading="lazy"\]\[src\$="\/genie-natural-opening-v2\.webp"\]\{display:none!important\}/);
    assert.doesNotMatch(priority.rule, /\[data-my-coach-rail\] \[data-persona\]\[aria-hidden/);
    assert.doesNotMatch(priority.rule, /\[data-my-coach-rail\] img\[/);
    assert.match(priority.rule, /\[data-my-coach-hero\] > \[data-persona\]/);
    assert.doesNotMatch(priority.rule, /data-coach-motion-context="hero".*display:none/);
    assert.doesNotMatch(priority.rule, /(?:animation|transition|video|data-coach-motion-context="hero"[^}]*display:none)/, 'Static priority cannot change reduced-motion, video or the eager portrait');
    f.document.readyState = 'interactive'; f.events.DOMContentLoaded();
    if (!finish.startsWith('cached')) {
      assert.equal(f.document.adoptedStyleSheets.includes(priority), true);
      f.portrait.handlers[finish]();
    }
    assert.equal(priority.rule, '', 'Native fallback and rail images are restored on success or any error');
    assert.equal(f.document.adoptedStyleSheets.length, 1);
    assert.equal(f.document.adoptedStyleSheets[0], directory, 'Preserve the same original directory sheet');
    assert.equal(f.portrait.handlers.load, undefined); assert.equal(f.portrait.handlers.error, undefined);
    assert.equal(f.portrait.src, '/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp');
    assert.equal(f.links[0].media, 'print', 'Portrait readiness cannot activate an incomplete cascade');
    assert.equal(f.removed(), false);
    f.links[0].fire('load'); f.links[1].fire('load'); await flush();
    assert.equal(f.removed(), true, 'The original independent all-sheet handoff remains authoritative');
  }
});

test('a stalled first portrait releases every secondary resource on intent, timeout or page departure', () => {
  for (const reducedMotion of [false, true]) for (const finish of ['pointerdown', 'touchstart', 'focusin', 'keydown', 'scroll', 'beforeprint', 'pagehide', 'timeout']) {
    const f = deferredFixture({
      CSS: {escape: value => value}, CSSStyleSheet: class { replaceSync(rule) { this.rule = rule; } },
      matchMedia: query => ({matches: query.includes('prefers-reduced-motion') ? reducedMotion : true}), location: {hash: ''}, scrollY: 0,
      IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    }, [{getAttribute: () => 'alex'}], 'loading', {complete: false});
    const priority = f.document.adoptedStyleSheets[1];
    f.document.readyState = 'interactive'; f.events.DOMContentLoaded();
    if (finish === 'timeout') f.tick(2500); else f.events[finish]();
    assert.equal(priority.rule, '', finish);
    assert.equal(f.document.adoptedStyleSheets.includes(priority), false, finish);
    assert.equal(f.portrait.handlers.load, undefined, finish);
    assert.equal(f.portrait.handlers.error, undefined, finish);
    // Late callbacks cannot bring back a temporary rule or request another asset.
    f.events.DOMContentLoaded();
    assert.equal(priority.rule, '', finish);
    assert.deepEqual(f.requests, [], 'Keep each original link enabled and issued only once');
  }
});

test('secondary loading stays native for deep links, restored scroll, wide screens and unsupported browsers', () => {
  for (const mode of ['hash', 'scroll', 'wide', 'unsupported']) {
    const f = deferredFixture({
      CSS: {escape: value => value}, CSSStyleSheet: class { replaceSync(rule) { this.rule = rule; } },
      matchMedia: query => ({matches: query.includes('prefers-reduced-motion') ? false : mode !== 'wide'}),
      location: {hash: mode === 'hash' ? '#all-coaches' : ''}, scrollY: mode === 'scroll' ? 1 : 0,
      IntersectionObserver: mode === 'unsupported' ? undefined : class { observe() {} unobserve() {} disconnect() {} },
    }, [], 'loading', {complete: false});
    assert.equal(f.document.adoptedStyleSheets.length, 0, mode);
    assert.equal(f.portrait.handlers.load, undefined, mode);
    f.document.readyState = 'interactive'; f.events.DOMContentLoaded();
    assert.equal(f.document.adoptedStyleSheets.length, 0, mode);
  }
});
