// Private chat cards are projections, not coach messages or provider context.
// An immutable original remains in its canonical archive; only ID and dates cross this API.
import {protocolPageId} from './my-coach-protocol-page.mjs'
// A participant may be indexed only from the same visible turn contract
// used by the conversation inbox. This is not semantic or consent evidence.
export function coachChatVisibleTurn(t){
 return Boolean(t&&['assistant','user'].includes(t.role)&&t.interrupted!==true&&t.interim!==true&&
  t.privateGreetingPrefix!==true&&typeof t.content==='string'&&t.content.trim())
}
export const CHAT_PROTOCOL_LIMIT=25
const time=value=>{
 if(typeof value!=='string'&&!(value instanceof Date))return null
 const ms=value instanceof Date?value.getTime():Date.parse(value)
 return Number.isFinite(ms)?new Date(ms).toISOString():null
}
export function projectCoachProtocolCards({saved=[],drafts=[],journal=[]},coachId,{readNative=()=>null,readFormat=()=>null}={}){
 const records=new Map(),participants=new Set()
 const add=(value,at,state)=>{
  const id=protocolPageId(value),stamp=time(at)
  if(!id||!stamp)return
  const rank={draft:0,partial:1,closed:2,reviewed:3}
  const old=records.get(id)
  if(!old||rank[state]>rank[old.state]||rank[state]===rank[old.state]&&stamp>old.at)records.set(id,{id,at:stamp,state})
 }
 // Raw native chunks may identify an actual participant in a shared attempt.
 // They never create a reviewed card or supply its content.
 for(const entry of journal){
  const raw=entry?.nativeDraft
  const id=protocolPageId(raw?.sessionId)
  if(id&&raw.coachId===coachId&&Array.isArray(raw.events)&&raw.events.length)participants.add(id)
 }
 for(const p of saved){
  if(p?.provenance!=='client_reviewed_dialogue'||!Array.isArray(p.turns)||!p.turns.length)continue
  const participated=p.personaId===coachId||p.turns.some(t=>coachChatVisibleTurn(t)&&t.role==='assistant'&&(t.authorPersonaId||t.coachId)===coachId)
  if(participated)add(p.id,p.completedAt||p.savedAt,'reviewed')
 }
 for(const d of drafts){
  if(d?.logicalTime?.status==='active'||!Number.isSafeInteger(d?.turnCount)||d.turnCount<1)continue
  if(d.personaId===coachId||d.activeCoachId===coachId)add(d.id,d.updatedAt,'draft')
 }
 for(const entry of journal){
  const id=protocolPageId(entry?.id)
  if(!id)continue
  const format=readFormat(entry)
  if(format){
   if(format.coachId===coachId&&format.status==='reviewed')add(id,entry.updatedAt||entry.createdAt,'reviewed')
   continue
  }
  const native=readNative(entry)
  if(native&&(native.coachId===coachId||participants.has(id)))add(id,entry.updatedAt||entry.createdAt,native.closed?'closed':'partial')
 }
 const all=[...records.values()].sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id))
 return {cards:all.slice(0,CHAT_PROTOCOL_LIMIT),truncated:all.length>CHAT_PROTOCOL_LIMIT}
}
export function validCoachProtocolCard(row){
 return Boolean(row&&typeof row.id==='string'&&protocolPageId(row.id)===row.id&&typeof row.at==='string'&&time(row.at)===row.at&&['draft','partial','closed','reviewed'].includes(row.state)&&Object.keys(row).length===3)
}
