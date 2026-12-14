import assert from 'node:assert/strict';
import test from 'node:test';
// New signed Business-chat request/confirmation/RLS cases join existing CRM CI.
import './assist-telegram-business-request.test.mjs';
import './telegram-secretary-business.test.mjs';
import './crm-telegram-first-contact.test.mjs';
import './crm-whatsapp-human-takeover.test.mjs';
import './crm-whatsapp-ali-replies.test.mjs';
import vm from 'node:vm';
import {specialistRequestReference,specialistRequestEnvelope,specialistReply} from '../lib/coaching/express-analysis-specialist.mjs';
import {analysisMediaCaption,analysisWaConsentLocale} from '../lib/coaching/express-analysis-messenger.mjs';
import {parseTelegramHomeCallback} from '../lib/crm/telegram-companion-menu.mjs';
import {captureTelegramLeadBestEffort} from '../lib/crm/telegram-lead-capture-policy.mjs';
import {readFileSync} from 'node:fs';
// Closed VM: actual repository route, callback codec and normalizer; mocked external boundaries only.
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const sources={
 route:read('../app/api/app/crm/messenger/webhook/[provider]/route.js'),
 hook:read('../lib/crm/messenger-webhook.js'),
 inline:read('../lib/crm/telegram-inline-buttons.mjs'),
 v2:read('../lib/crm/telegram-diagnostic-v2.mjs'),
};
const candidate=sources.route;
// Counterfactual baseline preserves the historically demonstrated missing guard.
// Guard identity is the executable event-discard statement, not a prose
// comment that changed when the safe non-text clarification path was added.
// Preserve exactly one guard before generic CRM ingestion, and test the
// counterfactual unguarded route without bypassing current signed handlers.
const guard="        if(event.callbackId)continue\n";
assert.equal(candidate.split(guard).length,2,'expected exactly one unhandled callback guard');
assert.ok(candidate.indexOf(guard)<candidate.lastIndexOf('ingestMessengerUpdate(provider,event,config)'),
  'a signed callback is blocked before generic CRM capture');
