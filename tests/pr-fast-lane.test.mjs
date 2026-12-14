import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join,matchesGlob as requireGlob } from 'node:path';
import test from 'node:test';

const root = process.cwd();
const workflow = (name) =>
  readFileSync(join(root, '.github', 'workflows', name), 'utf8');

const scoped = [
  'hh-app-browser.yml',
  'hh-app-r1.yml',
  'hh-billing-isolated.yml',
  'hh-interpretation-database.yml',
  'hh-public-services-production.yml',
  'ia-v2.yml',
  'opora-module-ci.yml',
];

test('seven formerly unconditional PR workflows run only on relevant paths', () => {
  for (const filename of scoped) {
    const source = workflow(filename);
    const trigger = source.split(/^permissions:/m)[0];
    const start = trigger.indexOf('  pull_request:');
    assert.notEqual(start, -1, filename + ' lost PR trigger');
    const remainder = trigger.slice(start + '  pull_request:'.length);
    const block = remainder.split(/^  [a-z_]+:/m)[0];
    assert.match(block, /^    branches:/m, filename + ' lost target branch');
    assert.match(block, /codex\/public-book-library/, filename + ' points to wrong base');
    assert.match(block, /^    paths:/m, filename + ' will run for every PR again');
    assert.match(block, /^      - /m, filename + ' has no scoped path patterns');
  }
});

