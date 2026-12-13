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
 return scenarioModuleIds.map(id=>{const scenario=getScenarioModule(id),lang=normalizeLocale(locale);return Object.freeze({id,...scenario.card(lang),href:scenario.href(lang,coach),execution:scenario.execution,art:scenario.art,access:scenario.access})})
}

// Registry projection shared by catalogue, navigation and Smart Start.
export function scenarioModuleMenuEntry(id,locale,coach,supplied=null){
 const card=scenarioModuleCards(locale,coach).find(row=>row.id===id)
 if(!card||supplied!==null&&(supplied?.id!==id||supplied.href!==card.href))return null
 const lang=normalizeLocale(locale),one={ru:'1 сессия',en:'1 session',es:'1 sesión'}[lang]
 return {id,title:card.cta,description:card.description,art:card.art,duration:card.duration,href:card.href,execution:card.execution,access:card.access,program:null,status:null,price:card.price,priceLabel:card.price,count:1,variants:[],summary:[one,card.duration,card.price].join(' · ')}
}
export function resolveScenarioModuleNarration(locale,coach,slide,edition){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(coach))return null
 const matches=scenarioModuleIds.map(id=>getScenarioModule(id)).filter(m=>m.release===edition).map(m=>({m,track:m.audio.resolve(locale,coach,slide,edition)})).filter(row=>row.track)
 if(matches.length!==1)return null
 const {m,track}=matches[0]
 return {...track,scenarioId:m.id,narrationVersion:m.audio.version,cachePrefix:m.audio.cachePrefix}
}
export function scenarioModuleNarrationStyle(input){
 if(!PUBLIC_COACH_PERSONA_IDS.includes(input?.personaId))return null
 const styles=[...new Set(scenarioModuleIds.map(id=>getScenarioModule(id).audio.style(input)).filter(Boolean))]
 return styles.length===1?styles[0]:null
}
