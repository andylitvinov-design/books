import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';
import { parsePrTrigger, matchesTrigger, expectedWorkflows } from '../lib/ci/specialist-aggregate.mjs';
import { requiresRealMediaWebKit } from '../lib/ci/merge-check-light.mjs';
import test from 'node:test';
import { approvedTelegramPresentation } from '../lib/crm/telegram-presentation.mjs';
import { publicServicesCacheSaveBudget, PUBLIC_BROWSER_CASES, PUBLIC_SOURCE_TESTS, verifiedDockOrderOnly, isTempleProgramDelta, planTempleProgramsOnly, planPublicServicesChangedPaths, planPublicServicesEvent, refinePublicServicesPlan, publicServicesDependencyFree, isDependencyFreePublicTest, verifiedAddedPublicUnitTest, verifiedAddedPublicDependencyTest, requiresPublicServicesHeavyPr, publicPlaywrightEngines, isTrustedMandalaOwnerPath, isTrustedCoreCiOwnerPath, verifiedCriticalPublicCases, REVIEWED_VOICE_2629_DELTA, REVIEWED_PHRASES_3006_DELTA , exactReleaseProofAddition, EXACT_RELEASE_PROOF_BLOBS, planPrivatePractitionerMediaRows, PRIVATE_PRACTITIONER_MEDIA_OWNERS, PRIVATE_PRACTITIONER_MEDIA_REVIEWED_ADDITIONS } from '../scripts/ci-public-services-plan.mjs';

const workflow = name => readFileSync(new URL('../.github/workflows/' + name, import.meta.url), 'utf8');
const verifyPinnedPublicBrowsers = src => {
  // Preinstalled Chromium/WebKit on the exact container: every required run
  // must still launch the real engines before sensitive public acceptance.
  for(const token of [
    'image: mcr.microsoft.com/playwright:v1.63.0-noble',
    'Verify preinstalled Chromium and WebKit for isolated public acceptance',
    "HH_PUBLIC_BROWSER_ENGINES: ${{ steps.scope.outputs.engines }}",
    "steps.scope.outputs.browser == 'true'",
    "steps.scope.outputs.pr_heavy == 'true'",
    'playwright@1.63.0',
    'await engine.launch({ headless: true, timeout: 15000 })',
    "['chromium', chromium]",
    "['webkit', webkit]",
    'Production build and public browser acceptance',
  ])assert.ok(src.includes(token),'missing required real browser guarantee: '+token);
  assert.doesNotMatch(src,/playwright install --with-deps/,
    'pinned container must not repeat OS browser installation');
};

const pathsOf = name => {
  const pr = workflow(name).split('  pull_request:')[1]?.split(/^  [a-z_]+:|^permissions:/m)[0] || '';
  return [...pr.matchAll(/^      - '([^']+)'$/gm)].map(x => x[1]);
};
const covers = (patterns, file) => {
  let selected = false;
  for (const pattern of patterns) {
    const negative = pattern.startsWith('!');
    if (matchesGlob(file, negative ? pattern.slice(1) : pattern)) selected = !negative;
  }
  return selected;
};

test('general BASE-owned Mandala routing works for all PRs, never for payment/private/unknown paths',()=>{
  const yaml=workflow('holistic-support-mandala.yml');
  const guardYaml=workflow('hh-pr-sweep-guard.yml');
  const trigger=parsePrTrigger(yaml,'.github/workflows/holistic-support-mandala.yml');
  const guardTrigger=parsePrTrigger(guardYaml,'.github/workflows/hh-pr-sweep-guard.yml');
  for(const path of ['lib/ci/specialist-aggregate.mjs',
    'scripts/ci-specialist-aggregate.mjs','tests/ci-specialist-wait.test.mjs',
    '.github/workflows/holistic-support-mandala.yml'])
    assert.equal(isTrustedCoreCiOwnerPath(path,guardTrigger),true,
      path+' must use BASE Guard+Core rather than 13 public browser journeys');
  for(const path of ['app/api/payments/checkout/route.js',
    'components/holistic-support-mobile.tsx','scripts/ci-unknown-policy.mjs'])
    assert.equal(isTrustedCoreCiOwnerPath(path,guardTrigger),false,path);
  for(const path of ['components/mandala-new-public-editor.tsx',
    'lib/mandala/video-new-renderer.mjs','tests/mandala-new-renderer.test.mjs',
    'tests/video-chat-natural-language.test.mjs'])
    assert.equal(isTrustedMandalaOwnerPath(path,trigger),true,path);
  for(const path of ['components/mandala-payment-checkout.tsx',
    'components/mandala-client-profile.tsx','components/mandala-service-cart.tsx',
    'components/mandala-cart-nav.tsx','components/mandala-consultation-cta.tsx',
    'components/mandala-receipt-template.tsx','app/api/payments/checkout/route.js',
    'components/holistic-support-mobile.tsx','scripts/ci-unknown-router.mjs'])
    assert.equal(isTrustedMandalaOwnerPath(path,trigger),false,path);
  const base='a'.repeat(40),head='b'.repeat(40),nullByte=String.fromCharCode(0);
  const run=rows=>planPublicServicesEvent({
    GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
  },(_command,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='show')return Buffer.from(String(args[1]).includes('hh-pr-sweep-guard.yml') ? guardYaml : yaml);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(x=>x).join(nullByte)+nullByte);
    throw Error('unexpected git request '+args[0]);
  });
  for(const rows of [
    [['M','components/mandala-new-public-editor.tsx']],
    [['A','components/mandala-brand-new-component.tsx']],
    [['M','lib/mandala/video-new-renderer.mjs'],['A','tests/mandala-new-renderer.test.mjs']],
    [['M','lib/ci/specialist-aggregate.mjs'],['M','scripts/ci-specialist-aggregate.mjs']],
    [['M','.github/workflows/holistic-support-mandala.yml'],
     ['M','lib/ci/specialist-aggregate.mjs'],['M','components/mandala-new-public-editor.tsx']],
  ]) assert.deepEqual([run(rows).mode,run(rows).reason],
      ['contracts','INDEPENDENT_OWNER_OR_CORE']);
  for(const rows of [
    [['M','components/mandala-payment-checkout.tsx']],
    [['A','components/mandala-client-profile.tsx']],
    [['A','components/unknown-new-component.tsx']],
    [['D','components/mandala-new-public-editor.tsx']],
    [['M','components/mandala-new-public-editor.tsx'],['M','app/api/payments/checkout/route.js']],
  ]) assert.equal(run(rows).mode,'full','unsafe or unknown scope must retain real E2E');
  assert.equal(run([['M','tests/ci-any-existing-policy.test.mjs']]).reason,'INDEPENDENT_OWNER_OR_CORE');
  assert.equal(run([['A','tests/ci-new-policy.test.mjs']]).mode,'full');
  assert.match(workflow('hh-public-services-production.yml'),
    /steps.scope.outputs.reason != 'INDEPENDENT_OWNER_OR_CORE'/);
});
test('any verified complex PR uses its real owner browser cases instead of all 13',()=>{
  const trigger=parsePrTrigger(workflow('hh-public-services-production.yml'));
  const cases=[
    ['scripts/helpers/alchemy-payment-disclosure-verifier.mjs',['verify-public-services-production.mjs']],
    ['scripts/helpers/alchemy-panel-overflow-diagnostics.mjs',['verify-public-services-production.mjs']],
    ['scripts/service-cart-response-probe.mjs',['verify-service-cart-browser.mjs']],
    ['scripts/service-cart-browser-fixture.mjs',['verify-service-cart-browser.mjs']],
    ['scripts/fixtures/holistic-support-directory.mjs',['verify-holistic-support-recommendations-mobile.mjs']],
    ['app/api/payments/talismans/checkout/route.js',['verify-talisman-google-checkout-browser.mjs','verify-service-cart-browser.mjs']],
    ['lib/commerce/talisman-checkout.js',['verify-talisman-google-checkout-browser.mjs','verify-service-cart-browser.mjs']],
    ['components/commerce/service-cart.tsx',['verify-service-cart-browser.mjs','verify-storefront-shop-browser.mjs','verify-public-services-production.mjs']],
    ['components/contact-channel-chooser.tsx',['verify-public-services-production.mjs','verify-home-consultation-first-screen.mjs']],
    ['app/api/service-enquiries/route.ts',['verify-public-services-production.mjs','verify-home-consultation-first-screen.mjs']],
    ['components/alchemy-soul-lead-form.tsx',['verify-alchemy-one-screen.mjs','verify-public-services-production.mjs']],
    ['components/academy-course-capture.tsx',['verify-reiki-mobile-order-browser.mjs','verify-public-services-production.mjs']],
  ];
  const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
  const simulate=rows=>planPublicServicesEvent({
    GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
  },(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='show')return Buffer.from(workflow('hh-public-services-production.yml'));
    if(args[0]==='diff')return Buffer.from(rows.flat().join(z)+z);
    throw Error('Unexpected command '+args[0]);
  });
  for(const [path,expected] of cases){
    assert.deepEqual(verifiedCriticalPublicCases(path,trigger),expected,path);
    const plan=simulate([['M',path]]);
    assert.deepEqual([plan.mode,plan.reason,plan.build,plan.browser],
      ['focused','PROTECTED_PUBLIC_OWNER_CASES',true,true],path);
    assert.deepEqual(plan.cases.split(',').sort(),[...expected].sort(),path);
    assert.equal(requiresPublicServicesHeavyPr(plan),true,path+' must run real browser QA');
    assert.equal(planPublicServicesChangedPaths([path]).mode,'full','no BASE owner requires all QA');
    assert.equal(simulate([['A',path]]).mode,'full','new path is unreviewed');
  }
  for(const path of [
    'middleware.ts','package.json','app/api/payments/other/route.js',
    'components/holistic-support-mobile.tsx','components/mandala-payment-checkout.tsx',
  ]){
    assert.equal(verifiedCriticalPublicCases(path,trigger),null,path);
    assert.equal(simulate([['M',path]]).mode,'full',path);
    assert.equal(simulate([['M','components/commerce/service-cart.tsx'],['M',path]]).mode,'full','mixed critical changes require all cases');
  }
  assert.equal(verifiedCriticalPublicCases('components/commerce/service-cart.tsx',null),null);
  assert.equal(simulate([['D','components/commerce/service-cart.tsx']]).mode,'full');
});

test('14 current browser owners are unique and the old contact UI duplicate is retired', () => {
  const source = workflow('hh-public-services-production.yml');
  assert.equal(PUBLIC_BROWSER_CASES.length, 14);
  assert.equal(new Set(PUBLIC_BROWSER_CASES).size, 14);
  for (const name of PUBLIC_BROWSER_CASES) {
    assert.ok(source.includes('run_case "' + name + '" node scripts/' + name),
      'missing real suite: ' + name);
  }
  assert.ok(PUBLIC_SOURCE_TESTS.length >= 20);
  for (const file of PUBLIC_SOURCE_TESTS) {
    assert.match(source, new RegExp('node --test [^\\n]*' + file.replaceAll('.', '\\.')));
  }
  assert.match(source, /\.\/node_modules\/\.bin\/next build/);
  for (const prereq of ['ensure-owner-video-renderer.mjs', 'cache-ancient-coaching-photos.mjs',
    'generate-soft-ocean-melody.mjs', 'build-public-card-artwork.mjs',
    'build-report-pdf-art.mjs']) assert.ok(source.includes('node scripts/' + prereq));
  verifyPinnedPublicBrowsers(source);
  assert.match(source, /timeout-minutes: 23/);
  assert.doesNotMatch(source, /continue-on-error:\s*true/);
});

test('only exact reviewed guest operator bundle qualifies for real focused consent and privacy CI',()=>{
 const full=[
  '.github/workflows/hh-messages-wellness-v2.yml',
  '.github/workflows/ia-v2.yml',
  'components/app/messages-contact-card.jsx',
  'components/app/messages-simple-inbox.jsx',
  'components/app/public-enquiry-contact.jsx',
  'components/app/public-enquiry-reply.jsx',
  'components/app/public-enquiry-reply.module.css',
  'lib/practitioners/public-enquiry-reply-links.mjs',
  'lib/practitioners/public-service-enquiry.js',
  'tests/public-enquiry-reply-handoff.test.mjs',
  'app/api/app/messages/public-enquiries/[id]/reply-contact/route.js',
  'components/app/public-enquiry-operator-reply.jsx',
  'lib/practitioners/public-enquiry-operator-contact.js',
  'supabase/migrations/20261101041500_hh_public_enquiry_contact_disclosure_audit.sql',
  'tests/messages-reply-contact-route.test.mjs',
  'tests/public-enquiry-contact-audit-rls.integration.mjs',
  'tests/public-enquiry-operator-contact.test.mjs',
  'tests/public-enquiry-operator-ui.test.mjs',
  'scripts/ci-public-services-plan.mjs',
  'tests/ci-public-services-plan.test.mjs',
 ];
 const plan=planPublicServicesChangedPaths(full);
 assert.deepEqual([plan.mode,plan.build,plan.browser,plan.cases],[
  'focused',true,true,
  'verify-public-services-production.mjs']);
 assert.equal(requiresPublicServicesHeavyPr(plan),true);
 assert.equal(publicPlaywrightEngines(plan),'chromium');
 const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
 const additions=new Set(['components/app/public-enquiry-reply.jsx',
  'components/app/public-enquiry-reply.module.css',
  'lib/practitioners/public-enquiry-reply-links.mjs',
  'tests/public-enquiry-reply-handoff.test.mjs',
  'app/api/app/messages/public-enquiries/[id]/reply-contact/route.js',
  'components/app/public-enquiry-operator-reply.jsx',
  'lib/practitioners/public-enquiry-operator-contact.js',
  'supabase/migrations/20261101041500_hh_public_enquiry_contact_disclosure_audit.sql',
  'tests/messages-reply-contact-route.test.mjs',
  'tests/public-enquiry-contact-audit-rls.integration.mjs',
  'tests/public-enquiry-operator-contact.test.mjs',
  'tests/public-enquiry-operator-ui.test.mjs',]);
 const statuses=full.map(path=>[additions.has(path)?'A':'M',path]);
 const event=planPublicServicesEvent({
   GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,
   HH_PUBLIC_HEAD_SHA:head},(_cmd,args)=>{
   if(args[0]==='rev-parse')return Buffer.from(head+'\n');
   if(args[0]==='merge-base')return Buffer.alloc(0);
   if(args[0]==='diff')return Buffer.from(
     statuses.flatMap(([status,path])=>[status,path]).join(z)+z);
   throw Error('Unexpected git command');
 });
 assert.equal(event.mode,'focused');
 assert.equal(event.cases,plan.cases);
 for(const extra of ['middleware.ts','app/api/payments/talismans/checkout/route.js',
  'components/commerce/service-cart.tsx',
  'app/api/service-enquiries/route.js','app/api/app/auth/callback/route.js']){
  assert.equal(planPublicServicesChangedPaths([...full,extra]).mode,'full',
    'additional sensitive/unknown file must not qualify: '+extra);
 }
 assert.equal(planPublicServicesChangedPaths(
   full.filter(p=>p!=='lib/practitioners/public-service-enquiry.js')).mode,'full');
 assert.equal(planPublicServicesChangedPaths([
   'components/app/public-enquiry-reply.jsx']).mode,'full');
});

test('contracts-only changes do not repeat Next build or install Playwright', () => {
  const plan = planPublicServicesChangedPaths([
    'tests/temple-support-hub.test.mjs', 'tests/talisman-google-checkout.test.mjs']);
  assert.equal(plan.mode, 'contracts');
  assert.equal(plan.build, false);
  assert.equal(plan.browser, false);
  assert.equal(plan.metrics, false);
});

test('browser harness-only changes keep exact targeted real browsers', () => {
  const one = planPublicServicesChangedPaths(['scripts/verify-ideas-mobile-browser.mjs']);
  assert.equal(one.mode, 'focused');
  assert.equal(one.browser, true);
  assert.equal(one.build, true);
  assert.equal(one.cases, 'verify-ideas-mobile-browser.mjs');
  assert.equal(one.metrics, false);
  const multiple = planPublicServicesChangedPaths([
    'tests/goal-support-offers.test.mjs',
    'scripts/verify-service-cart-browser.mjs',
    'scripts/verify-storefront-shop-browser.mjs']);
  assert.equal(multiple.mode, 'focused');
  assert.deepEqual(multiple.cases.split(',').sort(),
    ['verify-service-cart-browser.mjs', 'verify-storefront-shop-browser.mjs']);
});

test('release audit and consent test helper changes run only their Public Services owner', () => {
  const files = [
    '.github/workflows/admin-seo-dashboard.yml', '.github/workflows/release-reaudit.yml',
    'scripts/helpers/contact-channel-verifier.mjs', 'scripts/public-poster-readiness.mjs', 'scripts/csp-navigation-diagnostics.mjs',
    'scripts/verify-public-services-production.mjs', 'scripts/verify-release-reaudit.mjs',
    'tests/ci-head-cancellation.test.mjs', 'tests/ci-stale-run-deduplication.test.mjs',
    'tests/csp-public-discovery-verifier.test.mjs', 'tests/csp-navigation-diagnostics.test.mjs', 'tests/public-audit-readiness.test.mjs',
    'tests/release-reaudit.test.mjs', 'tests/service-alchemy-one-screen-story.test.mjs',
  ];
  const plan = planPublicServicesChangedPaths(files);
  assert.equal(plan.mode, 'focused');
  assert.equal(plan.cases, 'verify-public-services-production.mjs');
  for (const risky of ['components/contact-channel-chooser.tsx', 'app/api/service-enquiries/route.js', 'middleware.ts']) {
    assert.equal(planPublicServicesChangedPaths([...files, risky]).mode, 'full');
  }
});

test('Alchemy CSS-only uses source-tested Core build, never a duplicate full browser', () => {
  const file = 'components/alchemy-soul-landing.module.css';
  const plan = planPublicServicesChangedPaths([file]);
  assert.equal(plan.mode, 'contracts');
  assert.equal(plan.build, false);
  assert.equal(plan.browser, false);
  assert.equal(plan.metrics, false);
  assert.equal(plan.cases, 'none');
  assert.equal(publicPlaywrightEngines(plan), 'none');
  assert.equal(planPublicServicesChangedPaths([file, 'components/alchemy-soul-lead-form.tsx']).mode, 'full');
  assert.equal(planPublicServicesChangedPaths([file, 'components/alchemy-soul-landing.tsx']).mode, 'full');
});

test('the exact Public Services CI+Alchemy change verifies only its two real browser owners', () => {
  const paths = [
    '.github/workflows/hh-public-services-production.yml',
    'components/alchemy-soul-landing.module.css',
    'scripts/ci-public-services-plan.mjs',
    'scripts/verify-alchemy-one-screen.mjs',
    'scripts/verify-public-services-production.mjs',
    'tests/ci-public-services-plan.test.mjs',
    'tests/ci-workflow-globs.test.mjs',
    'tests/service-alchemy-one-screen-story.test.mjs',
  ];
  const plan = planPublicServicesChangedPaths(paths);
  assert.equal(plan.mode,'focused');
  assert.equal(plan.build,true);
  assert.equal(plan.browser,true);
  assert.deepEqual(plan.cases.split(',').sort(),
    ['verify-alchemy-one-screen.mjs','verify-public-services-production.mjs']);
  const risky = [...paths, 'app/api/payments/talismans/checkout/route.js'];
  assert.equal(planPublicServicesChangedPaths(risky).mode,'full');
});


