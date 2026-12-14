import 'server-only'
import {AppError,onlyKeys,canonicalJSON} from '../assessments/contracts.js'
import {V16_CATALOG} from './personality-v16-modular.mjs'
import {V16_RU_EDITIONS,V16_RU_EDITION_RELEASE,compileV16RussianCourse} from './personality-v16-russian-release.mjs'
import {prepareV16PublishedRevision} from './personality-v16-revision-editor.mjs'
import {v16MethodTitle} from './personality-v16-russian-labels.mjs'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {transaction} from './database.js'
export async function readPublishedV16Revision(db){
 // Missing schema is a release blocker; do not silently revert to revision 1.
 const row=(await db.query('select revision_number,revision from app_private.sd_v16_course_revisions where catalog_release=$1 order by revision_number desc limit 1',[V16_RU_EDITION_RELEASE])).rows[0]
 const revision=row?.revision||V16_CATALOG.defaultRevision
 if(row&&revision.number!==row.revision_number)throw new AppError('V16_REVISION_UNVERIFIED',503)
 compileV16RussianCourse({locale:'ru',catalogRelease:V16_RU_EDITION_RELEASE,revision})
 return revision
}
function editorView(revision){
 const byKey=new Map(V16_RU_EDITIONS.map(e=>[e.key,e]))
 const methods=V16_CATALOG.methods.map(m=>({key:m.key,title:v16MethodTitle(m,'ru'),questionCount:m.questionCount,hasRussianEdition:byKey.has(m.key),sourceReviewHold:byKey.get(m.key)?.stage==='source-review-hold'}))
 return {catalogRelease:V16_RU_EDITION_RELEASE,revision,methods}
}
export function createV16RevisionRepository(config,{transact=transaction,isOwner=verifiedCoachingQuotaOwner}={}){
 const owner=actor=>{if(!isOwner(actor))throw new AppError('ACCESS_DENIED',403)}
 const checkAccount=async(db,actor)=>{const row=(await db.query("select status,onboarding_state from app.accounts where id=$1",[actor.id])).rows[0];if(row?.status!=='active'||row?.onboarding_state!=='active')throw new AppError('ACCESS_DENIED',403)}
 return {
  async read(actor){
   owner(actor)
   return transact(config,actor,async db=>{await checkAccount(db,actor);return editorView(await readPublishedV16Revision(db))})
  },
  async publish(actor,input){
   owner(actor)
   onlyKeys(input,['catalogRelease','expectedRevision','changes','confirm'])
   if(input.catalogRelease!==V16_RU_EDITION_RELEASE||input.confirm!==true)throw new AppError('V16_PUBLISH_CONFIRM_REQUIRED',400)
   return transact(config,actor,async db=>{
    await checkAccount(db,actor)
    // Only the existing verified admin route supplies the actor. Serialize CAS
    // across browsers; do not grant any UPDATE/DELETE on historical revisions.
    await db.query('select pg_advisory_xact_lock(161609,1)')
    const current=await readPublishedV16Revision(db)
    let next
    try{next=prepareV16PublishedRevision(current,input.expectedRevision,input.changes)}catch(error){throw new AppError(error?.message==='V16_STALE_REVISION'?'V16_STALE_REVISION':'V16_INVALID_REVISION',409)}
    await db.query("select set_config('hh.sd_v16_owner_publish','approved',true)")
    const inserted=(await db.query('insert into app_private.sd_v16_course_revisions(catalog_release,revision_number,revision,published_by) values($1,$2,$3::jsonb,$4) returning revision_number,revision',[V16_RU_EDITION_RELEASE,next.number,JSON.stringify(next),actor.id])).rows[0]
    if(inserted?.revision_number!==next.number||canonicalJSON(inserted.revision)!==canonicalJSON(next))throw new AppError('V16_REVISION_UNVERIFIED',503)
    return editorView(await readPublishedV16Revision(db))
   })
  }
 }
}
