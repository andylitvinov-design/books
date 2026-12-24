import 'server-only'
import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto'
import { databasePool,consumeRate } from '../app/database.js'
import { seal, operationHash } from '../app/crypto.js'
import { businessHash, providerMessageHash } from './messenger-store.js'
import { channelTransportReady, telegramBusinessTransportReady, telegramPilotReady, telegramPublicDiagnosticReady, telegramBotBusinessId, whatsappPilotReady } from './messenger-policy.js'
import { AppError } from '../assessments/contracts.js'
import { telegramDiagnosticReady, telegramPublicStartRequested, transitionTelegramDiagnostic, telegramReplyConsentTimestamp } from './telegram-diagnostic.mjs'
import { verifyTelegramSecondAccountInvite } from './telegram-second-pilot.mjs'
import { telegramDiagnosticDailyReplyCount, telegramV2CoachingLink } from './telegram-diagnostic-v2.mjs'
import {telegramDirectChatReady,telegramDirectChatStartLocale,telegramDirectChatAgree,telegramDirectChatPrompt} from './telegram-direct-chat.mjs'
import {validateMessageText} from './messenger-policy.js'
import { issueTelegramCoachingHandoff } from '../coaching/telegram-handoff.mjs'
import { telegramMarketingIntent, telegramMarketingActive, telegramMarketingNotice } from './telegram-marketing.mjs'
import { telegramInlineCallbackSelection, telegramInlineActionAllowed } from './telegram-inline-buttons.mjs'
import {recordInternalSalesbotInbound} from './salesbot-internal-runtime.js'
import {whatsappExpressReviewLocale} from './express-review-channel-handoff.mjs'
import { whatsappIntakeReady, whatsappIntakeEvent } from './whatsapp-intake.mjs'
import {analysisWaContinuationEnabled,analysisWaConsentLocale,analysisMediaCaption,analysisDrawingEnvelope,verifiedExpressAnalysisDrawing} from '../coaching/express-analysis-messenger.mjs'
import {WHATSAPP_NUMBER} from '../whatsapp-enquiry.js'
import {specialistRequestReference,specialistRequestEnvelope,specialistReply} from '../coaching/express-analysis-specialist.mjs'
import {whatsappLinkReady,whatsappWebhookReady,isWhatsAppLinkCommand,whatsappLinkToken,whatsappProofAllowed,whatsappStop} from './whatsapp-account-link.mjs'
import { normalizeTaoIdeasInstagramMessages } from './instagram-tao-inbox.mjs'
const safeString=(value,limit=120)=>String(value??'').replace(/[\r\n\u0000-\u001f]/g,' ').trim().slice(0,limit)
function constantEqual(a,b){
  if(!a||!b)return false
  const left=Buffer.from(a),right=Buffer.from(b)
  return left.length===right.length&&timingSafeEqual(left,right)
}
export function verifyMessengerWebhook(provider,raw,headers,env=process.env){
  // Only a signed Telegram Business update may bypass the unrelated public
  // bot/pilot transport gate. Verify the secret BEFORE reading the JSON shape.
  let signedBusiness=false
  if(provider==='telegram'&&telegramBusinessTransportReady(env)&&
     constantEqual(headers.get('x-telegram-bot-api-secret-token'),
       env.HH_CRM_MSG_TELEGRAM_WEBHOOK_SECRET)){
    try{
      const update=JSON.parse(raw.toString('utf8'))
      signedBusiness=Number.isSafeInteger(update?.update_id)&&
        (Boolean(update.business_message&&typeof update.business_message==='object')||
         Boolean(update.business_connection&&typeof update.business_connection==='object'))
    }catch{}
  }
  if(!channelTransportReady(provider,env)&&
     !(provider==='whatsapp'&&whatsappWebhookReady(env))&&!signedBusiness)return false
  if(provider==='telegram') return constantEqual(
    headers.get('x-telegram-bot-api-secret-token'),env.HH_CRM_MSG_TELEGRAM_WEBHOOK_SECRET)
  const supplied=headers.get('x-hub-signature-256')||''
  if(!/^sha256=[0-9a-f]{64}$/i.test(supplied)) return false
  const expected='sha256='+createHmac('sha256',env.HH_CRM_MSG_META_APP_SECRET).update(raw).digest('hex')
  return constantEqual(supplied,expected)
}
export function verifyMessengerChallenge(provider,url,env=process.env){
  if(provider==='telegram'||(!channelTransportReady(provider,env)&&!(provider==='whatsapp'&&whatsappWebhookReady(env)))) return null
  const query=new URL(url).searchParams
  if(query.get('hub.mode')!=='subscribe'||
      !constantEqual(query.get('hub.verify_token'),env.HH_CRM_MSG_META_VERIFY_TOKEN))return null
  const challenge=query.get('hub.challenge')||''
  return /^[A-Za-z0-9_-]{1,200}$/.test(challenge)?challenge:null
}
export function normalizeMessengerUpdates(provider,payload,env=process.env){
  const events=[]
  if(provider==='telegram'){
    const message=payload?.message
    if(message?.chat?.type==='private'&&message.from?.is_bot!==true&&
       Number.isSafeInteger(payload.update_id)&&message.chat?.id){
      const text=safeString(message.text||'[Non-text message]',1200)
      // Native Telegram OGG/Opus voice note metadata only; no download here.
      const isTelegramVoice=Boolean(message.voice);
      const voiceNote=isTelegramVoice&&!message.forward_origin&&!message.is_automatic_forward
        ?{fileId:message.voice.file_id,bytes:message.voice.file_size,
          seconds:message.voice.duration,mime:message.voice.mime_type||'audio/ogg'}:null
      // Telegram PhotoSize.file_size is optional. The signed webhook may
      // retain an image ID without a declared size; only V3's authenticated
      // post-commit file-byte verifier may mark that media as received.
      // Legacy V2 retains its own strict declared-size acceptance.
      const photo=(message.photo||[]).filter(item=>item?.file_id&&
        (item.file_size==null||(Number.isSafeInteger(item.file_size)&&item.file_size>0)))
        .sort((a,b)=>Number(a.file_size||0)-Number(b.file_size||0)).at(-1)
      const document=message.document&&['image/jpeg','image/png'].includes(message.document.mime_type)
        ? message.document:null
      const attachment=photo||document
      const start=text.startsWith('/start')
      events.push({type:'incoming',accountId:null,userId:String(message.chat.id),
        rawText:message.text ? text : '',voiceNote,isTelegramVoice,
        ...(!attachment?{analysisDirectPeer:message.from?.is_bot===false&&String(message.from.id)===String(message.chat.id)&&Number.isSafeInteger(message.date)&&message.date>0&&!message.forward_origin&&!message.is_automatic_forward}:{}),
        photoFileId:attachment?.file_id||null,photoBytes:attachment?.file_size||null,
        ...(attachment?{analysisDrawingReference:analysisMediaCaption(message.caption).reference,analysisMediaKind:analysisMediaCaption(message.caption).kind,analysisMediaArchive:analysisMediaCaption(message.caption).archive,analysisDirectPeer:message.from?.is_bot===false&&String(message.from.id)===String(message.chat.id)&&Number.isSafeInteger(message.date)&&message.date>0&&!message.forward_origin&&!message.is_automatic_forward}:{}),
        name:safeString([message.from.first_name,message.from.last_name].filter(Boolean).join(' ')||'Telegram contact'),
        language:message.from.language_code,body:start?'Started conversation':text,
        eventId:'tg:'+payload.update_id,messageId:'tg:'+message.chat.id+':'+message.message_id,
        sentAt:Number(message.date)*1000||Date.now(),
        stop:/^\/(stop|unsubscribe)(?:@\w+)?$/i.test(text)})
    }
    const click=payload?.callback_query
    // Inline callbacks originate from a private Telegram bot message, and
    // only its original private-chat participant may press its buttons.
    if(click&&Number.isSafeInteger(payload.update_id)&&
       click.message?.chat?.type==='private'&&
       click.message?.from?.is_bot===true&&
       click.from?.is_bot!==true&&
       String(click.message.chat.id)===String(click.from?.id)&&
       /^\d{1,25}$/.test(String(click.from.id))&&
       Number.isSafeInteger(click.message.message_id)&&
       click.message.message_id>0&&
       /^[A-Za-z0-9_-]{4,128}$/.test(String(click.id||''))){
      const selection=telegramInlineCallbackSelection(click.data)
      const base={callbackId:click.id,callbackMessageId:click.message.message_id,
        userId:String(click.from.id)}
      if(!selection){
        events.push({type:'callback_ignored',...base})
      }else{
        events.push({...base,type:'incoming',accountId:null,
          rawText:selection.rawText,inlineAction:selection.inlineAction,
          inlineLocale:selection.locale,photoFileId:null,photoBytes:null,
          name:safeString([click.from.first_name,click.from.last_name]
            .filter(Boolean).join(' ')||'Telegram contact'),
          language:click.from.language_code,body:selection.rawText,
          eventId:'tg:'+payload.update_id,messageId:'tgcb:'+click.id,
          sentAt:Date.now(),stop:/^\/stop$/.test(selection.rawText)})
      }
    }
  }else if(provider==='whatsapp'){
    for(const entry of payload?.entry||[]){
      for(const change of entry.changes||[]){
        const value=change?.value
        const accountId=String(value?.metadata?.phone_number_id||'')
        for(const m of value?.messages||[]){
          const body=m.type==='text'?m.text?.body:
            m.type==='button'?m.button?.text:
            m.type==='interactive'?(m.interactive?.button_reply?.title||m.interactive?.list_reply?.title):
            m.type==='image'?(m.image?.caption||'[Voluntary photo]'):
            '[Non-text message]'
          if(!/^[1-9][0-9]{7,14}$/.test(String(m.from||''))||!m.id||
             !/^[0-9]{10,11}$/.test(String(m.timestamp||'')))continue
          const media=m.type==='image'&&['image/jpeg','image/png'].includes(m.image?.mime_type)&&
            /^[0-9]{10,40}$/.test(String(m.image?.id||''))?String(m.image.id):null
          const name=(value?.contacts||[]).find(c=>c.wa_id===m.from)?.profile?.name||'WhatsApp contact'
          const safeBody=safeString(body,1200)
          // The customer sends the static language marker from their site
          // locale. This records the right language in CRM; it is NOT a
          // WhatsApp SalesBot activation or a permission for auto-replies.
          // The signed source text retains WhatsApp's line breaks; safeBody is
          // presentation-normalized and would hide the anchored locale marker.
          const diagnosticLocale=whatsappExpressReviewLocale(String(body??''))
          events.push({type:'incoming',accountId,userId:String(m.from),name:safeString(name),
            rawText:m.type==='image'?'':String(body??'').slice(0,1200),photoFileId:media,
            ...(m.type==='text'&&!m.context?.forwarded&&!m.context?.frequently_forwarded?{analysisDirectPeer:true}:{}),
            ...(media?{analysisDrawingReference:analysisMediaCaption(m.image?.caption).reference,analysisMediaKind:analysisMediaCaption(m.image?.caption).kind,analysisMediaArchive:analysisMediaCaption(m.image?.caption).archive}:{}),
            waProviderSentAt:/^[0-9]{10,11}$/.test(String(m.timestamp||''))?Number(m.timestamp)*1000:null,
            language:diagnosticLocale||null,diagnosticLocale:diagnosticLocale||null,
            body:safeBody,eventId:'wa:'+m.id,messageId:'wa:'+m.id,
            sentAt:Number(m.timestamp)*1000,
            stop:/^(?:\/?stop|стоп|остановить|parar|detener)$/i.test(String(body).trim())})
        }
        for(const status of value?.statuses||[]){
          if(status.id&&['delivered','read','failed'].includes(status.status))
            events.push({type:'receipt',accountId,messageId:String(status.id),status:status.status})
        }
      }
    }
  }else if(provider==='instagram'){
    try {
      events.push(...normalizeTaoIdeasInstagramMessages(payload,env.HH_CRM_MSG_INSTAGRAM_ID))
    }catch {
      throw new AppError('PAYLOAD_TOO_LARGE',413)
    }
  }else if(provider==='messenger'){
    for(const entry of payload?.entry||[]){
      for(const event of entry.messaging||[]){
        const m=event.message
        if(!m?.mid||m.is_echo||!event.sender?.id)continue
        const body=safeString(m.text||'[Non-text message]',1200)
        events.push({type:'incoming',accountId:String(entry.id),userId:String(event.sender.id),
          name:provider==='instagram'?'Instagram contact':'Messenger contact',language:null,body,
          eventId:provider+':'+m.mid,messageId:provider+':'+m.mid,
          sentAt:Number(event.timestamp)||Date.now(),stop:/^stop$/i.test(body)})
      }
    }
  }
  if(events.length>30) throw new AppError('PAYLOAD_TOO_LARGE',413)
  return events
}
export async function webhookTransaction(config,work){
  const db=await databasePool(config).connect()
  try{
    await db.query('BEGIN')
    const permissions=(await db.query('select rolsuper,rolbypassrls from pg_roles where rolname=current_user')).rows[0]
    if(!config.test&&(permissions?.rolsuper||permissions?.rolbypassrls))throw new AppError('DATABASE_ROLE_UNSAFE',503)
    await db.query('SET LOCAL ROLE hh_app_inbox')
    const value=await work(db)
    await db.query('COMMIT')
    return value
  }catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}
  finally{db.release()}
}
// Only a signed official Meta webhook can link an already signed-in account.
// Never grant website login, CRM ingress, templates or marketing by link proof.
export async function processWhatsAppAccountLink(event,config,env=process.env){
 if(event?.type!=='incoming')return {handled:false}
 const command=isWhatsAppLinkCommand(event.rawText),stop=whatsappStop(event.rawText)
 if(!command&&!stop)return {handled:false}
 if(!whatsappProofAllowed(event,env,Date.now(),stop))return {handled:command}
 const businessDigest=businessHash('whatsapp',String(event.accountId),config)
 const userDigest=operationHash({scope:'crm-msg-user',provider:'whatsapp',
   accountDigest:businessDigest,userId:String(event.userId)},config)
 const token=command?whatsappLinkToken(event.rawText):null
 if(command&&!token)return {handled:true}
 await webhookTransaction(config,async db=>{
  const row=(await db.query(
   "select pg_catalog.to_regprocedure('app_private.crm_whatsapp_claim_verified(text,text,text)') is not null "+
   "and pg_catalog.to_regprocedure('app_private.crm_whatsapp_revoke_verified(text,text,timestamptz)') is not null as ok"
  )).rows[0]
  if(row?.ok!==true)return
  if(stop)await db.query('select app_private.crm_whatsapp_revoke_verified($1,$2,$3)',
   [businessDigest,userDigest,new Date(event.waProviderSentAt).toISOString()])
  else{
   const hash=operationHash({scope:'hh-wa-account-link',token},config)
   await db.query('select app_private.crm_whatsapp_claim_verified($1,$2,$3)',
    [hash,businessDigest,userDigest])
  }
 })
 return {handled:command}
}

