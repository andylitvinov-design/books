import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePrTrigger, matchesTrigger, trustedConditionalJobs } from '../lib/ci/specialist-aggregate.mjs';
import { sourceOnlyTests, sourceOnlyDiff, sourceOnlyCheckout } from '../scripts/ci-specialist-source-only.mjs';

const workflow = (name) => readFileSync(new URL('../.github/workflows/' + name, import.meta.url), 'utf8');

test('shared coaching audio suite retains therapy source, archive and database coverage', () => {
  const source=workflow('hh-coach-audio-contract.yml');
  const trigger=parsePrTrigger(source,'hh-coach-audio-contract.yml');
  for(const path of ['lib/coaching/anti-stress-runs.mjs','lib/app/anti-stress-runs.js','app/api/app/anti-stress/session/route.js','components/app/anti-stress-archive.jsx','tests/anti-stress-export.test.mjs','tests/anti-stress-rls-isolated.sql','supabase/migrations/20261128124824_hh_coaching_bound_run_storage_v1_20261128.sql','supabase/migrations/20261130162459_hh_anti_stress_shared_credential_storage.sql','lib/coaching/coach-audio-profiles.mjs','lib/coaching/logical-course-clock-engine.mjs'])
    assert.equal(matchesTrigger(trigger,[path]),true,path);
  for(const suite of ['anti-stress-export.test.mjs','anti-stress-relay-entry.test.mjs','anti-stress-private-memory.test.mjs','anti-stress-therapy-course.test.mjs','anti-stress-runs.test.mjs','anti-stress-archive.test.mjs','anti-stress-gemini-mint.test.mjs','anti-stress-trusted-live-connection.test.mjs','clarity-course-clock.test.mjs','my-page-courses.test.mjs','coach-audio-profiles.test.mjs','my-coach-gemini-live-session-playback.test.mjs','anti-stress-rls-isolated.sql'])
    assert.ok(source.includes(suite),suite);
  assert.match(source,/ANTI_STRESS_RLS_SYNTHETIC_PASS/);
  const policyPath='tests/ci-workflow-globs.test.mjs';
  const target='codex/public-book-library';
  const ownPath='.github/workflows/hh-coach-audio-contract.yml';
  // Core executes this exact shared routing contract on every CI-policy diff.
  // Do not allocate a separate audio/therapy/Postgres job for the contract alone.
  assert.equal(matchesTrigger(trigger,[policyPath],target),false);
  assert.equal(matchesTrigger(trigger,[ownPath],target),true);
  for(const owned of ['lib/coaching/gemini-live-transport.mjs',
    'app/api/app/anti-stress/session/route.js','tests/anti-stress-rls-isolated.sql',
    'supabase/migrations/20261130162459_hh_anti_stress_shared_credential_storage.sql']){
    assert.equal(matchesTrigger(trigger,[owned,policyPath],target),true,owned);
  }
  const core=workflow('hh-pr-core-release.yml');
  assert.ok(matchesTrigger(parsePrTrigger(core),[policyPath],target));
  assert.ok(core.includes('node --test tests/ci-workflow-globs.test.mjs'));
  assert.match(core,/tests\/ci-\*/);
});

test('My Progress retains required production push and targeted PR source checks', () => {
  const s = workflow('hh-my-progress-release.yml');
  assert.ok(s.includes("      - 'app/**/app/my-progress/**'"));
  assert.ok(!s.includes("      - 'app/**/app/**/page.jsx'"));
  assert.doesNotMatch(s, /\[\[\.\.\.path\]\]/);
  assert.doesNotMatch(s, /codex\/my-progress-unified-history-20261028/);
  assert.match(s, /^  pull_request:/m);
  assert.match(s, /^  push:/m);
});

test('Practitioner editor validates dynamic routes without spurious push trigger', () => {
  const s = workflow('practice-visual-services.yml');
  assert.ok(s.includes("      - 'app/api/app/practice/**'"));
  assert.ok(s.includes("      - 'app/api/app/services/**'"));
  assert.ok(!s.includes("      - 'app/api/app/**/route.js'"));
  assert.ok(!s.includes("      - 'components/app/messages-simple-inbox.module.css'"));
  assert.match(s, /'app\/\*\*\/practice\/page\.jsx'/);
  assert.doesNotMatch(s, /app\/api\/app\/\[\.\.\.path\]/);
  assert.doesNotMatch(s.split(/^permissions:/m)[0], /^  push:/m);
  assert.match(s, /^  pull_request:/m);
});

test('every CI YAML is structurally checked; touched workflows keep strict ShellCheck', () => {
  const s = workflow('hh-actionlint.yml');
  assert.match(s, /find \.github\/workflows -type f/);
  assert.match(s, /actionlint -shellcheck= -color/);
  assert.match(s, /actionlint -color "\$\{files\[@\]\}"/);
  assert.match(s, /'\.github\/workflows\/\*\*'/);
  assert.doesNotMatch(s, /continue-on-error:\s*true/);
});


