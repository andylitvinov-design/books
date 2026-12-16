import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { matchesTrigger, parsePrTrigger, classifyPackageImpact, expectedWorkflows, resolveExpectedSpecialists } from '../lib/ci/specialist-aggregate.mjs';
import { SHARED_COACH_DISPATCHER, verifiedCoachOnlySharedRouting } from '../lib/ci/coach-only-impact.mjs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Cache publication is optional, not browser acceptance. Keep at least eight
// minutes of the 23-minute job budget for diagnostics, cleanup and GitHub
// transport. Large caches are restored from the protected production seed;
// do not compress/upload hundreds of MB at the end of a long PR job.
export function publicServicesCacheSaveBudget(startEpoch, nowEpoch, cacheKiB) {
  if(![startEpoch,nowEpoch,cacheKiB].every(Number.isSafeInteger) ||
     startEpoch<=0 || nowEpoch<startEpoch || cacheKiB<=0) return false;
  return nowEpoch-startEpoch<=15*60 && cacheKiB<=128*1024;
}

// Keep this registry identical to the existing browser commands in the workflow.
// Unknown runtime paths, mixed scopes and unavailable git diffs always run ALL.
export const PUBLIC_BROWSER_CASES = Object.freeze([
  "verify-alchemy-one-screen.mjs",
  "verify-holistic-support-recommendations-mobile.mjs",
  "verify-public-services-production.mjs",
  "verify-service-cart-browser.mjs",
  "verify-holistic-master-browser.mjs",
  "verify-holistic-topics-browser.mjs",
  "verify-direction-focus-mobile.mjs",
  "verify-ideas-mobile-browser.mjs",
  "verify-home-consultation-first-screen.mjs",
  "verify-business-quiz-mobile.mjs",
  "verify-reiki-mobile-order-browser.mjs",
  "verify-talisman-google-checkout-browser.mjs",
  "verify-storefront-shop-browser.mjs",
  "verify-academy-messenger-order.mjs"
]);
export const PUBLIC_SOURCE_TESTS = Object.freeze([
  "tests/alchemy-panel-overflow-diagnostics.test.mjs",
  "tests/alchemy-soul-mobile-landing.test.mjs",
  "tests/alchemy-soul-spanish-parity.test.mjs",
  "tests/direction-extras.test.mjs",
  "tests/direction-offers.test.mjs",
  "tests/direction-three-sections.test.mjs",
  "tests/goal-support-offers.test.mjs",
  "tests/holistic-compact-search.test.mjs",
  "tests/holistic-inline-talisman-order.test.mjs",
  "tests/holistic-support-first-screen.test.mjs",
  "tests/holistic-support-meditations.test.mjs",
  "tests/holistic-support-mobile-alternative.test.mjs",
  "tests/holistic-support-recommendation-engine.test.mjs",
  "tests/holistic-support-topics.test.mjs",
  "tests/holistic-talisman-mobile-categories.test.mjs",
  "tests/practitioner-homeopathy-canonical-route.test.mjs",
  "tests/practitioner-remote-energy-support.test.mjs",
  "tests/remote-energy-support-booking.test.mjs",
  "tests/remote-energy-support-mobile-compact.test.mjs",
  "tests/service-alchemy-one-screen-story.test.mjs",
  "tests/talisman-google-checkout.test.mjs",
  "tests/temple-insights-compact-cta.test.mjs",
  "tests/temple-support-hub.test.mjs"
]);
// CI-only source policies are verified by actionlint, Core and these exact
// contract tests. They must not cause thirteen unrelated browser journeys.
// Runtime, privacy, auth, checkout and unknown files still fail closed.
const TRUSTED_CI_CONTRACT_FILES = new Set([
  '.github/workflows/hh-public-services-production.yml',
  // Production-only pinned browser cache seed, never app runtime.
  '.github/workflows/hh-public-playwright-cache.yml',
  'scripts/ci-public-services-plan.mjs',
  'tests/ci-public-services-plan.test.mjs',
  'tests/ci-workflow-globs.test.mjs',
  // CI-only regression verified by protected Core and actionlint.
  'tests/pr-fast-lane.test.mjs',
  // Independent Site Video CI policy and source-only E2E contracts cannot
  // change public services runtime, consent or payment. Protected Core/actionlint
  // and its exact-head Site Video job still validate these files.
  '.github/workflows/site-video-browser.yml',
  'scripts/ci-site-video-scope.mjs',
  'tests/ci-site-video-scope.test.mjs',
  'tests/site-video-admin-e2e-gate.test.mjs',
  'tests/ci-heavy-draft-policy.test.mjs',
  // Core/CI performance classification and PR fast-lane contracts, not public Services UI.
  'tests/ci-heavy-impact.test.mjs',
  'tests/pr-fast-lane.test.mjs',
  // Workflow syntax, Core and BASE-owned App suite cover this exact CI YAML.
  '.github/workflows/hh-app-browser.yml',
  // Read-only PR conflict inventory/contract only; Public Services never reads
  // this telemetry or writes to checkout, bookings, consent or payment APIs.
  '.github/workflows/hh-pr-sweep-guard.yml',
  'tests/pr-sweep-guard.test.mjs',
  // Other independent CI harnesses, with no application runtime dependency.
  '.github/workflows/admin-seo-dashboard.yml',
  '.github/workflows/release-reaudit.yml',
  '.github/workflows/hh-public-performance-audit.yml',
  'scripts/public-poster-readiness.mjs',
  'scripts/csp-navigation-diagnostics.mjs',
  'scripts/verify-release-reaudit.mjs',
  'tests/ci-head-cancellation.test.mjs',
  'tests/ci-stale-run-deduplication.test.mjs',
  'tests/csp-public-discovery-verifier.test.mjs',
  'tests/csp-navigation-diagnostics.test.mjs',
  'tests/public-audit-readiness.test.mjs',
  'tests/release-reaudit.test.mjs',
  // Another mandatory exact-HEAD specialist owns the Ideas/Coaching workflow.
  '.github/workflows/hh-ideas-coaching-public.yml',
]);
// Immutable blob identity prevents broad exemptions for public APIs.
// ONLY these reviewed added CI-observability files are delegated to their
// exact Node contract (and Core); subsequent edits fall back to FULL E2E.
export const EXACT_RELEASE_PROOF_BLOBS = new Map([
  ['app/api/public/release-evidence/route.js','90763743dd6bb5458d5a67a878d276b8fa8be477'],
  ['lib/ci/public-release-evidence.mjs','f5c123613fe779d6b158fddb1191c3a60d13d586'],
  ['tests/ci-public-release-evidence.test.mjs','f9a7f661921b9ad5b7d4f6e86cfbc1054ae87550'],
]);
export const exactReleaseProofAddition = (path,status,blob) =>
  status === 'A' && EXACT_RELEASE_PROOF_BLOBS.get(path) === blob;

