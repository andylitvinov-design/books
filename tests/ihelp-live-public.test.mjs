import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {ihelpLiveIntent,ihelpLivePrompt,verifiedIHelpLiveReply,IHELP_LIVE_MODEL} from '../lib/ihelp/live-public-intent.mjs';
import {ihelpLiveConfig,requestIHelpLiveReply} from '../lib/ihelp/live-public-reply.mjs';
const env={HH_WAVE_GEMINI_PUBLIC_ENABLED:'true',HH_WAVE_GEMINI_FREE_BILLING_DISABLED_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_ENABLED:'true',HH_MY_COACH_GEMINI_FREE_TIER_CONFIRMED:'true',HH_MY_COACH_GEMINI_FREE_DATA_APPROVED:'true',HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'true',HH_GEMINI_FREE_API_KEY:'AIza'+'X'.repeat(35)};
const cases=[
 ['ru','Помоги найти материалы или практики для осознания тела','ihelp_body'],
 ['ru','Помоги подобрать мягкую практику для поддержания энергии','ihelp_energy'],
 ['ru','Помоги найти практику или материал по теме отношений.','ihelp_relationships'],
 ['ru','Помоги найти материалы по вопросу работы и карьеры','ihelp_work'],
 ['ru','Помоги разобраться в смысле и личном направлении','ihelp_meaning'],
 ['en','Help me explore a relationship-related practice or resource.','ihelp_relationships'],
 ['es','Ayúdame a explorar un recurso relacionado con las relaciones.','ihelp_relationships'],
 ['en','What is coaching?','coaching'],['es','¿Qué es el coaching?','coaching'],
];
test('iHelp topic chips and shared public queries in three languages',()=>{
 for(const [locale,message,topic] of cases){
  const r=ihelpLiveIntent(message,locale,[]);
  assert.deepEqual(r,{topic,kind:'definition'});assert.ok(ihelpLivePrompt({...r,locale}));
  assert.equal(ihelpLiveIntent(message+' PRIVATE_SENTINEL',locale,[]),null);
 }
});
test('finite follow-ups without private context or unreviewed prompts',()=>{
 const h=[{role:'user',text:cases[2][1]},{role:'assistant',text:'PRIVATE_ASSISTANT_SENTINEL'}];
 assert.deepEqual(ihelpLiveIntent('Близость','ru',h),{topic:'ihelp_closeness',kind:'definition'});
 assert.deepEqual(ihelpLiveIntent('Приведи пример','ru',h),{topic:'ihelp_relationships',kind:'example'});
 assert.equal(ihelpLiveIntent('Близость','ru',[]),null);
 assert.equal(ihelpLiveIntent('Приведи пример','ru',[...h,{role:'user',text:'PRIVATE_SENTINEL'}]),null);
 assert.equal(ihelpLivePrompt({locale:'ru',topic:'ihelp_relationships',kind:'definition',message:'private'}),null);
 assert.equal(ihelpLivePrompt({locale:'ru',topic:'__proto__',kind:'definition'}),null);
});
test('existing Free-only, billing, account and region gates',()=>{
 assert.equal(ihelpLiveConfig({env,eligible:true,country:'CA'}).model,IHELP_LIVE_MODEL);
 for(const extra of [{eligible:false},{country:'ES'},{country:null},{env:{...env,HH_MY_COACH_GEMINI_LIVE_FREE_ENABLED:'false'}},{env:{...env,HH_WAVE_GEMINI_FREE_BILLING_DISABLED_CONFIRMED:'false'}},{env:{...env,HH_GEMINI_API_KEY_Paid:env.HH_GEMINI_FREE_API_KEY}}])
  assert.equal(ihelpLiveConfig({env,eligible:true,country:'CA',...extra}),null);
});
function transport({frames,sent,closed}){
 return ()=>{
  const socket=new EventEmitter();queueMicrotask(()=>socket.emit('open'));
  return {socket,send(packet){sent.push(packet);if(packet.setup)queueMicrotask(()=>socket.emit('message',JSON.stringify({setupComplete:{}})));else queueMicrotask(()=>{for(const frame of frames)socket.emit('message',JSON.stringify(frame));});},close(){closed.count++;}};
 };
}
const audio={serverContent:{modelTurn:{parts:[{inlineData:{data:'AAAAAAAA',mimeType:'audio/pcm;rate=24000'}}]}}};
const output={serverContent:{outputTranscription:{text:'Эмоциональная близость развивается через внимательное слушание.'},turnComplete:true}};
test('real protocol setup and completed native audio transcription with honest attribution',async()=>{
 const sent=[],closed={count:0};
 const result=await requestIHelpLiveReply({input:{locale:'ru',topic:'ihelp_relationships',kind:'definition'},env,eligible:true,country:'CA',open:transport({frames:[audio,output],sent,closed})});
 assert.equal(result.modelUsed,true);assert.equal(result.source,'gemini-live-public');
 assert.equal(sent.length,2);assert.equal(sent[0].setup.model,'models/'+IHELP_LIVE_MODEL);
 assert.deepEqual(sent[0].setup.generationConfig.responseModalities,['AUDIO']);assert.ok(sent[1].clientContent.turnComplete);
 assert.doesNotMatch(JSON.stringify(sent),/Помоги найти|PRIVATE_SENTINEL|apiKey|accountId/);
 assert.equal(closed.count,1);
 assert.equal(verifiedIHelpLiveReply(result),output.serverContent.outputTranscription.text);
 assert.equal(verifiedIHelpLiveReply({...result,modelUsed:false}),null);
});
test('no audio, unsafe output, interruption and missing consent fail closed',async()=>{
 for(const frames of [[output],[audio,{serverContent:{outputTranscription:{text:'Visit https://example.com'},turnComplete:true}}],[audio,{serverContent:{interrupted:true}}]]){
  const sent=[],closed={count:0};
  await assert.rejects(requestIHelpLiveReply({input:{locale:'ru',topic:'ihelp_relationships',kind:'definition'},env,eligible:true,country:'CA',open:transport({frames,sent,closed})}));assert.equal(closed.count,1);
 }
 let opened=0;
 await assert.rejects(requestIHelpLiveReply({input:{locale:'ru',topic:'ihelp_relationships',kind:'definition'},env,eligible:false,country:'CA',open:()=>{opened++}}));
 assert.equal(opened,0);
});
test('same iHelp chat before guest fallback; server authentication, no-store and quotas before provider',()=>{
 const chat=readFileSync(new URL('../components/holistic-agent-chat.tsx',import.meta.url),'utf8');
 const route=readFileSync(new URL('../app/api/holistic-agent/ihelp-live/route.js',import.meta.url),'utf8');
 assert.ok(chat.indexOf('const liveIntent=pageHelp')<chat.indexOf('if((compact||waveLane)&&!authenticated'));
 assert.match(chat,/body:JSON\.stringify\(\{locale:turnLocale,topic:liveIntent\.topic,kind:liveIntent\.kind\}\)/);
 assert.match(chat,/data-hh-ihelp-live-provider/);assert.match(chat,/Локальный ответ — не Gemini Live/);
 assert.ok(route.indexOf('await auth.verified()')<route.indexOf('await requestIHelpLiveReply('));
 assert.ok(route.indexOf('await consumeRateBatch')<route.indexOf('await requestIHelpLiveReply('));
 assert.match(route,/headers:PRIVATE_HEADERS/);
});

