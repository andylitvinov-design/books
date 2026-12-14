import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {directCoachRecoveryScope,requireDirectCoachRecovery} from '@/lib/coaching/coach-session-recovery.mjs'
import {readDirectCoachDraftDecision} from '@/lib/app/my-coach-protocol-drafts.js'
import {myCoachFishConfig,myCoachFishVoice,myCoachFishProsody,normalizeMyCoachFishRequest} from '@/lib/coaching/my-coach-fish-voice.mjs'
import {geminiCoachTtsConfig,normalizeGeminiCoachTtsInput,synthesizeGeminiCoachTts} from '@/lib/coaching/gemini-coach-tts.mjs'
import {GOOGLE_PROVIDER,GOOGLE_TTS_GLOBAL_DAILY_LIMIT,googleChirpConfig,
  normalizeGoogleChirpInput,synthesizeGoogleChirp} from '@/lib/coaching/my-coach-google-chirp.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=25

// Google Chirp 3 HD takes priority; Fish remains a *separately disclosed*
// free-only alternative when Google is not configured. No silent provider switch.
// Kept as a source-only adapter; reactivation requires an explicit approved
// transport change, never stale provider flags or a client preference.
const myCoachDynamicSpeechEnabled=()=>false
const currentProvider=()=>{
  if(googleChirpConfig())return GOOGLE_PROVIDER
  if(myCoachFishConfig())return 'fish_free'
  return null
}

async function requireSpeechRecovery(request,config,actor,selection){
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  const scope=directCoachRecoveryScope(request.headers,selection)
  try{
    const decision=scope.draftId?await readDirectCoachDraftDecision(config,actor,scope):null
    requireDirectCoachRecovery(scope,request.headers.get('x-hh-coach-recovery'),
      {key:config.encryptionKey,actor,decision})
  }catch{throw new AppError('COACH_RECOVERY_REQUIRED',409)}
  // Saved private dialogue remains in its existing private voice transport.
  // A session proof never authorizes archive text on these ordinary TTS paths.
  if(scope.draftId)throw new AppError('MY_COACH_TTS_DISABLED',503)
}

export async function GET(request){
  let auth
  try{
    const config=getAppConfig()
    auth=createRequestAuth(request,config)
    await auth.verified()
    // Owner5708: no dynamic secondary speech provider in My Coach.
    const provider=null
    return auth.apply(NextResponse.json({available:Boolean(provider),
      provider,model:provider===GOOGLE_PROVIDER?'Chirp3-HD':provider==='fish_free'?'s2.1-pro-free':null,
      requiresSeparateConsent:true,
      geminiTtsFreeAvailable:false,
      geminiTtsPaidAvailable:false
    }, {headers:PRIVATE_HEADERS}))
  }catch(error){
    const safe=safeError(error)
    const response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
    return auth?auth.apply(response):response
  }
}