test('OPORA My Courses test-only routing is exact; App R1 still verifies the full app suite', () => {
  const opora = workflow('opora-module-ci.yml');
  const app = workflow('hh-app-r1.yml');
  const pathsOf = src => {
    const block = src.match(/^  pull_request:\s*\n([\s\S]*?)(?=^permissions:|^concurrency:|^jobs:)/m);
    assert.ok(block, 'production-targeted PR trigger required');
    return [...block[1].matchAll(/^      - '([^']+)'$/gm)].map(x => x[1]);
  };
  const oporaPaths = pathsOf(opora), appPaths = pathsOf(app);
  const covers = (paths, filename) => paths.some(pattern => requireGlob(filename, pattern));
  for (const filename of ['tests/my-course-moment-trends.test.mjs', 'tests/my-course-programs.test.mjs']) {
    assert.ok(oporaPaths.includes(filename), 'OPORA must run its directly invoked test ' + filename);
    assert.equal(covers(oporaPaths, filename), true);
  }
  assert.ok(!oporaPaths.includes('tests/my-course*.mjs'), 'unrelated My Courses test-only edits must not launch full OPORA browser matrix');
  assert.equal(covers(oporaPaths, 'tests/my-course.test.mjs'), false);
  assert.equal(covers(appPaths, 'tests/my-course.test.mjs'), true, 'full App R1 suite still runs this test');
  assert.ok(app.includes('node --conditions=react-server --test tests/historical-interpretation-coverage.test.mjs'), 'focused historical contract remains');
  for (const source of ['components/my-course-progress.jsx', 'lib/course/course-recommendations.js', 'tests/opora-as56-experience-first.test.mjs']) {
    assert.equal(covers(oporaPaths, source), true, 'OPORA source/safety test must remain covered: ' + source);
  }
  const moduleTests = opora.split(/^  module-routing:\s*$/m)[1]?.split(/^  as56-mobile-browser:\s*$/m)[0];
  assert.ok(moduleTests, 'OPORA unit suite must be retained');
  const executed = [...moduleTests.matchAll(/tests\/[a-z0-9.-]+\.test\.mjs/g)].map(x => x[0]);
  assert.equal(executed.length, new Set(executed).size, 'run each distinct OPORA source test once per unit job');
  assert.ok(executed.length >= 47, 'retain all 47 proven OPORA cases as the suite grows');
  for (const crucial of ['tests/opora-day-one-interactive.test.mjs', 'tests/opora-as57-calm-morning.test.mjs', 'tests/course-compact-owner-ui.test.mjs']) {
    assert.ok(executed.includes(crucial), 'missing original real consent or mobile regression: ' + crucial);
  }
  assert.match(opora, /types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/);
  assert.ok(opora.includes("fromJSON(github.event_name == 'pull_request'"), 'OPORA browser matrix must route by event');
  assert.ok(opora.includes("'[\"chromium\"]'"), 'Ready PR runs one isolated Chromium');
  assert.ok(opora.includes("'[\"chromium\",\"webkit\"]'"), 'manual and feature-push still cover WebKit');
  assert.ok(opora.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"), 'manual jobs cannot be cancelled by unrelated PRs');
  assert.doesNotMatch(opora, /continue-on-error:\s*true/);
});

test('OPORA course test ownership excludes unrelated course and CI contracts', () => {
  const opora = workflow('opora-module-ci.yml');
  const app = workflow('hh-app-r1.yml');
  const paths = source => {
    const pr = source.match(/^  pull_request:\s*\n([\s\S]*?)(?=^  workflow_dispatch:|^permissions:)/m)?.[1];
    assert.ok(pr, 'production PR trigger required');
    return [...pr.matchAll(/^      - ['"]([^'"]+)['"]$/gm)].map(match => match[1]);
  };
  const oporaPaths = paths(opora), appPaths = paths(app);
  const oporaJob = opora.split(/^  module-routing:\s*$/m)[1]?.split(/^  as56-mobile-browser:\s*$/m)[0];
  assert.ok(oporaJob, 'owned OPORA unit job is required');
  const actual = [...new Set([...oporaJob.matchAll(/\btests\/course-[\w.-]+\.mjs/g)].map(m => m[0]))].sort();
  assert.deepEqual(actual, ['tests/course-baseline-explainer.test.mjs', 'tests/course-compact-owner-ui.test.mjs', 'tests/course-entry-selector.test.mjs', 'tests/course-test-sequence.test.mjs']);
  for (const file of actual) assert.ok(oporaPaths.some(p => requireGlob(file,p)), file + ' must trigger OPORA');
  assert.equal(oporaPaths.some(p => requireGlob('tests/course-slide-recorder.test.mjs',p)), false);
  assert.equal(appPaths.some(p => requireGlob('tests/pr-fast-lane.test.mjs',p)), false);
  assert.ok(oporaPaths.includes('.github/workflows/opora-module-ci.yml'));
  for (const file of ['components/opora-player.tsx', 'lib/opora/consent.ts', 'package-lock.json']) {
    assert.ok(oporaPaths.some(p => requireGlob(file,p)), file + ' must retain OPORA acceptance');
  }
  assert.match(opora, /^  workflow_dispatch:/m, 'manual full acceptance remains available');
  assert.ok(opora.includes('node scripts/verify-opora-as56-browser.mjs'));
});

test('OPORA test-only edits do not start the unrelated App R1 suite', () => {
  const paths = name => {
    const pr = workflow(name).match(/^  pull_request:\s*\n([\s\S]*?)(?=^  workflow_dispatch:|^permissions:)/m)?.[1];
    assert.ok(pr, name + ' PR trigger required');
    return [...pr.matchAll(/^      - ['"]([^'"]+)['"]$/gm)].map(m => m[1]);
  };
  const app = paths('hh-app-r1.yml'), opora = paths('opora-module-ci.yml');
  const covers = (patterns, file) => patterns.some(pattern => requireGlob(file, pattern));
  for (const file of ['tests/opora-support-second-screen.test.mjs', 'tests/opora-as56-experience-first.test.mjs']) {
    assert.equal(covers(opora, file), true, file + ' must run OPORA acceptance');
    assert.equal(covers(app, file), false, file + ' must not run unrelated App R1');
  }
  for (const file of ['components/app/example.tsx', 'components/my-course-player.tsx', 'tests/course-immersive-start-ui.test.mjs', 'package-lock.json']) {
    assert.equal(covers(app, file), true, file + ' must retain App R1');
  }
  assert.ok(workflow('hh-app-r1.yml').includes('node --test tests/course-immersive-start-ui.test.mjs'));
});


test('public-service browser CI verifies real pinned engines without an apt cold-start', () => {
  const src = workflow('hh-public-services-production.yml');
  assert.match(src, /^    container:\n      image: mcr\.microsoft\.com\/playwright:v1\.63\.0-noble$/m);
  assert.match(src, /^    defaults:\n      run:\n        shell: bash$/m);
  assert.match(src, /npm install --prefix \/tmp\/hh-public-services-tools .*playwright@1\.63\.0/);
  assert.match(src, /for \(const \[name, engine\] of engines\) \{/);
  assert.match(src, /await engine\.launch\(\{ headless: true, timeout: 15000 \}\)/);
  assert.doesNotMatch(src, /playwright install --with-deps/);
  assert.match(src, /^    timeout-minutes: 23$/m);
  assert.match(src, /Production build and public browser acceptance/);
  assert.match(src, /verify-public-services-production\.mjs/);
});

test('single required check co-locates Core proof and real specialist; failed Core stays red', () => {
  const source=workflow('hh-pr-core-release.yml');
  assert.match(source,/^  pull_request:/m);
  assert.match(source,/^  merge_group:/m);
  assert.match(source,/^  hh-merge-check:/m);
  assert.doesNotMatch(source,/^  hh-specialist:|^  release-ready:|^  hh-core-verified:|^  hh-specialists-verified:/m);
  const gate=source.match(/^  hh-merge-check:\s*\n([\s\S]*?)(?=^  [a-z][a-z0-9-]*:\s*$)/m)?.[1];
  assert.ok(gate,'required check must contain genuine trusted specialist implementation');
  assert.match(gate,/^    name: hh-merge-check$/m);
  assert.match(gate,/^    needs: \[scope\]$/m);
  assert.match(gate,/^    if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false\) \}\}$/m);
  assert.doesNotMatch(gate,/^    if: .*needs\.scope\.result == 'success'/m,
    'failed Core must not SKIP a required job: GitHub treats a skipped gate as green');
  const first=gate.indexOf('- name: Fail closed if mandatory Core failed');
  const specialist=gate.indexOf('- name: Verify ready exact PR HEAD');
  const proof=gate.indexOf('- name: Confirm one-runner Core and independent specialist release evidence');
  assert.ok(first>=0 && specialist>first && proof>specialist,'Core proof precedes real specialist; final green follows it');
  assert.match(gate,/\[\[ "\$EVENT_NAME" == pull_request && "\$PR_DRAFT" != true && "\$SCOPE_RESULT" == success \]\]/);
  assert.match(gate,/gh api "repos\/\$GITHUB_REPOSITORY\/pulls\/\$HH_PR_NUMBER"/);
  assert.match(gate,/git show "\$HH_TRUSTED_BASE_SHA:scripts\/ci-quick-route\.mjs"/);
  assert.match(gate,/steps\.specialist_route\.outputs\.route == 'FULL'/);
  assert.match(gate,/steps\.specialist_route\.outputs\.route == 'DOCK'/);
  assert.match(gate,/git show "\$HH_TRUSTED_BASE_SHA:scripts\/ci-specialist-aggregate\.mjs"/);
  assert.match(gate,/Unified Core gate passed/);
  assert.match(source,/run: npm run build/);
  assert.match(source,/git diff --no-renames --name-only -z/);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('CORE merge gate may await slow mandatory WebKit without an early ubuntu-slim termination', () => {
  const source=workflow('hh-pr-core-release.yml');
  const gate=source.match(/^  hh-merge-check:\s*\n([\s\S]*?)(?=^  [a-z][a-z0-9-]*:\s*$)/m)?.[1];
  assert.ok(gate, 'the real protected merge gate must exist');
  const runner=gate.match(/^    runs-on: ([^\n]+)$/m)?.[1] ?? '';
  const budget=gate.match(/^    timeout-minutes: ([^\n]+)$/m)?.[1] ?? '';
  for (const line of [runner,budget]) {
    assert.match(line, /needs\.scope\.outputs\.route == 'ASSETS'/);
    assert.match(line, /needs\.scope\.outputs\.route == 'TEXT'/);
    assert.doesNotMatch(line, /needs\.scope\.outputs\.route == 'CORE'/,
      'CORE must never inherit a 12-minute timeout or the 15-minute ubuntu-slim hard limit');
  }
  assert.match(runner,/ubuntu-slim.*ubuntu-24\.04/);
  assert.match(budget,/&& 12 \|\| 45/,
    'ASSETS/TEXT retain short budget, while CORE/DOCK/FULL keep 45 minutes');
  assert.match(gate,/^    needs: \[scope\]$/m);
  assert.match(gate,/Fail closed if mandatory Core failed/);
  assert.match(gate,/git show "\$HH_TRUSTED_BASE_SHA:scripts\/ci-specialist-aggregate\.mjs"/);
  assert.doesNotMatch(gate,/continue-on-error:\s*true|timeout-minutes:\s*0/);
});

test('PR automation policy and agent entry point require specialist safety gates', () => {
  const docs = readFileSync(join(root, 'docs', 'operations', 'CI_RELEASE_POLICY.md'), 'utf8');
  const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');
  assert.match(docs, /both require \*\*only `hh-merge-check`\*\*/);
  assert.match(docs, /SUCCESS on the exact PR HEAD/);
  assert.match(docs, /Applicable specialist CI workflows must execute and succeed/);
  assert.match(docs, /when strict required checks are enabled, a production advance requires updating the PR branch/);
  assert.doesNotMatch(docs, /GitHub uses loose required-status checks/);
  assert.match(docs, /FAST presentation-only/);
  for (const requiredSafetyGate of ['RLS', 'auth', 'privacy', 'payment']) {
    assert.match(docs, new RegExp(requiredSafetyGate, 'i'));
  }
  assert.match(agents, /CI_RELEASE_POLICY\.md/);
});

// Exercise only the classifier shell block in a disposable synthetic Git repository.
// Never execute workflow jobs, package scripts, application modules or providers.
import { existsSync, mkdtempSync, mkdirSync, writeFileSync, renameSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { verifiedCheckoutBase, checkoutChangedRows } from '../scripts/ci-specialist-aggregate.mjs';

const directDependencies = {
  "hh-app-browser.yml": ["scripts/helpers/isolated-browser-diagnostics.mjs", "scripts/verify-account-status-filters.mjs", "scripts/verify-asrs6-pdf.mjs", "scripts/verify-asrs6.mjs", "scripts/verify-bach-personal-report-browser.mjs", "scripts/verify-mhc-sf.mjs", "scripts/verify-personality-types.mjs"],
  "hh-app-r1.yml": ["scripts/verify-eight-v2-registry-proposal.mjs", "tests/author-score-clusters.test.mjs", "tests/cabinet-today.test.mjs", "tests/canonical-pdf.test.mjs", "tests/checkin-course-result-integrity.test.mjs", "tests/checkin-scoring-analysis-quality.test.mjs", "tests/consultation-draft-preview.test.mjs", "tests/consultation-report-language.test.mjs", "tests/course-banner/browser.mjs", "tests/distance-homeopathy-report.test.mjs", "tests/free-course-banner.test.mjs", "tests/full-assessment-library-quality.test.mjs", "tests/hh-original-review-ledger.test.mjs", "tests/historical-interpretation-coverage.test.mjs", "tests/personal-analysis-cabinet.test.mjs", "tests/professional-test-expansion-2026.test.mjs", "tests/psi-monitoring.test.mjs", "tests/psychometric-validity-directory.test.mjs", "tests/public-test-match-paging.test.mjs", "tests/session-publication-review.test.mjs"],
  "hh-billing-isolated.yml": ["tests/talisman-google-checkout.test.mjs"],
  "library-public-feed.yml": ["scripts/verify-ideas-mobile-browser.mjs"],
  "hh-public-services-production.yml": ["components/academy-course-video-playlist.tsx", "lib/practitioners/taoist-talisman-cart.js", "scripts/fixtures/holistic-support-directory.mjs", "scripts/measure-hh-public-ttfb.mjs", "scripts/verify-alchemy-one-screen.mjs", "scripts/verify-business-quiz-mobile.mjs", "scripts/verify-contact-channel-chooser-browser.mjs", "scripts/verify-direction-focus-mobile.mjs", "scripts/verify-home-consultation-first-screen.mjs", "scripts/verify-reiki-mobile-order-browser.mjs", "scripts/verify-service-cart-browser.mjs", "scripts/verify-storefront-shop-browser.mjs", "scripts/verify-talisman-google-checkout-browser.mjs", "tests/goal-support-offers.test.mjs", "tests/practitioner-homeopathy-canonical-route.test.mjs", "tests/practitioner-remote-energy-support.test.mjs", "tests/service-alchemy-one-screen-story.test.mjs", "tests/talisman-google-checkout.test.mjs", "tests/temple-insights-compact-cta.test.mjs", "tests/temple-support-hub.test.mjs"],
  'ia-v2.yml': [
    'scripts/verify-ia-v2.mjs',
    'scripts/ia-v2-loopback-proxy.mjs',
    'scripts/ia-public-navigation-diagnostics.mjs',
    'lib/clients/**',
    'lib/prescriptions/**',
    'lib/site-navigation-model.js',
  ],
  'hh-interpretation-database.yml': [
    'tests/helpers/interpretation-db-isolation.mjs',
    'tests/helpers/trauma-context-fixtures.mjs',
    'tests/helpers/legacy-source-fingerprint.mjs',
    'tests/helpers/historical-interpretation-coverage.mjs',
    'scripts/compact-interpretation-sql.mjs',
    'docs/assessments/interpretation-registry-readback.sql',
  ],
};

test('specialist PR filters retain proven direct harness dependencies', () => {
  for (const [filename, dependencies] of Object.entries(directDependencies)) {
    const source = workflow(filename);
    const pr = source.split('  pull_request:')[1].split(/^  [a-z_]+:|^permissions:/m)[0];
    const patterns = [...pr.matchAll(/^      - '([^']+)'$/gm)].map((match) => match[1]);
    for (const dependency of dependencies) {
      assert.ok(patterns.includes(dependency), `${filename} misses ${dependency}`);
    }
  }
});

test('Video Studio-only changes run Mandala real-media QA, not unrelated Public Services E2E',()=>{
  const fromWorkflow=name=>{
    const source=workflow(name);
    const pr=source.split('  pull_request:')[1]?.split(/^  [a-z_]+:|^permissions:/m)[0]??'';
    return [...pr.matchAll(/^      - '([^']+)'$/gm)].map(x=>x[1]);
  };
  const covers=(patterns,file)=>{
    let yes=false;
    for(const p of patterns){
      const neg=p.startsWith('!');
      const m=neg?p.slice(1):p;
      if(requireGlob(file,m))yes=!neg;
    }
    return yes;
  };
  // Use the same Node core matcher as the protected specialist aggregator;
  // don't fake coverage by comparing only literal prefixes.
  const service=fromWorkflow('hh-public-services-production.yml');
  const mandala=fromWorkflow('holistic-support-mandala.yml');
  for(const file of [
    'components/mandala-cinematic-director.tsx',
    'components/mandala-cinematic-director.module.css',
    'scripts/verify-holistic-mandala-browser.mjs',
    'components/mandala-free-video-studio.tsx',
    'components/mandala-video-mobile.module.css',
    'components/mandala-stories-characters.tsx',
    'components/mandala-stories-characters.module.css',
    'components/mandala-first-video-start.tsx',
    'components/mandala-first-video-start.module.css',
    'app/api/holistic-support/first-video-prompt/route.js',
    'tests/first-video-director.test.mjs',
    'tests/mandala-stories-characters.test.mjs',
  ]){
    assert.equal(covers(service,file),false,file+' should not run unrelated Alchemy/storefront');
    assert.equal(covers(mandala,file),true,file+' must still run real video/browser checks');
  }
  // Public voice API is owned by Mandala real media/provider E2E; other
  // public-service paths retain their normal independent checks.
  const voiceRoute='app/api/holistic-support/voice/route.js';
  assert.equal(covers(service,voiceRoute),false,'voice-only API not Public Services');
  assert.equal(covers(mandala,voiceRoute),true,'voice-only API requires Mandala real WAV/MP4 tests');
  for(const file of [
    'components/mandala-meditation-client.tsx',
    'components/holistic-support-mobile.tsx',
    'scripts/verify-holistic-master-browser.mjs',
    'scripts/verify-holistic-support-recommendations-mobile.mjs',
    'app/en/holistic-support/mandala/page.tsx',
    'tests/practitioner-remote-energy-support.test.mjs',
    'app/api/holistic-support/checkout/route.js',
  ])assert.equal(covers(service,file),true,file+' still covered for public service changes');
});

const classifierCases = [
  ['workflow-to-doc rename', '.github/workflows/synthetic.yml', 'docs/moved.md', 'rename', false],
  ['invalid nonempty base', 'docs/start.md', null, 'edit', false, 'pull_request', 'invalid'],
  ['code-to-doc rename', 'source.ts', 'docs/moved.md', 'rename', false],
  ['doc-to-code rename', 'docs/start.md', 'source.ts', 'rename', false],
  ['doc-to-doc rename', 'docs/start.md', 'docs/moved.md', 'rename', true],
  ['code deletion', 'source.ts', null, 'delete', false],
  ['docs edit', 'docs/start.md', null, 'edit', true],
  ['mixed code and docs', 'docs/start.md', 'source.ts', 'mixed', false],
  ['empty diff', 'docs/start.md', null, 'empty', false],
  ['manual docs change', 'docs/start.md', null, 'edit', false, 'workflow_dispatch'],
  ['merge queue docs change', 'docs/start.md', null, 'edit', false, 'merge_group'],
  ['newline code filename', 'source\nfile.ts', 'docs/moved.md', 'rename', false],
  ['missing base', 'docs/start.md', null, 'edit', false, 'pull_request', true],
  ['Reviewed CI telemetry README', 'README.PR-LOSS-TELEMETRY.md', null, 'edit', false, 'pull_request', false, true],
  ['Unreviewed README variant remains full Core', 'README.CI-EXPERIMENT.md', null, 'edit', false],
  ['CI README with payment runtime stays full Core', 'README.PR-LOSS-TELEMETRY.md', 'app/api/payments/route.js', 'mixed', false],
  ['CI workflow YAML edit', '.github/workflows/example.yml', null, 'edit', false, 'pull_request', false, true],
  ['CI workflow YAML deletion', '.github/workflows/example.yml', null, 'delete', false, 'pull_request', false, true],
  ['CI source aggregator edit', 'lib/ci/specialist-aggregate.mjs', null, 'edit', false, 'pull_request', false, true],
  ['CI policy test edit', 'tests/pr-fast-lane.test.mjs', null, 'edit', false, 'pull_request', false, true],
  ['Core CI workflow edit', '.github/workflows/hh-pr-core-release.yml', null, 'edit', false, 'pull_request', false, true],
  ['Source Preflight contract edit', 'scripts/ci-source-preflight.mjs', null, 'edit', false, 'pull_request', false, true],
  ['ESLint repair contract edit', 'scripts/ci-deterministic-eslint-repair.mjs', null, 'edit', false, 'pull_request', false, true],
  ['CI workflow validation test edit', 'tests/ci-workflow-globs.test.mjs', null, 'edit', false, 'pull_request', false, true],
  ['CI-only lib/ci/coach-only-impact.mjs edit', 'lib/ci/coach-only-impact.mjs', null, 'edit', false, 'pull_request', false, true],
  ['CI-only tests/ci-coach-only-impact.test.mjs edit', 'tests/ci-coach-only-impact.test.mjs', null, 'edit', false, 'pull_request', false, true],
  ['CI-only scripts/ci-site-video-scope.mjs edit', 'scripts/ci-site-video-scope.mjs', null, 'edit', false, 'pull_request', false, true],
  ['CI-only tests/ci-site-video-scope.test.mjs edit', 'tests/ci-site-video-scope.test.mjs', null, 'edit', false, 'pull_request', false, true],
  ['Coach CI proof plus private API stays full Core', 'lib/ci/coach-only-impact.mjs', 'app/api/app/my-coach/engines/route.js', 'mixed', false],
  ['CI YAML plus runtime code', '.github/workflows/example.yml', 'app/api/payments/route.js', 'mixed', false],
  ['CI YAML rename to runtime file', '.github/workflows/example.yml', 'components/example.tsx', 'rename', false],
  ['dependency lockfile edit', 'package-lock.json', null, 'edit', false],
  ['Supabase SQL migration', 'supabase/migrations/20261030_sensitive.sql', null, 'edit', false],
  ['auth API edit', 'app/api/auth/route.js', null, 'edit', false],
  ['CI instructions update', 'AGENTS.md', null, 'edit', false],
];

for (const [name, from, to, operation, expected, event = 'pull_request', missingBase = false, expectedCiOnly = false] of classifierCases) {
  test(`fail-closed PR classifier: ${name}`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'hh-fast-lane-'));
    const env = { PATH: process.env.PATH, HOME: dir, TMPDIR: dir,
      GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_AUTHOR_NAME: 'Synthetic', GIT_AUTHOR_EMAIL: 'synthetic@example.invalid',
      GIT_COMMITTER_NAME: 'Synthetic', GIT_COMMITTER_EMAIL: 'synthetic@example.invalid' };
    const run = (command, args, extra = {}, allowFailure = false) => {
      const options = { cwd: dir, env: { ...env, ...extra }, encoding: 'utf8', timeout: 10_000, maxBuffer: 1024 * 1024 };
      let result = spawnSync(command, args, options);
      // On a busy ubuntu-slim runner, the first cold git init can time out.
      // Retry only this idempotent fixture setup command, not classifier logic,
      // failed Git commits, or negative safety assertions.
      if (command === 'git' && args[2] === 'init' && result.error?.code === 'ETIMEDOUT') {
        console.warn('Fast-lane fixture: cold git init timed out; retrying once');
        result = spawnSync(command, args, { ...options, timeout: 30_000 });
      }
      assert.ifError(result.error);
      if (allowFailure) return result;
      assert.equal(result.status, 0, `${command}: ${result.stderr}`);
      return result.stdout.trim();
    };
    const git = (...args) => run('git', ['-c', 'core.hooksPath=/dev/null', ...args]);
    const write = (path, value) => { mkdirSync(join(dir, path, '..'), { recursive: true }); writeFileSync(join(dir, path), value); };
    try {
      git('init', '--quiet');
      // Explicitly enable detection so the regression cannot pass accidentally
      // because a local Git default happens to disable rename detection.
      git('config', 'diff.renames', 'true');
      write(from, 'synthetic unchanged content\n');
      git('add', '--all'); git('commit', '--quiet', '-m', 'synthetic baseline');
      const base = git('rev-parse', 'HEAD');
      if (operation === 'rename') { mkdirSync(join(dir, to, '..'), { recursive: true }); renameSync(join(dir, from), join(dir, to)); }
      if (operation === 'delete') rmSync(join(dir, from));
      if (operation === 'edit' || operation === 'mixed') write(from, 'synthetic edited content\n');
      if (operation === 'mixed') write(to, 'synthetic source\n');
      git('add', '--all'); git('commit', '--quiet', '--allow-empty', '-m', 'synthetic change');
      const source = workflow('hh-pr-core-release.yml');
      const classifierStep = source.match(/^      - name: Classify strictly documentation-only PRs\n([\s\S]*?)(?=^      - (?:name|uses):|^  [a-z][\w-]*:)/m);
      assert.ok(classifierStep);
      const block = classifierStep[1].match(/^        run: \|\n([\s\S]*)$/m);
      assert.ok(block, 'classifier shell block is present');
      // Preserve classifier logic exactly; isolate only its fixed temporary file.
      const script = block[1].replace(/^          /gm, '').replaceAll('/tmp/hh-pr-changed-files.z', join(dir, 'changed.z'));
      const invalidBase = missingBase === 'invalid';
      const result = run('bash', ['--noprofile', '--norc', '-c', script], {
        BASE_SHA: invalidBase ? 'not-a-valid-commit' : missingBase ? '' : base, EVENT_NAME: event,
        GITHUB_OUTPUT: join(dir, 'output'), GITHUB_STEP_SUMMARY: join(dir, 'summary'),
      }, invalidBase);
      if (invalidBase) {
        assert.notEqual(result.status, 0, 'invalid base must fail closed');
        assert.equal(result.signal, null, 'invalid base is a normal Git failure, not timeout');
        assert.ok(!existsSync(join(dir, 'output')) || !readFileSync(join(dir, 'output'), 'utf8').includes('docs_only=true'));
      } else {
        // Exact regressions prove CI-policy changes stay covered without
        // classifying an unrelated runtime-only PR as CI infrastructure.
        const expectedCiTouched = new Set([
          'workflow-to-doc rename',
          'CI workflow YAML edit', 'CI workflow YAML deletion',
          'CI source aggregator edit', 'CI policy test edit',
          'Core CI workflow edit', 'Source Preflight contract edit', 'ESLint repair contract edit',
          'CI-only lib/ci/coach-only-impact.mjs edit',
          'CI-only tests/ci-coach-only-impact.test.mjs edit',
          'CI-only scripts/ci-site-video-scope.mjs edit',
          'CI-only tests/ci-site-video-scope.test.mjs edit',
          'Coach CI proof plus private API stays full Core',
          'CI workflow validation test edit', 'CI YAML plus runtime code',
          'CI YAML rename to runtime file', 'dependency lockfile edit',
        ]).has(name);
        const expectedPreflightTouched = new Set(['Core CI workflow edit', 'Source Preflight contract edit']).has(name);
        const expectedRepairTouched = new Set(['Core CI workflow edit', 'ESLint repair contract edit']).has(name);
        assert.deepEqual(readFileSync(join(dir, 'output'), 'utf8').trim().split('\n'),
          [`docs_only=${expected}`,`ci_only=${expectedCiOnly}`,
            `ci_touched=${expectedCiTouched}`,
            `preflight_touched=${expectedPreflightTouched}`,
            `repair_touched=${expectedRepairTouched}`]);
      }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}

test('PR fast lane ignores unrelated production commits in verified merge checkout', () => {
  const dir=mkdtempSync(join(tmpdir(),'hh-pr-merge-base-'));
  const run=(cmd,args,env={})=>{
    const out=spawnSync(cmd,args,{cwd:dir,encoding:'utf8',timeout:10_000,maxBuffer:1024*1024,
      env:{PATH:process.env.PATH,HOME:dir,TMPDIR:dir,GIT_CONFIG_NOSYSTEM:'1',
        GIT_CONFIG_GLOBAL:'/dev/null',GIT_AUTHOR_NAME:'Synthetic',
        GIT_AUTHOR_EMAIL:'synthetic@example.invalid',GIT_COMMITTER_NAME:'Synthetic',
        GIT_COMMITTER_EMAIL:'synthetic@example.invalid',...env}});
    assert.ifError(out.error);
    return out;
  };
  const git=(...args)=>{
    const out=run('git',['-c','core.hooksPath=/dev/null',...args]);
    assert.equal(out.status,0,'synthetic git: '+out.stderr);
    return out.stdout.trim();
  };
  const write=(path,value)=>{
    mkdirSync(join(dir,path,'..'),{recursive:true});
    writeFileSync(join(dir,path),value);
  };
  try {
    git('init','--quiet');
    write('.github/workflows/example.yml','original\n');
    git('add','--all'); git('commit','--quiet','-m','base');
    const base=git('rev-parse','HEAD');
    git('switch','--quiet','-c','feature');
    write('.github/workflows/example.yml','updated\n');
    git('add','--all'); git('commit','--quiet','-m','CI-only PR');
    const feature=git('rev-parse','HEAD');
    git('switch','--quiet','-c','production',base);
    write('app/api/payments/route.js','unrelated production payment change\n');
    git('add','--all'); git('commit','--quiet','-m','other production PR');
    git('merge','--quiet','--no-ff','feature','-m','PR merge checkout');
    assert.match(git('diff','--name-only',base,'HEAD'),/app\/api\/payments\/route\.js/,
      'stale event base falsely treats production changes as PR changes');
    const source=workflow('hh-pr-core-release.yml');
    const classifierStep=source.match(/^      - name: Classify strictly documentation-only PRs\n([\s\S]*?)(?=^      - (?:name|uses):|^  [a-z][\w-]*:)/m);
    assert.ok(classifierStep, 'the named classifier step is present');
    const block=classifierStep[1].match(/^        run: \|\n([\s\S]*)$/m);
    assert.ok(block);
    const script=block[1].replace(/^          /gm,'')
      .replaceAll('/tmp/hh-pr-changed-files.z',join(dir,'changed.z'));
    const output=join(dir,'output'),summary=join(dir,'summary');
    const testedBase=git('rev-parse','HEAD^1');
    const checked=run('bash',['--noprofile','--norc','-c',script],
      {BASE_SHA:base,PR_HEAD_SHA:feature,EVENT_NAME:'pull_request',
        HH_EVENT_BASE_VERIFIED:base,HH_TESTED_BASE_VERIFIED:testedBase,
        GITHUB_OUTPUT:output,GITHUB_STEP_SUMMARY:summary});
    assert.equal(checked.status,0,checked.stderr);
    assert.deepEqual(readFileSync(output,'utf8').trim().split('\n'),
      ['docs_only=false','ci_only=true','ci_touched=true',
        'preflight_touched=false','repair_touched=false']);
    assert.deepEqual(readFileSync(join(dir,'changed.z'),'utf8').split('\0').filter(Boolean),
      ['.github/workflows/example.yml']);
    const bad=run('bash',['--noprofile','--norc','-c',script],
      {BASE_SHA:base,PR_HEAD_SHA:'f'.repeat(40),EVENT_NAME:'pull_request',
        HH_EVENT_BASE_VERIFIED:base,HH_TESTED_BASE_VERIFIED:testedBase,
        GITHUB_OUTPUT:join(dir,'bad-output'),GITHUB_STEP_SUMMARY:summary});
    const unverified=run('bash',['--noprofile','--norc','-c',script],
      {BASE_SHA:base,PR_HEAD_SHA:feature,EVENT_NAME:'pull_request',
        GITHUB_OUTPUT:join(dir,'unverified'),GITHUB_STEP_SUMMARY:summary});
    assert.notEqual(unverified.status,0,'missing trusted ancestry proof must fail closed');
    assert.notEqual(bad.status,0,'mismatched merge commit HEAD must fail closed');
    const lint=source.split(/^  scope:/m)[1]?.split(/^  hh-merge-check:/m)[0];
    assert.ok(lint?.includes('BASE_SHA="$first_parent"'),
      'changed-file lint must also exclude unrelated target-branch updates');
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
});

test('policy-only YAML edits and AGENTS.md do not fan out into seven product acceptance suites', () => {
  // A workflow definition is checked by the dedicated actionlint+core policy gates.
  // A change to product, auth, billing, DB, test, or harness paths still exercises its suites.
  const actionlint = workflow('hh-actionlint.yml');
  const core = workflow('hh-pr-core-release.yml');
  assert.match(actionlint, /^  pull_request:/m);
  assert.match(actionlint, /^      - '\.github\/workflows\/\*\*'$/m);
  assert.match(actionlint, /actionlint -color/);
  assert.match(core, /^  pull_request:/m);
  assert.match(core, /^  hh-merge-check:/m);
  assert.match(core, /node --test tests\/pr-fast-lane\.test\.mjs/);
  for (const name of scoped) {
    const s = workflow(name);
    const block = s.split('  pull_request:')[1].split(/^  [a-z_]+:|^permissions:/m)[0];
    const patterns = [...block.matchAll(/^      - '([^']+)'$/gm)].map(match => match[1]);
    assert.ok(!patterns.includes('AGENTS.md'), name + ' must not run a product suite on agent instructions alone');
    // Self-edits may run only their own real acceptance, with explicit coverage.
    const focusedSelfCheck = (name === 'hh-app-r1.yml' && s.includes('node scripts/ci-heavy-impact.mjs app-r1')) ||
      (name === 'ia-v2.yml' && s.includes('npm run test:app') && s.includes('npm run verify:ia-v2')) ||
      (name === 'opora-module-ci.yml' && s.includes('node --test tests/opora-support-second-screen.test.mjs') &&
        s.includes('node scripts/verify-opora-as56-browser.mjs'));
    assert.ok(focusedSelfCheck || !patterns.includes('.github/workflows/' + name), name + ' must not launch unrelated acceptance for YAML edits');
    assert.ok(patterns.includes('package-lock.json'), name + ' lost dependency lockfile coverage');
    if (name === 'hh-billing-isolated.yml') {
      assert.ok(patterns.includes('package.json'), name + ' retains the reviewed monetization-script route');
    } else {
      assert.ok(!patterns.includes('package.json'), name + ' must not fan out from a Core-covered package-only script edit');
    }
    assert.ok(patterns.some(pattern => /^app\/|^components\/|^lib\/|^tests\//.test(pattern)), name + ' lost product source coverage');
  }
});

test('App R1 and IA retain specialist tests but avoid duplicate global validation on production PRs', () => {
  const core = workflow('hh-pr-core-release.yml');
  assert.match(core, /eslint/);
  const skip = "if: $" + "{{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  const app = workflow('hh-app-r1.yml');
  const appUnit = app.split('  unit-build:\n')[1]?.split('  course-banner-browser:\n')[0];
  assert.ok(appUnit, 'App R1 unit-build job exists');
  for (const [name, command] of [
    ['Lint complete repository including literal App Router paths', 'npm run lint'],
    ['Production-mode build, app flags absent', 'npm run build'],
    ['Full TypeScript (core release-ready owns production PR typing)', 'npx --no-install tsc --noEmit'],
  ]) {
    assert.ok(appUnit.includes('- name: ' + name + '\n        ' + skip + '\n        run: ' + command), name + ' must be scoped to non-production-PR only');
  }
  assert.match(appUnit, /node --conditions=react-server --test/);
  assert.match(appUnit, /npm run pwa:check && npm run native:check/);
  assert.match(app, /run: npm run test:app:db/);
  const ia = workflow('ia-v2.yml');
  for (const [name, command] of [
    ['Full lint outside production PR (core release-ready owns production lint)', 'npm run lint'],
    ['Full TypeScript outside production PR (core release-ready owns production typing)', 'npx --no-install tsc --noEmit'],
  ]) {
    assert.ok(ia.includes('- name: ' + name + '\n        ' + skip + '\n        run: ' + command), name + ' must be scoped to non-production-PR only');
  }
  assert.match(ia, /name: IA security, ownership and navigation contracts/);
  assert.match(ia, /run: npm run test:app/);
  for (const file of ['ia-v2.test.mjs', 'ia-preview-verifier.test.mjs', 'admin-session-lifecycle.test.mjs', 'ia-v2-loopback-proxy.test.mjs', 'ia-public-navigation-diagnostics.test.mjs', 'app-auth-pkce.integration.mjs', 'app-migration-contract.test.mjs', 'app-guest-report-migration.test.mjs', 'app-http-security.test.mjs', 'prescriptions.test.mjs', 'prescription-access.test.mjs', 'client-account-document-save.test.mjs', 'practitioner-private-relay.test.mjs', 'admin-login-security.test.mjs', 'remote-support-privacy-contract.test.mjs', 'client-session-recorder-auth.test.mjs', 'practitioner-preview-auth.test.mjs', 'admin-auth-refresh.test.mjs', 'oauth-public-pages.test.mjs', 'public-security-headers.test.mjs', 'crm-security-contract.test.mjs', 'session-delivery-security.test.mjs', 'practice-telegram-auth-fetch.test.mjs', 'crm-consent.test.mjs', 'manual-billing-security.test.mjs', 'public-tests-auth-transparency.test.mjs']) {
    assert.ok(ia.includes('tests/' + file), file + ' remains in the IA PR lane');
  }
  assert.match(ia, /name: Full unit inventory outside production PR[\s\S]*?if: \$\{\{ github\.event_name != 'pull_request' \}\}[\s\S]*?run: npm run test:unit/);
  // IA must always perform real compilation before its isolated browser run.
  // The reviewed exact Messenger UI lane reuses only Core prebuild tests/lint;
  // all unproven candidates must still execute the original complete build.
  const build=ia.split('- name: Real IA browser build with verified Core prebuild reuse')[1]
    ?.split('- name: Full TypeScript outside production PR')[0];
  assert.ok(build, 'IA real build step must remain');
  assert.match(build, /steps\.dock-scope\.outputs\.dock_only != 'true'/);
  assert.match(build, /if node --input-type=commonjs - <<'HH_IA_CORE_PROOF'/);
  assert.match(build, /then\s+echo[^\n]*\n[\s\S]*?\.\/node_modules\/\.bin\/next build --no-lint\s+else\s+npm run build\s+fi/);
  assert.match(build, /HEAD\^1/);
  assert.match(build, /HEAD\^2/);
  assert.match(ia, /run: npm run verify:ia-v2/);
});

// Exact single-purpose exclusions are safe only with positive installer coverage.
// Test the same ordered Node glob semantics as the trusted release aggregator.
test('public installer changes use their dedicated real mobile gate, not unrelated public-services E2E',()=>{
  const patterns=name=>{
    const s=workflow(name);
    const pr=s.split('  pull_request:')[1]?.split(/^  [a-z_]+:|^permissions:/m)[0]??'';
    return [...pr.matchAll(/^      - '([^']+)'$/gm)].map(x=>x[1]);
  };
  const covered=(pats,file)=>{
    let matched=false;
    for(const pattern of pats){
      const neg=pattern.startsWith('!');
      if(requireGlob(file,neg?pattern.slice(1):pattern))matched=!neg;
    }
    return matched;
  };
  const services=patterns('hh-public-services-production.yml');
  const installer=patterns('holistic-house-mobile-install.yml');
  for(const file of ['tests/holistic-house-free-install.test.mjs','tests/holistic-house-native-public-downloads.test.mjs']){
    assert.equal(covered(services,file),false,file+' must not launch the unrelated 20-minute Alchemy/Reiki suite');
    assert.equal(covered(installer,file),true,file+' MUST retain real PWA/browser/manifest checks');
  }
  for(const file of [
    'tests/holistic-support-mobile-alternative.test.mjs',
    'tests/holistic-support-meditations.test.mjs',
    'tests/holistic-talisman-mobile-categories.test.mjs',
    'components/holistic-support-mobile.tsx',
    'app/ru/services/alchemy-of-soul/page.tsx',
    'app/es/business/consultation/page.tsx',
    'scripts/verify-holistic-master-browser.mjs',
    'tests/practitioner-remote-energy-support.test.mjs'
  ])assert.equal(covered(services,file),true,file+' must still run public services acceptance');
});

test('two confirmed source-only specialist suites delegate duplicate TypeScript or build to unconditional production release-ready', () => {
  const skip = "if: $" + "{{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  const core = workflow('hh-pr-core-release.yml');
  const specs=[
    ['hh-public-test-collections.yml',[['Verify Next.js production build','npm run build']],['tests/public-test-topic-collections.test.mjs','tests/profile-construct-axes.test.mjs']],
    ['hh-kling-video.yml',[['TypeScript','npx tsc --noEmit'],['Next.js build','npm run build']],['tests/kling-video.test.mjs','tests/kling-avatar.test.mjs']],
  ];
  for(const [filename,guardedSteps,domainContracts] of specs){
    const s=workflow(filename);
    for(const [name,command] of guardedSteps){
      const exact='- name: '+name+'\n        '+skip+'\n        run: '+command;
      assert.ok(s.includes(exact), filename+' must retain global '+name+' outside production-targeted PR only');
    }
    for(const src of domainContracts) assert.ok(s.includes(src),filename+' domain contract removed: '+src);
    assert.ok(s.includes("      - '.github/workflows/"+filename+"'"),filename+' must trigger its own edited workflow for domain validation');
    assert.ok(!s.includes('continue-on-error: true'),filename+' cannot bypass real test errors');
  }
  for(const filename of ['hh-kling-video.yml']) {
    const s=workflow(filename);
    assert.match(s,/^concurrency:/m,filename+' must cancel outdated PR runs');
    assert.match(s,/cancel-in-progress: \$\{\{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' \}\}/);
  }
});

test('CI-only fast lane retains exact policy checks and refuses broad source skips',()=>{
  const core=workflow('hh-pr-core-release.yml');
  const actionlint=workflow('hh-actionlint.yml');
  assert.ok(core.includes("ci_only: $"+"{{ steps.diff.outputs.ci_only }}"));
  for(const path of [".github/workflows/*.yml",".github/workflows/*.yaml","docs/operations/PR_FAST_LANE_20261029.md","lib/ci/specialist-aggregate.mjs","lib/ci/pr-sweep-guard.mjs","scripts/ci-specialist-aggregate.mjs","scripts/pr-sweep-guard.mjs","tests/pr-fast-lane.test.mjs","tests/ci-specialist-aggregate.test.mjs","tests/ci-workflow-globs.test.mjs","tests/pr-sweep-guard.test.mjs","tests/ci-heavy-draft-policy.test.mjs"]) assert.ok(core.includes(path),'Missing exact allowlist path '+path);
  assert.ok(core.includes("steps.diff.outputs.ci_only != 'true'"));
  assert.match(core,/node --test tests\/pr-fast-lane\.test\.mjs/);
  assert.match(core,/run: npm run build/);
  assert.match(core,/node scripts\/ci-specialist-aggregate\.mjs/);
  assert.ok(actionlint.includes("'tests/ci-workflow-globs.test.mjs'"),'Changing the CI syntax regression must launch its own check');
  for(const forbidden of ['package.json','package-lock.json','app/api/app','app/api/auth','supabase/migrations','AGENTS.md']) {
    // Isolate the CI-only allowlist itself: unrelated later shell cases (for
    // example lint fallbacks) must not be mistaken for release routing.
    const classifier=core.split('# CI-only allowlist')[1]?.split('*) ci_only=false')[0];
    assert.ok(classifier?.includes('case "$f" in'),'Missing bounded CI-only allowlist');
    // A pinned CI-only parser may have its own nested package.json/lock;
    // still forbid the root dependency manifests from using CI-only mode.
    const rootManifest = forbidden === 'package.json' || forbidden === 'package-lock.json';
    const exact = forbidden.split('.').join('\\.');
    const unsafe = rootManifest
      ? new RegExp('(?:^|\\n|\\|)\\s*' + exact + '(?=\\||\\))').test(classifier)
      : classifier.includes(forbidden);
    assert.ok(!unsafe,'Unsafe CI-only source inclusion: '+forbidden);
  }
});


const prOnlyCancel = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
const prGroupSuffix = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
test('video About and Library cancel only superseded PR checks, preserving specialized tests', () => {
  for (const [file,prefix,job] of [
    ...(existsSync(join(root,'.github','workflows','holistic-about-video-check.yml')) ? [['holistic-about-video-check.yml','hh-about-video','check']] : []),
    ['library-public-feed.yml','hh-library-feed','isolated-build'],
  ]) {
    const src=workflow(file);
    assert.match(src,/types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/);
    assert.match(src,new RegExp('^  '+job+':\\n    if:','m'));
    assert.ok(src.includes("github.event_name != 'pull_request' || github.event.pull_request.draft == false"));
    assert.equal((src.match(/^concurrency:/gm)||[]).length,1);
    assert.ok(src.includes('group: '+prefix+'-'+prGroupSuffix));
    assert.ok(src.includes('cancel-in-progress: '+prOnlyCancel));
    assert.ok(src.includes("if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}"));
    assert.match(src,/node (?:--conditions=react-server )?--test/);
    assert.match(src,/eslint/);
    assert.doesNotMatch(src,/continue-on-error:\s*true/);
  }
  const lib=workflow('library-public-feed.yml');
  assert.match(lib,/^  workflow_dispatch:/m);
  assert.match(lib,/run: npm run build/);
  assert.match(lib,/image: mcr\.microsoft\.com\/playwright:v1\.63\.0-noble/);
  assert.match(lib,/const \{chromium, webkit\} = require\('/);
  assert.match(lib,/await engine\.launch\(\{headless:true, timeout:15000\}\)/);
  assert.doesNotMatch(lib,/playwright install --with-deps/);
  assert.match(lib,/node scripts\/verify-ideas-mobile-browser\.mjs/);
  // A BASE-trusted two-PR migration may retire the duplicate About source-only
  // workflow only after an unchanged Site Video successor covers the same paths.
  const successor=workflow('site-video-browser.yml');
  for(const inherited of [
    'components/psychic-alchemy-intro-video*',
    'app/**/about/page.tsx',
    'tests/psychic-alchemy-intro-video.test.mjs',
    'lib/site-videos/**',
    'components/site-video-*',
    'components/page-video.tsx',
    'app/admin/videos/**',
    'app/site-video*.css',
    'tests/site-video*.mjs',
    'middleware.ts',
    '.github/workflows/holistic-about-video-check.yml',
  ]) assert.ok(successor.includes("      - '"+inherited+"'"),'Missing original About trigger '+inherited);
  for(const contract of ['tests/psychic-alchemy-intro-video.test.mjs','tests/site-videos.test.mjs',
    'tests/site-video-defaults.test.mjs','node scripts/verify-site-video-browser.mjs','npx tsc --noEmit']) {
    assert.ok(successor.includes(contract),'Missing About source/browser evidence '+contract);
  }
  assert.doesNotMatch(successor,/continue-on-error:\s*true/);
  if(existsSync(join(root,'.github','workflows','holistic-about-video-check.yml'))) {
    const about=workflow('holistic-about-video-check.yml');
    assert.match(about,/npx tsc --noEmit/);
    assert.match(about,/node --test tests\/psychic-alchemy-intro-video\.test\.mjs/);
  } else {
    const policy=readFileSync(join(root,'lib','ci','specialist-aggregate.mjs'),'utf8');
    assert.ok(policy.includes("'.github/workflows/holistic-about-video-check.yml': '.github/workflows/site-video-browser.yml'"),
      'Only production BASE-approved migration can retire the old workflow');
  }
});


test('PR-only cancellation safeguards owner video, SEO and performance audit without cancelling release',()=>{
  const suffix="${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
  const guard="${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
  const specs=[
    ['hh-live-seo-audit.yml','hh-live-seo',['Verify Next.js production build','Run comprehensive public-only SEO audit against production','public-tests-mobile:']],
    ['hh-public-performance-audit.yml','hh-public-performance',['Validate targeted safety and booking contracts','Measure public TTFB and HTML/RSC size']],
    ['hh-owner-telegram-video.yml','hh-owner-telegram-video',['Telegram and audio regression tests','Real 1080p MP4 with H264 AAC via ffmpeg-static','Verify shipped FFmpeg in owner Dot webhook function trace']],
  ];
  for(const [filename,group,contracts] of specs){
    const s=workflow(filename);
    if (filename === 'hh-live-seo-audit.yml') {
      // Retain published SEO coverage, permit extra browser audit only on an explicit label.
      assert.match(s,/^  pull_request:\s*\n    types: \[labeled\]/m,filename+' must be labeled-only');
      assert.match(s,/github\.event\.label\.name == 'qa-optional'/,filename+' must verify the opt-in label');
      assert.match(s,/^  workflow_dispatch:/m,filename+' remains manually runnable');
      assert.match(s,/^  push:/m,filename+' retains independent published SEO audit');
    } else {
      assert.match(s,/^  pull_request:/m,filename+' must still validate PR changes');
      assert.doesNotMatch(s,/^  push:/m,filename+' must not rerun merged source checks');
    }
    assert.match(s,/^    paths:/m,filename+' must retain relevant path filters');
    assert.equal((s.match(/^concurrency:/gm)||[]).length,1,filename+' requires exactly one concurrency block');
    assert.ok(s.includes('group: '+group+'-'+suffix),filename+' must only group the same PR');
    assert.ok(s.includes('cancel-in-progress: '+guard),filename+' must never cancel manual/PUSH runs');
    assert.match(s,/^permissions:\s*\n  contents: read/m,filename+' must stay read only');
    assert.doesNotMatch(s,/continue-on-error:\s*true/,filename+' must never hide E2E failures');
    for(const marker of contracts)assert.ok(s.includes(marker),filename+' lost '+marker);
  }
  assert.match(workflow('hh-live-seo-audit.yml'),/^  workflow_dispatch:/m);
  assert.match(workflow('hh-public-performance-audit.yml'),/^  workflow_dispatch:/m);
});

// Preserve #2652's already merged, independent path-scope regression.
test('mobile-mock-only QA does not fan out into unrelated 20-minute public-service and Ideas workflows', () => {
  const prPaths = name => {
    const trigger = workflow(name).split('  pull_request:')[1].split(/^  [a-z_]+:|^permissions:/m)[0];
    return [...trigger.matchAll(/^      - '([^']+)'$/gm)].map(item=>item[1]);
  };
  const covers = (patterns, file) => {
    let included = false;
    for (const pattern of patterns) {
      const negative = pattern.startsWith('!');
      if (requireGlob(file, negative ? pattern.slice(1) : pattern)) included = !negative;
    }
    return included;
  };
  const publicServices = prPaths('hh-public-services-production.yml');
  const ideas = prPaths('hh-ideas-coaching-public.yml');
  const mock = prPaths('hh-support-mobile-mock-browser.yml');
  for (const file of [
    'scripts/verify-holistic-support-mock-fidelity.mjs',
    'tests/holistic-support-mobile-mock-parity.test.mjs',
  ]) {
    assert.equal(covers(mock,file),true,file+' must still run real Chromium/WebKit mock QA');
    assert.equal(covers(publicServices,file),false,file+' must not trigger unrelated services acceptance');
  }
  assert.equal(covers(ideas,'tests/holistic-support-mobile-mock-parity.test.mjs'),false);
  for (const file of [
    'components/holistic-support-mobile.tsx',
    'tests/holistic-support-mobile-alternative.test.mjs',
    'scripts/verify-holistic-master-browser.mjs',
    'app/ru/holistic-support/page.tsx',
    'app/api/payments/some-service/route.ts',
    'tests/temple-support-hub.test.mjs',
  ]) assert.equal(covers(publicServices,file),true,file+' must still enforce full services acceptance');
  for (const file of [
    'components/ideas-discovery.tsx',
    'tests/holistic-support-first-screen.test.mjs',
    'scripts/verify-holistic-support-browser.mjs',
  ]) assert.equal(covers(ideas,file),true,file+' must still exercise real Ideas/Coaching routes');
  assert.ok(workflow('hh-support-mobile-mock-browser.yml').includes('node scripts/verify-holistic-support-mock-fidelity.mjs'));
});

test('Reports Development Programme keeps its focused verification and separate Core production build', () => {
  const core = workflow('hh-pr-core-release.yml');
  const reports = workflow('hh-reports-development-program.yml');
  const gate = "if: $" + "{{ github.event_name == 'workflow_dispatch' || (github.event_name == 'push' && github.ref != 'refs/heads/codex/public-book-library') || (github.event_name == 'pull_request' && github.event.pull_request.base.ref != 'codex/public-book-library') }}";
  assert.match(core, /^  hh-merge-check:/m);
  assert.match(core, /ci-specialist-aggregate\.mjs/);
  assert.match(reports, /^  pull_request:/m);
  assert.match(reports, /^  push:/m);
  assert.ok(reports.includes('.github/workflows/hh-reports-development-program.yml'));
  assert.ok(reports.includes('- name: Verify production Next.js build without preview deployment\n        '+gate+'\n        run: npm run build'));
  assert.ok(reports.includes('tests/reports-development-program.test.mjs'));
  assert.ok(reports.includes('tests/goal-profile-journey.test.mjs'));
  assert.match(reports, /node --conditions=react-server --test/);
  assert.match(reports, /npx --no-install eslint/);
  assert.doesNotMatch(reports,/continue-on-error:\s*true/);
});

 
test('proven CI fast wins remove duplicate jobs but preserve domain coverage',()=>{
  const guarded="if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  for(const [file,step,contract] of [
    ['dao-iching-library.yml','Build exact app (without Vercel paid preview)','tests/dao-hexagrams.test.mjs'],
    ['admin-seo-dashboard.yml','Production build','tests/admin-seo-dashboard.test.mjs'],
    ['compact-lead-capture-ci.yml','TypeScript and production build with unchanged payment gates','tests/compact-lead-channel-handoff.test.mjs'],
  ]){
    const source=workflow(file);
    assert.ok(source.includes('- name: '+step+'\n        '+guarded+'\n'),file+' global build must be delegated to protected Core');
    assert.ok(source.includes(contract),file+' original specialist contracts still mandatory');
  }
  const crm=workflow('hh-crm-source-check.yml');
  assert.match(crm,/^  crm:\s*$/m);
  assert.doesNotMatch(crm,/^  build:\s*$/m);
  assert.ok(crm.includes('tests/crm-security-contract.test.mjs'));
  assert.ok(crm.includes("if: ${{ always() && github.event_name == 'workflow_dispatch' }}"));
  const app=workflow('hh-app-browser.yml');
  assert.equal((app.match(/^      matrix:/gm)||[]).length,1);
  assert.ok(app.includes("fromJSON(github.event_name == 'workflow_dispatch'"),
    'ordinary PR must route to just one core Chromium job');
  assert.ok(app.includes('{"include":[{"browser":"chromium","suite":"core"}]}'),
    'ordinary PR must have exactly one browser task');
  assert.ok(app.includes('{"browser":"webkit","suite":"extended"}'),
    'legacy full matrix must run only when manually requested');
  assert.ok(app.includes('run: test "$MATRIX_RESULT" = success'));
  const voice=workflow('andrey-voice-free-contract.yml');
  assert.doesNotMatch(voice,/^  production-build:\s*$/m);
  assert.match(voice,/^  redis-atomic:\s*$/m);
  assert.ok(voice.includes('test_andrey_voice_local_engine.py'));
  assert.ok(voice.includes('Independent Next.js production build'));
  const perf=workflow('hh-public-performance-audit.yml');
  assert.ok(perf.includes("if: ${{ github.event_name != 'pull_request' }}"));
  assert.doesNotMatch(perf,/^  push:\s*$/m);
  assert.match(perf,/^  workflow_dispatch:/m);
  const services=workflow('hh-public-services-production.yml');
  // Public Services still compiles the entire production app, while the
  // required Core retains unrelated prebuild coaching regression suites.
  assert.ok(services.includes('./node_modules/.bin/next build') &&
    services.includes('node scripts/verify-public-services-production.mjs'));
  for (const generator of ['ensure-owner-video-renderer.mjs',
    'cache-ancient-coaching-photos.mjs','generate-soft-ocean-melody.mjs',
    'build-public-card-artwork.mjs','build-report-pdf-art.mjs']) {
    assert.ok(services.includes('node scripts/' + generator),'missing prerequisite '+generator);
  }
  assert.ok(workflow('hh-pr-core-release.yml').includes('run: npm run build'),
    'required Core must retain the full original prebuild suite');
  assert.ok(!services.includes('npx tsc --noEmit'));
});

test('Mandala PR retains focused source checks plus protected Voice or manual media engines', () => {
  const yaml = workflow('holistic-support-mandala.yml');
  const source = readFileSync(join(root, 'scripts', 'verify-holistic-mandala-browser.mjs'), 'utf8');
  assert.match(yaml, /focused-unit-types-build:/);
  assert.doesNotMatch(yaml, /mandala-next-v1-/, 'obsolete Next compiler cache removed');
  assert.match(yaml, /^  workflow_dispatch:/m);
  // Validate mandatory behavior and consistent browser scopes instead of a literal OR chain.
  const mediaIfFor = name => {
    const token = '- name: '+name+'\n        if: ';
    const parts = yaml.split(token);
    assert.equal(parts.length, 2, 'missing or ambiguous media action '+name);
    return parts[1].split('\n')[0];
  };
  const mediaCondition = mediaIfFor('Build');
  assert.match(mediaCondition, /^steps\.impact\.outputs\.browser == 'true' && /);
  assert.ok(mediaCondition.includes("github.event_name == 'workflow_dispatch'"), 'manual browser verification must remain');
  assert.ok(mediaCondition.includes("github.event_name == 'pull_request'"), 'Ready PR real-media verification must remain');
  const requiredPrefixes = [
    'codex/voice-studio-', 'codex/voice-mix-', 'feat/meditation-writer-', 'fix/video-', 'fix/webkit-',
    'feat/video-120-scenario-media-bindings-', 'codex/perf-video-studio-', 'codex/hypno-third-workspace-',
    'feat/video-chat-context-understanding-'
  ];
  for (const prefix of requiredPrefixes)
    assert.ok(mediaCondition.includes("startsWith(github.head_ref, '"+prefix+"')"),
      'browser gate skips required PR prefix '+prefix);
  for (const name of [
    'Install isolated Chromium and WebKit (no external account)',
    'Ensure ffprobe and ffmpeg for real encoded video/audio verification',
    'Verify all 44 first-party MP4 sources, SHA-256, real codec and frame decode',
    'Audit 120 scenario physical candidates without auto-publication',
    'Public mandala photo, PNG and video browser flow · 320/390/430px'
  ]) assert.equal(mediaIfFor(name), mediaCondition,
    'real media step must share the protected build guard: '+name);
  assert.equal(mediaIfFor('Upload synthetic audio-only iPhone screenshots'),
    'always() && '+mediaCondition, 'artifact step needs the same guard plus always()');
  const macos=yaml.split(/^  voice-webkit-macos:\s*$/m)[1];
  assert.ok(macos, 'mandatory macOS WebKit acceptance missing');
  const macosCondition=macos.match(/^    if: (.+)$/m)?.[1];
  assert.ok(macosCondition?.includes("github.event_name == 'pull_request' && github.event.pull_request.draft == false"),
    'macOS WebKit requires a non-Draft PR');
  assert.ok(macosCondition.includes("needs.webkit_preflight.outputs.media_required == 'true'"),
    'WebKit eligibility must be computed from changed files on trusted tested BASE');
  assert.match(yaml,/media_required: \$\{\{ steps\.media_gate\.outputs\.media_required \}\}/,
    'preflight must publish real exact-merge impact');
  for (const contract of [
    'runs-on: macos-15', 'HH_VOICE_E2E_ENGINE: webkit',
    "HH_VOICE_E2E_HEADED: '1'", 'node scripts/verify-affirmation-voice-browser.mjs',
    'HH_LIVE_VIDEO_ENGINE=webkit HH_LIVE_VIDEO_HEADED=1',
    'node scripts/benchmarking/first-video-live-export.mjs',
    'ffprobe', 'ffmpeg'
  ]) assert.ok(macos.includes(contract),'real WebKit media evidence lost: '+contract);
  const aggregator=readFileSync(join(root,'scripts','ci-specialist-aggregate.mjs'),'utf8');
  assert.match(aggregator,/withRequiredPreflight !== baseJob && withRequiredPreflight === candidateJob/,
    'only the exact prerequisite insertion may leave the BASE macOS job otherwise unchanged');
  assert.match(aggregator,/readyPreflight &&/,
    'the added prerequisite must execute for every ready PR');
  assert.match(aggregator,/baseJob === candidateJob/,
    'untouched BASE macOS job remains a trusted valid case');
  assert.match(aggregator,/UNSUCCESSFUL_SPECIALIST_JOB/);
  assert.doesNotMatch(yaml,/continue-on-error:\s*true/);
  assert.ok(yaml.includes("if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}"),
    'mandatory Core owns production PR typecheck; standalone TypeScript remains');
  assert.match(yaml, /run: npm run build/);
  assert.match(yaml, /node scripts\/verify-holistic-mandala-browser\.mjs/);
  assert.match(source, /const engines = \[\["webkit", webkit\], \["chromium", chromium\]\]/);
  assert.match(source, /for \(const \{ locale, width \} of orderedViewports\)/);
  assert.doesNotMatch(source, /viewports\.slice\(from, from \+ 2\)/, 'no extra same-engine contexts');
  assert.match(source, /Promise\.allSettled\(engines\.map\(runEngine\)\)/);
  assert.match(source, /if \(rejectedEngines\.length\)/);
  assert.match(source, /assert\.equal\(passes, viewports\.length \* engines\.length/);
  for (const contract of [
    'locale: "ru", width: 320', 'locale: "ru", width: 390', 'locale: "ru", width: 430',
    'locale: "en", width: 390', 'locale: "es", width: 390',
    'ffprobe', 'ffmpeg', 'data-mandala-video-download', 'data-video-audio-player',
    'data-video-photo-consent', 'assert.deepEqual(uploaded,', 'pageerror',
  ]) assert.ok(source.includes(contract), 'lost real acceptance contract ' + contract);
});

test('core release checkout preserves ancestry jobs and pins exact base for bounded aggregation', () => {
  const source = workflow('hh-pr-core-release.yml');
  const scope = source.split(/^  scope:/m)[1]?.split(/^  hh-merge-check:/m)[0];
  const release = source.match(/^  hh-merge-check:\s*\n([\s\S]*?)(?=^  [a-z][a-z0-9-]*:\s*$)/m)?.[1];
  for (const [name, job] of [['unified Core', scope]]) {
    assert.match(job, /fetch-depth:\s*2/, `${name} needs exact synthetic merge and its two parents`);
    assert.doesNotMatch(job, /fetch-depth:\s*0/, `${name} must avoid full-history Git fetch`);
    assert.match(job, /git merge-base --is-ancestor/, `${name} must retain fail-closed ancestry verification`);
    assert.match(job, /git fetch --quiet --no-tags --deepen="\$extra" origin "\$tested_base"/,
      `${name} must deepen only the verified first parent when ancestry is shallow`);
    assert.match(job, /tested_head="\$\(git rev-parse HEAD\^2\)"/,
      `${name} must verify the second parent is exact PR HEAD`);
    assert.match(job, /\[\[ "\$tested_head" == "\$PR_HEAD_SHA" \]\]/);
  }
  assert.equal((source.match(/fetch-depth:\s*0/g) ?? []).length, 0);
  assert.match(release, /fetch-depth:\s*2/, 'aggregation only needs exact commit content, not ancestry');
  assert.equal((source.match(/fetch-depth:\s*2/g) ?? []).length, 3,
    'Core, Specialist and isolated deterministic Repair each use shallow exact-source checkout');
  const repairJob=source.split(/^  hh-eslint-repair:\s*$/m)[1] ?? '';
  assert.match(repairJob,/^    needs: \[scope\]$/m,
    'optional deterministic repair may depend on failed Core, but Specialist must remain parallel');
  assert.match(repairJob,/fetch-depth:\s*2/,
    'optional deterministic repair must use a bounded exact HEAD checkout');
  assert.equal((release.match(/Pin exact production base for shallow checkout/g) ?? []).length, 1);
  assert.equal((release.match(/git fetch --no-tags --depth=1 origin "\$BASE_SHA"/g) ?? []).length, 1);
  assert.equal((release.match(/git cat-file -e "\$BASE_SHA\^\{commit\}"/g) ?? []).length, 2);
  assert.match(source, /git diff --no-renames --name-only -z/, 'scope must still diff actual base');
  assert.match(release, /git show/, 'immutable base specialist aggregate must remain');
  assert.match(release, /scripts\/ci-specialist-aggregate\.mjs/);
  assert.ok(release.includes("&& 12 || 45 }}"),
    'strict or unknown route retains 45-minute Specialist timeout');
  assert.doesNotMatch(source, /continue-on-error:\s*true/);
});

test('Core old PR base beyond shallow depth is checked by API, never mistaken for code failure', () => {
  const source = workflow('hh-pr-core-release.yml');
  const scope = source.split('  scope:\n')[1]?.split('  hh-merge-check:\n')[0];
  for (const job of [scope]) {
    assert.ok(job.includes('GH_TOKEN: ${{ github.token }}'), 'read-only GitHub token required');
    assert.ok(job.includes('gh api "repos/$GITHUB_REPOSITORY/compare/$EVENT_BASE_SHA...$tested_base"'),
      'old production ancestry must be verified by GitHub');
    assert.ok(job.includes('ahead) ;;'), 'only a proven ancestor can continue');
    assert.ok(job.includes('identical) [['), 'identical status must require equal SHAs');
    assert.ok(job.includes('HH_EVENT_BASE_VERIFIED=$EVENT_BASE_SHA'));
    assert.ok(job.includes('HH_TESTED_BASE_VERIFIED=$tested_base'));
  }
  assert.ok(!scope.includes('git merge-base --is-ancestor "$BASE_SHA" "$first_parent"'));
  assert.ok(scope.includes('git merge-base --is-ancestor "$EVENT_BASE_SHA" "$tested_base"'));
  assert.ok(!scope.includes('git merge-base --is-ancestor "$BASE_SHA" "$first_parent"'));
});

test('native auto-merge preserves stacked-child ancestry while keeping squash for unrelated PRs', () => {
  const source = readFileSync('.github/workflows/hh-native-auto-merge.yml','utf8');
  assert.match(source, /pull_request_target:/);
  assert.match(source, /pull-requests: write/);
  assert.match(source, /head\.repo\.full_name == github\.repository/);
  assert.match(source, /draft == false/);
  assert.ok(source.includes('PR_HEAD_BRANCH: ${{ steps.ready.outputs.branch }}'));
  // A parent with an open child (even Draft) must retain its ancestry.
  assert.ok(source.includes('gh pr list --repo "$GH_REPO" --state open --base "$PR_HEAD_BRANCH" --json number --limit 1'));
  assert.match(source, /if ! stacked_children=/, 'failed child lookup must fail closed');
  assert.match(source, /0\) merge_option=--squash; export HH_EXPECTED_MERGE_METHOD=SQUASH/);
  assert.match(source, /1\) merge_option=--merge; export HH_EXPECTED_MERGE_METHOD=MERGE/);
  assert.ok(source.includes('gh pr merge "$PR_NUMBER" --auto "$merge_option" --match-head-commit "$PR_HEAD"'));
  assert.match(source, /attempt<=3/);
  assert.match(source, /Unable to determine if workflow can be created or updated due to timeout/);
  assert.ok(source.includes('.headRefOid == env.PR_HEAD and .autoMergeRequest.mergeMethod == env.HH_EXPECTED_MERGE_METHOD'));
  assert.doesNotMatch(source.split(/^  prune-head:\s*$/m)[0], /checkout@|--admin|--delete-branch/);
});

test('Core lint executes once with a full safety fallback before mandatory Next build', () => {
  const core=workflow('hh-pr-core-release.yml');
  const scope=core.split('  scope:\n')[1]?.split('  hh-merge-check:\n')[0] || '';
  const lintStep=scope.indexOf('name: Lint changed JS/TS sources on PR; full lint for manual/merge queue');
  const buildStep=scope.indexOf('name: Exact proposed release production build and TypeScript check');
  assert.ok(lintStep >= 0 && buildStep > lintStep, 'Hard-gated ESLint precedes production build');
  assert.match(scope, /npx --no-install eslint "\$\{files\[@\]\}"/);
  const fullLint=scope.split('if [[ "$full_lint" == true ]]; then')[1]?.split('elif (( ${#files[@]} > 0 )); then')[0] || '';
  assert.match(fullLint, /^\s*(?:#[^\n]*\n\s*)*npm run lint\s*$/);
  assert.doesNotMatch(scope, /npm run lint -- --concurrency/);
  assert.doesNotMatch(fullLint, /\|\|\s*true|continue-on-error/);
  assert.match(scope, /if \[\[ "\$EVENT_NAME" != pull_request \|\| -z "\$BASE_SHA" \]\]; then\s+npm run lint\s+exit 0/);
  for (const sensitive of ['eslint.config.*','.eslintrc*','package.json','package-lock.json','tsconfig.json']) {
    assert.ok(scope.includes(sensitive), 'Missing whole-repository lint fallback: '+sensitive);
  }
  assert.match(scope, /run: npm run build -- --no-lint/);
  assert.match(scope, /steps\.diff\.outputs\.ci_only != 'true'/);
  const gate=core.split('  hh-merge-check:\n')[1] || '';
  assert.match(gate, /SCOPE_RESULT/);
  assert.match(gate, /Fail closed if mandatory Core failed/);
  assert.match(gate, /Confirm one-runner Core and independent specialist release evidence/);
  assert.match(gate, /ci-specialist-aggregate\.mjs/);
});

test('core production build is the single TypeScript gate and cannot ignore errors', () => {
  const core=workflow('hh-pr-core-release.yml');
  const config=readFileSync(join(root,'next.config.ts'),'utf8');
  const pkg=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
  assert.doesNotMatch(core,/run: npx --no-install tsc --noEmit --pretty false/);
  assert.match(core,/run: npm run build/);
  assert.equal(pkg.scripts.build,'next build');
  assert.doesNotMatch(config,/ignoreBuildErrors/);
});

test('Core cancels superseded first attempts and Draft transitions, never manual or edited runs', () => {
  const source = workflow('hh-pr-core-release.yml');
  const group = "group: hh-pr-core-${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
  const cancel = "cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && (github.event.action == 'synchronize' || github.event.action == 'converted_to_draft') }}";
  assert.ok(source.includes(group), 'first-attempt HEADs of one PR share concurrency');
  assert.ok(source.includes(cancel), 'only newer source HEAD or Draft transition cancels expensive Core');
  assert.ok(!source.includes('github.event.pull_request.head.sha || github.sha'), 'no obsolete SHA groups');
});

test('central CI utilities isolate non-PR runs and cancel only newer first attempts', () => {
  for (const [file, prefix] of [['hh-actionlint.yml', 'hh-workflow-lint'], ['hh-pr-sweep-guard.yml', 'hh-pr-sweep-guard']]) {
    const source = workflow(file);
    const groupCond = "github.event_name == 'pull_request' && github.run_attempt == 1";
    const cancelCond = "github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize'";
    assert.ok(source.includes("group: " + prefix + "-${{ " + groupCond + " && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"), file);
    assert.ok(source.includes("cancel-in-progress: ${{ " + cancelCond + " }}"), file);
  }
});

test('report-only production pushes rerun original report progress assertions without repeating Next build', () => {
  const src=workflow('hh-reports-development-program.yml');
  const isolated=src.split('  isolated-unit-lint-build:')[1];
  assert.ok(isolated, 'Retained reports workflow must keep real tests');
  assert.ok(src.includes("branches: ['codex/reports-development-program-20261017', 'codex/public-book-library']"), 'Post-merge production verification must remain');
  for(const command of ['tests/report-progress-before-after.test.mjs','tests/client-report-before-after-rings.test.mjs','tests/session-publication-review.test.mjs']) {
    assert.ok(isolated.includes(command),'Original report test missing: '+command);
  }
  const step=isolated.split('      - name: Verify production Next.js build without preview deployment')[1]?.split('      - ')[0] || isolated.split('      - name: Verify production Next.js build without preview deployment')[1];
  assert.ok(step, 'Standalone build fallback must remain');
  assert.ok(step.includes("github.ref != 'refs/heads/codex/public-book-library'"), 'No redundant prod-push Next build');
  assert.ok(step.includes("github.event_name == 'workflow_dispatch'"), 'Manual validation keeps a full build');
  assert.ok(step.includes("github.event.pull_request.base.ref != 'codex/public-book-library'"), 'Nonproduction PRs retain build');
  assert.match(step,/run: npm run build/);
});

test('trusted native auto-merge can use a repo-scoped token to preserve push events', () => {
  const source = workflow('hh-native-auto-merge.yml');
  assert.ok(source.includes('GH_TOKEN: ${{ secrets.HH_AUTOMERGE_TOKEN || github.token }}'));
  assert.match(source, /pull_request_target:/);
  assert.doesNotMatch(source.split(/^  prune-head:\s*$/m)[0], /checkout@|--admin/);
});

test('release aggregation selects and verifies the actual tested merge parent', () => {
  const source = workflow('hh-pr-core-release.yml');
  assert.ok(source.includes('HH_TRUSTED_BASE_SHA='), 'the tested merge parent must be exported');
  assert.ok(source.includes('git rev-parse HEAD^2'), 'the checkout must belong to the exact PR head');
  assert.ok(source.includes('compare/$BASE_SHA...$first_parent'), 'a newer checkout parent must descend from the event base');
  assert.ok(source.includes('git show "$HH_TRUSTED_BASE_SHA:scripts/ci-specialist-aggregate.mjs"'));
});

test('verified merge checkout uses the tested base and PR-only diff, and fails closed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hh-trusted-merge-base-'));
  const common = { ...process.env, HOME: dir, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_AUTHOR_NAME: 'Synthetic', GIT_AUTHOR_EMAIL: 'synthetic@example.invalid',
    GIT_COMMITTER_NAME: 'Synthetic', GIT_COMMITTER_EMAIL: 'synthetic@example.invalid' };
  const run = (cmd, args, env = {}) => spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', timeout: 10000, env: { ...common, ...env } });
  const git = (...args) => { const out = run('git', ['-c', 'core.hooksPath=/dev/null', ...args]); assert.equal(out.status, 0, out.stderr); return out.stdout.trim(); };
  try {
    git('init', '--quiet');
    writeFileSync(join(dir, 'original.txt'), 'base'); git('add', '.'); git('commit', '--quiet', '-m', 'base');
    const eventBase = git('rev-parse', 'HEAD');
    git('switch', '--quiet', '-c', 'feature');
    writeFileSync(join(dir, 'pr.txt'), 'change'); git('add', '.'); git('commit', '--quiet', '-m', 'PR');
    const head = git('rev-parse', 'HEAD');
    git('switch', '--quiet', '-c', 'production', eventBase);
    writeFileSync(join(dir, 'other.txt'), 'unrelated production'); git('add', '.'); git('commit', '--quiet', '-m', 'production');
    const actualBase = git('rev-parse', 'HEAD');
    git('merge', '--quiet', '--no-ff', 'feature', '-m', 'GitHub merge');
    const merge = git('rev-parse', 'HEAD');
    const env = { HH_TRUSTED_BASE_SHA: actualBase, GITHUB_SHA: merge };
    assert.equal(verifiedCheckoutBase(env, { head }, dir), actualBase);
    assert.deepEqual(checkoutChangedRows(actualBase, dir), [{ status: 'A', filename: 'pr.txt' }]);
    assert.throws(() => verifiedCheckoutBase({ ...env, HH_TRUSTED_BASE_SHA: eventBase }, { head }, dir), /UNVERIFIED_MERGE_CHECKOUT/);
    assert.throws(() => verifiedCheckoutBase({ ...env, GITHUB_SHA: eventBase }, { head }, dir), /UNVERIFIED_MERGE_CHECKOUT/);
    assert.throws(() => verifiedCheckoutBase(env, { head: eventBase }, dir), /UNVERIFIED_MERGE_CHECKOUT/);

    const source = workflow('hh-pr-core-release.yml');
    const step = source.match(/^      - name: Pin exact production base for shallow checkout\n([\s\S]*?)(?=^      - (?:name|uses):)/m);
    assert.ok(step, 'trusted base step must exist');
    const block = step[1].match(/^        run: \|\n([\s\S]*)$/m);
    assert.ok(block, 'trusted base step must contain a shell script');
    const shell = block[1].replace(/^          /gm, '');
    const gh = join(dir, 'gh');
    writeFileSync(gh, '#!/bin/sh\nprintf "%s\\n" "$TEST_COMPARE_STATUS"\n'); chmodSync(gh, 0o700);
    const output = join(dir, 'github-env');
    const variables = { PATH: dir + ':' + process.env.PATH, BASE_SHA: eventBase, PR_HEAD_SHA: head,
      GITHUB_SHA: merge, GITHUB_REPOSITORY: 'andylitvinov-design/books', GITHUB_ENV: output, TEST_COMPARE_STATUS: 'ahead' };
    const ok = run('bash', ['--noprofile', '--norc', '-c', shell], variables);
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(readFileSync(output, 'utf8').trim(), 'HH_TRUSTED_BASE_SHA=' + actualBase);
    assert.notEqual(run('bash', ['--noprofile', '--norc', '-c', shell], { ...variables, TEST_COMPARE_STATUS: 'diverged' }).status, 0);
    assert.notEqual(run('bash', ['--noprofile', '--norc', '-c', shell], { ...variables, PR_HEAD_SHA: eventBase }).status, 0);
    assert.notEqual(run('bash', ['--noprofile', '--norc', '-c', shell], { ...variables, GITHUB_SHA: eventBase }).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('five other specialists delegate TypeScript/build while Public Journey single-owner consolidation remains intact', () => {
  const core = workflow('hh-pr-core-release.yml');
  assert.match(core, /name: Exact proposed release production build and TypeScript check/);
  assert.match(core, /run: npm run build/);
  assert.match(core, /^  hh-merge-check:/m);
  const gate = "if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  for (const [file, name, command] of [
    ['hh-growth-studio.yml','Next.js build','npm run build'],
    ['hh-messages-wellness-v2.yml','TypeScript check','npx --no-install tsc --noEmit'],
  ]) {
    const src = workflow(file);
    assert.ok(src.includes('- name: ' + name + '\n        ' + gate + '\n        run: ' + command), file + ' must preserve nonproduction check');
  }
  // This owner was consolidated independently in production; do not restore its retired jobs.
  const journey = workflow('hh-public-journey-wave1.yml');
  for (const evidence of ['node scripts/verify-public-pathway-mobile.mjs',
    'node scripts/verify-public-pathway-toronto-mobile.mjs',
    'tests/public-pathway-toronto.test.mjs',
    'Whole-project TypeScript outside protected production PRs',
    'Build exact candidate once for both real-browser suites']) {
    assert.ok(journey.includes(evidence), 'consolidated Public Journey owner lost '+evidence);
  }
  for (const [file, evidence] of [
    ['practice-google-browser.yml',['node scripts/verify-practice-post-google-browser.mjs','tests/practice-google-return-and-services-v5.test.mjs']],
    ['practice-visual-browser.yml',['node scripts/verify-practice-visual-browser.mjs','tests/compare-ui-screenshots.test.mjs']],
    ['hh-alchemy-mobile-acceptance.yml',['node scripts/verify-alchemy-one-screen.mjs','npm run build','tests/alchemy-soul-mobile-landing.test.mjs']],
  ]) {
    const src = workflow(file);
    assert.ok(src.includes('if [[ "$GITHUB_EVENT_NAME" != "pull_request" || "${GITHUB_BASE_REF:-}" != "codex/public-book-library" ]]; then'), file + ' nonproduction TypeScript must remain');
    assert.ok(src.includes('npx --no-install tsc --noEmit'), file + ' must keep nonproduction TypeScript');
    assert.ok(src.includes("Full TypeScript delegated to required Core release-ready"), file + ' must delegate production typing');
    for (const item of evidence) assert.ok(src.includes(item), file + ' must preserve ' + item);
    assert.doesNotMatch(src, /continue-on-error:\s*true/);
  }
});


test('Practice visual Ready PR reuses Core compiler and skips duplicate FFmpeg and npm installations',()=>{
  const source=workflow('practice-visual-browser.yml');
  assert.match(source,/runs-on: .*ubuntu-slim.*ubuntu-latest/,'source PR should use the tiny runner');
  for(const marker of [
    'Load original checksum-verified FFmpeg for npm ci',
    'Install existing project dependencies',
    'Install SHA-verified FFmpeg into package after npm ci',
  ]) assert.ok(source.includes('- name: '+marker+"\n        if: github.event_name != 'pull_request'\n"),
    marker+': duplicate download was not gated to the post-merge run');
  for(const marker of [
    'node --check scripts/compare-ui-screenshots.mjs',
    'node --test tests/compare-ui-screenshots.test.mjs',
    'npx --no-install eslint scripts/verify-practice-visual-browser.mjs',
    'npx --no-install tsc --noEmit --pretty false',
    'Full TypeScript delegated to required Core release-ready',
    'Render and verify real Practice page at 320, 354, 390 and 430 pixels',
  ]) assert.ok(source.includes(marker),'lost unit/type/browser contract: '+marker);
  assert.match(source,/^  pull_request:/m,'real owned Practice changes must retain source PR QA');
  assert.match(source,/^  push:/m,'real browser and FFmpeg proof must remain on protected push');
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('Practice visual PR does not repeat Google-auth browser or old Chromium/WebKit overlays', () => {
  const source = workflow('practice-visual-browser.yml');
  const core = workflow('hh-pr-core-release.yml');
  assert.match(source, /^  pull_request:/m, 'retain fast source tests on PR');
  assert.match(source, /^  push:/m, 'retain post-merge real browser visuals');
  for (const name of [
    'Install Chromium and WebKit for synthetic UI verification',
    'Render and verify real Practice page at 320, 354, 390 and 430 pixels',
    'Generate reproducible Chromium-vs-WebKit visual overlays',
  ]) {
    assert.ok(source.includes('- name: '+name+"\n        if: github.event_name != 'pull_request'"),
      'duplicate browser work must not run for ordinary PR: '+name);
  }
  assert.match(source, /node --test tests\/compare-ui-screenshots\.test\.mjs/,
    'current visual tooling source contracts must still run');
  assert.ok(!source.includes('tests/capture-public-ui-reference.test.mjs tests/practitioner-preview-auth.test.mjs'),
    'Google auth source tests have a distinct owner');
  assert.match(core, /^  hh-merge-check:/m);
});

test('native CI interruption recovery is one-time, exact-head and never bypasses failing code', () => {
  const workflow = readFileSync('.github/workflows/hh-native-auto-merge.yml','utf8');
  assert.match(workflow, /^  workflow_run:/m);
  assert.match(workflow, /^      - 'HH PR core release gate'$/m);
  const repair=workflow.split(/^  recover-interrupted-core:\s*$/m)[1]?.split(/^  prune-head:\s*$/m)[0];
  assert.ok(repair,'missing recovery job');
  for(const guard of [
    "github.event_name == 'workflow_run'",
    'event.run_attempt !== 1',
    'event.event !== "pull_request"',
    'event.repository?.full_name !== fullRepo',
    'event.head_repository?.full_name !== fullRepo',
    'live.head.sha !== reference.head.sha',
    'reference.base?.sha !== live.base.sha',
    'fresh.run_attempt !== 1',
    'jobData.total_count > 100',
    'event.conclusion !== "failure"',
    '["cancelled","skipped","timed_out"].includes(job.conclusion)',
    'github.rest.actions.reRunWorkflow',
  ]) assert.ok(repair.includes(guard),'recovery lost safety guard: '+guard);
  assert.match(repair,/actions: write/);
  assert.match(repair,/concurrency:/);
  assert.doesNotMatch(repair,/continue-on-error:|gh pr merge|update-branch|checkout@|force:/);
  assert.match(repair,/current verified Core and specialist CI still required/);
});

test('native AutoMerge reevaluates on CI completion, guards exact HEAD and avoids repeat ARM', () => {
  const source = workflow('hh-native-auto-merge.yml');
  const enable = source.split('  enable:\n')[1]?.split('  recover-interrupted-core:\n')[0];
  assert.ok(enable, 'missing event-driven enable job');
  assert.match(source, /^  workflow_run:\s*$/m);
  const workflowRun=source.split('  workflow_run:\n')[1]?.split('    types: [completed]')[0];
  assert.ok(workflowRun,'the trusted Core completion hook must exist');
  const callbacks=[...workflowRun.matchAll(/^\s+- '([^']+)'/gm)].map(match=>match[1]);
  assert.deepEqual(callbacks,['HH PR core release gate'],
    'Core release-ready already aggregates specialists; redundant callbacks exhaust the owner PAT');
  assert.ok(enable.includes("github.event_name == 'workflow_run'"), 'not event-driven');
  assert.ok(enable.includes("github.event.workflow_run.conclusion == 'success'"), 'must wake on successful CI');
  assert.ok(enable.includes('run.event !== "pull_request"'), 'must ignore other triggers');
  assert.ok(enable.includes('pr.draft'), 'must skip Draft');
  assert.ok(enable.includes('pr.head.repo?.full_name !== fullRepo'), 'must skip forks');
  assert.ok(enable.includes('pr.mergeable !== true'), 'must refuse conflicted PRs');
  assert.ok(enable.includes('expectedHead !== pr.head.sha'), 'must reject stale PR events');
  assert.ok(enable.includes('branch: pr.head.ref,') &&
    enable.includes('per_page: pageSize, page: pageNumber'),
    'must query current PR branch with bounded pagination because CI head_sha may be synthetic');
  assert.ok(enable.includes('completedRunId && !observed.some(run => run.id === completedRunId)'), 'must reject stale or misassociated CI events');
  assert.ok(enable.includes('coreRun.conclusion !== "success"'), 'must require green core CI');
  assert.ok(enable.includes('["hh-merge-check", ["hh-merge-check"]]'), 'must recognize unified protection');
  assert.ok(enable.includes('["release-ready", ["hh-core-verified", "hh-specialist", "release-ready"]]'), 'legacy protection remains fail-closed');
  assert.ok(enable.includes('matching.length === 1'), 'duplicate jobs cannot pass');

  assert.ok(enable.includes('run.status !== "completed"'), 'must wait for ongoing specialists');
  assert.ok(enable.includes('["success","skipped","neutral"].includes(run.conclusion)'), 'must refuse red CI');
  assert.ok(enable.includes('"$current_method" == "$HH_EXPECTED_MERGE_METHOD"'), 'must avoid repeat ARM');
  assert.ok(enable.includes('current_method" != NONE'), 'must refuse unsafe merge-method switch');
  assert.ok(enable.includes('gh pr merge "$PR_NUMBER" --auto "$merge_option" --match-head-commit "$PR_HEAD"'));
  const recover = source.split(/^  recover-interrupted-core:\s*$/m)[1];
  assert.ok(recover?.includes("github.event.workflow_run.name == 'HH PR core release gate'"),
    'core interruption repair must not run for every specialist completion');
  assert.doesNotMatch(enable, /checkout@|--admin|--delete-branch|continue-on-error:/);
});


test('event-driven AutoMerge zero-required fallback remains normal protected exact-base merge only', () => {
  const source = workflow('hh-native-auto-merge.yml');
  const enable = source.split('  enable:\n')[1]?.split('  recover-interrupted-core:\n')[0];
  assert.ok(enable, 'missing trusted event-driven AutoMerge');
  assert.ok(enable.includes('core.setOutput("base", pr.base.sha);'));
  assert.ok(enable.includes('PR_BASE_SHA: ${{ steps.ready.outputs.base }}'));
  assert.ok(enable.includes("if grep -Eq 'Pull request is in (clean|unstable) status'"),
    'direct merge fallback must respond only to exact GitHub zero-required queue rejection');
  assert.ok(enable.includes('repos/$GH_REPO/rulesets/26269892'),
    're-read production hosted ruleset immediately before fallback');
  assert.ok(enable.includes('"$enforcement" != active || "$required_count" != 0'),
    'required contexts restored: normal protected fallback must stop');
  assert.ok(enable.includes('repos/$GH_REPO/git/ref/heads/codex/public-book-library'),
    'must independently read current production tip');
  assert.ok(enable.includes('"$current_base" != "$PR_BASE_SHA"'),
    'never merge after the production base changes');
  assert.ok(enable.includes('(.headRefOid == env.PR_HEAD)'),
    'immediately recheck exact PR HEAD');
  assert.ok(enable.includes('(.autoMergeRequest == null)'),
    'must not replace existing native AutoMerge');
  assert.ok(enable.includes('gh pr merge "$PR_NUMBER" "$merge_option" --match-head-commit "$PR_HEAD"'),
    'fallback must use the same protected merge method and optimistic HEAD lease');
  assert.ok(enable.includes('coreRun.conclusion !== "success"'),
    'never fall back if the current Core CI failed');
  assert.ok(enable.includes('run.status !== "completed"'),
    'never fall back while a current specialist workflow is still running');
  assert.doesNotMatch(enable, /--admin|--force|bypass_rulesets|continue-on-error:|checkout@/);
});

test('native AutoMerge wakes once after Core and reserves owner PAT for actual protected merge', () => {
  const source = readFileSync('.github/workflows/hh-native-auto-merge.yml','utf8');
  const marker='  workflow_run:\n', start=source.indexOf(marker);
  const end=source.indexOf('    types: [completed]',start);
  assert.ok(start>=0 && end>start,'Core workflow_run event must be preserved');
  const callbacks=[...source.slice(start,end).matchAll(/^\s+- '([^']+)'/gm)].map(match=>match[1]);
  assert.deepEqual(callbacks,['HH PR core release gate'],
    'no duplicate specialist CI wakeups that exhaust owner token');
  const readyStart=source.indexOf('      - name: Verify live PR and completed exact-head CI');
  const armStart=source.indexOf('      - name: Enable native auto-merge for this exact head',readyStart);
  assert.ok(readyStart>0 && armStart>readyStart);
  const readOnly=source.slice(readyStart,armStart);
  assert.ok(readOnly.includes('github-token: ${{ github.token }}'),
    'read-only preflight must use per-repo Actions token');
  assert.doesNotMatch(readOnly,/HH_AUTOMERGE_TOKEN/,
    'owner PAT must not be spent on every read-only CI wakeup');
  assert.ok(source.includes('GH_TOKEN: ${{ secrets.HH_AUTOMERGE_TOKEN || github.token }}'),
    'protected merge still uses the explicitly configured owner token');
  assert.ok(readOnly.includes('coreRun.conclusion !== "success"'));
  assert.ok(readOnly.includes('expectedHead !== pr.head.sha'));
  assert.ok(source.includes('1) merge_option=--merge'));
  assert.ok(!source.includes('recover-missing-required-ci:'), 'legacy recovery must not consume API budget');
  assert.ok(source.includes('recover-interrupted-core:'));
});

test('unified status replaces old aliases while executing genuine specialist inside the required job',()=>{
  const source=workflow('hh-pr-core-release.yml');
  const gate=source.match(/^  hh-merge-check:\n([\s\S]*?)(?=^  hh-eslint-repair:)/m)?.[1];
  assert.ok(gate);
  assert.match(gate,/^    name: hh-merge-check$/m);
  assert.match(gate,/^    needs: \[scope\]$/m);
  assert.match(gate,/^    if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false\) \}\}$/m);
  assert.match(gate,/Fail closed if mandatory Core failed/);
  assert.match(gate,/\[\[ "\$EVENT_NAME" == pull_request && "\$PR_DRAFT" != true && "\$SCOPE_RESULT" == success \]\]/);
  assert.match(gate,/ci-specialist-aggregate\.mjs/);
  assert.match(gate,/git show "\$HH_TRUSTED_BASE_SHA:scripts\/ci-specialist-aggregate\.mjs"/);
  assert.match(gate,/Unified Core gate passed/);
  assert.doesNotMatch(gate,/npm ci|npm run build|continue-on-error/);
  assert.doesNotMatch(source,/^  hh-core-verified:|^  release-ready:|^  hh-specialist:/m);
});

test('production-base impact analyzer runs CI-only contracts without unrelated Next build',()=>{
  const source=workflow('hh-pr-core-release.yml');
  const allow=source.split('# CI-only allowlist')[1]?.split('esac')[0];
  assert.ok(allow?.includes('lib/ci/production-base-impact.mjs'),'pure CI module must use CI-only route');
  assert.ok(allow?.includes('tests/ci-growth-course-core-reuse.test.mjs'),'pure Core-reuse CI contracts must avoid an unrelated Next production build');
  assert.match(source,/node --test tests\/ci-workflow-globs\.test\.mjs tests\/workflow-next-route-filters\.test\.mjs tests\/ci-specialist-aggregate\.test\.mjs/);
  assert.ok(source.includes("steps.diff.outputs.ci_only != 'true'"),'CI-only route must not run full Next build');
});

test('event-driven CI matches synthetic merges by current HEAD and protected CI, not stale event BASE', async () => {
  const native = workflow('hh-native-auto-merge.yml');
  const begin = native.indexOf('          script: |\n', native.indexOf('  enable:\n'));
  const end = native.indexOf('      - name: Enable native auto-merge for this exact head', begin);
  assert.ok(begin > 0 && end > begin, 'trusted preflight script missing');
  const lines = native.slice(begin + '          script: |\n'.length, end).split('\n');
  const code = lines.map(line => line.startsWith('            ') ? line.slice(12) : line).join('\n');
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const preflight = new AsyncFunction('github', 'core', 'context', code);
  const repoName = 'andylitvinov-design/books';
  const head = 'a'.repeat(40), base = 'b'.repeat(40), synthetic = 'f'.repeat(40);
  const live = {
    number: 42, state: 'open', draft: false, mergeable: true, mergeable_state: 'clean',
    base: {ref: 'codex/public-book-library', sha: base},
    head: {sha: head, ref: 'feature/safe', repo: {full_name: repoName}},
  };
  const good = {
    id: 103, workflow_id: 31, event: 'pull_request', head_branch: live.head.ref,
    head_sha: synthetic, name: 'HH PR core release gate',
    path: '.github/workflows/hh-pr-core-release.yml@refs/pull/42/merge',
    status: 'completed', conclusion: 'success', created_at: '2026-11-01T14:00:00Z',
    pull_requests: [{number: 42, head: {ref: live.head.ref, sha: head},
      base: {ref: live.base.ref, sha: base}}],
  };
  const specialist = {...good, id: 104, workflow_id: 32, name: 'Holistic Support mandala release checks',
    path: '.github/workflows/holistic-support-mandala.yml@refs/pull/42/merge'};
  const event = {
    repo: {owner: 'andylitvinov-design', repo: 'books'},
    eventName: 'workflow_run',
    payload: {workflow_run: {id: 103, event: 'pull_request', conclusion: 'success',
      repository: {full_name: repoName}, head_repository: {full_name: repoName},
      head_branch: live.head.ref, pull_requests: [{number: 42,
        base: {ref: live.base.ref}}]}},
  };
  async function decide(runs, testedLive = live, expectedEvent = event, totalCount = runs.length, options = {}) {
    const outputs = {}, args = [];
    const github = {rest: {
      pulls: {get: async () => ({data: testedLive}),
        list: async () => ({data: [testedLive]})},
      actions: {listWorkflowRunsForRepo: async params => {
        args.push(params);
        return {data: {total_count: totalCount, workflow_runs: runs}};
      }, listJobsForWorkflowRun: async () => ({data: {
        total_count: (options.jobs || []).length || 3,
        jobs: options.jobs || [
          {name: 'hh-core-verified', status: 'completed', conclusion: 'success'},
          {name: 'hh-specialist', status: 'completed', conclusion: 'success'},
          {name: 'release-ready', status: 'completed', conclusion: 'success'},
        ],
      }})},
      repos: {getBranch: async () => ({data: {
        protected: true, protection: {required_status_checks: {
          contexts: options.required || ['release-ready'],
        }},
      }})},
    }};
    await preflight(github, {setOutput: (k, v) => { outputs[k] = v; }, info: () => {}}, expectedEvent);
    if (args.length) {
      assert.equal(args[0].branch, live.head.ref, 'query must be branch-scoped');
      assert.equal(args[0].head_sha, undefined, 'synthetic workflow SHA is not source SHA');
    }
    return outputs.eligible === 'true';
  }
  assert.equal(await decide([good, specialist]), true, 'exact source association accepts synthetic CI SHA');
  assert.equal(await decide([good, specialist], live, event, 2, {
    required: ['hh-core-verified', 'hh-specialist'],
    jobs: [
      {name: 'hh-core-verified', status: 'completed', conclusion: 'success'},
      {name: 'hh-specialist', status: 'completed', conclusion: 'success'},
    ],
  }), true, 'new branch protection requires both real Core and Specialist successes');
  assert.equal(await decide([good, specialist], live, event, 2, {
    required: ['hh-core-verified', 'hh-specialist'],
    jobs: [
      {name: 'hh-core-verified', status: 'completed', conclusion: 'success'},
      {name: 'hh-specialist', status: 'completed', conclusion: 'failure'},
    ],
  }), false, 'red Specialist must block migration');
  assert.equal(await decide([good, specialist], live, event, 2, {
    required: ['hh-core-verified'],
    jobs: [{name: 'hh-core-verified', status: 'completed', conclusion: 'success'}],
  }), false, 'Core alone cannot count as a completed migration');
  assert.equal(await decide([good, specialist], live, event, 2, {
    jobs: [
      {name: 'hh-core-verified', status: 'completed', conclusion: 'success'},
      {name: 'release-ready', status: 'completed', conclusion: 'failure'},
    ],
  }), false, 'legacy required release-ready failure must block merging');
  assert.equal(await decide([good, specialist], live, event, 2, {
    required: ['release-ready', 'hh-core-verified'],
  }), false, 'unknown mixed branch-protection state must block merging');
  assert.equal(await decide([good, specialist], live, event, 2, {
    required: [], 
  }), false, 'unprotected status list cannot authorize native merge');

  const slowOptional = {...specialist, name: 'HH benchmark public browser',
    path: '.github/workflows/hh-benchmark-public-browser.yml@refs/pull/42/merge',
    status: 'in_progress', conclusion: null};
  assert.equal(await decide([good, slowOptional], live, event, 2, {
    required: ['hh-merge-check'],
    jobs: [{name: 'hh-merge-check', status: 'completed', conclusion: 'success'}],
  }), true, 'optional diagnostic queued after the protected gate must not delay merge');
  const failedOptional = {...slowOptional, status: 'completed', conclusion: 'failure'};
  assert.equal(await decide([good, failedOptional], live, event, 2, {
    required: ['hh-merge-check'],
    jobs: [{name: 'hh-merge-check', status: 'completed', conclusion: 'success'}],
  }), true, 'non-required diagnostic failure cannot override the protected Core/Specialist gate');
  assert.equal(await decide([{...good, pull_requests: []}]), false, 'missing association fails closed');
  assert.equal(await decide([{...good, pull_requests: [{
    number: 42, head: {ref: live.head.ref, sha: 'c'.repeat(40)}, base: live.base
  }]}]), false, 'old source SHA cannot authorize new HEAD');
  assert.equal(await decide([{...good, pull_requests: [{
    number: 42, head: live.head, base: {ref: live.base.ref, sha: 'c'.repeat(40)}
  }]}]), true, 'old production base is not a source change when protected exact-HEAD CI passed');
  assert.equal(await decide([{...good, pull_requests: [{
    number: 42, head: live.head, base: {ref: 'unsafe-target', sha: base}
  }]}]), false, 'wrong production target cannot authorize ARM');
  assert.equal(await decide([{...good, pull_requests: [{
    number: 42, head: live.head, base: {ref: live.base.ref, sha: 'not-a-sha'}
  }]}]), false, 'malformed event base must not authorize ARM');
  assert.equal(await decide([good, specialist], {...live, draft: true}), false, 'Draft does not ARM');
  assert.equal(await decide([good, specialist], {...live, mergeable: false, mergeable_state: 'dirty'}), false,
    'conflicted PR does not ARM');
  assert.equal(await decide([good, specialist], live, {...event, payload: {
    workflow_run: {...event.payload.workflow_run, id: 999},
  }}), false, 'stale completion event cannot ARM');
  const historical = Array.from({length: 98}, (_, i) => ({
    ...good, id: 200 + i, pull_requests: [{number: 42,
      head: {ref: live.head.ref, sha: 'c'.repeat(40)}, base: live.base}],
  }));
  assert.equal(await decide([good, specialist, ...historical], live, event, 220), true,
    'more than 100 total historical runs does not hide current complete HEAD evidence');
  assert.equal(await decide(Array.from({length: 100}, (_, i) => ({
    ...good, id: 300 + i,
  })), live, event, 102), false, 'truncated current-head checks fail closed');
});

test('native AutoMerge skips synchronize; isolated janitor runs without duplicating early merge checks', () => {
  const native = workflow('hh-native-auto-merge.yml');
  const core = workflow('hh-pr-core-release.yml');
  const nativeEvents = native.split('  pull_request_target:\n')[1]?.split('  workflow_run:\n')[0];
  assert.ok(nativeEvents, 'native PR onboarding trigger must exist');
  assert.match(nativeEvents, /types: \[synchronize, closed\]/);
  assert.doesNotMatch(nativeEvents, /opened|reopened|ready_for_review/,
    'premature native AutoMerge callbacks waste Actions before the exact-head Core result');
  assert.ok(native.includes("github.event.action == 'closed'"),
    'close wakes the trusted janitor for orphaned queued checks');
  assert.ok(native.includes("github.event.action != 'closed'"),
    'close must never wake auto-merge readiness');
  assert.ok(native.includes('  prune-head:'), 'synchronize must wake only a scoped janitor');
  assert.ok(native.includes("github.event.action == 'synchronize'"));
  assert.match(native, /^  workflow_run:\s*$/m);
  assert.ok(native.includes("      - 'HH PR core release gate'"),
    'successful exact-HEAD Core CI must still wake the trusted native listener');
  const enable = native.split('  enable:\n')[1]?.split('  recover-interrupted-core:\n')[0];
  assert.ok(enable?.includes("github.event.workflow_run.conclusion == 'success'"));
  assert.ok(enable.includes("github.event.action != 'synchronize'"),
    'new PR HEAD must not trigger auto-merge before green required Core');
  assert.ok(enable.includes("completedRunId && !observed.some(run => run.id === completedRunId)"),
    'the current source run association must not be weakened');
  const recovery = native.split('  recover-interrupted-core:\n')[1]?.split('  prune-head:\n')[0] ?? '';
  assert.match(recovery,/contains\(fromJSON\('\["timed_out","startup_failure"\]'\), github\.event\.workflow_run\.conclusion\)/,
    'recovery runner is reserved for infrastructure interruptions');
  assert.doesNotMatch(recovery,/workflow_run\.conclusion != 'success'/,
    'ordinary code failures must not allocate a retry runner');
  assert.ok(enable.includes('["hh-merge-check", ["hh-merge-check"]]'), 'unified gate must be recognized');
  assert.match(core, /types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/,
    'Core CI MUST still rerun for every source push');
  assert.doesNotMatch(enable, /--admin|--force|checkout@|continue-on-error:/);
});

test('post-migration live gate keeps independent specialists without a third runner hop',()=>{
  const source=workflow('hh-pr-core-release.yml');
  const gate=source.match(/^  hh-merge-check:\s*\n([\s\S]*?)(?=^  hh-eslint-repair:)/m)?.[1];
  assert.ok(gate);
  assert.match(gate,/^    needs: \[scope\]$/m);
  assert.match(gate,/ci-specialist-aggregate\.mjs/);
  assert.match(gate,/steps\.specialist_route\.outputs\.route == 'FULL'/);
  assert.doesNotMatch(gate,/needs\.code/);
  assert.match(gate,/Fail closed if mandatory Core failed/);
  assert.match(gate,/Confirm one-runner Core and independent specialist release evidence/);
  assert.doesNotMatch(source,/^  hh-core-verified:|^  release-ready:|^  hh-specialists-verified:|^  hh-specialist:/m);
});

test('native AutoMerge bounded CI pagination handles 100+ current runs safely',async()=>{
  const native=readFileSync('.github/workflows/hh-native-auto-merge.yml','utf8');
  const begin=native.indexOf('          script: |\n',native.indexOf('  enable:\n'));
  const end=native.indexOf('      - name: Enable native auto-merge for this exact head',begin);
  assert.ok(begin>0&&end>begin,'missing trusted preflight');
  const code=native.slice(begin+'          script: |\n'.length,end).split('\n')
    .map(line=>line.startsWith('            ')?line.slice(12):line).join('\n');
  const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
  const preflight=new AsyncFunction('github','core','context',code);
  const full='andylitvinov-design/books', head='a'.repeat(40), base='b'.repeat(40);
  const pr={number:42,state:'open',draft:false,mergeable:true,mergeable_state:'clean',
    base:{ref:'codex/public-book-library',sha:base},
    head:{sha:head,ref:'feature/forty-two',repo:{full_name:full}}};
  const makeRun=(id,name,workflowId,conclusion='success',associatedHead=head,associatedBase=base)=>({
    id,name,workflow_id:workflowId,event:'pull_request',head_branch:pr.head.ref,
    head_sha:'f'.repeat(40),path:'.github/workflows/'+(workflowId===1?'hh-pr-core-release.yml':'other.yml')+'@refs/pull/42/merge',
    status:'completed',conclusion,created_at:new Date(1800000000000-id*1000).toISOString(),
    pull_requests:[{number:42,head:{ref:pr.head.ref,sha:associatedHead},
      base:{ref:pr.base.ref,sha:associatedBase}}]
  });
  const coreRun=makeRun(1,'HH PR core release gate',1);
  const specialist=makeRun(2,'Mandatory focused browser QA',2);
  const current=[coreRun,specialist,
    ...Array.from({length:98},(_,i)=>makeRun(i+3,'Workflow '+i,i+3))];
  const prior=makeRun(200,'Prior SHA',200,'success','c'.repeat(40));
  async function decide(pages,totals) {
    const calls=[],outputs={},notes=[];
    const gh={rest:{
      pulls:{get:async()=>({data:pr}),list:async()=>({data:[pr]})},
      actions:{
        listWorkflowRunsForRepo:async args=>{
          calls.push(args);
          const index=args.page-1;
          return {data:{total_count:totals[index]??totals[0],
            workflow_runs:pages[index]??[]}};
        },
        listJobsForWorkflowRun:async()=>({data:{total_count:3,jobs:[
          {name:'hh-core-verified',status:'completed',conclusion:'success'},
          {name:'hh-specialist',status:'completed',conclusion:'success'},
          {name:'release-ready',status:'completed',conclusion:'success'},
        ]}}),
      },
      repos:{getBranch:async()=>({data:{protected:true,protection:{
        required_status_checks:{contexts:['release-ready']}}}})},
    }};
    const context={repo:{owner:'andylitvinov-design',repo:'books'},eventName:'pull_request_target',
      payload:{pull_request:pr}};
    await preflight(gh,{info:message=>notes.push(message),
      setOutput:(key,value)=>outputs[key]=value},context);
    return {ok:outputs.eligible==='true',calls,notes};
  }
  const valid=await decide([current,[prior]],[101,101]);
  assert.equal(valid.ok,true,'second page should complete current HEAD evidence');
  assert.deepEqual(valid.calls.map(c=>c.page),[1,2]);
  const movedBase=makeRun(1,'HH PR core release gate',1,'success',head,'e'.repeat(40));
  const independentProductionAdvance=await decide(
    [[movedBase,specialist,...current.slice(2)],[prior]],[101,101]);
  assert.equal(independentProductionAdvance.ok,true,
    'a successful exact-HEAD Core and hh-merge-check must not disappear after PR base SHA advances');
  const changedHead=makeRun(1,'HH PR core release gate',1,'success','e'.repeat(40),'e'.repeat(40));
  const invalidSource=await decide(
    [[changedHead,specialist,...current.slice(2)],[prior]],[101,101]);
  assert.equal(invalidSource.ok,false,
    'wrong source HEAD cannot qualify even if old production SHA matches');

  const failedOptionalRun={...makeRun(199,'HH benchmark public browser',199,'failure'),
    path:'.github/workflows/hh-benchmark-public-browser.yml@refs/pull/42/merge'};
  const failed=await decide([current,[failedOptionalRun,prior]],[102,102]);
  assert.equal(failed.ok,true,'non-required second-page diagnostic does not block the protected gate');
  const incomplete=await decide([current,[]],[102,102]);
  assert.equal(incomplete.ok,false,'missing second page is not success');
  const tooMany=await decide([current,current,current],[401,401,401]);
  assert.equal(tooMany.ok,false,'three full source HEAD pages with more data must fail closed');
  assert.deepEqual(tooMany.calls.map(c=>c.page),[1,2,3]);
  assert.ok(tooMany.notes.some(s=>s.includes('beyond bounded CI pages')));
});

test('retired status migration check is absent and protected merge still checks Core and specialists',()=>{
  assert.equal(existsSync(join(root,'.github','workflows','hh-loose-release-ready-once.yml')),false);
  const prune=workflow('hh-ci-stale-run-prune.yml');
  assert.doesNotMatch(prune,/HH_STATUS_MIGRATION_ONE_TIME|--method PATCH/);
  const native=workflow('hh-native-auto-merge.yml');
  assert.match(native,/hh-merge-check/);
  assert.match(native,/hh-specialist/);
});

test('Messages visual PR gate skips installs but preserves manual full-browser quality',()=>{
  const s=workflow('hh-messages-wellness-browser.yml');
  assert.match(s,/^  pull_request:/m);
  assert.match(s,/node --check scripts\/verify-messages-wellness-browser\.mjs/);
  for (const step of [
    '- name: Stage checksum-verified FFmpeg before npm lifecycle',
    '- run: npm ci --no-audit --no-fund',
    '- name: Materialize checksum-verified FFmpeg for package runtime',
  ]) {
    const at=s.indexOf(step);
    assert.ok(at>=0, 'missing manual QA prerequisite: '+step);
    assert.ok(s.slice(at,at+190).includes("\n        if: github.event_name != 'pull_request'"),
      'ordinary PR must not install browser dependencies: '+step);
  }
  assert.match(s,/node scripts\/verify-messages-wellness-browser\.mjs/);
  assert.match(s,/if: github.event_name != 'pull_request'\n        run: npm run build/);
});
test('single hh-merge-check cannot pass failed Core or unvalidated specialist on this SHA', () => {
  const source=workflow('hh-pr-core-release.yml');
  const gate=source.match(/^  hh-merge-check:\s*\n([\s\S]*?)(?=^  hh-eslint-repair:)/m)?.[1];
  assert.ok(gate,'single required status must exist following admin readback');
  assert.match(gate,/^    name: hh-merge-check$/m);
  assert.match(gate,/^    needs: \[scope\]$/m);
  assert.match(gate,/^    if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false\) \}\}$/m);
  for(const required of ['SCOPE_RESULT','PR_DRAFT','HH_EVENT_HEAD_SHA','HH_TRUSTED_BASE_SHA'])
    assert.ok(gate.includes(required),'missing fail-closed '+required);
  assert.match(gate,/\[\[ "\$EVENT_NAME" == pull_request && "\$PR_DRAFT" != true && "\$SCOPE_RESULT" == success \]\]/);
  assert.match(gate,/ci-specialist-aggregate\.mjs/);
  assert.match(gate,/Unified Core gate passed/);
  assert.doesNotMatch(gate,/npm ci|npm run build|continue-on-error/);
  assert.doesNotMatch(source,/^  release-ready:|^  hh-core-verified:|^  hh-specialist:/m);
});

test('missing Core recovery uses genuine Ready, and failed Core makes required job red',()=>{
  const source=workflow('hh-pr-core-release.yml');
  const match=source.match(/^  pull_request:\s*\n([\s\S]*?)(?=^  merge_group:)/m);
  assert.ok(match,'Core must stay attached to a genuine PR event');
  assert.match(match[1],/\bready_for_review\b/,'signed Draft-to-Ready must create genuine PR CI');
  assert.doesNotMatch(match[1],/\bedited\b/,'PR title/body edits must not allocate a full CI wave');
  assert.match(match[1],/branches: \['codex\/public-book-library'\]/);
  assert.doesNotMatch(match[1],/paths:|paths-ignore:/,
    'required CI must not be skipped by a path filter');
  const scope=source.split(/^  scope:/m)[1]?.split(/^  hh-merge-check:/m)[0]??'';
  const gate=source.split(/^  hh-merge-check:/m)[1]?.split(/^  hh-eslint-repair:/m)[0]??'';
  assert.match(scope,/github\.event\.pull_request\.draft == false/,
    'real scope must execute on a non-draft Ready PR');
  assert.match(gate,/^    if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false\) \}\}/m,
    'required status cannot skip a failed Core job');
  assert.match(gate,/\[\[ "\$EVENT_NAME" == pull_request && "\$PR_DRAFT" != true && "\$SCOPE_RESULT" == success \]\]/);
  assert.match(gate,/ci-specialist-aggregate\.mjs/);
  assert.doesNotMatch(gate,/continue-on-error:\s*true/);
});

test('short Core orchestration retains protected, trusted specialist validation in one runner', () => {
  const source = workflow('hh-pr-core-release.yml');
  const scope = source.split(/^  scope:\s*$/m)[1]?.split(/^  hh-merge-check:\s*$/m)[0] ?? '';
  const gate = source.split(/^  hh-merge-check:\s*$/m)[1]?.split(/^  hh-eslint-repair:\s*$/m)[0] ?? '';
  assert.match(scope, /^    runs-on: ubuntu-24\.04$/m);
  assert.match(scope, /^    timeout-minutes: 45$/m);
  assert.ok(gate.includes("&& 'ubuntu-slim' || 'ubuntu-24.04' }}"),
    'FULL, DOCK and unknown routes retain standard Ubuntu');
  assert.match(gate, /^    needs: \[scope\]$/m);
  assert.match(gate, /^    if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false\) \}\}$/m);
  assert.match(gate,/\[\[ "\$EVENT_NAME" == pull_request && "\$PR_DRAFT" != true && "\$SCOPE_RESULT" == success \]\]/);
  assert.match(gate, /Classify specialist with immutable tested-BASE policy/);
  assert.match(gate, /Validate exact-head risk and required specialist workflows/);
  assert.match(gate, /Unified Core gate passed/);
  assert.equal((source.match(/^  hh-merge-check:/gm)??[]).length,1);
  assert.doesNotMatch(source,/^  hh-specialist:/m);
});

