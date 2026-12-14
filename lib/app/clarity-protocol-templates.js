import 'server-only'
import {isDeepStrictEqual} from 'node:util'
import {AppError} from '../assessments/contracts.js'
import {clarityPlaybackRelease} from '../coaching/clarity-dialogue-scope.mjs'
import {resolveProtocolTemplate} from './protocol-template-registry.js'

export const clarityRegistryEnabled=()=>process.env.HH_PROTOCOL_REGISTRY_ENABLED==='true'
const mismatch=()=>new AppError('PROTOCOL_TEMPLATE_MISSING',409)

export async function resolveClarityDayTemplate(db,{day,dialogueRelease,archived=false,templateVersion}){
 const sessionId='clarity_day_'+day
 const release=clarityPlaybackRelease(sessionId,dialogueRelease)
 if(!release)throw mismatch()
 // A run without registry pins keeps the exact edition that authored its original release.
 const version=templateVersion??(archived?release.scenarioVersion:undefined)
 const template=await resolveProtocolTemplate(db,{sessionId,releaseId:release.id,templateVersion:version})
 if(template.schemaVersion!==release.scenarioVersion||template.programType!=='coaching'||template.durationSeconds!==1200)throw mismatch()
 return template
}

export async function bindClarityRunTemplates(db,run,{archived=false,required=false}={}){
 if(!run.protocolTemplates&&!clarityRegistryEnabled()&&!required)return run
 if(run.protocolTemplates&&(!Array.isArray(run.protocolTemplates)||run.protocolTemplates.length!==3))throw mismatch()
 const templates=[]
 for(const day of [1,2,3]){
  const saved=run.protocolTemplates?.[day-1]
  const template=await resolveClarityDayTemplate(db,{day,dialogueRelease:run.dialogueRelease??(archived?null:undefined),
   archived,templateVersion:saved?.templateVersion})
  if(run.protocolTemplates&&!isDeepStrictEqual(saved,template))throw mismatch()
  templates.push(template)
 }
 return {...run,protocolTemplates:templates}
}