const baseline=candidate.replace(guard,'');
const forbidden=()=>{throw new Error('REAL_OPERATION_FORBIDDEN')};
const callback=(data='hhv2:ru:yes',id='fixture_callback_1234')=>({update_id:12,callback_query:{id,data,from:{id:123456789,is_bot:false,first_name:'Fictional',language_code:'ru'},message:{message_id:77,chat:{id:123456789,type:'private'},from:{is_bot:true}}}});
function normalizer(){
 const context=vm.createContext({fetch:forbidden,process:{env:{}},AppError:Error,parseTelegramHomeCallback,analysisMediaCaption},{codeGeneration:{strings:false,wasm:false}});
 // Only immutable copy/labels, fixed-ID selector, and pure normalizer: no full runtime helper import.
 vm.runInContext(sources.v2.slice(0,sources.v2.indexOf('export function telegramV2CoachingLink')).replace(/^export /gm,''),context,{timeout:1000});
 vm.runInContext(sources.inline.replace(/^import .*\n/gm,'').replace(/^export /gm,''),context,{timeout:1000});
 const safe=sources.hook.slice(sources.hook.indexOf('const safeString='),sources.hook.indexOf('function constantEqual'));
 const normal=sources.hook.slice(sources.hook.indexOf('export function normalizeMessengerUpdates'),sources.hook.indexOf('async function webhookTransaction')).replace(/^export /gm,'');
 vm.runInContext(safe+normal,context,{timeout:1000});
 return context;
}
async function routeRun({source=candidate,payload=callback(),diagnostic='off',companion='off',provider='telegram',authorized=true,leadFailure=false,syncFailure=false,businessHuman=false,botHuman=false,specialist='off',waHuman=false,waSuppressed=false,specialistReady=false,specialistTarget=false,specialistReplay=false}={}){
 const context=normalizer(),calls={ingest:0,ack:0,send:0,ensure:0,intake:0,aiV3:0,companion:0,companionSend:0,waProof:0,waIntake:0,waSend:0,botCapture:0,businessCapture:0,specialist:0,specialistResolve:0,specialistRate:0,waReceipt:0};
 class Response{constructor(body,{status=200}={}){this.body=body;this.status=status}static json(body,opts){return new Response(body,opts)}}
 Object.assign(context,{Buffer,NextResponse:Response,MESSENGER_CHANNELS:['telegram','whatsapp'],PRIVATE_HEADERS:{},console:{error:()=>{}},captureTelegramLeadBestEffort,getAppConfig:()=>({}),verifyMessengerWebhook:()=>authorized,verifyMessengerChallenge:()=>null,
   safeError:()=>({status:503}),telegramDiagnosticReady:()=>false,channelTransportReady:()=>true,
   processWhatsAppAccountLink:async()=>{calls.waProof++;return {handled:false}},
   processWhatsAppDiagnostic:async()=>{calls.waIntake++;return {handled:false}},
   processWhatsAppSecretary:async()=>({handled:false}),
   sendWhatsAppDiagnosticPrompt:async()=>{calls.waSend++},
   // Production CRM webhook routes owner-only video commands before diagnostic callbacks.
   receiveOwnerTelegramVideoCrmFallback:async()=>({handled:false}),
   receiveAnalysisProtocolTelegram:async()=>({handled:false}),
   processExpressAnalysisDrawing:async()=>({handled:false}),analysisWaConsentLocale,
   specialistRequestReference,specialistRequestEnvelope,specialistReply,
   telegramPilotReady:()=>false,telegramBotBusinessId:()=> '1234567',analysisWaContinuationEnabled:()=>specialistReady,whatsappLinkReady:()=>specialistReady,whatsappProofAllowed:event=>event.accountId==='1234567',WHATSAPP_NUMBER:'14376066502',
   businessHash:()=> 'a'.repeat(64),operationHash:()=> 'b'.repeat(64),providerMessageHash:()=> 'c'.repeat(64),
   consumeRate:async(_config,key)=>{if(key.op.startsWith('express-analysis-specialist-')){calls.specialistRate++;if(specialistReplay)throw Object.assign(new Error('synthetic replay'),{code:'RATE_LIMITED'})}},
   webhookTransaction:async(_config,fn)=>fn({query:async(sql,args)=>{if(sql.includes('to_regprocedure'))return {rows:[{ready:specialistReady}]};assert.ok(sql.includes('hh_express_analysis_drawing_target_v1'));assert.equal(args[0],provider);assert.equal(args[1],'a'.repeat(64));assert.equal(args[2],'b'.repeat(64));assert.equal(args[3],'HH-A1B2C3D4E5F6');calls.specialistResolve++;return {rows:specialistTarget?[{enquiry_id:'synthetic-enquiry',thread_id:'synthetic-thread',locale:'ru'}]:[]}}}),
   // The business account is an independent Telegram update, not this callback route.
   telegramBusinessRequestFromUpdate:()=>null,
   processTelegramBusinessConversation:async()=>({handled:false}),
   processTelegramBusinessSecretary:async()=>({handled:false}),
   gateTelegramBusinessSecretaryOptOut:async()=>({blocked:false}),
   // Mock the new, owner-scoped lead persistence boundary without real DB writes.
   captureTelegramBusinessLead:async()=>{calls.businessCapture++;if(leadFailure)throw new Error('synthetic role 42501');return {created:false}},
   captureTelegramBotLead:async()=>{calls.botCapture++;if(leadFailure)throw new Error('synthetic role 42501');return {created:false}},
   captureTelegramBusinessInbox:async()=>({matched:true,recorded:true,humanActive:businessHuman}),
   telegramBotHumanTakeover:async()=>botHuman,
   captureWhatsAppFirstContact:async()=>({handled:false,created:false,suppressed:waSuppressed}),
   whatsappHumanTakeoverActive:async()=>waHuman,
   recordWhatsAppInboundReceipt:async()=>{calls.waReceipt++;return {recorded:false}},
   archiveWhatsAppAliAcceptedReply:async()=>false,
   // WhatsApp locale marker helper belongs to the production normalizer, not this VM.
   whatsappExpressReviewLocale:()=>null,
   processTelegramCompanion:async()=>{calls.companion++;return companion==='handled'?{handled:true,to:'123456789',locale:'ru',text:'test companion welcome',markup:null}:{handled:false}},
   // Preserve the real V3 call position in the signed route, but make the
   // closed VM choose its existing tested legacy path without network/AI.
   // A rejected signature must never reach this mock or any other handler.
   processTelegramAiV3:async()=>{calls.aiV3++;return {handled:false}},
   finishTelegramAiV3:forbidden,
   shouldBootstrapTelegramNativeMenu:()=>false,
   sendTelegramCompanionMessage:async()=>{calls.companionSend++},
   ingestMessengerUpdate:async()=>{calls.ingest++},acknowledgeTelegramInlineCallback:async()=>{calls.ack++},sendTelegramDiagnosticPrompt:async()=>{calls.send++},ensureTelegramInlineWebhookUpdates:async()=>{calls.ensure++;if(syncFailure)throw new Error('synthetic provider outage')}});
 // Keep the earlier route-level stub only for its deliberate fictional test.
 // New scenarios execute the actual specialist handler with closed DB/provider boundaries.
 if(specialistReady)Object.assign(context.process.env,{HH_MY_COACH_EXPRESS_ANALYSIS_SUBMISSION_ENABLED:'true',HH_CRM_MSG_TELEGRAM_USERNAME:'holistichouse_bot',HH_CRM_MSG_WHATSAPP_NUMBER_PUBLIC:'14376066502',HH_CRM_MSG_WHATSAPP_PHONE_ID:'1234567'});
 const specialistStart=sources.hook.indexOf('export async function processExpressAnalysisSpecialistPrompt'),specialistEnd=sources.hook.indexOf('async function readExpressAnalysisDrawing',specialistStart);
 assert.ok(specialistStart>=0&&specialistEnd>specialistStart);
 vm.runInContext(sources.hook.slice(specialistStart,specialistEnd).replace('export ',''),context,{timeout:1000});
 const realSpecialist=context.processExpressAnalysisSpecialistPrompt;
 context.processExpressAnalysisSpecialistPrompt=async(channel,event,config)=>{calls.specialist++;if(specialist==='handled'&&event.rawText==='fictional specialist request')return {handled:true,reply:'Fictional specialist reply',to:event.userId,locale:'en'};return realSpecialist(channel,event,config)};
 if(diagnostic==='off'){
  const begin=sources.hook.indexOf('export async function processTelegramDiagnostic'),end=sources.hook.indexOf('  if(!/^',begin);
  vm.runInContext(sources.hook.slice(begin,end).replace('export ','')+"throw new Error('UNEXPECTED_DIAGNOSTIC_BODY');}",context,{timeout:1000});
 }else context.processTelegramDiagnostic=async()=>{calls.intake++;if(diagnostic==='throw')throw new Error('FICTIONAL_DIAGNOSTIC_FAILURE');return {handled:true,reply:'fictional',to:'123456789',keyboard:[]}};
 vm.runInContext(source.replace(/^import .*\n/gm,'').replace(/^export /gm,''),context,{timeout:1000});
 const response=await context.POST({headers:{get:()=>null},arrayBuffer:async()=>Buffer.from(JSON.stringify(payload))},{params:{provider}});
 return {response,calls};
}
test('all 29 allowlisted callbacks carry a truthy callbackId and cannot hit generic ingest',async()=>{
 const actions=[...['en','ru','es'].flatMap(l=>['yes','notNow','business','wellbeing','relationships','other','skipPhoto','skipDrawing'].map(a=>'hhv2:'+l+':'+a)),...['agree','stop','situation','energy','skip'].map(a=>'hhv1:'+a)];
 assert.equal(actions.length,29); const norm=normalizer();
 for(const action of actions){const payload=callback(action),events=norm.normalizeMessengerUpdates('telegram',payload);assert.equal(events.length,1);assert.equal(events[0].type,'incoming');assert.ok(events[0].callbackId);const original=await routeRun({source:baseline,payload}),fixed=await routeRun({payload});assert.equal(original.calls.ingest,1);assert.equal(fixed.calls.ingest,0);assert.equal(fixed.response.status,200);assert.equal(fixed.calls.ack+fixed.calls.send+fixed.calls.ensure,0)}
});
test('all rejected provenance fixtures normalize to zero, not ordinary text',()=>{
 const changes=[p=>p.callback_query.id='',p=>p.callback_query.id='abc',p=>p.callback_query.id='a'.repeat(129),p=>p.callback_query.message.chat.type='group',p=>p.callback_query.from.is_bot=true,p=>p.callback_query.message.from.is_bot=false,p=>p.callback_query.from.id=987654321,p=>p.callback_query.message.message_id=0,p=>p.update_id=1.1];
 const norm=normalizer();for(const change of changes){const p=callback();change(p);assert.equal(norm.normalizeMessengerUpdates('telegram',p).length,0)}
});
test('unknown callback remains ack-only',async()=>{const r=await routeRun({payload:callback('fictional_unknown')});assert.equal(r.calls.ack,1);assert.equal(r.calls.ingest+r.calls.send+r.calls.ensure,0)});
test('normalized ordinary text has no callback marker and retains ingest',async()=>{const p={update_id:13,message:{message_id:78,date:1,chat:{id:123456789,type:'private'},from:{first_name:'Fictional',is_bot:false},text:'fictional hello'}};assert.equal(normalizer().normalizeMessengerUpdates('telegram',p)[0].callbackId,undefined);const r=await routeRun({payload:p});assert.equal(r.calls.ingest,1);assert.equal(r.calls.ensure,1)});
test('diagnostic exceptions remain 503, not success or generic ingestion',async()=>{const r=await routeRun({diagnostic:'throw'});assert.equal(r.response.status,503);assert.equal(r.calls.intake,1);assert.equal(r.calls.ingest+r.calls.ack+r.calls.send+r.calls.ensure,0)});
test('handled callback preserves ack and prompt',async()=>{const r=await routeRun({diagnostic:'handled'});assert.equal(r.response.status,200);assert.equal(r.calls.intake,1);assert.equal(r.calls.ack,1);assert.equal(r.calls.send,1);assert.equal(r.calls.ingest+r.calls.ensure,0)});
test('signed Telegram V3 has its own safe non-consuming fallback before legacy CRM',async()=>{
 const payload={update_id:13,message:{message_id:78,date:1,
   chat:{id:123456789,type:'private'},
   from:{first_name:'Fictional',is_bot:false},text:'fictional hello'}};
 const result=await routeRun({payload});
 assert.equal(result.response.status,200);
 assert.equal(result.calls.aiV3,1,'signed V3 is evaluated once before the existing CRM path');
 assert.equal(result.calls.ingest,1,'a non-V3 ordinary message keeps original ingestion');
});
test('rejected signature bypasses all route side effects',async()=>{const r=await routeRun({authorized:false});assert.equal(r.response.status,401);assert.equal(Object.values(r.calls).reduce((a,b)=>a+b),0)});
test('WhatsApp text never bypasses consented intake or Telegram callback guard',async()=>{
 const r=await routeRun({provider:'whatsapp',payload:{entry:[{changes:[{value:{
 metadata:{phone_number_id:'1234567'},messages:[{type:'text',
 text:{body:'fictional hello'},from:'123456789',id:'fixture_wa',timestamp:String(Math.floor(Date.now()/1000))}]
 }}]}]}})
 assert.equal(r.response.status,200)
 assert.equal(r.calls.ingest,0)
 assert.equal(r.calls.waProof,1)
 assert.equal(r.calls.waIntake,1)
 assert.equal(r.calls.waSend,0)
 assert.equal(r.calls.intake+r.calls.ensure+r.calls.ack+r.calls.send,0)
});

