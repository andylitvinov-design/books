// Offline release builder. No DB connection, no credentials, no deployment.
// The input is a read-only production metadata digest snapshot. A mismatch
// against exact Git-tracked source content aborts, never regenerates the snapshot.
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
const repo=path.resolve(fileURLToPath(new URL('../',import.meta.url)))
const [snapshotFile,outputDir,mode]=process.argv.slice(2)
if(!snapshotFile||!outputDir||!['--local','--ci-transport'].includes(mode))throw Error('Usage: prepare-sd-v16-verified-export <snapshot> <output> --local|--ci-transport')
const output=path.resolve(outputDir), snapshot=JSON.parse(await fs.readFile(path.resolve(snapshotFile),'utf8'))
if(snapshot.schema!=='hh-sd-v16-technical-db-digest-snapshot.v1'||!/^[0-9a-f]{40}$/.test(snapshot.sourceCommit)||snapshot.entries?.length!==59||snapshot.targetInterpretationVersion!=='2026-10-17.v3')throw Error('SD_V16_INVALID_SNAPSHOT')
const commit=snapshot.sourceCommit
const git=(args,options={})=>execFileSync('git',args,{cwd:repo,maxBuffer:32*1024*1024,...options})
// Only fetch a missing exact protected-branch commit, not a floating source ref.
try{git(['cat-file','-e',commit+'^{commit}'],{stdio:'ignore'})}catch{git(['fetch','--no-tags','--depth=1','origin',commit],{stdio:'inherit'})}
const root=await fs.mkdtemp(path.join(os.tmpdir(),'hh-sd-v16-c1-'))
const paths=['lib/assessments','data/assessments','scripts/export-assessment-interpretations.mjs','scripts/interpretation-export-scope.mjs','scripts/interpretation-source-proof.mjs','scripts/prepare-interpretation-seed.mjs','scripts/compact-interpretation-sql.mjs','package.json','package-lock.json','docs/assessments/sd-v16-interpretation-scope-20261210.json']
const sha=x=>'sha256:'+crypto.createHash('sha256').update(x).digest('hex')
try{
 // Git archive and ls-tree both use the exact pinned commit. Include the
 // entire assessment source directories, including every .mjs dependency.
 const archive=git(['archive','--format=tar',commit,'--',...paths],{maxBuffer:128*1024*1024})
 execFileSync('tar',['-xf','-','-C',root],{input:archive,maxBuffer:8*1024*1024})
 await fs.symlink(path.join(repo,'node_modules'),path.join(root,'node_modules'),'dir')
 const entries=git(['ls-tree','-r','-z',commit,'--',...paths],{encoding:'utf8'}).split('\0').filter(Boolean).map(line=>{
  const m=/^(\d+) blob ([0-9a-f]{40})\t(.+)$/.exec(line)
  if(!m||m[1]!=='100644'&&m[1]!=='100755')throw Error('SD_V16_UNEXPECTED_SOURCE_TREE_ENTRY')
  return {path:m[3],sha:m[2]}
 })
 if(!entries.length||new Set(entries.map(e=>e.path)).size!==entries.length)throw Error('SD_V16_TREE_EMPTY_OR_DUPLICATE')
 const proof={commit,files:entries}
 const {ASSESSMENT_DEFINITIONS}=await import(pathToFileURL(path.join(root,'lib/assessments/definitions.js')).href)
 const {canonicalJSON}=await import(pathToFileURL(path.join(root,'lib/assessments/contracts.js')).href)
 const scopePath=path.join(root,'docs/assessments/sd-v16-interpretation-scope-20261210.json'),scope=JSON.parse(await fs.readFile(scopePath,'utf8'))
 if(scope.entries.length!==59||scope.targetInterpretationVersion!==snapshot.targetInterpretationVersion)throw Error('SD_V16_SCOPE_MISMATCH')
 const ids=new Set(),db=[]
 for(const row of snapshot.entries){
  if(ids.has(row.id)||row.status!=='published'||row.missing_report_locales?.length!==2||!['en','ru'].every(l=>row.missing_report_locales.includes(l)))throw Error('SD_V16_SNAPSHOT_COLLISION_OR_PARTIAL '+row.id)
  ids.add(row.id)
  const pin=scope.entries.find(e=>e.id===row.id)
  const matches=ASSESSMENT_DEFINITIONS.filter(d=>d.id===row.id&&d.contentHash===row.content_hash&&d.key===row.definition_key&&d.version===row.definition_version&&d.instrumentLocale===row.instrument_locale)
  if(!pin||pin.contentHash!==row.content_hash||matches.length!==1||sha(canonicalJSON(matches[0]))!==row.definition_digest)throw Error('SD_V16_DB_SOURCE_DIGEST_MISMATCH '+row.id)
  db.push({definition_key:row.definition_key,definition_version:row.definition_version,instrument_locale:row.instrument_locale,status:row.status,missing_report_locales:row.missing_report_locales,definition:matches[0]})
 }
 await fs.mkdir(output,{recursive:true})
 const dbPath=path.join(root,'technical-db.json'),proofPath=path.join(root,'source-tree-proof.json'),exportDir=path.join(output,'export'),seedDir=path.join(output,'seed')
 await fs.writeFile(dbPath,JSON.stringify(db));await fs.writeFile(proofPath,JSON.stringify(proof))
 execFileSync(process.execPath,[path.join(root,'scripts/export-assessment-interpretations.mjs'),root,dbPath,exportDir,commit],{cwd:root,stdio:'inherit',env:{...process.env,HH_SOURCE_TREE_MANIFEST:proofPath,HH_INTERPRETATION_SCOPE_FILE:scopePath},timeout:180000})
 execFileSync(process.execPath,[path.join(root,'scripts/prepare-interpretation-seed.mjs'),exportDir,seedDir],{cwd:root,stdio:'inherit',env:{...process.env,HH_ALLOW_DRAFT_SEED:'0'},timeout:180000})
 const manifest=JSON.parse(await fs.readFile(path.join(exportDir,'manifest.json'),'utf8')),records=JSON.parse(await fs.readFile(path.join(exportDir,'records.json'),'utf8'))
 if(manifest.sourceTreeVerified!==true||manifest.draft!==false||manifest.sourceCommit!==commit||manifest.recordCount!==118||manifest.failures.length||records.length!==118||!manifest.parityChecks)throw Error('SD_V16_EXPORT_UNVERIFIED')
 const receipt={sourceCommit:commit,recordCount:records.length,parityChecks:manifest.parityChecks,snapshotSha256:sha(await fs.readFile(path.resolve(snapshotFile))),sourceTreeFileCount:entries.length,manifestSha256:sha(await fs.readFile(path.join(exportDir,'manifest.json')))}
 await fs.writeFile(path.join(output,'receipt.json'),JSON.stringify(receipt,null,2)+'\n')
 console.log('SD_V16_EXPORT_RECEIPT '+JSON.stringify(receipt))
 if(mode==='--ci-transport'){
  // Exact canonical nonpersonal report payloads only. Never emit questions,
  // source DB rows, answers, user IDs or credentials. Chunk gzip for bounded
  // CI transport; reconstruct and verify every record hash before DB INSERT.
  const envelope={receipt,manifest,records:records.map(({payload_canonical,...row})=>row)}
  const encoded=gzipSync(Buffer.from(JSON.stringify(envelope)),{level:9}).toString('base64')
  const chunks=encoded.match(/.{1,6000}/g)||[]
  if(chunks.length>120)throw Error('SD_V16_TRANSPORT_TOO_LARGE')
  console.log('SD_V16_TRANSPORT_META '+JSON.stringify({chunks:chunks.length,base64Sha256:sha(encoded)}))
  chunks.forEach((chunk,index)=>console.log('SD_V16_TRANSPORT '+String(index+1).padStart(3,'0')+'/'+String(chunks.length).padStart(3,'0')+' '+chunk))
 }
}finally{await fs.rm(root,{recursive:true,force:true})}
