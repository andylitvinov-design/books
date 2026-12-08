import {requireAdminActor} from '@/lib/prescriptions/admin'
import {getAppConfig,requireSameOrigin} from '@/lib/app/config'
import {PRIVATE_HEADERS,readBody,safeError} from '@/lib/app/http'
import {readCoachEmotionStudio,changeCoachEmotionStudio} from '@/lib/app/coach-emotion-studio'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const json=(body,status=200)=>Response.json(body,{status,headers:PRIVATE_HEADERS})
async function access(request,write=false){
 if(request.headers.get('sec-fetch-site')==='cross-site')return null
 const actor=await requireAdminActor()
 if(!actor)return null
 const config=getAppConfig()
 if(write)requireSameOrigin(request,config)
 return {actor,config}
}
export async function GET(request){
 try{
  const auth=await access(request)
  if(!auth)return json({error:'ACCESS_DENIED'},403)
  return json(await readCoachEmotionStudio(auth.config,auth.actor))
 }catch(error){const safe=safeError(error);return json({error:safe.code},safe.status)}
}
export async function POST(request){
 try{
  const auth=await access(request,true)
  if(!auth)return json({error:'ACCESS_DENIED'},403)
  const input=await readBody(request,65536)
  return json(await changeCoachEmotionStudio(auth.config,auth.actor,input))
 }catch(error){const safe=safeError(error);return json({error:safe.code},safe.status)}
}
