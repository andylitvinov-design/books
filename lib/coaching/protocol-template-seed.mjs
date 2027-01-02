import {standardScenarioBlueprintForRow} from './standard-scenario-runtime.mjs'
import {boundariesLessons,boundariesTrial} from '../commerce/personal-boundaries-offer.mjs'
import {standardScenarioTopic} from './standard-scenario-public.mjs'
// Used by the migration seed only. Runtime consumers resolve the stored pointer or exact pin.
import {coachIntelligenceSeed} from './hh-coach-intelligence-seed.mjs'
import {publicMethodologySeed} from './hh-public-methodology.mjs'
import { canonicalJSON } from '../assessments/contracts.js'
import { COACH_COURSE_SESSIONS, COACH_PROGRAM_SESSIONS } from './coach-course-journey.mjs'
import { coachCourseProtocolSchema } from './coach-course-protocol-schema.mjs'
import { sessionBlueprint, thematicScenarioVersion, THEMATIC_EXPANDED_VERSION } from './session-blueprint.mjs'
import { BUSINESS_DAYBOOK_COACH_GROUP, businessDaybookCoachSession } from './business-daybook-coach-scenarios.mjs'
import { CLARITY_COURSE_IDS } from './clarity-course.mjs'
import { CLARITY_DIALOGUE_RELEASE_IDS, ACTIVE_CLARITY_DIALOGUE_RELEASE } from './clarity-scenario-releases.mjs'
import { clarityReleaseScenario, clarityReleaseGateFields } from './clarity-scenario-releases-content.mjs'
import { ANTI_STRESS_COURSE, ANTI_STRESS_MINI_SESSION_ID, antiStressMiniScenario, antiStressScenario, MY_GROUND_TEMPLATE_VERSION } from './anti-stress-course.mjs'
import { acquaintanceScenario, COACH_ACQUAINTANCE_SCENARIO_VERSION } from './coach-acquaintance.mjs'
import { ACQUAINTANCE_V5_SCENARIO_VERSION } from './acquaintance-v5-scenario.mjs'
import {expressRelaxPrivateTemplates} from './express-relax-private-template.mjs'
import { protocolLocales, validateProtocolTemplate } from './protocol-template-contract.mjs'
import {authoredExpressAnalysisTemplate,isExpressAnalysisScope,validateExpressAnalysisTemplate} from './express-analysis-session-template.mjs'

function localize(read) {
  return Object.fromEntries(protocolLocales.map(locale=>[locale,read(locale)]))
}

function combine(read, releaseId='') {
  const localized=localize(read)
  const {sessionId,schemaVersion,programType,durationSeconds}=localized.en
  const template={sessionId,templateVersion:schemaVersion,schemaVersion,releaseId,programType,durationSeconds}
  for(const key of ['title','skill','practice'])if(localized.en[key])template[key]=localize(locale=>localized[locale][key])
  if(localized.en.minuteDots)template.minuteDots=localized.en.minuteDots
  for(const key of ['stages','fields','artifacts']) {
    if(!localized.en[key])continue
    const ids=localized.en[key].map(row=>row.id)
    for(const locale of protocolLocales) {
      if(canonicalJSON(localized[locale][key].map(row=>row.id))!==canonicalJSON(ids))throw Error('PROTOCOL_LOCALE_ORDER '+sessionId)
    }
    template[key]=localized.en[key].map((row,i)=>{
      const result={...row}
      for(const prop of ['label','question','alternative','extractionTarget','instruction']) {
        if(typeof row[prop]==='string')result[prop]=localize(locale=>localized[locale][key][i][prop])
      }
      if(row.additionalQuestions) {
        result.additionalQuestions=row.additionalQuestions.map((q,j)=>({id:q.id,text:localize(locale=>{
          const alt=localized[locale][key][i].additionalQuestions[j]
          if(alt.id!==q.id)throw Error('PROTOCOL_QUESTION_ID')
          return alt.text
        })}))
      }
      return result
    })
  }
  return validateProtocolTemplate(template)
}

function therapy(id,locale,version) {
  const s=id===ANTI_STRESS_MINI_SESSION_ID?antiStressMiniScenario(locale):antiStressScenario(id,locale,{version})
  return {...s,schemaVersion:s.version,
    fields:s.fields.map(({stage,...field})=>({...field,stageId:stage,questionId:field.id})),
    artifacts:(s.artifacts||[]).map(({stage,...artifact})=>({...artifact,stageId:stage}))}
}

