import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseOwnerVideoUpdate,ownerVideoJobCallback,ownerVideoControlAllowed,ownerVideoTargetKeyboard,ownerVideoStartMessage,ownerVideoConfirmationButtons,ownerVideoPreviewButtons} from '../lib/practitioners/owner-telegram-video-model.mjs';
const id='11111111-1111-4111-8111-111111111111',owner=123456789,now=Date.now(),bot='Andydotbot';
const base={chat:{id:owner,type:'private'},from:{id:owner,is_bot:false},date:Math.floor(now/1000),message_id:8};
const parse=data=>parseOwnerVideoUpdate({update_id:30,callback_query:{id:'q',data,from:{id:owner,is_bot:false},message:{...base,from:{id:77,is_bot:true,username:bot}}}},{now,botUsername:bot});
test('all new owner cancellation and assembly buttons bind exact current job under Telegram 64 byte limit',()=>{
 for(const markup of [ownerVideoTargetKeyboard(id),ownerVideoStartMessage('en',id).reply_markup,ownerVideoConfirmationButtons(id,100,1),ownerVideoPreviewButtons(id,0,'en')]){
  for(const button of markup.inline_keyboard.flat().filter(b=>/hh-video:(done|cancel)/.test(b.callback_data||''))){
   assert.ok(button.callback_data.endsWith(id));assert.ok(Buffer.byteLength(button.callback_data)<=64);
   const event=parse(button.callback_data);assert.equal(event.jobId,id);assert.equal(ownerVideoControlAllowed(event),true);
  }
 }
});
test('unbound legacy callbacks are recognized only to reject, explicit slash command remains scoped current',()=>{
 for(const kind of ['done','cancel']){
  const event=parse('hh-video:'+kind);assert.equal(event.action,kind);assert.equal(ownerVideoControlAllowed(event),false);
  assert.equal(parse('hh-video:'+kind+':bad-id'),null);
  const command=parseOwnerVideoUpdate({update_id:31,message:{...base,text:'/video_'+kind}},{now,botUsername:bot});
  assert.equal(command.action,kind);assert.equal(ownerVideoControlAllowed(command),true);
  assert.equal(parse(ownerVideoJobCallback(kind,id)).jobId,id);
 }
});
test('service binds story buttons, read manifest and atomic cancellation to job/update',()=>{
 const service=readFileSync(new URL('../lib/practitioners/owner-telegram-video-service.js',import.meta.url),'utf8');
 assert.match(service,/ownerVideoJobCallback\('done',jobId\)/);assert.match(service,/ownerVideoJobCallback\('cancel',jobId\)/);
 assert.match(service,/renderManifest\(config,event.jobId\|\|null\)/);
 assert.match(service,/if\(jobId&&row.job_id!==jobId\)return \{state:'stale'\}/);
 assert.match(service,/where practitioner_id=\$1 and \(\$2::uuid is null or job_id=\$2::uuid\) and last_update_id<\$3/);
 assert.match(service,/\[PRACTITIONER_ID,event.jobId\|\|null,event.updateId\]/);
 assert.match(service,/if\(event.action==='cancel'\)\{\s*if\(!ownerVideoControlAllowed\(event\)\)/);
});

test('legacy channel callback is not authorized; new channel/aspect controls bind current job',()=>{
 const old=parse('hh-video:target:ru');assert.equal(old.action,'choose');assert.equal(ownerVideoControlAllowed(old),false);
 const current=parse('hh-video:target:en:'+id);assert.equal(current.jobId,id);assert.equal(ownerVideoControlAllowed(current),true);
 const aspect=parse('hh-video:aspect:v:'+id);assert.equal(aspect.jobId,id);assert.equal(ownerVideoControlAllowed(aspect),true);
});
test('service binds destination/format writes and uses same locked job result rather than rereading latest',()=>{
 const service=readFileSync(new URL('../lib/practitioners/owner-telegram-video-service.js',import.meta.url),'utf8');
 assert.match(service,/async function chooseJobTarget\(config,event\)\{[\s\S]{0,180}if\(!ownerVideoControlAllowed\(event\)\)/);
 assert.match(service,/where practitioner_id=\$1 and job_id=\$4 and last_update_id<\$3 returning job_id/);
 assert.match(service,/where practitioner_id=\$1 and job_id=\$4 and state='collecting' and last_update_id<\$3 returning job_id/);
 assert.match(service,/if\(result.videoMode==='story'\)\{\s*const plot=resolveTelegramStoryPlot\(result.plotId\)/);
 assert.match(service,/ownerVideoPreviewButtons\(result.id,result.trimStartSeconds,result.target\)/);
});
