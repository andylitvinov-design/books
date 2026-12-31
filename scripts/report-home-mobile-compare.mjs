import assert from "node:assert/strict";
import { appendFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const locales = ["en", "ru", "es"];
const stages = ["before", "after"];
const runs = [1, 2];
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return (sorted[0] + sorted[1]) / 2;
};

export function summarizeLighthouse(lhr) {
  assert.ok(lhr && typeof lhr === "object", "Lighthouse JSON missing");
  assert.match(lhr.lighthouseVersion || "", /^13\./, "Expected Lighthouse v13 to compare like-for-like");
  const audits = lhr.audits ?? {};
  const number = id => {
    const value = audits[id]?.numericValue;
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  };
  const perf = lhr.categories?.performance?.score;
  assert.ok(typeof perf === "number" && Number.isFinite(perf), "No valid Lighthouse performance score");
  const details = audits.metrics?.details?.items?.[0] ?? {};
  const observedLoad = details.observedLoad;
  // CLS is unitless and its 0.1 good threshold needs more precision than ms.
  const getValue = id => number(id) === null ? null : +number(id).toFixed(id === "cumulative-layout-shift" ? 4 : 1);
  return {
    version: lhr.lighthouseVersion,
    requestedUrl: lhr.requestedUrl,
    performance: +(100 * perf).toFixed(0),
    fcpMs: getValue("first-contentful-paint"),
    lcpMs: getValue("largest-contentful-paint"),
    cls: getValue("cumulative-layout-shift"),
    tbtMs: getValue("total-blocking-time"),
    speedIndexMs: getValue("speed-index"),
    observedLoadEventMs: Number.isFinite(observedLoad) ? +observedLoad.toFixed(1) : null,
    // Simulated throttling does NOT provide a reliable browser load-event
    // measurement under a real physical slow-4G connection.
    settings: {
      formFactor: lhr.configSettings?.formFactor ?? null,
      throttlingMethod: lhr.configSettings?.throttlingMethod ?? null,
      throttling: lhr.configSettings?.throttling ?? null,
    },
  };
}

export function summarizePair(before, after) {
  assert.equal(before.length, 2, "Two baseline runs required");
  assert.equal(after.length, 2, "Two candidate runs required");
  for (const data of [...before, ...after]) {
    assert.equal(data.settings.formFactor, "mobile", "Only mobile runs count");
    assert.equal(data.settings.throttlingMethod, "simulate", "Same simulated slow-4G conditions required");
    assert.ok(data.lcpMs != null && data.fcpMs != null && data.cls != null, "Incomplete Lighthouse metrics");
  }
  const result = {};
  for (const metric of ["performance", "fcpMs", "lcpMs", "cls", "tbtMs", "speedIndexMs"]) {
    const oldValue = median(before.map(x => x[metric]));
    const newValue = median(after.map(x => x[metric]));
    result[metric] = { before: +oldValue.toFixed(2), after: +newValue.toFixed(2),
      delta: +(newValue - oldValue).toFixed(2) };
  }
  result.mobileTargets = {
    performance90: result.performance.after >= 90,
    fcpUnder1800: result.fcpMs.after < 1800,
    lcpUnder2500: result.lcpMs.after < 2500,
    clsUnder01: result.cls.after < 0.1,
  };
  return result;
}

const myCoachUrl = "http://127.0.0.1:3401/en/my-coach";
const validNumber = value => typeof value === "number" && Number.isFinite(value) && value >= 0;
const fetchTimestamp = value => typeof value === "string" ? Date.parse(value) : NaN;

