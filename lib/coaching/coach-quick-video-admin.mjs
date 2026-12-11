// Owner quick-video policy. Catalog comes exclusively from existing first-party media registries.
import {createHash} from 'node:crypto'
import {COACH_ORIGINAL_OPENINGS,REACTION_V4_ANCHORS,REACTION_V4_ROOT,reactionV4Poster} from './coach-reaction-v4-registry.mjs'
import {COACH_MODULE_PACKAGES} from './coach-modules/public-index.mjs'
import {buildQuickVideo,quickVideoReadiness} from './coach-quick-video.mjs'
import {assertQuickVideoIntent} from './influencer-production.mjs'
const origin='https://holistichouse.vercel.app'
const imagePath=/^\/images\/holistic-house\/my-coach-motion\/[a-zA-Z0-9/_-]+\.(?:png|jpe?g|webp)$/
const videoPath=/^\/images\/holistic-house\/my-coach-motion\/[a-zA-Z0-9/_-]+\.mp4$/
export const QUICK_VIDEO_DAILY_LIMIT=3
export function ownerQuickVideoCatalog(){
 const portraits=Object.entries(REACTION_V4_ANCHORS).map(([id,anchor])=>({id,path:REACTION_V4_ROOT+reactionV4Poster(id),identitySha256:anchor.pngSha256}))
 for(const p of COACH_MODULE_PACKAGES.all){
  const path=p.motion?.poster?.path
  if(p.admission?.gates?.mediaStaged===true&&imagePath.test(path||'')&&/^[a-f0-9]{64}$/.test(p.motion.poster.sha256||'')&&!portraits.some(x=>x.id===p.id))portraits.push({id:p.id,path,identitySha256:null})
 }
 const references=Object.entries(COACH_ORIGINAL_OPENINGS).filter(([,p])=>videoPath.test(p.src)&&Number.isFinite(p.duration)&&Number.isFinite(p.alternateDuration)&&Math.max(p.duration,p.alternateDuration)<=5.3).map(([id,p])=>({id,path:p.src,duration:Math.max(p.duration,p.alternateDuration)}))
 return {portraits:portraits.filter(p=>imagePath.test(p.path)),references}
}
export function ownerQuickVideoReadiness(env=process.env){
 const r=quickVideoReadiness(env)
 // A preview/development in-memory store is never sufficient for paid calls.
 const durable=Boolean(env.PRESCRIPTIONS_KV_REST_API_URL&&env.PRESCRIPTIONS_KV_REST_API_TOKEN&&env.PRESCRIPTIONS_DATA_ENCRYPTION_KEY)
 const enabled=r.spendEnabled&&durable&&env.HH_COACH_QUICK_VIDEO_BROWSER_ENABLED==='true'&&env.VERCEL_ENV==='production'
 return {wanConfigured:r.dashscope,klingConfigured:r.kling,wanEnabled:enabled&&r.dashscope,klingEnabled:enabled&&r.kling&&env.HH_KLING_PAID_GENERATION_ENABLED==='true'}
}
export function planOwnerQuickVideo(input,{catalog=ownerQuickVideoCatalog(),env=process.env}={}){
 if(!input||!['wan-animate','wan-motion','kling-turbo'].includes(input.model)||!/^hh_kling_[a-f0-9]{32}$/.test(input.requestId||''))throw Error('QUICK_VALIDATION')
 const image=catalog.portraits.find(p=>p.id===input.coach)
 if(!image||!imagePath.test(image.path))throw Error('QUICK_VALIDATION')
 if(!/^[a-f0-9]{64}$/.test(image.identitySha256||''))throw Error('QUICK_IDENTITY_UNVERIFIED')
 assertQuickVideoIntent(input.model,input.shotIntent)
 const kling=input.model==='kling-turbo'
 if(kling&&!/\.(?:png|jpe?g)$/.test(image.path))throw Error('QUICK_VALIDATION')
 const ref=kling?null:catalog.references.find(p=>p.id===input.reference)
 if(!kling&&(!ref||!videoPath.test(ref.path)))throw Error('QUICK_VALIDATION')
 const request={model:input.model,shotIntent:input.shotIntent,identitySha256:image.identitySha256,imageUrl:origin+image.path,duration:kling?5:ref.duration,externalTaskId:input.requestId,...(kling?{prompt:input.prompt}:{referenceUrl:origin+ref.path})}
 const plan=buildQuickVideo(request,env)
 return {request,estimateCents:plan.estimatedUsd===null?null:Math.round(plan.estimatedUsd*100),duration:plan.duration}
}
export async function verifyQuickVideoSources(request,{fetchImpl=fetch}={}){
 const urls=[[request.imageUrl,'image',5000000],...(request.referenceUrl?[[request.referenceUrl,'video',12000000]]:[])]
 await Promise.all(urls.map(async([url,kind,limit])=>{
  const r=await fetchImpl(url,{method:'HEAD',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)})
  const len=Number(r.headers.get('content-length'))
  const type=r.headers.get('content-type')||''
  if(!r.ok||!Number.isSafeInteger(len)||len<=0||len>limit||!(kind==='image'?/^image\/(?:jpeg|png|webp)(?:;|$)/i:/^video\/mp4(?:;|$)/i).test(type))throw Error('QUICK_SOURCE_UNAVAILABLE')
 }))
}
export async function claimOwnerQuickVideo(store,requestId){
 if(!store?.consumeAccessAttempt||!/^hh_kling_[a-f0-9]{32}$/.test(requestId||''))return false
 const key=s=>createHash('sha256').update('hh-coach-quick-video-v1:'+s).digest('hex')
 // Global cap and one-time request claim reuse the existing atomic KV limiter.
 // The claim remains consumed after timeout/unknown; never automatically resubmit.
 if(!await store.consumeAccessAttempt(key(requestId),1,604800))return false
 return await store.consumeAccessAttempt(key('global'),QUICK_VIDEO_DAILY_LIMIT,86400)
}
