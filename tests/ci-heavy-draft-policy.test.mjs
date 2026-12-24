import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import { parsePrTrigger, matchesTrigger } from '../lib/ci/specialist-aggregate.mjs';

const workflows = [
  'assessment-range-mobile-browser.yml',
  'hh-home-conversation.yml',
  'site-video-browser.yml',
];

const read = name => readFileSync(new URL('../.github/workflows/' + name, import.meta.url), 'utf8');
 
test('optional benchmark browser has explicit label-only entry, not a required Ready PR gate', () => {
  const name='hh-benchmark-public-browser.yml';
  const source=read(name);
  const route=parsePrTrigger(source,'.github/workflows/'+name);
  assert.deepEqual(route.types,['labeled']);
  assert.equal(matchesTrigger(route,['scripts/benchmarking/public-browser-smoke.mjs'],'codex/public-book-library'),false);
  assert.match(source,/github\.event\.label\.name == 'qa-optional'/);
  assert.match(source,/^  workflow_dispatch:/m);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});


for (const name of workflows) {
  test(name + ': draft skips heavy job, but ready-for-review and later commits trigger it', () => {
    const source = read(name);
    const pr = source.match(/^  pull_request:\s*\n([\s\S]*?)(?=^  (?:push|workflow_dispatch|schedule|workflow_call):|^permissions:|^concurrency:|^jobs:)/m);
    assert.ok(pr, 'pull_request missing: ' + name);
    for (const event of ['opened', 'synchronize', 'reopened', 'ready_for_review', 'converted_to_draft']) {
      assert.match(pr[1], new RegExp('\\b' + event + '\\b'), 'missing event ' + event);
    }
    const jobBlock = source.split(/^jobs:\s*$/m)[1];
    assert.ok(jobBlock, 'jobs block missing');
    const jobNames = [...jobBlock.matchAll(/^  ([a-z][a-z0-9-]+):\s*$/gm)].map(match => match[1]);
    const expanded = name === 'site-video-browser.yml';
    assert.equal(jobNames.length, expanded ? 2 : 1, 'unexpected job count; update all jobs when expanding workflow');
    if (expanded) {
      assert.deepEqual(jobNames, ['browser','admin-verified-owner-browser']);
      assert.ok(jobBlock.includes("    if: ${{ github.event_name == 'workflow_dispatch' || (github.event_name == 'pull_request' && github.event.pull_request.draft == false) }}"),
        'The protected owner job must run on Ready PRs or explicit manual QA, not Draft or production push');
      assert.match(jobBlock, /postgres:17-alpine/);
      assert.match(jobBlock, /redis:7-alpine/);
      assert.match(jobBlock, /\/api\/app\/practitioner\/open|verify-site-video-admin-browser\.mjs/,
        'Protected browser job must run the verified owner, not a fabricated v1 cookie');
    }
    assert.match(jobBlock, /if: \${\{ github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false \}\}/);
    assert.match(source, /^concurrency:/m);
    const expectedCancel = name === 'site-video-browser.yml'
      ? "cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"
      : "cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
    assert.ok(source.includes(expectedCancel), name + ': cancellation is scoped to this PR synchronize');
    assert.doesNotMatch(source, /continue-on-error:\s*true/);
  });
}

test('production post-merge push and explicit manual verification are not disabled', () => {
  for (const name of ['hh-home-conversation.yml', 'site-video-browser.yml']) {
    const s = read(name);
    assert.match(s, /^  push:/m, name + ' lost production push verification');
  }
  for (const name of ['assessment-range-mobile-browser.yml', 'hh-benchmark-public-browser.yml']) {
    const s = read(name);
    assert.match(s, /^  workflow_dispatch:/m, name + ' lost manual acceptance');
  }
});

test('short CI contract tests run even when expensive browser gates are draft-skipped', () => {
  const guard = read('hh-pr-sweep-guard.yml');
  assert.match(guard, /tests\/ci-heavy-draft-policy\.test\.mjs/);
  const command = guard.match(/^\s*-\s*run: node --test ([^\n]+)/m)?.[1];
  assert.ok(command, 'fast Guard must execute its own unit command');
  for (const name of ['tests/pr-sweep-guard.test.mjs', 'tests/required-gate-policy.test.mjs',
    'tests/ci-heavy-draft-policy.test.mjs']) {
    assert.ok(command.split(/\s+/).includes(name), name+' must execute in Guard CI');
  }
  assert.match(guard, /^  pull_request:/m);
});

test('Draft, failed Core, non-PR and failed specialist cannot pass one-runner required merge gate',()=>{
 const core=read('hh-pr-core-release.yml');
 assert.ok(core.includes("  pull_request:\n") && core.includes("types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]"));
 assert.match(core,/^  hh-merge-check:/m);
 assert.doesNotMatch(core,/^  hh-specialist:|^  release-ready:|^  hh-core-verified:/m);
 const scope=core.split('  scope:')[1]?.split('  hh-merge-check:')[0];
 assert.ok(scope?.includes("github.event.pull_request.draft == false"));
 const gate=core.split('  hh-merge-check:')[1]?.split('  hh-eslint-repair:')[0];
 assert.ok(gate.includes('ci-specialist-aggregate.mjs'));
 assert.ok(gate.includes("PR_DRAFT: ${{ github.event.pull_request.draft }}"));
 assert.ok(gate.includes('if [[ "$EVENT_NAME" == pull_request && "$PR_DRAFT" == true ]]; then'),'draft specialist logic stays fail-closed');
 assert.ok(gate.includes('[[ "$EVENT_NAME" == pull_request ]] || {'),'non-PR specialist logic stays fail-closed');
 assert.ok(gate.includes('Fail closed if mandatory Core failed'));
 assert.ok(gate.includes('[[ "$EVENT_NAME" == pull_request && "$PR_DRAFT" != true && "$SCOPE_RESULT" == success ]]'),'failed/missing Core must be red, not skipped green');
 assert.ok(gate.includes('Confirm one-runner Core and independent specialist release evidence'));
 assert.match(gate,/Unified Core gate passed/);
 assert.match(core,/run: npm run build/);
 assert.equal((core.match(/^  hh-merge-check:/gm) || []).length,1);
});

const runGroupSuffix = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
const prOnlyCancellation = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
const firstAttemptGroupSuffix = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
const syncOnlyFirstAttemptCancellation = "${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
const supersededRunWorkflows = [
  ['hh-crm-source-check.yml', 'hh-crm-source'],
  ['practice-google-browser.yml', 'hh-practice-google'],
  ['practitioner-presentations.yml', 'hh-practitioner-presentations'],
  ['hh-private-audio-e2e.yml', 'hh-private-audio'],
  ['practice-visual-browser.yml', 'hh-practice-visual'],
];

for (const [workflow, key] of supersededRunWorkflows) {
  test(workflow + ': superseded PR runs preserve push audit', () => {
    const source = read(workflow);
    assert.match(source, /^  pull_request:/m);
    assert.match(source, /^jobs:/m);
    assert.equal((source.match(/^concurrency:/gm) || []).length, 1);
    const attemptScoped = ['hh-crm-source-check.yml','hh-private-audio-e2e.yml','practice-visual-browser.yml'].includes(workflow);
    assert.ok(source.includes('group: ' + key + '-' + (attemptScoped ? firstAttemptGroupSuffix : runGroupSuffix)));
    const cancelCondition = attemptScoped ? syncOnlyFirstAttemptCancellation : prOnlyCancellation;
    assert.ok(source.includes('cancel-in-progress: ' + cancelCondition));
    assert.doesNotMatch(source, /continue-on-error:\s*true/);
  });
}

test('non-PR push verification is still triggered for release-sensitive suites', () => {
  for (const name of ['practice-google-browser.yml', 'practitioner-presentations.yml', 'hh-private-audio-e2e.yml', 'practice-visual-browser.yml']) {
    assert.match(read(name), /^  push:/m);
  }
});

test('browser readiness polling preserves 120 Bash attempts without unused iterator', () => {
  for (const name of ['practice-google-browser.yml', 'practice-visual-browser.yml']) {
    assert.ok(read(name).includes('for ((i=1; i<=120; i++)); do'));
    assert.ok(!read(name).includes('for i in $(seq 1 120); do'));
  }
});

const draftStageWorkflows = [
  'hh-crm-source-check.yml',
  'hh-private-audio-e2e.yml',
  'practice-google-browser.yml',
  'practice-visual-browser.yml',
  'practitioner-presentations.yml',
];

for (const name of draftStageWorkflows) {
  test(name + ': Draft skips costly jobs but Ready and subsequent commits run them', () => {
    const source = read(name);
    assert.ok(source.includes('  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]'));
    assert.match(source, /^  pull_request:[\s\S]*?^    paths:/m);
    const jobs = source.split(/^jobs:\s*$/m)[1];
    assert.ok(jobs, 'jobs missing: ' + name);
    const jobNames = [...jobs.matchAll(/^  ([a-z][a-z0-9-]*):\s*$/gm)].map(item => item[1]);
    assert.ok(jobNames.length >= 1, 'no job names: ' + name);
    const stage = "    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
    for (const job of jobNames) {
      assert.ok(jobs.includes('  ' + job + ':\n' + stage), 'Draft gate missing: ' + name + '/' + job);
    }
    assert.match(source, /^concurrency:\s*\n  group:/m);
    const attemptScoped = ['hh-crm-source-check.yml', 'hh-private-audio-e2e.yml', 'practice-visual-browser.yml'].includes(name);
    const syncOnlyCondition = "github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize'";
    const prOnlyCondition = "github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize'";
    const condition = attemptScoped ? syncOnlyCondition : prOnlyCondition;
    assert.ok(source.includes("  cancel-in-progress: ${{ " + condition + " }}"));
    assert.doesNotMatch(source, /continue-on-error:\s*true/);
  });
}

