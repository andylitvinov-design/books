// Shared editorial registration. No model, token, persistence or consent authority.
import {createScenarioModuleRegistry,SCENARIO_MODULE_LOCALES} from './scenario-module-contract.mjs'
import {INTERACTIVE_GUIDED_MODULES} from './scenario-modules/interactive-guided-index.mjs'
import {INTERACTIVE_GUIDED_PUBLIC_IDS} from './scenario-modules/interactive-navigation-index.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from './public-persona-ids.mjs'
const registry=createScenarioModuleRegistry(INTERACTIVE_GUIDED_MODULES)
// Public navigation is not admission. Reject stale or mismatched descriptor metadata.
if(JSON.stringify(registry.ids)!==JSON.stringify(INTERACTIVE_GUIDED_PUBLIC_IDS))throw Error('INTERACTIVE_SCENARIO_NAVIGATION_MISMATCH')
const projection=createScenarioModuleProjection(registry,PUBLIC_COACH_PERSONA_IDS)
export const {scenarioModuleIds,getScenarioModule,scenarioModuleTopics,scenarioModuleRequiresDedicatedRuntime,scenarioModuleCards,scenarioModuleMenuEntry,resolveScenarioModuleNarration,scenarioModuleNarrationStyle}=projection

export function createScenarioModuleProjection(registry,coachIds){
const normalizeLocale=locale=>SCENARIO_MODULE_LOCALES.includes(locale)?locale:'en'
const scenarioModuleIds=registry.ids,getScenarioModule=registry.get
 const scenarioModuleTopics=Object.freeze(scenarioModuleIds.map(id=>getScenarioModule(id).topic))
// All registered local modules fail closed on ordinary personal/provider paths.
function scenarioModuleRequiresDedicatedRuntime(id){return getScenarioModule(id)!==null}
function scenarioModuleCards(locale,coach){
 if(!coachIds.includes(coach))return []
 return scenarioModuleIds.map(id=>{const scenario=getScenarioModule(id),lang=normalizeLocale(locale);return Object.freeze({id,...scenario.card(lang),href:scenario.href(lang,coach),execution:scenario.execution,art:scenario.art,access:scenario.access})})
}

// Registry projection shared by catalogue, navigation and Smart Start.
function scenarioModuleMenuEntry(id,locale,coach,supplied=null){
 const card=scenarioModuleCards(locale,coach).find(row=>row.id===id)
 if(!card||supplied!==null&&(supplied?.id!==id||supplied.href!==card.href))return null
 const lang=normalizeLocale(locale),one={ru:'1 сессия',en:'1 session',es:'1 sesión'}[lang]
 return {id,title:card.cta,description:card.description,art:card.art,duration:card.duration,href:card.href,execution:card.execution,access:card.access,program:null,status:null,price:card.price,priceLabel:card.price,count:1,variants:[],summary:[one,card.duration,card.price].join(' · ')}
}
function resolveScenarioModuleNarration(locale,coach,slide,edition){
 if(!coachIds.includes(coach))return null
 const matches=scenarioModuleIds.map(id=>getScenarioModule(id)).filter(m=>m.release===edition).map(m=>({m,track:m.audio.resolve(locale,coach,slide,edition)})).filter(row=>row.track)
 if(matches.length!==1)return null
 const {m,track}=matches[0]
 return {...track,scenarioId:m.id,narrationVersion:m.audio.version,cachePrefix:m.audio.cachePrefix}
}
function scenarioModuleNarrationStyle(input){
 if(!coachIds.includes(input?.personaId))return null
 const styles=[...new Set(scenarioModuleIds.map(id=>getScenarioModule(id).audio.style(input)).filter(Boolean))]
 return styles.length===1?styles[0]:null
}

 return Object.freeze({scenarioModuleIds,getScenarioModule,scenarioModuleTopics,scenarioModuleRequiresDedicatedRuntime,scenarioModuleCards,scenarioModuleMenuEntry,resolveScenarioModuleNarration,scenarioModuleNarrationStyle})
}
