// Node-only Replicate adapter for reviewed My Coach editorial media.
import {Buffer} from 'node:buffer'
const API='https://api.replicate.com/v1'
export const WAN_MODELS=Object.freeze({i2v:'wan-video/wan-2.2-i2v-fast',s2v:'wan-video/wan-2.2-s2v'})
const ID=/^[a-zA-Z0-9_-]{8,128}$/
const MAX_BYTES=32_000_000
const PROMPT='One adult coach in a fixed camera portrait, preserving exact identity, clothing, framing and lighting. Natural subtle breathing and warm attentive expression, no additional people, objects, cuts, logos or captions.'
function dataUri(bytes,type){
 if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>180000)throw Error('WAN_INPUT_SIZE')
 if(type==='image/jpeg'&&(bytes[0]!==255||bytes[1]!==216))throw Error('WAN_IMAGE_FORMAT')
 if(type==='audio/wav'&&(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE'))throw Error('WAN_AUDIO_FORMAT')
 return 'data:'+type+';base64,'+bytes.toString('base64')
}
export function buildWanInput({mode,image,audio}){
 if(!Object.hasOwn(WAN_MODELS,mode))throw Error('WAN_MODE')
 const picture=dataUri(image,'image/jpeg')
 if(mode==='i2v'){
  if(audio!==undefined)throw Error('WAN_UNEXPECTED_AUDIO')
  return {image:picture,prompt:PROMPT+' One gentle nod and natural blink; silent, no speech.',num_frames:81,frames_per_second:16,resolution:'720p',aspect_ratio:'9:16',go_fast:true,interpolate_output:false}
 }
 return {image:picture,audio:dataUri(audio,'audio/wav'),num_frames_per_chunk:81,interpolate:false,prompt:PROMPT+' Speak naturally to the supplied audio with precise lip synchronization.'}
}
export function wanReadiness(env=process.env){
 return {enabled:env.HH_COACH_WAN_ENABLED==='true',spendApproved:env.HH_COACH_WAN_SPEND_APPROVED==='true',hasToken:typeof env.REPLICATE_API_TOKEN==='string'&&env.REPLICATE_API_TOKEN.trim().length>=16}
}
function token(env,write){
 const r=wanReadiness(env)
 if(!r.hasToken||write&&(!r.enabled||!r.spendApproved))throw Error('WAN_DISABLED')
 return env.REPLICATE_API_TOKEN.trim()
}
function validId(id){if(typeof id!=='string'||!ID.test(id))throw Error('WAN_JOB_ID');return id}
export function allowedWanOutput(value){
 if(typeof value!=='string'||value.length>4000)return false
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&(u.hostname==='replicate.delivery'||u.hostname.endsWith('.replicate.delivery'))}catch{return false}
}
async function json(path,{env=process.env,fetchImpl=fetch,method='GET',body,write=false,signal}={}){
 const headers={Authorization:'Bearer '+token(env,write),Accept:'application/json'}
 if(body){headers['Content-Type']='application/json';headers['Cancel-After']='10m'}
 const r=await fetchImpl(API+path,{method,headers,body:body?JSON.stringify(body):undefined,redirect:'error',cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(25000)]):AbortSignal.timeout(25000)})
 if(!r.ok)throw Error('WAN_PROVIDER_HTTP_'+r.status)
 return r.json()
}
function projectJob(data,expected){
 const id=validId(data?.id)
 if(expected&&id!==expected)throw Error('WAN_JOB_MISMATCH')
 const state=data.status
 if(!['starting','processing','succeeded','failed','canceled','aborted'].includes(state))throw Error('WAN_JOB_STATE')
 const output=state==='succeeded'&&allowedWanOutput(data.output)?data.output:null
 return {id,state,output}
}
export async function submitWanClip({mode,image,audio},{env=process.env,fetchImpl=fetch,callbackId=null}={}){
 const input=buildWanInput({mode,image,audio})
 if(callbackId!==null&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(callbackId))throw Error('WAN_CALLBACK_ID')
 const body=callbackId===null?{input}:{input,webhook:'https://holistichouse.vercel.app/api/integrations/replicate/coach-video?id='+encodeURIComponent(callbackId),webhook_events_filter:['completed']}
 return projectJob(await json('/models/'+WAN_MODELS[mode]+'/predictions',{env,fetchImpl,method:'POST',body,write:true}))
}
export async function getWanClip(id,options={}){
 return projectJob(await json('/predictions/'+validId(id),options),id)
}
export async function downloadWanClip(url,{fetchImpl=fetch,signal}={}){
 if(!allowedWanOutput(url))throw Error('WAN_OUTPUT_URL')
 const r=await fetchImpl(url,{headers:{Accept:'video/mp4'},redirect:'error',cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(45000)]):AbortSignal.timeout(45000)})
 if(!r.ok||!r.body||Number(r.headers.get('content-length')||0)>MAX_BYTES||! /^(video\/mp4|application\/octet-stream)(;|$)/i.test(r.headers.get('content-type')||''))throw Error('WAN_DOWNLOAD')
 const chunks=[];let size=0
 for await(const chunk of r.body){size+=chunk.byteLength;if(size>MAX_BYTES)throw Error('WAN_OUTPUT_SIZE');chunks.push(Buffer.from(chunk))}
 const b=Buffer.concat(chunks)
 if(b.length<1024||b.toString('ascii',4,8)!=='ftyp')throw Error('WAN_INVALID_MP4')
 return b
}