test('required hh-merge-check uses route-scoped public runner without third job and rejects failed Core', () => {
  const source = workflow('hh-pr-core-release.yml');
  const gate = source.split(/^  hh-merge-check:/m)[1]?.split(/^  hh-eslint-repair:/m)[0] ?? '';
  assert.ok(gate, 'protected check name must be retained');
  assert.match(gate, /^    name: hh-merge-check$/m);
  assert.match(gate, /^    needs: \[scope\]$/m);
  assert.match(gate, /^    if: \$\{\{ !cancelled\(\) && \(github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false\) \}\}$/m);
  assert.match(gate, /'ubuntu-slim' \|\| 'ubuntu-24\.04'/m);
  assert.match(gate, /&& 12 \|\| 45/);
  assert.match(gate,/\[\[ "\$EVENT_NAME" == pull_request && "\$PR_DRAFT" != true && "\$SCOPE_RESULT" == success \]\]/);
  assert.match(gate, /ci-specialist-aggregate\.mjs/);
  assert.doesNotMatch(gate, /continue-on-error:\s*true/);
});

test('universal actionlint and Guard use lightweight runner without weakening exact-head audits', () => {
  const lint = workflow('hh-actionlint.yml');
  const guard = workflow('hh-pr-sweep-guard.yml');
  const core = workflow('hh-pr-core-release.yml');
  const lintJob = lint.split(/^  validate-workflows:\s*$/m)[1];
  const guardJob = guard.split(/^  guard-unit:\s*$/m)[1];
  assert.ok(lintJob && guardJob);
  assert.match(lintJob, /^    runs-on: ubuntu-slim$/m);
  assert.match(guardJob, /^    runs-on: ubuntu-slim$/m);
  assert.match(lint, /fetch-depth: 2/);
  assert.doesNotMatch(lint, /fetch-depth: 0/);
  assert.ok(lint.includes('git fetch --quiet --no-tags --depth=1 origin "$BASE_SHA"'));
  assert.ok(lint.includes('git rev-parse HEAD^2'));
  assert.ok(lint.includes('actionlint -shellcheck= -color'));
  assert.ok(lint.includes('actionlint -color "${files[@]}"'));
  assert.ok(guard.includes('npm ci --prefix lib/ci/fast-ui-parser --ignore-scripts --no-audit --no-fund'));
  assert.ok(guard.includes('node --test tests/pr-sweep-guard.test.mjs'));
  assert.doesNotMatch(guard, /github\.event\.pull_request\.head\.sha \|\| github\.sha/);
  assert.match(core.split(/^  scope:\s*$/m)[1].split(/^  hh-merge-check:\s*$/m)[0], /^    runs-on: ubuntu-24\.04$/m);
  for(const s of [lint,guard]) assert.doesNotMatch(s,/continue-on-error:\s*true/);
});

