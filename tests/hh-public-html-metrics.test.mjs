import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePublicHtmlPayload, publicEntryRedirectMatches } from '../scripts/hh-public-html-metrics.mjs';

test('counts decoded HTML and RSC pushes without double-counting external scripts', () => {
  const rsc = 'self.__next_f.push([1,"данные"]);';
  const ldJson = '{"@context":"https://schema.org"}';
  const html = '<html><head><script src="/app.js"></script><script nonce="a">' + rsc +
    '</script><script type="application/ld+json">' + ldJson + '</script></head><body>Текст</body></html>';
  const data = analyzePublicHtmlPayload(html);
  assert.equal(data.decodedHtmlBytes, Buffer.byteLength(html, 'utf8'));
  assert.equal(data.inlineScriptBytes, Buffer.byteLength(rsc, 'utf8') + Buffer.byteLength(ldJson, 'utf8'));
  assert.equal(data.rscInlineBytes, Buffer.byteLength(rsc, 'utf8'));
  assert.equal(data.largestRscScriptBytes, Buffer.byteLength(rsc, 'utf8'));
  assert.equal(data.parsedFlightChunks, 1);
  assert.equal(data.unreadableFlightChunks, 0);
  assert.equal(data.decodedFlightBytes, Buffer.byteLength('данные', 'utf8'));
  assert.deepEqual(data.rscSizeBands, { under1KiB: 1, from1To4KiB: 0, from4To16KiB: 0, over16KiB: 0 });
  assert.equal(data.htmlExcludingInlineScriptBodiesBytes, data.decodedHtmlBytes - data.inlineScriptBytes);
  assert.ok(data.rscHtmlSharePct > 0 && data.rscHtmlSharePct <= data.inlineScriptSharePct);
  assert.equal(data.inlineScriptCount, 2);
  assert.equal(data.rscScriptCount, 1);
  assert.equal(data.largestInlineScriptBytes, Math.max(Buffer.byteLength(rsc), Buffer.byteLength(ldJson)));
  assert.ok(data.inlineScriptSharePct > 0 && data.inlineScriptSharePct < 100);
});

test('handles documents without scripts and rejects non-HTML inputs', () => {
  const data = analyzePublicHtmlPayload('<!doctype html><main>ok</main>');
  assert.equal(data.inlineScriptCount, 0);
  assert.equal(data.rscInlineBytes, 0);
  assert.equal(data.rscHtmlSharePct, 0);
  assert.equal(data.largestRscScriptBytes, 0);
  assert.equal(data.decodedFlightBytes, 0);
  assert.equal(data.parsedFlightChunks, 0);
  assert.equal(data.unreadableFlightChunks, 0);
  assert.equal(data.htmlExcludingInlineScriptBodiesBytes, data.decodedHtmlBytes);
  assert.equal(data.inlineScriptSharePct, 0);
  assert.throws(() => analyzePublicHtmlPayload(null), TypeError);
});

test('measures escaped Flight payload without storing user-facing text', () => {
  const raw = 'hello ' + String.fromCharCode(10) + 'world · «тест»';
  const serialized = JSON.stringify(raw);
  const script = 'self.__next_f.push([1,' + serialized + ']);';
  const data = analyzePublicHtmlPayload('<script nonce="redacted">' + script + '</script>');
  assert.equal(data.parsedFlightChunks, 1);
  assert.equal(data.decodedFlightBytes, Buffer.byteLength(raw, 'utf8'));
  assert.equal(data.unreadableFlightChunks, 0);
  assert.ok(data.rscInlineBytes >= data.decodedFlightBytes);
  assert.equal(Object.hasOwn(data, 'flightText'), false);
});

test('classifies large RSC chunks without returning their private contents', () => {
  const long = 'x'.repeat(17000);
  const html = '<script>self.__next_f.push([1,' + JSON.stringify(long) + '])</script>';
  const data = analyzePublicHtmlPayload(html);
  assert.equal(data.parsedFlightChunks, 1);
  assert.equal(data.decodedFlightBytes, 17000);
  assert.equal(data.rscSizeBands.over16KiB, 1);
  assert.equal(JSON.stringify(data).includes(long.slice(0, 400)), false);
});


