import {createHmac} from 'node:crypto'
import {CARMEN_RU_TARGET,CARMEN_EN_TARGET,MYLIFE_EN_TARGET,PINNED_INSTAGRAM_TARGETS,carmenInstagramAccountMatches,isCarmenInstagramDigest,resolveCarmenReel} from './carmen-instagram-campaign.mjs'
import {InstagramPublishNotDispatched} from './instagram-native-queue.mjs'
import {InstagramUnifiedError,UNIFIED_PROVIDER,unifiedConfiguration,validUnifiedId} from './meta-instagram-unified.mjs'

const graph='https://graph.facebook.com/v27.0/'
const fail=(code='instagram_unified_publish_unconfirmed')=>{throw new InstagramUnifiedError(code)}
const opaque=value=>typeof value==='string'&&value.length>=15&&value.length<=8192&&!/\s/.test(value)
const mediaId=value=>typeof value==='string'&&/^\d{5,40}$/.test(value)?value:fail('instagram_unified_invalid_media')
const text=value=>typeof value==='string'&&[...value].length<=2200&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)?value:fail('instagram_unified_invalid_caption')
const hash=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)

// Queue-only client. The caller supplies verified credentials from the owner's
// encrypted store and an immutable, server-owned Cloudflare asset resolver.
// No browser URL or plain assertion of approval is accepted as a media asset.
export function createUnifiedQueueProvider({
 record,approved,allowMedia,authorizeWrite,fetchFn=fetch,env=process.env,now=Date.now,
}={}){
 const cfg=unifiedConfiguration(env)
 if(record?.provider!==UNIFIED_PROVIDER||record.businessId!==cfg.businessId||record.configId!==cfg.configId||
    record.targetId!==approved?.target||record.instagramAccountId!==approved?.accountId||
    !validUnifiedId(record.instagramAccountId)||typeof record.username!=='string'||!/^[a-z0-9._]{1,30}$/.test(record.username)||
    !opaque(record.accessToken)||!Number.isSafeInteger(record.expiresAt)||record.expiresAt<=now()||
    typeof allowMedia!=='function'||typeof authorizeWrite!=='function')
  fail('instagram_unified_identity_mismatch')
 if(approved.project==='mylife'&&record.targetId!==MYLIFE_EN_TARGET)fail('instagram_unified_identity_mismatch')
 const pinned=Object.hasOwn(PINNED_INSTAGRAM_TARGETS,record.targetId)?PINNED_INSTAGRAM_TARGETS[record.targetId]:null
 if(pinned&&(record.username!==pinned.handle||approved.locale!==pinned.locale||approved.project!==pinned.project||
    !carmenInstagramAccountMatches(record.targetId,record.instagramAccountId,env)))
  fail('instagram_unified_identity_mismatch')
 const isCarmen=approved?.project==='carmen'||record.targetId===CARMEN_RU_TARGET||record.targetId===CARMEN_EN_TARGET||
   approved.assets?.some(asset=>isCarmenInstagramDigest(asset?.sha256))
 const carmenVideo=isCarmen?resolveCarmenReel(approved,record,env):null
 if(isCarmen&&!carmenVideo)fail('instagram_unified_identity_mismatch')
 const {instagramAccountId:account,username,accessToken,expiresAt}=record
 const appsecretProof=createHmac('sha256',cfg.appSecret).update(accessToken).digest('hex')
 const assetIds=new Set((approved.assets??[]).map(a=>a.sha256))
 if(approved.cover)assetIds.add(approved.cover.sha256)
 const hosts=new Set(String(env.META_UNIFIED_MEDIA_HOSTS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))
 const approvals=structuredClone(approved)
 let readyContainer=null
 async function writeAllowed(){
  if(env.HH_GROWTH_INSTAGRAM_UNIFIED_PUBLISH_ENABLED!=='true'||expiresAt<=now()||await authorizeWrite(approvals)!==true)
   fail('instagram_unified_publish_disabled')
 }
 async function send(path,{fields,form}={}){
  if(expiresAt<=now())fail('instagram_unified_expired')
  const url=new URL(path,graph)
  if(fields)url.searchParams.set('fields',fields)
  const payload=form?new URLSearchParams(Object.entries({...form,appsecret_proof:appsecretProof}).map(([k,v])=>[k,String(v)])):null
  if(!payload)url.searchParams.set('appsecret_proof',appsecretProof)
  const headers={Authorization:'Bearer '+accessToken,Accept:'application/json'}
  if(payload)headers['Content-Type']='application/x-www-form-urlencoded'
  try{
   const r=await fetchFn(url,{method:payload?'POST':'GET',body:payload,headers,redirect:'error',
     cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(7000)})
   if(!r.ok)fail()
   const json=await r.json()
   if(!json||typeof json!=='object'||json.error)fail()
   return json
  }catch{fail(payload?'instagram_unified_publish_unconfirmed':'instagram_unified_read_failed')}
 }
 function assetUrl(asset,type){
  if(carmenVideo&&type==='video'&&(asset?.sha256!==carmenVideo.sha256||asset?.url!==carmenVideo.url))fail('instagram_unified_invalid_asset')
  if(!asset||asset.type!==type||!hash(asset.sha256)||!assetIds.has(asset.sha256)||
     allowMedia({sha256:asset.sha256,type,url:asset.url})!==true)fail('instagram_unified_invalid_asset')
  let url
  try{url=new URL(asset.url)}catch{fail('instagram_unified_invalid_asset')}
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash||!hosts.has(url.hostname))
   fail('instagram_unified_invalid_asset')
  return url.href
 }
 async function create(form){await writeAllowed();return mediaId((await send(account+'/media',{form})).id)}
 return {
  async createChild({asset,type}){
   if(approvals.format!=='carousel'||!approvals.assets.some(a=>a.sha256===asset?.sha256&&a.type===type))fail('instagram_unified_invalid_asset')
   if(type==='image')return create({image_url:assetUrl(asset,'image'),is_carousel_item:true})
   if(type==='video')return create({media_type:'VIDEO',video_url:assetUrl(asset,'video'),is_carousel_item:true})
   return fail('instagram_unified_invalid_asset')
  },
  async createContainer({format,asset,children,caption,ai,cover}){
   if(format!==approvals.format||ai!==approvals.ai||caption!==approvals.caption||typeof ai!=='boolean'||
     (cover?.sha256??null)!==(approvals.cover?.sha256??null))fail('instagram_unified_invalid_approval')
   if(format!=='carousel'&&asset?.sha256!==approvals.assets[0]?.sha256)fail('instagram_unified_invalid_asset')
   const disclosure=ai?{is_ai_generated:true}:{}
   if(format==='image')return create({image_url:assetUrl(asset,'image'),caption:text(caption),...disclosure})
   if(format==='reel')return create({media_type:'REELS',video_url:assetUrl(asset,'video'),caption:text(caption),...disclosure,
     ...(cover?{cover_url:assetUrl(cover,'image')}:{})})
   if(format==='carousel'){
    if(!Array.isArray(children)||children.length!==approvals.assets.length||children.length<2||children.length>10||
       new Set(children).size!==children.length)fail('instagram_unified_invalid_media')
    return create({media_type:'CAROUSEL',children:children.map(mediaId).join(','),caption:text(caption),...disclosure})
   }
   // Stories require separate live capability and receipt verification.
   return fail('instagram_unified_format_not_commissioned')
  },
  async containerStatus(id){
   const x=await send(mediaId(id),{fields:'id,status_code'})
   return x.id===id&&typeof x.status_code==='string'?x.status_code:fail('instagram_unified_read_failed')
  },
  async beforePublish(id){
   readyContainer=null
   const validatedId=mediaId(id)
   await writeAllowed()
   const quota=await send(account+'/content_publishing_limit',{fields:'quota_usage,config'})
   const line=Array.isArray(quota.data)&&quota.data.length===1?quota.data[0]:null
   if(!Number.isSafeInteger(line?.quota_usage)||line.quota_usage<0||
     !Number.isSafeInteger(line?.config?.quota_total)||line.config.quota_total<1||
     !Number.isSafeInteger(line?.config?.quota_duration)||line.config.quota_duration!==86400||
     line.quota_usage>=Math.min(line.config.quota_total,10))fail('instagram_unified_quota_unavailable')
   readyContainer=validatedId
   return true
  },
  async publishContainer(id){
   if(id!==readyContainer||!readyContainer)throw new InstagramPublishNotDispatched('quota_check_missing')
   readyContainer=null
   try{await writeAllowed()}catch{throw new InstagramPublishNotDispatched('local_policy_refused')}
   return mediaId((await send(account+'/media_publish',{form:{creation_id:id}})).id)
  },
  async readMedia(id){
   // A receipt must prove the actual provider owner. Never echo the intended
   // account or requested AI flag into a receipt when Meta omits either field.
   const x=await send(mediaId(id),{fields:'id,owner,username,media_type,permalink,timestamp'+(approvals.ai?',is_ai_generated':'')})
   if(x.id!==id||x.owner?.id!==account||x.username?.toLowerCase()!==username)
    return fail('instagram_unified_receipt_identity_mismatch')
   return {id:x.id,accountId:x.owner.id,mediaType:x.media_type,permalink:x.permalink,timestamp:x.timestamp,
     isAiGenerated:x.is_ai_generated===true}
  },
 }
}
