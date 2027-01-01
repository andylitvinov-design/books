import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import { getSitemapEntries, getRobotsPolicy } from "../data/seo.js";

const origin = "https://holistichouse.vercel.app";
const locales = ["en", "ru", "es"];
const route = "app/[locale]/tests/page.tsx";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const pageSource = read(route);
const landing = read("components/free-entry-landing.tsx");
const css = read("components/free-entry-landing.module.css");
const config = read("next.config.ts");
const privateSource = read("app/[locale]/client/tests/page.tsx");

test("public /tests guide is separate from private test explorer and has valid metadata", () => {
  assert.ok(existsSync(new URL("../" + route, import.meta.url)));
  assert.match(pageSource, /generateMetadata/);
  assert.match(pageSource, /generateStaticParams/);
  assert.match(pageSource, /languages/);
  assert.match(pageSource, /canonical/);
  assert.match(pageSource, /<FreeEntryLanding locale=\{locale\} kind="tests"/);
  assert.match(landing, /<h1 id="free-entry-title">/);
  assert.match(pageSource, /openGraph:/);
  assert.match(pageSource, /twitter:/);
  assert.match(landing, /\/client\/tests/);
  assert.match(landing, /do not diagnose or treat health conditions/);
  assert.doesNotMatch(config, /source:\s*["']\/\:locale\(en\|ru\|es\)\/tests["'],\s*destination:\s*["']\/\:locale\/client\/tests/);
  assert.match(privateSource, /robots:\s*\{\s*index:\s*false/);
  assert.match(privateSource, /referrer:\s*["']no-referrer/);
  const robots = getRobotsPolicy(origin);
  for (const locale of locales) assert.ok(robots.rules.disallow.includes("/" + locale + "/client"));
});

test("public /tests sitemap entries are absolute, reciprocal and private-path-safe", () => {
  const entries = getSitemapEntries(origin).filter(entry => /^https:\/\/holistichouse\.vercel\.app\/(en|ru|es)\/tests$/.test(entry.url));
  assert.equal(entries.length, 3);
  for (const entry of entries) {
    const locale = new URL(entry.url).pathname.split("/")[1];
    assert.equal(entry.url, origin + "/" + locale + "/tests");
    assert.deepEqual(Object.keys(entry.alternates.languages).sort(), ["en", "es", "ru", "x-default"]);
    for (const other of locales) assert.equal(entry.alternates.languages[other], origin + "/" + other + "/tests");
    assert.equal(entry.alternates.languages["x-default"], origin + "/en/tests");
    assert.equal(entry.changeFrequency, "monthly");
    assert.ok(entry.priority > 0);
    assert.ok(!entry.url.includes("/client/"));
  }
});

test("SEO benefits and accessible FAQs are translated and non-diagnostic", () => {
  const descriptions = [...pageSource.matchAll(/description: "([^"]+)"/g)].map(match => match[1]);
  assert.equal(descriptions.length, 3);
  for (const description of descriptions) assert.ok(description.length >= 100 && description.length <= 180);
  for (const snippet of [
    "From a feeling to a clearer picture", "От ощущения — к понятной картине", "De una sensación a una imagen más clara",
    "Questions before you begin", "Вопросы перед началом", "Preguntas frecuentes",
    "without signing in", "без входа", "sin iniciar sesión",
  ]) assert.ok(landing.includes(snippet) || pageSource.includes(snippet), "Missing translation: " + snippet);
  assert.match(landing, /data-public-tests-faq/);
  assert.match(landing, /t\.faq\.map\(\(\[question, answer\]\) => <details key=\{question\}><summary>\{question\}<\/summary>/);
  assert.match(landing, /<Link className=\{styles\.primary\} href=\{testsHref\}/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.doesNotMatch(pageSource + landing, /medical diagnosis guaranteed|certified diagnosis|cure your/i);
});

test("public guide remains discoverable from three homepages without forcing a signup", () => {
  const sharedHome = read("components/holistic-house-home.tsx");
  const spanishHome = read("app/es/page.tsx");
  // Keep the current dialogue-first homepage and deferred topic catalog.
  // The public guide must be present in initial HTML even if the deferred
  // catalogue never intersects the guest's viewport.
  const coach = read("app/[locale]/my-coach/page.jsx");
  assert.match(sharedHome, /<HomeDialogueEntry locale=\{locale\} \/>/);
  assert.match(spanishHome, /<HomeDialogueEntry locale="es" \/>/);
  assert.match(sharedHome, /<HomeDeferredSections locale=\{locale\} \/>/);
  assert.match(spanishHome, /<HomeDeferredSections locale="es" \/>/);
  assert.match(sharedHome, /<Link href=\{`\/\$\{locale\}\/tests`\} prefetch=\{false\} data-home-test-guide>/);
  assert.match(spanishHome, /<Link href="\/es\/tests" prefetch=\{false\} data-home-test-guide>/);
  assert.match(coach, /<a href=\{'\/'\+locale\+'\/tests'\} data-my-coach-test-guide/);
  for (const text of ["How free self-checks work", "Как работают бесплатные тесты"])
    assert.ok(sharedHome.includes(text) && coach.includes(text), "Missing visible guide link: " + text);
  assert.ok(spanishHome.includes("Cómo funcionan las pruebas gratuitas") && coach.includes("Cómo funcionan las pruebas gratuitas"));
  const links=[sharedHome,spanishHome,coach].flatMap(s=>s.split(/\n/).filter(l=>/data-(home|my-coach)-test-guide/.test(l)));
  assert.equal(links.length,3);
  for(const link of links)assert.doesNotMatch(link,/onClick|auth\/start|client\/tests/);
});


test("Opt-in PR validates SEO source contracts; required Core and production 9-case browser checks remain intact",()=>{
  const workflow=read(".github/workflows/hh-live-seo-audit.yml");
  const browser=read("scripts/verify-public-tests-mobile.mjs");
  // Expanded SEO QA is currently explicit opt-in; required Core still
  // runs on ordinary Ready PR events and builds the exact proposed release.
  assert.match(workflow,/^  pull_request:\n    types: \[labeled\]/m);
  assert.match(workflow,/github\.event\.label\.name == 'qa-optional'/);
  assert.match(workflow,/^  push:\n    branches: \['codex\/public-book-library'\]/m);
  const core=read(".github/workflows/hh-pr-core-release.yml");
  assert.match(core,/^  pull_request:\n(?:    #.*\n)*    types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/m);
  assert.match(core,/Exact proposed release production build and TypeScript check/);
  assert.match(core,/run: npm run build/);
  assert.match(workflow,/^  public-tests-mobile:\n    if: /m);
  assert.match(workflow,/name: Validate source SEO and public-test mobile contracts before merge/);
  assert.match(workflow,/if: github\.event_name == 'pull_request'/);
  assert.match(workflow,/node --test tests\/public-tests-seo-landing\.test\.mjs tests\/seo-browser-matrix-policy\.test\.mjs/);
  assert.match(workflow,/name: Validate nine EN\/RU\/ES public test browser cases at 320\/390\/430px after merge/);
  assert.match(workflow,/if: github\.event_name != 'pull_request'/);
  assert.match(workflow,/run: node scripts\/verify-public-tests-mobile\.mjs/);
  assert.doesNotMatch(workflow,/npx next dev --hostname 127\.0\.0\.1 --port 3182/);
  assert.match(workflow,/if: github\.event_name == 'push'\n        run: sleep 160/);
  assert.match(browser,/const locales = \["en", "ru", "es"\]/);
  assert.match(browser,/const widths = fastPr \? \[390\] : \[320, 390, 430\]/);
  assert.match(browser,/const canonicalOrigin = "https:\/\/holistichouse\.vercel\.app"/);
  assert.match(browser,/snapshot\.canonical === canonicalOrigin \+ path/);
  assert.match(browser,/const expected = canonicalOrigin \+ "\/"/);
  assert.match(browser,/Unexpected redirect URL/);
  assert.match(browser,/snapshot\.primaryVisible && snapshot\.primaryHeight >= 44/);
  assert.match(browser,/Horizontal overflow/);
  assert.match(browser,/Public landing unexpectedly noindex/);
  assert.doesNotMatch(workflow,/continue-on-error:\s*true/);
});

test("Post-deploy mobile QA installs pinned isolated Chromium; PR avoids browser setup",()=>{
  const workflow=read(".github/workflows/hh-live-seo-audit.yml");
  const script=read("scripts/verify-public-tests-mobile.mjs");
  assert.match(workflow,/npm install --prefix \/tmp\/hh-seo-browser-tools --no-audit --no-fund playwright@1\.63\.0/);
  assert.match(workflow,/\/tmp\/hh-seo-browser-tools\/node_modules\/\.bin\/playwright install --with-deps chromium/);
  assert.match(workflow,/HH_SEO_PLAYWRIGHT_PACKAGE: \/tmp\/hh-seo-browser-tools\/node_modules\/playwright/);
  assert.match(workflow,/Install isolated pinned Chromium for real public-page QA\n        if: github\.event_name != 'pull_request'/);
  assert.doesNotMatch(workflow,/npx --no-install playwright install/);
  assert.match(script,/import \{ createRequire \} from "node:module"/);
  assert.match(script,/require\(process\.env\.HH_SEO_PLAYWRIGHT_PACKAGE \|\| "playwright"\)/);
  assert.match(script,/const canonicalOrigin = "https:\/\/holistichouse\.vercel\.app"/);
  assert.match(script,/const widths = fastPr \? \[390\] : \[320, 390, 430\]/);
  assert.doesNotMatch(workflow,/continue-on-error:\s*true/);
});

test("public tests mobile text and written review remain accessible", () => {
  assert.ok(css.includes('.page[data-free-entry-landing="tests"] .hero .lead{font-size:16px'),
    "The actual phone intro, not the decorative eyebrow, must be readable at >=15px");
  assert.ok(landing.includes('href={"/" + locale + "/services/free-situation-review"}'),
    "Offer the real local free written review without creating a lead on click");
  for (const label of ["Free personal written review", "Бесплатный личный письменный разбор",
    "Revisión personal gratuita por escrito"])
    assert.ok(landing.includes(label), "Missing translated written review CTA: " + label);
  assert.ok(css.includes(".testReviewLink{display:inline-flex;align-items:center;min-height:44px"),
    "Optional mobile review control must have a 44px touch target");
});
