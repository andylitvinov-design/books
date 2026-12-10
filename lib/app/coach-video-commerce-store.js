import 'server-only'
import {randomUUID,createHash} from 'node:crypto'
import {transaction} from './database.js'
import {AppError,requireUUID} from '../assessments/contracts.js'
import {getSquareGatewayConfig,squareApiRequest,verifiedSquarePaymentSnapshot} from '../commerce/square-gateway.js'
import {normalizeSquareCheckoutRedirect} from '../commerce/square-payment-links.js'
import {packs,formats,normalizeOrder,paidAvailable,approvedPair,productGate,pilotAccountAllowed} from '../coaching/coach-video-commerce.mjs'
import {PUBLIC_COACH_PERSONA_IDS} from '../coaching/public-persona-ids.mjs'
import {REACTION_V4_ANCHORS} from '../coaching/coach-reaction-v4-registry.mjs'
import {wanReadiness,buildWanInput,submitWanClip,getWanClip,downloadWanClip} from '../coaching/coach-wan-provider.mjs'
import {geminiCoachTtsConfig,synthesizeGeminiCoachTts,validCoachWav} from '../coaching/gemini-coach-tts.mjs'
import {lockedCoachSessionVoice} from '../coaching/gemini-voice-catalog.mjs'
import {createPrivateStorageClient,checkPrivateMediaStorage} from '../clients/session-delivery-storage.js'
import {recoveryAction} from '../coaching/coach-video-recovery.mjs'
import {validateCoachVideoMp4,downsampleCoachWav} from '../coaching/coach-video-media.mjs'
const ORDER='app_private.coach_video_orders',PACK='app_private.coach_video_credit_purchases'
const BUCKET='hh-client-private-media',CANONICAL='https://holistichouse.vercel.app'
const MAX_BYTES=12_000_000
const fail=(code,status=409)=>{throw new AppError(code,status)}
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const approvedCoaches=PUBLIC_COACH_PERSONA_IDS.filter(id=>Object.hasOwn(REACTION_V4_ANCHORS,id))
const schema=()=>process.env.HH_COACH_VIDEO_SCHEMA_APPROVED==='true'
function usable(coach,format,locale){
 const f=formats[format],r=wanReadiness()
 return Boolean(productGate(process.env)&&r.enabled&&r.spendApproved&&r.hasToken&&approvedCoaches.includes(coach)&&f?.mode&&approvedPair(process.env,coach,f.mode)&&
  (f.mode!=='s2v'||geminiCoachTtsConfig(process.env,'gemini_tts_free')&&lockedCoachSessionVoice(coach,locale)))
}
async function work(config,actor,fn,server=false){
 return transaction(config,actor,async db=>{
  await db.query("select set_config('hh.coach_video_worker','verified',true)")
  return fn(db)
 },{server})
}
function workerActor(id){return {id,claims:{sub:id,role:'authenticated'}}}
async function lockAccount(db,id){
 const row=(await db.query('select status,onboarding_state from app.accounts where id=$1 for update',[id])).rows[0]
 if(row?.status!=='active'||row?.onboarding_state!=='active')fail('ACCOUNT_UNAVAILABLE',403)
}
async function paidFunding(db,id){
 const g=(await db.query("select coalesce(sum(g.credits),0)::bigint as n from app_private.video_credit_grants g join "+PACK+" p on p.id=g.coach_purchase_id and p.account_id=g.account_id where g.account_id=$1 and g.kind='paid' and p.status='paid' and p.environment=$2",[id,getSquareGatewayConfig().environment])).rows[0]
 const s=(await db.query("select coalesce(sum(paid_used),0)::bigint n from app_private.video_credit_charges where account_id=$1 and status in ('held','completed')",[id])).rows[0]
 const granted=Number(g?.n||0),spent=Number(s?.n||0)
 return {available:paidAvailable(granted,spent),covered:granted>=spent}
}
async function balance(db,id){return (await paidFunding(db,id)).available}
const publicOrder=r=>({id:r.id,coachId:r.coach_id,format:r.format,locale:r.locale,topic:r.topic,credits:r.credits,status:r.status,createdAt:r.created_at})
const publicPack=r=>({id:r.id,pack:r.pack,status:r.status,credits:r.credits,cadMinor:r.cad_minor,createdAt:r.created_at})
const assetKey=r=>'coach-video/'+r.account_id+'/'+r.id+'.mp4'
const storage=config=>createPrivateStorageClient(config).storage.from(BUCKET)
async function signedVideo(config,row){
 const {data,error}=await storage(config).createSignedUrl(assetKey(row),120)
 if(error||!data?.signedUrl)fail('MEDIA_STORAGE_UNAVAILABLE',503)
 const u=new URL(data.signedUrl)
 if(u.protocol!=='https:'||u.origin!==new URL(config.supabaseUrl).origin)fail('MEDIA_STORAGE_UNAVAILABLE',503)
 return u.href
}
export async function readCoachVideoCommerce(config,actor){
 const pairs=pilotAccountAllowed(process.env,actor.id)?approvedCoaches.flatMap(coach=>['ru','en','es'].flatMap(locale=>Object.keys(formats).filter(f=>usable(coach,f,locale)).map(format=>({coach,locale,format})))):[]
 const checkoutReady=Boolean(pairs.length&&getSquareGatewayConfig().enabled&&config.secretKey)
 if(!schema())return {enabled:false,checkoutReady:false,balance:0,pairs:[],orders:[],purchases:[]}
 return transaction(config,actor,async db=>{
  const orders=(await db.query('select * from '+ORDER+" where account_id=$1 and status<>'deleted' order by created_at desc limit 30",[actor.id])).rows
  const purchases=(await db.query('select * from '+PACK+' where account_id=$1 and environment=$2 order by created_at desc limit 15',[actor.id,getSquareGatewayConfig().environment])).rows
  return {enabled:pairs.length>0,checkoutReady,balance:await balance(db,actor.id),pairs,orders:orders.map(publicOrder),purchases:purchases.map(publicPack)}
 })
}
export async function createCoachPack(config,actor,body,origin){
 if(!schema()||!pilotAccountAllowed(process.env,actor.id)||!productGate(process.env)||!config.secretKey||!approvedCoaches.some(c=>['ru','en','es'].some(l=>usable(c,'reaction',l)||usable(c,'support',l))))fail('COACH_VIDEO_UNAVAILABLE',503)
 if(!body||Object.keys(body).some(k=>!['action','operationId','pack','locale'].includes(k))||!Object.hasOwn(packs,body.pack)||!['ru','en','es'].includes(body.locale))fail('COACH_VIDEO_INVALID_PACK',400)
 requireUUID(body.operationId)
 const sq=getSquareGatewayConfig()
 if(!sq.enabled)fail('COACH_VIDEO_PAYMENT_UNAVAILABLE',503)
 await checkPrivateMediaStorage(config)
 const p=packs[body.pack]
 const row=await work(config,actor,async db=>{
  await lockAccount(db,actor.id)
  const prior=(await db.query('select * from '+PACK+' where account_id=$1 and operation_id=$2',[actor.id,body.operationId])).rows[0]
  if(prior){
   if(prior.pack!==body.pack||prior.locale!==body.locale||prior.environment!==sq.environment)fail('COACH_VIDEO_OPERATION_MISMATCH')
   return prior
  }
  const pending=(await db.query('select count(*)::int n from '+PACK+" where account_id=$1 and status in ('pending','checkout_ready') and created_at>now()-interval '1 day'",[actor.id])).rows[0]
  if(pending.n>=3)fail('COACH_VIDEO_PACK_LIMIT',429)
  return (await db.query('insert into '+PACK+'(id,account_id,operation_id,pack,credits,cad_minor,locale,environment) values($1,$2,$3,$4,$5,$6,$7,$8) returning *',[randomUUID(),actor.id,body.operationId,body.pack,p.credits,p.cadMinor,body.locale,sq.environment])).rows[0]
 })
 if(row.status==='paid'||row.status==='refunded')return {purchase:publicPack(row)}
 if(row.status==='checkout_ready')return {purchase:publicPack(row),checkoutUrl:normalizeSquareCheckoutRedirect(row.checkout_url,sq.environment)}
 if(sq.environment==='production'&&origin!==CANONICAL)fail('ORIGIN_DENIED',403)
 const data=await squareApiRequest(sq,'POST','/v2/online-checkout/payment-links',{
  idempotency_key:row.id,description:'Holistic House My Coach video credits',
  quick_pay:{name:'My Coach Video Credits '+row.credits,price_money:{amount:row.cad_minor,currency:'CAD'},location_id:sq.locationId},
  payment_note:'HH Coach Credits '+row.id,checkout_options:{allow_tipping:false,ask_for_shipping_address:false,enable_coupon:false,enable_loyalty:false,redirect_url:origin+'/'+row.locale+'/app?coachVideoPack='+row.id}
 })
 const link=data?.payment_link,url=normalizeSquareCheckoutRedirect(link?.url,sq.environment)
 if(!url||!/^[A-Za-z0-9_-]{5,192}$/.test(link?.id||'')||!/^[A-Za-z0-9_-]{5,192}$/.test(link?.order_id||''))fail('COACH_VIDEO_PAYMENT_UNAVAILABLE',503)
 const saved=await work(config,actor,async db=>{
  await lockAccount(db,actor.id)
  const current=(await db.query('select * from '+PACK+' where id=$1 and account_id=$2 for update',[row.id,actor.id])).rows[0]
  if(!current)fail('COACH_VIDEO_NOT_FOUND',404)
  if(current.status==='pending')return (await db.query('update '+PACK+" set status='checkout_ready',square_order_id=$2,square_link_id=$3,checkout_url=$4,updated_at=now() where id=$1 returning *",[row.id,link.order_id,link.id,url])).rows[0]
  if(current.square_order_id!==link.order_id)fail('COACH_VIDEO_PAYMENT_MISMATCH')
  return current
 })
 return {purchase:publicPack(saved),checkoutUrl:saved.status==='checkout_ready'?url:null}
}
async function settlePack(config,row,payment,sq){
 const result=verifiedSquarePaymentSnapshot(payment,{square_order_id:row.square_order_id,cad_minor:row.cad_minor},sq)
 if(result.status==='checkout_ready')return false
 return work(config,workerActor(row.account_id),async db=>{
  await lockAccount(db,row.account_id)
  const current=(await db.query('select * from '+PACK+' where id=$1 and account_id=$2 for update',[row.id,row.account_id])).rows[0]
  if(!current||current.environment!==sq.environment||current.square_order_id!==row.square_order_id)fail('COACH_VIDEO_PAYMENT_MISMATCH')
  if(current.square_payment_id&&current.square_payment_id!==result.paymentId)fail('COACH_VIDEO_PAYMENT_MISMATCH')
  if(current.status==='refunded')return true
  if(result.status==='payment_review'){
   // A partial or full reversal freezes the whole pack; owner resolves disputes.
   await db.query('update '+PACK+" set status='refunded',square_payment_id=$2,updated_at=now() where id=$1",[current.id,result.paymentId]);return true
  }
  if(!['paid','checkout_ready'].includes(current.status))fail('COACH_VIDEO_PAYMENT_MISMATCH')
  await db.query('update '+PACK+" set status='paid',square_payment_id=$2,updated_at=now() where id=$1",[current.id,result.paymentId])
  await db.query("insert into app_private.video_credit_grants(account_id,grant_key,kind,credits,coach_purchase_id) values($1,$2,'paid',$3,$4) on conflict(coach_purchase_id) do nothing",[current.account_id,'coach-pack:'+current.id,current.credits,current.id])
  return true
 },true)
}
export async function coachPackWebhook(config,sq,paymentId){
 if(!schema())return false
 const response=await squareApiRequest(sq,'GET','/v2/payments/'+paymentId),payment=response?.payment
 if(!payment||payment.id!==paymentId||!payment.order_id)fail('COACH_VIDEO_PAYMENT_MISMATCH',403)
 const row=await work(config,null,async db=>(await db.query('select * from '+PACK+' where square_order_id=$1 and environment=$2',[payment.order_id,sq.environment])).rows[0],true)
 if(!row){
  if(typeof payment.note==='string'&&/^HH Coach Credits [a-f0-9-]{36}$/i.test(payment.note))fail('COACH_VIDEO_RECONCILIATION_REQUIRED',503)
  return false
 }
 await settlePack(config,row,payment,sq)
 return true
}
export async function resumeCoachPack(config,actor,id,origin){
 if(!schema())fail('COACH_VIDEO_UNAVAILABLE',503)
 requireUUID(id)
 const row=await transaction(config,actor,async db=>(await db.query('select * from '+PACK+' where id=$1 and account_id=$2 and environment=$3',[id,actor.id,getSquareGatewayConfig().environment])).rows[0])
 if(!row||!['pending','checkout_ready'].includes(row.status))fail('COACH_VIDEO_NOT_FOUND',404)
 return createCoachPack(config,actor,{action:'buy',operationId:row.operation_id,pack:row.pack,locale:row.locale},origin)
}
export async function refreshCoachPack(config,actor,id){
 if(!schema())fail('COACH_VIDEO_UNAVAILABLE',503)
 requireUUID(id)
 const sq=getSquareGatewayConfig()
 if(!sq.enabled)fail('COACH_VIDEO_PAYMENT_UNAVAILABLE',503)
 const row=await transaction(config,actor,async db=>(await db.query('select * from '+PACK+' where id=$1 and account_id=$2 and environment=$3',[id,actor.id,sq.environment])).rows[0])
 if(!row)fail('COACH_VIDEO_NOT_FOUND',404)
 if(!row.square_order_id||row.status==='refunded')return
 const order=(await squareApiRequest(sq,'GET','/v2/orders/'+row.square_order_id))?.order
 if(order?.id!==row.square_order_id||order.location_id!==sq.locationId)fail('COACH_VIDEO_PAYMENT_MISMATCH')
 const ids=[...new Set([row.square_payment_id,...(order.tenders||[]).map(t=>t.payment_id||t.id)].filter(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{5,192}$/.test(x)))]
 for(const paymentId of ids.slice(0,4)){
  const response=await squareApiRequest(sq,'GET','/v2/payments/'+paymentId)
  if(response?.payment?.id!==paymentId)fail('COACH_VIDEO_PAYMENT_MISMATCH',403)
  if(await settlePack(config,row,response.payment,sq))break
 }
}
async function sourceMedia(order){
 const anchor=REACTION_V4_ANCHORS[order.coachId]
 const r=await fetch(CANONICAL+'/images/holistic-house/my-coach-motion/reaction-v4/'+order.coachId+'-original-contact-anchor-v3.png',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)})
 if(!r.ok||!r.body||Number(r.headers.get('content-length')||0)>8_000_000)fail('COACH_VIDEO_ASSET_UNAVAILABLE',503)
 let size=0;const chunks=[]
 for await(const chunk of r.body){size+=chunk.length;if(size>8_000_000)fail('COACH_VIDEO_ASSET_UNAVAILABLE',503);chunks.push(Buffer.from(chunk))}
 const png=Buffer.concat(chunks)
 if(digest(png)!==anchor.pngSha256)fail('COACH_VIDEO_ASSET_UNAVAILABLE',503)
 const sharp=(await import('sharp')).default
 const image=await sharp(png,{limitInputPixels:4_000_000}).resize({width:720,withoutEnlargement:true}).jpeg({quality:75}).toBuffer()
 let audio
 if(order.mode==='s2v'){
  const config=geminiCoachTtsConfig(process.env,'gemini_tts_free'),voiceName=lockedCoachSessionVoice(order.coachId,order.locale)
  if(!config||!voiceName)fail('COACH_VIDEO_VOICE_UNAVAILABLE',503)
  const wav=await synthesizeGeminiCoachTts({config,input:{personaId:order.coachId,locale:order.locale,voiceName,text:order.text},signal:AbortSignal.timeout(18000)})
  if(!validCoachWav(wav))fail('COACH_VIDEO_VOICE_UNAVAILABLE',503)
  audio=downsampleCoachWav(wav)
 }
 const input={mode:order.mode,image,audio}
 buildWanInput(input)
 return input
}
async function failOrder(config,row,state,expectedToken=null){
 return work(config,workerActor(row.account_id),async db=>{
  await lockAccount(db,row.account_id)
  const current=(await db.query('select * from '+ORDER+' where id=$1 for update',[row.id])).rows[0]
  if(!current||!['submitting','generating','archiving','unknown'].includes(current.status))return
  if(expectedToken!==null&&current.archive_token!==expectedToken)return
  if(expectedToken===null&&current.status==='archiving')return
  await db.query("update app_private.video_credit_charges set status='released',updated_at=now() where account_id=$1 and operation_id=$2 and status='held' and sku in ('coach_reaction','coach_support')",[row.account_id,row.operation_id])
  // If a prior archive attempt persisted bytes, clean the private object after
  // the worker lease expires. The receipt remains failed/unknown and uncharged.
  if(current.asset_sha256)await db.query('insert into app_private.coach_video_cleanup(order_id,account_id) values($1,$2) on conflict(order_id) do nothing',[current.id,current.account_id])
  await db.query('update '+ORDER+' set status=$2,archive_token=null,updated_at=now() where id=$1',[row.id,state])
 },true)
}
export async function orderCoachVideo(config,actor,body){
 let order
 try{order=normalizeOrder(body,approvedCoaches)}catch{fail('COACH_VIDEO_INVALID_ORDER',400)}
 if(!schema()||!pilotAccountAllowed(process.env,actor.id)||!usable(order.coachId,order.format,order.locale)||!config.secretKey)fail('COACH_VIDEO_UNAVAILABLE',503)
 await checkPrivateMediaStorage(config)
 const existing=await transaction(config,actor,async db=>(await db.query('select * from '+ORDER+' where account_id=$1 and operation_id=$2',[actor.id,order.operationId])).rows[0])
 if(existing){
  if(existing.coach_id!==order.coachId||existing.format!==order.format||existing.locale!==order.locale||existing.topic!==order.topic)fail('COACH_VIDEO_OPERATION_MISMATCH')
  return publicOrder(existing)
 }
 // Reserve before any paid inference. Global lock + immutable order receipt.
 const reserved=await work(config,actor,async db=>{
  await db.query("select pg_advisory_xact_lock(hashtext('hh-coach-video-global'))")
  await lockAccount(db,actor.id)
  const prior=(await db.query('select * from '+ORDER+' where account_id=$1 and operation_id=$2',[actor.id,order.operationId])).rows[0]
  if(prior){
   if(prior.coach_id!==order.coachId||prior.format!==order.format||prior.locale!==order.locale||prior.topic!==order.topic)fail('COACH_VIDEO_OPERATION_MISMATCH')
   return {row:prior,created:false}
  }
  const recent=(await db.query('select * from '+ORDER+" where account_id=$1 and coach_id=$2 and format=$3 and locale=$4 and topic=$5 and status in ('submitting','generating','archiving') order by created_at desc limit 1",[actor.id,order.coachId,order.format,order.locale,order.topic])).rows[0]
  if(recent)return {row:recent,created:false}
  const global=(await db.query("select count(*)::int n from "+ORDER+" where created_at>=date_trunc('day',now() at time zone 'UTC') at time zone 'UTC'")).rows[0]
  const own=(await db.query("select count(*)::int n from "+ORDER+" where account_id=$1 and (created_at>now()-interval '1 day' or status in ('submitting','generating','archiving'))",[actor.id])).rows[0]
  const stored=(await db.query("select coalesce(sum(case when status in ('submitting','generating','archiving','deleting') then 12000000 else coalesce(bytes,0) end),0)::bigint n from "+ORDER+" where (status in ('submitting','generating','archiving','ready','deleting') or (status in ('failed','unknown') and asset_sha256 is not null))")).rows[0]
  if(global.n>=10||own.n>=2||Number(stored.n)+MAX_BYTES>150_000_000)fail('COACH_VIDEO_LIMIT',429)
  if(await balance(db,actor.id)<order.credits)fail('VIDEO_CREDITS_INSUFFICIENT',402)
  await db.query("insert into app_private.video_credit_charges(account_id,operation_id,credits,starter_used,monthly_used,paid_used,sku,price_version,expires_at) values($1,$2,$3,0,0,$3,$4,'coach-video-v1',now()+interval '30 days')",[actor.id,order.operationId,order.credits,'coach_'+order.format])
  const row=(await db.query('insert into '+ORDER+"(id,account_id,operation_id,coach_id,format,topic,locale,credits,status) values($1,$2,$3,$4,$5,$6,$7,$8,'submitting') returning *",[randomUUID(),actor.id,order.operationId,order.coachId,order.format,order.topic,order.locale,order.credits])).rows[0]
  return {row,created:true}
 })
 const row=reserved.row
 if(!reserved.created)return publicOrder(row)
 let input
 try{input=await sourceMedia(order)}catch{await failOrder(config,row,'failed');return {...publicOrder(row),status:'failed'}}
 try{
  const result=await submitWanClip(input,{callbackId:row.id})
  const saved=await work(config,actor,async db=>(await db.query('update '+ORDER+" set provider_id=$2,status='generating',updated_at=now() where id=$1 and account_id=$3 and status='submitting' returning *",[row.id,result.id,actor.id])).rows[0])
  if(!saved)fail('COACH_VIDEO_SUBMISSION_UNCERTAIN',503)
  return publicOrder(saved)
 }catch{
  // A POST may have reached Replicate despite a lost response. Never retry.
  // Refund the customer; do not accept a late callback as a new charge.
  await failOrder(config,row,'unknown')
  return {...publicOrder(row),status:'unknown'}
 }
}
async function reconcileOrder(config,row,{signal}={}){
 if(!row.provider_id||!['generating','archiving'].includes(row.status))return false
 // Claim before network I/O; only this lease may complete the debit. For
 // interrupted uploads, the recorded hash allows recovery after CDN expiry.
 const token=randomUUID()
 const claimed=await work(config,workerActor(row.account_id),async db=>(await db.query('update '+ORDER+" set status='archiving',archive_token=$2,updated_at=now() where id=$1 and (status='generating' or (status='archiving' and updated_at<now()-interval '4 minutes')) returning *",[row.id,token])).rows[0],true)
 if(!claimed)return false
 let bytes
 try{
  const key=assetKey(claimed)
  if(claimed.asset_sha256&&claimed.bytes){
   const {data,error}=await storage(config).download(key)
   if(!error&&data&&data.size===Number(claimed.bytes)&&data.size<=MAX_BYTES){
    const saved=Buffer.from(await data.arrayBuffer())
    if(digest(saved)===claimed.asset_sha256&&validateCoachVideoMp4(saved,row.format==='support'))bytes=saved
   }
  }
  if(!bytes){
   if(Date.now()-Date.parse(row.created_at)>75*60000){await failOrder(config,claimed,'failed',token);return true}
   const result=await getWanClip(row.provider_id,{signal})
   if(['failed','canceled','aborted'].includes(result.state)){await failOrder(config,claimed,'failed',token);return true}
   if(result.state!=='succeeded'){
    await work(config,workerActor(row.account_id),db=>db.query('update '+ORDER+" set status='generating',archive_token=null,updated_at=now() where id=$1 and archive_token=$2",[row.id,token]),true)
    return false
   }
   if(!result.output){await failOrder(config,claimed,'failed',token);return true}
   bytes=await downloadWanClip(result.output,{signal})
   if(bytes.length>MAX_BYTES||!validateCoachVideoMp4(bytes,row.format==='support')){await failOrder(config,claimed,'failed',token);return true}
   await checkPrivateMediaStorage(config)
   const sha=digest(bytes)
   if(claimed.asset_sha256&&claimed.asset_sha256!==sha)fail('COACH_VIDEO_ARCHIVE_MISMATCH')
   // Commit hash before upload, so restart can verify the archived bytes.
   const prepared=await work(config,workerActor(row.account_id),db=>db.query('update '+ORDER+" set asset_sha256=$3,bytes=$4 where id=$1 and status='archiving' and archive_token=$2 returning id",[row.id,token,sha,bytes.length]),true)
   if(prepared.rows.length!==1||signal?.aborted)throw Error('WAN_ARCHIVE_RETRY')
   const {error}=await storage(config).upload(key,bytes,{contentType:'video/mp4',upsert:false,cacheControl:'0'})
   if(error){
    const {data,error:readError}=await storage(config).download(key)
    if(readError||!data||data.size!==bytes.length||digest(Buffer.from(await data.arrayBuffer()))!==sha)throw Error('WAN_ARCHIVE_RETRY')
   }
  }
  const sha=digest(bytes)
  await work(config,workerActor(row.account_id),async db=>{
   await lockAccount(db,row.account_id)
   const current=(await db.query('select * from '+ORDER+' where id=$1 for update',[row.id])).rows[0]
   if(!current||current.status!=='archiving'||current.archive_token!==token||current.asset_sha256!==sha||Number(current.bytes)!==bytes.length)fail('COACH_VIDEO_STATE_MISMATCH')
   if(!(await paidFunding(db,row.account_id)).covered){
    await db.query("update app_private.video_credit_charges set status='released',updated_at=now() where account_id=$1 and operation_id=$2 and status='held' and sku in ('coach_reaction','coach_support')",[row.account_id,row.operation_id])
    await db.query('update '+ORDER+" set status='deleting',archive_token=null,updated_at=now() where id=$1",[row.id])
    return
   }
   const charged=(await db.query("update app_private.video_credit_charges set status='completed',artifact_bytes=$3,updated_at=now() where account_id=$1 and operation_id=$2 and status='held' and sku in ('coach_reaction','coach_support') returning operation_id",[row.account_id,row.operation_id,bytes.length])).rows[0]
   if(!charged)fail('COACH_VIDEO_SETTLEMENT_FAILED',503)
   await db.query('update '+ORDER+" set status='ready',archive_token=null,asset_sha256=$2,bytes=$3,updated_at=now() where id=$1",[row.id,sha,bytes.length])
  },true)
  return true
 }catch{
  // Existing job only: allow an archive retry, never another prediction.
  await work(config,workerActor(row.account_id),db=>db.query('update '+ORDER+" set status='generating',archive_token=null,updated_at=now() where id=$1 and status='archiving' and archive_token=$2",[row.id,token]),true).catch(()=>{})
  throw Error('COACH_VIDEO_ARCHIVE_RETRY')
 }
}
export async function coachWanCallback(config,id){
 if(!schema())return false
 requireUUID(id)
 const row=await work(config,null,async db=>(await db.query('select * from '+ORDER+' where id=$1',[id])).rows[0],true)
 if(!row)return true
 if(row.status==='submitting')return false
 if(['ready','failed','unknown','deleting','deleted'].includes(row.status))return true
 return reconcileOrder(config,row)
}
export async function refreshCoachVideo(config,actor,id){
 if(!schema())fail('COACH_VIDEO_UNAVAILABLE',503)
 requireUUID(id)
 const row=await transaction(config,actor,async db=>(await db.query('select * from '+ORDER+' where id=$1 and account_id=$2',[id,actor.id])).rows[0])
 if(!row||['deleted','deleting'].includes(row.status))fail('COACH_VIDEO_NOT_FOUND',404)
 if(['generating','archiving'].includes(row.status))await reconcileOrder(config,row)
 const current=await transaction(config,actor,async db=>(await db.query('select * from '+ORDER+' where id=$1 and account_id=$2',[id,actor.id])).rows[0])
 return {...publicOrder(current),url:current.status==='ready'?await signedVideo(config,current):null}
}

