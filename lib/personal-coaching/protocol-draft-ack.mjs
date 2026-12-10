import {draftTranscriptPrefix} from './protocol-draft.mjs'
import {coachProfileArchiveExtends} from '../coaching/coach-profile-archive-v3.mjs'

// A checkpoint ACK can be lost, or its local ciphertext removal can fail after
// the server has advanced. Only an authenticated exact-ID page containing the
// same immutable source may retire that earlier operation. This never writes,
// merges, changes the session revision, or treats a missing page as deletion.
export function coachDraftAcknowledgmentFromPage(revision,value,page){
 try{
  if(!Number.isSafeInteger(revision)||revision<1||revision>9999||!value?.protocol)return null
  const draft=page?.kind==='draft'?page.draft:null
  const saved=page?.kind==='saved'?page.protocol:null
  if(!draft&&!saved)return null
  if(draft&&(!Number.isSafeInteger(draft.revision)||draft.revision<revision||draft.revision>9999||draft.id!==value.protocol.id))return null
  const protocol=draft?.protocol??saved
  if(!protocol||!Array.isArray(protocol.turns)||!Array.isArray(value.protocol.turns)||
    (draft?.courseSessionId??protocol.courseSessionId??null)!==(value.courseSessionId??null))return null
  for(const field of ['id','personaId','methodId','locale','courseSessionId','courseScenarioVersion','dialogueRelease','templateVersion','startedAt','turnLayout']){
   if((value.protocol[field]??null)!==(protocol[field]??null))return null
  }
  if(!draftTranscriptPrefix(value.protocol,protocol)||!coachProfileArchiveExtends(value.protocol,protocol))return null
  return {saved:true,id:value.protocol.id,revision,...(draft?.logicalTime?{logicalTime:draft.logicalTime}:{})}
 }catch{return null}
}