export async function ingestMessengerUpdate(provider,event,config,env=process.env){
  // Telegram pilot MUST reject all non-test accounts before any database read
  // or lead creation. A verified webhook for the bot is not marketing consent.
  if(provider==='telegram'&&telegramPilotReady(env)&&
      (event.type!=='incoming'||String(event.userId)!==env.HH_CRM_MSG_TELEGRAM_PILOT_CHAT_ID))
    return false
  if(provider==='whatsapp'&&whatsappPilotReady(env)&&event.type==='incoming'&&
      String(event.userId)!==env.HH_CRM_MSG_WHATSAPP_PILOT_WA_ID)return false
  const businessId=event.accountId||(provider==='telegram'?telegramBotBusinessId(env):null)
  if(!businessId||!/^\d{5,25}$/.test(String(businessId)))return false
  const accountDigest=businessHash(provider,businessId,config)
  return webhookTransaction(config,db=>ingestMessengerEventInTransaction(db,provider,event,config,accountDigest))
}
export async function ingestMessengerEventInTransaction(db,provider,event,config,accountDigest,onStored=null){
    if(event.type==='receipt'){
      const providerDigest=providerMessageHash(provider,event.messageId,config)
      const row=(await db.query('select app_private.crm_msg_receipt($1,$2,$3,$4) as recorded',
        [provider,accountDigest,providerDigest,event.status])).rows[0]
      return !!row?.recorded
    }
    if(!/^\d{1,25}$/.test(event.userId))return false
    const ref=(await db.query('select owner_id,account_id from app_private.crm_msg_resolve($1,$2)',
      [provider,accountDigest])).rows[0]
    if(!ref) return false
    const owner=ref.owner_id,accountId=ref.account_id,contactId=randomUUID(),messageId=randomUUID()
    const userHash=operationHash({scope:'crm-msg-user',provider,accountDigest,userId:event.userId},config)
    const userCipher=seal({externalId:event.userId},{accountId:owner,recordId:accountId,field:'crm.msgidentity'},config)
    const name=safeString(event.name,80)||'New enquiry'
    const displayCipher=seal({name},{accountId:owner,recordId:accountId,field:'crm.msgdisplay'},config)
    const contactCipher=seal({displayName:name,email:'',phone:''},
      {accountId:owner,recordId:contactId,field:'crm.contact'},config)
    const contactEmailHash=operationHash({scope:'crm-msg-contact',owner,accountDigest,userHash},config)
    const messageCipher=seal({text:safeString(event.body,1200)||'[Non-text message]',
      ...(provider==='telegram'&&event.telegramPhotoFileId
        ?{telegramPhotoFileId:event.telegramPhotoFileId,
          ...(event.telegramPhotoPurpose==='drawing'||event.telegramPhotoPurpose==='portrait'
            ?{telegramPhotoPurpose:event.telegramPhotoPurpose}:{})}:{} ),
      ...(provider==='whatsapp'&&/^[0-9]{10,40}$/.test(String(event.whatsappPhotoMediaId||''))
        ?{whatsappPhotoMediaId:String(event.whatsappPhotoMediaId),
          whatsappPhotoPurpose:event.whatsappPhotoPurpose==='drawing'?'drawing':'portrait'}:{})},
      {accountId:owner,recordId:messageId,field:'crm.msgbody'},config)
    const providerHash=providerMessageHash(provider,event.messageId,config)
    const eventHash=operationHash({scope:'crm-msg-event',provider,accountDigest,eventId:event.eventId},config)
    const language=event.diagnosticLocale||
      (event.language?.startsWith('ru')?'ru':event.language?.startsWith('es')?'es':'en')
    const when=new Date(event.sentAt)
    if(!Number.isFinite(when.getTime()))return false
    const row=(await db.query(
      'select app_private.crm_msg_ingest($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) as saved',
      [provider,accountDigest,userHash,userCipher,displayCipher,contactId,contactCipher,
        contactEmailHash,language,messageId,messageCipher,providerHash,eventHash,when.toISOString(),!!event.stop]
    )).rows[0]
    if(row?.saved===true&&typeof onStored==='function')onStored(messageId)
    return !!row?.saved
}

