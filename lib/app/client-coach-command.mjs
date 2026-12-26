import {AppError} from '../assessments/contracts.js'
import {COACH_STUDIO_ID} from '../coaching/coach-studio-draft.mjs'
import {clientCoachPreviewCandidate,CLIENT_COACH_LOCALES,normalizeClientCoachDraft} from '../coaching/client-coach-draft.mjs'
const invalid=()=>new AppError('CLIENT_COACH_DRAFT_INVALID',400)
const fields=(body,keys)=>body&&Object.getPrototypeOf(body)===Object.prototype&&Object.keys(body).length===keys.length&&keys.every(k=>Object.hasOwn(body,k))
const id=v=>typeof v==='string'&&COACH_STUDIO_ID.test(v)
const revision=v=>Number.isSafeInteger(v)&&v>=1&&v<2147483646
export function clientCoachCommand(body){
 if(fields(body,['action','draft'])&&body.action==='save'){
  try{normalizeClientCoachDraft(body.draft)}catch{throw invalid()}
  return {action:'save',draft:body.draft}
 }
 if(fields(body,['action','id'])&&body.action==='read'&&id(body.id))return {action:'read',id:body.id}
 if(fields(body,['action','id','revision','confirmed'])&&body.action==='discard'&&id(body.id)&&revision(body.revision)&&body.confirmed===true)
  return {action:'discard',id:body.id,revision:body.revision}
 if(fields(body,['action','id','revision','locale'])&&body.action==='preview'&&id(body.id)&&revision(body.revision)&&CLIENT_COACH_LOCALES.includes(body.locale))
  return {action:'preview',id:body.id,revision:body.revision,locale:body.locale}
 throw invalid()
}
// The authenticated actor is supplied by the server, never the request body.
export async function clientCoachResponse(actor,command,store){
 if(!actor?.id)throw new AppError('SIGN_IN_REQUIRED',401)
 if(!command)return {coaches:await store.list()}
 if(command.action==='discard')return {receipt:await store.discard(command.id,command.revision)}
 const row=command.action==='save'?await store.save(command.draft):await store.read(command.id)
 if(!row||row.ownerId!==actor.id||row.id!==(command.action==='save'?command.draft.id:command.id))
  throw new AppError('CLIENT_COACH_NOT_FOUND',404)
 if(command.action==='preview'){
  const preview=clientCoachPreviewCandidate(row,{owner:actor.id,revision:command.revision,locale:command.locale})
  if(!preview)throw new AppError('CLIENT_COACH_PREVIEW_UNAVAILABLE',409)
  // Preview metadata is explicitly not a provider permit or played audio.
  return {preview}
 }
 return {coach:row.content}
}
