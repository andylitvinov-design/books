import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { snapshot, assertHeroPreload } from "../scripts/measure-home-css-network.mjs";
import { summarizeLighthouse, summarizePair, summarizeMyCoachPair } from "../scripts/report-home-mobile-compare.mjs";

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

const coachUrl = "http://127.0.0.1:3401/en/my-coach";
const coachInput = (pass, lcpMs = 2300, unusedBytes = 18000) => ({
  lhr: {
    lighthouseVersion: "13.6.0", requestedUrl: coachUrl, finalDisplayedUrl: coachUrl, mainDocumentUrl: coachUrl,
    fetchTime: "2026-12-14T23:00:0" + pass + ".000Z",
    configSettings: {formFactor: "mobile", throttlingMethod: "simulate", disableStorageReset: false,
      throttling: {rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4},
      screenEmulation: {mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75}},
    audits: {
      "largest-contentful-paint": {numericValue: lcpMs, numericUnit: "millisecond", scoreDisplayMode: "numeric"},
      "unused-javascript": {numericValue: 0, numericUnit: "millisecond", scoreDisplayMode: "metricSavings",
        details: {type: "opportunity", overallSavingsBytes: unusedBytes, overallSavingsMs: 0, items: []}},
      "network-requests": {details: {type: "table", items: [
        {url: "http://127.0.0.1:3401/_next/static/chunks/app/layout.js?dpl=fixture", resourceType: "Script", statusCode: 200,
          transferSize: 1024, resourceSize: 2500},
      ]}},
    },
  },
  devtoolsLog: [
    {method: "Network.requestWillBeSent", params: {requestId: "main-" + pass, type: "Document", request: {url: coachUrl}}},
    {method: "Network.responseReceived", params: {requestId: "main-" + pass, type: "Document", response: {
      url: coachUrl, status: 200, headers: {"X-HH-Public-HTML": "build-static-v1"}, fromServiceWorker: false, fromDiskCache: false}}},
  ],
});

test("My Coach requires both raw LCP and unused-byte budgets without rounding or averaging", () => {
  const pair = [coachInput(1, 2499.999, 20480), coachInput(2, 2300, 0)];
  const result = summarizeMyCoachPair(pair);
  assert.equal(result.passed, true);
  assert.equal(result.runs[0].lcpMs, 2499.999);
  assert.equal(result.runs[0].unusedJavaScriptBytes, 20480);
  for (const bad of [coachInput(1, 2500, 0), coachInput(1, 1000, 20481), coachInput(1, 1000, 46308)]) {
    const failed = summarizeMyCoachPair([bad, coachInput(2, 1000, 0)]);
    assert.equal(failed.passed, false);
    assert.equal(failed.runs[0].passed, false);
    assert.equal(failed.runs[1].passed, true);
  }
});

test("My Coach rejects invalid or absent metrics and failed audits instead of treating them as zero", () => {
  for (const value of [undefined, null, "2000", NaN, Infinity, -1]) {
    const invalidLcp = coachInput(1);
    invalidLcp.lhr.audits["largest-contentful-paint"].numericValue = value;
    assert.equal(summarizeMyCoachPair([invalidLcp, coachInput(2)]).passed, false);
    const input = coachInput(1);
    input.lhr.audits["unused-javascript"].details.overallSavingsBytes = value;
    assert.equal(summarizeMyCoachPair([input, coachInput(2)]).passed, false);
  }
  const mutations = [
    input => { delete input.lhr.audits["largest-contentful-paint"].numericValue; },
    input => { input.lhr.audits["largest-contentful-paint"].numericValue = 0; },
    input => { delete input.lhr.audits["unused-javascript"]; },
    input => { input.lhr.audits["unused-javascript"].scoreDisplayMode = "error"; },
    input => { input.lhr.audits["largest-contentful-paint"].errorMessage = "NO_LCP"; },
    input => { input.lhr.audits["unused-javascript"].details.type = "table"; },
    input => { input.lhr.runtimeError = {code: "NO_FCP", message: "page did not paint"}; },
  ];
  for (const mutate of mutations) {
    const input = coachInput(1); mutate(input);
    assert.equal(summarizeMyCoachPair([input, coachInput(2)]).passed, false);
  }
});

