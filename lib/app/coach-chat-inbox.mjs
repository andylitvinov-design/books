import {createHash} from 'node:crypto'
import {coachChatTurnAuthors} from './personal-chats.mjs'
import {projectCommittedChatFollowUps} from './coach-chat-follow-up-records.mjs'
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export function projectCoachChatInbox(groups,saved,drafts,receipts,coachId=null,journalRecords=null,committedFollowUps=[],verifiedAccountId=null){
 const records=new Map()
 for(const d of drafts||[])if(d?.id&&Array.isArray(d.chatTurns))records.set(d.id.toLowerCase(),{personaId:d.personaId,activeCoachId:d.activeCoachId,turns:d.chatTurns})
 for(const p of saved||[])if(p?.provenance==='client_reviewed_dialogue'&&p.id&&Array.isArray(p.turns))records.set(p.id.toLowerCase(),p)
 return (groups||[]).filter(g=>!coachId||g.coachId===coachId).map(group=>{
  const all=[]
  for(const session of group.sessions){
   const record=['protocol','protocolPartial'].includes(session.state)?journalRecords?.get(session.id):records.get(session.id)
   if(!record)continue
   // Missing legacy timestamps must not reorder a client question after its
   // captured reply. Infer sort positions from adjacent timestamps only;
   // exact time remains unknown and the UI displays the record date.
   const times=record.turns.map(t=>typeof t?.capturedAt==='string'&&Number.isFinite(Date.parse(t.capturedAt))?Date.parse(t.capturedAt):null)
   const nextTimes=times.slice()
   let nextTime=null,previousTime=null
   for(let i=times.length-1;i>=0;i--){nextTime=times[i]??nextTime;nextTimes[i]=nextTime}
   const sortTimes=times.map((time,i)=>{
    const value=time??previousTime??nextTimes[i]??Date.parse(session.at)
    previousTime=Math.max(previousTime??value,value)
    return previousTime
   })
   const authors=coachChatTurnAuthors(record.turns,record.personaId,record.activeCoachId)
   for(let i=record.turns.length-1;i>=0;i--){
    const t=record.turns[i]
    if(authors[i]!==group.coachId)continue
    const key=hash([group.coachId,session.id,i,t.role,t.content])
    const captured=typeof t.capturedAt==='string'&&Number.isFinite(Date.parse(t.capturedAt))
    const row={key,sessionId:session.id,turnIndex:i,role:t.role,at:captured?t.capturedAt:session.at,timeKnown:captured,text:t.content,sortAt:sortTimes[i]}
    all.push(row)
   }
  }
  // These records have their own delivery key, not a fabricated session ID.
  all.push(...projectCommittedChatFollowUps(committedFollowUps,group,Date.now(),verifiedAccountId))
  all.sort((a,b)=>b.sortAt-a.sortAt||(a.sessionId&&a.sessionId===b.sessionId?b.turnIndex-a.turnIndex:String(a.sessionId??'').localeCompare(String(b.sessionId??''))||a.key.localeCompare(b.key)))
  const visible=({sortAt,...row})=>row
  const latest=all[0]?{...visible(all[0]),text:all[0].text.slice(0,160)}:null
  const incoming=all.find(row=>row.role==='assistant')?.key||null
  const seen=receipts?.[group.coachId]
  const read=Array.isArray(seen)?seen.includes(incoming):seen===incoming
  const messages=[];let chars=0,truncated=false
  if(coachId)for(const row of all){
   if(messages.length>=200||chars+row.text.length>200000){truncated=true;break}
   messages.push(visible(row));chars+=row.text.length
  }
  return {...group,latest,readStatus:!incoming||receipts==null?'unknown':read?'read':'unread',...(coachId?{messages:messages.reverse(),latestIncomingKey:incoming,truncated}:{})}
 }).sort((a,b)=>Date.parse(b.latest?.at||b.sessions[0].at)-Date.parse(a.latest?.at||a.sessions[0].at)||a.coachId.localeCompare(b.coachId))
}
export function nextCoachChatReceipt(previous,key){
 const values=Array.isArray(previous)?previous:typeof previous==='string'?[previous]:[]
 return [...new Set([key,...values.filter(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v))])].slice(0,8)
}
