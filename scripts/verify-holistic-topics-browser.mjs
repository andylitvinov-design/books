// Read-only mobile acceptance: no CRM submissions, messages or purchases.
// Runs solely against this PR's local production build on loopback.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.HH_PLAYWRIGHT_PACKAGE || "playwright");
const origin = process.env.HH_PUBLIC_QA_ORIGIN || "http://127.0.0.1:3100";
if (!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin))
  throw new Error("Holistic topic mobile tests are loopback-only");
await mkdir("artifacts/holistic-topic-mobile", { recursive: true });
const evidence = [];

// A search re-fetches the public catalogue. Waiting only for the first article
// can succeed on the previous budget, immediately before React clears it.
// Wait for the exact synthetic result identities, including EUR/CAD exclusion.
async function waitForConsultationFixtures(page, locale, ids, label) {
  const expected = ids.map(id => "/" + locale + "/services/fixture/" + id).sort();
  // Playwright waitForFunction must use a synchronous predicate. In WebKit the
  // previous async predicate yielded a JSHandle to false before results settled.
  // Wait for an uninterrupted 900-ms exact DOM state in one page.evaluate task,
  // not a separate post-wait locator that can race React's next commit.
  const actual = await page.evaluate(wanted => {
    const results = document.querySelector("#holistic-inline-results");
    if (!results) throw new Error("Public consultation results container missing");
    return new Promise((resolve, reject) => {
      let settled = null;
      let deadline = null;
      const exactLinks = () => {
        if (results.hidden) return null;
        const articles = [...results.querySelectorAll("article")];
        const links = articles.flatMap(article => [...article.querySelectorAll("a[href]")])
          .map(link => link.getAttribute("href")).sort();
        return articles.length === wanted.length &&
          links.length === wanted.length &&
          links.every((href, index) => href === wanted[index]) ? links : null;
      };
      const cleanup = () => {
        observer.disconnect();
        if (settled !== null) clearTimeout(settled);
        if (deadline !== null) clearTimeout(deadline);
      };
      const check = () => {
        if (!exactLinks()) {
          if (settled !== null) clearTimeout(settled);
          settled = null;
          return;
        }
        if (settled !== null) return;
        settled = setTimeout(() => {
          settled = null;
          // This is the same DOM task as the final accepted snapshot.
          // Missing, stale or wrong-currency items cannot satisfy it.
          const links = exactLinks();
          if (links) { cleanup(); resolve(links); }
          else check();
        }, 900);
      };
      const observer = new MutationObserver(check);
      observer.observe(results, { childList: true, subtree: true, attributes: true });
      deadline = setTimeout(() => {
        cleanup();
        reject(new Error("Consultation fixtures did not remain exact for 900 ms"));
      }, 20000);
      check();
    });
  }, expected);
  assert.deepEqual(actual, expected,
    label + " only the requested published EUR fixture; CAD and stale results excluded");
}

// The panel scrolls and moves focus when its kind changes. Before sending a
// single real touch, ensure its centre is stationary above the mobile dock.
async function readyForTouch(control) {
  await control.evaluate(async node => {
    node.scrollIntoView({behavior:"instant", block:"center", inline:"nearest"});
    let previous=null, settled=0;
    for(let frame=0; frame<60; frame++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const rect=node.getBoundingClientRect();
      const x=rect.left+rect.width/2, y=rect.top+rect.height/2;
      const hit=document.elementFromPoint(x,y);
      if(!node.isConnected) throw new Error("Picker control was replaced before touch");
      const steady=previous && Math.abs(x-previous.x)<1 && Math.abs(y-previous.y)<1;
      settled=steady && hit && node.contains(hit) ? settled+1 : 0;
      if(settled>=4) return;
      previous={x,y};
    }
    throw new Error("Picker control never became a stable touch target");
  });
}

async function selectFilter(finder, attribute, value) {
  const control=finder.locator(`[data-support-${attribute}="${value}"]`);
  await readyForTouch(control);
  await control.tap();
  await finder.locator(`[data-support-${attribute}="${value}"][aria-pressed="true"]`).waitFor();
}

async function readySearch(finder, choice, budget) {
  await finder.locator(`[data-support-choice="${choice}"][aria-pressed="true"]`).waitFor();
  await finder.locator(`[data-support-budget="${budget}"][aria-pressed="true"]`).waitFor();
  const control=finder.locator('[data-support-search]');
  await finder.locator('[data-support-search][aria-expanded="false"]').waitFor();
  await readyForTouch(control);
  return control;
}

