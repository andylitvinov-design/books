import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {verifyMyCoachHome} from '../scripts/verify-my-coach-home-entry.mjs';

const source = readFileSync(new URL('../scripts/verify-release-reaudit.mjs', import.meta.url), 'utf8');
const helper = source.match(/async function assertCspPublicHome\(page\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(helper, 'Exercise the actual browser verifier readiness helper');
const origin = 'https://example.test';
const homeSelector = 'main[data-my-coach-catalog]';

function harness(overrides = {}) {
  const state = { url: origin + '/en/my-coach', cspClass: 'public-video', count: 1, visible: true, hydrated: false, loaded: false, ...overrides };
  const calls = [];
  const locator = selector => ({
    selector,
    locator(child) { return locator(selector + ' ' + child); },
    async waitFor() {
      if (state.destinationReady) await state.destinationReady;
      assert.equal(state.visible, true);
    },
    async count() {
      if (selector === homeSelector) return state.count;
      if (selector === '[data-my-coach-page]') return 1;
      if (selector === homeSelector + ' [data-my-coach-landing-mode]') return state.modes ?? 4;
      if (selector === homeSelector + ' [data-my-coach-landing-mode="all"]') return state.allModes ?? 0;
      if (selector === homeSelector + ' [data-my-coach-landing-mode="magic"]') return state.magicModes ?? 1;
      if (selector === homeSelector + ' [data-my-coach-course-link]') return state.courseLinks ?? 2;
      return 0;
    },
    async getAttribute(name) {
      if (selector === homeSelector && name === 'lang') return 'en';
      if (selector === homeSelector + ' [data-my-coach-landing-mode="relax"]' && name === 'aria-pressed') return state.relaxMode ?? 'true';
      return null;
    },
    async innerText() { return 'My Coach'; },
    async inputValue() { return 'en'; },
  });
  const page = {
    locator(selector) { calls.push(selector); return locator(selector); },
    async waitForURL(predicate) { assert.equal(predicate(new URL(state.url)), true); },
    waitForLoadState() { throw new Error('Rapid history must not wait for load'); },
    async evaluate() { return true; }, // Width check only; never waits for hydration.
  };
  const expect = target => ({
    async toHaveAttribute(name, value) {
      if (target.selector === 'body') { assert.equal(name, 'data-csp-class'); assert.equal(state.cspClass, value); }
      else { assert.match(target.selector, /data-unified-dock-item/); assert.equal(name, 'aria-current'); assert.equal(value, 'page'); }
    },
    async toHaveCount(value) { assert.equal(target.selector, 'body[data-fast-home]'); assert.equal(value, 0); },
  });
  const check = new Function('expect', 'origin', 'verifyMyCoachHome', `${helper}; return assertCspPublicHome;`)(expect, origin, verifyMyCoachHome);
  return { state, calls, check: () => check(page) };
}

test('visible SSR home is sufficient before full hydration or load', async () => {
  const fixture = harness();
  await fixture.check();
  assert.equal(fixture.state.hydrated, false);
  assert.equal(fixture.state.loaded, false);
  assert.ok(fixture.calls.includes(homeSelector));
  assert.ok(fixture.calls.includes('body'));
  const homeSource = readFileSync(new URL('../components/my-coach-catalog.jsx', import.meta.url), 'utf8');
  assert.match(homeSource, /<main\b[^>]*data-my-coach-catalog/);
});

for (const [name, state] of [
  ['stale About DOM despite root URL and public CSP class', { count: 0 }],
  ['hidden home marker', { visible: false }],
  ['ambiguous duplicate home markers', { count: 2 }],
  ['incomplete landing modes', { modes: 3 }],
  ['missing course links', { courseLinks: 0 }],
  ['inactive Relax filter on initial arrival', { relaxMode: 'false' }],
  ['obsolete All direction', { allModes: 1 }],
  ['missing Magic direction', { magicModes: 0 }],
  ['wrong route', { url: origin + '/en/about' }],
  ['wrong CSP class', { cspClass: 'private' }],
]) {
  test(`rejects ${name}`, async () => { await assert.rejects(harness(state).check()); });
}

test('next history action cannot begin until destination DOM is available', async () => {
  let arrive;
  const destinationReady = new Promise(resolve => { arrive = resolve; });
  const fixture = harness({ count: 0, destinationReady });
  let traversed = false;
  const next = fixture.check().then(() => { traversed = true; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(traversed, false);
  fixture.state.count = 1;
  arrive();
  await next;
  assert.equal(traversed, true);
});

test('all home arrivals use semantic readiness while preserving rapid traversal', () => {
  assert.equal(source.match(/await assertCspPublicHome\(cspPage\);/g)?.length, 3);
  for (const [phase, nextPhase] of [
    ['back-to-public-home', 'back-to-private'],
    ['forward-to-public-home', 'forward-to-public'],
  ]) {
    const block = source.slice(source.indexOf(`historyPhase = '${phase}'`), source.indexOf(`historyPhase = '${nextPhase}'`));
    assert.match(block, /await traverseHistory\('(?:back|forward)', '\/en\/my-coach', 'public-video', 'main\[data-my-coach-catalog\]'\);\s+await assertCspPublicHome\(cspPage\);\s+await waitForDocument\(\);/);
    assert.doesNotMatch(block, /catch|retry|waitForTimeout/);
  }
  assert.match(source, /const waitForDocument = async \(\) => \{\s+if \(readiness !== 'loaded-history'\) return;/);
  assert.doesNotMatch(helper, /waitForLoadState|waitForTimeout|networkidle|\.evaluate\(/);
});
