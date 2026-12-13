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
const fullCondition = "github.event_name == 'workflow_dispatch' && inputs.task == 'public_audit' && vars.HH_PUBLIC_AUDIT_MODE == 'FULL_APPROVED' && inputs.confirm_public_audit_budget == true";
const dailyCondition = "github.event_name == 'workflow_dispatch' || github.event.schedule == '7 5 * * 2,5' || github.event.schedule == '7 5 * * 0,1,3,4,6'";
const step = name => {
  const marker = '      - name: ' + name + '\n';
  const chunks = design.split(marker);
  assert.equal(chunks.length, 2, name);
  return chunks[1].split('\n      - ')[0];
};

test('original cadence is retained but full production audits require explicit manual admission', () => {
  const crons = [...header.matchAll(/cron: '([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(crons, [seoCron, full, light]);
  assert.equal((header.match(/timezone: 'America\/Toronto'/g) || []).length, 2);
  assert.equal(daySets(seoCron).length, 2);
  assert.equal(daySets(full).length, 2);
  assert.deepEqual([...daySets(full), ...daySets(light)].sort((a,b)=>a-b), [0,1,2,3,4,5,6]);
  assert.ok(!daySets(seoCron).some(day => daySets(full).includes(day)));
  assert.ok(seo.includes(fullCondition));
  assert.ok(!seo.includes("github.event.schedule == '" + seoCron + "'"));
  assert.ok(design.includes(dailyCondition));
  assert.ok(seo.includes('github.run_attempt == 1'));
  assert.ok(design.includes('github.run_attempt == 1'));
  assert.match(header,/confirm_public_audit_budget:\s+description:[^\n]+\s+type: boolean\s+default: false/);
  assert.ok(design.includes("vars.HH_PUBLIC_AUDIT_MODE == 'HTTP_ONLY'"));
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
  assert.ok(design.includes('node .hh-live-control/scripts/ci-public-live-evidence.mjs --http-only'));
  assert.ok(design.includes('hh-public-live-evidence-'));
  assert.ok(seo.includes('node scripts/verify-live-sitemap.mjs'));
  assert.ok(seo.includes('node scripts/verify-public-assets.mjs'));
  assert.ok(seo.includes("success() && !(github.event_name == 'workflow_dispatch' && inputs.task == 'express_transcribe')"));
});
test('existing PR gate verifies both the cadence and measurement contracts without running live browsers', () => {
  assert.ok(header.includes("'tests/ci-design-qa-push-bootstrap.test.cjs'"));
  assert.ok(validation.includes("github.event_name == 'pull_request'"));
  assert.ok(validation.includes('actionlint_1.7.12'));
  assert.ok(validation.includes('node --test tests/ci-public-live-evidence.test.mjs tests/ci-design-qa-push-bootstrap.test.cjs'));
  assert.ok(!validation.includes('playwright install'));
  assert.ok(workflow.includes('persist-credentials: false'));
});


test('synthetic speech lane is explicit, manually free-attested and isolated from all scheduled audits',()=>{
 const bounded=seo.slice(seo.indexOf('      - name: Execute one bounded synthetic Express Transcribe smoke'),seo.indexOf('      - name: Verify full sitemap'))
 assert.match(header,/confirm_free_project:\s+description:[^\n]+\s+type: boolean\s+default: false/)
 for(const marker of ["github.event_name == 'workflow_dispatch' && inputs.task == 'express_transcribe'","inputs.confirm_free_project == true","github.ref == 'refs/heads/codex/bootstrap-books'","github.run_attempt == 1","timeout-minutes: 4","secrets.HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY"])assert.ok(bounded.includes(marker),marker)
 assert.equal((workflow.match(/secrets\.HH_GEMINI_TRANSCRIBE_BENCHMARK_KEY/g)||[]).length,1)
 assert.ok(design.includes("&& !(github.event_name == 'workflow_dispatch' && inputs.task == 'express_transcribe')"))
 assert.match(seo,/ref: cf21f549df40646c35397f5527ce54cbe91a7bb5/)
})
test('Express synthetic smoke scores words, bounds calls and stops on failure',async()=>{
 const {FIXTURES,score,makeWav,runSmoke,summary}=await import('../scripts/ci-express-transcribe-smoke.mjs')
 assert.equal(FIXTURES.length,9)
 assert.deepEqual([...new Set(FIXTURES.map(f=>f.locale))],['ru','en','es'])
 assert.deepEqual(score('Нет, не хочу','Нет, хочу'),{referenceWords:3,errors:1,exact:false})
 assert.equal(score('Да!','да').exact,true)
 const audio=makeWav(Buffer.alloc(3200));assert.equal(audio.length,3244);assert.equal(audio.readUInt32LE(24),16000);assert.equal(audio.readUInt32LE(40),3200)
 let i=0,live=0
 const good=await runSmoke({synthesize:()=>Buffer.alloc(3200),batch:async()=>FIXTURES[i++].reference,live:async()=>{live++;return FIXTURES[0].reference},clock:()=>0})
 assert.deepEqual([good.attempted,good.recognized,good.partial,live],[10,10,false,1])
 assert.match(summary(good),/gemini-3.5-transcribe es: 3 clips/)
 i=0;live=0
 const bad=await runSmoke({synthesize:()=>Buffer.alloc(3200),batch:async()=>{if(++i===2)throw Error('HTTP_429');return FIXTURES[0].reference},live:async()=>{live++;throw Error('must not call')}})
 assert.deepEqual([bad.attempted,bad.stopped,bad.partial,live],[2,'HTTP_429',true,0])
 const blank=await runSmoke({synthesize:()=>Buffer.alloc(3200),batch:async()=>'',live:async()=>{throw Error('must not call')}})
 assert.deepEqual([blank.attempted,blank.stopped],[1,'EMPTY_TRANSCRIPT'])
 const redacted=await runSmoke({synthesize:()=>Buffer.alloc(3200),batch:async()=>{throw Error('raw secret fixture')},live:async()=>{throw Error('must not call')}})
 assert.equal(redacted.stopped,'PROVIDER_OR_LOCAL_ERROR');assert.ok(!summary(redacted).includes('raw secret fixture'))
})
