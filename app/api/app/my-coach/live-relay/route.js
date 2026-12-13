import {NextResponse} from 'next/server'
import {experimental_upgradeWebSocket,getDeadline} from '@vercel/functions'
import WebSocket from 'ws'
import {getAppConfig} from '@/lib/app/config'
import {PRIVATE_HEADERS} from '@/lib/app/http'
import {AppError} from '@/lib/assessments/contracts'
import {prepareClarityLiveUpgrade} from '@/lib/app/clarity-live-upgrade.js'
import {prepareCoachNativeRehearsal} from '@/lib/app/anti-stress-native-upgrade.js'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const preferredRegion='yul1'
// Existing Vercel Pro + Fluid Compute candidate, within the non-beta 800s limit.
// Verify project eligibility in a protected deployment before activation.
// A later connection must resume the same persisted run after explicit consent.
export const maxDuration=800

export async function GET(request){
 // Reserve 30 seconds before the platform's hard limit for closing sockets
 // and durably stopping the segment. The logical course clock never resets.
 try{
  const routeDeadlineMs=Date.now()+maxDuration*1000
  const segmentDeadlineMs=Math.min(routeDeadlineMs,getDeadline()?.getTime()??routeDeadlineMs)-30000
  // Verify origin, deployment veto and the signed-in owner before upgrading.
  // Both the existing private entry and explicit nonpersonal rehearsal modes
  // authenticate before the one WebSocket upgrade.
  const search=typeof request.url==='string'?new URL(request.url).search:''
  const smartStart=search==='?mode=smart-start-native'
  const nativeProgram=smartStart?'acquaintance':search==='?mode=anti-stress-native'?'anti-stress':search==='?mode=clarity-native'?'clarity':search==='?mode=acquaintance-native'?'acquaintance':search==='?mode=standard-native'?'standard':null
  const upgrade=nativeProgram?request.headers.get('upgrade')?.toLowerCase()==='websocket':true
  const prepared=!nativeProgram?await prepareClarityLiveUpgrade(request,getAppConfig(),{
   segmentDeadlineMs,
   createProviderSocket:(url,headers)=>new WebSocket(url,{headers,handshakeTimeout:12000,maxPayload:400000,perMessageDeflate:false,followRedirects:false})
  }):await prepareCoachNativeRehearsal(request,getAppConfig(),{program:nativeProgram,segmentDeadlineMs,upgrade,smartStart})
  if(nativeProgram&&!upgrade)return prepared.auth.apply(NextResponse.json(prepared.capability,{headers:PRIVATE_HEADERS}))
  return await experimental_upgradeWebSocket(client=>{
   // Install the first-frame listener synchronously inside the upgrade callback.
   try{prepared.attach(client)}catch{try{client.close(1008,'entry rejected')}catch{}}
  })
 }catch(error){
  // Never log a socket URL, token, cookie, provider reply or raw exception.
  const safe=error instanceof AppError?{code:error.code,status:error.status}:{code:'CLARITY_COURSE_UNAVAILABLE',status:503}
  return NextResponse.json({error:safe.code},{status:safe.status,headers:PRIVATE_HEADERS})
 }
}
