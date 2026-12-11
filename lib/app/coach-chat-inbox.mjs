import {createHash} from 'node:crypto'
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export function projectCoachChatInbox(groups,saved,drafts,receipts,coachId=null){
 const records=new Map()
 for(const d of drafts||[])if(d?.id&&Array.isArray(d.chatTurns))records.set(d.id.toLowerCase(),{personaId:d.personaId,turns:d.chatTurns})
 for(const p of saved||[])if(p?.provenance==='client_reviewed_dialogue'&&p.id&&Array.isArray(p.turns))records.set(p.id.toLowerCase(),p)
 return (groups||[]).filter(g=>!coachId||g.coachId===coachId).map(group=>{
  const messages=[];let latest=null,incoming=null,chars=0,truncated=false
  for(const session of group.sessions){
   const record=records.get(session.id)
   if(!record)continue
   for(let i=record.turns.length-1;i>=0;i--){
    const t=record.turns[i]
    if(!t||!['assistant','user'].includes(t.role)||t.interrupted===true||t.interim===true||t.privateGreetingPrefix===true||typeof t.content!=='string'||!t.content.trim()||(t.authorPersonaId||t.coachId||record.personaId)!==group.coachId)continue
    const key=hash([group.coachId,session.id,i,t.role,t.content])
    const row={key,sessionId:session.id,role:t.role,at:session.at,text:t.content}
    if(!latest)latest={...row,text:t.content.slice(0,160)}
    if(!incoming&&t.role==='assistant')incoming=key
    if(coachId){if(messages.length>=200||chars+t.content.length>200000){truncated=true;continue}messages.push(row);chars+=t.content.length}
   }
  }
  return {...group,latest,readStatus:!incoming||receipts==null?'unknown':receipts[group.coachId]===incoming?'read':'unread',...(coachId?{messages:messages.reverse(),latestIncomingKey:incoming,truncated}:{})}
 })
}
