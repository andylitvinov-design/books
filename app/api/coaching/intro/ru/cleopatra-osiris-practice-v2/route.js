import {NextResponse} from 'next/server'
import {geolocation} from '@vercel/functions'
import {requireAdminRequest} from '@/lib/prescriptions/admin'
import {getAppConfig} from '@/lib/app/config'
import {operationHash} from '@/lib/app/crypto'
import {transaction} from '@/lib/app/database'
import {safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {mayRenderPublicGeminiAudio} from '@/lib/coaching/gemini-public-audio-regions.mjs'
import {readSavedCoachGreeting,saveCoachGreetingOnce} from '@/lib/coaching/coach-greeting-mp3-store.mjs'
import {geminiCoachTtsConfig,synthesizeOsirisPracticeClip} from '@/lib/coaching/gemini-coach-tts.mjs'
import {osirisPracticeRecording,OSIRIS_RECORDING_ID} from '@/lib/coaching/cleopatra-osiris-recording.mjs'
import {composeCompactTemplePracticeWav} from '@/lib/coaching/coach-profile-meditation-audio.mjs'
import {encodeCompactTemplePracticeMp3} from '@/lib/coaching/coach-greeting-mp3.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=60
const ORIGIN='https://holistichouse.vercel.app'
const PATH='/api/coaching/intro/ru/'+OSIRIS_RECORDING_ID
const headers={'Cache-Control':'private, no-store','Vary':'Cookie, Authorization',
 'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}

async function reserveRecording(config){
 // One ticket plus the shared allowance for the three exact provider calls.
 // Commit as one transaction, so an exhausted quota does not burn the ticket.
 const rows=[['my-coach-editorial-'+OSIRIS_RECORDING_ID+'-ru',1,86400],
  ...Array.from({length:3},()=>[
   ['my-coach-gemini-public-intro-minute',3,60],
   ['my-coach-gemini_tts_free-global-day',24,86400],
  ]).flat()]
 await transaction(config,null,async db=>{
  for(const [op,limit,seconds] of rows){
   const result=await db.query('select app_private.consume_rate($1,$2,$3) as ok',[
    operationHash({op},config),limit,seconds])
   if(!result.rows[0]?.ok)throw new AppError('RATE_LIMITED',429)
  }
 },{inbox:true,practitionerId:'246aa1a3-a371-5a83-9f4b-cd23ff027a76'})
}

function archived(saved){
 const h={...headers,'Accept-Ranges':'bytes'}
 for(const k of ['content-length','content-range']){
  const value=saved.headers.get(k);if(value)h[k]=value
 }
 if(saved.status!==416)h['Content-Type']='audio/mpeg'
 return new NextResponse(saved.status===416?null:saved.body,{status:saved.status,headers:h})
}

async function processRecording(request,write){
 try{
  const url=new URL(request.url)
  if(url.pathname!==PATH||url.search||request.headers.get('sec-fetch-site')==='cross-site'||
     (write&&(request.headers.get('origin')!==ORIGIN||url.origin!==ORIGIN||request.body!==null||request.headers.has('range')))||
     !await requireAdminRequest())
   throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',write?403:404)
  const item=osirisPracticeRecording()
  if(!item)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
  const config=getAppConfig()
  let prior
  try{
   prior=await readSavedCoachGreeting(config,item.personaId,item.locale,fetch,request.headers.get('range'),item.version)
  }catch{throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)}
  if(prior)return archived(prior)
  if(!write)throw new AppError('MY_COACH_INTRO_RECORDING_UNAVAILABLE',404)
  if(process.env.VERCEL!=='1'||!mayRenderPublicGeminiAudio(geolocation(request).country))
   throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
  const vendor=geminiCoachTtsConfig(process.env,'gemini_tts_free')
  if(!vendor||['HH_GEMINI_PAID_API_KEY','HH_GEMINI_API_KEY_Paid','HH_GEMINI_PRIVATE_API_KEY'].some(k=>process.env[k]&&process.env[k]===vendor.apiKey))
   throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)
  await reserveRecording(config)
  let audio
  try{
   const signal=AbortSignal.any([request.signal,AbortSignal.timeout(30000)])
   const phases=await Promise.all(item.segments.map(async (text,index)=>({
    text,clips:[await synthesizeOsirisPracticeClip({config:vendor,index,signal})],
   })))
   audio=await encodeCompactTemplePracticeMp3(composeCompactTemplePracticeWav(phases),{signal:request.signal})
  }catch{throw new AppError('MY_COACH_INTRO_TTS_UNAVAILABLE',503)}
  try{
   const saved=await saveCoachGreetingOnce(config,item.personaId,item.locale,audio,fetch,item.version)
   if(saved.created)return new NextResponse(audio,{status:200,headers:{
    ...headers,'Content-Type':'audio/mpeg','Content-Length':String(audio.length),
   }})
   const first=await readSavedCoachGreeting(config,item.personaId,item.locale,fetch,null,item.version)
   if(first)return archived(first)
  }catch{throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)}
  throw new AppError('MY_COACH_INTRO_STORAGE_UNAVAILABLE',503)
 }catch(error){
  const safe=safeError(error)
  return NextResponse.json({error:safe.code},{status:safe.status,headers})
 }
}
export async function GET(request){return processRecording(request,false)}
export async function POST(request){return processRecording(request,true)}
