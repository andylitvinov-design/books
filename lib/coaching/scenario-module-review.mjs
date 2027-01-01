// Local authored modules have explicit transcript adapters. No model calls.
// Unknown modules or missing adapters cannot acquire a valid reviewed archive.
import {getScenarioModule} from './scenario-module-catalog.mjs'
export function getScenarioModuleReview(id){
 const scenario=getScenarioModule(id)
 return scenario?.flow??null
}
export function deriveScenarioModuleDraftReview(protocol,id){
 const scenario=getScenarioModule(id)
 if(!scenario||protocol?.courseSessionId!==id||protocol.courseScenarioVersion!==scenario.release)return null
 return getScenarioModuleReview(id).derive(protocol.turns,protocol.locale)
}
export function validateScenarioModuleFinalReview(protocol,{turns=protocol?.turns,scenarioVersion=protocol?.courseScenarioVersion,templateVersion=protocol?.templateVersion,chronological=protocol?.turnLayout==='chronological'}={}){
 const scenario=getScenarioModule(protocol?.courseSessionId)
 if(!scenario)return null
 const adapter=getScenarioModuleReview(scenario.id)
 if(scenarioVersion!==scenario.release||!chronological||!protocol.courseFieldReview||templateVersion||
  protocol.dialogueRelease!==undefined||protocol.opening!==undefined||protocol.profileCheckin!==undefined||
  protocol.courseFieldReview.version!==scenario.reviewVersion||!adapter.finished(turns,protocol.locale))throw Error('MY_COACH_PROTOCOL_INVALID')
 return adapter.normalize(protocol.courseFieldReview,turns,protocol.locale)
}
