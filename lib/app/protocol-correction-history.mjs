// Server-owned version history for the existing encrypted protocol correction
// journal note. Client writes never supply a history field. The original
// session record and its separate correction retain distinct identities.
import {AppError,requireUUID} from '../assessments/contracts.js'
const MAX_REVISIONS=128,MAX_TEXT=512000
const invalid=()=>{throw new AppError('PROTOCOL_CORRECTION_SCOPE_INVALID',409)}
const historyInvalid=()=>{throw new AppError('PRIVATE_DATA_UNAVAILABLE',503)}
export function correctionScope(entry){
 const tags=Array.isArray(entry?.tags)?entry.tags.filter(t=>typeof t==='string'&&t.startsWith('pc:')):[]
 if(!tags.length)return null
 if(tags.length!==1||entry.kind!=='note'||entry.goalId!==null||entry.material!==undefined)invalid()
 let id
 try{id=requireUUID(tags[0].slice(3))}catch{invalid()}
 if(tags[0]!=='pc:'+id.toLowerCase())invalid()
 return tags[0]
}
export function readCorrectionHistory(entry,stored){
 if(!correctionScope(entry)){if(stored!==undefined)historyInvalid();return undefined}
 if(stored===undefined)return []
 if(!Array.isArray(stored)||stored.length>MAX_REVISIONS)historyInvalid()
 let previous=null,size=0
 const rows=stored.map(row=>{
  if(!row||typeof row!=='object'||Object.keys(row).sort().join(',')!=='revision,text,updatedAt'||!Number.isSafeInteger(row.revision)||row.revision<1||row.revision>=entry.revision||previous!==null&&row.revision!==previous+1||typeof row.text!=='string'||!row.text||[...row.text].length>20000||typeof row.updatedAt!=='string'||!Number.isFinite(Date.parse(row.updatedAt)))historyInvalid()
  previous=row.revision;size+=row.text.length
  return {revision:row.revision,text:row.text,updatedAt:new Date(row.updatedAt).toISOString()}
 })
 if(rows.length&&previous!==entry.revision-1||size>MAX_TEXT)historyInvalid()
 return rows
}
export function nextCorrectionHistory(existing,input){
 const next=correctionScope(input),prior=existing?correctionScope(existing.entry):null
 if(existing&&(prior!==next||next&&(existing.entry.locale!==input.locale||existing.entry.timezone!==input.timezone||existing.entry.localDay!==input.localDay)))invalid()
 if(!next)return undefined
 if(!existing)return []
 if(existing.entry.revision!==input.revision)throw new AppError('JOURNAL_REVISION_CONFLICT',409)
 const rows=readCorrectionHistory(existing.entry,existing.correctionHistory)
 const time=new Date(existing.updatedAt)
 if(!Number.isFinite(time.getTime()))historyInvalid()
 const updated=[...rows,{revision:existing.entry.revision,text:existing.entry.text,updatedAt:time.toISOString()}]
 if(updated.length>MAX_REVISIONS||updated.reduce((sum,row)=>sum+row.text.length,0)>MAX_TEXT)throw new AppError('PROTOCOL_CORRECTION_HISTORY_LIMIT',409)
 return updated
}
