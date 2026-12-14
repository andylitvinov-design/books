import {NextResponse} from 'next/server'
import {createHash} from 'node:crypto'
import {geolocation} from '@vercel/functions'
import {getAppConfig} from '@/lib/app/config'
import {consumeRate} from '@/lib/app/database'
import {safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {mayRenderPublicGeminiAudio} from '@/lib/coaching/gemini-public-audio-regions.mjs'
import {profileMeditationPart,TEMPLE_GAPS_SECONDS,profileMeditationVoiceDirection,PROFILE_MEDITATION_EDITION,PROFILE_MEDITATION_AUDIO_REVISION,PROFILE_MEDITATION_GAPS_SECONDS} from '@/lib/coaching/coach-profile-meditations.mjs'
import {archivedProfileMeditation,ARCHIVED_PROFILE_MEDITATION_EDITION} from '@/lib/coaching/coach-profile-meditation-archive.mjs'
import {checkedTempleReturn,composeProfileMeditationWav} from '@/lib/coaching/coach-profile-meditation-audio.mjs'
import {approvedGeminiVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {geminiCoachTtsConfig,normalizeGeminiCoachTtsInput,synthesizeGeminiCoachTts} from '@/lib/coaching/gemini-coach-tts.mjs'
import {readSavedCoachGreeting,saveCoachGreetingOnce,isMp3Bytes} from '@/lib/coaching/coach-greeting-mp3-store.mjs'
import {encodeCoachGreetingMp3,encodeCoachProfileMeditationMp3} from '@/lib/coaching/coach-greeting-mp3.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=60
const headers={'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=300, s-maxage=86400','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Accept-Ranges':'bytes'}
function storedResponse(saved){
 const h={...headers}
 for(const k of ['content-length','content-range']){const value=saved.headers.get(k);if(value)h[k]=value}
 if(saved.status===416)return new NextResponse(null,{status:416,headers:{...h,'Cache-Control':'no-store'}})
 return new NextResponse(saved.body,{status:saved.status,headers:h})
}
// Only immutable authored instructions are eligible. No visitor text, microphone,
// paid fallback, private conversation, dynamic speech permission, or new bucket.
export async function GET(request,{params}){
 let recordingStage
 try{
  if(request.headers.get('sec-fetch-site')==='cross-site')throw new AppError('PRACTICE_AUDIO_INVALID',403)
  const {locale,coach,track}=await params
  const url=new URL(request.url),part=url.searchParams.get('part')
  const edition=url.searchParams.get('edition')
  if(edition!==PROFILE_MEDITATION_EDITION){
   if(edition!==ARCHIVED_PROFILE_MEDITATION_EDITION||track!=='rest-01'||url.searchParams.size!==1)
    throw new AppError('PRACTICE_AUDIO_INVALID',400)
   const archive=archivedProfileMeditation(locale,coach)
   if(!archive)throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',404)
   const stored=await readSavedCoachGreeting(getAppConfig(),coach,locale,fetch,request.headers.get('range'),archive.version)
   if(!stored)throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',404)
   return storedResponse(stored)
  }
  const cachedOnly=url.searchParams.get('cached')==='1'
  const item=profileMeditationPart(locale,coach,track,part)
  const expectedParams=1+Number(part!==null)+Number(cachedOnly)
  if(!item||url.searchParams.size!==expectedParams)throw new AppError('PRACTICE_AUDIO_INVALID',400)
  const voiceName=item.audioHref?approvedGeminiVoice(coach,locale):null
  if(!voiceName)throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',404)
  const temple=Boolean(item.temple?.recording)
  const style=profileMeditationVoiceDirection(coach,locale,voiceName,temple)
  if(!style)throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',404)
  const timing=temple?[item.temple.edition,item.temple.recording.edition,item.temple.recording.scenarioId,part??'hymn',part==='return'?[]:TEMPLE_GAPS_SECONDS]:PROFILE_MEDITATION_GAPS_SECONDS
  const version=PROFILE_MEDITATION_EDITION+'-'+createHash('sha256').update(JSON.stringify([PROFILE_MEDITATION_EDITION,PROFILE_MEDITATION_AUDIO_REVISION,locale,coach,track,voiceName,item.segments,style,timing])).digest('hex')
  const config=getAppConfig()
  const cached=await readSavedCoachGreeting(config,coach,locale,fetch,request.headers.get('range'),version)
  if(cached)return storedResponse(cached)
  // Feed navigation is playback-only; do not reserve quota or synthesize on a miss.
  if(cachedOnly)throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',404)
  if(process.env.VERCEL!=='1'||!mayRenderPublicGeminiAudio(geolocation(request).country))throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)
  const vendor=geminiCoachTtsConfig(process.env,'gemini_tts_free')
  if(!vendor||['HH_GEMINI_PAID_API_KEY','HH_GEMINI_API_KEY_Paid','HH_GEMINI_PRIVATE_API_KEY'].some(k=>process.env[k]&&process.env[k]===vendor.apiKey))throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)
  // This is a profile track, never a module's special recorded greeting.
  // Use normal voice admission and require the selected identity to survive normalization.
  const inputs=item.segments.map(text=>normalizeGeminiCoachTtsInput({provider:'gemini_tts_free',locale,personaId:coach,voiceName,text,voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true}))
  if(inputs.some(input=>input.voiceName!==voiceName))throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',404)
  // Reserve every actual call using the same shared rate limits before synthesis.
  for(let i=0;i<inputs.length;i++){
   await consumeRate(config,{op:'my-coach-gemini-public-intro-minute'},3,60)
   await consumeRate(config,{op:'my-coach-gemini_tts_free-global-day'},24,86400)
  }
  const signal=AbortSignal.any([request.signal,AbortSignal.timeout(30000)])
  // Existing trusted server settings are used; no client-supplied voice mode.
  const settings=temple?{trustedProgramSettings:{type:'temple-meditation'}}:{trustedProgramSettings:{type:'profile-meditation'}}
  recordingStage='synthesis'
  const clips=await Promise.all(inputs.map(input=>synthesizeGeminiCoachTts({config:vendor,input,signal,...settings})))
  recordingStage='encoding'
  const audio=part==='return'
   ?await encodeCoachGreetingMp3(checkedTempleReturn(clips[0],item.segments[0]),{signal:request.signal})
   :await encodeCoachProfileMeditationMp3(temple?composeProfileMeditationWav(clips,item.segments,{temple:true}):composeProfileMeditationWav(clips,item.segments),{signal:request.signal})
  if(!isMp3Bytes(audio))throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)
  recordingStage='archive'
  const saved=await saveCoachGreetingOnce(config,coach,locale,audio,fetch,version)
  if(!saved.created){const first=await readSavedCoachGreeting(config,coach,locale,fetch,request.headers.get('range'),version);if(first)return storedResponse(first);throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)}
  // Range requests are normal on iOS: serve the canonical stored range.
  if(request.headers.get('range')){const first=await readSavedCoachGreeting(config,coach,locale,fetch,request.headers.get('range'),version);if(first)return storedResponse(first);throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)}
  return new NextResponse(audio,{status:200,headers:{...headers,'Content-Length':String(audio.length)}})
 }catch(error){
  const safe=safeError(error)
  if(recordingStage&&safe.status===503&&!request.signal.aborted)
   console.warn('HH_PROFILE_MEDITATION_RECORDING_FAILED',recordingStage)
  return NextResponse.json({error:safe.code},{status:safe.status,headers:{'Cache-Control':'no-store'}})
 }
}
