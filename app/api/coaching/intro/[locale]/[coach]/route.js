import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {NextResponse} from 'next/server'
import {geolocation} from '@vercel/functions'
import {mayRenderPublicGeminiAudio} from '@/lib/coaching/gemini-public-audio-regions.mjs'
import {getAppConfig} from '@/lib/app/config'
import {consumeRate} from '@/lib/app/database'
import {safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {getCoachPresentation} from '@/lib/coaching/persona-presentations.mjs'
import {SPECIALIST_COPY,specialistAudioPath} from '@/lib/coaching/express-analysis-specialist.mjs'
import {coachOpeningRecordingLine} from '@/lib/coaching/coach-opening-revisions.mjs'
import {coachOpeningIntro,coachSessionOpeningLine} from '@/lib/coaching/coach-opening-protocol.mjs'
import {myCoachFishConfig,myCoachFishVoice,myCoachFishProsody} from '@/lib/coaching/my-coach-fish-voice.mjs'
import {GOOGLE_PROVIDER,GOOGLE_TTS_GLOBAL_DAILY_LIMIT,googleChirpConfig,
  normalizeGoogleChirpInput,synthesizeGoogleChirp} from '@/lib/coaching/my-coach-google-chirp.mjs'
import {coachSpokenText} from '@/lib/coaching/coach-spoken-text.mjs'
import {readSavedCoachGreeting,saveCoachGreetingOnce,isMp3Bytes} from '@/lib/coaching/coach-greeting-mp3-store.mjs'
import {geminiCoachTtsConfig,normalizeGeminiCoachTtsInput,synthesizeGeminiCoachTts} from '@/lib/coaching/gemini-coach-tts.mjs'
import {approvedGeminiVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {parseEditorialCoachArchivePath} from '@/lib/coaching/editorial-coach-archive.mjs'
import {getCoachModulePackage} from '@/lib/coaching/coach-modules/public-index.mjs'
import {coachModuleGreetingIdentity,isModuleGreetingVersion} from '@/lib/coaching/coach-modules/recorded-greeting.mjs'
import {encodeCoachGreetingMp3,encodeShortEditorialRecordingMp3} from '@/lib/coaching/coach-greeting-mp3.mjs'
import {coachEditorialRecording,HISTORICAL_RA_RECORDING_ID} from '@/lib/coaching/coach-editorial-recordings.mjs'
import {composeShortEditorialRecording} from '@/lib/coaching/coach-editorial-recording-audio.mjs'
import {synthesizeGeminiCoachEditorialClip} from '@/lib/coaching/gemini-coach-tts.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=60

// Preserve the previous English recording identities even if an old cache key
// was never populated. New v4 greetings alone use the owner's new EN defaults.
const LEGACY_EN_GREETING_VOICES=Object.freeze({mira:'Gacrux',max:'Orus',sofia:'Sulafat',alex:'Charon',merlin:'Algenib',harry:'Achird',genie:'Orus'})
const ARCHIVED_CACHE_CONTROL='public, max-age=31536000, s-maxage=31536000, immutable'
const CACHE_HEADERS={
  'Content-Type':'audio/mpeg',
  'Cache-Control':'public, max-age=300, s-maxage=86400, stale-while-revalidate=86400',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow',
}

// MP3 bytes are stored only on the first successful versioned request; every later
// Play and Replay serves the SAME immutable Supabase object, without TTS.
function storedAudioResponse(stored){
  if(stored.status===416)return new NextResponse(null,{status:416,headers:{
    'Cache-Control':'private, no-store','Accept-Ranges':'bytes',
    'Content-Range':stored.headers.get('content-range'),
    'X-Content-Type-Options':'nosniff',
  }})
  const headers={...CACHE_HEADERS,'Cache-Control':ARCHIVED_CACHE_CONTROL,'Accept-Ranges':'bytes'}
  for(const key of ['content-length','content-range']){
    const value=stored.headers.get(key)
    if(value)headers[key]=value
  }
  return new NextResponse(stored.body,{status:stored.status,headers})
}
async function persistGreeting(config,personaId,locale,audio,version='v2'){
  if(!isMp3Bytes(audio))throw new AppError('MY_COACH_INTRO_INVALID_MP3',502)
  let saved
  try{saved=await saveCoachGreetingOnce(config,personaId,locale,audio,fetch,version)}
  catch{throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)}
  if(!saved.created){
    // Concurrent first Play: always use the FIRST recording, not the loser's
    // freshly synthesized version (which may have different prosody).
    try{
      const canonical=await readSavedCoachGreeting(config,personaId,locale,fetch,null,version)
      if(canonical)return storedAudioResponse(canonical)
    }catch{}
    throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)
  }
  return new NextResponse(audio,{status:200,headers:{...CACHE_HEADERS,
    'Cache-Control':ARCHIVED_CACHE_CONTROL,'Accept-Ranges':'bytes',
    'Content-Length':String(audio.length)}})
}

