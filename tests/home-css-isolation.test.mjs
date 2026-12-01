import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { classifyPublicLead } from "../lib/public-lead-capture.js";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("root defers CSS-heavy sitewide enquiry controls and preserves the original route filter", () => {
  const layout = read("app/layout.tsx");
  const wrapper = read("components/sitewide-lead-capture-deferred.tsx");
  assert.match(layout, /<SitewideLeadCaptureDeferred \/>/);
  assert.doesNotMatch(layout, /<SitewideLeadCapture \/>/);
  // The import remains deferred until an eligible route mounts on the client.
  // Its rejection must be handled instead of escaping React.lazy on WebKit.
  assert.match(wrapper, /useEffect\(\(\) => \{/);
  assert.match(wrapper, /if \(!classifyPublicLead\(pathname\) \|\| Capture\) return/);
  assert.match(wrapper, /loadOptionalLeadCapture\(/);
  assert.match(wrapper, /if \(!route\) return null/);
  assert.doesNotMatch(wrapper, /import\s+[^;\n]+\s+from\s+["\']\.\/sitewide-lead-capture["\']/);
  assert.match(wrapper, /classifyPublicLead\(pathname\)/);
  assert.match(wrapper, /import\("\.\/sitewide-lead-capture"\)/);
  assert.match(read("components/sitewide-lead-capture.tsx"), /const route = clientPath \? classifyPublicLead\(clientPath\) : null/);
});
test("every homepage URL is excluded, but existing public enquiry placements remain eligible", () => {
  for (const path of ["/","/ru","/es","/en","/ru/","/es/","/admin","/en/app/messages","/en/client"]) {
    assert.equal(classifyPublicLead(path), null, path);
  }
  for (const path of ["/en/academy","/ru/library","/es/services","/books/maya-tradition","/en/services/hypnotherapy-course"]) {
    assert.ok(classifyPublicLead(path), path);
  }
});
test("My Coach preloads the selected-coach poster and defers secondary catalogue CSS", () => {
  const media=read("components/my-coach-motion-media.jsx");
  const catalog=read("components/my-coach-catalog.jsx");
  assert.ok(media.includes('context === "hero" && poster ? <link rel="preload" as="image"'));
  const loading = media.match(/loading=\{([^}]+)\}/)?.[1];
  assert.ok(loading);
  const imageLoading = new Function('context', 'return (' + loading + ')');
  assert.deepEqual(['hero', 'greeting', 'card', 'session'].map(imageLoading), ['eager', 'eager', 'lazy', 'lazy']);
  assert.ok(media.includes("fetchPriority={context==='hero'||(isGenie&&context==='greeting')?'high':context==='card'?'low':undefined}"));
  assert.match(catalog,/context="hero" allowMotion=\{motionRequestedId === selected.id\}/);
  assert.match(catalog,/data-my-coach-deferred/);
  assert.match(catalog,/data-my-coach-real-people data-my-coach-deferred/);
  assert.match(read("scripts/build-public-home-documents.mjs"),/data-coach-motion-context/);
});
test("experimental global CSS inlining cannot silently bring back multi-megabyte HTML", () => {
  const config=read("next.config.ts");
  assert.doesNotMatch(config, /inlineCss\s*:\s*true/);
});

test("Cabinet landing styles are loaded by the Cabinet route rather than every homepage", () => {
  const rootStyles = read("app/ia-v2.css");
  const cabinetStyles = read("app/[locale]/client/cabinet-landing.css");
  const cabinetPage = read("app/[locale]/client/page.tsx");
  assert.doesNotMatch(rootStyles, /\.cabinet-landing-shell\s+\.hh-mood-checkin\s*\{/);
  assert.match(cabinetStyles, /\.cabinet-landing-shell\s+\.hh-mood-checkin\s*\{/);
  assert.match(cabinetPage, /import\s+["']\.\/cabinet-landing\.css["']/);
});

test("hidden Home catalogs use observer/disclosure-triggered React.lazy with no initial CSS", () => {
  const observer=read("components/home-deferred-sections.tsx");
  const content=read("components/home-deferred-content.tsx");
  assert.match(observer, /IntersectionObserver/);
  assert.match(observer, /const HomeDeferredContent = lazy\(/);
  assert.match(observer, /visible\?<Suspense fallback=\{null\}>/);
  assert.match(content, /const HomeExpandedCatalog = lazy\(/);
  assert.match(content, /expanded\?<Suspense fallback=\{null\}>/);
});

test("Reader layout owns its responsive stylesheet and the shared enquiry rule stays global", () => {
  const root = read("app/layout.tsx");
  const reader = read("app/[locale]/books/[bookId]/layout.tsx");
  assert.doesNotMatch(root, /import\s+["']\.\/reader-responsive\.css["']/);
  assert.match(root, /import\s+["']\.\/reader-shared\.css["']/);
  assert.match(reader, /import\s+["']@\/app\/reader-responsive\.css["']/);
  assert.match(read("app/books/[bookId]/not-found.tsx"), /import\s+["']@\/app\/reader-responsive\.css["']/);
  assert.match(read("app/reader-shared.css"), /\.personal-consultation-form__resume\s*\{/);
  assert.doesNotMatch(read("app/reader-responsive.css"), /\.personal-consultation-form__resume/);
});

test("release CSS probe follows nested media rules and tests all actual My Coach routes", async () => {
  const [{ default: ts }, { runInNewContext }] = await Promise.all([import("typescript"), import("node:vm")]);
  const source = read("scripts/verify-release-reaudit.mjs");
  const parsed = ts.createSourceFile("verify-release-reaudit.mjs", source, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  let probe, isolationPredicate;
  const visit = node => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === "hasScopedStyle") probe = node.getText(parsed);
    if (ts.isIfStatement(node) && node.thenStatement.getText(parsed).includes("Home must not load reader-specific CSS")) {
      isolationPredicate = node.expression.getText(parsed);
    }
    ts.forEachChild(node, visit);
  };
  visit(parsed);
  assert.ok(probe, "Actual release CSSOM probe exists");
  assert.ok(isolationPredicate, "Actual release route gate exists");
  const applies = new Function("path", "return (" + isolationPredicate + ")");
  for (const path of ["/en/my-coach", "/ru/my-coach", "/es/my-coach"]) assert.equal(applies(path), true, path);
  for (const path of ["/en/client", "/ru/client", "/en/books/maya-calendar"]) assert.equal(applies(path), false, path);
  const blockedSheet = {};
  Object.defineProperty(blockedSheet, "cssRules", { get() { throw new Error("SecurityError"); } });
  const sheet = { cssRules: [{ cssRules: [{ selectorText: ".unrelated, .reader-shell   .reader-layout>*" }] }] };
  const has = runInNewContext("(" + probe + ")", { document: { styleSheets: [blockedSheet, sheet] } });
  const page = { evaluate: (fn, arg) => fn(arg) };
  assert.equal(await has(page, ".reader-shell .reader-layout > *"), true);
  assert.equal(await has(page, ".cabinet-landing-shell .hh-test-mode-grid"), false);
  sheet.cssRules = [];
  assert.equal(await has(page, ".reader-shell .reader-layout > *"), false);
});
