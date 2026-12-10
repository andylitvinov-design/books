import {isScope as isIntelligenceScope,validateCatalog,editCatalog} from '../coaching/hh-coach-intelligence.mjs'
import {isSexCoachingReservedSession} from '../coaching/sex-coaching-protocol-drafts.mjs'
import {isPublicMethodologyScope,isPublishablePublicMethodology} from '../coaching/hh-public-methodology.mjs'
import { AppError } from '../assessments/contracts.js'
import { editProtocolCopy, validateProtocolTemplate } from '../coaching/protocol-template-contract.mjs'
import {isExpressAnalysisScope,validateExpressAnalysisTemplate,editExpressAnalysisPrompt,expressAnalysisPromptPin,validateExpressAnalysisPromptPin,assertExpressAnalysisPromptPin,EXPRESS_ANALYSIS_RELEASE} from '../coaching/express-analysis-session-template.mjs'
import {ANALYSIS_SESSION_ID} from '../coaching/express-analysis-voice.mjs'

const tables = {
  versions:'app_private.protocol_templates', heads:'app_private.protocol_template_heads',
  drafts:'app_private.protocol_template_drafts', audit:'app_private.protocol_template_audit',
}
const failConflict = () => { throw new AppError('PROTOCOL_REVISION_CONFLICT',409) }

// The caller supplies a verified owner transaction. Only an omitted version means "start new".
export async function resolveProtocolTemplate(db, {sessionId, templateVersion, releaseId = '', allowIntelligence = false}) {
  // Sex Coaching is editorial only, even if a draft row or an accidental head
  // exists. Neither an exact version nor an owner-preview flag grants access.
  if(isSexCoachingReservedSession(sessionId))throw new AppError('PROTOCOL_TEMPLATE_MISSING',404)
  // The catalogue may contain unpublished editorial material. Only the verified admin and owner rehearsal adapters opt in.
  if(isIntelligenceScope(sessionId,releaseId)&&allowIntelligence!==true)throw new AppError('PROTOCOL_TEMPLATE_MISSING',404)
  const scope = [sessionId, releaseId]
  let query = `select v.payload from ${tables.versions} v `
  if (templateVersion === undefined) {
    query += `join ${tables.heads} h using(session_id,release_id,version) where v.session_id=$1 and v.release_id=$2`
  } else {
    if (typeof templateVersion !== 'string' || !templateVersion) throw new AppError('PROTOCOL_TEMPLATE_MISSING',409)
    query += 'where session_id=$1 and release_id=$2 and version=$3'
    scope.push(templateVersion)
  }
  const template = (await db.query(query,scope)).rows[0]?.payload
  if (!template || template.sessionId !== sessionId || template.releaseId !== releaseId ||
    (templateVersion !== undefined && template.templateVersion !== templateVersion)) throw new AppError('PROTOCOL_TEMPLATE_MISSING',409)
  const valid=validateProtocolTemplate(template)
  if(isIntelligenceScope(sessionId,releaseId))validateCatalog(valid)
  if(isExpressAnalysisScope(sessionId,releaseId))validateExpressAnalysisTemplate(valid)
  return valid
}

// Called only inside an authenticated, owner-locked journal transaction.
export async function resolveExpressAnalysisPrompt(db,pin){
 const scope={sessionId:ANALYSIS_SESSION_ID,releaseId:EXPRESS_ANALYSIS_RELEASE}
 if(pin!==undefined){
  validateExpressAnalysisPromptPin(pin)
  const template=await resolveProtocolTemplate(db,{...scope,templateVersion:pin.templateVersion})
  assertExpressAnalysisPromptPin(template,pin)
  return {template,pin}
 }
 const template=await resolveProtocolTemplate(db,scope)
 return {template,pin:expressAnalysisPromptPin(template)}
}

export async function listProtocolHeads(db) {
  return (await db.query(`select session_id,release_id,version,revision from ${tables.heads} order by session_id,release_id`)).rows
}

export async function readProtocolStudio(db,{sessionId,releaseId=''}) {
  const args=[sessionId,releaseId]
  const {rows:[head]}=await db.query(`select version,revision from ${tables.heads} where session_id=$1 and release_id=$2 for share`,args)
  if(!head)throw new AppError('PROTOCOL_TEMPLATE_MISSING',404)
  const published=await resolveProtocolTemplate(db,{sessionId,releaseId,templateVersion:head.version,allowIntelligence:true})
  const read=async (table,columns,order='')=>(await db.query(`select ${columns} from ${table} where session_id=$1 and release_id=$2 ${order}`,args)).rows
  const [draft]=await read(tables.drafts,'payload,revision,parent_revision')
  const {rows:versions}=await db.query(`select release_id,version from ${tables.versions}
    where session_id=$1 order by release_id,version`,[sessionId])
  return {head,published,draft:draft || null,versions,
    audit:await read(tables.audit,'revision,version,previous_version,operation,created_at','order by revision desc limit 50')}
}