async function finishDeletion(config,row){
 const key=assetKey(row)
 const {error}=await storage(config).remove([key])
 if(error)fail('COACH_VIDEO_DELETE_PENDING',503)
 await work(config,workerActor(row.account_id),db=>db.query('update '+ORDER+" set status='deleted',archive_token=null,asset_sha256=null,bytes=null,updated_at=now() where id=$1 and status='deleting'",[row.id]),true)
}
export async function deleteCoachVideo(config,actor,id){
 if(!schema())fail('COACH_VIDEO_UNAVAILABLE',503)
 requireUUID(id)
 const row=await work(config,actor,async db=>{
  await lockAccount(db,actor.id)
  const current=(await db.query('select * from '+ORDER+' where id=$1 and account_id=$2 for update',[id,actor.id])).rows[0]
  if(!current)fail('COACH_VIDEO_NOT_FOUND',404)
  if(current.status==='deleted')return current
  if(!['ready','deleting'].includes(current.status))fail('COACH_VIDEO_DELETE_NOT_READY')
  return (await db.query('update '+ORDER+" set status='deleting',updated_at=now() where id=$1 returning *",[id])).rows[0]
 })
 if(row.status!=='deleted')await finishDeletion(config,row)
 return {id,status:'deleted'}
}
// Existing protected five-minute cron. At most one recovery operation per tick,
// no new prediction or paid retry. A callback/client refresh remains primary.
export async function recoverCoachVideoCommerce(config,{signal}={}){
 if(!schema()||process.env.HH_COACH_VIDEO_RECOVERY_APPROVED!=='true')return {handled:0}
 const candidate=await work(config,null,async db=>(await db.query(
  'select * from '+ORDER+" where (status='submitting' and updated_at<now()-interval '15 minutes') or (status='generating' and updated_at<now()-interval '4 minutes') or (status='archiving' and updated_at<now()-interval '4 minutes') or status='deleting' order by updated_at limit 1")).rows[0],true)
 if(candidate){
  const action=recoveryAction(candidate,Date.now())
  if(action==='delete')await finishDeletion(config,candidate)
  else if(action==='release_unknown')await failOrder(config,candidate,'unknown')
  else if(action==='expire'||action==='poll'||action==='archive'){
   if(!signal?.aborted){
    const done=await reconcileOrder(config,candidate,{signal})
    if(!done)await work(config,workerActor(candidate.account_id),db=>db.query('update '+ORDER+" set updated_at=now() where id=$1 and status='generating'",[candidate.id]),true)
   }
  }
  return {handled:1}
 }
 const erased=await work(config,null,async db=>(await db.query('select order_id,account_id from app_private.coach_video_cleanup where not_before<=now() order by created_at limit 1')).rows[0],true)
 if(!erased||signal?.aborted)return {handled:0}
 const existing=await work(config,null,async db=>(await db.query('select id,account_id,status from '+ORDER+' where id=$1',[erased.order_id])).rows[0],true)
 if(existing&&(existing.account_id!==erased.account_id||!['failed','unknown','deleted'].includes(existing.status)))fail('COACH_VIDEO_ERASURE_CONFLICT')
 const {error}=await storage(config).remove([assetKey({id:erased.order_id,account_id:erased.account_id})])
 if(error)fail('COACH_VIDEO_DELETE_PENDING',503)
 await work(config,null,async db=>{
  await db.query('delete from app_private.coach_video_cleanup where order_id=$1',[erased.order_id])
  await db.query('update '+ORDER+" set bytes=null,asset_sha256=null where id=$1 and status in ('failed','unknown','deleted')",[erased.order_id])
 },true)
 return {handled:1}
}
