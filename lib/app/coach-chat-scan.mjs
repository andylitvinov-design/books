// Bounded owner-scoped history scan. A duplicated identity or broken cursor
// is an incomplete scan, never a definitive empty/complete history.
import {requireUUID} from '../assessments/contracts.js'
import {isMyCoachProtocolId,normalizeMyCoachProtocolCursor} from '../personal-coaching/protocol-archive.mjs'
function validId(value,journal){
 if(!journal)return isMyCoachProtocolId(value)
 try{requireUUID(value);return true}catch{return false}
}
function cursorKey(value,journal,previous,last){
 if(journal)return validId(value,true)&&value.toLowerCase()===last?.id?.toLowerCase()?value.toLowerCase():null
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==2)return null
 let next
 try{next=normalizeMyCoachProtocolCursor(value)}catch{return null}
 if(!next||next.beforeId.toLowerCase()!==last?.id?.toLowerCase())return null
 // Match the actual descending (timestamp, UUID) database keyset. Keep the
 // six-digit PostgreSQL UTC cursor as a string; Date truncates microseconds.
 const nextId=next.beforeId.toLowerCase()
 if(previous.before&&(next.before>previous.before||
    (next.before===previous.before&&nextId>=previous.beforeId.toLowerCase())))return null
 return JSON.stringify([next.before,nextId])
}
export async function scanCoachChatHistory(read,key,journal=false){
 const rows=new Map(),seen=new Set(),cursors=new Set()
 let cursor=journal?null:{}
 const result=partial=>({rows:[...rows.values()],partial})
 try{
  for(let page=0;page<5;page++){
   const value=await read(cursor)
   if(!Array.isArray(value?.[key]))return result(true)
   let malformed=false
   for(const row of value[key]){
    if(!validId(row?.id,journal)){malformed=true;continue}
    const id=row.id.toLowerCase()
    if(seen.has(id)){rows.delete(id);malformed=true;continue}
    seen.add(id);rows.set(id,row)
   }
   if(malformed)return result(true)
   const next=value.nextCursor
   if(journal?next===null:value.hasMore===false&&next===null)return result(false)
   if(!journal&&value.hasMore!==true)return result(true)
   const marker=cursorKey(next,journal,cursor,value[key].at(-1))
   if(!value[key].length||!marker||cursors.has(marker))return result(true)
   cursors.add(marker);cursor=next
  }
 }catch{}
 return result(true)
}
