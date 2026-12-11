// Read-only projections of owner-authenticated, already validated native history.
// No provider, storage, permission, inference or runtime transition. Call only
// from explicit saved-attempt review, never from the live audio callback.
export function nativeCleanTranscript(history,attempts=[]){
 const rows=[]
 const attemptBySequence=new Map((Array.isArray(attempts)?attempts:[]).map(attempt=>[attempt.sequence,attempt]))
 let pending=null,previous=null,coachId=null,previousPart=null
 for(const part of history){
  const meta=part.nativeDraft
  for(const event of meta.events){
   const source={noteId:part.id,revision:part.revision,sequence:event.sequence}
   const contiguous=event.sequence===(previous===null?1:previous+1)
   const adjacentPart=previousPart===null?meta.chunkIndex===0:meta.chunkIndex===previousPart||meta.chunkIndex===previousPart+1
   if(!contiguous||!adjacentPart){rows.push({kind:'gap',sequence:event.sequence,sources:[source]});pending=null}
   if(coachId!==meta.coachId)pending=null
   coachId=meta.coachId;previous=event.sequence;previousPart=meta.chunkIndex
   if(event.inputRejected){
    if(pending){pending.state='recognition_uncertain';pending.sources.push(source)}
    rows.push({kind:'rejected',sequence:event.sequence,sources:[source]});pending=null;continue
   }
   if(event.inputIncomplete){
    if(pending)pending.state='recognition_uncertain'
    rows.push({kind:'speech',role:'client',coachId,sequence:event.sequence,atMs:event.atMs,text:event.client,state:'recognition_uncertain',sources:[source]})
    pending=null;continue
   }
   if(event.client!==undefined){
    // Only an adjacent, exact provisional/completion pair is a technical
    // duplicate. Independent repetitions and changed words stay visible.
    if(!event.inputFinal&&pending&&pending.text===event.client){pending.state=event.coachInterrupted?'provisional':'settled';pending.sources.push(source)}
    else{
     const row={kind:'speech',role:'client',coachId,sequence:event.sequence,atMs:event.atMs,text:event.client,
      state:event.inputFinal||event.coachInterrupted?'provisional':'settled',sources:[source]}
     rows.push(row);pending=event.inputFinal?row:null
    }
   }
   if(event.coach!==undefined)rows.push({kind:'speech',role:'coach',coachId,sequence:event.sequence,atMs:event.atMs,text:event.coach,
    state:event.coachInterrupted?'interrupted':'settled',sources:[source]})
   if(!event.inputFinal)pending=null
  }
 }
 // Reuse the first-party recheck's exact source identity, including late
 // rejection and question boundaries. This view never remaps questions or
 // treats the same words elsewhere as evidence for this particular reply.
 for(const row of rows){
  if(row.kind!=='speech'||row.role!=='client')continue
  const candidate=attemptBySequence.get(row.sequence),attempt=candidate?.text===row.text?candidate:null
  row.state=row.state==='recognition_uncertain'||attempt?.state==='recognition_uncertain'?'recognition_uncertain':
   row.state==='settled'&&attempt?.settled===true?'settled':'provisional'
 }
 return rows
}

// Canonical saved rows only, not the merged candidate presentation. Exact
// settled text matches are navigation hints, not proof of a historical approval.
// No summarizing model, invented conclusions, recommendations or action items.
export function nativeSavedRecap(savedRows,attempts){
 const matches=new Map()
 for(const item of attempts){
  if(item.settled!==true||item.state==='recognition_uncertain'||!item.fieldId||typeof item.text!=='string')continue
  const key=JSON.stringify([item.fieldId,item.text]),list=matches.get(key)||[]
  list.push(item.sequence);matches.set(key,list)
 }
 return savedRows.filter(row=>row.status==='candidate'&&typeof row.value==='string'&&row.value.trim()).map(row=>({
  fieldId:row.fieldId,label:row.label,value:row.value,matchingSequences:[...new Set(matches.get(JSON.stringify([row.fieldId,row.value]))||[])]
 }))
}
