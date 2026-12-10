import 'server-only'
import {AppError,onlyKeys,requireUUID} from '../assessments/contracts.js'
import {validateResult} from '../profile/history.js'
import {buildAssessmentResultReport} from '../assessments/result-report.js'
import {buildV16Passports} from './personality-v16-passports.mjs'
import {buildV16Star} from './personality-v16-star.mjs'
import {transaction} from './database.js'
import {seal,openSealed} from './crypto.js'
import {journalWrite,localJournalDay} from './daybook-journal-contract.mjs'
import {createAppRepository} from './repository.js'
import {v16AssignmentId} from './personality-v16-assignment-id.js'
import {compileV16RussianCourse} from './personality-v16-russian-release.mjs'
import {readPublishedV16Revision} from './personality-v16-revision-store.js'
import {readV16CourseBattery,readV16LaunchTarget} from './personality-v16-battery-server.js'
import {createV16Assignment,readV16AssignmentEntry,v16AssignmentText,V16_ASSIGNMENT_TAG,linkV16Run,v16ApprovedIds,v16CanonicalGate,projectV16Progress,v16EnrollmentReadiness} from './personality-v16-course-state.mjs'

const iso=x=>x instanceof Date?x.toISOString():x
const unavailable=()=>{throw new AppError('V16_NOT_RELEASED',503)}
const context=(actor,id)=>({accountId:actor.id,recordId:id,field:'daybook.entry'})
export function v16RussianReleased(env=process.env){return env.HH_SELF_DISCOVERY_V16_RU_RELEASED==='true'}
async function account(db,actor,write=false){
 const row=(await db.query("select id,timezone,status,onboarding_state from app.accounts where id=$1 "+(write?'for update':'for share'),[actor.id])).rows[0]
 if(row?.status!=='active'||row?.onboarding_state!=='active')throw new AppError('CONSENT_REQUIRED',403)
 return row
}
async function assigned(db,config,actor,write=false){
 const id=v16AssignmentId(actor.id)
 const row=(await db.query("select id,revision,payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2 "+(write?'for update':''),[actor.id,id])).rows[0]
 if(!row)return {id,row:null,state:null}
 try{
  return {id,row,state:readV16AssignmentEntry(openSealed(row.payload_ciphertext,context(actor,id),config),actor.id)}
 }catch{throw new AppError('V16_ASSIGNMENT_UNVERIFIED',409)}
}
async function saveAssigned(db,config,actor,accountRow,stored,state){
 const id=stored.id
 const validated=journalWrite({id,operationId:id,revision:stored.row?.revision||0,text:v16AssignmentText(state),tags:[V16_ASSIGNMENT_TAG],kind:'note',locale:'ru',timezone:accountRow.timezone,localDay:localJournalDay(new Date().toISOString(),accountRow.timezone),goalId:null})
 const payload={text:validated.text,tags:validated.tags,kind:validated.kind,locale:validated.locale,timezone:validated.timezone,localDay:validated.localDay,goalId:validated.goalId}
 const ciphertext=seal(payload,context(actor,id),config)
 const result=stored.row
  ?await db.query('update app_private.daybook_entries set payload_ciphertext=$3,revision=revision+1,updated_at=now() where account_id=$1 and id=$2 and revision=$4 returning id',[actor.id,id,ciphertext,stored.row.revision])
  :await db.query('insert into app_private.daybook_entries(id,account_id,payload_ciphertext,revision) values($1,$2,$3,1) on conflict do nothing returning id',[id,actor.id,ciphertext])
 if(result.rows[0]?.id!==id)throw new AppError('V16_ASSIGNMENT_CONFLICT',409)
 const confirmed=await assigned(db,config,actor,true)
 if(v16AssignmentText(confirmed.state)!==v16AssignmentText(state))throw new AppError('V16_ASSIGNMENT_UNVERIFIED',409)
 return confirmed
}
async function progress(db,state,passportBattery=null){
 const owner=state.accountId,course=compileV16RussianCourse(state)
 const pins=course.active.flatMap(p=>p.method.pins.map(pin=>pin.id))
 const linkedIds=[...new Set(Object.values(state.links).flatMap(link=>[link.currentRunId,link.completedRunId]).filter(Boolean))]
 const runs=linkedIds.length?(await db.query('select id,account_id,assessment_version_id,status from app.assessment_runs where account_id=$1 and id=any($2::uuid[])',[owner,linkedIds])).rows:[]
 // Keep canonical results in the existing database. Read at most one historical
 // result per edition plus the two exact linked run IDs per configured method.
 const resultFields='r.id,r.run_id,r.account_id,r.source_version_id,r.scoring_version,r.result_version,r.dimensions,r.measurement_at,r.provenance,q.status as run_status'
 const joined=' from app.assessment_results r join app.assessment_runs q on q.id=r.run_id and q.account_id=r.account_id and q.assessment_version_id=r.source_version_id where r.account_id=$1 and q.status=\'completed\''
 const recent=pins.length?(await db.query('select distinct on (r.source_version_id) '+resultFields+joined+' and r.source_version_id=any($2::uuid[]) order by r.source_version_id,r.measurement_at desc,r.id desc',[owner,pins])).rows:[]
 const linked=linkedIds.length?(await db.query('select '+resultFields+joined+' and r.run_id=any($2::uuid[]) order by r.measurement_at desc,r.id desc',[owner,linkedIds])).rows:[]
 const results=[...new Map([...linked,...recent].map(row=>[row.id,row])).values()].filter(r=>r.provenance?.definitionId===r.source_version_id&&r.provenance?.scoringVersion===r.scoring_version&&r.provenance?.resultVersion===r.result_version).map(r=>({...r.provenance,id:r.id,runId:r.run_id,accountId:r.account_id,sourceVersionId:r.source_version_id,runStatus:r.run_status,measurementAt:iso(r.measurement_at),dimensions:r.dimensions}))
 const verify=r=>{try{validateResult(r);return true}catch{return false}}
 const projected=projectV16Progress(state,runs,results,verify)
 if(!passportBattery)return projected
 const report=buildV16Passports(course,passportBattery,projected,results,{owner,verify,report:buildAssessmentResultReport})
 return {...report,star:buildV16Star(course,report.passports)}
}
export function createV16CourseRepository(config,{transact=transaction,environment=process.env,appRepository=createAppRepository}={}){
 function authority(){
  if(!v16RussianReleased(environment))unavailable()
  let approvedRussianDefinitionIds
  try{approvedRussianDefinitionIds=v16ApprovedIds(environment.HH_SELF_DISCOVERY_V16_RU_APPROVED_DEFINITIONS||'')}catch{unavailable()}
  return {locale:'ru',canonicalGate:v16CanonicalGate,approvedRussianDefinitionIds}
 }
 const view=async(db,actor,stored,auth)=>{
  const state=stored.state||createV16Assignment(actor.id,await readPublishedV16Revision(db))
  const battery=await readV16CourseBattery(db,actor,state,auth)
  const {links,...assignment}=state
  return {enrolled:Boolean(stored.state),assignment,battery,enrollmentReadiness:v16EnrollmentReadiness(battery),progress:stored.state?await progress(db,state):[]}
 }
 return {
  async read(actor){
   const auth=authority()
   return transact(config,actor,async db=>{await account(db,actor);return view(db,actor,await assigned(db,config,actor),auth)})
  },
  async readPassports(actor){
   const auth=authority()
   return transact(config,actor,async db=>{
    await account(db,actor)
    const stored=await assigned(db,config,actor)
    if(!stored.state)return {accountId:actor.id,enrolled:false,passports:[]}
    const battery=await readV16CourseBattery(db,actor,stored.state,auth)
    return {accountId:actor.id,enrolled:true,...await progress(db,stored.state,battery)}
   })
  },
  async command(actor,input){
   const auth=authority()
   if(input?.action==='enroll'){
    onlyKeys(input,['action','consent','acceptUnavailable','expectedRevision'])
    if(input.consent!==true)throw new AppError('COURSE_CONSENT_REQUIRED',400)
    return transact(config,actor,async db=>{
     const row=await account(db,actor,true),stored=await assigned(db,config,actor,true)
     if(stored.state)return view(db,actor,stored,auth)
     const revision=await readPublishedV16Revision(db)
     if(input.expectedRevision!==revision.number)throw new AppError('V16_STALE_REVISION',409)
     const state=createV16Assignment(actor.id,revision)
     const battery=await readV16CourseBattery(db,actor,state,auth)
     // All reviewed methods must be published. A learner can explicitly choose the
     // available part while rights-held methods remain visible and unmeasured.
     const readiness=v16EnrollmentReadiness(battery)
     if(!readiness.ready||readiness.held>0&&input.acceptUnavailable!==true)unavailable()
     return view(db,actor,await saveAssigned(db,config,actor,row,stored,state),auth)
    })
   }
   onlyKeys(input,['action','assignedRevision','catalogRelease','lessonId','placementId','definitionId','operationId','consent'])
   if(input.action!=='launch'||input.consent!==true)throw new AppError('V16_LAUNCH_CONSENT_REQUIRED',400)
   requireUUID(input.operationId);requireUUID(input.definitionId)
   return transact(config,actor,async db=>{
    const row=await account(db,actor,true),stored=await assigned(db,config,actor,true)
    if(!stored.state)throw new AppError('V16_ASSIGNMENT_REQUIRED',409)
    let target
    try{target=await readV16LaunchTarget(db,actor,stored.state,input,auth)}catch{throw new AppError('V16_TEST_UNAVAILABLE',409)}
    const before=(await progress(db,stored.state)).find(p=>p.placementId===target.placementId)
    // Same authenticated transaction and account lock: canonical run creation
    // and encrypted link readback either both commit or both roll back.
    const repo=appRepository(config,{v16CourseLaunch:true,transaction:async(_config,innerActor,fn)=>{
     if(innerActor.id!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
     return fn(db)
    }})
    const run=await repo.startRun(actor,{definitionKey:target.definitionKey,definitionVersion:target.definitionVersion,instrumentLocale:'ru',operationId:input.operationId})
    if(run?.accountId!==actor.id||run.definitionId!==target.definitionId||run.instrumentLocale!=='ru'||run.contentHash!==target.contentHash||!['draft','in_progress','completed'].includes(run.status))throw new AppError('V16_RUN_UNVERIFIED',409)
    // A replay of a completed earlier operation must not roll a newer retake link backwards.
    const old=stored.state.links[target.placementId]
    const next=old&&old.currentRunId!==run.id&&run.status==='completed'?stored.state:linkV16Run(stored.state,target.placementId,run.id,before?.linkedResult?.runId||null)
    if(next!==stored.state)await saveAssigned(db,config,actor,row,stored,next)
    return {runId:run.id,definitionId:run.definitionId,completed:run.status==='completed',revision:target.revision,catalogRelease:target.catalogRelease}
   })
  }
 }
}
