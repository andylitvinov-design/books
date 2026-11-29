import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the root and all locale entry routes lead to the canonical My Coach page", () => {
  const root=read("app/page.tsx"), ru=read("app/[locale]/page.tsx"), es=read("app/es/page.tsx");
  assert.match(root,/redirect\(/);
  assert.match(root,/\/my-coach/);
  assert.match(ru,/redirect\("\/ru\/my-coach"\)/);
  assert.match(es,/redirect\("\/es\/my-coach"\)/);
  const middleware=read("middleware.ts");
  assert.match(middleware,/rootLocale/);
  assert.ok(middleware.includes("headers.set('x-hh-home-entry-locale', locale)"));
  assert.ok(read("next.config.ts").includes('destination: "/hh-home-entry/:entrylocale"'));
  assert.match(middleware,/\["GET", "HEAD"\]\.includes\(request.method\)/);
  assert.doesNotMatch(read("next.config.ts"),/source: "\/en", destination: "\/en\/my-coach"/);
});

test("the real selected-coach page is SSR visible with one H1 and the approved poster", () => {
  const page=read("app/[locale]/my-coach/page.jsx");
  const catalog=read("components/my-coach-catalog.jsx");
  assert.match(page,/<MyCoachCatalog locale=\{locale\}/);
  assert.match(catalog,/<h1 id="my-coach-heading">My Coach<\/h1>/);
  assert.match(catalog,/data-my-coach-hero=\{selected.id\}/);
  assert.match(catalog,/data-my-coach-rail/);
  assert.match(catalog,/data-my-coach-deferred/);
  assert.match(read("components/my-coach-motion-media.jsx"),/context === "hero" && poster \? <link rel="preload" as="image"/);
});

test("public HTML caching admits only canonical anonymous My Coach navigations", () => {
  const policy=read("lib/public-home-document-request.mjs");
  for(const route of ["/en/my-coach","/ru/my-coach","/es/my-coach"]) assert.ok(policy.includes(route));
  assert.match(policy,/authorization/);
  assert.match(policy,/next-router-state-tree/);
  assert.match(policy,/if \(!locale \|\| search/);
  const route=read("app/hh-public-document/[locale]/route.js");
  assert.match(route,/my-coach-/);
  assert.match(route,/Vercel-CDN-Cache-Control/);
  assert.match(route,/CDN-Cache-Control/);
  assert.match(read("app/layout.tsx"),/nonce=\{nonce\}/);
  assert.doesNotMatch(read("lib/site-videos/public.ts"),/force-static/);
});
