import {registeredCoachAccount} from '@/lib/app/coach-practice-access.mjs'
import {practitionerEmailAllowed} from '@/lib/app/practitioner-access.js'
import {acquaintanceFreePilotReadiness} from '@/lib/app/acquaintance-free-pilot-readiness.js'
// Dedicated metadata-only My Coach route. The literal URL is unchanged;
// Next's exact route takes precedence over the old app catch-all.
// Keep the old generic route's verified account, rate bucket and private headers.
import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin,requestOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {geminiCoachTextConfigForBrain} from '@/lib/coaching/gemini-coach-text.mjs'
import {clarityLiveRelayConfig} from '@/lib/app/clarity-live-availability.js'
import {standardModuleLiveUnavailableReason} from '@/lib/app/native-coach-admission.js'

export const runtime='nodejs'
export const preferredRegion='yul1'
export const dynamic='force-dynamic'
export const revalidate=0

async function handle(request){
  let auth
  try{
    const config=getAppConfig()
    requestOrigin(request,config)
    if(request.method!=='GET'&&request.method!=='HEAD')requireSameOrigin(request,config)
    auth=createRequestAuth(request,config)
    const actor=await auth.verified()
    const expectedAccount=request.headers.get('x-hh-account-id')
    if(expectedAccount&&expectedAccount!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
    await consumeRate(config,{op:'app',actor:actor.id},180,60)
    if(request.method!=='GET')throw new AppError('NOT_FOUND',404)
    const standardModuleLiveReason=standardModuleLiveUnavailableReason(request,config,actor)
    return auth.apply(NextResponse.json({schema:'HH_MY_COACH_ENGINES_V1',
        gemini_free:Boolean(geminiCoachTextConfigForBrain(process.env,'gemini_free')),
        gemini_paid:Boolean(geminiCoachTextConfigForBrain(process.env,'gemini_paid')),
        gemini_tts_free:false,
        gemini_tts_paid:false,
        gemini_live_free:false,
        standard_module_live:standardModuleLiveReason===null,
        standard_module_live_reason:standardModuleLiveReason,
        native_practice_access:registeredCoachAccount(actor),
        native_free_owner:practitionerEmailAllowed(actor),
        gemini_live_free_training:acquaintanceFreePilotReadiness(request,config,actor),
        clarity_live_ready:Boolean(clarityLiveRelayConfig()),
        gemini_live_reason:'eligible_training_entry_required',
        speech_review_free:false,
        speech_review_ordinary:false,
        speech_review_gemini:false,
        live:false},{headers:PRIVATE_HEADERS}))
  }catch(error){
    const safe=safeError(error)
    const response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
    return auth?auth.apply(response):response
  }
}
export {handle as GET,handle as HEAD,handle as POST}
