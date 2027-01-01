import {STANDARD_SCENARIO_RUNTIME_ROWS} from './scenario-modules/runtime-index.mjs'
import {STANDARD_SCENARIO_TOPICS,STANDARD_SCENARIO_SECONDS} from './standard-scenario-public.mjs'
const rows=new Map(STANDARD_SCENARIO_RUNTIME_ROWS.map(row=>[row.id,row]))
if(rows.size!==STANDARD_SCENARIO_RUNTIME_ROWS.length||rows.size!==STANDARD_SCENARIO_TOPICS.length||STANDARD_SCENARIO_TOPICS.some(topic=>{
 const row=rows.get(topic.id)
 return !row||row.slug!==topic.slug||row.edition!==topic.edition||JSON.stringify(row.program??null)!==JSON.stringify(topic.program??null)||JSON.stringify(row.interactions??null)!==JSON.stringify(topic.interactions??null)||['en','ru','es'].some(l=>row.title[l]!==topic.title[l]||row.description[l]!==topic.description[l])
}))throw Error('STANDARD_SCENARIO_PROJECTION_MISMATCH')
export function standardScenarioBlueprint(id,locale='en',version){
 const row=rows.get(id)
 return row?standardScenarioBlueprintForRow(row,locale,version):null
}
export function standardScenarioBlueprintForRow(row,locale,version){
 const {id}=row
 const lang=['en','ru','es'].includes(locale)?locale:'en'
 const checkpoints=row.stages.flatMap(s=>s.fields.map(f=>({...f,label:f.label[lang],question:f.question[lang],scenarioVersion:version})))
 return {id,version,durationSeconds:STANDARD_SCENARIO_SECONDS,mode:'coaching',checkpoints,additionalCheckpoints:checkpoints,
  stages:row.stages.map(s=>({id:s.id,label:s.label[lang],start:s.start,end:s.end,fields:s.fields.map(f=>f.id)}))}
}

// A request-local template object is the lookup key. No dynamic ID is added to
// the public index, and JSON from a client cannot carry this binding.
const resolvedTemplates=new WeakMap()
export function bindResolvedStandardTemplate(projection,locale){
 const template=projection.template
 const blueprint=projection.blueprints[locale]
 if(projection.status!=='compiled'||rows.has(projection.sessionId)||!blueprint||
    blueprint.id!==projection.sessionId||blueprint.version!==projection.templateVersion||
    template.sessionId!==projection.sessionId||template.templateVersion!==projection.templateVersion||
    template.releaseId!=='')throw Error('STANDARD_SCENARIO_PROJECTION_MISMATCH')
 const bound=structuredClone(template)
 resolvedTemplates.set(bound,{locale,blueprint})
 return bound
}

export function resolvedStandardBlueprint(template,id,locale,version){
 const entry=resolvedTemplates.get(template)
 if(!entry||entry.locale!==locale||entry.blueprint.id!==id||template.schemaVersion!==version)return null
 return entry.blueprint
}
