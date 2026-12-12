import 'server-only'
import {AppError,onlyKeys,requireUUID} from '../assessments/contracts.js'
import {validateResult} from '../profile/history.js'
import {transaction} from './database.js'
import {seal,openSealed} from './crypto.js'
import {journalWrite,localJournalDay} from './daybook-journal-contract.mjs'
import {createAppRepository} from './repository.js'
import {getDefinitionById} from '../assessments/definitions.js'
import {buildExplorerEntries} from '../assessments/test-explorer.js'
import {buildV16CourseBattery,resolveV16BatteryTarget} from './personality-v16-course-battery.mjs'
import {buildV16RussianRegistryEntries,V16_RU_EDITIONS} from './personality-v16-russian-release.mjs'
import {v16ApprovedIds} from './personality-v16-course-state.mjs'
import {discoveryCourseCatalog,compileDiscoveryCourse,discoveryCourseReleased,discoveryCourseOutline} from './discovery-course-registry.mjs'
import {discoveryAssignmentId,DISCOVERY_ASSIGNMENT_TAG,DISCOVERY_ASSIGNMENT_MARKER} from './discovery-course-assignment-id.js'
import {readDiscoveryCourseProfile} from './discovery-course-profile-server.js'
import {readPublishedDiscoveryRevision,lockDiscoveryRevision} from './discovery-course-revision-store.js'
import {createDiscoveryAssignment,validateDiscoveryAssignment,completeDiscoveryActivity,linkDiscoveryRun,projectDiscoveryProgress,discoveryAssignedRevision} from './discovery-course-state.mjs'