// Runs inside the same transaction as editor authorization. Head lock serializes drafts and pointer changes.
export async function writeProtocolStudio(db,actorId,request) {
  const {sessionId,releaseId='',action,expectedHeadRevision,expectedDraftRevision}=request
  const args=[sessionId,releaseId]
  const head=(await db.query(`select version,revision from ${tables.heads} where session_id=$1 and release_id=$2 for update`,args)).rows[0]
  if (!head || head.revision!==expectedHeadRevision) failConflict()
  const draft=(await db.query(`select revision,parent_revision,payload from ${tables.drafts} where session_id=$1 and release_id=$2`,args)).rows[0]
  if ((draft?.revision||0)!==expectedDraftRevision || (draft && draft.parent_revision!==head.revision)) failConflict()
  const published=await resolveProtocolTemplate(db,{sessionId,releaseId,templateVersion:head.version,allowIntelligence:true})
  const intelligence=isIntelligenceScope(sessionId,releaseId)
  if(action==='save'||action==='preview'){
    let payload
    if(intelligence){
      if(request.entry?.publicApproved===true&&request.publicProviderApproved!==true)throw new AppError('PUBLIC_INTELLIGENCE_APPROVAL_REQUIRED',422)
      if(action==='save'&&!request.entry)throw new AppError('INVALID_INTELLIGENCE_ENTRY',422)
      try{payload=validateProtocolTemplate(request.entry?editCatalog(draft?.payload||published,request.entry):validateCatalog(draft?.payload||published))}
      catch{throw new AppError('INVALID_INTELLIGENCE_ENTRY',422)}
    }else if(isExpressAnalysisScope(sessionId,releaseId))payload=editExpressAnalysisPrompt(draft?.payload||published,request.edits||[])
    else payload=editProtocolCopy(draft?.payload || published,request.edits)
    if(action==='preview')return {preview:payload}
    await db.query(`insert into ${tables.drafts} (session_id,release_id,parent_revision,revision,payload)
      values ($1,$2,$3,$4,$5) on conflict(session_id,release_id) do update
      set revision=excluded.revision,payload=excluded.payload,parent_revision=excluded.parent_revision`,
      [...args,head.revision,expectedDraftRevision+1,payload])
    return {savedRevision:expectedDraftRevision+1}
  }
  if(action==='discard'){
    if(!draft)failConflict()
    await db.query(`delete from ${tables.drafts} where session_id=$1 and release_id=$2`,args)
    return {discardedRevision:draft.revision}
  }
  if(intelligence&&['publish','rollback'].includes(action)&&request.publicProviderApproved!==true)throw new AppError('PUBLIC_INTELLIGENCE_APPROVAL_REQUIRED',422)
  const publicMethodology=isPublicMethodologyScope(sessionId,releaseId)
  if(publicMethodology&&['publish','rollback'].includes(action)&&request.publicProviderApproved!==true)
    throw new AppError('PUBLIC_METHODOLOGY_APPROVAL_REQUIRED',422)
  let version
  if(action==='publish'){
    if(!draft)failConflict()
    version=`studio-${head.revision+1}-${crypto.randomUUID()}`
    const payload=validateProtocolTemplate({...draft.payload,templateVersion:version})
    if(intelligence)validateCatalog(payload)
    if(isExpressAnalysisScope(sessionId,releaseId))validateExpressAnalysisTemplate(payload)
    if(publicMethodology&&!isPublishablePublicMethodology(payload))throw new AppError('INVALID_PUBLIC_METHODOLOGY',422)
    await db.query(`insert into ${tables.versions}(session_id,release_id,version,payload) values($1,$2,$3,$4)`,
      [...args,version,payload])
  }else if(action==='rollback'){
    version=request.version
    if(!version||version===head.version||draft)failConflict()
    // A rollback target must be a previously active version for this scoped head.
    const previous=await db.query(`select 1 from ${tables.audit} where session_id=$1 and release_id=$2 and previous_version=$3 limit 1`,[...args,version])
    if(!previous.rowCount)failConflict()
    if(intelligence)validateCatalog(await resolveProtocolTemplate(db,{sessionId,releaseId,templateVersion:version,allowIntelligence:true}))
    if(publicMethodology&&!isPublishablePublicMethodology(await resolveProtocolTemplate(db,{sessionId,releaseId,templateVersion:version})))throw new AppError('INVALID_PUBLIC_METHODOLOGY',422)
  }else throw new AppError('INVALID_PROTOCOL_ACTION',400)
  await db.query(`update ${tables.heads} set version=$3,revision=revision+1 where session_id=$1 and release_id=$2`,[...args,version])
  if(draft)await db.query(`delete from ${tables.drafts} where session_id=$1 and release_id=$2`,args)
  await db.query(`insert into ${tables.audit}(session_id,release_id,revision,version,previous_version,actor_id,operation) values($1,$2,$3,$4,$5,$6,$7)`,
    [...args,head.revision+1,version,head.version,actorId,action])
  return {version,revision:head.revision+1}
}

// Explicit administrator audit; one consistent read of the published pointers and their payloads.
// Do not load this authored source inventory in the client dialogue bundle.
export async function readProtocolCoverage(db) {
  const [{authoredProtocolTemplates},{psychosomaticsDraftTemplates},{coachFormatDraftTemplates},{innerPowerPrivateDraftTemplates},{coverage},{sexCoachingProtocolDraftTemplates}] = await Promise.all([
    import('../coaching/protocol-template-seed.mjs'),import('../coaching/psychosomatics-draft-templates.mjs'),import('../coaching/coach-format-draft-templates.mjs'),import('../coaching/inner-power-private-draft-templates.mjs'),import('../coaching/protocol-coverage.mjs'),import('../coaching/sex-coaching-protocol-drafts.mjs'),
  ])
  const {rows:heads}=await db.query(`select h.session_id,h.release_id,h.version,v.payload from ${tables.heads} h left join ${tables.versions} v using(session_id,release_id,version) order by h.session_id,h.release_id`)
  return coverage({authored:authoredProtocolTemplates(),drafts:[...psychosomaticsDraftTemplates(),...coachFormatDraftTemplates(),...innerPowerPrivateDraftTemplates('mira'),...sexCoachingProtocolDraftTemplates()],heads,validate:validateProtocolTemplate,mutableScope:isIntelligenceScope})
}
