// The caller selects an authenticated summary card. Read only that owner's
// exact record. A changed kind requires refreshing the list before display.
import {validCoachProtocolCard} from '../app/coach-chat-protocol-cards.mjs'
import {protocolPageSelection,sameProtocolPageRevision} from '../app/my-coach-protocol-page.mjs'
import {readOwnerProtocol} from '../app/owner-protocol-reader.mjs'
import {readNativeProtocolDetails,readNativeProtocolPageJournal} from './native-protocol-page.mjs'
import {readNativeDraftHistory} from './native-draft-journal.mjs'

function invalid(){throw Error('PROTOCOL_HISTORY_UNAVAILABLE')}
export async function readSessionProtocol({fetcher,accountId,card,currentId,signal}){
 if(!validCoachProtocolCard(card)||card.id===currentId)invalid()
 const result=await readOwnerProtocol(fetcher,card.id,accountId,signal)
 const value=protocolPageSelection(result,card.id,readNativeProtocolPageJournal)
 if(!value||signal?.aborted)invalid()
 if(value.kind==='journal'){
  const native=readNativeProtocolDetails(value.entry)
  if(native){
   if(card.state!==(native.identity.closed?'closed':'partial'))invalid()
   return {kind:'native',entry:value.entry,rows:native.checkpoint.rows}
  }
  if(card.state!=='reviewed'||value.entry.coachFormatProtocol?.status!=='reviewed')invalid()
  return value
 }
 const draft=value.kind==='draft'
 if(card.state!==(draft?'draft':'reviewed')||draft&&value.draft.logicalTime?.status==='active')invalid()
 const protocol=draft?value.draft.protocol:value.protocol
 if(!Array.isArray(protocol.turns)||!protocol.turns.length||protocol.turns.some(t=>!['user','assistant'].includes(t?.role)||typeof t.content!=='string'))invalid()
 return {kind:value.kind,protocol,...(!draft&&value.sourceDraft?{sourceDraft:value.sourceDraft}:{})}
}

// Read speech only on demand. Verify the checkpoint again after the raw
// pages so a deleted or changed record never supplies a stale transcript.
export async function readSessionTranscript({fetcher,accountId,entry,signal}){
 const details=readNativeProtocolDetails(entry)
 if(!details||!accountId||signal?.aborted)invalid()
 const history=await readNativeDraftHistory({fetcher,accountId,sessionId:entry.id,spec:details.spec,signal})
 if(signal?.aborted)invalid()
 const next=await fetcher('daybook-journal?id='+encodeURIComponent(entry.id),undefined,'GET',{accountId,signal})
 if(signal?.aborted||!sameProtocolPageRevision({kind:'journal',entry},{kind:'journal',entry:next?.entry},entry.id,readNativeProtocolPageJournal))invalid()
 return history.map(part=>part.text)
}
