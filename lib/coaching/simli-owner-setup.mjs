import {pilotConfig,ownerSimliDialogueReady} from './live-avatar-pilot.mjs'
import {captureReady} from './caesar-webrtc-capture.mjs'
import {readSimliChannel} from './lukas-simli-readiness.mjs'

// Owner-only diagnostic; never mint a token, retrieve history or disclose a credential.
// A working channel does not independently establish remaining free minutes or privacy rights.
export async function inspectOwnerSimliSetup({env=process.env,readChannel=readSimliChannel}={}){
 const keyConfigured=Boolean(typeof env.SIMLI_API_KEY==='string'&&env.SIMLI_API_KEY.trim())
 const freePilotConfigured=pilotConfig(env).simli.allowed
 const result={keyConfigured,freePilotConfigured,captureConfigured:captureReady(env),dialogueConfigured:ownerSimliDialogueReady(env),channel:'not-checked',activeCount:null}
 if(!keyConfigured||!freePilotConfigured)return result
 try{
  const state=await readChannel({apiKey:env.SIMLI_API_KEY})
  if(!Number.isSafeInteger(state?.activeCount)||state.activeCount<0)throw Error('INVALID_CHANNEL')
  return {...result,channel:state.activeCount===0?'idle':'busy',activeCount:state.activeCount}
 }catch{return {...result,channel:'unavailable'}}
}
