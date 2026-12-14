// Fixed historical recitation. No arbitrary text, voices, autoplay or public render.
import {NextResponse} from 'next/server'
import {geolocation} from '@vercel/functions'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {getAppConfig} from '@/lib/app/config'
import {consumeHistoricalRaRecordingRates} from '@/lib/app/database'
import {safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {mayRenderPublicGeminiAudio} from '@/lib/coaching/gemini-public-audio-regions.mjs'
import {readSavedCoachGreeting,saveCoachGreetingOnce} from '@/lib/coaching/coach-greeting-mp3-store.mjs'
import {geminiCoachTtsConfig,synthesizeGeminiCoachEditorialClip} from '@/lib/coaching/gemini-coach-tts.mjs'
import {coachEditorialRecording,HISTORICAL_RA_RECORDING_ID} from '@/lib/coaching/coach-editorial-recordings.mjs'
import {composeShortEditorialRecording} from '@/lib/coaching/coach-editorial-recording-audio.mjs'
import {encodeShortEditorialRecordingMp3} from '@/lib/coaching/coach-greeting-mp3.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=60
const ORIGIN='https://holistichouse.vercel.app'
const PATH='/api/coaching/intro/ru/'+HISTORICAL_RA_RECORDING_ID
const headers={'Cache-Control':'private, no-store','Vary':'Cookie, Authorization',
 'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}
function fail(code,status){throw new AppError(code,status)}
function errorResponse(error){
 const safe=safeError(error)
 return NextResponse.json({error:safe.code},{status:safe.status,headers})
}
function archived(stored){
 const responseHeaders={...headers,'Accept-Ranges':'bytes'}
 for(const name of ['content-length','content-range']){
  const value=stored.headers.get(name);if(value)responseHeaders[name]=value
 }
 if(stored.status!==416)responseHeaders['Content-Type']='audio/mpeg'
 return new NextResponse(stored.status===416?null:stored.body,{status:stored.status,headers:responseHeaders})
}
async function loadRecord(config,item,range=null){
 try{return await readSavedCoachGreeting(config,item.personaId,'ru',fetch,range,item.version)}
 catch{fail('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)}
}
async function admit(request,write){
 const url=new URL(request.url)
 if(url.pathname!==PATH||url.search||request.headers.get('sec-fetch-site')==='cross-site'||
    (write&&request.headers.get('origin')!==ORIGIN)||!await requireAdminRequest())
  fail('MY_COACH_INTRO_RECORDING_UNAVAILABLE',write?403:404)
 const item=coachEditorialRecording(HISTORICAL_RA_RECORDING_ID,'ru')
 if(!item)fail('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
 return item
}
export async function GET(request){
 try{
  const item=await admit(request,false)
  const saved=await loadRecord(getAppConfig(),item,request.headers.get('range'))
  if(!saved)fail('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
  return archived(saved)
 }catch(error){return errorResponse(error)}
}
export async function POST(request){
 try{
  const item=await admit(request,true),config=getAppConfig()
  const prior=await loadRecord(config,item)
  if(prior)return archived(prior)
  if(process.env.VERCEL!=='1'||!mayRenderPublicGeminiAudio(geolocation(request).country))
   fail('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
  const vendor=geminiCoachTtsConfig(process.env,'gemini_tts_free')
  if(!vendor||['HH_GEMINI_PAID_API_KEY','HH_GEMINI_API_KEY_Paid','HH_GEMINI_PRIVATE_API_KEY'].some(k=>process.env[k]&&process.env[k]===vendor.apiKey))
   fail('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
  await consumeHistoricalRaRecordingRates(config)
  let audio
  try{
   const signal=AbortSignal.any([request.signal,AbortSignal.timeout(30000)])
   const clips=await Promise.all(item.segments.map((_,index)=>synthesizeGeminiCoachEditorialClip({config:vendor,id:item.id,locale:'ru',index,signal})))
   audio=await encodeShortEditorialRecordingMp3(composeShortEditorialRecording(clips,item.id,'ru'),{signal:request.signal})
  }catch{fail('MY_COACH_INTRO_TTS_UNAVAILABLE',503)}
  try{
   const stored=await saveCoachGreetingOnce(config,item.personaId,'ru',audio,fetch,item.version)
   if(stored.created)return new NextResponse(audio,{status:200,headers:{...headers,'Content-Type':'audio/mpeg','Content-Length':String(audio.length)}})
  }catch{fail('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)}
  const canonical=await loadRecord(config,item)
  if(!canonical)fail('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)
  return archived(canonical)
 }catch(error){return errorResponse(error)}
}