// Existing exact peer / active request resolver, not a new conversation or booking.
export async function processExpressAnalysisSpecialistPrompt(provider,event,config,env=process.env){
 if(!specialistRequestReference(event?.rawText))return {handled:false}
 const envelope=specialistRequestEnvelope(provider,event,Date.now())
 if(!envelope||env.HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED!=='true'||!channelTransportReady(provider,env))return {handled:true}
 let business
 if(provider==='telegram'){
  if(String(env.HH_CRM_MSG_TELEGRAM_USERNAME||'').replace(/^@/,'').toLowerCase()!=='holistichouse_bot'||telegramPilotReady(env)&&event.userId!==String(env.HH_CRM_MSG_TELEGRAM_PILOT_CHAT_ID||''))return {handled:true}
  business=telegramBotBusinessId(env)
 }else{
  if(!analysisWaContinuationEnabled(env)||!whatsappLinkReady(env)||!whatsappProofAllowed(event,env)||env.HH_CRM_MSG_WHATSAPP_NUMBER_PUBLIC!==WHATSAPP_NUMBER)return {handled:true}
  business=String(env.HH_CRM_MSG_WHATSAPP_PHONE_ID)
 }
 if(!business||!/^\d{5,25}$/.test(business))return {handled:true}
 const digest=businessHash(provider,business,config),peer=operationHash({scope:'crm-msg-user',provider,accountDigest:digest,userId:event.userId},config)
 const target=await webhookTransaction(config,async db=>{
  const installed=(await db.query("select pg_catalog.to_regprocedure('app_private.hh_express_analysis_drawing_target_v1(text,text,text,text,timestamptz)') is not null as ready")).rows[0]?.ready===true
  if(!installed)return null
  return (await db.query('select enquiry_id,thread_id,locale from app_private.hh_express_analysis_drawing_target_v1($1,$2,$3,$4,$5)',[provider,digest,peer,envelope.reference,envelope.sentAt])).rows[0]||null
 })
 const reply=target?.enquiry_id&&target.thread_id?specialistReply(target.locale,envelope.reference):null
 if(!reply)return {handled:true}
 try{
  await consumeRate(config,{op:'express-analysis-specialist-event',provider,event:providerMessageHash(provider,event.messageId,config)},1,86400)
  await consumeRate(config,{op:'express-analysis-specialist-peer',provider,business:digest,peer},5,3600)
  await consumeRate(config,{op:'express-analysis-specialist-global'},80,3600)
 }catch(error){if(error?.code==='RATE_LIMITED')return {handled:true};throw error}
 return {handled:true,reply,to:event.userId,locale:target.locale}
}

