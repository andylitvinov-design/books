import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import { getRemedy, getRemedyDirectory } from '../data/remedies.js';
import { getSpanishRemedy, getSpanishRemedySlugs, getSpanishRemedyDirectory } from '../data/remedies-es.js';
import { books } from '../data/library.js';
const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
async function loadTs(path) { const { outputText } = ts.transpileModule(source(path), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }); return import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64')); }
test('Every public remedy has a source-matched complete Spanish translation', () => {
  const sourceSlugs = getRemedyDirectory('en').map(entry => entry.slug).sort(); const slugs = getSpanishRemedySlugs().sort(); assert.deepEqual(slugs, sourceSlugs); assert.ok(slugs.length >= 90);
  const corpus = JSON.parse(source('data/spanish-remedies.json'));
  for (const slug of slugs) {
    const original = getRemedy('en', slug), es = getSpanishRemedy(slug), row = corpus.entries[slug];
    assert.equal(es.locale, 'es'); assert.equal(es.canonical_latin_name, original.canonical_latin_name);
    assert.equal(row.sourceSha256, createHash('sha256').update(source(`content/remedies/en/${slug}.md`)).digest('hex'));
    for (const [field, translated] of Object.entries(row.fields)) {
      if (String(original[field] ?? '').trim()) assert.ok(translated.trim(), `${slug}/${field}`);
      else assert.equal(translated.trim(), '', `${slug}/${field}: empty source field stays empty`);
      assert.deepEqual(translated.match(/\d+(?:[.,:/-]\d+)*/g), original[field].match(/\d+(?:[.,:/-]\d+)*/g), `${slug}/${field}: numeric integrity`);
      assert.equal(translated.split('\n').length, original[field].split('\n').length, `${slug}/${field}: no missing lines`);
    }
    for (const key of ['primary_source_url', 'primary_image', 'source_author', 'related_slugs']) assert.equal(es[key], original[key]);
    assert.notEqual(es.description, original.description, slug);
  }
  assert.equal(getSpanishRemedyDirectory().length, slugs.length); assert.equal(getSpanishRemedy('../../admin'), undefined);
});
test('All book catalog entries have real Spanish metadata without inventing Spanish editions', async () => {
  const { spanishBooks } = await loadTs('data/spanish-books.ts');
  assert.deepEqual(Object.keys(spanishBooks).sort(), books.map(book => book.id).sort());
  for (const book of books) for (const key of ['title', 'description', 'category']) assert.ok(spanishBooks[book.id][key].trim());
  const component = source('components/spanish-book-showcase.tsx'); assert.match(component, /Edición original/); assert.match(component, /target="_blank"/);
});
test('Public routes and navigation have genuine Spanish counterparts', async () => {
  const { publicCounterpart, hasSpanishCounterpart } = await loadTs('lib/public-locales.ts');
  for (const page of ['app/es/page.tsx', 'app/es/services/page.tsx', 'app/es/books/page.tsx', 'app/es/about/page.tsx', 'app/es/client/page.tsx', 'app/es/homeopathy/page.tsx', 'app/es/homeopathy/remedies/page.tsx', 'app/es/homeopathy/remedies/[slug]/page.tsx', 'app/es/library/distance-homeopathy/page.tsx']) assert.ok(existsSync(new URL('../' + page, import.meta.url)), page);
  assert.equal(publicCounterpart('/', 'es'), '/es'); assert.equal(publicCounterpart('/es', 'en'), '/');
  for (const suffix of ['about', 'services', 'books', 'library', 'library/distance-homeopathy', 'client', 'homeopathy', 'homeopathy/remedies', 'homeopathy/remedies/aconitum']) assert.equal(publicCounterpart('/en/' + suffix, 'es'), '/es/' + suffix);
  assert.equal(hasSpanishCounterpart('/en/client/secret-selector'), false); assert.equal(hasSpanishCounterpart('/admin/videos'), false);
  for (const file of ['components/mobile-bottom-navigation.tsx', 'components/site-navigation.tsx']) { const text = source(file); assert.doesNotMatch(text, /Inicio \(EN\)|Remedios \(EN\)|Servicios \(EN\)/); }
});
test('Automatic corpus translation is labelled and does not become medical advice or raw HTML', () => {
  const page = source('app/es/homeopathy/remedies/[slug]/page.tsx'); assert.match(page, /Traducción automática/); assert.match(page, /no constituye una recomendación médica/); assert.match(page, /Abrir original en ruso/); assert.match(page, /target="_blank"/);
  assert.doesNotMatch(source('components/spanish-remedy-content.tsx'), /dangerouslySetInnerHTML/);
  assert.match(source('data/remedies.d.ts'), /Locale = "ru" \| "en"/);
  assert.doesNotMatch(source('app/sitemap.ts'), /['"]\/es\/client['"]/);
});
test('Language counterparts load on selection rather than speculative client-entry prefetch', () => {
  const navigation = source('components/site-navigation.tsx');
  assert.match(navigation, /<Link prefetch=\{false\}[^>]*href=\{counterpart\(next\)\}/);
  assert.match(navigation, /onClick=\{\(\) => selectLocale\(next\)\}/);
});


test('expanded ES menu acceptance matches current seven quick destinations and five editorial routes',()=>{
  const browser = source('scripts/verify-es-public-site.mjs');
  const navigation = source('components/site-navigation.tsx');
  const model = source('lib/site-navigation-model.js');
  assert.match(browser,/getCompactNavigation\('es'\)/);
  assert.match(browser,/getSiteNavigation\('es'\)/);
  assert.match(browser,/assert\.deepEqual\(compact\.map\(item => item\.id\)/);
  assert.match(browser,/assert\.deepEqual\(more\.map\(item => item\.id\)/);
  assert.match(browser,/assert\.deepEqual\(await links\.evaluateAll/);
  assert.match(browser,/Missing required Spanish public menu destination/);
  assert.match(browser,/toHaveAccessibleName\(expectedLabel\)/);
  assert.match(browser,/const primaryPublicCopy/);
  assert.match(browser,/querySelectorAll\('\[data-testimonial-video-id\]'\)/);
  assert.match(browser,/card\.querySelector\('\[lang="ru"\]'\)/);
  assert.match(browser,/Original RU testimonial cards must remain visible and labelled/);
  assert.match(navigation,/const mainMenuItems = getCompactNavigation\(activeLocale\)/);
  assert.match(navigation,/const extraMenuItems = getSiteNavigation\(activeLocale\)/);
  assert.match(model,/compactNavigationIds = \['home', 'analysis', 'courses', 'profile', 'alchemy', 'pro', 'temple'\]/);
  assert.doesNotMatch(browser,/links\.nth\(2\)\.toHaveAccessibleName\('Energía'\)/);
  assert.match(browser,/verifyMyCoachEntry\(page,expect,origin\+'\/es\/my-coach','es'\)/);
  assert.match(browser,/data-my-coach-rail/);
  assert.match(browser,/PUBLIC_COACH_RAIL_IDS/);
  assert.doesNotMatch(browser,/service-home-card-grid/);
  assert.doesNotMatch(browser,/first\.push\('/);
  assert.match(browser,/const cabinet = navigation\.locator/);
  assert.match(browser,/toHaveAttribute\('aria-controls','home-personal-space-dialog'\)/);
  assert.match(browser,/await cabinet\.click\(\)/);
  assert.match(browser,/a\[href\^="\/en\/app"\]/);
  assert.match(browser,/Cerrar Mi espacio/);
  assert.match(browser,/const accountCabinet = page\.locator\('\.site-navigation \.site-cabinet-entry'\)/);
  assert.match(browser,/expect\(accountCabinet\)\.toHaveAttribute\('aria-haspopup','dialog'\)/);
  assert.match(browser,/expect\(accountCabinet\)\.toHaveAttribute\('aria-controls','home-personal-space-dialog'\)/);
  assert.match(browser,/await click\(accountCabinet\)/);
  assert.match(browser,/const accountDialog = page\.locator\('#home-personal-space-dialog'\)/);
  assert.match(browser,/expect\(accountDialog\)\.toBeVisible\(\)/);
  assert.match(browser,/accountDialog\.locator\('a\[data-space-link="profile"\]'\)/);
  assert.match(browser,/expect\(accountLink\)\.toHaveAttribute\('href', entry\.href\)/);
  assert.match(browser,/spanishCabinetEntryExpectation\(observedCabinetResponses\.at\(-1\), cabinetResponseSnapshot\.length > cabinetResponsesBeforeOpen, !live\)/);
  assert.match(browser,/No se pudo abrir tu espacio ahora\./);
  assert.match(browser,/name: 'Reintentar', exact: true/);
  assert.match(browser,/name: 'Entrar a mi espacio', exact: true/);
  assert.match(browser,/\.or\(accountDialog\.getByRole\('status'\)\.filter/);
  assert.ok(browser.indexOf(".or(accountDialog.getByRole('status').filter") < browser.indexOf('const cabinetResponseSnapshot = [...cabinetResponses]'));
  assert.match(browser,/await click\(accountLink\)/);
  assert.match(browser,/expect\(page\)\.toHaveURL\(origin\+'\/en\/app\/portrait'\)/);
  assert.doesNotMatch(browser,/toHaveAttribute\('href','\/en\/app'\)/);
  // The genuine signed-out portrait is CabinetGuestOverview, not old hh-entry.
  assert.ok(browser.includes('data-cabinet-guest-overview="true"'));
  assert.ok(browser.includes('Discover where you are. Grow into what comes next.'));
  assert.ok(browser.includes('Your personal tests and reports stay private.'));
  assert.ok(browser.includes("'Open the previous access page'"));
});

test('Spanish Cabinet entry fails closed on unknown bootstrap states', () => {
  const browser = source('scripts/verify-es-public-site.mjs');
  const helper = browser.match(/function spanishCabinetEntryExpectation\(observation, freshResponse, isolatedLocal\) \{[\s\S]*?\n\}/)?.[0];
  assert.ok(helper, 'Browser acceptance must discriminate actual bootstrap evidence');
  const decide = new Function('assert', helper + '; return spanishCabinetEntryExpectation;')(assert);
  assert.deepEqual(decide({ status: 401 }, false), { state: 'guest', href: '/en/app/portrait' });
  assert.deepEqual(decide({ status: 503, error: 'APP_UNAVAILABLE' }, true, true), { state: 'unavailable', href: '/en/app' });
  assert.throws(() => decide({ status: 503, error: 'APP_UNAVAILABLE' }, true, false));
  assert.throws(() => decide({ status: 503, error: 'APP_UNAVAILABLE' }, true));
  for (const [observation, fresh] of [[undefined, true], [{ status: 200 }, true], [{ status: 403 }, true], [{ status: 500 }, true], [{ status: 503, error: 'SERVICE_UNAVAILABLE' }, true], [{ status: 503, error: 'INVALID_ERROR_RESPONSE' }, true], [{ status: 503, error: 'APP_UNAVAILABLE' }, false]]) {
    assert.throws(() => decide(observation, fresh, true));
  }
});

