import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync, mkdtempSync, rmSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

export const origin = 'https://holistichouse.vercel.app';
export const routes = ['/en/my-coach', '/ru/my-coach', '/es/my-coach'];
// Match the anonymous browser-navigation branch of the public HTML pilot.
const publicHtmlAccept = 'text/html';
const allowed = new Set(['cache-control', 'x-vercel-cache', 'content-encoding', 'content-type', 'content-length', 'vary', 'age', 'location', 'x-vercel-id', 'x-nextjs-cache', 'x-hh-public-html']);
export function safeHeaders(raw) {
  const blocks = raw.trim().split(/\r?\n\r?\n/).filter(x => /^HTTP\//i.test(x));
  return blocks.map(block => {
    const [status, ...lines] = block.split(/\r?\n/);
    const headers = {};
    let setCookiePresent = false;
    for (const line of lines) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const name = line.slice(0, i).toLowerCase();
      if (name === 'set-cookie') setCookiePresent = true;
      if (allowed.has(name)) headers[name] = line.slice(i + 1).trim();
    }
    return { status, headers, setCookiePresent };
  });
}
export function expectedUrl(requested, actual) {
  try {
    const a = new URL(actual), p = requested === '/' ? '/en/my-coach' : requested;
    return a.origin === origin && a.pathname === p && !a.search && !a.hash;
  } catch { return false; }
}
export function metric(report, requested, start) {
  const l = report?.lighthouseResult ?? report;
  if (!expectedUrl(requested, l?.finalDisplayedUrl ?? l?.finalUrl)) throw Error('UNEXPECTED_FINAL_URL');
  const time = Date.parse(l?.fetchTime);
  if (!Number.isFinite(time) || time < start - 60000 || time > Date.now() + 60000) throw Error('STALE_REPORT');
  const m = { performance: l?.categories?.performance?.score, lcp: l?.audits?.['largest-contentful-paint']?.numericValue, fcp: l?.audits?.['first-contentful-paint']?.numericValue, cls: l?.audits?.['cumulative-layout-shift']?.numericValue };
  if (l?.runtimeError || l?.configSettings?.formFactor !== 'mobile' || Object.values(m).some(x => typeof x !== 'number' || !Number.isFinite(x) || x < 0) || m.performance > 1) throw Error('INVALID_MOBILE_REPORT');
  return { ...m, fetchTime: l.fetchTime, finalUrl: l.finalDisplayedUrl ?? l.finalUrl };
}
// Shared bounded HTTP transport: fixed public destinations only, no browser or external API.
// Redirects are validated before a second request; curl never follows them itself.
export function microProbe(run, route) {
  if (!['/', ...routes].includes(route)) throw Error('ROUTE_NOT_ALLOWED');
  const scratch = mkdtempSync(join(tmpdir(), 'hh-micro-curl-'));
  const file = join(scratch, 'headers.txt');
  const request = (path) => {
    const url = origin + path;
    const r = run('curl', ['-q', '-sS', '--noproxy', '*', '--proto', '=https', '--connect-timeout', '4', '--max-time', '12', '--max-filesize', '8388608', '--compressed', '-H', 'Accept: ' + publicHtmlAccept, '-H', 'Accept-Encoding: gzip', '-D', file, '-o', '/dev/null', '-w', '%{json}', url], 13000);
    if (r.error || r.status !== 0) throw Error('CURL_FAILED_' + (Number.isInteger(r.status) ? r.status : 'TIMEOUT'));
    let j;
    try { j = JSON.parse(r.stdout); } catch { throw Error('INVALID_CURL_JSON'); }
    if (j.http_code === 429) throw Error('PUBLIC_HTTP_429');
    if (j.url_effective !== url || j.ssl_verify_result !== 0 || j.num_redirects !== 0 ||
      ![j.time_namelookup, j.time_appconnect, j.time_starttransfer, j.time_total, j.size_download].every(x => Number.isFinite(x) && x >= 0) || j.time_appconnect <= 0 || j.time_starttransfer < j.time_appconnect || j.time_total < j.time_starttransfer)
      throw Error('INVALID_PUBLIC_METRICS');
    const responses = safeHeaders(readFileSync(file, 'utf8'));
    if (!responses.length) throw Error('MISSING_RESPONSE_HEADERS');
    const location = responses.at(-1).headers.location;
    // Never retain arbitrary redirect URLs or their query parameters in evidence.
    for (const response of responses) delete response.headers.location;
    return { j, responses, location };
  };
  try {
    let result = request(route), first = null;
    if (route === '/') {
      if (![301, 302, 303, 307, 308].includes(result.j.http_code) || !['/en/my-coach', origin + '/en/my-coach'].includes(result.location)) throw Error('UNEXPECTED_ROOT_REDIRECT');
      first = result;
      result = request('/en/my-coach');
    }
    const { j, responses } = result;
    if (j.http_code !== 200 || !expectedUrl(route, j.url_effective)) throw Error('INVALID_PUBLIC_RESPONSE');
    return { url: j.url_effective, requestAccept: publicHtmlAccept, http: j.http_code, ttfbMs: j.time_starttransfer * 1000, totalMs: (j.time_total + (first?.j.time_total ?? 0)) * 1000, dnsMs: j.time_namelookup * 1000, tlsReadyMs: j.time_appconnect * 1000, timingScope: 'final-request; totalMs includes validated root redirect', bytes: j.size_download, redirects: first ? 1 : 0, responses: [...(first?.responses ?? []), ...responses] };
  } finally { rmSync(scratch, { recursive: true, force: true }); }
}
// The ordinary scheduled CLI has no PSI entitlement admission. A trusted caller
// must independently verify the free allowance before supplying an admission.
// A receipt's shape alone does not authenticate a provider account or grant access.
export function psiAllowance(admission, now) {
  if (!admission || admission.schema !== 'HH_PSI_FREE_ADMISSION_V1' || admission.freeConfirmed !== true ||
      !Number.isSafeInteger(admission.maxRequests) || admission.maxRequests < 1 || admission.maxRequests > 6) return 0;
  const checked = Date.parse(admission.checkedAt), expiry = Date.parse(admission.expiresAt);
  if (!Number.isFinite(checked) || !Number.isFinite(expiry) || checked > now || now - checked > 900000 ||
      expiry <= now || expiry > checked + 900000) return 0;
  return admission.maxRequests;
}
export function main(out = 'artifacts/hh-public-live-evidence', { httpOnly = false, spawn = spawnSync, psiAdmission = null } = {}) {
  mkdirSync(out, { recursive: true });
  const started = Date.now(), deadline = started + (httpOnly ? 145000 : 390000);
  const evidence = { schema: 'HH_PUBLIC_LIVE_EVIDENCE_V1', startedAt: new Date(started).toISOString(), runId: process.env.GITHUB_RUN_ID ?? null, checkoutSourceSha: process.env.HH_AUDIT_SOURCE_SHA ?? null, servedIdentity: 'REQUIRES_AUTHENTICATED_ALIAS_HISTORY', entries: [] };
  if (httpOnly) Object.assign(evidence, { scope: 'PUBLIC_HTTP_ONLY', source: 'http-only-worker-unverified', browser: 'NOT_REQUESTED', psi: 'NOT_REQUESTED', status: 'IN_PROGRESS', httpRequestsAttempted: 0, maxHttpRequests: 10, rateLimitStopped: false });
  const save = () => {
    const target = join(out, 'summary.json');
    const staging = target + '.tmp';
    writeFileSync(staging, JSON.stringify(evidence, null, 2) + '\n', { mode: 0o600 });
    renameSync(staging, target);
  };
  const run = (cmd, args, ms) => {
    const budget = Math.min(ms, deadline - Date.now());
    if (budget < 1000) return { status: null, error: { code: 'BUDGET_EXHAUSTED' } };
    if (httpOnly) {
      if (cmd !== 'curl' || evidence.httpRequestsAttempted >= evidence.maxHttpRequests) throw Error('PUBLIC_HTTP_BUDGET_EXHAUSTED');
      evidence.httpRequestsAttempted++;
    }
    return spawn(cmd, args, { encoding: 'utf8', timeout: budget, maxBuffer: 1024 * 1024, env: process.env });
  };
  const record = (method, route, pass, fn) => {
    const entry = { method, route, pass, startedAt: new Date().toISOString(), status: 'FAILED' };
    try { Object.assign(entry, fn(), { status: 'MEASURED' }); }
    catch (e) { entry.reason = String(e.message).slice(0, 120); }
    entry.finishedAt = new Date().toISOString(); evidence.entries.push(entry); save();
  };
  const assertOk = (r, reason) => { if (r.error || r.status !== 0) throw Error(r.error?.code ?? reason + '_' + r.status); };
  const tag = (method, route, pass) => `${method}-${route === '/' ? 'root' : route.split('/')[1]}-${pass}`;
  save();
  // Both cloud and micro mode share the same bounded HTTP transport.
  httpObservations: for (const pass of [1, 2]) for (const route of ['/', ...routes]) {
    record('curl', route, pass, () => microProbe(run, route));
    if (httpOnly && evidence.entries.at(-1)?.reason === 'PUBLIC_HTTP_429') {
      evidence.rateLimitStopped = true;
      break httpObservations;
    }
  }
  if (httpOnly) {
    evidence.finishedAt = new Date().toISOString();
    evidence.status = evidence.entries.length === 8 && evidence.entries.every(e => e.status === 'MEASURED') ? 'HTTP_ONLY_MEASURED_PENDING_IDENTITY' : 'HTTP_ONLY_INCOMPLETE_PENDING_IDENTITY';
    save();
    console.log(JSON.stringify({ status: evidence.status, measured: evidence.entries.filter(e => e.status === 'MEASURED').length, requested: evidence.entries.length }));
    return evidence;
  }
  for (const pass of [1, 2]) for (const route of routes) record('lighthouse', route, pass, () => {
    const file = join(out, tag('lh', route, pass) + '.json');
    const r = run('npx', ['--yes', 'lighthouse@12.6.0', origin + route, '--quiet', '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage', '--only-categories=performance', '--max-wait-for-load=40000', '--output=json', '--output-path=' + file], 60000);
    assertOk(r, 'LIGHTHOUSE_FAILED');
    return { ...metric(JSON.parse(readFileSync(file, 'utf8')), route, started), report: file };
  });
  let psiBlocked = false, psiRequests = 0;
  const psiBudget = psiAllowance(psiAdmission, Date.now());
  evidence.psiAdmission = psiBudget ? 'TRUSTED_CALLER_LIMITED' : 'HOLD_FREE_QUOTA_UNVERIFIED';
  for (const pass of [1, 2]) for (const route of routes) record('psi', route, pass, () => {
    if (psiBlocked) throw Error('PSI_QUOTA_OR_ACCESS_BLOCKED');
    if (!psiBudget || !psiAllowance(psiAdmission, Date.now())) throw Error('PSI_FREE_QUOTA_UNVERIFIED');
    if (psiRequests >= psiBudget) throw Error('PSI_ADMITTED_BUDGET_EXHAUSTED');
    psiRequests++;
    const file = join(out, tag('psi', route, pass) + '.json');
    const url = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance&url=' + encodeURIComponent(origin + route);
    const r = run('curl', ['-q', '-sS', '--noproxy', '*', '--proto', '=https', '--connect-timeout', '5', '--max-time', '35', '--max-filesize', '8388608', '-o', file, '-w', '%{http_code}', url], 36000);
    assertOk(r, 'PSI_NETWORK'); const status = Number(r.stdout);
    if ([401, 403, 429].includes(status)) psiBlocked = true;
    if (status !== 200) throw Error('PSI_HTTP_' + status);
    return { ...metric(JSON.parse(readFileSync(file, 'utf8')), route, started), report: file };
  });
  evidence.finishedAt = new Date().toISOString();
  evidence.status = evidence.entries.every(e => e.status === 'MEASURED') ? 'MEASURED_PENDING_IDENTITY' : 'INCOMPLETE_PENDING_IDENTITY';
  save(); console.log(JSON.stringify({ status: evidence.status, measured: evidence.entries.filter(e => e.status === 'MEASURED').length, requested: evidence.entries.length }));
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, '\n## Public LIVE performance evidence (not release acceptance)\n' + evidence.status + '\n\nSee hh-public-live-evidence artifact. Verify canonical served SHA before/after independently.\n');
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const outputs = args.filter(x => x !== '--http-only');
  if (outputs.length > 1 || outputs.some(x => x.startsWith('-')) || args.filter(x => x === '--http-only').length > 1) {
    console.error('Usage: ci-public-live-evidence.mjs [output-directory] [--http-only]');
    process.exitCode = 2;
  } else {
    const result = main(outputs[0], { httpOnly: args.includes('--http-only') });
    if (result?.status === 'HTTP_ONLY_INCOMPLETE_PENDING_IDENTITY') process.exitCode = 1;
  }
}
