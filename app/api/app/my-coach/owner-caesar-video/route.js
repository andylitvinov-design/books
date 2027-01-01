import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {verifiedCoachingQuotaOwner} from '@/lib/app/practitioner-access'
import {createAppRepository} from '@/lib/app/repository'
import {transaction,consumeRateBatch} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody} from '@/lib/app/http'
import {requireLukasGoogleActor} from '@/lib/coaching/lukas-video-auth.mjs'
import {verifiedCaesarVideoSeconds} from '@/lib/coaching/caesar-owner-video-grant.mjs'
import {handleOwnerCaesarVideo} from '@/lib/coaching/caesar-owner-video-admission.mjs'
import {readSimliChannel} from '@/lib/coaching/lukas-simli-readiness.mjs'
import {startOwnerNativeCaesarDialogue} from '@/lib/coaching/live-avatar-pilot-server.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const revalidate=0
export const maxDuration=60
export const preferredRegion='yul1'

// The existing My Coach owner identity, not the separate admin cookie.
// Only this fixed synthetic Caesar pilot is admitted here.
export async function POST(request){
  let auth
  const json=(data,status)=>{const res=NextResponse.json(data,{status,headers:PRIVATE_HEADERS});return auth?auth.apply(res):res}
  try{
    const config=getAppConfig()
    if(!['https://holistichouse.vercel.app','https://holistichouse.pro'].includes(requireSameOrigin(request,config)))return json({error:'ACCESS_DENIED'},403)
    const body=await readBody(request,512)
    auth=createRequestAuth(request,config)
    let actor,videoSeconds=0
    const result=await handleOwnerCaesarVideo(body,{
      signal:request.signal,
      verifyOwner:async()=>{
        actor=await requireLukasGoogleActor(auth)
        return verifiedCoachingQuotaOwner(actor)&&await createAppRepository(config).isPractitioner(actor)
      },
      readWindow:()=>transaction(config,actor,async db=>(await db.query(
        'select possible_expires_at_ms,floor(extract(epoch from clock_timestamp())*1000)::bigint as now_ms from app_private.coaching_direct_live_windows where account_id=$1',[actor.id]
      )).rows[0]),
      verifyWindow:row=>{
        videoSeconds=verifiedCaesarVideoSeconds(config.encryptionKey,actor.id,row,request.headers.get('x-hh-caesar-video'))
        return videoSeconds>0
      },
      reserve:entries=>consumeRateBatch(config,entries),
      readChannel:signal=>readSimliChannel({apiKey:process.env.SIMLI_API_KEY,signal}),
      mint:(body,signal)=>startOwnerNativeCaesarDialogue(body,{signal,videoSeconds})
    })
    if(result.status===200&&body.action==='start-dialogue'&&videoSeconds>0)
      return json({...result.data,videoSeconds},result.status)
    return json(result.data,result.status)
  }catch{return json({error:'AVATAR_UNAVAILABLE'},503)}
}
