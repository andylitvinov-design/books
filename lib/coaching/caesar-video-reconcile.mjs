import {fetchSimliHistory,providerSettlementEvidence,verifiedSimliRoleContract} from './lukas-simli-lifecycle.mjs'

/** A rate-limited eligible start may recover the single expired channel hold.
 * The DB repeats the deadline and mint checks when committing the receipt. */
export async function reconcileExpiredCaesarVideo({access,state,sessionDb,now=()=>Math.floor(Date.now()/1000),readHistory=fetchSimliHistory}){
  const time=now()
  if(access?.googleVerified!==true||state?.channelActiveCount!==0||
    state.freeOnly!==true||state.providerCycleVerified!==true||!verifiedSimliRoleContract(state.contract,time,'coach'))return
  const reservation=await sessionDb.readExpiredCaesarReservation({access})
  if(!reservation)return
  const {sessionId,mintAttempted,latestPossibleEndSeconds,createdAtSeconds}=reservation
  if(!Number.isSafeInteger(latestPossibleEndSeconds)||latestPossibleEndSeconds>time)return
  if(mintAttempted===false){
    await sessionDb.settleExpiredCaesarReservation({access,sessionId,receipt:null})
    return
  }
  if(mintAttempted!==true||!Number.isSafeInteger(createdAtSeconds)||createdAtSeconds>=time||time-createdAtSeconds>32*86400)return
  const rows=await readHistory({apiKey:state.apiKey,fromSeconds:createdAtSeconds,toSeconds:time})
  if(!Array.isArray(rows)||rows.length>=10000)return
  const receipt=providerSettlementEvidence({reservation,contract:state.contract,nowSeconds:time,rows,activeCount:state.channelActiveCount,target:'coach'})
  if(receipt)await sessionDb.settleExpiredCaesarReservation({access,sessionId,receipt})
}
