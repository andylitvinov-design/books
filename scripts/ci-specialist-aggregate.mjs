#!/usr/bin/env node
// Read-only exact-HEAD and exact-BASE coverage of applicable specialist workflows.
// Runs from the PR merge checkout; no third-party API and no write permissions.
import { readFileSync, readdirSync, appendFileSync, mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { safeDocumentationAdvance, safeTrustedPolicyAdvance, safeIndependentPublicMediaAdvance, safeIndependentCiMaintenanceAdvance, verifiedIndependentPublicRasterAdvance, safeIndependentPublicPresentationAdvance, safeDisjointPublicSourceAdvance, safeIndependentQaAdvance, safeIndependentDomainTestAdvance, safeComposedIndependentAdvance, safeScopedDisjointProductionAdvance, safeMixedProtectedAdvance, safeDetachedCiSourceAdvance, safeIsolatedFeatureAdvance, safeUnrelatedPublicLeafAdvance, safeNonOverlappingProductAdvance, normalizeIdenticalProtectedOverlap, verifiedAdditiveServerPackageEvidence, REVALIDATABLE_CI_POLICY_FILES } from '../lib/ci/production-base-impact.mjs';
import { classifyStaticUiText, scopedCssIsSafe } from '../lib/ci/fast-static-ui-text.mjs';
import { requiresRealMediaWebKit } from '../lib/ci/merge-check-light.mjs';
import {
  TARGET, WORKFLOW_PREFIX, expectedWorkflows, classifyPackageImpact, resolveExpectedSpecialists, parsePrTrigger, matchesTrigger,
  inspectWorkflowRuns, inspectJobs, trustedConditionalJobs, trustedRequiredJobs, trustedConditionallyInapplicableJobs, validateParameters, classifyReleaseRisk, concurrencyOnlyAdvisory, selfTriggerRemovalAdvisory, isConcurrencyAdvisoryRun,
} from '../lib/ci/specialist-aggregate.mjs';

// Bounded read-only fan-out: do not serially wait for every completed
// workflow's jobs API. Preserve original result order and fail closed; finish
// the current small batch before reporting its first failure, and never start
// another batch after failure. No API write or synthetic success.
export async function mapSpecialistEvidence(runs, inspect) {
  const evidence = [];
  const width = 3;
  for (let offset = 0; offset < runs.length; offset += width) {
    const results = await Promise.allSettled(
      runs.slice(offset, offset + width).map(async run => inspect(run))
    );
    const failure = results.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
    evidence.push(...results.map(result => result.value));
  }
  return evidence;
}


// A policy handoff must re-evaluate the current mandatory job contract, but
// an immutable completed GitHub run attempt does not need another jobs API
// download. Cache only exact positive attempts, never pending/failed evidence,
// unknown identities or a partial response missing required jobs.
export function withCompletedSpecialistEvidence(api) {
  const cache=new Map();
  return {...api, completedSpecialistJobs:async(run,required=[])=>{
    const id=run?.id,attempt=run?.run_attempt;
    const key=Number.isSafeInteger(id)&&id>0&&Number.isSafeInteger(attempt)&&attempt>0&&
      run.status==='completed'&&run.conclusion==='success'?id+':'+attempt:null;
    const complete=rows=>Array.isArray(rows)&&rows.length>0&&
      required.every(name=>rows.some(j=>j.name===name))&&
      new Set(rows.map(j=>j.id)).size===rows.length&&
      rows.every(j=>Number.isSafeInteger(j.id)&&j.id>0&&j.run_id===id&&j.run_attempt===attempt&&
        j.status==='completed'&&['success','skipped'].includes(j.conclusion));
    const saved=key&&cache.get(key);
    if(saved&&complete(saved))return saved;
    const rows=await api.jobs(id);
    if(key&&complete(rows)){
      if(cache.size>=200)cache.delete(cache.keys().next().value);
      cache.set(key,rows);
    }
    return rows;
  }};
}

export function worktreeSources(baseSha, cwd = process.cwd()) {
  const baseNames = execFileSync('git', ['ls-tree','-r','--name-only',baseSha,'--',WORKFLOW_PREFIX],
    {cwd, encoding:'utf8',maxBuffer:5e6}).split('\n').filter(x => /\.ya?ml$/.test(x));
  const base = new Map();
  for (const name of baseNames) {
    const text = execFileSync('git', ['show',baseSha + ':' + name], {cwd,encoding:'utf8',maxBuffer:2e6});
    base.set(name,text);
  }
  const current = new Map(), dir = join(cwd,WORKFLOW_PREFIX);
  for (const name of readdirSync(dir)) {
    if (/\.ya?ml$/.test(name)) current.set(WORKFLOW_PREFIX + name,readFileSync(join(dir,name),'utf8'));
  }
  if (!base.size || !current.size) throw Error('NO_WORKFLOW_SOURCES');
  // Always compare the immutable base manifest to the exact proposed checkout.
  const basePackage = execFileSync('git', ['show',baseSha + ':package.json'], {cwd,encoding:'utf8',maxBuffer:2e6});
  const currentPackage = readFileSync(join(cwd,'package.json'),'utf8');
  // Immutable merge parent and actual proposed checkout; missing evidence remains strict.
  let baseLock,currentLock;
  try {
    baseLock=execFileSync('git',['show',baseSha+':package-lock.json'],{cwd,encoding:'utf8',maxBuffer:2e6});
    currentLock=readFileSync(join(cwd,'package-lock.json'),'utf8');
  } catch { /* no readiness compatibility proof */ }
  return {base,current,basePackage,currentPackage,baseLock,currentLock};
}

// Use the exact tested merge checkout, including both sides of renames, rather
// than a live PR file listing that can change when production advances.
export function checkoutChangedRows(baseSha, cwd = process.cwd()) {
  const raw = execFileSync('git', ['diff','--no-renames','--name-status','-z',baseSha,'HEAD'],
    {cwd, encoding:'utf8', maxBuffer:5e6}).split('\0');
  if (raw.at(-1) === '') raw.pop();
  if (!raw.length || raw.length % 2 || raw.length / 2 >= 3000) throw Error('CHECKOUT_CHANGED_FILES_INVALID');
  const rows = [];
  for (let i = 0; i < raw.length; i += 2) {
    if (!/^[AMDT]$/.test(raw[i]) || !raw[i + 1]) throw Error('CHECKOUT_CHANGED_FILES_INVALID');
    rows.push({ status: raw[i], filename: raw[i + 1] });
  }
  return rows;
}

export function verifiedCheckoutBase(env, ctx, cwd = process.cwd()) {
  if (!env.HH_TRUSTED_BASE_SHA) return null; // Compatibility with existing in-flight workflows.
  const git = (...args) => execFileSync('git', args, {cwd,encoding:'utf8'}).trim();
  if (!/^[0-9a-f]{40}$/.test(env.HH_TRUSTED_BASE_SHA) ||
      git('rev-parse','HEAD') !== env.GITHUB_SHA ||
      git('rev-parse','HEAD^1') !== env.HH_TRUSTED_BASE_SHA ||
      git('rev-parse','HEAD^2') !== ctx.head) throw Error('UNVERIFIED_MERGE_CHECKOUT');
  return env.HH_TRUSTED_BASE_SHA;
}

export function githubReader(repo, token, transport = fetch, options = {}) {
  const root = 'https://api.github.com/repos/' + repo;
  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  // Retrying only idempotent GETs prevents a transient GitHub Actions API
  // HTTP 500 from invalidating an otherwise successful exact-HEAD Core.
  // Never treat an exhausted retry as a passing specialist check.
  const sleep = options.sleep ?? delay;
  const retryDelaysMs = [400, 1200, 2400];
  async function get(path, raw = false) {
    const endpoint = path.split('?')[0];
    for (let attempt = 0; ; attempt += 1) {
      let response;
      try {
        response = await transport(root + path, {headers,signal:AbortSignal.timeout(12_000)});
      } catch (error) {
        const transient = ['AbortError', 'TimeoutError', 'TypeError'].includes(error?.name);
        if (!transient || attempt >= retryDelaysMs.length)
          throw Error('GitHub read ' + endpoint + ' NETWORK ' + (error?.name || 'UNKNOWN'));
        await sleep(retryDelaysMs[attempt]);
        continue;
      }
      if (response.ok) {
        if (!raw) return response.json();
        const limit=24*1024*1024;
        if(Number(response.headers?.get('content-length')||0)>limit)throw Error('CI_LOG_TOO_LARGE');
        const log=await response.text();
        if(typeof log!=='string'||log.length>limit)throw Error('CI_LOG_TOO_LARGE');
        return log;
      }
      // Retryable HTTP 500 and network failures are different from a
      // genuine quota exhaustion. Waiting 0.4/1.2/2.4 seconds cannot reset
      // a primary/secondary GitHub rate window, and multiplied across
      // concurrent specialists those retries make 403 storms worse.
      const rateLimited = (response.status === 403 || response.status === 429) &&
        (response.status === 429 ||
         response.headers?.get('x-ratelimit-remaining') === '0' ||
         Boolean(response.headers?.get('retry-after')));
      if (rateLimited)
        throw Error('GitHub read ' + endpoint + ' HTTP ' + response.status + ' RATE_LIMITED');
      const transientStatus = response.status >= 500 && response.status <= 504;
      if (!transientStatus || attempt >= retryDelaysMs.length)
        throw Error('GitHub read ' + endpoint + ' HTTP ' + response.status);
      await sleep(retryDelaysMs[attempt]);
    }
  }
  async function pages(path, kind, maximum = 1000) {
    const out = [];
    for (let page = 1; page <= Math.ceil(maximum / 100) + 1; page++) {
      const separator = path.includes('?') ? '&' : '?';
      const response = await get(path + separator + 'per_page=100&page=' + page);
      const chunk = kind ? response?.[kind] : response;
      if (!Array.isArray(chunk)) throw Error('GITHUB_PAGE_SHAPE:' + path);
      out.push(...chunk);
      if (out.length > maximum) throw Error('GITHUB_PAGE_LIMIT:' + path);
      if (chunk.length < 100) return out;
    }
    throw Error('GITHUB_PAGINATION_INCOMPLETE:' + path);
  }
  return {
    pr: (n) => get('/pulls/' + n),
    changed: (n) => pages('/pulls/' + n + '/files',null,3000),
    runs: (sha) => pages('/actions/runs?head_sha=' + sha,'workflow_runs',1000),
    // Targeted fallback for GitHub's eventually consistent HEAD-wide index:
    // only probe a required workflow known missing after the initial grace.
    runsForWorkflow: async (sha, filename) => {
      if (!/^[0-9a-f]{40}$/.test(sha) ||
          !/^\.github\/workflows\/[a-z0-9._-]+\.ya?ml$/i.test(filename))
        throw Error('INVALID_WORKFLOW_FALLBACK_ARGUMENTS');
      const workflow = filename.slice(WORKFLOW_PREFIX.length);
      const result = await get('/actions/workflows/' + workflow +
        '/runs?head_sha=' + sha + '&event=pull_request&per_page=100');
      if (!Number.isSafeInteger(result?.total_count) || result.total_count > 100 ||
          result.total_count < 0 || !Array.isArray(result.workflow_runs) ||
          result.workflow_runs.length > result.total_count) throw Error('INCOMPLETE_WORKFLOW_FALLBACK');
      return result.workflow_runs;
    },
    runById: async id => {
      if (!Number.isSafeInteger(id) || id < 1) throw Error('INVALID_RUN_FALLBACK_ID');
      const row = await get('/actions/runs/' + id);
      if (row?.id !== id) throw Error('MISMATCHED_RUN_FALLBACK_ID');
      return row;
    },
    jobs: (runId) => pages('/actions/runs/' + runId + '/jobs','jobs',1000),
    attemptJobs: async (run,attempt) => {
      if(!Number.isSafeInteger(run)||run<1||!Number.isSafeInteger(attempt)||attempt<1)
        throw Error('INVALID_CI_ATTEMPT');
      return pages('/actions/runs/'+run+'/attempts/'+attempt+'/jobs','jobs',100);
    },
    commit: sha => {
      if(!/^[0-9a-f]{40}$/.test(sha||''))throw Error('INVALID_COMMIT_SHA');
      return get('/git/commits/'+sha);
    },
    jobLog: id => {
      if(!Number.isSafeInteger(id)||id<1)throw Error('INVALID_CI_JOB_ID');
      return get('/actions/jobs/'+id+'/logs',true);
    },
    // PR event payloads may retain the base SHA from when the PR was opened.
    // Read the actual protected target ref, not pulls/:number.base.sha.
    target: async () => {
      const refs = await get('/git/matching-refs/heads/' + TARGET);
      const exact = Array.isArray(refs) ? refs.filter(ref =>
        ref?.ref === 'refs/heads/' + TARGET && /^[0-9a-f]{40}$/.test(ref.object?.sha || '')) : [];
      if (exact.length !== 1) throw Error('PRODUCTION_TARGET_REF_UNAVAILABLE');
      return exact[0].object.sha;
    },
    // Resolve a bounded path in the immutable protected Git tree. No recursive
    // inventory, content download, or reliance on a mutable branch name.
    entry: async (commit,path) => {
      const sha=/^[0-9a-f]{40}$/i;
      const parts=typeof path==='string'?path.split('/'):[];
      if(!sha.test(commit)||!parts.length||parts.length>12||
         parts.some(p=>!p||p==='.'||p==='..'||p.includes('\0')||p.includes('\n')))return null;
      const root=await get('/git/commits/'+commit);
      if(root?.sha!==commit||!sha.test(root?.tree?.sha||''))return null;
      let tree=root.tree.sha;
      for(let i=0;i<parts.length;i++){
        const page=await get('/git/trees/'+tree);
        if(page?.sha!==tree||page.truncated!==false||!Array.isArray(page.tree))return null;
        const matches=page.tree.filter(row=>row.path===parts[i]);
        if(matches.length!==1||!sha.test(matches[0].sha||''))return null;
        const row=matches[0];
        if(i===parts.length-1)return {type:row.type,mode:row.mode,sha:row.sha};
        if(row.type!=='tree'||row.mode!=='040000')return null;
        tree=row.sha;
      }
      return null;
    },
    compare: (base, head) => get('/compare/' + base + '...' + head + '?per_page=100'),
  };
}

// Compare the actual macOS job definition, not the unrelated workflow paths.
// The immutable tested BASE still determines when this optional job is required.
// Changing trigger globs alone cannot turn a deliberately skipped macOS job into
// a phantom failure, but any edit to its guard, platform or steps is refused.
function trustedMandalaMacosJob(workflow) {
  if (typeof workflow !== 'string') return null;
  const header = '\n  voice-webkit-macos:\n';
  const index = workflow.indexOf(header);
  if (index < 0 || workflow.indexOf(header, index + header.length) >= 0) return null;
  const source = workflow.slice(index + 1);
  // Compare to the next job definition. Top-level workflow metadata comes
  // before jobs: in the current supported schema.
  const rest = source.slice(header.length - 1);
  const boundary = /^  [a-z][a-z0-9_-]*:[ \t]*(?:#.*)?$/m.exec(rest);
  const end = boundary ? boundary.index : rest.length;
  return source.slice(0, header.length - 1 + end).trimEnd();
}

// A skipped macOS job is neutral only when BASE's unchanged job guard excludes
// this exact branch and no encoded-media/voice source is modified.
export function optionalMandalaMacosSkip(files, branch, changed) {
  const name = '.github/workflows/holistic-support-mandala.yml';
  const source = files?.base?.get(name);
  const candidate = files?.current?.get(name);
  const baseJob = trustedMandalaMacosJob(source);
  const candidateJob = trustedMandalaMacosJob(candidate);
  // The BASE macOS job may acquire exactly one REQUIRED cheap prerequisite.
  // A skipped WebKit job remains neutral only when the BASE branch predicate
  // itself excludes this PR; the preflight cannot alter its guard or steps.
  // Browser-only acceptance assertions do not change voice or MP4 runtime.
  // They remain covered by Core and focused Mandala tests; an unchanged
  // trusted BASE branch predicate decides whether macOS is even scheduled.
  // Preserve strict macOS enforcement for voice, codec and export source.
  const withRequiredPreflight = baseJob?.replace(
    /^(    if: .+)\n(    runs-on: macos-15)$/m,
    '$1\n    needs: [webkit_preflight]\n$2');
  const readyPreflight = typeof candidate === 'string' &&
    /^  webkit_preflight:\n    if: \$\{\{ github\.event_name != 'pull_request' \|\| github\.event\.pull_request\.draft == false \}\}$/m.test(candidate);
  const trustedMacosJob = baseJob === candidateJob ||
    (readyPreflight && withRequiredPreflight !== baseJob && withRequiredPreflight === candidateJob);
  if (!baseJob || !trustedMacosJob ||
      typeof branch !== 'string' || !branch || !Array.isArray(changed) ||
      changed.some(path => typeof path !== 'string' ||
        /^(?:app\/api\/holistic-support\/voice\/|lib\/mandala\/(?:voice|wav|affirmation|media-record|video-export|recording|webcodecs|audio|codec|mp4)|components\/mandala-(?:affirmation-voice|cloud-voice)|scripts\/benchmarking\/first-video-live-export\.mjs$)/.test(path))) return false;
  const guard = source.match(/^  voice-webkit-macos:\n    if: \$\{\{ (.+) \}\}$/m)?.[1];
  const sourceGuard = "github.event_name == 'pull_request' && github.event.pull_request.draft == false && needs.webkit_preflight.outputs.media_required == 'true'";
  if(guard===sourceGuard) {
    // The required macOS decision is derived only from TESTED BASE. Any PR
    // that alters the preflight, the workflow or physical media cannot waive.
    const preflight=yaml=>{
      if(typeof yaml!=='string')return null;
      const start=yaml.indexOf('\n  webkit_preflight:\n');
      const end=yaml.indexOf('\n  voice-webkit-macos:\n');
      return start>=0&&end>start?yaml.slice(start,end):null;
    };
    return !changed.includes(name) && preflight(source)!==null &&
      preflight(source)===preflight(candidate) &&
      !requiresRealMediaWebKit(changed.map(filename=>({filename,status:'M'})));
  }
  const fixed = "github.event_name == 'pull_request' && github.event.pull_request.draft == false && (";
  if (!guard?.startsWith(fixed) || !guard.endsWith(')')) return false;
  const predicates = guard.slice(fixed.length, -1).split(' || ');
  // Bound the immutable BASE-owned literal list, including newly required
  // WebKit branch routes (24 in BASE, 25 after fix/montage-audio). No dynamic
  // expressions, changed macOS job, or encoded-media skip gains permission.
  if (!predicates.length || predicates.length > 32) return false;
  // Trusted BASE guards may include literal startsWith prefixes and one
  // literal exact branch. Reject every computed or unknown expression.
  const rules = predicates.map(item => {
    const prefix = item.match(/^startsWith\(github\.head_ref, '([a-z][a-z0-9/-]+)'\)$/)?.[1];
    if (prefix) return {kind:'prefix', value:prefix};
    const exact = item.match(/^github\.head_ref == '([a-z][a-z0-9/-]+)'$/)?.[1];
    return exact ? {kind:'exact', value:exact} : null;
  });
  if (rules.some(rule => !rule)) return false;
  return !rules.some(rule => rule.kind === 'prefix'
    ? branch.startsWith(rule.value) : branch === rule.value);
}


/**
 * Only the unmodified, BASE-owned Profile Axis workflow may skip its one
 * writer-only job on unrelated source branches. Its main axis suite is still
 * mandatory, and a changed workflow/guard or the writer's own branch fails
 * closed. Generic branch predicates remain disallowed by trustedConditionalJobs.
 */
export function optionalProfileWriterSkip(files, branch) {
  const name = '.github/workflows/hh-profile-axis-matching.yml';
  const source = files?.base?.get(name);
  const candidate = files?.current?.get(name);
  // The selective-workflow migration can replace this owner's YAML self-trigger
  // with the reviewed shared contract. The only approved exception is this
  // exact one-line swap: job guards, permissions and every other line remain
  // byte-identical to immutable production BASE.
  const oldTrigger = "      - '.github/workflows/hh-profile-axis-matching.yml'";
  const migrationTrigger = "      - 'tests/ci-pr-selective-workflows.test.mjs'";
  const approvedMigration = typeof source === 'string' && typeof candidate === 'string' &&
    source.split(oldTrigger).length === 2 && !source.includes(migrationTrigger) &&
    candidate === source.replace(oldTrigger, migrationTrigger);
  if (typeof source !== 'string' || typeof candidate !== 'string' ||
      (source !== candidate && !approvedMigration) ||
      typeof branch !== 'string' || !branch ||
      (branch === 'feat/meditation-writer-device-voice-v1-20261030' ||
       branch === 'fix/ci-ffmpeg-verified-github-asset-20261105')) return false;
  const onlyWriter = [
    '  writer-practical-focused:',
    "    if: ${{ github.event_name == 'pull_request' && (github.event.pull_request.base.ref == 'codex/holistic-intelligence-core-20261029' || github.event.pull_request.base.ref == 'codex/public-book-library') && (github.head_ref == 'feat/meditation-writer-device-voice-v1-20261030' || github.head_ref == 'fix/ci-ffmpeg-verified-github-asset-20261105') }}",
    '    runs-on: ubuntu-24.04',
  ].join('\n');
  const requiredAxis = [
    '  axis-unit-types-build:',
    "    if: ${{ github.event_name != 'pull_request' || github.event.pull_request.draft == false }}",
  ].join('\n');
  return source.split(onlyWriter).length === 2 &&
    source.split(requiredAxis).length === 2;
}

// Loose BASE is permitted only for recognizable, non-sensitive source paths.
// A surprising path, CI/policy change, credential-related name, private-data
// surface, API, or billing/security feature retains fresh production-base
// matching. This is deliberately independent of FAST UI routing: normal
// application code still requires Core and all applicable specialist checks.
export function requiresCurrentProductionBase(changed) {
  if (!Array.isArray(changed) || changed.length === 0) return true;
  const ordinaryRoots = /^(?:app|components|lib|tests|public|content|data|docs)\//;
  // Browser, video and unit acceptance helpers are NOT production runtime.
  // Their filenames may mention voice, export, codec or chat; that does not
  // turn an otherwise public PR into a stale-base security change. A real
  // encoded-file/WebKit Specialist remains mandatory based on changed files.
  // Keep CI/release, auth, patient/privacy, payment and credential QA strict.
  const testOnlyAcceptance = file =>
    (/^tests\/[a-z0-9._/-]+\.test\.(?:mjs|cjs|js|ts|tsx)$/i.test(file) ||
     /^scripts\/(?:verify-[a-z0-9._/-]+|benchmarking\/[a-z0-9._/-]+)\.mjs$/i.test(file)) &&
    !/(?:^|[\/_.-])(?:ci|workflow|policy|release|deploy|deployment|vercel|config|admin|api|auth|authorization|account|billing|booking|cabinet|checkout|client|consent|credential|crm|database|identity|login|medical|patient|payment|private|privacy|rls|secret|security|session|storage|supabase|token|wallet)(?:$|[\/_.-])/i.test(file);
  // This exact synthetic PUBLIC Services browser verifier is test-only:
  // it cannot change Next runtime, payment handlers, private data or consent.
  // A mixed PR containing any sensitive source still retains the strict base.
  const publicSourceAcceptanceHarness = file =>
    file === 'scripts/verify-public-services-production.mjs';
  const sensitiveName = /(?:^|[\/_.-])(?:account|admin|api|auth|billing|booking|cabinet|chat|checkout|client|consent|conversation|credential|crm|database|health|identity|inbox|login|medical|message|messages|messaging|migration|patient|payment|private|privacy|profile|rls|secret|security|session|storage|supabase|token|wallet)(?:$|[\/_.-])/i;
  const sensitiveRoots = /^(?:app\/(?:\[[^/]+\]\/)?api\/|app\/(?:\[[^/]+\]\/)?app\/|components\/app\/|lib\/(?:app|assessments|ia|practitioners)\/|docs\/operations\/|docs\/billing\/|docs\/payments\/)/i;
  return changed.some(file =>
    typeof file !== 'string' ||
    (!ordinaryRoots.test(file) && !testOnlyAcceptance(file) && !publicSourceAcceptanceHarness(file)) ||
    file.split('/').some(segment => segment === '.' || segment === '..' || segment === '') ||
    (!testOnlyAcceptance(file) && sensitiveName.test(file)) ||
    /^tests\/(?:ci-|workflow-|required-gate-|pr-fast-lane)/i.test(file) ||
    sensitiveRoots.test(file)
  );
}

// Verified one-time owner selector migration: changing a path filter alone
// cannot change runtime, permissions or job bodies. A rising production BASE
// must not turn an otherwise green CI-maintenance PR red. This exception is
// used only with exact status rows from the immutable GitHub test-merge diff.
const OPTIONAL_SELECTOR_OWNERS = new Set([".github/workflows/admin-seo-dashboard.yml",".github/workflows/dao-iching-library.yml",".github/workflows/hh-benchmark-program.yml",".github/workflows/hh-benchmark-public-browser.yml",".github/workflows/hh-course-presets.yml",".github/workflows/hh-direct-video-notes.yml",".github/workflows/hh-energywork-ai.yml",".github/workflows/hh-event-referral-contract.yml",".github/workflows/hh-first-video-live-export.yml",".github/workflows/hh-growth-journey.yml",".github/workflows/hh-growth-studio.yml",".github/workflows/hh-home-conversation.yml",".github/workflows/hh-ideas-coaching-public.yml",".github/workflows/hh-live-audio-ci.yml",".github/workflows/hh-live-seo-audit.yml",".github/workflows/hh-personal-coaching-session.yml",".github/workflows/hh-public-performance-audit.yml",".github/workflows/hh-salesbot-remaster-feature.yml",".github/workflows/hh-sitemap-runtime-assets.yml",".github/workflows/hh-static-image-cost-guard.yml",".github/workflows/hh-support-guided-recommendations.yml",".github/workflows/hh-video-feature-lab.yml",".github/workflows/holistic-house-native.yml",".github/workflows/holistic-house-ocean-audio.yml",".github/workflows/library-public-feed.yml",".github/workflows/mentor-community-acceptance.yml",".github/workflows/practice-google-browser.yml",".github/workflows/practice-material-previews.yml",".github/workflows/practice-visual-browser.yml"]);
const OPTIONAL_SELECTOR_OLD = "      - 'tests/ci-pr-selective-workflows.test.mjs'";
const OPTIONAL_SELECTOR_NEW = "      - 'docs/operations/CI_OWNER_ROUTE_MIGRATION_20261104.md'";
const OPTIONAL_SELECTOR_GUARD = '.github/workflows/hh-pr-sweep-guard.yml';
const OPTIONAL_SELECTOR_MARKER = 'docs/operations/CI_OWNER_ROUTE_MIGRATION_20261104.md';
const OPTIONAL_SELECTOR_TESTS = new Set(['tests/ci-pr-selective-workflows.test.mjs',
  'tests/growth-studio-benchmark-quick-compose.test.mjs']);
export function verifiedOptionalOwnerSelectorMigration(files, rows) {
  if (!(files?.base instanceof Map) || !(files?.current instanceof Map) ||
      !Array.isArray(rows) || rows.length < 3 || rows.length > 34) return false;
  let owners = 0, marker = 0;
  const seen = new Set();
  for (const row of rows) {
    const {filename: path, status} = row || {};
    if (typeof path !== 'string' || seen.has(path) || row.previous_filename) return false;
    seen.add(path);
    if (OPTIONAL_SELECTOR_OWNERS.has(path)) {
      const original = files.base.get(path), candidate = files.current.get(path);
      if (status !== 'M' || typeof original !== 'string' ||
          original.split(OPTIONAL_SELECTOR_OLD).length !== 2 ||
          original.includes(OPTIONAL_SELECTOR_NEW) ||
          candidate !== original.replace(OPTIONAL_SELECTOR_OLD,OPTIONAL_SELECTOR_NEW)) return false;
      owners++;
      continue;
    }
    if (path === OPTIONAL_SELECTOR_GUARD) {
      const original = files.base.get(path), candidate = files.current.get(path);
      if (status !== 'M' || typeof original !== 'string' ||
          original.split(OPTIONAL_SELECTOR_OLD).length !== 2 ||
          original.includes(OPTIONAL_SELECTOR_NEW) ||
          candidate !== original.replace(OPTIONAL_SELECTOR_OLD,
            OPTIONAL_SELECTOR_OLD + '\n' + OPTIONAL_SELECTOR_NEW)) return false;
      continue;
    }
    if (path === OPTIONAL_SELECTOR_MARKER && status === 'A') { marker++; continue; }
    if (OPTIONAL_SELECTOR_TESTS.has(path) && status === 'M') continue;
    return false; // no runtime, checkout, auth, dependency, mixed or unknown changes
  }
  return owners >= 1 && marker === 1;
}
// A precise PR state reason is actionable; a generic HEAD/BASE message is not.
// Keep the fail-closed prefix for existing consumers and expose the precise cause.
export function classifyPrState(pr, ctx, requireCurrentBase = false) {
  if (!pr || pr.number !== ctx.number) return 'WRONG_PR_NUMBER';
  if (pr.state !== 'open') return 'PR_NOT_OPEN';
  if (pr.draft) return 'PR_DRAFT';
  if (pr.head?.sha !== ctx.head) return 'PR_HEAD_CHANGED';
  if (!/^[0-9a-f]{40}$/i.test(pr.base?.sha || '')) return 'INVALID_BASE_SHA';
  if (pr.base?.ref !== TARGET) return 'WRONG_PRODUCTION_TARGET';
  if (pr.base?.repo?.full_name !== ctx.repo || pr.head?.repo?.full_name !== ctx.repo) return 'WRONG_REPOSITORY';
  if (requireCurrentBase && pr.base.sha !== ctx.base) return 'PRODUCTION_BASE_CHANGED';
  if (pr.mergeable === false || pr.mergeable_state === 'dirty') return 'MERGE_CONFLICT';
  return null;
}

// A protected target advance can temporarily make GitHub mergeability null.
// This helper is read-only, bounded, and never accepts an unproven target.
export async function awaitPositiveMergeability(api, ctx, target, sleep = delay, staleMerge = null) {
  for (const wait of [1000, 2000, 4000]) {
    await sleep(wait);
    const fresh = await api.pr(ctx.number);
    assertSame(fresh, ctx, false);
    if (await api.target() !== target) return null;
    if (fresh.mergeable === true) {
      if (staleMerge && fresh.merge_commit_sha === staleMerge) continue;
      if (!staleMerge && fresh.base.sha === target) return fresh;
      // GitHub's PR base snapshot may lag even its own freshly computed
      // merge commit. Accept the exact two-parent merge proof, not a guess
      // from a stale snapshot. The final gate still checks full base impact.
      if (typeof api.commit === 'function' &&
          /^[0-9a-f]{40}$/.test(fresh.merge_commit_sha || '')) {
        let proof;
        try { proof = await api.commit(fresh.merge_commit_sha); }
        catch { /* A missing/recomputed merge commit remains unproven. */ }
        if (proof?.sha === fresh.merge_commit_sha &&
            Array.isArray(proof.parents) && proof.parents.length === 2 &&
            proof.parents[0]?.sha === target &&
            proof.parents[1]?.sha === ctx.head) {
          // Close the race while the immutable commit was read. Do not
          // return evidence for a target that has already moved again.
          if (await api.target() !== target) return null;
          console.log('CI_MERGEABILITY_SNAPSHOT_RECOVERED: verified exact GitHub merge parents');
          return fresh;
        }
      }
    }
    if (fresh.mergeable !== null && fresh.mergeable !== true) return null;
  }
  return null;
}


// A complete protected diff can justify refreshing GitHub mergeability.
// Approval still requires identical trees and both exact merge parents.
function canCompareProtectedMergeTrees(ctx,target,compare,changedRows,testedMerge) {
  const sha=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x);
  if(![ctx?.head,ctx?.base,target,testedMerge].every(sha)||target===ctx.base||
     compare?.status!=='ahead'||compare.base_commit?.sha!==ctx.base||
     compare.merge_base_commit?.sha!==ctx.base||compare.behind_by!==0||
     !Number.isSafeInteger(compare.ahead_by)||compare.ahead_by<1||compare.ahead_by>99||
     compare.total_commits!==compare.ahead_by||!Array.isArray(compare.commits)||
     compare.commits.length!==compare.ahead_by||!compare.commits.every(c=>sha(c?.sha))||
     compare.commits.at(-1)?.sha!==target||!Array.isArray(compare.files)||
     !compare.files.length||compare.files.length>=300||
     !Array.isArray(changedRows)||!changedRows.length||changedRows.length>=3000)return false;
  const validPath=p=>typeof p==='string'&&p.length>0&&p.length<=512&&
     !/[\x00-\x1f\x7f\\]/.test(p)&&!p.split('/').some(s=>!s||s==='.'||s==='..');
  const candidate=new Map();
  for(const row of changedRows){
    if(!validPath(row?.filename)||candidate.has(row.filename)||row.previous_filename)return false;
    candidate.set(row.filename,row.status);
  }
  const seen=new Set();
  for(const row of compare.files){
    const p=row?.filename;
    if(!validPath(p)||seen.has(p)||row.previous_filename||
       !['added','modified'].includes(row.status)||
       !['A','M','added','modified'].includes(candidate.get(p))||
       !/^(?:app|components|lib|tests|public|content|data|docs)\//.test(p)||
       /^(?:lib\/(?:ci|auth|billing|db|security|supabase)\/|tests\/(?:ci-|pr-fast-lane|required-gate-|workflow-)|docs\/(?:operations|security|billing|payments)\/)/i.test(p)||
       /(?:^|[\/._-])(?:auth|authorization|billing|checkout|consent|credential|database|identity|invoice|medical|migration|password|payment|patient|permission|private|privacy|rls|secret|security|storage|supabase|token|wallet)(?:$|[\/._-])/i.test(p)||
       /(?:^|\/)(?:AGENTS\.md|package(?:-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|(?:next|eslint|tsconfig|middleware|vercel|layout|template|globals|global-error)(?:\.[^/]+)+)$/i.test(p))
      return false;
    seen.add(p);
  }
  return true;
}

// Preserve the original successful Core and Specialist jobs. Only the live
// checkout identity is revalidated, within the final protected-base bracket.
export async function verifiedEquivalentProtectedMergeTree(api,ctx,live,target,compare,changedRows,testedMerge) {
  const sha=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x);
  if(!sha(live?.merge_commit_sha)||live.merge_commit_sha===testedMerge||
     live.mergeable!==true||live.mergeable_state==='dirty'||live.state!=='open'||live.draft||
     live.number!==ctx?.number||live.head?.sha!==ctx.head||
     live.head?.repo?.full_name!==ctx.repo||live.base?.repo?.full_name!==ctx.repo||
     live.base?.ref!=='codex/public-book-library'||typeof api?.commit!=='function'||
     !canCompareProtectedMergeTrees(ctx,target,compare,changedRows,testedMerge))return false;
  try {
    const [oldMerge,newMerge]=await Promise.all([api.commit(testedMerge),api.commit(live.merge_commit_sha)]);
    const match=(c,id,b)=>c?.sha===id&&sha(c.tree?.sha)&&Array.isArray(c.parents)&&
      c.parents.length===2&&c.parents[0]?.sha===b&&c.parents[1]?.sha===ctx.head;
    return match(oldMerge,testedMerge,ctx.base)&&match(newMerge,live.merge_commit_sha,target)&&
      oldMerge.tree.sha===newMerge.tree.sha;
  } catch {return false;}
}

// A final gate reads the protected target before and after the impact proof.
// If it moved in that tiny window, repeat ONLY the read-only freshness proof.
// Keep the exact same executed Core/Specialist evidence and never retry a
// confirmed source failure or a changed PR HEAD as a harmless base advance.
export async function verifyStableProtectedBase(api, ctx, verify, initialPr, sleep = delay) {
  let live = initialPr;
  const isBaseError = error => String(error?.message || error).includes(
    'PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED');
  for (let attempt=0; attempt<4; attempt++) {
    const target = await api.target();
    let failure;
    try { await verify(live, true, target); }
    catch (error) { if (!isBaseError(error)) throw error; failure=error; }
    const after = await api.target();
    if (after === target) {
      if (failure) throw failure;
      return target;
    }
    console.log('CI_FINAL_BASE_RETRY: protected target advanced during freshness proof; retain executed jobs');
    if (attempt<3) {
      await sleep(250*(attempt+1));
      live=await api.pr(ctx.number);
      assertSame(live,ctx,false);
    }
  }
  throw Error('PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED');
}

// Advisory only: identify a moving target early without cancelling actual
// required specialists, or making a preliminary result a merge authorization.
export async function observeProtectedBaseDrift(api, ctx, changed, previous) {
  try {
    const target=await api.target();
    if (!/^[0-9a-f]{40}$/.test(target || '') || target===previous) return previous;
    if (target===ctx.base) return target;
    const diff=await api.compare(ctx.base,target);
    const rows=Array.isArray(diff?.files)?diff.files:[];
    const paths=new Set(changed);
    console.log('CI_BASE_ADVANCE_PREVIEW:'+JSON.stringify({
      tested_base:ctx.base,observed_base:target,head:ctx.head,
      compare_status:diff?.status??null,ahead_by:diff?.ahead_by??null,
      reported_file_rows:rows.length,overlap:rows.filter(row=>paths.has(row?.filename)||
        paths.has(row?.previous_filename)).map(row=>row.filename).slice(0,30),
      target_paths:rows.slice(0,30).map(row=>row?.filename),advisory_only:true,
    }));
    return target;
  } catch { return previous; } // final authoritative proof still fails closed
}

function assertSame(pr, ctx, requireCurrentBase = false) {
  const reason = classifyPrState(pr, ctx, requireCurrentBase);
  if (reason) throw Error('PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:' + reason);
}

// These broad domain/browser diagnostics remain visible in Actions. Only a
// proven FAST presentation change may stop waiting for an unchanged BASE copy.
const FAST_ADVISORY_WORKFLOWS = new Set([
  '.github/workflows/hh-public-services-production.yml',
  '.github/workflows/hh-app-r1.yml',
  '.github/workflows/hh-app-browser.yml',
  '.github/workflows/ia-v2.yml',
  '.github/workflows/opora-module-ci.yml',
  '.github/workflows/site-video-browser.yml',
  '.github/workflows/hh-benchmark-public-browser.yml',
]);

// Load only the BASE-pinned parser, without PR dependencies or npm scripts.
// A failed install never waives checks: callers fall back to STRICT.
export function loadTrustedTypescript(base) {
  if (!/^[0-9a-f]{40}$/.test(base || '')) return null;
  let dir;
  try {
    const read=path=>execFileSync('git',['show',base+':'+path],{encoding:'utf8',maxBuffer:100_000,stdio:['ignore','pipe','pipe']});
    const manifest=read('lib/ci/fast-ui-parser/package.json');
    const lock=read('lib/ci/fast-ui-parser/parser-lock.json');
    const pkg=JSON.parse(manifest), parsed=JSON.parse(lock);
    const entry=parsed.packages?.['node_modules/typescript'];
    if (Object.keys(pkg).sort().join(',') !== 'dependencies,name,private,version' ||
        pkg.name !== 'hh-fast-ui-parser' || pkg.private !== true || pkg.version !== '1.0.0' ||
        JSON.stringify(pkg.dependencies) !== JSON.stringify({typescript:'5.9.3'}) ||
        JSON.stringify(parsed.packages?.['']?.dependencies) !== JSON.stringify({typescript:'5.9.3'}) ||
        Object.keys(parsed.packages || {}).sort().join(',') !== ',node_modules/typescript' ||
        entry?.version !== '5.9.3' || entry.resolved !== 'https://registry.npmjs.org/typescript/-/typescript-5.9.3.tgz' ||
        entry.integrity !== 'sha512-jl1vZzPDinLr9eUt3J/t7V6FgNEw9QjvBPdysz9KfQDD41fQrC2Y4vKQdiaUpFT4bXlb1RHhLpp8wtm6M5TgSw==') return null;
    dir=mkdtempSync(join(tmpdir(),'hh-ci-ui-parser-'));
    writeFileSync(join(dir,'package.json'),manifest,{mode:0o600});
    writeFileSync(join(dir,'package-lock.json'),lock,{mode:0o600});
    const env={PATH:process.env.PATH || '/usr/bin:/bin',CI:'true',npm_config_userconfig:join(dir,'user.npmrc'),
      npm_config_globalconfig:join(dir,'global.npmrc'),npm_config_cache:join(dir,'cache')};
    execFileSync('npm',['ci','--ignore-scripts','--no-audit','--no-fund'],
      {cwd:dir,env,timeout:45_000,maxBuffer:1_000_000,stdio:['ignore','pipe','pipe']});
    return createRequire(join(dir,'package.json'))('typescript');
  } catch {
    console.warn('Trusted UI parser unavailable; routing this change to STRICT.');
    return null;
  }
  finally { if (dir) rmSync(dir,{recursive:true,force:true}); }
}

export function trustedAdditiveActionlint(base, current) {
  if (typeof base !== 'string' || typeof current !== 'string') return false;
  if (base === current) return true;
  const additions = [
    "      - 'tests/ci-stale-run-deduplication.test.mjs'\n",
    "          node --test tests/ci-stale-run-deduplication.test.mjs\n",
  ];
  if (additions.some(line => current.split(line).length !== 2)) return false;
  let restored = current;
  for (const line of additions) restored = restored.replace(line, '');
  return restored === base;
}


// General, read-only prior HEAD evidence for every applicable Specialist.
// An exact SHA change alone does not invalidate a previously tested tree.
// This is NOT a path-name or status-copy waiver: identical proposed merge
// trees, identical source or pure incorporation of the tested protected BASE,
// same protected base, immutable run/attempt identity,
// actual successful Core + unified gate, and its complete executed-job
// receipt are mandatory. No candidate workflow may authorize its own reuse.
const PRIOR_SHA=/^[0-9a-f]{40}$/;
const PRIOR_CORE='.github/workflows/hh-pr-core-release.yml';
const priorLines=log=>typeof log==='string'&&log.length<=24*1024*1024
  ?log.split(/\r?\n/).map(line=>line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z[ \t]+/,'').trim()):[];