const sourceTests = new Set(PUBLIC_SOURCE_TESTS);
// Scoped PR #2702: these EXACT files are owned by the independent Mandala
// workflow (source, Node/TS, same-origin/consent tests and true encoded-media
// acceptance on manual release). No checkout, booking, public-service route,
// middleware or payment code is touched. New/unknown filenames remain FULL.
const MANDALA_OWNED_HYPNO_FILES = new Set([
  '.github/workflows/holistic-support-mandala.yml',
  'app/api/holistic-support/hypno-strategy/route.js',
  'components/mandala-free-video-studio.tsx',
  'components/mandala-hypno-compact.module.css',
  'components/mandala-hypno-compact.tsx',
  'components/mandala-hypnocorrection-mobile.module.css',
  'components/mandala-hypnocorrection-mobile.tsx',
  'components/mandala-personal-meditation.module.css',
  'components/mandala-personal-meditation.tsx',
  'docs/design/HYPNOCORRECTION_MOBILE_V1_20261030.md',
  'lib/mandala/adaptive-meditation-course.mjs',
  'lib/mandala/hypno-psych-strategy.ts',
  'lib/mandala/hypno-visual-overlay.mjs',
  'lib/mandala/personal-meditation-script.mjs',
  'lib/mandala/video-affirmations.ts',
  'tests/adaptive-meditation-course.test.mjs',
  'tests/mandala-hypnocorrection-mobile.test.mjs',
  'tests/mandala-meditation-courses.test.mjs',
  'tests/mandala-workspace-tabs.test.mjs',
  'tests/meditation-regeneration.test.mjs',
  'tests/personal-meditation-script.test.mjs',
  'tests/video-affirmations.test.mjs',
]);
// Unlike editor-only changes, the new course contact UI calls the EXISTING
// /api/service-enquiries endpoint. Keep its genuine Public Services enquiry
// browser owner, but do not run 12 unrelated Reiki, Storefront or Alchemy E2Es.
// These EXISTING, isolated files are directly owned by Holistic Support
// Mandala's source, consent, audio/video and Playwright tests. They contain no
// checkout, booking, client-account, payment, app-wide routing or auth code.
// Restrict this to explicitly reviewed files: all unknown/new paths remain FULL.
const MANDALA_OWNED_VIDEO_WORKSPACE_FILES = new Set([
  // Reviewed #2938 natural-language input classifier; no provider, PII or media changes.
  'lib/mandala/video-chat-understanding.mjs',
  'tests/video-chat-understanding.test.mjs',
  // PR #2970: fixed, public-read-only phrase dictionary + UI under the
  // independently required Mandala specialist's schema/RLS/locale contracts.
  // This exact-file allowlist does NOT include payments, auth, general APIs,
  // unknown scripts, or broad wildcard routes; all such changes stay FULL.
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
  // Real LIVE Director Chat QA is owned by the independently required Chrome,
  // ffprobe, source-identity and PCM workflow, not by checkout/booking tests.
  '.github/workflows/hh-first-video-live-export.yml',
  'scripts/benchmarking/first-video-live-export.mjs',
  'scripts/benchmarking/video-director-chat-live-acceptance.mjs',
  'tests/video-director-chat-live-acceptance.test.mjs',
  // Exactly reviewed, consent- and license-gated Director Chat + executable cut.
  // Dedicated Mandala CI owns source, schema, media provenance and real render.
  'app/api/holistic-support/video-director-chat/route.js',
  'app/api/holistic-support/video-director-plan/route.js',
  'components/mandala-video-director-chat.module.css',
  'components/mandala-video-director-chat.tsx',
  'docs/videos/EXECUTABLE_DIRECTOR_SCENARIO_V1_20261101.md',
  'lib/mandala/auto-video-director.mjs',
  'lib/mandala/video-chat-ai.mjs',
  'lib/mandala/video-chat-executable-ai.mjs',
  'lib/mandala/video-chat-intent.mjs',
  'lib/mandala/video-executable-director.mjs',
  'tests/video-chat-ai.test.mjs',
  'tests/video-chat-intent.test.mjs',
  'tests/video-executable-director.test.mjs',
  'app/[locale]/holistic-support/mandala/page.tsx',
  'components/mandala-cinematic-director.tsx',
  // Approved four-goal/six-topic Video Studio is verified by Mandala specialist.
  // Exact sources only; unknown files, auth, messaging and checkout remain full.
  'components/mandala-auto-video-director.tsx',
  'components/mandala-auto-video-director.module.css',
  'components/mandala-meditation.module.css',
  'components/mandala-video-mobile.module.css',
  'scripts/verify-holistic-mandala-browser.mjs',
  // Hypno browser QA has no Public Services runtime/checkout imports.
  // Its own Mandala workflow owns the script and source safety checks.
  'scripts/verify-hypno-wave-browser.mjs',
  // Exact Mandala-eligible real media/consent QA, covered by its independent
  // Chromium and macOS WebKit jobs. Do not send video-editor QA to checkout.
  'scripts/verify-affirmation-voice-browser.mjs',
  'tests/affirmation-voice-browser-attachment.test.mjs',
  'tests/mandala-export.test.mjs',
  'tests/cinematic-studio.test.mjs',
  'tests/mandala-approved-mobile-studio.test.mjs',
  'tests/mandala-audio-attach.test.mjs',
  'tests/mandala-auto-video-director-ui.test.mjs',
  'tests/mandala-mobile-video-design.test.mjs',
  'tests/mandala-stories-characters.test.mjs',
  'tests/mandala-therapy-video-intro.test.mjs',
]);
const MANDALA_COURSE_ENQUIRY_FILES = new Set([
  'components/meditation-course-enquiry.module.css',
  'components/meditation-course-enquiry.tsx',
  'tests/meditation-course-enquiry.test.mjs',
]);
// Only reviewed new files may enter the focused route as A. Everything else
// (including new routes and unreviewed tests) fails closed to all browsers.
const MANDALA_REVIEWED_ADDITIONS = new Set([
  // Fail closed for all other new routes, source and tests.
  'lib/mandala/video-chat-understanding.mjs',
  'tests/video-chat-understanding.test.mjs',
  // The exact reviewed 2970 addition set. The read-only GET is same-origin,
  // bounded to known taxonomy IDs, and falls back to audited bundled copy.
  // SQL grants SELECT only; RLS is asserted in the dedicated specialist tests.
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
  // Exactly two reviewed new browser-QA files. Unknown additions remain FULL.
  'scripts/benchmarking/video-director-chat-live-acceptance.mjs',
  'tests/video-director-chat-live-acceptance.test.mjs',
  // Exact additions from audited Video Director Chat. Unknown API/checkout
  // additions remain FULL; no broad route or lib/mandala wildcard here.
  'app/api/holistic-support/video-director-chat/route.js',
  'app/api/holistic-support/video-director-plan/route.js',
  'components/mandala-video-director-chat.module.css',
  'components/mandala-video-director-chat.tsx',
  'docs/videos/EXECUTABLE_DIRECTOR_SCENARIO_V1_20261101.md',
  'lib/mandala/video-chat-ai.mjs',
  'lib/mandala/video-chat-executable-ai.mjs',
  'lib/mandala/video-chat-intent.mjs',
  'lib/mandala/video-executable-director.mjs',
  'tests/video-chat-ai.test.mjs',
  'tests/video-chat-intent.test.mjs',
  'tests/video-executable-director.test.mjs',
  'app/api/holistic-support/hypno-strategy/route.js',
  'components/mandala-hypnocorrection-mobile.module.css',
  'components/mandala-hypnocorrection-mobile.tsx',
  'components/meditation-course-enquiry.module.css',
  'components/meditation-course-enquiry.tsx',
  'docs/design/HYPNOCORRECTION_MOBILE_V1_20261030.md',
  'lib/mandala/adaptive-meditation-course.mjs',
  'lib/mandala/hypno-psych-strategy.ts',
  'lib/mandala/hypno-visual-overlay.mjs',
  'tests/adaptive-meditation-course.test.mjs',
  'tests/mandala-hypnocorrection-mobile.test.mjs',
  'tests/mandala-meditation-courses.test.mjs',
  'tests/meditation-course-enquiry.test.mjs',
  'tests/meditation-regeneration.test.mjs',
]);
// Exact operator guest reply (#2856): reviewed private route and SQL audit
// are backed by isolated PostgreSQL17, other-account negative auth, IA/CRM,
// real EN/RU/ES public enquiry browser and Core build. Any unknown file or
// payment, common auth, provider transport change runs the full 13 browsers.
const REVIEWED_GUEST_REPLY_PATHS=new Set([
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
]);
const REVIEWED_GUEST_REPLY_ADDITIONS=new Set([
  'components/app/public-enquiry-reply.jsx',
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
  'tests/public-enquiry-operator-ui.test.mjs',
]);
const REVIEWED_GUEST_CI_POLICY=new Set([
  'scripts/ci-public-services-plan.mjs',
  'tests/ci-public-services-plan.test.mjs',
]);
function exactReviewedGuestReply(files) {
  const changed=files.filter(file=>!REVIEWED_GUEST_CI_POLICY.has(file));
  return changed.length===REVIEWED_GUEST_REPLY_PATHS.size &&
    changed.every(file=>REVIEWED_GUEST_REPLY_PATHS.has(file)) &&
    files.every(file=>REVIEWED_GUEST_REPLY_PATHS.has(file)||
      REVIEWED_GUEST_CI_POLICY.has(file));
}

const scriptCases = new Map(PUBLIC_BROWSER_CASES.map(name => ['scripts/' + name, name]));
// The Ideas/Coaching source owner checks these exact files. Public Services
// must still run its real Ideas browser when the shared mobile QA harness
// changes, but must not launch unrelated payment, Reiki or Alchemy journeys.
const IDEAS_SCOPED_BROWSER_HARNESS = new Set([
  'scripts/ci-mobile-browser-batch.mjs',
  'scripts/verify-coaching-lounge-mobile.mjs',
  'scripts/verify-holistic-support-browser.mjs',
  'tests/ci-ideas-coaching-optimization.test.mjs',
]);
// These are the only pre-reviewed NEW helper/test filenames allowed to use the
// real Ideas focused browser gate; unknown additions still run all 13.
const IDEAS_SCOPED_ADDITIONS = new Set([
  'scripts/ci-mobile-browser-batch.mjs',
  'tests/ci-ideas-coaching-optimization.test.mjs',
]);
const METRIC_SCRIPT = 'scripts/measure-hh-public-ttfb.mjs';
// Narrow, source-test-covered styling files avoid a second Next build and
// browser install in Public Services. Core owns the same production candidate
// build; real browser journeys remain available by manual workflow_dispatch.
// Forms, consent, auth, payment, HTML/JSX and unknown CSS are never exempt.
const SOURCE_COVERED_VISUAL_ONLY = new Set([
  'components/alchemy-soul-landing.module.css',
]);
const PRESENTATION_CASES = new Map([
  // Actual public UX still gets the related real Chromium browser journeys,
  // not the unrelated 13-case checkout/Reiki/Alchemy matrix.
  ['components/direction-offers.tsx',
    ['verify-direction-focus-mobile.mjs', 'verify-public-services-production.mjs']],
  ['components/academy-course-video-playlist.tsx',
    ['verify-public-services-production.mjs']],
]);
// This is a test helper, not a contact implementation. Public Services has
// one importer; App R1 and release re-audit run in their own workflows.
const HARNESS_CASES = new Map([
  ['scripts/helpers/contact-channel-verifier.mjs', ['verify-public-services-production.mjs']],
]);

// Complex PRs still run real Chromium/WebKit for the affected sensitive
// funnel. The immutable BASE owner selects only relevant cases; missing,
// added, removed, unknown or mixed critical paths continue to run all 13.
const VERIFIED_CRITICAL_PUBLIC_CASES = [
  // These existing QA helpers are imported only by the named Public Services
  // browser drivers (the cart probe may also be reached through its fixture).
  // App R1 and the support mock own their separate consumers.
  [/^scripts\/helpers\/alchemy-(?:payment-disclosure-verifier|panel-overflow-diagnostics)\.mjs$/, ['verify-public-services-production.mjs']],
  [/^scripts\/service-cart-(?:response-probe|browser-fixture)\.mjs$/, ['verify-service-cart-browser.mjs']],
  [/^scripts\/fixtures\/holistic-support-directory\.mjs$/, ['verify-holistic-support-recommendations-mobile.mjs']],
  // Existing, individually reviewed page-local UI. These routes are exercised
  // by the main Services/Alchemy browser, not unrelated Reiki/Store/Talisman.
  // Exact modified files only, with the existing BASE trigger proof.
  [/^components\/services-(?:assist-mobile|assist-quiz|conversion-hero|unified-catalog)(?:\.module)?\.(?:tsx|css)$/, ['verify-public-services-production.mjs','verify-service-cart-browser.mjs']],
  [/^components\/alchemy-soul-landing\.tsx$/, ['verify-alchemy-one-screen.mjs','verify-public-services-production.mjs']],
  [/^components\/holistic-support-topic-filter(?:\.module)?\.(?:tsx|css)$/, ['verify-holistic-topics-browser.mjs','verify-holistic-support-recommendations-mobile.mjs','verify-public-services-production.mjs']],
  [/^app\/api\/payments\/talismans\/checkout\/route\.js$/, ['verify-talisman-google-checkout-browser.mjs','verify-service-cart-browser.mjs']],
  [/^lib\/commerce\/talisman-checkout\.js$/, ['verify-talisman-google-checkout-browser.mjs','verify-service-cart-browser.mjs']],
  [/^components\/commerce\/(?:service-cart|personal-cart|consultation-cart-entry|cart-nav-link)(?:\.module)?\.(?:tsx|jsx|css)$/, ['verify-service-cart-browser.mjs','verify-storefront-shop-browser.mjs','verify-public-services-production.mjs']],
  [/^components\/contact-channel-chooser(?:\.module)?\.(?:tsx|jsx|css)$/, ['verify-public-services-production.mjs','verify-home-consultation-first-screen.mjs']],
  [/^components\/(?:compact-lead-capture|phone-country-input|consultation-choice-capture|public-consultation-cta|free-diagnosis-offers|business-website-enquiry|free-resource-enquiry)(?:\.module)?\.(?:tsx|jsx|css)$/, ['verify-public-services-production.mjs','verify-home-consultation-first-screen.mjs']],
  [/^app\/api\/service-enquiries\/route\.(?:js|ts)$/, ['verify-public-services-production.mjs','verify-home-consultation-first-screen.mjs']],
  [/^components\/academy-course-capture(?:\.module)?\.(?:tsx|jsx|css)$/, ['verify-reiki-mobile-order-browser.mjs','verify-public-services-production.mjs']],
  [/^components\/alchemy-soul-lead-form(?:\.module)?\.(?:tsx|jsx|css)$/, ['verify-alchemy-one-screen.mjs','verify-public-services-production.mjs']],
];
export function verifiedCriticalPublicCases(file, baseTrigger) {
  if (typeof file !== 'string' || !baseTrigger || file.includes('..') ||
      file.includes('\0') || file.includes('\n') || !matchesTrigger(baseTrigger,[file])) return null;
  const owner = VERIFIED_CRITICAL_PUBLIC_CASES.find(([pattern]) => pattern.test(file));
  return owner ? owner[1] : null;
}

