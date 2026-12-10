// Source-owned editorial scenario modules. No provider, token, persistence or consent authority.
// Registration does NOT admit a scenario to personal Gemini Live.
import {NEW_YEAR_DREAM_ID,NEW_YEAR_DREAM_RELEASE,NEW_YEAR_DREAM_TIME} from './new-year-dream-session.mjs'
import {NEW_YEAR_DREAM_TOPIC,newYearDreamCard,newYearDreamHref} from './new-year-dream-entry.mjs'
import {newYearDreamBlueprint,newYearDreamTimeGuidance} from './new-year-dream-protocol.mjs'

const locales=Object.freeze(['ru','en','es'])
const labels=Object.freeze({ru:'Новогодняя медитация',en:'New Year Meditation',es:'Meditación de Año Nuevo'})
const normalizeLocale=locale=>locales.includes(locale)?locale:'en'
const modules=Object.freeze([
 Object.freeze({
  id:NEW_YEAR_DREAM_ID,release:NEW_YEAR_DREAM_RELEASE,time:NEW_YEAR_DREAM_TIME,
  topic:NEW_YEAR_DREAM_TOPIC,programType:'coaching',renderer:'new-year-guided',
  execution:'local-authored-guidance',personalLiveAdmission:'not-granted',
  card:locale=>Object.freeze({...newYearDreamCard(normalizeLocale(locale)),cta:labels[normalizeLocale(locale)]}),
  href:newYearDreamHref,blueprint:newYearDreamBlueprint,timeGuidance:newYearDreamTimeGuidance
 })
])
const byId=new Map(modules.map(module=>[module.id,module]))
if(byId.size!==modules.length)throw Error('SCENARIO_MODULE_DUPLICATE_ID')
export const scenarioModuleIds=Object.freeze(modules.map(module=>module.id))
export const scenarioModuleTopics=Object.freeze(modules.map(module=>module.topic))
export function getScenarioModule(id){return typeof id==='string'?byId.get(id)||null:null}
export function scenarioModuleCards(locale,coach){
 if(typeof coach!=='string'||!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(coach))return []
 return modules.map(module=>Object.freeze({id:module.id,...module.card(locale),href:module.href(normalizeLocale(locale),coach)}))
}
