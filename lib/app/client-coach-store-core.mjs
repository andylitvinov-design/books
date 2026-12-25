import {AppError,canonicalJSON} from '../assessments/contracts.js'
import {COACH_STUDIO_ID} from '../coaching/coach-studio-draft.mjs'
import {normalizeClientCoachDraft,validClientCoachPhoto} from '../coaching/client-coach-draft.mjs'

const conflict=()=>new AppError('CLIENT_COACH_CONFLICT',409)
const unavailable=()=>new AppError('CLIENT_COACH_UNAVAILABLE',503)
const identity=id=>typeof id==='string'&&COACH_STUDIO_ID.test(id)
const ownerRequired=actor=>{
 if(typeof actor?.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(actor.id))throw new AppError('SIGN_IN_REQUIRED',401)
}
const exact=(a,b)=>canonicalJSON(a)===canonicalJSON(b)
const ctx=(actor,id)=>({accountId:actor.id,recordId:id,field:'client.coach.draft'})
const decode=(row,actor,crypto)=>{
 if(!row||row.state!=='active')return null
 if(row.account_id!==actor.id||!identity(row.coach_id))throw unavailable()
 const content=crypto.open(row.payload_ciphertext,ctx(actor,row.coach_id))
 if(!content||content.kind!=='client_coach_v1'||content.visibility!=='private')throw unavailable()
 const {kind,visibility,...input}=content
 let checked
 try{checked=normalizeClientCoachDraft(input)}catch{throw unavailable()}
 if(checked.id!==row.coach_id||checked.revision!==row.revision||!exact(checked,content))throw unavailable()
 return {id:row.coach_id,revision:row.revision,ownerId:actor.id,content:checked}
}
const ownerLock=(db,actor)=>db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[actor.id+':client-coach-owner'])
const select='select account_id,coach_id,revision,state,payload_ciphertext from app_private.client_coach_drafts where account_id=$1 and coach_id=$2'
async function locked(db,actor,id){
 // Serialize absent records too, and never use an unscoped identifier.
 await db.query('select pg_advisory_xact_lock(hashtextextended($1,0))',[actor.id+':client-coach:'+id])
 return (await db.query(select+' for update',[actor.id,id])).rows[0]||null
}
export async function readClientCoachInTransaction(db,actor,crypto,id){
 ownerRequired(actor)
 if(!identity(id))throw new AppError('CLIENT_COACH_DRAFT_INVALID',400)
 return decode((await db.query(select,[actor.id,id])).rows[0],actor,crypto)
}
// The caller MUST supply the existing authenticated owner transaction.
// No provider tokens, catalogue or launch admission are modified here.
export async function saveClientCoachInTransaction(db,actor,crypto,input){
 ownerRequired(actor)
 let requested,next
 try{
  requested=normalizeClientCoachDraft(input)
  next={...requested,revision:requested.revision+1}
  if(next.revision>=2147483647)throw Error('revision exhausted')
 }catch{throw new AppError('CLIENT_COACH_DRAFT_INVALID',400)}
 const id=requested.id
 await ownerLock(db,actor)
 const row=await locked(db,actor,id)
 const stored=decode(row,actor,crypto)
 if(next.photoJpeg&&next.photoJpeg!==stored?.content.photoJpeg){
  if(typeof crypto.cleanPhoto!=='function')throw unavailable()
  next.photoJpeg=await crypto.cleanPhoto(next.photoJpeg)
  if(!next.photoJpeg||!validClientCoachPhoto(next.photoJpeg))throw unavailable()
 }
 if(row){
  if(!stored)throw conflict() // never resurrect a tombstone
  // Exact lost-response replay does not bump revision or rewrite ciphertext.
  if(row.revision===next.revision&&exact(stored.content,next))return stored
  if(row.revision!==requested.revision)throw conflict()
 }else{
  if(requested.revision!==0)throw conflict()
  const count=(await db.query("select count(*)::integer as total from app_private.client_coach_drafts where account_id=$1 and state='active'",[actor.id])).rows[0]?.total
  if(!Number.isSafeInteger(count)||count<0)throw unavailable()
  if(count>=20)throw new AppError('CLIENT_COACH_LIMIT',409)
 }
 const ciphertext=crypto.seal(next,ctx(actor,id))
 if(typeof ciphertext!=='string'||ciphertext.length>50000)throw unavailable()
 const result=row
  ?await db.query("update app_private.client_coach_drafts set revision=$3,payload_ciphertext=$4,updated_at=now() where account_id=$1 and coach_id=$2 and revision=$5 and state='active' returning coach_id",[actor.id,id,next.revision,ciphertext,requested.revision])
  :await db.query("insert into app_private.client_coach_drafts(account_id,coach_id,revision,state,payload_ciphertext) values($1,$2,$3,'active',$4) on conflict(account_id,coach_id) do nothing returning coach_id",[actor.id,id,next.revision,ciphertext])
 if(result.rows.length!==1)throw conflict()
 const readback=decode((await db.query(select+' for update',[actor.id,id])).rows[0],actor,crypto)
 if(!readback||!exact(readback.content,next))throw unavailable()
 return readback
}

export async function listClientCoachesInTransaction(db,actor,crypto){
 ownerRequired(actor)
 const {rows}=await db.query("select account_id,coach_id,revision,state,payload_ciphertext from app_private.client_coach_drafts where account_id=$1 and state='active' order by updated_at desc,coach_id limit 21",[actor.id])
 if(rows.length>20)throw unavailable()
 return rows.map(row=>{
  const item=decode(row,actor,crypto)
  if(!item)throw unavailable()
  return {id:item.id,revision:item.revision,name:item.content.name,locales:Object.keys(item.content.voices)}
 })
}
export async function discardClientCoachInTransaction(db,actor,id,revision){
 ownerRequired(actor)
 if(!identity(id)||!Number.isSafeInteger(revision)||revision<1||revision>=2147483646)throw new AppError('CLIENT_COACH_DRAFT_INVALID',400)
 await ownerLock(db,actor)
 const row=await locked(db,actor,id)
 if(!row||row.account_id!==actor.id||row.coach_id!==id)throw conflict()
 const next=revision+1
 if(row.state==='discarded'&&row.revision===next&&row.payload_ciphertext===null)return {id,revision:next,discarded:true}
 if(row.state!=='active'||row.revision!==revision)throw conflict()
 const result=await db.query("update app_private.client_coach_drafts set state='discarded',revision=$3,payload_ciphertext=null,updated_at=now() where account_id=$1 and coach_id=$2 and revision=$4 and state='active' returning coach_id",[actor.id,id,next,revision])
 if(result.rows.length!==1)throw conflict()
 const saved=(await db.query(select+' for update',[actor.id,id])).rows[0]
 if(!saved||saved.account_id!==actor.id||saved.coach_id!==id||saved.state!=='discarded'||saved.revision!==next||saved.payload_ciphertext!==null)throw unavailable()
 return {id,revision:next,discarded:true}
}