async function readExpressAnalysisDrawing(provider,fileId,env){
 const {retrievePrivateTelegramPhoto,retrievePrivateWhatsAppPhoto}=await import('./messenger-provider.js')
 return provider==='telegram'?retrievePrivateTelegramPhoto(fileId,env):retrievePrivateWhatsAppPhoto(fileId,env)
}

// Signed webhook only. Resolve the exact active request before an official
// media read. Do not hold DB locks across provider I/O. Recheck the same
// request and sender after download; the CRM item and receipt commit together.
export async function processExpressAnalysisDrawing(provider,event,config,env=process.env){
 const drawing=analysisDrawingEnvelope(provider,event,Date.now())
 if(!drawing)return {handled:false}
 if(env.HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED!=='true'||!channelTransportReady(provider,env))
  return {handled:false}
 let business
 if(provider==='telegram'){
  if(String(env.HH_CRM_MSG_TELEGRAM_USERNAME||'').replace(/^@/,'').toLowerCase()!=='holistichouse_bot'||
     telegramPilotReady(env)&&event.userId!==String(env.HH_CRM_MSG_TELEGRAM_PILOT_CHAT_ID||''))return {handled:true,recorded:false}
  business=telegramBotBusinessId(env)
 }else{
  if(!analysisWaContinuationEnabled(env)||!whatsappLinkReady(env)||!whatsappProofAllowed(event,env)||
     env.HH_CRM_MSG_WHATSAPP_NUMBER_PUBLIC!==WHATSAPP_NUMBER)return {handled:true,recorded:false}
  business=String(env.HH_CRM_MSG_WHATSAPP_PHONE_ID)
 }
 if(!business||!/^\d{5,25}$/.test(business))return {handled:true,recorded:false}
 const digest=businessHash(provider,business,config)
 const peer=operationHash({scope:'crm-msg-user',provider,accountDigest:digest,userId:event.userId},config)
 const args=[provider,digest,peer,drawing.reference,drawing.sentAt]
 const kind=drawing.kind||'drawing'
 const archive=drawing.archive===true&&env.HH_FREE_EXPRESS_V2_ENABLED==='true'
 const archiveRow=target=>({id:target.enquiry_id,created_at:target.enquiry_created_at})
 const hash=providerMessageHash(provider,event.messageId,config)
 const bind=async(db,item=null)=>(await db.query('select app_private.hh_express_analysis_drawing_bind_v1($1,$2,$3,$4,$5,$6,$7,$8) as recorded',[...args,hash,item,kind])).rows[0]?.recorded===true
 async function find(db){
  const target=(await db.query('select enquiry_id,thread_id,locale,enquiry_created_at from app_private.hh_express_analysis_drawing_target_v1($1,$2,$3,$4,$5)',args)).rows[0]
  return target?.enquiry_id&&target.thread_id&&['ru','en','es'].includes(target.locale)?target:null
 }
 const before=await webhookTransaction(config,async db=>{
  const installed=(await db.query("select pg_catalog.to_regprocedure('app_private.hh_express_analysis_drawing_target_v1(text,text,text,text,timestamptz)') is not null and pg_catalog.to_regprocedure('app_private.hh_express_analysis_drawing_bind_v1(text,text,text,text,timestamptz,text,uuid,text)') is not null as ready")).rows[0]?.ready===true
  if(!installed)return {installed:false}
  const target=await find(db)
  return {installed:true,target,replayed:target?await bind(db):false}
 })
 // Keep the existing consented inbox authoritative before migration.
 if(!before.installed)return {handled:false}
 if(!before.target)return {handled:true,recorded:false}
 if(before.replayed){
  if(!archive)return {handled:true,recorded:true}
  const {freeExpressMediaStatus}=await import('../practitioners/free-express-media.js')
  if((await freeExpressMediaStatus(config,archiveRow(before.target)))[kind])return {handled:true,recorded:true,archived:true}
 }
 await consumeRate(config,{op:'express-analysis-drawing-peer',business:digest,peer},8,3600)
 await consumeRate(config,{op:'express-analysis-drawing-global'},40,3600)
 let image
 try{image=await readExpressAnalysisDrawing(provider,event.photoFileId,env)}
 catch(error){
  if(error?.status===404||error?.code==='PHOTO_UNAVAILABLE')return {handled:true,recorded:false}
  throw error
 }
 if(!verifiedExpressAnalysisDrawing(image))return {handled:true,recorded:false}
 // Decode/strip metadata before binding a typed attachment. No provider or storage
 // network operation is performed while database locks are held.
 const mediaStore=archive?await import('../practitioners/free-express-media.js'):null
 let prepared=null
 if(mediaStore){
  try{prepared=await mediaStore.prepareFreeExpressMessengerImage(image)}catch(error){if(error?.status===415||error?.status===413)return {handled:true,recorded:false};throw error}
 }
 const result=await webhookTransaction(config,async db=>{
  const target=await find(db)
  if(!target||target.enquiry_id!==before.target.enquiry_id||target.thread_id!==before.target.thread_id)
   return {handled:true,recorded:false}
  if(await bind(db))return {handled:true,recorded:true}
  const label=(kind==='portrait'?{ru:'[Личная фотография к экспресс-анализу]',en:'[Express Analysis portrait]',es:'[Foto personal de análisis exprés]'}:{ru:'[Рисунок к экспресс-анализу]',en:'[Express Analysis drawing]',es:'[Dibujo de análisis exprés]'})[target.locale]
  let messageId=null
  const saved=await ingestMessengerEventInTransaction(db,provider,{
    ...event,rawText:'',body:label+' · '+drawing.reference,diagnosticLocale:target.locale,stop:false,
    ...(provider==='telegram'?{telegramPhotoFileId:event.photoFileId,telegramPhotoPurpose:kind}:
      {whatsappPhotoMediaId:event.photoFileId,whatsappPhotoPurpose:kind})
  },config,digest,id=>{messageId=id})
  if(saved&&!messageId)throw new AppError('ANALYSIS_DRAWING_NOT_SAVED',503)
  const recorded=await bind(db,messageId)
  if(saved&&!recorded)throw new AppError('ANALYSIS_DRAWING_NOT_SAVED',503)
  return {handled:true,recorded}
 })
 if(!result.recorded||!mediaStore)return result
 // The receipt commits first. A failed storage call stays retryable and never
 // produces an archived claim. Recheck consent/identity immediately before storage.
 const current=await webhookTransaction(config,async db=>{
  const target=await find(db)
  return target&&target.enquiry_id===before.target.enquiry_id&&target.thread_id===before.target.thread_id&&await bind(db)?target:null
 })
 if(!current)return result
 const saved=await mediaStore.archiveFreeExpressMessengerImage(config,archiveRow(current),kind,prepared)
 return {...result,archived:saved.uploaded===true}
}