test('Ideas/Coaching shared browser batch dispatches only the actual Ideas acceptance, not 12 unrelated lanes', () => {
  const files = [
    '.github/workflows/hh-ideas-coaching-public.yml',
    'scripts/ci-mobile-browser-batch.mjs',
    'scripts/verify-coaching-lounge-mobile.mjs',
    'scripts/verify-holistic-support-browser.mjs',
    'scripts/verify-ideas-mobile-browser.mjs',
    'tests/ci-ideas-coaching-optimization.test.mjs',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs',
  ];
  const result = planPublicServicesChangedPaths(files);
  assert.deepEqual([result.mode, result.build, result.browser, result.metrics, result.cases],
    ['focused', true, true, false, 'verify-ideas-mobile-browser.mjs']);
  const own = pathsOf('hh-ideas-coaching-public.yml');
  for (const f of files.slice(1, 6)) {
    assert.ok(covers(own, f), 'separate Ideas/Coaching specialist must own ' + f);
  }
  for (const risky of ['app/api/payments/checkout/route.js', 'middleware.ts', 'lib/commerce/payment.js', 'scripts/unknown-mobile-batch.mjs']) {
    assert.equal(planPublicServicesChangedPaths([...files, risky]).mode, 'full',
      'unknown, auth and payment surfaces must never be scoped: ' + risky);
  }
});

test('only exact reviewed added browser helper and its contract test may use focused PR lane', () => {
  const base='a'.repeat(40), head='b'.repeat(40), z='\0';
  const env={GITHUB_EVENT_NAME:'pull_request', HH_PUBLIC_BASE_SHA:base, HH_PUBLIC_HEAD_SHA:head};
  const plan = rows => planPublicServicesEvent(env, (_cmd,args) => {
    if (args[0] === 'rev-parse') return Buffer.from(head+'\n');
    if (args[0] === 'merge-base') return Buffer.alloc(0);
    if (args[0] === 'diff') return Buffer.from(rows.flatMap(([status,path])=>[status,path]).join(z)+z);
    throw Error('Unexpected Git command');
  });
  const exact = [
    ['M','.github/workflows/hh-ideas-coaching-public.yml'],
    ['A','scripts/ci-mobile-browser-batch.mjs'],
    ['M','scripts/verify-coaching-lounge-mobile.mjs'],
    ['M','scripts/verify-holistic-support-browser.mjs'],
    ['M','scripts/verify-ideas-mobile-browser.mjs'],
    ['A','tests/ci-ideas-coaching-optimization.test.mjs'],
  ];
  const verified=plan(exact);
  assert.equal(verified.mode,'focused');
  assert.equal(verified.cases,'verify-ideas-mobile-browser.mjs');
  for(const unsafe of [
    [['A','scripts/unknown-mobile-batch.mjs']],
    [['A','lib/billing/new-helper.js']],
    [['D','scripts/ci-mobile-browser-batch.mjs']],
    [['T','tests/ci-ideas-coaching-optimization.test.mjs']],
    [...exact,['M','app/api/payments/talismans/checkout/route.js']],
  ]) assert.equal(plan(unsafe).mode,'full', 'new unreviewed and sensitive code must run full');
});


test('exact #2629 Voice+Music PR delegates unrelated services browsers only with immutable reviewed delta', () => {
  assert.equal(REVIEWED_VOICE_2629_DELTA.size,65);
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('lib/mandala/webcodecs-mp4-export.ts'),'A');
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('tests/opora-calm-day-one-mobile.test.mjs'),'M');
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('app/api/holistic-support/video-director-chat/route.js'),'M');
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('package-lock.json'),'M');
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('app/api/holistic-support/voice/route.js'),'A');
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('components/mandala-free-video-studio.tsx'),'M');
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('scripts/ci-public-services-plan.mjs'),'M');
  assert.equal(REVIEWED_VOICE_2629_DELTA.get('tests/ci-public-services-plan.test.mjs'),'M');
  const mandala=workflow('holistic-support-mandala.yml');
  assert.match(mandala,/voice-webkit-macos:/);
  assert.match(mandala,/node scripts\/verify-affirmation-voice-browser\.mjs/);
  assert.match(mandala,/ffprobe -version/);
  const base='a'.repeat(40),head='b'.repeat(40),separator='\0';
  const safeEntries=[...REVIEWED_VOICE_2629_DELTA].map(([path,status])=>[status,path]);
  const invoke=(rows,overrides={})=>{
    const env={
      GITHUB_EVENT_NAME:'pull_request', GITHUB_REF:'refs/pull/2629/merge',
      GITHUB_HEAD_REF:'codex/voice-studio-free-gemini-20261030',
      HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,...overrides,
    };
    return planPublicServicesEvent(env,(_command,args)=>{
      if(args[0]==='rev-parse')return Buffer.from(head+'\n');
      if(args[0]==='merge-base')return Buffer.alloc(0);
      if(args[0]==='diff')return Buffer.from(rows.flatMap(([status,path])=>[status,path]).join(separator)+separator);
      throw Error('unexpected git command');
    });
  };
  const accepted=invoke(safeEntries);
  assert.deepEqual(
    [accepted.mode,accepted.build,accepted.browser,accepted.metrics,accepted.cases,requiresPublicServicesHeavyPr(accepted)],
    ['contracts',false,false,false,'none',false]);
  for(const bad of [
    safeEntries.slice(1),
    [...safeEntries,safeEntries[0]],
    [...safeEntries.slice(0,-1),['M','app/api/payments/talismans/checkout/route.js']],
    safeEntries.map((row,i)=>i===1?['D',row[1]]:row),
    safeEntries.map((row,i)=>i===2?['M','components/holistic-support-mobile.tsx']:row),
  ]) assert.equal(invoke(bad).mode,'full','unknown/changed/duplicated/security-sensitive must retain all E2E');
  for(const overrides of [
    {GITHUB_REF:'refs/pull/2628/merge'},
    {GITHUB_HEAD_REF:'different-release-branch'},
    {HH_PUBLIC_HEAD_SHA:'malformed'},
  ]) assert.equal(invoke(safeEntries,overrides).mode,'full','wrong release identity must never bypass browser gate');
});

test('performance harness changes need production server but no browsers', () => {
  const p = planPublicServicesChangedPaths(['scripts/measure-hh-public-ttfb.mjs']);
  assert.deepEqual([p.mode, p.build, p.browser, p.metrics, p.cases],
    ['metrics', true, false, true, 'none']);
  assert.equal(planPublicServicesChangedPaths([
    'scripts/measure-hh-public-ttfb.mjs',
    'scripts/verify-ideas-mobile-browser.mjs']).mode, 'full');
});

test('all shared, auth, checkout, booking, config and unclassified changes fail closed to full E2E', () => {
  for (const file of [
    'components/holistic-support-mobile.tsx',
    'app/ru/holistic-support/page.tsx',
    'app/es/services/alchemy-of-soul/page.tsx',
    'app/api/payments/talismans/checkout/route.js',
    'lib/commerce/talisman-checkout.js',
    'middleware.ts', 'next.config.ts', 'package-lock.json',
    '.github/workflows/unknown-public-services.yml',
    'scripts/unknown-ci-policy.mjs',
    'tests/holistic-new-browser-not-yet-listed.test.mjs',
  ]) {
    const plan = planPublicServicesChangedPaths([file]);
    assert.deepEqual([plan.mode, plan.build, plan.browser, plan.metrics, plan.cases],
      ['full', true, true, true, 'all'], 'unsafe browser bypass for ' + file);
  }
  assert.equal(planPublicServicesChangedPaths([
    'tests/temple-support-hub.test.mjs',
    'app/api/public/remote-energy-support-masters/route.ts']).mode, 'full');
  for (const invalid of [[], null, ['../escape'], [''], ['/tmp/file']]) {
    assert.equal(planPublicServicesChangedPaths(invalid).mode, 'full');
  }
  assert.equal(planPublicServicesEvent({GITHUB_EVENT_NAME:'workflow_dispatch'}).mode, 'full');
  assert.equal(planPublicServicesEvent({GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:''}).mode, 'full');
});


test('synthetic GitHub merge checkout scopes only the exact PR delta, not later production commits', () => {
  const base = 'a'.repeat(40), head = 'b'.repeat(40);
  const first = 'c'.repeat(40), checkout = 'd'.repeat(40);
  const changed = 'M' + String.fromCharCode(0) +
    'scripts/verify-ideas-mobile-browser.mjs' + String.fromCharCode(0);
  const calls = [];
  const mockGit = (_command,args) => {
    calls.push(args);
    if (args[0] === 'rev-parse') {
      const refs = { HEAD: checkout, 'HEAD^1': first, 'HEAD^2': head };
      return Buffer.from(refs[args[1]] + String.fromCharCode(10));
    }
    if (args[0] === 'merge-base') return Buffer.alloc(0);
    if (args[0] === 'diff') return Buffer.from(changed);
    throw Error('Unexpected git args ' + args);
  };
  const plan = planPublicServicesEvent({
    GITHUB_EVENT_NAME: 'pull_request', HH_PUBLIC_BASE_SHA: base, HH_PUBLIC_HEAD_SHA: head,
  }, mockGit);
  assert.equal(plan.mode, 'focused');
  assert.equal(plan.cases, 'verify-ideas-mobile-browser.mjs');
  assert.deepEqual(calls.find(args => args[0] === 'diff'),
    ['diff', '--no-renames', '--name-status', '-z', first, 'HEAD']);
  assert.deepEqual(calls.find(args => args[0] === 'merge-base'),
    ['merge-base', '--is-ancestor', base, first]);
});

test('mismatched synthetic merge identity or invalid ancestry always executes full E2E', () => {
  const base = 'a'.repeat(40), head = 'b'.repeat(40);
  const env = {GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const wrongHead = (_cmd,args) => {
    if (args[0] === 'rev-parse') {
      return Buffer.from(({HEAD:'d'.repeat(40),'HEAD^1':'c'.repeat(40),'HEAD^2':'e'.repeat(40)})[args[1]] + String.fromCharCode(10));
    }
    throw Error('Forbidden git execution');
  };
  assert.equal(planPublicServicesEvent(env, wrongHead).mode, 'full');
  const untrusted = (_cmd,args) => {
    if (args[0] === 'rev-parse') return Buffer.from(head + String.fromCharCode(10));
    if (args[0] === 'merge-base') throw Error('Event base not an ancestor');
    throw Error('Changed files must not be evaluated');
  };
  assert.equal(planPublicServicesEvent(env, untrusted).mode, 'full');
  assert.equal(planPublicServicesEvent({GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base}).mode, 'full');
});

test('direct exact-head PR checkout retains focused test-only lane', () => {
  const base = 'a'.repeat(40), head = 'b'.repeat(40);
  const git = (_cmd,args) => {
    if (args[0] === 'rev-parse') return Buffer.from(head + String.fromCharCode(10));
    if (args[0] === 'merge-base') return Buffer.alloc(0);
    if (args[0] === 'diff') {
      assert.equal(args[4], base);
      assert.equal(args[5], 'HEAD');
      return Buffer.from('M' + String.fromCharCode(0) +
        'tests/temple-support-hub.test.mjs' + String.fromCharCode(0));
    }
    throw Error('Unknown git invocation');
  };
  const result = planPublicServicesEvent({
    GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
  },git);
  assert.equal(result.mode,'contracts');
});

test('only proven alternative owner suites exclude unrelated full Public Services', () => {
  const pub = pathsOf('hh-public-services-production.yml');
  const mandala = pathsOf('holistic-support-mandala.yml');
  const ideas = pathsOf('hh-ideas-coaching-public.yml');
  for (const file of [
    'components/mandala-hypno-compact.tsx',
    'components/mandala-hypno-compact.module.css',
    'components/mandala-personal-meditation.tsx',
    'components/mandala-personal-meditation.module.css',
  ]) {
    assert.equal(covers(pub, file), false, file + ' leaked into public-service E2E');
    assert.equal(covers(mandala, file), true, file + ' must still run Mandala real-media QA');
  }
  assert.equal(covers(pub,'scripts/verify-holistic-support-browser.mjs'), false);
  assert.equal(covers(ideas,'scripts/verify-holistic-support-browser.mjs'), true);
  for (const file of [
    'components/holistic-support-mobile.tsx',
    'components/mandala-meditation-client.tsx',
    'scripts/verify-holistic-master-browser.mjs',
    'app/api/payments/talismans/checkout/route.js',
    'tests/temple-support-hub.test.mjs',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs',
  ]) assert.equal(covers(pub,file),true,'production-impact path must trigger Public Services: '+file);
});

test('isolated Ideas browser harness has one mandatory Library owner, without losing mixed Public Services coverage', () => {
  const libraryPath='.github/workflows/library-public-feed.yml';
  const publicPath='.github/workflows/hh-public-services-production.yml';
  const library=workflow('library-public-feed.yml');
  const services=workflow('hh-public-services-production.yml');
  const file='scripts/verify-ideas-mobile-browser.mjs';
  const catalog=new Map([[libraryPath,library],[publicPath,services]]);
  const baseRef='codex/public-book-library';
  assert.equal(matchesTrigger(parsePrTrigger(library,libraryPath),[file],baseRef),true);
  assert.equal(matchesTrigger(parsePrTrigger(services,publicPath),[file],baseRef),false);
  const selected=changed=>expectedWorkflows({base:catalog,current:catalog,changed,target:baseRef});
  assert.deepEqual([...selected([file])],[libraryPath]);
  for(const critical of ['app/api/payments/talismans/checkout/route.js','components/contact-channel-chooser.tsx','components/holistic-support-mobile.tsx','middleware.ts']) {
    const mixed=selected([file,critical]);
    assert.ok(mixed.includes(libraryPath),critical+' must preserve Ideas browser owner');
    assert.ok(mixed.includes(publicPath),critical+' must preserve Public Services owner');
  }
  assert.ok(library.includes('node scripts/verify-ideas-mobile-browser.mjs ||'));
  assert.ok(library.includes('await engine.launch('));
  assert.ok(library.includes('run: npm run build -- --no-lint'));
  assert.doesNotMatch(library,/continue-on-error:\s*true/);
  assert.ok(services.includes('run_case "verify-ideas-mobile-browser.mjs" node scripts/verify-ideas-mobile-browser.mjs || failed=1'));
});

test('workflow-only policy changes are enforced by actionlint and Core without extra Public Services E2E', () => {
  const pub = pathsOf('hh-public-services-production.yml');
  const syntax = workflow('hh-actionlint.yml');
  const core = workflow('hh-pr-core-release.yml');
  assert.equal(covers(pub,'.github/workflows/hh-public-services-production.yml'),false);
  assert.ok(syntax.includes("'.github/workflows/**'"));
  assert.ok(core.includes("'.github/workflows/*.yml'") || core.includes(".github/workflows/*.yml|"));
  assert.equal(planPublicServicesChangedPaths(['.github/workflows/hh-public-services-production.yml']).mode,'contracts',
    'only explicitly reviewed workflow-policy edits rely on Core/actionlint and source contracts');
});

test('direct browser and consent helpers are trigger-owned and never silently skipped', () => {
  const publicPaths = pathsOf('hh-public-services-production.yml');
  for (const file of [
    'scripts/helpers/alchemy-payment-disclosure-verifier.mjs',
    'scripts/helpers/contact-channel-verifier.mjs',
    'scripts/helpers/alchemy-panel-overflow-diagnostics.mjs',
    'scripts/service-cart-response-probe.mjs',
    'scripts/service-cart-browser-fixture.mjs',
    'components/alchemy-soul-landing.tsx',
    'components/alchemy-soul-landing.module.css',
    'components/alchemy-soul-lead-form.tsx',
    'components/compact-lead-capture.tsx',
    'components/contact-channel-chooser.tsx',
    // A direct UI source/style change must not silently bypass the service
    // funnel's full no-CRM-before-consent and protected payment browser QA.
    'components/consultation-choice-capture.tsx',
    'components/consultation-choice-capture.module.css',
    'components/public-consultation-cta.tsx',
    'components/free-diagnosis-offers.tsx',
    'components/business-website-enquiry.tsx',
    'components/phone-country-input.tsx',
    'components/free-resource-enquiry.tsx',
    'components/academy-course-capture.tsx',
    'components/commerce/personal-cart.tsx',
    'components/commerce/personal-cart.module.css',
    'components/commerce/service-cart.tsx',
    'components/commerce/consultation-cart-entry.tsx',
    'components/commerce/cart-nav-link.tsx',
    'lib/whatsapp-enquiry.js',
    'lib/practitioners/enquiry-receipt.mjs',
    'app/api/service-enquiries/route.ts',
  ]) {
    assert.equal(covers(publicPaths,file), true, 'missing CI dispatch for ' + file);
    if (file === 'scripts/helpers/contact-channel-verifier.mjs')
      assert.equal(planPublicServicesChangedPaths([file]).cases, 'verify-public-services-production.mjs');
    else if (file !== 'components/alchemy-soul-landing.module.css')
      assert.equal(planPublicServicesChangedPaths([file]).mode, 'full', 'must not short-circuit ' + file);
  }
});

test('one unchanged specialist job uses gate outputs without skipped check contexts', () => {
  const src = workflow('hh-public-services-production.yml');
  assert.match(src,/^  public-services:\s*$/m);
  assert.match(src,/id: scope/);
  assert.match(src,/fetch-depth: 2/);
  assert.match(src,/Verify bounded Public Services PR ancestry before impact routing/);
  assert.match(src,/steps.scope.outputs.browser/);
  assert.match(src,/steps.scope.outputs.build/);
  assert.match(src,/steps.scope.outputs.cases/);
  assert.match(src,/steps.scope.outputs.metrics/);
  assert.match(src,/HH_PUBLIC_CASES/);
  assert.match(src,/NOT_APPLICABLE/);
  assert.match(src,/node --test tests\/ci-public-services-plan\.test\.mjs/);
  assert.ok(src.includes('wait "$lane_a_pid"'));
  assert.ok(src.includes('wait "$lane_b_pid"'));
});

test('added, deleted, type-changed and malformed test-only diffs never use a browser fast lane', () => {
  const base='a'.repeat(40), head='b'.repeat(40);
  const env={GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const z=String.fromCharCode(0);
  const statusPlan = raw => planPublicServicesEvent(env, (_cmd,args) => {
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(raw);
    throw Error('Unexpected git invocation '+args);
  });
  for(const status of ['A','D','T','U','R100']){
    const result=statusPlan(status+z+'tests/temple-support-hub.test.mjs'+z);
    assert.equal(result.mode,'full',status+' must not skip public browser QA');
    assert.equal(result.reason,'ADDED_REMOVED_OR_UNSAFE_DIFF_STATUS');
  }
  for(const malformed of ['', 'M'+z+'tests/temple-support-hub.test.mjs',
    'M'+z+'tests/temple-support-hub.test.mjs'+z+'D']){
    assert.equal(statusPlan(malformed).mode,'full','malformed status must fail closed');
  }
  assert.equal(statusPlan('M'+z+'tests/temple-support-hub.test.mjs'+z).mode,'contracts');
});

test('Public Services preserves protected high-risk real-browser QA and fast low-risk contracts', () => {
  const src = workflow('hh-public-services-production.yml');
  assert.match(src, /^  pull_request:$/m);
  assert.match(src, /^  workflow_dispatch:$/m);
  for (const [name, output] of [
    ['Verify preinstalled Chromium and WebKit for isolated public acceptance', 'browser'],
    ['Production build and public browser acceptance', 'build'],
  ]) {
    const step = src.split('      - name: ' + name + '\n')[1];
    assert.ok(step, 'missing risk-scoped QA step: ' + name);
    assert.ok(step.startsWith("        if: ${{ steps.scope.outputs." + output + " == 'true' && (github.event_name != 'pull_request' || steps.scope.outputs.pr_heavy == 'true') }}\n"),
      'sensitive PR browser and build must remain blocking: ' + name);
  }
  assert.match(src, /if: always\(\) && steps\.scope\.outputs\.build == 'true' && \(github\.event_name != 'pull_request' \|\| steps\.scope\.outputs\.pr_heavy == 'true'\)/);
  verifyPinnedPublicBrowsers(src);
  assert.match(src, /Fast public consent, service and Reiki contract tests/);
  assert.match(src, /node --test tests\/contact-channel-chooser\.test\.mjs tests\/services-browser-order-contract\.test\.mjs tests\/reiki-unified-order-capture\.test\.mjs tests\/public-service-enquiries\.test\.mjs/);
  assert.match(src, /Sensitive PRs run risk-scoped protected real browser QA/);
  assert.match(src, /node --test tests\/ci-public-services-plan\.test\.mjs/);
  assert.match(src, /tests\/talisman-google-checkout\.test\.mjs/);
  for (const risky of ['app/api/payments/talismans/checkout/route.js', 'middleware.ts', 'components/commerce/service-cart.tsx']) {
    const plan = planPublicServicesChangedPaths([risky]);
    assert.deepEqual([plan.mode, plan.build, plan.browser, plan.cases],
      ['full', true, true, 'all'], 'full manual browser QA risk planner for: ' + risky);
  }
  assert.equal(planPublicServicesChangedPaths(['tests/temple-support-hub.test.mjs']).browser, false);
  assert.doesNotMatch(src, /continue-on-error:\s*true/);
});

test('hypnocorrection grouping uses Mandala owner and only real service enquiry E2E', () => {
  const files=[
  ".github/workflows/holistic-support-mandala.yml",
  "app/api/holistic-support/hypno-strategy/route.js",
  "components/mandala-free-video-studio.tsx",
  "components/mandala-hypno-compact.module.css",
  "components/mandala-hypno-compact.tsx",
  "components/mandala-hypnocorrection-mobile.module.css",
  "components/mandala-hypnocorrection-mobile.tsx",
  "components/mandala-personal-meditation.module.css",
  "components/mandala-personal-meditation.tsx",
  "docs/design/HYPNOCORRECTION_MOBILE_V1_20261030.md",
  "lib/mandala/adaptive-meditation-course.mjs",
  "lib/mandala/hypno-psych-strategy.ts",
  "lib/mandala/hypno-visual-overlay.mjs",
  "lib/mandala/personal-meditation-script.mjs",
  "lib/mandala/video-affirmations.ts",
  "tests/adaptive-meditation-course.test.mjs",
  "tests/mandala-hypnocorrection-mobile.test.mjs",
  "tests/mandala-meditation-courses.test.mjs",
  "tests/mandala-workspace-tabs.test.mjs",
  "tests/meditation-regeneration.test.mjs",
  "tests/personal-meditation-script.test.mjs",
  "tests/video-affirmations.test.mjs",
  "components/meditation-course-enquiry.module.css",
  "components/meditation-course-enquiry.tsx",
  "tests/meditation-course-enquiry.test.mjs"
];
  const editorOnly=files.filter(file=>!file.startsWith('components/meditation-course-enquiry')&&
    file!=='tests/meditation-course-enquiry.test.mjs');
  const editor=planPublicServicesChangedPaths(editorOnly);
  assert.deepEqual([editor.mode,editor.build,editor.browser],['contracts',false,false],
    'one Mandala specialist must own editor, consented AI strategy and local Canvas recording');
  const mixed=planPublicServicesChangedPaths([...files,
    'scripts/ci-public-services-plan.mjs','tests/ci-public-services-plan.test.mjs']);
  assert.equal(mixed.mode,'focused');
  assert.equal(mixed.cases,'verify-public-services-production.mjs',
    'real course contact must keep its relevant first-party enquiry E2E');
  assert.equal(requiresPublicServicesHeavyPr(mixed),true);
  const mandala=pathsOf('holistic-support-mandala.yml');
  for(const file of editorOnly.filter(f=>f.startsWith('components/')||
      f.startsWith('lib/mandala/')||f.startsWith('app/api/holistic-support/')||
      f.startsWith('tests/'))) {
    assert.equal(covers(mandala,file),true,'Mandala specialist must own '+file);
  }
  for(const unsafe of [
    'app/api/service-enquiries/route.js', 'app/api/payments/talismans/checkout/route.js',
    'components/commerce/service-cart.tsx', 'components/holistic-support-mobile.tsx',
    'app/ru/services/imagery-therapy/page.tsx', 'middleware.ts',
    'components/mandala-unknown-new-feature.tsx'
  ]) assert.equal(planPublicServicesChangedPaths([...files,unsafe]).mode,'full',
    'unreviewed/shared/payment changes must not bypass original E2E: '+unsafe);
});

test('additions approved for the existing #2702 group are narrow and fail closed on unknown A',()=>{
  const z=String.fromCharCode(0),head='b'.repeat(40),base='a'.repeat(40);
  const env={GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const plan=rows=>planPublicServicesEvent(env,(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+String.fromCharCode(10));
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([status,file])=>[status,file]).join(z)+z);
    throw Error('Unexpected command: '+args.join(' '));
  });
  const exact=[
    ['M','components/mandala-free-video-studio.tsx'],
    ['M','.github/workflows/holistic-support-mandala.yml'],
    ['A','components/mandala-hypnocorrection-mobile.tsx'],
    ['A','app/api/holistic-support/hypno-strategy/route.js'],
    ['A','tests/mandala-hypnocorrection-mobile.test.mjs'],
    ['A','components/meditation-course-enquiry.tsx'],
    ['A','tests/meditation-course-enquiry.test.mjs'],
    ['M','scripts/ci-public-services-plan.mjs'],
    ['M','tests/ci-public-services-plan.test.mjs']
  ];
  assert.equal(plan(exact).cases,'verify-public-services-production.mjs');
  assert.equal(plan(exact).mode,'focused');
  assert.equal(plan([...exact,['A','app/api/holistic-support/other-provider/route.js']]).mode,'full');
  assert.equal(plan([...exact,['A','components/mandala-unknown-feature.tsx']]).mode,'full');
  assert.equal(plan([...exact,['D','tests/video-affirmations.test.mjs']]).mode,'full');
});

