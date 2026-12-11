// Exact tested-merge routing for the costly public Site Video + protected owner E2E.
// Only a narrow set of previously reviewed public-display files can defer the
// browser to production push/manual QA. Private, API, auth and unknown stay FULL.
import {execFileSync} from 'node:child_process';
import {appendFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {SHARED_COACH_DISPATCHER, verifiedCoachOnlySharedRouting} from '../lib/ci/coach-only-impact.mjs';

const SAFE_DISPLAY = [
  /^components\/(?:personal-testimonials|home-testimonial-more|public-site-header|site-navigation|mobile-bottom-navigation)\.(?:tsx|jsx|css)$/,
  /^components\/spanish-[\w-]+\.(?:tsx|jsx|css)$/,
  /^data\/(?:about-es|spanish-[\w-]+)\.(?:ts|js)$/,
  /^app\/(?:\[locale\]|en|ru|es)\/about\/page\.tsx$/,
  /^tests\/(?:personal-testimonials[\w.-]*|home-testimonial-lazy-disclosure|es-about|es-public-site|about-page|ru-about-video-presentation)\.test\.mjs$/,
  /^public\/images\/holistic-house\/video-posters\/[\w./-]+$/,
  /^\.github\/workflows\/site-video-browser\.yml$/,
  /^scripts\/ci-site-video-scope\.mjs$/,
  /^tests\/ci-site-video-scope\.test\.mjs$/,
];

// Exact CI policy sources with no production application import or runtime
// path. Core, actionlint and the applicable independent specialist source
// contracts still run. Do not generalize to all tests, workflows or lib files.
const CI_ROUTING_ONLY = new Set([
  'scripts/ci-site-video-scope.mjs',
  'tests/ci-site-video-scope.test.mjs',
  'lib/ci/coach-only-impact.mjs',
  'tests/ci-coach-only-impact.test.mjs',
  'tests/ci-pr-selective-workflows.test.mjs',
  'tests/pr-fast-lane.test.mjs',
  'docs/operations/CI_RELEASE_POLICY.md',
  '.github/workflows/hh-pr-core-release.yml',
  '.github/workflows/site-video-browser.yml',
  '.github/workflows/hh-profile-axis-matching.yml',
  '.github/workflows/practice-google-browser.yml',
  '.github/workflows/hh-private-audio-e2e.yml',
  '.github/workflows/hh-personal-coaching-session.yml',
  // #6418 combined these independent CI owners with the Site Video proof
  // helper. Their workflow/contract edits do not change the video runtime.
  '.github/workflows/ia-v2.yml',
  '.github/workflows/release-reaudit.yml',
  // Public snapshot/job and Services test routing are detached CI inputs.
  '.github/workflows/hh-public-performance-audit.yml',
  'scripts/ci-public-services-plan.mjs',
  'tests/ci-public-services-plan.test.mjs',
  'tests/ci-workflow-globs.test.mjs',
]);

function onlyReviewedCiRouting(files) {
  return Array.isArray(files) && files.length > 0 && files.length <= CI_ROUTING_ONLY.size &&
    new Set(files.map(file => file?.filename)).size === files.length &&
    files.every(file => file && file.status === 'modified' && !file.previous_filename &&
      CI_ROUTING_ONLY.has(file.filename));
}

export function needsFullSiteVideoBrowser(files) {
  if (onlyReviewedCiRouting(files)) return false;
  return !Array.isArray(files) || files.length === 0 || files.length > 3000 ||
    new Set(files.map(file => file?.filename)).size !== files.length ||
    files.some(file => !file || file.status !== 'modified' || file.previous_filename ||
      typeof file.filename !== 'string' || !SAFE_DISPLAY.some(re => re.test(file.filename)) ||
      file.filename.split('/').some(part => part === '..' || part === '.'));
}

export function classifyExactSiteVideo(env = process.env, git = execFileSync) {
  if (env.GITHUB_EVENT_NAME !== 'pull_request') return {full:true,reason:'MANUAL_OR_PRODUCTION'};
  const head = env.HH_HEAD_SHA || '';
  const merge = env.GITHUB_SHA || '';
  if (!/^[0-9a-f]{40}$/i.test(head) || !/^[0-9a-f]{40}$/i.test(merge))
    return {full:true,reason:'MISSING_EXACT_IDENTITY'};
  const opts={encoding:'utf8', maxBuffer:4*1024*1024, stdio:['ignore','pipe','pipe']};
  try {
    const rev=ref=>String(git('git',['rev-parse',ref],opts)).trim();
    if (rev('HEAD')!==merge || rev('HEAD^2')!==head) return {full:true,reason:'UNTRUSTED_MERGE'};
    const base=rev('HEAD^1');
    if(!/^[0-9a-f]{40}$/i.test(base)) return {full:true,reason:'UNTRUSTED_BASE'};
    const raw=String(git('git',['diff','--no-renames','--name-status','-z',base,'HEAD'],opts));
    const rows=raw.split('\0');
    if(rows.pop()!=='' || !rows.length || rows.length%2) return {full:true,reason:'INVALID_CHANGED_FILES'};
    const files=[];
    for(let i=0;i<rows.length;i+=2){
      if(!rows[i+1])return {full:true,reason:'EMPTY_FILE_NAME'};
      files.push({status:rows[i]==='M'?'modified':rows[i],filename:rows[i+1]});
    }
    // Coach-only additions to the shared dispatcher cannot affect the video
    // editor or owner media routes. This source proof is strict and fail closed.
    if (files.some(row => row.filename === SHARED_COACH_DISPATCHER)) {
      const before=String(git('git',['show',base+':'+SHARED_COACH_DISPATCHER],opts));
      const after=String(git('git',['show','HEAD:'+SHARED_COACH_DISPATCHER],opts));
      if (verifiedCoachOnlySharedRouting(files,before,after))
        return {full:false,reason:'EXACT_MY_COACH_ONLY_SHARED_API'};
    }
    if (onlyReviewedCiRouting(files)) return {full:false,reason:'EXACT_CI_ROUTING_POLICY_ONLY'};
    const full=needsFullSiteVideoBrowser(files);
    return {full,reason:full?'SENSITIVE_OR_UNCLASSIFIED':'REVIEWED_PUBLIC_DISPLAY_ONLY'};
  } catch {
    return {full:true,reason:'UNVERIFIED_GIT_HISTORY'};
  }
}

// Reuse a completed mandatory Core production build ONLY after independently
// reading its actual GitHub job and exact tested merge identity. This is not
// merge authority; the existing required Core/Specialist gate still runs.
// Incomplete proof, older policy, API failure or an unfinished Core => build.
const CORE_WORKFLOW = '.github/workflows/hh-pr-core-release.yml';
const CORE_BUILD_STEP = 'Exact proposed release production build and TypeScript check';
const CORE_IDENTITY = 'HH_CORE_BUILD_IDENTITY_V1';
const SHA = /^[0-9a-f]{40}$/;
const positiveId = x => Number.isSafeInteger(x) && x > 0;

export function exactCoreBuildIdentity(env = process.env, git = execFileSync) {
  if (env.GITHUB_EVENT_NAME !== 'pull_request' ||
      env.GITHUB_BASE_REF !== 'codex/public-book-library' ||
      !/^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPOSITORY || '') ||
      !/^[1-9]\d*$/.test(env.HH_PR_NUMBER || '') ||
      ![env.GITHUB_SHA,env.HH_HEAD_SHA,env.HH_EVENT_BASE_SHA].every(x=>SHA.test(x||''))) return null;
  const pr=Number(env.HH_PR_NUMBER);
  if (!positiveId(pr)) return null;
  const opts={encoding:'utf8',maxBuffer:2*1024*1024,stdio:['ignore','pipe','pipe'],timeout:4000};
  try {
    const get=(...args)=>String(git('git',args,opts));
    const rev=ref=>get('rev-parse',ref).trim();
    const merge=rev('HEAD'),head=rev('HEAD^2'),base=rev('HEAD^1');
    if (merge!==env.GITHUB_SHA || head!==env.HH_HEAD_SHA || base!==env.HH_EVENT_BASE_SHA) return null;
    // A PR cannot define its own Core evidence. Require the checked-out Core
    // workflow to be byte-identical to the actual protected tested BASE.
    const trusted=get('show',base+':'+CORE_WORKFLOW);
    if (!trusted.includes(CORE_IDENTITY) || !trusted.includes(CORE_BUILD_STEP) ||
        !trusted.includes('run: npm run build -- --no-lint') ||
        trusted!==get('show','HEAD:'+CORE_WORKFLOW)) return null;
    const manifest=JSON.parse(get('show','HEAD:package.json'));
    if (manifest.scripts?.build!=='next build' ||
        typeof manifest.scripts?.prebuild!=='string' || !manifest.scripts.prebuild.trim()) return null;
    return {repo:env.GITHUB_REPOSITORY,pr,merge,head,base};
  } catch { return null; }
}

