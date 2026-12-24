import 'server-only'
import {consumeRate} from './database.js'
import {telegramClientSendReady} from './client-telegram-policy.js'
import {sendBasicGoalTelegramReportNotice} from './client-telegram-transport.js'
import {parseBasicGoalTelegramRequest,readBasicGoalReportCode,issueBasicGoalReportCode} from './basic-goal-telegram-code.mjs'
// The signed private-chat webhook may deliver ONLY a neutral, auth-required
// link. The encrypted start reference never gives access to report contents.
export async function receiveBasicGoalTelegramReportRequest(config,update,env=process.env){
 const event=parseBasicGoalTelegramRequest(update)
 if(!event||!telegramClientSendReady(env))return {handled:true,accepted:false}
 const ref=readBasicGoalReportCode(event.code,config)
 if(!ref)return {handled:true,accepted:false}
 try{
  await consumeRate(config,{scope:'basic-goal-report-telegram-chat',chatId:event.chatId},8,3600)
  // A single provider attempt per exact request. Unknown provider receipts
  // cannot trigger duplicate sends; the client can request a fresh link.
  await consumeRate(config,{scope:'basic-goal-report-telegram-code',code:event.code},1,900)
 }catch(error){
  if(error?.code==='RATE_LIMITED')return {handled:true,accepted:false}
  throw error
 }
 const code=issueBasicGoalReportCode(ref,config,'view')
 const result=await sendBasicGoalTelegramReportNotice({chatId:event.chatId,locale:ref.locale,code},env)
 return {handled:true,accepted:result.accepted===true}
}
