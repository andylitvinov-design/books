import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseOwnerRouterUpdate,ownerRouterButtons,ownerRouterReceipt,ownerRouterTask,OWNER_TASK_PROMPT}
 from '../lib/practitioners/owner-telegram-router.mjs'
import {sanitizeTask} from '../lib/command-center/contracts.mjs'

const NOW=1794078000000
const owner={id:123456789,username:'AndyTherapist',is_bot:false}
const msg={update_id:501,message:{message_id:77,date:NOW/1000,
 chat:{type:'private',id:owner.id},from:owner,
 text:'Исправь ошибку записи и проверь CI перед публикацией на сайте'}}
const parse=x=>parseOwnerRouterUpdate(x,NOW)
const id='a1191900-11aa-4afa-8afa-111111111111'
test('plain text is accepted as a draft with exactly three destination choices',()=>{
 const intake=parse(msg)
 assert.equal(intake.kind,'text')
 assert.equal(intake.action,'intake')
 const receipt=ownerRouterReceipt(intake.kind,id,{dotsReady:true})
 assert.match(receipt.text,/Спасибо, сообщение принято\. Кому отправить\?/)
 const buttons=receipt.reply_markup.inline_keyboard.flat()
 assert.equal(buttons.length,3)
 assert.deepEqual(buttons.map(x=>x.text),['🧠 Совет ИИ','🛠 Agent Commander','🤖 Dots — в очередь'])
 assert.deepEqual(buttons.map(x=>x.callback_data),['hh-route:c:'+id,'hh-route:a:'+id,'hh-route:d:'+id])
 assert.ok(buttons.every(x=>x.callback_data.length<=64))
})
test('Telegram native voice captures metadata, defers STT until explicit selection',()=>{
 const event=parse({...msg,update_id:502,message:{...msg.message,text:undefined,
  voice:{file_id:'AwACAgIAAxkBAAAB0123456789VOICE0123456789',file_size:25000,duration:23}}})
 assert.equal(event.kind,'voice')
 assert.equal(event.payload.note.mime,'audio/ogg')
 assert.equal(event.payload.note.locale,'ru')
 const notice=ownerRouterReceipt('voice',id,{dotsReady:true})
 assert.match(notice.text,/Google Gemini Free Tier/)
 assert.equal(notice.reply_markup.inline_keyboard.flat().length,3)
})
test('callback requires verified owner private chat, authentic bot and exact draft UUID',()=>{
 const update={update_id:503,callback_query:{
  id:'cb-001',data:'hh-route:a:'+id,from:owner,
  message:{chat:msg.message.chat,from:{username:'Andydotbot',is_bot:true},message_id:51,date:NOW/1000}}}
 assert.equal(parse(update).target,'commander')
 assert.equal(parse({...update,callback_query:{...update.callback_query,data:'hh-route:c:'+id}}).target,'council')
 assert.equal(parse({...update,callback_query:{...update.callback_query,data:'hh-route:d:'+id}}).target,'dots')
 assert.equal(parse({...update,callback_query:{...update.callback_query,data:'hh-route:a:wrong'}}),null)
 assert.equal(parse({...update,callback_query:{...update.callback_query,message:{
  ...update.callback_query.message,from:{username:'EvilBot',is_bot:true}}}}),null)
 assert.equal(parse({...update,callback_query:{...update.callback_query,from:{...owner,id:1}}}),null)
})
test('existing Council, audio, video, /start and ForceReply never enter new routing',()=>{
 for(const cmd of ['/all мой вопрос','/ai','/audio','/combine','/start video','/done','/status']){
  assert.equal(parse({...msg,message:{...msg.message,text:cmd}}),null,cmd)
 }
 assert.equal(parse({...msg,message:{...msg.message,reply_to_message:{
  from:{is_bot:true,username:'Andydotbot'},text:'AI Console · Спросить всех'}}}),null)
 assert.equal(parse({...msg,message:{...msg.message,text:'/compose'}}).action,'help')
 assert.equal(parse({...msg,message:{...msg.message,text:'/dots_status'}}).action,'dots_status')
 assert.equal(parse({...msg,message:{...msg.message,text:'/task Новая задача в Commander'}}).action,'intake')
})
test('owner identity, short, long and sensitive content fail closed',()=>{
 assert.equal(parse({...msg,message:{...msg.message,date:100}}),null)
 assert.equal(parse({...msg,message:{...msg.message,from:{...owner,id:9}}}),null)
 assert.equal(parse({...msg,message:{...msg.message,chat:{id:owner.id,type:'group'}}}),null)
 assert.equal(parse({...msg,message:{...msg.message,text:'X'}}).action,'too_short')
 assert.equal(parse({...msg,message:{...msg.message,text:'X'.repeat(2001)}}).action,'too_long')
 assert.equal(parse({...msg,message:{...msg.message,text:'Контакт test@example.com'}}).action,'sensitive')
})
test('Commander task retains long text without enabling source-writing workers',()=>{
 const text='Исправь ошибку кнопки и проверь публикацию. '+'Проверить CI и выполнение в браузере. '.repeat(25)
 const draft=ownerRouterTask(text)
 assert.ok(draft)
 assert.equal(draft.kind,'code_change')
 assert.equal(draft.description,text.trim())
 assert.equal(draft.autoAllowed,false)
 assert.equal(draft.sourceRef,null)
 assert.ok(sanitizeTask(draft))
 assert.equal(ownerRouterTask('Подготовь концепцию бизнес-проекта').kind,'product_spec')
 assert.equal(ownerRouterTask('abc'),null)
})
test('signed webhook checks router after video but before legacy audio inbox',()=>{
 const src=readFileSync(new URL('../app/api/app/notification-channels/telegram/webhook/route.js',import.meta.url),'utf8')
 assert.match(src,/verifyClientTelegramSecret/)
 assert.ok(src.indexOf('receiveOwnerTelegramVideoWebhook(config,update')<
  src.indexOf('const ownerRoute=parseOwnerRouterUpdate(update)'))
 assert.ok(src.indexOf('const ownerRoute=parseOwnerRouterUpdate(update)')<
  src.indexOf('const audio=await receiveOwnerTelegramAudioWebhook(config,update)'))
 assert.match(src,/after\(async\(\)=>/)
 assert.match(src,/if\(ownerRoute\?\.target==='dots'\)\{[\s\S]*?await receiveOwnerTelegramRouterWebhook[\s\S]*?status:routed.retry\?503:200/)
})
test('server encrypts one-time private drafts, writes real tasks only after owner callback',()=>{
 const src=readFileSync(new URL('../lib/practitioners/owner-telegram-router-service.js',import.meta.url),'utf8')
 const sql=readFileSync(new URL('../supabase/migrations/20261107210000_hh_owner_telegram_router_to_commander_v1.sql',import.meta.url),'utf8')
 assert.match(src,/ownerBotCredentials\(effective\)/)
 assert.match(src,/event.chatId!==credentials.chat\|\|event.userId!==credentials.chat/)
 assert.match(src,/seal\(event.payload/)
 assert.match(src,/openSealed\(row.payload_ciphertext/)
 assert.match(src,/on conflict\(source_update_id\) do nothing/)
 assert.match(src,/row.status!=='pending'/)
 assert.match(src,/await createTask\(db,safe,event.draftId\)/)
 assert.match(src,/await runOwnerCouncilFive\(text,aiEnv,fetcher\)/)
 assert.match(src,/transcribeSubscriberVoice\(note/)
 assert.match(src,/payload_ciphertext=null/)
 assert.match(sql,/FORCE ROW LEVEL SECURITY/)
 assert.match(sql,/current_setting\('hh\.owner_router',true\)='1'/)
 assert.match(sql,/REVOKE ALL[\s\S]*PUBLIC,anon,authenticated/)
 assert.match(sql,/length\(description\) BETWEEN 10 AND 2000/)
})

import {queueOwnerDotTask,readOwnerDotTasks,formatOwnerDotReceipt,formatOwnerDotStatus}
 from '../lib/practitioners/owner-telegram-dots-store.mjs'
const dotOwner='aa190000-11aa-4afa-8afa-111111111111'
const dotTask='bb190000-11aa-4afa-8afa-111111111111'
const nonce='cc190000-11aa-4afa-8afa-111111111111'
const ref='HH-DOT-CC19000011AA4AFA8AFA111111111111'
function fakeDotDb(row, options={}){
 let creates=0,updates=0
 const params=[]
 const db={query:async(sql,args)=>{
  params.push(args)
  assert.ok(sql.includes('practitioner_id')||sql.includes('cc_'),sql)
  if(sql.startsWith('SELECT id,'))return {rows:row?[row]:[]}
  if(sql.includes("status='expired'")){row.status='expired';return {rows:[]}}
  if(sql.includes("SET status='queued'")){
   updates++
   if(options.missingWrite)return {rows:[]}
   Object.assign(row,{status:'queued',chosen_target:'dots',task_id:dotTask,dot_reference:args[4]})
   return {rows:[{dot_reference:args[4]}]}
  }
  throw Error('Unexpected SQL: '+sql)
 }}
 const deps={randomUUID:()=>nonce,createTask:async(db,values,requestId)=>{
  creates++
  assert.equal(requestId,id)
  assert.equal(values.autoAllowed,false)
  assert.equal(values.sourceRef,null)
  assert.ok(values.title.includes(ref))
  assert.ok(!JSON.stringify(values).includes('ciphertext-secret'))
  return options.failCreate?{status:'error'}:{status:'created',task:{id:dotTask}}
 }}
 return {db,deps,stats:()=>({creates,updates,params})}
}
const pending=()=>({kind:'text',status:'pending',payload_ciphertext:'ciphertext-secret',expired:false})
const queue=(fake,updateId=600)=>queueOwnerDotTask(fake.db,{draftId:id,updateId,practitionerId:dotOwner},fake.deps)
test('Dots queue creates one non-executable task, retains encrypted input, and replay returns same reference',async()=>{
 const row=pending(),fake=fakeDotDb(row)
 const first=await queue(fake)
 assert.deepEqual(first,{status:'queued',reference:ref,kind:'text',duplicate:false})
 assert.equal(row.payload_ciphertext,'ciphertext-secret')
 const replay=await queue(fake,601)
 assert.equal(replay.reference,ref)
 assert.equal(replay.duplicate,true)
 assert.equal(fake.stats().creates,1)
 assert.equal(fake.stats().updates,1)
 assert.ok(fake.stats().params.every(args=>args.includes(dotOwner)))
 assert.match(formatOwnerDotReceipt(first),/ещё не получил/)
})
test('Dots voice queues without STT, expired/missing/other routes fail closed; no execution',async()=>{
 const voice=fakeDotDb({...pending(),kind:'voice'})
 assert.match(formatOwnerDotReceipt(await queue(voice)),/без распознавания/)
 const expired=fakeDotDb({...pending(),expired:true})
 assert.equal((await queue(expired)).status,'expired')
 assert.equal(expired.stats().creates,0)
 for(const row of [null,{...pending(),status:'sent'},{...pending(),status:'processing'},{...pending(),payload_ciphertext:null}]){
  const fake=fakeDotDb(row)
  assert.notEqual((await queue(fake)).status,'queued')
  assert.equal(fake.stats().creates,0)
 }
})
test('failed Commander save or queue write rejects without successful receipt; caller transaction must roll back',async()=>{
 await assert.rejects(queue(fakeDotDb(pending(),{failCreate:true})),/DOT_TASK_NOT_SAVED/)
 await assert.rejects(queue(fakeDotDb(pending(),{missingWrite:true})),/DOT_QUEUE_NOT_SAVED/)
 const service=readFileSync(new URL('../lib/practitioners/owner-telegram-router-service.js',import.meta.url),'utf8')
 assert.match(service,/routerTx\(config,async db=>\{\s*const queued=await queueOwnerDotTask\(db,[\s\S]*?const admitted=await admitNewPrivateTelegramTask\(db,[\s\S]*?if\(!admitted\)throw Error\('DOT_PRIVATE_ADMISSION_NOT_SAVED'\)/)
 assert.ok(service.indexOf("if(event.target==='dots')")<service.indexOf('const reserved=await reserveDestination'))
 assert.match(service,/registered:result.status==='queued'/)
})
test('Dots status uses only scoped reference and existing PR evidence, never claims functional LIVE',async()=>{
 const rows=[{dot_reference:ref,task_linked:true,pr_number:123,stage:'on_live_unverified',last_checked_at:'2026-12-16T16:00:00Z'}]
 let calls=0
 const snapshot=await readOwnerDotTasks({query:async(sql,args)=>{
  calls++
  assert.deepEqual(args,[dotOwner])
  assert.ok(sql.includes("chosen_target='dots'"))
  assert.ok(!sql.includes('payload_ciphertext'))
  return {rows:calls===1?rows:[{total:1}]}
 }},dotOwner)
 const rendered=formatOwnerDotStatus(snapshot)
 assert.match(rendered,/#123/)
 assert.match(rendered,/LIVE не подтверждён/)
 assert.doesNotMatch(rendered,/ciphertext-secret/)
 assert.match(formatOwnerDotStatus({total:1,rows:[{...rows[0],last_checked_at:null}]}),/проверка ожидается/)
 assert.match(formatOwnerDotStatus({total:1,rows:[{...rows[0],pr_number:null}]}),/PR не привязан/)
})
test('migration retains original private guard and adds only constrained opaque queue columns',()=>{
 const sql=readFileSync(new URL('../supabase/migrations/20261216160000_hh_owner_telegram_dots_queue.sql',import.meta.url),'utf8')
 assert.match(sql,/UNIQUE\(dot_reference\)/)
 assert.match(sql,/payload_ciphertext IS NOT NULL/)
 assert.match(sql,/chosen_target IS NOT DISTINCT FROM 'dots'/)
 assert.doesNotMatch(sql,/CREATE TABLE|GRANT\s|DISABLE ROW LEVEL SECURITY/i)
})

test('the normal owner menu stays available when the Dots queue is disabled',()=>{
 const receipt=ownerRouterReceipt('voice',id)
 assert.equal(receipt.reply_markup.inline_keyboard.flat().length,2)
 assert.doesNotMatch(receipt.text,/Dots/)
 assert.match(receipt.text,/Google Gemini Free Tier/)
})
test('explicit queue-only mode fails closed unless migrated private schema is ready',async()=>{
 const {ownerDotQueueReady}=await import('../lib/practitioners/owner-telegram-dots-store.mjs')
 for(const env of [{},{HH_OWNER_TELEGRAM_DOTS_QUEUE_ONLY:'TRUE'}]){
  let calls=0
  assert.equal(await ownerDotQueueReady(env,async()=>{calls++;return {rows:[{ready:true}]}}),false)
  assert.equal(calls,0)
 }
 const env={HH_OWNER_TELEGRAM_DOTS_QUEUE_ONLY:'true'}
 assert.equal(await ownerDotQueueReady(env,async()=>({rows:[{ready:true}]})),true)
 assert.equal(await ownerDotQueueReady(env,async()=>({rows:[{ready:false}]})),false)
 assert.equal(await ownerDotQueueReady(env,async()=>{throw Error('DB unavailable')}),false)
})

test('only valid explicit owner /task text selects durable intake; owner and privacy gates remain',()=>{
 const input=text=>({...msg,message:{...msg.message,text}});
 assert.equal(parse(input('/task Тест приёма, не выполнять')).durableTask,true)
 assert.equal(parse(input('/task@Andydotbot Тест приёма')).durableTask,true)
 assert.equal(parse(input('/question Тест приёма')).durableTask,undefined)
 assert.equal(parse(input('Тест приёма')).durableTask,undefined)
 assert.equal(parse(input('/task user@example.com')).durableTask,undefined)
 assert.equal(parse({...input('/task Тест приёма'),message:{...input('/task Тест приёма').message,
  chat:{...msg.message.chat,type:'group'}}}),null)
});
test('explicit task commit happens before webhook acknowledgement and committed menu uncertainty never retries',()=>{
 const route=readFileSync(new URL('../app/api/app/notification-channels/telegram/webhook/route.js',import.meta.url),'utf8')
 const service=readFileSync(new URL('../lib/practitioners/owner-telegram-router-service.js',import.meta.url),'utf8')
 assert.match(route,/if\(ownerRoute\?\.durableTask===true\)\{[\s\S]*?await receiveOwnerTelegramRouterWebhook[\s\S]*?status:routed.retry\?503:200/)
 const h=service.slice(service.indexOf("if(event.action==='intake')"),service.indexOf("if(event.action!=='route')"))
 assert.match(h,/await createDraft[\s\S]*?if\(event.durableTask===true\)[\s\S]*?if\(!draft.id\)return \{handled:true,retry:true\}/)
 assert.match(h,/if\(draft.created\)\{[\s\S]*?await sendOwner[\s\S]*?return \{handled:true,receiptUnconfirmed:true\}/)
});

test('durable intake rejects uncommitted storage and does not resend an uncertain menu on replay',async()=>{
 const service=readFileSync(new URL('../lib/practitioners/owner-telegram-router-service.js',import.meta.url),'utf8')
 const functionSource=service.slice(service.indexOf('export async function receiveOwnerTelegramRouterWebhook')).replace('export async','async')
 const event={action:'intake',kind:'text',durableTask:true,chatId:String(owner.id),userId:String(owner.id)}
 const calls=[];
 let draft={created:true,id};
 let storageFail=false;
 const deps={
  parseOwnerRouterUpdate:()=>event,telegramClientBotMode:()=>'shared_practice',
  resolvedOwnerTelegramEnv:async(_,env)=>env,ownerBotCredentials:()=>({chat:event.chatId}),
  consumeRate:async()=>{},PRACTITIONER_ID:'synthetic',ownerDotQueueReady:async()=>true,
  routerTx:()=>{throw Error('Unexpected I/O')}, ownerRouterReceipt:()=>({text:'test menu'}),
  createDraft:async()=>{calls.push('store');if(storageFail)throw Error('write failed');return draft},
  sendOwner:async()=>{calls.push('send');throw Error('ambiguous')},
  console:{error:()=>{}}
 };
 const build=new Function(...Object.keys(deps),functionSource+'\nreturn receiveOwnerTelegramRouterWebhook;');
 const run=build(...Object.values(deps));
 const opt={env:{HH_OWNER_AI_TG_ENABLED:'true'}};
 storageFail=true;
 await assert.rejects(run({},msg,opt),/write failed/);
 assert.deepEqual(calls,['store']);
 storageFail=false;
 draft={created:false,id:null};
 assert.deepEqual(await run({},msg,opt),{handled:true,retry:true});
 assert.deepEqual(calls,['store','store']);
 draft={created:true,id};
 assert.deepEqual(await run({},msg,opt),{handled:true,receiptUnconfirmed:true});
 draft={created:false,id,status:'pending'};
 assert.deepEqual(await run({},msg,opt),{handled:true,duplicate:true});
 assert.deepEqual(calls,['store','store','store','send','store']);
});

test('the native task menu opens a guided reply, without automatically enqueuing',()=>{
 const open=parse({...msg,message:{...msg.message,text:'/task'}});
 assert.equal(open.action,'task_prompt');
 assert.equal(open.payload,undefined);
 const parent={message_id:76,date:NOW/1000-20,from:{is_bot:true,username:'Andydotbot'},text:OWNER_TASK_PROMPT};
 const viaMenu={...msg,message:{...msg.message,reply_to_message:parent}};
 assert.equal(parse(viaMenu).action,'intake');
 assert.equal(parse(viaMenu).durableTask,true);
 assert.equal(parse({...viaMenu,message:{...viaMenu.message,text:'ab'}}).action,'too_short');
 for(const replacement of [{date:NOW/1000-601},{message_id:78},{text:'AI Console · Спросить всех'},
    {from:{is_bot:true,username:'DifferentBot'}}]){
   assert.equal(parse({...viaMenu,message:{...viaMenu.message,reply_to_message:{...parent,...replacement}}}),null);
 }
});

test('a real start and an unconfirmed message are different private statuses',()=>{
 const one=(extra)=>formatOwnerDotStatus({total:1,rows:[{dot_reference:ref,task_linked:true,...extra}]});
 assert.match(one({started:true,dot_start_notice:'posting'}),/Взято в работу · доставка уведомления не подтверждена/);
 assert.match(one({started:true,dot_start_notice:'unknown'}),/Взято в работу · доставка уведомления не подтверждена/);
 assert.doesNotMatch(one({started:true,dot_start_notice:'sent'}),/доставка уведомления не подтверждена/);
 assert.doesNotMatch(one({private_admitted:true,started:false}),/Взято в работу/);
 assert.match(one({private_admitted:true,started:false}),/Ожидает начала работы/);
});
