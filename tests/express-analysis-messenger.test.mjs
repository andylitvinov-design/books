import {PUBLIC_COACH_PERSONA_IDS} from '../lib/coaching/public-persona-ids.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {ANALYSIS_WA_CONSENT,analysisWaConsentLocale,analysisWaConsentUrl,analysisDrawingReference,analysisWaContinuationEnabled} from '../lib/coaching/express-analysis-messenger.mjs'
import {whatsappIntakeEvent} from '../lib/crm/whatsapp-intake.mjs'
test('explicit messenger consent bypasses only the repeated questionnaire, never STOP',()=>{
 for(const lang of ['ru','en','es']){
  const value=ANALYSIS_WA_CONSENT[lang]
  assert.equal(analysisWaConsentLocale(value),lang)
  assert.equal(new URL(analysisWaConsentUrl(lang,'14376066502')).searchParams.get('text'),value)
  assert.equal(analysisWaConsentLocale(value.split(' — ')[0]),null)
  assert.equal(analysisWaConsentLocale(value+' extra'),null)
  assert.equal(analysisWaConsentLocale(analysisWaConsentUrl(lang,'14376066502')),null)
  const next=whatsappIntakeEvent(null,{rawText:value,expressAnalysisConsentAllowed:true})
  assert.equal(next.stage,'done');assert.equal(next.consent,true);assert.equal(next.locale,lang)
  assert.equal(next.reply,null);assert.equal(next.serviceKey,null)
  assert.notEqual(whatsappIntakeEvent(null,{rawText:value}).consent,true)
  assert.notEqual(whatsappIntakeEvent({stage:'stopped',locale:lang},{rawText:value,expressAnalysisConsentAllowed:true}).consent,true)
  assert.notEqual(whatsappIntakeEvent(null,{rawText:value,photoFileId:'123456789012',expressAnalysisConsentAllowed:true}).consent,true)
 }
 assert.equal(analysisWaConsentUrl('ru','bad'),null)
 assert.equal(analysisDrawingReference('Drawing HH-ABCDEF123456'),'HH-ABCDEF123456')
 assert.equal(analysisDrawingReference('HH-ABCDEF123456 HH-123456ABCDEF'),null)
})
test('only approved public non-pilot delivery can enable the new consent',()=>{
 const env=Object.fromEntries(['HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED','HH_MY_COACH_EXPRESS_ANALYSIS_WHATSAPP_ENABLED','HH_CRM_WA_ACCOUNT_LINK_PUBLIC_ENABLED','HH_CRM_MSG_PRODUCTION_APPROVED','HH_CRM_WA_DIAGNOSTIC_ENABLED','HH_CRM_WA_DIAGNOSTIC_PUBLIC_ENABLED','HH_CRM_MSG_WHATSAPP_ENABLED'].map(key=>[key,'true']))
 assert.equal(analysisWaContinuationEnabled(env),true)
 for(const key of Object.keys(env))assert.equal(analysisWaContinuationEnabled({...env,[key]:'false'}),false)
 for(const key of ['HH_CRM_WA_ACCOUNT_LINK_PILOT_ENABLED','HH_CRM_MSG_WHATSAPP_PILOT_ENABLED'])assert.equal(analysisWaContinuationEnabled({...env,[key]:'true'}),false)
})

test('Express consent cannot replace an active service, completed or stopped session',()=>{
 for(const locale of ['ru','en','es']){
  const event={rawText:ANALYSIS_WA_CONSENT[locale],expressAnalysisConsentAllowed:true}
  assert.equal(whatsappIntakeEvent(null,event).stage,'done')
  assert.equal(whatsappIntakeEvent({stage:'consent',locale},event).stage,'done')
  for(const stage of ['focus','photo','question','drawing','done','stopped'])
   assert.equal(whatsappIntakeEvent({stage,locale,consentAt:'2026-12-05T00:00:00Z'},event).handled,false)
  assert.equal(whatsappIntakeEvent({stage:'consent',locale,serviceKey:'coaching'},event).handled,false)
  assert.equal(whatsappIntakeEvent(null,{...event,expressAnalysisConsentAllowed:false}).handled,false)
 }
})