export function exactCoreIdentityLog(log, identity, run) {
  if (typeof log!=='string') return false;
  // Ignore the shell command printed by Actions; only accept the unique
  // standalone runtime marker emitted by the BASE-identical ancestry step.
  const lines=log.split(/\r?\n/).map(line=>line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s+/,''));
  const markers=lines.flatMap((line,index)=>line.startsWith(CORE_IDENTITY+' ')?[index]:[]);
  const wanted=[CORE_IDENTITY,identity.pr,run.id,run.run_attempt,identity.merge,identity.head,identity.base].join(' ');
  // Independently require checkout@v4's actual checked-out SHA and the
  // marker before the first candidate-controlled readiness script runs.
  const checkout=lines.findIndex(line=>line==='[command]/usr/bin/git log -1 --format=%H');
  const readiness=lines.findIndex(line=>line==='##[group]Run node scripts/ci-pr-readiness.mjs');
  return markers.length===1 && checkout>=0 && readiness>checkout+1 &&
    lines[checkout+1]?.trim()===identity.merge &&
    markers[0]>checkout+1 && markers[0]<readiness && lines[markers[0]].trim()===wanted;
}

function inspectCoreBuild(identity, read, matchesRuntime = () => true) {
  const unavailable = {proof:null,pending:false};
  if (!identity || typeof read!=='function') return unavailable;
  try {
    const prefix='/repos/'+identity.repo+'/actions';
    const result=read(prefix+'/workflows/hh-pr-core-release.yml/runs?event=pull_request&head_sha='+identity.head+'&per_page=10');
    if (!Array.isArray(result?.workflow_runs)) return unavailable;
    // The whole Core workflow can still be waiting for this very Specialist.
    // Read the completed build JOB, not the entire workflow conclusion.
    const candidates=result.workflow_runs.filter(run=>positiveId(run.id) && positiveId(run.run_attempt) &&
      run.event==='pull_request' && run.head_sha===identity.head &&
      run.head_repository?.full_name===identity.repo &&
      String(run.path||'').split('@')[0]===CORE_WORKFLOW).slice(0,2);
    let pending = false;
    for (const [index, run] of candidates.entries()) {
      const jobs=read(prefix+'/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100');
      if (!Array.isArray(jobs?.jobs) || jobs.total_count!==jobs.jobs.length) continue;
      const core=jobs.jobs.filter(job=>job.name==='core-lint-types-build');
      if (core.length!==1) continue;
      const job=core[0];
      if (!positiveId(job.id) || job.run_id!==run.id || !Array.isArray(job.steps)) continue;
      const builds=job.steps.filter(step=>step.name===CORE_BUILD_STEP);
      const ancestry=job.steps.filter(step=>step.name==='Verify bounded shallow scope ancestry before PR routing');
      if (builds.length!==1 || ancestry.length!==1 || ancestry[0].status!=='completed' ||
          ancestry[0].conclusion!=='success') continue;
      const build = builds[0];
      const built = build.status==='completed' && build.conclusion==='success';
      // An active newest build can justify a short wait. Only the completed
      // job and immutable checkout receipt below can justify skipping work.
      if (index===0 && run.status==='in_progress' && job.status==='in_progress' &&
          (build.status==='in_progress' || built)) pending = true;
      if (!built || job.status!=='completed' || job.conclusion!=='success') continue;
      const log = read(prefix+'/jobs/'+job.id+'/logs',true);
      if (exactCoreIdentityLog(log,identity,run) && matchesRuntime(log))
        return {proof:{runId:run.id,attempt:run.run_attempt,jobId:job.id},pending:false};
    }
    return {proof:null,pending};
  } catch { /* A read-only optimization can never manufacture a green build. */ }
  return unavailable;
}

