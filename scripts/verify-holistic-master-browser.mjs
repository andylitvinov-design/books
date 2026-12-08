// Real Chromium/WebKit mobile acceptance for the current Holistic Support first screen.
// Isolated loopback server only; never sends real CRM enquiries or payment.
// The symbolic question is locally interpreted, then a distinct private goal is
// handed to the existing energy request page in one browser tab.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.HH_PLAYWRIGHT_PACKAGE || "playwright");
const origin = process.env.HH_PUBLIC_QA_ORIGIN || "http://127.0.0.1:3100";
if (!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+$/.test(origin))
  throw new Error("Holistic Support mobile verification is loopback-only");
const output = "artifacts/holistic-support-mobile";
await mkdir(output, {recursive: true});
const copy = {
  en: { title: "Holistic Support", tab: "Academy", accessible: "Academy",
    question: "How can I find clarity this week?", intention: "I want calm before an important decision." },
  ru: { title: "Холистическая поддержка", tab: "Академия", accessible: "Академия",
    question: "Как прояснить мой выбор на этой неделе?", intention: "Хочу больше спокойствия перед важным решением." },
  es: { title: "Apoyo holístico", tab: "Academia", accessible: "Academia",
    question: "¿Cómo aclarar mi situación esta semana?", intention: "Quiero calma antes de una decisión importante." },
};
const evidence = [];