// Keep this separate from the rounded Home summaries and paired medians:
// BOTH raw candidate observations must satisfy the user's absolute budgets.
export function summarizeMyCoachRun(lhr, devtoolsLog, diagnostics = []) {
  const errors = [...diagnostics];
  const require = (condition, message) => { if (!condition) errors.push(message); };
  require(lhr && typeof lhr === "object", "Lighthouse report missing");
  lhr = lhr && typeof lhr === "object" ? lhr : {};
  const settings = lhr.configSettings ?? {};
  const throttle = settings.throttling ?? {};
  const screen = settings.screenEmulation ?? {};
  require(lhr.lighthouseVersion === "13.6.0", "Expected exact Lighthouse 13.6.0");
  require(!lhr.runtimeError, "Lighthouse runtime error: " + JSON.stringify(lhr.runtimeError ?? null));
  require(lhr.requestedUrl === myCoachUrl, "Unexpected requested URL");
  require((lhr.finalDisplayedUrl ?? lhr.finalUrl) === myCoachUrl, "Unexpected final URL");
  for (const key of ["finalUrl", "mainDocumentUrl"]) {
    if (lhr[key] !== undefined) require(lhr[key] === myCoachUrl, "Unexpected " + key);
  }
  require(settings.formFactor === "mobile" && settings.throttlingMethod === "simulate", "Mobile simulated throttling required");
  require(throttle.rttMs === 150 && throttle.throughputKbps === 1638.4 && throttle.cpuSlowdownMultiplier === 4,
    "Expected simulated 150 ms RTT, 1638.4 Kbps and 4x CPU");
  require(screen.mobile === true && screen.disabled !== true &&
    [screen.width, screen.height, screen.deviceScaleFactor].every(value => validNumber(value) && value > 0), "Mobile screen emulation missing");
  require(settings.disableStorageReset !== true, "Cold browser storage reset must remain enabled");
  const timestamp = fetchTimestamp(lhr.fetchTime);
  require(Number.isFinite(timestamp), "Valid fetchTime required");
  const lcp = lhr.audits?.["largest-contentful-paint"];
  const unused = lhr.audits?.["unused-javascript"];
  for (const [name, audit] of [["LCP", lcp], ["unused JavaScript", unused]]) {
    require(audit && !audit.errorMessage && !["error", "notApplicable"].includes(audit.scoreDisplayMode), name + " audit missing or failed");
  }
  const lcpMs = validNumber(lcp?.numericValue) ? lcp.numericValue : null;
  // numericValue / overallSavingsMs are milliseconds, not unused byte counts.
  const unusedJavaScriptBytes = validNumber(unused?.details?.overallSavingsBytes) ? unused.details.overallSavingsBytes : null;
  require(lcpMs !== null && lcpMs > 0, "Valid raw LCP milliseconds required");
  require(unused?.details?.type === "opportunity" && unusedJavaScriptBytes !== null, "Valid unused JavaScript overallSavingsBytes required");
  if (lcpMs !== null) require(lcpMs < 2500, "LCP must be strictly below 2500 ms");
  if (unusedJavaScriptBytes !== null) require(unusedJavaScriptBytes <= 20480, "Unused JavaScript must be at most 20480 bytes");
  const networkItems = lhr.audits?.["network-requests"]?.details?.items;
  const loadedScripts = (Array.isArray(networkItems) ? networkItems : []).filter(item => {
    if (item?.resourceType !== "Script" || item.statusCode !== 200 ||
      ![item.transferSize, item.resourceSize].some(bytes => validNumber(bytes) && bytes > 0)) return false;
    try {
      const url = new URL(item.url);
      return url.origin === new URL(myCoachUrl).origin && url.pathname.startsWith("/_next/static/") && url.pathname.endsWith(".js");
    } catch { return false; }
  });
  require(loadedScripts.length > 0, "At least one first-party Next JavaScript chunk must load with HTTP 200 and positive bytes in this Lighthouse run");

  // A curl response is not evidence of the document Lighthouse measured.
  // Pin the actual navigation response without changing cache bypass policy.
  require(Array.isArray(devtoolsLog), "Lighthouse devtools log missing");
  const log = Array.isArray(devtoolsLog) ? devtoolsLog : [];
  const requests = new Set(log.filter(event => event?.method === "Network.requestWillBeSent" &&
    event.params?.type === "Document" && event.params?.request?.url === myCoachUrl)
    .map(event => event.params.requestId).filter(Boolean));
  const documents = log.filter(event => event?.method === "Network.responseReceived" &&
    event.params?.type === "Document" && event.params?.response?.url === myCoachUrl && requests.has(event.params.requestId));
  require(documents.length === 1, "Exactly one matching Lighthouse document response required");
  const document = documents[0]?.params;
  const response = document?.response ?? {};
  const marker = Object.entries(response.headers ?? {}).find(([name]) => name.toLowerCase() === "x-hh-public-html")?.[1] ?? null;
  const cached = response.fromDiskCache === true || log.some(event => event?.method === "Network.requestServedFromCache" && event.params?.requestId === document?.requestId);
  const snapshotVerified = documents.length === 1 && response.status === 200 && marker === "build-static-v1" &&
    response.fromServiceWorker !== true && !cached;
  require(snapshotVerified, "Actual cold Lighthouse document must be HTTP 200 build-static-v1, without browser cache or service worker");
  const optionalMetric = id => validNumber(lhr.audits?.[id]?.numericValue) ? lhr.audits[id].numericValue : null;
  const optionalBytes = id => validNumber(lhr.audits?.[id]?.details?.overallSavingsBytes) ? lhr.audits[id].details.overallSavingsBytes : null;
  const score = lhr.categories?.performance?.score;
  const legacy = lhr.audits?.["legacy-javascript-insight"] ?? lhr.audits?.["legacy-javascript"];
  return {
    fetchTime: lhr.fetchTime ?? null, version: lhr.lighthouseVersion ?? null,
    requestedUrl: lhr.requestedUrl ?? null, finalUrl: lhr.finalDisplayedUrl ?? lhr.finalUrl ?? null,
    lcpMs, unusedJavaScriptBytes,
    settings: {formFactor: settings.formFactor ?? null, throttlingMethod: settings.throttlingMethod ?? null,
      rttMs: throttle.rttMs ?? null, throughputKbps: throttle.throughputKbps ?? null,
      cpuSlowdownMultiplier: throttle.cpuSlowdownMultiplier ?? null,
      screen: {mobile: screen.mobile ?? null, width: screen.width ?? null, height: screen.height ?? null, deviceScaleFactor: screen.deviceScaleFactor ?? null}},
    snapshot: {verified: snapshotVerified, status: response.status ?? null, marker},
    loadedFirstPartyScriptCount: loadedScripts.length,
    diagnostics: {performanceScore: validNumber(score) && score <= 1 ? score * 100 : null,
      fcpMs: optionalMetric("first-contentful-paint"), tbtMs: optionalMetric("total-blocking-time"),
      cls: optionalMetric("cumulative-layout-shift"), unusedCssBytes: optionalBytes("unused-css-rules"),
      legacyJavaScript: {displayValue: legacy?.displayValue ?? null,
        savingsBytes: validNumber(legacy?.details?.overallSavingsBytes) ? legacy.details.overallSavingsBytes : null}},
    runWarnings: lhr.runWarnings ?? [], errors, passed: errors.length === 0,
  };
}