function priorCheckout(lines,sha) {
  const positions=lines.flatMap((line,i)=>line==='[command]/usr/bin/git log -1 --format=%H'?[i]:[]);
  return positions.length===1&&lines[positions[0]+1]===sha;
}

// Reuse all Specialists for a pure incorporation of the ALREADY tested
// protected base when the old and new proposed merge trees are identical.
// A two-parent source merge alone does not prove equivalence: the resulting
// source tree must equal the current proposed checkout and the old checkout.
export function verifiedEquivalentHeadTrees(ctx,old,current,merge,before) {
  if(![ctx.head,ctx.previousHead,ctx.base,ctx.merge,old?.tree?.sha,current?.tree?.sha,
    merge?.tree?.sha,before?.tree?.sha].every(x=>PRIOR_SHA.test(x||''))||
    old.sha!==ctx.previousHead||current.sha!==ctx.head||merge.sha!==ctx.merge||
    merge.parents?.length!==2||merge.parents[0]?.sha!==ctx.base||
    merge.parents[1]?.sha!==ctx.head||before.parents?.length!==2||
    before.parents[0]?.sha!==ctx.base||before.parents[1]?.sha!==ctx.previousHead||
    before.tree.sha!==merge.tree.sha)return false;
  if(old.tree.sha===current.tree.sha)return true;
  return current.parents?.length===2&&current.parents[0]?.sha===ctx.previousHead&&
    current.parents[1]?.sha===ctx.base&&current.tree.sha===merge.tree.sha;
}

