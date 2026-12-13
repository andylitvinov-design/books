// Shared editorial registration. No model, token, persistence or consent authority.
import {createScenarioModuleRegistry,SCENARIO_MODULE_LOCALES} from './scenario-module-contract.mjs'
import {newYearDreamModule} from './scenario-modules/new-year-dream.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
const registry=createScenarioModuleRegistry([newYearDreamModule])
const normalizeLocale=locale=>SCENARIO_MODULE_LOCALES.includes(locale)?locale:'en'
export const scenarioModuleIds=registry.ids
export const getScenarioModule=registry.get
export const scenarioModuleTopics=Object.freeze(scenarioModuleIds.map(id=>getScenarioModule(id).topic))
// All registered local modules fail closed on ordinary personal/provider paths.
export function scenarioModuleRequiresDedicatedRuntime(id){return getScenarioModule(id)!==null}
export function scenarioModuleCards(locale,coach){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(coach))return []
 return scenarioModuleIds.map(id=>{const scenario=getScenarioModule(id),lang=normalizeLocale(locale);return Object.freeze({id,...scenario.card(lang),href:scenario.href(lang,coach)})})
}
