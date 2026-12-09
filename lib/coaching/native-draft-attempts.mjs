// Audit-only projection of the immutable, authenticated transcript.
// Never used to grant permission, approve a value, advance a cursor or
// construct provider context. Unknown question bindings remain unassigned.
export function projectNativeDraftAttempts(history,spec,matchQuestion,fieldEvidence={}){
 const attempts=[]
 let fieldId=null,questionSequence=null,pending=null,previous=null,coachId=null
 for(const entry of history){
  const meta=entry.nativeDraft
  if(coachId!==null&&coachId!==meta.coachId){fieldId=null;questionSequence=null;pending=null}
  coachId=meta.coachId
  for(const event of meta.events){
   if(previous!==null&&event.sequence!==previous+1){fieldId=null;questionSequence=null;pending=null}
   previous=event.sequence
   if(event.inputRejected){
    if(pending){pending.state='recognition_uncertain';pending.settled=false}
    pending=null;fieldId=null;questionSequence=null
    continue
   }
   if(event.client){
    // A finalized microphone caption may also be present in the later
    // paired completion. This is one reply, not a second answer attempt.
    if(event.inputFinal||!pending||pending.text!==event.client){
     const attempt={fieldId,questionSequence,sequence:event.sequence,atMs:event.atMs,text:event.client,state:'unresolved',settled:!event.inputFinal}
     attempts.push(attempt)
     pending=event.inputFinal?attempt:null
    }else if(!event.inputFinal){
     // Only the exact completed client caption settles provisional ASR.
     pending.settled=true
    }
   }
   if(event.inputFinal)continue
   pending=null
   if(event.client){fieldId=null;questionSequence=null}
   if(event.coach){
    const match=event.coachInterrupted?null:matchQuestion(spec,event.coach)
    fieldId=match?.id??null
    questionSequence=fieldId?event.sequence:null
   }
  }
 }
 // Current candidate means deterministic capture accepted this exact source
 // sequence. It does not mean the user has approved or saved the final row.
 for(const attempt of attempts){
  if(attempt.state!=='recognition_uncertain'&&attempt.fieldId&&
     fieldEvidence[attempt.fieldId]?.sequence===attempt.sequence)attempt.state='candidate'
 }
 return attempts
}
