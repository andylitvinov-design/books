import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../lib/app/daybook-daily-dispatch.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'');
const env={VERCEL_ENV:'production',HH_DAYBOOK_DAILY_SEND_APPROVED:'true'};
function harness({claimResult=true,ready=true,sendResult={accepted:true,providerMessageId:'fixture-ack'},claimError=false,sendError=false}={}){
 let sent=0,claims=0,reads=0,finishes=[];
 const dispatch=vm.runInNewContext(source+'\n;dispatchDaybookDaily',{
  transaction:async(_config,_actor,callback)=>callback({query:async(sql,args)=>{
   if(sql.includes('due_candidates')){reads++;return {rows:[{account_id:'synthetic-owner',local_day:'2026-12-29'}]};}
   if(sql.includes('daily_claim')){claims++;if(claimError)throw Error('ambiguous claim receipt');return {rows:[{claimed:claimResult}]};}
   if(sql.includes('daily_ready_v2'))return {rows:ready?[{chat_ciphertext:'fixture-chat',title_ciphertext:'fixture-title',goal_id:'fixture-goal',locale:'en',focus_axis:'anchor',phrase_index:3}]:[]};
   if(sql.includes('daily_finish')){finishes.push(args[2]);return {rows:[]};}
   throw Error('unexpected synthetic query');
  }}),
  telegramClientSendReady:()=>true, openSealed:value=>value==='fixture-chat'?{chatId:'12345'}:'Synthetic goal',
  daybookMessage:()=>({message:'Synthetic message',button:'Open goal'}),
  sendDaybookDailyTelegramMessage:async()=>{sent++;if(sendError)throw Error('unknown provider receipt');return sendResult;},URL,encodeURIComponent,Date,process:{env:{}}
 });
 return {dispatch,counts:()=>({sent,claims,reads,finishes})};
}
test('ambiguous claim receipt is never reported as a confirmed claim or transport',async()=>{
 const h=harness({claimError:true});const result=await h.dispatch({},env);
 assert.equal(result.claimed,0);assert.equal(result.claimUnknown,1);assert.equal(result.accepted,0);assert.equal(result.unknown,0);assert.equal(h.counts().sent,0);assert.equal(h.counts().claims,1);
});
test('confirmed claim gates transport; unknown provider stays distinct and is never replayed',async()=>{
 const h=harness({sendError:true});const r=await h.dispatch({},env);assert.equal(r.claimed,1);assert.equal(r.claimUnknown,0);assert.equal(r.unknown,1);assert.equal(h.counts().sent,1);assert.deepEqual(h.counts().finishes,['unknown']);
});
test('known refusal, denial and approval off issue no transport',async()=>{
 const a=harness({claimResult:false});let r=await a.dispatch({},env);assert.equal(r.claimed,0);assert.equal(r.claimUnknown,0);assert.equal(a.counts().sent,0);
 const b=harness({ready:false});r=await b.dispatch({},env);assert.equal(r.claimed,1);assert.equal(r.suppressed,1);assert.equal(b.counts().sent,0);
 const c=harness();r=await c.dispatch({},{...env,HH_DAYBOOK_DAILY_SEND_APPROVED:'false'});assert.equal(r.enabled,false);assert.equal(c.counts().reads,0);
});
test('successful provider acknowledgment requires known durable claim',async()=>{
 const h=harness();const r=await h.dispatch({},env);assert.equal(r.claimed,1);assert.equal(r.claimUnknown,0);assert.equal(r.accepted,1);assert.equal(h.counts().sent,1);assert.deepEqual(h.counts().finishes,['accepted']);
});
