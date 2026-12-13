import {createHash} from 'node:crypto'
// Pure single-destination scheduling contract. The caller owns verified owner
// approval, authorized asset registry lookup, durable CAS and actual Meta client.
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const token=x=>typeof x==='string'&&/^[a-z0-9_-]{1,80}$/i.test(x)
const metaId=x=>typeof x==='string'&&/^\d{5,40}$/.test(x)
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const locales=new Set(['en','ru','es'])
const formats=new Set(['image','reel','story','carousel'])
const sleep=60_000
const maxPolls=5
const DAY=86_400_000
// One transition per existing five-minute tick: ten carousel items need
// eleven creation ticks plus readiness. Allow one skipped tick and headroom.
const PREFLIGHT=70*60_000
const MAX_LATE=30*60_000
const noRetry=new Set(['published','reconcile','cancelled','failed','paused'])
// Thrown only by trusted transport code before it invokes a network POST.
export class InstagramPublishNotDispatched extends Error {}
function invalid(code='invalid_intent'){throw new Error(code)}
export function sealEditorialApproval(input){
 const {target,accountId,project,locale,format,assets,caption,cover,ai,scheduleAt,sourceId,sourceRevision,approvalId}=input||{}
 if(!token(target)||!metaId(accountId)||!token(project)||!locales.has(locale)||!formats.has(format)
  ||!Array.isArray(assets)||assets.some(a=>!a||!digest(a.sha256)||!['image','video'].includes(a.type))
  ||!token(sourceId)||!Number.isSafeInteger(sourceRevision)||sourceRevision<1||!token(approvalId)
  ||typeof ai!=='boolean'||typeof caption!=='string'||[...caption].length>2200||
  !Number.isSafeInteger(scheduleAt)||scheduleAt<=0)invalid()
 if(new Set(assets.map(a=>a.sha256)).size!==assets.length)invalid()
 if(format==='carousel'?(assets.length<2||assets.length>10):assets.length!==1)invalid()
 if((format==='image'&&assets[0].type!=='image')||(format==='reel'&&assets[0].type!=='video')
  ||(format==='story'&&caption.length!==0)||(cover&&(format!=='reel'||cover.type!=='image'||!digest(cover.sha256))))invalid()
 const envelope={target,accountId,project,locale,format,assets:assets.map(({sha256,type})=>({sha256,type})),
  caption,cover:cover?{sha256:cover.sha256,type:'image'}:null,ai,scheduleAt,sourceId,sourceRevision,approvalId}
 return {...envelope,approvalHash:sha(envelope),deliveryKey:sha([accountId,format,envelope.assets])}
}
export function startQueueRecord(approved,{now=Date.now()}={}){
 const sealed=sealEditorialApproval(approved)
 if(approved.approvalHash!==sealed.approvalHash||approved.deliveryKey!==sealed.deliveryKey)invalid('approval_changed')
 return {id:sealed.deliveryKey,approved:sealed,state:'queued',revision:1,updatedAt:now,nextAt:Math.max(now,sealed.scheduleAt-PREFLIGHT),
  childIds:[],containerId:null,providerPostId:null,polls:0}
}
function verifyReceipt(approved,postId,media){
 if(media?.id!==postId||media?.accountId!==approved.accountId||(approved.ai&&media.isAiGenerated!==true))return null
 const publishedAt=typeof media.timestamp==='string'?Date.parse(media.timestamp):NaN
 if(!Number.isFinite(publishedAt)||publishedAt<Math.floor(approved.scheduleAt/1000)*1000)return null
 const format=approved.format
 const expected={reel:'VIDEO',image:'IMAGE',carousel:'CAROUSEL_ALBUM',story:approved.assets[0].type==='video'?'VIDEO':'IMAGE'}
 if(media.mediaType!==expected[format])return null
 // Story membership must come from a verified provider listing for this ID
 // and account, not a generic VIDEO receipt or locally inferred surface.
 if(format==='story'&&media.storyMembershipVerified!==true)return null
 let permalink=null
 try{
  const u=new URL(media.permalink)
  const path=format==='reel'?/^\/reel\/[\w-]+\/?$/:format==='story'?/^\/stories\/[\w.]+\/\d+\/?$/:/^\/p\/[\w-]+\/?$/
  if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
   ['www.instagram.com','instagram.com'].includes(u.hostname)&&path.test(u.pathname))permalink=u.origin+u.pathname
 }catch{}
 return permalink||format==='story'?{permalink,publishedAt,delayMs:Math.max(0,publishedAt-approved.scheduleAt)}:null
}
export async function cancelQueueRecord({store,id,expectedRevision,now=Date.now()}){
 const record=await store.get(id)
 if(!record||record.revision!==expectedRevision||!['queued','container_pending','paused'].includes(record.state))return {state:'conflict'}
 return await store.cas(id,expectedRevision,{...record,revision:expectedRevision+1,updatedAt:now,state:'cancelled'})
  ?{state:'cancelled'}:{state:'conflict'}
}
export async function advanceQueueItem({store,id,provider,resolveAsset,checkPolicy,now=Date.now()}){
 let record=await store.get(id)
 if(!record||now<record.nextAt||noRetry.has(record.state))return {state:record?.state||'not_found',effect:false}
 const event=async(state,fields={})=>{
  const next={...record,...fields,state,revision:record.revision+1,updatedAt:now}
  if(!await store.cas(id,record.revision,next))return false
  record=next;return true
 }
 const later=(state,fields={})=>event(state,{...fields,nextAt:now+sleep})
 const approved=record.approved
 try{
  const valid=sealEditorialApproval(approved)
  if(valid.approvalHash!==approved.approvalHash||valid.deliveryKey!==record.id)invalid()
 }catch{return {state:await event('reconcile',{reason:'invalid_approval_evidence'})?'reconcile':'conflict',effect:false}}
 // A crashed or timed-out publish intent may have written to Meta. Only observe.
 if(record.state==='publish_intent'){
  let status
  try{status=await provider.containerStatus(record.containerId)}catch{}
  if(status==='PUBLISHED'||record.polls+1>=maxPolls){
   return {state:await event('reconcile',{reason:status==='PUBLISHED'?'provider_published_no_media_id':'publish_outcome_unknown'})?'reconcile':'conflict',effect:false}
  }
  return {state:await later('publish_intent',{polls:record.polls+1})?'publish_intent':'conflict',effect:false}
 }
 if(record.state==='receipt_pending'){
  let media
  try{media=await provider.readMedia(record.providerPostId)}catch{}
  const receipt=verifyReceipt(approved,record.providerPostId,media)
  if(receipt){
   return {state:await event('published',receipt)?'published':'conflict',effect:false}
  }
  return {state:await (record.polls+1>=maxPolls?event('reconcile',{reason:'receipt_verification_incomplete'}):
   later('receipt_pending',{polls:record.polls+1}))?record.state:'conflict',effect:false}
 }
 // An editorial hold cannot retroactively unsend a possibly delivered post.
 // Keep observing existing intents and receipts above without authorizing a write.
 try{
  if(!await checkPolicy(approved))return {state:await event('paused',{reason:'policy'})?'paused':'conflict',effect:false}
 }catch{return {state:await event('paused',{reason:'policy'})?'paused':'conflict',effect:false}}
 if(now-approved.scheduleAt>MAX_LATE)
  return {state:await event('paused',{reason:'publication_window_missed'})?'paused':'conflict',effect:false}
 if(record.state==='queued'){
  // Claim before nonrepeatable provider writes. Catch-all is intentionally
  // conservative: an unknown container attempt waits for an operator, not a new upload.
  if(!await later('building'))return {state:'conflict',effect:false}
  try{
   const index=record.childIds.length
   const carousel=approved.format==='carousel'
   const child=carousel&&index<approved.assets.length
   const items=await Promise.all((child?[approved.assets[index]]:carousel?[]:approved.assets)
    .map(a=>resolveAsset(a.sha256,a.type)))
   if(items.some(x=>!x)||!await checkPolicy(approved))invalid('asset_or_policy_changed')
   const cover=!child&&approved.cover?await resolveAsset(approved.cover.sha256,'image'):null
   if(!child&&approved.cover&&!cover)invalid('approved_cover_not_available')
   if(!await checkPolicy(approved))invalid('asset_or_policy_changed')
   const result=child?await provider.createChild({asset:items[0],type:approved.assets[index].type}):
    await provider.createContainer({format:approved.format,asset:items[0],children:record.childIds,
      caption:approved.caption,ai:approved.ai,cover})
   if(!metaId(result))invalid('bad_container_id')
   if(child)return {state:await later('queued',{childIds:[...record.childIds,result]})?'queued':'conflict',effect:true}
   return {state:await later('container_pending',{containerId:result,containerAt:now,polls:0})?'container_pending':'conflict',effect:true}
  }catch{return {state:await event('reconcile',{reason:'container_outcome_unknown'})?'reconcile':'conflict',effect:true}}
 }
 if(record.state==='building')return {state:await event('reconcile',{reason:'interrupted_container_attempt'})?'reconcile':'conflict',effect:false}
 if(record.state!=='container_pending'||!metaId(record.containerId))return {state:'reconcile',effect:false}
 let status
 try{status=await provider.containerStatus(record.containerId)}catch{}
 if(status==='PUBLISHED')return {state:await event('reconcile',{reason:'provider_published_no_media_id'})?'reconcile':'conflict',effect:false}
 if(status==='ERROR'||status==='EXPIRED'||now-record.containerAt>=DAY)return {state:await event('failed',{reason:'provider_rejected_container'})?'failed':'conflict',effect:false}
 if(status!=='FINISHED'){
  return {state:await (record.polls+1>=maxPolls?event('reconcile',{reason:'container_not_ready'}):
   later('container_pending',{polls:record.polls+1}))?record.state:'conflict',effect:false}
 }
 if(now<approved.scheduleAt)
  return {state:await event('container_pending',{nextAt:approved.scheduleAt,polls:0})?'container_pending':'conflict',effect:false}
 try{
  if(!await checkPolicy(approved))return {state:await event('paused',{reason:'policy'})?'paused':'conflict',effect:false}
 }catch{return {state:await event('paused',{reason:'policy'})?'paused':'conflict',effect:false}}
 // The provider's quota lookup is read-only. Do it before the durable
 // non-repeatable boundary; do not consume the reconciliation budget on refusal.
 if(typeof provider.beforePublish==='function'){
  try{
   if(await provider.beforePublish(record.containerId)!==true)throw new Error('preflight_denied')
  }catch{
   return {state:await later('container_pending',{reason:'provider_preflight_blocked'})?'container_pending':'conflict',effect:false}
  }
 }
 if(!await later('publish_intent',{polls:0,reason:null,publishBoundary:'entered'}))return {state:'conflict',effect:false}
 // This call is never made from publish_intent on a later tick.
 try{
  const providerPostId=await provider.publishContainer(record.containerId)
  if(!metaId(providerPostId))invalid('bad_publish_id')
  return {state:await later('receipt_pending',{providerPostId,polls:0})?'receipt_pending':'reconcile',effect:true}
 }catch(error){
  // A typed synchronous/local refusal proves fetch was never called. All
  // provider/network exceptions remain on the non-repeatable side.
  if(error instanceof InstagramPublishNotDispatched)
   return {state:await event('paused',{reason:'provider_refused_before_dispatch',publishBoundary:'proven_no_dispatch'})?'paused':'conflict',effect:false}
  return {state:'publish_intent',effect:true}
 }
}
