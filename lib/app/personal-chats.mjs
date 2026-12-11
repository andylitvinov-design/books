import {projectCoachProtocolCards} from './coach-chat-protocol-cards.mjs'

// Same canonical journal projection as the individual coach chat. Decode each
// entry at most once even when a shared native attempt has several coaches.
export function projectJournalCoachChats(journal,allowedIds,{readNative=()=>null,readFormat=()=>null}={}){
 const entries=Array.isArray(journal)?journal:[]
 const memo=read=>{const cache=new Map();return entry=>{if(!cache.has(entry))cache.set(entry,read(entry));return cache.get(entry)}}
 const readers={readNative:memo(readNative),readFormat:memo(readFormat)}
 const groups=[]
 let partial=false
 for(const coachId of new Set(allowedIds)){
  const {cards,truncated}=projectCoachProtocolCards({journal:entries},coachId,readers)
  if(truncated)partial=true
  if(cards.length)groups.push({coachId,cards})
 }
 return {groups,partial}
}

export function projectCoachChats(saved,drafts,allowedIds,journalGroups=[]){
 const validId=id=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
 const allowed=new Set(allowedIds),groups=new Map(),reviewed=new Set(),archiveIds=new Set()
 const add=(coachId,id,at,state,canResumeChat=false)=>{
  if(!allowed.has(coachId)||!validId(id)||typeof at!=='string'||!Number.isFinite(Date.parse(at)))return
  if(!groups.has(coachId))groups.set(coachId,new Map())
  const rows=groups.get(coachId),key=id.toLowerCase(),old=rows.get(key)
  if(!old||old.state==='draft'&&state==='saved'||old.state===state&&Date.parse(at)>Date.parse(old.at))rows.set(key,{id:key,at,state,...(canResumeChat?{canResumeChat:true}:{})})
 }
 for(const p of Array.isArray(saved)?saved:[]){
  if(p?.provenance!=='client_reviewed_dialogue'||!validId(p.id)||!Array.isArray(p.turns)||!p.turns.length)continue
  reviewed.add(p.id.toLowerCase());archiveIds.add(p.id.toLowerCase())
  add(p.personaId,p.id,p.savedAt,'saved')
  for(const turn of p.turns)if(turn?.role==='assistant'&&turn.interrupted!==true&&turn.privateGreetingPrefix!==true&&typeof turn.content==='string'&&turn.content.trim())add(turn.authorPersonaId||turn.coachId||p.personaId,p.id,p.savedAt,'saved')
 }
 for(const d of Array.isArray(drafts)?drafts:[]){
  if(!validId(d?.id)||reviewed.has(d.id.toLowerCase())||!Number.isSafeInteger(d.turnCount)||d.turnCount<1)continue
  archiveIds.add(d.id.toLowerCase())
  const active=d.activeCoachId||d.personaId
  const ordinary=d.courseSessionId==='introductory'&&d.privateHandoff===true&&allowed.has(active)
  add(d.personaId,d.id,d.updatedAt,'draft',ordinary&&active===d.personaId)
  if(ordinary&&active!==d.personaId)add(active,d.id,d.updatedAt,'draft',true)
 }
 for(const group of journalGroups){
  for(const card of group.cards||[]){
   if(!['closed','partial','reviewed'].includes(card.state)||!validId(card.id)||archiveIds.has(card.id.toLowerCase()))continue
   // The canonical protocol page resolves archive records first. A journal
   // record is never an ordinary resumable draft or proof of course completion.
   add(group.coachId,card.id,card.at,card.state==='partial'?'protocolPartial':'protocol')
  }
 }
 const order=(a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id)
 return [...groups].map(([coachId,records])=>({coachId,sessions:[...records.values()].sort(order)})).sort((a,b)=>Date.parse(b.sessions[0].at)-Date.parse(a.sessions[0].at)||a.coachId.localeCompare(b.coachId))
}

export function emptyChatOffer({guest=false,ready=false,partial=false,count=0}={}){
 return guest||ready&&!partial&&count===0
}

// A newer completed/structured record must not hide a resumable ordinary chat.
// Select only the server-projected exact eligible draft. This is navigation,
// not permission to load, share or continue a private conversation.
export function selectPersonalCoachChatDraft(sessions){
 const id=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
 const rows=Array.isArray(sessions)?sessions:[]
 const eligible=rows.filter(row=>row?.state==='draft'&&row.canResumeChat===true&&typeof row.id==='string'&&id.test(row.id)&&typeof row.at==='string'&&Number.isFinite(Date.parse(row.at)))
 return eligible.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id))[0]||null
}
