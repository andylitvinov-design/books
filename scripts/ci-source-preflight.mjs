#!/usr/bin/env node
// Fast syntax preflight. A full TypeScript check may be owned by the same-run mandatory Next build.
// Emits stable root fingerprints so one source defect is not counted as multiple CI failures.
import { spawnSync, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { classifyPackageImpact } from '../lib/ci/specialist-aggregate.mjs';

const MAX_FILES = 3000;
const MAX_FINDINGS = 100;
const JS_SYNTAX = /\.(?:mjs|cjs|js|jsx)$/i;
const NODE_SYNTAX = /\.(?:mjs|cjs)$/i;
const REACT_JS_SYNTAX = /\.(?:js|jsx)$/i;
const TS_IMPACT = /\.(?:tsx?|jsx?)$|^(?:tsconfig(?:\.[^/]*)?\.json|next-env\.d\.ts|package(?:-lock)?\.json)$/i;

export function parsePaths(raw) {
  if (typeof raw !== 'string' || !raw.endsWith('\0')) throw Error('INVALID_DIFF_FORMAT');
  const paths = raw.slice(0, -1).split('\0');
  if (paths.length > MAX_FILES || paths.some(p => !p || p.startsWith('-') || p.startsWith('/') ||
    p.split('/').some(part => part === '..' || part === '.') || /[\x00-\x1f\x7f]/.test(p))) {
    throw Error('INVALID_DIFF_PATHS');
  }
  return [...new Set(paths)].sort();
}
export const syntaxCandidates = paths => paths.filter(p => JS_SYNTAX.test(p));
export const impactsTypes = paths => paths.some(p => TS_IMPACT.test(p));
// Mandatory Next production build typechecks the exact tested PR merge.
// Eliminate duplicate standalone tsc only for ordinary public FULL UI and
// already reviewed media editors. Privileged paths, policy/build changes,
// manual/DOCK and unknown inputs retain standalone early tsc.
// All applicable media/browser/security Specialist checks remain required.
const FULL_MEDIA_EDITOR_ONLY=new Set([
  'components/mandala-free-video-studio.tsx',
  'components/mandala-auto-video-director.tsx',
  'components/mandala-multitrack-timeline.tsx',
  'components/mandala-video-mobile.module.css',
  'components/mandala-auto-video-director.module.css',
  'components/mandala-multitrack-timeline.module.css',
]);

// Only simple source/UI/tests/docs qualify for the FULL-route duplicate
// TypeScript removal; this cannot opt out of the mandatory Next production
// typecheck and does not change Specialist ownership or routing.
const FULL_PUBLIC_PRESENTATION=/^(?:components\/[\w.\[\]\/-]+\.(?:tsx?|jsx?|css)|app\/(?:\[locale\]|en|ru|es)\/[\w.\[\]\/-]+\.(?:tsx?|jsx?|css)|tests\/[\w.\[\]\/-]+\.test\.(?:mjs|cjs|js)|docs\/design\/[\w.\[\]\/-]+\.md)$/;
const FULL_PRIVILEGED_DOMAIN=/(?:^|[\/_.-])(?:auth|oauth|login|logout|security|privacy|private|payment|payments|billing|checkout|wallet|refund|rls|secret|token|consent|admin|migration|migrations|crm|database|supabase|webhook|provider|credential|client|cabinet|account|patient|medical|health|permission|role|practitioner|assessment|coaching|coach|messenger|message|messages|inbox|notification|storage|session|contact|booking|order|prescription|report|voice|audio|video|media|recording|chat|conversation|api|ci|preflight|workflow|guard|specialist|policy|core|merge|release|deploy|vercel|github|pr)(?:[\/_.-]|$)/i;
const fullPublicTypecheckDelegation=paths=>Array.isArray(paths)&&paths.every(path=>
  FULL_MEDIA_EDITOR_ONLY.has(path)||
  (FULL_PUBLIC_PRESENTATION.test(path)&&!FULL_PRIVILEGED_DOMAIN.test(path)));

export function mayDelegateTypesToNext(paths,{eventName,route,ciOnly,nextConfig,additiveTestRegistration=false}={}) {
  // The only manifest exception is an exact BASE-proven addition to existing
  // mandatory prebuild test groups. All prior source rules remain unchanged.
  const manifestException=additiveTestRegistration===true&&Array.isArray(paths)&&
    paths.includes('package.json')&&!paths.includes('package-lock.json');
  const scopedPaths=manifestException?paths.filter(p=>p!=='package.json'):paths;
  const testsOnly=manifestException&&scopedPaths.length>0&&scopedPaths.every(p=>
    /^tests\/(?:coach|coaching)-[a-z0-9-]+\.test\.mjs$/.test(p));
  const trustedRoute=route==='CORE'||(route==='FULL'&&
    (fullPublicTypecheckDelegation(scopedPaths)||testsOnly));
  if(eventName!=='pull_request'||!trustedRoute||ciOnly!=='false'||
      !Array.isArray(paths)||!paths.length||!impactsTypes(paths)||
      typeof nextConfig!=='string'||!nextConfig.includes('export default nextConfig;')||
      /ignoreBuildErrors|ignoreDuringBuilds|\btypescript\s*:/.test(nextConfig)) return false;
  const risky=/^(?:package(?:-lock)?\.json|next(?:-env\.d\.ts|\.config\.[^/]+)|(?:tsconfig|jsconfig)(?:\.[^/]*)?\.json|\.github\/|scripts\/ci-|lib\/ci\/|tests\/ci-|eslint\.config|postcss\.config|babel\.config|\.env|\.npmrc)/;
  return scopedPaths.every(path=>typeof path==='string'&&!risky.test(path)&&
    !path.split('/').some(part=>part==='..'||part==='.') );
}
export function rootFingerprint(category, file, code, message) {
  const key = [category, String(file || ''), String(code || ''), String(message || '').trim().replace(/\s+/g, ' ')].join('\0');
  return createHash('sha256').update(key).digest('hex').slice(0, 20);
}
export function parseTypescriptDiagnostics(output) {
  const rows = [];
  const rx = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.+)$/gm;
  for (const m of String(output).matchAll(rx)) {
    const file = m[1].replace(/\\/g, '/'), message = m[5].slice(0, 500);
    rows.push({category:'source.typescript', code:m[4], file, line:Number(m[2]),
      column:Number(m[3]), message,
      root:rootFingerprint('source.typescript', file, m[4], message)});
    if (rows.length >= MAX_FINDINGS) break;
  }
  return rows;
}
export function summarizeFindings(findings) {
  const roots = new Map();
  for (const f of findings) {
    if (roots.has(f.root)) roots.get(f.root).occurrences++;
    else roots.set(f.root, {root:f.root,category:f.category,code:f.code,file:f.file,
      line:f.line ?? null,message:f.message,occurrences:1});
  }
  return [...roots.values()].sort((a,b)=>b.occurrences-a.occurrences||a.root.localeCompare(b.root));
}
function git(args) {
  return execFileSync('git', args, {encoding:'utf8', maxBuffer:10*1024*1024,stdio:['ignore','pipe','pipe']});
}
// Use the same already reviewed classifier as Core lint, but require exact
// immutable BASE source and manifest equality before trusting its result.
// Check the complete diff (including removals) rather than just syntax paths.
export function verifiedAdditiveTypeRegistration(base, paths) {
  if(!Array.isArray(paths)||!paths.includes('package.json')) return false;
  try {
    const policy='lib/ci/specialist-aggregate.mjs';
    if(git(['show',base+':'+policy])!==readFileSync(policy,'utf8'))return false;
    const raw=git(['diff','--no-renames','--name-only','-z',base,'HEAD']);
    const changed=raw?parsePaths(raw):[];
    if(JSON.stringify(changed)!==JSON.stringify(paths))return false;
    if(git(['diff','--name-only','-z','HEAD'])||git(['ls-files','--others','--exclude-standard','-z']))return false;
    const basePackage=git(['show',base+':package.json']);
    const currentPackage=git(['show','HEAD:package.json']);
    if(readFileSync('package.json','utf8')!==currentPackage)return false;
    return classifyPackageImpact({changed,basePackage,currentPackage}).mode==='core';
  }catch{return false;}
}
function changedPaths(base) {
  if (!base || base.startsWith('-') || /\s/.test(base)) throw Error('BASE_REF_REQUIRED');
  const sha=git(['rev-parse','--verify',base+'^{commit}']).trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw Error('UNVERIFIED_BASE_REF');
  // Compare the tested merge checkout, not the changing live PR files list.
  // Include uncommitted changes for local pre-push use.
  const raw=[
    git(['diff','--no-renames','--name-only','--diff-filter=ACMRT','-z',sha,'HEAD']),
    git(['diff','--no-renames','--name-only','--diff-filter=ACMRT','-z','HEAD']),
    git(['ls-files','--others','--exclude-standard','-z']),
  ].filter(Boolean).join('');
  return raw ? parsePaths(raw) : [];
}
function run(command,args,maxMs=180000) {
  const r=spawnSync(command,args,{encoding:'utf8',maxBuffer:12*1024*1024,timeout:maxMs,env:process.env});
  return {ok:!r.error&&r.status===0,output:(r.stdout||'')+'\n'+(r.stderr||''),message:r.error?r.error.message:''};
}
// Syntax-only TypeScript compiler pass: parses JSX in .js and .jsx as well as plain JS.
// No dependency graph, typecheck or emit; detect JS-only grammar errors such as TS8010.
export function checkJavascriptSyntax(paths) {
  const candidates = paths.filter(p => REACT_JS_SYNTAX.test(p));
  if (!candidates.length) return [];
  const findings = [], readable = [];
  for (const file of candidates) {
    try { readFileSync(file, 'utf8'); readable.push(file); }
    catch {
      const category = 'infrastructure.preflight', code = 'JS_READ';
      const message = 'Changed JavaScript/JSX file is not readable';
      findings.push({ category, code, file, message, root: rootFingerprint(category, file, code, message) });
    }
    if (findings.length >= MAX_FINDINGS) return findings;
  }
  if (!readable.length) return findings;
  try {
    const program = ts.createProgram(readable, {
      allowJs: true, checkJs: false, noEmit: true, noResolve: true,
      noLib: true, jsx: ts.JsxEmit.Preserve,
    });
    for (const diagnostic of program.getSyntacticDiagnostics()) {
      if (findings.length >= MAX_FINDINGS) break;
      if (!diagnostic.file) throw Error('Missing source file in JavaScript syntax diagnostic');
      const category = 'source.javascript_syntax', code = 'JS' + diagnostic.code;
      const file = diagnostic.file.fileName.replace(/\\/g, '/');
      const { line, character } = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
      const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ').slice(0, 500);
      findings.push({ category, code, file, line: line + 1, column: character + 1,
        message, root: rootFingerprint(category, file, code, message) });
    }
  } catch (error) {
    const category = 'infrastructure.preflight', code = 'JS_PARSER';
    const file = 'scripts/ci-source-preflight.mjs';
    const message = ('JavaScript syntax parser unavailable: ' + (error?.message || String(error))).slice(0, 500);
    findings.push({ category, code, file, message, root: rootFingerprint(category, file, code, message) });
  }
  return findings.slice(0, MAX_FINDINGS);
}

