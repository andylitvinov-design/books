import {NextResponse} from 'next/server'
import {experimental_upgradeWebSocket,getDeadline,waitUntil} from '@vercel/functions'
import WebSocket from 'ws'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session.js'
import {verifiedCoachingQuotaOwner} from '@/lib/app/practitioner-access.js'
import {PRIVATE_HEADERS} from '@/lib/app/http'
import {prepareOwnerNativeDirectToken} from '@/lib/app/owner-native-direct-token.js'
import {attachOwnedNativeRelay} from '@/lib/coaching/owner-native-owned-relay.mjs'
import {geminiLiveSocketUrl} from '@/lib/coaching/gemini-live-transport.mjs'
import {NATIVE_ASR_VOCABULARY_HEADER,NATIVE_ASR_VOCABULARY_V1} from '@/lib/coaching/coach-speech-review-glossary.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
export const maxDuration=800
const denied=status=>NextResponse.json({error:'NATIVE_TOKEN_UNAVAILABLE'},{status,headers:PRIVATE_HEADERS})

// Explicit OFF-by-default pilot. The direct production route is unchanged.
// Never enable before exact device, provider and runtime-cost acceptance.
export async function GET(request){
 try{
  if(process.env.HH_MY_COACH_OWNER_NATIVE_RELAY_ENABLED!=='true')return denied(404)
  const search=new URL(request.url).search
  const program=search==='?mode=anti-stress-native'?'anti-stress':search==='?mode=acquaintance-native'?'acquaintance':null
  if(!program||request.headers.get('upgrade')?.toLowerCase()!=='websocket')return denied(404)
  const config=getAppConfig()
  requireSameOrigin(request,config)
  const auth=createRequestAuth(request,config),actor=await auth.verified()
  if(!verifiedCoachingQuotaOwner(actor))return denied(403)
  const deadlineAt=Math.min(Date.now()+maxDuration*1000,getDeadline()?.getTime()??Infinity)-30000
  if(!Number.isSafeInteger(deadlineAt)||deadlineAt-Date.now()<400000)return denied(503)
  return await experimental_upgradeWebSocket(client=>{
   try{const controller=attachOwnedNativeRelay(client,{program,deadlineAt,
    onSettlement:status=>console.info('HH_OWNER_NATIVE_RELAY_SETTLEMENT',status),
    admit:async(entry,signal)=>{
     if(entry?.accountId!==actor.id||entry?.courseSessionId!==(program==='anti-stress'?'anti_stress_mini':'acquaintance_public'))throw Error('entry')
     const headers=new Headers(request.headers)
     headers.delete('upgrade');headers.delete('connection');headers.delete('content-length');headers.set('content-type','application/json')
     // Bind the same source-owned ASR version as the direct browser request.
     headers.set(NATIVE_ASR_VOCABULARY_HEADER,NATIVE_ASR_VOCABULARY_V1)
     const internal=new Request(request.url,{method:'POST',headers,body:JSON.stringify(entry),signal})
     const result=await prepareOwnerNativeDirectToken(internal,config,program,{serverOwned:true})
     return {...result,personaId:entry.personaId,locale:entry.locale}
    },
    openProvider:credential=>new WebSocket(geminiLiveSocketUrl(credential),{handshakeTimeout:12000,maxPayload:600000,perMessageDeflate:false,followRedirects:false})
   })
   // Retain the invocation through provider close and exact DB settlement,
   // including browser loss during asynchronous admission.
   try{waitUntil(controller.completed())}catch{controller.close();throw Error('relay lifecycle')}
   }catch{try{client.close(1008,'entry rejected')}catch{}}
  })
 }catch{return denied(503)}
}
