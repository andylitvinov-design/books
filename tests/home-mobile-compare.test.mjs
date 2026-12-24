import test from "node:test";
import assert from "node:assert/strict";
import { snapshot, assertHeroPreload } from "../scripts/measure-home-css-network.mjs";
import { summarizeLighthouse, summarizePair } from "../scripts/report-home-mobile-compare.mjs";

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

test("network audit requires actual eager My Coach SSR portrait and matching preload", () => {
  const image="/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp";
  const other="/images/holistic-house/my-coach-motion/max-natural-calm-v2.webp";
  const scenic="/images/holistic-house/ideas-pine-reference.webp";
  const portrait=(src=image,loading="eager",priority="high")=>'<span data-coach-motion-context="hero"><img src="'+src+'" loading="'+loading+'" fetchPriority="'+priority+'"></span>';
  const fixture=(body=portrait(),preload=image)=>'<link rel="preload" as="image" fetchpriority="high" href="'+preload+'"><main data-my-coach-catalog=""><h1 id="my-coach-heading">My Coach</h1>'+body+'</main>';
  assert.doesNotThrow(()=>assertHeroPreload(snapshot(fixture())));
  assert.doesNotThrow(()=>assertHeroPreload(snapshot(fixture(portrait(other),other))));
  for(const html of [
    fixture(portrait(),other),fixture(portrait(),scenic),fixture(portrait(image,"lazy")),
    fixture(portrait(image,"eager","low")),fixture(""),fixture(portrait()+portrait()),
    fixture(portrait("/unapproved.webp"),"/unapproved.webp"),
    fixture().replace('data-my-coach-catalog=""',''),fixture().replace('id="my-coach-heading"',''),
    fixture()+'<div data-my-coach-intro-overlay></div>',
    fixture()+'<div class="holistic-house-loading-scene_scene__legacy"></div>',
  ]) assert.throws(()=>assertHeroPreload(snapshot(html)));
});

test("HTTP Link hero preload is equivalent to a DOM preload, without accepting unrelated hints", () => {
  const image="/images/holistic-house/my-coach-motion/mira-natural-calm-v2.webp";
  const other="/images/holistic-house/my-coach-motion/max-natural-calm-v2.webp";
  const html='<main data-my-coach-catalog><h1 id="my-coach-heading">My Coach</h1><span data-coach-motion-context="hero"><img src="'+image+'" loading="eager" fetchPriority="high"></span></main>';
  const valid='<'+image+'>; rel=preload; as="image"; fetchpriority="high"';
  assert.doesNotThrow(()=>assertHeroPreload(snapshot(html,valid)));
  assert.doesNotThrow(()=>assertHeroPreload(snapshot(html,'</_next/static/chunks/webpack-a.js>; rel=preload; as=script, '+valid)));
  assert.doesNotThrow(()=>assertHeroPreload(snapshot(html,'<'+image+'>; AS=image; REL="preload"; FETCHPRIORITY=high')));
  for(const header of [
    "",valid.replace(image,other),valid.replace(image,"https://other.invalid"+image),
    valid.replace("rel=preload","rel=prefetch"),valid.replace('as="image"','as="script"'),
    valid.replace('fetchpriority="high"','fetchpriority="low"'),
    valid+'; fetchpriority=low',valid.replace('fetchpriority="high"','title="fetchpriority=high"'),
  ])assert.throws(()=>assertHeroPreload(snapshot(html,header)),/Actual SSR hero image preload missing/);
  assert.throws(()=>assertHeroPreload(snapshot(html.replace('loading="eager"','loading="lazy"'),valid)),/load eagerly/);
  assert.throws(()=>assertHeroPreload(snapshot(html.replace('id="my-coach-heading"',''),valid)),/SSR frame missing/);
});