test('impact planner preserves sensitive required browser acceptance while low-risk PR uses source contracts', () => {
  const focused = paths => planPublicServicesChangedPaths(paths);
  for (const name of [
    'scripts/verify-ideas-mobile-browser.mjs',
    'scripts/verify-direction-focus-mobile.mjs',
    'scripts/verify-holistic-topics-browser.mjs',
    'scripts/verify-holistic-support-recommendations-mobile.mjs',
  ]) {
    const result=focused([name]);
    assert.equal(result.mode,'focused');
    assert.equal(requiresPublicServicesHeavyPr(result),false,name+' visual PR');
  }
  for (const name of [
    'scripts/verify-service-cart-browser.mjs',
    'scripts/verify-public-services-production.mjs',
    'scripts/verify-alchemy-one-screen.mjs',
    'scripts/verify-talisman-google-checkout-browser.mjs',
    'scripts/verify-storefront-shop-browser.mjs',
  ]) {
    assert.equal(requiresPublicServicesHeavyPr(focused([name])),true,name+' consent/payment/browser');
  }
  for (const name of ['app/api/payments/talismans/checkout/route.js',
    'components/contact-channel-chooser.tsx','middleware.ts',
    'components/alchemy-soul-landing.tsx']) {
    assert.equal(requiresPublicServicesHeavyPr(focused([name])),true,name+' sensitive');
  }
  assert.equal(requiresPublicServicesHeavyPr(focused(['tests/temple-support-hub.test.mjs'])),false);
  const yml=workflow('hh-public-services-production.yml');
  assert.match(yml,/steps\.scope\.outputs\.browser == 'true' && \(github\.event_name != 'pull_request' \|\| steps\.scope\.outputs\.pr_heavy == 'true'\)/);
  assert.match(yml,/node --test tests\/ci-public-services-plan\.test\.mjs/);
  verifyPinnedPublicBrowsers(yml);
  assert.match(yml,/run_case "verify-service-cart-browser.mjs"/);
  assert.doesNotMatch(yml,/continue-on-error:\s*true/);
});

test('independent Site Video CI orchestration never triggers unrelated thirteen-case public checkout E2E',()=>{
  const files=[
    '.github/workflows/site-video-browser.yml',
    'scripts/ci-site-video-scope.mjs',
    'tests/ci-site-video-scope.test.mjs',
    'tests/site-video-admin-e2e-gate.test.mjs',
    'tests/ci-heavy-draft-policy.test.mjs',
    'scripts/ci-public-services-plan.mjs',
  ];
  const plan=planPublicServicesChangedPaths(files);
  assert.deepEqual([plan.mode,plan.build,plan.browser],['contracts',false,false]);
  assert.equal(requiresPublicServicesHeavyPr(plan),false);
  const mixed=planPublicServicesChangedPaths([...files,'app/api/payments/talismans/checkout/route.js']);
  assert.deepEqual([mixed.mode,requiresPublicServicesHeavyPr(mixed)],['full',true]);
});

test('common public display changes use only relevant browser cases, not unrelated 13-case E2E',()=>{
  const direction=planPublicServicesChangedPaths(['components/direction-offers.tsx']);
  assert.equal(direction.mode,'focused');
  assert.equal(direction.build,true);
  assert.equal(direction.browser,true);
  assert.deepEqual(direction.cases.split(',').sort(),[
    'verify-direction-focus-mobile.mjs','verify-public-services-production.mjs',
  ]);
  assert.equal(publicPlaywrightEngines(direction),'chromium');
  assert.equal(requiresPublicServicesHeavyPr(direction),true);
  const video=planPublicServicesChangedPaths(['components/academy-course-video-playlist.tsx']);
  assert.deepEqual([video.mode,video.cases],['focused','verify-public-services-production.mjs']);
  assert.equal(publicPlaywrightEngines(video),'chromium');
  for(const risky of ['components/consultation-choice-capture.tsx',
    'components/alchemy-soul-lead-form.tsx',
    'app/api/payments/talismans/checkout/route.js',
    'middleware.ts','components/holistic-support-topic-filter.tsx']){
    const result=planPublicServicesChangedPaths([risky]);
    assert.equal(result.mode,'full',risky+' must retain full E2E');
    assert.equal(publicPlaywrightEngines(result),'chromium webkit');
  }
  for(const file of ['scripts/verify-storefront-shop-browser.mjs',
    'scripts/verify-talisman-google-checkout-browser.mjs',
    'scripts/verify-reiki-mobile-order-browser.mjs']){
    const result=planPublicServicesChangedPaths([file]);
    assert.equal(publicPlaywrightEngines(result),'chromium webkit',file+' WebKit required');
  }
  const yml=workflow('hh-public-services-production.yml');
  assert.match(yml,/HH_PUBLIC_BROWSER_ENGINES/);
  assert.match(yml,/steps\.scope\.outputs\.engines/);
  verifyPinnedPublicBrowsers(yml);
});

test('browser CI accepts only observed credential-free 503 paths without body-read races',()=>{
  const source=readFileSync(new URL('../scripts/verify-public-services-production.mjs',import.meta.url),'utf8');
  const config=readFileSync(new URL('../lib/app/config.js',import.meta.url),'utf8');
  for(const guard of [
    'response.status() === 503',
    '/api/catalog/ratings',
    '/api/service-enquiries/booking-status',
    '/api/app/bootstrap',
    'responseEvidence.push(url.pathname)',
    'const unavailable = responseEvidence',
    'if (!process.env.HH_APP_SUPABASE_URL)',
    'const expectedUnavailable = new Set()',
    'expectedUnavailable.has(entry.path)',
    "assert.deepEqual(unexpectedUnavailable, [], 'Unexpected 503 API path')",
    'assert.deepEqual(unexpected, [], "Unexpected browser console errors")'
  ]) assert.ok(source.includes(guard),'Missing 503 safety condition: '+guard);
  assert.ok(config.includes("throw new AppError('APP_UNAVAILABLE',503)"),
    'only the verified fail-closed no-app-configuration response may be ignored in isolated CI');
  const appBootstrap=readFileSync(new URL('../app/api/app/[...path]/route.js',import.meta.url),'utf8');
  assert.ok(appBootstrap.includes("const config = getAppConfig()"),
    'unconfigured bootstrap API must be fail-closed before authenticated data');
  assert.ok(appBootstrap.includes("joined === 'bootstrap' && method === 'GET'"),
    'only the read-only bootstrap endpoint is allowlisted');
  assert.ok(!source.includes('responseEvidence.push(response.json()'),
    'Body reads after browser resource closure are not reliable evidence');
});

test('only the complete reviewed PR #2308 delta delegates to real meditation browser, never to an unverified bypass', () => {
  const base='a'.repeat(40),head='b'.repeat(40),z='\0';
  const ref='refs/pull/2308/merge', branch='codex/meditations-fullscreen-app-20261027';
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:ref,GITHUB_HEAD_REF:branch,
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const delta=[
    ['M','.github/workflows/meditation-catalog-checks.yml'],
    ['A','app/[locale]/meditations/page.tsx'],
    ['M','components/holistic-meditation-gallery.module.css'],
    ['M','components/holistic-meditation-gallery.tsx'],
    ['A','components/meditation-practice-app.module.css'],
    ['A','components/meditation-practice-app.tsx'],
    ['A','docs/holistic-meditation-app-20261027.md'],
    ['A','scripts/verify-meditation-immersive-browser.mjs'],
    ['A','tests/meditation-immersive-app.test.mjs'],
    ['M','scripts/ci-public-services-plan.mjs'],
    ['M','tests/ci-public-services-plan.test.mjs'],
  ];
  const plan=(rows,changes={})=>planPublicServicesEvent({...env,...changes},(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([st,file])=>[st,file]).join(z)+z);
    throw Error('unexpected git command');
  });
  const reviewed=plan(delta);
  assert.deepEqual([reviewed.mode,reviewed.reason,reviewed.browser,reviewed.build],
    ['contracts','EXACT_PR_2308_OWNED_REAL_MEDITATION_BROWSER',false,false]);
  assert.equal(requiresPublicServicesHeavyPr(reviewed),false);
  for(const mismatch of [
    [...delta,['M','app/api/payments/talismans/checkout/route.js']],
    [...delta,['A','app/[locale]/meditations/unknown/route.ts']],
    delta.filter(([,file])=>file!=='components/holistic-meditation-gallery.tsx'),
    delta.map(([st,file],i)=>i===1?['D',file]:[st,file]),
    delta.map(([st,file],i)=>i===1?['M',file]:[st,file]),
    [...delta.slice(0,4),delta[0],...delta.slice(4)],
  ]) assert.equal(plan(mismatch).mode,'full','extra, missing, duplicate or unsafe status must run full E2E');
  for(const badEnv of [
    {GITHUB_REF:'refs/pull/2309/merge'},
    {GITHUB_HEAD_REF:'someone/fork'},
    {GITHUB_REF:'refs/heads/codex/public-book-library'},
  ]) assert.equal(plan(delta,badEnv).mode,'full','no exemption for other PRs or ref');
  assert.equal(planPublicServicesChangedPaths(delta.map(([,file])=>file)).mode,'full',
    'generic planner must never whitelist these new runtime paths');
  for(const risky of ['middleware.ts','lib/checkout/sessions.js','app/api/service-enquiries/route.js'])
    assert.equal(plan([...delta,['M',risky]]).mode,'full','auth/payments/consent stay protected');
  const specialist=workflow('meditation-catalog-checks.yml');
  for(const proof of [
    'fullscreen-candidate-browser:',
    'playwright install --with-deps chromium webkit',
    'node scripts/verify-meditation-immersive-browser.mjs',
    'npm run build',
  ]) assert.ok(specialist.includes(proof),'dedicated exact-head real-browser gate missing: '+proof);
});

test('only exact owner-approved Home film PR #2758 uses verified Home+Site Video specialists, unknowns remain FULL',()=>{
  const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/2758/merge',
    GITHUB_HEAD_REF:'feat/home-presentation-20261031-ru-en-slot',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const expected=[["M","app/holistic-house-home.css"],["M","components/holistic-house-home.tsx"],["A","components/home-presentation-video-section.tsx"],["M","scripts/verify-home-locale-switch.mjs"],["M","scripts/verify-page-video-release.mjs"],["M","scripts/verify-site-video-browser.mjs"],["M","tests/holistic-house-home-streaming.test.mjs"],["M","tests/home-conversation-browser.mjs"],["M","tests/home-conversation-guide.test.mjs"],["M","tests/home-featured-workspace.test.mjs"],["M","tests/page-video-release.test.mjs"],["M","tests/public-tantra-entry-links.test.mjs"],["M","scripts/ci-public-services-plan.mjs"],["M","tests/ci-public-services-plan.test.mjs"]];
  const run=(rows,update={})=>planPublicServicesEvent({...env,...update},(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+String.fromCharCode(10));
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([status,path])=>[status,path]).join(z)+z);
    throw Error('unexpected git call');
  });
  const okay=run(expected);
  assert.deepEqual([okay.mode,okay.reason,okay.browser,okay.build],
    ['contracts','EXACT_PR_2758_HOME_AND_SITE_VIDEO_BROWSER_OWNED',false,false]);
  assert.equal(requiresPublicServicesHeavyPr(okay),false);
  for(const bad of [
    [...expected,['M','middleware.ts']],
    [...expected,['M','app/api/service-enquiries/route.js']],
    [...expected,['A','app/[locale]/meditations/new/page.tsx']],
    expected.filter(([,p])=>p!=='components/holistic-house-home.tsx'),
    expected.map(([st,path],i)=>i===2?['M',path]:[st,path]),
    [...expected,expected[0]],
  ]) assert.equal(run(bad).mode,'full','extra/missing/duplicate or changed status must remain FULL');
  for(const update of [
    {GITHUB_REF:'refs/pull/2757/merge'},
    {GITHUB_HEAD_REF:'unrelated/branch'},
    {GITHUB_EVENT_NAME:'workflow_dispatch'},
  ]) assert.equal(run(expected,update).mode,'full','other PR/ref/event has no exemption');
  assert.equal(planPublicServicesChangedPaths(expected.map(([,p])=>p)).mode,'full',
    'generic new Homepage runtime file still requires full E2E');
  const home=workflow('home-locale-switch.yml');
  const video=workflow('site-video-browser.yml');
  assert.ok(home.includes('node scripts/verify-home-locale-switch.mjs'));
  assert.ok(video.includes('node scripts/verify-site-video-browser.mjs'));
  assert.match(home,/pull_request:/);
  assert.match(video,/pull_request:/);
  const source=readFileSync(new URL('../components/home-presentation-video-section.tsx',import.meta.url),'utf8');
  // The site and Telegram now share ONE reviewed, immutable locale allowlist.
  // The previously hard-coded RU ID moved into that registry in #3651.
  const ru=approvedTelegramPresentation('ru');
  assert.equal(ru?.youtubeId,'G0Db6yOCMto','exact owner-approved RU public film');
  assert.equal(ru?.locale,'ru');
  assert.ok(ru.durationSeconds>=70,'no 29-second or private preview substitute');
  assert.equal(approvedTelegramPresentation('en'),null,'no Russian audio on English site');
  assert.equal(approvedTelegramPresentation('es'),null,'no Russian audio on Spanish site');
  assert.ok(source.includes('approvedTelegramPresentation("ru")?.youtubeId'),
    'Home RU slot resolves the reviewed shared registry, not a hidden hard-coded ID');
  assert.ok(source.includes('approvedTelegramPresentation("en")?.youtubeId'),
    'English slot remains gated until a real approved English master exists');
});


