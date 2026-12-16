import {compileDiscoveryCourse,discoveryCourseCatalog} from './discovery-course-registry.mjs'
import {matchesV16Measurement} from './personality-v16-modular.mjs'
const LEGACY_SCHEMA='hh.discovery.assignment.v1',SCHEMA='hh.discovery.assignment.v2'
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const obj=v=>Boolean(v&&typeof v==='object'&&!Array.isArray(v))
export function discoveryAssignedRevision(state){
 const catalog=discoveryCourseCatalog(state?.courseId)
 if(!catalog||state.release!==catalog.release)throw Error('DISCOVERY_ASSIGNMENT_INVALID')
 if(state.schema===LEGACY_SCHEMA&&state.revision===catalog.defaultRevision.number)return catalog.defaultRevision
 if(state.schema===SCHEMA&&state.curriculum?.number===state.revision){
  compileDiscoveryCourse(state.courseId,state.curriculum)
  return state.curriculum
 }
 throw Error('DISCOVERY_ASSIGNMENT_INVALID')
}
export function createDiscoveryAssignment(owner,courseId,locale,revision){
 const catalog=discoveryCourseCatalog(courseId)
 if(!catalog)throw Error('DISCOVERY_UNKNOWN_COURSE')
 const source=revision??catalog.defaultRevision
 compileDiscoveryCourse(courseId,source)
 // Snapshot the exact layout; do not share mutable references with a later editor.
 const curriculum=Object.freeze({schema:source.schema,number:source.number,placements:Object.freeze(source.placements.map(p=>Object.freeze({...p})))})
 return validateDiscoveryAssignment({schema:SCHEMA,accountId:owner,courseId,locale,release:catalog.release,revision:curriculum.number,curriculum,links:{},done:[]},owner,courseId)
}
export function validateDiscoveryAssignment(state,owner,courseId){
 const catalog=discoveryCourseCatalog(courseId)
 if(!catalog||!UUID.test(owner||'')||!obj(state)||Object.keys(state).sort().join(',')!==(state.schema===LEGACY_SCHEMA?'accountId,courseId,done,links,locale,release,revision,schema':'accountId,courseId,curriculum,done,links,locale,release,revision,schema')||![SCHEMA,LEGACY_SCHEMA].includes(state.schema)||state.accountId!==owner||state.courseId!==courseId||state.release!==catalog.release||!['ru','en','es'].includes(state.locale)||!obj(state.links)||!Array.isArray(state.done))throw Error('DISCOVERY_ASSIGNMENT_INVALID')
 const course=compileDiscoveryCourse(courseId,discoveryAssignedRevision(state)),byId=new Map(course.active.map(p=>[p.id,p]))
 if(new Set(state.done).size!==state.done.length||state.done.some(id=>!byId.has(id)||byId.get(id).method.kind==='assessment'))throw Error('DISCOVERY_ACTIVITY_INVALID')
 for(const [id,l] of Object.entries(state.links)){
  if(byId.get(id)?.method.kind!=='assessment'||!obj(l)||Object.keys(l).sort().join(',')!=='completedRunId,currentRunId'||!UUID.test(l.currentRunId||'')||!(l.completedRunId===null||UUID.test(l.completedRunId)))throw Error('DISCOVERY_LINK_INVALID')
 }
 return state
}
export function completeDiscoveryActivity(state,placementId){
 validateDiscoveryAssignment(state,state.accountId,state.courseId)
 const activity=compileDiscoveryCourse(state.courseId,discoveryAssignedRevision(state)).active.find(p=>p.id===placementId)
 if(!activity||activity.method.kind==='assessment')throw Error('DISCOVERY_ACTIVITY_INVALID')
 if(state.done.includes(placementId))return state
 return validateDiscoveryAssignment({...state,done:[...state.done,placementId]},state.accountId,state.courseId)
}
export function linkDiscoveryRun(state,placementId,runId,verifiedCompletedRunId=null){
 validateDiscoveryAssignment(state,state.accountId,state.courseId)
 const old=state.links[placementId]
 if(!UUID.test(runId)||verifiedCompletedRunId!==null&&(!old||![old.currentRunId,old.completedRunId].includes(verifiedCompletedRunId)))throw Error('DISCOVERY_LINK_INVALID')
 if(old?.currentRunId===runId&&old.completedRunId===verifiedCompletedRunId)return state
 return validateDiscoveryAssignment({...state,links:{...state.links,[placementId]:{currentRunId:runId,completedRunId:verifiedCompletedRunId}}},state.accountId,state.courseId)
}
export function projectDiscoveryProgress(state,runs,results,verify){
 validateDiscoveryAssignment(state,state.accountId,state.courseId)
 const course=compileDiscoveryCourse(state.courseId,discoveryAssignedRevision(state))
 return course.active.map(p=>{
  if(p.method.kind!=='assessment')return {placementId:p.id,completed:state.done.includes(p.id),currentRunId:null,linkedResult:null}
  const link=state.links[p.id],pins=p.method.pins.filter(pin=>pin.locale===state.locale),placement={...p,method:{...p.method,pins}}
  const valid=r=>r?.runStatus==='completed'&&r.sourceVersionId===r.definitionId&&matchesV16Measurement(placement,r,state.accountId,verify)
  const linked=link&&results.find(r=>[link.currentRunId,link.completedRunId].includes(r.runId)&&valid(r))
  const active=link&&runs.find(r=>r.id===link.currentRunId&&r.account_id===state.accountId&&pins.some(pin=>pin.id===r.assessment_version_id)&&['draft','in_progress'].includes(r.status))
  return {placementId:p.id,completed:Boolean(linked),currentRunId:active?.id||null,linkedResult:linked?{id:linked.id,runId:linked.runId,definitionId:linked.definitionId,measurementAt:linked.measurementAt}:null}
 })
}