test('Draft staging retains release and manual verification events', () => {
  for (const name of ['hh-private-audio-e2e.yml', 'practice-google-browser.yml', 'practice-visual-browser.yml', 'practitioner-presentations.yml']) {
    assert.match(read(name), /^  push:/m, 'push audit must remain: ' + name);
  }
  assert.match(read('hh-crm-source-check.yml'), /^  workflow_dispatch:/m);
});

const prodBuildReuse = [
  ['hh-profile-axis-matching.yml', ['TypeScript check','Build site'], 'axis-unit-types-build'],
  ['hh-energywork-ai.yml', ['TypeScript verification','Production compile'], 'verify'],
];

test('one core TS/build per production Ready PR; specialist validation remains independent', () => {
  const core=read('hh-pr-core-release.yml');
  assert.ok(core.includes("  pull_request:\n") &&
    core.includes("types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]") &&
    core.includes("    branches: ['codex/public-book-library']"),
    'core must rerun on source push and signed Ready recovery, retaining the production base');
  assert.match(core,/run: npm run build/);
  assert.match(core,/^  hh-merge-check:/m);
  assert.match(core,/ci-specialist-aggregate\.mjs/);
  for(const [workflow,stepNames,job] of prodBuildReuse){
    const src=read(workflow);
    assert.match(src,/^  pull_request:\s*\n\s+types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/m);
    assert.match(src,/if: \$\{\{ github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false \}\}/);
    assert.match(src,new RegExp('^  '+job+':','m'));
    const ifLine="if: \${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
    for(const step of stepNames){
      assert.ok(src.includes('- name: '+step+'\n        '+ifLine+'\n        run:'),workflow+' must reuse core '+step+' only on production PR');
    }
    assert.match(src,/run: npm ci --no-audit --no-fund/);
    assert.match(src,/node --test/);
    assert.match(src,/eslint/);
    assert.match(src,/run: npm run build/);
    assert.doesNotMatch(src,/continue-on-error:\s*true/);
  }
});
test('Energywork cancels superseded PR commits only, never manual verification',()=>{
  const src=read('hh-energywork-ai.yml');
  assert.match(src,/^  workflow_dispatch:/m);
  assert.ok(src.includes("group: hh-energywork-\${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"));
  assert.ok(src.includes("cancel-in-progress: \${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"));
});


const dedupWave2 = [
  ['hh-support-guided-recommendations.yml', ['Typecheck', 'Build'], ['focused-unit-types-build']],
  ['hh-my-progress-release.yml', ['Typecheck', 'Production build'], ['private-progress']],
  ['hh-messenger-notification-build.yml', ['Next.js production build (no provider keys)'], ['notification-build']],
];

