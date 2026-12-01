import assert from "node:assert/strict";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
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

// Failure evidence comes only from the existing EN candidate run. Preserve
// full relevant audit details; one resource record per line keeps logs readable.
function emitLighthouseFailureEvidence(lhr) {
  const scope = {locale: 'en', stage: 'after', run: 1};
  const audits = lhr.audits ?? {};
  const ids = Object.keys(audits).filter(id =>
    id === 'largest-contentful-paint' || id === 'largest-contentful-paint-element' ||
    id.includes('lcp') || id.startsWith('render-blocking-') ||
    ['network-dependency-tree-insight', 'mainthread-work-breakdown', 'bootup-time', 'metrics'].includes(id));
  console.log(JSON.stringify({schema: 'HH_HOME_LH_FAILURE_V1', ...scope,
    requestedUrl: lhr.requestedUrl, version: lhr.lighthouseVersion, auditIds: ids}));
  for (const id of ids) {
    const payload = JSON.stringify(audits[id]);
    const count = Math.ceil(payload.length / 24000);
    for (let index = 0; index < count; index++) {
      console.log(JSON.stringify({schema: 'HH_HOME_LH_AUDIT_CHUNK_V1', ...scope,
        auditId: id, encoding: 'json-fragments', index, count,
        payload: payload.slice(index * 24000, (index + 1) * 24000)}));
    }
  }
  const types = new Set(['Document', 'Stylesheet', 'Image', 'Script']);
  const keys = ['url', 'resourceType', 'protocol', 'startTime', 'endTime',
    'networkRequestTime', 'networkEndTime', 'responseReceivedTime', 'transferSize',
    'resourceSize', 'statusCode', 'mimeType', 'priority', 'isLinkPreload',
    'renderBlocking', 'isLoadFailure'];
  for (const item of audits['network-requests']?.details?.items ?? []) {
    if (!types.has(item.resourceType)) continue;
    const request = Object.fromEntries(keys.filter(key => Object.hasOwn(item, key)).map(key => [key, item[key]]));
    console.log(JSON.stringify({schema: 'HH_HOME_LH_NETWORK_V1', ...scope, request}));
  }
}

async function main() {
  const directory = process.argv[2] ?? "artifacts/home-perf";
  const pages = {};
  let enCandidateRunOne = null;
  const requireH2 = process.env.HH_HOME_AUDIT_TRANSPORT === "h2";
  const transport = requireH2 ? "HTTPS/HTTP2" : "HTTP/1.1";
  for (const locale of locales) {
    const results = {};
    for (const stage of stages) {
      results[stage] = runs.map(run => {
        const lhr = JSON.parse(readFileSync(directory + "/" + stage + "-" + locale + "-" + run + ".json", "utf8"));
        if (requireH2) {
          const request = lhr.audits["network-requests"]?.details?.items?.find(x => x.resourceType === "Document" && x.url === lhr.requestedUrl);
          assert.equal(request?.protocol, "h2", "Expected actual HTTP2 document connection");
        }
        if (locale === "en" && stage === "after" && run === 1) enCandidateRunOne = lhr;
        return summarizeLighthouse(lhr);
      });
    }
    pages[locale] = { beforeRuns: results.before, afterRuns: results.after,
      summary: summarizePair(results.before, results.after) };
  }
  const output = {
    measuredAt: new Date().toISOString(), method: "Lighthouse 13.6 simulated slow-4G mobile, two runs on local Next production builds using identical " + transport + " transport, same runner and Chrome",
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
  table.push("", "**Measured with BASE and candidate both local Next production builds over identical " + transport + " on the same GitHub runner using the same Lighthouse mobile simulated 4G configuration.**",
    "This is not CrUX real-user data. No comparable actual slow-4G window.onload was measured; do not report a made-up full-load value.",
    "No paid Vercel previews, synthetic forms, payments or private routes were used.");
  console.log(table.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table.join("\n") + "\n");
  const missed = Object.entries(pages).flatMap(([locale, {summary}]) =>
    Object.entries(summary.mobileTargets).filter(([, passed]) => !passed)
      .map(([metric]) => locale + ": " + metric));
  if (missed.length && enCandidateRunOne) emitLighthouseFailureEvidence(enCandidateRunOne);
  assert.equal(missed.length, 0, "Mobile targets missed: " + missed.join(", "));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(err => { console.error(err); process.exitCode = 1; });
}