test('signed companion home callback is handled by its own route without CRM lead or diagnostic',async()=>{
 const payload=callback('hhhome:ru:home');
 const events=normalizer().normalizeMessengerUpdates('telegram',payload);
 assert.equal(events.length,1);
 assert.equal(events[0].inlineAction,'home:home');
 assert.ok(events[0].callbackId);
 const result=await routeRun({payload,companion:'handled'});
 assert.equal(result.response.status,200);
 assert.equal(result.calls.companion,1);
 assert.equal(result.calls.companionSend,1);
 assert.equal(result.calls.ack,1);
 assert.equal(result.calls.ingest,0);
 assert.equal(result.calls.intake,0);
});

test('first private Telegram text invokes deduped lead capture; callbacks never do',async()=>{
  const payload={update_id:19,message:{message_id:9,date:1,
    chat:{id:123456789,type:'private'},
    from:{first_name:'Fictional',is_bot:false},text:'I want help'}};
  const inbound=await routeRun({payload});
  assert.equal(inbound.response.status,200);
  assert.equal(inbound.calls.botCapture,1);
  assert.equal(inbound.calls.ingest,1);
  const clicked=await routeRun({payload:callback('hhv2:ru:yes')});
  assert.equal(clicked.response.status,200);
  assert.equal(clicked.calls.botCapture,0);
});