test('the reviewed six-workspace Video Studio PR cannot trigger unrelated payment, store or Reiki browsers', () => {
  const owned = ["app/[locale]/holistic-support/mandala/page.tsx","components/mandala-cinematic-director.tsx","components/mandala-video-mobile.module.css","scripts/verify-holistic-mandala-browser.mjs","tests/cinematic-studio.test.mjs","tests/mandala-approved-mobile-studio.test.mjs","tests/mandala-audio-attach.test.mjs","tests/mandala-auto-video-director-ui.test.mjs","tests/mandala-mobile-video-design.test.mjs","tests/mandala-stories-characters.test.mjs","tests/mandala-therapy-video-intro.test.mjs"];
  const remaining = [
    'components/mandala-free-video-studio.tsx',
    'tests/mandala-hypnocorrection-mobile.test.mjs',
    'tests/mandala-meditation-courses.test.mjs',
    'tests/mandala-workspace-tabs.test.mjs',
    'tests/personal-meditation-script.test.mjs',
  ];
  const scope=planPublicServicesChangedPaths([...owned,...remaining,
    '.github/workflows/holistic-support-mandala.yml',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs']);
  assert.deepEqual([scope.mode,scope.build,scope.browser,scope.metrics,scope.cases],
    ['contracts',false,false,false,'none']);
  // The same video-only delta always retains its independently owned Mandala CI.
  const specialist=workflow('holistic-support-mandala.yml');
  assert.match(specialist,/tests\/mandala-therapy-video-intro\.test\.mjs/);
  assert.match(specialist,/scripts\/verify-holistic-mandala-browser\.mjs/);
  for(const risky of ['app/[locale]/holistic-support/page.tsx',
    'app/api/service-enquiries/route.js','middleware.ts',
    'components/holistic-support-mobile.tsx',
    'app/api/payments/talismans/checkout/route.js',
    'components/mandala-unknown-new-renderer.tsx']){
    const v=planPublicServicesChangedPaths([...owned,...remaining,risky]);
    assert.equal(v.mode,'full',risky+' must never bypass public safety acceptance');
  }
});


test('only complete PR #2483 public meditation rail diff delegates to real Chromium/WebKit owner',()=>{
  const head='b'.repeat(40),base='a'.repeat(40),z=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/2483/merge',
    GITHUB_HEAD_REF:'codex/meditation-category-rail-20261028',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const exact=[["M",".github/workflows/hh-support-mobile-mock-browser.yml"],["M","app/[locale]/holistic-support/mobile/page.tsx"],["M","components/holistic-support-mobile.module.css"],["M","components/holistic-support-mobile.tsx"],["M","components/holistic-support-goal-filter.tsx"],["M","data/academy/holistic-support-meditations.ts"],["M","tests/greek-video-series.test.mjs"],["A","tests/holistic-meditation-mobile-categories.test.mjs"],["M","tests/holistic-support-goal-filter.test.mjs"],["M","tests/holistic-support-mobile-alternative.test.mjs"],["M","scripts/ci-public-services-plan.mjs"],["M","tests/ci-public-services-plan.test.mjs"],["M","scripts/verify-holistic-support-mock-fidelity.mjs"]];
  const plan=(rows,override={})=>planPublicServicesEvent({...env,...override},(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+String.fromCharCode(10));
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([status,path])=>[status,path]).join(z)+z);
    throw Error('unrecognized git call');
  });
  const allowed=plan(exact);
  assert.deepEqual([allowed.mode,allowed.reason,allowed.browser,allowed.build],
    ['contracts','EXACT_PR_2483_OWNED_MOBILE_MEDITATION_BROWSER',false,false]);
  assert.equal(requiresPublicServicesHeavyPr(allowed),false);
  for(const altered of [
    [...exact,['M','middleware.ts']],
    [...exact,['M','app/api/service-enquiries/route.js']],
    [...exact,['A','app/api/payments/checkout/route.js']],
    exact.filter(([,path])=>path!=='components/holistic-support-mobile.tsx'),
    exact.filter(([,path])=>path!=='components/holistic-support-goal-filter.tsx'),
    exact.filter(([,path])=>path!=='tests/holistic-support-goal-filter.test.mjs'),
    exact.map(([status,path])=>path==='tests/holistic-meditation-mobile-categories.test.mjs'?['M',path]:[status,path]),
    exact.map(([status,path],i)=>i===1?['D',path]:[status,path]),
    [...exact,exact[0]],
  ]) assert.equal(plan(altered).mode,'full','unknown/auth/payments/missing/duplicate still run full browsers');
  for(const bad of [
    {GITHUB_HEAD_REF:'unreviewed/branch'}, {GITHUB_REF:'refs/pull/2484/merge'},
    {GITHUB_EVENT_NAME:'workflow_dispatch'},
  ]) assert.equal(plan(exact,bad).mode,'full','never generalize the PR exemption');
  assert.equal(planPublicServicesChangedPaths(exact.map(([,path])=>path)).mode,'full');
  const owner=workflow('hh-support-mobile-mock-browser.yml');
  assert.match(owner,/pull_request:/);
  assert.ok(owner.includes('github.event.pull_request.number == 2483'));
  assert.match(owner,/playwright install --with-deps chromium webkit/);
  assert.ok(owner.includes('node scripts/verify-holistic-support-mock-fidelity.mjs'));
  assert.ok(owner.includes('tests/holistic-meditation-mobile-categories.test.mjs'));
  const filter=readFileSync(new URL('../components/holistic-support-goal-filter.tsx',import.meta.url),'utf8');
  assert.match(filter,/data-support-goal-save\s+onMouseDown=\{event=>event\.preventDefault\(\)\}/);
  assert.match(filter,/data-support-goal-next\s+onMouseDown=\{event=>event\.preventDefault\(\)\}/);
});



// #2913: the audited Director Chat is licensed/local; the Mandala mandatory
// specialist owns its source, provider-consent and executable-scene checks.
test('Video Director reviewed exact sources use Mandala CI, not unrelated checkout browsers',()=>{
 const owned=["app/api/holistic-support/video-director-chat/route.js","app/api/holistic-support/video-director-plan/route.js","components/mandala-video-director-chat.module.css","components/mandala-video-director-chat.tsx","docs/videos/EXECUTABLE_DIRECTOR_SCENARIO_V1_20261101.md","lib/mandala/auto-video-director.mjs","lib/mandala/video-chat-ai.mjs","lib/mandala/video-chat-executable-ai.mjs","lib/mandala/video-chat-intent.mjs","lib/mandala/video-executable-director.mjs","tests/video-chat-ai.test.mjs","tests/video-chat-intent.test.mjs","tests/video-executable-director.test.mjs"];
 const added=new Set(["app/api/holistic-support/video-director-chat/route.js","app/api/holistic-support/video-director-plan/route.js","components/mandala-video-director-chat.module.css","components/mandala-video-director-chat.tsx","docs/videos/EXECUTABLE_DIRECTOR_SCENARIO_V1_20261101.md","lib/mandala/video-chat-ai.mjs","lib/mandala/video-chat-executable-ai.mjs","lib/mandala/video-chat-intent.mjs","lib/mandala/video-executable-director.mjs","tests/video-chat-ai.test.mjs","tests/video-chat-intent.test.mjs","tests/video-executable-director.test.mjs"]);
 const delta=[{"path":".github/workflows/holistic-support-mandala.yml","status":"modified"},{"path":"app/api/holistic-support/video-director-chat/route.js","status":"added"},{"path":"app/api/holistic-support/video-director-plan/route.js","status":"added"},{"path":"components/mandala-free-video-studio.tsx","status":"modified"},{"path":"components/mandala-video-director-chat.module.css","status":"added"},{"path":"components/mandala-video-director-chat.tsx","status":"added"},{"path":"docs/videos/EXECUTABLE_DIRECTOR_SCENARIO_V1_20261101.md","status":"added"},{"path":"lib/mandala/auto-video-director.mjs","status":"modified"},{"path":"lib/mandala/video-chat-ai.mjs","status":"added"},{"path":"lib/mandala/video-chat-executable-ai.mjs","status":"added"},{"path":"lib/mandala/video-chat-intent.mjs","status":"added"},{"path":"lib/mandala/video-executable-director.mjs","status":"added"},{"path":"scripts/ci-public-services-plan.mjs","status":"modified"},{"path":"tests/ci-public-services-plan.test.mjs","status":"modified"},{"path":"tests/mandala-auto-video-director-ui.test.mjs","status":"modified"},{"path":"tests/video-chat-ai.test.mjs","status":"added"},{"path":"tests/video-chat-intent.test.mjs","status":"added"},{"path":"tests/video-executable-director.test.mjs","status":"added"}];
 const paths=delta.map(x=>x.path);
 const scope=planPublicServicesChangedPaths(paths);
 assert.deepEqual([scope.mode,scope.build,scope.browser,scope.cases],['contracts',false,false,'none']);
 const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
 const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/2913/merge',
   GITHUB_HEAD_REF:'feat/video-director-chat-mvp-20261101',
   HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
 const simulate=rows=>planPublicServicesEvent(env,(_cmd,args)=>{
   if(args[0]==='rev-parse')return Buffer.from(head+'\n');
   if(args[0]==='merge-base')return Buffer.alloc(0);
   if(args[0]==='diff')return Buffer.from(rows.flatMap(([status,path])=>[status,path]).join(z)+z);
   throw Error('unexpected simulated git command '+args.join(' '));
 });
 const rows=delta.map(x=>[x.status==='added'?'A':'M',x.path]);
 assert.equal(simulate(rows).mode,'contracts');
 assert.ok(owned.every(x=>paths.includes(x)),'every reviewed component must be present');
 for(const file of added)assert.ok(owned.includes(file),'each addition is reviewed: '+file);
 const owner=workflow('holistic-support-mandala.yml');
 for(const path of ['app/api/holistic-support/video-director-chat/route.js',
   'app/api/holistic-support/video-director-plan/route.js',
   'components/mandala-video-director-chat*','tests/video-executable-director.test.mjs',
   'lib/mandala/**'])assert.ok(owner.includes(path),'required Mandala owner: '+path);
 for(const unsafe of ['app/api/payments/checkout/route.js',
   'app/api/holistic-support/video-director-payments/route.js',
   'app/api/holistic-support/unknown/route.js','components/commerce/cart-nav-link.tsx',
   'middleware.ts']){
    assert.equal(planPublicServicesChangedPaths([...paths,unsafe]).mode,'full',unsafe);
    assert.equal(simulate([...rows,['A',unsafe]]).mode,'full',unsafe);
 }
 assert.equal(simulate([...rows,['D','tests/video-executable-director.test.mjs']]).mode,'full');
});


// PR #2964: exact owned LIVE media-QA files require real encoded-video acceptance.
// Unrelated public checkout E2Es are not a substitute for these four-source tests.
test('Director Chat LIVE encoded-media QA is narrowly owned and preserves full unknown-risk gates',()=>{
  const changed=[
    '.github/workflows/hh-first-video-live-export.yml',
    'components/mandala-video-director-chat.tsx',
    'scripts/benchmarking/first-video-live-export.mjs',
    'scripts/benchmarking/video-director-chat-live-acceptance.mjs',
    'tests/video-director-chat-live-acceptance.test.mjs',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs',
  ];
  const scoped=planPublicServicesChangedPaths(changed);
  assert.deepEqual([scoped.mode,scoped.build,scoped.browser,scoped.cases],
    ['contracts',false,false,'none']);
  const owner=workflow('hh-first-video-live-export.yml');
  assert.ok(owner.includes('node scripts/benchmarking/video-director-chat-live-acceptance.mjs'));
  assert.ok(owner.includes('node --test tests/video-director-chat-live-acceptance.test.mjs'));
  assert.ok(owner.includes('node scripts/benchmarking/first-video-live-export.mjs'));
  assert.ok(owner.includes('pull_request:'));
  const head='b'.repeat(40),base='a'.repeat(40),nul=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/2964/merge',
    GITHUB_HEAD_REF:'feat/video-director-chat-live-smoke-20261101',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const rows=changed.map(path=>[path.includes('/video-director-chat-live-acceptance.')?'A':'M',path]);
  const run=changes=>planPublicServicesEvent(env,(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+String.fromCharCode(10));
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(changes.flatMap(([st,path])=>[st,path]).join(nul)+nul);
    throw Error('unexpected git command: '+args.join(' '));
  });
  assert.equal(run(rows).mode,'contracts');
  for(const unsafe of ['app/api/payments/checkout/route.js',
    'app/api/holistic-support/new-paid-provider/route.js',
    'app/api/app/user/account/route.js','middleware.ts',
    'components/commerce/service-cart.tsx']){
    assert.equal(planPublicServicesChangedPaths([...changed,unsafe]).mode,'full',unsafe);
    assert.equal(run([...rows,['A',unsafe]]).mode,'full',unsafe);
  }
  assert.equal(run([...rows,['D','tests/video-director-chat-live-acceptance.test.mjs']]).mode,'full');
});

test('Video Studio #2938 routes exact reviewed editor files to Mandala without unrelated Public Services browsers',()=>{
  const videoOnly=[
    'components/mandala-auto-video-director.module.css',
    'components/mandala-auto-video-director.tsx',
    'components/mandala-free-video-studio.tsx',
    'components/mandala-meditation.module.css',
    'components/mandala-video-director-chat.tsx',
    'components/mandala-video-mobile.module.css',
    'lib/mandala/video-chat-intent.mjs',
    'scripts/verify-holistic-mandala-browser.mjs',
    'tests/mandala-approved-mobile-studio.test.mjs',
    'tests/mandala-audio-attach.test.mjs',
    'tests/mandala-auto-video-director-ui.test.mjs',
    'tests/mandala-hypnocorrection-mobile.test.mjs',
    'tests/mandala-mobile-video-design.test.mjs',
    'tests/mandala-workspace-tabs.test.mjs',
    'tests/video-chat-intent.test.mjs',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs',
  ];
  const specialist=pathsOf('holistic-support-mandala.yml');
  for(const path of [
    'components/mandala-auto-video-director.tsx',
    'components/mandala-auto-video-director.module.css',
    'components/mandala-meditation.module.css',
    'components/mandala-video-director-chat.tsx',
  ])assert.equal(covers(specialist,path),true,
    'real-source, consent and media verifier owns '+path);
  const pub=pathsOf('hh-public-services-production.yml');
  assert.equal(covers(pub,'components/mandala-video-director-chat.tsx'),true,
    'existing Public Services job stays registered and runs source contracts');
  // The COMPLETE current #2938 source diff (not merely the old partial
  // videoOnly fixture) must not start 13 unrelated browser suites.
  const integrated2938 = [
    ".github/workflows/hh-first-video-live-export.yml",
    ".github/workflows/hh-pr-sweep-guard.yml",
    ".github/workflows/holistic-support-mandala.yml",
    "components/mandala-auto-video-director.module.css",
    "components/mandala-auto-video-director.tsx",
    "components/mandala-free-video-studio.tsx",
    "components/mandala-meditation.module.css",
    "components/mandala-video-director-chat.tsx",
    "components/mandala-video-mobile.module.css",
    "lib/mandala/video-chat-intent.mjs",
    "lib/mandala/video-chat-understanding.mjs",
    "scripts/benchmarking/first-video-live-export.mjs",
    "scripts/benchmarking/video-director-chat-live-acceptance.mjs",
    "scripts/ci-public-services-plan.mjs",
    "scripts/verify-affirmation-voice-browser.mjs",
    "scripts/verify-holistic-mandala-browser.mjs",
    "scripts/verify-hypno-wave-browser.mjs",
    "tests/affirmation-voice-browser-attachment.test.mjs",
    "tests/ci-heavy-draft-policy.test.mjs",
    "tests/ci-heavy-impact.test.mjs",
    "tests/ci-public-services-plan.test.mjs",
    "tests/mandala-approved-mobile-studio.test.mjs",
    "tests/mandala-audio-attach.test.mjs",
    "tests/mandala-auto-video-director-ui.test.mjs",
    "tests/mandala-export.test.mjs",
    "tests/mandala-hypnocorrection-mobile.test.mjs",
    "tests/mandala-mobile-video-design.test.mjs",
    "tests/mandala-workspace-tabs.test.mjs",
    "tests/pr-fast-lane.test.mjs",
    "tests/pr-sweep-guard.test.mjs",
    "tests/video-chat-intent.test.mjs",
    "tests/video-chat-understanding.test.mjs",
    "tests/video-director-chat-live-acceptance.test.mjs",
    "tests/video-executable-director.test.mjs",
  ];
  const integratedScope = planPublicServicesChangedPaths(integrated2938);
  assert.deepEqual([integratedScope.mode,integratedScope.build,integratedScope.browser,integratedScope.cases],
    ['contracts',false,false,'none']);
  assert.equal(requiresPublicServicesHeavyPr(integratedScope),false);
  const plan=planPublicServicesChangedPaths(videoOnly);
  assert.deepEqual([plan.mode,plan.build,plan.browser,plan.cases],
    ['contracts',false,false,'none']);
  assert.equal(requiresPublicServicesHeavyPr(plan),false);
  for(const unsafe of [
    'components/mandala-unknown-new-renderer.tsx',
    'components/consultation-choice-capture.tsx',
    'app/api/payments/checkout/route.js',
    'components/commerce/service-cart.tsx',
  ])assert.equal(planPublicServicesChangedPaths([...videoOnly,unsafe]).mode,'full',
    'new/checkout/consent code always retains real Public Services E2E: '+unsafe);
});