function thematic(sessionId,locale,expanded) {
  const blueprint=sessionBlueprint(sessionId,locale,{expanded})
  if(!blueprint)throw Error('MISSING_REGISTERED_BLUEPRINT '+sessionId)
  const schemaVersion=expanded?thematicScenarioVersion(sessionId):blueprint.version
  const schema=coachCourseProtocolSchema(sessionId,locale,{scenarioVersion:expanded?schemaVersion:null})
  if(!schema)throw Error('MISSING_REGISTERED_FIELDS '+sessionId)
  return thematicFromBlueprint(blueprint,schemaVersion,schema.checkpoints,sessionId)
}

function thematicFromBlueprint(blueprint,schemaVersion,checkpoints,sessionId=blueprint.id) {
  const stageFor=new Map(blueprint.stages.flatMap(stage=>stage.fields.map(id=>[id,stage.id])))
  return {sessionId,schemaVersion,durationSeconds:blueprint.durationSeconds,programType:'coaching',
    stages:blueprint.stages.map(({id,label,start,end})=>({id,label,...(Number.isFinite(start)?{from:start*60,to:end*60}:{})})),
    fields:checkpoints.map(({progressStage,scenarioVersion,...field})=>({...field,kind:field.kind||'text',
      questionId:field.id,stageId:progressStage||stageFor.get(field.id)}))}
}

// Compile the candidate from the same projection used by the standard engine.
export function standardScenarioCandidateTemplate(compiled) {
  return combine(locale=>{
    const blueprint=standardScenarioBlueprintForRow(compiled,locale,THEMATIC_EXPANDED_VERSION)
    return thematicFromBlueprint(blueprint,blueprint.version,blueprint.checkpoints)
  })
}

function clarity(sessionId,locale,release) {
  const body=clarityReleaseScenario(sessionId,release,locale)
  const gates=new Map(clarityReleaseGateFields(sessionId,release).map(f=>[f.id,f]))
  const checkpoints=coachCourseProtocolSchema(sessionId,locale,{scenarioVersion:body.version,dialogueRelease:release}).checkpoints
  const labels=new Map(checkpoints.map(field=>[field.id,field.label]))
  return {sessionId,schemaVersion:body.version,programType:'coaching',durationSeconds:1200,stages:body.stages,
    fields:body.fields.map(({stage,progressStage,...f})=>({...f,stageId:progressStage||stage,questionId:f.id,
      kind:f.kind||gates.get(f.id)?.kind||'text',label:f.label||labels.get(f.id)||f.question}))}
}

function acquaintance(locale,version) {
  const s=acquaintanceScenario(locale,version)
  const stageFor=new Map(s.stages.flatMap(stage=>stage.fields.map(id=>[id,stage.id])))
  const fields=[]
  for(const q of s.questions) {
    const existing=fields.find(f=>f.id===q.field)
    if(existing)existing.additionalQuestions.push({id:q.id,text:q.question})
    else fields.push({id:q.field,stageId:stageFor.get(q.field),questionId:q.id,label:q.label||q.question,
      question:q.question,additionalQuestions:[],kind:'text',...(q.extractionTarget?{extractionTarget:q.extractionTarget}:{})})
  }
  return {sessionId:s.id,schemaVersion:s.version,programType:'coaching',durationSeconds:s.maxSeconds,title:s.title,
    stages:s.stages.map(({id,title,start,end})=>({id,label:title,from:start,to:end})),fields}
}

export function authoredProtocolTemplates() {
  const inventory=[]
  const add=(current,read,releaseId='')=>inventory.push({current,template:combine(read,releaseId)})
  for(const {id} of [...COACH_COURSE_SESSIONS,...COACH_PROGRAM_SESSIONS,...BUSINESS_DAYBOOK_COACH_GROUP.sessions]) {
    const expanded=Boolean(thematicScenarioVersion(id))
    add(true,locale=>thematic(id,locale,expanded))
    // Some newly introduced topics have no historical unversioned definition.
    if(expanded&&!standardScenarioTopic(id)&&!businessDaybookCoachSession(id)&&sessionBlueprint(id,'en')&&coachCourseProtocolSchema(id,'en'))add(false,locale=>thematic(id,locale,false))
  }
  for(const id of CLARITY_COURSE_IDS)for(const release of CLARITY_DIALOGUE_RELEASE_IDS)
    add(release===ACTIVE_CLARITY_DIALOGUE_RELEASE,locale=>clarity(id,locale,release),release)
  for(const {id} of ANTI_STRESS_COURSE.sessions) {
    const ground=id===ANTI_STRESS_COURSE.sessions[0].id
    add(true,locale=>therapy(id,locale,ground?MY_GROUND_TEMPLATE_VERSION:undefined))
    if(ground)add(false,locale=>therapy(id,locale))
  }
  add(true,locale=>therapy(ANTI_STRESS_MINI_SESSION_ID,locale))
  for(const template of expressRelaxPrivateTemplates({includeLegacy:true}))inventory.push({current:template.schemaVersion.startsWith('hh-express-relax-private-v4-'),template})
  add(true,locale=>acquaintance(locale,ACQUAINTANCE_V5_SCENARIO_VERSION))
  // Pre-pin encounters resume the v3 clock. v4 had different authored time boundaries.
  for(const version of ['hh-coach-acquaintance-v3','hh-coach-acquaintance-v4',COACH_ACQUAINTANCE_SCENARIO_VERSION])
    add(false,locale=>acquaintance(locale,version))
  inventory.push({current:true,template:authoredExpressAnalysisTemplate()})
  inventory.push({current:true,template:validateProtocolTemplate(publicMethodologySeed())})
  inventory.push({current:true,template:validateProtocolTemplate(coachIntelligenceSeed())})
  return inventory
}

