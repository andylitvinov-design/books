import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerScopedTelegramCommands as menu} from '../lib/practitioners/owner-ai-telegram.mjs';
import {ownerDotsOnlyEvent as eligible,ownerRouterReceipt as receipt} from '../lib/practitioners/owner-telegram-router.mjs';
const mode='shared_practice';
const id='11111111-1111-4111-8111-111111111111';
test('private Dots menu is independent of AI and still unavailable on dedicated bot',()=>{
 for(const ai of [false,true])for(const video of [false,true]){
  const base={mode,ownerAiEnabled:ai,ownerVideoEnabled:video};
  const names=menu({...base,ownerDotsQueueEnabled:true}).map(c=>c.command);
  assert.deepEqual(names.slice(0,2),['task','dots_status']);
  assert.deepEqual(names.slice(2),menu(base).map(c=>c.command));
  assert.equal(names.includes('all'),ai);
 }
 assert.deepEqual(menu({mode:'dedicated',ownerDotsQueueEnabled:true}),[]);
});
test('Dots-only route declines Council, voice and ordinary messages; menu offers only the authorized destination',()=>{
 for(const e of [{action:'task_prompt'},{action:'dots_status'},{action:'intake',kind:'text',durableTask:true},{action:'route',target:'dots'}])assert.equal(eligible(e),true);
 for(const e of [{action:'intake',kind:'voice',durableTask:true},{action:'intake',kind:'text'},{action:'route',target:'council'},{action:'route',target:'commander'},{action:'github_confirm'}])assert.equal(eligible(e),false);
 assert.deepEqual(receipt('text',id,{dotsOnly:true,dotsReady:true}).reply_markup.inline_keyboard.flat().map(x=>x.callback_data),['hh-route:d:'+id]);
 assert.deepEqual(receipt('text',id,{dotsOnly:true}).reply_markup.inline_keyboard,[]);
});
