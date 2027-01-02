import {AppError,canonicalJSON} from '../assessments/contracts.js'
import {checkStudioSource} from './studio-validated-source.mjs'
import {checkStudioSource as compileHistorical} from '../coaching/studio-standard-draft.mjs'
import {standardScenarioCandidateTemplate} from '../coaching/protocol-template-seed.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS} from '../coaching/scenario-modules/runtime-index.mjs'
import {studioDynamicScenarioProjection} from '../coaching/studio-dynamic-scenario-projection.mjs'
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x)
const rev=x=>Number.isSafeInteger(x)&&x>0
const same=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
const conflict=()=>new AppError('STUDIO_SCENARIO_RELEASE_CONFLICT',409)
const invalid=()=>new AppError('STUDIO_SCENARIO_RELEASE_INVALID',400)
function build(source,validate=checkStudioSource){
 const row=validate(source,STANDARD_SCENARIO_RUNTIME_ROWS)
 if(STANDARD_SCENARIO_RUNTIME_ROWS.some(x=>x.slug===row.slug))throw conflict()
 return {row,template:standardScenarioCandidateTemplate(row)}
}
async function sourceRow(db,actor,sourceId,revision){
 if(!uuid(actor?.id)||!uuid(sourceId)||!rev(revision))throw invalid()
 const row=(await db.query('select owner_id,id,revision,source from app_private.my_coach_scenario_sources where owner_id=$1 and id=$2 for update',[actor.id,sourceId])).rows[0]
 if(!row||row.owner_id!==actor.id||row.id!==sourceId||row.revision!==revision)throw conflict()
 return row
}
// Only the existing verified-admin owner transaction may invoke these operations.
// Review creates an immutable source receipt; no public pointer or provider grant.
export async function reviewStudioScenarioInTransaction(db,actor,{sourceId,revision,reviewId}){
 if(!uuid(reviewId))throw invalid()
 const source=await sourceRow(db,actor,sourceId,revision)
 const {row,template}=build(source.source)
 await db.query('insert into app_private.studio_scenario_reviews(owner_id,source_id,revision,review_id,source,session_id,template_version) values($1,$2,$3,$4,$5::jsonb,$6,$7) on conflict do nothing',[actor.id,sourceId,revision,reviewId,JSON.stringify(source.source),row.id,template.templateVersion])
 const saved=(await db.query('select owner_id,source_id,revision,review_id,source,session_id,template_version from app_private.studio_scenario_reviews where owner_id=$1 and review_id=$2',[actor.id,reviewId])).rows[0]
 if(!saved||saved.owner_id!==actor.id||saved.source_id!==sourceId||saved.revision!==revision||saved.review_id!==reviewId||
  saved.session_id!==row.id||saved.template_version!==template.templateVersion||!same(saved.source,source.source))throw conflict()
 return {reviewId,sourceId,revision,sessionId:row.id,templateVersion:template.templateVersion}
}
// Publication advances only the compare-and-swap active pointer, never an immutable release or static scenario. The
// caller must apply separate reviewed activation policy before it exposes a link.
export async function publishStudioScenarioInTransaction(db,actor,{sourceId,revision,reviewId,releaseId,expectedActiveReleaseId=null,expectedActiveRevision=0}){
 if(!uuid(reviewId)||!uuid(releaseId)||(expectedActiveReleaseId!==null&&!uuid(expectedActiveReleaseId))||!Number.isSafeInteger(expectedActiveRevision)||expectedActiveRevision<0)throw invalid()
 const source=await sourceRow(db,actor,sourceId,revision)
 const {row,template}=build(source.source)
 const review=(await db.query('select owner_id,source_id,revision,source,session_id,template_version from app_private.studio_scenario_reviews where owner_id=$1 and review_id=$2',[actor.id,reviewId])).rows[0]
 if(!review||review.owner_id!==actor.id||review.source_id!==sourceId||review.revision!==revision||review.session_id!==row.id||review.template_version!==template.templateVersion||!same(review.source,source.source))throw conflict()
 await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['studio-scenario:'+row.slug])
 // The locked source row serializes edits of one authored scenario. Its
 // first registered slug is stable even after unpublish; do not permit a
 // second head (or a hidden old head) when a later draft changes the slug.
 const heads=(await db.query('select owner_id,source_id,slug,active_release_id,revision from app_private.studio_scenario_heads where (slug=$1 or source_id=$3) and owner_id=$2 for update',[row.slug,actor.id,sourceId])).rows
 if(heads.length>1)throw conflict()
 const head=heads[0]
 if(head?.source_id===sourceId&&head.slug!==row.slug)throw new AppError('STUDIO_SCENARIO_SLUG_LOCKED',409)
 const prior=(await db.query('select owner_id,source_id,revision,review_id,release_id,slug,session_id,template_version,source,prior_release_id,prior_head_revision from app_private.studio_scenario_releases where owner_id=$1 and release_id=$2',[actor.id,releaseId])).rows[0]
 if(head&&head.source_id!==sourceId)throw conflict()
 if(prior){if(head?.active_release_id!==releaseId||head.revision!==expectedActiveRevision+1||prior.prior_release_id!==expectedActiveReleaseId||prior.prior_head_revision!==expectedActiveRevision)throw conflict()}
 else{
  if((head?.active_release_id??null)!==expectedActiveReleaseId||(head?.revision??0)!==expectedActiveRevision)throw conflict()
  // Registration always advances the highest immutable edition, even after the
  // active pointer was rolled back or removed. Existing editions use rollback.
  const history=(await db.query("select max((source->>'edition')::integer)::int as max_edition from app_private.studio_scenario_releases where owner_id=$1 and source_id=$2 and slug=$3",[actor.id,sourceId,row.slug])).rows[0]
  const maxEdition=history?.max_edition
  if(head?(!Number.isSafeInteger(maxEdition)||maxEdition<1||maxEdition>999||row.edition<=maxEdition):maxEdition!==null)throw conflict()
  if(head?.active_release_id){
   const current=(await db.query('select source_id,source from app_private.studio_scenario_releases where owner_id=$1 and release_id=$2',[actor.id,head.active_release_id])).rows[0]
   if(!current||current.source_id!==sourceId||current.source.edition>=row.edition)throw conflict()
  }
 }
 if(!prior){
  // Reuse existing immutable protocol table; do not add a new head or grant
  // public/session access. Existing editor RLS still applies to the insert.
  await db.query('insert into app_private.protocol_templates(session_id,release_id,version,payload) values($1,$2,$3,$4::jsonb) on conflict do nothing',[row.id,template.releaseId,template.templateVersion,JSON.stringify(template)])
  const inserted=await db.query('insert into app_private.studio_scenario_releases(owner_id,source_id,revision,review_id,release_id,slug,session_id,template_version,source,prior_release_id,prior_head_revision) values($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11) on conflict do nothing returning release_id',[actor.id,sourceId,revision,reviewId,releaseId,row.slug,row.id,template.templateVersion,JSON.stringify(source.source),expectedActiveReleaseId,expectedActiveRevision])
  if(inserted.rows.length!==1)throw conflict()
 }
 const saved=(await db.query('select owner_id,source_id,revision,review_id,release_id,slug,session_id,template_version,source,prior_release_id,prior_head_revision from app_private.studio_scenario_releases where owner_id=$1 and release_id=$2',[actor.id,releaseId])).rows[0]
 if(!saved||saved.owner_id!==actor.id||saved.source_id!==sourceId||saved.revision!==revision||saved.review_id!==reviewId||saved.release_id!==releaseId||saved.slug!==row.slug||saved.session_id!==row.id||saved.template_version!==template.templateVersion||saved.prior_release_id!==expectedActiveReleaseId||saved.prior_head_revision!==expectedActiveRevision||!same(saved.source,review.source))throw conflict()
 const registered=(await db.query('select version,payload from app_private.protocol_templates where session_id=$1 and release_id=$2 and version=$3',[row.id,template.releaseId,template.templateVersion])).rows[0]
 const result=studioDynamicScenarioProjection({
  snapshot:{sourceId,releaseId,revision,reviewedRevision:review.revision,source:saved.source},
  active:{status:'published',sourceId,releaseId,revision,sessionId:saved.session_id,templateVersion:saved.template_version},
  registered,
 })
 if(result.status!=='compiled')throw conflict()
 if(!prior){
  const next=head
   ?await db.query('update app_private.studio_scenario_heads set active_release_id=$3,revision=revision+1 where slug=$1 and owner_id=$2 and revision=$4 returning active_release_id',[row.slug,actor.id,releaseId,head.revision])
   :await db.query('insert into app_private.studio_scenario_heads(slug,owner_id,source_id,active_release_id,revision) values($1,$2,$3,$4,1) on conflict do nothing returning active_release_id',[row.slug,actor.id,sourceId,releaseId])
  if(next.rows.length!==1)throw conflict()
 }
 const receipt=(await db.query('select active_release_id,revision from app_private.studio_scenario_heads where slug=$1 and owner_id=$2',[row.slug,actor.id])).rows[0]
 if(!receipt||receipt.active_release_id!==releaseId||receipt.revision!==expectedActiveRevision+1)throw conflict()
 return {releaseId,sourceId,revision,sessionId:row.id,templateVersion:template.templateVersion,activeRevision:receipt.revision,admitted:false}
}
const validSlug=x=>typeof x==='string'&&/^[a-z][a-z0-9_]{1,35}$/.test(x)
async function releasedProjection(db,actor,slug,sourceId,releaseId){
 const row=(await db.query('select owner_id,source_id,revision,review_id,release_id,slug,session_id,template_version,source from app_private.studio_scenario_releases where owner_id=$1 and release_id=$2',[actor.id,releaseId])).rows[0]
 if(!row||row.slug!==slug||row.source_id!==sourceId||row.release_id!==releaseId)throw conflict()
 const review=(await db.query('select source,revision,source_id,session_id,template_version from app_private.studio_scenario_reviews where owner_id=$1 and review_id=$2',[actor.id,row.review_id])).rows[0]
 if(!review||review.source_id!==sourceId||review.revision!==row.revision||review.session_id!==row.session_id||review.template_version!==row.template_version||!same(review.source,row.source))throw conflict()
 const registered=(await db.query("select version,payload from app_private.protocol_templates where session_id=$1 and release_id='' and version=$2",[row.session_id,row.template_version])).rows[0]
 const result=studioDynamicScenarioProjection({snapshot:{sourceId,releaseId,revision:row.revision,reviewedRevision:review.revision,source:row.source},active:{status:'published',sourceId,releaseId,revision:row.revision,sessionId:row.session_id,templateVersion:row.template_version},registered})
 if(result.status!=='compiled')throw conflict()
 return result
}
// Owner-admin preview of the current exact active release; no public or voice
// admission. This lookup is not a route for arbitrary client-selected history.
export async function readActiveStudioScenarioInTransaction(db,actor,slug){
 if(!uuid(actor?.id)||!validSlug(slug))throw invalid()
 const head=(await db.query('select owner_id,source_id,slug,active_release_id,revision from app_private.studio_scenario_heads where slug=$1 and owner_id=$2',[slug,actor.id])).rows[0]
 if(!head?.active_release_id)return null
 const result=await releasedProjection(db,actor,slug,head.source_id,head.active_release_id)
 // Guard against pointer changes during a multi-read transaction.
 const current=(await db.query('select active_release_id,revision from app_private.studio_scenario_heads where slug=$1 and owner_id=$2',[slug,actor.id])).rows[0]
 if(current?.active_release_id!==head.active_release_id||current.revision!==head.revision)throw conflict()
 return {...result,activeRevision:head.revision}
}
export async function changeStudioScenarioPointerInTransaction(db,actor,{slug,action,operationId,expectedActiveReleaseId,expectedActiveRevision,targetReleaseId=null}){
 if(!uuid(actor?.id)||!validSlug(slug)||!uuid(operationId)||!rev(expectedActiveRevision)||
  (expectedActiveReleaseId!==null&&!uuid(expectedActiveReleaseId))||
  !['rollback','unpublish'].includes(action)||(action==='rollback'?!uuid(targetReleaseId):targetReleaseId!==null))throw invalid()
 await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',['studio-scenario:'+slug])
 const head=(await db.query('select owner_id,source_id,slug,active_release_id,revision from app_private.studio_scenario_heads where slug=$1 and owner_id=$2 for update',[slug,actor.id])).rows[0]
 if(!head)throw conflict()
 const prior=(await db.query('select slug,action,previous_release_id,target_release_id,expected_revision from app_private.studio_scenario_pointer_operations where owner_id=$1 and operation_id=$2',[actor.id,operationId])).rows[0]
 if(prior){
  if(prior.slug!==slug||prior.action!==action||prior.previous_release_id!==expectedActiveReleaseId||prior.target_release_id!==targetReleaseId||prior.expected_revision!==expectedActiveRevision||
    head.active_release_id!==targetReleaseId||head.revision!==expectedActiveRevision+1)throw conflict()
 }else{
  if(head.active_release_id!==expectedActiveReleaseId||head.revision!==expectedActiveRevision||head.active_release_id===targetReleaseId)throw conflict()
 }
 if(targetReleaseId)await releasedProjection(db,actor,slug,head.source_id,targetReleaseId)
 if(!prior){
  const changed=await db.query('update app_private.studio_scenario_heads set active_release_id=$3,revision=revision+1 where slug=$1 and owner_id=$2 and revision=$4 returning active_release_id',[slug,actor.id,targetReleaseId,expectedActiveRevision])
  if(changed.rows.length!==1)throw conflict()
  await db.query('insert into app_private.studio_scenario_pointer_operations(owner_id,operation_id,slug,action,previous_release_id,target_release_id,expected_revision) values($1,$2,$3,$4,$5,$6,$7)',[actor.id,operationId,slug,action,expectedActiveReleaseId,targetReleaseId,expectedActiveRevision])
 }
 const receipt=(await db.query('select active_release_id,revision from app_private.studio_scenario_heads where slug=$1 and owner_id=$2',[slug,actor.id])).rows[0]
 if(!receipt||receipt.revision!==expectedActiveRevision+1||receipt.active_release_id!==targetReleaseId)throw conflict()
 return {operationId,slug,activeReleaseId:receipt.active_release_id,activeRevision:receipt.revision,admitted:false}
}

