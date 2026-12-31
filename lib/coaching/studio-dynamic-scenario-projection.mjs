import {canonicalJSON} from '../assessments/contracts.js'
import {checkStudioSource} from './studio-standard-draft.mjs'
import {standardScenarioCandidateTemplate} from './protocol-template-seed.mjs'
import {standardScenarioBlueprintForRow} from './standard-scenario-runtime.mjs'
import {STANDARD_SCENARIO_RUNTIME_ROWS} from './scenario-modules/runtime-index.mjs'
const locales=['ru','en','es']
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(x)
const revision=x=>Number.isSafeInteger(x)&&x>0
const equal=(a,b)=>canonicalJSON(a)===canonicalJSON(b)

// One compiler for freshly created scenario IDs. This is a server-side
// projection of an immutable, reviewed release snapshot and registered protocol,
// NOT an authorization to publish a draft or open a provider connection.
export function studioDynamicScenarioProjection({snapshot,active,registered}={}){
 if(!snapshot||!active||active.status!=='published'||!uuid(snapshot.sourceId)||snapshot.sourceId!==active.sourceId||
  !revision(snapshot.revision)||snapshot.revision!==active.revision||
  snapshot.revision!==snapshot.reviewedRevision||!uuid(active.releaseId)||snapshot.releaseId!==active.releaseId )return {status:'release_mismatch'}
 let compiled,template
 try{
  compiled=checkStudioSource(snapshot.source,STANDARD_SCENARIO_RUNTIME_ROWS)
  // Source-owned slugs stay reserved across editions for this new admin lane.
  if(STANDARD_SCENARIO_RUNTIME_ROWS.some(row=>row.slug===compiled.slug))return {status:'source_collision'}
  template=standardScenarioCandidateTemplate(compiled)
 }catch{return {status:'source_invalid'}}
 if(active.sessionId!==compiled.id||active.templateVersion!==template.templateVersion||
  !registered||registered.version!==template.templateVersion||!equal(registered.payload,template))
  return {status:'protocol_mismatch'}
 return {
  status:'compiled',admitted:false,template,
  releaseId:active.releaseId,sourceId:snapshot.sourceId,revision:snapshot.revision,
  sessionId:compiled.id,templateVersion:template.templateVersion,
  topic:{id:compiled.id,slug:compiled.slug,edition:compiled.edition,title:compiled.title,description:compiled.description,
   ...(compiled.interactions?{interactions:compiled.interactions}:{})},
  blueprints:Object.fromEntries(locales.map(locale=>[locale,standardScenarioBlueprintForRow(compiled,locale,template.templateVersion)])),
 }
}
