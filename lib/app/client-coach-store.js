import 'server-only'
import {transaction} from './database.js'
import {seal,openSealed} from './crypto.js'
import {cleanClientCoachPhoto} from './client-coach-photo.js'
import {AppError} from '../assessments/contracts.js'
import {readClientCoachInTransaction,saveClientCoachInTransaction,listClientCoachesInTransaction,discardClientCoachInTransaction} from './client-coach-store-core.mjs'

const codec=config=>({
 cleanPhoto:cleanClientCoachPhoto,
 seal:(value,context)=>seal(value,context,config),
 open:(value,context)=>openSealed(value,context,config),
})
async function requireAvailable(db){
 // A missing migration or unapproved activation must never fall back into
 // the public coach studio, catalogue or a different person's record.
 if(process.env.HH_CLIENT_COACH_DRAFTS_ENABLED!=='true'||
  !(await db.query("select to_regclass('app_private.client_coach_drafts') as name")).rows[0]?.name)
  throw new AppError('CLIENT_COACH_UNAVAILABLE',503)
}
export async function readClientCoach(config,actor,id){
 return transaction(config,actor,async db=>{
  await requireAvailable(db)
  return readClientCoachInTransaction(db,actor,codec(config),id)
 })
}
export async function saveClientCoach(config,actor,input){
 return transaction(config,actor,async db=>{
  await requireAvailable(db)
  return saveClientCoachInTransaction(db,actor,codec(config),input)
 })
}
export async function listClientCoaches(config,actor){
 return transaction(config,actor,async db=>{
  await requireAvailable(db)
  return listClientCoachesInTransaction(db,actor,codec(config))
 })
}
export async function discardClientCoach(config,actor,id,revision){
 return transaction(config,actor,async db=>{
  // Existing content can be removed even if authoring is temporarily disabled.
  if(!(await db.query("select to_regclass('app_private.client_coach_drafts') as name")).rows[0]?.name)
   throw new AppError('CLIENT_COACH_UNAVAILABLE',503)
  return discardClientCoachInTransaction(db,actor,id,revision)
 })
}
