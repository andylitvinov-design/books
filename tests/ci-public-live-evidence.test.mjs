import test from 'node:test';
import assert from 'node:assert/strict';
import { safeHeaders, expectedUrl, metric, origin } from '../scripts/ci-public-live-evidence.mjs';
const now = Date.now();
const fixture = () => ({ finalDisplayedUrl: origin + '/en/my-coach', fetchTime: new Date(now).toISOString(), configSettings: { formFactor: 'mobile' }, categories: { performance: { score: .91 } }, audits: { 'largest-contentful-paint': { numericValue: 2400 }, 'first-contentful-paint': { numericValue: 1100 }, 'cumulative-layout-shift': { numericValue: 0 } } });
test('public canonical final route only', () => { assert.ok(expectedUrl('/', origin + '/en/my-coach')); assert.ok(expectedUrl('/ru/my-coach', origin + '/ru/my-coach')); assert.ok(!expectedUrl('/', 'https://other.example/en/my-coach')); assert.ok(!expectedUrl('/ru/my-coach', origin + '/en/my-coach')); });
test('headers retain only public allowlist and cookie presence', () => { const a = safeHeaders('HTTP/2 307\r\nLocation: /en/my-coach\r\n\r\nHTTP/2 200\r\nSet-Cookie: private=secret\r\nX-Vercel-Cache: HIT\r\nAuthorization: secret\r\n\r\n'); assert.equal(a.length, 2); assert.equal(a[1].headers['x-vercel-cache'], 'HIT'); assert.equal(a[1].setCookiePresent, true); assert.ok(!JSON.stringify(a).includes('secret')); });
test('valid mobile metrics and PSI wrapper', () => { assert.equal(metric(fixture(), '/en/my-coach', now).lcp, 2400); assert.equal(metric({ lighthouseResult: fixture() }, '/en/my-coach', now).performance, .91); });
test('reject old, desktop, runtime-error and invalid numeric results', () => { for (const patch of [{ fetchTime: '2020-01-01T00:00:00Z' }, { configSettings: { formFactor: 'desktop' } }, { runtimeError: { code: 'FAIL' } }, { categories: { performance: { score: null } } }]) assert.throws(() => metric({ ...fixture(), ...patch }, '/en/my-coach', now)); });

