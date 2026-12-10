import 'server-only'
import {randomUUID} from 'node:crypto'
import {transaction} from './database.js'
import {seal,openSealed,operationHash} from './crypto.js'
import {AppError} from '../assessments/contracts.js'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {collectCoachCompanion} from './coach-companion-server.js'
import {companionEditorialEventText} from './coach-companion.mjs'
import {createInboxState,validInboxState,eligibleCourseEvent,applyInboxSnapshot,dismissInboxMessage,inboxProjection} from './coach-companion-inbox.mjs'

// Independent delivery ledger. Do not increment a live coaching protocol revision.
const TABLE='app_private.coach_companion_inboxes'
const context=actor=>({accountId:actor.id,recordId:actor.id,field:'coach.companion.inbox'})
const enabled=()=>process.env.HH_COACH_COMPANION_INBOX_ENABLED==='true'
async function available(db){
 return Boolean((await db.query("select to_regclass('app_private.coach_companion_inboxes') as name")).rows[0]?.name)
}
async function lockAccount(db,actor){
 const r=await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for update",[actor.id])
 if(r.rows.length!==1)throw new AppError('ACCOUNT_REQUIRED',401)
}
async function readRow(db,actor,config,lock=false){
 const row=(await db.query('select payload_ciphertext,revision from '+TABLE+' where account_id=$1'+(lock?' for update':''),[actor.id])).rows[0]
 if(!row)return null
 const state=openSealed(row.payload_ciphertext,context(actor),config)
 if(!validInboxState(state))throw new AppError('COMPANION_INBOX_INVALID',503)
 return {state,revision:row.revision}
}
const project=(state,ready)=>inboxProjection(state,ready)
export async function readCompanionInbox(config,actor){
 return transaction(config,actor,async db=>{
  if(!await available(db))return project(null,false)
  const row=await readRow(db,actor,config)
  return project(row?.state||null,enabled())
 })
}
async function replace(db,config,actor,row,state){
 if(!validInboxState(state))throw new AppError('COMPANION_INBOX_INVALID',503)
 const ciphertext=seal(state,context(actor),config)
 if(ciphertext.length>120000)throw new AppError('COMPANION_INBOX_LIMIT',409)
 const result=row?await db.query('update '+TABLE+' set payload_ciphertext=$2,revision=revision+1,updated_at=now() where account_id=$1 and revision=$3 returning account_id',[actor.id,ciphertext,row.revision]):
  await db.query('insert into '+TABLE+'(account_id,payload_ciphertext,revision) values($1,$2,1) on conflict(account_id) do nothing returning account_id',[actor.id,ciphertext])
 if(result.rows.length!==1)throw new AppError('COMPANION_INBOX_CONFLICT',409)
}
async function sync(config,actor){
 const initial=await transaction(config,actor,async db=>{
  if(!await available(db))return null
  return readRow(db,actor,config)
 })
 if(!initial||!enabled())return project(initial?.state||null,enabled()&&!!initial)
 const {state}=initial
 const data=await collectCoachCompanion(config,actor,{locale:state.locale,coachId:state.coachId})
 const chosen=state.coachId??data.preview.coachId
 const sign=(kind,id)=>operationHash({purpose:'coach-companion-event-v1',accountId:actor.id,kind,id},config)
 const courses=data.courses.filter(eligibleCourseEvent).map(c=>({id:sign('course',c.key),kind:'course',text:companionEditorialEventText(state.locale,'course',null,chosen)}))
 const test=data.latestTest&&typeof data.latestTest.sourceId==='string'?{id:sign('test',data.latestTest.sourceId),kind:'test',at:data.latestTest.at,text:companionEditorialEventText(state.locale,'test',data.latestTest.topic,chosen)}:null
 const snapshot={coachId:chosen,courses,courseCoverageComplete:data.courseCoverageComplete,test}
 // No provider invocation and no open DB transaction during source reads.
 // Re-read consent and lock before any delivery. Revocation/re-enable wins.
 return transaction(config,actor,async db=>{
  if(!await available(db))return project(null,false)
  await lockAccount(db,actor)
  const row=await readRow(db,actor,config,true)
  if(!row||!enabled()||row.state.generation!==state.generation)return project(row?.state||null,enabled())
  const next=applyInboxSnapshot(row.state,snapshot,Date.now(),PUBLIC_COACH_PERSONA_IDS)
  if(JSON.stringify(next)!==JSON.stringify(row.state))await replace(db,config,actor,row,next)
  return project(next,true)
 })
}
export async function changeCompanionInbox(config,actor,command){
 if(command.action==='sync')return sync(config,actor)
 return transaction(config,actor,async db=>{
  if(!await available(db)){
   if(command.action==='disable')return project(null,false)
   throw new AppError('COMPANION_INBOX_UNAVAILABLE',503)
  }
  await lockAccount(db,actor)
  if(command.action==='disable'){
   await db.query('delete from '+TABLE+' where account_id=$1',[actor.id])
   return project(null,enabled())
  }
  const row=await readRow(db,actor,config,true)
  if(command.action==='dismiss'){
   if(!row)return project(null,enabled())
   const next=dismissInboxMessage(row.state,command.id)
   if(next.messages.length!==row.state.messages.length)await replace(db,config,actor,row,next)
   return project(next,enabled())
  }
  if(!enabled())throw new AppError('COMPANION_INBOX_UNAVAILABLE',503)
  if(command.action!=='enable')throw new AppError('INVALID_REQUEST',400)
  // An existing grant is not replaced/reset by a duplicate click or retry.
  if(row)return project(row.state,true)
  const state=createInboxState(command,randomUUID(),Date.now())
  await replace(db,config,actor,null,state)
  return project(state,true)
 })
}