test('actionlint checks every tracked workflow without checking out public media', () => {
  const lint = workflow('hh-actionlint.yml');
  const checkout = lint.split('      - uses: actions/checkout@v4')[1]
    ?.split('      - name: Pin exact PR event base')[0];
  assert.ok(checkout, 'exact shallow checkout must remain');
  assert.match(checkout, /fetch-depth: 2/);
  const sparse = checkout.split('sparse-checkout: |')[1]?.trim().split('\n').map(line => line.trim());
  assert.deepEqual(sparse, ['.github', 'scripts', 'tests', 'lib/ci', 'lib/youtube', 'app/qa/youtube-phone']);
  assert.match(lint, /git ls-tree -r --name-only -z HEAD -- \.github\/workflows\//);
  assert.match(lint, /Missing tracked workflow:/);
  assert.match(lint, /Workflow inventory mismatch/);
  assert.match(lint, /git diff --name-only -z "\$BASE_SHA" HEAD -- '\.github\/workflows\/'/);
  assert.match(lint, /actionlint -shellcheck= -color/);
  assert.match(lint, /actionlint -color "\$\{files\[@\]\}"/);
});

test('actionlint does not rerun Core Git fixtures on the constrained slim runner', () => {
  const lint = workflow('hh-actionlint.yml');
  const fast = lint.split('      - name: Fast zero-install CI policy contracts')[1]
    ?.split('      - name: Install checksum-verified actionlint')[0];
  assert.ok(fast, 'fast deterministic ESLint contract must remain');
  assert.match(fast, /node --test tests\/ci-deterministic-eslint-repair\.test\.mjs/);
  assert.doesNotMatch(fast, /node --test tests\/pr-fast-lane\.test\.mjs/,
    'synthetic Git topology fixtures must run once under mandatory Core, not twice on ubuntu-slim');
  assert.match(workflow('hh-pr-core-release.yml'), /node --test tests\/pr-fast-lane\.test\.mjs/,
    'Core must retain the complete fail-closed topology regression');
  assert.match(lint, /actionlint -shellcheck= -color/);
  assert.match(lint, /actionlint -color "\$\{files\[@\]\}"/);
  assert.doesNotMatch(lint, /continue-on-error:\s*true/);
});

test('deleted workflow-only changes cannot hide an unverified YAML removal', () => {
  const s = workflow('hh-actionlint.yml');
  assert.match(s, /git diff --no-renames --name-status -z/);
  assert.match(s, /saw_deletion=true/);
  assert.ok(s.includes('[[ -n "$filename" && "$status" == D ]] || deleted_only=false'));
  assert.match(s, /\[\[ "\$deleted_only" == true \]\]/);
  assert.match(s, /Workflow filter triggered but no changed YAML is available; refusing unverified changes/);
  assert.match(workflow('hh-pr-core-release.yml'), /BASE_SHA:.*github.event.pull_request.base.sha/);
});

test('Portrait PR runs focused current contracts while the old synthetic DB/browser matrix is manual-only',()=>{
  const s=workflow('hh-portrait-mobile-browser.yml');
  const dollar=String.fromCharCode(36);
  assert.match(s,/^  pull_request:\s*\n    types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/m);
  assert.ok(s.includes('group: hh-portrait-mobile-'+dollar+"{{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"));
  assert.ok(s.includes('cancel-in-progress: '+dollar+"{{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"));
  assert.ok(s.includes("  synthetic-mobile:\n    if: "+dollar+"{{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}"));
  assert.ok(s.includes("fromJSON(github.event_name == 'workflow_dispatch'"),
    'PR routing must not allocate two private DB/browser runners');
  assert.ok(s.includes("'[\"chromium\",\"webkit\"]'"), 'manual full matrix remains available');
  assert.ok(s.includes("'[\"chromium\"]'"), 'normal PR executes one Chromium core check');
  for (const step of [
    'Isolated Playwright browser (manual deep QA only)',
    'Initialize isolated synthetic database',
    'Five profile navigation with four scored sectors, goal check-in, mobile EN/RU',
  ]) {
    assert.ok(s.includes('- name: '+step+"\n        if: github.event_name == 'workflow_dispatch'"),
      'obsolete portrait E2E must not block an ordinary PR: '+step);
  }
  assert.ok(s.includes('node --test tests/portrait-report-actions.test.mjs tests/portrait-sector-take-test.test.mjs'),
    'current profile source contracts still run');
  assert.match(s,/postgres:17-alpine/);
  assert.match(s,/HH_APP_TEST_RUNTIME: isolated/);
  assert.match(s,/verify-portrait-mobile\.mjs/);
  assert.match(s,/^permissions:\s*\n  contents: read/m);
  assert.ok(s.includes('for ((i=1; i<=110; i++)); do'));
  assert.doesNotMatch(s,/continue-on-error:\s*true|actions:\s*write/);
});

test('YouTube and Free Review: obsolete PR commits cancel safely; Draft saves browser runner minutes', () => {
  const suffix = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
  const cancel = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
  const ready = "    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
  for (const [file, prefix, job] of [
    ['youtube-phone-uploader.yml', 'hh-youtube-phone', 'test'],
    ['hh-free-review-live-mobile.yml', 'hh-free-review-mobile', 'read-only-mobile'],
  ]) {
    const source = workflow(file);
    assert.ok(source.includes('  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]\n'), file + ' must test Ready transitions');
    assert.ok(source.includes('  ' + job + ':\n' + ready + '\n'), file + ' must run full QA for Ready');
    assert.ok(source.includes('group: ' + prefix + '-' + suffix), file + ' must group by PR number and independent manual run');
    assert.ok(source.includes('cancel-in-progress: ' + cancel), file + ' must not cancel production or manual runs');
    assert.match(source, /^  workflow_dispatch:/m, file + ' must preserve manual verification');
    if(file==='hh-free-review-live-mobile.yml'){
      // This job may use the same digest-pinned official Playwright image as
      // our trusted Free Express v2 QA instead of spending 12 minutes
      // downloading browser binaries and apt dependencies. Real Chromium +
      // WebKit acceptance must still run; a source-only replacement is RED.
      const trusted=workflow('hh-free-express-wizard-v2.yml')
        .match(/image: (mcr\.microsoft\.com\/playwright:v1\.63\.0-noble@sha256:[a-f0-9]{64})/);
      assert.ok(trusted, 'trusted browser image must be pinned in existing workflow');
      assert.ok(source.includes('image: '+trusted[1]),'same trusted Chromium/WebKit digest');
      assert.match(source,/npm install --prefix \/tmp\/hh-free-review-browser.*playwright@1\.63\.0/);
      assert.match(source,/test -d \/ms-playwright/,'real preinstalled browsers required');
      assert.match(source,/scripts\/verify-free-review-live-mobile\.mjs/,'real browser journey required');
      assert.match(source,/npm run start/,'real local production build required');
    }else{
      assert.match(source,/playwright install --with-deps chromium webkit/,
        file+' must retain actual browser QA');
    }
    assert.doesNotMatch(source, /continue-on-error:\s*true/);
  }
  const youtube = workflow('youtube-phone-uploader.yml');
  const free = workflow('hh-free-review-live-mobile.yml');
  assert.match(youtube, /npm run build/, 'YouTube local real video UI build must remain');
  assert.match(youtube, /verify-youtube-phone-mobile\.mjs/, 'YouTube mobile acceptance must remain');
  assert.doesNotMatch(free, /^  push:/m, 'do not smoke unupdated live alias before hourly publish');
  assert.match(free, /if: github.event_name == 'workflow_dispatch'/, 'post-hourly explicit LIVE audit retained');
  assert.match(free, /Verify PR's local production build, not old live alias/, 'PR acceptance must test exact source');
  assert.match(free, /tests\/private-material-handoff\.test\.mjs/, 'privacy/consent checks must remain');
});

test('isolated YouTube mobile QA shares a true same-origin loopback host with browser navigation', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const guard = read('lib/youtube/mobile-qa-guard.mjs');
  const qa = read('app/qa/youtube-phone/page.js');
  const verifier = read('scripts/verify-youtube-phone-mobile.mjs');
  assert.match(verifier, /const origin = 'http:\/\/localhost:3157'/);
  assert.match(verifier, /'start','-p','3157','-H','localhost'/);
  assert.match(guard, /host==='localhost:3157'/);
  assert.match(guard, /host==='127\.0\.0\.1:3157'/);
  for(const field of ["CI==='true'","HH_APP_TEST_RUNTIME==='isolated'","!env.VERCEL"])
    assert.ok(guard.includes(field), 'never open QA in production: ' + field);
  assert.match(qa, /phoneYoutubeQaAllowed/, 'QA owner gate must remain isolated');
  assert.match(verifier, /assert\.deepEqual\(errors,\[\]/, 'WebKit page JS errors must still fail');
  assert.match(verifier, /webkit/, 'real Chromium/WebKit acceptance retained');
  assert.match(verifier, /origin\+'\/admin\/youtube-upload'/, 'unauthenticated admin still explicitly denied');
});
test('express review accepts one real mobile tap only after radio and React card agree', () => {
  const source = readFileSync(new URL('../scripts/verify-free-review-live-mobile.mjs', import.meta.url), 'utf8');
  assert.match(source, /timeout: 8000/);
  assert.ok(source.includes('scrollIntoView({block:"center"'), 'real user-like scroll must make full card visible');
  assert.ok(source.includes('document.elementFromPoint(x,y)'), 'fixed toolbar must not intercept tap');
  assert.ok(source.includes('assert.ok(targetHit.hittable'), 'do not silently click blocked card');
  assert.ok(source.includes('await card.tap()'), 'one native touch tap on the full card, no retry');
  assert.match(source, /radio instanceof HTMLInputElement && radio.checked/);
  assert.match(source, /getAttribute\("data-selected"\) === "true"/);
  assert.match(source, /Single-tap focus was not committed/);
  assert.match(source, /input\[type="checkbox"\]/);
  assert.match(source, /TOTAL " \+ results.length/, 'all EN/RU/ES browser cases must still execute');
});

test('Public Services exact-head routing preserves source contracts and real risk-based browser acceptance', () => {
  const s = workflow('hh-public-services-production.yml');
  assert.ok(!s.includes("      - '.github/workflows/hh-public-services-production.yml'"),
    'CI-only YAML is checked by required Core/actionlint, not 20-minute E2E');
  assert.match(s, /node scripts\/ci-public-services-plan\.mjs/);
  assert.match(s, /node --test tests\/ci-public-services-plan\.test\.mjs/);
  assert.match(s, /fetch-depth: 2/);
  assert.match(s, /steps\.scope\.outputs\.browser == 'true'/);
  assert.match(s, /steps\.scope\.outputs\.build == 'true'/);
  assert.match(s, /HH_PUBLIC_CASES/);
  assert.match(s, /wait "\$lane_a_pid"/);
  assert.match(s, /wait "\$lane_b_pid"/);
  assert.ok(!s.includes('run_case "verify-contact-channel-chooser-browser.mjs"'),
    'obsolete contact-channel browser duplicate must not run');
  for (const required of [
    './node_modules/.bin/next build', 'for (const [name, engine] of engines)',
    'run_case "verify-service-cart-browser.mjs"',
    'run_case "verify-talisman-google-checkout-browser.mjs"',
    "'app/api/payments/**'"
  ]) assert.ok(s.includes(required),'lost current acceptance: '+required);
  // Prebuilt version-matched browser images replace per-job apt installs,
  // not genuine Chromium/WebKit launch and risk-scoped acceptance.
  assert.match(s, /image: mcr\.microsoft\.com\/playwright:v1\.63\.0-noble/);
  assert.match(s, /playwright@1\.63\.0/);
  assert.match(s, /await engine\.launch\(\{ headless: true, timeout: 15000 \}\)/);
  assert.doesNotMatch(s, /playwright install --with-deps/);
  assert.doesNotMatch(s,/continue-on-error:\s*true/);
});


test('Core classification and all applicable Core checks share the first scheduled runner', () => {
  const s=workflow('hh-pr-core-release.yml');
  const core=s.split('\n  scope:')[1]?.split('\n  hh-merge-check:')[0];
  assert.ok(core, 'Unified Core job must exist');
  assert.match(core, /name: core-lint-types-build/);
  assert.match(core, /runs-on: ubuntu-24\.04/);
  assert.doesNotMatch(core, /^\s+needs:/m, 'Core must not wait for a separate classification job');
  assert.match(core, /fetch-depth: 2/, 'do not fetch all repository history for every Core PR');
  assert.doesNotMatch(core, /fetch-depth: 0/, 'full-history Core scope would amplify CI traffic');
  assert.match(core, /Verify bounded shallow scope ancestry before PR routing/);
  assert.match(core, /tested_base="\$\(git rev-parse HEAD\^1\)"/);
  assert.match(core, /tested_head="\$\(git rev-parse HEAD\^2\)"/);
  assert.match(core, /\[\[ "\$tested_head" == "\$PR_HEAD_SHA" \]\]/);
  assert.match(core, /git fetch --quiet --no-tags --deepen="\$extra" origin "\$tested_base"/);
  assert.match(core, /git merge-base --is-ancestor "\$EVENT_BASE_SHA" "\$tested_base" 2>\/dev\/null/);
  assert.ok(core.includes('gh api "repos/$GITHUB_REPOSITORY/compare/$EVENT_BASE_SHA...$tested_base"'),
    'fallback must prove the old base using authenticated GitHub Compare');
  assert.ok(core.includes('HH_EVENT_BASE_VERIFIED=$EVENT_BASE_SHA'),
    'verified event base is reused without a second shallow ancestry failure');
  assert.match(core, /Verify live PR readiness before costly CI/);
  assert.match(core, /Classify strictly documentation-only PRs/);
  assert.match(core, /Route exact image and proven public JSX changes without Next build/);
  assert.match(core, /npm ci --no-audit --no-fund/);
  assert.match(core, /run: npm run build/);
  assert.match(core, /steps\.diff\.outputs\.ci_only/);
  assert.match(core, /steps\.fast\.outputs\.route != 'ASSETS'/);
  assert.doesNotMatch(s, /^  code:/m, 'the delayed dependent Core job must be removed');
  assert.doesNotMatch(core, /continue-on-error:\s*true|--force/);
});

test('IA v2 uses an exact mobile-dock batch for Messenger isolation and restores only trusted production caches', () => {
  const s = workflow('ia-v2.yml');
  for (const file of [
    'app/[locale]/app/[[...path]]/workspace.css',
    'app/[locale]/app/messages/messages-page.css',
    'components/app/messages-bottom-navigation.jsx',
    'lib/mobile-visual-bottom.mjs',
    'tests/mobile-visual-dock.test.mjs',
  ]) assert.ok(s.includes(file), 'mobile dock exact scope missing ' + file);
  assert.match(s, /const mobileDockExpected=new Map\(\[/);
  assert.match(s, /mobileDockOnly=fields\.at\(-1\)===''/);
  assert.match(s, /\|\|operatorOnly\|\|mobileDockOnly/);
  for (const line of [
    '["app/[locale]/app/[[...path]]/workspace.css","M"]',
    '["app/[locale]/app/messages/messages-page.css","M"]',
    '["components/app/messages-bottom-navigation.jsx","M"]',
    '["lib/mobile-visual-bottom.mjs","M"]',
  ]) assert.ok(s.includes(line), 'repeatable mobile dock change must use exact modified-file manifest: ' + line);
  assert.ok(!s.includes('["tests/mobile-visual-dock.test.mjs","M"]'),
    'the fast lane must never allow the PR to rewrite its own geometry test');
  assert.ok(!s.includes('["tests/messages-iphone-keyboard-layout.test.mjs","M"]'),
    'the fast lane must never allow the PR to rewrite its iPhone keyboard test');
  assert.match(s, /run: node --test tests\/mobile-visual-dock\.test\.mjs tests\/messages-iphone-keyboard-layout\.test\.mjs/);
  const detect = s.indexOf('Detect exact Mobile Dock-only batch before costly IA work');
  const install = s.indexOf('      - run: npm ci --no-audit --no-fund');
  assert.ok(detect >= 0 && install > detect, 'dock scope must be proven before npm install or heavy IA checks');
  assert.match(s, /id: dock-scope/);
  assert.match(s, /secondParent===expectedHead/);
  assert.match(s, /merge-base','--is-ancestor',expectedBase,firstParent/);
  assert.match(s, /Mobile Dock geometry and iPhone keyboard contracts/);
  assert.ok(s.includes("steps.dock-scope.outputs.dock_only == 'true'"));
  for (const step of [
    'IA security, ownership and navigation contracts',
    'Application, CRM and billing functional contracts',
    'Guest test access and privacy contracts',
    'Select exact-merge Messenger fast lane (fail closed)',
    'Source-content validators',
    'Restore trusted production-owned scenario media cache',
    'Restore trusted production Next compiler cache',
    'Isolated browser tools and Redis CLI',
    'Initialize disposable owner database with real app migrations',
    'Synthetic encrypted-store and owner/client browser acceptance',
  ]) {
    const start = s.indexOf('- name: ' + step);
    assert.ok(start >= 0, 'expected full IA step ' + step);
    const condition = s.slice(start, start + 300).split('\n').find(line => line.trim().startsWith('if:')) || '';
    assert.ok(condition.includes("steps.dock-scope.outputs.dock_only != 'true'"), step + ' must remain mandatory outside the exact dock lane');
  }
  assert.ok(!s.includes('/^\\.github\\/workflows\\/ia-v2\\.yml$/'),
    'editing the IA workflow itself must retain the full specialist path');
  assert.match(s, /uses: actions\/cache\/restore@v4/);
  assert.ok(s.includes("key: hh-core-media-v1-${{ runner.os }}-${{ hashFiles('scripts/generate-scenario-melodies.mjs', 'scripts/generate-mandala-melodies.mjs', 'lib/mandala/scenario-audio-catalog.mjs', 'scripts/vercel-static-media-cache.mjs', '.github/actions/ci-ffmpeg-static/action.yml') }}"));
  assert.ok(s.includes("key: hh-core-next-v2-${{ runner.os }}-${{ hashFiles('package-lock.json', 'next.config.ts', 'tsconfig.json') }}"));
  assert.match(s, /path: \|\n\s+\.next\/cache\n\s+tsconfig\.tsbuildinfo/);
  assert.ok(s.includes('npm_lifecycle_event=prebuild node scripts/generate-soft-ocean-melody.mjs'));
  assert.doesNotMatch(s, /actions\/cache\/save@v4/,
    'PR workflow restores only; trusted production remains the sole cache writer');
});

test('Core recovery never reruns a superseded HEAD or generic failure',()=>{
  const source=workflow('hh-native-auto-merge.yml');
  const job=source.split('  recover-interrupted-core:')[1].split('  prune-head:')[0];
  assert.match(job,/contains\(fromJSON\('\["timed_out","startup_failure"\]'\), github\.event\.workflow_run\.conclusion\)/);
  assert.match(job,/new Set\(\["timed_out","startup_failure"\]\)/);
  assert.ok(job.includes('live.head.sha !== reference.head.sha'), 'exact source HEAD association must remain');
  assert.ok(job.includes('fresh.head_sha !== event.head_sha'), 'no stale workflow evidence may be retried');
  assert.ok(job.includes('(reference.base?.sha && reference.base?.sha !== live.base.sha)'), 'live protected base must remain unchanged');
  assert.ok(job.includes('event.head_repository?.full_name !== fullRepo'), 'cross-repository workflows cannot receive trusted retry');
  assert.match(job,/event\.head_sha !== live\.head\.sha/,'immutable Core run must match live PR HEAD or exact synthetic merge');
  assert.match(job,/parents\[1\]\?\.sha !== live\.head\.sha/,'synthetic merge must have this PR source as second parent');
  assert.match(job,/parents\[0\]\?\.sha !== live\.base\.sha/,'synthetic merge must have current protected base as first parent');
  // A cancelled *job* may be evidence of a genuinely interrupted run; a
  // cancelled or failed *Core workflow* must not trigger an automatic rerun.
  // Inspect only event-level predicates, never broad text across comments.
  const eventAllowed=[...job.matchAll(/contains\(fromJSON\('([^']+)'\),\s*github\.event\.workflow_run\.conclusion\)/g)];
  assert.ok(eventAllowed.length>=1,'interrupted Core trigger must have an event-level allowlist');
  for(const match of eventAllowed){
    assert.deepEqual(JSON.parse(match[1]),['timed_out','startup_failure']);
  }
  assert.doesNotMatch(job, /event\.conclusion\s*={2,3}\s*['"](?:cancelled|failure)['"]/);
  assert.match(job,/\["cancelled","skipped","timed_out"\]\.includes\(job\.conclusion\)/);
});

test('IA and Mandala browsers allocate expensive runners only after cheap exact-HEAD preflight', () => {
  const ia = workflow('ia-v2.yml');
  assert.match(ia, /^  browser_preflight:\n    if: .*draft == false/m);
  assert.match(ia, /^  verify:\n    if: .*draft == false.*\n    needs: \[browser_preflight\]/m);
  assert.match(ia, /node --test tests\/ia-v2-loopback-proxy\.test\.mjs tests\/ia-public-navigation-diagnostics\.test\.mjs/);
  const mandala = workflow('holistic-support-mandala.yml');
  const preflightGuard = mandala.match(/^  webkit_preflight:\n    if: (.+)$/m)?.[1];
  const macosGuard = mandala.match(/^  voice-webkit-macos:\n    if: (.+)$/m)?.[1];
  assert.equal(preflightGuard, "${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}",
    'preflight must execute on every Ready Mandala PR; a new skipped job cannot be waived by the old BASE specialist contract');
  assert.ok(macosGuard?.includes("needs.webkit_preflight.outputs.media_required == 'true'"),
    'WebKit must use tested-BASE media impact rather than historical branch names');
  assert.ok(mandala.includes('stories_required: ${{ steps.media_gate.outputs.stories_required }}'),
    'Stories changes must request real five-scene WebKit');
  assert.ok(mandala.includes('HH_STORIES_E2E_REQUIRED: ${{ needs.webkit_preflight.outputs.stories_required }}'),
    'macOS Stories evidence must consume the protected impact result');
  assert.match(mandala, /^  voice-webkit-macos:\n    if: .+\n    needs: \[webkit_preflight\]\n    runs-on: macos-15/m);
  for (const source of [ia, mandala]) {
    assert.match(source, /node scripts\/ci-pr-readiness\.mjs/);
    assert.match(source, /git rev-parse HEAD\^2/);
    assert.match(source, /git rev-parse HEAD\^1/);
    assert.doesNotMatch(source, /continue-on-error:\s*true/);
  }
});

test('Core runs CI policy regressions only when relevant CI or manifest files change',()=>{
  const source=workflow('hh-pr-core-release.yml');
  assert.match(source,/ci_touched=false/);
  assert.match(source,/preflight_touched=false/);
  assert.match(source,/repair_touched=false/);
  assert.match(source,/scripts\/ci-\*/);
  assert.match(source,/echo "ci_touched=\$ci_touched"/);
  assert.match(source,/echo "preflight_touched=\$preflight_touched"/);
  assert.match(source,/echo "repair_touched=\$repair_touched"/); 
  assert.match(source,/\} >> "\$GITHUB_OUTPUT"/);
  for(const [name,signal] of [
    ['Verify Source Preflight unit contracts','preflight_touched'],
    ['Assert fast-lane workflow contracts','ci_touched'],
    ['Verify deterministic ESLint repair worker contract','repair_touched']]){
    const clause=source.split('      - name: '+name+'\n')[1]?.split('\n')[0] || '';
    assert.ok(clause.includes("steps.diff.outputs."+signal+" == 'true'"),
      'Related CI contracts must run on mixed application+CI changes: '+name);
  }
  // Security/release policy continues through the broad CI-touched lane.
  assert.match(source,/steps\.diff\.outputs\.ci_touched == 'true'/);
  for(const required of ['.github/workflows/hh-pr-core-release.yml',
    '.github/workflows/hh-actionlint.yml','scripts/ci-source-preflight.mjs',
    'scripts/ci-deterministic-eslint-repair.mjs'])
    assert.ok(source.includes(required),'Relevant CI contract owner lost: '+required);
  assert.match(source,/node scripts\/ci-source-preflight\.mjs/);
  assert.match(source,/run: npm run build/);
  assert.doesNotMatch(source,/^  hh-specialist:/m);
  assert.match(source,/^  hh-merge-check:/m);
});

test('Mandala workflow-only speed route fails closed for all product or deleted file changes',()=>{
  const source=workflow('holistic-support-mandala.yml');
  assert.match(source,/Classify exact-head CI-policy-only PR maintenance/);
  assert.match(source,/fetch-depth: 2/);
  assert.match(source,/git rev-parse HEAD\^2/);
  assert.match(source,/git diff --no-renames --name-status -z HEAD\^1 HEAD/);
  assert.match(source,/M:\.github\/workflows\/\*\.yml/);
  assert.match(source,/M:tests\/ci-workflow-globs\.test\.mjs/);
  assert.match(source,/M:tests\/pr-fast-lane\.test\.mjs/);
  assert.match(source,/policy_only=false/);
  assert.match(source,/node --test tests\/ci-heavy-impact\.test\.mjs tests\/ci-workflow-globs\.test\.mjs/);
  assert.ok(source.includes('- name: Install lockfile dependencies without networked FFmpeg postinstall\n        if: steps.policy.outputs.policy_only != \'true\'\n        run: npm ci --ignore-scripts --no-audit --no-fund'),
    'Mandala installs lockfile dependencies without invoking networked ffmpeg-static postinstall');
  assert.ok(source.includes('- name: Prepare verified upstream FFmpeg for full Mandala runtime'));
  assert.ok(source.includes('- name: Materialize SHA-verified FFmpeg for Mandala runtime and Next trace'));
  for(const name of ['Mandala and mobile support contracts','Voice provider contract and negative cases','Targeted lint']){
    const clause=source.split('      - name: '+name+'\n')[1]?.split('\n')[0] || '';
    assert.match(clause,/steps\.policy\.outputs\.policy_only != 'true'/);
  }
  assert.match(source,/^  webkit_preflight:/m);
  assert.match(source,/^  voice-webkit-macos:/m);
  assert.match(source,/HH_LIVE_VIDEO_ENGINE=webkit/);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('Mandala restores the same immutable production Core MP3 cache before safe generation', () => {
  const core=workflow('hh-pr-core-release.yml');
  const mandala=workflow('holistic-support-mandala.yml');
  const cacheKey="key: hh-core-media-v1-${{ runner.os }}-${{ hashFiles('scripts/generate-scenario-melodies.mjs', 'scripts/generate-mandala-melodies.mjs', 'lib/mandala/scenario-audio-catalog.mjs', 'scripts/vercel-static-media-cache.mjs', '.github/actions/ci-ffmpeg-static/action.yml') }}";
  const section=mandala.split('      - name: Restore production-owned scenario MP3 cache (read-only)\n')[1]
    ?.split('      - name: Generate original first-party melody masters\n')[0];
  assert.ok(section,'Mandala must reuse existing Core media, not build a parallel cache');
  assert.ok(core.includes(cacheKey),'Core source hash must match the approved Mandala cache');
  assert.ok(section.includes(cacheKey),'a changed generator, catalog or lockfile must miss the cache');
  assert.ok(section.includes("if: steps.policy.outputs.policy_only != 'true'"),
    'workflow/CI-policy edits must not spend time downloading media');
  assert.match(section,/uses: actions\/cache\/restore@v4/);
  assert.match(section,/path: public\/audio\/mandala\/scenarios/);
  assert.doesNotMatch(section,/restore-keys:/,
    'do not restore stale audio when production source fingerprints differ');
  const focused=mandala.split('  focused-unit-types-build:')[1]
    ?.split('  webkit_preflight:')[0] || '';
  assert.doesNotMatch(focused,/actions\/cache\/save@v4|uses: actions\/cache@v4/,
    'focused PR media lane must restore only; macOS has unrelated build cache writers');
  assert.ok(mandala.indexOf('Restore production-owned scenario MP3 cache (read-only)') <
    mandala.indexOf('Generate dedicated scenario music and four classic performances'));
  assert.match(mandala,/node scripts\/generate-scenario-melodies\.mjs && node scripts\/generate-scenario-melodies\.mjs --check/);
  assert.match(mandala,/run: node --test tests\/mandala-scenario-audio\.test\.mjs/);
});

test('cheap Mandala UI source contracts have one required preflight owner before macOS WebKit',()=>{
  const source=workflow('holistic-support-mandala.yml');
  const preflight=source.split('  webkit_preflight:\n')[1]
    ?.split('  voice-webkit-macos:\n')[0]||'';
  const focused=source.split('  focused-unit-types-build:\n')[1]
    ?.split('  webkit_preflight:\n')[0]||'';
  const mac=source.split('  voice-webkit-macos:\n')[1]||'';
  assert.ok(preflight && focused && mac,'all three existing Mandala jobs must remain');
  for(const file of [
    'tests/video-studio-question-registry.test.mjs',
    'tests/mandala-video-goal-media-coverage.test.mjs',
    'tests/mandala-approved-mobile-studio.test.mjs',
  ]) {
    assert.ok(preflight.includes(file),'fast source preflight missing '+file);
    assert.ok(!focused.split('      - name: Mandala and mobile support contracts\n')[1]?.split('\n      - name:')[0]?.includes(file),'source-only test must not repeat after dependency/media generation: '+file);
  }
  assert.ok(focused.includes('tests/mandala-workspace-tabs.test.mjs'),
    'TypeScript-dependent workspace test remains in the required full suite');
  assert.ok(!preflight.includes('tests/mandala-workspace-tabs.test.mjs'),
    'a no-install preflight must never import TypeScript-dependent workspace tests');
  assert.match(preflight,/^    if: \$\{\{ github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false \}\}$/m,'Ready PRs must run preflight');
  assert.match(preflight,/test "\$\(git rev-parse HEAD\)" = "\$GITHUB_SHA"/,'same tested candidate is required');
  assert.match(preflight,/node --test tests\/video-studio-question-registry\.test\.mjs tests\/mandala-video-goal-media-coverage\.test\.mjs tests\/mandala-approved-mobile-studio\.test\.mjs tests\/video-reels-ci-routing\.test\.mjs/);
  assert.ok(preflight.includes('node scripts/ci-pr-readiness.mjs'));
  assert.ok(preflight.includes('git rev-parse HEAD^2'));
  assert.doesNotMatch(preflight,/npm ci|npm run build|actions\/cache\/save/,'preflight must remain a cheap no-install gate');
  assert.match(source,/^  voice-webkit-macos:\n    if: .+\n    needs: \[webkit_preflight\]\n    runs-on: macos-15/m);
  assert.ok(mac.includes('npm run build'),'WebKit must still build the exact tested site');
  assert.ok(mac.includes('node scripts/verify-affirmation-voice-browser.mjs'));
  assert.ok(mac.includes('HH_LIVE_VIDEO_ENGINE=webkit'));
  assert.ok(mac.includes('node scripts/benchmarking/verify-original-motion-export.mjs'));
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('benchmark scripts and standalone Video Studio UI do not allocate unrelated CI, while owner gates remain', () => {
  const benchmark = workflow('hh-benchmark-program.yml');
  const benchmarkTriggers = [...benchmark.matchAll(/^      - "scripts\/benchmarking\/plan\.mjs"$/gm)];
  assert.equal(benchmarkTriggers.length, 2, 'benchmark plan remains covered on opt-in PR and protected production push');
  assert.doesNotMatch(benchmark, /- "scripts\/benchmarking\/\*\*"/,
    'unrelated video/media scripts must not launch a competitor benchmark runner');
  for (const owner of [
    'data/benchmarking/**','lib/benchmarking/**',
    'tests/benchmark-reference-matrix.test.mjs'
  ]) assert.ok(benchmark.includes('      - "' + owner + '"'), 'benchmark owner not covered: ' + owner);

  const services = workflow('hh-public-services-production.yml');
  const mandala = workflow('holistic-support-mandala.yml');
  const pathsOnly = services.split(/^permissions:/m)[0];
  const broadMandala = pathsOnly.indexOf("      - 'components/mandala-*'");
  assert.ok(broadMandala > -1, 'public services retain conservative catch-all');
  assert.ok(mandala.includes("      - 'components/mandala-*'"),
    'mandatory separate Mandala browser/voice owner must retain matching paths');
  for (const file of [
    'components/mandala-pro-enhance.tsx',
    'components/mandala-pro-enhance.module.css',
    'components/mandala-video-ideas.tsx',
    'components/mandala-video-ideas.module.css'
  ]) {
    const exclusion = pathsOnly.indexOf("      - '!" + file + "'");
    assert.ok(exclusion > broadMandala, 'single-purpose video UI should not run service browser matrix: ' + file);
  }
  for (const sensitive of [
    'app/api/payments/**', 'components/commerce/**',
    'components/contact-channel-chooser*', 'app/**/services/**',
    'app/api/service-enquiries/**'
  ]) assert.ok(pathsOnly.includes("      - '" + sensitive + "'"),
    'real public booking/checkout/service changes must keep E2E: ' + sensitive);
});


test('Core Mandala fast contracts run only as fallback when the BASE/HEAD Specialist path filter does not own the diff',()=>{
  const core=workflow('hh-pr-core-release.yml');
  const mandala=workflow('holistic-support-mandala.yml');
  const owner=core.split('      - name: Resolve BASE-trusted Mandala Specialist owner for overlapping fast contracts')[1]
    ?.split('      - name: Fast Mandala release contracts')[0];
  const fast=core.split('      - name: Fast Mandala release contracts')[1]
    ?.split('      - name: Verify Source Preflight unit contracts')[0];
  assert.ok(owner,'Core resolves ownership before considering the duplicate test suite');
  assert.ok(fast,'Core keeps its bounded fallback release suite');
  for(const marker of [
    "execFileSync", "HEAD^1",
    "execFileSync", "HEAD^2",
    "HH_EVENT_HEAD_SHA",
    "baseSha + ':' + workflowPath",
    "baseSha + ':lib/ci/specialist-aggregate.mjs'",
    "lib/ci/specialist-aggregate.mjs",
    "parsePrTrigger",
    "matchesTrigger",
    "specialist_owns_mandala=",
  ]) assert.ok(owner.includes(marker),'owner router must verify '+marker);
  assert.ok(fast.includes("steps.mandala_owner.outputs.specialist_owns_mandala != 'true'"));

  const specialistOwns=(baseSource,headSource,changed)=>{
    const triggers=[
      parsePrTrigger(baseSource,'.github/workflows/holistic-support-mandala.yml:base'),
      parsePrTrigger(headSource,'.github/workflows/holistic-support-mandala.yml:head'),
    ];
    return triggers.some(trigger=>matchesTrigger(trigger,changed,'codex/public-book-library'));
  };
  assert.equal(specialistOwns(mandala,mandala,['components/mandala-free-video-studio.tsx']),true,
    'a changed Mandala component belongs to the independent specialist workflow');
  assert.equal(specialistOwns(mandala,mandala,['tests/affirmation-voice.test.mjs']),true,
    'the real voice acceptance test is owned by the specialist path');
  assert.equal(specialistOwns(mandala,mandala,['tests/mandala-video-phrase-catalog.test.mjs']),true,
    'the phrase-catalog contract is owned by its dedicated specialist path');
  assert.equal(specialistOwns(mandala,mandala,['tests/mandala-audio-attach.test.mjs']),true,
    'the broad Mandala unit-test manifest owns all mandala-*.test.mjs files');
  assert.equal(specialistOwns(mandala,mandala,['tests/video-export-contract.test.mjs']),false,
    'a video test outside the owned video-chat and video-owner manifest retains Core fallback coverage');
  assert.equal(specialistOwns(mandala,mandala,['scripts/benchmarking/first-video-live-export.mjs']),true,
    'First Video benchmark is owned by mandatory Mandala specialist acceptance');

  const newline = String.fromCharCode(10);
  const narrowed=mandala.replace("      - 'components/mandala-*'"+newline,'');
  assert.equal(specialistOwns(mandala,narrowed,['components/mandala-free-video-studio.tsx']),true,
    'candidate narrowing cannot remove BASE-owned specialist coverage');
  const extended=mandala.replace("      - 'tests/affirmation-voice.test.mjs'"+newline,
    "      - 'tests/affirmation-voice.test.mjs'"+newline+"      - 'tests/mandala-audio-attach.test.mjs'"+newline);
  assert.equal(specialistOwns(mandala,extended,['tests/mandala-audio-attach.test.mjs']),true,
    'a HEAD-only owner addition is also considered by the same BASE/HEAD union');
  assert.throws(()=>specialistOwns(mandala,'not a supported workflow',['components/mandala-free-video-studio.tsx']),
    /MISSING_ON|UNSUPPORTED/,'unknown workflow syntax must not authorize skipping Core tests');

  const duplicated=[
    'tests/affirmation-voice.test.mjs',
    'tests/mandala-webcodecs-mp4.test.mjs',
    'tests/mandala-audio-attach.test.mjs',
    'tests/mandala-export.test.mjs',
    'tests/mandala-free-video.test.mjs',
    'tests/mandala-video-phrase-catalog.test.mjs',
  ];
  for(const name of duplicated){
    assert.ok(fast.includes(name),'Core fallback must retain '+name);
    assert.ok(mandala.includes(name),'Specialist focused unit coverage must retain '+name);
  }
});

test('Stories Studio PR must execute real WebKit and four-format acceptance, never silently skip media gates', () => {
  const s=workflow('holistic-support-mandala.yml');
  assert.match(s, /'lib\/mandala\/stories-studio\.\*'/);
  assert.match(s, /'tests\/stories-studio-\*\.test\.mjs'/);
  assert.match(s, /node --test tests\/stories-studio-contract\.test\.mjs tests\/stories-studio-ui\.test\.mjs/);
  const webkit=s.slice(s.indexOf('  voice-webkit-macos:'),s.indexOf('    needs: [webkit_preflight]',s.indexOf('  voice-webkit-macos:')));
  assert.match(webkit, /needs\.webkit_preflight\.outputs\.media_required == 'true'/);
  assert.match(s, /stories_required: \$\{\{ steps\.media_gate\.outputs\.stories_required \}\}/);
  const linux=s.slice(s.indexOf('      - name: Build\n'),s.indexOf('  webkit_preflight:'));
  assert.match(linux, /startsWith\(github\.head_ref, 'codex\/stories-'\)/);
});


test('Stories physical five-scene MP4 is mandatory in the macOS WebKit release path',()=>{
  const s=workflow('holistic-support-mandala.yml');
  assert.match(s,/scripts\/benchmarking\/verify-five-scene-stories-browser\.mjs/);
  const mac=s.slice(s.indexOf('  voice-webkit-macos:'));
  assert.match(mac,/HH_STORIES_E2E_REQUIRED/);
  assert.match(mac,/if \[\[ "\$\{HH_STORIES_E2E_REQUIRED:-\}" == true \|\|/);
  assert.match(mac,/HH_STORIES_E2E_ENGINE=webkit/);
  assert.match(mac,/node scripts\/benchmarking\/verify-five-scene-stories-browser\.mjs/);
  assert.match(mac,/artifacts\/benchmarking\/five-scene-stories-webkit\.json/);
  assert.doesNotMatch(mac,/continue-on-error:\s*true/);
});

test('Axis private planner trigger accepts catch-all routes without GitHub character classes', () => {
  const source = workflow('hh-profile-axis-matching.yml');
  assert.ok(source.includes("      - 'app/api/app/**/route.js'"));
  assert.ok(!source.includes("      - 'app/api/app/[...path]/route.js'"));
  const trigger = parsePrTrigger(source, '.github/workflows/hh-profile-axis-matching.yml');
  for (const path of ['app/api/app/[...path]/route.js', 'app/api/app/[[...path]]/route.js'])
    assert.equal(matchesTrigger(trigger, [path], 'codex/public-book-library'), true);
  assert.equal(matchesTrigger(trigger, ['docs/unrelated.md'], 'codex/public-book-library'), false);
  assert.match(source, /tests\/intelligence-plan\.test\.mjs/);
  assert.ok(source.includes('node --conditions=react-server --test tests/app-auth-pkce.integration.mjs'));
  assert.ok(source.includes('github.event.pull_request.draft == false'));
  assert.doesNotMatch(source, /continue-on-error:\s*true/);
});


test('public Ali greeting and coach motion do not launch private App or storefront matrices',()=>{
  const target='codex/public-book-library';
  const media=['components/app/ali-persona-audio.js','components/app/coaching-avatar.jsx'];
  for(const name of ['hh-app-r1.yml','hh-app-browser.yml']){
    const trigger=parsePrTrigger(workflow(name),name);
    for(const path of media){
      assert.equal(matchesTrigger(trigger,[path],target),false,name+' must not claim public media: '+path);
      assert.equal(matchesTrigger(trigger,[path,'components/app/crm-manager.jsx'],target),true,
        name+' must preserve private App QA on mixed PRs');
    }
    assert.equal(matchesTrigger(trigger,['components/app/client-contact-phone.jsx'],target),true,
      name+' must preserve private client/identity coverage');
  }
  const store=parsePrTrigger(workflow('hh-public-services-production.yml'),'public-services');
  assert.equal(matchesTrigger(store,['lib/holistic-support/ali-gemini-free-tts.mjs'],target),false);
  assert.equal(matchesTrigger(store,['lib/holistic-support/ali-gemini-free-tts.mjs',
    'components/consultation-choice-capture.tsx'],target),true,
    'mixed voice+booking still needs full public-service acceptance');
  assert.equal(matchesTrigger(store,['app/api/payments/checkout/route.js'],target),true,
    'payment and consent safety must remain protected');
  const core=workflow('hh-pr-core-release.yml');
  assert.match(core,/Public Ali greeting \+ coach motion release contracts/);
  assert.match(core,/tests\/ali-persona-selector\.test\.mjs tests\/my-coach-personas\.test\.mjs/);
  assert.match(core,/tests\/coach-greeting-video\.test\.mjs/);
  assert.match(core,/steps\.fast\.outputs\.route != 'ASSETS'/);
});


test('Support Guide PR never books a duplicate syntax-only browser runner',()=>{
  const source=workflow('hh-support-guided-recommendations.yml');
  assert.match(source,/^  pull_request:/m,'original product and consent PR triggers remain');
  assert.match(source,/^  focused-unit-types-build:\n    if:/m,'real domain tests still execute');
  assert.match(source,/Grounded goal-led conversation and existing recommendation contracts/);
  assert.match(source,/node --check scripts\/verify-holistic-support-guided-card\.mjs/);
  assert.match(source,/node --test tests\/holistic-support-conversation-intents\.test\.mjs/);
  assert.match(source,/^  mobile-browser:\n(?:    #.*\n)*    if: \$\{\{ github\.event_name != 'pull_request' \}\}/m);
  assert.ok(trustedConditionalJobs(source).includes('mobile-browser'),
    'trusted BASE verifier must accept skipped manual-only browser job');
  assert.match(source,/Score-first multi-turn dialog on EN\/RU\/ES/);
  assert.match(source,/^  push:/m);
  assert.match(source,/^  workflow_dispatch:/m);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('OpenMotion picker is checked by Mandala alone; public booking stays protected',()=>{
  const target='codex/public-book-library';
  const service=parsePrTrigger(workflow('hh-public-services-production.yml'),'services');
  const studio=parsePrTrigger(workflow('holistic-support-mandala.yml'),'mandala');
  const core=parsePrTrigger(workflow('hh-pr-core-release.yml'),'core');
  for(const file of ['components/mandala-openmotion-picker.tsx',
    'components/mandala-openmotion-picker.module.css']){
    assert.equal(matchesTrigger(service,[file],target),false,
      'standalone OpenMotion library must not launch service/checkout browser matrix: '+file);
    assert.equal(matchesTrigger(studio,[file],target),true,
      'mandatory real Studio media, license and browser owner must retain: '+file);
    assert.equal(matchesTrigger(core,[file],target),true,
      'mandatory Core must retain changed source');
    for(const risk of ['components/consultation-choice-capture.tsx',
      'components/contact-channel-chooser.tsx','app/api/payments/checkout/route.js']){
      assert.equal(matchesTrigger(service,[file,risk],target),true,
        'mixed PR with booking, consent or payment changes must retain full Public Services QA');
    }
  }
});

test('Home first-click PR source tests use one runner; full browsers remain after merge',()=>{
  const s=workflow('home-locale-switch.yml');
  const core=s.slice(s.indexOf('  core-methods:'),s.indexOf('  first-click:'));
  for(const contract of ['tests/home-locale-menu-state.test.mjs',
    'tests/navigation-cabinet.test.mjs','tests/page-video-release.test.mjs']){
    assert.ok(core.includes(contract),'homepage source regressions must run in the single PR job: '+contract);
  }
  assert.ok(core.includes('components/site-navigation.tsx'),
    'first-click navigation lint must remain in normal PR CI');
  assert.match(s,/^  first-click:\n(?:    #.*\n)*    if: \$\{\{ github\.event_name != 'pull_request' \}\}/m,
    'second runner cannot be scheduled for normal PRs');
  assert.ok(trustedConditionalJobs(s).includes('first-click'),
    'BASE-trusted specialist validator must recognize the post-merge-only job');
  assert.equal(matchesTrigger(parsePrTrigger(s,'home-locale-switch.yml'),
    ['components/holistic-house-home.tsx'],'codex/public-book-library'),true,
    'real homepage product changes must still enter this specialist');
  assert.match(s,/^  push:/m);
  assert.match(s,/^  workflow_dispatch:/m);
  assert.match(s,/Delayed navigation cannot discard the first play click/);
  assert.match(s,/node scripts\/verify-home-locale-switch\.mjs --live/);
  assert.doesNotMatch(s,/continue-on-error:\s*true/);
});

test('Home post-merge and manual QA use one build and reuse the successful source job',()=>{
  const s=workflow('home-locale-switch.yml');
  const [core,browser]=s.slice(s.indexOf('  core-methods:')).split('  first-click:');
  assert.match(browser,/^    needs: core-methods$/m);
  assert.doesNotMatch(browser,/always\(\).*needs:|continue-on-error:\s*true/);
  assert.equal((s.match(/^\s*run: npm run build$/gm)||[]).length,1);
  assert.doesNotMatch(core,/npm run build/);
  assert.match(browser,/run: npm run build/);
  assert.equal((s.match(/npx tsc --noEmit/g)||[]).length,1);
  for(const file of ['home-locale-menu-state','home-core-methods','navigation-cabinet','page-video-release']){
    const token='tests/'+file+'.test.mjs';
    assert.ok(core.includes(token));
    assert.ok(!browser.includes(token));
  }
  assert.match(browser,/playwright install --with-deps chromium webkit/);
  assert.match(browser,/run: node scripts\/verify-home-locale-switch\.mjs$/m);
  assert.match(browser,/if: github.event_name == 'push'\n\s*run: node scripts\/verify-home-locale-switch\.mjs --live/);
});

test('client Live Photo APIs do not fan out into unrelated coaching, course, Practice, interpretation or session-audio specialists', () => {
  const target = 'codex/public-book-library';
  const photoApi = [
    'app/api/app/live-photos/route.js',
    'app/api/app/live-photos/orders/route.js',
    'app/api/app/live-photos/[id]/route.js',
  ];
  const unrelated = [
    'hh-profile-axis-matching.yml',
    'hh-private-audio-e2e.yml',
    'practice-google-browser.yml',
    'hh-personal-coaching-session.yml',
    'hh-course-presets.yml',
    'practice-visual-services.yml',
    'hh-interpretation-database.yml',
  ];
  for (const name of unrelated) {
    const src = workflow(name);
    const trigger = parsePrTrigger(src, '.github/workflows/' + name);
    assert.ok(src.includes("      - '!app/api/app/live-photos/**'"), name + ' must explicitly exclude standalone Live Photo API routes');
    for (const file of photoApi) assert.equal(matchesTrigger(trigger, [file], target), false,
      name + ' must not schedule unrelated specialist CI for ' + file);
    // Global dispatcher edits remain cross-domain: these jobs are still required.
    assert.equal(matchesTrigger(trigger, ['app/api/app/[...path]/route.js'], target), true,
      name + ' must still validate the shared private dispatcher');
  }
  // Never waive the actual private-data, authorization and schema owners.
  for (const name of ['hh-app-r1.yml', 'hh-app-browser.yml', 'ia-v2.yml']) {
    const trigger = parsePrTrigger(workflow(name), '.github/workflows/' + name);
    for (const file of photoApi) assert.equal(matchesTrigger(trigger, [file], target), true,
      name + ' must retain the Live Photo private API gate');
    assert.equal(matchesTrigger(trigger,
      ['supabase/migrations/20261121221900_hh_client_live_photo_first_free_paid_v1.sql'], target), true,
      name + ' must retain Live Photo schema/RLS impact');
  }
  // Billing still owns the changed pricing/schema footprint; no payment gates removed.
  assert.equal(matchesTrigger(parsePrTrigger(workflow('hh-billing-isolated.yml')),
    ['supabase/migrations/20261121221900_hh_client_live_photo_first_free_paid_v1.sql'], target), true);
});


test('CI latency: keep all Public Services cases, balance two lanes and fail closed on build prerequisites', () => {
  const s=workflow('hh-public-services-production.yml');
  const a=s.split('          lane_a() {')[1].split('          lane_b() {')[0];
  const b=s.split('          lane_b() {')[1].split('          lane_a &')[0];
  const cases=z=>[...z.matchAll(/^\s+run_case "([^"]+)" node scripts\/\1 \|\| failed=1$/gm)].map(m=>m[1]);
  const times={
    'verify-alchemy-one-screen.mjs':13, 'verify-holistic-support-recommendations-mobile.mjs':175,
    'verify-public-services-production.mjs':386, 'verify-service-cart-browser.mjs':16,
    'verify-holistic-master-browser.mjs':38, 'verify-holistic-topics-browser.mjs':106,
    'verify-direction-focus-mobile.mjs':12, 'verify-ideas-mobile-browser.mjs':127,
    'verify-home-consultation-first-screen.mjs':32, 'verify-business-quiz-mobile.mjs':66,
    'verify-reiki-mobile-order-browser.mjs':9, 'verify-talisman-google-checkout-browser.mjs':11,
    'verify-storefront-shop-browser.mjs':7, 'verify-academy-messenger-order.mjs':41,
  };
  const all=[...cases(a),...cases(b)];
  assert.deepEqual(all.sort(),Object.keys(times).sort(),'exactly the same 14 real cases');
  const weight=z=>cases(z).reduce((n,k)=>n+times[k],0);
  assert.ok(Math.max(weight(a),weight(b))<=550,'balance using measured baseline, not extra runners');
  assert.ok(s.includes('wait "$lane_a_pid"')&&s.includes('wait "$lane_b_pid"'));
  assert.ok(s.includes('node scripts/prepare-my-coach-natural-mp4.mjs &&'));
  assert.ok(s.includes('./node_modules/.bin/next build --no-lint'));
  assert.ok(s.includes('else\n              npm run build\n            fi'));
  assert.ok(s.includes('build_public_candidate > artifacts/public-services-production/build.log 2>&1 || build_code=$?'));
  assert.doesNotMatch(s,/continue-on-error:\s*true/);
});

test('all three browser specialists restore the exact production-owned Next v2 cache',()=>{
  const producer=workflow('hh-static-image-cost-guard.yml');
  const key=producer.split('\n').find(line=>line.includes('key: hh-core-next-v2-'))?.trim();
  assert.ok(key);
  for(const file of ['ia-v2.yml','release-reaudit.yml','site-video-browser.yml']){
    const block=workflow(file).split('      - name: Restore trusted production Next compiler cache\n')[1]?.split('\n      - name:')[0];
    assert.ok(block,file);
    assert.ok(block.includes(key),file+' must use the producer key');
    assert.match(block,/path: \|\n\s+\.next\/cache\n\s+tsconfig\.tsbuildinfo/);
    assert.match(block,/actions\/cache\/restore@v4/);
    assert.doesNotMatch(block,/restore-keys:|actions\/cache\/save@v4/);
  }
});

test('duplicate specialist lint is removed only on protected production PRs; real build, browser and read-only caches remain',()=>{
  for (const file of ['release-reaudit.yml','site-video-browser.yml']) {
    const s=workflow(file);
    assert.ok(s.includes('Restore trusted production Next compiler cache'));
    assert.ok(s.includes('Restore trusted production-owned scenario media cache'));
    assert.ok(s.includes('hh-core-next-v2-')&&s.includes('hh-core-media-v1-'));
    assert.match(s, /path: \|\n\s+\.next\/cache\n\s+tsconfig\.tsbuildinfo/);
    assert.ok(s.includes('uses: actions/cache/restore@v4'));
    assert.doesNotMatch(s,/actions\/cache\/save@v4/);
    assert.ok(s.includes('if [[ "$GITHUB_EVENT_NAME" == pull_request && "${GITHUB_BASE_REF:-}" == codex/public-book-library ]]; then'));
    assert.ok(s.includes('npm run build -- --no-lint'));
    assert.ok(s.includes('else\n            npm run build\n          fi'));
    assert.ok(s.includes('npx eslint'));
    assert.doesNotMatch(s,/continue-on-error:\s*true/);
  }
});


test('CI reduction phase 2: duplicate payment and Messenger suites execute once; specialist safety is retained',()=>{
  const billing=workflow('hh-billing-isolated.yml');
  assert.equal((billing.match(/(?:^| )tests\/service-square-api-cart\.test\.mjs(?=\s|$)/gm)||[]).length,1);
  for(const name of ['tests/video-credits-postgres.integration.mjs','tests/video-paid-orders-postgres.integration.mjs','tests/square-ledger-isolated.integration.mjs','npm run test:billing:db','postgres:17-alpine']) assert.ok(billing.includes(name),name);
  const ia=workflow('ia-v2.yml');
  assert.ok(ia.includes('operatorOnly=operatorOnly&&messengerOnly'));
  assert.ok(ia.includes('tests/messages-*.test.mjs tests/practitioner-direct-messages.test.mjs tests/crm-messenger.test.mjs tests/public-enquiry-reply-handoff.test.mjs'));
  assert.ok(ia.includes('run: node --test tests/public-enquiry-operator-contact.test.mjs tests/public-enquiry-operator-ui.test.mjs'));
  assert.ok(ia.includes('npm run test:app'));
});

test('CI reduction phase 2: defer only Draft expensive jobs and duplicate production-PR setup/lint',()=>{
  const gate= "        if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  const jobGate= "    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
  for(const [file,job] of [['hh-billing-isolated.yml','billing-database'],['release-reaudit.yml','browser']]) {
    const y=workflow(file);
    assert.ok(y.includes("  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]\n"));
    assert.ok(y.includes('  '+job+':\n'+jobGate));
    assert.doesNotMatch(y,/continue-on-error:\s*true/);
  }
  const install=workflow('holistic-house-mobile-install.yml');
  assert.ok(install.includes('run: npm ci --no-audit --no-fund\n'+gate));
  assert.ok(install.includes('name: Lint signed-in install prompt, global PWA registration and onboarding\n'+gate));
  assert.ok(install.includes('node --test tests/holistic-house-pwa.test.mjs'));
  const youtube=workflow('youtube-phone-uploader.yml');
  for(const name of ['Install locked dependencies','Lint practitioner YouTube implementation','Lint owner Telegram-to-phone handoff']) assert.ok(youtube.includes('name: '+name+'\n'+gate));
  assert.ok(youtube.includes('node --test tests/youtube-phone-upload.test.mjs'));
  for(const y of [install,youtube]) {
    assert.ok(y.includes('npm run build'));
    assert.ok(y.includes('if: github.event_name != \'pull_request\''));
    assert.doesNotMatch(y,/continue-on-error:\s*true/);
  }
});

test('Spanish Services source contract belongs to Core; real billing changes stay isolated', () => {
  const billing = parsePrTrigger(workflow('hh-billing-isolated.yml'));
  const target = 'codex/public-book-library';
  const spanish = 'tests/service-spanish-entry-regression.test.mjs';
  assert.equal(matchesTrigger(billing, [spanish], target), false);
  assert.equal(matchesTrigger(billing, [spanish, 'lib/app/coaching-brain.js'], target), false);
  for (const path of ['app/api/payments/square/checkout/route.js',
    'lib/billing/checkout.js', 'lib/commerce/square-gateway.js',
    'tests/service-commerce-paypal.test.mjs', 'tests/service-square-api-cart.test.mjs',
    'supabase/migrations/new.sql', 'middleware.ts', 'next.config.ts', 'package-lock.json']) {
    assert.equal(matchesTrigger(billing, [spanish, path], target), true, path);
  }
  const core = workflow('hh-pr-core-release.yml');
  const step = core.split('      - name: Spanish Services route source contract')[1]
    ?.split('      - name:')[0];
  assert.ok(step);
  assert.ok(step.includes('node --test ' + spanish));
  assert.ok(step.includes('Missing verified Core changed-file list'));
  for (const path of [spanish, 'app/es/services/page.tsx', 'app/es/services/catalog/page.tsx',
    'app/[locale]/services/page.tsx', 'app/[locale]/services/catalog/page.tsx',
    'components/services-directory-page.tsx']) assert.ok(step.includes(path), path);
});

test('IA diagnostic source contracts run in mandatory preflight, not twice in explicit jobs', () => {
  const ia = workflow('ia-v2.yml');
  const preflight = ia.split('\n  browser_preflight:')[1]?.split('\n  verify:')[0];
  const verify = ia.split('\n  verify:')[1];
  assert.ok(preflight && verify);
  const exact = 'test "$(git rev-parse HEAD)" = "$GITHUB_SHA"';
  assert.ok(preflight.includes(exact));
  assert.ok(verify.includes(exact));
  assert.match(verify, /needs: \[browser_preflight\]/);
  for (const file of ['tests/ia-v2-loopback-proxy.test.mjs','tests/ia-public-navigation-diagnostics.test.mjs']) {
    assert.ok(preflight.includes(file), file);
    assert.ok(!verify.includes(file), file + ' must not be repeated in the explicit heavy job');
  }
  assert.ok(verify.includes('tests/app-auth-pkce.integration.mjs'));
  assert.ok(verify.includes('tests/manual-billing-security.test.mjs'));
  assert.ok(verify.includes('npm run test:app'));
  assert.ok(verify.includes('npm run verify:ia-v2'));
});


test('dedicated Clarity APIs keep focused Core/App/IA/Coach owners, not unrelated Axis or Practice', () => {
  const endpoints = [
  "app/api/app/clarity-course/route.js",
  "app/api/app/clarity-course/clock/route.js",
  "app/api/app/clarity-course/protocol/route.js",
  "app/api/app/clarity-course/runs/route.js"
];
  const target = 'codex/public-book-library';
  for (const endpoint of endpoints) {
    for (const name of ['hh-profile-axis-matching.yml','practice-google-browser.yml']) {
      const route = parsePrTrigger(workflow(name),name);
      assert.equal(matchesTrigger(route,[endpoint],target),false,name+': isolated Clarity API');
      assert.equal(matchesTrigger(route,[endpoint,'app/api/app/[...path]/route.js'],target),true,name+': shared dispatcher remains strict');
    }
    for (const name of ['hh-pr-core-release.yml','hh-personal-coaching-session.yml','hh-app-r1.yml','ia-v2.yml']) {
      assert.equal(matchesTrigger(parsePrTrigger(workflow(name),name),[endpoint],target),true,name+': missing Clarity owner');
    }
  }
  for (const [name, owned] of [['hh-profile-axis-matching.yml','lib/holistic-support/axis-offer-matcher.mjs'],['practice-google-browser.yml','components/app/practice-inner-navigation.jsx']]) {
    assert.equal(matchesTrigger(parsePrTrigger(workflow(name),name),[endpoints[0],owned],target),true,name+': mixed owned change');
  }
});

test('native PR receipts use slim runners; OPORA retains all real unit and browser acceptance', () => {
  const native = workflow('holistic-house-native.yml');
  assert.ok(native.includes("github.event_name == 'pull_request' && 'ubuntu-slim' || 'ubuntu-latest'"));
  assert.ok(native.includes("github.event_name == 'pull_request' && 'ubuntu-slim' || 'macos-15'"));
  assert.match(native,/native-current-contracts:[\s\S]*?npm run native:check/);
  const opora = workflow('opora-module-ci.yml');
  const [unit,browser] = opora.split('  as56-mobile-browser:');
  for (const file of ['tests/opora-as56-brief-practice.test.mjs','tests/opora-as56-browser-fixture.test.mjs','tests/opora-as57-calm-morning.test.mjs']) assert.ok(unit.includes(file));
  assert.match(browser,/Validate the isolated AS5\.6 fixture and safety regressions[\s\S]*?if: github\.event_name != 'pull_request'\s+run: node --test/);
  for (const marker of ['actions/cache/restore@v4','ci-playwright-launch-proof.cjs','node scripts/verify-opora-as56-browser.mjs','node scripts/verify-opora-course-ready-viewport.mjs']) assert.ok(browser.includes(marker));
  assert.doesNotMatch(browser,/continue-on-error:\s*true/);
});


test('scenario cache identity follows generator closure and pinned encoder, not unrelated npm changes',()=>{
  const files=['hh-pr-core-release.yml','hh-static-image-cost-guard.yml','holistic-support-mandala.yml','ia-v2.yml','release-reaudit.yml','site-video-browser.yml','hh-public-services-production.yml'];
  const producer=workflow(files[1]);
  const key=producer.split('\n').find(line=>line.includes('key: hh-core-media-v1-'))?.trim();
  assert.ok(key);
  assert.doesNotMatch(key,/package-lock\.json/);
  for(const source of ['scripts/generate-scenario-melodies.mjs','scripts/generate-mandala-melodies.mjs','lib/mandala/scenario-audio-catalog.mjs','scripts/vercel-static-media-cache.mjs','.github/actions/ci-ffmpeg-static/action.yml'])assert.ok(key.includes(source),source);
  for(const file of files){
    const source=workflow(file);
    const restore=source.split('\n').findIndex(line=>line.includes('key: hh-core-media-v1-'));
    assert.ok(restore>0,file);
    assert.equal(source.split('\n')[restore].trim(),key,file);
    const before=source.split('\n').slice(0,restore).join('\n');
    assert.match(before,/uses: \.\/\.github\/actions\/ci-ffmpeg-static/);
    assert.match(before,/stage: materialize/);
  }
  const push=producer.split('  push:')[1]?.split('  workflow_dispatch:')[0]||'';
  for(const path of ['tsconfig.json','.github/actions/ci-ffmpeg-static/action.yml','scripts/vercel-static-media-cache.mjs'])assert.ok(push.includes(path),path+' must reseed on protected push');
  assert.match(producer,/node scripts\/generate-scenario-melodies\.mjs --check/);
  assert.match(producer,/github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/codex\/public-book-library'/);
});

test('IA cheap preflight checks out only its source contracts, not the full website media tree',()=>{
  const ia=workflow('ia-v2.yml');
  const preflight=ia.split('\n  browser_preflight:')[1]?.split('\n  verify:')[0];
  assert.ok(preflight);
  assert.match(preflight,/fetch-depth: 2/);
  assert.match(preflight,/sparse-checkout-cone-mode: false/);
  const paths=preflight.split('sparse-checkout: |\n')[1]?.split('\n      - ')[0]
    .trim().split('\n').map(line=>line.trim());
  const expected=["/scripts/verify-ia-v2.mjs","/scripts/ia-v2-loopback-proxy.mjs","/scripts/ia-public-navigation-diagnostics.mjs","/scripts/ci-pr-readiness.mjs","/scripts/ci-specialist-source-only.mjs","/tests/ia-v2-loopback-proxy.test.mjs","/tests/ia-public-navigation-diagnostics.test.mjs","/app/holistic-house-home.css"];
  assert.deepEqual(paths,expected);
  const sourcePath=file=>new URL('../'+file,import.meta.url);
  for(const testPath of ['tests/ia-v2-loopback-proxy.test.mjs','tests/ia-public-navigation-diagnostics.test.mjs']){
    const source=readFileSync(sourcePath(testPath),'utf8');
    for(const match of source.matchAll(/(?:from\s+|new URL\()['"]\.\.\/([^'"]+)['"]/g)){
      assert.ok(paths.includes('/'+match[1]),'preflight dependency must be checked out: '+match[1]);
    }
  }
  for(const command of ['node scripts/ci-pr-readiness.mjs','node --check scripts/verify-ia-v2.mjs',
    'node --check scripts/ia-v2-loopback-proxy.mjs','node --check scripts/ia-public-navigation-diagnostics.mjs',
    'node --check scripts/ci-pr-readiness.mjs',
    'node --test tests/ia-v2-loopback-proxy.test.mjs tests/ia-public-navigation-diagnostics.test.mjs']){
    assert.ok(preflight.includes(command),command);
  }
  assert.ok(preflight.includes('test "$(git rev-parse HEAD^2)" = "$HH_EVENT_HEAD_SHA"'));
  assert.match(ia,/needs: \[browser_preflight\]/);
});


test('Specialist PR failures stop unrelated browser cases without making skipped coverage a success', () => {
  const s=workflow('hh-public-services-production.yml');
  assert.ok(s.includes('wait -n -p finished "$lane_a_pid" "$lane_b_pid"'));
  assert.ok(s.includes('kill "$lane_a_pid" "$lane_b_pid"'));
  assert.ok(s.includes('if (( code != 0 )) && [[ "$GITHUB_EVENT_NAME" == pull_request ]]; then exit "$code"; fi'));
  const lane=s.split('          lane_b() {')[1];
  assert.ok(lane.indexOf('verify-home-consultation-first-screen.mjs') < lane.indexOf('verify-holistic-support-recommendations-mobile.mjs'));
  assert.ok(s.includes('Public Services acceptance failed; stopping remaining PR cases'));
});

test('IA and public performance restore pinned browser caches and repair only after actual launch failure', () => {
  const ia=workflow('ia-v2.yml'), perf=workflow('hh-public-performance-audit.yml');
  for (const s of [ia,perf]) {
    assert.ok(s.includes('hh-public-browser-blobs-${{ runner.os }}-${{ runner.arch }}-pw1.63.0-v1'));
    assert.ok(s.includes('install --with-deps chromium webkit'));
    assert.doesNotMatch(s,/continue-on-error:\s*true/);
  }
  assert.ok(ia.includes('if ! node scripts/ci-playwright-launch-proof.cjs chromium webkit; then'));
  assert.ok(ia.includes('if ! command -v redis-cli >/dev/null; then'));
  assert.ok(perf.includes('if ! proof; then'));
  assert.ok(perf.includes('await engine.launch({headless: true, timeout: 15000})'));
  assert.ok(perf.includes('Restore protected production Next compiler cache for build-required audits'));
  assert.ok(perf.includes('Actual Next production build and public document generation'));
});


test('specialist test-only fast paths retain exact SHA and fail closed on runtime changes',()=>{
  const z=String.fromCharCode(0);
  for(const [kind,paths] of Object.entries(sourceOnlyTests)){
    for(const path of paths){
      const good=['M',path,''].join(z);
      assert.equal(sourceOnlyDiff(kind,good),true,path);
      for(const status of ['A','D','T','R100','C100']) assert.equal(sourceOnlyDiff(kind,[status,path,''].join(z)),false);
      assert.equal(sourceOnlyDiff(kind,good+'M'+z+'app/api/auth/route.js'+z),false);
      assert.equal(sourceOnlyDiff(kind,good+good),false);
      assert.equal(sourceOnlyDiff(kind,good.slice(0,-1)),false);
      assert.equal(sourceOnlyDiff(kind,''),false);
      const merge='a'.repeat(40),base='b'.repeat(40),head='c'.repeat(40);
      const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_BASE_REF:'codex/public-book-library',GITHUB_SHA:merge,HH_SOURCE_BASE:base,HH_SOURCE_HEAD:head};
      const fakeGit=(_cmd,args)=>args[0]==='diff'?good:({'HEAD':merge,'HEAD^1':base,'HEAD^2':head})[args[1]];
      assert.equal(sourceOnlyCheckout(kind,env,fakeGit),true);
      for(const change of [{GITHUB_EVENT_NAME:'workflow_dispatch'},{HH_SOURCE_HEAD:'d'.repeat(40)},{HH_SOURCE_BASE:'e'.repeat(40)},{GITHUB_SHA:'f'.repeat(40)}])
        assert.equal(sourceOnlyCheckout(kind,{...env,...change},fakeGit),false);
      assert.equal(sourceOnlyCheckout(kind,env,()=>{throw Error('git unavailable')}),false);
    }
  }
  const ia=workflow('ia-v2.yml'),perf=workflow('hh-public-performance-audit.yml');
  assert.ok(ia.includes('node scripts/ci-specialist-source-only.mjs ia'));
  assert.ok(perf.includes('node scripts/ci-specialist-source-only.mjs perf'));
  assert.ok(ia.includes("needs.browser_preflight.outputs.source_only != 'true' && 'postgres:17-alpine'"));
  assert.ok(ia.includes("needs.browser_preflight.outputs.source_only != 'true' && 'redis:7-alpine'"));
  assert.ok(perf.includes("steps.snapshot_scope.outputs.changed == 'true' && steps.snapshot_scope.outputs.source_only != 'true'"));
  for(const file of sourceOnlyTests.ia) assert.ok(ia.split('\n  verify:')[0].includes(file));
  for(const file of sourceOnlyTests.perf) assert.ok(perf.includes(file),file);
});


test('reviewed Core versions deduplicate IA prebuild only on existing private App UI',()=>{
  const ia=workflow('ia-v2.yml');
  const build=ia.split('- name: Real IA browser build with verified Core prebuild reuse')[1].split('- name: Full TypeScript outside production PR')[0];
  assert.ok(build.includes('aed6d70922680f3c664aa793d066309a90ce8214'));
  assert.ok(build.includes('80665a0c3531989d71e93d6e69ef6ef6d53ef900'));
  assert.ok(build.includes("fields[i]!=='M'"));
  assert.ok(build.includes('if(!hasUI) process.exit(1)'));
  assert.ok(build.includes('messages-bottom-navigation'));
  assert.ok(build.includes('npm run build'));
  assert.ok(build.includes('./node_modules/.bin/next build --no-lint'));
  assert.ok(ia.includes('run: npm run verify:ia-v2'));
});
test('performance audit resolves Lighthouse once and retains all twelve matched runs',()=>{
  const perf=workflow('hh-public-performance-audit.yml');
  assert.equal((perf.match(/npm install --prefix "\$RUNNER_TEMP\/hh-lighthouse-tools"/g)||[]).length,1);
  assert.ok(perf.includes('lighthouse@13.6.0'));
  assert.ok(perf.includes('timeout 135s "$lighthouse" "$origin$path"'));
  assert.ok(perf.includes('for pass in 1 2; do'));
  assert.ok(perf.includes('for lang in en ru es; do'));
  assert.ok(perf.includes('for candidate in before after; do'));
  assert.ok(perf.includes('node scripts/report-home-mobile-compare.mjs artifacts/home-perf'));
  assert.ok(perf.includes('Restore production-owned scenario audio for build-required audits'));
});

test('Public Performance retains independent snapshots and a real fallback for unproven coaching tests',()=>{
 const y=workflow('hh-public-performance-audit.yml');
 const step=name=>y.split('- name: '+name)[1]?.split('\n      - name:')[0];
 const owner=step('Resolve protected Core ownership');
 assert.match(owner,/git show "\$tested_base:scripts\/ci-site-video-scope\.mjs"/);
 assert.match(owner,/--prebuild-owner-proof/);
 const regular=step('Actual Next production build and public document generation');
 assert.match(regular,/tested_base == ''/);
 assert.match(regular,/npm run build && node scripts\/build-public-html-snapshots\.mjs/);
 const delegated=step('Build public documents while Core runs the identical coaching suite');
 assert.match(delegated,/tested_base != ''/);
 assert.match(delegated,/--prepare[\s\S]+npm --ignore-scripts run build[\s\S]+node scripts\/build-public-html-snapshots\.mjs/);
 assert.match(step('Verify completed Core coaching evidence'),/--completed-core-proof/);
 const fallback=step('Run deferred coaching tests locally');
 assert.match(fallback,/steps\.coaching_core\.outputs\.verified != 'true'/);
 assert.match(fallback,/git worktree add --detach[\s\S]+npm run test:coaching:release/);
});

test('Release re-audit retains browser, generated assets and real compilation when Core owns duplicate prebuild tests',()=>{
 const y=workflow('release-reaudit.yml');
 assert.match(y,/git show "\$tested_base:scripts\/ci-site-video-scope\.mjs"/);
 assert.match(y,/--prebuild-owner-proof/);
 for(const name of ['ensure-owner-video-renderer','cache-ancient-coaching-photos','generate-soft-ocean-melody','build-public-card-artwork','build-report-pdf-art','prepare-my-coach-natural-mp4','verify-maya-reader-release','verify-release-reaudit'])
  assert.ok(y.includes('scripts/'+name+'.mjs'),name);
 assert.ok(y.includes('./node_modules/.bin/next build --no-lint'));
 assert.ok(y.includes('npm run build -- --no-lint'));
 assert.ok(y.includes('playwright install --with-deps chromium webkit'));
 assert.doesNotMatch(y,/continue-on-error:\s*true/);
});
test('IA deduplicates literal same-job test:app contracts only, keeping full fallback and real app run',()=>{
 const y=workflow('ia-v2.yml');
 const block=y.split('- name: IA security, ownership and navigation contracts')[1].split('- name: Application, CRM and billing functional contracts')[0];
 const app=y.split('- name: Application, CRM and billing functional contracts')[1].split('- name:')[0];
 assert.ok(block.includes("scripts['pretest:app']"));
 assert.ok(block.includes("scripts['posttest:app']"));
 assert.ok(block.includes('owned.filter(file=>!covered.has(file))'));
 assert.ok(block.includes("['--conditions=react-server','--test',...remaining]"));
 assert.ok(block.includes("result.error||result.status!==0"));
 assert.ok(app.includes("steps.dock-scope.outputs.dock_only != 'true'"));
 assert.ok(app.includes('run: npm run test:app'));
 const body=block.split("<<'HH_IA_TEST_DEDUP'")[1].split('\n          HH_IA_TEST_DEDUP')[0];
 assert.ok(body.includes("tests/app-auth-pkce.integration.mjs"));
 assert.ok(body.includes("tests/app-http-security.test.mjs"));
 assert.ok(body.includes("tests/admin-login-security.test.mjs"));
});


test('IA shallow checkout and specialist static media reuse are pinned and fail closed',()=>{
  const ia=workflow('ia-v2.yml'), perf=workflow('hh-public-performance-audit.yml'), core=workflow('hh-pr-core-release.yml');
  assert.ok(ia.includes('exact_base: ${{ steps.readiness.outputs.exact_base }}'));
  assert.ok(ia.includes('echo \'exact_base=false\' >> "$GITHUB_OUTPUT"'));
  assert.ok(ia.includes("needs.browser_preflight.outputs.exact_base == 'true') && 2 || 120"));
  assert.ok(ia.includes('9e0da24ec49147ad819be43ddb475921ba4b2e3c'));
  assert.ok(ia.includes("git('rev-parse','HEAD:.github/workflows/hh-pr-core-release.yml')!==core"));
  assert.ok(ia.includes("git('rev-parse','HEAD:scripts/ci-quick-route.mjs')!==router"));
  const key=core.split('\n').find(line=>line.includes('key: hh-core-static-media-v1-')).trim();
  for(const s of [ia,perf]){
    const restore=s.split('      - name: Restore protected public WAV and WebP cache (read-only)')[1].split('\n      - name:')[0];
    assert.ok(restore.includes('actions/cache/restore@v4'));
    assert.ok(restore.includes(key));
    assert.ok(s.includes("HH_CI_STATIC_MEDIA_CACHE: '1'"));
  }
});


test('Owner Telegram media CI isolates signed Ubuntu archives and defers draft-only work',()=>{
 const y=workflow('hh-owner-telegram-video.yml');
 const install=y.split('- name: Install FFmpeg and FFprobe on the existing runner for real media acceptance')[1]?.split('\n      - name:')[0];
 assert.ok(install);
 assert.match(y,/^    types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]$/m);
 assert.match(y,/^  owner-video:\n    if: \$\{\{ github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false \}\}$/m);
 assert.match(y,/^  workflow_dispatch:/m);
 assert.match(install,/shell: bash/);
 assert.match(install,/timeout-minutes: 5/);
 assert.match(install,/set -euo pipefail/);
 assert.match(install,/test -r "\$keyring"/);
 assert.match(install,/keyring=\/usr\/share\/keyrings\/ubuntu-archive-keyring\.gpg/);
 assert.equal((install.match(/deb \[signed-by=\$keyring\] https:\/\/(?:archive|security)\.ubuntu\.com\/ubuntu noble(?:-updates|-security)? /g)||[]).length,3);
 for(const suite of ['noble','noble-updates','noble-security']) assert.ok(install.includes('/ubuntu '+suite+' main'),suite);
 assert.match(install,/Dir::Etc::sourcelist=\$source_list/);
 assert.match(install,/Dir::Etc::sourceparts=-/);
 assert.match(install,/APT::Update::Error-Mode=any/);
 assert.match(install,/sudo apt-get "\$\{apt_options\[@\]\}" update -qq/);
 assert.match(install,/sudo apt-get "\$\{apt_options\[@\]\}" install -y -qq ffmpeg/);
 assert.doesNotMatch(install,/trusted=yes|--allow-unauthenticated|AllowInsecureRepositories|packages\.microsoft\.com/);
 assert.match(install,/ffmpeg -version >\/dev\/null\n\s+ffprobe -version >\/dev\/null/);
 assert.doesNotMatch(y,/continue-on-error:\s*true/);
 for(const retained of ['ci-ffmpeg-static','tests/dot-story-ffmpeg-integration.test.mjs','scripts/verify-telegram-owner-video-media.mjs','npm run build','scripts/ensure-owner-video-renderer.mjs --verify-trace']) assert.ok(y.includes(retained),retained);
});