export function summarizeMyCoachPair(inputs) {
  const errors = [];
  const source = Array.isArray(inputs) ? inputs : [];
  if (source.length !== 2) errors.push("Exactly two candidate Lighthouse runs required");
  const observations = source.map((input, index) => ({
    run: index + 1,
    ...summarizeMyCoachRun(input?.lhr, input?.devtoolsLog, input?.diagnostics),
    artifacts: input?.artifacts ?? null, cli: input?.cli ?? null,
  }));
  for (const run of observations) for (const error of run.errors) errors.push("Run " + run.run + ": " + error);
  if (observations.length === 2) {
    if (!(fetchTimestamp(observations[1].fetchTime) > fetchTimestamp(observations[0].fetchTime)))
      errors.push("Two distinct, consecutive fetchTime observations required");
    if (JSON.stringify(observations[0].settings) !== JSON.stringify(observations[1].settings))
      errors.push("Both runs must use identical mobile measurement conditions");
  }
  return {method: "Two consecutive Lighthouse 13.6.0 mobile simulated slow-4G runs of the existing local Next snapshot server",
    caveat: "Candidate lab evidence only; not production PageSpeed, CDN cache HIT, physical iPhone, or the separate CDP cold-pair diagnostic.",
    budgets: {lcpExclusiveMaxMs: 2500, unusedJavaScriptInclusiveMaxBytes: 20480},
    runs: observations, errors, passed: errors.length === 0};
}

