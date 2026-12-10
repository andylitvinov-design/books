import {NextResponse} from 'next/server'
import {experimental_upgradeWebSocket,getDeadline} from '@vercel/functions'
import WebSocket from 'ws'
import {randomUUID} from 'node:crypto'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {consumeRate,consumeRateBatch} from '@/lib/app/database'
import {createDreamsLiveRepository} from '@/lib/app/daybook-journal'
import {readSavedCoachSkillInstruction} from '@/lib/app/coach-skill-policy'
import {readPublishedCoachLiveVoice} from '@/lib/app/coach-live-voice-editorial'
import {geminiCoachDreamsIntroConfig,GEMINI_LIVE_PRIVATE_WEBSOCKET} from '@/lib/coaching/gemini-live-provider.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {bindExpressRelay} from '@/lib/coaching/coach-express-relay.mjs'
import {dreamsLiveCoach,dreamsLivePrompt,dreamsLiveBackground,DREAMS_LIVE_SEGMENT_SECONDS} from '@/lib/coaching/dreams-balance-live.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=800
const schema='HH_DREAMS_INTRO_LIVE_V1'
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v)
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
const unavailable=()=>new AppError('DREAMS_INTRO_LIVE_UNAVAILABLE',503)
const bad=()=>new AppError('INVALID_BODY',400)
const privateProvider=()=>geminiCoachDreamsIntroConfig(process.env)
function response(auth,value){return auth.apply(NextResponse.json({schema,...value},{headers:PRIVATE_HEADERS}))}
function failure(auth,error){const safe=safeError(error),r=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS});return auth?auth.apply(r):r}
function readEntry(raw,actor){
 const text=typeof raw==='string'?raw:Buffer.isBuffer(raw)?raw.toString('utf8'):null
 if(!text||text.length>4096)throw unavailable()
 const p=JSON.parse(text)
 if(!exact(p,['type','accountId','sessionId','personaId','locale','consent','voiceConsent','storageConsent'])||
 p.type!=='hh_dreams_enter'||p.accountId!==actor.id||!uuid(p.sessionId)||!dreamsLiveCoach(p.personaId,p.locale)||
 p.consent!==true||p.voiceConsent!==true||p.storageConsent!==true)throw unavailable()
 return p
}
export async function POST(request){
 let auth
 try{
  const config=getAppConfig()
  requireSameOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
  if(new URL(request.url).search)throw bad()
  await consumeRate(config,{op:'dreams-intro-write',actor:actor.id},20,3600)
  const body=await readBody(request,4096),repo=createDreamsLiveRepository(config)
  if(body.action==='prepare'){
   if(!exact(body,['action','personaId','locale','timezone','mode','previousId','previousRevision','voiceConsent','storageConsent'])||
    !dreamsLiveCoach(body.personaId,body.locale)||typeof body.timezone!=='string'||body.timezone.length>100||
    !['start','continue','restart'].includes(body.mode)||body.voiceConsent!==true||body.storageConsent!==true||
    (body.mode==='start'?(body.previousId!==null||body.previousRevision!==null):(!uuid(body.previousId)||!Number.isSafeInteger(body.previousRevision)||body.previousRevision<1)))throw bad()
   if(!privateProvider())throw unavailable()
   return response(auth,await repo.prepare(actor,body))
  }
  if(body.action==='review'){
   if(!exact(body,['action','id','revision','consent'])||!uuid(body.id)||!Number.isSafeInteger(body.revision)||body.revision<1||body.consent!==true)throw bad()
   return response(auth,await repo.review(actor,body))
  }
  throw bad()
 }catch(error){return failure(auth,error)}
}
export async function GET(request){
 let auth
 try{
  const config=getAppConfig(),upgrade=request.headers.get('upgrade')?.toLowerCase()==='websocket',params=new URL(request.url).searchParams
  if(upgrade?params.size!==0:(params.size>1||[...params.keys()].some(k=>k!=='id')||(params.has('id')&&!uuid(params.get('id')))))throw bad()
  if(upgrade)requireSameOrigin(request,config);else requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified(),repo=createDreamsLiveRepository(config)
  if(!upgrade){
   if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
   await consumeRate(config,{op:'dreams-intro-read',actor:actor.id},90,60)
   return response(auth,{ready:Boolean(privateProvider()),...await repo.preview(actor,params.get('id'))})
  }
  const providerConfig=privateProvider()
  if(!providerConfig)throw unavailable()
  const deadline=Math.min(Date.now()+maxDuration*1000,getDeadline()?.getTime()??Infinity)-30000
  if(deadline-Date.now()<45000)throw unavailable()
  await consumeRate(config,{op:'dreams-intro-upgrade',actor:actor.id},6,3600)
  return await experimental_upgradeWebSocket(client=>{
   let accepted=false,closed=false
   const fail=()=>{if(closed)return;closed=true;clearTimeout(timer);try{client.send(JSON.stringify({type:'hh_express_unavailable'}))}catch{};try{client.close(1008,'entry rejected')}catch{}}
   const timer=setTimeout(fail,10000)
   client.on('error',fail);client.on('close',()=>{closed=true;clearTimeout(timer)})
   client.once('message',async raw=>{
    if(accepted||closed)return
    accepted=true
    let upstream,scope=null
    try{
     const entry=readEntry(raw,actor),voice=lockedCoachSessionVoice(entry.personaId,entry.locale)
     const [skillInstruction,voiceProfile]=await Promise.all([
      readSavedCoachSkillInstruction(config,actor,entry.personaId,'balanced',entry.locale),
      readPublishedCoachLiveVoice(config,actor,entry.personaId,entry.locale),
     ])
     if(!voice||!skillInstruction)throw unavailable()
     await consumeRateBatch(config,[
      {bucket:{op:'analysis-hour',actor:actor.id},limit:2,seconds:3600},
      {bucket:{op:'analysis-day',actor:actor.id},limit:6,seconds:86400},
      {bucket:{op:'analysis-paid-pilot-day-v1'},limit:10,seconds:86400},
     ])
     if(closed||client.readyState!==1||deadline-Date.now()<30000)throw unavailable()
     scope={id:entry.sessionId,personaId:entry.personaId,locale:entry.locale,leaseId:randomUUID()}
     const claim=await repo.lease(actor,scope,'claim')
     if(closed||client.readyState!==1)throw unavailable()
     const instruction=dreamsLivePrompt(claim.record,claim.template,skillInstruction,voiceProfile)
     let lastMissing=JSON.stringify(claim.view.missing)
     clearTimeout(timer)
     upstream=new WebSocket(GEMINI_LIVE_PRIVATE_WEBSOCKET,{headers:{'x-goog-api-key':providerConfig.apiKey},handshakeTimeout:12000,maxPayload:400000,perMessageDeflate:false,followRedirects:false})
     bindExpressRelay({client,provider:upstream,model:providerConfig.model,entry,
      binding:{sessionId:entry.sessionId,deadlineAt:Date.now()+12000,activated:false},
      durationSeconds:DREAMS_LIVE_SEGMENT_SECONDS,instruction,voiceName:voice,closingCue:false,
      activate:async()=>Math.min((await repo.lease(actor,scope,'activate',{hardDeadline:deadline})).deadlineAt,deadline),
      onObservedTurn:async rows=>{
       const result=await repo.lease(actor,scope,'observe',{rows})
       const missing=JSON.stringify(result.view.missing),changed=missing!==lastMissing
       lastMissing=missing
       // An answer awaiting its echo/affirmation is not a new question cue.
       // Only a real review-progress transition advances the Director hint.
       return {guidance:result.view.readyToSave||!changed?null:dreamsLiveBackground(result.record,result.template)}
      },
      release:async()=>{await repo.lease(actor,scope,'settle')}})
    }catch{
     if(scope){
      const settle=()=>void repo.lease(actor,scope,'settle').catch(()=>{})
      if(!upstream||upstream.readyState===3)settle();else upstream.once('close',settle)
     }
     try{upstream?.terminate()}catch{};fail()
    }
   })
  })
 }catch(error){return failure(auth,error)}
}