export async function readStudioScenarioAdminHistoryInTransaction(db,actor,{sourceId,revision}){
 const source=await sourceRow(db,actor,sourceId,revision)
 // Preserve access to version history for drafts created before the editable schema.
 const {row}=build(source.source,compileHistorical)
 // The registered source identity remains stable after a draft rename,
 // including after withdrawal. Match publication's owner/source/slug guard
 // rather than treating a missing newly typed slug as never registered.
 const readHeads=async()=>(await db.query('select source_id,slug,active_release_id,revision from app_private.studio_scenario_heads where (slug=$1 or source_id=$3) and owner_id=$2',[row.slug,actor.id,sourceId])).rows
 const heads=await readHeads()
 if(heads.length>1)throw conflict()
 const head=heads[0]
 if(head?.source_id===sourceId&&head.slug!==row.slug)throw new AppError('STUDIO_SCENARIO_SLUG_LOCKED',409)
 if(head&&head.source_id!==sourceId)throw conflict()
 // Keep a rolled-back active release inside the bounded history window.
 // Readiness uses this row to verify the exact active revision.
 const releases=(await db.query('select release_id,revision,session_id,template_version from app_private.studio_scenario_releases where owner_id=$1 and source_id=$2 and slug=$3 order by case when release_id=$4 then 0 else 1 end,revision desc,release_id limit 25',[actor.id,sourceId,row.slug,head?.active_release_id??null])).rows
 const active=head?.active_release_id?await readActiveStudioScenarioInTransaction(db,actor,row.slug):null
 if(active&&(active.releaseId!==head.active_release_id||active.activeRevision!==head.revision))throw conflict()
 // Pointer operations do not lock the editable source. Recheck even an
 // inactive/missing head, otherwise a concurrent restore can look unpublished.
 const latest=await readHeads()
 if(latest.length>1||!same(head??null,latest[0]??null))throw conflict()
 return {sourceId,revision,slug:row.slug,activeReleaseId:head?.active_release_id??null,activeRevision:head?.revision??0,
  releases:releases.map(r=>({releaseId:r.release_id,revision:r.revision,sessionId:r.session_id,templateVersion:r.template_version})),
  active:active?{sessionId:active.sessionId,templateVersion:active.templateVersion,admitted:false}:null}
}

