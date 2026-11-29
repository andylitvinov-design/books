import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { runInNewContext } from "node:vm";
import { metadataBaseFor } from "../data/site-metadata.js";
import { getSitemapEntries, getRobotsPolicy } from "../data/seo.js";
import { getSiteNavigation } from "../lib/site-navigation-model.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const origin = "https://holistichouse.vercel.app";

test("EN/RU/ES homepage URLs are mutually canonical and safe for indexing", () => {
  const site = getSitemapEntries(origin);
  const languages = { en: origin + "/en/my-coach", ru: origin + "/ru/my-coach", es: origin + "/es/my-coach", "x-default": origin + "/en/my-coach" };
  for (const locale of ["en", "ru", "es"]) {
    const matches = site.filter(entry => entry.url === languages[locale]);
    assert.equal(matches.length, 1);
    assert.deepEqual(matches[0].alternates.languages, languages);
  }
  assert.ok(!site.some(entry => ["/", "/en", "/ru", "/es"].includes(new URL(entry.url).pathname)));
  assert.equal(getSiteNavigation("en").find(x => x.id === "home")?.href, "/");
  assert.equal(getSiteNavigation("ru").find(x => x.id === "home")?.href, "/ru");
  assert.equal(getSiteNavigation("es").find(x => x.id === "home")?.href, "/es");
  assert.ok(getRobotsPolicy(origin).rules.disallow.includes("/ru/client"));
  assert.ok(!site.some(e => /\/(client|admin|api|prescriptions)(\/|$)/.test(new URL(e.url).pathname)));
});

test("canonical My Coach routes describe the localized catalog and match its sitemap alternates", async () => {
  const source = read("app/[locale]/my-coach/page.jsx");
  const { outputText } = ts.transpileModule(source, {
    fileName: "page.jsx",
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  });
  const exports = {};
  runInNewContext(outputText, { exports, require: name => name === "@/data/site-metadata" ? { metadataBaseFor } : {} });
  const sitemap = getSitemapEntries(origin);
  for (const [locale, localWords] of [["en", /real human practitioners/i], ["ru", /реального терапевта/i], ["es", /profesional real/i]]) {
    const metadata = await exports.generateMetadata({ params: Promise.resolve({ locale }) });
    assert.match(metadata.title, /My Coach/);
    assert.match(metadata.description, localWords);
    const url = new URL(metadata.alternates.canonical, metadata.metadataBase).href;
    assert.equal(url, origin + "/" + locale + "/my-coach");
    const entry = sitemap.find(home => home.url === url);
    for (const [language, alternate] of Object.entries(entry.alternates.languages)) {
      assert.equal(new URL(metadata.alternates.languages[language], metadata.metadataBase).href, alternate);
    }
  }
  const unknown = await exports.generateMetadata({ params: Promise.resolve({ locale: "xx" }) });
  assert.equal(unknown.robots.index, false);
});

test("My Coach offers the selected portrait and session CTA, and Services retains the public booking and photographed offers", () => {
  const page = read("app/[locale]/my-coach/page.jsx");
  const catalog = read("components/my-coach-catalog.jsx");
  assert.match(page, /<MyCoachCatalog locale=\{locale\}/);
  assert.match(catalog, /<h1 id="my-coach-heading">My Coach<\/h1>/);
  assert.match(catalog, /<MyCoachMotionMedia personaId=\{selected.id\}[^>]+context="hero"/);
  assert.match(catalog, /coachSessionHref\(lang, selected.id,/);
  assert.match(catalog, /<MyCoachExpressStart[^>]*href=\{startHref\}[^>]*data-my-coach-hero-start=\{selected.id\}/);
  assert.match(catalog, /PUBLIC_COACH_RAIL_IDS\.map/);
  for (const route of ["app/[locale]/services/page.tsx", "app/es/services/page.tsx"]) {
    const services = read(route);
    assert.match(services, /<PublicConsultationCta[^>]+serviceBooking/);
    assert.match(services, /<ServicesStudioOffers/);
  }
  assert.match(read("components/services-studio-offers.tsx"), /<Image src=\{offer.image\}/);
});

test("linked data represents actual organization/person without invented regulated credentials or location", () => {
  const layout = read("app/layout.tsx");
  for (const value of ['"WebSite"', '"Organization"', '"Person"', '"Toronto"', '"Andrey Litvinov"']) assert.ok(layout.includes(value), value);
  assert.doesNotMatch(layout, /medicalBusiness|aggregateRating|postalAddress|licenseNumber|streetAddress|jobTitle.*psychotherapist/i);
  assert.match(layout, /openGraph:/);
  assert.match(layout, /twitter:/);
  assert.match(read("app/[locale]/services/page.tsx"), /es: "\/es\/services"/);
  assert.doesNotMatch(read("components/holistic-house-home.tsx"), /fake-testimonial|stock-avatar/);
});

test("EN and RU home meta descriptions match the current paid and free offers within crawler limits", () => {
  const source = read("lib/home-seo.ts");
  const descriptions = [...source.matchAll(/description: "([^"]+)"/g)].map((match) => match[1]);
  assert.equal(descriptions.length, 2);
  for (const description of descriptions)
    assert.ok(description.length >= 100 && description.length <= 160, "Invalid home SEO length: " + description.length);
  assert.match(descriptions[0], /Toronto and online sessions from €50/);
  assert.match(descriptions[0], /free written review/);
  assert.match(descriptions[1], /Торонто и онлайн/);
  assert.match(descriptions[1], /бесплатный письменный разбор/);
});