export async function verifiedPriorSpecialistEvidence(api,ctx,pr,files,expected) {
  const none=new Map();
  if(![ctx.head,ctx.previousHead,ctx.base,ctx.merge].every(x=>PRIOR_SHA.test(x||''))||
     ctx.head===ctx.previousHead||!Array.isArray(expected)||!expected.length||
     files.base?.get(PRIOR_CORE)!==files.current?.get(PRIOR_CORE)||
     typeof files.base?.get(PRIOR_CORE)!=='string'||
     !['commit','runs','runsForWorkflow','attemptJobs','jobLog'].every(k=>typeof api[k]==='function'))return none;
  try{
    const commit=async sha=>{
      const c=await api.commit(sha);
      if(c?.sha!==sha||!PRIOR_SHA.test(c.tree?.sha||''))throw Error('UNVERIFIED_PRIOR_TREE');
      return c;
    };
    const [old,current,merge]=await Promise.all([commit(ctx.previousHead),commit(ctx.head),commit(ctx.merge)]);
    const sameSource=old.tree.sha===current.tree.sha;
    const incorporatedBase=current.parents?.length===2&&
      current.parents[0]?.sha===ctx.previousHead&&current.parents[1]?.sha===ctx.base&&
      current.tree.sha===merge.tree.sha;
    if((!sameSource&&!incorporatedBase)||merge.parents?.length!==2||
       merge.parents[0]?.sha!==ctx.base||merge.parents[1]?.sha!==ctx.head)return none;
    const runs=await api.runsForWorkflow(ctx.previousHead,PRIOR_CORE);
    if(!Array.isArray(runs)||runs.length>100)return none;
    const run=runs.filter(x=>x.event==='pull_request'&&x.head_sha===ctx.previousHead&&
      x.head_branch===pr.head.ref&&x.head_repository?.full_name===ctx.repo&&
      String(x.path||'').split('@')[0]===PRIOR_CORE&&
      Number.isSafeInteger(x.id)&&x.id>0&&Number.isSafeInteger(x.run_attempt)&&x.run_attempt>0&&
      x.pull_requests?.some(p=>p.number===ctx.number&&p.base?.ref===TARGET))
      .sort((a,b)=>b.id-a.id||b.run_attempt-a.run_attempt)[0];
    if(!run||run.status!=='completed'||run.conclusion!=='success')return none;
    const jobs=await api.attemptJobs(run.id,run.run_attempt);
    if(!Array.isArray(jobs)||!jobs.length||jobs.length>100)return none;
    const actual=name=>{
      const found=jobs.filter(j=>j.name===name);
      const j=found[0];
      return found.length===1&&j.status==='completed'&&j.conclusion==='success'&&
        j.run_id===run.id&&Number.isSafeInteger(j.id)&&j.id>0?j:null;
    };
    const core=actual('core-lint-types-build'),gate=actual('hh-merge-check');
    const step=(job,name)=>job?.steps?.filter(x=>x.name===name).length===1&&
      job.steps.some(x=>x.name===name&&x.status==='completed'&&x.conclusion==='success');
    if(!core||!gate||!step(core,'Verify bounded shallow scope ancestry before PR routing')||
       !step(gate,'Pin exact production base for shallow checkout')||
       !step(gate,'Validate exact-head risk and required specialist workflows')||
       !step(gate,'Confirm one-runner Core and independent specialist release evidence'))return none;
    const [coreLog,gateLog]=await Promise.all([api.jobLog(core.id),api.jobLog(gate.id)]);
    const c=priorLines(coreLog),g=priorLines(gateLog);
    const marker=c.filter(line=>line.startsWith('HH_CORE_BUILD_IDENTITY_V1 '));
    if(marker.length!==1)return none;
    const f=marker[0].split(' '),oldMerge=f[4];
    if(f.length!==7||f[1]!==String(ctx.number)||f[2]!==String(run.id)||
       f[3]!==String(run.run_attempt)||!PRIOR_SHA.test(oldMerge||'')||
       f[5]!==ctx.previousHead||f[6]!==ctx.base||!priorCheckout(c,oldMerge)||
       !priorCheckout(g,oldMerge))return none;
    const before=await commit(oldMerge);
    if(!verifiedEquivalentHeadTrees(ctx,old,current,merge,before))return none;
    const receipt=g.filter(line=>line.startsWith('Specialist CI aggregate for PR #'));
    const header='Specialist CI aggregate for PR #'+ctx.number+' head='+ctx.previousHead+' event_base=';
    if(receipt.length!==1||!receipt[0].startsWith(header)||
       !receipt[0].endsWith(' tested_base='+ctx.base)||
       !PRIOR_SHA.test(receipt[0].slice(header.length,header.length+40)))return none;
    const counts=g.filter(line=>/^Verified applicable workflows: \d+$/.test(line));
    if(counts.length!==1)return none;
    const rows=g.map(line=>/^- (\.github\/workflows\/[a-z0-9._-]+\.ya?ml) \(([1-9]\d*) executed jobs; run ([1-9]\d*)\)$/.exec(line)).filter(Boolean);
    // A reused prior receipt never becomes an unlimited chain: only actual
    // executed workflows from a complete original gate qualify.
    if(rows.length!==Number(counts[0].split(': ')[1])||
       new Set(rows.map(x=>x[1])).size!==rows.length)return none;
    // The old unified receipt is not enough if a later attempt of the same
    // Specialist failed. Inspect the actual prior-HEAD inventory once, using
    // the same immutable association/ordering rules as the current gate.
    // Do not synthesize a status or reach behind newer red/pending attempts.
    const inventory=await api.runs(ctx.previousHead);
    if(!Array.isArray(inventory)||inventory.length>1000)return none;
    const oldPr={...pr,head:{...pr.head,sha:ctx.previousHead}};
    const proofState=inspectWorkflowRuns({expected,runs:inventory,pr:oldPr});
    const passed=new Map(proofState.passed.map(x=>[x.path.split('@')[0],x]));
    const result=new Map();
    for(const row of rows){
      const name=row[1],jobs=Number(row[2]),runId=Number(row[3]);
      if(!Number.isSafeInteger(jobs)||!Number.isSafeInteger(runId))return none;
      const actual=passed.get(name);
      if(actual?.id===runId&&Number.isSafeInteger(actual.run_attempt)&&actual.run_attempt>0&&
         expected.includes(name)&&typeof files.base.get(name)==='string'&&
         files.base.get(name)===files.current.get(name))
        result.set(name,{name,run_id:runId,jobs,prior_head:ctx.previousHead,prior_gate_run:run.id,
          prior_run_attempt:actual.run_attempt,...(!sameSource?{proof_mode:'equivalent_merge_tree',prior_merge:oldMerge,tested_merge:ctx.merge,tested_base:ctx.base}: {})});
    }
    return result;
  }catch{return none;}
}