test('signed /start retries on CRM failure; optional inline sync never blocks a durable reply',async()=>{
 const payload={update_id:114,message:{message_id:11,date:1,chat:{id:123456789,type:'private'},
   from:{first_name:'Fictional',is_bot:false},text:'/start'}};
 for(const flags of [{leadFailure:true},{syncFailure:true},{leadFailure:true,syncFailure:true}]){
  const result=await routeRun({payload,diagnostic:'handled',...flags});
  // A failed first-contact commit must be retried by Telegram, not acknowledged.
  assert.equal(result.response.status,flags.leadFailure?503:200);
  assert.equal(result.calls.botCapture,1);
  // Even a temporarily unavailable CRM first-contact receipt may not
  // silence the protected dialogue. Telegram 503 retries ONLY the missing
  // receipt; session-level update idempotency owns duplicate prompt safety.
  assert.equal(result.calls.aiV3,1);
  assert.equal(result.calls.intake,1);
  assert.equal(result.calls.send,1);
  assert.equal(result.calls.ensure,1);
  assert.equal(result.calls.ingest,0);
 }
});
test('signed Companion welcome remains replyable when first-contact CRM is unavailable',async()=>{
 const payload={update_id:116,message:{message_id:11,date:1,chat:{id:123456789,type:'private'},
   from:{first_name:'Fictional',is_bot:false},text:'/start'}};
 const result=await routeRun({payload,companion:'handled',leadFailure:true});
 assert.equal(result.response.status,503,'Telegram must retry the missing first-contact receipt');
 assert.equal(result.calls.botCapture,1);
 assert.equal(result.calls.companionSend,1,'visitor still receives the welcome');
 assert.equal(result.calls.aiV3,0);
 assert.equal(result.calls.ingest,0);
});

