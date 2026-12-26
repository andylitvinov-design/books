// Offline exact-source report exporter. No connection, credentials or database writes.
// Input metadata must be a real readback from production or an isolated loopback DB.
// Generated digest maps remain candidates until production registration/readback.
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'

const repo=path.resolve(fileURLToPath(new URL('../',import.meta.url)))
const [snapshotPath,outputPath,sourceCommit,releaseScope='course']=process.argv.slice(2)
if(!['course','brs'].includes(releaseScope))throw Error('Unsupported exact release scope')
if(!snapshotPath||!outputPath||!/^[a-f0-9]{40}$/.test(sourceCommit||''))
 throw Error('Usage: export-self-discovery-completion <technical-db-snapshot.json> <output-dir> <source-commit> [course|brs]')
const snapshot=JSON.parse(await fs.readFile(path.resolve(snapshotPath),'utf8'))
if(snapshot.schema!=='hh-self-discovery-completion-db-snapshot.v1'||
 !['production-read-only','isolated-loopback'].includes(snapshot.evidence)||
 snapshot.sourceCommit!==sourceCommit||
 snapshot.targetInterpretationVersion!=='2026-10-17.v3'||
 !Number.isFinite(Date.parse(snapshot.capturedAt||''))||
 !Array.isArray(snapshot.entries)||snapshot.entries.length===0)
 throw Error('SELF_DISCOVERY_COMPLETION_INVALID_SNAPSHOT')

