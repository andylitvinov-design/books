import {NextResponse} from 'next/server'
import {createHash} from 'node:crypto'
import {geolocation} from '@vercel/functions'
import {getAppConfig} from '@/lib/app/config'
import {consumeRate} from '@/lib/app/database'
import {safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {mayRenderPublicGeminiAudio} from '@/lib/coaching/gemini-public-audio-regions.mjs'
import {approvedGeminiVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {geminiCoachTtsConfig,normalizeGeminiCoachTtsInput,synthesizeGeminiCoachTts} from '@/lib/coaching/gemini-coach-tts.mjs'
import {readSavedCoachGreeting,saveCoachGreetingOnce,isMp3Bytes} from '@/lib/coaching/coach-greeting-mp3-store.mjs'
import {encodeCoachGreetingMp3} from '@/lib/coaching/coach-greeting-mp3.mjs'
import {discoveryCoachCue} from '@/lib/app/discovery-coach-audio-cues.mjs'
import {discoveryAudioParts,DISCOVERY_AUDIO_EDITION} from '@/lib/app/discovery-coach-profile.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=60
const sha=text=>createHash('sha256').update(text).digest('hex')
const headers={'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=300, s-maxage=86400','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Accept-Ranges':'bytes'}
function storedResponse(saved){
 const h={...headers}
 for(const k of ['content-length','content-range']){const value=saved.headers.get(k);if(value)h[k]=value}
 if(saved.status===416)return new NextResponse(null,{status:416,headers:{...h,'Cache-Control':'no-store'}})
 return new NextResponse(saved.body,{status:saved.status,headers:h})
}
// Immutable course cues only. No microphone, user answers, results, account IDs,
// private history, caller-selected voice, paid fallback or clinical test text.
export async function GET(request){
 try{
  const query=new URL(request.url).searchParams
  const keys=['edition','id','locale','coach','part','hash']
  if(request.headers.get('sec-fetch-site')==='cross-site'||query.size!==keys.length||keys.some(k=>query.getAll(k).length!==1)||query.get('edition')!==DISCOVERY_AUDIO_EDITION)throw new AppError('DISCOVERY_AUDIO_INVALID',400)
  const id=query.get('id'),locale=query.get('locale'),coach=query.get('coach'),index=query.get('part'),hash=query.get('hash')
  const cue=discoveryCoachCue(id,locale),voiceName=approvedGeminiVoice(coach,locale)
  if(!cue||cue.coachId!==coach||!voiceName||!/^(?:[0-9]|1[0-5])$/.test(index)||sha(cue.text)!==hash)throw new AppError('DISCOVERY_AUDIO_UNAVAILABLE',404)
  const part=discoveryAudioParts(cue.text)[Number(index)]
  if(!part)throw new AppError('DISCOVERY_AUDIO_UNAVAILABLE',404)
  const version='discovery-v1-'+sha(JSON.stringify([DISCOVERY_AUDIO_EDITION,locale,coach,voiceName,part]))
  const config=getAppConfig(),range=request.headers.get('range')
  const cached=await readSavedCoachGreeting(config,coach,locale,fetch,range,version)
  if(cached)return storedResponse(cached)
  if(process.env.VERCEL!=='1'||!mayRenderPublicGeminiAudio(geolocation(request).country))throw new AppError('DISCOVERY_AUDIO_UNAVAILABLE',503)
  const vendor=geminiCoachTtsConfig(process.env,'gemini_tts_free')
  if(!vendor||['HH_GEMINI_PAID_API_KEY','HH_GEMINI_API_KEY_Paid','HH_GEMINI_PRIVATE_API_KEY'].some(k=>process.env[k]&&process.env[k]===vendor.apiKey))throw new AppError('DISCOVERY_AUDIO_UNAVAILABLE',503)
  const input=normalizeGeminiCoachTtsInput({provider:'gemini_tts_free',locale,personaId:coach,voiceName,text:part,voiceConsent:true,cloudVoiceConsent:true,trainingUseConsent:true},{preserveRecordedVoice:true})
  await consumeRate(config,{op:'my-coach-gemini-public-intro-minute'},3,60)
  await consumeRate(config,{op:'my-coach-gemini_tts_free-global-day'},24,86400)
  const wav=await synthesizeGeminiCoachTts({config:vendor,input,signal:AbortSignal.any([request.signal,AbortSignal.timeout(30000)])})
  const audio=await encodeCoachGreetingMp3(wav,{signal:request.signal})
  if(!isMp3Bytes(audio))throw new AppError('DISCOVERY_AUDIO_UNAVAILABLE',503)
  const saved=await saveCoachGreetingOnce(config,coach,locale,audio,fetch,version)
  if(!saved.created||range){const first=await readSavedCoachGreeting(config,coach,locale,fetch,range,version);if(first)return storedResponse(first);throw new AppError('DISCOVERY_AUDIO_UNAVAILABLE',503)}
  return new NextResponse(audio,{status:200,headers:{...headers,'Content-Length':String(audio.length)}})
 }catch(error){const safe=safeError(error);return NextResponse.json({error:safe.code},{status:safe.status,headers:{'Cache-Control':'no-store'}})}
}
