// Owner-only chat projection of the existing encrypted Daybook scan. Nothing
// here is provider context, a resume grant or approval of a protocol field.
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {readNativeProtocolDetails} from '../coaching/native-protocol-page.mjs'
import {validatedNativeDraftHistory} from '../coaching/native-draft-journal.mjs'
import {projectNativeDraftAttempts} from '../coaching/native-draft-attempts.mjs'
import {nativeDraftReviewQuestionBinding} from '../coaching/native-rehearsal-protocol.mjs'
import {nativeCleanTranscript} from '../coaching/native-session-intelligence.mjs'
import {readCoachFormatJournalView} from '../coaching/coach-format-journal-contract.mjs'
import {readAnalysisJournal} from '../coaching/express-analysis-voice.mjs'
import {CHAT_PROTOCOL_LIMIT} from './coach-chat-protocol-cards.mjs'
import {protocolPageId} from './my-coach-protocol-page.mjs'
import {coachChatTurnAuthors,projectJournalCoachChats} from './personal-chats.mjs'

export function projectCoachChatJournal(journal,selectedCoach=null,introductions=[]){
 const entries=Array.isArray(journal)?journal:[]
 const allowed=selectedCoach?PUBLIC_COACH_PERSONA_IDS.filter(id=>id===selectedCoach):PUBLIC_COACH_PERSONA_IDS
 const chunks=new Map(),canonical=new Map(),records=new Map()
 for(const entry of entries){
  if(entry.nativeDraft){
   const id=entry.nativeDraft.sessionId
   if(!chunks.has(id))chunks.set(id,[])
   chunks.get(id).push(entry)
  }
 }
 const {groups,partial:truncated}=projectJournalCoachChats(entries,allowed,{
  readFormat:readCoachFormatJournalView,
  readNative(entry){
   const details=readNativeProtocolDetails(entry)
   if(details)canonical.set(entry.id,details.spec)
   return details?.identity
  }
 })
 let partial=truncated
 // Analysis stores completed turns on the validated attempt itself. Its
 // editable answers are never messages. Use the exact intake archive link.
 for(const entry of entries){
  if(!entry.tags?.includes('express-analysis-v1'))continue
  const p=readAnalysisJournal(entry)?.protocol
  if(!p){partial=true;continue}
  if(!p.turns.length||!allowed.includes(p.personaId))continue
  const at=new Date(entry.updatedAt||entry.createdAt)
  if(!Number.isFinite(at.getTime())){partial=true;continue}
  let group=groups.find(g=>g.coachId===p.personaId)
  if(!group){group={coachId:p.personaId,cards:[]};groups.push(group)}
  group.cards.push({id:p.id,at:at.toISOString(),state:p.status==='reviewed'?'reviewed':'partial',analysisLocale:p.locale})
  records.set(p.id,{turns:p.turns.map(t=>({role:t.role==='coach'?'assistant':'user',content:t.text,coachId:p.personaId}))})
 }
 // Introductions have a dedicated consent-scoped owner archive. Only its
 // actual turns are eligible. Never treat one as a resumable ordinary draft.
 for(const e of introductions){
  const id=protocolPageId(e.id)
  if(!id||canonical.has(id)||records.has(id)||entries.some(entry=>entry.id===id)||
     !Array.isArray(e.turns)||!Number.isFinite(new Date(e.startedAt).getTime()))continue
  const at=new Date(e.startedAt).toISOString()
  for(const coachId of new Set(coachChatTurnAuthors(e.turns,e.personaId))){
   if(!allowed.includes(coachId))continue
   let group=groups.find(g=>g.coachId===coachId)
   if(!group){group={coachId,cards:[]};groups.push(group)}
   group.cards.push({id,at,state:e.reviewed?'reviewed':'partial',acquaintance:true})
   records.set(id,e)
  }
 }
 const checked=new Set()
 for(const group of groups){
  if(group.cards.length>CHAT_PROTOCOL_LIMIT){
   group.cards.sort((a,b)=>b.at.localeCompare(a.at)||a.id.localeCompare(b.id))
   group.cards.length=CHAT_PROTOCOL_LIMIT
   partial=true
  }
  for(const {id} of group.cards){
   const parts=chunks.get(id),spec=canonical.get(id)
   if(!spec||!parts||checked.has(id))continue
   checked.add(id)
   try{
    // Reuse the archive's exact edition, scope, rendered text, duplicate
    // chunk and ASR checks. Never parse a free-form diary note as speech.
    const history=validatedNativeDraftHistory(parts,id,spec)
    if(history.some((part,i)=>i>0&&part.nativeDraft.events[0].sequence<=history[i-1].nativeDraft.events.at(-1).sequence)){
     partial=true;continue
    }
    // Only a late rejection needs the previous question's identity.
    // Do not replay the entire scenario or recompute any field candidates.
    const rejected=history.some(part=>part.nativeDraft.events.some(e=>e.inputRejected))
    const attempts=projectNativeDraftAttempts(history,spec,(scope,text)=>rejected?nativeDraftReviewQuestionBinding(scope,text)?.field:null)
    const rows=nativeCleanTranscript(history,attempts)
    if(rows.some(row=>row.kind==='gap'))partial=true
    const turns=rows.filter(row=>row.kind==='speech'&&row.state==='settled').map(row=>({
     role:row.role==='coach'?'assistant':'user',content:row.text,coachId:row.coachId,capturedAt:new Date(row.atMs).toISOString()
    }))
    records.set(id,{turns})
   }catch{partial=true}
  }
 }
 return {groups,records,partial}
}
