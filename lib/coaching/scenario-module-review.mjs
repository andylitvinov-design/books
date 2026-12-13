// Local authored modules have explicit transcript adapters. No model calls.
// Unknown modules or missing adapters cannot acquire a valid reviewed archive.
import {getScenarioModule} from './scenario-module-catalog.mjs'
import {NEW_YEAR_DREAM_ID} from './new-year-dream-session.mjs'
import {deriveNewYearDreamReview,normalizeNewYearDreamReview,newYearDreamExplicitFinish} from './new-year-dream-local.mjs'
const adapters=new Map([[NEW_YEAR_DREAM_ID,Object.freeze({
 derive:deriveNewYearDreamReview,normalize:normalizeNewYearDreamReview,finished:newYearDreamExplicitFinish
})]])
export function getScenarioModuleReview(id){
 const scenario=getScenarioModule(id)
 if(!scenario)return null
 const adapter=adapters.get(id)
 if(!adapter)throw Error('SCENARIO_MODULE_REVIEW_UNAVAILABLE')
 return adapter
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
