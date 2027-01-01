import 'server-only'
import {AppError} from '../assessments/contracts.js'
import {transaction,consumeRate} from './database.js'
import {openSealed,operationHash} from './crypto.js'
import {telegramClientSendReady,TELEGRAM_CLIENT_CONSENT_VERSION} from './client-telegram-policy.js'
import {MESSENGER_CONTACT_NOTICE_VERSION} from './messenger-notification-policy.js'
import {sendCoachTelegramNotice,verifyClientBot} from './client-telegram-transport.js'
import {readMyCoachProtocolPage} from './personal-coaching.js'
import {createDaybookJournalRepository} from './daybook-journal.js'
import {readNativeProtocolPageJournal} from '../coaching/native-protocol-page.mjs'
import {protocolPageSelection} from './my-coach-protocol-page.mjs'
import {validCoachTelegramRequest} from './coach-chat-telegram.mjs'

async function checkProtocol(config,actor,id){
 let page
 try{page=await readMyCoachProtocolPage(config,actor,id)}
 catch(error){
  if(error.code!=='MY_COACH_PROTOCOL_NOT_FOUND'||error.status!==404)throw error
  const {entry}=await createDaybookJournalRepository(config).read(actor,id)
  page={kind:'journal',entry}
 }
 if(!protocolPageSelection(page,id,readNativeProtocolPageJournal))throw new AppError('MY_COACH_PROTOCOL_NOT_FOUND',404)
}

async function readTarget(config,actor,input){
 const row=await transaction(config,actor,async db=>(await db.query(`
   select l.chat_hash,l.chat_ciphertext,l.verified_at
   from app_private.notification_telegram_links l
   join app_private.notification_messenger_requests n on n.account_id=l.account_id and n.channel='telegram'
   join app.accounts a on a.id=l.account_id
   where l.account_id=$1 and l.consent_version=$2 and n.consent_version=$3
    and n.topics->($4::text)='true'::jsonb
    and a.status='active' and a.onboarding_state='active'
    and not exists(select 1 from app_private.notification_telegram_challenges c
                   where c.account_id=l.account_id and c.expires_at>now())`,
   [actor.id,TELEGRAM_CLIENT_CONSENT_VERSION,MESSENGER_CONTACT_NOTICE_VERSION,input.protocolId?'reports':'messages'])).rows[0])
 const verifiedAt=row?.verified_at instanceof Date?row.verified_at.toISOString():row?.verified_at
 if(verifiedAt!==input.verifiedAt)throw new AppError('TELEGRAM_NOT_VERIFIED',409)
 return row
}

export async function sendCoachChatTelegram(config,actor,input,env=process.env){
 if(!validCoachTelegramRequest(input))throw new AppError('INVALID_BODY',400)
 if(env.VERCEL_ENV!=='production'||!telegramClientSendReady(env))throw new AppError('TELEGRAM_SEND_NOT_APPROVED',503)
 await consumeRate(config,{scope:'coach-chat-telegram',account:actor.id},12,3600)
 const target=await readTarget(config,actor,input)
 if(input.protocolId)await checkProtocol(config,actor,input.protocolId)
 // One attempt per account and destination page per minute, even on a lost response.
 await consumeRate(config,{scope:'coach-chat-telegram-once',account:actor.id,
  page:input.protocolId||input.coachId||'inbox'},1,60)
 await verifyClientBot(env,{requireWebhook:true})
 const current=await readTarget(config,actor,input)
 if(current.chat_hash!==target.chat_hash)throw new AppError('TELEGRAM_NOT_VERIFIED',409)
 const chatId=openSealed(current.chat_ciphertext,
   {accountId:actor.id,recordId:actor.id,field:'notification.telegram.chat'},config)?.chatId
 if(typeof chatId!=='string'||operationHash({scope:'hh-client-tg-chat',chatId},config)!==current.chat_hash)
   throw new AppError('TELEGRAM_NOT_VERIFIED',409)
 return sendCoachTelegramNotice({chatId,locale:input.locale,coachId:input.coachId,protocolId:input.protocolId},env)
}
