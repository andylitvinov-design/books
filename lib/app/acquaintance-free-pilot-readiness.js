import 'server-only'
import {practitionerEmailAllowed} from './practitioner-access.js'
import {sharedFreeCoachingAllowanceEnabled} from './coaching-free-day-quota.js'
import {acquaintanceCountry} from './my-coach-acquaintance-live.js'
import {configuredAcquaintanceFreeProject} from '../coaching/gemini-unbilled-project.mjs'
import {validGoogleProjectIdentity} from '../coaching/google-unbilled-project.mjs'
import {googleFreeProjectReaderForRequest} from '../coaching/gemini-free-project-read-token.mjs'
import {mayRenderPublicGeminiAudio} from '../coaching/gemini-public-audio-regions.mjs'

// Structural readiness for the existing fixed-speech training entry only.
// No token exchange, Google request, private-memory read or allowance write.
// POST still obtains a fresh branded project proof and reserves the owner
// allowance before opening a socket; metadata never authorizes that work.
export function acquaintanceFreePilotReadiness(request,config,actor,env=process.env){
  const unavailable=reason=>({available:false,model:null,reason})
  const expectedAccount=request.headers.get('x-hh-account-id')
  if(!actor?.id||(expectedAccount&&expectedAccount!==actor.id))return unavailable('account_changed')
  if(!practitionerEmailAllowed(actor))return unavailable('owner_required')
  if(env.HH_COACH_ACQUAINTANCE_ENABLED==='false'||env.HH_MY_COACH_ACQUAINTANCE_FREE_PILOT_ENABLED!=='true')
    return unavailable('feature_disabled')
  if(!sharedFreeCoachingAllowanceEnabled(config,env))return unavailable('allowance_unavailable')
  const country=acquaintanceCountry(request)
  if(!mayRenderPublicGeminiAudio(country))return unavailable('region_unavailable')
  const configured=configuredAcquaintanceFreeProject(env,country)
  if(!configured)return unavailable('configuration_unavailable')
  if(!validGoogleProjectIdentity(env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_ID,
    env.HH_MY_COACH_ANTI_STRESS_MINI_GOOGLE_PROJECT_NUMBER))return unavailable('project_identity_unavailable')
  if(typeof googleFreeProjectReaderForRequest(request,env)!=='function')return unavailable('project_reader_unavailable')
  return {available:true,model:configured.model,reason:'configured_pending_server_proof'}
}
