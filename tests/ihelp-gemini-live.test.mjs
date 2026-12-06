import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {ihelpLiveIntent,ihelpLivePrompt} from '../lib/holistic-support/ihelp-gemini-live-intent.mjs';
import {ihelpLiveReply} from '../lib/holistic-support/ihelp-gemini-live.mjs';
test('public screenshot intent sends finite keys, not conversation text',()=>{
 const input=ihelpLiveIntent('Помоги найти практику или материал по теме отношений.','ru');
 assert.deepEqual(input,{locale:'ru',topic:'relationships',kind:'definition'});
 assert.ok(ihelpLivePrompt(input));
 assert.equal(ihelpLiveIntent('Помоги найти практику или материал по теме отношений. Меня зовут Анна.','ru'),null);
 assert.equal(ihelpLivePrompt({...input,message:'private'}),null);
 assert.equal(ihelpLivePrompt({...input,topic:'__proto__'}),null);
 assert.equal(ihelpLiveIntent('Расскажи подробнее','ru',[{role:'user',text:'личная информация'}]),null);
 assert.equal(ihelpLiveIntent('Расскажи подробнее','ru',[{role:'user',text:'Что такое коучинг?'}]).kind,'detail');
});
test('Live provenance requires actual completed audio and its transcript; sends only fixed facts',async()=>{
 const config={provider:'gemini_live_free',model:'gemini-3.1-flash-live-preview',apiKey:'test'};
 const input=ihelpLiveIntent('Что такое коучинг?','ru');
 for(const audio of [true,false]){
  const socket=new EventEmitter(),sent=[];let closed=false;
  const result=ihelpLiveReply({input,config,open:()=>({socket,send:x=>sent.push(x),close:()=>{closed=true}})});
  socket.emit('open');socket.emit('message',JSON.stringify({setupComplete:{}}));
  assert.equal(sent[0].setup.generationConfig.responseModalities[0],'AUDIO');
  assert.match(JSON.stringify(sent[1]),/structured, nonclinical conversation/);
  assert.doesNotMatch(JSON.stringify(sent),/Что такое коучинг/);
  socket.emit('message',JSON.stringify({serverContent:{modelTurn:{parts:audio?[{inlineData:{mimeType:'audio/pcm;rate=24000',data:'AAAA'}}]:[]},outputTranscription:{text:'Коучинг помогает прояснять цели и выбирать действия.'},turnComplete:true}}));
  const answer=await result;
  assert.equal(answer?.source??null,audio?'gemini-live-public':null);
  assert.equal(closed,true);
 }
});
test('aborted or incomplete sessions never assert model success',async()=>{
 const input=ihelpLiveIntent('What is coaching?','en');
 const controller=new AbortController(),socket=new EventEmitter();
 const result=ihelpLiveReply({input,config:{provider:'gemini_live_free',model:'gemini-3.1-flash-live-preview',apiKey:'test'},signal:controller.signal,open:()=>({socket,send:()=>{},close:()=>{}})});
 controller.abort();
 assert.equal(await result,null);
});
