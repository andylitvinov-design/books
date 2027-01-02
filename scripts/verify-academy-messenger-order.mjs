// Read-only mobile browser QA: never send messages or create CRM leads.
// Verify the real hydrated Academy CTA against the isolated Next production server.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.HH_PLAYWRIGHT_PACKAGE || "playwright");
const origin = process.env.HH_PUBLIC_QA_ORIGIN || "http://127.0.0.1:3100";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))
  throw new Error("Academy QA must run against an isolated local server, never a real messenger.");
const output = "artifacts/academy-messenger-order";
await mkdir(output, { recursive: true });
const widths = [320, 390, 430];
async function checkFreeReading(page, locale, sizes, scenario) {
  const root = origin + "/" + locale + "/academy/principles-of-energywork";
  const url = root + "?section=free-reading";
  await page.goto(root + "?section=deep-analyses", { waitUntil: "domcontentloaded" });
  const primary = page.locator('[data-academy-primary="diagnostics"]');
  assert.equal(await primary.getAttribute("href"), new URL(url).pathname + "?section=free-reading", scenario);
  await primary.click();
  await page.waitForURL(url);
  const landing = page.locator("[data-free-reading-landing]");
  await landing.waitFor({ state: "visible" });
  // One real navigation per engine and locale. Exercise each breakpoint on
  // the same document, including closing the chooser before the next resize.
  for (const width of sizes) {
    const label = scenario + ":" + width;
    await page.setViewportSize({ width, height: 844 });
    const tabs = page.locator("[data-academy-secondary]");
    assert.deepEqual(await tabs.allTextContents(), ["Free Reading", "TAO Advice", "Deep Analyses"], label);
    assert.equal(await tabs.first().getAttribute("aria-current"), "page", label);
    assert.equal(await tabs.nth(1).getAttribute("href"), "/" + locale + "/shamanica/guidance", label);
    assert.equal(await landing.locator("li").count(), 3, label);
    assert.equal(await landing.locator("input,form").count(), 0, label);
    const order = landing.locator("[data-free-reading-order] summary");
    const links = landing.locator("[data-express-review-channel]");
    assert.equal(await order.innerText(), { en: "Order", ru: "Заказать", es: "Solicitar" }[locale], label);
    assert.equal(await links.count(), 2, label);
    assert.equal(await links.first().isVisible(), false, label);
    await order.click();
    const dock = await page.locator("[data-hh-unified-dock]").first().boundingBox();
    for (const el of [order, links.first(), links.last()]) {
      const box = await el.boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1 && box.height >= 44, label);
      assert.ok(!dock || box.y + box.height <= dock.y, label + ": actions clear the dock");
    }
    const telegram = landing.locator('[data-express-review-channel="telegram"]');
    assert.equal(await telegram.getAttribute("href"), "https://t.me/holistichouse_bot?start=hhreview_" + locale, label);
    const whatsapp = new URL(await landing.locator('[data-express-review-channel="whatsapp-manual"]').getAttribute("href"));
    assert.equal(whatsapp.origin, "https://wa.me", label);
    assert.ok(whatsapp.searchParams.get("text")?.includes("HHREVIEW_" + locale.toUpperCase()), label);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label);
    await order.click();
    assert.equal(await links.last().isVisible(), false, label);
  }
}