// Arm the response observer after validating the real controls. A fresh
// consultation submission must return its own successful locale-specific GET.
async function searchConsultationFixtures(page, finder, budget, locale) {
  const search=await readySearch(finder,"consultation",budget);
  await Promise.all([
    page.waitForResponse(response => {
      const url=new URL(response.url());
      return url.origin===origin && url.pathname==="/api/public/remote-energy-support-masters" &&
        url.searchParams.get("locale")===locale && url.searchParams.get("kind")==="consultation" &&
        response.request().method()==="GET" && response.status()===200;
    }, {timeout:15000}),
    search.tap(),
  ]);
  await finder.locator('[data-support-search][aria-expanded="true"]').waitFor();
}

async function pickerFailureState(page) {
  return page.evaluate(() => {
    const picker=document.querySelector('#holistic-inline-order');
    const search=picker?.querySelector('[data-support-search]');
    const rect=search?.getBoundingClientRect();
    const hit=rect && document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    const selected=key=>picker?.querySelector(`[data-support-${key}][aria-pressed="true"]`)?.getAttribute(`data-support-${key}`);
    const describe=node=>node && {tag:node.tagName,id:node.id,control:Object.keys(node.dataset||{}).filter(key=>key.startsWith("support"))};
    return {choice:selected("choice"),theme:selected("theme"),budget:selected("budget"),
      searchExpanded:search?.getAttribute("aria-expanded"),focus:describe(document.activeElement),
      centerHit:describe(hit),viewport:[innerWidth,innerHeight],scrollY,
      scrollBehavior:getComputedStyle(document.documentElement).scrollBehavior,touches:window.__topicPickerTouches};
  });
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({ headless: true });
  try {
    for (const locale of ["en", "ru", "es"]) {
      for (const width of [320, 390, 430]) {
        const label = engine.name() + ":" + locale + ":" + width;
        const page = await browser.newPage({
          viewport: { width, height: 844 }, deviceScaleFactor: 1,
          isMobile: true, hasTouch: true, reducedMotion: "reduce",
          serviceWorkers: "block", // Isolate the synthetic practitioner fixture from SW.
        });
        const errors = [], network = [];
        for(const event of ["request", "response", "requestfailed"]){
          page.on(event, item=>{
            const url=new URL(item.url());
            if(url.origin===origin && url.pathname==="/api/public/remote-energy-support-masters"){
              network.push({event,locale:url.searchParams.get("locale"),kind:url.searchParams.get("kind"),
                ...(event==="response"?{status:item.status()}:{})});
            }
          });
        }
        await page.addInitScript(()=>{
          window.__topicPickerTouches=[];
          for(const type of ["pointerdown","pointerup","click"])document.addEventListener(type, event=>{
            if(!document.getElementById("holistic-inline-order"))return;
            const button=event.target?.closest?.("button");
            window.__topicPickerTouches.push({type,trusted:event.isTrusted,pointerType:event.pointerType,
              target:event.target?.tagName,x:event.clientX,y:event.clientY,scrollY,
              control:Object.fromEntries(Object.entries(button?.dataset||{}).filter(([key])=>key.startsWith("support")))});
            window.__topicPickerTouches=window.__topicPickerTouches.slice(-12);
          },true);
        });
        page.on("pageerror", error => errors.push(error.message));
        // Synthetic public catalog only: proves UI without using personal accounts,
        // posting enquiries, charging, or assuming real provider availability.
        await page.route("**/api/public/remote-energy-support-masters?**", async route => {
          const requestUrl = new URL(route.request().url());
          const isConsultation = requestUrl.searchParams.get("kind") === "consultation";
          const consultations = [
            { serviceId: "test-eur20", title: "Synthetic €20 consultation", practitionerName: "Fixture",
              description: "Published session test record", areaKey: "business_money",
              price: 20, currency: "EUR", pricingMode: "fixed", href: "/" + locale + "/services/fixture/eur20" },
            { serviceId: "test-eur100", title: "Synthetic €100 consultation", practitionerName: "Fixture",
              description: "Published session test record", areaKey: "business_money",
              price: 100, currency: "EUR", pricingMode: "fixed", href: "/" + locale + "/services/fixture/eur100" },
            { serviceId: "test-cad15", title: "Synthetic CAD consultation", practitionerName: "Fixture",
              description: "Published session test record", areaKey: "business_money",
              price: 15, currency: "CAD", pricingMode: "fixed", href: "/" + locale + "/services/fixture/cad15" },
            { serviceId: "test-free", title: "Synthetic free introduction", practitionerName: "Fixture",
              description: "Published introduction test record", areaKey: "relationships",
              price: 0, currency: "EUR", pricingMode: "free", href: "/" + locale + "/services/fixture/free" },
          ];
          const masters = [{
            slug: "fixture-master", name: "Fixture Master", title: "Synthetic published profile",
            photo: "", serviceId: "fixture-energy", methods: ["Usui Reiki"], languages: ["en","ru","es"],
            bio: "", description: "Fixture only", currency: "EUR",
            priceOptions: [{ duration: 30, price: 50 }, { duration: 60, price: 100 }],
            reviewCount: 0, reviewAverage: 0,
          }];
          // A fresh directory response is intentionally asynchronous: keep
          // the loading/clear commit observable and reject stale previous
          // result arrays. Fixtures are still isolated and fully synthetic.
          if (isConsultation) await new Promise(resolve => setTimeout(resolve,75));
          await route.fulfill({ status: 200, contentType: "application/json",
            body: JSON.stringify(isConsultation ? { consultations } : { masters }) });
        });
        try {
          const response = await page.goto(origin + "/" + locale + "/holistic-support",
            { waitUntil: "domcontentloaded", timeout: 60000 });
          assert.equal(response?.status(), 200, label + " HTTP status");
          // Slow WebKit hydration under concurrent browser suites is not a
          // functional failure; preserve the React hydration assertion and
          // allow one bounded 30-second wait with diagnostic page errors.
          try {
            await page.waitForFunction(() => {
              const button = document.querySelector('[data-holistic-topic="business"]');
              return !!button && Object.keys(button).some(key => key.startsWith("__reactProps$"));
            }, null, {timeout:engine.name() === "webkit" ? 30000 : 15000});
          } catch(error) {
            throw new Error(label + " failed to hydrate topic controls: " + String(error) +
              "; runtime errors: " + JSON.stringify(errors.slice(-5)));
          }
          const root = page.locator("[data-holistic-topic-filter]");
          await root.waitFor({ state: "visible", timeout: 30000 });
          assert.equal(await root.locator('[role="tab"]').count(), 3, label + " exactly three topic filters");
          let previousMeditationTitle = "";
          for (const topic of ["business", "love", "health"]) {
            const button = root.locator('[data-holistic-topic="' + topic + '"]');
            await button.click();
            assert.equal(await button.getAttribute("aria-selected"), "true", label + " selected " + topic);
            const bbox = await button.boundingBox();
            assert.ok(bbox && bbox.height >= 44 && bbox.width >= 44,
              label + " finger-sized filter " + topic);
            const panel = root.locator('[role="tabpanel"]');
            assert.equal(await panel.getAttribute("data-holistic-topic-selected"), topic,
              label + " visible content switches to " + topic);
            assert.equal(await panel.locator("[data-holistic-topic-card]").count(), 3,
              label + " 3 matching offerings");
            const meditation = panel.locator('[data-holistic-topic-card="meditation"]');
            const talisman = panel.locator('[data-holistic-topic-card="talisman"]');
            const expert = panel.locator('[data-holistic-topic-card="expert"]');
            assert.equal(await meditation.locator("a").getAttribute("href"), "#meditation-practices");
            assert.equal(await talisman.locator('[data-holistic-order-trigger="talisman"]').count(), 1,
              label + " opens inline talisman enquiry");
            assert.equal(await expert.locator('[data-holistic-order-trigger="expert"]').count(), 1,
              label + " opens inline energy support");
            const currentTitle = (await meditation.locator("h3").innerText()).trim();
            assert.ok(currentTitle.length > 8 && currentTitle !== previousMeditationTitle,
              label + " topic-specific meditation card");
            previousMeditationTitle = currentTitle;
            const geometry = await page.evaluate(() => ({
              viewport: document.documentElement.clientWidth,
              document: document.documentElement.scrollWidth,
            }));
            assert.ok(geometry.document <= geometry.viewport + 2,
              label + " no horizontal overflow " + JSON.stringify(geometry));
          }
          // Owner 27 Oct: show the entire primary picker in one typical
          // mobile viewport, including all themes, service types, budgets and CTA.
          await root.locator('[data-holistic-topic="business"]').click();
          await root.locator('[data-holistic-order-trigger="expert"]').click();
          const finder = page.locator("#holistic-inline-order");
          await finder.waitFor({ state: "visible" });
          assert.equal(await finder.locator("[data-support-theme]").count(), 3, label + " 3 request themes");
          assert.equal(await finder.locator("[data-support-choice]").count(), 3, label + " 3 service types");
          assert.equal(await finder.locator("[data-support-budget]").count(), 4, label + " 4 price filters");
          const firstScreen = await finder.boundingBox();
          assert.ok(firstScreen && firstScreen.x >= -2 && firstScreen.x + firstScreen.width <= width + 2,
            label + " request inside viewport " + JSON.stringify(firstScreen));
          assert.ok(firstScreen.width >= width - 24, label + " full-width request");
          assert.ok(firstScreen.height < 540, label + " one mobile-screen request height");

          await selectFilter(finder,"choice","consultation");
          await selectFilter(finder,"budget","20");
          await searchConsultationFixtures(page,finder,"20",locale);
          await waitForConsultationFixtures(page, locale, ["eur20"], label + " EUR 20");
          assert.equal(await finder.locator('#holistic-inline-results article').count(), 1,
            label + " EUR 20 excludes CAD 15 and EUR 100");
          await selectFilter(finder,"budget","100");
          await searchConsultationFixtures(page,finder,"100",locale);
          await waitForConsultationFixtures(page, locale, ["eur20", "eur100"], label + " EUR 100");
          assert.equal(await finder.locator('#holistic-inline-results article').count(), 2,
            label + " EUR 100 includes 2 EUR offers, not CAD");
          await selectFilter(finder,"theme","relationships");
          await selectFilter(finder,"budget","free");
          await searchConsultationFixtures(page,finder,"free",locale);
          await waitForConsultationFixtures(page, locale, ["free"], label + " free");
          assert.equal(await finder.locator('#holistic-inline-results article').count(), 1,
            label + " free relationship consultation");

          await selectFilter(finder,"choice","talisman");
          await selectFilter(finder,"budget","20");
          // A fixed-budget unpriced talisman must be handled locally, even
          // if the directory cannot return its published practitioners.
          let talismanRequests = 0;
          const onTalismanRequest = request => {
            if (new URL(request.url()).pathname === "/api/public/remote-energy-support-masters")
              talismanRequests += 1;
          };
          page.on("request", onTalismanRequest);
          const search=await readySearch(finder,"talisman","20");
          await search.tap();
          await finder.locator('[data-support-search][aria-expanded="true"]').waitFor();
          const unpricedTalismanStatus = finder.locator('#remote-results [role="status"]').first();
          await unpricedTalismanStatus.waitFor({ state: "visible", timeout: 20000 });
          assert.ok((await unpricedTalismanStatus.innerText()).includes({
            en: "Talisman prices are not published.",
            ru: "Цены на талисманы не опубликованы.",
            es: "Los talismanes no tienen precio publicado.",
          }[locale]), label + " unpriced talisman is explained without inventing a cost");
          assert.equal(await finder.locator("[data-remote-support-specialist]").count(), 0,
            label + " never quote an unpublished talisman price");
          page.off("request", onTalismanRequest);
          assert.equal(talismanRequests, 0, label + " no directory request for a known unpriced budget");

          const finalGeometry = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            page: document.documentElement.scrollWidth,
          }));
          assert.ok(finalGeometry.page <= finalGeometry.viewport + 2,
            label + " no overflow with open picker " + JSON.stringify(finalGeometry));

          await root.screenshot({ path: "artifacts/holistic-topic-mobile/" +
            engine.name() + "-" + locale + "-" + width + ".png" });
          assert.deepEqual(errors, [], label + " no runtime errors");
          evidence.push({ browser: engine.name(), locale, width, topics: 3, offerings: 3, overflow: false });
        } catch(error) {
          const picker=await pickerFailureState(page).catch(()=>null);
          console.error("Holistic topic fixture failure", JSON.stringify({label,picker,network,errors}));
          throw error;
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}
await writeFile("artifacts/holistic-topic-mobile/results.json", JSON.stringify(evidence, null, 2) + "\n");
console.log("Verified topic-filter interactions:", evidence.length);
