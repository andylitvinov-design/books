// Owner-bound response validation shared by the existing native relay and UI.
// This module contains no provider, private context, persistence or microphone.
const uuid=value=>typeof value==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
export function miniLiveRecoveryMatches(value,{personaId,locale}){
 return Boolean(value&&uuid(value.runId)&&uuid(value.protocolId)&&value.runId!==value.protocolId&&
  value.personaId===personaId&&value.locale===locale&&typeof value.templateVersion==='string'&&value.templateVersion.length>0&&
  ['start','continue'].includes(value.mode)&&typeof value.proof==='string'&&/^\d{1,16}\.[a-f0-9]{64}$/.test(value.proof)&&
  Number.isInteger(value.remainingSeconds)&&value.remainingSeconds>0&&value.remainingSeconds<=180&&
  (value.mode==='start'?value.expectedRevision===null:Number.isSafeInteger(value.expectedRevision)&&value.expectedRevision>=0))
}
export function miniLiveViewMatches(view,selection){
 return Boolean(view&&view.selection?.sessionId==='anti_stress_mini'&&view.selection.runId===selection?.runId&&
  view.selection.protocolId===selection.protocolId&&view.locale===selection.locale&&
  view.templateVersion===selection.templateVersion&&Number.isSafeInteger(view.revision)&&view.revision>=0&&
  Number.isSafeInteger(view.deadlineAt)&&view.deadlineAt>0&&view.deadlineAt===selection.deadlineAt&&
  view.progress?.scenarioVersion==='hh-anti-stress-mini-v1'&&view.progress.minuteDots===3&&Array.isArray(view.progress.groups)&&
  view.progress.groups.length===6&&(!view.daybook||view.daybook.binding?.courseRunId===selection.runId&&view.daybook.binding?.protocolId===selection.protocolId))
}