test('SQL proposal preserves literal PL/pgSQL delimiters and exact hash predicates',async()=>{
 const {readFileSync}=await import('node:fs')
 const sql=readFileSync(new URL('../sql/express-analysis-whatsapp-crm-proposed.sql',import.meta.url),'utf8')
 assert.equal((sql.match(/\$\$/g)||[]).length,6)
 assert.doesNotMatch(sql,/^\$;$/m)
 assert.doesNotMatch(sql,/\bas \$$/m)
 assert.ok(sql.includes("p_business_hash !~ '^[a-f0-9]{64}$' or p_peer_hash !~ '^[a-f0-9]{64}$'"))
})


test('only a timely direct provider photo can be a candidate for exact drawing receipt',async()=>{
 const {analysisDrawingEnvelope}=await import('../lib/coaching/express-analysis-messenger.mjs')
 const now=1796430000000,ref='HH-ABCDEF123456'
 const tg={type:'incoming',userId:'12345',eventId:'tg:1',messageId:'tg:12345:2',sentAt:now,
  photoFileId:'synthetic_file_id_123',photoBytes:1000,analysisDirectPeer:true,analysisDrawingReference:ref}
 const wa={type:'incoming',userId:'14165551212',accountId:'123456789',eventId:'wa:synthetic-message',messageId:'wa:synthetic-message',
  sentAt:now,waProviderSentAt:now,photoFileId:'123456789012',analysisDrawingReference:ref}
 for(const [channel,event] of [['telegram',tg],['whatsapp',wa]]){
  assert.equal(analysisDrawingEnvelope(channel,event,now).reference,ref)
  for(const invalid of [{photoFileId:null},{analysisDrawingReference:null},{analysisDrawingReference:'HH-ABCDEF123456 other'},
   {stop:true},{type:'receipt'},{sentAt:now-600001},{callbackId:'x'},{userId:'unknown'}])
   assert.equal(analysisDrawingEnvelope(channel,{...event,...invalid},now),null)
 }
 assert.equal(analysisDrawingEnvelope('telegram',{...tg,analysisDirectPeer:false},now),null)
 assert.equal(analysisDrawingEnvelope('telegram',{...tg,messageId:'tg:99999:2'},now),null)
 assert.equal(analysisDrawingEnvelope('telegram',{...tg,photoBytes:6*1024*1024},now),null)
 assert.equal(analysisDrawingEnvelope('whatsapp',{...wa,waProviderSentAt:now-1000},now),null)
})


test('express drawing requires actual bounded provider bytes before receipt',async()=>{
 const {verifiedExpressAnalysisDrawing,analysisDrawingEnvelope}=await import('../lib/coaching/express-analysis-messenger.mjs')
 const jpeg=new Uint8Array(128);jpeg.set([255,216,255])
 const png=new Uint8Array(128);png.set([137,80,78,71,13,10,26,10])
 assert.equal(verifiedExpressAnalysisDrawing({bytes:jpeg,contentType:'image/jpeg'}),true)
 assert.equal(verifiedExpressAnalysisDrawing({bytes:png,contentType:'image/png'}),true)
 assert.equal(verifiedExpressAnalysisDrawing({bytes:png,contentType:'image/jpeg'}),false)
 assert.equal(verifiedExpressAnalysisDrawing({bytes:new Uint8Array(127),contentType:'image/jpeg'}),false)
 assert.equal(verifiedExpressAnalysisDrawing({bytes:new Uint8Array(5*1024*1024+1),contentType:'image/jpeg'}),false)
 const now=1796430000000,event={type:'incoming',userId:'12345',eventId:'tg:1',messageId:'tg:12345:2',sentAt:now+60001,photoFileId:'synthetic_file_id_123',analysisDirectPeer:true,analysisDrawingReference:'HH-ABCDEF123456'}
 assert.equal(analysisDrawingEnvelope('telegram',event,now),null)
})

