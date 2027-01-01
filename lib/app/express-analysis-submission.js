import 'server-only'
import {transaction as defaultTransaction} from './database.js'
import {openSealed,seal,operationHash} from './crypto.js'
import {AppError,requireUUID} from '../assessments/contracts.js'
import {PRACTITIONER_ID} from '../../data/app-services.js'
import {crmEnabled} from '../crm/repository.js'
import {businessHash} from '../crm/messenger-store.js'
import {channelTransportReady,whatsappPilotReady,telegramBotBusinessId} from '../crm/messenger-policy.js'
import {telegramClientSendReady} from './client-telegram-policy.js'
import {MESSENGER_CONTACT_NOTICE_VERSION} from './messenger-notification-policy.js'
import {analysisClientNoticeState} from '../coaching/express-analysis-client-notice.mjs'
import {analysisWaContinuationEnabled} from '../coaching/express-analysis-messenger.mjs'
import {whatsappLinkReady} from '../crm/whatsapp-account-link.mjs'
import {WHATSAPP_NUMBER} from '../whatsapp-enquiry.js'
import {FREE_EXPRESS_SERVICE} from '../practitioners/free-express-continuation.mjs'
import {publicEnquiryReference} from '../practitioners/public-service-enquiry-input.mjs'
import {readAnalysisJournal} from '../coaching/express-analysis-voice.mjs'
import {formatAnalysisSubmission,normalizeAnalysisSubmission,analysisOperationId} from '../coaching/express-analysis-submission.mjs'

