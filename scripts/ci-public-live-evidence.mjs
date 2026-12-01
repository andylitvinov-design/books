import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, appendFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';

export const origin = 'https://holistichouse.vercel.app';
export const routes = ['/en/my-coach', '/ru/my-coach', '/es/my-coach'];
const allowed = new Set(['cache-control', 'x-vercel-cache', 'content-encoding', 'content-type', 'content-length', 'vary', 'age', 'location', 'x-vercel-id', 'x-nextjs-cache']);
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
export function main(out = 'artifacts/hh-public-live-evidence') {
  mkdirSync(out, { recursive: true });
  const started = Date.now(), deadline = started + 390000;
  const evidence = { schema: 'HH_PUBLIC_LIVE_EVIDENCE_V1', startedAt: new Date(started).toISOString(), runId: process.env.GITHUB_RUN_ID ?? null, checkoutSourceSha: process.env.HH_AUDIT_SOURCE_SHA ?? null, servedIdentity: 'REQUIRES_AUTHENTICATED_ALIAS_HISTORY', entries: [] };
  const save = () => writeFileSync(join(out, 'summary.json'), JSON.stringify(evidence, null, 2) + '\n');
  const run = (cmd, args, ms) => {
    const budget = Math.min(ms, deadline - Date.now());
    if (budget < 1000) return { status: null, error: { code: 'BUDGET_EXHAUSTED' } };
    return spawnSync(cmd, args, { encoding: 'utf8', timeout: budget, maxBuffer: 1024 * 1024, env: process.env });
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
  for (const pass of [1, 2]) for (const route of ['/', ...routes]) record('curl', route, pass, () => {
    const scratch = mkdtempSync(join(tmpdir(), 'hh-public-curl-')), tmp = join(scratch, 'headers.txt');
    try {
      const r = run('curl', ['-sS', '-L', '--max-redirs', '3', '--proto', '=https', '--proto-redir', '=https', '--max-time', '15', '--compressed', '-H', 'Accept-Encoding: gzip', '-D', tmp, '-o', '/dev/null', '-w', '%{json}', origin + route], 16000);
      assertOk(r, 'CURL_FAILED'); const j = JSON.parse(r.stdout);
      if (j.http_code !== 200 || !expectedUrl(route, j.url_effective) || !Number.isFinite(j.time_starttransfer)) throw Error('INVALID_PUBLIC_RESPONSE');
      return { url: j.url_effective, http: j.http_code, ttfbMs: j.time_starttransfer * 1000, totalMs: j.time_total * 1000, bytes: j.size_download, redirects: j.num_redirects, responses: safeHeaders(readFileSync(tmp, 'utf8')) };
    } finally { /* Raw response headers never enter the artifact directory. */ rmSync(scratch, { recursive: true, force: true }); }
  });
  for (const pass of [1, 2]) for (const route of routes) record('lighthouse', route, pass, () => {
    const file = join(out, tag('lh', route, pass) + '.json');
    const r = run('npx', ['--yes', 'lighthouse@12.6.0', origin + route, '--quiet', '--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage', '--only-categories=performance', '--max-wait-for-load=40000', '--output=json', '--output-path=' + file], 60000);
    assertOk(r, 'LIGHTHOUSE_FAILED');
    return { ...metric(JSON.parse(readFileSync(file, 'utf8')), route, started), report: file };
  });
  let psiBlocked = false;
  for (const pass of [1, 2]) for (const route of routes) record('psi', route, pass, () => {
    if (psiBlocked) throw Error('PSI_QUOTA_OR_ACCESS_BLOCKED');
    const file = join(out, tag('psi', route, pass) + '.json');
    const url = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance&url=' + encodeURIComponent(origin + route);
    const r = run('curl', ['-sS', '--proto', '=https', '--max-time', '35', '-o', file, '-w', '%{http_code}', url], 36000);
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
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv[2]);
