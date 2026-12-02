// Read-only production acceptance for public HTML ISR/static generation.
// Run: node scripts/verify-public-html-cache.mjs
// Optional: HH_CACHE_BASE_URL=https://<public-preview>.vercel.app
// No cookies, credentials, cache-busting query strings, or private data.
import { setTimeout as sleep } from 'node:timers/promises';

const base = new URL(process.env.HH_CACHE_BASE_URL || 'https://holistichouse.vercel.app');
if (base.protocol !== 'https:' || base.username || base.password || base.pathname !== '/' || base.search || base.hash) {
  throw new Error('HH_CACHE_BASE_URL must be a bare HTTPS origin');
}
const paths = ['en','ru','es'].flatMap(locale => [
  '/' + locale + '/my-coach',
  '/' + locale + '/my-coach/programs',
  '/' + locale + '/services',
]);
let failed = false;
for (const path of paths) {
  const attempts = [];
  for (let i = 0; i < 4; i++) {
    const started = performance.now();
    const response = await fetch(new URL(path, base), {
      redirect: 'manual',
      headers: { accept: 'text/html', 'user-agent': 'HH-public-cache-acceptance/1.0' },
      signal: AbortSignal.timeout(15000),
    });
    const ttfbMs = Math.round(performance.now() - started);
    const policy = response.headers.get('cache-control') || '';
    const csp = response.headers.get('content-security-policy') || '';
    const scripts = csp.split(';').find(value => /^\s*script-src\s/i.test(value)) || '';
    const vary = response.headers.get('vary') || '';
    const edge = response.headers.get('x-vercel-cache') || '';
    const valid = response.status === 200
      && /^text\/html\b/i.test(response.headers.get('content-type') || '')
      && !/\b(?:private|no-store)\b/i.test(policy)
      && !response.headers.has('set-cookie')
      && !/(?:^|,)\s*(?:cookie|authorization|\*)\s*(?:,|$)/i.test(vary)
      // A shared HTML document cannot carry a per-request script nonce.
      && Boolean(scripts)
      && !/'(?:nonce-[^']+|unsafe-inline|unsafe-eval)'/i.test(scripts);
    await response.arrayBuffer(); // complete the same request before the next probe
    attempts.push({status:response.status, edge, policy, ttfbMs, valid});
    if (i < 3) await sleep(350);
  }
  const pass = attempts.every(a => a.valid) && attempts.slice(1).some(a => a.edge === 'HIT');
  failed ||= !pass;
  console.log(JSON.stringify({path, pass, attempts}));
}
if (failed) {
  console.error('Public HTML ISR acceptance FAILED; do not report rollout complete.');
  process.exitCode = 1;
}