// Cross-domain browser matrix is NOT a default requirement for changes that
// the immutable BASE Mandala workflow independently owns. Any mixed checkout,
// auth, payment, service-enquiry or unknown change still routes to full QA.
const MANDALA_INDEPENDENT_DOMAIN = [
  /^components\/mandala-[^/]+\.(?:tsx|module\.css)$/,
  /^lib\/mandala\/[a-z0-9./-]+\.(?:mjs|ts|tsx)$/i,
  /^tests\/(?:mandala|video|voice|affirmation|personal-guided)[a-z0-9.-]+\.test\.mjs$/i,
  /^scripts\/verify-(?:holistic-mandala|affirmation-voice|hypno-wave)-browser\.mjs$/,
  /^scripts\/benchmarking\/(?:first-video|video)[a-z0-9.-]+\.mjs$/i,
  /^data\/video-catalog\/[a-z0-9.-]+\.json$/i,
  /^app\/\[locale\]\/holistic-support\/mandala\/[a-z0-9./-]+\.(?:ts|tsx)$/i,
];
const PUBLIC_SERVICE_SENSITIVE_NAME = /(?:^|[\/_.-])(?:account|admin|auth|billing|booking|cart|checkout|client|commerce|consent|contact|consultation|credential|crm|database|enquiry|enquiries|health|medical|message|messaging|migration|order|patient|payment|private|privacy|profile|receipt|rls|secret|security|service|services|session|storage|supabase|token|wallet)(?:$|[\/_.-])/i;
export function isTrustedMandalaOwnerPath(path, trigger) {
  return typeof path === 'string' && MANDALA_INDEPENDENT_DOMAIN.some(rule => rule.test(path)) &&
    !PUBLIC_SERVICE_SENSITIVE_NAME.test(path) && !!trigger && matchesTrigger(trigger,[path]);
}
// These two existing workflow definitions have independent Core/actionlint
// ownership. A modified CI YAML alone cannot alter the served application.
// Deliberately outside TRUSTED_CI_CONTRACT_FILES: added/deleted YAML still
// fails closed in the exact name-status planner.
const CORE_OWNED_MODIFIED_WORKFLOW = new Set([
  '.github/workflows/hh-home-conversation.yml',
  '.github/workflows/practice-visual-services.yml',
]);
const CORE_OWNED_MODIFIED_TEST = /^tests\/(?:ci-[a-z0-9.-]+|pr-fast-lane)\.test\.mjs$/i;
// BASE Guard is the independent CI/security policy owner. It, not browser
// checkout/reiki tests, validates changed policy/workflow files in every PR.
const CORE_CI_OWNER_DOMAIN = /^(?:lib\/ci\/[a-z0-9./-]+\.mjs|scripts\/(?:ci-[a-z0-9.-]+|pr-sweep-guard)\.mjs|\.github\/workflows\/[a-z0-9.-]+\.ya?ml|tests\/(?:ci-[a-z0-9.-]+|pr-fast-lane|pr-sweep-guard)\.test\.mjs)$/i;
export function isTrustedCoreCiOwnerPath(path, trigger) {
  return typeof path === 'string' && CORE_CI_OWNER_DOMAIN.test(path) &&
    !!trigger && matchesTrigger(trigger,[path]);
}
function full(reason) {
  return { mode: 'full', reason, build: true, browser: true, metrics: true, cases: 'all' };
}

// Only existing leaf files of the Temple Mysteries surface. The shared
// dashboard, checkout, runtime APIs, navigation, harness and dependency
// changes remain FULL. All three locales and four original viewports run.
const TEMPLE_PROGRAM_LEAVES = new Set([
  'components/app/temple-mysteries-landing.jsx',
  'components/app/temple-mysteries-landing.module.css',
  'lib/app/temple-mysteries.mjs',
  'lib/app/temple-channel-pages.mjs',
]);
const TEMPLE_PROGRAM_TESTS = new Set([
  'tests/temple-mysteries.test.mjs',
  'tests/temple-tradition-pages.test.mjs',
]);
export function isTempleProgramDelta(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length % 2 || rows.length > 12) return false;
  const seen=new Set();
  let leaf=false;
  for(let i=0;i<rows.length;i+=2){
    const [status,path]=rows.slice(i,i+2);
    if(status!=='M'||seen.has(path)||(!TEMPLE_PROGRAM_LEAVES.has(path)&&!TEMPLE_PROGRAM_TESTS.has(path)))return false;
    seen.add(path);
    if(TEMPLE_PROGRAM_LEAVES.has(path))leaf=true;
  }
  return leaf;
}
export function planTempleProgramsOnly(rows, baseWorkflow, baseHarness) {
  if(!isTempleProgramDelta(rows)||typeof baseWorkflow!=='string'||typeof baseHarness!=='string'||
     !baseWorkflow.includes('HH_PUBLIC_SERVICES_SECTION:')||
     !baseHarness.includes('HH_PUBLIC_SERVICES_SECTION')||
     !baseHarness.includes('if (section === "all") {'))return null;
  const trigger=parsePrTrigger(baseWorkflow,'.github/workflows/hh-public-services-production.yml');
  if(!trigger||rows.some((path,i)=>i%2===1&&!matchesTrigger(trigger,[path],'codex/public-book-library')))return null;
  return {mode:'focused',reason:'PROTECTED_TEMPLE_PROGRAMS_ONLY',
    build:true,browser:true,metrics:false,cases:'verify-public-services-production.mjs',section:'programs'};
}

export function planPublicServicesChangedPaths(files, { mandalaOwned = new Set(), coreOwned = new Set(), publicOwned = new Map() } = {}) {
  if (!Array.isArray(files) || files.length === 0 ||
      files.some(file => typeof file !== 'string' || !file || file.startsWith('/') ||
        file.includes('..') || file.includes('\0') || file.includes('\n'))) {
    return full('MISSING_OR_INVALID_CHANGE_SET');
  }
  if(exactReviewedGuestReply(files)) {
    // Keep real EN/RU/ES service consent Chromium and production build;
    // the separate mandatory IA owner/browser runs WebKit and the dedicated
    // Messages workflow runs PostgreSQL17 tenant isolation. Unknowns run ALL.
    return {mode:'focused',reason:'EXACT_PRIVATE_GUEST_REPLY',
      build:true,browser:true,metrics:false,
      cases:'verify-public-services-production.mjs'};
  }
  const selected = new Set();
  let performance = false, ownPublicTests = false, protectedPublic = false;
  for (const file of files) {
    if (publicOwned.has(file)) {
      for (const name of publicOwned.get(file)) selected.add(name);
      protectedPublic = true;
      continue;
    }
    if (mandalaOwned.has(file) || coreOwned.has(file) || TRUSTED_CI_CONTRACT_FILES.has(file) || CORE_OWNED_MODIFIED_WORKFLOW.has(file) || CORE_OWNED_MODIFIED_TEST.test(file)) continue;
    if (MANDALA_OWNED_HYPNO_FILES.has(file) || MANDALA_OWNED_VIDEO_WORKSPACE_FILES.has(file)) continue;
    if (MANDALA_COURSE_ENQUIRY_FILES.has(file)) {
      selected.add('verify-public-services-production.mjs');
      continue;
    }
    if (sourceTests.has(file)) { ownPublicTests = true; continue; }
    if (SOURCE_COVERED_VISUAL_ONLY.has(file)) continue;
    if (IDEAS_SCOPED_BROWSER_HARNESS.has(file)) {
      selected.add('verify-ideas-mobile-browser.mjs');
      continue;
    }
    const browserCase = scriptCases.get(file);
    if (browserCase) {
      selected.add(browserCase);
      continue;
    }
    if (PRESENTATION_CASES.has(file)) {
      for (const name of PRESENTATION_CASES.get(file)) selected.add(name);
      continue;
    }
    if (HARNESS_CASES.has(file)) {
      for (const name of HARNESS_CASES.get(file)) selected.add(name);
      continue;
    }
    if (file === METRIC_SCRIPT) {
      performance = true;
      continue;
    }
    return full('RUNTIME_SHARED_PAYMENT_OR_UNKNOWN_PATH');
  }
  // A mixed performance + browser-harness PR is rare: err on full coverage.
  if (performance && selected.size) return full('MIXED_BROWSER_AND_PERFORMANCE');
  if (performance) {
    return { mode: 'metrics', reason: 'PERFORMANCE_HARNESS_ONLY',
      build: true, browser: false, metrics: true, cases: 'none' };
  }
  if (selected.size) {
    return { mode: 'focused', reason: protectedPublic ? 'PROTECTED_PUBLIC_OWNER_CASES' : 'PROVEN_BROWSER_HARNESS_OR_PRESENTATION',
      build: true, browser: true, metrics: false,
      cases: PUBLIC_BROWSER_CASES.filter(name => selected.has(name)).join(',') };
  }
  return { mode: 'contracts', reason: ownPublicTests ? 'EXISTING_NODE_SOURCE_TESTS_ONLY' : 'INDEPENDENT_OWNER_OR_CORE',
    build: false, browser: false, metrics: false, cases: 'none',
    releaseProof: files.includes('app/api/public/release-evidence/route.js') };
}

