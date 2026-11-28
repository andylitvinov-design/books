import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { summarizeLighthouse, summarizePair } from "../scripts/report-home-mobile-compare.mjs";
import { snapshot, assertHeroPreload } from "../scripts/measure-home-css-network.mjs";

const fixture = (score, extra = {}) => ({
  lighthouseVersion: "13.6.0",
  requestedUrl: "https://holistichouse.vercel.app/",
  categories: {performance: {score: score/100}},
  configSettings: {formFactor: "mobile", throttlingMethod: "simulate", throttling: {rttMs: 150, throughputKbps: 1638.4}},
  audits: {
    "first-contentful-paint": {numericValue: 2200},
    "largest-contentful-paint": {numericValue: 3100},
    "cumulative-layout-shift": {numericValue: 0.067},
    "total-blocking-time": {numericValue: 0},
    "speed-index": {numericValue: 4900},
    metrics: {details: {items: [{observedLoad: 14800}]}},
  }, ...extra,
});
test("Lighthouse parser retains observed load as unthrottled, not fabricated slow-4G load", () => {
  const res = summarizeLighthouse(fixture(84));
  assert.equal(res.performance, 84);
  assert.equal(res.fcpMs, 2200);
  assert.equal(res.lcpMs, 3100);
  assert.equal(res.observedLoadEventMs, 14800);
});
test("matched paired mobile-only median identifies pass/fail without hiding regressions", () => {
  const before=[summarizeLighthouse(fixture(80)), summarizeLighthouse(fixture(82))];
  const after=[summarizeLighthouse(fixture(92)), summarizeLighthouse(fixture(94))];
  for (const item of after) { item.fcpMs=1550; item.lcpMs=2300; }
  const result=summarizePair(before,after);
  assert.equal(result.performance.before,81);
  assert.equal(result.performance.after,93);
  assert.equal(result.performance.delta,12);
  assert.deepEqual(result.mobileTargets,{performance90:true,fcpUnder1800:true,lcpUnder2500:true,clsUnder01:true});
  assert.throws(() => summarizePair(before.slice(1),after));
  assert.throws(() => summarizePair(before,[{...after[0],settings:{formFactor:"desktop",throttlingMethod:"simulate"}},after[1]]));
});

test("network audit verifies the actual My Coach SSR persona poster and early preload", () => {
  const mira="/images/holistic-house/my-coach-motion/mira-still.webp";
  const max="/images/holistic-house/my-coach-motion/max-still.webp";
  const html=(image,preload=image,loading="eager",priority="high",includeHero=true)=>
    '<link rel="preload" as="image" fetchpriority="high" href="'+preload+'">'+
    (includeHero?'<section data-my-coach-hero="mira"><span data-coach-motion-context="hero"><img width="288" loading="'+loading+'" src="'+image+'" fetchPriority="'+priority+'"/></span></section>':'');
  for(const image of [mira,max]){
    const data=snapshot(html(image));
    assert.equal(data.heroImage.src,image);
    assert.doesNotThrow(()=>assertHeroPreload(data));
  }
  assert.throws(()=>assertHeroPreload(snapshot(html(mira,max))));
  assert.throws(()=>assertHeroPreload(snapshot(html(mira,mira,"lazy"))));
  assert.throws(()=>assertHeroPreload(snapshot(html(mira,mira,"eager","low"))));
  assert.throws(()=>assertHeroPreload(snapshot(html(mira,mira,"eager","high",false))));
});

test("network audit distinguishes genuinely disabled styles from blocking CSS", () => {
  const result = snapshot('<link rel="stylesheet" href="/blocking.css">' +
    '<link disabled data-home-full-style="" rel="stylesheet" href="/deferred.css">' +
    '<noscript><link rel="stylesheet" href="/deferred.css"></noscript>');
  assert.deepEqual(result.cssLinks, ["/blocking.css", "/deferred.css"]);
  assert.deepEqual(result.blockingCssLinks, ["/blocking.css"]);
});