import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { microProbe, main, psiAllowance } from '../scripts/ci-public-live-evidence.mjs';
const fakeCurl = (calls, override = {}) => (cmd, args) => {
  assert.equal(cmd, 'curl');
  assert.ok(!args.includes('-L') && !args.includes('--location'));
  assert.ok(args.includes('--max-time') && args.includes('--max-filesize'));
  assert.ok(args.includes('Accept: text/html') && args.includes('Accept-Encoding: gzip'));
  assert.ok(!args.includes('-b') && !args.includes('--cookie') && !args.some(arg => /^(?:cookie|authorization):/i.test(arg)));
  const url = args.at(-1);
  calls.push(url);
  const root = url === origin + '/';
  const location = override.location ?? '/en/my-coach';
  writeFileSync(args[args.indexOf('-D') + 1], root ? `HTTP/2 307\r\nLocation: ${location}\r\nSet-Cookie: session=private\r\n\r\n` : 'HTTP/2 200\r\nCache-Control: no-store\r\nX-Vercel-Cache: MISS\r\nSet-Cookie: session=private\r\n\r\n');
  return { status: 0, stdout: JSON.stringify({ url_effective: url, http_code: root ? 307 : 200, ssl_verify_result: 0, num_redirects: 0, time_namelookup: .01, time_appconnect: .06, time_starttransfer: .2, time_total: .3, size_download: 1400, ...override.metrics }) };
};
test('micro probe follows only the validated canonical root redirect', () => {
  const calls = [], result = microProbe(fakeCurl(calls), '/');
  assert.deepEqual(calls, [origin + '/', origin + '/en/my-coach']);
  assert.equal(result.redirects, 1);
  assert.equal(result.totalMs, 600);
  assert.equal(result.ttfbMs, 200);
  assert.equal(result.requestAccept, 'text/html');
  assert.equal(result.dnsMs, 10);
  assert.equal(result.tlsReadyMs, 60);
  assert.ok(!JSON.stringify(result).includes('session=private'));
});
test('public HTML evidence keeps snapshot and compression markers without private headers', () => {
  const result = microProbe((cmd, args) => {
    const response = fakeCurl([])(cmd, args);
    writeFileSync(args[args.indexOf('-D') + 1], 'HTTP/2 200\r\nX-HH-Public-HTML: build-static-v1\r\nX-Vercel-Cache: HIT\r\nContent-Encoding: gzip\r\nCache-Control: public, max-age=0\r\nAuthorization: secret\r\n\r\n');
    return response;
  }, '/en/my-coach');
  assert.equal(result.requestAccept, 'text/html');
  assert.equal(result.responses[0].headers['x-hh-public-html'], 'build-static-v1');
  assert.equal(result.responses[0].headers['x-vercel-cache'], 'HIT');
  assert.equal(result.responses[0].headers['content-encoding'], 'gzip');
  assert.ok(!JSON.stringify(result).includes('secret'));
});
test('micro probe blocks cross-origin, metadata and query redirects before request', () => {
  for (const location of ['https://example.org/en/my-coach', 'https://169.254.169.254/', '/en/my-coach?private=1', '//evil.example/en/my-coach']) {
    const calls = [];
    assert.throws(() => microProbe(fakeCurl(calls, { location }), '/'), /UNEXPECTED_ROOT_REDIRECT/);
    assert.equal(calls.length, 1);
  }
});
test('micro probe rejects unapproved routes, TLS failure and invalid timings', () => {
  const calls = [];
  assert.throws(() => microProbe(fakeCurl(calls), '/api/private'), /ROUTE_NOT_ALLOWED/);
  assert.equal(calls.length, 0);
  for (const metrics of [{ ssl_verify_result: 1 }, { time_appconnect: 0 }, { time_starttransfer: null }, { num_redirects: 1 }])
    assert.throws(() => microProbe(fakeCurl(calls, { metrics }), '/en/my-coach'), /INVALID_PUBLIC_METRICS/);
});
test('micro mode writes eight public observations only; never npx or PSI or full LIVE', () => {
  const out = mkdtempSync(join(tmpdir(), 'hh-micro-test-'));
  try {
    const calls = [], result = main(out, { httpOnly: true, spawn: fakeCurl(calls) });
    assert.equal(calls.length, 10);
    assert.equal(result.httpRequestsAttempted, 10);
    assert.equal(result.maxHttpRequests, 10);
    assert.equal(result.rateLimitStopped, false);
    assert.equal(result.entries.length, 8);
    assert.equal(result.status, 'HTTP_ONLY_MEASURED_PENDING_IDENTITY');
    assert.equal(result.psi, 'NOT_REQUESTED');
    assert.equal(result.servedIdentity, 'REQUIRES_AUTHENTICATED_ALIAS_HISTORY');
    assert.deepEqual(JSON.parse(readFileSync(join(out, 'summary.json'))), result);
    assert.ok(calls.every(url => url.startsWith(origin + '/')));
  } finally { rmSync(out, { recursive: true, force: true }); }
});
test('HTTP-only audit stops at the first 429 including a root redirect target', () => {
  for (const stopAt of [1, 2, 5, 10]) {
    const out = mkdtempSync(join(tmpdir(), 'hh-micro-rate-test-'));
    try {
      const calls = [];
      const result = main(out, { httpOnly: true, spawn: (cmd, args) => fakeCurl(calls, calls.length + 1 === stopAt ? { metrics: { http_code: 429 } } : {})(cmd, args) });
      assert.equal(calls.length, stopAt);
      assert.equal(result.httpRequestsAttempted, stopAt);
      assert.equal(result.rateLimitStopped, true);
      assert.equal(result.status, 'HTTP_ONLY_INCOMPLETE_PENDING_IDENTITY');
      assert.equal(result.entries.at(-1).reason, 'PUBLIC_HTTP_429');
      assert.deepEqual(JSON.parse(readFileSync(join(out, 'summary.json'))), result);
    } finally { rmSync(out, { recursive: true, force: true }); }
  }
});
test('micro failure preserves incomplete status and sanitized error', () => {
  const out = mkdtempSync(join(tmpdir(), 'hh-micro-fail-'));
  try {
    const result = main(out, { httpOnly: true, spawn: () => ({ status: 6, stderr: 'private diagnostic' }) });
    assert.equal(result.status, 'HTTP_ONLY_INCOMPLETE_PENDING_IDENTITY');
    assert.ok(result.entries.every(x => x.reason === 'CURL_FAILED_6'));
    assert.ok(!JSON.stringify(result).includes('private diagnostic'));
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test('existing cloud audit shares the safe HTTP transport, with no extra HTTP pass', () => {
  const out = mkdtempSync(join(tmpdir(), 'hh-cloud-test-'));
  try {
    const calls = [], heavy = [];
    const curl = fakeCurl(calls);
    const result = main(out, { spawn: (cmd, args) => {
      if (cmd === 'npx') { heavy.push('lighthouse'); return { status: 1 }; }
      if (args.at(-1).startsWith('https://www.googleapis.com/')) {
        heavy.push('psi'); return { status: 0, stdout: '429' };
      }
      return curl(cmd, args);
    } });
    const receipt = JSON.parse(readFileSync(join(out, 'summary.json')));
    assert.equal(calls.length, 10);
    assert.equal(receipt.entries.filter(x => x.method === 'curl' && x.status === 'MEASURED').length, 8);
    assert.ok(receipt.entries.filter(x => x.method === 'curl').every(x => x.dnsMs === 10 && x.tlsReadyMs === 60 && x.requestAccept === 'text/html'));
    assert.equal(heavy.filter(x => x === 'lighthouse').length, 6);
    assert.equal(heavy.filter(x => x === 'psi').length, 0);
    assert.equal(receipt.psiAdmission, 'HOLD_FREE_QUOTA_UNVERIFIED');
    assert.ok(receipt.entries.filter(x => x.method === 'psi').every(x => x.reason === 'PSI_FREE_QUOTA_UNVERIFIED'));

    assert.equal(receipt.status, 'INCOMPLETE_PENDING_IDENTITY');
    assert.equal(result, undefined);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

const freshAdmission = (n = 6) => ({ schema: 'HH_PSI_FREE_ADMISSION_V1', freeConfirmed: true,
  maxRequests: n, checkedAt: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 60000).toISOString() });
test('PSI rejects missing, expired, future or unbounded admission', () => {
  const t = Date.now();
  for (const a of [null, {}, { ...freshAdmission(), freeConfirmed: false }, freshAdmission(7), freshAdmission(0),
    { ...freshAdmission(), expiresAt: new Date(t - 1).toISOString() },
    { ...freshAdmission(), checkedAt: new Date(t + 60000).toISOString() },
    { ...freshAdmission(), expiresAt: new Date(t + 3600000).toISOString() }]) assert.equal(psiAllowance(a, t), 0);
  assert.equal(psiAllowance(freshAdmission(2), t + 10), 2);
});
for (const [status, limit, expected, reason] of [[429, 6, 1, 'PSI_QUOTA_OR_ACCESS_BLOCKED'], [500, 2, 2, 'PSI_ADMITTED_BUDGET_EXHAUSTED']]) {
  test('PSI bounded trusted admission: HTTP ' + status, () => {
    const out = mkdtempSync(join(tmpdir(), 'hh-psi-test-'));
    try {
      let requests = 0;
      const curl = fakeCurl([]);
      main(out, { psiAdmission: freshAdmission(limit), spawn: (cmd, args) => {
        if (cmd === 'npx') return { status: 1 };
        if (args.at(-1).startsWith('https://www.googleapis.com/')) { requests++; return { status: 0, stdout: String(status) }; }
        return curl(cmd, args);
      } });
      const receipt = JSON.parse(readFileSync(join(out, 'summary.json')));
      assert.equal(requests, expected);
      assert.equal(receipt.psiAdmission, 'TRUSTED_CALLER_LIMITED');
      assert.equal(receipt.entries.filter(x => x.method === 'psi').at(-1).reason, reason);
      assert.equal(receipt.status, 'INCOMPLETE_PENDING_IDENTITY');
    } finally { rmSync(out, { recursive: true, force: true }); }
  });
}

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const installer = fileURLToPath(new URL('../ops/hh-cloud-worker/install.sh', import.meta.url));
test('micro installer default dry-run is offline and rejects unauthorized mutations', () => {
  const dry = spawnSync('bash', [installer], { encoding: 'utf8' });
  assert.ok([0, 3].includes(dry.status), dry.stderr);
  assert.match(dry.stdout, /DRY_RUN_ONLY: no changes, no network, no start/);
  assert.match(dry.stdout, /source_sha256=[a-f0-9]{64}/);
  assert.match(dry.stdout, /unit_sha256=[a-f0-9]{64}/);
  for (const mode of ['--install', '--uninstall']) {
    const rejected = spawnSync('bash', [installer, mode], { encoding: 'utf8' });
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /HOLD_OWNER_OR_FREE_ENTITLEMENT_UNVERIFIED/);
  }
  assert.equal(spawnSync('bash', ['-n', installer]).status, 0);
});