// Explicit protected pre-publication of exact registered Clarity heads.
// Does not change the active release or rewrite an existing head or run pin.
function stageClarityRelease(releaseId) {
  if(releaseId==null)return null
  if(!CLARITY_DIALOGUE_RELEASE_IDS.includes(releaseId))throw Error('UNKNOWN_CLARITY_STAGE_RELEASE')
  return releaseId
}
// Use only in the existing privileged, transactional release seed lane.
export function authoredStandardScenarioTemplates(){
  return authoredProtocolTemplates().filter(({template})=>Boolean(standardScenarioTopic(template.sessionId)))
}
function seedInventory(stageRelease,standardModulesOnly,standardModuleId,boundariesTrialOnly){
  if(boundariesTrialOnly!==false){
    if(boundariesTrialOnly!==true||stageRelease!==null||standardModulesOnly||standardModuleId!==null)
      throw Error('PROTOCOL_SEED_SCOPE_CONFLICT')
    // Resolve only the three reviewed, public trial identities. An unknown
    // edition, a missing lesson or a different ordinal must abort the batch.
    const ids=boundariesLessons.filter(boundariesTrial)
    if(ids.length!==3)throw Error('PROTOCOL_TRIAL_INVENTORY_MISMATCH')
    const templates=authoredStandardScenarioTemplates()
    return ids.map((id,index)=>{
      const program=standardScenarioTopic(id)?.program
      const matches=templates.filter(row=>row.template.sessionId===id)
      if(program?.id!=='module-program-personal_boundaries-v1'||program.access!=='personal-boundaries-v1'||
        program.number!==index+1||matches.length!==1||matches[0].current!==true)
        throw Error('PROTOCOL_TRIAL_INVENTORY_MISMATCH')
      return matches[0]
    })
  }
  if((standardModulesOnly||standardModuleId!==null)&&stageRelease!=null||standardModulesOnly&&standardModuleId!==null)
    throw Error('PROTOCOL_SEED_SCOPE_CONFLICT')
  if(standardModuleId!==null){
    if(!standardScenarioTopic(standardModuleId))throw Error('PROTOCOL_SEED_UNKNOWN_STANDARD_MODULE')
    const selected=authoredStandardScenarioTemplates().filter(({template})=>template.sessionId===standardModuleId)
    if(selected.length!==1||selected[0].current!==true)throw Error('PROTOCOL_SEED_UNKNOWN_STANDARD_MODULE')
    return selected
  }
  return standardModulesOnly?authoredStandardScenarioTemplates():authoredProtocolTemplates()
}
export async function seedProtocolTemplates(db,{stageRelease=null,standardModulesOnly=false,standardModuleId=null,boundariesTrialOnly=false}={}) {
  const staged=stageClarityRelease(stageRelease)
  const inventory=seedInventory(stageRelease,standardModulesOnly,standardModuleId,boundariesTrialOnly)
  for(const {current,template} of inventory) {
    const args=[template.sessionId,template.releaseId,template.templateVersion]
    await db.query('insert into app_private.protocol_templates(session_id,release_id,version,payload) values($1,$2,$3,$4) on conflict do nothing',[...args,template])
    const {rows:[row]}=await db.query('select payload from app_private.protocol_templates where session_id=$1 and release_id=$2 and version=$3',args)
    if(!row||canonicalJSON(row.payload)!==canonicalJSON(template))throw Error('PROTOCOL_SEED_CONTENT_MISMATCH '+template.sessionId)
    if(current||staged!==null&&template.releaseId===staged){
      await db.query('insert into app_private.protocol_template_heads(session_id,release_id,version) values($1,$2,$3) on conflict do nothing',args)
      // Advance only the exact prior authored Express edition. Existing run
      // pins and any individually published/customized head remain untouched.
      if(template.schemaVersion.startsWith('hh-express-relax-private-v4-')&&template.templateVersion===template.schemaVersion){
        const previousV1=template.schemaVersion.replace('hh-express-relax-private-v4-','hh-express-relax-private-v1-')
        const previousV2=template.schemaVersion.replace('hh-express-relax-private-v4-','hh-express-relax-private-v2-')
        const previousV3=template.schemaVersion.replace('hh-express-relax-private-v4-','hh-express-relax-private-v3-')
        // The maintenance seed runs in the existing transaction. Serialize
        // with Studio publication/draft creation. A customized, rolled-back
        // or actively edited head is never silently advanced.
        const {rows:[head]}=await db.query('select version,revision from app_private.protocol_template_heads where session_id=$1 and release_id=$2 for update',args.slice(0,2))
        if((head?.version===previousV1&&head.revision===1)||(head?.version===previousV2&&[1,2].includes(head.revision))||(head?.version===previousV3&&[1,2,3].includes(head.revision))){
          const {rows:[draft]}=await db.query('select revision from app_private.protocol_template_drafts where session_id=$1 and release_id=$2',args.slice(0,2))
          if(!draft)await db.query('update app_private.protocol_template_heads set version=$3,revision=revision+1 where session_id=$1 and release_id=$2 and version=$4 and revision=$5',[...args,head.version,head.revision])
        }
      }
    }
  }
  return {current:inventory.filter(e=>e.current||staged!==null&&e.template.releaseId===staged).length,versions:inventory.length}
}