// Never hide a RED or actually running current check. A missing or queued
// duplicate can use the already executed, same-tree proof instead.
export function reusePriorSpecialistState(state,prior) {
  const reusable=new Set([...state.missing,...state.queued.map(x=>x.slice(0,x.lastIndexOf(':')))]
    .filter(name=>prior.has(name)));
  const keep=x=>!reusable.has(x.slice(0,x.lastIndexOf(':')));
  return {...state,missing:state.missing.filter(x=>!reusable.has(x)),
    queued:state.queued.filter(keep),pending:state.pending.filter(keep),
    reused:[...reusable].map(name=>prior.get(name))};
}


// These are independently owned optional product specialists, not mandatory
// Core, security, data, billing, CI/Guard or provider-coaching owners. Their
// root-manifest selector alone does not require a merge to wait when a reviewed
// additive server dependency closure leaves every existing resolution intact.
// No job is declared successful by this rule; its original outcome is advisory.
const PACKAGE_ONLY_ADVISORY_OWNERS = new Set([
  '.github/workflows/hh-static-image-cost-guard.yml',
  '.github/workflows/opora-module-ci.yml',
  '.github/workflows/hh-owner-telegram-video.yml',
  '.github/workflows/hh-live-audio-ci.yml',
  '.github/workflows/holistic-house-native.yml',
]);
export function verifiedIsolatedServerAddition(files,changed) {
  if(!Array.isArray(changed)||
     !changed.includes('package.json')||!changed.includes('package-lock.json')||
     !verifiedAdditiveServerPackageEvidence(files,changed)) return false;
  try {
    const old=JSON.parse(files.baseLock).packages, next=JSON.parse(files.currentLock).packages;
    const added=new Set(Object.keys(next).filter(p=>!Object.hasOwn(old,p)).map(p=>p.slice('node_modules/'.length)));
    if(!added.size) return false;
    // Even an unchanged existing lock row might acquire a formerly absent
    // optional peer. Reject any prior dependency/peer edge into the additions.
    for(const [p,row] of Object.entries(old)) {
      if(!p) continue;
      if(['dependencies','optionalDependencies','peerDependencies'].some(k=>
         Object.keys(row[k]||{}).some(name=>added.has(name)))) return false;
    }
    for(const name of added) {
      const row=next['node_modules/'+name];
      if(!row||row.hasInstallScript||row.link||row.inBundle||row.bin||
         !/^https:\/\/registry\.npmjs\.org\//.test(row.resolved||'')) return false;
    }
  } catch { return false; }
  return true;
}
export function independentPackageOnlyAdvisories(files,changed,expected) {
  const result=new Set();
  if(!Array.isArray(expected)||!verifiedIsolatedServerAddition(files,changed))return result;
  const productPaths=changed.filter(p=>p!=='package.json'&&p!=='package-lock.json');
  // A change to global application/CI execution policy stays strict.
  if(productPaths.some(p=>/^(?:\.github\/actions\/|\.github\/workflows\/hh-pr-core-release\.|lib\/ci\/|scripts\/ci-|next\.config\.|middleware\.|tsconfig\.|eslint\.config\.|vercel\.json$|app\/(?:layout|globals)\.)/i.test(p)))return result;
  for(const path of expected) {
    if(!PACKAGE_ONLY_ADVISORY_OWNERS.has(path)||changed.includes(path))continue;
    const old=files.base.get(path), current=files.current.get(path);
    if(typeof old!=='string'||old!==current)continue;
    try {
      const trigger=parsePrTrigger(old,path);
      if(!trigger?.paths||!matchesTrigger(trigger,['package.json','package-lock.json'],TARGET))continue;
      if(productPaths.length&&matchesTrigger(trigger,productPaths,TARGET))continue;
      result.add(path);
    } catch { /* unknown trigger stays mandatory */ }
  }
  return result;
}


// A shared dispatcher is not a universal trigger when the only source edits
// are confined to existing guarded My Coach branches. Compare every byte
// outside those AST-proven branch bodies; never remove an existing import,
// change a guard or hide shared auth/session/payment routing. A new named
// feature import is allowed only when every reference stays in those bodies.
// This is a routing proof, not a security review of the feature's code.
const COACH_SHARED_DISPATCHER='app/api/app/[...path]/route.js';
const COACH_DEDICATED_ROUTE=/^app\/api\/app\/(?:my-coach|clarity-course)(?:\/[a-z0-9-]+)*\/route\.(?:js|ts)$/i;
const COACH_IMPORT_SOURCE=/^@\/lib\/(?:coaching\/[a-z0-9-]+\.mjs|app\/(?:clarity-course(?:-[a-z0-9-]+)?|coaching-brain)\.js)$/;
export function verifiedCoachDispatcherIsolation(before,after,ts) {
  if(!ts||typeof before!=='string'||typeof after!=='string'||before===after||
     before.length>250_000||after.length>250_000||before.includes('\r')||after.includes('\r'))return false;
  try {
    function parse(source) {
      const ast=ts.createSourceFile('route.js',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
      if(ast.parseDiagnostics.length)return null;
      const bodies=[],names=new Set(),imports=[];
      let invalid=false;
      for(const node of ast.statements) {
        if(ts.isImportDeclaration(node))imports.push({node,text:source.slice(node.getStart(ast),node.end)});
      }
      function visit(node) {
        if(ts.isIfStatement(node)&&ts.isBinaryExpression(node.expression)) {
          const e=node.expression;
          if(e.operatorToken.kind===ts.SyntaxKind.EqualsEqualsEqualsToken&&
             ts.isIdentifier(e.left)&&e.left.text==='joined'&&ts.isStringLiteral(e.right)&&
             /^my-coach\/[a-z0-9/-]+$/.test(e.right.text)) {
            let owner=node.parent;
            while(owner&&!ts.isFunctionLike(owner))owner=owner.parent;
            if(owner&&ts.isFunctionDeclaration(owner)&&owner.name?.text==='handle'&&
               ts.isBlock(node.parent)&&ts.isBlock(node.thenStatement)&&!node.elseStatement) {
              if(names.has(e.right.text)){invalid=true;return;}
              names.add(e.right.text);
              bodies.push({start:node.thenStatement.getStart(ast)+1,end:node.thenStatement.end-1});
              return;
            }
          }
        }
        ts.forEachChild(node,visit);
      }
      visit(ast);
      return invalid||!bodies.length?null:{ast,bodies,imports,names,source};
    }
    const a=parse(before),b=parse(after);
    if(!a||!b||a.names.size!==b.names.size||[...a.names].some(x=>!b.names.has(x)))return false;
    const originalImports=new Set(a.imports.map(x=>x.text)),remove=[],addedNames=new Set();
    for(const entry of b.imports) {
      if(originalImports.has(entry.text))continue;
      const n=entry.node,c=n.importClause,bindings=c?.namedBindings;
      const start=n.getStart(b.ast);
      if(!ts.isStringLiteral(n.moduleSpecifier)||!COACH_IMPORT_SOURCE.test(n.moduleSpecifier.text)||
         !c||c.isTypeOnly||c.name||!bindings||!ts.isNamedImports(bindings)||
         !bindings.elements.length||n.attributes||entry.text.includes('\n')||
         (start>0&&after[start-1]!=='\n')||after[n.end]!=='\n')return false;
      for(const el of bindings.elements) {
        if(el.isTypeOnly||el.propertyName||addedNames.has(el.name.text))return false;
        addedNames.add(el.name.text);
      }
      remove.push({start,end:n.end+1});
    }
    const inRange=(pos,range)=>range.start<=pos&&pos<range.end;
    const used=new Set();let outside=false;
    function check(node) {
      if(ts.isIdentifier(node)&&addedNames.has(node.text)) {
        const pos=node.getStart(b.ast);
        if(!remove.some(r=>inRange(pos,r))) {
          if(!b.bodies.some(r=>inRange(pos,r)))outside=true;
          else used.add(node.text);
        }
      }
      ts.forEachChild(node,check);
    }
    check(b.ast);
    if(outside||used.size!==addedNames.size)return false;
    function project(info,extra) {
      const spans=[...info.bodies.map(r=>({...r,value:'<MY_COACH_BODY>'})),
        ...extra.map(r=>({...r,value:''}))].sort((x,y)=>y.start-x.start);
      let text=info.source,last=text.length;
      for(const range of spans) {
        if(range.start<0||range.end>last||range.start>range.end)return null;
        text=text.slice(0,range.start)+range.value+text.slice(range.end);
        last=range.start;
      }
      return text;
    }
    const left=project(a,[]),right=project(b,remove);
    return left!==null&&left===right;
  } catch{return false;}
}

const DISPATCHER_ADVISORY_OWNERS=new Set([
  '.github/workflows/hh-energywork-ai.yml',
  '.github/workflows/practitioner-presentations.yml',
  '.github/workflows/practice-visual-browser.yml',
  '.github/workflows/practice-visual-services.yml',
  '.github/workflows/practice-google-browser.yml',
  '.github/workflows/hh-profile-axis-matching.yml',
]);
// These public browser suites overlap both the catch-all API selector and
// (for storefront) root-lock routing. Compose both existing independent proofs
// rather than requiring either alone to cover the entire mixed PR.
const PUBLIC_COMPOSED_ADVISORY_OWNERS=new Map([
  ['.github/workflows/hh-public-services-production.yml',[
    '.github/workflows/hh-app-browser.yml','.github/workflows/hh-billing-isolated.yml']],
  ['.github/workflows/site-video-browser.yml',[
    '.github/workflows/hh-app-browser.yml','.github/workflows/hh-private-audio-e2e.yml']],
]);
const ROOT_MANIFEST=/^(?:package\.json|package-lock\.json)$/;
const PRIVATE_COACH_GATE_OWNERS=[
  '.github/workflows/hh-personal-coaching-session.yml',
  '.github/workflows/hh-app-r1.yml',
  '.github/workflows/ia-v2.yml',
];
export function independentDispatcherAdvisories(files,rows,expected,readSource,ts) {
  const result=new Set();
  if(!Array.isArray(rows)||!rows.length||rows.some(row=>typeof row?.filename!=='string'||row.previous_filename||
      !['M','A','modified','added'].includes(row.status))||
     new Set(rows.map(r=>r.filename)).size!==rows.length||!Array.isArray(expected)||
     !PRIVATE_COACH_GATE_OWNERS.every(name=>expected.includes(name))||
     !/^[0-9a-f]{40}$/.test(files.testedMergeSha||'')||
     !rows.some(r=>r.filename===COACH_SHARED_DISPATCHER&&['M','modified'].includes(r.status)))return result;
  const changed=rows.map(r=>r.filename);
  // Shared application/auth, security, payments, native and global release
  // controls never inherit a route-local exemption.
  if(changed.some(p=>/^(?:\.github\/(?:actions\/|workflows\/(?!hh-personal-coaching-session\.yml$))|lib\/(?:ci\/|security\/|commerce\/|checkout\/|academy\/|practitioners\/)|lib\/app\/(?:auth|session|config|repository)(?:[./-]|$)|app\/api\/(?:auth|payments)\/|app\/(?:layout|globals)\.|components\/app\/app-workspace\.|scripts\/ci-|next\.config\.|middleware\.|tsconfig\.|eslint\.config\.|vercel\.json$)/i.test(p)))return result;
  try{
    if(!verifiedCoachDispatcherIsolation(readSource('base',COACH_SHARED_DISPATCHER),
      readSource('merge',COACH_SHARED_DISPATCHER),ts))return result;
    const sharedPaths=changed.filter(p=>p===COACH_SHARED_DISPATCHER||COACH_DEDICATED_ROUTE.test(p));
    const remaining=changed.filter(p=>!sharedPaths.includes(p));
    for(const name of expected) {
      const composed=PUBLIC_COMPOSED_ADVISORY_OWNERS.get(name);
      if((!DISPATCHER_ADVISORY_OWNERS.has(name)&&!composed)||changed.includes(name))continue;
      let unaffected=remaining;
      if(composed){
        if(!composed.every(owner=>expected.includes(owner)))continue;
        // Keep shared payment, booking, identity and media contracts mandatory.
        // Coach-specific payment remains covered by Billing, App R1 and IA.
        if(changed.some(p=>/^(?:lib\/(?:billing|payments|commerce|checkout)\/|app\/api\/(?:payments|public|service-enquiries)\/|app\/api\/app\/(?:services|bookings|practitioner)\/|lib\/app\/(?:booking|order|payment|billing|checkout)(?:[./-]|$))/i.test(p)))continue;
        if(name.endsWith('/site-video-browser.yml')&&remaining.some(p=>
          /(?:^|[\/._-])(?:photo|photos|video|videos|media|recording|recordings)(?:$|[\/._-])/i.test(p)))continue;
        const manifestTouched=remaining.some(p=>ROOT_MANIFEST.test(p));
        if(manifestTouched){
          if(!verifiedIsolatedServerAddition(files,changed))continue;
          unaffected=remaining.filter(p=>!ROOT_MANIFEST.test(p));
        }
      }
      const old=files.base.get(name);
      if(typeof old!=='string'||old!==files.current.get(name))continue;
      const trigger=parsePrTrigger(old,name);
      if(!trigger?.paths||!matchesTrigger(trigger,sharedPaths,TARGET)||
         (unaffected.length&&matchesTrigger(trigger,unaffected,TARGET)))continue;
      result.add(name);
    }
  }catch{return new Set();}
  return result;
}

// An unassociated run from a known, unchanged workflow with explicit
// non-matching path selectors cannot block an unrelated exact checkout.
// Missing/failed expected owners, retired/unknown workflows and any change
// to the workflow itself remain subject to the existing strict rules.
export function provenNonApplicableWorkflows(files,changed,baselineExpected) {
  const result=new Set();
  if(!Array.isArray(files.changedRows)||!files.changedRows.length||
     !Array.isArray(changed)||!changed.length||!Array.isArray(baselineExpected))return result;
  const candidate=[...changed];
  if(candidate.includes('package-lock.json')&&!candidate.includes('package.json'))candidate.push('package.json');
  for(const [name,old] of files.base) {
    if(name===WORKFLOW_PREFIX+'hh-pr-core-release.yml'||baselineExpected.includes(name)||
       changed.includes(name)||old!==files.current.get(name))continue;
    try{
      const trigger=parsePrTrigger(old,name);
      if(trigger?.paths&&!matchesTrigger(trigger,candidate,TARGET))result.add(name);
    }catch{/* unknown trigger stays strict */}
  }
  return result;
}

export async function verify(api,ctx,files,options={}) {
  // Distinguish an absent workflow from a queued run and genuine execution.
  // Running checks use the long deadline; registered queued checks get a separate,
  // bounded runner-capacity grace rather than the old three-minute false red.
  const boundedMs = (value, maximum, minimum = 0) => {
    const n = Number(value);
    if (!Number.isFinite(n)) throw Error('INVALID_SPECIALIST_WAIT_CONFIG');
    return Math.max(minimum, Math.min(maximum, n));
  };
  const maxWait = boundedMs(options.maxWaitMs ?? 35*60_000, 40*60_000);
  // A real exact-HEAD actionlint run can be registered after the first Core
  // Specialist index read. Give GitHub a bounded second minute before
  // declaring NOT_TRIGGERED; never infer PASS from absence.
  const missingGrace = Math.min(maxWait, boundedMs(options.missingGraceMs ?? 120_000, 180_000));
  // An expected workflow can be created on GitHub but temporarily absent
  // from its HEAD-indexed Actions list while other specialists are queued.
  // Never certify a missing job; only postpone NOT_TRIGGERED for the bounded
  // period in which independent required jobs are demonstrably pending.
  // No reruns, commits, privileged permissions or paid services are needed.
  const correlatedMissingGrace = Math.min(maxWait,
    boundedMs(options.correlatedMissingGraceMs ?? 5*60_000, 8*60_000));
  // Registered queued/requested/waiting checks are dispatched, not failed.
  // Unlike actual execution, idle runner allocation must not occupy this
  // read-only aggregation runner for 35 minutes. Keep a 10-minute default,
  // with an explicit bounded override for confirmed long GitHub queue periods.
  // Exhaustion blocks merge as RUNNER_QUEUE, never as failed application code.
  const queuedGrace = Math.min(maxWait, boundedMs(options.queuedGraceMs ?? 10*60_000, 40*60_000));
  // A completed workflow's jobs API may lag; read only missing/pending job data.
  const jobGrace = Math.min(maxWait, boundedMs(options.jobGraceMs ?? 45_000, 90_000));
  // Poll non-final queued/running specialists every 60s instead of every 30s:
  // halve redundant GitHub HEAD-index reads while preserving all required checks.
  // Missing-workflow discovery and the final-running fast lane remain responsive.
  const pollMs = boundedMs(options.pollMs ?? 60_000, 60_000, 100);
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? delay;
  const pinnedChangeRows = Array.isArray(files.changedRows) && files.changedRows.length > 0;
  const pr = await api.pr(ctx.number);
  // Loose base is never allowed for legacy/unverified live file listings.
  // Only exact merged checkout rows can prove what was tested.
  assertSame(pr,ctx,!pinnedChangeRows);
  const changedRows=pinnedChangeRows ? files.changedRows : await api.changed(ctx.number);
  if (changedRows.some(row => row.status === 'renamed' && typeof row.previous_filename !== 'string')) {
    throw Error('PR_CHANGED_FILES_RENAME_SOURCE_MISSING');
  }
  const changed=changedRows.flatMap(row => row.previous_filename ? [row.filename, row.previous_filename] : [row.filename]);
  if (!changed.length || changedRows.length >= 3000 || changed.some(x=>typeof x!=='string')) throw Error('PR_CHANGED_FILES_MISSING_OR_TRUNCATED');
  // BASE/HEAD workflow definitions and the actual merge snapshot stay
  // immutable even when the production target moves after the check started.
  const requireCurrentBase=!pinnedChangeRows || (requiresCurrentProductionBase(changed) &&
    !verifiedOptionalOwnerSelectorMigration(files,changedRows));
  const approvedBaseChanges = new Set();
  const approvedPresentationBases = new Set();
  const approvedDisjointBases = new Set();
  async function verifyCurrentBase(live, allowMergeabilityRetry = true, observedTarget) {
    assertSame(live, ctx, false);
    if (!requireCurrentBase) return;
    // GitHub's pull_request.base.sha is an event/PR snapshot and can lag the
    // protected branch after a verified merge checkout has been created.
    // Compare against the actual production ref while keeping HEAD exact.
    const liveBaseSha = observedTarget ?? (typeof api.target === 'function' ? await api.target() : live.base.sha);
    if (!/^[0-9a-f]{40}$/.test(liveBaseSha)) {
      throw Error('PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED');
    }
    if (liveBaseSha === ctx.base) return;
    if (!pinnedChangeRows || typeof api.compare !== 'function') {
      throw Error('PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED');
    }
    // GitHub temporarily returns mergeable=null while it recomputes an exact
    // merge after a production update. That is NOT a confirmed conflict.
    // Safe-base reuse still requires complete protected Compare proof; the
    // native merge gate separately requires affirmative mergeable=true.
    if ((approvedPresentationBases.has(liveBaseSha) || approvedDisjointBases.has(liveBaseSha)) &&
        (live.mergeable === false || live.mergeable_state === 'dirty'))
      throw Error('PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:MERGE_CONFLICT');
    if (!approvedBaseChanges.has(liveBaseSha)) {
      // Only a complete, ancestry-proven, documentation-only target advance
      // may pass. Security, runtime, CI, unknown and incomplete diffs stay blocked.
      const originalDiff = await api.compare(ctx.base, liveBaseSha);
      // Before up to twelve individual blob checks, try the stronger complete
      // two-parent tree identity proof. This is especially useful after
      // independently protected overlapping batches land while CI is running.
      if (await verifiedEquivalentProtectedMergeTree(api,ctx,live,liveBaseSha,
          originalDiff,changedRows,files.testedMergeSha)) {
        approvedBaseChanges.add(liveBaseSha);
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: exact proposed merge trees identical; retain completed Core and Specialist evidence');
        return;
      }
      const localEntry = options.readTestedEntry ?? (files.testedMergeSha &&
        /^[0-9a-f]{40}$/.test(files.testedMergeSha) ? path => {
          const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:65536,stdio:['ignore','pipe','pipe']});
          if(git('rev-parse','HEAD').trim()!==files.testedMergeSha||
             git('rev-parse','HEAD^1').trim()!==ctx.base||
             git('rev-parse','HEAD^2').trim()!==ctx.head)return null;
          const raw=git('ls-tree','-z',files.testedMergeSha,'--',path);
          const match=/^(\d{6}) (blob) ([0-9a-f]{40})\t([^\0]+)\0$/.exec(raw);
          return match&&match[4]===path?{mode:match[1],type:match[2],sha:match[3]}:null;
        } : null);
      // Exact blob identity may be established before GitHub finishes computing
      // mergeability. Use that evidence only to request a bounded refresh; the
      // protected delta must remain unfiltered until affirmative mergeability.
      const overlapProof=(live.mergeable===true||(allowMergeabilityRetry&&live.mergeable===null&&
          typeof api.target==='function'&&maxWait>0))&&typeof api.entry==='function'
        ? await normalizeIdenticalProtectedOverlap(originalDiff,ctx.base,liveBaseSha,changedRows,localEntry,api.entry)
        : {compare:originalDiff,identical:[]};
      const normalized=live.mergeable===true?overlapProof:{compare:originalDiff,identical:[]};
      const diff=normalized.compare;
      const identicalOnly=normalized.identical.length>0&&diff.files.length===0;
      if(normalized.identical.length)
        console.log('CI_BASE_IDENTICAL_BLOBS:'+JSON.stringify(normalized.identical));
      const documentationOnly = safeDocumentationAdvance(diff, ctx.base, liveBaseSha, changed);
      // This option is set ONLY after loading the validator, dependencies and
      // helper from this exact protected production commit (never the PR HEAD).
      // The new BASE must contain CI-only policy/test changes: no workflows or
      // application source may have advanced without new proposed-merge CI.
      const independentlyRevalidated = options.trustedPolicyBaseSha === liveBaseSha &&
        safeTrustedPolicyAdvance(diff, ctx.base, liveBaseSha, changed, files);
      // Independently tested public media source advances cannot change a
      // candidate that edits ONLY detached Specialist policy code/tests. The
      // immutable PR HEAD, actual successful Core and every Specialist job
      // remain mandatory; auth/billing/workflows/CI/unknown paths stay red.
      const isolatedCiPolicy = pinnedChangeRows &&
        changedRows.every(row => row.status === 'M' || row.status === 'A' ||
          row.status === 'modified' || row.status === 'added') &&
        safeIndependentPublicMediaAdvance(diff, ctx.base, liveBaseSha, changed);
      // Do not invalidate a long-running sensitive PR just because another
      // already-protected PR shipped *only* independent CI telemetry/tests or
      // one-line retired optional-owner trigger removals. GitHub's full
      // ancestor/commit/file proof and strict no-overlap check are required.
      // Never reuse green checks over real runtime, Core, Guard, actionlint,
      // Specialist, dependency or security policy changes.
      const unrelatedCiMaintenance = pinnedChangeRows &&
        safeIndependentCiMaintenanceAdvance(diff, ctx.base, liveBaseSha, changed);
      // Reuse unchanged source checks if the newer protected BASE contains
      // nothing but independently proven public raster assets. GitHub must
      // report this PR as actually mergeable: no guessed/null conflict state.
      // A deleted/renamed CANDIDATE file cannot change an unrelated protected
      // image advance. The complete pinned source path inventory is the proof,
      // not the candidate's status code. The policy rejects target deletions.
      const inertPublicImages = pinnedChangeRows &&
        live.mergeable !== false && live.mergeable_state !== 'dirty' &&
        verifiedIndependentPublicRasterAdvance(diff, ctx.base, liveBaseSha, changed);
      // If a protected PR shipped an independent public page/feature component,
      // its successful tests remain usable for a genuinely disjoint candidate.
      // A positive GitHub mergeable result and complete ancestry proof are required.
      const independentPresentation = pinnedChangeRows &&
        live.mergeable !== false && live.mergeable_state !== 'dirty' &&
        safeIndependentPublicPresentationAdvance(diff, ctx.base, liveBaseSha, changed);
      // A real protected production promotion may change unrelated public
      // product files while this PR's Core and specialists are still running.
      // Do not discard those successful results merely because BASE moved.
      // Require GitHub's affirmative mergeability and complete source proof.
      const disjointPublicSource = pinnedChangeRows &&
        live.mergeable !== false && live.mergeable_state !== 'dirty' &&
        safeDisjointPublicSourceAdvance(diff, ctx.base, liveBaseSha, changed);
      // An unrelated public browser verifier is QA evidence, not runtime.
      // Actual changed workflow/job scope, private tests and failed checks
      // are still independently enforced above and by native merge rules.
      const independentQa = pinnedChangeRows &&
        live.mergeable !== false && live.mergeable_state !== 'dirty' &&
        safeIndependentQaAdvance(diff, ctx.base, liveBaseSha, changed);
      // Target-only unit tests of another domain do not invalidate source QA.
      // The current exact-HEAD Core and all actually required specialists are
      // still mandatory; native ARM independently verifies GitHub mergeability.
      const independentDomainTest = pinnedChangeRows &&
        live.mergeable !== false && live.mergeable_state !== 'dirty' &&
        safeIndependentDomainTestAdvance(diff, ctx.base, liveBaseSha, changed);
      // Mixed read-only/docs/public-asset/test promotions need not invalidate
      // this already tested immutable HEAD. Require an affirmative mergeability
      // result, full ancestry and every row's *existing* trusted risk proof.
      const composedIndependent = pinnedChangeRows && live.mergeable === true &&
        safeComposedIndependentAdvance(diff, ctx.base, liveBaseSha, changed);
      // A complete proven target advance across different product domains
      // cannot invalidate green Core/required specialists for unchanged HEAD.
      const scopedDisjoint = pinnedChangeRows &&
        live.mergeable !== false && live.mergeable_state !== 'dirty' &&
        safeScopedDisjointProductionAdvance(diff, ctx.base, liveBaseSha, changed);
      // General protected mixed-delta reuse, including many small protected
      // commits while a long-running required specialist was in flight.
      const mixedProtected = pinnedChangeRows &&
        live.mergeable !== false && live.mergeable_state !== 'dirty' &&
        safeMixedProtectedAdvance(diff, ctx.base, liveBaseSha, changed);
      // A tested, detached CI Specialist-only PR remains reusable when
      // unrelated protected product source (no workflow/config/security)
      // advanced. The native merge still needs real green checks and
      // GitHub's affirmative mergeability for this exact HEAD.
      const detachedCi = pinnedChangeRows && live.mergeable === true &&
        safeDetachedCiSourceAdvance(diff,ctx.base,liveBaseSha,changed);
      // A new, independently namespaced public feature must not require a
      // rebase just because a different protected PR reached production.
      // This stricter fallback needs GitHub's affirmative mergeability, a
      // complete ancestry/path diff and rejects shared/critical source.
      const isolatedFeature = pinnedChangeRows && live.mergeable === true &&
        safeIsolatedFeatureAdvance(diff, ctx.base, liveBaseSha, changed, live.mergeable);
      // Protected public route leaves cannot invalidate a completed private
      // API/coach suite. Shared UI, auth, CRM, SQL, CI and deps remain strict.
      const unrelatedPublicLeaves = pinnedChangeRows && live.mergeable === true &&
        changedRows.every(row => !row.previous_filename &&
          ['M','A','modified','added'].includes(row.status)) &&
        safeUnrelatedPublicLeafAdvance(diff, ctx.base, liveBaseSha, changed);
      // One general loose-base rule for complete non-overlapping ordinary product changes.
      // Preserve the actual tested HEAD and all required specialist outcomes.
      const nonOverlappingProduct = pinnedChangeRows && live.mergeable === true &&
        !diff.files?.some(row=>REVALIDATABLE_CI_POLICY_FILES.includes(row?.filename)) &&
        safeNonOverlappingProductAdvance(diff, ctx.base, liveBaseSha, changed, files);
      if (!identicalOnly && !documentationOnly && !independentlyRevalidated &&
          !isolatedCiPolicy && !unrelatedCiMaintenance && !inertPublicImages &&
          !independentPresentation && !disjointPublicSource && !independentQa &&
          !independentDomainTest && !composedIndependent && !scopedDisjoint && !mixedProtected && !detachedCi && !isolatedFeature && !unrelatedPublicLeaves && !nonOverlappingProduct) {
        // Retry only a positive-only compatibility proof or independently
        // verified identical regular blobs. Differing overlaps and unproven
        // comparisons stay blocked. Null never authorizes reuse.
        // GitHub can also report true while still serving the old synthetic
        // merge commit. Refresh only when the complete protected diff is
        // eligible for exact tree comparison, and require new merge parents.
        const exactTreeCandidate = typeof api.commit === 'function' &&
          canCompareProtectedMergeTrees(ctx,liveBaseSha,originalDiff,changedRows,files.testedMergeSha);
        const staleMerge = exactTreeCandidate && live.mergeable === true &&
          live.merge_commit_sha === files.testedMergeSha ? files.testedMergeSha : null;
        const positiveOnlyProof = allowMergeabilityRetry &&
          typeof api.target === 'function' && maxWait > 0 &&
          (staleMerge || (live.mergeable === null && (overlapProof.identical.length>0 ||
           exactTreeCandidate ||
           safeComposedIndependentAdvance(diff, ctx.base, liveBaseSha, changed) ||
           safeDetachedCiSourceAdvance(diff, ctx.base, liveBaseSha, changed) ||
           safeNonOverlappingProductAdvance(diff, ctx.base, liveBaseSha, changed, files) ||
           safeIsolatedFeatureAdvance(diff, ctx.base, liveBaseSha, changed, true) ||
           (changedRows.every(row => !row.previous_filename &&
             ['M','A','modified','added'].includes(row.status)) &&
            safeUnrelatedPublicLeafAdvance(diff, ctx.base, liveBaseSha, changed)))));
        if (positiveOnlyProof) {
          const fresh = await awaitPositiveMergeability(api, ctx, liveBaseSha, sleep, staleMerge);
          if (fresh) {
            console.log('CI_BASE_ADVANCE_MERGEABILITY_REFRESH: recovered positive GitHub mergeability without a new CI wave');
            return verifyCurrentBase(fresh, false);
          }
        }
        // Report bounded causal evidence, not an unsupported root classification.
        const rows = Array.isArray(diff?.files) ? diff.files : [];
        const candidate = new Set(changed);
        console.log('CI_BASE_ADVANCE_BLOCKED:' + JSON.stringify({
          tested_base:ctx.base, observed_base:liveBaseSha, head:ctx.head,
          mergeable:live.mergeable ?? null, compare_status:diff?.status ?? null,
          ahead_by:diff?.ahead_by ?? null, behind_by:diff?.behind_by ?? null,
          reported_file_rows:rows.length, overlap:rows.filter(row=>candidate.has(row?.filename) ||
            candidate.has(row?.previous_filename)).map(row=>row.filename).slice(0,30),
          target_paths:rows.slice(0,30).map(row=>({path:row?.filename,status:row?.status})),
          proof:'NOT_ACCEPTED',
        }));
        throw Error('PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED');
      }
      if (identicalOnly) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: every protected change is already present byte-for-byte in the tested proposed tree');
      }
      if (nonOverlappingProduct) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: verified independent protected product delta (including mixed candidates); retain exact-HEAD CI without a new build');
      }
      if (unrelatedPublicLeaves) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: protected production changed only independent public leaves; exact-HEAD checks retained');
      }
      if(detachedCi) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: independent protected product source; retain green detached Specialist CI');
      }
      if (isolatedFeature) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: separate unclassified public feature; verified GitHub mergeability and full protected Compare');
      }
      if (mixedProtected) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: verified independent protected mixed delta; keep unchanged exact-HEAD Core and specialists');
      }
      if (scopedDisjoint) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: verified disjoint product domains; preserve green exact-HEAD checks');
      }
      if (composedIndependent) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: all independently validated mixed protected files; preserve green exact-HEAD checks');
      }
      if (disjointPublicSource) {
        approvedDisjointBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: verified disjoint public product source; preserve green exact-HEAD checks');
      }
      if (independentQa) {
        console.log('CI_BASE_ADVANCE_REUSED: independent browser-only QA advance; exact-HEAD Core remains valid');
      }
      if (independentDomainTest) {
        console.log('CI_BASE_ADVANCE_REUSED: isolated unrelated domain test advance; preserve exact-HEAD checks');
      }
      if (independentPresentation) {
        approvedPresentationBases.add(liveBaseSha);
        console.log('CI_BASE_ADVANCE_REUSED: independent public presentation advanced; exact-HEAD checks preserved');
      }
      if (inertPublicImages) {
        console.log('CI_BASE_ADVANCE_REUSED: only independent public raster assets advanced; exact-HEAD checks retained');
      }
      if (unrelatedCiMaintenance) {
        console.log('CI_BASE_ADVANCE_REUSED: exact-HEAD checks retained after unrelated protected CI maintenance; no second CI wave');
        if (process.env.GITHUB_STEP_SUMMARY)
          appendFileSync(process.env.GITHUB_STEP_SUMMARY,
            '- CI target advanced by independently proven, disjoint maintenance; reuse original exact-HEAD checks (no rebuild)\n');
      }
      approvedBaseChanges.add(liveBaseSha);
    }
  }
  // Postpone potentially stale protected-BASE authorization until the
  // exact-HEAD macOS Media/MP4 specialist completes. An early BASE_ADVANCED
  // failure triggers the owner auto-sync which CANCELS the still-running Mac
  // job; two such loops struck #5093. Required Core and Specialist outcomes
  // remain mandatory, and the final protected BASE check is unchanged.
  // For non-media / skipped optional macOS runs, fail fast as before.
  let risk=classifyReleaseRisk(changed);
  const readSource=options.readSource ?? ((rev,path)=>execFileSync('git',['show',rev+':'+path],
    {encoding:'utf8',maxBuffer:1_000_000,stdio:['ignore','pipe','pipe']}));
  const sources=(side,path)=>readSource(side === 'base' ? ctx.base : ctx.head,path);
  if (risk === 'FAST' && !scopedCssIsSafe(changedRows,sources)) risk='STRICT';
  let loaded=false, parser;
  const loadTypescript=()=>{
    if (!loaded) { loaded=true; parser=(options.loadTypescript ?? (()=>loadTrustedTypescript(ctx.base)))(); }
    return parser;
  };
  if (risk !== 'FAST') risk=classifyStaticUiText(changedRows,sources,{loadTypescript});
  const packageImpact=classifyPackageImpact({changed,basePackage:files.basePackage,currentPackage:files.currentPackage});
  const baselineExpected=expectedWorkflows({ ...files,changed,packageImpact });
  const routed=resolveExpectedSpecialists({ ...files,changed,expected:baselineExpected });
  const delegated=routed.delegated;
  const replacements=new Set(delegated.map(item=>item.replacement));
  const syntaxWorkflow=WORKFLOW_PREFIX+'hh-actionlint.yml';
  // The protected BASE-owned actionlint workflow must independently validate
  // every modified YAML; never let a PR replace or omit that enforcement.
  const trustedSyntax=pinnedChangeRows && baselineExpected.includes(syntaxWorkflow) &&
    files.base.has(syntaxWorkflow) &&
    trustedAdditiveActionlint(files.base.get(syntaxWorkflow),files.current.get(syntaxWorkflow));
  const concurrencyAdvisory=trustedSyntax ? concurrencyOnlyAdvisory({
    ...files,changedRows,expected:routed.expected,
  }) : new Set();
  for (const replacement of replacements) concurrencyAdvisory.delete(replacement);
  // Only exact one-line PR self-path deletions with a successful independent
  // actionlint proof may stop registering domain jobs on future YAML-only PRs.
  const selfTriggerAdvisory=trustedSyntax ? selfTriggerRemovalAdvisory({
    ...files,changedRows,expected:routed.expected,
  }) : new Set();
  for (const replacement of replacements) selfTriggerAdvisory.delete(replacement);
  const advisoryPaths=new Set(risk === 'FAST' ? [...FAST_ADVISORY_WORKFLOWS].filter(name=>
    files.base.has(name) && files.base.get(name) === files.current.get(name) && !replacements.has(name)) : []);
  // The workflow's protected BASE/HEAD path triggers determine whether it is
  // affected. Fast source contracts cannot replace an affected real browser
  // release workflow, regardless of filename or route classification.
  const mandala = WORKFLOW_PREFIX + 'holistic-support-mandala.yml';
  if (routed.expected.includes(mandala)) advisoryPaths.delete(mandala);
  const packageOnlyAdvisory=pinnedChangeRows ? independentPackageOnlyAdvisories(files,changed,routed.expected) : new Set();
  for(const replacement of replacements) packageOnlyAdvisory.delete(replacement);
  const dispatcherAdvisory=pinnedChangeRows && files.testedMergeSha && changed.includes(COACH_SHARED_DISPATCHER) &&
    PRIVATE_COACH_GATE_OWNERS.every(name=>routed.expected.includes(name)) ?
    independentDispatcherAdvisories(files,changedRows,routed.expected,(side,path)=>
      readSource(side==='base'?ctx.base:files.testedMergeSha,path),loadTypescript()) : new Set();
  for(const replacement of replacements) dispatcherAdvisory.delete(replacement);
  const nonApplicable=provenNonApplicableWorkflows(files,changed,baselineExpected);
  for(const name of routed.expected) nonApplicable.delete(name);
  const expected=routed.expected.filter(name=>!advisoryPaths.has(name) && !concurrencyAdvisory.has(name) &&
    !selfTriggerAdvisory.has(name) && !packageOnlyAdvisory.has(name) && !dispatcherAdvisory.has(name));
  if(packageOnlyAdvisory.size) console.log('CI_PACKAGE_ONLY_ADVISORY:'+JSON.stringify([...packageOnlyAdvisory].sort()));
  if(dispatcherAdvisory.size) console.log('CI_DISPATCHER_ONLY_ADVISORY:'+JSON.stringify([...dispatcherAdvisory].sort()));
  // A moving production SHA is not itself a failing PR. Wait for required
  // exact-HEAD specialist evidence before considering any base-sync recovery.
  // Earlier BASE_ADVANCED errors cancelled still-running browser/macOS work;
  // extend the existing media safeguard to ALL real specialist owners.
  // No required jobs => check the target immediately. After every real
  // specialist finishes, the existing final protected base gate still runs.
  const deferBaseUntilSpecialists = pinnedChangeRows && expected.length > 0;
  if (!deferBaseUntilSpecialists) await verifyCurrentBase(pr);
  else console.log('CI_BASE_CHECK_DEFERRED: preserve all required exact-HEAD specialists before production-base reconciliation');
  // BASE/HEAD rules enumerate applicable PR specialists. Only completed/pending
  // PR workflow runs proven non-applicable may be advisory. Same-HEAD push
  // failures and orphan/unassociated runs remain fail-closed: there is no
  // trustworthy PR scope evidence to waive them.
  // Keep unknown workflows and failed retired migration workflows fail-closed.
  const catalog = new Set([...files.base.keys(), ...files.current.keys()]);
  const retired = new Set(delegated.map(item => item.retired));
  const workflowPath = item => item.slice(0, item.lastIndexOf(':'));
  const start = now();
  const deadline = start + maxWait;
  const missingDeadline = start + missingGrace;
  // Measure the ten-minute idle-runner grace only while no other required
  // Specialist is genuinely executing. Concurrent real browser/IA work must
  // not turn an unrelated queued sibling into an artificial failed PR.
  // Both scenarios retain the same fixed overall maxWait deadline.
  let queuedWithoutRunningSince = null;
  let state, fastDiagnostics=[];
  let incompleteSince = null;
  // Only the single last running Specialist can use the shorter cadence;
  // bound it to 90 seconds to conserve the shared GitHub read-only API.
  let finalWaveSince = null;
  let priorEvidence=null; // Avoid old-run/log reads unless current evidence is actually missing or queued.
  const recovered = new Map();
  const probeTimes = new Map();
  const refreshTimes = new Map();
  // For PRs without required specialists, retain the bounded freshness
  // check. With active specialists, an early BASE_ADVANCED RED would trigger
  // auto-sync and cancel their exact-HEAD evidence; verify the current target
  // only after these specialist outcomes are terminal.
  const sensitiveFreshnessInterval = 90_000;
  let nextSensitiveFreshnessCheck = start + sensitiveFreshnessInterval;
  let nextDriftPreview = start + sensitiveFreshnessInterval, previewedBase=ctx.base;
  for (;;) {
    if (requireCurrentBase && deferBaseUntilSpecialists && now() >= nextDriftPreview &&
        typeof api.target === 'function' && typeof api.compare === 'function') {
      const previousPreview=previewedBase;
      previewedBase=await observeProtectedBaseDrift(api,ctx,changed,previewedBase);
      nextDriftPreview=now()+sensitiveFreshnessInterval;
      // Optional read-only switch to a newly merged compatible validator.
      // No old job is cancelled, and an unavailable/unapproved policy simply
      // returns null. A real failure from the selected policy propagates.
      if(previewedBase!==previousPreview&&previewedBase!==ctx.base&&
         typeof options.tryProtectedPolicy==='function'&&now()<deadline){
        const updated=await options.tryProtectedPolicy(Math.max(0,deadline-now()));
        if(updated){
          console.log('CI_POLICY_HANDOFF: current protected validator selected during specialist wait');
          return updated;
        }
      }
    }
    if (requireCurrentBase && !deferBaseUntilSpecialists && now() >= nextSensitiveFreshnessCheck) {
      // Fresh PR identity/HEAD and production ref; existing exception logic
      // still admits only exhaustively verified, disjoint BASE advances.
      await verifyCurrentBase(await api.pr(ctx.number));
      nextSensitiveFreshnessCheck = now() + sensitiveFreshnessInterval;
    }
    const indexed = await api.runs(ctx.head);
    // Cache only GitHub-returned evidence. A recovered pending workflow must
    // still finish successfully; refresh its immutable ID if the HEAD index lags.
    if (typeof api.runById === 'function') {
      const indexedIds = new Set(indexed.map(row => row.id));
      for (const [filename, row] of recovered) {
        if (indexedIds.has(row.id)) { recovered.delete(filename); continue; }
        if (row.status === 'completed') continue;
        if (now() - (refreshTimes.get(filename) ?? -Infinity) < 60_000) continue;
        recovered.set(filename, await api.runById(row.id));
        refreshTimes.set(filename, now());
      }
    }
    const allRuns=[...indexed,...recovered.values()];
    const informational=run=>[advisoryPaths,packageOnlyAdvisory,dispatcherAdvisory,nonApplicable]
      .some(set=>set.has(String(run.path || '').split('@')[0]));
    fastDiagnostics=allRuns.filter(run=>informational(run)&&run.head_sha===ctx.head &&
      (run.status !== 'completed' || run.conclusion !== 'success')).map(run=>String(run.path).split('@')[0]+':'+(run.conclusion || run.status || 'unknown'));
    const eligibleRuns = rows => rows.filter(run =>
      !informational(run) &&
      !isConcurrencyAdvisoryRun(run,pr,concurrencyAdvisory) &&
      !isConcurrencyAdvisoryRun(run,pr,selfTriggerAdvisory));
    state=inspectWorkflowRuns({expected,runs:eligibleRuns(allRuns),pr});
    // Probe the one missing workflow EARLY, then retry its authenticated
    // exact-HEAD index. The old code first probed at its own missing deadline
    // and immediately failed if GitHub indexing lagged: no chance to recover.
    if (state.missing.length && now() - start >= Math.min(missingGrace, 20_000) &&
        typeof api.runsForWorkflow === 'function') {
      for (const filename of state.missing) {
        // At most one lookup per missing workflow every 30 seconds, for
        // a bounded 2-minute discovery window; no full Core rerun.
        if (now() - (probeTimes.get(filename) ?? -Infinity) < 30_000) continue;
        const rows = await api.runsForWorkflow(ctx.head, filename);
        if (!Array.isArray(rows) || rows.length > 100)
          throw Error('INCOMPLETE_WORKFLOW_FALLBACK');
        // The BASE-owned verifier proves exact HEAD, branch, repository and
        // PR association. A source-less or unrelated run cannot be recovered.
        const proof = inspectWorkflowRuns({expected:[filename],runs:rows,pr});
        if (!proof.missing.length) {
          const candidates = rows.filter(run =>
            run.head_sha === ctx.head &&
            String(run.path || '').split('@')[0] === filename &&
            run.event === 'pull_request' &&
            run.head_branch === pr.head.ref &&
            run.head_repository?.full_name === pr.base.repo.full_name &&
            Array.isArray(run.pull_requests) && run.pull_requests.some(item =>
              item.number === pr.number && item.base?.ref === TARGET));
          if (candidates.length) {
            const latest = candidates.sort((left,right) =>
              right.id - left.id || Number(right.run_attempt||1)-Number(left.run_attempt||1))[0];
            recovered.set(filename,latest);
          }
        }
        probeTimes.set(filename,now());
      }
      state=inspectWorkflowRuns({expected,runs:eligibleRuns([...indexed,...recovered.values()]),pr});
    }
    if(priorEvidence===null&&pinnedChangeRows&&(state.missing.length||state.queued.length)&&
       !state.failed.length&&!state.orphanFailures.length)
      priorEvidence=await verifiedPriorSpecialistEvidence(api,ctx,pr,files,expected);
    state=reusePriorSpecialistState(state,priorEvidence??new Map());
    const unregistered = state.observedUnrelated.filter(item => !catalog.has(workflowPath(item)));
    const retiredProblems = state.observedUnrelated.filter(item => retired.has(workflowPath(item)));
    const unexpected = [...new Set([...unregistered, ...retiredProblems])];
    const withConclusion = endings => unexpected.filter(item =>
      endings.some(conclusion => item.endsWith(':' + conclusion)));
    const unexpectedFailures = withConclusion(['failure']);
    const unexpectedCancelled = withConclusion(['cancelled']);
    const unexpectedInterrupted = withConclusion(['timed_out', 'startup_failure']);
    const unexpectedNotExecuted = withConclusion(['skipped', 'neutral', 'action_required']);
    const known = new Set([...unexpectedFailures, ...unexpectedCancelled,
      ...unexpectedInterrupted, ...unexpectedNotExecuted]);
    const unexpectedIncomplete = unexpected.filter(item => !known.has(item));
    // Only an actual terminal failure is a failed source check. Cancelled,
    // infrastructure-interrupted and skipped dependencies also block release,
    // but must never create a false source-repair task.
    if (state.failed.length || state.orphanFailures.length || unexpectedFailures.length) {
      throw Error('SPECIALIST_FAILED:' + JSON.stringify({
        failed:state.failed, orphan:state.orphanFailures,
        unregistered:unregistered.filter(item => unexpectedFailures.includes(item)),
        retired:retiredProblems.filter(item => unexpectedFailures.includes(item)),
      }));
    }
    if (state.cancelled.length || state.orphanCancelled.length || unexpectedCancelled.length) {
      throw Error('SPECIALIST_DEPENDENCY_CANCELLED:' + JSON.stringify({
        cancelled:state.cancelled, orphan:state.orphanCancelled, unexpected:unexpectedCancelled,
      }));
    }
    if (state.interrupted.length || state.orphanInterrupted.length || unexpectedInterrupted.length) {
      throw Error('SPECIALIST_DEPENDENCY_INTERRUPTED:' + JSON.stringify({
        interrupted:state.interrupted, orphan:state.orphanInterrupted, unexpected:unexpectedInterrupted,
      }));
    }
    if (state.notExecuted.length || state.orphanNotExecuted.length || unexpectedNotExecuted.length) {
      throw Error('SPECIALIST_DEPENDENCY_NOT_EXECUTED:' + JSON.stringify({
        notExecuted:state.notExecuted, orphan:state.orphanNotExecuted, unexpected:unexpectedNotExecuted,
      }));
    }
    const incomplete = [...state.uncertain, ...state.orphanIncomplete, ...unexpectedIncomplete];
    if (incomplete.length) {
      if (incompleteSince === null) incompleteSince = now();
      const remaining = Math.min(deadline - now(), 30_000 - (now() - incompleteSince));
      if (remaining <= 0) {
        throw Error('SPECIALIST_DEPENDENCY_INCOMPLETE:' + JSON.stringify({incomplete}));
      }
      // GitHub sometimes publishes completed without its terminal conclusion
      // for one index read. Recheck briefly, never call it a source failure.
      await sleep(Math.max(1, Math.min(5_000, pollMs, remaining)));
      continue;
    }
    incompleteSince = null;
    if (!state.missing.length && !state.pending.length) break;
    // GitHub may take a few seconds to register a newly triggered workflow.
    // After the short discovery grace, absence is a configuration/dispatch
    // failure, NOT a 35-minute running test. Never waive an expected workflow.
    const timestamp = now();
    const missingStateDeadline = state.pending.length
      ? start + correlatedMissingGrace : missingDeadline;
    if (state.missing.length && timestamp >= missingStateDeadline) {
      throw Error('SPECIALIST_MISSING_OR_PENDING:NOT_TRIGGERED:' +
        JSON.stringify({missing:state.missing,pending:state.pending}));
    }
    // A registered but queued/requested/waiting workflow is not an executing
    // test. Give the GitHub runner queue a separate bounded startup window.
    const notStarted = state.queued;
    // A queued action is not a failure while another *actual* required run
    // occupies a runner. Allow the bounded solo queue budget after that run
    // completes; reset on a new in-progress sibling, but never extend maxWait.
    // GitHub's immutable exact-HEAD run evidence still must finish green.
    if (!notStarted.length || state.running.length) queuedWithoutRunningSince = null;
    else if (queuedWithoutRunningSince === null) queuedWithoutRunningSince = timestamp;
    const queuedDeadline = queuedWithoutRunningSince === null
      ? Infinity : Math.min(deadline, queuedWithoutRunningSince + queuedGrace);
    if (notStarted.length && timestamp >= queuedDeadline) {
      throw Error('SPECIALIST_MISSING_OR_PENDING:NOT_STARTED:' +
        JSON.stringify({queued:notStarted,running:state.running}));
    }
    if (timestamp >= deadline) {
      throw Error('SPECIALIST_MISSING_OR_PENDING:RUNNING_TIMEOUT:' +
        JSON.stringify({running:state.running,queued:state.queued}));
    }
    const nextDeadline = Math.min(deadline,
      state.missing.length ? missingStateDeadline : Infinity,
      notStarted.length ? queuedDeadline : Infinity);
    // When one real running job remains after siblings have passed,
    // a bounded fast poll avoids a redundant 30-second post-green gap.
    // Missing, queued, cancelled and multi-running dependencies keep
    // the original low-API cadence; there is no synthetic success.
    const finalRunning = state.missing.length === 0 &&
      state.queued.length === 0 && state.running.length === 1 &&
      state.pending.length === 1 && state.passed.length > 0;
    if (!finalRunning) finalWaveSince = null;
    else if (finalWaveSince === null) finalWaveSince = timestamp;
    const finalFast = finalWaveSince !== null &&
      timestamp - finalWaveSince < 90_000;
    const interval = state.missing.length && !state.pending.length
      ? Math.min(pollMs, 10_000)
      : finalFast ? Math.min(pollMs, 10_000) : pollMs;
    await sleep(Math.max(1, Math.min(interval, nextDeadline - timestamp)));
  }
  const specialistWaitMs = now() - start;
  const evidenceStart = now();
  const executed = await mapSpecialistEvidence(state.passed, async run => {
    const requiredJobs = pinnedChangeRows ? trustedRequiredJobs(files.base.get(run.path)) : [];
    const jobDeadline = Math.min(deadline, now() + jobGrace);
    let jobs;
    for (;;) {
      jobs = typeof api.completedSpecialistJobs==='function' ?
        await api.completedSpecialistJobs(run,requiredJobs) : await api.jobs(run.id);
      const missing = requiredJobs.filter(name => !jobs.some(job => job.name === name));
      const pending = jobs.filter(job => job.status !== 'completed');
      if (now() >= jobDeadline || (jobs.length && !missing.length && !pending.length)) break;
      // No workflow dispatch or retry; keep independent green runs untouched.
      await sleep(Math.max(1, Math.min(pollMs, 5_000, jobDeadline - now())));
    }
    // GitHub's jobs endpoint may lag a completed workflow. After the bounded
    // grace, a still-running job is incomplete evidence, not a failed test.
    const pendingJobs = jobs.filter(job => job.status !== 'completed');
    if (pendingJobs.length) {
      throw Error('SPECIALIST_DEPENDENCY_JOB_PENDING_TIMEOUT:' + JSON.stringify({
        pending:pendingJobs.map(job => run.path + ':' + job.name + ':' + (job.status || 'unknown')),
      }));
    }
    const cancelledJobs = jobs.filter(job => job.conclusion === 'cancelled');
    if (cancelledJobs.length) {
      throw Error('SPECIALIST_DEPENDENCY_JOB_CANCELLED:' + JSON.stringify({
        cancelled:cancelledJobs.map(job => run.path + ':' + job.name),
      }));
    }
    // Branch-conditional macOS is excluded from generic optional jobs.
    // Admit it separately only if the immutable BASE macOS job and source
    // scope prove this exact non-voice branch cannot execute it.
    const optionalSkipped = [...new Set([
      ...trustedConditionalJobs(files.base.get(run.path), pr.head.ref),
      ...trustedConditionallyInapplicableJobs(files.base.get(run.path), files.current.get(run.path), pr),
    ])].filter(job => job !== 'voice-webkit-macos');
    if (run.path === '.github/workflows/holistic-support-mandala.yml' &&
        optionalMandalaMacosSkip(files, pr.head.ref, changed)) {
      optionalSkipped.push('voice-webkit-macos');
    }
    if (run.path === '.github/workflows/hh-profile-axis-matching.yml' &&
        optionalProfileWriterSkip(files, pr.head.ref)) {
      // Fail closed on missing, failed, or skipped primary axis verification.
      if (!jobs.some(job => job.name === 'axis-unit-types-build' &&
          job.status === 'completed' && job.conclusion === 'success')) {
        throw Error('NO_EXECUTED_REQUIRED_SPECIALIST_JOB:' + run.path);
      }
      optionalSkipped.push('writer-practical-focused');
    }
    return {name:run.path,run_id:run.id,jobs:inspectJobs(jobs,run.path,optionalSkipped,requiredJobs)};
  });
  console.log('CI_SPECIALIST_TIMING:' + JSON.stringify({
    workflows:state.passed.length, wait_ms:specialistWaitMs,
    job_evidence_ms:now()-evidenceStart, evidence_parallelism:3,
  }));
  const fresh=await api.pr(ctx.number);
  // Preserve independently authenticated terminal job evidence even when
  // the final target genuinely needs reconciliation. This receipt is NOT a
  // green gate or authorization to reuse a different source tree.
  console.log('CI_FINAL_SPECIALIST_EVIDENCE:'+JSON.stringify({head:ctx.head,tested_base:ctx.base,
    executed:executed.map(x=>({name:x.name,run_id:x.run_id,jobs:x.jobs})),reused:state.reused||[]}));
  let acceptedBase=null;
  if (requireCurrentBase && typeof api.target === 'function')
    acceptedBase=await verifyStableProtectedBase(api,ctx,verifyCurrentBase,fresh,sleep);
  else await verifyCurrentBase(fresh);
  const reused=state.reused||[];
  if(reused.length){
    const latest=inspectWorkflowRuns({expected:reused.map(x=>x.name),runs:(await api.runs(ctx.head)).filter(run=>!nonApplicable.has(String(run.path||'').split('@')[0])&&!dispatcherAdvisory.has(String(run.path||'').split('@')[0])&&!packageOnlyAdvisory.has(String(run.path||'').split('@')[0])),pr:fresh});
    if(latest.failed.length||latest.cancelled.length||latest.interrupted.length||
       latest.notExecuted.length||latest.uncertain.length||latest.running.length||
       latest.orphanFailures.length||latest.orphanCancelled.length||latest.orphanInterrupted.length||
       latest.orphanNotExecuted.length||latest.orphanIncomplete.length)
      throw Error('CURRENT_SPECIALIST_CHANGED_DURING_PRIOR_EVIDENCE_REUSE');
    console.log('CI_PRIOR_HEAD_SPECIALIST_REUSED:'+JSON.stringify(reused));
  }
  // Report non-gating runs for audit; never confuse them with validated CI.
  const advisory={
    nonApplicable:[...state.observedUnrelated.filter(item => !retired.has(workflowPath(item))),
      ...state.pushAdvisory.map(item => 'unassociated-push:'+item),
      ...state.orphanFailures.map(item => 'orphan:'+item),...fastDiagnostics],
    concurrencyOnly:[...concurrencyAdvisory].sort(),
    selfTriggerOnly:[...selfTriggerAdvisory].sort(),
    packageOnly:[...packageOnlyAdvisory].sort(),
    dispatcherOnly:[...dispatcherAdvisory].sort(),
  };
  return {risk,expected,delegated,executed,reused,advisory,packageImpact,head:ctx.head,base:ctx.base,acceptedBase};
}

