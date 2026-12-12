import {resolveDreamNarration,DREAM_RECORDED_VOICE_VERSION} from '@/lib/coaching/new-year-dream-guidance.mjs'
import {COACH_MEDITATION_VOICE_VERSION} from '@/lib/coaching/coach-live-voice-profiles.mjs'
import {NextResponse} from 'next/server'
import {createHash} from 'node:crypto'
import {geolocation} from '@vercel/functions'
import {getAppConfig} from '@/lib/app/config'
import {consumeRate} from '@/lib/app/database'
import {safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {mayRenderPublicGeminiAudio} from '@/lib/coaching/gemini-public-audio-regions.mjs'
import {expressSessionPractice} from '@/lib/coaching/express-relax-practice.mjs'
import {approvedGeminiVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {geminiCoachTtsConfig,normalizeGeminiCoachTtsInput,synthesizeGeminiCoachTts} from '@/lib/coaching/gemini-coach-tts.mjs'
import {readSavedCoachGreeting,saveCoachGreetingOnce,isMp3Bytes} from '@/lib/coaching/coach-greeting-mp3-store.mjs'
import {encodeCoachGreetingMp3} from '@/lib/coaching/coach-greeting-mp3.mjs'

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
 try{
  if(request.headers.get('sec-fetch-site')==='cross-site')throw new AppError('PRACTICE_AUDIO_INVALID',403)
  const {locale,coach,slide}=await params
  const url=new URL(request.url),edition=url.searchParams.get('edition')
  if(url.searchParams.size!==1||url.searchParams.getAll('edition').length!==1)throw new AppError('PRACTICE_AUDIO_INVALID',400)
  const dream=resolveDreamNarration(locale,coach,slide,edition)
  const practice=dream?null:expressSessionPractice(locale,coach)
  if(!dream&&(!practice||edition!==practice.edition))throw new AppError('PRACTICE_AUDIO_INVALID',400)
  const item=dream?{instruction:dream.text}:practice.slides.find(s=>s.id===slide),voiceName=approvedGeminiVoice(coach,locale)
  if(!item||!voiceName||dream&&dream.voiceName!==voiceName)throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',404)
  const version=(dream?'dream-practice-v1-':'practice-v1-')+createHash('sha256').update(JSON.stringify([edition,locale,coach,slide,voiceName,item.instruction,...(dream?[COACH_MEDITATION_VOICE_VERSION,DREAM_RECORDED_VOICE_VERSION]:[])])).digest('hex')
  const config=getAppConfig()
  const cached=await readSavedCoachGreeting(config,coach,locale,fetch,request.headers.get('range'),version)
  if(cached)return storedResponse(cached)
  if(process.env.VERCEL!=='1'||!mayRenderPublicGeminiAudio(geolocation(request).country))throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)
  const vendor=geminiCoachTtsConfig(process.env,'gemini_tts_free')
  if(!vendor||['HH_GEMINI_PAID_API_KEY','HH_GEMINI_API_KEY_Paid','HH_GEMINI_PRIVATE_API_KEY'].some(k=>process.env[k]&&process.env[k]===vendor.apiKey))throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)
  const input=normalizeGeminiCoachTtsInput({provider:'gemini_tts_free',locale,personaId:coach,voiceName,text:item.instruction,voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true},{preserveRecordedVoice:true})
  await consumeRate(config,{op:'my-coach-gemini-public-intro-minute'},3,60)
  await consumeRate(config,{op:'my-coach-gemini_tts_free-global-day'},24,86400)
  const wav=await synthesizeGeminiCoachTts({config:vendor,input,signal:AbortSignal.any([request.signal,AbortSignal.timeout(30000)]),...(dream?{trustedMeditation:true,trustedProgramSettings:{type:'therapy'}}:{})})
  const audio=await encodeCoachGreetingMp3(wav,{signal:request.signal})
  if(!isMp3Bytes(audio))throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)
  const saved=await saveCoachGreetingOnce(config,coach,locale,audio,fetch,version)
  if(!saved.created){const first=await readSavedCoachGreeting(config,coach,locale,fetch,request.headers.get('range'),version);if(first)return storedResponse(first);throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)}
  // Range requests are normal on iOS: serve the canonical stored range.
  if(request.headers.get('range')){const first=await readSavedCoachGreeting(config,coach,locale,fetch,request.headers.get('range'),version);if(first)return storedResponse(first);throw new AppError('PRACTICE_AUDIO_UNAVAILABLE',503)}
  return new NextResponse(audio,{status:200,headers:{...headers,'Content-Length':String(audio.length)}})
 }catch(error){const safe=safeError(error);return NextResponse.json({error:safe.code},{status:safe.status,headers:{'Cache-Control':'no-store'}})}
}