test('wave 2: production Ready uses one shared full build but retains real specialist tests', () => {
  const core=read('hh-pr-core-release.yml');
  assert.match(core,/^  hh-merge-check:/m);
  assert.match(core,/run: npm run build/);
  const reuse="if: \${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  for(const [filename, steps, jobs] of dedupWave2){
    const source=read(filename);
    assert.match(source,/^  pull_request:\s*\n\s+types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/m);
    for(const job of jobs){
      assert.ok(source.includes('  '+job+':\n    if: \${{ github.event_name != \'pull_request\' || github.event.pull_request.draft == false }}'),filename+' draft policy');
    }
    for(const step of steps){
      assert.ok(source.includes('- name: '+step+'\n        '+reuse+'\n        run:'),filename+' build/type step must rely on core only for production PR');
    }
    assert.match(source,/node --test/);
    assert.match(source,/eslint/);
    assert.match(source,/npm run build/);
    assert.doesNotMatch(source,/continue-on-error:\s*true/);
  }
});
test('Support Guide checks browser syntax on PRs and runs browser QA on push or dispatch',()=>{
  const source=read('hh-support-guided-recommendations.yml');
  const [focused,browser]=source.split(/^  mobile-browser:\n/m);
  assert.match(focused,/node --check scripts\/verify-holistic-support-guided-card\.mjs/);
  assert.match(focused,/^  push:/m);
  assert.match(focused,/^  workflow_dispatch:/m);
  assert.match(browser,/^    if: \$\{\{ github\.event_name != 'pull_request' \}\}$/m);
  assert.match(browser,/playwright install --with-deps chromium webkit/);
  assert.match(browser,/^          node scripts\/verify-holistic-support-guided-card\.mjs$/m);
});
test('wave 2: messenger delegates duplicate booking lint and tsc only on protected production PRs',()=>{
  const source=read('hh-messenger-notification-build.yml');
  assert.ok(source.includes('npx --no-install eslint lib/app/repository.js'));
  const booking=source.split('      - name: Booking lint and TypeScript\n')[1]?.split('      - name: Lint new notification')[0];
  assert.ok(booking);
  assert.match(booking,/if \[\[ "\$GITHUB_EVENT_NAME" != "pull_request" \|\| "\$HH_TARGET_BASE" != "codex\/public-book-library" \]\]; then\n\s+npx --no-install eslint lib\/app\/repository\.js/);
  assert.ok(source.includes('if [[ "$GITHUB_EVENT_NAME" != "pull_request" || "$HH_TARGET_BASE" != "codex/public-book-library" ]]; then'));
  assert.ok(source.includes('npx --no-install tsc --noEmit'));
  assert.ok(source.includes('HH_TARGET_BASE: \${{ github.event.pull_request.base.ref }}'));
  assert.ok(source.includes("cancel-in-progress: \${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"));
  assert.match(source,/^  workflow_dispatch:/m);
});
test('duplicate Profile Axis lint is delegated only to protected Core; strict writer lint and OAuth stay independent',()=>{
  const source=read('hh-profile-axis-matching.yml');
  const gate="if: "+ "$"+"{{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  assert.ok(source.includes('- name: Scoped ESLint\n        '+gate+'\n        run: |'));
  assert.match(source,/- name: Lint writer API, UI and contracts\n\s+run: npx --no-install eslint --max-warnings 0/);
  assert.match(source,/node --conditions=react-server --test tests\/app-auth-pkce\.integration\.mjs/);
  assert.match(source,/tests\/account-picker-disclosure-verifier\.test\.mjs/);
  assert.match(source,/tests\/intelligence-risk\.test\.mjs/);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('Reiki capture retains every test and installs only locked TypeScript for unchanged reviewed dependencies',()=>{
  const source=read('reiki-enquiry-capture-ci.yml');
  const planner=source.split('      - name: Plan exact reviewed Reiki capture dependency closure\n')[1]?.split('      - name: Install only locked TypeScript')[0];
  assert.ok(planner);
  assert.ok(planner.includes("github.event_name == 'pull_request' && github.event.pull_request.base.ref == 'codex/public-book-library'"));
  const rows=planner.split("done <<'HH_CAPTURE_REVIEWED'\n")[1]?.split('          HH_CAPTURE_REVIEWED\n')[0]?.trim().split('\n').map(line=>line.trim().split(/\s+/));
  assert.equal(rows?.length,26);
  assert.equal(new Set(rows.map(row=>row[1])).size,26);
  assert.ok(rows.every(([sha])=>/^[a-f0-9]{40}$/.test(sha)));
  for(const name of ['tests/kundalini-reiki-course.test.mjs','tests/reiki-unified-order-capture.test.mjs','tests/academy-course-capture.test.mjs','tests/reiki-landing-conversion.test.mjs','tests/contact-channel-chooser.test.mjs','tests/reiki-mobile-order-crm.test.mjs','tests/remote-energy-support-booking.test.mjs','tests/energywork-kundalini-ygg-study.test.mjs','tests/holistic-support-consultation-tests-separation.test.mjs']){
    assert.ok(rows.some(row=>row[1]===name),name);
    assert.ok(source.split('      - name: Confirm Kundalini and Reiki course capture behaviour')[1].includes(name),name);
  }
  for(const name of ['package.json','package-lock.json','lib/practitioners/public-service-enquiry-input.mjs','lib/assessments/contracts.js']) assert.ok(rows.some(row=>row[1]===name),name);
  assert.ok(planner.includes('git hash-object -- "$file" 2>/dev/null || true'));
  assert.ok(planner.includes('if [[ "$actual" != "$expected" ]]; then minimal=false; fi'));
  assert.ok(source.includes("if: steps.capture-deps.outputs.minimal == 'true'"));
  assert.ok(source.includes("if: steps.capture-deps.outputs.minimal != 'true'\n        run: npm ci --no-audit --no-fund"));
  assert.match(source,/entry\.integrity/);
  assert.match(source,/entry\.hasInstallScript/);
  assert.match(source,/npm ci --prefix "\$tmp" --include=dev --ignore-scripts/);
  assert.match(source,/npx --no-install tsc --noEmit/);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('wave 2: My Progress production post-merge checks keep full independent compile',()=>{
  const source=read('hh-my-progress-release.yml');
  assert.match(source,/^  push:/m);
  assert.match(source,/run: npm run build/);
  assert.ok(source.includes("github.event_name != 'pull_request'"));
});


// Heavy workflows must execute on Ready-for-review and later commits, while
// non-mergeable Draft PRs avoid expensive full matrices on intermediate pushes.
const highCostDraftSuites = [
  ['hh-app-r1.yml', ['unit-build', 'course-banner-browser', 'database'], true],
  ['hh-app-browser.yml', ['browser'], true],
  ['opora-module-ci.yml', ['module-routing', 'as56-mobile-browser'], true],
  ['hh-public-services-production.yml', ['public-services'], false],
];
test('wave 4: App, OPORA and public-services Draft gates preserve full Ready acceptance', () => {
  const core=read('hh-pr-core-release.yml');
  assert.match(core,/^  hh-merge-check:/m);
  assert.match(core,/ci-specialist-aggregate\.mjs/);
  assert.match(core,/run: npm run build/);
  const trigger='    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]';
  const gate='    if: $'+"{{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
  for (const [name, jobNames, pushAudit] of highCostDraftSuites) {
    const source=read(name);
    assert.ok(source.includes('  pull_request:\n'+trigger+'\n'),name+' must rerun when Draft becomes Ready');
    assert.ok(source.includes("branches: ['codex/public-book-library']") ||
      /^    branches:\s*\n\s+- codex\/public-book-library/m.test(source),
      name+' must target production explicitly');
    if(pushAudit)assert.match(source,/^  push:/m,name+' lost push verification');
    assert.equal((source.match(/^concurrency:/gm)||[]).length,1);
    const expectedCancel = ['hh-app-r1.yml','hh-app-browser.yml'].includes(name)
      ? "cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && (github.event.action == 'synchronize' || github.event.action == 'converted_to_draft') }}"
      : "cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
    assert.ok(source.includes(expectedCancel), name + ': cancellation is scoped to this PR synchronize');
    assert.doesNotMatch(source,/continue-on-error:\s*true/);
    const jobs=source.split(/^jobs:\s*$/m)[1];
    assert.ok(jobs,name+' has no jobs');
    if (name === 'hh-app-r1.yml') {
      // Exact-head impact routing retains non-PR exhaustive checks and skips
      // expensive jobs only after the scope job proves a modified UI-only PR.
      assert.ok(jobs.includes('  impact:\n    name: route-expensive-app-suites\n'+gate+'\n'),
        'App R1 impact job must skip Draft');
      const unit = jobs.split('  unit-build:\n')[1]?.split('  course-banner-browser:\n')[0];
      assert.ok(unit && unit.includes('needs: impact'), 'App R1 unit must depend on exact-head impact');
      assert.match(unit, /needs\.impact\.result == 'success'/);
      assert.match(unit, /needs\.impact\.outputs\.profile == 'true'/);
      assert.match(unit, /github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false/,
        'App R1 unit must never run for Draft; CI-only edits delegate to Core');
      const gated = {
        'course-banner-browser': 'banner',
        database: 'database',
      };
      for (const [job, output] of Object.entries(gated)) {
        const target = '  ' + job + ':\n    needs: impact\n';
        assert.ok(jobs.includes(target), name + '/' + job + ' must depend on fail-closed impact routing');
        assert.ok(jobs.includes('needs.impact.result ==') && jobs.includes('needs.impact.outputs.' + output + ' =='),
          name + '/' + job + ' must require successful scope and strict route');
      }
    } else if (name === 'hh-app-browser.yml') {
      assert.match(jobs, /  browser:\n[\s\S]*?    if: github\.event_name != 'pull_request'/);
      assert.ok(jobs.split('  browser-journey-complete:\n')[1]?.includes('Fast App R1 browser-source contracts on PR'));
    } else {
      for (const job of jobNames) assert.ok(jobs.includes('  ' + job + ':\n' + gate + '\n'),
        name + '/' + job + ' must run when ready and retain non-PR events');
    }
  }
  const browser=read('hh-app-browser.yml');
  const summaryGate='    if: $'+"{{ always() && (github.event_name != 'pull_request' || github.event.pull_request.draft == false) }}";
  assert.ok(browser.includes('  browser-journey-complete:\n'));
  assert.ok(browser.includes(summaryGate),'browser suite aggregate must be fail-closed on Ready');
  assert.match(browser,/run: test "\$MATRIX_RESULT" = success/);
});

const PR_NUMBER_CANCELLATION_BROWSER_PILOT = [["hh-public-journey-wave1.yml","hh-public-wave1"]];
test('consolidated public journey browser cancels obsolete PR heads without other events',()=>{
  const suffix="${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}";
  const cancel="${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}";
  const required={
    'hh-public-journey-wave1.yml':['verify-public-pathway-mobile.mjs','verify-public-pathway-toronto-mobile.mjs','npm run build','tests/public-pathway-migration.test.mjs','tests/public-pathway-toronto.test.mjs'],
  };
  for(const [filename,group] of PR_NUMBER_CANCELLATION_BROWSER_PILOT){
    const source=read(filename);
    assert.match(source,/^  pull_request:/m,'PR coverage missing: '+filename);
    assert.match(source,/^    paths:/m,'Path coverage missing: '+filename);
    assert.equal((source.match(/^concurrency:/gm)||[]).length,1,filename+' must have exactly one concurrency block');
    assert.ok(source.includes('group: '+group+'-'+suffix),filename+' must group by immutable PR number');
    assert.ok(source.includes('cancel-in-progress: '+cancel),filename+' must not cancel production or manual');
    assert.match(source,/^jobs:/m);
    for(const contract of required[filename])assert.ok(source.includes(contract),filename+' lost '+contract);
    assert.ok(!source.includes('continue-on-error: true'),filename+' cannot hide real failures');
  }
});


test('PR-number cancellation browser suites use shellchecked bounded readiness loops',()=>{
  for(const [file,limit] of [['hh-public-journey-wave1.yml',75]]){
    const source=read(file);
    assert.ok(source.includes('for ((i=1; i<='+limit+'; i++)); do'),
      file+' readiness loop must use the counter and remain bounded');
    assert.ok(!source.includes('for i in $(seq 1 '+limit+'); do'),
      file+' must not reintroduce shellcheck SC2034');
  }
});



test('Ideas & Coaching PR validates source contracts while manual acceptance owns unique browsers', () => {
  const source=read('hh-ideas-coaching-public.yml');
  const core=read('hh-pr-core-release.yml');
  assert.match(source,/^  pull_request:\s*\n    types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/m);
  assert.match(source,/^    branches: \[codex\/public-book-library\]/m);
  assert.match(source,/^  workflow_dispatch:/m);
  assert.match(source,/^concurrency:\s*\n  group: hh-ideas-coaching-/m);
  const dollar=String.fromCharCode(36);
  assert.ok(source.includes('group: hh-ideas-coaching-'+dollar+"{{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"));
  assert.ok(source.includes('cancel-in-progress: '+dollar+"{{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"));
  const jobGate='    if: '+dollar+"{{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
  assert.ok(source.includes('  public-coaching-release:\n'+jobGate+'\n'),
    'Only a Ready PR or manual dispatch may run expensive browser acceptance');
  const tsGate='        if: '+dollar+"{{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  assert.ok(source.includes('      - name: TypeScript noEmit\n'+tsGate+'\n        run: npx --no-install tsc --noEmit'),
    'Manual/other branch typecheck stays, production PR relies on core');
  // The focused job runs discovery in an existing multi-file node --test
  // command. Require real execution, not an obsolete single-file invocation.
  assert.ok(source.split('\n').some(line=>line.includes('node --test ') &&
    line.includes('tests/public-coaching-discovery.test.mjs')),
    'public discovery must remain a real executed specialist source test');
  // Core runs the same contract in the mandatory package prebuild; retain
  // both real gates while rejecting the stale literal command formatting.
  const prebuild=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).scripts.prebuild;
  assert.ok(prebuild.includes('node --test tests/public-coaching-discovery.test.mjs'),
    'mandatory Core Next build must still execute public coaching discovery');
  for(const preserved of [
    '- name: Next.js production build (manual full acceptance only)\n        if: github.event_name != \'pull_request\'\n        run: npm run build',
    'playwright install --with-deps chromium webkit',
    'node scripts/verify-coaching-lounge-mobile.mjs',
    'node scripts/verify-holistic-support-browser.mjs',
    'node --check scripts/verify-ideas-mobile-browser.mjs'
  ]) assert.ok(source.includes(preserved),'Missing source or manual acceptance: '+preserved);
  for (const name of ['Install isolated mobile browsers', 'Real choice-first mobile journey in Chromium and WebKit (EN/RU/ES)']) {
    assert.ok(source.includes('- name: '+name+'\n        if: github.event_name != \'pull_request\''),name+' cannot repeat on PR');
  }
  const manualJourney = source.split('- name: Real choice-first mobile journey in Chromium and WebKit (EN/RU/ES)')[1]?.split('\n      - uses:')[0] || '';
  assert.match(manualJourney, /if: github\.event_name != 'pull_request'/);
  assert.match(manualJourney, /node scripts\/verify-ideas-mobile-browser\.mjs/);
  assert.match(core,/^  hh-merge-check:/m);
  assert.match(core,/run: npm run build/);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('Holistic Support mock screenshots run after merge or on exact existing #2483 QA; PR retains source contracts', () => {
  const source = read('hh-support-mobile-mock-browser.yml');
  const core = read('hh-pr-core-release.yml');
  assert.match(source, /^  pull_request:/m);
  assert.match(source, /^  push:/m);
  const boundedBrowserGate="${{ github.event_name != 'pull_request' || github.event.pull_request.number == 2483 }}";
  for (const name of [
    'Install Chromium and WebKit (post-merge visual audit)',
    'Check 320 / 390 / 430 in Chromium and WebKit'
  ]) {
    assert.ok(source.includes('- name: '+name+'\n        if: '+boundedBrowserGate),
      'Only production push or exact preapproved PR #2483 may allocate browser matrices: '+name);
  }
  assert.ok(source.includes("if: always() && github.event_name != 'pull_request'"),
    'PRs must not allocate duplicate screenshot artifacts');
  assert.ok((/node --test [^\n]*tests\/greek-video-series\.test\.mjs/).test(source),
    'PR source contracts must still execute');
  assert.ok(source.includes('tests/holistic-support-mobile-mock-parity.test.mjs'),
    'Parity source contract must not be removed');
  assert.match(core, /^  hh-merge-check:/m);
});

test('Mandala Ready executes source contracts; full encoded video/browser available manually', () => {
  const source = read('holistic-support-mandala.yml');
  const core = read('hh-pr-core-release.yml');
  const types = '    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]';
  const gate = "    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
  assert.ok(source.includes('  pull_request:\n' + types + '\n'), 'Draft to Ready event is mandatory');
  assert.ok(source.includes("branches: ['codex/public-book-library']"));
  assert.ok(source.includes('  focused-unit-types-build:\n' + gate + '\n'), 'heavy job only on Ready');
  assert.ok(source.includes('node scripts/verify-holistic-mandala-browser.mjs'));
  assert.ok(source.includes('tests/mandala-export.test.mjs'));
  assert.match(source, /^  workflow_dispatch:/m);
  const browserGate = source.match(/^      - name: Build\n        (if: [^\n]+)$/m)?.[1];
  assert.ok(browserGate, 'real browser Build guard missing');
  for(const clause of ["steps.impact.outputs.browser == 'true'", "github.event_name == 'workflow_dispatch'",
    "github.event_name == 'pull_request'", "startsWith(github.head_ref, 'fix/video-')",
    "startsWith(github.head_ref, 'fix/webkit-')", "startsWith(github.head_ref, 'feat/video-120-scenario-media-bindings-')", "startsWith(github.head_ref, 'feat/meditation-writer-')", "startsWith(github.head_ref, 'feat/video-chat-context-understanding-')"])
    assert.ok(browserGate.includes(clause), 'real browser guard lost '+clause);
  assert.ok(source.includes(browserGate), 'manual and Voice PRs retain real encoded Chromium/WebKit verification');
  assert.ok(source.includes('playwright install --with-deps chromium webkit'));
  assert.ok(source.includes('ffprobe -version'));
  assert.ok(source.includes('ffmpeg -version'));
  assert.ok(source.includes('tests/video-scenario-bindings.test.mjs'), 'scenario candidate contracts remain in the focused suite');
  assert.ok(source.includes('      - name: Audit 120 scenario physical candidates without auto-publication\n        ' + browserGate), '120 scenario audit must share the protected real-media gate');
  assert.ok(source.includes('group: >-') && source.includes("holistic-support-mandala-${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"), 'PR runs share a PR-scoped group and manual attempts stay run-scoped');
  assert.ok(source.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"), 'only superseded first-attempt PR runs are cancelled');
  assert.ok(source.includes("HH_EXACT_HEAD_SHA: ${{ github.event.pull_request.head.sha || github.sha }}"));
  assert.ok(source.includes("HH_VOICE_SKIP_GUIDED_PRACTICES: ${{ startsWith(github.head_ref, 'codex/mandala-cancel-stale-head-cache-') && '1' || '0' }}"), 'only this CI acceleration PR skips the unrelated full Practices UX matrix');
  assert.ok(source.includes("HH_PRACTICES_BROWSER_ENGINE=webkit HH_PRACTICES_CONSENT_ONLY=1"), 'the real consent-label WebKit test remains mandatory');
  assert.ok(source.includes("node scripts/benchmarking/first-video-live-export.mjs"), 'the real encoded WebKit media test remains mandatory');
  const voiceSource=readFileSync('scripts/verify-affirmation-voice-browser.mjs','utf8');
  assert.ok(voiceSource.includes('HH_VOICE_SKIP_GUIDED_PRACTICES==="1"'), 'the opt-out is explicit and CI-only');
  assert.ok(source.includes('Restore Next.js build cache') && source.includes('Restore pinned Playwright WebKit browser'));
  const macosGuard=source.match(/^  voice-webkit-macos:\n    if: (.+)$/m)?.[1] || '';
  assert.ok(macosGuard.includes("needs.webkit_preflight.outputs.media_required == 'true'"),
    'Mac WebKit is now required by BASE-owned actual media impact, not a historical branch prefix');
  assert.ok(source.includes('tested_base:lib/ci/merge-check-light.mjs'),
    'missing BASE classifier must force real WebKit rather than trusting candidate code');
  assert.ok(!browserGate.includes("codex/mandala-cancel-stale-head-cache-"), 'CI-only PR does not trigger Linux product browser matrix');
  assert.match(core, /^  hh-merge-check:/m);
  assert.match(core, /npm run build/);
  assert.doesNotMatch(source, /continue-on-error:\s*true/);
});

test('Support Mobile Draft skips costly mock browser; Ready and production push retain full checks', () => {
  const source=read('hh-support-mobile-mock-browser.yml');
  const types="    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]";
  const gate="    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
  assert.match(source, /^  push:/m, 'production visual acceptance must remain');
  assert.ok(source.includes("branches: ['codex/public-book-library']"));
  assert.ok(source.includes('  pull_request:\n'+types+'\n'));
  assert.ok(source.includes('  mobile-visual-parity:\n'+gate+'\n'));
  assert.equal((source.match(/^concurrency:/gm)||[]).length,1);
  assert.ok(source.includes("group: hh-support-mobile-mock-${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"));
  assert.ok(source.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"),'never cancel production push');
  assert.ok((/node --test [^\n]*tests\/greek-video-series\.test\.mjs/).test(source));
  assert.ok(source.includes('tests/holistic-support-mobile-mock-parity.test.mjs'));
  assert.ok(source.includes('node scripts/verify-holistic-support-mock-fidelity.mjs'));
  assert.ok(source.includes('playwright install --with-deps chromium webkit'));
  assert.ok(source.includes("      - '.github/workflows/hh-support-mobile-mock-browser.yml'"));
  assert.doesNotMatch(source, /continue-on-error:\s*true/);
});


test('wave 5: Support Mock delegates only duplicate production PR TypeScript to unconditional Core', () => {
  const core=read('hh-pr-core-release.yml');
  const mock=read('hh-support-mobile-mock-browser.yml');
  assert.match(core, /run: npm run build/);
  assert.match(core,/^  hh-merge-check:/m);
  assert.match(mock,/^  pull_request:\s*\n    types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/m);
  assert.match(mock,/^  push:/m);
  assert.ok(mock.includes("  mobile-visual-parity:\n    if: $"+"{{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}"));
  assert.ok(mock.includes('- name: Full TypeScript on non-production PR or production push\n        if: $'+"{{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}"+'\n        run: npx --no-install tsc --noEmit --pretty false'));
  assert.match(mock,/node-version: '22'\s*\n          cache: npm/);
  assert.match(mock,/node --test [^\n]*tests\/greek-video-series\.test\.mjs/);
  assert.match(mock,/npx eslint/);
  assert.match(mock,/playwright install --with-deps chromium webkit/);
  assert.ok(mock.includes('node scripts/verify-holistic-support-mock-fidelity.mjs'));
  assert.ok(mock.includes('tests/holistic-support-mobile-mock-parity.test.mjs'));
  assert.doesNotMatch(mock,/continue-on-error:\s*true/);
});

test('wave 5: Support Mock readiness loop is bounded, strict and ShellCheck-clean',()=>{
  const mock=read('hh-support-mobile-mock-browser.yml');
  assert.match(mock,/for \(\(attempt=1; attempt<=120; attempt\+\+\)\); do/);
  assert.match(mock,/if \(\( attempt == 120 \)\); then/);
  assert.match(mock,/tail -80 \/tmp\/hh-support-mock-next\.log/);
  assert.match(mock,/exit 1/);
  assert.doesNotMatch(mock,/for i in \$\(seq 1 120\)/);
});

const heavyDraftStage = [
  ['ia-v2.yml', ['verify']],
  ['hh-public-performance-audit.yml', ['measure-public']],
];

for (const [name, jobs] of heavyDraftStage) {
  test(name + ': skip Draft-only runner work but restore exact Ready checks', () => {
    const source = read(name);
    assert.ok(source.includes('  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]\n'));
    assert.match(source, /^concurrency:/m);
    assert.match(source, /cancel-in-progress:/);
    const block = source.split(/^jobs:\s*$/m)[1];
    assert.ok(block);
    const suffix = '$' + "{{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
    for (const job of jobs) {
      if(name==='hh-public-performance-audit.yml'&&job==='measure-public'){
        // #5212 deliberately collects Draft perf(home) evidence before owner review.
        // Ordinary Drafts must still skip it; this never grants merge/release readiness.
        const condition=block.match(/^  measure-public:\n    if: (.+)$/m)?.[1];
        assert.ok(condition,name+'/'+job+' condition missing');
        const expression=condition.replace(/^\$\{\{\s*|\s*\}\}$/g,'');
        for(const [event,draft,title,expected] of [
          ['pull_request',true,'feat: ordinary draft',false],
          ['pull_request',true,'perf(home): measured candidate',true],
          ['pull_request',true,'feat: perf(home): embedded prefix',false],
          ['pull_request',true,'perf(home-other): unrelated',false],
          ['pull_request',false,'feat: ready candidate',true],
          ['workflow_dispatch',false,'manual audit',true],
        ]){
          const github={event_name:event,event:{pull_request:{draft,title}}};
          const script='const github='+JSON.stringify(github)+';const startsWith=(value,prefix)=>value.startsWith(prefix);Boolean('+expression+')';
          assert.equal(runInNewContext(script,{}, {timeout:100}),expected,name+'/'+job+' '+title);
        }
      }else assert.ok(block.includes('  ' + job + ':\n    if: ' + suffix + '\n'), name + '/' + job + ' Ready gate missing');
    }
    assert.doesNotMatch(source, /continue-on-error:\s*true/);
  });
}

test('optional live SEO audit requires the owner QA label while keeping published push checks',()=>{
  const source=read('hh-live-seo-audit.yml');
  const route=parsePrTrigger(source,'.github/workflows/hh-live-seo-audit.yml');
  assert.deepEqual(route.types,['labeled']);
  assert.equal(matchesTrigger(route,['data/seo.js'],'codex/public-book-library'),false);
  assert.match(source,/github\.event\.label\.name == 'qa-optional'/);
  assert.match(source,/^  push:/m);
  assert.match(source,/^  workflow_dispatch:/m);
  assert.doesNotMatch(source,/continue-on-error:\s*true/);
});

test('Draft staging keeps full IA security, SEO source-build and production monitoring', () => {
  const ia = read('ia-v2.yml');
  // IA workflow changes run their own security and browser acceptance on the exact head.
  assert.match(ia, /'\.github\/workflows\/ia-v2\.yml'/);
  assert.match(ia, /npm run test:app/);
  assert.match(ia, /IA security, ownership and navigation contracts/);
  assert.match(read('hh-actionlint.yml'), /^      - '\.github\/workflows\/\*\*'$/m);
  assert.match(read('hh-pr-core-release.yml'), /node --test tests\/pr-fast-lane\.test\.mjs/);
  assert.match(ia, /verify:ia-v2/);
  assert.match(ia, /redis:7-alpine/);
  assert.match(ia, /^  workflow_dispatch:/m);
  const seo = read('hh-live-seo-audit.yml');
  const sourceBlock = seo.split('  source-build:')[1]?.split('  audit:')[0];
  assert.ok(sourceBlock);
  assert.ok(sourceBlock.includes("github.event.pull_request.draft == false"));
  assert.ok(sourceBlock.includes("github.event.label.name == 'qa-optional'"));
  assert.match(seo,/^  pull_request:\s*\n    types: \[labeled\]/m,'SEO extra QA runs only by explicit PR label');
  assert.match(sourceBlock, /npm run build/);
  assert.match(seo, /^  push:/m);
  assert.match(seo, /^  workflow_dispatch:/m);
  assert.match(seo, /verify-live-sitemap\.mjs/);
  const performance = read('hh-public-performance-audit.yml');
  assert.doesNotMatch(performance, /^  push:/m, 'stale LIVE alias before hourly publication is not postmerge acceptance');
  assert.match(performance, /^  workflow_dispatch:/m);
  assert.match(performance, /tests\/holistic-house-image-quota\.test\.mjs/);
});


// Existing Guard job exercises the new preflight's fail-closed decision table.
// The preflight adds no standalone CI workflow, job, or required check.
import { assessPrReadiness, readExactBaseAncestry } from '../scripts/ci-pr-readiness.mjs';

const earlyRepo = 'andylitvinov-design/books';
const earlyEvent = {
  repository: { full_name: earlyRepo },
  pull_request: {
    number: 4242, draft: false,
    head: { sha: 'a'.repeat(40), repo: { full_name: earlyRepo } },
    base: { ref: 'codex/public-book-library', sha: 'b'.repeat(40) },
  },
};
const earlyLive = {
  number: 4242, state: 'open', draft: false, mergeable: true, mergeable_state: 'clean',
  head: { sha: 'a'.repeat(40), repo: { full_name: earlyRepo } },
  base: { ref: 'codex/public-book-library', sha: 'b'.repeat(40) },
};

test('early readiness accepts current mergeable HEAD without deadlocking pending reviews', () => {
  assert.equal(assessPrReadiness(earlyEvent, earlyLive, earlyRepo).ready, true);
  assert.equal(assessPrReadiness(earlyEvent, { ...earlyLive, mergeable_state: 'blocked' }, earlyRepo).ready, true);
  assert.equal(assessPrReadiness(earlyEvent, { ...earlyLive, mergeable_state: 'unstable' }, earlyRepo).ready, true);
  // A newer production base alone does not require rerunning all old CI suites.
  const advanced = { ...earlyLive, base: { ...earlyLive.base, sha: 'c'.repeat(40) }, mergeable_state: 'behind' };
  assert.equal(assessPrReadiness(earlyEvent, advanced, earlyRepo).ready, true);
});

test('real REST Compare requires a full ordered SHA lineage without head_commit',async()=>{
  const base='b'.repeat(40),head='c'.repeat(40),parent='d'.repeat(40);
  const valid={status:'ahead',behind_by:0,ahead_by:2,total_commits:2,
    base_commit:{sha:base},merge_base_commit:{sha:base},
    commits:[{sha:parent},{sha:head}]};
  const mocked=data=>async(url,options)=>{
    assert.ok(url.includes('/compare/'));
    assert.ok(url.includes('per_page=100'));
    assert.equal(options.headers.authorization,'Bearer test-token');
    return {ok:true,json:async()=>data};
  };
  const live={base:{sha:base},head:{sha:head}};
  const accepted=await readExactBaseAncestry(earlyRepo,live,'test-token',mocked(valid));
  assert.deepEqual(accepted,{status:'ahead',base_sha:base,head_sha:head,merge_base_sha:base});
  for(const wrong of [
    {...valid,status:'diverged'},
    {...valid,behind_by:1},
    {...valid,ahead_by:3},
    {...valid,total_commits:3},
    {...valid,commits:[{sha:head}]},
    {...valid,commits:[{sha:parent},{sha:parent}]},
    {...valid,base_commit:{sha:'e'.repeat(40)}},
    {...valid,merge_base_commit:{sha:'e'.repeat(40)}},
    {...valid,commits:[],head_commit:{sha:head}},
  ])assert.equal(await readExactBaseAncestry(earlyRepo,live,'test-token',mocked(wrong)),null);
  assert.equal(await readExactBaseAncestry(earlyRepo,live,'test-token',
    async()=>({ok:false})),null);
  assert.equal(await readExactBaseAncestry(earlyRepo,{base:{sha:base},head:{sha:base}},
    'test-token',async()=>{throw Error('MUST_NOT_FETCH_IDENTICAL_BASE');}),null);
});

test('BASE_ADVANCED is a separate ancestry-proven advisory, never a security bypass',()=>{
  const moved={...earlyLive,base:{...earlyLive.base,sha:'c'.repeat(40)}};
  const proof={status:'ahead',base_sha:earlyEvent.pull_request.base.sha,
    head_sha:moved.base.sha,merge_base_sha:earlyEvent.pull_request.base.sha};
  assert.equal(assessPrReadiness(earlyEvent,moved,earlyRepo).diagnostic_signal,'BASE_CHANGED_UNVERIFIED');
  assert.equal(assessPrReadiness(earlyEvent,moved,earlyRepo,null,proof).diagnostic_signal,'BASE_ADVANCED');
  for(const invalid of [
    {...proof,status:'diverged'},
    {...proof,base_sha:'d'.repeat(40)},
    {...proof,head_sha:'d'.repeat(40)},
    {...proof,merge_base_sha:'d'.repeat(40)},
  ])assert.equal(assessPrReadiness(earlyEvent,moved,earlyRepo,null,invalid).diagnostic_signal,'BASE_CHANGED_UNVERIFIED');
  assert.equal(assessPrReadiness(earlyEvent,{...moved,mergeable:false},earlyRepo,null,proof).ready,false);
  assert.equal(assessPrReadiness(earlyEvent,earlyLive,earlyRepo,null,proof).diagnostic_signal,null);
});

test('stale dirty mergeability is overridden only by an exact fast-forward Compare proof', () => {
  const proof = {
    status: 'ahead',
    base_sha: earlyLive.base.sha,
    head_sha: earlyLive.head.sha,
    merge_base_sha: earlyLive.base.sha,
  };
  const staleDirty = { ...earlyLive, mergeable: false, mergeable_state: 'dirty' };
  assert.equal(assessPrReadiness(earlyEvent, staleDirty, earlyRepo, proof).ready, true);
  const mutations = [
    [{ ...proof, status: 'diverged' }, 'diverged'],
    [{ ...proof, base_sha: 'c'.repeat(40) }, 'wrong-base'],
    [{ ...proof, head_sha: 'c'.repeat(40) }, 'wrong-head'],
    [{ ...proof, merge_base_sha: 'c'.repeat(40) }, 'not-fast-forward'],
  ];
  for (const [candidate, label] of mutations) {
    const result = assessPrReadiness(earlyEvent, staleDirty, earlyRepo, candidate);
    assert.equal(result.ready, false, label);
    assert.equal(result.code, 'conflict', label);
  }
});

test('early readiness blocks real conflicts and identity failures, but defers transient mergeability', () => {
  const hardBlocks = [
    [{ ...earlyLive, head: { ...earlyLive.head, sha: 'c'.repeat(40) } }, 'superseded_head'],
    [{ ...earlyLive, base: { ...earlyLive.base, sha: 'bad' } }, 'invalid_live_base_sha'],
    [{ ...earlyLive, mergeable: false }, 'conflict'],
    [{ ...earlyLive, mergeable_state: 'dirty' }, 'conflict'],
    [{ ...earlyLive, draft: true }, 'draft'],
    [{ ...earlyLive, state: 'closed' }, 'closed'],
    [{ ...earlyLive, number: 7 }, 'pr_mismatch'],
    [{ ...earlyLive, head: { ...earlyLive.head, repo: { full_name: 'fork/external' } } }, 'fork_head'],
  ];
  for (const [live, code] of hardBlocks) {
    const result = assessPrReadiness(earlyEvent, live, earlyRepo);
    assert.equal(result.ready, false, code);
    assert.equal(result.code, code);
  }
  // GitHub's transient mergeable=null/unknown is only advisory at the
  // *early* efficiency preflight. The required hh-merge-check and native
  // merge authority still require full positive conflict and CI evidence.
  for (const live of [
    { ...earlyLive, mergeable: null },
    { ...earlyLive, mergeable_state: 'unknown' },
  ]) {
    const result = assessPrReadiness(earlyEvent, live, earlyRepo);
    assert.equal(result.ready, true);
    assert.equal(result.code, 'mergeability_deferred');
  }
  assert.equal(assessPrReadiness({}, earlyLive, earlyRepo).ready, false);
  assert.equal(assessPrReadiness(earlyEvent, earlyLive, 'wrong/repo').ready, false);
});

test('existing heavy jobs preflight before dependency install; core release gate stays required', () => {
  const expected = [
    ['hh-app-r1.yml', 3], ['hh-app-browser.yml', 1],
    ['opora-module-ci.yml', 2], ['hh-public-services-production.yml', 1],
    ['site-video-browser.yml', 2],
  ];
  for (const [name, expectedCount] of expected) {
    const source = read(name);
    assert.equal((source.match(/- name: Verify live PR readiness before costly CI/g) || []).length,
      expectedCount, name + ' preflight steps');
    assert.match(source, /^  pull-requests: read$/m, name + ' read-only permission');
    const jobText = source.split(/^jobs:\s*$/m)[1];
    assert.ok(jobText, name + ' missing jobs');
    const jobBlocks = jobText.split(/^  (?=[a-z][a-z0-9-]*:\s*$)/m).slice(1);
    for (const block of jobBlocks) {
      const install = block.indexOf('      - run: npm ci');
      if (install === -1) continue;
      if (name === 'hh-app-browser.yml' && block.startsWith('browser:\n')) {
        assert.match(block, /    if: github\.event_name != 'pull_request'/);
        const receipt = jobText.split('  browser-journey-complete:\n')[1];
        assert.ok(receipt.indexOf('run: node scripts/ci-pr-readiness.mjs') >= 0);
        assert.ok(receipt.indexOf('run: node scripts/ci-pr-readiness.mjs') < receipt.indexOf('Fast App R1 browser-source contracts on PR'));
        continue;
      }
      const preflight = block.indexOf('run: node scripts/ci-pr-readiness.mjs');
      assert.ok(preflight >= 0 && preflight < install, name + ' costly job starts before preflight');
    }
    assert.doesNotMatch(source, /continue-on-error:\s*true/);
  }
  const core = read('hh-pr-core-release.yml');
  const scope = core.split('  scope:')[1]?.split('  hh-merge-check:')[0];
  assert.ok(scope && scope.includes('run: node scripts/ci-pr-readiness.mjs'));
  assert.ok(scope.indexOf('run: node scripts/ci-pr-readiness.mjs') <
    scope.indexOf('name: Classify strictly documentation-only PRs'));
  assert.ok(core.includes('scripts/ci-pr-readiness.mjs|\\'));
  assert.doesNotMatch(scope,/^\s+needs:/m);
  assert.match(core, /^  hh-merge-check:/m);
  assert.match(core, /run: npm run build/);
  assert.ok(read('hh-pr-sweep-guard.yml').includes("'scripts/ci-pr-readiness.mjs'"));
});

test('wave 4: Core owns duplicate global TypeScript on production PRs; specialist runtime checks stay', () => {
  const core=read('hh-pr-core-release.yml');
  assert.match(core,/run: npm run build/);
  const guard="if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  for(const [name,label] of [
    ['hh-owner-telegram-video.yml','TypeScript'],
    ['hh-messenger-mobile-release.yml','Type-check real production application'],
  ]) {
    const yaml=read(name);
    const step=yaml.split('      - name: '+label+'\n')[1]?.split(/\n      - /)[0];
    assert.ok(step?.includes(guard),name+' delegates production-PR typecheck only');
    if(name==='hh-owner-telegram-video.yml') {
      // Full compile in BOTH lanes; only duplicate Next lint delegated to mandatory Core.
      assert.match(yaml,/if \[\[ "\$GITHUB_EVENT_NAME" == pull_request && "\$\{GITHUB_BASE_REF:-\}" == codex\/public-book-library \]\]; then\s+npm run build -- --no-lint\s+else\s+npm run build\s+fi/);
      assert.match(yaml,/node scripts\/ensure-owner-video-renderer\.mjs --verify-trace/);
    } else assert.match(yaml,/run: npm run build/,name+' retains independent build needed by real acceptance');
  }
  for(const [name,required] of [
    ['hh-live-audio-ci.yml','node --test tests/live-audio-pilot.test.mjs'],
    ['hh-free-express-wizard-v2.yml','node scripts/verify-free-express-wizard-v2.mjs'],
  ]) {
    const yaml=read(name);
    assert.ok(yaml.includes('HH_TARGET_BASE: ${{ github.event.pull_request.base.ref }}'),name+' must have target');
    assert.ok(yaml.includes('GITHUB_EVENT_NAME'),name+' must retain manual/other-base typecheck');
    assert.ok(yaml.includes('npx tsc --noEmit'),name+' retains standalone TypeScript');
    assert.ok(yaml.includes(required),name+' preserves original negative/browser checks');
    assert.match(yaml,/npm run build/,name+' retains local production build');
  }
  const crm=read('hh-crm-source-check.yml');
  const commands=crm.split('\n').filter(x=>/^\s+run: node --test /.test(x));
  for(const testFile of [
    'tests/crm-telegram-diagnostic.test.mjs',
    'tests/crm-public-registration.test.mjs',
    'tests/public-service-enquiries.test.mjs',
  ]) assert.equal(commands.filter(x=>x.includes(testFile)).length,1,testFile+' must execute once');
  for(const testFile of ['tests/crm-security-contract.test.mjs','tests/crm-consent.test.mjs','tests/free-express-google-claim.test.mjs']) {
    assert.ok(crm.includes(testFile),testFile+' security contract remains mandatory');
  }
  assert.match(crm,/github.event_name == 'workflow_dispatch'/);
});

test('mobile-install PR retains private-message contracts; post-merge/manual runs full browser', () => {
  const yaml=read('holistic-house-mobile-install.yml');
  assert.match(yaml, /ready_for_review/);
  assert.match(yaml, /workflow_dispatch:/);
  for (const name of [
    'Build public phone installation pages without credentials',
    'Install Chromium and WebKit for real public iPhone installation QA',
    'Check EN/RU install pages and real PNG icons',
  ]) {
    assert.ok(yaml.includes('- name: '+name+"\n        if: github.event_name != 'pull_request'"),
      'ordinary PR must skip duplicate mobile browser matrix: '+name);
  }
  assert.ok(yaml.includes("if: always() && github.event_name != 'pull_request'"));
  assert.match(yaml, /^  push:/m);
  assert.match(yaml, /tests\/holistic-house-install-push-regression\.test\.mjs/);
  assert.match(yaml, /node --test tests\/holistic-house-pwa\.test\.mjs/);
  assert.doesNotMatch(yaml, /continue-on-error:\s*true/);
});

test('auxiliary visual PRs run source contracts; real Chromium/WebKit and duplicate builds are manual/post-merge',()=>{
  const configs=[
    ['youtube-phone-uploader.yml',['Next.js production build','Install isolated Chromium and WebKit for phone UX acceptance',
      'Reproduce iPhone-sized scrolling in real Chromium/WebKit']],
    ['hh-public-journey-wave1.yml',['Build exact candidate once for both real-browser suites',
      'Install Chromium and WebKit once for both journeys','Read-only EN/RU/ES Chromium and WebKit journeys on a shared local server']],
    ['home-locale-switch.yml',['Build the real application','Install isolated browsers without changing app dependencies',
      'Delayed navigation cannot discard the first play click']],
  ];
  for (const [filename,names] of configs) {
    const source=read(filename);
    for (const name of names) {
      assert.ok(source.includes('      - name: '+name+"\n        if: github.event_name != 'pull_request'"),
        filename+' must defer duplicate PR build/browser for '+name);
    }
    assert.match(source,/workflow_dispatch:/,filename+' manual QA lost');
    assert.doesNotMatch(source,/continue-on-error:\s*true/,filename+' cannot hide source failures');
  }
  const owner=read('hh-reiki-all-slides-browser.yml');
  for(const original of ['tests/tantra-reiki-compact-fullwidth.test.mjs',
    'tests/tantra-reiki-photographic-landing.test.mjs','tests/tantra-reiki-level-one-focus.test.mjs',
    'tests/tantra-reiki-mobile-chapters.test.mjs','tests/tantra-reiki-teacher-compact.test.mjs',
    'components/tantra-reiki-journey.tsx','.github/workflows/hh-tantra-photo-levels.yml']) {
    assert.ok(owner.includes(original),'Existing Reiki owner must cover retired Tantra Photo source: '+original);
  }
  const youtube=read('youtube-phone-uploader.yml');
  assert.match(youtube,/tests\/youtube-upload-readback\.test\.mjs/);
  const journey=read('hh-public-journey-wave1.yml');
  assert.match(journey,/^  push:/m);
  const home=read('home-locale-switch.yml');
  assert.match(home,/^  push:/m);
  assert.match(home,/tests\/home-locale-menu-state\.test\.mjs/);
});

test('Core auto first attempts supersede old HEAD but manual reruns cannot evict current',()=>{
  const core=read('hh-pr-core-release.yml');
  assert.ok(core.includes("group: hh-pr-core-${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"));
  assert.ok(core.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && (github.event.action == 'synchronize' || github.event.action == 'converted_to_draft') }}"),
    'Draft conversion must cancel obsolete Ready Core without cancelling manual or metadata runs');
  assert.ok(!core.includes('github.event.pull_request.head.sha || github.sha'));
  assert.match(core,/^  hh-merge-check:/m);
  assert.doesNotMatch(core,/^  release-ready:/m);
});

test('manual Core retries remain isolated, WebKit keeps its SHA lease and Guard cancels stale first attempts',()=>{
  const core=read('hh-pr-core-release.yml');
  assert.ok(core.includes('github.run_attempt == 1'));
  assert.ok(core.includes("format('run-{0}', github.run_id)"));
  const webkit=read('holistic-support-mandala.yml');
  assert.ok(webkit.includes("HH_EXACT_HEAD_SHA: ${{ github.event.pull_request.head.sha || github.sha }}"));
  assert.ok(webkit.includes("format('pr-{0}', github.event.pull_request.number)"));
  assert.ok(webkit.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"));
  const guard=read('hh-pr-sweep-guard.yml');
  assert.ok(!guard.includes('${{ github.event.pull_request.head.sha || github.sha }}'),
    'Guard first-attempt concurrency must not isolate obsolete HEADs');
  assert.ok(guard.includes("group: hh-pr-sweep-guard-${{ github.event_name == 'pull_request' && github.run_attempt == 1 && format('pr-{0}', github.event.pull_request.number) || format('run-{0}', github.run_id) }}"));
  assert.ok(guard.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' && github.run_attempt == 1 && github.event.action == 'synchronize' }}"));
});

// Playwright's pinned WebKit build needs ICU 74 / libxml2.so.2. The moving
// ubuntu-latest image can lose these ABIs while JS and Chromium suites stay green.
// Keep REAL WebKit acceptance: pin the compatible runner instead of skipping it.
test('IA WebKit host pins Ubuntu 24.04 and keeps full authenticated browser acceptance',()=>{
  const source=read('ia-v2.yml');
  assert.match(source,/runs-on: ubuntu-24\.04/);
  assert.doesNotMatch(source,/runs-on: ubuntu-latest/);
  assert.match(source,/playwright install --with-deps chromium webkit/);
  assert.match(source,/postgres:\s*\n/);
  assert.match(source,/redis:\s*\n/);
  assert.match(source,/scripts\/verify-ia-v2\.mjs/);
});


test('Browser source-only PR checks never boot synthetic PostgreSQL; full manual acceptance keeps it', () => {
  const image = "image: ${{ github.event_name != 'pull_request' && 'postgres:17-alpine' || '' }}";
  for (const [name, sourceContract, fullQA] of [
    ['hh-app-browser.yml', 'node --test tests/ci-heavy-impact.test.mjs', 'Browser journey with protocol double, never Google or production'],
    ['hh-portrait-mobile-browser.yml', 'node --test tests/portrait-report-actions.test.mjs', 'Five profile navigation with four scored sectors'],
    ['hh-reiki-all-slides-browser.yml', 'node --test tests/reiki-referral-landing.test.mjs', 'Verify Chromium full 64 screens and Safari guest save-only checkpoint'],
  ]) {
    const workflow = read(name);
    const postgres = workflow.split('    services:\n      postgres:\n')[1]?.split('    env:\n')[0];
    assert.ok(postgres, name + ' must preserve the isolated PostgreSQL service for full QA');
    if (name === 'hh-reiki-all-slides-browser.yml') {
      // Both one-time Daybook acceptance PRs (#5626 and #5645) have merged
      // after real Chromium/WebKit. Full manual QA remains available.
      const reikiGate = "github.event_name == 'workflow_dispatch'";
      const expectedImage = "image: " + "$" + "{{ (" + reikiGate + ") && 'postgres:17-alpine' || '' }}";
      assert.equal(postgres.split('\n').filter(line => /^\s*image:/.test(line)).map(line => line.trim()).join('\n'), expectedImage,
        name + ' PostgreSQL must remain limited to full manual QA');
      for (const step of ['Isolated Chromium/WebKit runtime (manual full acceptance)',
        'Initialize synthetic isolated account database', fullQA]) {
        assert.ok(workflow.includes('- name: ' + step + '\n        if: ' + reikiGate + '\n'),
          name + ' expensive step must retain its manual gate: ' + step);
      }
      assert.ok(workflow.includes("fromJSON((" + reikiGate + ") && '[\"chromium\",\"webkit\"]' || '[\"chromium\"]')"));
      assert.ok(workflow.includes('node scripts/verify-reiki-referral-browser.mjs'));
      assert.doesNotMatch(workflow, /5626|reiki-daybook-fit-mobile-20261125|HH_REIKI_DAYBOOK_ONLY/);
    } else {
      assert.ok(postgres.includes(image), name + ' must not allocate Docker/PostgreSQL on source-only PR');
    }
    assert.ok(workflow.includes(sourceContract), name + ' must still run its real PR source contract');
    assert.ok(workflow.includes(fullQA), name + ' must preserve real-browser manual acceptance');
    assert.match(workflow, /workflow_dispatch:/, name + ' manual QA must remain callable');
    assert.doesNotMatch(workflow, /continue-on-error:\s*true/, name + ' cannot ignore real failures');
  }
});

test('Reiki source contracts skip dependency installation only for the exact reviewed import closure', () => {
  const workflow = read('hh-reiki-all-slides-browser.yml');
  const planner = workflow.split('      - name: Plan reviewed dependency-free Reiki source contracts\n')[1]
    ?.split('      - uses: actions/setup-node@v4')[0];
  assert.ok(planner);
  assert.ok(planner.includes("github.event_name == 'pull_request' && github.event.pull_request.base.ref == 'codex/public-book-library'"));
  const rows = planner.split("done <<'HH_REIKI_REVIEWED'\n")[1]?.split('          HH_REIKI_REVIEWED\n')[0]
    ?.trim().split('\n').map(line => line.trim().split(/\s+/));
  const reviewed = ['tests/reiki-daybook-alternative.test.mjs','tests/reiki-referral-landing.test.mjs',
    'tests/tantra-reiki-compact-fullwidth.test.mjs','tests/tantra-reiki-photographic-landing.test.mjs',
    'tests/tantra-reiki-level-one-focus.test.mjs','tests/tantra-reiki-mobile-chapters.test.mjs',
    'tests/tantra-reiki-teacher-compact.test.mjs','data/academy/energywork-ai-schema.js',
    'data/academy/reiki-initiation-request.js','package.json','package-lock.json'];
  assert.deepEqual(rows?.map(row=>row[1]),reviewed);
  assert.ok(rows.every(([sha])=>/^[a-f0-9]{40}$/.test(sha)));
  assert.ok(planner.includes('git hash-object -- "$file" 2>/dev/null || true'));
  assert.ok(planner.includes('if [[ "$actual" != "$expected" ]]; then minimal=false; fi'));
  assert.ok(planner.includes("printf 'minimal=%s\\n' \"$minimal\""));
  assert.ok(workflow.includes("name: Install full dependencies for manual QA or changed test inputs\n        if: steps.reiki-deps.outputs.minimal != 'true'\n        run: npm ci --no-audit --no-fund"));
  assert.ok(workflow.includes("name: Standalone scoped lint when full dependencies are installed\n        if: github.event_name == 'pull_request' && steps.reiki-deps.outputs.minimal != 'true'\n        run: npx --no-install eslint components/tantra-reiki-journey.tsx"));
  for (const path of reviewed.filter(path=>path.startsWith('tests/'))) assert.ok(workflow.includes(path),path);
  assert.match(workflow,/types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/);
  assert.ok(workflow.includes("github.event.action == 'synchronize'"));
  assert.match(workflow,/workflow_dispatch:/);
});

test('Messenger mobile Draft skips heavy runners and automatically rechecks on Ready', () => {
  const workflow = read('hh-messenger-mobile-release.yml');
  assert.match(workflow,
    /^  pull_request:\n    types: \[opened, synchronize, reopened, ready_for_review, converted_to_draft\]/m);
  assert.ok(workflow.includes("  messenger-release:\n    # Draft staging skips costly source/security work; Ready/manual/push retain real contracts.\n    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}"),
    'Draft should not allocate Messenger tests; Ready must still execute them');
  for (const required of ['tests/app-auth-pkce.integration.mjs',
    'tests/practitioner-direct-messages.test.mjs', 'tests/direct-message-media-transport.test.mjs',
    'npm run build', 'workflow_dispatch:', '  push:']) {
    assert.ok(workflow.includes(required), 'Messenger security and post-merge acceptance lost: ' + required);
  }
  assert.doesNotMatch(workflow, /continue-on-error:\s*true/, 'Real Messenger failures may never be advisory');
});

test('Free Review runs for real lead/intake changes, not shared CI policy test-only edits', () => {
  const trigger = name => parsePrTrigger(read(name), name);
  const match = (name,path) => matchesTrigger(trigger(name), [path], 'codex/public-book-library');
  const shared = 'tests/ci-heavy-impact.test.mjs';
  assert.equal(match('hh-free-review-live-mobile.yml', shared), false,
    'Free Review heavy runner must not start for Guard-owned CI test changes');
  assert.equal(match('hh-pr-sweep-guard.yml', shared), true,
    'the existing Guard must still validate the shared routing test');
  assert.equal(match('hh-pr-core-release.yml', shared), true,
    'Core retains the protected default PR check');
  for (const real of [
    'scripts/ci-heavy-impact.mjs','scripts/verify-free-review-live-mobile.mjs',
    'components/free-entry-landing.tsx','components/personal-express-enquiry.tsx',
    'lib/coaching/intake-model.js','tests/free-diagnosis-three-offers.test.mjs'
  ]) assert.equal(match('hh-free-review-live-mobile.yml', real), true,
    'real functional Free Review changes must still execute their owner QA: '+real);
  const yaml=read('hh-free-review-live-mobile.yml');
  assert.match(yaml,/workflow_dispatch:/);
  assert.doesNotMatch(yaml,/^  push:/m, 'no Free Review verification against stale alias before hourly LIVE');
  assert.match(yaml,/^  workflow_dispatch:/m);
  assert.doesNotMatch(yaml,/continue-on-error:\s*true/);
});

test('Public Services ancestry proof uses exact merge parents and authenticated GitHub Compare API', () => {
  const workflow = read('hh-public-services-production.yml');
  const preflight = workflow.split('      - name: Verify bounded Public Services PR ancestry before impact routing\n')[1]
    ?.split('      - uses: actions/setup-node@v4')[0];
  assert.ok(preflight, 'Public Services must validate the real synthetic merge before routing');
  const required = [
    'fetch-depth: 2',
    'EVENT_BASE_SHA: ${{ github.event.pull_request.base.sha }}',
    'PR_HEAD_SHA: ${{ github.event.pull_request.head.sha }}',
    'EXPECTED_MERGE_SHA: ${{ github.sha }}',
    '[[ "$(git rev-parse HEAD)" == "$EXPECTED_MERGE_SHA" ]]',
    "mapfile -t tested_parents < <(git cat-file -p HEAD | sed -n 's/^parent //p')",
    '[[ "${#tested_parents[@]}" -eq 2 ]]',
    'tested_base="${tested_parents[0]}"',
    'tested_head="${tested_parents[1]}"',
    '[[ "$tested_head" == "$PR_HEAD_SHA" && "$tested_base" =~ ^[0-9a-f]{40}$ ]]',
    '-H "Authorization: Bearer ${GH_TOKEN}"',
    'https://api.github.com/repos/${GITHUB_REPOSITORY}/compare/${EVENT_BASE_SHA}...${tested_base}',
    '[[ "$relation" == "ahead" || "$relation" == "identical" ]]',
  ];
  for (const item of required) assert.ok((item === 'fetch-depth: 2' ? workflow : preflight).includes(item),
    'Missing fail-closed exact merge / ancestry proof: ' + item);
  assert.ok(workflow.includes('fetch-depth: 2'), 'Checkout must stay bounded');
  assert.ok(preflight.includes('curl --fail --silent --show-error --max-time 20'), 'Comparison must fail closed');
  assert.ok(preflight.indexOf('[[ "$tested_head" == "$PR_HEAD_SHA"') < preflight.indexOf('curl --fail'),
    'Verify the exact head before querying the base ancestry');
  assert.ok(preflight.indexOf('mapfile -t tested_parents') < preflight.indexOf('compare_json=') &&
    preflight.indexOf('compare_json=') < preflight.indexOf('[[ "$relation" == "ahead" || "$relation" == "identical" ]]'),
    'Exact merge parents must be checked before authenticated ancestry acceptance');
  assert.doesNotMatch(preflight, /fetch-depth: 0|git fetch .*--unshallow|continue-on-error:\s*true|git merge-base --is-ancestor/,
    'No full clone or ignored failures allowed');
  assert.ok(workflow.includes("  public-services:\n    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}"),
    'Ready PR real browser source/security gating must remain enabled');
});


test('Core specialist uses slim only on verified non-strict paths, with unchanged real gates', () => {
  const core = read('hh-pr-core-release.yml');
  const job = core.split(/^  hh-merge-check:\s*$/m)[1]?.split(/^  hh-eslint-repair:\s*$/m)[0];
  assert.ok(job, 'required specialist job must exist');
  const fast = "needs.scope.outputs.route == 'ASSETS' || needs.scope.outputs.route == 'TEXT'";
  const expr = '$' + '{{ ';
  assert.ok(job.includes("runs-on: " + expr + '(' + fast + ") && 'ubuntu-slim' || 'ubuntu-24.04' }}"),
    'CORE, unknown, FULL and DOCK must use standard Ubuntu');
  assert.ok(job.includes("timeout-minutes: " + expr + '(' + fast + ') && 12 || 45 }}'),
    'slim must stay under its 15-minute cap, CORE/FULL/DOCK retain original timeout');
  assert.ok(job.includes('needs: [scope]'));
  assert.ok(job.includes('Fail closed if mandatory Core failed')); 
  assert.ok(job.includes('[[ "$EVENT_NAME" == pull_request && "$PR_DRAFT" != true && "$SCOPE_RESULT" == success ]]'));
  assert.ok(job.includes('Verify ready exact PR HEAD before independently scheduled specialist'));
  assert.ok(job.includes('Classify specialist with immutable tested-BASE policy'));
  assert.ok(job.includes('Validate exact-head risk and required specialist workflows'));
  assert.ok(job.includes("steps.specialist_route.outputs.route == 'FULL' || steps.specialist_route.outputs.route == 'DOCK'"));
  assert.match(core, /^  hh-merge-check:\s*$/m);
  assert.ok(core.includes('needs: [scope]'));
  assert.doesNotMatch(core,/^  hh-specialist:/m);
  assert.doesNotMatch(job, /continue-on-error:\s*true/);
});

test('source specialist wave: only duplicate production-PR compile and lint are delegated',()=>{
  const gate="if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}";
  const ready="    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}";
  const configs=[
    ['practice-material-previews.yml','unit-types-build',['ESLint of changed interactive panels','TypeScript regression','Production Next.js build'],
      ['tests/practice-material-preview-url.test.mjs','tests/material-library-upload-headers.test.mjs','tests/practice-private-report-materials.test.mjs','tests/client-session-owner-audio-upload.test.mjs']],
    ['hh-kling-video.yml','kling',['Install dependencies for standalone Kling verification','Scoped ESLint','TypeScript','Next.js build'],
      ['tests/kling-video.test.mjs','tests/kling-avatar.test.mjs']],
    ['pro-reiki-master-paths.yml','validate-pro',['ESLint changed implementation','Type-check the application','Validate the Next.js production build'],
      ['tests/profi-hub.test.mjs','tests/pro-master-search-placement.test.mjs','tests/temple-support-hub.test.mjs']],
    ['hh-direct-video-notes.yml','media-contract',['Scope lint'],
      ['tests/direct-message-media-transport.test.mjs','tests/direct-message-video-notes.test.mjs','tests/messages-private-media-pagination.test.mjs']],
  ];
  const core=read('hh-pr-core-release.yml');
  assert.match(core,/^  hh-merge-check:/m);
  assert.match(core,/run: npm run build/);
  assert.ok(core.includes('npx --no-install eslint "${files[@]}"'));
  for(const [file,job,steps,contracts] of configs){
    const s=read(file);
    assert.ok(s.includes('  pull_request:\n    types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]'),file+' Ready trigger');
    assert.ok(s.includes('  '+job+':\n'+ready),file+' Draft guard');
    assert.match(s,/^  workflow_dispatch:/m);
    for(const name of steps)assert.ok(s.includes('- name: '+name+'\n        '+gate+'\n        run:'),file+' nonproduction '+name);
    for(const f of contracts)assert.ok(s.includes(f),file+' lost '+f);
    assert.doesNotMatch(s,/continue-on-error:\s*true/);
  }
  // Only Kling has no third-party imports in its exact source contract graph.
  // Practice, Pro Reiki and private media retain the complete lockfile install.
  const kling=read('hh-kling-video.yml');
  assert.ok(kling.includes('run: node --test tests/kling-video.test.mjs tests/kling-avatar.test.mjs'));
  assert.ok(kling.includes('run: npm ci --ignore-scripts --no-audit --no-fund'));
  for(const f of ['practice-material-previews.yml','pro-reiki-master-paths.yml','hh-direct-video-notes.yml'])
    assert.match(read(f),/^      - run: npm ci /m);
});

test('personal-coaching only defers exact plain-Node duplicates in its own full build', () => {
  const wf = read('hh-personal-coaching-session.yml');
  const focused = wf.split('      - name: Verify private GROW model')[1]
    .split('      - name: Verify course relay')[0];
  const full = "github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library'";
  assert.ok(focused.includes('HH_PERSONAL_FULL_BUILD: ${{ ('+full+") && '1' || '0' }}"));
  assert.ok(wf.includes('      - name: Build production Next.js\n        if: ${{ '+full+' }}\n        run: npm run build'));
  assert.match(focused, /npm config get ignore-scripts/);
  assert.match(focused, /s\.build==='next build' && !hooks\.some\(k=>Object\.hasOwn\(s,k\)\)/);
  assert.match(focused, /\|\| covered=''/);
  assert.match(focused, /node --conditions=react-server --test tests\/new-year-dream-/);
  assert.match(focused, /node --conditions=react-server --test tests\/coach-profile-proof-v3\.test\.mjs tests\/coaching-free-text-allowance\.test\.mjs/);
  assert.match(focused, /run_focused_tests tests\/coaching-author-audio\.test\.mjs|tests\/coaching-author-audio\.test\.mjs tests\/coaching-author-audio-synthetic\.test\.mjs/);
  assert.doesNotMatch(wf, /continue-on-error:\s*true/);
});