test("My Coach pins its local URL, exact Lighthouse version and mobile simulation conditions", () => {
  const mutations = [
    input => { input.lhr.lighthouseVersion = "13.7.0"; },
    input => { input.lhr.requestedUrl = "https://holistichouse.vercel.app/en/my-coach"; },
    input => { input.lhr.finalDisplayedUrl = coachUrl + "?dynamic=1"; },
    input => { input.lhr.finalUrl = coachUrl + "/"; },
    input => { input.lhr.mainDocumentUrl = "http://127.0.0.1:3401/"; },
    input => { input.lhr.configSettings.formFactor = "desktop"; },
    input => { input.lhr.configSettings.throttlingMethod = "provided"; },
    input => { input.lhr.configSettings.throttling.rttMs = 0; },
    input => { input.lhr.configSettings.throttling.cpuSlowdownMultiplier = 1; },
    input => { input.lhr.configSettings.disableStorageReset = true; },
    input => { input.lhr.configSettings.screenEmulation.mobile = false; },
    input => { input.lhr.configSettings.screenEmulation.width = 390; },
  ];
  for (const mutate of mutations) {
    const input = coachInput(1); mutate(input);
    assert.equal(summarizeMyCoachPair([input, coachInput(2)]).passed, false);
  }
});

test("My Coach requires exactly two distinct chronological observations", () => {
  for (const inputs of [[], [coachInput(1)], [coachInput(1), coachInput(2), coachInput(3)],
    [coachInput(1), coachInput(1)], [coachInput(2), coachInput(1)]]) {
    assert.equal(summarizeMyCoachPair(inputs).passed, false);
  }
  const input = coachInput(1); input.lhr.fetchTime = "invalid";
  assert.equal(summarizeMyCoachPair([input, coachInput(2)]).passed, false);
});

test("My Coach verifies its actual uncached document marker, not curl or unrelated resource headers", () => {
  const mutations = [
    input => { input.devtoolsLog = []; },
    input => { input.devtoolsLog[0].params.request.url = coachUrl + "/"; },
    input => { input.devtoolsLog[1].params.requestId = "other"; },
    input => { input.devtoolsLog[1].params.type = "Script"; },
    input => { input.devtoolsLog[1].params.response.url = coachUrl + "/"; },
    input => { input.devtoolsLog[1].params.response.headers = {}; },
    input => { input.devtoolsLog[1].params.response.status = 404; },
    input => { input.devtoolsLog[1].params.response.fromServiceWorker = true; },
    input => { input.devtoolsLog[1].params.response.fromDiskCache = true; },
    input => { input.devtoolsLog.push({method: "Network.requestServedFromCache", params: {requestId: "main-1"}}); },
    input => { input.devtoolsLog.push(structuredClone(input.devtoolsLog[1])); },
  ];
  for (const mutate of mutations) {
    const input = coachInput(1); mutate(input);
    const result = summarizeMyCoachPair([input, coachInput(2)]);
    assert.equal(result.passed, false);
    assert.equal(result.runs[0].snapshot.verified, false);
  }
});

test("My Coach cannot pass fast LCP and zero unused JS when its actual chunks failed to load", () => {
  const mutations = [
    input => { delete input.lhr.audits["network-requests"]; },
    input => { input.lhr.audits["network-requests"].details.items = []; },
    input => { input.lhr.audits["network-requests"].details.items[0].statusCode = 404; },
    input => { input.lhr.audits["network-requests"].details.items[0].resourceType = "Image"; },
    input => { Object.assign(input.lhr.audits["network-requests"].details.items[0], {transferSize: 0, resourceSize: 0}); },
    input => { input.lhr.audits["network-requests"].details.items[0].url = "https://other.invalid/_next/static/chunk.js"; },
    input => { input.lhr.audits["network-requests"].details.items[0].url = "http://127.0.0.1:3401/images/chunk.js"; },
  ];
  for (const mutate of mutations) {
    const input = coachInput(1, 1000, 0); mutate(input);
    const result = summarizeMyCoachPair([input, coachInput(2)]);
    assert.equal(result.passed, false);
    assert.equal(result.runs[0].loadedFirstPartyScriptCount, 0);
  }
  const input = coachInput(1, 1000, 0);
  input.lhr.audits["network-requests"].details.items[0].transferSize = 0;
  assert.equal(summarizeMyCoachPair([input, coachInput(2)]).passed, true, "positive decoded bytes are valid evidence");
});

test("My Coach retains useful optional diagnostics without adding acceptance budgets", () => {
  const input = coachInput(1);
  input.lhr.categories = {performance: {score: 0.5}};
  Object.assign(input.lhr.audits, {
    "first-contentful-paint": {numericValue: 1800.123},
    "total-blocking-time": {numericValue: 900},
    "cumulative-layout-shift": {numericValue: 0.12345},
    "unused-css-rules": {details: {overallSavingsBytes: 80000}},
    "legacy-javascript-insight": {displayValue: "Est savings of 12 KiB"},
  });
  const result = summarizeMyCoachPair([input, coachInput(2)]);
  assert.equal(result.passed, true);
  assert.deepEqual(result.runs[0].diagnostics, {performanceScore: 50, fcpMs: 1800.123, tbtMs: 900,
    cls: 0.12345, unusedCssBytes: 80000, legacyJavaScript: {displayValue: "Est savings of 12 KiB", savingsBytes: null}});
});