// Reuse the successful Core and domain jobs for CI-policy-only production
// advances. A new trusted validator must re-check all required run evidence;
// the OLD validator cannot certify that its own replacement is compatible.
// This path never executes candidate PR code or changes a branch/status.
const TRUSTED_VALIDATOR_FILES = Object.freeze([
  'scripts/ci-specialist-aggregate.mjs',
  'lib/ci/specialist-aggregate.mjs',
  'lib/ci/fast-static-ui-text.mjs',
  'lib/ci/production-base-impact.mjs',
  'lib/ci/merge-check-light.mjs',
]);
function loadProtectedValidator(liveSha) {
  const dir = mkdtempSync(join(tmpdir(), 'hh-specialist-policy-recheck-'));
  try {
    execFileSync('git', ['fetch', '--quiet', '--no-tags', '--depth=1', 'origin', liveSha],
      {timeout: 90_000, maxBuffer: 1_000_000, stdio: ['ignore','pipe','pipe']});
    for (const path of TRUSTED_VALIDATOR_FILES) {
      const content = execFileSync('git', ['show', liveSha + ':' + path],
        {encoding:'utf8', maxBuffer: 2_000_000, stdio:['ignore','pipe','pipe']});
      const destination = join(dir, path);
      mkdirSync(join(destination, '..'), {recursive:true});
      writeFileSync(destination, content, {mode:0o600});
    }
    return {
      path: join(dir, 'scripts/ci-specialist-aggregate.mjs'),
      impactPath: join(dir, 'lib/ci/production-base-impact.mjs'),
      cleanup: () => rmSync(dir, {recursive:true, force:true}),
    };
  } catch (error) {
    rmSync(dir, {recursive:true, force:true});
    throw error;
  }
}