test('provider reads are outside the database transaction and precede original item binding',async()=>{
 const {readFileSync}=await import('node:fs')
 const {verifiedExpressAnalysisDrawing}=await import('../lib/coaching/express-analysis-messenger.mjs')
 const source=readFileSync(new URL('../lib/crm/messenger-webhook.js',import.meta.url),'utf8')
 const start=source.indexOf('export async function processExpressAnalysisDrawing(')
 const end=source.indexOf('// A Telegram /start deep link opts into this path',start)
 assert.ok(start>=0&&end>start)
 const code=source.slice(start,end).replace('export async function','async function')
 async function exercise({installed=true,first=true,second=true,replayed=false,valid=true,failBind=false}={}){
  const trace=[];let transactions=0,inTransaction=false,item=null
  const jpeg=new Uint8Array(128);jpeg.set([255,216,255])
  const deps={
   analysisDrawingEnvelope:()=>({reference:'HH-ABCDEF123456',sentAt:'2026-12-05T00:00:00Z'}),
   channelTransportReady:()=>true,telegramPilotReady:()=>false,telegramBotBusinessId:()=> '123456789',
   businessHash:()=> 'business',operationHash:()=> 'peer',providerMessageHash:()=> 'hash',
   consumeRate:async()=>{assert.equal(inTransaction,false);trace.push('quota')},
   verifiedExpressAnalysisDrawing,readExpressAnalysisDrawing:async()=>{assert.equal(inTransaction,false);trace.push('read');return {bytes:jpeg,contentType:valid?'image/jpeg':'image/png'}},
   webhookTransaction:async(config,work)=>{assert.equal(inTransaction,false);inTransaction=true;transactions++;try{return await work({query:async(sql,params)=>{
    if(sql.includes('to_regprocedure'))return {rows:[{ready:installed}]}
    if(sql.includes('drawing_target_v1')){trace.push('target');return {rows:(transactions===1?first:second)?[{enquiry_id:'request',thread_id:'thread',locale:'en'}]:[]}}
    if(sql.includes('drawing_bind_v1')){trace.push(params[6]?'bind':'replay');return {rows:[{recorded:params[6]?!failBind:replayed&&transactions===1}]}}
    throw Error('unexpected query')
   }})}finally{inTransaction=false}},
   ingestMessengerEventInTransaction:async(db,provider,event,config,digest,stored)=>{assert.equal(inTransaction,true);trace.push('ingest');item=event;stored('item');return true},
   AppError:class extends Error{}
  }
  const run=Function(...Object.keys(deps),code+'\nreturn processExpressAnalysisDrawing')(...Object.values(deps))
  const env={HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED:'true',HH_CRM_MSG_TELEGRAM_USERNAME:'holistichouse_bot'}
  const event={userId:'12345',messageId:'tg:12345:2',photoFileId:'synthetic_file_id_123'}
  if(failBind){await assert.rejects(run('telegram',event,{},env),/ANALYSIS_DRAWING_NOT_SAVED/);return trace}
  return {result:await run('telegram',event,{},env),trace,item}
 }
 for(const opts of [{installed:false},{first:false},{replayed:true}]){
  const r=await exercise(opts);assert.ok(!r.trace.includes('read'));assert.ok(!r.trace.includes('ingest'))
 }
 const invalid=await exercise({valid:false});assert.equal(invalid.result.recorded,false);assert.ok(!invalid.trace.includes('ingest'))
 const revoked=await exercise({second:false});assert.equal(revoked.result.recorded,false);assert.ok(!revoked.trace.includes('ingest'))
 const accepted=await exercise();assert.equal(accepted.result.recorded,true);assert.ok(accepted.trace.indexOf('read')<accepted.trace.indexOf('ingest'));assert.ok(accepted.trace.indexOf('ingest')<accepted.trace.indexOf('bind'));assert.equal(accepted.item.telegramPhotoPurpose,'drawing')
 assert.ok((await exercise({failBind:true})).includes('bind'))
})


test('protocol Telegram locator is exact, authenticated on website, expiring and never carries answers',async()=>{
 const {createAnalysisProtocolToken,readAnalysisProtocolToken,analysisProtocolPath,analysisProtocolTelegramRequest,analysisProtocolTelegramReply}=await import('../lib/coaching/express-analysis-protocol-link.mjs')
 const key=Buffer.alloc(32,7),now=1796430000000
 for(const locale of ['ru','en','es'])for(const personaId of PUBLIC_COACH_PERSONA_IDS){
  const scope={attemptId:'11111111-1111-4111-8111-111111111111',revision:3,locale,personaId}
  const token=createAnalysisProtocolToken(scope,key,now)
  assert.match(token,/^eap1_[A-Za-z0-9_-]{51}$/)
  assert.deepEqual(readAnalysisProtocolToken(token,key,now),scope)
  assert.equal(readAnalysisProtocolToken(token,Buffer.alloc(32,9),now),null)
  assert.equal(readAnalysisProtocolToken(token,key,now+86401000),null)
  assert.equal(readAnalysisProtocolToken(token.slice(0,-2)+'!!',key,now),null)
  const update={update_id:1,message:{message_id:2,date:now/1000,text:'/start '+token,chat:{id:12345,type:'private'},from:{id:12345,is_bot:false}}}
  assert.equal(analysisProtocolTelegramRequest(update,now).token,token)
  assert.equal(analysisProtocolTelegramRequest({...update,message:{...update.message,chat:{id:98765,type:'private'}}},now).token,undefined)
  assert.equal(analysisProtocolTelegramRequest({...update,message:{...update.message,forward_origin:{}}},now).token,undefined)
  assert.ok(analysisProtocolTelegramReply(scope).endsWith('https://holistichouse.vercel.app'+analysisProtocolPath(scope)))
 }
 assert.equal(analysisProtocolTelegramRequest({message:{text:'/start hhreview_ru'}},now),null)
})


