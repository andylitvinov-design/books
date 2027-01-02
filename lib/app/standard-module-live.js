import 'server-only'
import {readStandardModuleEntry,standardModuleEntryScope} from '../coaching/standard-module-live.mjs'
import {bindCourseProtocolTemplate} from './course-protocol-run-template.js'
import {lockCoachDraft,lockedCoachDraftValue,readDirectThematicDecisionIds,standardModuleResumeDecision} from './my-coach-protocol-drafts.js'
import {transaction} from './database.js'

export async function prepareStandardModuleEntry(frame,config,actor){
 const selection=standardModuleEntryScope(frame,{actor})
 if(!selection.recoveryMode)readStandardModuleEntry(frame,{actor,key:config.encryptionKey})
 return transaction(config,actor,async db=>{
  await db.query("set local statement_timeout='3000ms'")
  // S00 confirmation already created the immutable owner/protocol binding.
  // Never reselect a newer catalogue head, accept a caller-chosen edition,
  // or silently create a binding on the voice transport. The shared binder
  // also rechecks paid lesson entitlement before reading the pin.
  const template=await bindCourseProtocolTemplate(db,actor,{
    protocolId:selection.protocolId,courseSessionId:selection.courseSessionId,
    templateVersion:selection.templateVersion,expectedSchemaVersion:selection.courseScenarioVersion,
    required:true,mustExist:true,
  })
  if(!template||template.templateVersion!==selection.templateVersion)throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
  const row=await lockCoachDraft(db,actor,selection.protocolId)
  const draft=row?lockedCoachDraftValue(row,actor,config):null
  if((selection.recoveryMode&&!draft)||(row&&(!draft||draft.courseSessionId!==selection.courseSessionId||
    draft.protocol?.courseScenarioVersion!==selection.courseScenarioVersion||
    draft.protocol?.locale!==selection.locale||draft.protocol?.templateVersion!==selection.templateVersion||
    draft.courseGate||draft.profileDirectorV3||draft.privateProfileV3Requested||
    (!selection.recoveryMode&&(draft.protocol?.personaId!==selection.personaId||
      draft.entryRecoverySessionId!==selection.sessionId||draft.recoveryDecision)))))throw Error('STANDARD_MODULE_LIVE_UNAVAILABLE')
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