export async function revalidateAfterTrustedPolicyAdvance(api, ctx, files, options={}) {
  const blocked = () => Error('PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED');
  let evidenceStarted=false;
  const decline=()=>{if(options.optional===true&&!evidenceStarted)return null;throw blocked();};
  const changed = files.changedRows?.flatMap(row => row.previous_filename
    ? [row.filename, row.previous_filename] : [row.filename]);
  if (!Array.isArray(changed) || !changed.length ||
      changed.some(path => typeof path !== 'string')) return decline();

  // Always execute policy code from the CURRENT protected production commit,
  // never the PR source or an untrusted checkpoint. The old immutable policy
  // can fail to understand a mixed target advance approved by a newer reviewed
  // policy. Loading the new policy is permitted ONLY if GitHub Compare proves
  // at least one exact trusted CI validator/test path changed; loading is NOT
  // permission to PASS. The latest policy must independently approve ALL rows.
  const loader = options.loadPolicy ?? (async sha => {
    const extracted = loadProtectedValidator(sha);
    try {
      const [policyModule, impact] = await Promise.all([
        import(pathToFileURL(extracted.path).href),
        import(pathToFileURL(extracted.impactPath).href),
      ]);
      return {verify:policyModule.verify,
        safeTrustedPolicyAdvance:impact.safeTrustedPolicyAdvance,
        cleanup:extracted.cleanup};
    } catch (error) { extracted.cleanup(); throw error; }
  });
  const policyFiles = new Set(REVALIDATABLE_CI_POLICY_FILES);
  try {
  for (let attempt = 0; attempt < 4; attempt++) {
    const target = await api.target();
    if (!/^[0-9a-f]{40}$/.test(target || '')||target===ctx.base) return decline();
    const diff = await api.compare(ctx.base, target);
    const oldPolicyAccepts = safeTrustedPolicyAdvance(diff, ctx.base, target, changed, files);
    const possibleNewPolicy = Array.isArray(diff?.files) && diff.files.some(row =>
      policyFiles.has(row?.filename) && !changed.includes(row.filename) &&
      ['added','modified'].includes(row.status) && !row.previous_filename);
    if (!oldPolicyAccepts && !possibleNewPolicy) return decline();

    // Do not fetch a stale validator if another protected merge already won.
    if (await api.target() !== target) {
      console.log('CI_BASE_ADVANCE_RETRY: target changed before protected policy load');
      continue;
    }
    const policy = await loader(target);
    try {
      if (typeof policy?.verify !== 'function')
        throw Error('TRUSTED_SPECIALIST_POLICY_NOT_EXECUTABLE');
      const currentImpact = typeof policy.safeTrustedPolicyAdvance === 'function'
        ? policy.safeTrustedPolicyAdvance : safeTrustedPolicyAdvance;
      if (!currentImpact(diff, ctx.base, target, changed, files)) return decline();

      // Target can move while the new validator reviews successful workflows.
      // Retry only this read-only policy check on a different verified SHA;
      // never rerun green Core, create commits or waive actual failing jobs.
      if (await api.target() !== target) {
        console.log('CI_BASE_ADVANCE_RETRY: target changed before evidence recheck');
        continue;
      }
      let result;
      evidenceStarted=true;
      try {
        result = await policy.verify(api, ctx, files,
          {trustedPolicyBaseSha:target,...(Number.isFinite(options.maxWaitMs)?{maxWaitMs:options.maxWaitMs}:{})});
      } catch (error) {
        if (String(error?.message || error).includes(
              'PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED') &&
            await api.target() !== target) {
          console.log('CI_BASE_ADVANCE_RETRY: protected target moved during evidence recheck');
          continue;
        }
        throw error; // real HEAD conflict, incomplete/failed job or API denial
      }
      if (await api.target() !== target) {
        console.log('CI_BASE_ADVANCE_RETRY: protected target moved after successful recheck');
        continue;
      }
      return {...result, policyRevalidatedAgainst:target,
        policyRevalidationAttempts:attempt+1};
    } finally {
      if (typeof policy?.cleanup === 'function') policy.cleanup();
    }
  }
  // Never certify a perpetually moving or unproven target as green.
  return decline();
  } catch(error) {
    // The optional early probe is not a release gate. If the trusted policy
    // cannot even be loaded/approved, run the original strict verifier.
    // Once actual evidence evaluation starts, never hide any failure.
    if(options.optional===true&&!evidenceStarted)return null;
    throw error;
  }
}

