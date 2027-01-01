import 'server-only'
import {channelTransportReady,telegramPilotReady} from '../crm/messenger-policy.js'
import {captureTelegramBotLead} from '../crm/telegram-lead-capture.js'
import {sendOneMessengerMessage} from '../crm/messenger-provider.js'
import {consumeRate} from './database.js'
import {operationHash} from './crypto.js'
import {analysisProtocolTelegramRequest,readAnalysisProtocolToken,analysisProtocolTelegramReply} from '../coaching/express-analysis-protocol-link.mjs'
export function analysisProtocolTelegramReady(env=process.env){
 return env.VERCEL_ENV==='production'&&channelTransportReady('telegram',env)&&!telegramPilotReady(env)&&
   String(env.HH_CRM_MSG_TELEGRAM_USERNAME||'').replace(/^@/,'').toLowerCase()==='holistichouse_bot'
}
// Invoke only AFTER the existing Telegram webhook signature check. Reply to
// a customer-initiated, signed link request, not a notification broadcast.
// The link is an opaque record locator; account access is verified on the
// destination. Neither the bot nor Telegram gets the client's answers.
export async function receiveAnalysisProtocolTelegram(config,update,env=process.env){
 const request=analysisProtocolTelegramRequest(update)
 if(!request)return {handled:false}
 if(!request.token||!analysisProtocolTelegramReady(env))return {handled:true,accepted:false}
 const scope=readAnalysisProtocolToken(request.token,config.encryptionKey)
 if(!scope)return {handled:true,accepted:false}
 const peer=operationHash({scope:'analysis-protocol-telegram-peer',chat:request.chatId},config)
 try{
  await consumeRate(config,{op:'analysis-protocol-telegram-peer',peer},8,3600)
  await consumeRate(config,{op:'analysis-protocol-telegram-event',peer,update:request.updateId},1,86400)
 }catch(error){
  if(error?.code==='RATE_LIMITED')return {handled:true,accepted:false}
  throw error
 }
 const message=update.message
 const lead=await captureTelegramBotLead({type:'incoming',userId:request.chatId,
  eventId:'tg:'+request.updateId,messageId:'tg:'+request.chatId+':'+message.message_id,
  sentAt:message.date*1000,language:scope.locale,diagnosticLocale:scope.locale,
  rawText:'',body:'Session protocol requested',name:'Telegram contact',stop:false},config,env)
 if(lead.suppressed===true)return {handled:true,accepted:false}
 // Do not retry an uncertain provider outcome. A new explicit user request
 // may get the same neutral link, but replay of the same update may not.
 try{
  const sent=await sendOneMessengerMessage({channel:'telegram',to:request.chatId,
    text:analysisProtocolTelegramReply(scope),approvedPublicDiagnostic:true},env)
  return {handled:true,accepted:sent?.status==='accepted'}
 }catch{return {handled:true,accepted:false}}
}
