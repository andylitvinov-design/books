import 'server-only'
import {AppError,onlyKeys} from '../assessments/contracts.js'

// Compatibility response for previously issued Gemini Free Live tickets.
// Never resolve owner sources on this provider path, even after prior consent.
export async function readMyCoachLiveContext(config,actor,input){
 if(!actor?.id||!config?.encryptionKey||!input||typeof input!=='object'||Array.isArray(input))
  throw new AppError('MY_COACH_LIVE_CONTEXT_INVALID',400)
 onlyKeys(input,['stage','stageToken','shareApproved','consent','continuity','topicKey','contextSessionToken','entry'])
 return {schema:'HH_MY_COACH_LIVE_CONTEXT_V1',available:false,note:'',fingerprint:'',scopes:[]}
}
