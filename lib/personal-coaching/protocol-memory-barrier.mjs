// Owner-scoped metadata guard for automatic recall. Original archives remain
// immutable; a correction is not consent to disclose its new contents.
import {createHash} from 'node:crypto'
import {isMyCoachProtocolId,MY_COACH_PROTOCOL_PAGE_SIZE} from './protocol-archive.mjs'
export function memoryCorrectionNoteId(protocolId){
 if(!isMyCoachProtocolId(protocolId))throw Error('MY_COACH_PROTOCOL_INVALID')
 const bytes=createHash('sha256').update('hh:protocol-correction:v1:'+protocolId.toLowerCase(),'utf8').digest().subarray(0,16)
 bytes[6]=(bytes[6]&15)|64
 // The browser uses the RFC 4122 variant (two high bits 10).
 bytes[8]=(bytes[8]&63)|128
 const hex=bytes.toString('hex')
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
}
export async function readProtocolMemoryBarriers(db,actor,protocolIds){
 if(!actor?.id||!Array.isArray(protocolIds)||protocolIds.length>MY_COACH_PROTOCOL_PAGE_SIZE+1||protocolIds.some(id=>!isMyCoachProtocolId(id)))throw Error('MY_COACH_PROTOCOL_INVALID')
 const ids=[...new Set(protocolIds.map(id=>id.toLowerCase()))]
 if(!ids.length)return new Map()
 const unavailable=()=>new Map(ids.map(id=>[id,true]))
 const {rows:[schema]}=await db.query(`select
 to_regclass('app_private.daybook_entries') is not null as notes,
 to_regclass('app_private.daybook_entry_receipts') is not null as receipts,
 to_regclass('app_private.client_ai_memory_protocol_refs') is not null as refs`)
 // Both absent is a legacy installation with no journal corrections.
 // A partial journal schema or malformed metadata must not admit old memory.
 if(!schema||[schema.notes,schema.receipts,schema.refs].some(v=>typeof v!=='boolean')||schema.notes!==schema.receipts)return unavailable()
 const note=schema.notes?'exists(select 1 from app_private.daybook_entries e where e.account_id=$1 and e.id=p.correction_id) or exists(select 1 from app_private.daybook_entry_receipts r where r.account_id=$1 and r.entry_id=p.correction_id and r.operation=\'delete\')':'false'
 const field=schema.refs?"exists(select 1 from app_private.client_ai_memory_protocol_refs m where m.account_id=$1 and m.protocol_id=p.protocol_id and (m.status='blocked' or m.revision>0))":'false'
 if(!schema.notes&&!schema.refs)return new Map(ids.map(id=>[id,false]))
 const {rows}=await db.query(`select p.protocol_id, (${note} or ${field}) as blocked
 from unnest($2::uuid[],$3::uuid[]) as p(protocol_id,correction_id)`,[actor.id,ids,ids.map(memoryCorrectionNoteId)])
 if(rows.length!==ids.length)return unavailable()
 const result=new Map()
 for(const row of rows){
  if(!ids.includes(row.protocol_id)||result.has(row.protocol_id)||typeof row.blocked!=='boolean')return unavailable()
  result.set(row.protocol_id,row.blocked)
 }
 return result
}
export const protocolMemoryBlocked=(barriers,id)=>barriers?.get(id?.toLowerCase())!==false
export function selectProtocolMemoryArchive(protocols,foundation,barriers){
 const latest=protocols.filter(p=>Number.isFinite(Date.parse(p.completedAt))).slice().sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt))[0]
 // Never silently substitute an older session for a corrected newest one.
 if((protocols[0]&&protocolMemoryBlocked(barriers,protocols[0].id))||(latest&&protocolMemoryBlocked(barriers,latest.id)))return {protocols:[],foundation:null}
 return {protocols:protocols.filter(p=>!protocolMemoryBlocked(barriers,p.id)),
  foundation:foundation&&!protocolMemoryBlocked(barriers,foundation.id)?foundation:null}
}