async function renderEditorialRecording(request,config,item,locale,range){
  const id=item.id
  if(process.env.VERCEL!=='1'||!mayRenderPublicGeminiAudio(geolocation(request).country))throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
  const vendor=geminiCoachTtsConfig(process.env,'gemini_tts_free')
  if(!vendor||['HH_GEMINI_PAID_API_KEY','HH_GEMINI_API_KEY_Paid','HH_GEMINI_PRIVATE_API_KEY'].some(k=>process.env[k]&&process.env[k]===vendor.apiKey))throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
  await consumeRate(config,{op:'my-coach-editorial-'+item.id+'-'+locale},1,86400)
  for(let i=0;i<item.segments.length;i++){
    await consumeRate(config,{op:'my-coach-gemini-public-intro-minute'},3,60)
    await consumeRate(config,{op:'my-coach-gemini_tts_free-global-day'},24,86400)
  }
  let audio
  try{
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(30000)])
    const clips=await Promise.all(item.segments.map((_,index)=>synthesizeGeminiCoachEditorialClip({config:vendor,id,locale,index,signal})))
    audio=await encodeShortEditorialRecordingMp3(composeShortEditorialRecording(clips,id,locale),{signal:request.signal})
  }catch{throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)}
  const canonical=await persistGreeting(config,item.personaId,locale,audio,item.version)
  if(!range)return canonical
  const first=await readSavedCoachGreeting(config,item.personaId,locale,fetch,range,item.version)
  if(!first)throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)
  return storedAudioResponse(first)
}

function privateEditorialResponse(response){
  response.headers.set('Cache-Control','private, no-store')
  response.headers.set('Vary','Cookie, Authorization')
  return response
}
const historicalPath='/api/coaching/intro/ru/'+HISTORICAL_RA_RECORDING_ID
// Recording the historical text is an owner write, never a public GET or autoplay side effect.
export async function POST(request){
  try{
    const url=new URL(request.url)
    if(url.pathname!==historicalPath||url.search||request.headers.get('origin')!=='https://holistichouse.vercel.app'||
       request.headers.get('sec-fetch-site')==='cross-site'||!await requireAdminRequest())
      throw new AppError('MY_COACH_INTRO_CROSS_SITE',403)
    const item=coachEditorialRecording(HISTORICAL_RA_RECORDING_ID,'ru')
    if(!item)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
    const config=getAppConfig()
    const saved=await readSavedCoachGreeting(config,item.personaId,'ru',fetch,null,item.version)
    if(saved)return privateEditorialResponse(storedAudioResponse(saved))
    return privateEditorialResponse(await renderEditorialRecording(request,config,item,'ru',null))
  }catch(error){
    const safe=safeError(error)
    return privateEditorialResponse(NextResponse.json({error:safe.code},{status:safe.status,headers:{'X-Content-Type-Options':'nosniff'}}))
  }
}