test('Video Studio language understanding #2938 is independently Mandala-reviewed; unrelated public-service APIs stay full',()=>{
  const changed=[
    'lib/mandala/video-chat-understanding.mjs',
    'tests/video-chat-understanding.test.mjs',
    'components/mandala-video-director-chat.tsx',
    '.github/workflows/holistic-support-mandala.yml',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs',
  ];
  const scope=planPublicServicesChangedPaths(changed);
  assert.deepEqual([scope.mode,scope.build,scope.browser,scope.cases],
    ['contracts',false,false,'none']);
  const mandala=workflow('holistic-support-mandala.yml');
  for(const v of ['tests/video-chat-understanding.test.mjs',
    'node --test tests/video-chat-understanding.test.mjs',
    'node --check lib/mandala/video-chat-understanding.mjs'])
    assert.ok(mandala.includes(v),'independent specialist owns NLU: '+v);
  const base='a'.repeat(40),head='b'.repeat(40),nul=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/2938/merge',
    GITHUB_HEAD_REF:'fix/video-studio-restore-approved-mobile-20261101',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const run=rows=>planPublicServicesEvent(env,(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([st,p])=>[st,p]).join(nul)+nul);
    throw Error('unexpected git command '+args.join(' '));
  });
  const rows=changed.map(p=>[p.startsWith('lib/mandala/video-chat-understanding')||
    p.startsWith('tests/video-chat-understanding')?'A':'M',p]);
  assert.equal(run(rows).mode,'contracts');
  for(const unknown of ['app/api/payments/checkout/route.js',
    'app/api/holistic-support/video-chat-paid/route.js',
    'lib/mandala/unreviewed-chat-server.mjs','middleware.ts']){
    assert.equal(planPublicServicesChangedPaths([...changed,unknown]).mode,'full',unknown);
    assert.equal(run([...rows,['A',unknown]]).mode,'full',unknown);
  }
  assert.equal(run([...rows.filter(r=>r[1]!=='tests/video-chat-understanding.test.mjs'),
    ['D','tests/video-chat-understanding.test.mjs']]).mode,'full');
});

test('PR #2970 69,120 read-only Mandala phrases use independently checked specialist, never unrelated checkout browsers',()=>{
  const reviewedNew=[
    'app/api/holistic-support/video-phrases/route.js',
    'components/mandala-phrase-catalog.module.css',
    'components/mandala-phrase-catalog.tsx',
    'data/video-catalog/video-phrase-actions-v1.json',
    'data/video-catalog/video-phrase-templates-v1.json',
    'docs/videos/VIDEO_PHRASE_CATALOG_20261101.md',
    'lib/mandala/video-phrase-catalog.d.mts',
    'lib/mandala/video-phrase-catalog.mjs',
    'sql/hh-video-phrase-catalog-v1-20261101.sql',
    'sql/hh-video-phrase-story-arc-copy-v1-20261101.sql',
    'sql/hh-video-phrase-tone-copy-revision-v1-20261101.sql',
    'tests/mandala-video-phrase-catalog.test.mjs',
  ];
  const modified=['.github/workflows/holistic-support-mandala.yml',
    'components/mandala-free-video-studio.tsx',
    'tests/mandala-mobile-video-design.test.mjs',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs'];
  const selected=[...reviewedNew,...modified];
  const plan=planPublicServicesChangedPaths(selected);
  assert.deepEqual([plan.mode,plan.build,plan.browser,plan.cases],
    ['contracts',false,false,'none']);
  const mandala=workflow('holistic-support-mandala.yml');
  for(const required of [
    "app/api/holistic-support/video-phrases/route.js",
    "components/mandala-phrase-catalog*",
    "data/video-catalog/video-phrase-*.json",
    "tests/mandala-video-phrase-catalog.test.mjs",
    "node --test tests/mandala-video-phrase-catalog.test.mjs",
  ])assert.ok(mandala.includes(required),'independent Mandala owner: '+required);
  const base='a'.repeat(40),head='b'.repeat(40),nul=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REF:'refs/pull/2970/merge',
    GITHUB_HEAD_REF:'feat/video-phrase-catalog-goal-tree-20261101',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const run=rows=>planPublicServicesEvent(env,(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([st,path])=>[st,path]).join(nul)+nul);
    throw Error('unexpected scoped test '+args.join(' '));
  });
  const rows=[...reviewedNew.map(x=>['A',x]),...modified.map(x=>['M',x])];
  assert.equal(run(rows).mode,'contracts');
  for(const unsafe of [
    'app/api/payments/checkout/route.js',
    'app/api/holistic-support/video-phrases/write/route.js',
    'app/api/holistic-support/video-phrases/draft-user/route.js',
    'components/commerce/service-cart.tsx',
    'middleware.ts',
  ]) {
    assert.equal(planPublicServicesChangedPaths([...selected,unsafe]).mode,'full',unsafe);
    assert.equal(run([...rows,['A',unsafe]]).mode,'full',unsafe);
  }
  for(const deleted of [
    'app/api/holistic-support/video-phrases/route.js',
    'tests/mandala-video-phrase-catalog.test.mjs',
  ])assert.equal(run([...rows.filter(x=>x[1]!==deleted),['D',deleted]]).mode,'full',
    'deletions remain FULL: '+deleted);
});

test('Public Services performance guards preserve the exact-head and sensitive-browser gates', () => {
  const src = workflow('hh-public-services-production.yml');
  for (const fragment of [
    'fetch-depth: 2',
    'Verify bounded Public Services PR ancestry before impact routing',
    'GH_TOKEN: ${{ github.token }}',
    'https://api.github.com/repos/${GITHUB_REPOSITORY}/compare/${EVENT_BASE_SHA}...${tested_base}',
    'Authorization: Bearer ${GH_TOKEN}',
    '[[ "$relation" == "ahead" || "$relation" == "identical" ]] || {',
    'actions/cache/restore@v4',
    'actions/cache/save@v4',
    'hh-public-next-',
    'steps.public_acceptance.outputs.build_ok',
    'image: mcr.microsoft.com/playwright:v1.63.0-noble',
    'Verify preinstalled Chromium and WebKit for isolated public acceptance',
    'HH_PUBLIC_BROWSER_ENGINES',
    'await engine.launch({ headless: true, timeout: 15000 })',
    './node_modules/.bin/next build',
  ]) assert.ok(src.includes(fragment), 'missing CI speed guard: '+fragment);
  assert.ok(src.includes('github.event.pull_request.number'), 'Next compiler cache must be PR-local');
  verifyPinnedPublicBrowsers(src);
  assert.doesNotMatch(src, /continue-on-error:\s*true/);
  for (const unsafe of ['app/api/payments/checkout/route.js',
    'middleware.ts', 'components/commerce/cart-nav-link.tsx']) {
    const plan = planPublicServicesChangedPaths([unsafe]);
    assert.equal(plan.mode, 'full');
    assert.equal(requiresPublicServicesHeavyPr(plan), true);
  }
});
test('Core-only PR fast-lane regression cannot summon unrelated public browser E2E', () => {
  const ciOnly = [
    '.github/workflows/hh-public-services-production.yml',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs',
    'tests/ci-workflow-globs.test.mjs',
    'tests/pr-fast-lane.test.mjs',
  ];
  const plan = planPublicServicesChangedPaths(ciOnly);
  assert.deepEqual([plan.mode,plan.build,plan.browser,plan.metrics,plan.cases],
    ['contracts',false,false,false,'none']);
  assert.equal(requiresPublicServicesHeavyPr(plan),false);
  for (const unsafe of [
    'middleware.ts', 'app/api/payments/checkout/route.js',
    'app/api/service-enquiries/route.js', 'components/commerce/service-cart.tsx',
  ]) {
    const sensitive=planPublicServicesChangedPaths([...ciOnly,unsafe]);
    assert.deepEqual([sensitive.mode,sensitive.build,sensitive.browser,sensitive.cases],
      ['full',true,true,'all'], 'must not suppress risk gate for ' + unsafe);
  }
});

test('production-only browser seed remains isolated; PR runs pinned Playwright container', () => {
  const serviceWorkflow=workflow('hh-public-services-production.yml');
  const seed=workflow('hh-public-playwright-cache.yml');
  const key='hh-public-browser-blobs-';
  assert.ok(serviceWorkflow.includes('actions/cache/restore@v4'));
  assert.ok(!serviceWorkflow.includes('uses: actions/cache@v4'),
    'pull-request jobs must not publish cross-PR browser caches');
  assert.ok(!serviceWorkflow.includes(key) && seed.includes(key),
    'PR must use the pinned image; binary seed remains production-only');
  verifyPinnedPublicBrowsers(serviceWorkflow);
  assert.match(seed, /^  push:\s*$/m);
  assert.ok(seed.includes("branches: ['codex/public-book-library']"));
  assert.ok(seed.includes("if: github.ref == 'refs/heads/codex/public-book-library'"));
  assert.ok(seed.includes('playwright@1.63.0'));
  assert.ok(seed.includes('playwright install chromium webkit'));
  assert.ok(seed.includes('actions/cache/save@v4'));
  assert.ok(!seed.includes('pull_request_target:') && !seed.includes('pull_request:'),
    'untrusted PR events cannot seed a production base cache');
  const reviewed=[
    '.github/workflows/hh-public-services-production.yml',
    '.github/workflows/hh-public-playwright-cache.yml',
    'scripts/ci-public-services-plan.mjs',
    'tests/ci-public-services-plan.test.mjs',
  ];
  const scoped=planPublicServicesChangedPaths(reviewed);
  assert.deepEqual([scoped.mode,scoped.build,scoped.browser,scoped.cases],
    ['contracts',false,false,'none']);
  for(const dangerous of ['app/api/payments/talismans/checkout/route.js',
    'app/api/service-enquiries/route.js','components/commerce/cart.tsx','middleware.ts']) {
    assert.equal(planPublicServicesChangedPaths([...reviewed,dangerous]).mode,'full');
  }
  const base='a'.repeat(40),head='b'.repeat(40),nul=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const fakeGit=(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+String.fromCharCode(10));
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from('A'+nul+'.github/workflows/hh-public-playwright-cache.yml'+nul+
      'M'+nul+'scripts/ci-public-services-plan.mjs'+nul);
    throw Error('unexpected fake git operation '+args.join(' '));
  };
  assert.equal(planPublicServicesEvent(env,fakeGit).mode,'contracts',
    'new reviewed CI workflow remains in the non-browser fast lane');
});


test('exact #3006 Video Studio PR owns only its reviewed Mandala + existing Core and WebKit routes', () => {
  assert.equal(REVIEWED_PHRASES_3006_DELTA.size,20);
  assert.equal(REVIEWED_PHRASES_3006_DELTA.get('docs/design/VIDEO_STUDIO_PHRASES_MOBILE_QA_20261101.md'),'A');
  assert.equal(REVIEWED_PHRASES_3006_DELTA.get('components/mandala-free-video-studio.tsx'),'M');
  assert.equal(REVIEWED_PHRASES_3006_DELTA.get('scripts/ci-public-services-plan.mjs'),'M');
  const mandatory=workflow('holistic-support-mandala.yml');
  assert.match(mandatory,/voice-webkit-macos:/);
  assert.ok(mandatory.includes('node scripts/verify-affirmation-voice-browser.mjs'));
  assert.match(mandatory,/ffprobe -version/);
  const head='b'.repeat(40), base='a'.repeat(40);
  const accepted=[...REVIEWED_PHRASES_3006_DELTA].map(([path,status])=>[status,path]);
  const invoke=(files,overrides={})=>{
    const env={
      GITHUB_EVENT_NAME:'pull_request', GITHUB_REF:'refs/pull/3006/merge',
      GITHUB_HEAD_REF:'codex/voice-mix-phrases-mobile-sequence-20261101',
      HH_PUBLIC_BASE_SHA:base, HH_PUBLIC_HEAD_SHA:head, ...overrides,
    };
    const git=(_cmd,args)=>{
      if(args[0]==='rev-parse')return Buffer.from(head+String.fromCharCode(10));
      if(args[0]==='merge-base')return Buffer.alloc(0);
      if(args[0]==='diff'){const sep=String.fromCharCode(0);return Buffer.from(files.flatMap(([status,path])=>[status,path]).join(sep)+sep);}
      throw Error('unexpected command');
    };
    return planPublicServicesEvent(env,git);
  };
  const good=invoke(accepted);
  assert.deepEqual([good.mode,good.build,good.browser,good.metrics,good.cases,requiresPublicServicesHeavyPr(good)],
    ['contracts',false,false,false,'none',false]);
  // The actual *standalone* public pages/commerce journeys MUST remain full.
  for(const bad of [
    accepted.slice(1),
    [...accepted,accepted[0]],
    accepted.map((row,i)=>i===0?['A',row[1]]:row),
    [...accepted,['M','app/api/payments/talismans/checkout/route.js']],
    [...accepted,['M','components/holistic-support-mobile.tsx']],
    [...accepted,['A','app/api/holistic-support/voice/route.js']],
    accepted.map((row,i)=>i===1?['D',row[1]]:row),
  ])assert.equal(invoke(bad).mode,'full','extra, removed, checkout, unknown or status change is FULL');
  for(const env of [{GITHUB_REF:'refs/pull/3007/merge'},
    {GITHUB_HEAD_REF:'different-voice-release'},
    {HH_PUBLIC_HEAD_SHA:'invalid'}])
    assert.equal(invoke(accepted,env).mode,'full','other ref/head never reuses the release shortcut');
  assert.equal(planPublicServicesChangedPaths(['components/holistic-support-mobile.tsx']).mode,'full');
  assert.equal(planPublicServicesChangedPaths(['app/api/payments/talismans/checkout/route.js']).mode,'full');
});

// Reviewed public release telemetry is CORE instrumentation, not checkout UX.
// An exact SHA + ADDITION is mandatory: edited/new unknown APIs remain FULL.
test('new LIVE evidence endpoint routes only audited immutable blobs to focused Node QA',()=>{
  const approved=[...EXACT_RELEASE_PROOF_BLOBS.entries()];
  assert.equal(approved.length,3);
  for(const [path,blob] of approved){
    assert.match(blob,/^[a-f0-9]{40}$/);
    assert.equal(exactReleaseProofAddition(path,'A',blob),true);
    assert.equal(exactReleaseProofAddition(path,'M',blob),false);
    assert.equal(exactReleaseProofAddition(path,'A','f'.repeat(40)),false);
  }
  assert.equal(exactReleaseProofAddition('app/api/public/new-auth/route.js','A',approved[0][1]),false);
  const safe=new Set(approved.map(x=>x[0]));
  safe.add('.github/workflows/hh-app-r1.yml');
  safe.add('.github/workflows/hh-app-browser.yml');
  const coreOwned=new Set([...approved.map(x=>x[0]),'.github/workflows/hh-app-r1.yml']);
  const plan=planPublicServicesChangedPaths([...safe],{coreOwned});
  assert.equal(plan.mode,'contracts');
  assert.equal(plan.build,false);
  assert.equal(plan.browser,false);
  assert.equal(plan.releaseProof,true);
  assert.equal(planPublicServicesChangedPaths([...safe,'app/api/public/unknown/route.js'],
    {coreOwned}).mode,'full');
});


