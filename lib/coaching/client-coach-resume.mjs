import {normalizeClientCoachDraft} from './client-coach-draft.mjs'
import {canonicalJSON} from '../assessments/contracts.js'
// In-memory only. A temporary hide is not consent to write or discard.
export function captureClientCoachEdit(previous,owner,editor,pendingSave){
 if(!owner)return previous??null
 if(!editor?.draft)return null
 return {owner,draft:editor.draft,dirty:editor.dirty===true,voiceLocale:editor.voiceLocale,group:editor.group,
  pendingSave:pendingSave??null}
}
export function sameOwnerClientCoachEdit(suspended,verifiedOwner){
 return suspended&&verifiedOwner&&suspended.owner===verifiedOwner?suspended:null
}
// A lost HTTP response is not success. Exact stored normalized content and
// next revision may prove it; a re-encoded photo or another edit is uncertain.
export function confirmedClientCoachSave(requested,stored){
 try{
  if(!requested||!stored||stored.kind!=='client_coach_v1'||stored.visibility!=='private')return false
  return canonicalJSON({...normalizeClientCoachDraft(requested),revision:requested.revision+1})===canonicalJSON(stored)
 }catch{return false}
}
export function reconcileClientCoachSave(held,stored,{direct=false}={}){
 if(!held?.pendingSave||!held.draft||held.draft.id!==held.pendingSave.id||
  held.draft.revision!==held.pendingSave.revision||!(direct?confirmedClientCoachDirectSave:confirmedClientCoachSave)(held.pendingSave,stored))return null
 const {kind,visibility,...saved}=stored
 let hasLaterEdits=true
 try{hasLaterEdits=canonicalJSON(normalizeClientCoachDraft(held.draft))!==canonicalJSON(normalizeClientCoachDraft(held.pendingSave))}catch{}
 return {...held,draft:hasLaterEdits?{...held.draft,revision:stored.revision}:saved,dirty:hasLaterEdits,pendingSave:null}
}

// The direct response is returned only after the owner-scoped store verifies
// its write. New photo input may legitimately be sanitized on the server;
// everything else must match the submitted canonical draft. The stricter
// lost-response readback above deliberately does not allow a changed photo.
export function confirmedClientCoachDirectSave(requested,stored){
 try{
  if(!requested||!stored||stored.kind!=='client_coach_v1'||stored.visibility!=='private')return false
  const {kind,visibility,...input}=stored
  const normalized=normalizeClientCoachDraft(input)
  if(canonicalJSON(normalized)!==canonicalJSON(stored))return false
  const expected={...normalizeClientCoachDraft(requested),revision:requested.revision+1}
  if(expected.photoJpeg&&typeof stored.photoJpeg==='string')expected.photoJpeg=stored.photoJpeg
  return canonicalJSON(expected)===canonicalJSON(stored)
 }catch{return false}
}