test('Core restores production-only media/Next/TypeScript caches without PR cache publication', () => {
  const core = workflow('hh-pr-core-release.yml');
  const producer = workflow('hh-static-image-cost-guard.yml');
  const coreJob = core.split(/^  scope:\s*$/m)[1]?.split(/^  hh-merge-check:\s*$/m)[0] ?? '';
  const producerJob = producer.split(/^  static-image-cost-guard:\s*$/m)[1] ?? '';
  for (const id of ['hh-core-media-v1-', 'hh-core-next-v2-']) {
    assert.ok(coreJob.includes(id), 'Core lacks trusted cache key ' + id);
    assert.ok(producerJob.includes(id), 'production producer lacks the identical key ' + id);
    const a = coreJob.split('\n').find(line => line.includes('key: ' + id))?.trim();
    const b = producerJob.split('\n').find(line => line.includes('key: ' + id))?.trim();
    assert.ok(a && b && a === b, 'cache identity mismatch for ' + id);
  }
  assert.match(coreJob, /actions\/cache\/restore@v4/);
  // The TS incremental cache is safe only when seeded by the same protected
  // production cache as Next. A candidate PR must never save shared caches.
  const compilerPath = /^          path: \|\n            \.next\/cache\n            tsconfig\.tsbuildinfo$/m;
  assert.match(coreJob, compilerPath, 'Core must restore TS + Next together');
  assert.match(producerJob, compilerPath, 'protected production must seed TS + Next together');
  assert.match(coreJob, /id: ci_trusted_next_cache/);
  assert.match(producerJob, /id: ci_next_cache/);
  assert.doesNotMatch(coreJob, /actions\/cache\/save@v4|uses: actions\/cache@v4/, 'candidate PR must not publish shared caches');
  assert.match(coreJob, /run: npm run build/, 'preserve mandatory exact-HEAD full Next build');
  assert.match(producerJob, /actions\/cache\/save@v4/);
  assert.match(producerJob, /node scripts\/generate-scenario-melodies\.mjs --check/);
  assert.match(producerJob, /node --test tests\/mandala-scenario-audio\.test\.mjs/);
  assert.match(producerJob, /github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/codex\/public-book-library'/);
  assert.match(producerJob, /run: npm run build/, 'production seed must include real successful Next build');
});


// pull_request.synchronize has no push-style before/after. Keep genuine QA,
// but cancel obsolete first-attempt runners after the PR HEAD advances.
test('seven costly PR workflows cancel obsolete first-attempt HEAD without push-only fields', () => {
  for (const file of ["hh-alchemy-mobile-acceptance.yml","hh-assessment-quality.yml","hh-billing-isolated.yml","hh-messenger-mobile-release.yml","hh-messenger-notification-build.yml","hh-private-audio-e2e.yml","practice-visual-browser.yml"]) {
    const source = workflow(file);
    const match = /^concurrency:\n  group: ([^\n]+)\n  cancel-in-progress: ([^\n]+)/m.exec(source);
    assert.ok(match, file + ': root concurrency block is required');
    assert.ok(match[1].includes("github.run_attempt == 1") && match[1].includes("format('pr-{0}'"), file + ': stable PR lease required');
    assert.ok(match[2].includes("github.run_attempt == 1") && match[2].includes("github.event.action == 'synchronize'"), file + ': first-attempt synchronize only');
    assert.doesNotMatch(match[2], /github\.event\.(?:before|after)/, file + ': push-only fields never cancel PR runs');
  }
});


// CI-only planner and its deterministic contracts do not touch Next runtime.
// Real production-path changes still route through full Core/Specialist checks.
test('Public Services planner/source test stay in the narrow Core CI-only lane', () => {
  const core = workflow('hh-pr-core-release.yml');
  const scope = core.split(/^  scope:/m)[1]?.split(/^  hh-merge-check:/m)[0] || '';
  for (const name of ['scripts/ci-public-services-plan.mjs', 'tests/ci-public-services-plan.test.mjs']) {
    assert.ok(scope.includes(name + '|\\'), 'CI-only route missing for ' + name);
  }
  assert.match(core, /name: hh-merge-check/, 'required protected gate is not optional');
  assert.match(core, /needs: \[scope\]/, 'required gate waits on real Core');
  assert.match(core, /ci-specialist-aggregate\.mjs/, 'real independent Specialist remains mandatory');
});

test('App R1 shared banner job runs BOTH real preinstalled Playwright engines only when applicable',()=>{
  const source=workflow('hh-app-r1.yml');
  const section=source.split('  course-banner-browser:\n')[1]?.split('\n  database:\n')[0];
  assert.ok(section,'course-banner-browser must exist');
  assert.match(section,/runs-on: \$\{\{ needs\.impact\.outputs\.banner == 'true' && 'ubuntu-24\.04' \|\| 'ubuntu-slim' \}\}/);
  assert.match(section,/timeout-minutes: 15/);
  assert.doesNotMatch(section,/^    strategy:|matrix\.browser/m);
  for(const engine of ['chromium','webkit']) {
    assert.ok(section.includes('run_engine '+engine+' & '+engine+'_pid=$!'));
    assert.ok(section.includes('wait "$'+engine+'_pid" ||'));
  }
  assert.ok(section.includes('exit "$status"'));
  assert.match(section,/if: needs\.impact\.outputs\.banner != 'true'/);
  assert.match(section,/if: needs\.impact\.outputs\.banner == 'true'/);
  assert.match(section,/mcr\.microsoft\.com\/playwright:v1\.63\.0-noble/);
  assert.match(section,/docker run --rm --init --ipc=host --network none/);
  assert.match(section,/-e HH_TEST_BROWSER="\$browser"/);
  assert.match(section,/node tests\/course-banner\/browser\.mjs/);
  assert.match(section,/PLAYWRIGHT_BROWSERS_PATH/);
  assert.doesNotMatch(section,/^\s+.*\/bin\/playwright install --with-deps/m);
  assert.doesNotMatch(section,/continue-on-error:\s*true/);
});
test('Tantra keeps real 1.64.0 Chromium/WebKit acceptance with preinstalled Noble image',()=>{
  const s=workflow('tantra-testimonials.yml');
  assert.match(s,/runs-on: ubuntu-24\.04/);
  assert.match(s,/image: mcr\.microsoft\.com\/playwright:v1\.64\.0-noble/);
  assert.match(s,/defaults:\s*\n\s*run:\s*\n\s*shell: bash/);
  assert.match(s,/@playwright\/test@1\.64\.0/);
  assert.match(s,/PLAYWRIGHT_BROWSERS_PATH/);
  assert.match(s,/for \(const \[name, engine\] of \[\['chromium', chromium\], \['webkit', webkit\]\]\)/);
  assert.match(s,/await engine\.launch\(\{headless:true,timeout:15000\}\)/);
  assert.match(s,/node scripts\/verify-tantra-testimonials\.mjs/);
  assert.match(s,/npm run build/);
  assert.doesNotMatch(s,/^\s+.*\/bin\/playwright install --with-deps/m);
  assert.doesNotMatch(s,/continue-on-error:\s*true/);
});


test('billing specialist avoids repeated global TypeScript with all dedicated payment/RLS checks retained',()=>{
  const billing=workflow('hh-billing-isolated.yml');
  const core=workflow('hh-pr-core-release.yml');
  assert.doesNotMatch(billing,/^      - '\.github\/workflows\/hh-billing-isolated\.yml'$/m);
  assert.doesNotMatch(billing,/\bnpx tsc --noEmit\b/);
  for(const test of ['tests/video-credits-postgres.integration.mjs',
    'tests/square-ledger-isolated.integration.mjs',
    'tests/service-square-api-cart.test.mjs', 'npm run test:billing:db']) {
    assert.ok(billing.includes(test),'payment and SQL/RLS coverage must stay: '+test);
  }
  assert.match(core,/run: npm run build/);
  assert.match(core,/node scripts\/ci-source-preflight\.mjs/);
  assert.match(core,/^  hh-merge-check:/m);
  assert.match(core,/^    needs: \[scope\]$/m);
});


test('only the reviewed PR-loss README can enter the CI-only fast lane', () => {
  const core=workflow('hh-pr-core-release.yml');
  const scope=core.split('# CI-only allowlist is exact')[1]?.split('*) ci_only=false')[0]||'';
  assert.ok(scope.includes('README.PR-LOSS-TELEMETRY.md|\\'), 'reviewed nonruntime report README can skip Next build');
  assert.ok(!scope.includes('README.*'), 'unreviewed root README variants must remain strict');
  assert.ok(core.includes("steps.diff.outputs.ci_only != 'true'"), 'full Next build remains for non-CI changes');
});

test('four high-traffic specialist workflows cancel obsolete PR HEADs only',()=>{
  const entries=[
    ['compact-lead-capture-ci.yml','hh-dedupe-compact-lead'],
    ['hh-central-telegram.yml','hh-dedupe-central-telegram'],
    ['hh-owner-ai-telegram.yml','hh-dedupe-owner-ai-telegram'],
    ['home-locale-switch.yml','hh-dedupe-home-locale'],
  ];
  const unique=new Set();
  for(const [name,prefix] of entries){
    const s=workflow(name);
    assert.match(s,/^  pull_request:/m,'original specialist PR test owner must remain');
    assert.equal((s.match(/^concurrency:$/gm)||[]).length,1,'one root gate for '+name);
    const group='group: '+prefix+"-${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
    assert.ok(s.includes(group),'PR-scoped first-attempt lease missing for '+name);
    assert.ok(!unique.has(prefix));unique.add(prefix);
    assert.ok(s.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"),
      'only new source SHA may cancel old PR HEAD; manual and push remain independent');
    assert.doesNotMatch(s,/^  cancel-in-progress: true$/m, 'unconditional cancellation is forbidden');
  }
});


test('Public Services reuses exact production compiler and scenario caches without bypassing candidate build or ancestry',()=>{
  const s=workflow('hh-public-services-production.yml');
  const p=workflow('hh-static-image-cost-guard.yml');
  const local=s.indexOf('name: Restore PR-isolated Next.js compiler cache');
  const shared=s.indexOf('name: Restore protected production compiler cache on PR-local miss');
  const media=s.indexOf('name: Restore protected production scenario music for browser build');
  const build=s.indexOf('name: Production build and public browser acceptance');
  assert.ok(local>=0 && local<shared && shared<media && media<build);
  const sharedBlock=s.slice(shared,media);
  assert.ok(sharedBlock.includes("steps.next_cache.outputs.cache-matched-key == ''"));
  assert.ok(sharedBlock.includes("github.event.pull_request.base.ref == 'codex/public-book-library'"));
  assert.match(sharedBlock,/path: \|\n\s+\.next\/cache\n\s+tsconfig\.tsbuildinfo/);
  for(const [prefix,section] of [['hh-core-next-v2-',sharedBlock],['hh-core-media-v1-',s.slice(media,build)]]){
    const key=p.split('\n').find(line=>line.includes('key: '+prefix))?.trim();
    assert.ok(key&&section.includes(key),'identical protected cache key '+prefix);
    assert.match(section,/actions\/cache\/restore@v4/);
    assert.doesNotMatch(section,/actions\/cache\/save@v4|restore-keys:/);
  }
  assert.ok(s.includes('npm_lifecycle_event=prebuild node scripts/generate-soft-ocean-melody.mjs &&'));
  assert.ok(s.includes('!s.preprebuild && !s.postprebuild && !s.postbuild'));
  assert.ok(s.includes('./node_modules/.bin/next build --no-lint'));
  assert.ok(s.includes('else\n              npm run build\n            fi'));
  assert.ok(s.includes('if [[ "$EVENT_BASE_SHA" == "$tested_base" ]]; then\n            relation=identical\n          else'));
  assert.ok(s.includes('x.behind_by!==0||x.base_commit?.sha!==process.env.EVENT_BASE_SHA||x.merge_base_commit?.sha!==process.env.EVENT_BASE_SHA'));
  assert.ok(s.includes('mapfile -t tested_parents'));
});

test('Coach and Site Video CI-only classifiers keep exact policy contracts executable',()=>{
 const core=workflow('hh-pr-core-release.yml'),video=workflow('site-video-browser.yml');
 const scope=core.split('# CI-only allowlist is exact')[1]?.split('*) ci_only=false')[0]||'';
 for(const name of ["lib/ci/coach-only-impact.mjs","tests/ci-coach-only-impact.test.mjs","scripts/ci-site-video-scope.mjs","tests/ci-site-video-scope.test.mjs"])assert.ok(scope.includes(name+'|\\'),name);
 assert.match(core,/node --test[^\n]*tests\/ci-coach-only-impact\.test\.mjs/);
 assert.match(video,/node --test tests\/ci-site-video-scope\.test\.mjs/);
});


test('Core lint narrows only immutable BASE-proven additive prebuild test registrations',async()=>{
  const {classifyPackageImpact}=await import('../lib/ci/specialist-aggregate.mjs');
  const before={name:'fixture',scripts:{prebuild:'npm run test:coaching:release',lint:'eslint .','test:coaching:release':'node --test tests/coach-old.test.mjs'},dependencies:{next:'15.5.21'}};
  const after=structuredClone(before); after.scripts['test:coaching:release']+=' tests/coach-new.test.mjs';
  const changed=['package.json','tests/coach-new.test.mjs','components/example.tsx'];
  const classify=(value,paths=changed)=>classifyPackageImpact({changed:paths,basePackage:JSON.stringify(before),currentPackage:JSON.stringify(value)}).mode;
  assert.equal(classify(after),'core');
  assert.equal(classify(after,[...changed,'package-lock.json']),'full');
  assert.equal(classify(after,['package.json']),'full');
  for(const mutate of [x=>x.scripts.lint='echo skipped',x=>x.dependencies.next='15.5.22',x=>x.scripts.prebuild='echo skipped',x=>x.scripts['test:coaching:release']='node --test tests/coach-new.test.mjs',x=>x.scripts['test:coaching:release']+=' && echo changed']){
    const candidate=structuredClone(after); mutate(candidate); assert.equal(classify(candidate),'full');
  }
  const step=workflow('hh-pr-core-release.yml').split('id: changed_lint')[1].split('      - name: Mobile Dock')[0];
  assert.ok(step.includes('git show "$BASE_SHA:lib/ci/specialist-aggregate.mjs"'));
  assert.ok(step.includes("impact.mode!=='core'"));
  assert.ok(step.includes('git diff --no-renames --name-only -z'));
  assert.ok(step.includes('manifest_touched=true'));
  assert.match(step,/else\s+full_lint=true/);
  assert.ok(step.includes('npm run lint'));
  assert.ok(step.includes('npx --no-install eslint "${files[@]}"'));
});