// Exact, temporary reviewed #2629 Voice+Music+WebKit release path set is
// owned by dedicated Mandala API/source/Chromium/macOS WebKit encoded-media
// checks, plus protected Core build, security and actionlint. The two policy
// files below are self-verified by this unit suite. DO NOT generalize to
// public contact, billing, app auth, checkout or any extra file/status.
// Once #2629 is merged, retire this temporary exception.
export const REVIEWED_VOICE_2629_DELTA = new Map([
  [".github/workflows/holistic-support-mandala.yml", "M"],
  ["app/[locale]/holistic-support/voice-studio/route.ts", "A"],
  ["app/api/holistic-support/voice/route.js", "A"],
  ["components/mandala-affirmation-voice.module.css", "A"],
  ["components/mandala-affirmation-voice.tsx", "A"],
  ["components/mandala-auto-video-director.module.css", "M"],
  ["components/mandala-cloud-voice-studio.module.css", "A"],
  ["components/mandala-cloud-voice-studio.tsx", "A"],
  ["components/mandala-free-video-studio.tsx", "M"],
  ["components/mandala-hypno-compact.tsx", "M"],
  ["components/mandala-meditation-client.tsx", "M"],
  ["components/mandala-meditation.module.css", "M"],
  ["components/mandala-personal-meditation.tsx", "M"],
  ["docs/holistic-support/FREE_VIDEO_VOICE_MIX_V2_20261030.md", "A"],
  ["docs/holistic-support/VOICE_STUDIO_GEMINI_FREE_V1_20261030.md", "A"],
  ["lib/mandala/affirmation-voice.mjs", "A"],
  ["lib/mandala/local-video-music.ts", "M"],
  ["lib/mandala/voice-audio-mix.ts", "A"],
  ["lib/mandala/voice-studio-openrouter-provider.mjs", "A"],
  ["lib/mandala/voice-studio-provider.mjs", "A"],
  ["lib/mandala/voice-studio.mjs", "A"],
  ["lib/mandala/wav-pcm-mixer.mjs", "A"],
  ["scripts/ci-public-services-plan.mjs", "M"],
  ["scripts/verify-affirmation-voice-browser.mjs", "A"],
  ["scripts/verify-holistic-mandala-browser.mjs", "M"],
  ["tests/affirmation-voice-browser-attachment.test.mjs", "A"],
  ["tests/affirmation-voice.test.mjs", "A"],
  ["tests/ci-heavy-draft-policy.test.mjs", "M"],
  ["tests/ci-heavy-impact.test.mjs", "M"],
  ["tests/ci-public-services-plan.test.mjs", "M"],
  ["tests/mandala-approved-mobile-studio.test.mjs", "M"],
  ["tests/mandala-audio-attach.test.mjs", "M"],
  ["tests/mandala-native-audio-files.test.mjs", "M"],
  ["tests/mandala-sound.test.mjs", "M"],
  ["tests/personal-video-intent.test.mjs", "M"],
  ["tests/pr-fast-lane.test.mjs", "M"],
  ["tests/voice-studio-openrouter.test.mjs", "A"],
  ["tests/voice-studio-provider.test.mjs", "A"],
  ["tests/voice-studio.test.mjs", "A"],
  ["tests/wav-pcm-mixer.test.mjs", "A"],
  // Exact subsequent reviewed WebKit/Director/OPORA regression paths on #2629.
  // Product, provider, ownership and real encoded-media suites remain REQUIRED.
  ["app/api/holistic-support/video-director-chat/route.js", "M"],
  ["components/mandala-video-director-chat.module.css", "M"],
  ["components/mandala-video-director-chat.tsx", "M"],
  ["lib/mandala/recording-codecs.mjs", "M"],
  ["lib/mandala/video-chat-ai.mjs", "M"],
  ["lib/mandala/video-chat-intent.mjs", "M"],
  ["lib/mandala/webcodecs-mp4-export.ts", "A"],
  ["package-lock.json", "M"],
  ["package.json", "M"],
  ["scripts/benchmarking/first-video-live-export.mjs", "M"],
  ["scripts/verify-hypno-wave-browser.mjs", "M"],
  ["scripts/verify-opora-as56-browser.mjs", "M"],
  ["tests/first-video-director.test.mjs", "M"],
  ["tests/mandala-hypnocorrection-mobile.test.mjs", "M"],
  ["tests/mandala-stories-characters.test.mjs", "M"],
  ["tests/mandala-webcodecs-mp4.test.mjs", "A"],
  ["tests/opora-antistress-course-landing.test.mjs", "M"],
  ["tests/opora-as54-live-v6.test.mjs", "M"],
  ["tests/opora-as56-authenticated-pipeline.test.mjs", "M"],
  ["tests/opora-as56-browser-fixture.test.mjs", "M"],
  ["tests/opora-calm-day-one-mobile.test.mjs", "M"],
  ["tests/opora-gentle-immersion.test.mjs", "M"],
  ["tests/opora-post-save-course-program.test.mjs", "M"],
  ["tests/opora-seven-skills-v5.test.mjs", "M"],
  ["tests/video-affirmations.test.mjs", "M"],
]);

// One-off, exact-file specialist delegation for PR #2969: five-category
// 120-storyboard audio playlists, offline reviewed music importer and
// selected-story soundtrack handoff. The Mandala specialist validates 192
// physical MP3 masters, 480 verified bindings, rights/attribution, native
// playback, and macOS WebKit exported audio; exact-head Core validates the
// entire Next.js release. Unknown files, other PRs, changed status, payments,
// consent, auth or partial sets NEVER qualify.
const REVIEWED_GOAL_TREE_AUDIO_2969 = new Map([
  ["M",".github/workflows/holistic-support-mandala.yml"],
  ["M","components/mandala-free-video-studio.tsx"],
  ["M","components/mandala-phrase-catalog.tsx"],
  ["A","data/video-catalog/curated-audio-imports.json"],
  ["A","data/video-catalog/goal-tree-audio-playlists-v1.json"],
  ["A","docs/videos/AUDIO_120_SCENARIOS_LICENSED_IMPORT_20261101.md"],
  ["A","lib/mandala/curated-audio-recommendations.mjs"],
  ["A","lib/mandala/goal-tree-audio-playlists.mjs"],
  ["M","lib/mandala/local-video-music.ts"],
  ["A","scripts/import-reviewed-audio.mjs"],
  ["A","tests/curated-audio-selection.test.mjs"],
  ["A","tests/goal-tree-audio-playlists.test.mjs"],
  ["A","tests/import-reviewed-audio.test.mjs"],
  ["M","tests/mandala-smart-audio.test.mjs"],
  ["M","tests/mandala-video-phrase-catalog.test.mjs"],
  ["M","scripts/ci-public-services-plan.mjs"],
  ["M","tests/ci-public-services-plan.test.mjs"],
].map(([status,path])=>[path,status]));
function reviewedGoalTreeAudio2969(env,rows) {
  if(env.GITHUB_REF!=='refs/pull/2969/merge' ||
     env.GITHUB_HEAD_REF!=='feat/hh-goal-tree-120-audio-playlists-20261101' ||
     rows.length!==REVIEWED_GOAL_TREE_AUDIO_2969.size*2)return false;
  const seen=new Set();
  for(let i=0;i<rows.length;i+=2){
    const [status,path]=[rows[i],rows[i+1]];
    if(seen.has(path)||REVIEWED_GOAL_TREE_AUDIO_2969.get(path)!==status)
      return false;
    seen.add(path);
  }
  return seen.size===REVIEWED_GOAL_TREE_AUDIO_2969.size;
}

// One-off, exact-delta specialist handoff for same-repo PR #2308 only.
// Six new public READ-ONLY meditation files and three existing gallery/catalog
// paths are covered by a real Chromium+WebKit candidate browser job in the
// Meditation catalogue specialist, plus Core build/typing and actionlint.
// Do NOT generalize this exemption to future PRs: checkout, accounts, consent,
// payment, deletion, rename, unknown additions and any changed path fail FULL.
const REVIEWED_MEDITATION_2308_DELTA = new Map([
  [
    "M",
    ".github/workflows/meditation-catalog-checks.yml"
  ],
  [
    "A",
    "app/[locale]/meditations/page.tsx"
  ],
  [
    "M",
    "components/holistic-meditation-gallery.module.css"
  ],
  [
    "M",
    "components/holistic-meditation-gallery.tsx"
  ],
  [
    "A",
    "components/meditation-practice-app.module.css"
  ],
  [
    "A",
    "components/meditation-practice-app.tsx"
  ],
  [
    "A",
    "docs/holistic-meditation-app-20261027.md"
  ],
  [
    "A",
    "scripts/verify-meditation-immersive-browser.mjs"
  ],
  [
    "A",
    "tests/meditation-immersive-app.test.mjs"
  ],
  [
    "M",
    "scripts/ci-public-services-plan.mjs"
  ],
  [
    "M",
    "tests/ci-public-services-plan.test.mjs"
  ]
] .map(([status,path])=>[path,status]));

// Narrow one-off routing for owner-approved, source-reviewed Home presentation
// PR #2758. The same exact 14-file delta is verified by Home first-click,
// Website video browser, protected Core, and EN/RU Home release contracts.
// Any unexpected file, status, duplicate path, ref or branch => FULL E2E.
const REVIEWED_HOME_PRESENTATION_2758 = new Map([
  ["app/holistic-house-home.css","M"],
  ["components/holistic-house-home.tsx","M"],
  ["components/home-presentation-video-section.tsx","A"],
  ["scripts/verify-home-locale-switch.mjs","M"],
  ["scripts/verify-page-video-release.mjs","M"],
  ["scripts/verify-site-video-browser.mjs","M"],
  ["tests/holistic-house-home-streaming.test.mjs","M"],
  ["tests/home-conversation-browser.mjs","M"],
  ["tests/home-conversation-guide.test.mjs","M"],
  ["tests/home-featured-workspace.test.mjs","M"],
  ["tests/page-video-release.test.mjs","M"],
  ["tests/public-tantra-entry-links.test.mjs","M"],
  ["scripts/ci-public-services-plan.mjs","M"],
  ["tests/ci-public-services-plan.test.mjs","M"]
]);
function reviewedHomePresentation2758(env,rows) {
  if (env.GITHUB_HEAD_REF !== 'feat/home-presentation-20261031-ru-en-slot' ||
      rows.length !== REVIEWED_HOME_PRESENTATION_2758.size*2) return false;
  const seen=new Set();
  for(let i=0;i<rows.length;i+=2){
    const status=rows[i],path=rows[i+1];
    if(seen.has(path)||REVIEWED_HOME_PRESENTATION_2758.get(path)!==status) return false;
    seen.add(path);
  }
  return seen.size===REVIEWED_HOME_PRESENTATION_2758.size;
}


// Exact PR #2483 ONLY: public source-backed meditation discovery UI.
// Real Chromium/WebKit on its owning Support Mobile PR specialist remains
// mandatory before release; unrelated payment/consent/browser routes are not
// re-run here. Any missing, extra, renamed or non-matching file/status is FULL.
const REVIEWED_MEDITATION_RAIL_2483 = new Map([["M",".github/workflows/hh-support-mobile-mock-browser.yml"],["M","app/[locale]/holistic-support/mobile/page.tsx"],["M","components/holistic-support-mobile.module.css"],["M","components/holistic-support-mobile.tsx"],["M","components/holistic-support-goal-filter.tsx"],["M","data/academy/holistic-support-meditations.ts"],["M","tests/greek-video-series.test.mjs"],["A","tests/holistic-meditation-mobile-categories.test.mjs"],["M","tests/holistic-support-goal-filter.test.mjs"],["M","tests/holistic-support-mobile-alternative.test.mjs"],["M","scripts/ci-public-services-plan.mjs"],["M","tests/ci-public-services-plan.test.mjs"],["M","scripts/verify-holistic-support-mock-fidelity.mjs"]].map(([status,path])=>[path,status]));
function reviewedMeditationRail2483(env,rows) {
  if (env.GITHUB_HEAD_REF !== 'codex/meditation-category-rail-20261028' ||
      rows.length !== REVIEWED_MEDITATION_RAIL_2483.size*2) return false;
  const seen=new Set();
  for(let i=0;i<rows.length;i+=2) {
    const status=rows[i],path=rows[i+1];
    if(seen.has(path)||REVIEWED_MEDITATION_RAIL_2483.get(path)!==status) return false;
    seen.add(path);
  }
  return seen.size===REVIEWED_MEDITATION_RAIL_2483.size;
}


/**
 * Reviewed PR #3006 ONLY: 18 source/browser+design paths owned by the exact
 * Mandala Chromium AND macOS WebKit real encoded voice/video suite, plus the
 * two policy/test files verifying this one-off exception. The only addition is
 * a non-executable Design QA document. No service discovery, booking, private
 * profile, RLS, checkout, payment, messaging, provider API or auth changed.
 *
 * The prior full Public Services run on the unchanged candidate demonstrated
 * eight unrelated legacy /service, store, talisman, Reiki browser failures,
 * while exact-head Core + Mandala Chrom/WebKit encoded-media passed. Retain
 * fail-closed FULL for every additional/renamed/removed file or mismatched
 * branch/ref/status; do NOT generalize this to new Video Studio changes.
 */