test('typed media captions never confuse portrait and drawing; archive consent is explicit',async()=>{
 const {analysisMediaCaption,analysisDrawingEnvelope}=await import('../lib/coaching/express-analysis-messenger.mjs')
 const ref='HH-ABCDEF123456',now=1796430000000
 for(const [caption,kind,archive] of [[ref,'drawing',false],[ref+' DRAWING','drawing',true],[ref+' PORTRAIT','portrait',true],['Drawing '+ref,'drawing',false]]){
  const c=analysisMediaCaption(caption);assert.deepEqual(c,{reference:ref,kind,archive})
  const event={type:'incoming',userId:'12345',eventId:'tg:1',messageId:'tg:12345:2',sentAt:now,photoFileId:'synthetic_file_id_123',analysisDirectPeer:true,analysisDrawingReference:c.reference,analysisMediaKind:c.kind,analysisMediaArchive:c.archive}
  assert.equal(analysisDrawingEnvelope('telegram',event,now).kind,kind)
  assert.equal(analysisDrawingEnvelope('telegram',{...event,analysisMediaKind:'other'},now),null)
  assert.equal(analysisDrawingEnvelope('telegram',{...event,analysisMediaKind:'portrait',analysisMediaArchive:false},now),null)
 }
 assert.equal(analysisMediaCaption(ref+' HH-123456ABCDEF').reference,null)
 assert.equal(analysisMediaCaption(ref+' PORTRAIT extra').archive,false)
})


test('automatic client notice is independent, one-shot and reports provider acceptance only',async()=>{
 const {dispatchAnalysisClientNotice,analysisClientNoticeState}=await import('../lib/coaching/express-analysis-client-notice.mjs')
 const actor={id:'owner'},attempt='attempt',peerHash='verified-peer',scope={attemptId:attempt}
 for(const scenario of ['accepted','revoked','unknown','wrong_receipt','finish_failed','no_claim']){
  let state='pending',sends=0,finishes=0
  const repo={
   async claimClientNotice(a,id){assert.equal(a,actor);assert.equal(id,attempt);if(state!=='pending'||scenario==='no_claim')return null;state='claimed';return {peerHash,chatId:'12345',scope}},
   async confirmClientNotice(a,id,peer){assert.equal(peer,peerHash);return scenario!=='revoked'},
   async finishClientNotice(a,id,peer,next,providerId){finishes++;assert.equal(peer,peerHash);assert.equal(providerId,next==='accepted'?'42':null);if(scenario==='finish_failed')return false;state=next;return true}
  }
  const send=async input=>{sends++;assert.deepEqual(input,{chatId:'12345',scope});if(scenario==='unknown')throw Error('timeout');return {accepted:true,providerMessageId:scenario==='wrong_receipt'?'bad':'42'}}
  const result=await dispatchAnalysisClientNotice(repo,actor,attempt,send)
  const expected={accepted:'accepted',revoked:'suppressed',unknown:'unconfirmed',wrong_receipt:'unconfirmed',finish_failed:'unconfirmed',no_claim:'not_claimed'}[scenario]
  assert.equal(result.state,expected)
  await dispatchAnalysisClientNotice(repo,actor,attempt,send)
  assert.equal(sends,['revoked','no_claim'].includes(scenario)?0:1)
  assert.equal(finishes,scenario==='no_claim'?0:1)
 }
 assert.equal(analysisClientNoticeState(undefined,'id'),'pending')
 assert.equal(analysisClientNoticeState({schema:'HH_ANALYSIS_CLIENT_NOTICE_V1',enquiryId:'other',state:'accepted'},'id'),'unconfirmed')
 assert.equal(analysisClientNoticeState({schema:'HH_ANALYSIS_CLIENT_NOTICE_V1',enquiryId:'id',state:'accepted'},'id'),'accepted')
})