test('signed Business message survives optional lead-capture denial without a fake CRM receipt',async()=>{
 const payload={update_id:115,business_message:{business_connection_id:'test-connection',
    message_id:12,date:1,chat:{id:123456789,type:'private'},
    from:{id:123456789,is_bot:false},text:'Hello, service enquiry'}};
 const result=await routeRun({payload,leadFailure:true});
 assert.equal(result.response.status,200);
 assert.equal(result.calls.businessCapture,1);
 assert.equal(result.calls.botCapture,0);
 assert.equal(result.calls.ingest,0);
});

test('accepted owner CRM reply pauses all automated Telegram Business followups',async()=>{
 const payload={update_id:201,business_message:{business_connection_id:'synthetic-connection',
   message_id:21,date:1,chat:{id:123456789,type:'private'},
   from:{id:123456789,is_bot:false},text:'A question for a person'}};
 const result=await routeRun({payload,businessHuman:true});
 assert.equal(result.response.status,200);
 assert.equal(result.calls.businessCapture,1);
 assert.equal(result.calls.botCapture,0);
 assert.equal(result.calls.aiV3+result.calls.companion+result.calls.ingest,0);
});
test('accepted owner reply keeps later Telegram bot texts in CRM without invoking AI',async()=>{
 const payload={update_id:202,message:{message_id:22,date:1,
   chat:{id:123456789,type:'private'},
   from:{first_name:'Fictional',is_bot:false},text:'For the human adviser'}};
 const result=await routeRun({payload,botHuman:true});
 assert.equal(result.response.status,200);
 assert.equal(result.calls.botCapture,1);
 assert.equal(result.calls.ingest,1);
 assert.equal(result.calls.aiV3+result.calls.companion+result.calls.intake,0);
});