function checkSyntax(paths) {
  const findings=[];
  for (const file of syntaxCandidates(paths).filter(p => NODE_SYNTAX.test(p))) {
    const r=run(process.execPath,['--check',file],15000);
    if (!r.ok) {
      const message=(r.output.match(/SyntaxError:\s*(.+)/)?.[1]?.trim()||
        (r.message?'node --check failed: '+r.message:'node --check failed')).slice(0,500);
      findings.push({category:'source.javascript_syntax',code:'JS_SYNTAX',file,message,
        root:rootFingerprint('source.javascript_syntax',file,'JS_SYNTAX',message)});
    }
    if (findings.length>=MAX_FINDINGS) break;
  }
  if (findings.length < MAX_FINDINGS)
    findings.push(...checkJavascriptSyntax(paths).slice(0, MAX_FINDINGS - findings.length));
  return findings;
}
// Next 15.5.21 uses distDir/cache/.tsbuildinfo for its incremental program.
// Share that exact path only on the reviewed normal Core build configuration.
// This changes the location of compiler metadata, NOT which diagnostics run.
// Keep full standalone tsc (including tests Next ignores) and full Next typing.
export function typecheckBuildInfoPath({eventName,route,ciOnly,nextVersion,nextConfig,tsconfig,paths}={}) {
  const fallback='tsconfig.tsbuildinfo';
  if(eventName!=='pull_request'||!['CORE','FULL'].includes(route)||ciOnly!=='false'||
    nextVersion!=='15.5.21'||typeof nextConfig!=='string'||
    !nextConfig.includes('export default nextConfig;')||
    /ignoreBuildErrors|\b(?:distDir|tsconfigPath|typescript)\s*:/.test(nextConfig)||
    !Array.isArray(paths)||!paths.length||paths.some(p=>typeof p!=='string'||
      /^(?:package(?:-lock)?\.json|next(?:-env\.d\.ts|\.config\.[^/]+)|(?:tsconfig|jsconfig)(?:\.[^/]*)?\.json|\.github\/|lib\/ci\/|scripts\/ci-|tests\/ci-)/.test(p)))return fallback;
  const options=tsconfig?.compilerOptions;
  if(!options||options.incremental!==true||options.noEmit!==true||
    options.composite===true||options.tsBuildInfoFile||options.emitDeclarationOnly||
    options.declarationMap||tsconfig.extends||tsconfig.references||
    !Array.isArray(tsconfig.include)||!tsconfig.include.includes('.next/types/**/*.ts'))return fallback;
  return '.next/cache/.tsbuildinfo';
}
function checkTypes({paths,nextConfig,fullTypes,deferTypesToNext}={}) {
  // Next 15.5+ must generate route helpers before tsc on fresh checkouts.
  const next=resolve('node_modules','.bin',process.platform==='win32'?'next.cmd':'next');
  const generated=run(next,['typegen'],90000);
  if (!generated.ok) {
    const message=(generated.message||generated.output.trim()||'next typegen failed').slice(0,500);
    return [{category:'source.typegen',code:'NEXT_TYPEGEN',file:'next.config.ts',message,
      root:rootFingerprint('source.typegen','next.config.ts','NEXT_TYPEGEN',message)}];
  }
  const tsc=resolve('node_modules','.bin',process.platform==='win32'?'tsc.cmd':'tsc');
  // Reuse only TypeScript's validated incremental graph; compiler still
  // rechecks changed inputs, and Next always re-typechecks the exact PR merge.
  // A missing/stale/corrupt cache never becomes a pass-through gate.
  let cacheFile='tsconfig.tsbuildinfo';
  if(!fullTypes&&deferTypesToNext)try{
    cacheFile=typecheckBuildInfoPath({
      eventName:process.env.GITHUB_EVENT_NAME,route:process.env.HH_PREFLIGHT_ROUTE,
      ciOnly:process.env.HH_PREFLIGHT_CI_ONLY,paths,nextConfig,
      nextVersion:JSON.parse(readFileSync('node_modules/next/package.json','utf8')).version,
      tsconfig:JSON.parse(readFileSync('tsconfig.json','utf8')),
    });
    if(cacheFile!== 'tsconfig.tsbuildinfo')mkdirSync(dirname(cacheFile),{recursive:true});
  }catch{cacheFile='tsconfig.tsbuildinfo';}
  if(cacheFile!== 'tsconfig.tsbuildinfo')console.log('HH_CORE_TYPECHECK_SHARED_GRAPH: '+cacheFile);
  const r=cacheFile=== 'tsconfig.tsbuildinfo'
    ?run(tsc,['--noEmit','--incremental','--tsBuildInfoFile','tsconfig.tsbuildinfo','--pretty','false'])
    :run(tsc,['--noEmit','--incremental','--tsBuildInfoFile',cacheFile,'--pretty','false']);
  if (r.ok) return [];
  const findings=parseTypescriptDiagnostics(r.output);
  if (findings.length) return findings;
  const message=(r.message||r.output.trim().slice(0,250)||'tsc exited nonzero');
  return [{category:'infrastructure.preflight',code:'TSC_EXECUTION',file:'tsconfig.json',message,
    root:rootFingerprint('infrastructure.preflight','tsconfig.json','TSC_EXECUTION',message)}];
}
export function formatReport(paths,findings,typechecked,typecheckDelegated=false) {
  const roots=summarizeFindings(findings);
  return {schema:'hh.source-preflight.v1',status:findings.length?'failed':'passed',
    check:'source-preflight',changedFiles:paths.length,syntaxFiles:syntaxCandidates(paths).length,
    typechecked,typecheckDelegated,findingCount:findings.length,rootCount:roots.length,roots};
}
function main() {
  const args=process.argv.slice(2);
  let base=null,fullTypes=false,deferTypesToNext=false;
  for(let i=0;i<args.length;i++) {
    if(args[i]==='--base'&&args[i+1]) base=args[++i];
    else if(args[i]==='--full-types') fullTypes=true;
    else if(args[i]==='--defer-types-to-next') deferTypesToNext=true;
    else throw Error('INVALID_ARGUMENT: '+args[i]);
  }
  if(!base) throw Error('Supply --base <tested-base-sha-or-local-ref>');
  if(fullTypes&&deferTypesToNext) throw Error('CONFLICTING_TYPECHECK_OWNERS');
  const paths=changedPaths(base);
  const findings=checkSyntax(paths);
  // Fail closed to standalone tsc when a trusted Next build cannot be proven.
  let nextConfig='';
  try{nextConfig=readFileSync('next.config.ts','utf8');}catch{/* no delegation */}
  const typecheckDelegated=deferTypesToNext&&mayDelegateTypesToNext(paths,{
    eventName:process.env.GITHUB_EVENT_NAME,route:process.env.HH_PREFLIGHT_ROUTE,
    ciOnly:process.env.HH_PREFLIGHT_CI_ONLY,nextConfig,
    additiveTestRegistration:process.env.GITHUB_EVENT_NAME==='pull_request'&&
      verifiedAdditiveTypeRegistration(base,paths),
  });
  const typechecked=fullTypes||(!typecheckDelegated&&impactsTypes(paths));
  if(!findings.length&&typechecked) findings.push(...checkTypes({paths,nextConfig,fullTypes,deferTypesToNext}));
  const report=formatReport(paths,findings,typechecked,typecheckDelegated);
  if(process.env.HH_PREFLIGHT_REPORT) {
    const file=resolve(process.env.HH_PREFLIGHT_REPORT);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,JSON.stringify(report,null,2)+'\n');
  }
  if(process.env.GITHUB_STEP_SUMMARY) {
    const lines=['### Source Preflight',
      '- Changed files: '+report.changedFiles+'; syntax checked: '+report.syntaxFiles+'; TypeScript: '+(typecheckDelegated?'deferred to mandatory Next build':typechecked?'preflight checked':'not applicable'),
      '- Errors: '+report.findingCount+'; distinct source roots: '+report.rootCount,
      ...report.roots.slice(0,10).map(r=>'- '+r.code+' '+r.file+' — '+r.message.replace(/[<>|]/g,' ').slice(0,180)+' (root '+r.root+')'),''];
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
  }
  if(findings.length) {
    console.error('SOURCE_PREFLIGHT_FAILED: '+report.findingCount+' errors, '+report.rootCount+' unique roots');
    for(const r of report.roots.slice(0,30)) {
      console.error('::error file='+r.file.replace(/[,\r\n]/g,'_')+',title='+r.code+'::'+r.message.replace(/[\r\n]/g,' '));
      console.error('['+r.root+'] '+r.category+' '+r.file+(r.line?':'+r.line:'')+' '+r.message);
    }
    process.exitCode=1;
  } else console.log('SOURCE_PREFLIGHT_OK: '+paths.length+' changes; '+report.syntaxFiles+' syntax checks; TypeScript '+(typecheckDelegated?'delegated to mandatory Next build':typechecked?'passed':'not applicable'));
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])) {
  try{main();}catch(e){console.error('SOURCE_PREFLIGHT_UNAVAILABLE: '+e.message);process.exitCode=2;}
}