// Preserve the full current consented Business QA plus SSR pre-hydration
// oracle while reusing two real browser engines across isolated viewports.
test('Business current UI keeps 15 real cases and pre-hydration safety in two browser engines',()=>{
  const source=readFileSync(new URL('../scripts/verify-business-quiz-mobile.mjs',import.meta.url),'utf8');
  assert.ok(source.includes('[data-direction-offers="business"]'));
  assert.ok(source.includes('javaScriptEnabled:false'));
  assert.ok(source.includes('serviceWorkers:"block"'));
  assert.ok(source.includes('data-business-website-enquiry'));
  assert.ok(source.includes('externalPosts'));
  assert.equal(source.includes('data-business-consultation-finder'),false);
  assert.ok(source.includes('waitUntil:"domcontentloaded"'));
  assert.equal(source.includes('networkidle'),false);
  assert.equal((source.match(/\.launch\(/g)||[]).length,2,'two process launches, never 16');
  assert.ok(source.includes('await browser.newContext('));
  assert.ok(source.includes('await context.close()'));
  assert.ok(source.includes('browsers.get(webkit)'));
  assert.ok(source.includes('browsers.get(chromium)'));
  assert.ok(source.includes('for (const width of [320,375,390,430])'));
  assert.ok(source.includes('for (const locale of ["en","ru","es"])'));
  assert.ok(source.includes('await Promise.all([...browsers.values()]'));
  assert.ok(workflow('hh-public-services-production.yml')
    .includes('node scripts/verify-business-quiz-mobile.mjs'));
});

test('private practitioner meditation is publicly smoke-tested without unrelated checkout matrices',()=>{
  const owned=PRIVATE_PRACTITIONER_MEDIA_OWNERS;
  assert.equal(owned.length,30);
  assert.equal(new Set(owned).size,owned.length);
  const additions=new Set(PRIVATE_PRACTITIONER_MEDIA_REVIEWED_ADDITIONS);
  const rows=owned.flatMap(file=>[additions.has(file)?'A':'M',file]);
  rows.push('M','scripts/ci-public-services-plan.mjs','M','tests/ci-public-services-plan.test.mjs');
  const plan=planPrivatePractitionerMediaRows(rows);
  assert.deepEqual([plan?.mode,plan?.build,plan?.browser,plan?.cases,requiresPublicServicesHeavyPr(plan),publicPlaywrightEngines(plan)],
    ['focused',true,true,'verify-public-services-production.mjs',true,'chromium']);
  const base='a'.repeat(40),head='b'.repeat(40),z='\0';
  const run=changed=>planPublicServicesEvent({GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head},(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(changed.join(z)+z);
    throw Error('unexpected git');
  });
  assert.deepEqual([run(rows).mode,run(rows).cases],['focused','verify-public-services-production.mjs']);
  for(const unsafe of [
    rows.concat('M','app/api/payments/checkout/route.js'),
    rows.concat('A','app/api/admin/practitioners/meditations/new/route.js'),
    rows.concat('M','middleware.ts'),
    rows.concat('M','lib/practitioners/meditation-studio-service.js'),
    rows.filter((x,i)=>i%2!==1||x!=='.github/workflows/ia-v2.yml'),
    ['A','app/api/admin/practitioners/meditations/route.js'],
    ['D','components/practice-showcase.jsx'],
  ])assert.equal(run(unsafe).mode,'full','unknown, duplicated, unowned or incomplete security media changes cannot bypass full');
  // Future routine edits of an existing owned media file are still scoped.
  assert.equal(run(['M','components/practice-showcase.jsx']).cases,'verify-public-services-production.mjs');
  assert.equal(run(['M','components/consultation-choice-capture.tsx']).mode,'full');
});

test('private media declarations initialize before CLI main to avoid hidden full-suite routing',()=>{
  const src=readFileSync(new URL('../scripts/ci-public-services-plan.mjs',import.meta.url),'utf8');
  const declaration=src.indexOf('const privatePractitionerFiles = new Set(');
  const entry=src.indexOf('\nasync function main() {');
  const execute=src.lastIndexOf('main();');
  assert.ok(declaration>=0 && entry>declaration && execute>entry,
    'private media ownership constants must be initialized before direct CLI invocation');
});

test('PR #2969 exactly reviewed 120-scenario audio cannot trigger 13 unrelated public checkout journeys',()=>{
  const delta=[["M",".github/workflows/holistic-support-mandala.yml"],["M","components/mandala-free-video-studio.tsx"],["M","components/mandala-phrase-catalog.tsx"],["A","data/video-catalog/curated-audio-imports.json"],["A","data/video-catalog/goal-tree-audio-playlists-v1.json"],["A","docs/videos/AUDIO_120_SCENARIOS_LICENSED_IMPORT_20261101.md"],["A","lib/mandala/curated-audio-recommendations.mjs"],["A","lib/mandala/goal-tree-audio-playlists.mjs"],["M","lib/mandala/local-video-music.ts"],["A","scripts/import-reviewed-audio.mjs"],["A","tests/curated-audio-selection.test.mjs"],["A","tests/goal-tree-audio-playlists.test.mjs"],["A","tests/import-reviewed-audio.test.mjs"],["M","tests/mandala-smart-audio.test.mjs"],["M","tests/mandala-video-phrase-catalog.test.mjs"],["M","scripts/ci-public-services-plan.mjs"],["M","tests/ci-public-services-plan.test.mjs"]];
  const base='a'.repeat(40),head='b'.repeat(40),nul=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',
    GITHUB_REF:'refs/pull/2969/merge',
    GITHUB_HEAD_REF:'feat/hh-goal-tree-120-audio-playlists-20261101',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const run=(rows=delta,envChange={})=>planPublicServicesEvent({...env,...envChange},(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([status,path])=>[status,path]).join(nul)+nul);
    throw Error('Unexpected git command '+args.join(' '));
  });
  const answer=run();
  assert.deepEqual([answer.mode,answer.build,answer.browser,answer.cases],
    ['contracts',false,false,'none']);
  assert.equal(requiresPublicServicesHeavyPr(answer),false);
  const mandala=workflow('holistic-support-mandala.yml');
  for(const must of [
    'tests/goal-tree-audio-playlists.test.mjs',
    'tests/import-reviewed-audio.test.mjs',
    'tests/curated-audio-selection.test.mjs',
    'node --test tests/goal-tree-audio-playlists.test.mjs',
    'node --test tests/import-reviewed-audio.test.mjs',
    'node --test tests/curated-audio-selection.test.mjs',
    'node --test tests/mandala-video-phrase-catalog.test.mjs',
    // Reviewed Mandala owner requires real impact and an independently Ready PR.
    "if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}",
    'run: node scripts/ci-heavy-impact.mjs mandala',
    "if: steps.policy.outputs.policy_only != 'true'",
    // The Mandala specialist now triggers on reviewed media paths for any PR,
    // rather than on a historical branch-name allowlist. Both the changed
    // source path and the actual 120-scenario manifest must route to it.
    "- 'components/mandala-free-video-studio.tsx'",
    "- 'data/video-catalog/goal-tree-audio-playlists-v1.json'",
  ])assert.ok(mandala.includes(must),'owning audio specialist missing '+must);
  // Workflow ownership is content-based now. An old one-PR branch name must
  // not be a substitute for the real audio contracts asserted above.
  assert.doesNotMatch(mandala,/startsWith\(github\.head_ref, 'feat\/hh-goal-tree-'\)/,
    'audio owner tests must not rely on a retired branch-specific gate');
  // Protected macOS release ownership follows exact changed source, never branch prefixes.
  assert.ok(mandala.includes("needs.webkit_preflight.outputs.media_required == 'true'"),
    'macOS job must require tested-base real media impact');
  assert.ok(mandala.includes('git show "$tested_base:lib/ci/merge-check-light.mjs"'),
    'trusted production classifier must decide whether WebKit runs');
  assert.equal(requiresRealMediaWebKit(delta.map(([status,filename])=>({status,filename}))),true,
    'real 120-scenario audio source changes must run macOS WebKit');
  assert.equal(requiresRealMediaWebKit([{status:'M',filename:'tests/goal-tree-audio-playlists.test.mjs'}]),false,
    'Node contract-only edits do not spend on macOS browser');
  for(const path of [
    'app/api/payments/checkout/route.js','app/api/service-enquiries/route.js',
    'middleware.ts','components/commerce/service-cart.tsx',
    'components/mandala-unknown-video-ai.tsx',
    'data/video-catalog/unreviewed-remote-music.json',
  ])assert.equal(run([...delta,['A',path]]).mode,'full',path);
  assert.equal(run(delta.slice(1)).mode,'full','partial set is never trusted');
  assert.equal(run([...delta.slice(0,-1),['D','tests/mandala-video-phrase-catalog.test.mjs']]).mode,
    'full','deleted or duplicated phrase test cannot be treated as reviewed');
  assert.equal(run([...delta.slice(0,-1),['M','tests/mandala-video-phrase-catalog-renamed.test.mjs']]).mode,
    'full','unexpected phrase test path cannot bypass real Public Services');
  assert.equal(run([...delta.slice(0,-1),['A','tests/ci-public-services-plan.test.mjs']]).mode,
    'full','changed source test status does not qualify');
  assert.equal(run(delta,{GITHUB_REF:'refs/pull/9999/merge'}).mode,'full');
  assert.equal(run(delta,{GITHUB_HEAD_REF:'feat/other-audio-pr'}).mode,'full');
  assert.equal(run([...delta.slice(0,-1),['D','tests/ci-public-services-plan.test.mjs']]).mode,'full',
    'deleted protection test never qualifies');
});

test('Public Services checkout uses the exact event merge and authenticated GitHub ancestry proof',()=>{
  const yaml=workflow('hh-public-services-production.yml');
  for(const critical of [
    'ref: ${{ github.sha }}',
    'EXPECTED_MERGE_SHA: ${{ github.sha }}',
    'git rev-parse HEAD',
    'git cat-file -p HEAD',
    'mapfile -t tested_parents',
    '"\${#tested_parents[@]}" -eq 2',
    'tested_base="\${tested_parents[0]}"',
    'tested_head="\${tested_parents[1]}"',
    'GH_TOKEN: ${{ github.token }}',
    'https://api.github.com/repos/${GITHUB_REPOSITORY}/compare/${EVENT_BASE_SHA}...${tested_base}',
    'Authorization: Bearer ${GH_TOKEN}',
    '[[ "$relation" == "ahead" || "$relation" == "identical" ]] || {',
  ])assert.ok(yaml.includes(critical),'missing fail-closed exact event verification '+critical);
  assert.ok(yaml.includes('mapfile -t tested_parents'),
    'the final proof must read raw parent SHAs even after bounded recovery');
  assert.ok(yaml.includes('PR_HEAD_SHA'),'event PR head must remain exact');
});

test('Playwright Public Services container trusts only the GitHub checkout path before exact merge verification',()=>{
 const yaml=workflow('hh-public-services-production.yml');
 const setup=yaml.indexOf('name: Trust checked-out workspace inside Public Services container');
 const ancestry=yaml.indexOf('name: Verify bounded Public Services PR ancestry');
 assert.ok(setup>0 && ancestry>setup,'container safe.directory setup precedes fail-closed ancestry');
 for(const required of [
   'git config --global --add safe.directory "$GITHUB_WORKSPACE"',
   '[[ "$(git rev-parse --show-toplevel)" == "$GITHUB_WORKSPACE" ]]',
   '[[ "$(git rev-parse HEAD)" == "$EXPECTED_MERGE_SHA" ]]',
   'mapfile -t tested_parents',
 ])assert.ok(yaml.includes(required),'missing exact container checkout proof: '+required);
 assert.equal(yaml.includes('git config --global --add safe.directory "*"'),false,
   'never globally whitelist untrusted directories');
})


test('modified-only public unit tests take the focused unit lane', () => {
  const base = 'a'.repeat(40), head = 'b'.repeat(40);
  const invoke = entries => planPublicServicesEvent({
    GITHUB_EVENT_NAME: 'pull_request', HH_PUBLIC_BASE_SHA: base, HH_PUBLIC_HEAD_SHA: head,
  }, (_command, args) => {
    if (args[0] === 'rev-parse') return Buffer.from(head + '\n');
    if (args[0] === 'merge-base') return Buffer.alloc(0);
    if (args[0] === 'diff') return Buffer.from(entries.flatMap(([status,file])=>[status,file]).join('\0') + '\0');
    throw Error('Unexpected git command: ' + args.join(' '));
  });
  const good = invoke([['M','tests/holistic-support-first-screen.test.mjs'],
                       ['M','tests/public-service-enquiries.test.mjs']]);
  assert.deepEqual([good.mode,good.reason,good.build,good.browser,good.cases],
    ['contracts','MODIFIED_PUBLIC_TESTS_ONLY',false,false,'none']);
  assert.equal(requiresPublicServicesHeavyPr(good),false);
  for (const unsafe of [
    [['A','tests/holistic-new.test.mjs']],
    [['D','tests/holistic-old.test.mjs']],
    [['M','tests/holistic-x.test.mjs'],['M','app/api/payments/checkout/route.js']],
    [['M','tests/holistic-x.test.mjs'],['M','scripts/verify-service-cart-browser.mjs']],
    [['M','tests/holistic-x.test.mjs'],['M','tests/ci-pr-readiness.test.mjs']],
  ]) assert.equal(invoke(unsafe).mode,'full');
  const wf=workflow('hh-public-services-production.yml');
  assert.match(wf,/Run exact modified public unit tests/);
  assert.match(wf,/node --test/);
});

test('exact #3843 iHelp photo dialogue uses real Mandala owner, never unrelated storefront',()=>{
  const expected=[
    ['M','components/mandala-video-director-chat.module.css'],
    ['M','components/mandala-video-director-chat.tsx'],
    ['A','docs/design/IHELP_DIALOGUE_VISUAL_CONTINUITY_20261107.md'],
    ['M','scripts/benchmarking/video-director-chat-live-acceptance.mjs'],
    ['M','tests/video-chat-contextual-understanding.test.mjs'],
    ['M','tests/video-director-calm-welcome.test.mjs'],
    ['M','scripts/ci-public-services-plan.mjs'],
    ['M','tests/ci-public-services-plan.test.mjs'],
  ];
  const mandala=workflow('holistic-support-mandala.yml');
  const guard=workflow('hh-pr-sweep-guard.yml');
  const pub=workflow('hh-public-services-production.yml');
  assert.equal(covers(pathsOf('holistic-support-mandala.yml'),
    'components/mandala-video-director-chat.tsx'),true);
  assert.ok(mandala.includes('node scripts/benchmarking/video-director-chat-live-acceptance.mjs'),
    'real photo-dialogue browser acceptance must remain in the Mandala specialist');
  assert.match(mandala,/node --test tests\/video-chat-understanding\.test\.mjs tests\/video-chat-tree\.test\.mjs tests\/video-chat-contextual-understanding\.test\.mjs/);
  assert.ok(pub.includes("run_case \"verify-storefront-shop-browser.mjs\""),
    'cart QA must remain required when storefront/payment sources change');
  const base='a'.repeat(40),head='b'.repeat(40),nul=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',
    GITHUB_REF:'refs/pull/3843/merge',
    GITHUB_HEAD_REF:'fix/ihelp-photo-dialogue-continuity-20261107',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const examine=(rows,extra={})=>planPublicServicesEvent({...env,...extra},(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(head+'\n');
    if(args[0]==='merge-base')return Buffer.alloc(0);
    if(args[0]==='diff')return Buffer.from(rows.flatMap(([st,p])=>[st,p]).join(nul)+nul);
    if(args[0]==='show'){
      const file=String(args[1]);
      return Buffer.from(file.includes('holistic-support-mandala.yml')?mandala:
        file.includes('hh-pr-sweep-guard.yml')?guard:pub);
    }
    throw Error('unexpected fake git command');
  });
  const result=examine(expected);
  assert.deepEqual([result.mode,result.reason,result.build,result.browser,result.cases],
    ['contracts','EXACT_PR_3843_MANDALA_PHOTO_DIALOGUE_OWNED',false,false,'none']);
  assert.equal(requiresPublicServicesHeavyPr(result),false);
  for(const delta of [
    [...expected,['M','components/commerce/personal-cart.tsx']],
    [...expected,['M','components/contact-channel-chooser.tsx']],
    [...expected,['A','app/api/payments/new-gateway/route.ts']],
    [...expected,['M','middleware.ts']],
    [...expected,['A','docs/design/UNKNOWN_NEW_DOC.md']],
    expected.slice(1),
    expected.map(([st,p],i)=>i===2?['M',p]:[st,p]),
    expected.map(([st,p],i)=>i===1?['D',p]:[st,p]),
    [...expected,expected[0]],
  ])assert.equal(examine(delta).mode,'full','unsafe/mixed iHelp changes must be FULL');
  assert.equal(examine(expected,{GITHUB_REF:'refs/pull/3844/merge'}).mode,'full');
  assert.equal(examine(expected,{GITHUB_HEAD_REF:'any-other-branch'}).mode,'full');
  assert.equal(examine(expected,{HH_PUBLIC_BASE_SHA:''}).mode,'full');
  assert.equal(planPublicServicesChangedPaths([
    'components/contact-channel-chooser.tsx']).mode,'full');
});

test('Nov 16 isolated Video Studio PRs do not allocate unrelated public-services browser matrix', () => {
  const publicPaths = pathsOf('hh-public-services-production.yml');
  const mandalaPaths = pathsOf('holistic-support-mandala.yml');
  const isolated = [
    'components/mandala-automatic-storyboard.tsx',
    'components/mandala-video-concept.tsx',
    'components/mandala-video-concept.module.css',
    'components/mandala-video-ready.tsx',
    'components/mandala-video-ready.module.css',
    'components/mandala-video-effect-journey.module.css',
    'components/mandala-therapy-studio.tsx',
  ];
  for (const file of isolated) {
    assert.equal(covers(mandalaPaths, file), true,
      'real Mandala specialist must still test ' + file);
    assert.equal(covers(publicPaths, file), false,
      'unrelated Public Services E2E must not run for ' + file);
  }
  // Actual video-focused changed-path inventories from PR #4732 and #4742.
  const videoPRs = [
    [
      'components/mandala-video-effect-journey.module.css',
      'components/mandala-video-mobile.module.css',
      'components/mandala-video-ready.module.css',
      'components/mandala-video-ready.tsx',
      'docs/design/VIDEO_READY_APPROVED_LAYOUT_20261115.md',
      'scripts/verify-affirmation-voice-browser.mjs',
      'tests/mandala-ready-approved-layout-20261115.test.mjs',
      'tests/mandala-video-ready.test.mjs',
    ],
    [
      'components/mandala-free-video-studio.tsx',
      'components/mandala-therapy-studio.tsx',
      'components/mandala-video-ready.tsx',
      'scripts/verify-affirmation-voice-browser.mjs',
      'tests/mandala-video-ready.test.mjs',
    ],
  ];
  for (const paths of videoPRs) {
    assert.equal(paths.some(file => covers(publicPaths, file)), false,
      'video-only PR must not launch unrelated Public Services browser suite');
    assert.equal(paths.some(file => covers(mandalaPaths, file)), true,
      'video-only PR must still execute Mandala required specialist');
  }
  for (const sensitive of [
    'middleware.ts',
    'components/sitewide-lead-capture.tsx',
    'app/api/payments/new-gateway/route.js',
    'scripts/verify-home-consultation-first-screen.mjs',
    'components/mandala-service-cart.tsx',
    'components/mandala-new-public-booking.tsx',
  ]) assert.equal(covers(publicPaths, sensitive), true,
    'mixed service/auth/consent/payment source still requires Public Services browser QA: ' + sensitive);
});

test('Practice SSR is owned by exact practitioner browser workflows, not the unrelated 13-case Public Services matrix',()=>{
  const pub=pathsOf('hh-public-services-production.yml');
  const visual=pathsOf('practice-visual-browser.yml');
  const owner=pathsOf('practice-visual-services.yml');
  for(const path of ['components/practice-showcase.jsx','components/practice-showcase.module.css']){
    assert.equal(covers(pub,path),false,path+' must not launch 20-minute public checkout QA');
    assert.equal(covers(visual,path),true,path+' must keep real Chromium and WebKit');
    assert.equal(covers(owner,path),true,path+' must keep practitioner editor checks');
  }
  const browser=workflow('practice-visual-browser.yml');
  assert.match(browser,/verify-practice-visual-browser\.mjs/);
  assert.match(browser,/Chromium and WebKit/);
  assert.match(browser,/320, 354, 390 and 430 pixels/);
  for(const path of ['components/consultation-choice-capture.tsx',
    'components/commerce/service-cart.tsx','app/api/service-enquiries/route.ts'])
    assert.equal(covers(pub,path),true,path+' must still have Public Services coverage');
});


test('Coach-only shared App dispatcher keeps Public Services source contracts but not unrelated full browser',()=>{
  const base='b'.repeat(40),head='a'.repeat(40),merge='c'.repeat(40),z=String.fromCharCode(0);
  const before="import {myCoachGenerativeTurn} from '@/lib/app/coaching-brain'\nconst globalAuth = true;\n    // Signed-in, stateless dialogue for the selected My Coach persona. Client\n    if (joined === 'my-coach/turn') { return json(myCoachGenerativeTurn()); }\n    // A synthetic preflight proves verified ZDR free-model access before any\nconst billingGuard = true;\n";
  const after="import {myCoachGenerativeTurn,myCoachGenerativeStreamTurn} from '@/lib/app/coaching-brain'\nconst globalAuth = true;\n    // Signed-in, stateless dialogue for the selected My Coach persona. Client\n    if (joined === 'my-coach/stream') { return new Response('stream'); }\n    if (joined === 'my-coach/turn') { return json(myCoachGenerativeTurn()); }\n    // A synthetic preflight proves verified ZDR free-model access before any\nconst billingGuard = true;\n";
  const env={GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
    GITHUB_REF:'refs/pull/9999/merge',GITHUB_SHA:merge};
  const git=(_bin,args)=>{
    if(args[0]==='rev-parse')return ({HEAD:merge,'HEAD^1':base,'HEAD^2':head})[args[1]]+'\n';
    if(args[0]==='merge-base')return '';
    if(args[0]==='diff')return 'M'+z+'app/api/app/[...path]/route.js'+z+'A'+z+'lib/coaching/gemini-voice-catalog.mjs'+z;
    if(args[0]==='show')return args[1].startsWith(base+':')?before:after;
    throw Error('unexpected git command');
  };
  assert.deepEqual(planPublicServicesEvent(env,git),{mode:'contracts',reason:'EXACT_MY_COACH_ONLY_SHARED_API',
    build:false,browser:false,metrics:false,cases:'none'});
  const unsafe=(_bin,args)=>args[0]==='show'&&args[1].startsWith('HEAD:')
    ? after.replace('const billingGuard = true;','const billingGuard = false;') : git(_bin,args);
  assert.equal(planPublicServicesEvent(env,unsafe).mode,'full',
    'changed shared billing or auth source cannot bypass Public Services browser');
  const notPure=(_bin,args)=>args[0]==='diff'
    ? 'M'+z+'app/api/app/[...path]/route.js'+z+'M'+z+'app/api/payments/route.js'+z : git(_bin,args);
  assert.equal(planPublicServicesEvent(env,notPure).mode,'full','mixed payments always require real browser acceptance');
});

