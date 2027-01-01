import 'server-only'
import {AppError,onlyKeys,canonicalJSON} from '../assessments/contracts.js'
import {transaction} from './database.js'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {discoveryCourseCatalog,compileDiscoveryCourse} from './discovery-course-registry.mjs'
import {prepareDiscoveryPublishedRevision,discoveryRevisionEditorView} from './discovery-course-revision-editor.mjs'

export async function lockDiscoveryRevision(db,catalog){
 await db.query("select pg_advisory_xact_lock(hashtext($1),hashtext($2))",['hh.discovery.revision',catalog.release])
}
export async function readPublishedDiscoveryRevision(db,catalog){
 // Missing table or wrong data is a release blocker, not a reason to silently
 // revert new participants to an older version.
 let row
 try{row=(await db.query('select revision_number,revision from app_private.discovery_course_revisions where course_id=$1 and catalog_release=$2 order by revision_number desc limit 1',[catalog.courseId,catalog.release])).rows[0]}
 catch(e){if(e?.code==='42P01')throw new AppError('DISCOVERY_REVISION_SCHEMA_REQUIRED',503);throw e}
 const revision=row?.revision||catalog.defaultRevision
 if(row&&row.revision_number!==revision?.number)throw new AppError('DISCOVERY_REVISION_UNVERIFIED',503)
 try{compileDiscoveryCourse(catalog.courseId,revision)}catch{throw new AppError('DISCOVERY_REVISION_UNVERIFIED',503)}
 return revision
}
export function createDiscoveryRevisionRepository(config,courseId,{transact=transaction,isOwner=verifiedCoachingQuotaOwner}={}){
 const catalog=discoveryCourseCatalog(courseId)
 if(!catalog)throw new AppError('NOT_FOUND',404)
 const owner=actor=>{if(!isOwner(actor))throw new AppError('ACCESS_DENIED',403)}
 const account=async(db,actor)=>{const row=(await db.query('select status,onboarding_state from app.accounts where id=$1',[actor.id])).rows[0];if(row?.status!=='active'||row?.onboarding_state!=='active')throw new AppError('ACCESS_DENIED',403)}
 return {
  async read(actor){
   owner(actor)
   return transact(config,actor,async db=>{await account(db,actor);return discoveryRevisionEditorView(courseId,await readPublishedDiscoveryRevision(db,catalog))})
  },
  async publish(actor,input){
   owner(actor)
   onlyKeys(input,['release','expectedRevision','changes','confirm'])
   if(input.release!==catalog.release||input.confirm!==true)throw new AppError('DISCOVERY_PUBLISH_CONFIRM_REQUIRED',400)
   return transact(config,actor,async db=>{
    await account(db,actor);await lockDiscoveryRevision(db,catalog)
    const current=await readPublishedDiscoveryRevision(db,catalog)
    let next
    try{next=prepareDiscoveryPublishedRevision(courseId,current,input.expectedRevision,input.changes)}catch(e){throw new AppError(e?.message==='DISCOVERY_STALE_REVISION'?'DISCOVERY_STALE_REVISION':e?.message==='DISCOVERY_METHOD_HELD'?'DISCOVERY_METHOD_HELD':'DISCOVERY_INVALID_REVISION',409)}
    await db.query("select set_config('hh.discovery_owner_publish','approved',true)")
    const inserted=(await db.query('insert into app_private.discovery_course_revisions(course_id,catalog_release,revision_number,revision,published_by) values($1,$2,$3,$4::jsonb,$5) returning revision_number,revision',[courseId,catalog.release,next.number,JSON.stringify(next),actor.id])).rows[0]
    if(inserted?.revision_number!==next.number||canonicalJSON(inserted.revision)!==canonicalJSON(next))throw new AppError('DISCOVERY_REVISION_UNVERIFIED',503)
    return discoveryRevisionEditorView(courseId,await readPublishedDiscoveryRevision(db,catalog))
   })
  }
 }
}
