import {createHash} from 'node:crypto'
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export function projectCoachChatInbox(groups,saved,drafts,receipts,coachId=null){
 const records=new Map()
 for(const d of drafts||[])if(d?.id&&Array.isArray(d.chatTurns))records.set(d.id.toLowerCase(),{personaId:d.personaId,activeCoachId:d.activeCoachId,turns:d.chatTurns})
 for(const p of saved||[])if(p?.provenance==='client_reviewed_dialogue'&&p.id&&Array.isArray(p.turns))records.set(p.id.toLowerCase(),p)
 return (groups||[]).filter(g=>!coachId||g.coachId===coachId).map(group=>{
  const all=[]
  for(const session of group.sessions){
   const record=records.get(session.id)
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
   let nextCoach=null
   const authors=record.turns.map(t=>t?.role==='assistant'?(t.authorPersonaId||t.coachId||record.personaId):null)
   for(let i=record.turns.length-1;i>=0;i--){
    const t=record.turns[i]
    if(t?.role==='assistant'&&t.interrupted!==true&&t.privateGreetingPrefix!==true&&authors[i])nextCoach=authors[i]
    if(!t||!['assistant','user'].includes(t.role)||t.interrupted===true||t.interim===true||t.privateGreetingPrefix===true||typeof t.content!=='string'||!t.content.trim())continue
    // An untagged client message belongs to its adjacent reply (or active
    // draft coach for a pending unanswered message), not every participant.
    const author=t.role==='assistant'?authors[i]:t.coachId||nextCoach||record.activeCoachId||record.personaId
    if(t.role==='user')nextCoach=null
    if(author!==group.coachId)continue
    const key=hash([group.coachId,session.id,i,t.role,t.content])
    const captured=typeof t.capturedAt==='string'&&Number.isFinite(Date.parse(t.capturedAt))
    const row={key,sessionId:session.id,turnIndex:i,role:t.role,at:captured?t.capturedAt:session.at,timeKnown:captured,text:t.content,sortAt:sortTimes[i]}
    all.push(row)
   }
  }
  all.sort((a,b)=>b.sortAt-a.sortAt||(a.sessionId===b.sessionId?b.turnIndex-a.turnIndex:a.sessionId.localeCompare(b.sessionId)))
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