// Discover registered scenarios from database-owned active pointers, not from
// the editable draft or the build-time static catalogue. Return metadata only:
// an internal registration is not a public publication or microphone grant.
export async function listActiveStudioScenarioCatalogInTransaction(db,actor){
 if(!uuid(actor?.id))throw invalid()
 const heads=(await db.query('select slug,source_id,active_release_id,revision from app_private.studio_scenario_heads where owner_id=$1 and active_release_id is not null order by slug limit 101',[actor.id])).rows
 if(heads.length>100)throw conflict()
 const entries=[]
 for(const head of heads){
  const result=await releasedProjection(db,actor,head.slug,head.source_id,head.active_release_id)
  entries.push({slug:head.slug,releaseId:result.releaseId,revision:result.revision,activeRevision:head.revision,
   sessionId:result.sessionId,templateVersion:result.templateVersion,title:result.topic.title,description:result.topic.description,admitted:false})
 }
 const latest=(await db.query('select slug,source_id,active_release_id,revision from app_private.studio_scenario_heads where owner_id=$1 and active_release_id is not null order by slug limit 101',[actor.id])).rows
 if(!same(heads,latest))throw conflict()
 return entries
}

// One exact server-authoritative runtime lookup for a registered scenario.
// The selector is a compare-and-swap expectation, never a source of content.
// This owner preview has no public admission and does not open a provider.
export async function readRegisteredStudioScenarioRuntimeInTransaction(db,actor,{slug,releaseId,activeRevision,sessionId,templateVersion,locale}){
 if(!validSlug(slug)||!uuid(releaseId)||!rev(activeRevision)||typeof sessionId!=='string'||sessionId.length>100||
  typeof templateVersion!=='string'||!templateVersion||templateVersion.length>128||!['ru','en','es'].includes(locale))throw invalid()
 const current=await readActiveStudioScenarioInTransaction(db,actor,slug)
 if(!current||current.releaseId!==releaseId||current.activeRevision!==activeRevision||
  current.sessionId!==sessionId||current.templateVersion!==templateVersion)throw conflict()
 const blueprint=current.blueprints[locale]
 if(!blueprint||blueprint.id!==sessionId||blueprint.version!==templateVersion)throw conflict()
 return {slug,releaseId,activeRevision,sessionId,templateVersion,locale,admitted:false,
  durationSeconds:blueprint.durationSeconds,stages:blueprint.stages.map(stage=>({
   id:stage.id,label:stage.label,questions:stage.fields.map(id=>{
    const field=blueprint.checkpoints.find(checkpoint=>checkpoint.id===id)
    if(!field||field.scenarioVersion!==templateVersion)throw conflict()
    const interaction=current.topic.interactions?.find(item=>item.fieldId===id)
    return {id,label:field.label,question:field.question,...(interaction?{interaction:interaction.kind}:{})}
   })
  }))}
}