export async function POST(request){
  let auth
  try{
    const config=getAppConfig()
    requireSameOrigin(request,config)
    auth=createRequestAuth(request,config)
    const actor=await auth.verified()
    if(!myCoachDynamicSpeechEnabled())throw new AppError('MY_COACH_TTS_DISABLED',503)
    const {courseSessionId,courseScenarioVersion,...raw}=await readBody(request,4096)
    const selection={personaId:raw.personaId,courseSessionId,courseScenarioVersion}
    if(['gemini_tts_free','gemini_tts_paid'].includes(raw.provider)){
      const vendor=geminiCoachTtsConfig(process.env,raw.provider)
      if(!vendor)throw new AppError('MY_COACH_GEMINI_TTS_DISABLED',503)
      let input
      try{input=normalizeGeminiCoachTtsInput(raw)}
      catch{throw new AppError('MY_COACH_GEMINI_TTS_INVALID',400)}
      // The preview normalizer permits only a fixed editorial sample, never input text.
      if(!input.preview)await requireSpeechRecovery(request,config,actor,selection)
      await consumeRate(config,{op:'my-coach-'+raw.provider+'-actor-day',actor:actor.id},
        raw.provider==='gemini_tts_paid'?6:12,86400)
      await consumeRate(config,{op:'my-coach-'+raw.provider+'-global-day'},
        raw.provider==='gemini_tts_paid'?12:24,86400)
      let audio
      try{audio=await synthesizeGeminiCoachTts({config:vendor,input,
        signal:AbortSignal.any([request.signal,AbortSignal.timeout(19000)])})}
      catch{throw new AppError('MY_COACH_GEMINI_TTS_UNAVAILABLE',503)}
      return auth.apply(new NextResponse(audio,{status:200,headers:{
        ...PRIVATE_HEADERS,'Content-Type':'audio/wav','Content-Length':String(audio.length)}}))
    }
    const provider=currentProvider()
    if(!provider||raw.provider!==provider)throw new AppError('MY_COACH_TTS_DISABLED',503)

    if(provider===GOOGLE_PROVIDER){
      let input
      try{input=normalizeGoogleChirpInput(raw)}
      catch{throw new AppError('MY_COACH_GOOGLE_CHIRP_INVALID',400)}
      await requireSpeechRecovery(request,config,actor,selection)
      // DB-backed atomic rate budget, shared across serverless instances.
      // 40 requests/day * 500 characters * 31 days = 620k max/month on THIS route.
      // Other Google Cloud project calls are outside this cap: dedicated project required.
      await consumeRate(config,{op:'my-coach-google-minute',actor:actor.id},4,60)
      await consumeRate(config,{op:'my-coach-google-day',actor:actor.id},18,86400)
      await consumeRate(config,{op:'my-coach-google-global'},GOOGLE_TTS_GLOBAL_DAILY_LIMIT,86400)
      let audio
      try{audio=await synthesizeGoogleChirp({config:googleChirpConfig(),input,
        signal:AbortSignal.any([request.signal,AbortSignal.timeout(19000)])})}
      catch{throw new AppError('MY_COACH_GOOGLE_CHIRP_UNAVAILABLE',503)}
      return auth.apply(new NextResponse(audio,{status:200,headers:{
        ...PRIVATE_HEADERS,'Content-Type':'audio/mpeg','Content-Length':String(audio.length)}}))
    }

    // The old Fish pilot is not silently used as a fallback after Google errors.
    // Its independent opt-in, training consent and expiry still apply.
    const {provider:_,...fishRaw}=raw
    let input
    try{input=normalizeMyCoachFishRequest(fishRaw)}
    catch{throw new AppError('MY_COACH_FISH_TTS_INVALID',400)}
    await requireSpeechRecovery(request,config,actor,selection)
    const vendor=myCoachFishConfig()
    if(!vendor)throw new AppError('MY_COACH_FISH_TTS_DISABLED',503)
    // Never allow client-chosen voice IDs; bind the voice to the approved
    // fictional persona on the server. No generic male default for Mira.
    const referenceId=myCoachFishVoice(fishRaw.personaId,input.locale)
    if(!referenceId)throw new AppError('MY_COACH_FISH_VOICE_NOT_APPROVED',503)
    await consumeRate(config,{op:'my-coach-fish-minute',actor:actor.id},5,60)
    await consumeRate(config,{op:'my-coach-fish-day',actor:actor.id},35,86400)
    const upstream=await fetch('https://api.fish.audio/v1/tts',{
      method:'POST',cache:'no-store',
      // Bound free-tier vendor latency so the iPhone is never stuck waiting
      // until Vercel kills the function. One attempt only: no duplicate quota.
      signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)]),
      headers:{Authorization:`Bearer ${vendor.key}`,'Content-Type':'application/json',
        Accept:'audio/mpeg',model:vendor.model},
      body:JSON.stringify({text:input.text,format:'mp3',reference_id:referenceId,
        // Fish's low-latency mode starts synthesizing smaller speech segments.
        // One free-only request; never retry or silently upgrade to paid.
        latency:'low',chunk_length:100,
        ...(myCoachFishProsody(fishRaw.personaId,input.locale)?{prosody:myCoachFishProsody(fishRaw.personaId,input.locale)}:{})}),
    })
    const kind=upstream.headers.get('content-type')||''
    if(!upstream.ok||!upstream.body||
       (!kind.startsWith('audio/')&&!kind.startsWith('application/octet-stream')))
      throw new AppError('MY_COACH_FISH_TTS_UNAVAILABLE',502)
    return auth.apply(new NextResponse(upstream.body,{
      status:200,headers:{...PRIVATE_HEADERS,'Content-Type':'audio/mpeg'},
    }))
  }catch(error){
    const safe=safeError(error)
    const response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
    return auth?auth.apply(response):response
  }
}