export function verifiedCompletedCoreBuild(identity, read, matchesRuntime) {
  return inspectCoreBuild(identity, read, matchesRuntime).proof;
}

export function matchesCoreCoachingRuntime(log, {imageVersion,nodeVersion,npmVersion}) {
  if (![imageVersion,nodeVersion,npmVersion].every(value =>
    typeof value === 'string' && /^\d+\.\d+\.\d+$/.test(value))) return false;
  const group = name => {
    const marker = '##[group]' + name;
    const lines = log.split(/\r?\n/).map(line => line.replace(/^\S+Z\s+/, ''));
    const start = lines.indexOf(marker);
    const end = lines.indexOf('##[endgroup]', start + 1);
    return start >= 0 && end > start ? lines.slice(start + 1, end) : [];
  };
  const image = group('Runner Image');
  const runtime = group('Environment details');
  return image.includes('Image: ubuntu-24.04') && image.includes('Version: ' + imageVersion) &&
    runtime.includes('node: v' + nodeVersion) && runtime.includes('npm: ' + npmVersion);
}

export async function waitForCompletedCoreBuild(identity, makeReader, {now=Date.now,sleep=delay}={}) {
  if (!identity) return null;
  const deadline = now()+75_000;
  while (now()<deadline) {
    const {proof,pending} = inspectCoreBuild(identity, makeReader(Math.min(deadline, now()+10_000)));
    if (proof || !pending) return proof;
    if (now()+10_000>=deadline) break;
    await sleep(10_000);
  }
  return null;
}