test('signed specialist prompt is handled once before generic bot intake, without bypassing human takeover',async()=>{
 const payload={update_id:203,message:{message_id:23,date:1,chat:{id:123456789,type:'private'},from:{first_name:'Fictional',is_bot:false},text:'fictional specialist request'}};
 const accepted=await routeRun({payload,specialist:'handled'});
 assert.equal(accepted.response.status,200);
 assert.equal(accepted.calls.specialist,1);
 assert.equal(accepted.calls.send,1);
 assert.equal(accepted.calls.ingest+accepted.calls.aiV3+accepted.calls.companion+accepted.calls.intake,0);
 const paused=await routeRun({payload,specialist:'handled',botHuman:true});
 assert.equal(paused.response.status,200);
 assert.equal(paused.calls.specialist+paused.calls.send,0);
 assert.equal(paused.calls.ingest,1);
 const rejected=await routeRun({payload,specialist:'handled',authorized:false});
 assert.equal(rejected.response.status,401);
 assert.equal(Object.values(rejected.calls).reduce((a,b)=>a+b),0);
});

test('signed specialist continuation is exact-peer only and cannot fall through to unrelated diagnostic',async()=>{
 const rawText='HH_SPECIALIST HH-A1B2C3D4E5F6',now=Math.floor(Date.now()/1000);
 const tg={update_id:301,message:{message_id:31,date:now,chat:{id:123456789,type:'private'},from:{id:123456789,is_bot:false,first_name:'Fixture'},text:rawText}};
 const wa={entry:[{changes:[{value:{metadata:{phone_number_id:'1234567'},messages:[{type:'text',text:{body:rawText},from:'14371234567',id:'wamid.abcdefgh',timestamp:String(now)}]}}]}]};
 for(const [provider,payload] of [['telegram',tg],['whatsapp',wa]]){
  const args={provider,payload,specialistReady:true,specialistTarget:true};
  const ready=await routeRun(args);
  assert.equal(ready.response.status,200);assert.equal(ready.calls.specialistResolve,1);assert.equal(ready.calls.specialistRate,3);
  assert.equal(ready.calls.aiV3+ready.calls.companion+ready.calls.intake+ready.calls.waIntake,0);
  assert.equal(ready.calls.send+ready.calls.waSend,1);
  if(provider==='whatsapp')assert.equal(ready.calls.waReceipt,1);
  for(const flags of [{specialistTarget:false},{specialistReady:false},{specialistReplay:true},{authorized:false},provider==='telegram'?{botHuman:true}:{waHuman:true}]){
   const denied=await routeRun({...args,...flags});assert.equal(denied.calls.send+denied.calls.waSend,0);
   assert.equal(denied.calls.aiV3+denied.calls.companion+denied.calls.intake+denied.calls.waIntake,0);
  }
 }
 const stale=await routeRun({payload:{...tg,message:{...tg.message,date:now-700}},specialistReady:true,specialistTarget:true});
 assert.equal(stale.calls.specialistResolve+stale.calls.send,0);
 const forwarded=await routeRun({payload:{...tg,message:{...tg.message,forward_origin:{type:'user'}}},specialistReady:true,specialistTarget:true});
 assert.equal(forwarded.calls.specialistResolve+forwarded.calls.send,0);
 const suppressed=await routeRun({provider:'whatsapp',payload:wa,specialistReady:true,specialistTarget:true,waSuppressed:true});
 assert.equal(suppressed.calls.specialistResolve+suppressed.calls.waSend,0);
});
