// BP01 owner-only WaveSpeed v1 Animate; no fallback, no automatic paid retries.
import {createHash} from 'node:crypto'
export const BP01=Object.freeze({
 model:'wavespeed-ai/wan-2.2/animate',mode:'animate',resolution:'720p',maxCents:96,
 imageUrl:'https://resource2.heygen.ai/images/29b72be65e0e493f9570e7a40a904b91/29b72be65e0e493f9570e7a40a904b91/01a267fa-e34d-73a7-b36f-a223c4edbe7b.png',
 imageSha256:'9f899e5f6eee2ce16dcae8114c9b808672fde7df92ef031748598b347da44c58',
 prompt:'Preserve the exact identity, youthful face, hairstyle, rose, jewelry and wine-burgundy dress. Preserve the terrace and lighting. Follow the driving video: hesitant small steps looking at the floor, then relaxed rhythmic steps, one joyful dance turn and a mischievous smile toward the camera. Full body and feet visible, stable camera, natural fabric motion, consistent look and background. No talking, no new people or text.',
})
const host='https://api.wavespeed.ai/api/v3'
export const BP01_MAX_UPLOAD=3_000_000
const idPattern=/^[A-Za-z0-9_-]{8,128}$/
const fail=code=>{throw Error(code)}
export function quoteBP01(seconds){
 if(!Number.isFinite(seconds)||seconds<11.8||seconds>12)fail('BP01_DURATION')
 return Math.ceil(seconds)*8
}
function https(value){let u;try{u=new URL(value)}catch{fail('BP01_URL')}if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)fail('BP01_URL');return u.href}
async function api(path,{env=process.env,fetchImpl=fetch,body}={}){
 const key=env.WAVESPEED_API_KEY?.trim()
 if(!key)fail('BP01_KEY_MISSING')
 const r=await fetchImpl(host+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(30000)})
 if(!r.ok)fail('BP01_PROVIDER_HTTP_'+r.status)
 const j=await r.json()
 if(j.code!==200||!j.data)fail('BP01_PROVIDER_RESPONSE')
 return j.data
}
export async function readBP01Balance(opts={}){
 const d=await api('/balance',opts)
 if(typeof d.balance!=='number'||!Number.isFinite(d.balance)||d.balance<0)fail('BP01_BALANCE')
 return d.balance
}
export function bp01Readiness(env=process.env){
 return Boolean(env.VERCEL_ENV==='production'&&env.WAVESPEED_API_KEY?.trim()&&env.PRESCRIPTIONS_KV_REST_API_URL&&env.PRESCRIPTIONS_KV_REST_API_TOKEN&&env.PRESCRIPTIONS_DATA_ENCRYPTION_KEY)
}
async function bytesLimited(r,limit){
 if(!r.ok||!r.body||Number(r.headers.get('content-length')||0)>limit)fail('BP01_IMAGE_UNAVAILABLE')
 const parts=[];let size=0
 for await(const c of r.body){size+=c.byteLength;if(size>limit)fail('BP01_IMAGE_SIZE');parts.push(Buffer.from(c))}
 return Buffer.concat(parts)
}
async function imageBytes(fetchImpl){
 const r=await fetchImpl(BP01.imageUrl,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!/^image\/png(?:;|$)/i.test(r.headers.get('content-type')||''))fail('BP01_IMAGE_TYPE')
 const b=await bytesLimited(r,24_000_000)
 if(createHash('sha256').update(b).digest('hex')!==BP01.imageSha256)fail('BP01_IMAGE_HASH')
 return b
}
async function upload(bytes,name,mime,opts){
 const {fetchImpl=fetch}=opts
 const ticket=await api('/media/uploads',{...opts,body:{filename:name,size:bytes.byteLength,content_type:mime}})
 if(ticket.upload?.method!=='PUT'||!ticket.upload.headers||typeof ticket.upload.headers!=='object')fail('BP01_UPLOAD_TICKET')
 const headers=new Headers(ticket.upload.headers)
 // Never forward provider credentials to the upload host. Ticket headers are signed storage headers.
 if(headers.has('authorization')||headers.has('cookie'))fail('BP01_UPLOAD_HEADERS')
 const r=await fetchImpl(https(ticket.upload.url),{method:'PUT',headers,body:bytes,redirect:'error',signal:AbortSignal.timeout(45000)})
 if(!r.ok)fail('BP01_UPLOAD_HTTP_'+r.status)
 return https(ticket.download_url)
}
export async function submitBP01({referenceBytes,duration,approvedCents,rightsApproved,imageApproved,motionApproved},{env=process.env,fetchImpl=fetch,store}={}){
 const cents=quoteBP01(duration)
 if(!bp01Readiness(env)||!store?.consumeAccessAttempt)fail('BP01_DISABLED')
 if(approvedCents!==cents||cents>BP01.maxCents||rightsApproved!==true||imageApproved!==true||motionApproved!==true)fail('BP01_APPROVAL')
 if(!(referenceBytes instanceof Uint8Array)||referenceBytes.byteLength<1024||referenceBytes.byteLength>BP01_MAX_UPLOAD)fail('BP01_REFERENCE_SIZE')
 const opts={env,fetchImpl}
 if(await readBP01Balance(opts)<cents/100)fail('BP01_INSUFFICIENT_BALANCE')
 const image=await imageBytes(fetchImpl)
 // One durable campaign claim. Unknown outcomes are reconciled in provider History, not re-posted.
 const claim=createHash('sha256').update('hh-wavespeed-bp01-720p-v1-one-render').digest('hex')
 if(!await store.consumeAccessAttempt(claim,1,604800))fail('BP01_ALREADY_CLAIMED')
 try{
  const [imageUrl,videoUrl]=await Promise.all([upload(image,'carmen-bp01-a02.png','image/png',opts),upload(referenceBytes,'bp01-driving.mp4','video/mp4',opts)])
  const d=await api('/'+BP01.model,{...opts,body:{image:imageUrl,video:videoUrl,mode:BP01.mode,resolution:BP01.resolution,prompt:BP01.prompt}})
  if(!idPattern.test(d.id||'')||typeof d.status!=='string')fail('BP01_PROVIDER_RESPONSE')
  return {id:d.id,status:d.status,estimatedCents:cents}
 }catch{fail('BP01_CLAIMED_RECONCILE_NO_RETRY')}
}
export async function readBP01Prediction(id,opts={}){
 if(!idPattern.test(id||''))fail('BP01_ID')
 const d=await api('/predictions/'+id+'/result',opts)
 if(d.id!==id||typeof d.status!=='string')fail('BP01_PROVIDER_RESPONSE')
 return {id,status:d.status,outputs:d.status==='completed'&&Array.isArray(d.outputs)?d.outputs.filter(x=>typeof x==='string').flatMap(x=>{try{return [https(x)]}catch{return []}}):[]}
}
