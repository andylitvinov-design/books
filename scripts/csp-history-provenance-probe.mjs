import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';

export function assertHistoryProvenanceEvidence(result) {
  const { home, about, repeated, hashes, reloadedHome, foreignAbout, events, errors } = result;
  for (const snapshot of [home, about, ...repeated, ...hashes, reloadedHome, foreignAbout]) {
    assert.equal(typeof snapshot.key, 'string', 'Native Navigation entry keys must be supported');
    assert.ok(snapshot.key, 'Native entry key must be nonempty');
    assert.equal(snapshot.owned, true, 'Settled destination must belong to its document');
  }
  assert.equal(about.document, home.document, 'Ordinary same-policy link stays soft');
  assert.notEqual(about.key, home.key, 'Soft link creates a distinct native entry');
  assert.equal(repeated.length, 4, 'Two complete native Back/Forward cycles');
  repeated.forEach((snapshot, i) => {
    assert.equal(snapshot.document, home.document, 'Owned history traversal keeps the document');
    assert.equal(snapshot.key, i % 2 ? about.key : home.key, 'Native Back/Forward returns the exact owned entry');
  });
  assert.equal(hashes.length, 3, 'Hash click, Back and Forward are all observed');
  hashes.forEach(snapshot => assert.equal(snapshot.document, home.document, 'Owned hash navigation keeps the document'));
  assert.equal(hashes[0].hash, '#hh-provenance-hash');
  assert.equal(hashes[1].hash, '');
  assert.equal(hashes[2].hash, '#hh-provenance-hash');
  assert.equal(hashes[0].key, hashes[2].key);
  assert.equal(hashes[1].key, about.key);
  assert.notEqual(reloadedHome.document, home.document, 'Reload creates a fresh document');
  assert.notEqual(foreignAbout.document, reloadedHome.document, 'Foreign history entry must load a fresh document');
  assert.equal(foreignAbout.pathname, '/en/services');
  const foreignRestore = events?.find(event =>
    (event.type === 'popstate' || (event.type === 'pageshow' && event.persisted === true))
    && event.document === reloadedHome.document && event.owned === false
    && event.key === about.key && new URL(event.url).pathname === '/en/services');
  assert.ok(foreignRestore, 'Guard proof requires an unowned About restore observed inside the reloaded Home document');
  assert.deepEqual(errors, [], 'No browser JavaScript errors in provenance journey');
  return { foreignHistoryReloadVerified: true, ownedHistoryVerified: true, hashHistoryVerified: true };
}

