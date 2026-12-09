// Only the first-party session transport may supply previously reviewed,
// non-identifying assistant audio. Generic model PCM has no such clearance.
export function reviewedCaesarOutput(source,accountId,protocolId){
  try{return Boolean(accountId&&protocolId&&source?.personaId==='caesar'&&
    source.accountId===accountId&&source.protocolId===protocolId&&
    typeof source.subscribeReviewedAssistantPcm==='function'&&
    typeof source.isApproved==='function'&&source.isApproved()===true)}catch{return false}
}

export function bindCaesarOutput(source,layer,scope){
  const current=()=>reviewedCaesarOutput(source,scope.accountId,scope.protocolId)&&scope.isCurrent()
  if(!current()||!layer)return null
  let bound=true
  const allowed=()=>bound&&current()
  let unsubscribe
  try{unsubscribe=source.subscribeReviewedAssistantPcm({
    output(samples,start,context){if(allowed())layer.schedule(samples,start,context,allowed)},
    clear(){if(bound)layer.clear()},
    revoked(){if(bound){bound=false;layer.clear();void layer.stop()}}
  })}catch{bound=false;layer.clear();void layer.stop();return null}
  return ()=>{bound=false;try{unsubscribe?.()}finally{layer.clear();void layer.stop()}}
}