// Normalize observable symptoms across PRs without claiming identical root causes.
// Actual code failures require comparison of the exact-HEAD job logs before repair.
export function diagnoseAggregateError(error) {
  const message = String(error?.message || error || 'unknown');
  const rules = [
    ['PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED','BASE_ADVANCED','Inspect actual overlap, critical/shared changes or incomplete ancestry proof before requesting a new CI wave. Ordinary verified non-overlapping production advances do not require rebasing.'],
    ['PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PR_HEAD_CHANGED','HEAD_ADVANCED','Superseded HEAD is not source failure. Verify new HEAD and reuse independently proven identical-tree evidence where available.'],
    ['PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:MERGE_CONFLICT','MERGE_CONFLICT','Resolve the real merge conflict; do not bypass the gate.'],
    ['PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PR_DRAFT','DRAFT_PR','Mark Ready only after the implementation is complete.'],
    ['PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED','PR_STATE_INVALID','Inspect the precise PR state/repository/target reason.'],
    ['SPECIALIST_MISSING_OR_PENDING:NOT_TRIGGERED','WORKFLOW_NOT_TRIGGERED','Fix scoped dispatch or use the guarded recovery path; never mark missing CI successful.'],
    ['SPECIALIST_MISSING_OR_PENDING:NOT_STARTED','RUNNER_QUEUE','Keep merge blocked. After every named queued exact-HEAD workflow finishes successfully, retry only the failed hh-specialist job once (by job ID), never re-run green Core or the whole workflow.'],
    ['SPECIALIST_MISSING_OR_PENDING:RUNNING_TIMEOUT','CHECK_TIMEOUT','Inspect the running job and optimize its actual bottleneck.'],
    ['SPECIALIST_DEPENDENCY_CANCELLED:','DEPENDENCY_CANCELLED','A cancelled exact-HEAD dependency did not run successfully. Check current HEAD and rerun only the affected check when safe; do not open a source repair task.'],
    ['SPECIALIST_DEPENDENCY_INTERRUPTED:','DEPENDENCY_INTERRUPTED','Inspect timed-out/startup-failed infrastructure or job duration; do not presume application test failure.'],
    ['SPECIALIST_DEPENDENCY_NOT_EXECUTED:','DEPENDENCY_NOT_EXECUTED','Inspect skipped/neutral/approval-required dispatch; required CI remains blocked.'],
    ['SPECIALIST_DEPENDENCY_INCOMPLETE:','DEPENDENCY_INCOMPLETE','GitHub provided an incomplete/unknown terminal state; inspect the exact run and recover valid evidence.'],
    ['SPECIALIST_DEPENDENCY_JOB_PENDING_TIMEOUT:','DEPENDENCY_JOB_PENDING','The jobs API still reports unfinished jobs after its bounded consistency grace.'],
    ['SPECIALIST_DEPENDENCY_JOB_CANCELLED:','DEPENDENCY_JOB_CANCELLED','Inspect the cancelled required job; rerun only verified interrupted work on current HEAD.'],
    ['SPECIALIST_FAILED:','SPECIALIST_FAILED','Compare exact-HEAD logs across affected PRs; fix confirmed common code roots once.'],
    ['ZERO_JOB_WORKFLOW:','WORKFLOW_JOBLESS','Check runner/workflow dispatch; safely rerun a confirmed interrupted run once.'],
    ['MISSING_REQUIRED_SPECIALIST_JOB:','REQUIRED_JOB_MISSING','Check the immutable BASE job contract and exact-HEAD evidence, not independent green workflows.'],
    ['NO_EXECUTED_REQUIRED_SPECIALIST_JOB:','REQUIRED_JOB_NOT_EXECUTED','Inspect the required job dispatch, not unrelated green jobs.'],
    ['UNSUCCESSFUL_SPECIALIST_JOB:','SPECIALIST_JOB_FAILED','Inspect the named failing job; never treat a skipped or failed job as green.'],
    ['UNVERIFIED_MERGE_CHECKOUT','CHECKOUT_UNVERIFIED','Rebuild a verified exact-HEAD/exact-BASE merge checkout.'],
    ['GitHub read ','GITHUB_API_READ_FAILED','Check API availability and permissions and quota; never repeat exhausted 403 requests.'],
  ];
  const found = rules.find(([prefix]) => message.startsWith(prefix));
  const category = found?.[1] || 'CI_UNKNOWN_FAILURE';
  const action = found?.[2] || 'Inspect the exact failure; do not auto-waive a required check.';
  let payload = {};
  const jsonStart = message.indexOf('{');
  if (jsonStart >= 0) {
    try { payload = JSON.parse(message.slice(jsonStart)); } catch { /* preserve fail-closed status */ }
  }
  const symptoms = [];
  const add = (type, raw) => {
    const path = String(raw).split(':')[0];
    if (/^\.github\/workflows\/[a-z0-9._-]+\.ya?ml$/i.test(path)) {
      symptoms.push(type + '/' + path);
    }
  };
  if (category === 'SPECIALIST_FAILED') {
    for (const field of ['failed','retired','unregistered','push','orphan']) {
      for (const item of Array.isArray(payload[field]) ? payload[field] : []) add(field,item);
    }
  }
  if (['WORKFLOW_NOT_TRIGGERED','RUNNER_QUEUE','CHECK_TIMEOUT','DEPENDENCY_CANCELLED',
    'DEPENDENCY_INTERRUPTED','DEPENDENCY_NOT_EXECUTED','DEPENDENCY_INCOMPLETE',
    'DEPENDENCY_JOB_PENDING','DEPENDENCY_JOB_CANCELLED'].includes(category)) {
    for (const field of ['missing','pending','queued','running','cancelled',
      'interrupted','notExecuted','incomplete','unexpected','orphan']) {
      for (const item of Array.isArray(payload[field]) ? payload[field] : []) add(field,item);
    }
  }
  if (['WORKFLOW_JOBLESS','SPECIALIST_JOB_FAILED','REQUIRED_JOB_MISSING','REQUIRED_JOB_NOT_EXECUTED'].includes(category)) {
    add('job',message.split(':')[1] || '');
  }
  // Shared SYMPTOM keys are a triage aid, not proof that the code root is shared.
  return {category,action,symptomKeys:[...new Set(symptoms)].sort().slice(0,30)};
}