function reportMyCoach(directory) {
  mkdirSync(directory, {recursive: true});
  const names = readdirSync(directory);
  const inputs = runs.map(run => {
    const prefix = "en-my-coach-" + run;
    const diagnostics = [];
    const read = (name, json = false) => {
      try { const data = readFileSync(directory + "/" + name, "utf8"); return json ? JSON.parse(data) : data; }
      catch (error) { diagnostics.push(name + ": " + error.message); return null; }
    };
    const report = prefix + ".report.json", html = prefix + ".report.html";
    const devtools = names.filter(name => new RegExp("^" + prefix + "-\\d+\\.devtoolslog\\.json$").test(name));
    if (devtools.length !== 1) diagnostics.push(prefix + ": exactly one saved devtools log required");
    const lhr = read(report, true);
    const devtoolsLog = devtools.length === 1 ? read(devtools[0], true) : null;
    if (!read(html)?.trim()) diagnostics.push(html + ": HTML report missing or empty");
    const rawExit = read(prefix + ".exit-code")?.trim();
    const exitCode = /^\d+$/.test(rawExit ?? "") ? Number(rawExit) : null;
    if (exitCode !== 0) diagnostics.push(prefix + ": Lighthouse CLI exit " + (exitCode ?? "missing/invalid"));
    const diagnosticTail = read(prefix + ".cli.log")?.slice(-4000) ?? null;
    return {lhr, devtoolsLog, diagnostics, artifacts: {report, html, devtools: devtools[0] ?? null},
      cli: {exitCode, diagnosticTail}};
  });
  const output = {measuredAt: new Date().toISOString(), ...summarizeMyCoachPair(inputs)};
  const reports = names.filter(name => /^en-my-coach-\d+\.report\.json$/.test(name));
  if (reports.length !== 2) { output.errors.push("Exactly two saved Lighthouse JSON reports required"); output.passed = false; }
  // Always retain valid observations and CLI failures before enforcing budgets.
  writeFileSync(directory + "/acceptance.json", JSON.stringify(output, null, 2));
  const table = ["## My Coach candidate mobile Lighthouse acceptance", "",
    "| Run | Raw LCP (ms), <2500 | Unused JS bytes, ≤20480 | Snapshot verified | Result |",
    "|:--|--:|--:|:--|:--|",
    ...output.runs.map(run => "| " + run.run + " | " + (run.lcpMs ?? "missing") + " | " +
      (run.unusedJavaScriptBytes ?? "missing") + " | " + run.snapshot.verified + " | " + (run.passed ? "PASS" : "FAIL") + " |"),
    "", "Overall: **" + (output.passed ? "PASS" : "FAIL") + "**", "", output.caveat,
    ...output.errors.map(error => "- " + error.replace(/[\r\n]/g, " "))];
  console.log(table.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table.join("\n") + "\n");
  if (!output.passed) process.exitCode = 1;
}

async function main() {
  const directory = process.argv[2] ?? "artifacts/home-perf";
  const pages = {};
  for (const locale of locales) {
    const results = {};
    for (const stage of stages) {
      results[stage] = runs.map(run =>
        summarizeLighthouse(JSON.parse(readFileSync(directory + "/" + stage + "-" + locale + "-" + run + ".json", "utf8"))));
    }
    pages[locale] = { beforeRuns: results.before, afterRuns: results.after,
      summary: summarizePair(results.before, results.after) };
  }
  const output = {
    measuredAt: new Date().toISOString(), method: "Lighthouse 13.6 simulated slow-4G mobile, two runs on local Next production builds using identical HTTP/1.1 transport, same runner and Chrome",
    caveat: "ObservedLoadEventMs is NOT a simulated slow-4G full-page-load metric; full load <5s needs a separate real 4G browser observation.",
    pages,
  };
  const file = directory + "/comparison.json";
  writeFileSync(file, JSON.stringify(output, null, 2));
  const table = ["## Matched mobile slow-4G Lighthouse (two runs per URL)",
    "| Locale | Perf before → PR | FCP before → PR (ms) | LCP before → PR (ms) | CLS before → PR | Score≥90 / FCP<1.8s / LCP<2.5s / CLS<0.1 |",
    "|:--|--:|--:|--:|--:|:--"];
  for (const locale of locales) {
    const s = pages[locale].summary;
    const text = key => s[key].before + " → " + s[key].after;
    const target = Object.values(s.mobileTargets).every(Boolean) ? "PASS" : "NOT ALL MET";
    table.push("| " + locale + " | " + text("performance") + " | " + text("fcpMs") + " | " +
      text("lcpMs") + " | " + text("cls") + " | " + target + " |");
  }
  table.push("", "**Measured with BASE and candidate both local Next production builds over identical HTTP/1.1 on the same GitHub runner using the same Lighthouse mobile simulated 4G configuration.**",
    "This is not CrUX real-user data. No comparable actual slow-4G window.onload was measured; do not report a made-up full-load value.",
    "No paid Vercel previews, synthetic forms, payments or private routes were used.");
  console.log(table.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table.join("\n") + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  Promise.resolve().then(() => process.argv[2] === "--my-coach"
    ? reportMyCoach(process.argv[3] ?? "artifacts/my-coach-lighthouse")
    : main()).catch(err => { console.error(err); process.exitCode = 1; });
}
