'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const workflow = readFileSync('.github/workflows/hh-nightly-public-crawl.yml', 'utf8');

const [header, jobs] = workflow.split('\njobs:\n');
const [seo, designAndValidation] = jobs.split('  design-bible-public:');
const [design, validation] = designAndValidation.split('  validate-design-schedule:');
const daySets = cron => cron.split(' ').at(-1).split(',').map(Number);
const seoCron = '15 7 * * 1,4';
const full = '7 5 * * 2,5';
const light = '7 5 * * 0,1,3,4,6';
const manual = "github.event_name == 'workflow_dispatch'";
const fullCondition = manual + " || github.event.schedule == '" + full + "'";
const step = name => {
  const marker = '      - name: ' + name + '\n';
  const chunks = design.split(marker);
  assert.equal(chunks.length, 2, name);
  return chunks[1].split('\n      - ')[0];
};

test('optional full crawls and mobile design sweeps run only twice weekly; daily performance cadence remains', () => {
  const crons = [...header.matchAll(/cron: '([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(crons, [seoCron, full, light]);
  assert.equal((header.match(/timezone: 'America\/Toronto'/g) || []).length, 2);
  assert.equal(daySets(seoCron).length, 2);
  assert.equal(daySets(full).length, 2);
  assert.deepEqual([...daySets(full), ...daySets(light)].sort((a,b)=>a-b), [0,1,2,3,4,5,6]);
  assert.ok(!daySets(seoCron).some(day => daySets(full).includes(day)));
  assert.ok(seo.includes(manual + " || github.event.schedule == '" + seoCron + "'"));
  assert.ok(design.includes(fullCondition + " || github.event.schedule == '" + light + "'"));
});
test('the completed one-time workflow push bootstrap cannot wake another full audit', () => {
  assert.doesNotMatch(header, /^  push:/m);
  assert.doesNotMatch(jobs, /github\.event_name == 'push'/);
  assert.match(header, /^  workflow_dispatch:/m);
  assert.match(header, /^  pull_request:/m);
});
test('heavy design installation, capture, handoff, summary and screenshots are all scoped together', () => {
  for (const name of [
    'Install isolated Chromium/WebKit for PUBLIC design audit',
    'Read-only QA of approved Holistic Light mobile pages',
    'Create or update one actionable Design QA issue',
    'Summarize design defects without claiming full visual approval',
    'Public-only screenshots and findings (3-day retention)'
  ]) assert.ok(step(name).includes(fullCondition), name);
  assert.ok(step('Create or update one actionable Design QA issue').includes("steps.source.outcome == 'success'"));
  assert.ok(design.includes('issues: write'));
  assert.ok(design.includes('scripts/holistic-light-design-qa.mjs'));
  assert.ok(design.includes('scripts/holistic-light-qa-handoff.mjs'));
  assert.ok(design.includes("if(outcome.criticalCases>0)core.setFailed("));
  assert.ok(design.includes('hh-design-bible-daily-'));
});
test('daily public performance evidence does not depend on the heavy design lane or its result', () => {
  for (const name of [
    'Checkout trusted control-plane public measurement script',
    'Measure real public LIVE routes (cloud only; not a release gate)',
    'Upload public LIVE measurement evidence'
  ]) {
    const s = step(name);
    assert.ok(s.includes('if: always()'), name);
    assert.ok(!s.includes(fullCondition), name);
    assert.ok(!s.includes('steps.design_capture'), name);
  }
  assert.ok(design.includes('node .hh-live-control/scripts/ci-public-live-evidence.mjs'));
  assert.ok(design.includes('hh-public-live-evidence-'));
  assert.ok(seo.includes('node scripts/verify-live-sitemap.mjs'));
  assert.ok(seo.includes('node scripts/verify-public-assets.mjs'));
  assert.ok(seo.includes('if: success()'));
});
test('existing PR gate verifies both the cadence and measurement contracts without running live browsers', () => {
  assert.ok(header.includes("'tests/ci-design-qa-push-bootstrap.test.cjs'"));
  assert.ok(validation.includes("github.event_name == 'pull_request'"));
  assert.ok(validation.includes('actionlint_1.7.12'));
  assert.ok(validation.includes('node --test tests/ci-public-live-evidence.test.mjs tests/ci-design-qa-push-bootstrap.test.cjs'));
  assert.ok(!validation.includes('playwright install'));
  assert.ok(workflow.includes('persist-credentials: false'));
});
