import {NextResponse} from 'next/server'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {createRequestAuth} from '@/lib/app/session'
import {createAppRepository} from '@/lib/app/repository'
import {practitionerEmailAllowed} from '@/lib/app/practitioner-access'
import {transaction,consumeRate} from '@/lib/app/database'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {sharedFreeCoachingAllowanceEnabled} from '@/lib/app/coaching-free-day-quota'
import {createCaesarVideoService} from '@/lib/coaching/caesar-video-service.mjs'
import {createCaesarSimliProviderState} from '@/lib/coaching/caesar-simli-provider-state.mjs'
import {createLukasSessionDb} from '@/lib/coaching/lukas-video-session-db.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const preferredRegion='yul1'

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
    const repository=createAppRepository(config)
    const readProviderState=createCaesarSimliProviderState({config,transaction,apiKey:process.env.SIMLI_API_KEY})
    const handle=createCaesarVideoService({auth,config,transaction,consumeRate,
      sessionDb:createLukasSessionDb({config,transaction,target:'coach'}),
      ownerEmailAllowed:practitionerEmailAllowed,
      ownerPractitionerActive:actor=>repository.isPractitioner(actor),
      readProviderState:(access,action)=>{
        if(action==='start'&&!sharedFreeCoachingAllowanceEnabled(config))return null
        return readProviderState(access,action)
      }})
    handlingAction=true
    const result=await handle(body)
    return json(result.body,result.status)
  }catch(error){
    const {status}=safeError(error)
    const code=status===403?'ACCESS_DENIED':[400,413,415].includes(status)?'INVALID_REQUEST':'UNAVAILABLE'
    return json({allowed:false,code,...(handlingAction?{}:{allocation:'none'})},status)
  }
}
