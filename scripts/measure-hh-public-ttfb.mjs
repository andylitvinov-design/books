#!/usr/bin/env node
// Public-only time-to-first-byte measurement; does not request private URLs,
// send cookies, assert a made-up speed target or equate TTFB with Core Web Vitals.
// Usage: node scripts/measure-hh-public-ttfb.mjs https://holistichouse.vercel.app
import { performance } from 'node:perf_hooks';
import { analyzePublicHtmlPayload, publicEntryRedirectMatches } from './hh-public-html-metrics.mjs';

const base = new URL(process.argv[2] || 'https://holistichouse.vercel.app');
if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password) {
  throw new Error('Provide an HTTP(S) public site origin');
}

const samples = Number(process.env.TTFB_SAMPLES || '7');
if (!Number.isSafeInteger(samples) || samples < 3 || samples > 20) {
  throw new Error('TTFB_SAMPLES must be an integer from 3 to 20');
}
const htmlWarnBytes = 1024 * Number(process.env.HH_HTML_WARN_KIB || '120');
const inlineWarnBytes = 1024 * Number(process.env.HH_INLINE_WARN_KIB || '60');
if (![htmlWarnBytes, inlineWarnBytes].every(v => Number.isSafeInteger(v) && v > 0)) {
  throw new Error('HTML size warning budgets must be positive whole KiB values');
}
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// Measure each public entry, including the exact approved same-origin My Coach redirect.
// Keep legacy production measurable until the batched release is live; reject other redirects.
for (const suffix of ['/', '/ru', '/es']) {
  const url = new URL(suffix, base);
  const measurements = [];
  for (let i = 0; i < samples; i++) {
    const start = performance.now();
    const request = target => fetch(target, {
      headers: { accept: 'text/html', 'user-agent': 'HolisticHouse-TTFB-Audit/1.0' },
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    });
    let response = await request(url);
    const entryStatus = response.status;
    let canonical = url;
    if ([307, 308].includes(entryStatus)) {
      const expected = new URL((suffix === '/' ? '/en' : suffix) + '/my-coach', base);
      const location = response.headers.get('location');
      if (!publicEntryRedirectMatches(location, url, expected)) {
        throw new Error(`Unexpected public entry redirect ${url.pathname}: ${location}`);
      }
      await response.body?.cancel();
      canonical = expected;
      response = await request(canonical);
    }
    const ttfbMs = Math.round(performance.now() - start);
    const htmlPayload = analyzePublicHtmlPayload(await response.text());
    if (response.status !== 200) throw new Error(`Canonical public page ${url.pathname} returned HTTP ${response.status}`);
    measurements.push({
      ttfbMs, entryStatus, canonicalPage: canonical.href,
      vercelCache: response.headers.get('x-vercel-cache') ?? 'unknown',
      cacheControl: response.headers.get('cache-control') ?? 'unspecified',
      ...htmlPayload,
    });
  }
  const warm = measurements.slice(1).map(v => v.ttfbMs);
  const warmedHtml = measurements.slice(1).map(v => v.decodedHtmlBytes);
  const warmedInline = measurements.slice(1).map(v => v.inlineScriptBytes);
  const warmedRsc = measurements.slice(1).map(v => v.rscInlineBytes);
  const warmedFlight = measurements.slice(1).map(v => v.decodedFlightBytes);
  const warmedHtmlWithoutInlineScripts = measurements.slice(1).map(v => v.htmlExcludingInlineScriptBodiesBytes);
  const medianHtmlBytes = Math.round(median(warmedHtml));
  const medianInlineBytes = Math.round(median(warmedInline));
  const medianRscBytes = Math.round(median(warmedRsc));
  const medianFlightBytes = Math.round(median(warmedFlight));
  const medianMarkupBytes = Math.round(median(warmedHtmlWithoutInlineScripts));
  const warmMeasurements = measurements.slice(1);
  const medianRscMarkerOnlyBytes = Object.fromEntries(
    Object.keys(warmMeasurements[0].rscMarkerOnlyBytes).map(marker => [
      marker,
      Math.round(median(warmMeasurements.map(v => v.rscMarkerOnlyBytes[marker]))),
    ]),
  );
  const medianRscMultiMarkerBytes = Math.round(median(warmMeasurements.map(v => v.rscMultiMarkerBytes)));
  const medianRscUnclassifiedFlightBytes = Math.round(median(warmMeasurements.map(v => v.rscUnclassifiedFlightBytes)));
  const budgetWarnings = [];
  if (medianHtmlBytes > htmlWarnBytes) budgetWarnings.push(`decoded HTML above ${htmlWarnBytes} bytes`);
  if (medianInlineBytes > inlineWarnBytes) budgetWarnings.push(`inline scripts above ${inlineWarnBytes} bytes`);
  if (process.env.GITHUB_ACTIONS === 'true') {
    for (const warning of budgetWarnings) console.error(`::warning title=Public HTML payload::${url.pathname}: ${warning}`);
  }
  console.log(JSON.stringify({
    page: url.toString(), canonicalPage: measurements[0].canonicalPage,
    entryStatus: measurements[0].entryStatus, capturedAtUtc: new Date().toISOString(),
    firstRequestTtfbMs: measurements[0].ttfbMs,
    warmTtfbMedianMs: Math.round(median(warm)),
    warmTtfbMaximumMs: Math.max(...warm),
    medianDecodedHtmlBytes: medianHtmlBytes,
    medianInlineScriptBytes: medianInlineBytes,
    medianRscInlineBytes: medianRscBytes,
    medianDecodedFlightBytes: medianFlightBytes,
    medianFlightEncodingOverheadBytes: medianRscBytes - medianFlightBytes,
    rscScriptSizeBands: measurements[measurements.length - 1].rscSizeBands,
    medianRscMarkerOnlyBytes,
    medianRscMultiMarkerBytes,
    medianRscUnclassifiedFlightBytes,
    rscLargestFlightChunksLastSample: measurements[measurements.length - 1].rscLargestFlightChunks,
    flightChunksParsed: measurements[measurements.length - 1].parsedFlightChunks,
    medianHtmlExcludingInlineScriptBodiesBytes: medianMarkupBytes,
    medianRscHtmlSharePct: Math.round((medianRscBytes / medianHtmlBytes) * 1000) / 10,
    htmlWarnBytes, inlineWarnBytes, budgetWarnings,
    samples: measurements,
    note: 'TTFB is time to final document headers, including the approved entry redirect when present. HTML size is decoded UTF-8, not compressed transfer bytes. Next RSC scripts include JavaScript escaping/overhead; decoded Flight counts only confidently parsed [1, string] chunks, and is not a full semantic component attribution. Public marker buckets are heuristic: a chunk with multiple markers is counted as mixed; chunks without markers are unattributed. No Flight content is logged. Not a browser LCP measurement.',
  }, null, 2));
}
