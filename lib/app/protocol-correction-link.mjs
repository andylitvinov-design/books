// Shared owner-scoped correction identity. This is a record locator, not authorization.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export function protocolCorrectionKey(protocolId){
 if(typeof protocolId!=='string'||!UUID.test(protocolId))throw Error('PROTOCOL_CORRECTION_SCOPE')
 return 'hh:protocol-correction:v1:'+protocolId.toLowerCase()
}
export function protocolCorrectionIdFromDigest(raw){
 const bytes=new Uint8Array(raw)
 if(bytes.length!==32)throw Error('PROTOCOL_CORRECTION_DIGEST')
 const b=bytes.slice(0,16)
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128
 const s=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('')
 return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-')
}
export async function protocolCorrectionId(protocolId,digest=input=>globalThis.crypto.subtle.digest('SHA-256',input)){
 return protocolCorrectionIdFromDigest(await digest(new TextEncoder().encode(protocolCorrectionKey(protocolId))))
}
// The caller has already verified the owner and exact source protocol.
// Only the current separate note is returned; never revision history or other notes.
export async function readProtocolCorrectionForReview(entries,protocolId,digest){
 if(!Array.isArray(entries))throw Error('PROTOCOL_CORRECTION_SCOPE')
 const id=await protocolCorrectionId(protocolId,digest),tag='pc:'+protocolId.toLowerCase()
 const matches=entries.filter(e=>e?.id===id||Array.isArray(e?.tags)&&e.tags.includes(tag))
 if(!matches.length)return {status:'none'}
 const e=matches[0]
 if(matches.length!==1||e.id!==id||e.kind!=='note'||e.goalId!==null||e.material!==undefined||
    !Array.isArray(e.tags)||e.tags.length!==1||e.tags[0]!==tag||
    !['en','ru','es'].includes(e.locale)||!Number.isSafeInteger(e.revision)||e.revision<1||
    typeof e.updatedAt!=='string'||!Number.isFinite(Date.parse(e.updatedAt))||
    typeof e.text!=='string'||!e.text.trim()||e.text.length>20000)return {status:'unavailable'}
 return {status:'available',text:e.text,revision:e.revision,locale:e.locale,updatedAt:e.updatedAt}
}