// A Telegram /start deep link opts into this path, but must never create a lead
// until /agree. The workflow state and CRM message are committed together,
// under the signed-webhook-only role, so retries cannot lose consent or duplicate a lead.
export async function processTelegramDiagnostic(event,config,env=process.env){
  if(event?.type!=='incoming'||!telegramDiagnosticReady(env)||
      !channelTransportReady('telegram',env)) return {handled:false}
  if(!/^\d{1,25}$/.test(String(event.userId))||
      !/^tg:\d+$/.test(String(event.eventId)))return {handled:true}
  const updateId=Number(event.eventId.slice(3))
  if(!Number.isSafeInteger(updateId))return {handled:true}
  const businessId=telegramBotBusinessId(env)
  if(!/^\d{5,25}$/.test(String(businessId)))return {handled:true}
  const accountDigest=businessHash('telegram',businessId,config)
  const userHash=operationHash({scope:'crm-msg-user',provider:'telegram',
    accountDigest,userId:String(event.userId)},config)
  return webhookTransaction(config,async db=>{
    // Never start a flow for an unconnected CRM business account.
    const connected=(await db.query('select owner_id,account_id from app_private.crm_msg_resolve($1,$2)',
      ['telegram',accountDigest])).rows[0]
    if(!connected)return {handled:true}
    const restricted=telegramPilotReady(env)
    const publicIntake=telegramPublicDiagnosticReady(env)
    const ownerChat=String(event.userId)===env.HH_CRM_MSG_TELEGRAM_PILOT_CHAT_ID
    // Serialize all second-chat invitations before the per-user update lock.
    // One invited tester at a time, no public bot traffic and no extra CRM.
    if(restricted&&!ownerChat){
      await db.query('select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended($1,0))',
        [accountDigest+':second-chat-pilot'])
    }
    await db.query('select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended($1,0))',
      [accountDigest+':'+userHash])
    const previous=(await db.query(
      'select stage,locale,consent_at,last_update_id,reply_day,reply_count,pilot_access_until,flow_version,topic,marketing_opt_in_at,marketing_opt_out_at, '+
      "coalesce(to_jsonb(s)->>'chat_mode','diagnostic') as chat_mode "+
      'from app_private.crm_tg_diagnostic_sessions s '+
      'where business_hash=$1 and user_hash=$2 for update',
      [accountDigest,userHash])).rows[0]
    if(previous&&Number(previous.last_update_id)>=updateId)return {handled:true}
    const invite=restricted&&!ownerChat
      ?verifyTelegramSecondAccountInvite(event.rawText,{
        ownerId:connected.owner_id,config,env,
      }):null
    const activeGuest=Boolean(restricted&&!ownerChat&&
      previous?.stage!=='stopped'&&previous?.pilot_access_until&&
      Date.parse(previous.pilot_access_until)>Date.now())
    // STOP must remain effective even when a guest pilot invite has expired.
    // A signed webhook may suppress an existing CRM chat, but may never create
    // an unsolicited lead, send a reply or extend pilot eligibility.
    const rawStop=String(event.rawText||'').trim()
    const isStop=/^\/(?:stop|unsubscribe)(?:@[A-Za-z0-9_]+)?$/i.test(rawStop)||
      ['стоп','остановить','остановить диалог','stop','parar','detener'].includes(rawStop.toLowerCase())
    if(restricted&&!ownerChat&&!activeGuest&&!invite&&!isStop)return {handled:true}
    const directStart=telegramDirectChatReady(env)?telegramDirectChatStartLocale(rawStop):null
    // Separate explicit newsletter subscription from reply-only consent.
    // This runs only after Telegram's signed webhook and account/session lock.
    const newsletter=telegramMarketingIntent(event.rawText)
    if(newsletter){
      if(!previous||previous.stage==='stopped')return {handled:true}
      if(newsletter==='granted'&&!previous.consent_at)
        return {handled:true,to:String(event.userId),locale:previous.locale,
          reply:telegramMarketingNotice(previous.locale,'needsConsent'),keyboard:[],
          approvedPilotGuest:restricted&&!ownerChat&&activeGuest}
      const active=telegramMarketingActive(previous)
      if((newsletter==='granted')===active){
        await db.query(
          'update app_private.crm_tg_diagnostic_sessions set last_update_id=$3,updated_at=now() where business_hash=$1 and user_hash=$2',
          [accountDigest,userHash,updateId])
        return {handled:true}
      }
      await db.query(
        'update app_private.crm_tg_diagnostic_sessions set '+
        (newsletter==='granted'?'marketing_opt_in_at=$3':'marketing_opt_out_at=$3')+
        ',last_update_id=$4,updated_at=now() where business_hash=$1 and user_hash=$2',
        [accountDigest,userHash,new Date().toISOString(),updateId])
      await db.query(
        'insert into app_private.crm_tg_marketing_events(business_hash,user_hash,provider_update_id,decision) values($1,$2,$3,$4) on conflict do nothing',
        [accountDigest,userHash,updateId,newsletter])
      return {handled:true,to:String(event.userId),locale:previous.locale,
        reply:telegramMarketingNotice(previous.locale,newsletter),keyboard:[],
        approvedPilotGuest:restricted&&!ownerChat&&activeGuest}
    }
    // Unknown public chats cannot inject arbitrary text/photos into the CRM or
    // create a session. A permanent bot link starts only with Telegram's /start.
    if(publicIntake&&!previous){
      if(isStop){
        await db.query('select app_private.crm_tg_suppress_existing($1,$2)',
          [accountDigest,userHash])
        return {handled:true}
      }
      if(!telegramPublicStartRequested(rawStop)&&!directStart)
        return {handled:true}
      // Bounded new-session admission (100 per rolling 24h per CRM bot).
      // Serialize concurrent admissions so provider-driven spam cannot
      // overwhelm private state or bypass the cap with parallel /start calls.
      await db.query('select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended($1,0))',
        [accountDigest+':public-intake-admission'])
      const admission=(await db.query(
        "select count(*)::int as total from app_private.crm_tg_diagnostic_sessions "+
        "where business_hash=$1 and created_at>now()-interval '24 hours'",[accountDigest])).rows[0]
      if(Number(admission?.total||0)>=100)return {handled:true}
    }
    if(isStop&&!previous&&restricted&&!ownerChat){
      await db.query('select app_private.crm_tg_suppress_existing($1,$2)',
        [accountDigest,userHash])
      return {handled:true}
    }
    if(restricted&&!ownerChat&&!activeGuest&&invite){
      const existing=(await db.query(
        "select 1 from app_private.crm_tg_diagnostic_sessions "+
        "where business_hash=$1 and user_hash<>$2 and pilot_access_until>now() "+
        "and stage<>'stopped' limit 1",
        [accountDigest,userHash])).rows[0]
      if(existing)return {handled:true}
    }
    // Messenger-first contact is a separate short conversation, not a shortcut
    // to skip consent in the six-stage coaching questionnaire.
    if(publicIntake&&(directStart||previous?.chat_mode==='direct')&&!isStop){
      // The owner may have blocked a CRM thread/contact after /agree.
      // The old stage alone is never authorization to write again.
      const blocked=(await db.query(
        'select app_private.hh_crm_direct_contact_suppressed($1,$2) as blocked',
        [accountDigest,userHash])).rows[0]
      if(blocked?.blocked!==false)return {handled:true}
    }
    if(publicIntake&&directStart){
      // A prior /stop suppresses both CRM contact and thread. Never
      // reactivate a possibly owner-blocked contact from a new /start.
      if(previous?.stage==='stopped')
        return {handled:true,to:String(event.userId),
          reply:telegramDirectChatPrompt(directStart,'stopped'),keyboard:[],
          locale:directStart,approvedPilotGuest:restricted&&!ownerChat&&activeGuest}
      const oldDay=previous?.reply_day instanceof Date
        ?previous.reply_day.toISOString().slice(0,10):String(previous?.reply_day||'').slice(0,10)
      const today=new Date().toISOString().slice(0,10)
      const used=oldDay===today?Math.max(0,Math.min(10,Number(previous?.reply_count)||0)):0
      // A separate coaching questionnaire consent is not permission for a
      // new direct practitioner conversation. Only a prior direct /agree
      // can preserve this channel-specific permission.
      const consent=previous?.chat_mode==='direct'&&previous?.stage==='done'
        ?previous?.consent_at||null:null
      const stage=consent?'done':'consent'
      const reply=used<10?telegramDirectChatPrompt(directStart,consent?'resume':'consent'):null
      await db.query(
        'insert into app_private.crm_tg_diagnostic_sessions '+
        '(business_hash,user_hash,stage,locale,last_update_id,consent_at,reply_day,reply_count,pilot_access_until,flow_version,topic,chat_mode,service_handoff,service_offering_id) '+
        "values($1,$2,$3,$4,$5,$6,$7,$8,$9,1,null,'direct',false,null) "+
        'on conflict(business_hash,user_hash) do update set '+
        'stage=excluded.stage,locale=excluded.locale,last_update_id=excluded.last_update_id, '+
        'consent_at=excluded.consent_at,reply_day=excluded.reply_day,reply_count=excluded.reply_count, '+
        "flow_version=1,topic=null,chat_mode='direct',service_handoff=false,service_offering_id=null,updated_at=now()",
        [accountDigest,userHash,stage,directStart,updateId,consent,today,used+(reply?1:0),
          previous?.pilot_access_until||null])
      return {handled:true,to:String(event.userId),reply,
        keyboard:reply&&!consent?[['/agree_direct','/stop']]:[],locale:directStart,
        approvedPilotGuest:restricted&&!ownerChat&&(activeGuest||Boolean(invite))}
    }
    // STOP is honored even after feature suspension. A separate explicit
    // /start hhreview_* switches back to the coaching questionnaire.
    if(previous?.chat_mode==='direct'&&!telegramPublicStartRequested(rawStop)){
      const lang=previous.locale||'en'
      const today=new Date().toISOString().slice(0,10)
      const oldDay=previous.reply_day instanceof Date
        ?previous.reply_day.toISOString().slice(0,10):String(previous.reply_day||'').slice(0,10)
      const used=oldDay===today?Math.max(0,Math.min(10,Number(previous.reply_count)||0)):0
      const respond=kind=>used<10?telegramDirectChatPrompt(lang,kind):null
      if(isStop){
        await db.query('select app_private.crm_tg_suppress_existing($1,$2)',
          [accountDigest,userHash])
        const reply=respond('stopped')
        await db.query(
          "update app_private.crm_tg_diagnostic_sessions set stage='stopped',last_update_id=$3, "+
          'reply_day=$4,reply_count=$5,updated_at=now() where business_hash=$1 and user_hash=$2',
          [accountDigest,userHash,updateId,today,used+(reply?1:0)])
        return {handled:true,to:String(event.userId),reply,keyboard:[],locale:lang,
          approvedPilotGuest:restricted&&!ownerChat&&activeGuest}
      }
      if(!telegramDirectChatReady(env)||previous.stage==='stopped')return {handled:true}
      if(previous.stage==='consent'){
        // A callback from an old flow cannot act as a direct-chat /agree.
        if(event.inlineAction&&(
          event.inlineAction!=='direct:agree'||
          event.inlineLocale!==previous.locale))
          return {handled:true}
        const approved=telegramDirectChatAgree(event)
        const reply=respond(approved?'ready':'needs')
        if(approved){
          const saved=await ingestMessengerEventInTransaction(db,'telegram',{
            ...event,body:'One-time personal reply consent; no marketing',
            stop:false,diagnosticLocale:lang,telegramPhotoFileId:null,
          },config,accountDigest)
          if(!saved)throw new AppError('TELEGRAM_INTAKE_NOT_SAVED',503)
        }
        await db.query(
          'update app_private.crm_tg_diagnostic_sessions set stage=$3,consent_at=$4,last_update_id=$5, '+
          'reply_day=$6,reply_count=$7,updated_at=now() where business_hash=$1 and user_hash=$2',
          [accountDigest,userHash,approved?'done':'consent',
            approved?new Date().toISOString():null,updateId,today,used+(reply?1:0)])
        return {handled:true,to:String(event.userId),reply,
          keyboard:approved?[]:[['/agree_direct','/stop']],locale:lang,
          approvedPilotGuest:restricted&&!ownerChat&&activeGuest}
      }
      if(previous.stage==='done'&&previous.consent_at){
        if(event.inlineAction||!rawStop||rawStop.startsWith('/')||event.photoFileId)
          return {handled:true,to:String(event.userId),
            reply:event.photoFileId?respond('text'):null,keyboard:[],locale:lang,
            approvedPilotGuest:restricted&&!ownerChat&&activeGuest}
        let body
        try{body=validateMessageText(rawStop)}
        catch{return {handled:true,to:String(event.userId),reply:respond('text'),
          keyboard:[],locale:lang,approvedPilotGuest:restricted&&!ownerChat&&activeGuest}}
        const saved=await ingestMessengerEventInTransaction(db,'telegram',{
          ...event,body,stop:false,diagnosticLocale:lang,telegramPhotoFileId:null,
        },config,accountDigest)
        if(!saved)throw new AppError('TELEGRAM_INTAKE_NOT_SAVED',503)
        await db.query(
          'update app_private.crm_tg_diagnostic_sessions set last_update_id=$3,updated_at=now() '+
          'where business_hash=$1 and user_hash=$2',
          [accountDigest,userHash,updateId])
        return {handled:true}
      }
      return {handled:true}
    }
    if(previous?.chat_mode==='direct'&&telegramPublicStartRequested(rawStop)){
      await db.query(
        "update app_private.crm_tg_diagnostic_sessions set chat_mode='diagnostic', "+
        'service_handoff=false,service_offering_id=null where business_hash=$1 and user_hash=$2',
        [accountDigest,userHash])
    }
    // A button on an older Telegram message may not mutate the current stage
    // or create a duplicate consented CRM contact.
    if(event.inlineAction&&(
       !telegramInlineActionAllowed(event.inlineAction,
         previous?.stage,Number(previous?.flow_version)||1) ||
       (event.inlineLocale&&previous?.locale&&event.inlineLocale!==previous.locale)))
      return {handled:true}
    const lang=event.language?.startsWith('ru')?'ru':event.language?.startsWith('es')?'es':'en'
    const priorFlow=invite&&!activeGuest?null:previous
    const next=transitionTelegramDiagnostic(priorFlow&&{
      stage:priorFlow.stage,locale:priorFlow.locale,consentAt:priorFlow.consent_at,
      flowVersion:Number(priorFlow.flow_version)||1,topic:priorFlow.topic,
    },{...event,locale:invite?.locale||lang,
      rawText:isStop?'/stop':invite?'/start hhreview_'+invite.locale:event.rawText})
    if(!next.handled)return {handled:false}
    if(next.stage==='stopped'&&!next.stop){
      // Also block older, non-diagnostic CRM chats without creating a new lead.
      await db.query('select app_private.crm_tg_suppress_existing($1,$2)',
        [accountDigest,userHash])
    }
    // The first CRM lead appears only after explicit /agree, and each later
    // client message uses existing owner-encrypted and deduplicated inbox storage.
    if(next.body){
      const saved=await ingestMessengerEventInTransaction(db,'telegram',{
        ...event,body:next.body,stop:next.stop,diagnosticLocale:next.locale,
        telegramPhotoFileId:next.photoFileId,telegramPhotoPurpose:next.photoPurpose,
      },config,accountDigest)
      if(!saved)throw new AppError('TELEGRAM_INTAKE_NOT_SAVED',503)
    }
    const today=new Date().toISOString().slice(0,10)
    const count=telegramDiagnosticDailyReplyCount(previous,next,today)
    let reply=next.reply && count<10 ? next.reply:null
    // Only the completed, consented owner-authored V2 dialogue can issue a
    // short-lived private continuation. Reuse its exact encrypted CRM thread.
    if(reply&&next.flowVersion===2&&next.stage==='done'&&
      next.topic&&(next.stage!==previous?.stage||next.refreshHandoff===true)){
      await db.query("select set_config('hh.telegram_handoff_owner',$1,true)",[String(connected.owner_id)])
      await db.query("select set_config('hh.telegram_handoff_account',$1,true)",[String(connected.account_id)])
      await db.query("select set_config('hh.telegram_handoff_user',$1,true)",[userHash])
      const linked=(await db.query(
        'select id from app.crm_msg_threads where owner_id=$1 and account_id=$2 and user_hash=$3 limit 1',
        [connected.owner_id,connected.account_id,userHash])).rows[0]
      if(linked?.id){
        const opaque=issueTelegramCoachingHandoff({
          ownerId:connected.owner_id,threadId:linked.id,locale:next.locale,
          topic:next.topic,businessHash:accountDigest,userHash,
        },config)
        const original=telegramV2CoachingLink(next.locale,next.topic)
        reply=reply.replace(original,original+'#handoff='+encodeURIComponent(opaque))
      }else if(next.refreshHandoff){
        // Never send a plain, non-replyable form URL as a purported renewed link.
        reply=null
      }
    }
    const updatedCount=count+(reply?1:0)
    const consentAt=telegramReplyConsentTimestamp(previous,next,new Date().toISOString())
    // /stop (and legacy /unsubscribe) revokes BOTH personal replies and news.
    // /unsubnews above revokes news only, without losing the private conversation.
    if(next.stage==='stopped'&&telegramMarketingActive(previous)){
      await db.query(
        'update app_private.crm_tg_diagnostic_sessions set marketing_opt_out_at=now() where business_hash=$1 and user_hash=$2',
        [accountDigest,userHash])
      await db.query(
        'insert into app_private.crm_tg_marketing_events(business_hash,user_hash,provider_update_id,decision) values($1,$2,$3,$4) on conflict do nothing',
        [accountDigest,userHash,updateId,'withdrawn'])
    }
    const pilotUntil=activeGuest?previous.pilot_access_until:(invite?.accessUntil||null)
    await db.query(
      'insert into app_private.crm_tg_diagnostic_sessions '+
      '(business_hash,user_hash,stage,locale,last_update_id,consent_at,reply_day,reply_count,pilot_access_until,flow_version,topic) '+
      'values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) '+
      'on conflict(business_hash,user_hash) do update set '+
      'stage=excluded.stage,locale=excluded.locale,last_update_id=excluded.last_update_id, '+
      'consent_at=excluded.consent_at,reply_day=excluded.reply_day, '+
      'reply_count=excluded.reply_count,pilot_access_until=excluded.pilot_access_until, '+
      'flow_version=excluded.flow_version,topic=excluded.topic,updated_at=now()',
      [accountDigest,userHash,next.stage,next.locale,updateId,consentAt,today,updatedCount,
        pilotUntil,next.flowVersion===2?2:1,next.topic||null])
    // Only AFTER the explicitly consented topic message has been durably
    // ingested, enroll an activated graph for INTERNAL OWNER review.
    // Never alter the existing six-message Telegram customer conversation.
    // Isolate optional automation errors so a client question or consent
    // cannot be rolled back by a malformed owner graph/run.
    if(next.flowVersion===2&&previous?.stage==='focus'&&next.stage==='photo'&&
       previous?.consent_at&&next.body&&next.topic){
      await db.query('SAVEPOINT hh_salesbot_internal_event')
      try{
        await recordInternalSalesbotInbound(db,{
          ownerId:connected.owner_id,accountId:connected.account_id,userHash,
          eventId:event.eventId,locale:next.locale,topic:next.topic,
        },config)
        await db.query('RELEASE SAVEPOINT hh_salesbot_internal_event')
      }catch{
        await db.query('ROLLBACK TO SAVEPOINT hh_salesbot_internal_event').catch(()=>{})
        await db.query('RELEASE SAVEPOINT hh_salesbot_internal_event').catch(()=>{})
        // Internal workflow is explicitly optional; signed Telegram intake
        // and the client's privacy-first consent must still be committed.
      }
    }
    return {handled:true,reply,keyboard:reply?next.keyboard:[],to:String(event.userId),
      // A welcome video appears at most once per existing CRM conversation.
      presentationFirstStart:!previous&&telegramPublicStartRequested(rawStop),
      // Optional verified Mini App button; never substitutes for signed /agree.
      // A plain URL is not identity and no button appears until explicitly enabled.
      webAppUrl:env.HH_CRM_TG_MINIAPP_ENABLED==='true' && reply &&
        next.flowVersion===2 && next.stage==='done' && next.topic
        ? telegramV2CoachingLink(next.locale,next.topic)+'&from=telegram' : null,
      locale:next.locale,approvedPilotGuest:restricted&&!ownerChat&&(activeGuest||Boolean(invite))}
  })
}