const results = [];
for (const browserType of [chromium, webkit]) {
  const browser = await browserType.launch();
  try {
    for (const locale of ["en", "ru", "es"]) {
      const scenario = browserType.name() + ":" + locale;
      const page = await browser.newPage({
        viewport: { width: widths[0], height: 844 }, deviceScaleFactor: 1,
        isMobile: true, hasTouch: true, reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      try {
        const response = await page.goto(origin + "/" + locale + "/academy/mysteries", {
          waitUntil: "domcontentloaded", timeout: 60000,
        });
        assert.equal(response?.status(), 200, scenario + ": course loads");
        // The disclosure is closed before each resize. Check every viewport
        // on the same hydrated page without downloading the course again.
        for (const width of widths) {
          const label = scenario + ":" + width;
          await page.setViewportSize({ width, height: 844 });
          const card = page.locator('[data-sitewide-capture="training"]');
          await card.waitFor({ state: "visible", timeout: 30000 });
          assert.equal(await card.count(), 1, label + ": one footer order card");
          assert.equal(await card.locator("input,textarea,form").count(), 0, label + ": no contact form");
          assert.equal(await card.locator("button").count(), 1, label + ": only one primary Order button");
          assert.equal(await card.locator("img").count(), 1, label + ": teacher photo");
          assert.match(await card.innerText(), /Temple Studies/, label + ": correct programme title");

          const order = card.locator('[data-academy-order-button]');
          await order.scrollIntoViewIfNeeded();
          assert.equal(await order.getAttribute("aria-expanded"), "false", label);
          const id = await order.getAttribute("aria-controls");
          assert.ok(id, label + ": accessible disclosure ID");
          const channels = card.locator("#" + id);
          assert.equal(await channels.isVisible(), false, label + ": channels collapsed");
          let bounds = await card.boundingBox();
          assert.ok(bounds && bounds.width <= width && bounds.x >= -1 && bounds.x + bounds.width <= width + 1,
            label + ": card fits viewport: " + JSON.stringify(bounds));
          const buttonBounds = await order.boundingBox();
          assert.ok(buttonBounds && buttonBounds.height >= 44, label + ": touch target >=44px");
          await order.click();
          assert.equal(await order.getAttribute("aria-expanded"), "true", label);
          assert.equal(await channels.isVisible(), true, label + ": messenger chooser expanded");

          const links = channels.locator("a[data-messenger-channel]");
          assert.equal(await links.count(), 2, label + ": only WhatsApp and Telegram");
          const names = ["whatsapp", "telegram"];
          const hosts = ["wa.me", "t.me"];
          for (let i = 0; i < 2; i++) {
            const link = links.nth(i);
            assert.equal(await link.getAttribute("data-messenger-channel"), names[i], label);
            const target = new URL(await link.getAttribute("href"));
            assert.equal(target.protocol, "https:", label);
            assert.equal(target.hostname, hosts[i], label);
            assert.match(target.searchParams.get("text") || "", /Temple Studies/, label + ": service preserved");
            const message = target.searchParams.get("text") || "";
            if (names[i] === "whatsapp") {
              assert.match(message, /holistichouse\.vercel\.app\/(?:en\/|ru\/|es\/)?academy\/temple-studies/,
                label + ": canonical public Academy page retained only in WhatsApp draft");
            } else {
              assert.equal(target.pathname, "/holistichouse", label + ": Telegram Business owner chat");
              assert.deepEqual([...target.searchParams.keys()], ["text"], label + ": no bot/start/identity token");
              assert.doesNotMatch(message, /https?:\/\/|\/academy\/|(?:Reference|Context|Page):|hhreview_|hhtalk_/i,
                label + ": Telegram receives only the approved programme title, no page or personal context");
            }
            assert.doesNotMatch(message, /\/academy\/reiki\/kundalini-reiki/i, label + ": no stale course URL");
            assert.doesNotMatch(message, /token=|password|private-selector|\/client\//i, label + ": no private data");
          }
          bounds = await card.boundingBox();
          assert.ok(bounds && bounds.x >= -1 && bounds.x + bounds.width <= width + 1,
            label + ": expanded card fits viewport");
          if (browserType === webkit && locale === "en" && width === 390) {
            await card.screenshot({ path: output + "/academy-mysteries-390-webkit.png" });
          }
          await order.click();
          assert.equal(await channels.isVisible(), false, label + ": chooser closes");
          assert.equal(errors.length, 0, label + ": no JS runtime errors: " + errors.join(" | "));
          results.push({ label, checked: true });
        }
        await checkFreeReading(page, locale, widths, scenario);
        assert.equal(errors.length, 0, scenario + ": no JS runtime errors: " + errors.join(" | "));
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}
await writeFile(output + "/result.json", JSON.stringify(results, null, 2));
console.log("Academy messenger CTA mobile browser cases: " + results.length + " passed.");
