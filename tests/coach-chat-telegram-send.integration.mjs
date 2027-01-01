// node --conditions=react-server --test tests/coach-chat-telegram-send.integration.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import {sendCoachChatTelegram} from '../lib/app/coach-chat-telegram-send.js'
import {sendCoachTelegramNotice} from '../lib/app/client-telegram-transport.js'
import {operationHash,seal} from '../lib/app/crypto.js'
import {closeDatabase} from '../lib/app/database.js'
const actor={id:'1c703388-1c9c-4384-a97f-1935caba83ef'}
const config={test:true,databaseUrl:'postgres://localhost/unused',encryptionKey:Buffer.alloc(32,12),encryptionKeyId:'synthetic'}
const env={VERCEL_ENV:'production',HH_CLIENT_TG_LINK_ENABLED:'true',HH_CLIENT_TG_SEND_APPROVED:'true',
 HH_CLIENT_TG_WEBHOOK_SECRET:'x'.repeat(36),HH_CLIENT_TG_BOT_USERNAME:'ExampleTestBot',HH_CLIENT_TG_BOT_TOKEN:'12345678:'+'x'.repeat(36)}
const input={coachId:'mira',protocolId:null,consent:true,locale:'ru',verifiedAt:'2026-11-21T10:17:03.002345Z'}
const chatId='12345678'
const target={verified_at:input.verifiedAt,chat_hash:operationHash({scope:'hh-client-tg-chat',chatId},config),
 chat_ciphertext:seal({chatId},{field:'notification.telegram.chat',recordId:actor.id,accountId:actor.id},config)}
const accepted={message_id:45,chat:{type:'private',id:Number(chatId)}}
test('verified server-only send rechecks account link, even during provider verification',async t=>{
 let rows=[],calls=[],allow=true
 t.mock.method(pg.Pool.prototype,'connect',async()=>({release(){},async query(sql,args){
  if(sql.includes('session_active'))return {rows:[{valid:true}]}
  if(sql.includes('consume_rate'))return {rows:[{ok:allow}]}
  if(sql.includes('notification_telegram_links')){
   assert.match(sql,/not exists\(select 1 from app_private.notification_telegram_challenges/)
   assert.match(sql,/onboarding_state='active'/)
   assert.deepEqual(args,[actor.id,'hh-tg-message-alerts-v1','hh-messenger-contact-v1','messages'])
   return {rows:[rows.shift()]}
  }
  return {rows:[]}
 }}))
 t.after(()=>closeDatabase())
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  const method=url.split('/').pop()
  calls.push(method)
  if(method==='sendMessage'){
   const data=JSON.parse(init.body)
   assert.equal(data.chat_id,chatId)
   assert.equal(data.protect_content,true)
   assert.equal(data.allow_paid_broadcast,false)
   assert.equal(data.reply_markup.inline_keyboard[0][0].url,'https://holistichouse.vercel.app/ru/coaching/sessions?coach=mira&entry=written-chat')
   assert.ok(!init.body.includes(actor.id))
  }
  return Response.json({ok:true,result:{getMe:{username:'ExampleTestBot',is_bot:true,id:42},getWebhookInfo:{
   url:'https://holistichouse.vercel.app/api/app/notification-channels/telegram/webhook'},sendMessage:accepted}[method]})
 })
 const send=()=>sendCoachChatTelegram(config,actor,input,env)
 rows=[target,target]
 assert.deepEqual(await send(),{providerAccepted:true})
 assert.deepEqual(calls,['getMe','getWebhookInfo','sendMessage'])
 calls=[]
 for(const pair of [[],[target,null],[target,{...target,verified_at:'2026-11-21T10:17:03.002346Z'}],
  [target,{...target,chat_hash:'other'}],[{...target,chat_hash:'wrong'},{...target,chat_hash:'wrong'}]]){
  rows=pair
  await assert.rejects(send(),{code:'TELEGRAM_NOT_VERIFIED'})
 }
 allow=false
 await assert.rejects(send(),{code:'RATE_LIMITED'})
 await assert.rejects(sendCoachChatTelegram(config,actor,input,{...env,VERCEL_ENV:'preview'}),{code:'TELEGRAM_SEND_NOT_APPROVED'})
 assert.ok(!calls.includes('sendMessage'))
})
test('only a positive receipt for the intended private recipient counts as acceptance',async t=>{
 let result
 t.mock.method(globalThis,'fetch',async()=>Response.json({ok:true,result}))
 for(result of [null,{}, {...accepted,message_id:0},{...accepted,chat:{id:12345,type:'private'}},
  {...accepted,chat:{id:Number(chatId),type:'channel'}}])
  await assert.rejects(sendCoachTelegramNotice({...input,chatId},env),{code:'TELEGRAM_PROVIDER_UNAVAILABLE'})
})
