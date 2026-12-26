// Negative provenance is never permission to review a transcript.
// An uncertain, interim, interrupted or private source is not finalized evidence.
export function supervisorSourceTurnsEligible(...turns){
 return turns.length>0&&turns.every(t=>t&&typeof t==='object'&&t.requestedSavedContext!==true&&t.privateGreetingPrefix!==true&&
  t.interim!==true&&t.recognitionUncertain!==true&&t.interrupted!==true&&t.unanswered!==true&&t.rejected!==true&&t.final!==false)
}