function verifiedCrossBaseCoreReuse(identity,previousHead,previousBase,run,read) {
  // A previous build on a different BASE is eligible ONLY after a complete
  // protected ancestry comparison. Current and previous proposed trees must
  // already match; no policy/schema/security/config advance can use this proof.
  if(!SHA.test(previousBase||'')||previousBase===identity.base||
     !Array.isArray(run?.pull_requests)||
     !run.pull_requests.some(p=>p.number===identity.pr&&p.head?.sha===previousHead&&
       p.base?.ref==='codex/public-book-library'))return false;
  const diff=read('/repos/'+identity.repo+'/compare/'+previousBase+'...'+identity.base+'?per_page=100');
  if(diff?.status!=='ahead'||diff.base_commit?.sha!==previousBase||
     diff.merge_base_commit?.sha!==previousBase||diff.behind_by!==0||
     !Number.isSafeInteger(diff.ahead_by)||diff.ahead_by<1||diff.ahead_by>99||
     diff.total_commits!==diff.ahead_by||!Array.isArray(diff.commits)||
     diff.commits.length!==diff.ahead_by||!diff.commits.every(c=>SHA.test(c?.sha||''))||
     diff.commits.at(-1)?.sha!==identity.base||!Array.isArray(diff.files)||
     !diff.files.length||diff.files.length>=300)return false;
  const seen=new Set();
  return diff.files.every(row=>{
    const p=row?.filename;
    if(typeof p!=='string'||p.length>512||seen.has(p)||row.previous_filename||
       !['added','modified'].includes(row.status)||/[\x00-\x1f\x7f\\]/.test(p)||
       p.split('/').some(x=>!x||x==='.'||x==='..')||
       !/^(?:app|components|lib|tests|public|content|data|docs)\//.test(p)||
       /^(?:app\/api\/|lib\/(?:ci|auth|billing|db|security|supabase|shared|config)\/|tests\/(?:ci-|pr-fast-lane|required-gate-|workflow-)|docs\/(?:operations|security|billing|payments)\/)/i.test(p)||
       /(?:^|[\/._-])(?:auth|authorization|billing|checkout|consent|credential|database|identity|invoice|medical|migration|password|payment|patient|permission|private|privacy|rls|secret|security|storage|supabase|token|wallet)(?:$|[\/._-])/i.test(p)||
       /(?:^|\/)(?:AGENTS\.md|package(?:-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|(?:next|eslint|tsconfig|middleware|vercel|layout|template|globals|global-error)(?:\.[^/]+)+)$/i.test(p))return false;
    seen.add(p);return true;
  });
}

// A SHA change alone is not a source change. Reuse only an actual previous
// successful build of the SAME proposed merge tree. A pure incorporation
// of the protected base into the previous HEAD may change the source tree.
// A different BASE additionally requires authenticated complete ancestry,
// exact original PR association and no protected/critical input changes.
// Current lint, tests, Specialist and native merge still run.
// Never chain reused/skipped builds or trust PR-authored proof.
export function verifiedEquivalentPriorCoreBuild(identity, previousHead, read) {
  if(!identity||!SHA.test(previousHead||'')||previousHead===identity.head||
     ![identity.head,identity.base,identity.merge].every(x=>SHA.test(x||''))||
     !positiveId(identity.pr)||!/^[\w.-]+\/[\w.-]+$/.test(identity.repo||'')||
     typeof read!=='function') return null;
  try {
    const root='/repos/'+identity.repo, prefix=root+'/actions';
    const getCommit=sha=>{
      const c=read(root+'/git/commits/'+sha);
      if(c?.sha!==sha||!SHA.test(c.tree?.sha||''))throw Error('UNVERIFIED_TREE');
      return c;
    };
    const source=getCommit(identity.head), previous=getCommit(previousHead);
    const sameSource=source.tree.sha===previous.tree.sha;
    const incorporatedBase=source.parents?.length===2&&
      source.parents[0]?.sha===previousHead&&source.parents[1]?.sha===identity.base;
    if(!sameSource&&!incorporatedBase)return null;
    const currentMerge=getCommit(identity.merge);
    if(currentMerge.parents?.length!==2||currentMerge.parents[0]?.sha!==identity.base||
       currentMerge.parents[1]?.sha!==identity.head||
       (!sameSource&&source.tree.sha!==currentMerge.tree.sha))return null;
    const listed=read(prefix+'/workflows/hh-pr-core-release.yml/runs?event=pull_request&head_sha='+previousHead+'&per_page=10');
    if(!Array.isArray(listed?.workflow_runs)||listed.workflow_runs.length>10)return null;
    const candidates=listed.workflow_runs.filter(run=>positiveId(run.id)&&positiveId(run.run_attempt)&&
      run.event==='pull_request'&&run.head_sha===previousHead&&
      run.repository?.full_name===identity.repo&&run.head_repository?.full_name===identity.repo&&
      String(run.path||'').split('@')[0]===CORE_WORKFLOW).sort((a,b)=>b.id-a.id||b.run_attempt-a.run_attempt);
    const run=candidates[0];
    if(!run)return null;
    const inventory=read(prefix+'/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100');
    if(!Array.isArray(inventory?.jobs)||inventory.total_count!==inventory.jobs.length||inventory.jobs.length>100)return null;
    const jobs=inventory.jobs.filter(job=>job.name==='core-lint-types-build');
    if(jobs.length!==1)return null;
    const job=jobs[0];
    if(!positiveId(job.id)||job.run_id!==run.id||job.status!=='completed'||
       job.conclusion!=='success'||!Array.isArray(job.steps))return null;
    for(const name of [CORE_BUILD_STEP,'Verify bounded shallow scope ancestry before PR routing']){
      const steps=job.steps.filter(step=>step.name===name);
      if(steps.length!==1||steps[0].status!=='completed'||steps[0].conclusion!=='success')return null;
    }
    const log=read(prefix+'/jobs/'+job.id+'/logs',true);
    if(typeof log!=='string'||log.length>24*1024*1024)return null;
    const lines=log.split(/\r?\n/).map(line=>line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s+/,''));
    const markers=lines.filter(line=>line.startsWith(CORE_IDENTITY+' '));
    if(markers.length!==1)return null;
    const fields=markers[0].trim().split(' ');
    if(fields.length!==7||!SHA.test(fields[4]||'')||!SHA.test(fields[6]||''))return null;
    const oldIdentity={...identity,head:previousHead,merge:fields[4],base:fields[6]};
    if(!exactCoreIdentityLog(log,oldIdentity,run))return null;
    const oldMerge=getCommit(oldIdentity.merge);
    if(oldMerge.parents?.length!==2||oldMerge.parents[0]?.sha!==oldIdentity.base||
       oldMerge.parents[1]?.sha!==previousHead||oldMerge.tree.sha!==currentMerge.tree.sha)return null;
    if(oldIdentity.base!==identity.base&&(!incorporatedBase||
       !verifiedCrossBaseCoreReuse(identity,previousHead,oldIdentity.base,run,read)))return null;
    return {runId:run.id,attempt:run.run_attempt,jobId:job.id,previousHead,mergeTree:currentMerge.tree.sha};
  }catch{return null;}
}