const output=path.resolve(outputPath)
const git=(args,options={})=>execFileSync('git',args,{cwd:repo,maxBuffer:32*1024*1024,...options})
// A caller must explicitly prepare the source commit first. Never fetch a floating
// branch, write an approval marker, or invent a commit to get through this check.
git(['cat-file','-e',sourceCommit+'^{commit}'],{stdio:'ignore'})
const root=await fs.mkdtemp(path.join(os.tmpdir(),'hh-self-discovery-ru-source-'))
const sourcePaths=[
 'lib/assessments','data/assessments',
 'scripts/export-self-discovery-completion.mjs',
 'scripts/export-assessment-interpretations.mjs','scripts/interpretation-export-scope.mjs',
 'scripts/interpretation-source-proof.mjs','scripts/prepare-interpretation-seed.mjs',
 'scripts/compact-interpretation-sql.mjs','package.json','package-lock.json',
]
const digest=value=>'sha256:'+crypto.createHash('sha256').update(value).digest('hex')
try{
 const archive=git(['archive','--format=tar',sourceCommit,'--',...sourcePaths],{maxBuffer:128*1024*1024})
 execFileSync('tar',['-xf','-','-C',root],{input:archive,maxBuffer:8*1024*1024})
 const files=git(['ls-tree','-r','-z',sourceCommit,'--',...sourcePaths],{encoding:'utf8'})
  .split('\0').filter(Boolean).map(line=>{
   const match=/^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(line)
   if(!match)throw Error('SELF_DISCOVERY_COMPLETION_UNSUPPORTED_SOURCE_ENTRY')
   return {path:match[3],sha:match[2]}
  })
 if(!files.length||new Set(files.map(file=>file.path)).size!==files.length)
  throw Error('SELF_DISCOVERY_COMPLETION_INVALID_SOURCE_TREE')
 if((await fs.readFile(fileURLToPath(import.meta.url),'utf8'))!==
    (await fs.readFile(path.join(root,'scripts/export-self-discovery-completion.mjs'),'utf8')))
  throw Error('SELF_DISCOVERY_COMPLETION_EXPORTER_SOURCE_DRIFT')
 await fs.symlink(path.join(repo,'node_modules'),path.join(root,'node_modules'),'dir')
 const load=file=>import(pathToFileURL(path.join(root,file)).href)
 const editions=releaseScope==='brs'?
  (await load('data/assessments/brs-native-v1.mjs')).BRS_NATIVE_DEFINITIONS:
  [...(await load('data/assessments/self-discovery-ru-completion-v1.mjs')).SELF_DISCOVERY_RU_COMPLETION_DEFINITIONS,
   ...(await load('data/assessments/native-course-completion-v1.mjs')).NATIVE_COURSE_COMPLETION_DEFINITIONS,
   ...(await load('data/assessments/brs-native-v1.mjs')).BRS_NATIVE_DEFINITIONS]
 const {canonicalJSON}=await load('lib/assessments/contracts.js')
 const {getDefinitionById}=await load('lib/assessments/definitions.js')
 if(!editions.length||editions.length!==snapshot.entries.length||new Set(editions.map(d=>d.id)).size!==editions.length)
  throw Error('SELF_DISCOVERY_COMPLETION_SOURCE_SCOPE_MISMATCH')
 const seen=new Set(),db=[]
 for(const entry of snapshot.entries){
  if(!entry||seen.has(entry.id)||entry.status!=='published'||!['en','ru','es'].includes(entry.instrument_locale)||
   entry.missing_report_locales?.length!==2||
   !['en','ru'].every(locale=>entry.missing_report_locales.includes(locale)))
   throw Error('SELF_DISCOVERY_COMPLETION_DB_COLLISION_OR_PARTIAL')
  seen.add(entry.id)
  const d=editions.find(definition=>definition.id===entry.id)
  if(!d||d.key!==entry.definition_key||d.version!==entry.definition_version||d.instrumentLocale!==entry.instrument_locale||
   d.contentHash!==entry.content_hash||canonicalJSON(getDefinitionById(d.id))!==canonicalJSON(d)||
   digest(canonicalJSON(d))!==entry.definition_digest)
   throw Error('SELF_DISCOVERY_COMPLETION_DB_SOURCE_MISMATCH '+entry.id)
  const {contentHash,...payload}=d
  if(digest(canonicalJSON(payload))!==contentHash)
   throw Error('SELF_DISCOVERY_COMPLETION_SOURCE_HASH_MISMATCH '+d.key)
  db.push({definition_key:d.key,definition_version:d.version,instrument_locale:d.instrumentLocale,status:'published',
   missing_report_locales:entry.missing_report_locales,definition:d})
 }
 if(seen.size!==editions.length)throw Error('SELF_DISCOVERY_COMPLETION_DB_COVERAGE_MISMATCH')
 const scope={schema:'hh-interpretation-exact-scope.v1',targetInterpretationVersion:snapshot.targetInterpretationVersion,
  entries:editions.map(d=>({id:d.id,definitionKey:d.key,instrumentLocale:d.instrumentLocale,contentHash:d.contentHash}))}
 const dbFile=path.join(root,'technical-db.json'),scopeFile=path.join(root,'scope.json'),proofFile=path.join(root,'source-tree-proof.json')
 await fs.writeFile(dbFile,JSON.stringify(db))
 await fs.writeFile(scopeFile,JSON.stringify(scope))
 await fs.writeFile(proofFile,JSON.stringify({commit:sourceCommit,files}))
 await fs.mkdir(output,{recursive:true})
 const exportDir=path.join(output,'export'),seedDir=path.join(output,'seed')
 execFileSync(process.execPath,[path.join(root,'scripts/export-assessment-interpretations.mjs'),root,dbFile,exportDir,sourceCommit],
  {cwd:root,stdio:'inherit',timeout:600000,env:{...process.env,HH_SOURCE_TREE_MANIFEST:proofFile,HH_INTERPRETATION_SCOPE_FILE:scopeFile}})
 execFileSync(process.execPath,[path.join(root,'scripts/prepare-interpretation-seed.mjs'),exportDir,seedDir],
  {cwd:root,stdio:'inherit',timeout:600000,env:{...process.env,HH_ALLOW_DRAFT_SEED:'0'}})
 const manifest=JSON.parse(await fs.readFile(path.join(exportDir,'manifest.json'),'utf8'))
 const records=JSON.parse(await fs.readFile(path.join(exportDir,'records.json'),'utf8'))
 if(manifest.sourceTreeVerified!==true||manifest.draft!==false||manifest.sourceCommit!==sourceCommit||
  manifest.recordCount!==editions.length*2||manifest.scopeCount!==editions.length||manifest.failures?.length!==0||records.length!==editions.length*2||
  !Number.isSafeInteger(manifest.parityChecks)||manifest.parityChecks<=0)
  throw Error('SELF_DISCOVERY_COMPLETION_EXPORT_NOT_VERIFIED')
 const receipt={schema:'hh-self-discovery-completion-export.v1',sourceCommit,
  databaseEvidence:snapshot.evidence,databaseCapturedAt:snapshot.capturedAt,
  status:'candidate_pending_production_registration_readback',releaseScope,definitionCount:editions.length,recordCount:editions.length*2,
  parityChecks:manifest.parityChecks,sourceTreeFileCount:files.length,
  snapshotSha256:digest(await fs.readFile(path.resolve(snapshotPath))),
  manifestSha256:digest(await fs.readFile(path.join(exportDir,'manifest.json'))),
  recordsSha256:digest(await fs.readFile(path.join(exportDir,'records.json'))),
  note:'Verified source and finite-domain parity. This receipt does not assert production insertion, runtime approval, merge or LIVE.'}
 await fs.writeFile(path.join(output,'receipt.json'),JSON.stringify(receipt,null,2)+'\n')
 console.log('SELF_DISCOVERY_COMPLETION_EXPORT_RECEIPT '+JSON.stringify(receipt))
}finally{
 await fs.rm(root,{recursive:true,force:true})
}