test('authenticated immutable merge proof avoids shallow-history fallback, never accepts a mismatched tuple', () => {
  const base='a'.repeat(40), head='b'.repeat(40), first='c'.repeat(40), merge='d'.repeat(40), z=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_SHA:merge,
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
    HH_PUBLIC_VERIFIED_EVENT_BASE:base,HH_PUBLIC_VERIFIED_TESTED_BASE:first,
    HH_PUBLIC_VERIFIED_HEAD:head,HH_PUBLIC_VERIFIED_MERGE:merge};
  const git=(_cmd,args)=>{
    if(args[0]==='rev-parse')return Buffer.from(({HEAD:merge,'HEAD^1':first,'HEAD^2':head})[args[1]]+'\n');
    if(args[0]==='merge-base')throw Error('old event base is outside depth 2');
    if(args[0]==='diff'){
      assert.equal(args[4],first);
      return Buffer.from('M'+z+'scripts/verify-academy-messenger-order.mjs'+z);
    }
    throw Error('unavailable BASE owner '+args[0]);
  };
  const plan=planPublicServicesEvent(env,git);
  assert.equal(plan.mode,'focused');
  assert.equal(plan.cases,'verify-academy-messenger-order.mjs');
  assert.equal(publicPlaywrightEngines(plan),'chromium webkit');
  assert.equal(requiresPublicServicesHeavyPr(plan),true);
  for(const key of ['GITHUB_SHA','HH_PUBLIC_VERIFIED_EVENT_BASE','HH_PUBLIC_VERIFIED_TESTED_BASE',
    'HH_PUBLIC_VERIFIED_HEAD','HH_PUBLIC_VERIFIED_MERGE']){
    const bad=planPublicServicesEvent({...env,[key]:'e'.repeat(40)},git);
    assert.equal(bad.mode,'full',key);
    assert.equal(bad.reason,'MISMATCHED_VERIFIED_ANCESTRY');
  }
  assert.equal(planPublicServicesEvent({...env,HH_PUBLIC_VERIFIED_HEAD:''},git).mode,'full');
  const without=Object.fromEntries(Object.entries(env).filter(([key])=>!key.startsWith('HH_PUBLIC_VERIFIED_')));
  assert.equal(planPublicServicesEvent(without,git).mode,'full');
  assert.equal(planPublicServicesEvent({...env,GITHUB_EVENT_NAME:'workflow_dispatch'},git).cases,'all');
  const yaml=workflow('hh-public-services-production.yml');
  assert.ok(yaml.includes('id: ancestry'));
  for(const field of ['event_base','tested_base','head','merge'])assert.ok(yaml.includes('steps.ancestry.outputs.'+field));
});

test('BASE-owned existing isolated Services UI gets its own browser cases; shared/unknown changes stay full',()=>{
  const trigger=parsePrTrigger(workflow('hh-public-services-production.yml'));
  const services=['components/services-assist-mobile.tsx','components/services-assist-quiz.tsx',
    'components/services-conversion-hero.tsx','components/services-unified-catalog.module.css'];
  const alchemy='components/alchemy-soul-landing.tsx',topics='components/holistic-support-topic-filter.tsx';
  for(const file of services){
    assert.deepEqual(verifiedCriticalPublicCases(file,trigger),
      ['verify-public-services-production.mjs','verify-service-cart-browser.mjs']);
  }
  assert.deepEqual(verifiedCriticalPublicCases(alchemy,trigger),
    ['verify-alchemy-one-screen.mjs','verify-public-services-production.mjs']);
  assert.deepEqual(verifiedCriticalPublicCases(topics,trigger),
    ['verify-holistic-topics-browser.mjs','verify-holistic-support-recommendations-mobile.mjs','verify-public-services-production.mjs']);
  const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
  const simulate=rows=>planPublicServicesEvent({GITHUB_EVENT_NAME:'pull_request',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head},(_cmd,args)=>{
      if(args[0]==='rev-parse')return Buffer.from(head+'\n');
      if(args[0]==='merge-base')return Buffer.alloc(0);
      if(args[0]==='show')return Buffer.from(workflow('hh-public-services-production.yml'));
      if(args[0]==='diff')return Buffer.from(rows.flat().join(z)+z);
      throw Error('Unexpected command');
    });
  for(const file of [...services,alchemy,topics]){
    const plan=simulate([['M',file]]);
    assert.equal(plan.reason,'PROTECTED_PUBLIC_OWNER_CASES',file);
    assert.equal(plan.mode,'focused');
    assert.equal(requiresPublicServicesHeavyPr(plan),true);
    assert.equal(simulate([['A',file]]).mode,'full');
    assert.equal(simulate([['D',file]]).mode,'full');
    assert.equal(simulate([['M',file],['M','middleware.ts']]).mode,'full');
    assert.equal(simulate([['M',file],['M','app/api/payments/unknown/route.js']]).mode,'full');
  }
  for(const file of ['components/services-brand-new.tsx','components/services-personal-consultation-mobile.tsx',
    'app/api/public/unknown/route.js','lib/commerce/shared.js']){
    assert.equal(verifiedCriticalPublicCases(file,trigger),null,file);
  }
});

test('Public Services, practitioner editor and Home delegate only duplicate PR lint to required Core',()=>{
  const core=workflow('hh-pr-core-release.yml');
  assert.ok(core.includes('npx --no-install eslint "${files[@]}"'));
  const pub=workflow('hh-public-services-production.yml');
  assert.equal((pub.match(/then npx --no-install eslint /g)||[]).length,2);
  assert.ok(pub.includes('"$GITHUB_BASE_REF" != codex/public-book-library'));
  assert.ok(pub.includes('node --test tests/contact-channel-chooser.test.mjs'));
  const practice=workflow('practice-visual-services.yml');
  assert.ok(practice.includes("name: Lint all changed components\n        if: ${{ github.event_name != 'pull_request' || github.event.pull_request.base.ref != 'codex/public-book-library' }}"));
  const home=workflow('hh-home-conversation.yml');
  assert.ok(home.includes('if [[ "$GITHUB_EVENT_NAME" != pull_request || "$GITHUB_BASE_REF" != codex/public-book-library ]]; then'));
  assert.ok(home.includes('HH_TEST_BROWSER=webkit node tests/home-conversation-browser.mjs'));
});

test('snapshot and Services CI-only maintenance retains source contracts and fails closed on runtime changes',()=>{
  const paths=['.github/workflows/hh-public-performance-audit.yml','scripts/ci-public-services-plan.mjs',
    'scripts/ci-site-video-scope.mjs','tests/ci-public-services-plan.test.mjs',
    'tests/ci-site-video-scope.test.mjs','tests/ci-workflow-globs.test.mjs'];
  const plan=planPublicServicesChangedPaths(paths);
  assert.equal(plan.mode,'contracts');
  assert.equal(plan.browser,false);
  assert.equal(planPublicServicesChangedPaths([...paths,'middleware.ts']).mode,'full');
});

test('CI-only Public Services plus Home/Practice lint policy does not build the storefront',()=>{
  const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
  const paths=['.github/workflows/hh-public-services-production.yml',
    '.github/workflows/hh-home-conversation.yml','.github/workflows/practice-visual-services.yml',
    'scripts/ci-public-services-plan.mjs','tests/ci-public-services-plan.test.mjs',
    'tests/ci-pr-selective-workflows.test.mjs'];
  const simulate=rows=>planPublicServicesEvent({GITHUB_EVENT_NAME:'pull_request',
    HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head},(_cmd,args)=>{
      if(args[0]==='rev-parse')return Buffer.from(head+'\n');
      if(args[0]==='merge-base')return Buffer.alloc(0);
      if(args[0]==='show')return Buffer.from(workflow(args[1].split('/').at(-1)));
      if(args[0]==='diff')return Buffer.from(rows.flat().join(z)+z);
      throw Error('Unexpected git request');
    });
  const rows=paths.map(path=>['M',path]);
  const plan=simulate(rows);
  assert.deepEqual([plan.mode,plan.reason,plan.build,plan.browser,plan.metrics,plan.cases],
    ['contracts','INDEPENDENT_OWNER_OR_CORE',false,false,false,'none']);
  assert.equal(requiresPublicServicesHeavyPr(plan),false);
  for(const path of ['middleware.ts','app/api/payments/unknown/route.js',
    'components/holistic-support-mobile.tsx','.github/workflows/unknown-new.yml']){
    assert.equal(simulate([...rows,['M',path]]).mode,'full',path);
  }
  for(const path of paths.slice(1,3)){
    assert.equal(simulate([['A',path]]).mode,'full',path+' added');
    assert.equal(simulate([['D',path]]).mode,'full',path+' deleted');
  }
  assert.equal(planPublicServicesEvent({GITHUB_EVENT_NAME:'workflow_dispatch'}).cases,'all');
});