test('historical iHelp relationship aliases use the sole approved public topic and bounded followups',()=>{
 const groups=[
  ['ru',['Что такое здоровые отношения'],[['Приведи пример','example'],['Можно пример','example'],['Объясни проще','simple'],['Простыми словами','simple'],['Расскажи подробнее','detail'],['Объясни подробнее','detail'],['Подробнее','detail']]],
  ['en',['Help me find a practice or material about relationships','What are healthy relationships'],[['Give an example','example'],['Can you give an example','example'],['Explain more simply','simple'],['In simple words','simple'],['Tell me more','detail'],['Explain further','detail'],['More detail','detail']]],
  ['es',['Ayúdame a encontrar una práctica o material sobre relaciones','Qué son las relaciones saludables'],[['Dame un ejemplo','example'],['Puedes dar un ejemplo','example'],['Explica de forma sencilla','simple'],['En palabras simples','simple'],['Cuéntame más','detail'],['Explica con más detalle','detail'],['Más detalles','detail']]],
 ];
 for(const [locale,phrases,followups] of groups)for(const phrase of phrases){
  const expected={topic:'ihelp_relationships',kind:'definition'},history=[{role:'user',text:phrase},{role:'assistant',text:'PRIVATE_ASSISTANT_SENTINEL'}];
  assert.deepEqual(ihelpLiveIntent(phrase+'?',locale,[]),expected);
  assert.ok(ihelpLivePrompt({...expected,locale}));
  assert.equal(ihelpLiveIntent(phrase+' PRIVATE_SENTINEL',locale,[]),null);
  for(const [q,kind] of followups){
   const result=ihelpLiveIntent(q,locale,history);
   assert.deepEqual(result,{topic:'ihelp_relationships',kind});
   const prompt=ihelpLivePrompt({...result,locale});assert.ok(prompt);assert.doesNotMatch(JSON.stringify(prompt),/PRIVATE_ASSISTANT_SENTINEL/);
   assert.equal(ihelpLiveIntent(q,locale,[...history,{role:'user',text:'PRIVATE_SENTINEL',localOnly:true}]),null);
  }
 }
});
