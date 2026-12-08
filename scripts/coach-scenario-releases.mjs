import {readFileSync,existsSync,lstatSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
const catalog=JSON.parse(readFileSync(new URL('../docs/coaching/scenario-releases.json',import.meta.url),'utf8'))
const idPattern=/^[a-z0-9][a-z0-9-]{1,99}$/
const shaPattern=/^[0-9a-f]{40}$/
const safePath=p=>typeof p==='string'&&/^[A-Za-z0-9_./-]+$/.test(p)&&!p.startsWith('/')&&!p.startsWith('-')&&p.split('/').every((v,i,a)=>v!=='.'&&v!=='..'&&(v!==''||i===a.length-1))
export function validateCatalog(c){
 if(c?.schema!==1||!Array.isArray(c.scopes)||!Array.isArray(c.releases))throw Error('Invalid catalog')
 const scopes=new Map(),releases=new Map()
 for(const s of c.scopes){if(!idPattern.test(s.id)||scopes.has(s.id)||!s.paths?.length||s.paths.some(p=>!safePath(p)))throw Error('Invalid scope');scopes.set(s.id,s)}
 for(const r of c.releases){
  if(!idPattern.test(r.id)||releases.has(r.id)||!scopes.has(r.scope)||!shaPattern.test(r.commit)||!['selected','baseline','candidate','rejected','retired'].includes(r.state))throw Error('Invalid release')
  const scope=scopes.get(r.scope),seen=new Set()
  for(const f of r.files||[]){if(!scope.paths.includes(f.path)||seen.has(f.path)||!shaPattern.test(f.blob)||!safePath(f.archive)||!f.archive.startsWith('docs/coaching/scenario-archive/'+r.id+'/'))throw Error('Invalid archived file');seen.add(f.path)}
  releases.set(r.id,r)
 }
 for(const [scope,id] of Object.entries(c.selected||{})){const r=releases.get(id);if(r?.scope!==scope||r.state!=='selected')throw Error('Invalid selected release')}
 return {scopes,releases}
}
export function insideScope(scope,p){return safePath(p)&&!p.endsWith('/')&&scope.paths.some(x=>x.endsWith('/')?p.startsWith(x):x===p)}
export function gitBlob(buffer){return createHash('sha1').update('blob '+buffer.length+'\0').update(buffer).digest('hex')}
export function canRestore(scope,release,branch,dirty,files){
 return !scope.inspectionOnly&&release.state!=='rejected'&&typeof branch==='string'&&/^(codex\/|restore\/)/.test(branch)&&!['codex/public-book-library','codex/bootstrap-books'].includes(branch)&&!dirty&&files.length>0&&new Set(files).size===files.length&&files.every(p=>insideScope(scope,p))
}
const {scopes,releases}=validateCatalog(catalog)
function releaseFor(id){const r=releases.get(id);if(!r)throw Error('Unknown release '+id);return [r,scopes.get(r.scope)]}
function checkArchives(r){for(const f of r.files||[]){if(gitBlob(readFileSync(resolve(root,f.archive)))!==f.blob)throw Error('Archive hash mismatch: '+f.path)}}
function assertCommit(sha){if(!shaPattern.test(sha)||git('rev-parse','--verify',sha+'^{commit}')!==sha)throw Error('Commit unavailable; fetch retained history')}
function output(data){process.stdout.write(JSON.stringify(data,null,2)+'\n')}
function run(args){
 const [command,id,...rest]=args
 if(command==='list'){output(catalog);return}
 if(command==='capture'){
  const scope=scopes.get(id),[newId,commit]=rest
  if(!scope||!idPattern.test(newId)||releases.has(newId)||rest.length!==2)throw Error('Use capture SCOPE NEW_RELEASE_ID FULL_COMMIT_SHA')
  assertCommit(commit)
  output({id:newId,scope:id,state:'candidate',commit,note:'Review before appending; does not activate a runtime release.'})
  return
 }
 const [r,scope]=releaseFor(id)
 checkArchives(r)
 if(command==='verify'){
  if(r.files?.length){const differences=r.files.filter(f=>!existsSync(resolve(root,f.path))||gitBlob(readFileSync(resolve(root,f.path)))!==f.blob).map(f=>f.path);output({release:r.id,archiveIntegrity:true,matchesWorkingTree:differences.length===0,differences});if(differences.length)process.exitCode=1;return}
  assertCommit(r.commit);const diff=git('diff','--name-only',r.commit,'--',...scope.paths);output({release:r.id,matchesWorkingTree:!diff,differences:diff?diff.split('\n'):[]});if(diff)process.exitCode=1;return
 }
 if(command==='plan'){
  assertCommit(r.commit);output({release:r.id,state:r.state,commit:r.commit,scope:scope.paths,diff:git('diff','--stat',r.commit,'--',...scope.paths),note:'Read-only; inspect dependencies, consent and protocol compatibility before any restore.'});return
 }
 if(command==='restore'){
  if(rest[0]!=='--apply')throw Error('Explicit --apply and exact tracked file paths required; use plan first')
  const files=rest.slice(1),branch=git('branch','--show-current'),dirty=Boolean(git('status','--porcelain'))
  if(!canRestore(scope,r,branch,dirty,files))throw Error('Restore denied: use a clean non-production feature branch, approved release and exact scoped files')
  assertCommit(r.commit)
  for(const p of files){git('ls-files','--error-unmatch','--',p);if(!lstatSync(resolve(root,p)).isFile())throw Error('Not a regular file: '+p);if(git('cat-file','-t',r.commit+':'+p)!=='blob')throw Error('Source is not a file: '+p)}
  git('restore','--source='+r.commit,'--worktree','--',...files)
  output({restored:files,release:r.id,note:'Working tree only. Review diff, run tests and explicitly approve new PR. No publish.'});return
 }
 throw Error('Commands: list, capture, verify, plan, restore')
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{run(process.argv.slice(2))}catch(error){console.error(error.message);process.exitCode=1}}