export async function verifyHistoryProvenance({ browser, origin, evidencePath }) {
  assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname), 'Candidate-only probe must run locally');
  const { expect } = await import('@playwright/test');
  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' });
  const result = { repeated: [], hashes: [], errors: [], stage: 'initial-home', aboutClick: null };
  await context.addInitScript(() => {
    if (window.top !== window) return;
    window.__historyProofDocument = crypto.randomUUID();
    const record = (type, extra = {}) => {
      const events = JSON.parse(sessionStorage.getItem('__historyProofEvents') || '[]');
      events.push({ type, document: window.__historyProofDocument, url: location.href,
        key: window.navigation?.currentEntry?.key ?? null, owned: window.__hhOwnsHistoryEntry?.() ?? null, ...extra });
      sessionStorage.setItem('__historyProofEvents', JSON.stringify(events));
    };
    window.addEventListener('pageshow', event => record('pageshow', { persisted: event.persisted }), true);
    window.addEventListener('popstate', () => record('popstate'), true);
    window.navigation?.addEventListener('currententrychange', event => record('currententrychange', { navigationType: event.navigationType }));
  });
  const page = await context.newPage();
  page.on('pageerror', error => result.errors.push(error.message));
  const snapshot = () => page.evaluate(() => ({ document: window.__historyProofDocument,
    key: window.navigation?.currentEntry?.key ?? null, owned: window.__hhOwnsHistoryEntry?.() ?? null,
    pathname: location.pathname, hash: location.hash }));
  const ready = async path => {
    await expect(page).toHaveURL(origin + path, { timeout: 20000 });
    if (path === "/en/my-coach") {
      const catalog = page.locator('[data-my-coach-catalog]');
      await expect(catalog).toBeVisible();
      await expect(catalog.locator('h1#my-coach-heading')).toHaveCount(1);
      await expect(catalog.locator('[data-my-coach-hero]')).toBeVisible();
      await expect(catalog.locator('[data-my-coach-rail]')).toBeVisible();
    } else {
      await expect(page.locator('main').first()).toBeVisible();
    }
    await expect.poll(() => page.evaluate(() => history.pushState.toString().includes('__NA'))).toBe(true);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  try {
    // The owner-selected entry is the complete, server-rendered My Coach page.
    // The real shared dock link supplies a same-origin same-policy soft navigation.
    await page.goto(origin + '/en/my-coach', { waitUntil: 'networkidle' });
    await ready('/en/my-coach'); result.home = await snapshot();
    result.stage = 'prepare-services';
    const servicesLink = page.locator('[data-hh-unified-dock] [data-unified-dock-item="services"]');
    await expect(servicesLink).toHaveCount(1);
    await expect(servicesLink).toBeVisible();
    await servicesLink.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
    await expect.poll(() => servicesLink.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return Boolean(hit && node.contains(hit));
    }), { message: 'Services dock item must be hit-testable' }).toBe(true);
    await page.evaluate(() => {
      window.__historyProofAboutClick = null;
      document.addEventListener('click', event => {
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        window.__historyProofAboutClick = { href: link?.getAttribute('href') || null, trusted: event.isTrusted };
      }, { capture: true, once: true });
    });
    result.stage = 'click-services';
    await servicesLink.click();
    await ready('/en/services');
    result.aboutClick = await page.evaluate(() => window.__historyProofAboutClick);
    assert.deepEqual(result.aboutClick, { href: '/en/services', trusted: true }, 'Same-policy navigation must come from the real Services dock item');
    result.about = await snapshot();
    result.stage = 'owned-back-forward';
    for (let i = 0; i < 2; i++) {
      await page.goBack({ waitUntil: 'domcontentloaded' }); await ready('/en/my-coach'); result.repeated.push(await snapshot());
      await page.goForward({ waitUntil: 'domcontentloaded' }); await ready('/en/services'); result.repeated.push(await snapshot());
    }
    result.stage = 'hash-back-forward';
    // Use a real browser anchor click, not pushState, to exercise hash navigation.
    await page.evaluate(() => {
      const anchor = document.createElement('a'); anchor.id = 'hh-provenance-link';
      anchor.href = '#hh-provenance-hash'; anchor.textContent = 'History hash probe';
      anchor.style.cssText = 'position:fixed;top:120px;left:10px;z-index:2147483647;background:white;color:black;padding:8px';
      const target = document.createElement('div'); target.id = 'hh-provenance-hash';
      document.body.append(anchor, target);
    });
    await page.locator('#hh-provenance-link').click(); await ready('/en/services#hh-provenance-hash'); result.hashes.push(await snapshot());
    await page.goBack({ waitUntil: 'domcontentloaded' }); await ready('/en/services'); result.hashes.push(await snapshot());
    await page.goForward({ waitUntil: 'domcontentloaded' }); await ready('/en/services#hh-provenance-hash'); result.hashes.push(await snapshot());
    await page.goBack({ waitUntil: 'domcontentloaded' }); await ready('/en/services');
    await page.goBack({ waitUntil: 'domcontentloaded' }); await ready('/en/my-coach');
    result.stage = 'reload-home';
    await page.reload({ waitUntil: 'networkidle' }); await ready('/en/my-coach'); result.reloadedHome = await snapshot();
    result.stage = 'restore-foreign-services';
    await page.goForward({ waitUntil: 'domcontentloaded' }); await ready('/en/services');
    await expect.poll(async () => (await snapshot()).document).not.toBe(result.reloadedHome.document);
    await page.waitForLoadState('networkidle'); await ready('/en/services');
    result.foreignAbout = await snapshot();
    result.events = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__historyProofEvents') || '[]'));
    // Authoritative persisted restoration is covered separately by raw CDP.
    result.stage = 'assert-provenance';
    return assertHistoryProvenanceEvidence(result);
  } catch (error) {
    result.aboutClick ??= await page.evaluate(() => window.__historyProofAboutClick ?? null).catch(() => null);
    const state = await snapshot().catch(() => null);
    throw new Error(`${error.message}; stage=${result.stage}; aboutClick=${JSON.stringify(result.aboutClick)}; state=${JSON.stringify(state)}`, { cause: error });
  } finally {
    result.events = await page.evaluate(() => JSON.parse(sessionStorage.getItem('__historyProofEvents') || '[]')).catch(() => []);
    writeFileSync(evidencePath, JSON.stringify(result, null, 2));
    await context.close();
  }
}
