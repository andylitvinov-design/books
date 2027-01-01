// Provider acceptance is not device delivery. An uncertain attempt is never resent.
export function analysisClientNoticeState(value,enquiryId){
 if(value===undefined||value===null)return 'pending'
 if(value.schema!=='HH_ANALYSIS_CLIENT_NOTICE_V1'||value.enquiryId!==enquiryId||
    !['claimed','accepted','unconfirmed','suppressed'].includes(value.state))return 'unconfirmed'
 return value.state
}
export async function dispatchAnalysisClientNotice(repo,actor,attemptId,send){
 let claim
 try{claim=await repo.claimClientNotice(actor,attemptId)}catch{return {state:'unconfirmed'}}
 if(!claim)return {state:'not_claimed'}
 let state='unconfirmed',providerMessageId=null
 try{
  if(!await repo.confirmClientNotice(actor,attemptId,claim.peerHash))state='suppressed'
  else{
   const result=await send({chatId:claim.chatId,scope:claim.scope})
   if(result?.accepted===true&&typeof result.providerMessageId==='string'&&/^[1-9][0-9]{0,19}$/.test(result.providerMessageId)){
    state='accepted';providerMessageId=result.providerMessageId
   }
  }
 }catch{/* Provider outcome unknown; never send a duplicate. */}
 try{
  if(!await repo.finishClientNotice(actor,attemptId,claim.peerHash,state,providerMessageId))return {state:'unconfirmed'}
 }catch{return {state:'unconfirmed'}}
 return {state}
}
