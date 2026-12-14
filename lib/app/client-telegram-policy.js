import {timingSafeEqual} from 'node:crypto'

// Customer notifications use a dedicated bot by default. Explicitly approved
// shared-practice mode can reuse the already verified owner bot only if no
// unrelated webhook will be overwritten. CRM and Ezohata bots are never used.
export const TELEGRAM_CLIENT_CONSENT_VERSION='hh-tg-message-alerts-v1'
export function validClientBotUsername(value){
 return typeof value==='string'&&/^[A-Za-z][A-Za-z0-9_]{1,28}bot$/i.test(value)&&value.length<=32
}
// This is the existing verified owner bot, not a guessed public username.
// Sharing is strictly opt-in and only for an owner bot already paired in HH.
// Never fall back if partial dedicated credentials are present.
export const PRACTICE_NOTIFICATION_BOT_USERNAME='andydotbot'
export function telegramClientBotMode(env=process.env){
  const customToken=String(env.HH_CLIENT_TG_BOT_TOKEN||'')
  const customName=String(env.HH_CLIENT_TG_BOT_USERNAME||'')
  if(customToken||customName){
    return /^\d{6,16}:[A-Za-z0-9_-]{25,}$/.test(customToken)&&
      validClientBotUsername(customName) ? 'dedicated' : null
  }
  return env.HH_CLIENT_TG_USE_PRACTICE_BOT==='true' &&
    env.HH_PRACTICE_TG_ENABLED==='true' &&
    /^\d{6,16}:[A-Za-z0-9_-]{25,}$/.test(env.HH_PRACTICE_TG_BOT_TOKEN||'')
      ? 'shared_practice' : null
}
export function telegramClientBotUsername(env=process.env){
 const mode=telegramClientBotMode(env)
 return mode==='dedicated'?env.HH_CLIENT_TG_BOT_USERNAME:
  mode==='shared_practice'?PRACTICE_NOTIFICATION_BOT_USERNAME:null
}
export function telegramClientLinkReady(env=process.env){
 return env.HH_CLIENT_TG_LINK_ENABLED==='true' &&
   typeof env.HH_CLIENT_TG_WEBHOOK_SECRET==='string'&&
   /^[A-Za-z0-9_-]{32,256}$/.test(env.HH_CLIENT_TG_WEBHOOK_SECRET)&&
   telegramClientBotMode(env)!==null
}
// Separate, narrowly scoped release gate: only the verified first-party
// practitioner receives neutral real-event alerts. It never enables customer
// broadcasts or generic CRM Inbox sends.
export function telegramOwnerPilotReady(env=process.env){
 return env.VERCEL_ENV==='production' && env.HH_CLIENT_TG_OWNER_PILOT_ENABLED==='true' &&
   telegramClientLinkReady(env)
}
export function telegramClientSendReady(env=process.env){
 return telegramClientLinkReady(env) && env.HH_CLIENT_TG_SEND_APPROVED==='true'
}
// Separate fail-closed permission: provider reply routing cannot be activated
// by Telegram account linking, video delivery or the owner-only pilot alone.
export function telegramClientReplyRelayReady(env=process.env){
 return env.HH_CLIENT_TG_REPLY_RELAY_ENABLED==='true' && telegramClientSendReady(env)
}
// Finished private videos require a separate consent-backed gate. General
// message and CRM notification delivery retains its own disabled switch.
export function telegramPersonalVideoSendReady(env=process.env){
 return telegramClientLinkReady(env) &&
   env.HH_PERSONAL_VIDEO_CLOUD_SAVE_ENABLED==='true' &&
   env.HH_VIDEO_TELEGRAM_DELIVERY_ENABLED==='true'
}
export function verifyClientTelegramSecret(supplied,env=process.env){
 if(!telegramClientLinkReady(env)||typeof supplied!=='string')return false
 const expected=Buffer.from(env.HH_CLIENT_TG_WEBHOOK_SECRET,'utf8')
 const received=Buffer.from(supplied,'utf8')
 return expected.length===received.length&&timingSafeEqual(expected,received)
}
export function interpretTelegramClientUpdate(update,env=process.env){
 if(!update||!Number.isSafeInteger(update.update_id))return null
 const message=update.message
 if(!message||message.chat?.type!=='private'||message.from?.is_bot||
    !Number.isSafeInteger(message.chat.id)||message.chat.id<=0||
    message.from?.id!==message.chat.id||typeof message.text!=='string')return null
 // A forwarded challenge or command addressed to another bot cannot bind
 // this account, unsubscribe the recipient or become a private reply.
 if(message.forward_origin||message.forward_date||message.forward_from||message.forward_sender_name||
    message.forward_from_chat||message.is_automatic_forward||message.via_bot||message.sender_chat)return null
 const body=message.text.trim()
 const mention=body.match(/^\/(?:start|stop|unsubscribe)@([A-Za-z0-9_]+)(?:\s|$)/i)
 if(mention&&mention[1].toLowerCase()!==telegramClientBotUsername(env)?.toLowerCase())return null
 const link=body.match(/^\/start(?:@[A-Za-z0-9_]{5,32})?\s+([A-Za-z0-9_-]{32})$/i)
 if(link)return {type:'link',chatId:String(message.chat.id),token:link[1],sentAt:message.date}
 if(/^\/(stop|unsubscribe)(?:@[A-Za-z0-9_]{5,32})?$/i.test(body))
   return {type:'stop',chatId:String(message.chat.id),sentAt:message.date}
 // Only an explicit Reply to a message sent by the verified platform bot.
 // Ignore all other text, groups, auto-forwards, slash commands and media.
 const reference=message.reply_to_message
 if(!body||body.length>1200||body.startsWith('/')||
    !Number.isSafeInteger(reference?.message_id)||reference.message_id<=0||
    reference.from?.is_bot!==true||typeof reference.from?.username!=='string')return null
 return {type:'reply',chatId:String(message.chat.id),sentAt:message.date,
   updateId:update.update_id,replyToMessageId:String(reference.message_id),
   replyToBotUsername:reference.from.username,text:body}
}
export function validateTelegramStartToken(value){
 return typeof value==='string'&&/^[A-Za-z0-9_-]{32}$/.test(value)
}
// Generate the /start URL from the verified active bot mode, never from the
// dedicated-bot env key alone (which is intentionally absent in shared mode).
export function telegramClientStartLink(token,env=process.env){
 if(!validateTelegramStartToken(token)||!telegramClientLinkReady(env))
   throw new Error('TELEGRAM_NOT_CONFIGURED')
 const username=telegramClientBotUsername(env)
 if(!validClientBotUsername(username))throw new Error('TELEGRAM_NOT_CONFIGURED')
 return 'https://t.me/'+username+'?start='+token
}
export function telegramClientMessage(locale,requestId){
 if(typeof requestId!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))
   throw new Error('INVALID_REQUEST')
 const language=['en','ru','es'].includes(locale)?locale:'en'
 const heading=language==='ru'?'Holistic House: у вас новое сообщение.':
    language==='es'?'Holistic House: tienes un mensaje nuevo.':'Holistic House: you have a new message.'
 const link='https://holistichouse.vercel.app/'+language+'/app/consultations?request='+requestId.toLowerCase()
 return heading+'\n'+link
}
