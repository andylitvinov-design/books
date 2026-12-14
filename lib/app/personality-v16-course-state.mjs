// V16 stores only the assigned curriculum and canonical run links in the existing encrypted Daybook.
import {V16_CATALOG} from './personality-v16-modular.mjs'
import {V16_RU_EDITION_RELEASE,V16_RU_EDITIONS,compileV16RussianCourse} from './personality-v16-russian-release.mjs'
import {V16_ASSIGNMENT_TAG,V16_ASSIGNMENT_MARKER} from './personality-v16-assignment-marker.mjs'
export {V16_ASSIGNMENT_TAG,V16_ASSIGNMENT_MARKER,isV16AssignmentEntry} from './personality-v16-assignment-marker.mjs'
const V16_ASSIGNMENT_SCHEMA='hh.self-discovery.v16.assignment.v1'
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export function createV16Assignment(accountId,revision=V16_CATALOG.defaultRevision){
 const state={schema:V16_ASSIGNMENT_SCHEMA,accountId,locale:'ru',catalogRelease:V16_RU_EDITION_RELEASE,revision,links:{}}
 validateV16Assignment(state,accountId)
 return state
}
export function validateV16Assignment(state,owner){
 if(!UUID.test(owner||'')||!state||Object.keys(state).sort().join(',')!=='accountId,catalogRelease,links,locale,revision,schema'||state.schema!==V16_ASSIGNMENT_SCHEMA||state.accountId!==owner||!state.links||Array.isArray(state.links)||typeof state.links!=='object')throw Error('V16_ASSIGNMENT_INVALID')
 const course=compileV16RussianCourse(state)
 const active=new Set(course.active.map(p=>p.id))
 for(const [id,link] of Object.entries(state.links)){
  if(!active.has(id)||!link||Object.keys(link).sort().join(',')!=='completedRunId,currentRunId'||!UUID.test(link.currentRunId||'')||!(link.completedRunId===null||UUID.test(link.completedRunId)))throw Error('V16_ASSIGNMENT_LINK_INVALID')
 }
 return state
}
export function readV16AssignmentEntry(entry,owner){
 if(!entry||entry.kind!=='note'||entry.locale!=='ru'||entry.goalId!==null||entry.material!==undefined||!Array.isArray(entry.tags)||entry.tags.length!==1||entry.tags[0]!==V16_ASSIGNMENT_TAG||typeof entry.text!=='string'||!entry.text.startsWith(V16_ASSIGNMENT_MARKER+'\n'))throw Error('V16_ASSIGNMENT_ENTRY_INVALID')
 return validateV16Assignment(JSON.parse(entry.text.slice(V16_ASSIGNMENT_MARKER.length+1)),owner)
}
export function v16AssignmentText(state){return V16_ASSIGNMENT_MARKER+'\n'+JSON.stringify(state)}
export function linkV16Run(state,placementId,runId,verifiedCompletedRunId=null){
 validateV16Assignment(state,state.accountId)
 const old=state.links[placementId]
 if(!compileV16RussianCourse(state).active.some(p=>p.id===placementId)||!UUID.test(runId)||verifiedCompletedRunId!==null&&(!UUID.test(verifiedCompletedRunId)||!old||![old.currentRunId,old.completedRunId].includes(verifiedCompletedRunId)))throw Error('V16_LINK_INVALID')
 const link={currentRunId:runId,completedRunId:verifiedCompletedRunId}
 if(old&&old.currentRunId===runId&&old.completedRunId===link.completedRunId)return state
 return validateV16Assignment({...state,links:{...state.links,[placementId]:link}},state.accountId)
}
export function v16CanonicalGate(actor,placement,pin,entry){
 if(!actor?.id||pin?.locale!=='ru'||entry?.definition?.id!==pin.id||entry.guestEligible!==false||entry.starterEligible!==false||entry.selectable!==true||entry.free!==true||entry.rightsStatus!=='cleared')return false
 if(placement.key==='phq-9')return entry.managedSafety===true&&entry.definition.questions.some(q=>q.id==='phq9.09'&&q.safety?.type==='self_harm'&&q.safety.triggerMin===1)
 return entry.managedSafety!==true
}
export function v16ApprovedIds(value=''){
 const allowed=new Set(V16_RU_EDITIONS.filter(e=>e.stage!=='source-review-hold').map(e=>e.pin.id))
 const registered=V16_RU_EDITIONS.filter(e=>e.stage==='registered'||e.stage==='dependency').map(e=>e.pin.id)
 const ids=value?value.split(',').map(s=>s.trim()):[]
 if(ids.some(id=>!allowed.has(id))||new Set(ids).size!==ids.length)throw Error('V16_APPROVAL_CONFIG_INVALID')
 return [...new Set([...registered,...ids])]
}
export function projectV16Progress(state,runRows,resultRows,verifyResult){
 const course=compileV16RussianCourse(state),owner=state.accountId
 const results=Array.isArray(resultRows)?resultRows:[],runs=Array.isArray(runRows)?runRows:[]
 return course.active.map(p=>{
  const pin=p.method.pins[0],link=state.links[p.id]
  const validResult=r=>Boolean(pin&&r&&r.accountId===owner&&r.sourceVersionId===pin.id&&r.definitionId===pin.id&&r.definitionKey===p.key&&r.definitionVersion===pin.version&&r.instrumentLocale==='ru'&&r.translationVersion===pin.translationVersion&&r.scoringVersion===pin.scoringVersion&&r.contentHash===pin.contentHash&&r.runStatus==='completed'&&verifyResult(r)===true)
  const history=results.find(validResult)
  const linked=link?results.find(r=>[link.currentRunId,link.completedRunId].includes(r.runId)&&validResult(r)):null
  const active=link&&pin?runs.find(r=>r.id===link.currentRunId&&r.account_id===owner&&r.assessment_version_id===pin.id&&['draft','in_progress'].includes(r.status)):null
  const view=r=>r?{id:r.id,runId:r.runId,measurementAt:r.measurementAt,definitionId:r.definitionId,definitionKey:r.definitionKey,definitionVersion:r.definitionVersion,instrumentLocale:r.instrumentLocale,translationVersion:r.translationVersion,scoringVersion:r.scoringVersion,contentHash:r.contentHash,accountId:r.accountId}:null
  return {placementId:p.id,currentRunId:active?.id||null,linkedResult:view(linked),historicalResult:view(history)}
 })
}

// Unavailable rights-held forms are never silently replaced or counted complete.
export function v16EnrollmentReadiness(battery){
 const tests=battery?.modules?.flatMap(m=>m.lessons.flatMap(l=>l.tests))||[],byKey=new Map(V16_RU_EDITIONS.map(e=>[e.key,e]))
 let required=0,available=0,held=0,unknown=0
 for(const t of tests){
  const edition=byKey.get(t.definitionKey)
  if(!edition){unknown++;continue}
  if(edition.stage==='source-review-hold'){held++;continue}
  required++
  if(t.requestedLanguageAvailable===true&&t.editions.some(e=>e.locale==='ru'&&e.status==='available'&&e.definitionId===edition.pin.id))available++
 }
 return {configured:tests.length,required,available,held,unknown,ready:required>0&&required===available&&unknown===0}
}
