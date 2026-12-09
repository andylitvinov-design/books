import {requireAdminActor} from '@/lib/prescriptions/admin'
import {getAppConfig} from '@/lib/app/config'
import {consumeRateBatch} from '@/lib/app/database'
import {ownerSimliStartBudget} from '@/lib/coaching/live-avatar-pilot.mjs'
import {readSimliChannel} from '@/lib/coaching/lukas-simli-readiness.mjs'
import {PRIVATE_HEADERS,readBody} from '@/lib/app/http'
import {privateStorageClient} from '@/lib/clients/session-delivery-storage.js'
import {readSavedCoachGreeting} from '@/lib/coaching/coach-greeting-mp3-store.mjs'
import {boundedBytes,generateCaesarStatic,staticApproval,validStaticRequest,mp3Info} from '@/lib/coaching/caesar-static-video.mjs'
import {ARCHIVE_BUCKET,ARCHIVE_MAX_BYTES,archiveMetadata} from '@/lib/coaching/caesar-capture-archive.mjs'
import {staticArchiveTicket,saveStaticCandidate} from '@/lib/coaching/caesar-static-archive.mjs'

export const runtime='nodejs'
export const dynamic='force-dynamic'
export const maxDuration=60
const origin='https://holistichouse.vercel.app'
const json=(value,status=200)=>Response.json(value,{status,headers:PRIVATE_HEADERS})
async function privateArchive(config){
  const storage=privateStorageClient(config).storage
  const {data,error}=await storage.getBucket(ARCHIVE_BUCKET)
  if(error||data?.public!==false||!Number.isFinite(Number(data.file_size_limit))||Number(data.file_size_limit)<ARCHIVE_MAX_BYTES)throw Error('STATIC_ARCHIVE_UNAVAILABLE')
  const bucket=storage.from(ARCHIVE_BUCKET)
  const list=await bucket.list('caesar-editorial',{limit:10,search:'greeting-ru-v1.mp4'})
  if(list.error||!Array.isArray(list.data))throw Error('STATIC_ARCHIVE_UNAVAILABLE')
  return {bucket,present:Boolean(archiveMetadata(list.data.find(x=>x.name==='greeting-ru-v1.mp4')))}
}
async function archiveReadback(bucket,config,path){
  const {data,error}=await bucket.createSignedUrl(path,180)
  if(error||!data?.signedUrl)throw Error('STATIC_ARCHIVE_UNCONFIRMED')
  const url=new URL(data.signedUrl)
  if(url.protocol!=='https:'||url.origin!==new URL(config.supabaseUrl).origin||url.username||url.password)throw Error('STATIC_ARCHIVE_UNCONFIRMED')
  const response=await fetch(url.href,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)})
  if(!response.ok||response.status!==200)throw Error('STATIC_ARCHIVE_UNCONFIRMED')
  return boundedBytes(response,ARCHIVE_MAX_BYTES)
}
export async function GET(request){
  if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.has('origin')&&request.headers.get('origin')!==origin)||!(await requireAdminActor())?.id)return json({error:'ACCESS_DENIED'},403)
  const approval=staticApproval()
  if(approval?.job!=='greeting-ru')return json({approval})
  try{return json({approval,present:(await privateArchive(getAppConfig())).present})}
  catch{return json({error:'STATIC_ARCHIVE_UNAVAILABLE'},503)}
}
export async function POST(request){
  if(request.headers.get('origin')!==origin||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'ACCESS_DENIED'},403)
  const actor=await requireAdminActor()
  if(!actor?.id)return json({error:'ACCESS_DENIED'},403)
  try{
    const body=await readBody(request,16384),config=getAppConfig()
    // Saving a previously generated candidate never consumes another Simli generation.
    if(body?.action==='save-static'){
      if(Object.keys(body).length!==2||typeof body.ticket!=='string')throw Error('STATIC_ARCHIVE_INVALID')
      const {bucket}=await privateArchive(config)
      const result=await saveStaticCandidate(body.ticket,{actorId:actor.id,key:config.encryptionKey,signal:request.signal,
        upload:async(path,bytes)=>{const {error}=await bucket.upload(path,bytes,{contentType:'video/mp4',upsert:false,cacheControl:'0'});if(error)throw Error('STATIC_ARCHIVE_UNCONFIRMED')},
        readback:path=>archiveReadback(bucket,config,path)})
      return json(result)
    }
    if(!validStaticRequest(body,staticApproval()))throw Error('STATIC_NOT_APPROVED')
    if(body.job==='greeting-ru'){
      if(config.encryptionKey?.byteLength!==32)throw Error('STATIC_ARCHIVE_UNAVAILABLE')
      if((await privateArchive(config)).present)return json({status:'ARCHIVE_EXISTS_QA_PENDING'})
    }
    const result=await generateCaesarStatic(body,{signal:request.signal,readGreeting:async locale=>{
      const response=await readSavedCoachGreeting(config,'caesar',locale,fetch,null,'v5')
      if(!response)throw Error('STATIC_AUDIO_MISSING')
      const bytes=await boundedBytes(response,1024*1024)
      if(locale==='ru'){const duration=mp3Info(bytes).seconds;if(duration<10||duration>30)throw Error('STATIC_AUDIO_INVALID')}
      return bytes
    },reserve:async()=>{
      await consumeRateBatch(config,ownerSimliStartBudget(true))
      const channel=await readSimliChannel({apiKey:process.env.SIMLI_API_KEY}).catch(()=>null)
      if(channel?.activeCount!==0)throw Error('STATIC_ATTEMPT_LOCKED')
    }})
    if(result.job==='greeting-ru')return json({...result,archiveTicket:staticArchiveTicket(result,actor.id,config.encryptionKey)})
    return json(result)
  }catch(e){
    const code=e?.code==='RATE_LIMITED'?'RATE_LIMITED':(['STATIC_NOT_APPROVED','STATIC_INVALID_REQUEST','STATIC_AUDIO_MISSING','STATIC_AUDIO_INVALID','STATIC_AUDIO_TOO_LONG','STATIC_ATTEMPT_LOCKED','STATIC_ARCHIVE_UNAVAILABLE','STATIC_ARCHIVE_INVALID','STATIC_ARCHIVE_NOT_READY','STATIC_ARCHIVE_UNCONFIRMED'].includes(e?.message)?e.message:'STATIC_UNAVAILABLE')
    return json({error:code},code==='RATE_LIMITED'?429:['STATIC_INVALID_REQUEST','STATIC_ARCHIVE_INVALID'].includes(code)?400:409)
  }
}