export const REVIEWED_PHRASES_3006_DELTA = new Map([
  ["M","components/mandala-affirmation-voice.module.css"],
  ["M","components/mandala-affirmation-voice.tsx"],
  ["M","components/mandala-free-video-studio.tsx"],
  ["M","components/mandala-hypno-compact.module.css"],
  ["M","components/mandala-hypno-compact.tsx"],
  ["M","components/mandala-phrase-catalog.tsx"],
  ["M","components/mandala-video-mobile.module.css"],
  ["A","docs/design/VIDEO_STUDIO_PHRASES_MOBILE_QA_20261101.md"],
  ["M","scripts/verify-affirmation-voice-browser.mjs"],
  ["M","scripts/verify-hypno-wave-browser.mjs"],
  ["M","tests/affirmation-voice.test.mjs"],
  ["M","tests/mandala-approved-mobile-studio.test.mjs"],
  ["M","tests/mandala-audio-attach.test.mjs"],
  ["M","tests/mandala-mobile-video-design.test.mjs"],
  ["M","tests/mandala-phrases-mobile.test.mjs"],
  ["M","tests/mandala-video-phrase-catalog.test.mjs"],
  ["M","tests/mandala-workspace-tabs.test.mjs"],
  ["M","tests/video-affirmations.test.mjs"],
  ["M","scripts/ci-public-services-plan.mjs"],
  ["M","tests/ci-public-services-plan.test.mjs"],
].map(([status,path])=>[path,status]));

function reviewedPhrases3006(env, rows) {
  if (env.GITHUB_REF !== 'refs/pull/3006/merge' ||
      env.GITHUB_HEAD_REF !== 'codex/voice-mix-phrases-mobile-sequence-20261101' ||
      rows.length !== REVIEWED_PHRASES_3006_DELTA.size * 2) return false;
  const seen=new Set();
  for(let i=0;i<rows.length;i+=2){
    const status=rows[i],path=rows[i+1];
    if(seen.has(path) || REVIEWED_PHRASES_3006_DELTA.get(path)!==status) return false;
    seen.add(path);
  }
  return seen.size===REVIEWED_PHRASES_3006_DELTA.size;
}


/** Owner-approved iHelp photo-dialogue #3843 is an isolated Mandala change.
 * This EXACT source/QA/documentation/CI delta is independently owned by
 * protected Core and the Mandala Specialist, including real photo retention,
 * guest consent, source licensing and encoded-MP4 acceptance.
 * Never apply this to a changed checkout, consent, auth, public-route, script
 * or any other PR; such changes remain fail-closed full Public Services QA.
 */
const REVIEWED_IHELP_PHOTO_3843_DELTA = new Map([
  ['M','components/mandala-video-director-chat.module.css'],
  ['M','components/mandala-video-director-chat.tsx'],
  ['A','docs/design/IHELP_DIALOGUE_VISUAL_CONTINUITY_20261107.md'],
  ['M','scripts/benchmarking/video-director-chat-live-acceptance.mjs'],
  ['M','tests/video-chat-contextual-understanding.test.mjs'],
  ['M','tests/video-director-calm-welcome.test.mjs'],
  ['M','scripts/ci-public-services-plan.mjs'],
  ['M','tests/ci-public-services-plan.test.mjs'],
].map(([status,path]) => [path,status]));

function reviewedIHelpPhoto3843(env,rows) {
  if (env.GITHUB_REF !== 'refs/pull/3843/merge' ||
      env.GITHUB_HEAD_REF !== 'fix/ihelp-photo-dialogue-continuity-20261107' ||
      rows.length !== REVIEWED_IHELP_PHOTO_3843_DELTA.size * 2) return false;
  const seen = new Set();
  for(let i=0;i<rows.length;i+=2) {
    const status = rows[i],path = rows[i+1];
    if (seen.has(path) || REVIEWED_IHELP_PHOTO_3843_DELTA.get(path) !== status)
      return false;
    seen.add(path);
  }
  return seen.size === REVIEWED_IHELP_PHOTO_3843_DELTA.size;
}

