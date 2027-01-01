// Offline assembly only. Never connects to a database or approves a translation.
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {canonicalJSON} from '../lib/assessments/contracts.js'
import {getDefinitionById} from '../lib/assessments/definitions.js'
import {V16_RU_EDITIONS} from '../data/assessments/v16-ru-edition-release.mjs'
import {makeV16RussianRegistrationSql} from './compile-v16-ru-registration-seed.mjs'
export function prepareV16RuCourseRegistration(inventory,seedGroups,approval,lookup,canonicalJSON,hashDefinition){
 const eligible=inventory.filter(e=>e.stage==='dependency'||e.stage==='review-candidate')
 if(!approval||approval.approved!==true||approval.release!=='hh-self-discovery-v16-ru-20261209-r1'||!Array.isArray(approval.definitionIds))throw Error('V16_COURSE_SEED_APPROVAL_REQUIRED')
 const approved=new Set(approval.definitionIds)
 if(approved.size!==approval.definitionIds.length||approved.size!==eligible.length||eligible.some(e=>!approved.has(e.pin.id)))throw Error('V16_COURSE_SEED_EXACT_APPROVAL_REQUIRED')
 const seeds=seedGroups.flat()
 const definitions=eligible.map(e=>{
  const matches=seeds.filter(d=>d.id===e.pin.id)
  if(matches.length!==1)throw Error('V16_COURSE_SEED_AMBIGUOUS')
  const d=matches[0],p=e.pin
  if(d.key!==e.key||d.instrumentLocale!=='ru'||d.version!==p.version||d.translationVersion!==p.translationVersion||d.scoringVersion!==p.scoringVersion||d.contentHash!==p.contentHash||d.questions?.length!==p.questionCount||d.source?.translationSourceDefinitionId!==e.sourcePin.id||d.source?.translationSourceContentHash!==e.sourcePin.contentHash)throw Error('V16_COURSE_SEED_PIN_MISMATCH')
  const runtime=lookup(p.id)
  if(!runtime||canonicalJSON(runtime)!==canonicalJSON(d))throw Error('V16_COURSE_SEED_CANONICAL_MISMATCH')
  if(hashDefinition(runtime)!==e.definitionCanonicalHash)throw Error('V16_COURSE_SEED_HASH_MISMATCH')
  return d
 })
 return definitions
}
export function v16DefinitionDigest(definition){
 const {contentHash,...payload}=definition
 return 'sha256:'+createHash('sha256').update(canonicalJSON(payload)).digest('hex')
}
export async function readV16CourseSeedGroups(){
 const specs=[['v14-localized-ru-20261208.sql','$hh_v14_ru$'],['v16-localized-ru-20261209.sql','$hh_v16_ru$']]
 return Promise.all(specs.map(async([file,delimiter])=>{
  const sql=await readFile(new URL('../supabase/seeds/'+file,import.meta.url),'utf8')
  const parts=sql.split(delimiter)
  if(parts.length!==3)throw Error('V16_COURSE_SEED_FORMAT')
  return JSON.parse(parts[1])
 }))
}
export async function compileV16RuCourseRelease(approval){
 const seeds=await readV16CourseSeedGroups()
 const definitions=prepareV16RuCourseRegistration(V16_RU_EDITIONS,seeds,approval,getDefinitionById,canonicalJSON,v16DefinitionDigest)
 return {sql:makeV16RussianRegistrationSql(definitions),definitions:definitions.map(d=>({id:d.id,key:d.key,questionCount:d.questions.length}))}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [approvalPath,output]=process.argv.slice(2)
 if(!approvalPath||!output)throw Error('Explicit approved manifest and output path required')
 const approval=JSON.parse(await readFile(approvalPath,'utf8'))
 const compiled=await compileV16RuCourseRelease(approval)
 // Never overwrite an existing release artifact.
 await writeFile(output,compiled.sql,{flag:'wx'})
 console.log(JSON.stringify({count:compiled.definitions.length,questions:compiled.definitions.reduce((n,d)=>n+d.questionCount,0),output}))
}
