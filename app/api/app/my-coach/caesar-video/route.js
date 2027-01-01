import WebSocket from 'ws'
import {experimental_upgradeWebSocket,getDeadline,waitUntil} from '@vercel/functions'
import {attachCaesarSimliRelay,caesarIceServers} from '@/lib/coaching/caesar-simli-relay.mjs'
import {readCaesarVoiceWindow} from '@/lib/coaching/caesar-voice-window.mjs'
import {requireLukasGoogleActor} from '@/lib/coaching/lukas-video-auth.mjs'
import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {createAppRepository} from '@/lib/app/repository'
import {practitionerEmailAllowed} from '@/lib/app/practitioner-access'
import {transaction,consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {createCaesarVideoService} from '@/lib/coaching/caesar-video-service.mjs'
import {createCaesarSimliProviderState} from '@/lib/coaching/caesar-simli-provider-state.mjs'
import {createLukasSessionDb} from '@/lib/coaching/lukas-video-session-db.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const preferredRegion='yul1'

export const maxDuration=1800

function service(auth,config,voice=null){
    const repository=createAppRepository(config)
    const readCycle=createCaesarSimliProviderState({config,transaction,apiKey:process.env.SIMLI_API_KEY,
      brokerReview:process.env.HH_CAESAR_MOTION_PREVIEW==='reviewed-timing-v1'?process.env.HH_CAESAR_BROKER_REVIEW_SHA:null})
    async function readProviderState(access,action){
      const state=await readCycle(access,action)
      if(action!=='start'||!state||state.channelActiveCount!==0)return state
      const current=await voice?.(access.actor)
      if(!current)return null
      return {...state,voiceWindowSeconds:current.seconds}
    }
    return createCaesarVideoService({auth,config,transaction,consumeRate,
      sessionDb:createLukasSessionDb({config,transaction,target:'coach'}),
      ownerEmailAllowed:practitionerEmailAllowed,
      ownerPractitionerActive:actor=>repository.isPractitioner(actor),
      readProviderState})
}

// Only the same-origin socket may allocate. Neither HTTP nor socket replies
// contain the reusable Compose credential. No provider session on upgrade.
export async function GET(request){
  const deny=status=>NextResponse.json({allowed:false,code:'UNAVAILABLE'},{status,headers:PRIVATE_HEADERS})
  try{
    if(request.headers.get('upgrade')?.toLowerCase()!=='websocket'||new URL(request.url).search)return deny(400)
    const config=getAppConfig()
    requireSameOrigin(request,config)
    const auth=createRequestAuth(request,config)
    const actor=await requireLukasGoogleActor(auth)
    if(!actor||process.env.HH_CAESAR_MOTION_PREVIEW!=='reviewed-timing-v1')return deny(403)
    let binding=null
    const verifyVoice=(ticket,account=actor)=>{
      if(account.id!==actor.id)return null
      return transaction(config,account,db=>readCaesarVoiceWindow(db,config.encryptionKey,account.id,ticket))
    }
    const serviceHandler=service(auth,config,account=>verifyVoice(binding,account))
    const handle=(intent,ticket)=>{
      if(intent.action==='start')binding=ticket
      return serviceHandler(intent)
    }
    const deadline=Math.min(Date.now()+1800000,getDeadline()?.getTime()??Infinity)-20000
    return await experimental_upgradeWebSocket(client=>{
      let bridge
      try{
        bridge=attachCaesarSimliRelay(client,{handle,verifyVoice,deadline,readIce:()=>caesarIceServers(process.env.SIMLI_API_KEY),openProvider:token=>{
          const url=new URL('wss://api.simli.ai/compose/webrtc/p2p')
          url.searchParams.set('enableSFU','true')
          url.searchParams.set('session_token',token)
          return new WebSocket(url,{handshakeTimeout:12000,followRedirects:false,perMessageDeflate:false,maxPayload:64000})
        }})
        waitUntil(bridge.completed)
      }catch{bridge?.stop();try{client.close(1011,'video unavailable')}catch{}}
    })
  }catch{return deny(503)}
}

export async function POST(request){
  let auth,handlingAction=false
  const json=(body,status)=>{
    const response=NextResponse.json(body,{status,headers:PRIVATE_HEADERS})
    return auth?auth.apply(response):response
  }
  try{
    const config=getAppConfig()
    requireSameOrigin(request,config)
    const body=await readBody(request,512)
    auth=createRequestAuth(request,config)
    if(!['status','end'].includes(body?.action))return json({allowed:false,code:'INVALID_REQUEST',allocation:'none'},400)
    const handle=service(auth,config)
    handlingAction=true
    const result=await handle(body)
    return json(result.body,result.status)
  }catch(error){
    const {status}=safeError(error)
    const code=status===403?'ACCESS_DENIED':[400,413,415].includes(status)?'INVALID_REQUEST':'UNAVAILABLE'
    return json({allowed:false,code,...(handlingAction?{}:{allocation:'none'})},status)
  }
}
