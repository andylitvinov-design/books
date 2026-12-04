// Private recall and greeting flags are negative provenance, not permission.
// Never reuse flagged turns as new semantic-review evidence.
export function supervisorSourceTurnsEligible(...turns){
 return turns.length>0&&turns.every(t=>t&&typeof t==='object'&&t.requestedSavedContext!==true&&t.privateGreetingPrefix!==true)
}