const unavailable=()=>new AppError('ANALYSIS_SUBMISSION_UNAVAILABLE',503)
const conflict=()=>new AppError('ANALYSIS_SUBMISSION_CONFLICT',409)
const deny=()=>new AppError('MESSENGER_VERIFICATION_REQUIRED',428)
export const analysisSubmissionEnabled=(env=process.env)=>env.HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED==='true'
const scopeId=(config,actor,id)=>analysisOperationId(operationHash({scope:'express-analysis-submission-v1',accountId:actor.id,attemptId:id.toLowerCase()},config))
const enc=(id,field)=>({accountId:PRACTITIONER_ID,recordId:id,field})
async function currentProtocol(db,config,actor,id){
 const row=(await db.query('select id,revision,payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2',[actor.id,id])).rows[0]
 if(!row)throw new AppError('NOT_FOUND',404)
 const value=openSealed(row.payload_ciphertext,{accountId:actor.id,recordId:row.id,field:'daybook.entry'},config)
 const record=readAnalysisJournal({...value,id:row.id,revision:row.revision},{id})
 if(!record||record.protocol.status!=='reviewed')throw conflict()
 return record
}
async function readOwnReceipt(db,actor,id){
 // This read is ALWAYS scoped by the verified account link, not a receipt or
 // protocol UUID alone. No guest operation GUC is needed to retrieve it.
 const row=(await db.query(
  'select e.id,e.reference_code,e.created_at,e.locale,e.status,e.operation_hash,e.service_title,e.source_path,e.recipient_practitioner_id,e.contact_channel,e.telegram_thread_id '+
  'from app_private.free_express_account_links l join app.public_service_enquiries e on e.id=l.enquiry_id '+
  'where l.account_id=$1 and l.recipient_practitioner_id=$2 and e.id=$3 and e.operation_id=$3',[actor.id,PRACTITIONER_ID,id])).rows[0]
 if(!row)return null
 if(row.recipient_practitioner_id!==PRACTITIONER_ID||row.service_title!==FREE_EXPRESS_SERVICE[row.locale]||row.source_path!=='/'+row.locale+'/services/free-situation-review')throw conflict()
 return row
}
const receipt=row=>({saved:true,referenceCode:row.reference_code,locale:row.locale,createdAt:new Date(row.created_at).toISOString(),requestStatus:row.status,channel:row.contact_channel==='whatsapp'?'whatsapp':'telegram'})
async function verifiedThread(db,actor,lock=false){
 // Use the existing verified Google ↔ Telegram CRM identity and the exact
 // same consented Cabinet thread. No typed phone/email or button click is proof.
 const link=(await db.query('select crm_owner_id,crm_bot_hash,crm_user_hash from app_private.crm_google_telegram_links where account_id=$1',[actor.id])).rows[0]
 if(!link)return null
 if(lock)await db.query("select pg_advisory_xact_lock(hashtextextended($1,0))",[link.crm_bot_hash+':'+link.crm_user_hash])
 const master=(await db.query("select id,trusted_auth_user_id from app.practitioners where id=$1 and active and public_profile<>'{}'::jsonb and status in ('approved','submitted','changes_requested')",[PRACTITIONER_ID])).rows[0]
 const t=(await db.query('select thread_id,owner_id,can_send from app_private.hh_messenger_self_thread()')).rows[0]
 if(!master?.trusted_auth_user_id||!t?.can_send||t.owner_id!==master.trusted_auth_user_id||t.owner_id!==link.crm_owner_id)return null
 // Existing narrow CRM read policy; independently reject suppressed contacts.
 await db.query("select set_config('hh.coaching_handoff_owner',$1,true)",[t.owner_id])
 await db.query("select set_config('hh.coaching_handoff_thread',$1,true)",[t.thread_id])
 await db.query("select set_config('hh.coaching_handoff_user',$1,true)",[link.crm_user_hash])
 const row=(await db.query('select contact_id from app.crm_msg_threads where id=$1 and owner_id=$2 and user_hash=$3 and not suppressed',[t.thread_id,t.owner_id,link.crm_user_hash])).rows[0]
 if(!row)return null
 await db.query("select set_config('hh.coaching_handoff_contact',$1,true)",[row.contact_id])
 const contact=(await db.query('select id from app.crm_contacts where id=$1 and owner_id=$2 and not suppressed',[row.contact_id,t.owner_id])).rows[0]
 if(!contact)return null
 return t
}
// Reuse the existing signed Meta account-link proof and verified CRM account.
// No manual number or URL can authorize private protocol sharing.
export function analysisWhatsAppSubmissionReady(env=process.env){
 return analysisWaContinuationEnabled(env)&&env.HH_MY_COACH_EXPRESS_ANALYSIS_WHATSAPP_ENABLED==='true'&&
  env.HH_CRM_WA_ACCOUNT_LINK_PUBLIC_ENABLED==='true'&&
  env.HH_CRM_MSG_PRODUCTION_APPROVED==='true'&&
  env.HH_CRM_WA_ACCOUNT_LINK_PILOT_ENABLED!=='true'&&
  !whatsappPilotReady(env)&&whatsappLinkReady(env)&&channelTransportReady('whatsapp',env)&&
  env.HH_CRM_MSG_WHATSAPP_NUMBER_PUBLIC===WHATSAPP_NUMBER
}
async function verifiedWhatsAppThread(db,config,env,lock=false){
 if(!analysisWhatsAppSubmissionReady(env))return {available:false,thread:null}
 const schema=(await db.query("select pg_catalog.to_regprocedure('app_private.hh_express_whatsapp_self_thread_v1(text,boolean)') is not null and exists(select 1 from information_schema.columns where table_schema='app' and table_name='public_service_enquiries' and column_name='whatsapp_thread_id') as ready")).rows[0]
 if(schema?.ready!==true)return {available:false,thread:null}
 const hash=businessHash('whatsapp',String(env.HH_CRM_MSG_WHATSAPP_PHONE_ID),config)
 const row=(await db.query('select ready,thread_id,owner_id,contact_id from app_private.hh_express_whatsapp_self_thread_v1($1,$2)',[hash,lock])).rows[0]
 return {available:row?.ready===true,thread:row?.ready===true&&row.thread_id&&row.owner_id&&row.contact_id?row:null}
}
// The client already opted in to report notices via their verified Cabinet
// Telegram link. Re-check that exact CRM peer and the original submitted thread.
function clientNoticeEnabled(env){
 return env.VERCEL_ENV==='production'&&telegramClientSendReady(env)&&channelTransportReady('telegram',env)
}
async function clientNoticeTarget(db,config,actor,old,env){
 if(old?.contact_channel!=='telegram'||!old.telegram_thread_id||!clientNoticeEnabled(env))return null
 const t=await verifiedThread(db,actor,true)
 if(!t||t.thread_id!==old.telegram_thread_id)return null
 const row=(await db.query(
  "select n.chat_hash,n.chat_ciphertext,l.crm_bot_hash,l.crm_user_hash from app_private.notification_telegram_links n join app_private.crm_google_telegram_links l on l.account_id=n.account_id and l.chat_hash=n.chat_hash join app_private.notification_messenger_requests r on r.account_id=n.account_id and r.channel='telegram' where n.account_id=$1 and r.consent_version=$2 and r.topics->>'reports'='true'",
  [actor.id,MESSENGER_CONTACT_NOTICE_VERSION])).rows[0]
 const bot=telegramBotBusinessId(env)
 if(!row||!bot||row.crm_bot_hash!==businessHash('telegram',bot,config))return null
 const chatId=openSealed(row.chat_ciphertext,{accountId:actor.id,recordId:actor.id,field:'notification.telegram.chat'},config)?.chatId
 if(typeof chatId!=='string'||!/^[1-9][0-9]{4,19}$/.test(chatId)||
    row.chat_hash!==operationHash({scope:'hh-client-tg-chat',chatId},config)||
    row.crm_user_hash!==operationHash({scope:'crm-msg-user',provider:'telegram',accountDigest:row.crm_bot_hash,userId:chatId},config))return null
 return {chatId,peerHash:row.chat_hash}
}
async function clientNoticeJournal(db,config,actor,attemptId){
 const row=(await db.query('select id,revision,payload_ciphertext from app_private.daybook_entries where account_id=$1 and id=$2',[actor.id,attemptId])).rows[0]
 if(!row)return null
 const context={accountId:actor.id,recordId:row.id,field:'daybook.entry'}
 const payload=openSealed(row.payload_ciphertext,context,config)
 const record=readAnalysisJournal({...payload,id:row.id,revision:row.revision},{id:attemptId})
 return record?.protocol.status==='reviewed'?{row,context,payload,record}:null
}
async function writeClientNotice(db,config,actor,journal,notice){
 const ciphertext=seal({...journal.payload,analysisClientNotice:notice},journal.context,config)
 const write=await db.query('update app_private.daybook_entries set payload_ciphertext=$3 where account_id=$1 and id=$2 and revision=$4 returning id',[actor.id,journal.row.id,ciphertext,journal.row.revision])
 if(write.rowCount!==1)throw conflict()
}
async function lockNoticeAccount(db,actor){
 return Boolean((await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for update",[actor.id])).rows[0])
}
export function createAnalysisSubmissionRepository(config,{transaction=defaultTransaction,enabled=analysisSubmissionEnabled(),crmReady=crmEnabled(),env=process.env}={}){
 return {
  async status(actor,attemptId){
   requireUUID(attemptId)
   let mediaRow=null
   const status=await transaction(config,actor,async db=>{
    const id=scopeId(config,actor,attemptId)
    const old=await readOwnReceipt(db,actor,id)
    if(old){
     const report=(await db.query("select id from app.practitioner_express_reports where client_account_id=$1 and public_enquiry_id=$2 and status='published' limit 1",[actor.id,id])).rows[0]
     const drawingReady=(await db.query("select pg_catalog.to_regprocedure('app_private.hh_express_analysis_drawing_received_v1(uuid,text)') is not null as ready")).rows[0]?.ready===true
     const recorded=drawingReady?(await db.query("select app_private.hh_express_analysis_drawing_received_v1($1,'drawing') as drawing,app_private.hh_express_analysis_drawing_received_v1($1,'portrait') as portrait",[id])).rows[0]:null
     if(recorded&&env.HH_FREE_EXPRESS_V2_ENABLED==='true')mediaRow=old
     const journal=old.contact_channel==='telegram'?await clientNoticeJournal(db,config,actor,attemptId):null
     const clientNotice=journal?analysisClientNoticeState(journal.payload.analysisClientNotice,id):'unavailable'
     return {schema:'HH_ANALYSIS_SUBMISSION_V1',receipt:receipt(old),reportReady:Boolean(report),drawingRecorded:recorded?recorded.drawing===true:null,portraitRecorded:recorded?recorded.portrait===true:null,mediaEnabled:false,ready:false,messengerVerified:true,clientNotice:clientNotice==='pending'&&(!enabled||!crmReady||!clientNoticeEnabled(env))?'unavailable':clientNotice}
    }
    await currentProtocol(db,config,actor,attemptId)
    const verified=enabled&&crmReady?await verifiedThread(db,actor):null
    const wa=enabled&&crmReady?await verifiedWhatsAppThread(db,config,env):{available:false,thread:null}
    return {schema:'HH_ANALYSIS_SUBMISSION_V1',receipt:null,reportReady:false,mediaEnabled:false,ready:enabled&&crmReady,messengerVerified:Boolean(verified),messengers:{telegram:{verified:Boolean(verified)},whatsapp:{available:wa.available,verified:Boolean(wa.thread)}}}
   })
   if(!mediaRow)return status
   let archived=null
   try{const {freeExpressMediaStatus}=await import('../practitioners/free-express-media.js');archived=await freeExpressMediaStatus(config,mediaRow)}catch{/* Unknown storage state is not a receipt. */}
   return {...status,drawingArchived:archived?archived.drawing===true:null,portraitArchived:archived?archived.portrait===true:null}
  },
  async claimClientNotice(actor,attemptId){
   requireUUID(attemptId)
   if(!enabled||!crmReady||!clientNoticeEnabled(env))return null
   return transaction(config,actor,async db=>{
    if(!await lockNoticeAccount(db,actor))return null
    const id=scopeId(config,actor,attemptId),old=await readOwnReceipt(db,actor,id)
    if(!old||old.contact_channel!=='telegram')return null
    const journal=await clientNoticeJournal(db,config,actor,attemptId)
    if(!journal||analysisClientNoticeState(journal.payload.analysisClientNotice,id)!=='pending')return null
    const target=await clientNoticeTarget(db,config,actor,old,env)
    if(!target)return null
    const p=journal.record.protocol
    await writeClientNotice(db,config,actor,journal,{schema:'HH_ANALYSIS_CLIENT_NOTICE_V1',enquiryId:id,peerHash:target.peerHash,state:'claimed'})
    return {...target,scope:{attemptId:p.id,personaId:p.personaId,locale:p.locale}}
   })
  },
  async confirmClientNotice(actor,attemptId,peerHash){
   if(!enabled||!crmReady||!clientNoticeEnabled(env))return false
   return transaction(config,actor,async db=>{
    if(!await lockNoticeAccount(db,actor))return false
    const id=scopeId(config,actor,attemptId),old=await readOwnReceipt(db,actor,id)
    const journal=await clientNoticeJournal(db,config,actor,attemptId)
    const notice=journal?.payload.analysisClientNotice
    if(!old||analysisClientNoticeState(notice,id)!=='claimed'||notice.peerHash!==peerHash)return false
    const target=await clientNoticeTarget(db,config,actor,old,env)
    return target?.peerHash===peerHash
   })
  },
  async finishClientNotice(actor,attemptId,peerHash,state,providerMessageId){
   if(!['accepted','unconfirmed','suppressed'].includes(state))return false
   if(state==='accepted'&&(typeof providerMessageId!=='string'||!/^[1-9][0-9]{0,19}$/.test(providerMessageId)))return false
   return transaction(config,actor,async db=>{
    if(!await lockNoticeAccount(db,actor))return false
    const id=scopeId(config,actor,attemptId),old=await readOwnReceipt(db,actor,id)
    const journal=await clientNoticeJournal(db,config,actor,attemptId)
    const notice=journal?.payload.analysisClientNotice
    if(!old||analysisClientNoticeState(notice,id)!=='claimed'||notice.peerHash!==peerHash)return false
    await writeClientNotice(db,config,actor,journal,{...notice,state,...(state==='accepted'?{providerMessageId}:{})})
    return true
   })
  },
  async submit(actor,raw){
   let input
   try{input=normalizeAnalysisSubmission(raw)}catch{throw new AppError('ANALYSIS_SUBMISSION_INVALID',400)}
   return transaction(config,actor,async db=>{
    // Same account lock as journal writes/deletion. A review cannot disappear
    // or change during the submission transaction.
    if(!(await db.query("select id from app.accounts where id=$1 and status='active' and onboarding_state='active' for update",[actor.id])).rows[0])
     throw new AppError('ACCOUNT_REQUIRED',401)
    const id=scopeId(config,actor,input.attemptId)
    await db.query("select pg_advisory_xact_lock(hashtextextended($1,0))",['public-enquiry:'+id])
    const prior=await readOwnReceipt(db,actor,id)
    // Receipt recovery never reopens or sends a second application.
    if(prior)return {receipt:receipt(prior),id,operationId:id,attemptId:input.attemptId,replayed:true}
    if(!enabled||!crmReady)throw unavailable()
    const record=await currentProtocol(db,config,actor,input.attemptId)
    let packet
    try{packet=formatAnalysisSubmission(record,input)}catch{throw conflict()}
    const channel=input.channel
    const t=channel==='whatsapp'?(await verifiedWhatsAppThread(db,config,env,true)).thread:await verifiedThread(db,actor,true)
    if(!t)throw deny()
    const fingerprint=operationHash({scope:'express-analysis-request-v1',accountId:actor.id,packet,input},config)
    // Existing per-operation RLS capability, derived solely from authenticated
    // account + verified journal ID; no caller-supplied practitioner or route.
    await db.query("select set_config('hh.public_enquiry_operation',$1,true)",[id])
    const collision=(await db.query('select id from app.public_service_enquiries where operation_id=$1',[id])).rows[0]
    if(collision)throw conflict()
    const reference=publicEnquiryReference(id)
    const description=seal(packet.description,enc(id,'public_lead.message'),config)
    if(description.length>128000)throw new AppError('ANALYSIS_SUBMISSION_TOO_LONG',413)
    const displayName=input.name||({ru:'Клиент Holistic House',en:'Holistic House client',es:'Cliente de Holistic House'})[packet.locale]
    // Verified CRM thread is the reply identity. Never invent an email, phone
    // or marketing consent, never create/merge a second CRM contact.
    const contact=seal({displayName,email:'',phone:'',submittedByVisitor:true,replyConsent:'verified_cabinet_express_analysis_v1'},enc(id,'public_lead.contact'),config)
    // Channel is a validated enum. Preserve the old Telegram column semantics.
    const threadColumn=channel==='whatsapp'?'whatsapp_thread_id':'telegram_thread_id'
    const row=(await db.query(
     'insert into app.public_service_enquiries(id,recipient_practitioner_id,service_title,source_path,locale,reference_code,description_ciphertext,contact_ciphertext,contact_channel,'+threadColumn+',operation_id,operation_hash) '+
     'values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$1,$11) returning id,reference_code,locale,created_at,status',
     [id,PRACTITIONER_ID,FREE_EXPRESS_SERVICE[packet.locale],'/'+packet.locale+'/services/free-situation-review',packet.locale,reference,description,contact,channel,t.thread_id,fingerprint])).rows[0]
    if(!row)throw unavailable()
    const linked=await db.query(
     'insert into app_private.free_express_account_links(enquiry_id,account_id,reference_code,locale,recipient_practitioner_id) values($1,$2,$3,$4,$5)',
     [id,actor.id,reference,packet.locale,PRACTITIONER_ID])
    if(linked.rowCount!==1)throw unavailable()
    const intent=await db.query('insert into app_private.notification_public_enquiry_intents(enquiry_id,owner_id) values($1,$2)',[id,t.owner_id])
    if(intent.rowCount!==1)throw unavailable()
    // Both protected cabinet projections and notification intent commit in
    // ONE transaction. The separate provider alert is never a delivery claim.
    const readback=await readOwnReceipt(db,actor,id)
    if(!readback||readback.operation_hash!==fingerprint||readback.reference_code!==reference||readback.contact_channel!==channel)throw unavailable()
    return {receipt:receipt(readback),id,operationId:id,attemptId:input.attemptId,replayed:false}
   })
  },
 }
}