test('Public Services parallel acceptance preserves both shards and manual full coverage', () => {
  const src = readFileSync(new URL('../scripts/verify-public-services-production.mjs', import.meta.url), 'utf8');
  const yaml = workflow('hh-public-services-production.yml');
  assert.ok(yaml.includes('HH_PUBLIC_SERVICES_PARALLEL:'));
  assert.ok(src.includes('["0", "1"].map'));
  assert.ok(src.includes('results.every(Boolean)'));
  assert.ok(src.includes('code === 0 && signal === null'));
  assert.ok(src.includes('"/shard-" + shard'));
  assert.equal((src.match(/for\s*\(const locale of localesFor\(/g) || []).length, 8);
  assert.equal((src.match(/if \(includesShard\("[01]"\)\)/g) || []).length, 2);
  const partition = (locales, offset, shard) => shard === 'all' ? locales : locales.filter((_, index) => (index + offset) % 2 === Number(shard));
  for (const locales of [['en','ru'],['en','ru','es'],['ru','en','es']]) {
    for (const offset of [0,1]) {
      assert.deepEqual(partition(locales, offset, 'all'), locales);
      const combined = [...partition(locales, offset, '0'), ...partition(locales, offset, '1')];
      assert.equal(new Set(combined).size, locales.length);
      assert.deepEqual(combined.sort(), [...locales].sort());
    }
  }
});


test('Public Services uses protected composed ownership only for the exact verified merge', async () => {
  const base='a'.repeat(40),head='b'.repeat(40),merge='c'.repeat(40);
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_BASE_REF:'codex/public-book-library',
    GITHUB_SHA:merge,HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
    HH_PUBLIC_VERIFIED_EVENT_BASE:base,HH_PUBLIC_VERIFIED_TESTED_BASE:base,
    HH_PUBLIC_VERIFIED_HEAD:head,HH_PUBLIC_VERIFIED_MERGE:merge};
  const plan={mode:'full',reason:'ADDED_REMOVED_OR_UNSAFE_DIFF_STATUS',
    build:true,browser:true,metrics:true,cases:'all'};
  let loaded=0;
  const dispatcher='app/api/app/[...path]/route.js';
  const publicOwner='.github/workflows/hh-public-services-production.yml';
  const ownerSource=workflow('hh-public-services-production.yml');
  const sources=new Map([[publicOwner,ownerSource]]);
  const pkg=readFileSync(new URL('../package.json',import.meta.url),'utf8');
  const mockGit=(_bin,args)=>{
    if(args[0]==='rev-parse')return ({HEAD:merge,'HEAD^1':base,'HEAD^2':head})[args[1]];
    if(args[0]==='diff'&&args[1]==='--quiet')return '';
    if(args[0]==='show')return args[1];
    throw Error('unexpected git request');
  };
  const fakePolicy={
    worktreeSources:()=>({base:sources,current:sources,basePackage:pkg,currentPackage:pkg}),
    checkoutChangedRows:()=>[{status:'M',filename:dispatcher}],
    loadTrustedTypescript:()=>({trusted:true}),
    independentDispatcherAdvisories:(files,rows,expected,readSource,parser)=>{
      assert.equal(files.testedMergeSha,merge);
      assert.equal(rows[0].filename,dispatcher);
      assert.equal(readSource('base',dispatcher),base+':'+dispatcher);
      assert.equal(readSource('merge',dispatcher),merge+':'+dispatcher);
      assert.ok(parser.trusted);
      return new Set([publicOwner]);
    },
  };
  const deps={git:mockGit,loadPolicy:async()=>{loaded++;return fakePolicy}};
  const refined=await refinePublicServicesPlan(plan,env,deps);
  assert.deepEqual(refined,{mode:'contracts',reason:'PROTECTED_COMPOSED_COACH_OWNERS',
    build:false,browser:false,metrics:false,cases:'none'});
  assert.equal(requiresPublicServicesHeavyPr(refined),false);
  assert.equal(loaded,1);
  for(const bad of [
    {...env,GITHUB_EVENT_NAME:'workflow_dispatch'},
    {...env,GITHUB_BASE_REF:'main'},
    {...env,HH_PUBLIC_VERIFIED_HEAD:''},
    {...env,GITHUB_SHA:head},
  ])assert.strictEqual(await refinePublicServicesPlan(plan,bad,deps),plan);
  assert.equal(loaded,1);
  const changedPolicy={...deps,git:(bin,args)=>{
    if(args[0]==='diff')throw Error('policy changed');
    return mockGit(bin,args);
  }};
  assert.strictEqual(await refinePublicServicesPlan(plan,env,changedPolicy),plan);
  assert.equal(loaded,1);
  for(const overrides of [
    {independentDispatcherAdvisories:()=>new Set()},
    {loadTrustedTypescript:()=>null},
    {checkoutChangedRows:()=>[{status:'M',filename:'app/api/payments/route.js'}]},
  ])assert.strictEqual(await refinePublicServicesPlan(plan,env,
    {...deps,loadPolicy:async()=>({...fakePolicy,...overrides})}),plan);
  assert.strictEqual(await refinePublicServicesPlan(plan,env,
    {...deps,loadPolicy:async()=>{throw Error('old base policy')}}),plan);
});


test('independent Public Services routing never installs unrelated app dependencies or browser caches',()=>{
  const eligible={mode:'contracts',reason:'PROTECTED_COMPOSED_COACH_OWNERS',
    build:false,browser:false,metrics:false,cases:'none'};
  for(const reason of ['INDEPENDENT_OWNER_OR_CORE','PROTECTED_COMPOSED_COACH_OWNERS','EXACT_MY_COACH_ONLY_SHARED_API'])
    assert.equal(publicServicesDependencyFree({...eligible,reason}),true);
  for(const changes of [
    {mode:'full'}, {mode:'focused'}, {build:true}, {browser:true}, {metrics:true},
    {cases:'verify-service-cart-browser.mjs'}, {reason:'MODIFIED_PUBLIC_TESTS_ONLY'},
    {reason:'EXISTING_NODE_SOURCE_TESTS_ONLY'}, {reason:'MANUAL_OR_NON_PR_EVENT'},
    {reason:'ADDED_REMOVED_OR_UNSAFE_DIFF_STATUS'}, {reason:'UNKNOWN'},
  ])assert.equal(publicServicesDependencyFree({...eligible,...changes}),false);
  const yaml=workflow('hh-public-services-production.yml');
  assert.ok(!yaml.includes('cache: npm'),'do not restore the package cache before routing');
  for(const name of [
    'Resolve npm cache only for dependent Public Services checks',
    'Restore npm package cache only when application dependencies are needed',
    'Load original checksum-verified FFmpeg for npm ci',
    'Install SHA-verified FFmpeg into package after npm ci',
    'Holistic Support first screen, private handoff and Coaching Lounge contracts',
    'Energy Love Business inline focus regression',
    'Canonical Homeopathy / Alchemy service routing regression',
  ]){
    const step=yaml.split('      - name: '+name+'\n')[1]?.split('\n      - ')[0];
    assert.ok(step?.includes("steps.scope.outputs.dependency_free != 'true'"),name);
  }
  assert.match(yaml,/run: npm ci --include=dev --no-audit --no-fund\n        if: .*dependency_free/);
  const smoke=yaml.split('      - name: Fast public consent, service and Reiki contract tests\n')[1]?.split('\n      - ')[0];
  assert.ok(smoke?.includes('tests/public-service-enquiries.test.mjs'));
  assert.ok(!smoke?.includes("steps.scope.outputs.dependency_free != 'true'"),
    'protected composed owner routes still execute dependency-free consent/booking tests');
  assert.match(yaml,/steps.scope.outputs.pr_heavy == 'true'/);
});


test('reviewed Node-only public test edits need no application install but still execute exact tests',()=>{
  const paths=[
    'tests/holistic-support-topics.test.mjs','tests/remote-energy-support-mobile-compact.test.mjs',
    'tests/alchemy-soul-mobile-landing.test.mjs','tests/alchemy-soul-spanish-parity.test.mjs',
  ];
  const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
  const env={GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head};
  const source=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
  const run=(files,readSource=source)=>planPublicServicesEvent(env,(_bin,args)=>{
    if(args[0]==='rev-parse')return head;
    if(args[0]==='merge-base')return '';
    if(args[0]==='diff')return files.flatMap(path=>['M',path]).join(z)+z;
    if(args[0]==='show'&&args[1].startsWith('HEAD:'))return readSource(args[1].slice(5));
    throw Error('unavailable source');
  });
  for(const path of paths)assert.equal(isDependencyFreePublicTest(path,source(path)),true,path);
  const fast=run(paths);
  assert.equal(fast.reason,'MODIFIED_PUBLIC_TESTS_ONLY');
  assert.equal(publicServicesDependencyFree(fast),true);
  for(const append of ["\nimport ts from 'typescript';","\nimport '../lib/unknown.mjs';",
    "\nawait import('unknown');","\nconst dependency = require('unknown');"]){
    assert.equal(publicServicesDependencyFree(run(paths,path=>source(path)+append)),false);
  }
  assert.equal(publicServicesDependencyFree(run([...paths,'tests/direction-extras.test.mjs'])),false);
  assert.equal(publicServicesDependencyFree(run(paths,()=>{throw Error('missing');})),false);
  const yaml=workflow('hh-public-services-production.yml');
  assert.match(yaml,/Run exact modified public unit tests \(no unrelated browser matrix\)/);
  assert.match(yaml,/node --test "\$\{files\[@\]\}"/);
  assert.ok(!yaml.includes('uses: actions/cache@v4'),'read-only restore, no shared cache writes');
  assert.ok(yaml.includes('compression-level: 0'));
});

// WebKit can defer offscreen loading=lazy artwork even when decode() is called.
test('Home real photo acceptance scrolls into view before checking natural dimensions and decode',()=>{
 const source=readFileSync(new URL('../scripts/verify-home-consultation-first-screen.mjs',import.meta.url),'utf8');
 // The old Samir homepage is being replaced by My Coach in #5845. A future
 // explicit route migration may remove this complete old-photo contract,
 // but while the legacy check exists it must not silently swallow failures.
 if(!source.includes('data-home-dialogue-entry'))return;
 const start=source.indexOf("const photos=root.locator('img')");
 const end=source.indexOf('name+": real photo assets loaded',start);
 assert.ok(start>=0&&end>start,'legacy page must still check every real photo');
 const block=source.slice(start,end);
 assert.ok(block.indexOf('scrollIntoViewIfNeeded')<block.indexOf('img.complete&&img.naturalWidth>0'));
 assert.ok(block.indexOf('img.complete&&img.naturalWidth>0')<block.indexOf('await img.decode()'));
 assert.match(block,/photoCount>0/);
 assert.match(block,/graphics\.length,photoCount/);
 assert.match(block,/img\.width>0&&img\.height>0/);
 assert.match(block,/throw new Error\(name\+"\: actual photo failed to load\/decode/);
 assert.doesNotMatch(block,/catch\s*\{\s*\}|loading\s*=/);
});

test('exact dock permutation keeps the three real Public Services cases and independent Library browser',()=>{
  const paths=["lib/unified-mobile-dock.mjs","scripts/verify-holistic-master-browser.mjs","scripts/verify-home-consultation-first-screen.mjs","scripts/verify-unified-six-dock-browser.mjs","tests/unified-six-dock.test.mjs"];
  const old=['mytube','business','services','ai','coach','practice','profile'];
  const next=['mytube','coach','practice','ai','business','services','profile'];
  const labels={
    en:['MyTube','Business','Support','AI/Chat','My Coach','Academy','Profile'],
    ru:['MyTube','Бизнес','Поддержка','ИИ/Чат','Мой коуч','Академия','Профиль'],
    es:['MyTube','Negocios','Apoyo','IA/Chat','Mi coach','Academia','Perfil'],
  };
  const routes={mytube:'mytube',business:'business',services:'services',ai:'app/messages?section=ai',
    coach:'my-coach',practice:'shamanica',profile:'my-page'};
  const fixture=(order,changed)=>new Map([
    [paths[0],'export const UNIFIED_DOCK_IDS=Object.freeze('+JSON.stringify(order)+');\nexport function route(){return "/business";}\n'],
    [paths[1],'    assert.deepEqual(dockIds,'+JSON.stringify(order)+',\n      label+": one original seven-destination navigation");\n'+
      (changed?'    // The approved third dock item is Academy (existing Shamanica route), not retired Study.':"    // Production's approved sixth dock item is Shamanica, not retired Study.")+'\n    assert.equal(actualHref,expectedHref);\n'],
    [paths[2],'       '+JSON.stringify(order)+',name+": seven dock targets");\n     assert.equal(errors.length,0);\n'],
    [paths[3],'const ids='+JSON.stringify(order)+';\nconst labels={\n'+Object.keys(labels).map(locale=>
      '  '+locale+':'+JSON.stringify(order.map(id=>labels[locale][old.indexOf(id)]))+',').join('\n')+'\n};\nassert.equal(visible,true);\n'],
    [paths[4],' assert.deepEqual(UNIFIED_DOCK_IDS,'+JSON.stringify(order)+');\n'+
      '  assert.deepEqual(UNIFIED_DOCK_IDS.map(id=>unifiedMobileDockHref(locale,id)),[\n'+
      order.map(id=>'   "/"+locale+"/'+routes[id]+'"').join(',\n')+'\n  ]);\n assert.equal(privateRoute,null);\n'],
  ]);
  const before=fixture(old,false),after=fixture(next,true);
  const rows=paths.flatMap(p=>['M',p]);
  const reader=(side,path)=>(side==='base'?before:after).get(path);
  assert.equal(verifiedDockOrderOnly(rows,reader),true);
  assert.equal(verifiedDockOrderOnly(rows,(side,path)=>before.get(path)),false);
  for(const bad of [
    [...rows,'M','app/api/payments/checkout/route.js'],
    ['A',...rows.slice(1)],['D',...rows.slice(1)],
    rows.slice(0,-2),[...rows.slice(0,-2),'M',paths[0]],
  ])assert.equal(verifiedDockOrderOnly(bad,reader),false);
  for(const [path,edit] of [
    [paths[0],s=>s.replace('return "/business"','return "/admin"')],
    [paths[0],s=>s.replace('"mytube","coach"','"other","coach"')],
    [paths[1],s=>s.replace('assert.equal(actualHref,expectedHref);','')],
    [paths[2],s=>s.replace('assert.equal(errors.length,0)','assert.equal(errors.length,1)')],
    [paths[3],s=>s.replace('"My Coach","Academy"','"Different","Academy"')],
    [paths[4],s=>s.replace('"/"+locale+"/shamanica"','"/"+locale+"/practice"')],
  ]){
    const bad=new Map(after);bad.set(path,edit(bad.get(path)));
    assert.notEqual(bad.get(path),after.get(path),path+' test must mutate');
    assert.equal(verifiedDockOrderOnly(rows,(side,p)=>(side==='base'?before:bad).get(p)),false,path);
  }
  const base='a'.repeat(40),head='b'.repeat(40),merge='c'.repeat(40);
  const event={GITHUB_EVENT_NAME:'pull_request',GITHUB_BASE_REF:'codex/public-book-library',
    GITHUB_SHA:merge,HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
    HH_PUBLIC_VERIFIED_EVENT_BASE:base,HH_PUBLIC_VERIFIED_TESTED_BASE:base,
    HH_PUBLIC_VERIFIED_HEAD:head,HH_PUBLIC_VERIFIED_MERGE:merge};
  const library=workflow('library-public-feed.yml'),services=workflow('hh-public-services-production.yml');
  const simulate=(eventOverride={},changed=rows,breakOwner=false,brokenAfter=after)=>
    planPublicServicesEvent({...event,...eventOverride},(_cmd,args)=>{
      if(args[0]==='rev-parse')return ({HEAD:merge,'HEAD^1':base,'HEAD^2':head})[args[1]]+'\n';
      if(args[0]==='diff')return changed.join('\0')+'\0';
      if(args[0]==='merge-base')return '';
      if(args[0]==='show'){
        const i=args[1].indexOf(':'),sha=args[1].slice(0,i),path=args[1].slice(i+1);
        if(path==='.github/workflows/library-public-feed.yml')
          return library+(breakOwner&&sha===merge?'\n# changed owner\n':'');
        if(path==='.github/workflows/hh-public-services-production.yml')return services;
        const s=(sha===base?before:brokenAfter).get(path);
        if(s!==undefined)return s;
      }
      throw Error('unavailable source '+args.join(' '));
    });
  const p=simulate();
  assert.equal(p.reason,'PROTECTED_DOCK_ORDER_ONLY');
  assert.deepEqual(p.cases.split(','),[
    'verify-public-services-production.mjs','verify-holistic-master-browser.mjs',
    'verify-home-consultation-first-screen.mjs']);
  assert.equal(p.build,true);assert.equal(p.browser,true);
  assert.equal(requiresPublicServicesHeavyPr(p),true);
  assert.equal(publicPlaywrightEngines(p),'chromium webkit');
  assert.equal(simulate({HH_PUBLIC_VERIFIED_MERGE:undefined}).mode,'full');
  assert.equal(simulate({GITHUB_BASE_REF:'main'}).mode,'full');
  assert.equal(simulate({},rows,true).mode,'full');
  assert.equal(simulate({},[...rows,'M','middleware.ts']).mode,'full');
  assert.equal(simulate({GITHUB_EVENT_NAME:'workflow_dispatch'}).mode,'full');
});


test('new standalone Node-only public contracts run exact tests instead of a full browser build',()=>{
  const path='tests/holistic-new-regression.test.mjs';
  const src="import test from 'node:test';\nimport assert from 'node:assert/strict';\ntest('regression',()=>assert.equal(1,1));\n";
  const tree='100644 blob '+'c'.repeat(40)+'\t'+path+'\n';
  const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
  assert.equal(verifiedAddedPublicUnitTest(path,src,tree),true);
  const run=(rows,source=src,entry=tree)=>planPublicServicesEvent({
    GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
  },(_bin,args)=>{
    if(args[0]==='rev-parse')return head;
    if(args[0]==='merge-base')return '';
    if(args[0]==='diff')return rows.flat().join(z)+z;
    if(args[0]==='show'&&args[1]==='HEAD:'+path)return source;
    if(args[0]==='ls-tree')return entry;
    throw Error('missing evidence');
  });
  const good=run([['A',path]]);
  assert.deepEqual([good.mode,good.reason,good.build,good.browser,good.cases],
    ['contracts','MODIFIED_PUBLIC_TESTS_ONLY',false,false,'none']);
  assert.equal(publicServicesDependencyFree(good),true);
  for(const source of [src+"import ts from 'typescript';",src+"await import('unknown');",
    "import assert from 'node:assert/strict';", ""]) {
    assert.equal(run([['A',path]],source).mode,'full');
  }
  for(const entry of [tree.replace('100644','120000'),tree.replace(path,'tests/other.test.mjs'),''])
    assert.equal(run([['A',path]],src,entry).mode,'full');
  for(const rows of [
    [['A',path],['M','app/api/payments/checkout/route.js']],
    [['A',path],['M','components/sitewide-lead-capture.tsx']],
    [['A',path],['M','package.json']],
    [['D',path]],[['T',path]],[['R100',path]],[['A',path],['A',path]],
  ]) assert.equal(run(rows).mode,'full');
  const wf=workflow('hh-public-services-production.yml');
  assert.ok(wf.includes('git diff --no-renames --name-status -z HEAD^1 HEAD > "$rows"'));
  assert.ok(wf.includes('"$status" == M || "$status" == A'));
  assert.ok(wf.includes('[[ -f "$file" && ! -L "$file" ]]'));
  assert.ok(wf.includes('node --test "${files[@]}"'));
});


test('new public unit contracts using existing lib or pinned TypeScript run exact npm tests, never a duplicate browser build',()=>{
  const base='a'.repeat(40),head='b'.repeat(40),z=String.fromCharCode(0);
  const path='tests/holistic-new-dependency.test.mjs',lib='lib/holistic-support/recommendation-engine.js';
  const tree='100644 blob '+'c'.repeat(40)+'\t'+path+'\n';
  const moduleTree='100644 blob '+'d'.repeat(40)+'\t'+lib+'\n';
  const pkg=JSON.stringify({devDependencies:{typescript:'^5.8.3'}});
  const lock=JSON.stringify({packages:{'':{devDependencies:{typescript:'^5.8.3'}},
    'node_modules/typescript':{version:'5.8.3',integrity:'sha512-YWJj'}}});
  const header="import test from 'node:test';\nimport assert from 'node:assert/strict';\n";
  const body="test('unit',()=>assert.equal(1,1));\n";
  const ts=header+"import { runInNewContext } from 'node:vm';\nimport compiler from 'typescript';\n"+body;
  const local=header+"import {\n  recommendSupportByLowestScores,\n} from '../"+lib+"';\n"+body;
  const readBase=(kind,file)=>kind==='tree'&&file===lib?moduleTree:
    kind==='source'&&file==='package.json'?pkg:
    kind==='source'&&file==='package-lock.json'?lock:'';
  for(const src of [ts,local]){
    assert.equal(verifiedAddedPublicDependencyTest(path,src,tree,readBase),true);
    assert.equal(verifiedAddedPublicUnitTest(path,src,tree),false);
  }
  const run=(source,rows=[['A',path]],reader=readBase)=>planPublicServicesEvent({
    GITHUB_EVENT_NAME:'pull_request',HH_PUBLIC_BASE_SHA:base,HH_PUBLIC_HEAD_SHA:head,
  },(_bin,args)=>{
    if(args[0]==='rev-parse')return head;
    if(args[0]==='merge-base')return '';
    if(args[0]==='diff')return rows.flat().join(z)+z;
    if(args[0]==='show'&&args[1]==='HEAD:'+path)return source;
    if(args[0]==='show'&&args[1].startsWith(base+':'))return reader('source',args[1].slice(base.length+1));
    if(args[0]==='ls-tree'&&args[1]==='HEAD')return tree;
    if(args[0]==='ls-tree'&&args[1]===base)return reader('tree',args[3]);
    throw Error('unavailable source proof');
  });
  for(const source of [ts,local]){
    const p=run(source);
    assert.deepEqual([p.mode,p.reason,p.build,p.browser,p.cases],
      ['contracts','MODIFIED_PUBLIC_TESTS_ONLY',false,false,'none']);
    assert.equal(publicServicesDependencyFree(p),false,'npm dependencies still installed');
    for(const mixed of ['app/api/payments/checkout/route.js','middleware.ts','package-lock.json','lib/unknown.mjs'])
      assert.equal(run(source,[['A',path],['M',mixed]]).mode,'full',mixed);
  }
  for(const source of [
    header+"import x from 'unknown-package';\n"+body,
    header+"import x from '../lib/../config.js';\n"+body,
    header+"import x from '../lib/missing.js';\n"+body,
    ts+"await import('unknown');",
    ts+"import 'unknown';",
    ts+"const x=require('unknown');",
  ])assert.equal(run(source).mode,'full',source);
  assert.equal(run(ts,[['A',path]],()=> '').mode,'full');
  assert.equal(run(local,[['A',path]],(kind,file)=>readBase(kind,file).replace('100644','120000')).mode,'full');
  assert.equal(verifiedAddedPublicDependencyTest(path,ts,tree.replace('100644','120000'),readBase),false);
  assert.equal(verifiedAddedPublicDependencyTest(path,ts,tree,(kind,file)=>file==='package-lock.json'?lock.replace('sha512-','sha1-'):readBase(kind,file)),false);
});


test('protected Temple leaf-only edits keep the real program matrix without unrelated browser suites',()=>{
  const wf=workflow('hh-public-services-production.yml');
  const harness=readFileSync(new URL('../scripts/verify-public-services-production.mjs',import.meta.url),'utf8');
  const leaves=['components/app/temple-mysteries-landing.jsx','components/app/temple-mysteries-landing.module.css','lib/app/temple-mysteries.mjs','lib/app/temple-channel-pages.mjs'];
  const tests=['tests/temple-mysteries.test.mjs','tests/temple-tradition-pages.test.mjs'];
  for(const leaf of leaves){
    const rows=['M',leaf,...tests.flatMap(path=>['M',path])];
    assert.equal(isTempleProgramDelta(rows),true);
    const p=planTempleProgramsOnly(rows,wf,harness);
    assert.deepEqual(p,{mode:'focused',reason:'PROTECTED_TEMPLE_PROGRAMS_ONLY',build:true,browser:true,metrics:false,cases:'verify-public-services-production.mjs',section:'programs'});
    assert.equal(requiresPublicServicesHeavyPr(p),true);
    assert.equal(publicServicesDependencyFree(p),false);
    for(const extra of ['components/app/profile-space-dashboard.jsx','lib/academy/tantra-reiki-stages.ts','app/api/app/auth/route.js','app/api/payments/route.js','middleware.ts','next.config.ts','package-lock.json','scripts/verify-public-services-production.mjs','scripts/ci-public-services-plan.mjs','.github/workflows/hh-public-services-production.yml']){
      assert.equal(planTempleProgramsOnly([...rows,'M',extra],wf,harness),null,extra);
    }
    for(const status of ['A','D','R100','T'])assert.equal(planTempleProgramsOnly([status,leaf],wf,harness),null,status);
    assert.equal(planTempleProgramsOnly(['M',leaf,'M',leaf],wf,harness),null);
    assert.equal(planTempleProgramsOnly(rows,wf.replace('HH_PUBLIC_SERVICES_SECTION:','UNRELATED:'),harness),null);
    assert.equal(planTempleProgramsOnly(rows,wf,harness.replace('if (section === "all") {','if (true) {')),null);
  }
  assert.equal(planTempleProgramsOnly(tests.flatMap(path=>['M',path]),wf,harness),null);
  assert.equal(planTempleProgramsOnly(['M',leaves[0]],wf.replace("      - 'components/app/temple-mysteries-landing.jsx'\n",''),harness),null);
  assert.ok(harness.indexOf('await expect(temple.locator("[data-temple-benefit]"))')<harness.indexOf('if (section === "all") {'));
  assert.ok(harness.indexOf('if (section === "all") {')<harness.indexOf('assert.deepEqual(diagnostics.pageErrors, [], "Unexpected browser page errors")'));
  assert.ok(harness.includes('for (const locale of localesFor(["en", "ru", "es"], 0))'));
  assert.ok(harness.includes('for (const width of [320, 390, 430, 1188])'));
  assert.ok(wf.includes('run: node --test tests/temple-mysteries.test.mjs tests/temple-tradition-pages.test.mjs'));
  assert.equal((harness.match(/await page\.goto\(origin \+ "\/" \+ locale \+ "\/services\?assist=quiz"/g)||[]).length,2);
});

test('optional Public Services cache write never consumes the completed acceptance tail (#6411)',()=>{
 const s=100000;
 const budget=(seconds,size)=>publicServicesCacheSaveBudget(s,s+seconds,size);
 assert.equal(budget(60,1024),true);
 assert.equal(budget(15*60,128*1024),true);
 assert.equal(budget(15*60+1,1),false);
 assert.equal(budget(60,128*1024+1),false);
 assert.equal(budget(22*60,501750),false);
 assert.equal(budget(60,501750),false);
 for(const v of [0,-1,NaN,Infinity,0.5,'1',undefined])
  assert.equal(publicServicesCacheSaveBudget(s,s+1,v),false);
 assert.equal(publicServicesCacheSaveBudget(0,s,1),false);
 assert.equal(publicServicesCacheSaveBudget(s,s-1,1),false);
 const y=workflow('hh-public-services-production.yml');
 const tail=y.split('- name: Check optional PR-local compiler cache write budget')[1];
 assert.ok(tail);
 assert.match(tail,/success\(\) && github\.event_name == 'pull_request' && steps\.public_acceptance\.outcome == 'success'/);
 assert.ok(tail.includes("steps.public_acceptance.outputs.build_ok == 'true'"));
 assert.match(tail,/publicServicesCacheSaveBudget\(start,now,1\)/);
 assert.match(tail,/timeout:3000/);
 assert.match(tail,/success\(\) && steps\.cache_budget\.outputs\.save == 'true'/);
 assert.doesNotMatch(tail,/always\(\)|continue-on-error:\s*true/);
 assert.ok(y.indexOf('Record Public Services job budget start')<y.indexOf('uses: actions/checkout@v4'));
 assert.match(y,/timeout-minutes: 23/);
 verifyPinnedPublicBrowsers(y);
});