// Mandatory Core is an independent release gate. Delegate only its duplicate
// prebuild test commands, never compilation, generated media, CSP, DB or E2E.
// A protected policy change deliberately restores the complete local prebuild.
// Exact event merge + both parents are required (no moving-base guessing).
// #6419 adds source-verified static media reuse without changing the
// mandatory Core build condition or npm prebuild/test command.
const PREBUILD_CORE_POLICIES = new Set(['aed6d70922680f3c664aa793d066309a90ce8214','9e0da24ec49147ad819be43ddb475921ba4b2e3c']);
const PREBUILD_CORE_ROUTER = '80665a0c3531989d71e93d6e69ef6ef6d53ef900';
const PREBUILD_COMMAND = "node scripts/ensure-owner-video-renderer.mjs && node scripts/cache-ancient-coaching-photos.mjs && node --test tests/psychic-alchemy-featured-video.test.mjs && npm run test:coaching:release && node --test tests/public-coaching-discovery.test.mjs && node --test tests/tests-coaching-switchboard.test.mjs && node scripts/generate-soft-ocean-melody.mjs && node scripts/build-public-card-artwork.mjs && node scripts/build-report-pdf-art.mjs && node scripts/prepare-my-coach-natural-mp4.mjs";
export function verifiedCorePrebuildOwner(env=process.env,git=execFileSync) {
  const identity=exactCoreBuildIdentity(env,git);
  if(!identity) return false;
  try {
    const opts={encoding:'utf8',maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe'],timeout:4000};
    const get=(...args)=>String(git('git',args,opts));
    const core=get('rev-parse',identity.base+':'+CORE_WORKFLOW).trim();
    if(!PREBUILD_CORE_POLICIES.has(core)||get('rev-parse','HEAD:'+CORE_WORKFLOW).trim()!==core)return false;
    const router='scripts/ci-quick-route.mjs';
    if(get('rev-parse',identity.base+':'+router).trim()!==PREBUILD_CORE_ROUTER||
       get('rev-parse','HEAD:'+router).trim()!==PREBUILD_CORE_ROUTER)return false;
    const scripts=JSON.parse(get('show','HEAD:package.json')).scripts;
    if(scripts.build!=='next build'||scripts.prebuild!==PREBUILD_COMMAND||
       scripts.preprebuild||scripts.postprebuild||scripts.postbuild||
       typeof scripts['test:coaching:release']!=='string'||!scripts['test:coaching:release'].trim())return false;
    const fields=get('diff','--no-renames','--name-status','-z',identity.base,identity.merge).split('\0');
    if(fields.pop()!==''||!fields.length||fields.length%2||fields.length>4096)return false;
    const rows=[];
    for(let i=0;i<fields.length;i+=2){
      const [status,path]=fields.slice(i,i+2);
      if(!['M','A','D'].includes(status)||!path||/[\x00-\x1f\x7f]/.test(path)||
         path.split('/').some(x=>!x||x==='.'||x==='..'))return false;
      rows.push(path);
    }
    // A real runtime/config path guarantees non-doc, non-CI-only Core
    // and excludes the ASSETS/TEXT/DOCK routes under the reviewed router.
    // Unknown, test-only, pure presentation and policy-only changes fall back.
    return rows.some(path=>/^(?:app\/api\/.+\.(?:js|jsx|ts|tsx|mjs)|lib\/(?!ci\/).+\.(?:js|jsx|ts|tsx|mjs)|app\/layout\.tsx|middleware\.ts|next\.config\.ts|package(?:-lock)?\.json)$/.test(path));
  } catch {return false;}
}

function coreBuildReader(deadline=Date.now()+10_000) {
  return (endpoint,raw=false)=>{
    const remaining=deadline-Date.now();
    if (remaining<=0) throw Error('Core build proof budget exhausted');
    const out=execFileSync('gh',['api','--hostname','github.com',endpoint],{
      encoding:'utf8',maxBuffer:24*1024*1024,timeout:Math.min(remaining,4000),
      stdio:['ignore','pipe','pipe'],
    });
    return raw?out:JSON.parse(out);
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  if(process.argv[2]==='--prebuild-owner-proof'){
    if(verifiedCorePrebuildOwner())console.log('HH_CORE_PREBUILD_OWNER_VERIFIED');
    else process.exitCode=1;
  } else if(process.argv[2]==='--previous-core-proof'){
    const proof=verifiedEquivalentPriorCoreBuild(exactCoreBuildIdentity(),
      process.env.HH_PREVIOUS_HEAD_SHA,coreBuildReader());
    if(proof){
      console.log('HH_EQUIVALENT_HEAD_CORE_BUILD_REUSED: '+JSON.stringify(proof));
      if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,
        'Prior real Core build reused on an identical proposed merge tree: run '+proof.runId+'\n');
    }else process.exitCode=1;
  } else if (process.argv[2] === '--completed-core-proof') {
    const proof = verifiedCompletedCoreBuild(exactCoreBuildIdentity(), coreBuildReader(), log =>
      matchesCoreCoachingRuntime(log, {imageVersion:process.env.ImageVersion,
        nodeVersion:process.versions.node, npmVersion:process.env.HH_PERF_NPM_VERSION}));
    if (proof) console.log('HH_COMPLETED_CORE_BUILD: ' + JSON.stringify(proof));
    else process.exitCode = 1;
  } else if(process.argv[2]==='--core-plan'){
    console.log(exactCoreBuildIdentity()?'REUSE_CANDIDATE':'INDEPENDENT_BUILD');
  } else if(process.argv[2]==='--core-proof'){
    const proof=await waitForCompletedCoreBuild(exactCoreBuildIdentity(),coreBuildReader);
    if(proof){
      console.log('HH_SITE_VIDEO_CORE_BUILD_REUSED: '+JSON.stringify(proof));
      if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,
        'Exact successful Core production build reused: run '+proof.runId+', attempt '+proof.attempt+', job '+proof.jobId+'\n');
    } else {
      console.log('HH_SITE_VIDEO_CORE_BUILD_FALLBACK: exact successful Core evidence unavailable');
      process.exitCode=1;
    }
  } else {
  const choice=classifyExactSiteVideo();
  console.log('Site Video PR browser impact',choice);
  if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'full='+choice.full+'\n');
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    'Site Video real browser: '+(choice.full?'required':'DEFERRED TO MANUAL/PRODUCTION')+
    ' ('+choice.reason+')\n');
  }
}
