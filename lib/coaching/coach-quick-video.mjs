// Owner editorial-only adapter, shared by local runner and authenticated admin actions.
import {normalizeKlingScene,submitKlingScene,queryKlingScene} from '../kling-video.mjs'
import {createHash} from 'node:crypto'
import {assertQuickVideoIntent} from './influencer-production.mjs'
export const QUICK_VIDEO_MODELS=Object.freeze({
 'wan-animate':Object.freeze({id:'wan2.2-animate-mix',provider:'dashscope',usdPerSecond:.18}),
 'wan-motion':Object.freeze({id:'wan2.2-animate-move',provider:'dashscope',usdPerSecond:.12}),
 'kling-turbo':Object.freeze({id:'kling-2.5-turbo',provider:'kling',usdPerSecond:null})
})
const site='holistichouse.vercel.app'
const states=['PENDING','RUNNING','SUCCEEDED','FAILED','CANCELED','UNKNOWN']
const idPattern=/^[a-zA-Z0-9_-]{8,128}$/
const fail=code=>{throw Error(code)}
export function publicMedia(value,type,env=process.env){
 let u;try{u=new URL(value)}catch{fail('QUICK_MEDIA_URL')}
 const allowed=[site,...String(env.HH_COACH_VIDEO_REFERENCE_HOSTS||'').split(',').map(s=>s.trim()).filter(Boolean)]
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.search||u.hash||!allowed.includes(u.hostname))fail('QUICK_MEDIA_HOST')
 if(type==='image'){
  if(u.hostname!==site||!/^\/images\/[a-zA-Z0-9/_-]+\.(?:png|jpe?g|webp)$/.test(u.pathname))fail('QUICK_IMAGE')
 }else if(!/^\/[a-zA-Z0-9/_-]+\.mp4$/.test(u.pathname))fail('QUICK_REFERENCE')
 return u.href
}
export function buildQuickVideo({model,imageUrl,referenceUrl,prompt,duration,externalTaskId},env=process.env){
 if(!Object.hasOwn(QUICK_VIDEO_MODELS,model))fail('QUICK_MODEL')
 const spec=QUICK_VIDEO_MODELS[model], image=publicMedia(imageUrl,'image',env)
 if(model==='kling-turbo'){
  if(referenceUrl||duration!==5)fail('QUICK_KLING_INPUT')
  return {model,provider:spec.provider,body:normalizeKlingScene({mode:'image',imageUrl:image,prompt,duration:5,aspectRatio:'9:16',resolution:'720p',externalTaskId,publicImageApproved:true}),duration,estimatedUsd:null}
 }
 if(prompt||!Number.isFinite(duration)||duration<2||duration>5.3)fail('QUICK_WAN_DURATION')
 const video=publicMedia(referenceUrl,'video',env)
 return {model,provider:spec.provider,duration,estimatedUsd:Math.round(duration*Math.round(spec.usdPerSecond*100))/100,body:{model:spec.id,input:{image_url:image,video_url:video,watermark:true},parameters:{mode:'wan-std',check_image:true}}}
}
export function quickVideoReadiness(env=process.env){
 return {dashscope:Boolean(env.DASHSCOPE_API_KEY?.trim()),kling:Boolean(env.KLING_API_KEY?.trim()),spendEnabled:env.HH_COACH_QUICK_VIDEO_SPEND_APPROVED==='true'}
}
function origin(env){
 const workspace=env.DASHSCOPE_WORKSPACE_ID
 if(!workspace)return 'https://dashscope-intl.aliyuncs.com'
 if(!/^[a-zA-Z0-9-]{1,80}$/.test(workspace))fail('QUICK_WORKSPACE')
 return 'https://'+workspace+'.ap-southeast-1.maas.aliyuncs.com'
}
async function dash(path,{body,env,fetchImpl}){
 if(!env.DASHSCOPE_API_KEY?.trim())fail('QUICK_NO_DASHSCOPE_KEY')
 const response=await fetchImpl(origin(env)+path,{method:body?'POST':'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+env.DASHSCOPE_API_KEY.trim(),'Content-Type':'application/json',...(body?{'X-DashScope-Async':'enable'}:{})},...(body?{body:JSON.stringify(body)}:{})})
 if(!response.ok)fail('QUICK_PROVIDER_HTTP_'+response.status)
 const data=await response.json()
 if(data.code||!data.output||!idPattern.test(data.output.task_id||'')||!states.includes(data.output.task_status))fail('QUICK_PROVIDER_RESPONSE')
 return data
}
export async function verifyQuickVideoIdentity(input,{env=process.env,fetchImpl=fetch}={}){
 assertQuickVideoIntent(input?.model,input?.shotIntent)
 if(input.audio!=null||input.audioSegment!=null||(input.voiceMode!=null&&!['none','voiceover'].includes(input.voiceMode)))fail('VID_001_AUDIO_ON_ACTION')
 if(typeof input?.identitySha256!=='string'||!/^[a-f0-9]{64}$/.test(input.identitySha256))fail('QUICK_IDENTITY_UNVERIFIED')
 const url=publicMedia(input.imageUrl,'image',env)
 const r=await fetchImpl(url,{method:'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!r.ok||!r.body||!/^image\/(?:jpeg|png|webp)(?:;|$)/i.test(r.headers.get('content-type')||'')||Number(r.headers.get('content-length')||0)>5000000)fail('QUICK_IDENTITY_UNAVAILABLE')
 let size=0;const hash=createHash('sha256')
 for await(const chunk of r.body){size+=chunk.byteLength;if(size>5000000)fail('QUICK_IDENTITY_UNAVAILABLE');hash.update(chunk)}
 if(!size||hash.digest('hex')!==input.identitySha256)fail('QUICK_IDENTITY_MISMATCH')
}
export async function submitQuickVideo(input,{env=process.env,fetchImpl=fetch,beforeSubmit}={}){
 if(env.HH_COACH_QUICK_VIDEO_SPEND_APPROVED!=='true')fail('QUICK_SPEND_DISABLED')
 const plan=buildQuickVideo(input,env)
 await verifyQuickVideoIdentity(input,{env,fetchImpl})
 if(beforeSubmit)await beforeSubmit()
 if(plan.provider==='kling'){
  const task=await submitKlingScene({...plan.body,publicImageApproved:true},{apiKey:env.KLING_API_KEY,fetchImpl})
  return {id:task.taskId,state:task.status}
 }
 const data=await dash('/api/v1/services/aigc/image2video/video-synthesis',{body:plan.body,env,fetchImpl})
 return {id:data.output.task_id,state:data.output.task_status}
}
export async function readQuickVideo(model,id,{env=process.env,fetchImpl=fetch,external=false}={}){
 if(!Object.hasOwn(QUICK_VIDEO_MODELS,model)||!idPattern.test(id||''))fail('QUICK_JOB')
 if(model==='kling-turbo'){
  const task=await queryKlingScene(id,{apiKey:env.KLING_API_KEY,fetchImpl,external})
  return {id:task.taskId,state:task.status,videoUrl:task.videoUrl??null,duration:task.duration??null}
 }
 if(external)fail('QUICK_JOB')
 const data=await dash('/api/v1/tasks/'+id,{env,fetchImpl})
 if(data.output.task_id!==id)fail('QUICK_JOB_MISMATCH')
 return {id,state:data.output.task_status,videoUrl:data.output.task_status==='SUCCEEDED'?data.output.results?.video_url??null:null,duration:data.usage?.video_duration??null}
}
export function approvedDownloadUrl(value,model,env=process.env){
 let u;try{u=new URL(value)}catch{fail('QUICK_OUTPUT_URL')}
 const extra=String(env.HH_COACH_VIDEO_OUTPUT_HOSTS||'').split(',').map(s=>s.trim()).filter(Boolean)
 const oss=model!=='kling-turbo'&&/^dashscope-result[-a-z0-9]*\.oss-[a-z0-9-]+\.aliyuncs\.com$/.test(u.hostname)
 if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port||u.hash||(!oss&&!extra.includes(u.hostname)))fail('QUICK_OUTPUT_HOST')
 // Alibaba documents temporary HTTP OSS URLs; require TLS for actual transfer.
 u.protocol='https:'
 return u.href
}
