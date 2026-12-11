import {NextResponse} from 'next/server'
import {experimental_upgradeWebSocket,getDeadline} from '@vercel/functions'
import WebSocket from 'ws'
import {randomUUID} from 'node:crypto'
import {getAppConfig,requestOrigin,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {PRIVATE_HEADERS,safeError} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {consumeRate,consumeRateBatch} from '@/lib/app/database'
import {createDaybookJournalRepository} from '@/lib/app/daybook-journal'
import {readSavedCoachSkillInstruction} from '@/lib/app/coach-skill-policy'
import {readPublishedCoachLiveVoice} from '@/lib/app/coach-live-voice-editorial'
import {geminiCoachExpressAnalysisConfig,GEMINI_LIVE_PRIVATE_WEBSOCKET} from '@/lib/coaching/gemini-live-provider.mjs'
import {lockedCoachSessionVoice} from '@/lib/coaching/gemini-voice-catalog.mjs'
import {bindExpressRelay} from '@/lib/coaching/coach-express-relay.mjs'
import {ANALYSIS_COACHES,ANALYSIS_MAX_SECONDS,analysisVoiceInstruction,readAnalysisJournal} from '@/lib/coaching/express-analysis-voice.mjs'
export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=800
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
const unavailable=()=>new AppError('EXPRESS_ANALYSIS_LIVE_UNAVAILABLE',503)
function privateProvider(){
 // Never silently turn a nonpersonal free key into a private voice channel.
 return geminiCoachExpressAnalysisConfig(process.env)
}
function readEntry(raw,actor){
 const text=typeof raw==='string'?raw:Buffer.isBuffer(raw)?raw.toString('utf8'):null
 if(!text||text.length>4096)throw unavailable()
 const p=JSON.parse(text)
 const keys=['type','accountId','sessionId','personaId','locale','consent','voiceConsent','storageConsent']
 if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).length!==keys.length||keys.some(k=>!Object.hasOwn(p,k))||
    p.type!=='hh_analysis_enter'||p.accountId!==actor.id||!uuid.test(p.sessionId)||!ANALYSIS_COACHES.includes(p.personaId)||
    !['ru','en'].includes(p.locale)||p.consent!==true||p.voiceConsent!==true||p.storageConsent!==true)throw unavailable()
 return p
}
export async function GET(request){
 let auth
 try{
  const config=getAppConfig(),upgrade=request.headers.get('upgrade')?.toLowerCase()==='websocket'
  if(new URL(request.url).search)throw new AppError('INVALID_QUERY',400)
  if(upgrade)requireSameOrigin(request,config);else requestOrigin(request,config)
  auth=createRequestAuth(request,config)
  const actor=await auth.verified()
  if(!upgrade){
   if(request.headers.get('x-hh-account-id')!==actor.id)throw new AppError('ACCOUNT_CHANGED',409)
   await consumeRate(config,{op:'express-analysis-capability',actor:actor.id},60,60)
   return auth.apply(NextResponse.json({schema:'HH_EXPRESS_ANALYSIS_LIVE_V1',ready:Boolean(privateProvider())},{headers:PRIVATE_HEADERS}))
  }
  const providerConfig=privateProvider()
  if(!providerConfig)throw unavailable()
  const deadline=Math.min(Date.now()+maxDuration*1000,getDeadline()?.getTime()??Infinity)-30000
  if(deadline-Date.now()<45000)throw unavailable()
  await consumeRate(config,{op:'express-analysis-upgrade',actor:actor.id},6,3600)
  return await experimental_upgradeWebSocket(client=>{
   let accepted=false,closed=false
   const fail=()=>{if(closed)return;closed=true;clearTimeout(timer);try{client.send(JSON.stringify({type:'hh_express_unavailable'}))}catch{};try{client.close(1008,'entry rejected')}catch{}}
   const timer=setTimeout(fail,10000)
   client.on('error',fail);client.on('close',()=>{closed=true;clearTimeout(timer)})
   client.once('message',async raw=>{
    if(accepted||closed)return
    accepted=true
    let upstream,leaseScope=null,repository=null
    try{
     const entry=readEntry(raw,actor)
     const voice=lockedCoachSessionVoice(entry.personaId,entry.locale)
     if(!voice)throw unavailable()
     repository=createDaybookJournalRepository(config)
     const {entry:journal}=await repository.read(actor,entry.sessionId)
     const saved=readAnalysisJournal(journal,{id:entry.sessionId,personaId:entry.personaId,locale:entry.locale})
     if(!saved||saved.protocol.status!=='draft')throw unavailable()
     const [skillInstruction,voiceDeliveryProfile]=await Promise.all([
      readSavedCoachSkillInstruction(config,actor,entry.personaId,'balanced',entry.locale),
      readPublishedCoachLiveVoice(config,actor,entry.personaId,entry.locale),
     ])
     if(!skillInstruction)throw unavailable()
     // Hard bounded admissions: only when existing privacy, spend, Director
     // verification and the dedicated feature flag are ALL approved.
     // Do not interpret these limits as a monetary budget or enable this route by default.
     await consumeRateBatch(config,[
      {bucket:{op:'analysis-hour',actor:actor.id},limit:2,seconds:3600},
      {bucket:{op:'analysis-day',actor:actor.id},limit:6,seconds:86400},
      // Initial paid pilot: ten connection admissions globally per day, not a currency cap.
      {bucket:{op:'analysis-paid-pilot-day-v1'},limit:10,seconds:86400},
     ])
     if(closed||client.readyState!==1||deadline-Date.now()<30000)throw unavailable()
     // Claim before opening a provider socket. The owner journal serializes
     // simultaneous tabs; total elapsed time never limits the analysis.
     leaseScope={id:entry.sessionId,personaId:entry.personaId,locale:entry.locale,leaseId:randomUUID()}
     let claim
     try{claim=await repository.analysisVoiceClock(actor,leaseScope,'claim')}
     catch(error){
      if(error?.code!=='ANALYSIS_VOICE_TIME_LIMIT')throw error
      clearTimeout(timer)
      if(!closed&&client.readyState===1){client.send(JSON.stringify({type:'hh_analysis_time_limit',sessionId:entry.sessionId}));client.close(1000,'analysis ended')}
      return
     }
     if(closed||client.readyState!==1)throw unavailable()
     const instruction=analysisVoiceInstruction(entry.personaId,entry.locale,claim.analysisProtocol,claim.analysisTemplate,skillInstruction,voiceDeliveryProfile)
     clearTimeout(timer)
     upstream=new WebSocket(GEMINI_LIVE_PRIVATE_WEBSOCKET,{headers:{'x-goog-api-key':providerConfig.apiKey},handshakeTimeout:12000,maxPayload:400000,perMessageDeflate:false,followRedirects:false})
     bindExpressRelay({client,provider:upstream,model:providerConfig.model,entry,
      binding:{sessionId:entry.sessionId,deadlineAt:Date.now()+12000,activated:false},
      durationSeconds:ANALYSIS_MAX_SECONDS,instruction,voiceName:voice,closingCue:false,
      activate:async()=>{
       const clock=await repository.analysisVoiceClock(actor,leaseScope,'activate',deadline)
       // Never extend the provider's clock beyond the durable DB deadline.
       return Math.min(clock.deadlineAt,deadline)
      },release:async()=>{await repository.analysisVoiceClock(actor,leaseScope,'settle')}})
    }catch{
     // A failed setup with no socket can be released immediately. If a socket
     // exists, wait for its confirmed close; otherwise expiry is conservative.
     if(leaseScope&&repository){
      const settle=()=>void repository.analysisVoiceClock(actor,leaseScope,'settle').catch(()=>{})
      if(!upstream||upstream.readyState===3)settle()
      else upstream.once('close',settle)
     }
     try{upstream?.terminate()}catch{};fail()
    }
   })
  })
 }catch(error){
  const safe=safeError(error),response=NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
  return auth?auth.apply(response):response
 }
}
