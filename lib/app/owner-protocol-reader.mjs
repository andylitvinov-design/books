import {protocolPageId} from './my-coach-protocol-page.mjs'

export async function readOwnerProtocol(fetcher,id,accountId,signal){
 if(!accountId||!protocolPageId(id)||signal?.aborted)throw Error('PROTOCOL_SCOPE')
 try{return await fetcher('my-coach/protocol?view=page&id='+id,undefined,'GET',{accountId,signal})}
 catch(error){
  if(signal?.aborted||error?.status!==404||error?.code!=='MY_COACH_PROTOCOL_NOT_FOUND')throw error
  // Only an exact authenticated archive miss may fall back to a canonical
  // journal protocol. Ordinary notes are excluded by the strict selection.
  const result=await fetcher('daybook-journal?id='+id,undefined,'GET',{accountId,signal})
  return {kind:'journal',entry:result.entry}
 }
}
