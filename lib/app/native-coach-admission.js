import 'server-only'
import {registeredCoachAccount} from './coach-practice-access.mjs'
import {sharedFreeCoachingAllowanceEnabled} from './coaching-free-day-quota.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {nativeFreeProjectUnavailableReason} from '../coaching/gemini-unbilled-project.mjs'

// Only pass an actor from auth.verified(). This preflight never grants a
// credential, reads a draft, reserves time or replaces per-entry consent.
export function nativeCoachAccessReason(config,actor,program){
 if(!registeredCoachAccount(actor))return 'login'
 if(!['standard','acquaintance','anti-stress','clarity'].includes(program))return 'feature_disabled'
 if(program==='standard'&&process.env.HH_PROTOCOL_REGISTRY_ENABLED!=='true')return 'protocol_registry_unavailable'
 if(!sharedFreeCoachingAllowanceEnabled(config))return 'allowance_unavailable'
 return null
}

// Readiness discloses no key. Mint and relay recheck the project at use.
export function nativeCoachLiveUnavailableReason(request,config,actor,program){
 return nativeCoachAccessReason(config,actor,program)??
  nativeFreeProjectUnavailableReason(process.env,acquaintanceCountry(request),program)
}

export function standardModuleLiveUnavailableReason(request,config,actor){
 return nativeCoachLiveUnavailableReason(request,config,actor,'standard')
}
