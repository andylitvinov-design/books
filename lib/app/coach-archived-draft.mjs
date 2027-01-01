// The reviewed record and the final acknowledged draft share one immutable
// owner row and deletion lifecycle. Ordinary archive readers open only the
// reviewed ciphertext. Only the exact owner page opens this second seal.
import {openSealed,seal} from './crypto.js'
import {AppError,canonicalJSON} from '../assessments/contracts.js'

const unavailable=()=>{throw new AppError('MY_COACH_PROTOCOL_UNAVAILABLE',503)}
const context=(actor,id)=>({accountId:actor.id,recordId:id.toLowerCase(),field:'my_coach.archived_draft'})
export function archiveDraftSnapshot(draft){
 if(!draft)return null
 // No private gate state, memory grants, resume decisions or operation receipts.
 const {id,revision,updatedAt,courseSessionId,protocol}=draft
 return {id,revision,updatedAt,courseSessionId,protocol}
}
export function bindArchivedDraft(ciphertext,reviewed,snapshot,actor,config){
 if(!snapshot)return ciphertext
 const record=JSON.parse(ciphertext)
 const {protocol,...header}=snapshot
 if(protocol.id!==reviewed.id||protocol.provenance!=='client_autosaved_unreviewed_draft'||
  protocol.personaId!==reviewed.personaId||protocol.turns.length>reviewed.turns.length)unavailable()
 // Promotion checks the literal prefix under lock. Store the original quality
 // flags and boundary, referencing identical immutable text only once.
 const turns=protocol.turns.map(({content,...meta},i)=>{
  if(content!==reviewed.turns[i].content||meta.role!==reviewed.turns[i].role)unavailable()
  return meta
 })
 const sourceDraft=seal({...header,reviewedTag:record.tag,protocol:{...protocol,turns}},context(actor,reviewed.id),config)
 return JSON.stringify({...record,sourceDraft})
}
export function readArchivedDraft(ciphertext,reviewed,actor,config){
 const record=JSON.parse(ciphertext)
 if(!Object.hasOwn(record,'sourceDraft'))return null // legacy or manual-only
 const value=openSealed(record.sourceDraft,context(actor,reviewed.id),config)
 if(!value||value.reviewedTag!==record.tag||value.id!==reviewed.id.toLowerCase()||
  value.protocol?.id!==reviewed.id||value.protocol.provenance!=='client_autosaved_unreviewed_draft'||
  value.protocol.personaId!==reviewed.personaId||!Number.isSafeInteger(value.revision)||value.revision<1||
  !Array.isArray(value.protocol.turns)||value.protocol.turns.length>reviewed.turns.length)unavailable()
 const turns=value.protocol.turns.map((meta,i)=>{
  if(meta.role!==reviewed.turns[i].role)unavailable()
  return {...meta,content:reviewed.turns[i].content}
 })
 return archiveDraftSnapshot({...value,protocol:{...value.protocol,turns}})
}
export function verifyArchivedDraft(ciphertext,reviewed,snapshot,actor,config){
 if(!ciphertext||canonicalJSON(readArchivedDraft(ciphertext,reviewed,actor,config))!==canonicalJSON(snapshot))unavailable()
}
