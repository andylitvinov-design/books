import 'server-only'
import {isBoundariesSession,requireBoundariesAccess} from '../commerce/personal-boundaries-access.mjs'
import {AppError} from '../assessments/contracts.js'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {COACH_COURSE_SESSIONS,COACH_PROGRAM_SESSIONS} from '../coaching/coach-course-journey.mjs'
import {sessionBlueprint} from '../coaching/session-blueprint.mjs'

import {BUSINESS_DAYBOOK_COACH_IDS} from '../coaching/business-daybook-coach-scenarios.mjs'

const thematicIds=new Set([...COACH_COURSE_SESSIONS,...COACH_PROGRAM_SESSIONS].map(item=>item.id).concat(BUSINESS_DAYBOOK_COACH_IDS))
export const thematicRegistrySession=id=>thematicIds.has(id)
const conflict=()=>new AppError('PROTOCOL_TEMPLATE_BINDING_CONFLICT',409)

// Caller has authenticated the owner and, on a continuation, verified the saved
// run identity. The instance UUID is the durable run UUID for direct courses.
export async function bindCourseProtocolTemplate(db,actor,{protocolId,courseRunId,courseSessionId,releaseId='',
 templateVersion,legacyVersion,expectedSchemaVersion,create=false,required=false,mustExist=false,existingOnly=false}){
 if(isBoundariesSession(courseSessionId))await requireBoundariesAccess(db,actor,courseSessionId)
 const activated=required||process.env.HH_PROTOCOL_REGISTRY_ENABLED==='true'
 // Older deployments do not have this additive table. After rollout, even with
 // new starts disabled, an existing immutable binding is always authoritative.
 if(!activated&&!(await db.query("select to_regclass('app_private.protocol_template_run_bindings') as relation")).rows[0]?.relation)return null
 if(!actor?.id||!protocolId||(!courseSessionId&&!existingOnly)||typeof releaseId!=='string')throw conflict()
 const key=[actor.id,protocolId]
 await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[actor.id+':my-coach:'+protocolId.toLowerCase()])
 const {rows:[pin]}=await db.query(
  'select course_run_id,session_id,release_id,template_version from app_private.protocol_template_run_bindings where account_id=$1 and protocol_id=$2',key)
 if(pin&&((courseRunId!==undefined&&pin.course_run_id!==courseRunId)||pin.session_id!==courseSessionId||pin.release_id!==releaseId||
    (templateVersion!==undefined&&pin.template_version!==templateVersion)))throw conflict()
 if(!pin&&(!activated||existingOnly))return null
 if(!pin&&mustExist)throw conflict()
 const template=await resolveProtocolTemplate(db,{sessionId:courseSessionId,releaseId,templateVersion:pin?.template_version??templateVersion??legacyVersion})
 if(expectedSchemaVersion!==undefined&&template.schemaVersion!==expectedSchemaVersion)throw conflict()
 if(create&&!pin)await db.query(
  'insert into app_private.protocol_template_run_bindings(account_id,protocol_id,course_run_id,session_id,release_id,template_version) values($1,$2,$3,$4,$5,$6)',
  [...key,courseRunId??protocolId,courseSessionId,releaseId,template.templateVersion])
 return template
}

export function historicalThematicSchemaVersion(id,scenarioVersion){
 const version=scenarioVersion??sessionBlueprint(id,'en',{expanded:false})?.version
 if(!thematicRegistrySession(id)||!version)throw conflict()
 return version
}
