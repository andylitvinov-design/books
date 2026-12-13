import 'server-only'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {sharedFreeCoachingAllowanceEnabled} from './coaching-free-day-quota.js'
import {configuredCoachNativeFreeProject} from '../coaching/gemini-unbilled-project.mjs'
import {readStandardModuleEntry} from '../coaching/standard-module-live.mjs'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {lockCoachDraft,lockedCoachDraftValue,readDirectThematicDecisionIds} from './my-coach-protocol-drafts.js'
import {transaction} from './database.js'

export function standardModuleLiveAvailable(request,config,actor){
 return Boolean(verifiedCoachingQuotaOwner(actor)&&sharedFreeCoachingAllowanceEnabled(config)&&
  configuredCoachNativeFreeProject(process.env,acquaintanceCountry(request),'standard'))
}
export async function prepareStandardModuleEntry(frame,config,actor){
 const selection=readStandardModuleEntry(frame,{actor,key:config.encryptionKey})
 return transaction(config,actor,async db=>{
  await db.query("set local statement_timeout='3000ms'")
  const row=await lockCoachDraft(db,actor,selection.protocolId)
  const draft=row?lockedCoachDraftValue(row,actor,config):null
  if(row&&(!draft||draft.courseSessionId!==selection.courseSessionId||
    draft.protocol?.courseScenarioVersion!==selection.courseScenarioVersion||
    draft.protocol?.personaId!==selection.personaId||
    draft.protocol?.templateVersion!==selection.templateVersion||
    draft.entryRecoverySessionId!==selection.sessionId||draft.recoveryDecision||draft.courseGate))throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
  const template=await resolveProtocolTemplate(db,{sessionId:selection.courseSessionId,
    ...(draft?{templateVersion:selection.templateVersion}:{})})
  if(template.templateVersion!==selection.templateVersion)throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
  const decidedFieldIds=draft?await readDirectThematicDecisionIds(db,actor,config,selection.courseSessionId,selection.protocolId,template):undefined
  return {...selection,template,decidedFieldIds,continuing:Boolean(draft?.protocol?.turns?.length)}
 })
}