// Deployed editions may have Studio copy changes. All immutable authored sources
// must still match verbatim, and each registered current scope must resolve.
export async function verifyProtocolTemplateParity(db,{stageRelease=null,standardModulesOnly=false,standardModuleId=null,boundariesTrialOnly=false}={}) {
  const staged=stageClarityRelease(stageRelease)
  const inventory=seedInventory(stageRelease,standardModulesOnly,standardModuleId,boundariesTrialOnly)
  const key=(session,release,version)=>JSON.stringify([session,release,version])
  const scopeIds=inventory.map(({template})=>template.sessionId)
  const isScoped=boundariesTrialOnly||standardModulesOnly||standardModuleId!==null
  const scoped=isScoped?' where session_id = any($1::text[])':''
  const params=isScoped?[scopeIds]:[]
  const {rows:versions}=await db.query('select session_id,release_id,version,payload from app_private.protocol_templates'+scoped,params)
  const byVersion=new Map(versions.map(row=>[key(row.session_id,row.release_id,row.version),row.payload]))
  const {rows:heads}=await db.query('select session_id,release_id,version from app_private.protocol_template_heads'+scoped,params)
  const byHead=new Map(heads.map(row=>[key(row.session_id,row.release_id),row.version]))
  const authoredSchemas=new Set(inventory.map(({template:t})=>key(t.sessionId,t.releaseId,t.schemaVersion)))
  let current=0
  for(const entry of inventory) {
    const ref=entry.template
    const source=byVersion.get(key(ref.sessionId,ref.releaseId,ref.templateVersion))
    if(!source||canonicalJSON(source)!==canonicalJSON(ref))throw Error('PROTOCOL_SEED_CONTENT_MISMATCH '+ref.sessionId)
    if(!entry.current&&(staged===null||ref.releaseId!==staged))continue
    const version=byHead.get(key(ref.sessionId,ref.releaseId))
    if((boundariesTrialOnly||standardModuleId!==null)&&version!==ref.templateVersion)throw Error('PROTOCOL_HEAD_MISMATCH '+ref.sessionId)
    const payload=byVersion.get(key(ref.sessionId,ref.releaseId,version))
    if(!payload||payload.sessionId!==ref.sessionId||payload.releaseId!==ref.releaseId||
       payload.templateVersion!==version||!authoredSchemas.has(key(ref.sessionId,ref.releaseId,payload.schemaVersion)))throw Error('PROTOCOL_HEAD_MISMATCH '+ref.sessionId)
    validateProtocolTemplate(payload)
    if(isExpressAnalysisScope(payload.sessionId,payload.releaseId))validateExpressAnalysisTemplate(payload)
    current++
  }
  return {current,versions:inventory.length,publishedVersions:versions.length}
}
