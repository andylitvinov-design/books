import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// Only existing test files actually executed by the corresponding cheap job.
// No runtime, helper, workflow, lockfile, deleted/renamed or new test qualifies.
export const sourceOnlyTests = Object.freeze({
  ia: Object.freeze([
    'tests/ia-v2-loopback-proxy.test.mjs',
    'tests/ia-public-navigation-diagnostics.test.mjs',
  ]),
  perf: Object.freeze([
    'tests/home-css-isolation.test.mjs',
    'tests/home-mobile-compare.test.mjs',
    'tests/holistic-house-image-quota.test.mjs',
    'tests/hh-public-html-metrics.test.mjs',
    'tests/holistic-house-speed-and-cta.test.mjs',
    'tests/holistic-house-home-streaming.test.mjs',
    'tests/home-carousel-first-screen-cta.test.mjs',
    'tests/home-rsc-on-demand.test.mjs',
    'tests/public-consultation-cta-design.test.mjs',
    'tests/personal-testimonials.test.mjs',
    'tests/public-html-snapshot.test.mjs',
    'tests/public-html-snapshot-encoding.test.mjs',
    'tests/public-home-css-delivery.test.mjs',
    'tests/public-coach-directory-media.test.mjs',
  ]),
});

export function sourceOnlyDiff(workflow, raw) {
  if (!Object.hasOwn(sourceOnlyTests, workflow) || typeof raw !== 'string') return false;
  const fields = raw.split('\0');
  if (fields.pop() !== '' || !fields.length || fields.length % 2) return false;
  const seen = new Set();
  for (let i=0; i<fields.length; i+=2) {
    const path=fields[i+1];
    if (fields[i] !== 'M' || !sourceOnlyTests[workflow].includes(path) || seen.has(path)) return false;
    seen.add(path);
  }
  return true;
}

export function sourceOnlyCheckout(workflow, env=process.env, exec=execFileSync) {
  const sha = /^[a-f0-9]{40}$/;
  if (env.GITHUB_EVENT_NAME !== 'pull_request' ||
      env.GITHUB_BASE_REF !== 'codex/public-book-library' ||
      ![env.GITHUB_SHA,env.HH_SOURCE_HEAD,env.HH_SOURCE_BASE].every(x=>sha.test(x||''))) return false;
  const git=(...args)=>exec('git',args,{encoding:'utf8',maxBuffer:4*1024*1024});
  try {
    if (git('rev-parse','HEAD').trim() !== env.GITHUB_SHA ||
        git('rev-parse','HEAD^1').trim() !== env.HH_SOURCE_BASE ||
        git('rev-parse','HEAD^2').trim() !== env.HH_SOURCE_HEAD) return false;
    return sourceOnlyDiff(workflow,git('diff','--no-renames','--name-status','-z','HEAD^1','HEAD'));
  } catch { return false; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const fast=sourceOnlyCheckout(process.argv[2]);
  appendFileSync(process.env.GITHUB_OUTPUT,'source_only='+fast+'\n');
  console.log('Exact specialist test-only scope: '+fast);
}
