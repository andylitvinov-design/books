// Audit-only projection of the immutable, authenticated transcript.
// Never used to grant permission, approve a value, advance a cursor or
// construct provider context. Unknown question bindings remain unassigned.
export function projectNativeDraftAttempts(history,spec,matchQuestion,fieldEvidence={}){
 const attempts=[]
 let fieldId=null,questionSequence=null,pending=[],lastInput=null,previous=null,coachId=null
 const reset=()=>{fieldId=null;questionSequence=null;pending=[];lastInput=null}
 const uncertain=items=>{for(const attempt of items||[]){attempt.state='recognition_uncertain';attempt.settled=false}}
 const append=(event,state='unresolved')=>{
  const attempt={fieldId,questionSequence,sequence:event.sequence,atMs:event.atMs,text:event.client,state,
   settled:state!=='recognition_uncertain'&&!event.inputFinal&&!event.coachInterrupted}
  attempts.push(attempt)
  return attempt
 }
 for(const entry of history){
  const meta=entry.nativeDraft
  if(coachId!==null&&coachId!==meta.coachId)reset()
  coachId=meta.coachId
  for(const event of meta.events){
   if(previous!==null&&event.sequence!==previous+1)reset()
   previous=event.sequence
   if(event.inputRejected||event.inputIncomplete){
    // A newly asked question owns its failed input; it cannot retroactively
    // reject an earlier answer. Incomplete words remain visible but unverified.
    if(pending.length)uncertain(pending)
    else if(!fieldId&&!event.inputIncomplete)uncertain(lastInput)
    if(event.client)append(event,'recognition_uncertain')
    reset()
    continue
   }
   const input=[...pending]
   if(event.client){
    // A finalized microphone caption may also be present in the later
    // paired completion. This is one reply, not a second answer attempt.
    if(event.inputFinal||!pending.length||pending.at(-1).text!==event.client)input.push(append(event))
    else if(!event.coachInterrupted)pending.at(-1).settled=true
   }
   if(event.inputFinal){pending=input;continue}
   if(input.length){
    lastInput=input
    // Consume the observed question once, including a final caption whose
    // later completion contains only the coach's response.
    fieldId=null;questionSequence=null
   }
   pending=[]
   if(event.coachInterrupted){fieldId=null;questionSequence=null;continue}
   if(event.coach){
    if(!input.length)lastInput=null
    const match=matchQuestion(spec,event.coach)
    fieldId=match?.id??null
    questionSequence=fieldId?event.sequence:null
   }
  }
 }
 // Current candidate means deterministic capture accepted this exact source
 // sequence. It does not mean the user has approved or saved the final row.
 for(const attempt of attempts){
  if(attempt.state!=='recognition_uncertain'&&attempt.fieldId&&
     fieldEvidence[attempt.fieldId]?.sequence===attempt.sequence){
   attempt.state='candidate'
   if(fieldEvidence[attempt.fieldId].binding==='review_suggestion')attempt.binding='review_suggestion'
  }
 }
 return attempts
}