// Public, editorial-only natural voice. Path parameters survive browsers and
// proxies that strip query strings. Never accepts arbitrary user-supplied text,
// recorded microphone audio, voice IDs, or client session history.
export async function GET(request){
  try{
    if(request.headers.get('sec-fetch-site')==='cross-site')
      throw new AppError('MY_COACH_INTRO_CROSS_SITE',403)
    const url=new URL(request.url)
    if(url.pathname===historicalPath){
      if(url.search||!await requireAdminRequest())throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
      const item=coachEditorialRecording(HISTORICAL_RA_RECORDING_ID,'ru')
      if(!item)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
      const saved=await readSavedCoachGreeting(getAppConfig(),item.personaId,'ru',fetch,request.headers.get('range'),item.version)
      if(!saved)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
      return privateEditorialResponse(storedAudioResponse(saved))
    }
    // Immutable path alias works even when a proxy strips or appends query parameters.
    // No synthesis, rate grant or storage write is reachable through this branch.
    const editorialArchive=parseEditorialCoachArchivePath(url.pathname)
    if(editorialArchive){
      const {personaId,locale,version}=editorialArchive
      let saved
      try{saved=await readSavedCoachGreeting(getAppConfig(),personaId,locale,fetch,request.headers.get('range'),version)}
      catch{throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)}
      if(!saved)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
      return storedAudioResponse(saved)
    }
    // Exact fixed editorial recording; default GET is archive-only.
    if(/^\/api\/coaching\/intro\/(ru|en|es)\/cleopatra-ra-hymn-v1\/?$/.test(url.pathname)){
      const locale=url.pathname.split('/')[4],id='cleopatra-ra-hymn-v1'
      if(url.search!==''&&url.search!=='?record=1')throw new AppError('MY_COACH_INTRO_INVALID',400)
      const item=coachEditorialRecording(id,locale)
      if(!item)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
      const config=getAppConfig(),range=request.headers.get('range')
      const saved=await readSavedCoachGreeting(config,item.personaId,locale,fetch,range,item.version)
      if(saved)return storedAudioResponse(saved)
      if(url.search!=='?record=1')throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
      return await renderEditorialRecording(request,config,item,locale,range)
    }
    const archiveOnly=url.searchParams.get('archive')==='1'
    // The explicit archive-only query is read-only: no rate grant, provider call or storage write on miss.
    if(archiveOnly){
      if(!/^\?(?:v=(?:[2-9]|[1-9][0-9]{1,3})&archive=1|archive=1&v=(?:[2-9]|[1-9][0-9]{1,3}))$/.test(url.search))throw new AppError('MY_COACH_INTRO_INVALID',400)
      url.searchParams.delete('archive')
    }
    const match=/^\/api\/coaching\/intro\/(en|ru|es)\/([a-z][a-z0-9-]{1,63})\/?$/.exec(url.pathname)
    if(!match||url.search!==''&&!/^\?v=(?:[2-9]|[1-9][0-9]{1,3})$/.test(url.search))throw new AppError('MY_COACH_INTRO_INVALID',400)
    const [,locale,personaId]=match
    const version=url.search?'v'+url.search.slice(3):'v2'
    const coachPackage=getCoachModulePackage(personaId)
    const legacy=/^(?:mira|max|sofia|alex|merlin|harry|genie|caesar|lea|noah|iris|ray)$/.test(personaId)
    if(!legacy&&coachPackage?.kind!=='new')throw new AppError('MY_COACH_INTRO_INVALID',400)
    const specialistRecording=version==='v17'&&Boolean(specialistAudioPath(personaId,locale))
    const moduleRecording=coachModuleGreetingIdentity(personaId,locale,version)
    if((coachPackage?.kind==='new'||isModuleGreetingVersion(version))&&!moduleRecording&&!specialistRecording)throw new AppError('MY_COACH_INTRO_INVALID',400)
    const merlinRevision=['v10','v11','v12','v13'].includes(version)
    if(merlinRevision&&(personaId!=='merlin'||locale!=='ru'))throw new AppError('MY_COACH_INTRO_INVALID',400)
    if(version==='v3'&&(personaId!=='genie'||locale==='es'))throw new AppError('MY_COACH_INTRO_INVALID',400)
    if(version==='v4'&&!((locale==='en'&&/^(?:mira|max|sofia|alex|merlin|harry|genie)$/.test(personaId))||(locale==='ru'&&/^(?:alex|max)$/.test(personaId))))throw new AppError('MY_COACH_INTRO_INVALID',400)
    if(version==='v5'&&(personaId!=='caesar'||locale==='es'))throw new AppError('MY_COACH_INTRO_INVALID',400)
    if(version==='v6'&&personaId!=='harry')throw new AppError('MY_COACH_INTRO_INVALID',400)
    const intro=getCoachPresentation(personaId,locale)
    // Record the same authored greeting shown on the coach's introduction card.
    const openingRecording=['v8','v9','v12','v13','v14'].includes(version)
    const introduction=specialistRecording?SPECIALIST_COPY[locale].intro:version==='v14'?coachSessionOpeningLine(personaId,locale,'',{courseSessionId:'clarity_day_1',dialogueRelease:'clarity-20261205-measured-goal',openingPolicy:'contact-first'}):openingRecording?coachOpeningRecordingLine(personaId,locale,['v8','v12'].includes(version)?'contact-first':'topic-first'):['v7','v11'].includes(version)?coachSessionOpeningLine(personaId,locale):(intro?.text||coachOpeningIntro(personaId,locale))
    if(!introduction||introduction.length>900)
      throw new AppError('MY_COACH_INTRO_INVALID',400)
    const config=getAppConfig()
    const useRecordedGreeting=specialistRecording||moduleRecording||merlinRevision||openingRecording||url.search==='?v=2'||url.search==='?v=3'||url.search==='?v=4'||url.search==='?v=5'||url.search==='?v=6'||url.search==='?v=7'
    if(useRecordedGreeting){
      // Storage failure must not be interpreted as a cache miss: that would
      // trigger paid TTS again on every transient outage.
      let saved
      try{saved=await readSavedCoachGreeting(config,personaId,locale,fetch,
        request.headers.get('range'),version)}
      catch{throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)}
      if(saved)return storedAudioResponse(saved)
      if(archiveOnly)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
    }

    // Cached public MP3s are playable everywhere. Creating an uncached Clarity
    // opening uses the free provider only in its eligible ingress region.
    if((openingRecording||moduleRecording||specialistRecording)&&(process.env.VERCEL!=='1'||!mayRenderPublicGeminiAudio(geolocation(request).country)))
      throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)

    // Never record a new voice into Caesar's obsolete v2 cache key.
    if(personaId==='caesar'&&!['v5','v7','v8','v9','v14'].includes(version))throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
    // Freeze each selected public RU/EN Gemini voice into a real MP3. Only the
    // fixed editorial greeting leaves the server, never a visitor's words.
    // Reuse the existing Free-tier approval/key and shared 24/day TTS budget;
    // no Paid fallback, voice substitution, or repeated synthesis on cache hits.
    const voiceName=specialistRecording?approvedGeminiVoice(personaId,locale):moduleRecording?intro?.approvedVoice:useRecordedGreeting?(personaId==='merlin'&&locale==='ru'&&!merlinRevision&&version!=='v14'?'Sadaltager':locale==='en'&&!['v4','v6','v7','v8','v9','v14'].includes(version)&&Object.hasOwn(LEGACY_EN_GREETING_VOICES,personaId)?LEGACY_EN_GREETING_VOICES[personaId]:locale==='ru'&&version==='v2'&&personaId==='alex'?'Alnilam':locale==='ru'&&version==='v2'&&personaId==='max'?'Orus':approvedGeminiVoice(personaId,locale)):null
    const gemini=voiceName?geminiCoachTtsConfig(process.env,'gemini_tts_free'):null
    if(gemini){
      let input
      try{
        input=normalizeGeminiCoachTtsInput({provider:'gemini_tts_free',locale,personaId,
          voiceName,text:coachSpokenText(introduction).text,
          voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true},{preserveRecordedVoice:true})
      }catch{throw new AppError('MY_COACH_INTRO_INVALID',400)}
      if(moduleRecording)await consumeRate(config,{op:'my-coach-'+personaId+'-'+version+'-'+locale},1,86400)
      await consumeRate(config,{op:'my-coach-gemini-public-intro-minute'},3,60)
      await consumeRate(config,{op:'my-coach-gemini_tts_free-global-day'},24,86400)
      let audio
      try{
        const wav=await synthesizeGeminiCoachTts({config:gemini,input,
          signal:AbortSignal.any([request.signal,AbortSignal.timeout(30000)])})
        audio=await encodeCoachGreetingMp3(wav,{signal:request.signal})
      }catch{throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)}
      return await persistGreeting(config,personaId,locale,audio,version)
    }
    // New approved versioned greetings must be Gemini, never a substituted voice.
    if(specialistRecording||moduleRecording||openingRecording||voiceName||(personaId==='caesar'&&version!=='v7')||version==='v3'||version==='v4'||version==='v5'||version==='v6')throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)

    // Google is the owner-approved long-term voice ONLY when every existing
    // GCP project, billing, consent and service-account flag is configured.
    // This serves a fixed authored introduction, never any visitor's words.
    // Public/unauthenticated Play shares the private route's atomic global
    // limit: 40 * 500 * 31 = 620k maximum monthly characters across BOTH.
    const chirp=googleChirpConfig()
    if(chirp){
      let input
      try{
        input=normalizeGoogleChirpInput({provider:GOOGLE_PROVIDER,locale,personaId,
          text:coachSpokenText(introduction).text,voiceConsent:true,cloudVoiceConsent:true})
      }catch{throw new AppError('MY_COACH_INTRO_INVALID',400)}
      // 24 fixed greetings can warm the CDN without exhausting the 40/day
      // shared Google budget. Never silently fall back to Fish on Google error.
      await consumeRate(config,{op:'my-coach-google-public-intro-minute'},12,60)
      await consumeRate(config,{op:'my-coach-google-public-intro-day'},24,86400)
      await consumeRate(config,{op:'my-coach-google-global'},GOOGLE_TTS_GLOBAL_DAILY_LIMIT,86400)
      let audio
      try{
        audio=await synthesizeGoogleChirp({config:chirp,input,
          signal:AbortSignal.any([request.signal,AbortSignal.timeout(19000)])})
      }catch{throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)}
      if(useRecordedGreeting)return await persistGreeting(config,personaId,locale,audio,version)
      return new NextResponse(audio,{status:200,headers:{
        ...CACHE_HEADERS,'Content-Length':String(audio.length)}})
    }

    const referenceId=myCoachFishVoice(personaId,locale)
    if(!referenceId)throw new AppError('MY_COACH_NATIVE_VOICE_NOT_APPROVED',503)
    const vendor=myCoachFishConfig()
    if(!vendor)throw new AppError('MY_COACH_NATURAL_VOICE_UNAVAILABLE',503)
    // Atomic DB limits on origin (uncached) requests, never per audio chunk.
    await consumeRate(config,{op:'my-coach-public-intro-minute'},12,60)
    await consumeRate(config,{op:'my-coach-public-intro-global-day'},40,86400)
    let upstream
    try{
      upstream=await fetch('https://api.fish.audio/v1/tts',{
        method:'POST',cache:'no-store',
        signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)]),
        headers:{Authorization:`Bearer ${vendor.key}`,
          'Content-Type':'application/json',Accept:'audio/mpeg',model:vendor.model},
        body:JSON.stringify({text:introduction,format:'mp3',reference_id:referenceId,
          latency:'low',chunk_length:100,
          ...(myCoachFishProsody(personaId,locale)?{prosody:myCoachFishProsody(personaId,locale)}:{})}),
      })
    }catch{throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)}
    const type=upstream.headers.get('content-type')||''
    if(!upstream.ok||!upstream.body||
      (!type.startsWith('audio/')&&!type.startsWith('application/octet-stream')))
      throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
    if(useRecordedGreeting){
      // Buffer exactly once to make an immutable MP3 before replying. Every
      // later visit streams it directly from Storage (no vendor call/XP).
      let audio
      try{audio=Buffer.from(await upstream.arrayBuffer())}
      catch{throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)}
      return await persistGreeting(config,personaId,locale,audio,version)
    }
    // Keep existing legacy v=1 streaming untouched.
    return new NextResponse(upstream.body,{status:200,headers:CACHE_HEADERS})
  }catch(error){
    const safe=safeError(error)
    return NextResponse.json({error:safe.code},{status:safe.status,headers:{
      'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'
    }})
  }
}