// The same six-step customer-initiated intake as the Telegram diagnostic,
// but with separate opt-in state and a signed Meta WhatsApp Cloud webhook.
// No CRM lead or customer data is saved until the visitor explicitly agrees.
export async function processWhatsAppDiagnostic(event,config,env=process.env){
  if(event?.type!=='incoming'||!whatsappIntakeReady(env)||
     !channelTransportReady('whatsapp',env))return {handled:false}
  const phoneId=String(env.HH_CRM_MSG_WHATSAPP_PHONE_ID||'')
  if(!/^\d{5,25}$/.test(phoneId)||String(event.accountId)!==phoneId||
     !/^\d{8,20}$/.test(String(event.userId||''))||
     !/^wa:[A-Za-z0-9._:=+/-]{10,256}$/.test(String(event.eventId||'')))
    return {handled:true}
  // Late/replayed deliveries cannot revive an old chat or create new opt-ins.
  if(!Number.isFinite(event.sentAt)||
     Math.abs(Date.now()-event.sentAt)>10*60*1000)return {handled:true}
  if(whatsappPilotReady(env)&&String(event.userId)!==env.HH_CRM_MSG_WHATSAPP_PILOT_WA_ID)
    return {handled:true}
  const accountDigest=businessHash('whatsapp',phoneId,config)
  const userHash=operationHash({scope:'crm-msg-user',provider:'whatsapp',
    accountDigest,userId:String(event.userId)},config)
  const messageHash=operationHash({scope:'crm-wa-diagnostic-event',
    userHash,eventId:event.eventId},config)
  return webhookTransaction(config,async db=>{
    const connected=(await db.query('select owner_id,account_id from app_private.crm_msg_resolve($1,$2)',
      ['whatsapp',accountDigest])).rows[0]
    if(!connected)return {handled:true}
    await db.query('select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended($1,0))',
      [accountDigest+':'+userHash])
    // Receipt and transition share this transaction. Keep every accepted ID,
    // not just the last one: distinct WhatsApp messages can share a second.
    const claimed=(await db.query(
      'insert into app_private.crm_wa_diagnostic_receipts '+
      '(business_hash,user_hash,message_hash) values($1,$2,$3) '+
      'on conflict(business_hash,user_hash,message_hash) do nothing returning message_hash',
      [accountDigest,userHash,messageHash])).rows[0]
    if(!claimed)return {handled:true}
    const previous=(await db.query(
      'select stage,locale,consent_at,last_message_hash,last_inbound_at,reply_day,reply_count,topic,service_key,delivery_format,service_operation_id '+
      'from app_private.crm_wa_diagnostic_sessions '+
      'where business_hash=$1 and user_hash=$2 for update',
      [accountDigest,userHash])).rows[0]
    if(previous?.last_message_hash===messageHash||
       (previous?.last_inbound_at&&event.sentAt<Date.parse(previous.last_inbound_at)-1000))
      return {handled:true}
    const raw=String(event.rawText||'').trim()
    const isStop=/^(?:stop|стоп|остановить|parar|detener)$/i.test(raw)
    const analysisConsentLocale=analysisWaConsentLocale(raw)
    let analysisConsentVerified=false
    if(analysisConsentLocale){
      if(!analysisWaContinuationEnabled(env)||!whatsappLinkReady(env)||
        env.HH_CRM_MSG_WHATSAPP_NUMBER_PUBLIC!==WHATSAPP_NUMBER||
        !whatsappProofAllowed(event,env)||event.photoFileId||previous?.stage==='stopped')return {handled:true}
      const available=(await db.query("select pg_catalog.to_regprocedure('app_private.hh_express_whatsapp_peer_verified_v1(text,text)') is not null as ready")).rows[0]?.ready===true
      if(!available)return {handled:true}
      analysisConsentVerified=(await db.query('select app_private.hh_express_whatsapp_peer_verified_v1($1,$2) as verified',[accountDigest,userHash])).rows[0]?.verified===true
      if(!analysisConsentVerified)return {handled:true}
    }
    const next=whatsappIntakeEvent(previous&&{
      stage:previous.stage,locale:previous.locale,consentAt:previous.consent_at,
      topic:previous.topic,serviceKey:previous.service_key,
      deliveryFormat:previous.delivery_format,
    },{...event,rawText:isStop?'/stop':raw,expressAnalysisConsentAllowed:analysisConsentVerified})
    if(!next.handled)return {handled:true}
    if(next.stage==='stopped'){
      await db.query('select app_private.crm_wa_suppress_existing($1,$2)',[accountDigest,userHash])
    }
    if(next.body){
      const saved=await ingestMessengerEventInTransaction(db,'whatsapp',{
        ...event,body:next.body,stop:next.stop,
        diagnosticLocale:next.locale,whatsappPhotoMediaId:next.photoFileId,
        whatsappPhotoPurpose:next.photoPurpose,
      },config,accountDigest)
      if(!saved)throw new AppError('WHATSAPP_INTAKE_NOT_SAVED',503)
    }
    const today=new Date().toISOString().slice(0,10)
    // node-postgres can decode DATE as a Date, so never compare its .toString()
    // to an ISO YYYY-MM-DD. Reuse the bounded Telegram quota parser.
    const currentCount=telegramDiagnosticDailyReplyCount(previous,next,today)
    const reply=next.reply&&currentCount<10&&next.stage!=='stopped'?next.reply:null
    const count=Math.min(10,currentCount+(reply?1:0))
    const consentAt=next.stage==='stopped'||next.stage==='consent'?null:
      next.consent?new Date().toISOString():previous?.consent_at||null
    const serviceOperationId=next.serviceKey&&next.stage!=='stopped'
      ?(next.serviceStart||!previous?.service_operation_id?randomUUID():previous.service_operation_id)
      :null
    await db.query(
      'insert into app_private.crm_wa_diagnostic_sessions '+
      '(business_hash,user_hash,stage,locale,topic,last_message_hash,last_inbound_at,consent_at,reply_day,reply_count,service_key,delivery_format,service_operation_id) '+
      'values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) '+
      'on conflict(business_hash,user_hash) do update set '+
      'stage=excluded.stage,locale=excluded.locale,topic=excluded.topic, '+
      'last_message_hash=excluded.last_message_hash,last_inbound_at=excluded.last_inbound_at, '+
      'consent_at=excluded.consent_at,reply_day=excluded.reply_day, '+
      'reply_count=excluded.reply_count,service_key=excluded.service_key, '+
      'delivery_format=excluded.delivery_format,service_operation_id=excluded.service_operation_id,updated_at=now()',
      [accountDigest,userHash,next.stage,next.locale,next.topic||null,messageHash,
       new Date(event.sentAt).toISOString(),consentAt,today,count,
       next.serviceKey||null,next.deliveryFormat||null,serviceOperationId])
    const result={handled:true,reply,keyboard:reply?next.keyboard:[],
      to:String(event.userId),locale:next.locale}
    const shouldFinalize=next.serviceKey&&next.stage==='done'&&
      (next.retry===true||previous?.stage!=='done')
    if(shouldFinalize){
      // The signed inbox verified the actual CRM owner and accepted a consented
      // message before a backend service enquiry can be finalized.
      await db.query("select set_config('hh.telegram_handoff_owner',$1,true)",[connected.owner_id])
      await db.query("select set_config('hh.telegram_handoff_account',$1,true)",[connected.account_id])
      await db.query("select set_config('hh.telegram_handoff_user',$1,true)",[userHash])
      const thread=(await db.query(
        'select id from app.crm_msg_threads where owner_id=$1 and account_id=$2 '+
        'and user_hash=$3 and not suppressed limit 1',
        [connected.owner_id,connected.account_id,userHash])).rows[0]
      result.reply=null
      if(thread?.id&&serviceOperationId){
        result.serviceFinalize={business:accountDigest,user:userHash,
          operationId:String(serviceOperationId),ownerId:connected.owner_id,
          accountId:connected.account_id,threadId:thread.id,
          service:next.serviceKey,format:next.deliveryFormat,locale:next.locale}
      }else result.serviceFinalizeFailed=true
    }
    return result
  })
}