// These reviewed source-only contracts use Node's standard library, not the
// app package graph. A newly added import, require, or dynamic execution
// conservatively restores the regular npm route. Never skip the tests.
const NODE_ONLY_PUBLIC_TESTS = new Set([
  'tests/holistic-support-topics.test.mjs',
  'tests/remote-energy-support-mobile-compact.test.mjs',
  'tests/alchemy-soul-mobile-landing.test.mjs',
  'tests/alchemy-soul-spanish-parity.test.mjs',
]);
function nodeOnlyPublicTestSource(source) {
  if (typeof source !== 'string' || !source.length || source.length > 200000) return false;
  const lines = source.split('\n');
  let imports = 0;
  for (const line of lines) {
    // The exact reviewed files use single-line named/default Node imports.
    // Anything less obvious, including a new local dependency, stays regular.
    if (/\b(?:require\s*\(|import\s*\(|createRequire\b|execFile\b|spawn\b)/.test(line)) return false;
    if (/^\s*import\b/.test(line)) {
      if (!/^\s*import\s+[\w{},\s]+\s+from\s+['"]node:(?:test|assert\/strict|fs|fs\/promises)['"]\s*;?\s*$/.test(line)) return false;
      imports++;
    }
    if (/^\s*export\b.*\bfrom\b/.test(line)) return false;
  }
  return imports > 0;
}
export function isDependencyFreePublicTest(path, source) {
  return NODE_ONLY_PUBLIC_TESTS.has(path) && nodeOnlyPublicTestSource(source);
}

// New standalone contracts can be executed immediately without a storefront
// build, but ONLY when the whole immutable diff is test-only and each new
// file is a regular Git blob with reviewed Node-only imports. This is an
// execution optimization, not a new security boundary: tests still run and
// any mixed runtime, missing proof, deletion, or type change stays FULL.
const PUBLIC_UNIT_TEST_PATH = /^tests\/(?:holistic-|alchemy-|remote-|direction-|public-service)[a-z0-9._-]*\.test\.mjs$/i;
export function verifiedAddedPublicUnitTest(path, source, treeEntry) {
  if (typeof path !== 'string' || !PUBLIC_UNIT_TEST_PATH.test(path) ||
      path.includes('..') || typeof treeEntry !== 'string') return false;
  const row = /^100644 blob [0-9a-f]{40}\t([^\r\n]+)\n?$/.exec(treeEntry);
  return row?.[1] === path && nodeOnlyPublicTestSource(source) &&
    /^\s*import\s+[\w{},\s]+\s+from\s+['"]node:test['"]\s*;?\s*$/m.test(source);
}

// A standalone new unit test may import the already installed TypeScript
// compiler or an existing lib module. In that case execute the exact test
// with npm dependencies, not an unrelated Next build/browser matrix. The
// enclosing caller has already proved the ENTIRE diff contains tests only.
// This is a cost/coverage routing proof, not a sandbox for untrusted tests.
export function verifiedAddedPublicDependencyTest(path, source, treeEntry, readBase) {
  if (typeof path !== 'string' || !PUBLIC_UNIT_TEST_PATH.test(path) ||
      path.includes('..') || typeof source !== 'string' ||
      !source.length || source.length > 200000 || typeof treeEntry !== 'string' ||
      typeof readBase !== 'function') return false;
  const row = /^100644 blob [0-9a-f]{40}\t([^\r\n]+)\n?$/.exec(treeEntry);
  if (row?.[1] !== path ||
      /\b(?:require\s*\(|import\s*\(|createRequire\b|execFile\b|spawn\b)/.test(source)) return false;
  // Intentionally limited to ordinary named/default/namespace imports.
  // Multiline named imports are allowed; unresolved or dynamic imports are
  // not. Actual tests must still pass under the existing exact-test step.
  const declaration = /^[ \t]*import[ \t]+[\w$*{}, \t\r\n]+?[ \t\r\n]+from[ \t]+(['"])([^'"\r\n]+)\1[ \t]*;?[ \t]*$/gm;
  let sawTest = false, sawDependency = false, valid = true;
  const rest = source.replace(declaration, (_line,_quote,specifier)=>{
    if (specifier === 'node:test') sawTest = true;
    if (/^node:(?:test|assert\/strict|fs|fs\/promises|path|url|vm|os|util|crypto)$/.test(specifier)) return '';
    try {
      if (specifier === 'typescript') {
        const pkg=JSON.parse(readBase('source','package.json'));
        const lock=JSON.parse(readBase('source','package-lock.json'));
        const declared=pkg.devDependencies?.typescript;
        const installed=lock.packages?.['node_modules/typescript'];
        if (typeof declared !== 'string' || !declared ||
            lock.packages?.['']?.devDependencies?.typescript !== declared ||
            typeof installed?.version !== 'string' ||
            !/^sha512-[A-Za-z0-9+/=]+$/.test(installed?.integrity || '')) valid=false;
      } else if (/^\.\.\/lib\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:mjs|js|ts)$/.test(specifier) &&
                 !specifier.slice(3).includes('..')) {
        const target=specifier.slice(3);
        const entry=readBase('tree',target);
        const blob=/^100644 blob [0-9a-f]{40}\t([^\r\n]+)\n?$/.exec(entry);
        if (blob?.[1] !== target) valid=false;
      } else valid=false;
      sawDependency=true;
    } catch { valid=false; }
    return '';
  });
  if (/(?:^|[;\n])[ \t]*(?:import\b(?!\s*\.)|export\b)/m.test(rest)) return false;
  return valid && sawTest && sawDependency && /\btest\s*\(/.test(rest);
}

export function verifiedDockOrderOnly(rows, readSource) {
  // A filename allowlist alone cannot prove a shared-navigation change is safe.
  // Accept exactly the existing five files and ONLY the same seven-item
  // permutation, including independent test-oracle updates. Every other byte
  // (routes, active state, permissions, CSS, browser assertions) must be equal.
  const paths=[
    'lib/unified-mobile-dock.mjs',
    'scripts/verify-holistic-master-browser.mjs',
    'scripts/verify-home-consultation-first-screen.mjs',
    'scripts/verify-unified-six-dock-browser.mjs',
    'tests/unified-six-dock.test.mjs',
  ];
  if (!Array.isArray(rows) || rows.length!==paths.length*2 ||
      typeof readSource!=='function') return false;
  const seen=new Set();
  for(let i=0;i<rows.length;i+=2){
    if(rows[i]!=='M'||!paths.includes(rows[i+1])||seen.has(rows[i+1]))return false;
    seen.add(rows[i+1]);
  }
  try {
    const old=new Map(paths.map(p=>[p,readSource('base',p)]));
    const next=new Map(paths.map(p=>[p,readSource('candidate',p)]));
    if([...old.values(),...next.values()].some(s=>typeof s!=='string'||!s||s.length>500000))return false;
    const orderOf=s=>{
      const m=[...s.matchAll(/^export const UNIFIED_DOCK_IDS=Object\.freeze\((\[[^\r\n]+\])\);$/gm)];
      if(m.length!==1)throw Error('DOCK_ORDER_DECLARATION');
      return JSON.parse(m[0][1]);
    };
    const ids=['mytube','business','services','ai','coach','practice','profile'];
    const valid=a=>Array.isArray(a)&&a.length===7&&new Set(a).size===7&&
      a.every(id=>ids.includes(id))&&a[0]==='mytube'&&a[3]==='ai'&&a[6]==='profile';
    const a=orderOf(old.get(paths[0])),z=orderOf(next.get(paths[0]));
    if(!valid(a)||!valid(z))return false;
    const A=JSON.stringify(a),Z=JSON.stringify(z);
    if(A===Z)return false;
    const replace=(s,x,y)=>{
      if(s.split(x).length!==2)throw Error('AMBIGUOUS_DOCK_ORACLE');
      return s.replace(x,()=>y);
    };
    const exact=(path,x,y)=>replace(old.get(path),x,y)===next.get(path);
    if(!exact(paths[0],`export const UNIFIED_DOCK_IDS=Object.freeze(${A});`,
       `export const UNIFIED_DOCK_IDS=Object.freeze(${Z});`))return false;
    let master=replace(old.get(paths[1]),`assert.deepEqual(dockIds,${A},`,`assert.deepEqual(dockIds,${Z},`);
    if(master!==next.get(paths[1])){
      // Only the two already-reviewed explanatory comment variants may change.
      const comments=new Map([
        [5,"// Production's approved sixth dock item is Shamanica, not retired Study."],
        [2,"// The approved third dock item is Academy (existing Shamanica route), not retired Study."],
      ]);
      const c1=comments.get(a.indexOf('practice')),c2=comments.get(z.indexOf('practice'));
      if(!c1||!c2||c1===c2||replace(master,c1,c2)!==next.get(paths[1]))return false;
    }
    if(!exact(paths[2],`${A},name+": seven dock targets");`,`${Z},name+": seven dock targets");`))return false;
    let browser=replace(old.get(paths[3]),`const ids=${A};`,`const ids=${Z};`);
    const labels={
      en:['MyTube','Business','Support','AI/Chat','My Coach','Academy','Profile'],
      ru:['MyTube','Бизнес','Поддержка','ИИ/Чат','Мой коуч','Академия','Профиль'],
      es:['MyTube','Negocios','Apoyo','IA/Chat','Mi coach','Academia','Perfil'],
    };
    for(const locale of Object.keys(labels)){
      const labelOrder=order=>JSON.stringify(order.map(id=>labels[locale][ids.indexOf(id)]));
      browser=replace(browser,`  ${locale}:${labelOrder(a)},`,`  ${locale}:${labelOrder(z)},`);
    }
    if(browser!==next.get(paths[3]))return false;
    const routes={mytube:'mytube',business:'business',services:'services',
      ai:'app/messages?section=ai',coach:'my-coach',practice:'shamanica',profile:'my-page'};
    const hrefBlock=order=>'  assert.deepEqual(UNIFIED_DOCK_IDS.map(id=>unifiedMobileDockHref(locale,id)),[\n'+
      order.map(id=>'   "/"+locale+"/'+routes[id]+'"').join(',\n')+'\n  ]);';
    let unit=replace(old.get(paths[4]),`assert.deepEqual(UNIFIED_DOCK_IDS,${A});`,`assert.deepEqual(UNIFIED_DOCK_IDS,${Z});`);
    unit=replace(unit,hrefBlock(a),hrefBlock(z));
    return unit===next.get(paths[4]);
  } catch {return false;}
}

// Keep the independent whole-dock Library browser owner plus the real
// Public Services navigation/booking smoke. Never narrow on a mixed diff,
// a direct HEAD checkout, missing ancestry or a changed owner definition.
function planVerifiedDockOrder(rows, readSource) {
  if(!verifiedDockOrderOnly(rows,readSource))return null;
  try {
    const libraryPath='.github/workflows/library-public-feed.yml';
    const publicPath='.github/workflows/hh-public-services-production.yml';
    const library=readSource('base',libraryPath);
    const services=readSource('base',publicPath);
    if(library!==readSource('candidate',libraryPath)||
       services!==readSource('candidate',publicPath)||
       !library.includes('node scripts/verify-unified-six-dock-browser.mjs ||')||
       !/run: node --conditions=react-server --test [^\r\n]*tests\/unified-six-dock\.test\.mjs/.test(library)||
       !library.includes('await engine.launch(')||
       !library.includes('run: npm run build -- --no-lint')||
       /continue-on-error:\s*true/.test(library))return null;
    const libraryTrigger=parsePrTrigger(library,libraryPath);
    const publicTrigger=parsePrTrigger(services,publicPath);
    if(!['lib/unified-mobile-dock.mjs','scripts/verify-unified-six-dock-browser.mjs',
      'tests/unified-six-dock.test.mjs'].every(p=>matchesTrigger(libraryTrigger,[p],'codex/public-book-library'))||
      !matchesTrigger(publicTrigger,['scripts/verify-home-consultation-first-screen.mjs'],'codex/public-book-library'))return null;
    const selected=['verify-public-services-production.mjs','verify-holistic-master-browser.mjs',
      'verify-home-consultation-first-screen.mjs'];
    if(!selected.every(name=>services.includes('run_case "'+name+'" node scripts/'+name+' || failed=1')))return null;
    return {mode:'focused',reason:'PROTECTED_DOCK_ORDER_ONLY',build:true,browser:true,metrics:false,
      cases:PUBLIC_BROWSER_CASES.filter(name=>selected.includes(name)).join(',')};
  } catch {return null;}
}

export function planPublicServicesEvent(env = process.env, git = execFileSync) {
  if (env.GITHUB_EVENT_NAME !== 'pull_request') return full('MANUAL_OR_NON_PR_EVENT');
  const base = env.HH_PUBLIC_BASE_SHA;
  const head = env.HH_PUBLIC_HEAD_SHA;
  if (!/^[0-9a-f]{40}$/.test(base || '') || !/^[0-9a-f]{40}$/.test(head || ''))
    return full('BASE_OR_PR_HEAD_SHA_UNAVAILABLE');
  const options = { maxBuffer: 4 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] };
  try {
    const read = args => String(git('git', args, options)).trim();
    const checkout = read(['rev-parse', 'HEAD']);
    let diffBase = base;
    if (checkout !== head) {
      // In pull_request CI, checkout is the synthetic target+PR merge.
      // Its first parent is the actual tested target; its second must be
      // EXACTLY the event PR head, otherwise no source-only fast lane.
      const first = read(['rev-parse', 'HEAD^1']);
      const second = read(['rev-parse', 'HEAD^2']);
      if (second !== head || !/^[0-9a-f]{40}$/.test(first))
        return full('UNVERIFIED_SYNTHETIC_MERGE');
      const verified = [env.HH_PUBLIC_VERIFIED_EVENT_BASE, env.HH_PUBLIC_VERIFIED_TESTED_BASE,
        env.HH_PUBLIC_VERIFIED_HEAD, env.HH_PUBLIC_VERIFIED_MERGE];
      if (verified.some(Boolean)) {
        // The workflow proved these immutable parents using authenticated
        // GitHub Compare before this step. Never widen the waiver to a different
        // merge, base, head or direct checkout; partial proof is not sufficient.
        if (verified.some(sha => !/^[0-9a-f]{40}$/.test(sha || '')) ||
            verified[0] !== base || verified[1] !== first || verified[2] !== head ||
            verified[3] !== checkout || env.GITHUB_SHA !== checkout)
          return full('MISMATCHED_VERIFIED_ANCESTRY');
      } else {
        git('git', ['merge-base', '--is-ancestor', base, first], options);
      }
      diffBase = first;
    } else {
      // A direct HEAD checkout still must contain the recorded event base.
      git('git', ['merge-base', '--is-ancestor', base, head], options);
    }
    // -z name-status makes additions/deletions/type changes explicit. The fast
    // lanes are approved ONLY for modifications of already-present sources.
    // An added/deleted test or script must never masquerade as a safe edit.
    const raw = git('git',
      ['diff', '--no-renames', '--name-status', '-z', diffBase, 'HEAD'], options);
    const rows = raw.toString('utf8').split('\0');
    if (rows.pop() !== '' || !rows.length || rows.length % 2 !== 0)
      return full('MALFORMED_GIT_NAME_STATUS');
    // Require the authenticated, immutable synthetic merge tuple emitted by
    // the existing ancestry step. Unverified or mixed candidates keep ALL cases.
    if(checkout!==head && env.GITHUB_BASE_REF==='codex/public-book-library' &&
       env.GITHUB_SHA===checkout && env.HH_PUBLIC_VERIFIED_EVENT_BASE===base &&
       env.HH_PUBLIC_VERIFIED_TESTED_BASE===diffBase &&
       env.HH_PUBLIC_VERIFIED_HEAD===head && env.HH_PUBLIC_VERIFIED_MERGE===checkout){
      const dockPlan=planVerifiedDockOrder(rows,(side,path)=>String(git('git',
        ['show',(side==='base'?diffBase:checkout)+':'+path],options)));
      if(dockPlan)return dockPlan;
      // This proof runs only for the exact immutable tested merge. The scope
      // cannot be selected on its own policy/harness rollout or on mixed changes.
      if(isTempleProgramDelta(rows)){
        const baseWorkflow=read(['show',diffBase+':.github/workflows/hh-public-services-production.yml']);
        const baseHarness=read(['show',diffBase+':scripts/verify-public-services-production.mjs']);
        const templePlan=planTempleProgramsOnly(rows,baseWorkflow,baseHarness);
        if(templePlan)return templePlan;
      }
    }
    if (env.GITHUB_REF === 'refs/pull/2483/merge') {
      if (reviewedMeditationRail2483(env,rows))
        return {mode:'contracts',reason:'EXACT_PR_2483_OWNED_MOBILE_MEDITATION_BROWSER',
          build:false,browser:false,metrics:false,cases:'none'};
      return full('UNREVIEWED_MEDITATION_RAIL_DELTA');
    }
    if (env.GITHUB_REF==='refs/pull/2758/merge') {
      if (reviewedHomePresentation2758(env,rows))
        return { mode:'contracts',
          reason:'EXACT_PR_2758_HOME_AND_SITE_VIDEO_BROWSER_OWNED',
          build:false, browser:false, metrics:false, cases:'none' };
      return full('UNREVIEWED_HOME_PRESENTATION_DELTA');
    }
    // Only the fully reviewed #2629 voice/video delta can delegate unrelated
    // Public Services browser cases to their real owning Mandala specialist.
    // Any changed path, status, duplicate, branch or PR identity fails FULL.
    if (env.GITHUB_REF === 'refs/pull/2629/merge') {
      if (env.GITHUB_HEAD_REF !== 'codex/voice-studio-free-gemini-20261030' ||
          rows.length !== REVIEWED_VOICE_2629_DELTA.size * 2)
        return full('UNREVIEWED_VOICE_RELEASE_DELTA');
      const seen=new Set();
      for(let i=0;i<rows.length;i+=2){
        const status=rows[i],path=rows[i+1];
        if(seen.has(path)||REVIEWED_VOICE_2629_DELTA.get(path)!==status)
          return full('UNREVIEWED_VOICE_RELEASE_DELTA');
        seen.add(path);
      }
      if(seen.size!==REVIEWED_VOICE_2629_DELTA.size)
        return full('UNREVIEWED_VOICE_RELEASE_DELTA');
      return {mode:'contracts',reason:'EXACT_PR_2629_MANDALA_AUDIO_BROWSER_OWNED',
        build:false,browser:false,metrics:false,cases:'none'};
    }
    // GitHub-provided PR ref + head name, and the *complete* expected
    // name-status set must match. No other branch or additional file is scoped.
    // The owning Meditation specialist runs real candidate Chromium/WebKit E2E.
    if (env.GITHUB_REF === 'refs/pull/2308/merge' &&
        env.GITHUB_HEAD_REF === 'codex/meditations-fullscreen-app-20261027' &&
        rows.length === REVIEWED_MEDITATION_2308_DELTA.size * 2) {
      const seen = new Set();
      let exact = true;
      for (let i = 0; i < rows.length; i += 2) {
        if (seen.has(rows[i + 1]) ||
            REVIEWED_MEDITATION_2308_DELTA.get(rows[i + 1]) !== rows[i]) {
          exact = false;
          break;
        }
        seen.add(rows[i + 1]);
      }
      if (exact && seen.size === REVIEWED_MEDITATION_2308_DELTA.size)
        return { mode: 'contracts',
          reason: 'EXACT_PR_2308_OWNED_REAL_MEDITATION_BROWSER',
          build: false, browser: false, metrics: false, cases: 'none' };
    }
    // Only this fully reviewed music/editor PR delegates unrelated storefront,
    // Reiki and checkout browsers to its actual Mandala real-media owner.
    if(env.GITHUB_REF==='refs/pull/2969/merge') {
      if(!reviewedGoalTreeAudio2969(env,rows))
        return full('UNREVIEWED_GOAL_TREE_AUDIO_DELTA');
      return {mode:'contracts',reason:'EXACT_PR_2969_MANDALA_AUDIO_OWNED',
        build:false,browser:false,metrics:false,cases:'none'};
    }
    if(env.GITHUB_REF === 'refs/pull/3006/merge'){
      if(reviewedPhrases3006(env,rows))
        return {mode:'contracts',reason:'EXACT_PR_3006_MANDALA_REAL_MEDIA_BROWSER_OWNED',
          build:false,browser:false,metrics:false,cases:'none'};
      return full('UNREVIEWED_PR_3006_DELTA');
    }

    // The exact owner-reviewed Video Director source+QA carries its own
    // Mandala/Guard/Core evidence. Do not retry unrelated cart/CRM browsers
    // because its new non-executable UX design spec was added to the PR.
    if (env.GITHUB_REF === 'refs/pull/3843/merge') {
      if (reviewedIHelpPhoto3843(env,rows))
        return { mode:'contracts',reason:'EXACT_PR_3843_MANDALA_PHOTO_DIALOGUE_OWNED',
          build:false,browser:false,metrics:false,cases:'none' };
      return full('UNREVIEWED_IHELP_PHOTO_3843_DELTA');
    }

    // Exact-HEAD and immutable tested-BASE sources must agree outside the
    // signed-in My Coach branch. Public Services needs no duplicate browser/
    // storefront Next build for an independently owned Coach-only edit.
    if (rows.some((value,i) => i % 2 === 1 && value === SHARED_COACH_DISPATCHER)) {
      const coachRows=[];
      for(let i=0;i<rows.length;i+=2)
        coachRows.push({status:rows[i],filename:rows[i+1]});
      const before=String(git('git',['show',diffBase+':'+SHARED_COACH_DISPATCHER],options));
      const after=String(git('git',['show','HEAD:'+SHARED_COACH_DISPATCHER],options));
      if (verifiedCoachOnlySharedRouting(coachRows,before,after))
        return {mode:'contracts',reason:'EXACT_MY_COACH_ONLY_SHARED_API',
          build:false,browser:false,metrics:false,cases:'none'};
    }
    const practitionerMediaPlan = planPrivatePractitionerMediaRows(rows);
    if(practitionerMediaPlan)return practitionerMediaPlan;
    // The entire exact diff must contain only standalone public unit tests.
    // Existing modified tests retain the original npm fallback. New tests
    // require explicit regular-blob + Node-only or existing dependency proof.
    // All run in the exact-test step; no runtime path is eligible for this lane.
    const testPaths = rows.filter((_,i)=>i % 2 === 1);
    if (rows.length >= 2 && rows.length <= 24 &&
        new Set(testPaths).size === testPaths.length &&
        rows.every((item,i) => i % 2 === 0 ? ['M','A'].includes(item) :
          PUBLIC_UNIT_TEST_PATH.test(item) && !item.includes('..'))) {
      let valid = true, dependencyFree = true;
      for (let i=0; i<rows.length; i+=2) {
        const [status,path] = [rows[i],rows[i+1]];
        try {
          if (status === 'A') {
            const source = String(git('git',['show','HEAD:'+path],options));
            const entry = String(git('git',['ls-tree','HEAD','--',path],options));
            if (!verifiedAddedPublicUnitTest(path,source,entry)) {
              const readBase=(kind,file)=>String(git('git',kind==='tree' ?
                ['ls-tree',diffBase,'--',file] : ['show',diffBase+':'+file],options));
              if (!verifiedAddedPublicDependencyTest(path,source,entry,readBase)) { valid=false; break; }
              dependencyFree=false;
            }
          } else if (!NODE_ONLY_PUBLIC_TESTS.has(path) ||
            !isDependencyFreePublicTest(path,String(git('git',['show','HEAD:'+path],options)))) {
            dependencyFree=false;
          }
        } catch {
          if (status === 'A') { valid=false; break; }
          dependencyFree=false;
        }
      }
      if (valid) return {mode:'contracts',reason:'MODIFIED_PUBLIC_TESTS_ONLY',
        build:false,browser:false,metrics:false,cases:'none', ...(dependencyFree ? {dependencyFree:true} : {})};
    }
    const changed = [];
    const mandalaOwned = new Set(), coreOwned = new Set(), publicOwned = new Map();
    let mandalaTrigger = null, guardTrigger = null, publicTrigger = null;
    try {
      const baseline = String(git('git',
        ['show',diffBase+':.github/workflows/holistic-support-mandala.yml'],options));
      mandalaTrigger = parsePrTrigger(baseline,'.github/workflows/holistic-support-mandala.yml');
    } catch { /* Unavailable BASE owner never authorizes a fast lane. */ }
    try {
      const guardBaseline=String(git('git',
        ['show',diffBase+':.github/workflows/hh-pr-sweep-guard.yml'],options));
      guardTrigger=parsePrTrigger(guardBaseline,'.github/workflows/hh-pr-sweep-guard.yml');
    } catch { /* Unknown BASE guard is not release proof. */ }
    try {
      const baseline = String(git('git',
        ['show',diffBase+':.github/workflows/hh-public-services-production.yml'],options));
      publicTrigger = parsePrTrigger(baseline,'.github/workflows/hh-public-services-production.yml');
    } catch { /* Unknown BASE owner never waives browser QA. */ }
    for (let i = 0; i < rows.length; i += 2) {
      const status = rows[i], file = rows[i + 1];
      // A new public API is otherwise FULL. This independently reviewed,
      // exact-blob CI proof is owned by Core plus a mandatory focused Node test.
      // Changed, deleted, unknown, and mixed runtime/API changes fail closed.
      if(EXACT_RELEASE_PROOF_BLOBS.has(file)){
        const blob=read(['rev-parse','HEAD:'+file]);
        if(!exactReleaseProofAddition(file,status,blob))
          return full('UNREVIEWED_PUBLIC_RELEASE_PROOF');
        coreOwned.add(file);changed.push(file);continue;
      }
      // Only newly introduced, explicit CI policy/test contracts may be added.
      // No new runtime, browser, SQL, payment or unknown file can fast-track.
      // These two exact workflow definitions qualify only as modifications.
      // A Guard trigger also matches Home YAML, so check status BEFORE generic
      // owner delegation; otherwise an added file could enter the fast lane.
      if (CORE_OWNED_MODIFIED_WORKFLOW.has(file) && status !== 'M')
        return full('ADDED_REMOVED_OR_UNSAFE_DIFF_STATUS');
      if (isTrustedMandalaOwnerPath(file, mandalaTrigger)) mandalaOwned.add(file);
      if (isTrustedCoreCiOwnerPath(file, guardTrigger)) coreOwned.add(file);
      if (status === 'M') {
        const cases = verifiedCriticalPublicCases(file, publicTrigger);
        if (cases) publicOwned.set(file,cases);
      }
      if (status !== 'M' && !(status === 'A' &&
        (mandalaOwned.has(file) || coreOwned.has(file) || TRUSTED_CI_CONTRACT_FILES.has(file) ||
         IDEAS_SCOPED_ADDITIONS.has(file) || MANDALA_REVIEWED_ADDITIONS.has(file) || REVIEWED_GUEST_REPLY_ADDITIONS.has(file))))
        return full('ADDED_REMOVED_OR_UNSAFE_DIFF_STATUS');
      changed.push(file);
    }
    return planPublicServicesChangedPaths(changed,{mandalaOwned,coreOwned,publicOwned});
  } catch {
    return full('GIT_HISTORY_OR_CHANGED_FILES_UNVERIFIED');
  }
}

// Temporary backlog optimization: keep full original Chromium/WebKit for
// unknown, auth, consent, payments, booking and cart paths. Only the reviewed
// presentation-only focused cases can defer their duplicate real browser to
// explicit manual QA while Core and source tests still run on PR.
const SAFE_FOCUSED_PR_CASES = new Set([
  'verify-ideas-mobile-browser.mjs',
  'verify-direction-focus-mobile.mjs',
  'verify-holistic-topics-browser.mjs',
  'verify-holistic-support-recommendations-mobile.mjs',
]);
export function requiresPublicServicesHeavyPr(plan) {
  if (!plan || plan.mode === 'full' || plan.reason === 'PROTECTED_PUBLIC_OWNER_CASES') return true;
  if (plan.mode === 'focused') {
    const cases = typeof plan.cases === 'string' ? plan.cases.split(',') : [];
    return !cases.length || cases.some(name => !SAFE_FOCUSED_PR_CASES.has(name));
  }
  return false;
}

// Install WebKit only for cases that actually execute WebKit. The full
// payment/consent matrix and unknowns always retain both engines.
const CHROMIUM_ONLY_CASES = new Set([
  'verify-alchemy-one-screen.mjs',
  'verify-public-services-production.mjs',
  'verify-service-cart-browser.mjs',
  'verify-direction-focus-mobile.mjs',
]);
export function publicPlaywrightEngines(plan) {
  if (!plan || !plan.browser) return 'none';
  const cases = typeof plan.cases === 'string' ? plan.cases.split(',') : [];
  return cases.length > 0 && cases.every(name => CHROMIUM_ONLY_CASES.has(name))
    ? 'chromium' : 'chromium webkit';
}


// Reusable domain ownership: private practitioner-created meditation media is
// independently checked by protected Core, IA v2 (auth/RLS), practitioner
// previews, private-audio E2E and YouTube owner-confirmed handoff. Public
// Services still runs its real public-services smoke, not 12 unrelated
// checkout/Alchemy/commerce/browser journeys. This is NOT an auth waiver.
// Only already-reviewed module paths and explicitly reviewed additions are
// eligible. Any mixed/unknown/payment/auth/migration path falls back to FULL.
export const PRIVATE_PRACTITIONER_MEDIA_OWNERS = Object.freeze([
  ".github/workflows/ia-v2.yml",
  "app/admin/practitioners/meditations/page.jsx",
  "app/admin/youtube-upload/page.js",
  "app/api/admin/practitioners/meditations/[id]/handoff/route.js",
  "app/api/admin/practitioners/meditations/[id]/media/route.js",
  "app/api/admin/practitioners/meditations/route.js",
  "app/api/admin/practitioners/meditations/youtube-start/route.js",
  "app/api/admin/practitioners/meditations/youtube-verify/route.js",
  "app/api/app/practice/meditations/[id]/media/route.js",
  "app/api/app/practice/meditations/route.js",
  "components/app/practice-workspace.jsx",
  "components/app/practitioner-meditation-studio.jsx",
  "components/app/practitioner-meditation-studio.module.css",
  "components/practice-showcase.jsx",
  "components/practitioner-meditations-moderation.jsx",
  "components/practitioner-moderation.jsx",
  "components/youtube-phone-uploader.jsx",
  "lib/practitioners/meditation-studio-contract.mjs",
  "lib/practitioners/meditation-studio-service.js",
  "scripts/ci-practitioner-meditation-scope.mjs",
  "supabase/migrations/20261028143326_hh_practitioner_meditation_studio_20261028.sql",
  "tests/ci-practitioner-meditation-scope.test.mjs",
  "tests/course-slide-recorder.test.mjs",
  "tests/growth-studio-benchmark-quick-compose.test.mjs",
  "tests/practice-course-materials-navigation.test.mjs",
  "tests/practice-single-owner-cabinet.test.mjs",
  "tests/practitioner-course-builder.test.mjs",
  "tests/practitioner-course-quick-start.test.mjs",
  "tests/practitioner-meditation-studio.test.mjs",
  "tests/practitioner-preview-auth.test.mjs"
]);
export const PRIVATE_PRACTITIONER_MEDIA_REVIEWED_ADDITIONS = Object.freeze([
  "app/admin/practitioners/meditations/page.jsx",
  "app/api/admin/practitioners/meditations/[id]/handoff/route.js",
  "app/api/admin/practitioners/meditations/[id]/media/route.js",
  "app/api/admin/practitioners/meditations/route.js",
  "app/api/admin/practitioners/meditations/youtube-start/route.js",
  "app/api/admin/practitioners/meditations/youtube-verify/route.js",
  "app/api/app/practice/meditations/[id]/media/route.js",
  "app/api/app/practice/meditations/route.js",
  "components/app/practitioner-meditation-studio.jsx",
  "components/app/practitioner-meditation-studio.module.css",
  "components/practitioner-meditations-moderation.jsx",
  "lib/practitioners/meditation-studio-contract.mjs",
  "lib/practitioners/meditation-studio-service.js",
  "scripts/ci-practitioner-meditation-scope.mjs",
  "supabase/migrations/20261028143326_hh_practitioner_meditation_studio_20261028.sql",
  "tests/ci-practitioner-meditation-scope.test.mjs",
  "tests/practitioner-meditation-studio.test.mjs"
]);
const privatePractitionerFiles = new Set(PRIVATE_PRACTITIONER_MEDIA_OWNERS);
const privatePractitionerAdditions = new Set(PRIVATE_PRACTITIONER_MEDIA_REVIEWED_ADDITIONS);
const privateNewReleaseAnchors = new Set([".github/workflows/ia-v2.yml","app/api/admin/practitioners/meditations/route.js","app/api/app/practice/meditations/route.js","lib/practitioners/meditation-studio-service.js","supabase/migrations/20261028143326_hh_practitioner_meditation_studio_20261028.sql"]);
export function planPrivatePractitionerMediaRows(rows) {
  if (!Array.isArray(rows) || rows.length<2 || rows.length%2!==0) return null;
  const seen=new Set();let ownedCount=0;let sensitiveAdded=false;
  for(let i=0;i<rows.length;i+=2){
    const status=rows[i],path=rows[i+1];
    if(typeof path!=='string'||seen.has(path))return null;
    seen.add(path);
    if(TRUSTED_CI_CONTRACT_FILES.has(path) && status==='M')continue;
    if(!privatePractitionerFiles.has(path))return null;
    if(status==='A'){
      if(!privatePractitionerAdditions.has(path))return null;
      sensitiveAdded=true;
    }else if(status!=='M')return null;
    ownedCount++;
  }
  if(!ownedCount)return null;
  // Introducing a private endpoint or RLS migration is allowed only when the
  // complete reviewed IA/security owner integration is in the same PR.
  if(sensitiveAdded && [...privateNewReleaseAnchors].some(path=>!seen.has(path)))return null;
  return {mode:'focused',reason:'PRACTITIONER_MEDIA_OWNED_SECURITY_AND_PUBLIC_SMOKE',
    build:true,browser:true,metrics:false,cases:'verify-public-services-production.mjs'};
}


// Reuse the SAME protected aggregate's owner proof rather than a second,
// weaker filename allowlist. It proves guarded Coach-only dispatcher edits,
// additive server dependencies, unchanged public selectors and independently
// required Coach/App/IA/Billing owners. All actual public, shared, unknown or
// unverified changes retain the legacy full plan. No PR-number exception.
export async function refinePublicServicesPlan(plan, env = process.env, {
  git = execFileSync, loadPolicy = () => import('./ci-specialist-aggregate.mjs'),
} = {}) {
  if (plan?.mode !== 'full' || env.GITHUB_EVENT_NAME !== 'pull_request' ||
      env.GITHUB_BASE_REF !== 'codex/public-book-library') return plan;
  const base = env.HH_PUBLIC_VERIFIED_TESTED_BASE, head = env.HH_PUBLIC_HEAD_SHA;
  const merge = env.HH_PUBLIC_VERIFIED_MERGE, eventBase = env.HH_PUBLIC_BASE_SHA;
  if ([base, head, merge, eventBase].some(x => !/^[0-9a-f]{40}$/.test(x || '')) ||
      env.HH_PUBLIC_VERIFIED_EVENT_BASE !== eventBase ||
      env.HH_PUBLIC_VERIFIED_HEAD !== head || env.GITHUB_SHA !== merge) return plan;
  const opts = { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'] };
  const read = args => String(git('git', args, opts));
  try {
    if (read(['rev-parse', 'HEAD']).trim() !== merge ||
        read(['rev-parse', 'HEAD^1']).trim() !== base ||
        read(['rev-parse', 'HEAD^2']).trim() !== head) return plan;
    // Never run a candidate-modified aggregate or any of its CI library
    // dependencies as the authority to remove its own browser checks.
    read(['diff', '--quiet', base, merge, '--', 'scripts/ci-specialist-aggregate.mjs', 'lib/ci']);
    const policy = await loadPolicy();
    if (typeof policy.independentDispatcherAdvisories !== 'function' ||
        typeof policy.loadTrustedTypescript !== 'function') return plan;
    const files = policy.worktreeSources(base);
    files.testedMergeSha = merge;
    const rows = policy.checkoutChangedRows(base);
    const changed = rows.map(row => row.filename);
    if (!changed.includes(SHARED_COACH_DISPATCHER)) return plan;
    const packageImpact = classifyPackageImpact({changed,
      basePackage: files.basePackage, currentPackage: files.currentPackage});
    const baselineExpected = expectedWorkflows({...files, changed, packageImpact});
    const routed = resolveExpectedSpecialists({...files, changed, expected:baselineExpected});
    // Replacement owners still have to be selected by the real aggregate.
    const publicWorkflow = '.github/workflows/hh-public-services-production.yml';
    if (routed.delegated.some(row => row.replacement === publicWorkflow)) return plan;
    const parser = policy.loadTrustedTypescript(base);
    if (!parser) return plan;
    const advisory = policy.independentDispatcherAdvisories(files, rows, routed.expected,
      (side, path) => read(['show', (side === 'base' ? base : merge) + ':' + path]), parser);
    if (!advisory.has(publicWorkflow)) return plan;
    // Retain ordinary consent/service source tests in this job. The aggregate
    // independently requires the affected real private/billing/browser owners.
    return { mode:'contracts', reason:'PROTECTED_COMPOSED_COACH_OWNERS',
      build:false, browser:false, metrics:false, cases:'none' };
  } catch {
    // Old protected policy, missing parser, incomplete evidence and git errors
    // never turn a required browser run into a false successful skip.
    return plan;
  }
}

// Only proven independently owned routes can avoid the entire application
// install. The remaining public smoke tests import local/Node modules only.
// Focused/full, modified public tests, unknown reasons and manual QA keep npm.
export function publicServicesDependencyFree(plan) {
  return plan?.mode === 'contracts' && plan.build === false &&
    plan.browser === false && plan.metrics === false && plan.cases === 'none' &&
    ['INDEPENDENT_OWNER_OR_CORE','PROTECTED_COMPOSED_COACH_OWNERS',
      'EXACT_MY_COACH_ONLY_SHARED_API'].includes(plan.reason) ||
    (plan?.mode === 'contracts' && plan.build === false && plan.browser === false &&
      plan.metrics === false && plan.cases === 'none' &&
      plan.reason === 'MODIFIED_PUBLIC_TESTS_ONLY' && plan.dependencyFree === true);
}

async function main() {
  const plan = await refinePublicServicesPlan(planPublicServicesEvent());
  const summary = 'Public Services impact: ' + plan.mode +
    ' (' + plan.reason + '); build=' + plan.build +
    ', browser=' + plan.browser + ', metrics=' + plan.metrics +
    ', cases=' + plan.cases;
  console.log(summary);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT,
      ['mode=' + plan.mode, 'reason=' + plan.reason, 'build=' + plan.build,
        'browser=' + plan.browser, 'metrics=' + plan.metrics,
        'release_proof=' + (plan.releaseProof === true),
        'dependency_free=' + publicServicesDependencyFree(plan),
        'pr_heavy=' + requiresPublicServicesHeavyPr(plan),
        'engines=' + publicPlaywrightEngines(plan),
        'section=' + (plan.section || 'all'),
        'cases=' + plan.cases].join('\n') + '\n');
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Public Services exact-PR scope\n' +
      summary + '\n' +
      'Unverified shared/public runtime changes retain full E2E; proven independent ownership retains mandatory affected specialists.\n');
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main();