const unavailable=()=>{throw new AppError('DISCOVERY_NOT_RELEASED',503)}
const context=(actor,id)=>({accountId:actor.id,recordId:id,field:'daybook.entry'})
const stateText=state=>DISCOVERY_ASSIGNMENT_MARKER+'\n'+JSON.stringify(state)
async function account(db,actor,write=false){
 const row=(await db.query('select id,timezone,status,onboarding_state from app.accounts where id=$1 '+(write?'for update':'for share'),[actor.id])).rows[0]
 if(row?.status!=='active'||row?.onboarding_state!=='active')throw new AppError('CONSENT_REQUIRED',403)
 return row
}
async function loadAssigned(db,config,actor,courseId,write=false){
 const id=discoveryAssignmentId(actor.id,courseId)
 const row=(await db.query('select id,revision,payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2 '+(write?'for update':''),[actor.id,id])).rows[0]
 if(!row)return {id,row:null,state:null}
 try{
  const payload=openSealed(row.payload_ciphertext,context(actor,id),config)
  if(payload?.kind!=='note'||payload.goalId!==null||payload.tags?.length!==1||payload.tags[0]!==DISCOVERY_ASSIGNMENT_TAG||!payload.text?.startsWith(DISCOVERY_ASSIGNMENT_MARKER+'\n'))throw Error('DISCOVERY_ASSIGNMENT_INVALID')
  const state=validateDiscoveryAssignment(JSON.parse(payload.text.slice(DISCOVERY_ASSIGNMENT_MARKER.length+1)),actor.id,courseId)
  if(payload.locale!==state.locale)throw Error('DISCOVERY_ASSIGNMENT_INVALID')
  return {id,row,state}
 }catch{throw new AppError('DISCOVERY_ASSIGNMENT_UNVERIFIED',409)}
}
async function saveAssigned(db,config,actor,accountRow,stored,state){
 const id=stored.id
 const validated=journalWrite({id,operationId:id,revision:stored.row?.revision||0,text:stateText(state),tags:[DISCOVERY_ASSIGNMENT_TAG],kind:'note',locale:state.locale,timezone:accountRow.timezone,localDay:localJournalDay(new Date().toISOString(),accountRow.timezone),goalId:null})
 const payload={text:validated.text,tags:validated.tags,kind:validated.kind,locale:validated.locale,timezone:validated.timezone,localDay:validated.localDay,goalId:validated.goalId}
 const ciphertext=seal(payload,context(actor,id),config)
 const result=stored.row
  ?await db.query('update app_private.daybook_entries set payload_ciphertext=$3,revision=revision+1,updated_at=now() where account_id=$1 and id=$2 and revision=$4 returning id',[actor.id,id,ciphertext,stored.row.revision])
  :await db.query('insert into app_private.daybook_entries(id,account_id,payload_ciphertext,revision) values($1,$2,$3,1) on conflict do nothing returning id',[id,actor.id,ciphertext])
 if(result.rows[0]?.id!==id)throw new AppError('DISCOVERY_ASSIGNMENT_CONFLICT',409)
 const confirmed=await loadAssigned(db,config,actor,state.courseId,true)
 if(stateText(confirmed.state)!==stateText(state))throw new AppError('DISCOVERY_ASSIGNMENT_UNVERIFIED',409)
 return confirmed
}
function localeCourse(catalog,locale,revision){
 const c=compileDiscoveryCourse(catalog.courseId,revision)
 const restrict=p=>({...p,method:{...p.method,pins:p.method.pins?.filter(pin=>pin.locale===locale)||[]}})
 return {...c,catalogRelease:catalog.release,instrumentLocale:locale,modules:c.modules.map(m=>({...m,lessons:m.lessons.map(l=>({...l,tests:l.tests.map(restrict)}))})),active:c.active.filter(p=>p.method.kind==='assessment').map(restrict)}
}
export async function readDiscoveryBattery(db,actor,catalog,locale,environment,revision){
 const course=localeCourse(catalog,locale,revision)
 const ids=[...new Set(course.active.flatMap(p=>p.method.pins.map(pin=>pin.id)))]
 const publishedRows=ids.length?(await db.query("select id,definition_key,definition_version,instrument_locale,translation_version,scoring_version,content_hash,status,definition,questions from app.assessment_versions where id=any($1::uuid[]) and status='published'",[ids])).rows:[]
 const localizedAssessmentIds=publishedRows.map(row=>row.id)
 let entries=buildExplorerEntries({locale,audience:'account',localizedAssessmentIds})
 if(locale==='ru'){
  // Source-candidate RU editions require the same explicit source approvals as V16.
  let approved
  try{approved=v16ApprovedIds(environment.HH_SELF_DISCOVERY_V16_RU_APPROVED_DEFINITIONS||'')}catch{unavailable()}
  const courseOnly=new Set(V16_RU_EDITIONS.map(e=>e.pin.id))
  const reviewed=buildV16RussianRegistryEntries(buildExplorerEntries({locale:'en',audience:'account'}),getDefinitionById,approved)
  entries=[...entries.filter(e=>!courseOnly.has(e.definition?.id)),...reviewed]
 }
 // Exact locale only. No fallback and no managed clinical/safety forms in a business programme.
 return buildV16CourseBattery(course,{assignedRevision:course.number,locale,owner:actor.id,entriesByLocale:{[locale]:entries},publishedRows,canonicalGate:(placement,pin,entry)=>pin.locale===locale&&placement.method.sourceReview!=='held'&&entry.managedSafety!==true&&entry.selectable===true&&entry.free===true&&entry.rightsStatus==='cleared'})
}
async function readEvidence(db,state){
 const ids=[...new Set(Object.values(state.links).flatMap(l=>[l.currentRunId,l.completedRunId]).filter(Boolean))]
 const runs=ids.length?(await db.query('select id,account_id,assessment_version_id,status from app.assessment_runs where account_id=$1 and id=any($2::uuid[])',[state.accountId,ids])).rows:[]
 const rows=ids.length?(await db.query("select r.id,r.run_id,r.account_id,r.source_version_id,r.scoring_version,r.result_version,r.dimensions,r.measurement_at,r.provenance,q.status as run_status from app.assessment_results r join app.assessment_runs q on q.id=r.run_id and q.account_id=r.account_id and q.assessment_version_id=r.source_version_id where r.account_id=$1 and q.status='completed' and r.run_id=any($2::uuid[]) order by r.measurement_at desc,r.id desc",[state.accountId,ids])).rows:[]
 const results=rows.filter(r=>r.provenance?.definitionId===r.source_version_id&&r.provenance?.scoringVersion===r.scoring_version&&r.provenance?.resultVersion===r.result_version).map(r=>({...r.provenance,id:r.id,runId:r.run_id,accountId:r.account_id,sourceVersionId:r.source_version_id,runStatus:r.run_status,measurementAt:r.measurement_at instanceof Date?r.measurement_at.toISOString():r.measurement_at,dimensions:r.dimensions}))
 return {results,progress:projectDiscoveryProgress(state,runs,results,r=>{try{validateResult(r);return true}catch{return false}})}
}
async function progress(db,state){return (await readEvidence(db,state)).progress}
export function createDiscoveryCourseRepository(config,courseId,locale,{transact=transaction,environment=process.env,appRepository=createAppRepository}={}){
 const catalog=discoveryCourseCatalog(courseId)
 if(!catalog||!['en','ru','es'].includes(locale))throw new AppError('NOT_FOUND',404)
 function authority(){if(!discoveryCourseReleased(catalog,environment))unavailable()}
 function verifyLocale(stored){if(stored.state&&stored.state.locale!==locale)throw new AppError('DISCOVERY_ASSIGNED_LOCALE_MISMATCH',409)}
 function verifyRevision(input,revision){if(input.release!==catalog.release||input.expectedRevision!==revision.number)throw new AppError('DISCOVERY_STALE_REVISION',409)}
 const view=async(db,actor,stored)=>{
  verifyLocale(stored)
  const revision=stored.state?discoveryAssignedRevision(stored.state):await readPublishedDiscoveryRevision(db,catalog)
  const outline=discoveryCourseOutline(courseId,locale,revision)
  const battery=await readDiscoveryBattery(db,actor,catalog,locale,environment,revision)
  return {accountId:actor.id,courseId,locale,release:catalog.release,revision:revision.number,outline,enrolled:Boolean(stored.state),battery,progress:stored.state?await progress(db,stored.state):[]}
 }
 return {
  async read(actor){authority();return transact(config,actor,async db=>{await account(db,actor);return view(db,actor,await loadAssigned(db,config,actor,courseId))})},
  async profile(actor){
   authority()
   return transact(config,actor,async db=>{
    await account(db,actor)
    const stored=await loadAssigned(db,config,actor,courseId)
    verifyLocale(stored)
    if(!stored.state)throw new AppError('DISCOVERY_ASSIGNMENT_REQUIRED',409)
    const revision=discoveryAssignedRevision(stored.state)
    const battery=await readDiscoveryBattery(db,actor,catalog,locale,environment,revision)
    const evidence=await readEvidence(db,stored.state)
    return {accountId:actor.id,...await readDiscoveryCourseProfile(db,stored.state,battery,evidence)}
   })
  },
  async command(actor,input){
   authority()
   if(!input||typeof input!=='object')throw new AppError('INVALID_INPUT',400)
   if(input.action==='enroll'){
    onlyKeys(input,['action','consent','acceptUnavailable','expectedRevision','release'])
    if(input.consent!==true||input.acceptUnavailable!==true)throw new AppError('COURSE_CONSENT_REQUIRED',400)
    return transact(config,actor,async db=>{
     const row=await account(db,actor,true),stored=await loadAssigned(db,config,actor,courseId,true)
     verifyLocale(stored)
     if(stored.state){verifyRevision(input,discoveryAssignedRevision(stored.state));return view(db,actor,stored)}
     await lockDiscoveryRevision(db,catalog)
     const revision=await readPublishedDiscoveryRevision(db,catalog)
     verifyRevision(input,revision)
     return view(db,actor,await saveAssigned(db,config,actor,row,stored,createDiscoveryAssignment(actor.id,courseId,locale,revision)))
    })
   }
   if(input.action==='complete-activity'){
    onlyKeys(input,['action','release','expectedRevision','lessonId','placementId','confirmed'])
    if(input.confirmed!==true)throw new AppError('DISCOVERY_ACTIVITY_CONFIRM_REQUIRED',400)
    return transact(config,actor,async db=>{
     const row=await account(db,actor,true),stored=await loadAssigned(db,config,actor,courseId,true)
     verifyLocale(stored)
     if(!stored.state)throw new AppError('DISCOVERY_ASSIGNMENT_REQUIRED',409)
     const revision=discoveryAssignedRevision(stored.state)
     verifyRevision(input,revision)
     const lesson=compileDiscoveryCourse(courseId,revision).modules.flatMap(m=>m.lessons).find(l=>l.id===input.lessonId)
     if(!lesson?.activities.some(p=>p.id===input.placementId&&p.method.kind!=='assessment'))throw new AppError('DISCOVERY_ACTIVITY_INVALID',409)
     const next=completeDiscoveryActivity(stored.state,input.placementId)
     return view(db,actor,next===stored.state?stored:await saveAssigned(db,config,actor,row,stored,next))
    })
   }
   onlyKeys(input,['action','release','expectedRevision','lessonId','placementId','definitionId','operationId','consent'])
   if(input.action!=='launch'||input.consent!==true)throw new AppError('DISCOVERY_LAUNCH_CONSENT_REQUIRED',400)
   requireUUID(input.operationId);requireUUID(input.definitionId)
   return transact(config,actor,async db=>{
    const row=await account(db,actor,true),stored=await loadAssigned(db,config,actor,courseId,true)
    verifyLocale(stored)
    if(!stored.state)throw new AppError('DISCOVERY_ASSIGNMENT_REQUIRED',409)
    const revision=discoveryAssignedRevision(stored.state)
    verifyRevision(input,revision)
    let target
    try{target=resolveV16BatteryTarget(await readDiscoveryBattery(db,actor,catalog,locale,environment,revision),{assignedRevision:revision.number,catalogRelease:catalog.release,lessonId:input.lessonId,placementId:input.placementId,definitionId:input.definitionId})}catch{throw new AppError('DISCOVERY_TEST_UNAVAILABLE',409)}
    if(target.instrumentLocale!==locale)throw new AppError('DISCOVERY_TEST_UNAVAILABLE',409)
    const before=(await progress(db,stored.state)).find(p=>p.placementId===target.placementId)
    // Exact server admission and same owner-locked transaction, just as the V16 course.
    const repo=appRepository(config,{v16CourseLaunch:true,transaction:async(_config,innerActor,fn)=>{
     if(innerActor.id!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
     return fn(db)
    }})
    const run=await repo.startRun(actor,{definitionKey:target.definitionKey,definitionVersion:target.definitionVersion,instrumentLocale:locale,operationId:input.operationId})
    if(run?.accountId!==actor.id||run.definitionId!==target.definitionId||run.instrumentLocale!==locale||run.contentHash!==target.contentHash||!['draft','in_progress','completed'].includes(run.status))throw new AppError('DISCOVERY_RUN_UNVERIFIED',409)
    const old=stored.state.links[target.placementId]
    const next=old&&old.currentRunId!==run.id&&run.status==='completed'?stored.state:linkDiscoveryRun(stored.state,target.placementId,run.id,before?.linkedResult?.runId||null)
    if(next!==stored.state)await saveAssigned(db,config,actor,row,stored,next)
    return {accountId:actor.id,courseId,locale,release:catalog.release,revision:revision.number,placementId:target.placementId,runId:run.id,definitionId:run.definitionId,completed:run.status==='completed'}
   })
  }
 }
}
