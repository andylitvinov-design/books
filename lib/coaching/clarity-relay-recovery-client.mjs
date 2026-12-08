// Recovery proof is specific to Clarity. Therapy uses its own private run binding.
export async function courseRelayRecoveryFields({therapyMode,selection,personaId,dialogueRelease,signal},fetcher=fetch){
  if(therapyMode)return {}
  const expected=selection.expectedTemplateVersion===undefined?{}:{expectedTemplateVersion:selection.expectedTemplateVersion}
  const response=await fetcher('/api/app/my-coach/draft',{
    method:'POST',credentials:'same-origin',cache:'no-store',signal,
    headers:{'Content-Type':'application/json','X-HH-Account-ID':selection.accountId},
    body:JSON.stringify({action:'clarity-recovery',confirmed:true,runId:selection.runId,
      day:selection.day,personaId,dialogueRelease,...expected})
  })
  const recovery=await response.json().catch(()=>null)
  if(!response.ok||typeof recovery?.recoveryProof!=='string'||!recovery.recoveryProof||
     (selection.protocolId&&selection.protocolId!==recovery.protocolId))throw Error('GEMINI_LIVE_UNAVAILABLE')
  return {dialogueRelease,recoveryProof:recovery.recoveryProof,...expected,...(recovery.awaitClientTurn===true?{awaitClientTurn:true}:{})}
}
