import {STANDARD_SCENARIO_RUNTIME_ROWS} from './scenario-modules/runtime-index.mjs'
import {STANDARD_SCENARIO_TOPICS,standardScenarioDurationSeconds} from './standard-scenario-public.mjs'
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
 return {id,version,durationSeconds:standardScenarioDurationSeconds(id),mode:'coaching',checkpoints,additionalCheckpoints:checkpoints,
  stages:row.stages.map(s=>({id:s.id,label:s.label[lang],start:s.start,end:s.end,fields:s.fields.map(f=>f.id)}))}
}