const reporter = fileURLToPath(new URL("../scripts/report-home-mobile-compare.mjs", import.meta.url));
const inTempDirectory = callback => {
  const directory = mkdtempSync(join(tmpdir(), "hh-my-coach-lighthouse-"));
  try { callback(directory); } finally { rmSync(directory, {recursive: true, force: true}); }
};
const writeCoachRun = (directory, pass, input = coachInput(pass)) => {
  const prefix = join(directory, "en-my-coach-" + pass);
  writeFileSync(prefix + ".report.json", JSON.stringify(input.lhr));
  writeFileSync(prefix + ".report.html", "<!doctype html><title>Lighthouse fixture</title>");
  writeFileSync(prefix + "-0.devtoolslog.json", JSON.stringify(input.devtoolsLog));
  writeFileSync(prefix + ".exit-code", "0\n");
  writeFileSync(prefix + ".cli.log", "Lighthouse fixture diagnostic\n");
};
const runCoachReporter = directory => spawnSync(process.execPath, [reporter, "--my-coach", directory], {
  encoding: "utf8", env: {...process.env, GITHUB_STEP_SUMMARY: join(directory, "step-summary.md")},
});

test("My Coach CLI writes both observations and preserves a green acceptance artifact", () => inTempDirectory(directory => {
  writeCoachRun(directory, 1); writeCoachRun(directory, 2);
  const result = runCoachReporter(directory);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const output = JSON.parse(readFileSync(join(directory, "acceptance.json"), "utf8"));
  assert.equal(output.passed, true);
  assert.equal(output.runs.length, 2);
  assert.match(output.caveat, /not production PageSpeed/);
  assert.match(readFileSync(join(directory, "step-summary.md"), "utf8"), /Overall: \*\*PASS\*\*/);
}));

test("My Coach CLI keeps raw failed budgets and diagnostics before exiting nonzero", () => inTempDirectory(directory => {
  writeCoachRun(directory, 1, coachInput(1, 2500, 46308)); writeCoachRun(directory, 2);
  const result = runCoachReporter(directory);
  assert.equal(result.status, 1);
  const output = JSON.parse(readFileSync(join(directory, "acceptance.json"), "utf8"));
  assert.equal(output.passed, false);
  assert.equal(output.runs[0].lcpMs, 2500);
  assert.equal(output.runs[0].unusedJavaScriptBytes, 46308);
  assert.equal(output.runs[1].passed, true);
  assert.match(output.runs[0].cli.diagnosticTail, /Lighthouse fixture diagnostic/);
}));

test("My Coach CLI records absent, malformed and invalid reports plus failed CLI output", () => {
  for (const mode of ["missing", "malformed", "invalid-metric", "cli-failure", "extra-report"]) inTempDirectory(directory => {
    writeCoachRun(directory, 1); writeCoachRun(directory, 2);
    const prefix = join(directory, "en-my-coach-1");
    if (mode === "missing") rmSync(prefix + ".report.json");
    if (mode === "malformed") writeFileSync(prefix + ".report.json", "{broken");
    if (mode === "invalid-metric") {
      const input = coachInput(1); delete input.lhr.audits["unused-javascript"].details.overallSavingsBytes;
      writeCoachRun(directory, 1, input);
    }
    if (mode === "cli-failure") writeFileSync(prefix + ".exit-code", "124\n");
    if (mode === "extra-report") writeCoachRun(directory, 3);
    writeFileSync(prefix + ".cli.log", "Chrome diagnostic retained for " + mode);
    assert.equal(runCoachReporter(directory).status, 1, mode);
    const output = JSON.parse(readFileSync(join(directory, "acceptance.json"), "utf8"));
    assert.equal(output.passed, false, mode);
    assert.ok(output.errors.length > 0, mode);
    assert.equal(output.runs[1].lcpMs, 2300, mode);
    assert.match(output.runs[0].cli.diagnosticTail, new RegExp(mode));
  });
});

test("Home CLI still reads twelve matched reports and writes the existing comparison shape", () => inTempDirectory(directory => {
  for (const stage of ["before", "after"]) for (const locale of ["en", "ru", "es"]) for (const pass of [1, 2]) {
    writeFileSync(join(directory, stage + "-" + locale + "-" + pass + ".json"), JSON.stringify(fixture(stage === "after" ? 92 : 84)));
  }
  const result = spawnSync(process.execPath, [reporter, directory], {
    encoding: "utf8", env: {...process.env, GITHUB_STEP_SUMMARY: join(directory, "step-summary.md")},
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const output = JSON.parse(readFileSync(join(directory, "comparison.json"), "utf8"));
  assert.deepEqual(Object.keys(output.pages), ["en", "ru", "es"]);
  assert.equal(output.pages.en.summary.performance.after, 92);
}));
