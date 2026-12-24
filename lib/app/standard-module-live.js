import 'server-only'
import {isBoundariesSession,requireBoundariesAccess} from '../commerce/personal-boundaries-access.mjs'
import {verifiedCoachingQuotaOwner} from './practitioner-access.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {sharedFreeCoachingAllowanceEnabled} from './coaching-free-day-quota.js'
import {nativeFreeProjectUnavailableReason} from '../coaching/gemini-unbilled-project.mjs'
import {readStandardModuleEntry,standardModuleEntryScope} from '../coaching/standard-module-live.mjs'
import {resolveProtocolTemplate} from './protocol-template-registry.js'
import {lockCoachDraft,lockedCoachDraftValue,readDirectThematicDecisionIds,standardModuleResumeDecision} from './my-coach-protocol-drafts.js'
import {transaction} from './database.js'

export function standardModuleLiveUnavailableReason(request,config,actor){
 if(!verifiedCoachingQuotaOwner(actor))return 'owner_required'
 if(process.env.HH_PROTOCOL_REGISTRY_ENABLED!=='true')return 'protocol_registry_unavailable'
 if(!sharedFreeCoachingAllowanceEnabled(config))return 'allowance_unavailable'
 return nativeFreeProjectUnavailableReason(process.env,acquaintanceCountry(request),'standard')
}
export async function prepareStandardModuleEntry(frame,config,actor){
 const selection=standardModuleEntryScope(frame,{actor})
 if(!selection.recoveryMode)readStandardModuleEntry(frame,{actor,key:config.encryptionKey})
 return transaction(config,actor,async db=>{
  await db.query("set local statement_timeout='3000ms'")
  if(isBoundariesSession(selection.courseSessionId))await requireBoundariesAccess(db,actor,selection.courseSessionId)
  const row=await lockCoachDraft(db,actor,selection.protocolId)
  const draft=row?lockedCoachDraftValue(row,actor,config):null
  if((selection.recoveryMode&&!draft)||(row&&(!draft||draft.courseSessionId!==selection.courseSessionId||
    draft.protocol?.courseScenarioVersion!==selection.courseScenarioVersion||
    draft.protocol?.locale!==selection.locale||draft.protocol?.templateVersion!==selection.templateVersion||
    draft.courseGate||draft.profileDirectorV3||draft.privateProfileV3Requested||
    (!selection.recoveryMode&&(draft.protocol?.personaId!==selection.personaId||
      draft.entryRecoverySessionId!==selection.sessionId||draft.recoveryDecision)))))throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
  const template=await resolveProtocolTemplate(db,{sessionId:selection.courseSessionId,
    ...(draft?{templateVersion:selection.templateVersion}:{})})
  if(template.templateVersion!==selection.templateVersion)throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
  if(selection.recoveryMode){
   const decision=await standardModuleResumeDecision(db,actor,draft,template,{...selection,mode:selection.recoveryMode})
   readStandardModuleEntry(frame,{actor,key:config.encryptionKey,decision})
  }
  const decidedFieldIds=draft?await readDirectThematicDecisionIds(db,actor,config,selection.courseSessionId,selection.protocolId,template):undefined
  const continuing=Boolean(draft?.protocol?.turns?.slice(draft.traversal?.startTurnIndex??0).length)
  // No draft object or saved answers leave this owner transaction.
  return {...selection,template,decidedFieldIds,continuing,restartConfirmed:selection.recoveryMode==='restart'&&!continuing}
 })
}