async function verify(engine, locale, width) {
  const browser = await engine.launch({headless: true});
  const label = engine.name() + ":" + locale + ":" + width;
  const page = await browser.newPage({
    viewport: {width, height: 844}, deviceScaleFactor: 1, hasTouch: true, isMobile: true,
    reducedMotion: "reduce",
    // Prevent older installed service workers from racing loopback RSC navigation.
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    const response = await page.goto(origin + "/" + locale + "/holistic-support", {
      waitUntil: "domcontentloaded", timeout: 60000,
    });
    assert.equal(response?.status(), 200, label + ": first screen returned HTTP 200");
    const root = page.locator("[data-holistic-first-screen]");
    await root.waitFor({state: "visible", timeout: 30000});
    assert.equal(await root.locator('[data-holistic-choose]').count(), 3, label + ": three first-screen choices");
    assert.equal(await page.locator('[data-holistic-dao-screen]').count(), 0, label + ": Dao waits for an explicit choice");
    assert.equal(await root.locator('#holistic-journey-title').innerText(),
      copy[locale].title, label + ": localized heading");
    const daoChoice = root.locator('[data-holistic-choose="dao"]');
    await page.waitForFunction(() => {
      const button = document.querySelector('[data-holistic-choose="dao"]');
      return Boolean(button && Object.keys(button).some(key => key.startsWith("__reactProps$")));
    }, null, {timeout: 30000});
    await daoChoice.tap();
    assert.equal(await daoChoice.getAttribute('aria-expanded'), 'true', label + ": Dao choice opens the panel");
    const panel = page.locator('[data-holistic-dao-screen]');
    await panel.waitFor({state: 'visible', timeout: 30000});
    const engineCard = panel.locator('[data-ideas-discovery]');
    assert.equal(await engineCard.count(), 1, label + ": single active insight engine");
    const scenic = engineCard.locator('[class*="templeScenic"]').first();
    assert.ok((await scenic.evaluate(node => getComputedStyle(node, "::before").backgroundImage))
      .includes("ideas-pine-sharp.avif"), label + ": approved pine photograph");

    // Holistic Support now uses the same public seven-destination dock as the
    // rest of the site. Verify its real visible navigation, not the removed
    // legacy "Temple" footer. All follow-on meditation/energy checks still run.
    const dock = page.locator('[data-hh-unified-dock]');
    // Keep the one stable locator across editorial and Services views,
    // preserving the distinct authored dock assertions.
    const unifiedDock = page.locator('[data-hh-unified-dock]');
    await dock.waitFor({state:"visible",timeout:30000});
    const dockIds=await dock.locator('[data-unified-dock-item]').evaluateAll(nodes=>
      nodes.map(node=>node.getAttribute('data-unified-dock-item')));
    assert.deepEqual(dockIds,["business","services","coach","tests","practice","mytube","profile"],
      label+": one original seven-destination navigation");
    assert.equal(await page.locator('.mobile-bottom-navigation:visible').count(),0,
      label+": no duplicate legacy mobile navigation");
    // The approved third dock item is Academy (existing Shamanica route), not retired Study.
    // Check its real localized label, accessible name and public destination.
    const shamanica=dock.locator('[data-unified-dock-item="practice"]');
    await shamanica.waitFor({state:"visible",timeout:15000});
    assert.equal((await shamanica.innerText()).trim(),copy[locale].tab,
      label+": current Shamanica destination has correct translation");
    assert.equal(await shamanica.getAttribute("aria-label"),copy[locale].accessible);
    assert.equal(await shamanica.getAttribute("href"),"/"+locale+"/shamanica",
      label+": current Shamanica destination opens the existing public Shamanica route");
    const navTarget = await shamanica.boundingBox();
    assert.ok(navTarget && navTarget.height >= 44 && navTarget.width >= 44,
      label + ": Shamanica action remains finger-sized");
    assert.equal(await unifiedDock.locator("[data-unified-dock-item]").count(), 7,
      label + ": all seven nav destinations remain visible");
    assert.equal(await dock.locator('[aria-current="page"]').count(),0,
      label+": support overview does not pretend a different tab is selected");


    // The current meditation section exposes source-backed recordings and an
    // explicit audio destination. Selection must never start playback.
    const meditation = page.locator('[data-holistic-meditations]');
    await meditation.waitFor({state: "visible", timeout: 30000});
    const gallery = meditation.locator('[data-holistic-meditation-gallery]');
    await gallery.waitFor({state: "visible", timeout: 30000});
    assert.equal(await gallery.locator('iframe').count(), 0, label + ": no video playback before Play");
    assert.ok((await gallery.locator('h3').first().innerText()).trim().length > 0,
      label + ": real selected recording has a title");
    assert.equal(await meditation.locator('[data-hh-live-audio-entry]').getAttribute('href'),
      '/' + locale + '/live', label + ": audio destination uses the current locale");
    const audioPage = await browser.newPage({viewport: {width, height: 844}});
    try {
      const audioResponse = await audioPage.goto(origin + '/' + locale + '/live',
        {waitUntil: 'domcontentloaded', timeout: 60000});
      assert.equal(audioResponse?.status(), 200, label + ": audio destination is available");
      await audioPage.locator('[data-hh-live-listener-page]').waitFor({state: 'visible', timeout: 30000});
    } finally { await audioPage.close(); }

    const selectedVideos = gallery.locator('[data-meditation-video-id]');
    if (locale === 'ru') {
      assert.ok(await selectedVideos.count() > 1, label + ": multiple Russian recordings are available");
      await selectedVideos.last().click();
      assert.equal(await gallery.locator('[data-meditation-video-id][aria-pressed="true"]').count(), 1,
        label + ": exactly one active recording");
      assert.equal(await gallery.locator('iframe').count(), 0, label + ": selection does not autoplay");
    }
    const meditationGeometry = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    assert.ok(meditationGeometry.document <= meditationGeometry.viewport + 2,
      label + ": meditation section does not overflow");

    const insight = engineCard.locator("[data-ideas-tao]");
    const energy = engineCard.locator("[data-ideas-energy-support]");
    const diagnostic = engineCard.locator("[data-ideas-free-diagnostic]");
    const choices = [insight, energy, diagnostic];
    assert.equal(await engineCard.locator("[data-ideas-hero-actions] > button, [data-ideas-hero-actions] > a").count(),
      3, label + ": exactly three Dao actions");
    assert.equal(await energy.getAttribute("href"),
      "/" + locale + "/services/remote-energy-support", label + ": existing energy route");
    const heading = await root.boundingBox();
    assert.ok(heading && heading.x >= -1 && heading.x + heading.width <= width + 1,
      label + ": scenic first screen fits the mobile viewport");
    for (const [index, control] of choices.entries()) {
      const box = await control.boundingBox();
      assert.ok(box && box.width >= 44 && box.height >= 44 &&
        box.x >= -1 && box.x + box.width <= width + 1,
        label + ": primary action " + index + " has visible touch target");
    }
    assert.equal(await engineCard.locator("[data-ideas-preview]").count(), 0,
      label + ": no prefilled personal result");

    const question = engineCard.locator("#ideas-question");
    await question.fill(copy[locale].question);
    await insight.tap();
    const result = engineCard.locator('[data-ideas-result="dao"]');
    await result.waitFor({state:"visible", timeout: 20000});
    assert.ok((await result.locator("[data-ideas-dao-summary]").innerText()).trim().length > 15,
      label + ": genuine symbolic response");
    assert.equal(await question.inputValue(), copy[locale].question,
      label + ": original words kept only in editable field");

    await question.fill(copy[locale].intention);
    assert.equal(await engineCard.locator("[data-ideas-result]").count(), 0,
      label + ": no stale response after changing the goal");
    // iPhone WebKit can keep the textarea focused while the earlier Dao
    // result scroll completes. Move focus with a real keyboard action,
    // then ensure the link is the actual touch hit target.
    await question.press("Tab");
    await energy.scrollIntoViewIfNeeded();
    const hitTarget=await energy.evaluate(element=>{
      const rect=element.getBoundingClientRect();
      const hit=document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2);
      return Boolean(hit&&(hit===element||element.contains(hit)));
    });
    assert.equal(hitTarget,true,label+": Energy Link must receive a genuine touch");
    await energy.tap();
    try {
      await page.waitForURL(url => url.pathname === "/" + locale + "/services/remote-energy-support", {
        waitUntil: "domcontentloaded", timeout: 30000,
      });
    } catch (error) {
      console.error(JSON.stringify({ phase: "energy-handoff", locale, pathname: new URL(page.url()).pathname }));
      throw error;
    }
    assert.ok(!page.url().includes(encodeURIComponent(copy[locale].intention)),
      label + ": personal goal not embedded in URL");
    const nextScreen = page.locator("[data-remote-support-intent-first]");
    await nextScreen.waitFor({state:"visible", timeout:30000});
    const handoff = nextScreen.locator("#remote-intention");
    await handoff.waitFor({state:"visible"});
    // The server-rendered textarea can be visible before the one-use in-memory
    // handoff is consumed by the mounted client effect. Wait for the exact value.
    await page.waitForFunction(expected => document.querySelector('#remote-intention')?.value === expected,
      copy[locale].intention, {timeout: 10000});
    assert.equal(await handoff.inputValue(), copy[locale].intention,
      label + ": private same-tab goal preserved for the user's review");
    assert.equal(await nextScreen.locator("[data-lead-saved]").count(), 0,
      label + ": navigating to a request form never creates a CRM lead");

    const focusChoices = nextScreen.locator("[data-remote-focus-chip]");
    const findOptions = nextScreen.locator("[data-remote-find-options]");
    const offers = nextScreen.locator("#remote-results");
    assert.equal(await focusChoices.count(), 5, label + ": only five usable focus sectors");
    assert.equal(await offers.isVisible(), false, label + ": practitioner options wait for Find options");
    assert.equal(await findOptions.isVisible(), true, label + ": find CTA is visible");
    const firstChipBox = await focusChoices.first().boundingBox();
    const noteBox = await handoff.boundingBox();
    assert.ok(firstChipBox && noteBox && firstChipBox.y < noteBox.y,
      label + ": focus chips precede optional wishes");
    const findBox = await findOptions.boundingBox();
    // Services now uses the single unified mobile dock; do not wait for a removed legacy nav.
    await unifiedDock.waitFor({state:'visible',timeout:15000});
    const bottomNav = await unifiedDock.boundingBox();
    assert.equal(await unifiedDock.locator('[data-unified-dock-item="services"]').getAttribute('aria-current'), 'page',
      label + ": Services is the active unified dock destination");
    assert.ok(findBox && bottomNav && findBox.y + findBox.height <= bottomNav.y + 2,
      label + ": complete finder CTA is above fixed mobile navigation at " + width + "px");
    await focusChoices.first().tap();
    assert.equal(await focusChoices.first().getAttribute("aria-pressed"), "true",
      label + ": sector selection is interactive");
    await findOptions.tap();
    await offers.waitFor({state: "visible", timeout: 10000});
    assert.equal(await findOptions.getAttribute("aria-expanded"), "true",
      label + ": Find options reveals the practitioner stage");
    assert.ok(await offers.locator("[data-remote-support-specialist]").count() > 0 ||
      await offers.locator('[role="status"]').count() > 0,
      label + ": only published practitioners or an honest empty state appear");
    await page.reload({waitUntil:"domcontentloaded"});
    await nextScreen.waitFor({state:"visible"});
    // Prove the reloaded client is hydrated before checking the one-use value.
    await page.waitForFunction(() => {
      const button = document.querySelector('[data-remote-focus-chip]');
      return Boolean(button && Object.keys(button).some(key => key.startsWith('__reactProps$')));
    }, null, {timeout: 30000});
    const selectedBeforeReloadCheck = await focusChoices.first().getAttribute('aria-pressed');
    await focusChoices.first().tap();
    await page.waitForFunction(previous => {
      const button = document.querySelector('[data-remote-focus-chip]');
      return button?.getAttribute('aria-pressed') === (previous === 'true' ? 'false' : 'true');
    }, selectedBeforeReloadCheck, {timeout: 10000});
    assert.equal(await handoff.inputValue(), "",
      label + ": one-use free-text goal not restored from cookie or storage");

    const geometry = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    assert.ok(geometry.document <= geometry.viewport + 2,
      label + ": destination does not overflow " + JSON.stringify(geometry));
    assert.deepEqual(errors, [], label + ": no client-side errors");
    if (width === 390) {
      await page.goto(origin + "/" + locale + "/holistic-support", {waitUntil:"domcontentloaded"});
      await root.waitFor({state:"visible"});
      await page.screenshot({path:output + "/holistic-" + engine.name() + "-" + locale + "-390.png",fullPage:false});
    }
    evidence.push({engine:engine.name(),locale,width,result:"pass"});
    console.log("PASS " + label + ": symbolic insight, private energy handoff and one-use privacy");
  } finally {
    await page.close();
    await browser.close();
  }
}
for (const locale of ["en","ru","es"])
  for (const width of [320,390,430]) await verify(webkit,locale,width);
for (const locale of ["en","ru","es"]) await verify(chromium,locale,390);
await writeFile(output + "/acceptance.json",JSON.stringify(evidence,null,2));
console.log("Holistic Support mobile acceptance: " + evidence.length + " browser journeys");