test('reports privacy-safe structural RSC buckets for comparisons across dates', () => {
  const onlyCarousel = 'start data-home-section-carousel private-name-do-not-log';
  const mixed = 'data-home-free-diagnosis-banner data-home-conversation-guide secret-answer';
  const unknown = 'private-question: unseen';
  const html = [onlyCarousel, mixed, unknown].map(chunk =>
    '<script nonce="secret-nonce">self.__next_f.push([1,' + JSON.stringify(chunk) + '])</script>'
  ).join('');
  const data = analyzePublicHtmlPayload(html);
  assert.equal(data.parsedFlightChunks, 3);
  assert.equal(data.rscMarkerOnlyBytes.carousel, Buffer.byteLength(onlyCarousel));
  assert.equal(data.rscMarkerOnlyBytes.freeDiagnosis, 0);
  assert.equal(data.rscMarkerChunkCounts.carousel, 1);
  assert.equal(data.rscMarkerChunkCounts.freeDiagnosis, 1);
  assert.equal(data.rscMarkerChunkCounts.conversationGuide, 1);
  assert.equal(data.rscMultiMarkerBytes, Buffer.byteLength(mixed));
  assert.equal(data.rscUnclassifiedFlightBytes, Buffer.byteLength(unknown));
  assert.equal(
    Object.values(data.rscMarkerOnlyBytes).reduce((a, b) => a + b, 0)
      + data.rscMultiMarkerBytes + data.rscUnclassifiedFlightBytes,
    data.decodedFlightBytes,
  );
  assert.ok(data.rscLargestFlightChunks.length <= 5);
  assert.ok(data.rscLargestFlightChunks.every(chunk =>
    Number.isInteger(chunk.ordinal) && Number.isInteger(chunk.bytes)
    && chunk.publicMarkers.every(marker => Object.hasOwn(data.rscMarkerOnlyBytes, marker))));
  for (const secret of ['private-name-do-not-log', 'secret-answer', 'private-question', 'secret-nonce']) {
    assert.ok(!JSON.stringify(data).includes(secret), 'no private payload/nonce in profiler: ' + secret);
  }
});

test('top structural chunks are bounded and never disclose their contents', () => {
  const chunks = Array.from({ length: 8 }, (_, i) => ('private-'+i).repeat(i + 1));
  const html = chunks.map(chunk =>
    '<script>self.__next_f.push([1,' + JSON.stringify(chunk) + '])</script>'
  ).join('');
  const profile = analyzePublicHtmlPayload(html);
  assert.equal(profile.rscLargestFlightChunks.length, 5);
  assert.ok(profile.rscLargestFlightChunks.every(v => v.publicMarkers.length === 0));
  assert.deepEqual(profile.rscLargestFlightChunks.map(v => v.bytes),
    [...profile.rscLargestFlightChunks.map(v => v.bytes)].sort((a, b) => b - a));
  for (const chunk of chunks) assert.ok(!JSON.stringify(profile).includes(chunk), 'raw Flight must not appear');
});

test('accepts the exact Next loopback normalization without accepting a foreign redirect', () => {
  const entry = new URL('http://127.0.0.1:3100/');
  const expected = new URL('/en/my-coach', entry);
  for (const location of ['/en/my-coach', expected.href, 'http://localhost:3100/en/my-coach'])
    assert.equal(publicEntryRedirectMatches(location, entry, expected), true, location);
  for (const location of [
    'https://localhost:3100/en/my-coach', 'http://localhost:3101/en/my-coach',
    'http://localhost:3100/ru/my-coach', 'http://localhost:3100/en/my-coach?next=1',
    'http://localhost:3100/en/my-coach#different', 'http://user@localhost:3100/en/my-coach',
    'http://127.0.0.2:3100/en/my-coach', 'http://evil.example:3100/en/my-coach',
    'http://localhost.evil.example:3100/en/my-coach', 'http://[', null, '',
  ]) assert.equal(publicEntryRedirectMatches(location, entry, expected), false, String(location));
  const publicEntry = new URL('https://holistichouse.pro/');
  const publicExpected = new URL('/en/my-coach', publicEntry);
  assert.equal(publicEntryRedirectMatches('/en/my-coach', publicEntry, publicExpected), true);
  for (const location of ['https://holistichouse.vercel.app/en/my-coach', 'http://localhost:3100/en/my-coach', 'https://127.0.0.1/en/my-coach'])
    assert.equal(publicEntryRedirectMatches(location, publicEntry, publicExpected), false);
});