// This receipt is emitted ONLY by the protected verifier after every required
// workflow and the final protected-ref proof succeeds. It is evidence, not a
// merge permission. The native consumer must authenticate the actual successful
// job/attempt, immutable checkout and trusted workflow before using it.
export function mergeReadyReceipt(ctx,files,result,env) {
  const sha=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x);
  const pos=x=>Number.isSafeInteger(x)&&x>0;
  const run=Number(env.GITHUB_RUN_ID),attempt=Number(env.GITHUB_RUN_ATTEMPT);
  if(!pos(run)||!pos(attempt)||!pos(ctx.number)||!sha(ctx.head)||!sha(ctx.base)||
     !sha(files.testedMergeSha)||!sha(result?.acceptedBase)||
     result.head!==ctx.head||result.base!==ctx.base||
     !Array.isArray(result.expected)||result.expected.length>300||
     !Array.isArray(result.executed)||!Array.isArray(result.reused)||
     (result.policyRevalidatedAgainst&&result.policyRevalidatedAgainst!==result.acceptedBase))return null;
  const validPath=x=>typeof x==='string'&&/^\.github\/workflows\/[a-z0-9._-]+\.ya?ml$/i.test(x);
  const expected=new Set(result.expected);
  const evidence=[...result.executed,...result.reused];
  if(expected.size!==result.expected.length||[...expected].some(x=>!validPath(x))||
     evidence.length!==expected.size||new Set(evidence.map(x=>x?.name)).size!==expected.size||
     evidence.some(x=>!expected.has(x?.name)||!pos(x.run_id)||!pos(x.jobs)))return null;
  return {schema:'HH_MERGE_READY_V3',repo:ctx.repo,pr:ctx.number,head:ctx.head,
    tested_base:ctx.base,tested_merge:files.testedMergeSha,accepted_base:result.acceptedBase,
    policy_base:result.policyRevalidatedAgainst||ctx.base,run_id:run,run_attempt:attempt,
    required:[...expected].sort(),evidence:evidence.map(x=>({path:x.name,run_id:x.run_id,jobs:x.jobs,
      ...(x.prior_head?{prior_head:x.prior_head}:{})})).sort((a,b)=>a.path.localeCompare(b.path))};
}

async function main() {
  const env=process.env;
  if (env.GITHUB_EVENT_NAME !== 'pull_request') throw Error('ONLY_PULL_REQUEST_EVENT');
  const ctx=validateParameters(env);
  const api=withCompletedSpecialistEvidence(githubReader(ctx.repo,ctx.token));
  const verifiedBase = verifiedCheckoutBase(env, ctx);
  const testedBase = verifiedBase || ctx.base;
  const files=worktreeSources(testedBase);
  if (verifiedBase) {
    files.changedRows=checkoutChangedRows(verifiedBase);
    files.testedMergeSha=env.GITHUB_SHA;
  }
  // The verified merge parent is always the trusted tested BASE. Only
  // non-sensitive ordinary paths permit a newer live production BASE; security,
  // payment, privacy, auth, policy and unknown paths still require freshness.
  const checkedCtx={...ctx,base:testedBase};
  // The immutable synchronize event names the preceding source HEAD.
  // Never accept a caller-supplied SHA without the matching event identity.
  if(verifiedBase&&env.GITHUB_EVENT_PATH){
    try{
      const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
      if(event.action==='synchronize'&&event.pull_request?.number===ctx.number&&
         event.pull_request?.head?.sha===ctx.head&&event.repository?.full_name===ctx.repo&&
         PRIOR_SHA.test(event.before||'')){
        checkedCtx.previousHead=event.before;
        checkedCtx.merge=env.GITHUB_SHA;
      }
    }catch{/* Missing evidence uses the full current-HEAD route. */}
  }
  let result;
  try {
    // Prefer an already protected, independently compatible policy BEFORE
    // waiting for old-scope specialists. Do not wait for jobs that the
    // current trusted policy has already proved non-applicable.
    result=verifiedBase ? await revalidateAfterTrustedPolicyAdvance(api,checkedCtx,files,{optional:true}) : null;
    if(!result) result=await verify(api,checkedCtx,files,{tryProtectedPolicy:maxWaitMs=>
      revalidateAfterTrustedPolicyAdvance(api,checkedCtx,files,{optional:true,maxWaitMs})});
  } catch (error) {
    // A changed production CI *policy* cannot be ignored by the old policy.
    // Re-execute the new trusted policy against the same exact-HEAD evidence,
    // but ONLY when the production delta is confined to the approved CI files.
    if (!String(error?.message || error).includes(
      'PR_HEAD_BASE_OR_RELEASE_STATE_CHANGED:PRODUCTION_BASE_CHANGED')) throw error;
    result=await revalidateAfterTrustedPolicyAdvance(api,checkedCtx,files);
  }
  const report='Specialist CI aggregate for PR #' + ctx.number + ' head=' + ctx.head +
    ' event_base=' + ctx.base + ' tested_base=' + testedBase + '\nRisk: ' + result.risk + '\nVerified applicable workflows: ' + result.expected.length +
    '\n' + result.executed.map(x=>'- ' + x.name + ' (' + x.jobs + ' executed jobs; run ' + x.run_id + ')').join('\n') +
    '\nPreviously executed same-tree workflows reused: ' + JSON.stringify(result.reused||[]) +
    '\nTrusted replacements: ' + result.delegated.map(x=>x.retired + ' => ' + x.replacement).join(', ') +
    '\nPackage impact: ' + result.packageImpact.mode + ' (' + result.packageImpact.reason + ')' +
    '\nTrusted policy revalidated: ' + (result.policyRevalidatedAgainst || 'not required') +
    '\nNon-gating CI advisory: ' + JSON.stringify(result.advisory).slice(0,2000);
  console.log(report);
  const ready=verifiedBase?mergeReadyReceipt(checkedCtx,files,result,env):null;
  if(ready) console.log('HH_MERGE_READY_V3:'+JSON.stringify(ready));
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY,report+'\n');
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  main().catch(error=>{
    const diagnosis = diagnoseAggregateError(error);
    const detail = String(error?.message || error).slice(0,1200);
    const escaped = (diagnosis.category + ': ' + detail).replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A');
    console.error('::error title=HH CI ' + diagnosis.category + '::' + escaped);
    console.error('CI_SPECIALIST_FAIL_CLOSED: ' + detail);
    const report = ['## HH CI blocker diagnosis', '',
      '- Category: \`' + diagnosis.category + '\`',
      '- Next action: ' + diagnosis.action,
      '- Shared symptom keys (NOT verified common root causes): ' +
        (diagnosis.symptomKeys.length ? diagnosis.symptomKeys.map(x=>'\`'+x+'\`').join(', ') : 'none'),
      '- Check exact-head job logs before combining repairs.', ''].join('\n');
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,report);
    process.exitCode=1;
  });
}
